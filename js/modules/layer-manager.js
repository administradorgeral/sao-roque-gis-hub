/**
 * Módulo: Gerenciador Desacoplado de Camadas (Layer Manager)
 * Controla a ingestão, renderização, opacidade e visibilidade de camadas oficiais
 */

import { DATA_VERSION } from "../config.js";

export class LayerManager {
  constructor(map, attributeModal, canvasRenderer = null) {
    this.map = map;
    this.attributeModal = attributeModal;
    this.canvasRenderer = canvasRenderer || (typeof L !== "undefined" && L.canvas ? L.canvas({ padding: 0.12, tolerance: 6 }) : null);
    this.legislationCatalog = null;
    this.layers = new Map(); // id -> { config, leafletLayer, data }
    this.listeners = new Set();
  }

  setLegislationCatalog(legislationCatalog) {
    this.legislationCatalog = legislationCatalog;
  }

  /**
   * Registra e instancia uma nova camada oficial no sistema
   * @param {Object} layerConfig Configuração da camada com metadados
   */
  async registerLayer(layerConfig) {
    if (this.layers.has(layerConfig.id)) {
      console.warn(`[LayerManager] Camada ${layerConfig.id} já registrada.`);
      return this.layers.get(layerConfig.id);
    }

      const entry = {
      config: layerConfig,
      leafletLayer: null,
      rasterOverlay: null,
      classMeta: null,
      classTemplates: null,
      _rasterCtxCache: null,
      data: null,
      visible: layerConfig.defaultVisible || false,
      opacity: layerConfig.defaultOpacity || 1.0
    };

    this.layers.set(layerConfig.id, entry);
    this.notifyListeners("registered", entry);
    return entry;
  }

