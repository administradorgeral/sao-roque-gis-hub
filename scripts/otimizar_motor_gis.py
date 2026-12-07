#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Otimizador Profundo do Motor GIS (São Roque GIS Hub):
  1. Rasteriza as 5 camadas temáticas pesadas (declividade, fragilidade_potencial,
     ahs, vegetacao_arborea, mdt) em WebP RGBA lossless nítido + JSON de metadados
     de classe para lookup de clique em O(1), removendo ~29 MB / 1,2M vértices da rede/GPU.
  2. Desduplica propriedades repetitivas em hidrografia_sao_roque_web.geojson via
     classTemplates (mantendo cor_hex e Tipo de Feição no estilo).
  3. Compila js/layers/layers-bundle.js unificando os 42 módulos de camadas em 1 arquivo ESM.
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image
from shapely.geometry import shape


HUB_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = HUB_DIR / "data"
LAYERS_DIR = HUB_DIR / "js" / "layers"

RASTER_TARGETS = [
    {
        "id": "declividade",
        "js_file": "declividade.js",
        "geojson": "declividade_sao_roque_web.geojson",
        "webp": "declividade_tema.webp",
        "meta": "declividade_classes.json",
    },
    {
        "id": "fragilidade_potencial",
        "js_file": "fragilidade_potencial.js",
        "geojson": "fragilidade_potencial_sao_roque_web.geojson",
        "webp": "fragilidade_potencial_tema.webp",
        "meta": "fragilidade_potencial_classes.json",
    },
    {
        "id": "ahs",
        "js_file": "ahs.js",
        "geojson": "ahs_sao_roque_web.geojson",
        "webp": "ahs_tema.webp",
        "meta": "ahs_classes.json",
    },
    {
        "id": "vegetacao_arborea",
        "js_file": "vegetacao_arborea.js",
        "geojson": "vegetacao_arborea_sao_roque_web.geojson",
        "webp": "vegetacao_arborea_tema.webp",
        "meta": "vegetacao_arborea_classes.json",
    },
    {
        "id": "mdt",
        "js_file": "mdt.js",
        "geojson": "mdt_sao_roque_web.geojson",
        "webp": "mdt_tema.webp",
        "meta": "mdt_classes.json",
    },
]


def _hex_to_rgb(hex_str: str) -> tuple[int, int, int]:
    h = (hex_str or "#2563EB").strip().lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def _iter_polygons(geom: Any):
    gtype = geom.geom_type
    if gtype == "Polygon":
        yield geom
    elif gtype == "MultiPolygon":
        for p in geom.geoms:
            yield p
    elif gtype == "GeometryCollection":
        for sub in geom.geoms:
            yield from _iter_polygons(sub)


