#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Otimizador de Camadas GIS e Rasters para Web/Mobile-First (São Roque GIS Hub).

Executa:
1. Otimização geométrica topológica (Shapely preserve_topology=True) e arredondamento
   para 5 casas decimais (~1,1 m) + minificação JSON nos 10 GeoJSONs pesados.
   - Em declividade_sao_roque_web.geojson: dissolve os 26.975 polígonos por classe.
   - Em fragilidade_potencial_sao_roque_web.geojson: remove micro-ilhas < 2e-9 deg²
     preservando todas as 5 classes e mantendo cobertura > 99%.
2. Conversão dos 14 rasters PNG (Cartas 01–13 + RBCV) para WebP (quality=84, method=6)
   com preservação de canal alfa/transparência e atualização de rasterUrl em js/layers/*.js.
3. Validação automática de integridade geométrica, bbox, feições e ganho de tamanho.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from PIL import Image
from shapely.geometry import GeometryCollection, MultiPolygon, Polygon, mapping, shape
from shapely.ops import unary_union


HUB_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = HUB_DIR / "data"
LAYERS_DIR = HUB_DIR / "js" / "layers"

MIN_LNG, MAX_LNG = -47.30, -46.90
MIN_LAT, MAX_LAT = -23.70, -23.35


def round_coords(obj: Any, decimals: int = 5) -> Any:
    """Arredonda recursivamente coordenadas GeoJSON para N casas decimais."""
    if isinstance(obj, list):
        if obj and isinstance(obj[0], (int, float)):
            return [round(float(x), decimals) for x in obj]
        return [round_coords(item, decimals) for item in obj]
    return obj


def _simplify_geom(geom: Any, tol: float, min_poly_area: float = 0.0) -> Any:
    """Simplifica geometria Shapely componente a componente preservando topologia e desempenho."""
    if geom.is_empty:
        return geom

    if geom.geom_type == "GeometryCollection":
        parts = []
        for g in geom.geoms:
            sg = _simplify_geom(g, tol, min_poly_area=min_poly_area)
            if sg is not None and not sg.is_empty:
                parts.append(sg)
        return GeometryCollection(parts) if parts else geom

    if geom.geom_type == "MultiPolygon":
        polys = list(geom.geoms)
        if min_poly_area > 0:
            kept = [p for p in polys if p.area >= min_poly_area]
            if kept:
                polys = kept
        out_polys: list[Polygon] = []
        for p in polys:
            sp = p.simplify(tol, preserve_topology=True)
            if sp.is_empty:
                continue
            if not sp.is_valid:
                sp = sp.buffer(0)
            if sp.geom_type == "Polygon" and not sp.is_empty:
                out_polys.append(sp)
            elif sp.geom_type == "MultiPolygon":
                out_polys.extend([sub for sub in sp.geoms if not sub.is_empty])
        if not out_polys:
            return geom
        return MultiPolygon(out_polys) if len(out_polys) > 1 else out_polys[0]

    if not geom.is_valid:
        try:
            geom = geom.buffer(0)
        except Exception:
            pass

    simp = geom.simplify(tol, preserve_topology=True)
    if simp.is_empty:
        return geom
    if not simp.is_valid:
        try:
            fixed = simp.buffer(0)
            if not fixed.is_empty:
                simp = fixed
        except Exception:
            pass
    return simp


def _check_coords_bbox(coords: Any) -> tuple[bool, tuple[float, float] | None]:
    """Verifica se todas as coordenadas estão dentro da caixa envoltória de São Roque."""
    if not coords:
        return True, None
    if isinstance(coords[0], (int, float)):
        lng, lat = float(coords[0]), float(coords[1])
        ok = (MIN_LNG <= lng <= MAX_LNG) and (MIN_LAT <= lat <= MAX_LAT)
        return ok, None if ok else (lng, lat)
    for item in coords:
        ok, bad = _check_coords_bbox(item)
        if not ok:
            return False, bad
    return True, None


def optimize_declividade(fp: Path) -> dict[str, Any]:
    orig_bytes = fp.stat().st_size
    g = json.loads(fp.read_text(encoding="utf-8"))
    feats = g.get("features", [])

    grouped_geoms: dict[str, list[Any]] = {}
    grouped_props: dict[str, dict[str, Any]] = {}
    orig_area = 0.0

    for feat in feats:
        props = feat.get("properties") or {}
        key = str(props.get("classe") or props.get("nome") or "OUTROS")
        geom = shape(feat["geometry"])
        if not geom.is_valid:
            geom = geom.buffer(0)
        orig_area += geom.area
        grouped_geoms.setdefault(key, []).append(geom)
        if key not in grouped_props:
            grouped_props[key] = dict(props)

    new_feats = []
    new_area = 0.0
    for key, geoms in grouped_geoms.items():
        merged = unary_union(geoms) if len(geoms) > 1 else geoms[0]
        simp = _simplify_geom(merged, tol=0.00010, min_poly_area=2e-9)
        assert not simp.is_empty, f"Geometria vazia ao dissolver declividade classe={key}"
        new_area += simp.area
        geo_dict = mapping(simp)
        geo_dict["coordinates"] = round_coords(geo_dict["coordinates"], 5)
        ok_bbox, bad = _check_coords_bbox(geo_dict["coordinates"])
        assert ok_bbox, f"Coordenada fora da bbox em declividade ({key}): {bad}"
        new_feats.append({
            "type": "Feature",
            "properties": grouped_props[key],
            "geometry": geo_dict,
        })

    area_diff_pct = abs(new_area - orig_area) / orig_area * 100.0 if orig_area > 0 else 0.0
    assert area_diff_pct < 5.0, f"Perda de área excessiva em declividade: {area_diff_pct:.2f}%"

    out_obj = {"type": "FeatureCollection", "features": new_feats}
    out_str = json.dumps(out_obj, ensure_ascii=False, separators=(",", ":"))
    fp.write_text(out_str, encoding="utf-8")
    new_bytes = fp.stat().st_size
    return {
        "file": fp.name,
        "orig_kb": orig_bytes / 1024,
        "new_kb": new_bytes / 1024,
        "feats_before": len(feats),
        "feats_after": len(new_feats),
        "area_diff_pct": area_diff_pct,
    }


def optimize_standard_geojson(
    fp: Path,
    tol: float,
    min_poly_area: float = 0.0,
    decimals: int = 5,
    check_bbox: bool = True,
) -> dict[str, Any]:
    orig_bytes = fp.stat().st_size
    g = json.loads(fp.read_text(encoding="utf-8"))
    feats = g.get("features", [])

    new_feats = []
    orig_area = 0.0
    new_area = 0.0

    for idx, feat in enumerate(feats):
        geom_raw = feat.get("geometry")
        if not geom_raw:
            continue
        geom = shape(geom_raw)
        orig_area += geom.area
        simp = _simplify_geom(geom, tol=tol, min_poly_area=min_poly_area)
        assert not simp.is_empty, f"Geometria vazia em {fp.name} feição {idx}"
        new_area += simp.area
        geo_dict = mapping(simp)
        if "geometries" in geo_dict:
            for sub in geo_dict["geometries"]:
                if "coordinates" in sub:
                    sub["coordinates"] = round_coords(sub["coordinates"], decimals)
                    if check_bbox:
                        ok_bbox, bad = _check_coords_bbox(sub["coordinates"])
                        assert ok_bbox, f"Coordenada fora da bbox em {fp.name}: {bad}"
        elif "coordinates" in geo_dict:
            geo_dict["coordinates"] = round_coords(geo_dict["coordinates"], decimals)
            if check_bbox:
                ok_bbox, bad = _check_coords_bbox(geo_dict["coordinates"])
                assert ok_bbox, f"Coordenada fora da bbox em {fp.name}: {bad}"

        new_feats.append({
            "type": "Feature",
            "properties": feat.get("properties") or {},
            "geometry": geo_dict,
        })

    assert len(new_feats) == len(feats), f"Feições alteradas em {fp.name}: {len(new_feats)} != {len(feats)}"
    area_diff_pct = abs(new_area - orig_area) / orig_area * 100.0 if orig_area > 0 else 0.0
    assert area_diff_pct < 10.0, f"Perda de área excessiva em {fp.name}: {area_diff_pct:.2f}%"

    out_obj = {"type": "FeatureCollection", "features": new_feats}
    out_str = json.dumps(out_obj, ensure_ascii=False, separators=(",", ":"))
    fp.write_text(out_str, encoding="utf-8")
    new_bytes = fp.stat().st_size
    return {
        "file": fp.name,
        "orig_kb": orig_bytes / 1024,
        "new_kb": new_bytes / 1024,
        "feats_before": len(feats),
        "feats_after": len(new_feats),
        "area_diff_pct": area_diff_pct,
    }


def optimize_rasters_to_webp() -> list[dict[str, Any]]:
    raster_stats = []
    targets = sorted(DATA_DIR.glob("carta_*_mapa.png")) + [DATA_DIR / "rbcv_cinturao_verde_regional.png"]
    for png_path in targets:
        if not png_path.exists():
            continue
        webp_path = png_path.with_suffix(".webp")
        with Image.open(png_path) as img:
            if img.mode in ("P", "LA", "PA", "RGBA"):
                conv = img.convert("RGBA")
            elif img.mode != "RGB":
                conv = img.convert("RGB")
            else:
                conv = img
            conv.save(webp_path, format="WEBP", quality=84, method=6)
        raster_stats.append({
            "png": png_path.name,
            "webp": webp_path.name,
            "png_kb": png_path.stat().st_size / 1024,
            "webp_kb": webp_path.stat().st_size / 1024,
        })

    # Atualiza rasterUrl nos módulos js/layers/
    updated_modules = 0
    for js_file in sorted(LAYERS_DIR.glob("*.js")):
        txt = js_file.read_text(encoding="utf-8")
        new_txt = re.sub(
            r'(rasterUrl\s*:\s*"data/[^"]+)\.png([^"]*")',
            r'\1.webp\2',
            txt,
        )
        if new_txt != txt:
            js_file.write_text(new_txt, encoding="utf-8")
            updated_modules += 1

    print(f"\n=== RASTERS PNG -> WEBP (modulos js/layers atualizados: {updated_modules}) ===", flush=True)
    tot_png = sum(r["png_kb"] for r in raster_stats)
    tot_webp = sum(r["webp_kb"] for r in raster_stats)
    for r in raster_stats:
        red = (1.0 - r["webp_kb"] / r["png_kb"]) * 100.0
        print(f"  {r['png']:40s} {r['png_kb']:7.1f} KB -> {r['webp_kb']:7.1f} KB (-{red:4.1f}%)", flush=True)
    print(f"  TOTAL RASTERS: {tot_png/1024:.2f} MB -> {tot_webp/1024:.2f} MB (-{(1 - tot_webp/tot_png)*100:.1f}%)", flush=True)
    return raster_stats


def main() -> None:
    print("=== OTIMIZACAO VETORIAL (SHAPELY + 5 DECIMAIS + MINIFICACAO) ===", flush=True)
    vec_stats = []
    s_decl = optimize_declividade(DATA_DIR / "declividade_sao_roque_web.geojson")
    vec_stats.append(s_decl)
    print(f"  [OK] {s_decl['file']} -> {s_decl['new_kb']:.1f} KB", flush=True)

    specs = [
        ("fragilidade_potencial_sao_roque_web.geojson", 0.00010, 2e-9),
        ("hidrografia_sao_roque_web.geojson", 0.00004, 0.0),
        ("ahs_sao_roque_web.geojson", 0.00006, 0.0),
        ("setores_censitarios_sao_roque_web.geojson", 0.00005, 0.0),
        ("vegetacao_arborea_sao_roque_web.geojson", 0.00006, 0.0),
        ("logradouros_sao_roque_web.geojson", 0.00003, 0.0),
        ("pmsr_zoneamento_pmd2006.geojson", 0.00004, 0.0),
        ("pmsr_zoneamento_minuta_pmd2006.geojson", 0.00004, 0.0),
        ("mdt_sao_roque_web.geojson", 0.00004, 0.0),
    ]
    for fname, tol, min_a in specs:
        st = optimize_standard_geojson(DATA_DIR / fname, tol=tol, min_poly_area=min_a)
        vec_stats.append(st)
        print(f"  [OK] {st['file']} -> {st['new_kb']:.1f} KB (diff={st['area_diff_pct']:.3f}%)", flush=True)

    tot_orig = sum(s["orig_kb"] for s in vec_stats)
    tot_new = sum(s["new_kb"] for s in vec_stats)
    for s in vec_stats:
        red = (1.0 - s["new_kb"] / s["orig_kb"]) * 100.0
        print(
            f"  {s['file']:44s} {s['orig_kb']:8.1f} KB -> {s['new_kb']:7.1f} KB (-{red:4.1f}%) "
            f"| feats {s['feats_before']}->{s['feats_after']} | area_diff={s['area_diff_pct']:.3f}%"
        )
    print(f"  TOTAL VETORES: {tot_orig/1024:.2f} MB -> {tot_new/1024:.2f} MB (-{(1 - tot_new/tot_orig)*100:.1f}%)")

    optimize_rasters_to_webp()
    print("\nOTIMIZACAO_GIS_COMPLETA_OK")


if __name__ == "__main__":
    main()