  /**
   * Carrega os dados vetoriais de uma camada via GeoJSON
   */
  async loadGeoJSONLayer(layerId, geojsonUrl, styleFn, pointToLayerFn) {
    const entry = this.layers.get(layerId);
    if (!entry) throw new Error(`Camada ${layerId} não encontrada no registro.`);

    try {
      this.notifyListeners("loading", entry);
      let geoLayer = null;
      const metaPromise = entry.config.classMetaUrl
        ? fetch(`${entry.config.classMetaUrl}?v=${DATA_VERSION}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
        : Promise.resolve(null);

      if (geojsonUrl) {
        const sep = geojsonUrl.includes("?") ? "&" : "?";
        const response = await fetch(`${geojsonUrl}${sep}v=${DATA_VERSION}`);
        if (!response.ok) throw new Error(`HTTP ${response.status} ao carregar ${geojsonUrl}`);

        const data = await response.json();
        entry.data = data;
        entry.classTemplates = data.classTemplates || null;

        const isDenseNetwork = layerId === "hidrografia" || layerId === "logradouros";
        const geoOptions = {
          style: styleFn || { color: entry.config.cor || "#2563eb", weight: 2 },
          pointToLayer: pointToLayerFn || null,
          smoothFactor: entry.config.smoothFactor ?? (isDenseNetwork ? 2.0 : 1.5),
          onEachFeature: (feature, layer) => {
            layer.on("click", async (e) => {
              L.DomEvent.stopPropagation(e);
              const rawProps = feature.properties || {};
              const tpl = (entry.classTemplates && rawProps._tpl !== undefined)
                ? (entry.classTemplates[String(rawProps._tpl)] || {})
                : {};
              const props = {
                ...tpl,
                ...rawProps,
                _click_lat: e.latlng?.lat ?? null,
                _click_lng: e.latlng?.lng ?? null,
                _isDivergencia: Boolean(entry.config.isDivergencia),
                _camadaTitulo: entry.config.name || ""
              };
              delete props._tpl;
              let rawName = props.nome || props.denominacao || props.nome_classe || props.classe || props.local;
              if (rawName && (/^fid\b/i.test(String(rawName).trim()) || /^\d+$/.test(String(rawName).trim()))) {
                rawName = props.denominacao || props.nome_classe || props.classe || entry.config.name;
              }
              const title = rawName || entry.config.name;
              const zonaKey = props.zona || props.sigla || props.denominacao;

              const catalog = this.legislationCatalog || window.GIS?.legislationCatalog;
              if (catalog && typeof catalog.ensureReady === "function") {
                await catalog.ensureReady();
              }
              const legalContext = catalog ? catalog.getZoneLegalMetadata(zonaKey) : null;

              if (this.attributeModal) {
                if (legalContext && typeof this.attributeModal.showZoneLegalDetails === "function") {
                  this.attributeModal.showZoneLegalDetails(title, props, legalContext);
                } else {
                  this.attributeModal.show(title, props);
                }
              }
            });
          }
        };
        if (this.canvasRenderer) {
          geoOptions.renderer = this.canvasRenderer;
        }
        geoLayer = L.geoJSON(data, geoOptions);
      }

      if (entry.config.rasterUrl && entry.config.rasterBounds) {
        const rSep = entry.config.rasterUrl.includes("?") ? "&" : "?";
        const rUrl = `${entry.config.rasterUrl}${rSep}v=${DATA_VERSION}`;
        const overlayOpts = {
          opacity: entry.opacity ?? 0.70,
          interactive: false
        };
        if (entry.config.classMetaUrl) {
          overlayOpts.crossOrigin = "anonymous";
        }
        const rasterLayer = L.imageOverlay(rUrl, entry.config.rasterBounds, overlayOpts);
        entry.rasterOverlay = rasterLayer;
        entry.classMeta = await metaPromise;
        entry.leafletLayer = geoLayer ? L.layerGroup([rasterLayer, geoLayer]) : rasterLayer;
      } else {
        entry.classMeta = await metaPromise;
        if (geoLayer) {
          entry.leafletLayer = geoLayer;
        }
      }

      if (entry.visible && entry.leafletLayer) {
        entry.leafletLayer.addTo(this.map);
      }

      this.notifyListeners("loaded", entry);
      return entry;
    } catch (err) {
      console.error(`[LayerManager] Erro ao carregar GeoJSON da camada ${layerId}:`, err);
      this.notifyListeners("loadError", { entry, error: err });
      throw err;
    }
  }

  /**
   * Alterna a visibilidade da camada
   */
  setVisible(layerId, visible) {
    const entry = this.layers.get(layerId);
    if (!entry || !entry.leafletLayer) return;

    entry.visible = visible;
    if (visible) {
      if (!this.map.hasLayer(entry.leafletLayer)) {
        entry.leafletLayer.addTo(this.map);
      }
    } else {
      if (this.map.hasLayer(entry.leafletLayer)) {
        this.map.removeLayer(entry.leafletLayer);
      }
    }
    this.notifyListeners("visibilityChanged", entry);
  }

  /**
   * Ajusta a opacidade da camada
   * Para camadas GeoJSON, aplica a opacidade a todas as features
   */
  setOpacity(layerId, opacity) {
    const entry = this.layers.get(layerId);
    if (!entry || !entry.leafletLayer) return;

    entry.opacity = opacity;
    
    const isRasterComposite = !!(entry.config.rasterUrl && entry.config.rasterBounds);
    const targetFillOpacity = isRasterComposite ? 0.0 : (opacity * 0.75);

    // Para camadas GeoJSON (L.GeoJSON) ou grupos mistos com Raster
    if (typeof entry.leafletLayer.setStyle === "function") {
      entry.leafletLayer.setStyle({
        fillOpacity: targetFillOpacity,
        opacity: opacity
      });
    } else if (typeof entry.leafletLayer.setOpacity === "function") {
      // Para camadas de tiles ou imagens
      entry.leafletLayer.setOpacity(opacity);
    } else if (typeof entry.leafletLayer.eachLayer === "function") {
      entry.leafletLayer.eachLayer((subLayer) => {
        if (typeof subLayer.setStyle === "function") {
          subLayer.setStyle({ fillOpacity: targetFillOpacity, opacity: opacity });
        } else if (typeof subLayer.setOpacity === "function") {
          subLayer.setOpacity(opacity);
        }
      });
    }
    
    this.notifyListeners("opacityChanged", entry);
  }

  /**
   * Retorna os limites geodésicos para zoom
   */
  getBounds(layerId) {
    const entry = this.layers.get(layerId);
    if (!entry || !entry.leafletLayer) return null;
    if (entry.config.rasterBounds) {
      return L.latLngBounds(entry.config.rasterBounds);
    }
    if (typeof entry.leafletLayer.getBounds === "function") {
      return entry.leafletLayer.getBounds();
    }
    if (typeof entry.leafletLayer.eachLayer === "function") {
      let bounds = null;
      entry.leafletLayer.eachLayer((sub) => {
        if (typeof sub.getBounds === "function") {
          const b = sub.getBounds();
          bounds = bounds ? bounds.extend(b) : b;
        }
      });
      return bounds;
    }
    return null;
  }

  /**
   * Identifica em O(1) a classe de uma camada temática WebP visível no ponto clicado.
   */
  lookupRasterFeatureAt(lat, lng) {
    const entries = Array.from(this.layers.values()).reverse();
    for (const entry of entries) {
      if (!entry.visible || !entry.classMeta || !entry.rasterOverlay) continue;
      const bounds = entry.classMeta.bounds || entry.config.rasterBounds;
      if (!bounds || bounds.length < 2) continue;
      const [[minLat, minLng], [maxLat, maxLng]] = bounds;
      if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) continue;

      if (!entry._rasterCtxCache) {
        const img = entry.rasterOverlay.getElement();
        if (!img || !img.complete || !img.naturalWidth) continue;
        const cw = Math.min(512, img.naturalWidth);
        const ch = Math.max(1, Math.round((cw / img.naturalWidth) * img.naturalHeight));
        const off = document.createElement("canvas");
        off.width = cw;
        off.height = ch;
        const ctx = off.getContext("2d", { willReadFrequently: true });
        if (!ctx) continue;
        ctx.drawImage(img, 0, 0, cw, ch);
        entry._rasterCtxCache = { ctx, cw, ch };
      }

      const { ctx, cw, ch } = entry._rasterCtxCache;
      const u = (lng - minLng) / Math.max(1e-9, maxLng - minLng);
      const v = (maxLat - lat) / Math.max(1e-9, maxLat - minLat);
      const px = Math.min(cw - 1, Math.max(0, Math.round(u * (cw - 1))));
      const py = Math.min(ch - 1, Math.max(0, Math.round(v * (ch - 1))));
      let data;
      try {
        data = ctx.getImageData(px, py, 1, 1).data;
      } catch {
        continue;
      }
      if (data[3] < 16) continue;

      let bestClass = null;
      let bestDist = Infinity;
      for (const cls of entry.classMeta.classes || []) {
        const [cr, cg, cb] = cls.rgb || [0, 0, 0];
        const dist = Math.abs(data[0] - cr) + Math.abs(data[1] - cg) + Math.abs(data[2] - cb);
        if (dist < bestDist) {
          bestDist = dist;
          bestClass = cls;
        }
      }
      if (bestClass && bestDist <= 60) {
        return {
          entry,
          properties: {
            ...(bestClass.properties || {}),
            _click_lat: lat,
            _click_lng: lng,
            _camadaTitulo: entry.config.name || ""
          }
        };
      }
    }
    return null;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners(event, data) {
    this.listeners.forEach((fn) => {
      try {
        fn(event, data);
      } catch (e) {
        console.error("[LayerManager] Erro em listener:", e);
      }
    });
  }
}