def rasterize_thematic_layers() -> list[dict[str, Any]]:
    print("=== 1. RASTERIZACAO WEBP DAS 5 CAMADAS TEMATICAS PESADAS ===", flush=True)
    results = []

    for spec in RASTER_TARGETS:
        geo_path = DATA_DIR / spec["geojson"]
        webp_path = DATA_DIR / spec["webp"]
        meta_path = DATA_DIR / spec["meta"]
        js_path = LAYERS_DIR / spec["js_file"]

        orig_kb = geo_path.stat().st_size / 1024.0
        g = json.loads(geo_path.read_text(encoding="utf-8"))
        feats = g.get("features", [])

        # Calcula bounding box exata das geometrias
        min_lng, min_lat, max_lng, max_lat = 999.0, 999.0, -999.0, -999.0
        parsed_feats: list[tuple[dict[str, Any], Any]] = []
        for f in feats:
            geom = shape(f["geometry"])
            b = geom.bounds
            min_lng = min(min_lng, b[0])
            min_lat = min(min_lat, b[1])
            max_lng = max(max_lng, b[2])
            max_lat = max(max_lat, b[3])
            parsed_feats.append((f.get("properties") or {}, geom))

        d_lng = max(max_lng - min_lng, 1e-6)
        d_lat = max(max_lat - min_lat, 1e-6)
        mid_lat = (min_lat + max_lat) / 2.0
        W = 2400
        H = max(1, int(round(W * (d_lat / (d_lng * math.cos(math.radians(mid_lat)))))))

        img_rgba = np.zeros((H, W, 4), dtype=np.uint8)
        class_map: dict[str, dict[str, Any]] = {}

        sx = (W - 1) / d_lng
        sy = (H - 1) / d_lat

        def to_px(coords_seq) -> np.ndarray:
            arr = np.asarray(coords_seq, dtype=np.float64)
            px = np.rint((arr[:, 0] - min_lng) * sx).astype(np.int32)
            py = np.rint((max_lat - arr[:, 1]) * sy).astype(np.int32)
            return np.column_stack((px, py))

        for props, geom in parsed_feats:
            cor_hex = str(props.get("cor_hex") or props.get("cor") or "#2563EB").upper()
            r, g_c, b_c = _hex_to_rgb(cor_hex)
            if cor_hex not in class_map:
                class_map[cor_hex] = {
                    "hex": cor_hex,
                    "rgb": [r, g_c, b_c],
                    "properties": dict(props),
                }

            for poly in _iter_polygons(geom):
                pb = poly.bounds
                x0 = max(0, int(math.floor((pb[0] - min_lng) * sx)) - 1)
                x1 = min(W - 1, int(math.ceil((pb[2] - min_lng) * sx)) + 1)
                y0 = max(0, int(math.floor((max_lat - pb[3]) * sy)) - 1)
                y1 = min(H - 1, int(math.ceil((max_lat - pb[1]) * sy)) + 1)
                pw = x1 - x0 + 1
                ph = y1 - y0 + 1
                if pw <= 0 or ph <= 0:
                    continue

                rings_local = []
                ext_px = to_px(poly.exterior.coords)
                ext_px[:, 0] -= x0
                ext_px[:, 1] -= y0
                rings_local.append(ext_px)
                for hole in poly.interiors:
                    h_px = to_px(hole.coords)
                    h_px[:, 0] -= x0
                    h_px[:, 1] -= y0
                    rings_local.append(h_px)

                patch_mask = np.zeros((ph, pw), dtype=np.uint8)
                cv2.fillPoly(patch_mask, rings_local, 1)
                sub = img_rgba[y0 : y1 + 1, x0 : x1 + 1]
                hit = patch_mask == 1
                sub[hit, 0] = r
                sub[hit, 1] = g_c
                sub[hit, 2] = b_c
                sub[hit, 3] = 255

        # Verifica quantos pixels não transparentes existem
        painted_px = int(np.count_nonzero(img_rgba[:, :, 3] > 0))
        assert painted_px > 10000, f"Raster vazio em {spec['id']}: painted_px={painted_px}"

        # Salva WebP lossless (paleta sólida plana com cores 100% exatas e tamanho mínimo)
        pil_img = Image.fromarray(img_rgba, mode="RGBA")
        pil_img.save(webp_path, format="WEBP", lossless=True, method=6)

        raster_bounds = [[round(min_lat, 6), round(min_lng, 6)], [round(max_lat, 6), round(max_lng, 6)]]
        meta_obj = {
            "id": spec["id"],
            "bounds": raster_bounds,
            "width": W,
            "height": H,
            "classes": list(class_map.values()),
        }
        meta_path.write_text(json.dumps(meta_obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

        # Atualiza js/layers/<js_file> para usar rasterUrl + classMetaUrl + url: null
        js_txt = js_path.read_text(encoding="utf-8")
        # Remove propriedades antigas se já existirem (idempotência)
        js_txt = re.sub(r'\n\s*rasterUrl\s*:[^\n]+,', '', js_txt)
        js_txt = re.sub(r'\n\s*rasterBounds\s*:[^\n]+,', '', js_txt)
        js_txt = re.sub(r'\n\s*classMetaUrl\s*:[^\n]+,', '', js_txt)
        replacement_block = (
            f'url: null,\n'
            f'  rasterUrl: "data/{spec["webp"]}",\n'
            f'  rasterBounds: {json.dumps(raster_bounds)},\n'
            f'  classMetaUrl: "data/{spec["meta"]}",'
        )
        new_js_txt = re.sub(r'url\s*:\s*(?:"data/[^"]+"|null)\s*,', replacement_block, js_txt, count=1)
        assert new_js_txt != js_txt or 'classMetaUrl' in new_js_txt, f"Falha ao atualizar {js_path.name}"
        js_path.write_text(new_js_txt, encoding="utf-8")

        webp_kb = webp_path.stat().st_size / 1024.0
        meta_kb = meta_path.stat().st_size / 1024.0
        red = (1.0 - (webp_kb + meta_kb) / orig_kb) * 100.0
        results.append({
            "id": spec["id"],
            "orig_kb": orig_kb,
            "webp_kb": webp_kb,
            "meta_kb": meta_kb,
            "dims": f"{W}x{H}",
            "classes": len(class_map),
            "red_pct": red,
        })
        print(
            f"  [OK] {spec['id']:22s} {orig_kb:8.1f} KB -> {webp_kb:6.1f} KB WebP + {meta_kb:4.1f} KB JSON (-{red:.1f}%) | {W}x{H} | {len(class_map)} classe(s)",
            flush=True,
        )

    return results


def dedupe_hidrografia() -> dict[str, Any]:
    print("\n=== 2. DESDUPLICACAO DE PROPRIEDADES EM HIDROGRAFIA ===", flush=True)
    fp = DATA_DIR / "hidrografia_sao_roque_web.geojson"
    orig_kb = fp.stat().st_size / 1024.0
    g = json.loads(fp.read_text(encoding="utf-8"))
    feats = g.get("features", [])

    # Se já tiver classTemplates, reconstroi antes para garantir idempotência
    existing_tpls = g.get("classTemplates") or {}
    if existing_tpls:
        for f in feats:
            pr = f.get("properties") or {}
            tid = pr.pop("_tpl", None)
            if tid is not None and str(tid) in existing_tpls:
                merged = {**existing_tpls[str(tid)], **pr}
                f["properties"] = merged

    # Chaves que variam por feição (permanecem inline); as demais formam template por grupo
    keep_inline = {"nome", "Dimensão / Extensão", "cor_hex", "Tipo de Feição"}
    templates: dict[str, dict[str, Any]] = {}
    tpl_lookup: dict[str, str] = {}
    new_feats = []

    for f in feats:
        props = f.get("properties") or {}
        tpl_body = {k: v for k, v in sorted(props.items()) if k not in keep_inline}
        sig = json.dumps(tpl_body, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        if sig not in tpl_lookup:
            tid = str(len(templates))
            tpl_lookup[sig] = tid
            templates[tid] = tpl_body
        tid = tpl_lookup[sig]
        slim_props = {k: v for k, v in props.items() if k in keep_inline}
        slim_props["_tpl"] = tid
        new_feats.append({
            "type": "Feature",
            "properties": slim_props,
            "geometry": f["geometry"],
        })

    out_obj = {
        "type": "FeatureCollection",
        "classTemplates": templates,
        "features": new_feats,
    }
    fp.write_text(json.dumps(out_obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    new_kb = fp.stat().st_size / 1024.0
    red = (1.0 - new_kb / orig_kb) * 100.0
    print(
        f"  [OK] hidrografia_sao_roque_web.geojson: {orig_kb:7.1f} KB -> {new_kb:7.1f} KB (-{red:.1f}%) | {len(templates)} templates para {len(new_feats)} feições",
        flush=True,
    )
    return {"orig_kb": orig_kb, "new_kb": new_kb, "templates": len(templates), "features": len(new_feats)}


def build_layers_bundle() -> dict[str, Any]:
    print("\n=== 3. GERACAO DO BUNDLE UNICO DAS 40 CAMADAS (layers-bundle.js) ===", flush=True)
    idx_txt = (LAYERS_DIR / "index.js").read_text(encoding="utf-8")
    factory_txt = (LAYERS_DIR / "div_layer_factory.js").read_text(encoding="utf-8")

    # Extrai pares (varName, './arquivo.js') de js/layers/index.js
    imports = re.findall(r"import\s+(\w+)\s+from\s+['\"](\./[^'\"]+)['\"]\s*;", idx_txt)
    assert len(imports) == 40, f"Esperado 40 imports em js/layers/index.js, obtido {len(imports)}"

    parts: list[str] = [
        "/**",
        " * Bundle Unificado das 40 Camadas do São Roque GIS Hub (Gerado automaticamente).",
        " * Elimina 42 requisições ESM sequenciais no carregamento inicial do mapa.",
        " */",
        "",
        re.sub(r"\bexport\s+function\s+createDivergenceLayerConfig", "function createDivergenceLayerConfig", factory_txt.strip()),
        "",
    ]

    exported_vars: list[str] = []
    for var_name, rel_path in imports:
        mod_path = LAYERS_DIR / rel_path.lstrip("./")
        mod_txt = mod_path.read_text(encoding="utf-8")
        # Remove import de div_layer_factory.js e export default var_name;
        mod_txt = re.sub(r"import\s+\{[^}]*\}\s+from\s+['\"]\./div_layer_factory\.js['\"]\s*;\s*", "", mod_txt)
        mod_txt = re.sub(r"\n\s*export\s+default\s+\w+\s*;\s*$", "", mod_txt.strip())
        parts.append(f"// --- {mod_path.name} ---")
        parts.append(mod_txt)
        parts.append("")
        exported_vars.append(var_name)

    parts.append("export const ALL_LAYERS = [")
    for idx_v, vn in enumerate(exported_vars):
        comma = "," if idx_v < len(exported_vars) - 1 else ""
        parts.append(f"  {vn}{comma}")
    parts.append("];")
    parts.append("")
    parts.append("export function getLayersByTag(tag) {")
    parts.append("  return ALL_LAYERS.filter(layer => layer.tags && layer.tags.includes(tag));")
    parts.append("}")
    parts.append("")
    parts.append("export function getLayerById(layerId) {")
    parts.append("  return ALL_LAYERS.find(layer => layer.id === layerId);")
    parts.append("}")
    parts.append("")

    bundle_path = LAYERS_DIR / "layers-bundle.js"
    bundle_path.write_text("\n".join(parts), encoding="utf-8", newline="\n")
    sz_kb = bundle_path.stat().st_size / 1024.0
    print(f"  [OK] layers-bundle.js criado: {sz_kb:.1f} KB consolidando {len(exported_vars)} camadas", flush=True)
    return {"path": str(bundle_path), "kb": sz_kb, "count": len(exported_vars)}


def main() -> None:
    rasterize_thematic_layers()
    dedupe_hidrografia()
    build_layers_bundle()
    print("\nOTIMIZACAO_MOTOR_GIS_OK", flush=True)


if __name__ == "__main__":
    main()
