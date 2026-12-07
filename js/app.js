/**
 * Central de Inteligência de Mapas - São Roque (SP)
 * Orquestrador Principal do WebGIS: Interface Imersiva Full-Screen
 * Painel Flutuante de Camadas (Floating Layer Card) · Sem Barra Superior
 * Botão Discreto de Fontes Oficiais no Rodapé do Painel de Camadas
 * 
 * Arquitetura Modular: Camadas podem ser adicionadas/removidas da pasta js/layers/
 */

import { CONFIG, initializeConfig } from "./config.js";
import { AttributeModal } from "./modules/attribute-modal.js?v=3";
import { LayerManager } from "./modules/layer-manager.js";
import { FloatingPanel } from "./modules/floating-panel.js?v=2";
import { OpacityManager } from "./modules/opacity-manager.js";
import { LayerRegistry } from "./modules/layer-registry.js";
import { LegislationCatalog } from "./modules/legislation-catalog.js";

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Inicializa configuração com camadas dinâmicas
  const config = await initializeConfig();

  // 2. Registro da Projeção Cartográfica Oficial (SIRGAS 2000 / UTM Fuso 23S - EPSG: 31983)
  let projWgsToUtm = null;
  if (typeof proj4 !== "undefined") {
    proj4.defs("EPSG:31983", config.proj4Def);
    projWgsToUtm = proj4("EPSG:4326", "EPSG:31983");
  } else {
    console.error("[CRÍTICO] Proj4js não carregado. Operações métricas indisponíveis.");
  }
  const ptIntFmt = new Intl.NumberFormat("pt-BR");

  // 3. Inicialização do Motor Leaflet (Mobile-First: Canvas enxuto + tolerância tátil)
  const canvasRenderer = L.canvas({ padding: 0.12, tolerance: 6 });
  const map = L.map("map", {
    center: config.center,
    zoom: config.defaultZoom,
    minZoom: config.minZoom,
    maxZoom: config.maxZoom,
    zoomControl: false,
    attributionControl: false,
    preferCanvas: true,
    renderer: canvasRenderer,
    tapHold: true,
    tapTolerance: 15
  });

  // 4. Basemaps 100% Gratuitos e sem Chave de API
  const basemaps = {};
  for (const [key, cfg] of Object.entries(config.basemaps)) {
    basemaps[key] = L.tileLayer(cfg.url, cfg.options);
  }
  // OpenStreetMap ativado por padrão
  basemaps.osm.addTo(map);

  // 5. Instanciação dos Módulos Desacoplados (catálogo carrega em segundo plano sem bloquear mapa)
  const attributeModal = new AttributeModal();
  const legislationCatalog = new LegislationCatalog(attributeModal);
  legislationCatalog.init();

  const layerManager = new LayerManager(map, attributeModal, canvasRenderer);
  layerManager.setLegislationCatalog(legislationCatalog);

  const opacityManager = new OpacityManager(layerManager);
  const layerRegistry = new LayerRegistry(layerManager, attributeModal, opacityManager);

  // 6. Painel Flutuante de Camadas & Gaveta de Legenda Ativa
  const btnLayersFab = document.getElementById("btn-layers-fab");
  const btnLegendFab = document.getElementById("btn-legend-fab");
  const activeLegendSheet = document.getElementById("active-legend-sheet");
  const activeLegendBody = document.getElementById("active-legend-body");
  const activeLegendSub = document.getElementById("active-legend-subtitle");
  const btnLegendClose = document.getElementById("btn-legend-close");
  const activeLayersBadge = document.getElementById("active-layers-badge");
  const panelBackdrop = document.getElementById("panel-backdrop");

  function isLegendOpen() {
    return Boolean(activeLegendSheet && !activeLegendSheet.classList.contains("legend-closed"));
  }

  function closeActiveLegend() {
    if (!activeLegendSheet) return;
    activeLegendSheet.classList.add("legend-closed");
    activeLegendSheet.setAttribute("aria-hidden", "true");
    if (btnLegendFab) {
      btnLegendFab.classList.remove("active-fab");
      btnLegendFab.setAttribute("aria-expanded", "false");
    }
    if (panelBackdrop && window.innerWidth <= 768 && !floatingPanel.isOpen()) {
      panelBackdrop.classList.remove("active");
    }
  }

  function openActiveLegend() {
    if (!activeLegendSheet) return;
    if (window.innerWidth <= 768 && floatingPanel.isOpen()) {
      floatingPanel.close();
    }
    renderActiveLegend();
    activeLegendSheet.classList.remove("legend-closed");
    activeLegendSheet.setAttribute("aria-hidden", "false");
    if (btnLegendFab) {
      btnLegendFab.classList.add("active-fab");
      btnLegendFab.setAttribute("aria-expanded", "true");
    }
    if (panelBackdrop && window.innerWidth <= 768) {
      panelBackdrop.classList.add("active");
    }
  }

  function toggleActiveLegend() {
    if (isLegendOpen()) closeActiveLegend();
    else openActiveLegend();
  }

  function escapeHtmlLegend(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderActiveLegend() {
    const visible = [];
    for (const entry of layerManager.layers.values()) {
      if (entry.visible) visible.push(entry);
    }
    if (activeLayersBadge) {
      activeLayersBadge.textContent = String(visible.length);
    }
    if (activeLegendSub) {
      activeLegendSub.textContent = `${visible.length} camada(s) visível(is) no mapa`;
    }
    if (!activeLegendBody) return;
    if (visible.length === 0) {
      activeLegendBody.innerHTML = `<div class="empty-state-card" style="padding:14px;">Nenhuma camada ativa no momento.<br/>Toque em <strong>Camadas</strong> ou nos atalhos de divergência para visualizar.</div>`;
      return;
    }

    activeLegendBody.innerHTML = visible.map((entry) => {
      const cfg = entry.config || {};
      const toggle = layerRegistry.toggleElements.get(cfg.id);
      const card = toggle ? toggle.closest(".layer-card") : null;
      const chipEls = card ? Array.from(card.querySelectorAll(".zone-legend-grid .zone-chip")) : [];
      const chipsHtml = chipEls.length > 0
        ? chipEls.map((ch) => ch.outerHTML).join("")
        : `<span class="zone-chip"><span class="zone-dot" style="background:${escapeHtmlLegend(cfg.cor || "#2563eb")};"></span> ${escapeHtmlLegend(cfg.description || cfg.name)}</span>`;

      return `
        <div class="active-legend-card">
          <div class="active-legend-card-head">
            <div class="active-legend-card-title">
              <span class="zone-dot" style="background:${escapeHtmlLegend(cfg.cor || "#2563eb")};flex-shrink:0;"></span>
              <span>${escapeHtmlLegend(cfg.name || cfg.id)}</span>
            </div>
            <button type="button" class="active-legend-hide-btn" data-hide-layer="${escapeHtmlLegend(cfg.id)}" title="Ocultar esta camada">Ocultar</button>
          </div>
          <div class="active-legend-chips">${chipsHtml}</div>
        </div>`;
    }).join("");

    activeLegendBody.querySelectorAll("[data-hide-layer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = btn.getAttribute("data-hide-layer");
        layerManager.setVisible(lid, false);
        layerRegistry.syncToggleUI(lid, false);
      });
    });
  }

  const floatingPanel = new FloatingPanel(map, {
    panelSelector: "#floating-layers-panel",
    closeBtnSelector: "#btn-panel-close",
    backdropSelector: "#panel-backdrop",
    onStateChange: (isOpen) => {
      if (btnLayersFab) {
        btnLayersFab.classList.toggle("active-fab", isOpen);
        btnLayersFab.setAttribute("aria-expanded", String(isOpen));
      }
      if (isOpen && window.innerWidth <= 768 && isLegendOpen()) {
        closeActiveLegend();
      }
    }
  });

  if (btnLayersFab) {
    btnLayersFab.addEventListener("click", () => floatingPanel.toggle());
  }
  if (btnLegendFab) {
    btnLegendFab.addEventListener("click", () => toggleActiveLegend());
  }
  if (btnLegendClose) {
    btnLegendClose.addEventListener("click", () => closeActiveLegend());
  }
  if (panelBackdrop) {
    panelBackdrop.addEventListener("click", () => {
      if (isLegendOpen()) closeActiveLegend();
    });
  }

  // 7. Motor de Topologia e Inteligência Territorial Cruzada (Import dinâmico + Lazy-Loading no primeiro clique)
  let crossEngine = null;

  function collectLoadedSpatialDataSources() {
    return {
      zoneamento2006: layerManager.layers.get("zoneamento")?.data || null,
      zoneamentoMinuta2026: layerManager.layers.get("minuta-zoneamento")?.data || null,
      distritos: layerManager.layers.get("distritos")?.data || null,
      apa: layerManager.layers.get("apa_itupararanga")?.data || null,
      setores: layerManager.layers.get("setores_censitarios")?.data || null,
      logradouros: layerManager.layers.get("logradouros")?.data || null,
      pedologia: layerManager.layers.get("pedologico")?.data || null,
      geologia: layerManager.layers.get("geologia")?.data || null
    };
  }

  async function ensureCrossEngineReady() {
    if (!crossEngine) {
      mostrarToast("Carregando inteligência territorial...");
      const { SpatialCrossEngine } = await import("./modules/spatial-cross-engine.js");
      crossEngine = new SpatialCrossEngine();
    } else if (!crossEngine.isLoaded) {
      mostrarToast("Carregando inteligência territorial...");
    }
    await legislationCatalog.ensureReady();
    if (!crossEngine.isLoaded) {
      await crossEngine.ensureInitialized(collectLoadedSpatialDataSources());
    }
    return crossEngine;
  }

  // Registro global protegido para inspeção e testes
  window.GIS = {
    map,
    layerManager,
    attributeModal,
    legislationCatalog,
    floatingPanel,
    opacityManager,
    layerRegistry,
    getCrossEngine: () => crossEngine,
    ensureCrossEngineReady,
    CONFIG: config,
    getPinLocation: () => (pinMarker && map.hasLayer(pinMarker)) ? pinMarker.getLatLng() : null,
    posicionarPin: (lat, lng) => posicionarPin(lat, lng),
    removerPin: () => {
      if (pinMarker) {
        map.removeLayer(pinMarker);
        pinMarker = null;
        atualizarCoordenadas(config.center[0], config.center[1], true);
        mostrarToast("Seleção removida");
      }
    },
    findZoneAtLatLng: (lat, lng) => findZoneAtLatLng(lat, lng),
    activateLayer: async (layerId) => {
      await layerRegistry.ensureLayerLoaded(layerId, true);
    },
    toggleQuickDivergence: async (layerId) => {
      const entry = layerManager.layers.get(layerId);
      const next = !(entry && entry.visible);
      if (next && !layerRegistry.isLoaded(layerId)) {
        await layerRegistry.ensureLayerLoaded(layerId, true);
      } else {
        layerManager.setVisible(layerId, next);
        layerRegistry.syncToggleUI(layerId, next);
      }
      return next;
    }
  };

  // 7. HUD Superior de Coordenadas com Recurso de Cópia
  const coordText = document.getElementById("coord-text");
  const btnCopyCoord = document.getElementById("btn-copy-coord");
  const toastMsg = document.getElementById("toast-msg");
  let ultimaCoordTexto = "";

  function mostrarToast(texto) {
    if (!toastMsg) return;
    toastMsg.textContent = texto;
    toastMsg.classList.add("show");
    setTimeout(() => toastMsg.classList.remove("show"), 2200);
  }

  function formatarCoordenadas(lat, lng) {
    try {
      if (projWgsToUtm) {
        const utm = projWgsToUtm.forward([lng, lat]);
        const utmE = Math.round(utm[0]);
        const utmN = Math.round(utm[1]);
        return `UTM 23S: E ${ptIntFmt.format(utmE)} N ${ptIntFmt.format(utmN)} | ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      }
      return `Lat: ${lat.toFixed(5)}, Long: ${lng.toFixed(5)}`;
    } catch {
      return `Lat: ${lat.toFixed(5)}, Long: ${lng.toFixed(5)}`;
    }
  }

  let _coordRaf = null;
  let _lastCoordTs = 0;
  let _pendingCoord = null;

  function atualizarCoordenadas(lat, lng, immediate = false) {
    if (!coordText) return;
    if (immediate) {
      ultimaCoordTexto = formatarCoordenadas(lat, lng);
      coordText.textContent = ultimaCoordTexto;
      return;
    }
    _pendingCoord = [lat, lng];
    if (_coordRaf !== null) return;
    _coordRaf = requestAnimationFrame((ts) => {
      _coordRaf = null;
      if (ts - _lastCoordTs < 90 && _pendingCoord) {
        return;
      }
      _lastCoordTs = ts;
      if (_pendingCoord) {
        const [pLat, pLng] = _pendingCoord;
        _pendingCoord = null;
        ultimaCoordTexto = formatarCoordenadas(pLat, pLng);
        coordText.textContent = ultimaCoordTexto;
      }
    });
  }

  if (btnCopyCoord) {
    btnCopyCoord.addEventListener("click", () => {
      if (!ultimaCoordTexto) return;
      navigator.clipboard.writeText(ultimaCoordTexto)
        .then(() => mostrarToast("Coordenadas copiadas!"))
        .catch(() => mostrarToast("Não foi possível copiar."));
    });
  }

  atualizarCoordenadas(config.center[0], config.center[1], true);

  // 8. Ferramenta de Seleção de Local no Mapa (Pin Interativo)
  const btnSelectLocation = document.getElementById("btn-gps");
  let modoSelecaoAtivo = false;
  let pinMarker = null;

  function isPointInRing(pt, ring) {
    const [x, y] = pt;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function getRingBBox(ring) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < ring.length; i++) {
      const x = ring[i][0], y = ring[i][1];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    return [minX, minY, maxX, maxY];
  }

  function getFeatureBBox(feat) {
    if (feat._bbox) return feat._bbox;
    const geom = feat.geometry;
    if (!geom) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const acc = (ring) => {
      const b = getRingBBox(ring);
      if (b[0] < minX) minX = b[0];
      if (b[1] < minY) minY = b[1];
      if (b[2] > maxX) maxX = b[2];
      if (b[3] > maxY) maxY = b[3];
    };
    if (geom.type === "Polygon" && geom.coordinates?.[0]) {
      acc(geom.coordinates[0]);
    } else if (geom.type === "MultiPolygon" && geom.coordinates) {
      for (const poly of geom.coordinates) {
        if (poly?.[0]) acc(poly[0]);
      }
    } else {
      return null;
    }
    feat._bbox = [minX, minY, maxX, maxY];
    return feat._bbox;
  }

  function findDivergencesAtLatLng(lat, lng) {
    const hits = [];
    for (const [id, entry] of layerManager.layers.entries()) {
      if (!entry.config?.isDivergencia || !entry.data || !entry.data.features) continue;
      for (const feat of entry.data.features) {
        const geom = feat.geometry;
        if (!geom) continue;
        const bbox = getFeatureBBox(feat);
        if (bbox && (lng < bbox[0] || lng > bbox[2] || lat < bbox[1] || lat > bbox[3])) continue;
        let matched = false;
        if (geom.type === "Polygon") {
          matched = isPointInRing([lng, lat], geom.coordinates[0]);
        } else if (geom.type === "MultiPolygon") {
          for (const poly of geom.coordinates) {
            if (isPointInRing([lng, lat], poly[0])) {
              matched = true;
              break;
            }
          }
        }
        if (matched) {
          hits.push({
            layerId: id,
            layerName: entry.config.name,
            props: feat.properties || {}
          });
        }
      }
    }
    return hits;
  }

  function injectDivergenceSummaryIntoModal(lat, lng, hits) {
    const bodyEl = document.getElementById("modal-body");
    if (!bodyEl) return;
    const svUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lng.toFixed(6)}`;
    const card = document.createElement("div");
    card.className = "dossier-card";
    card.style.borderLeft = hits.length > 0 ? "4px solid #dc2626" : "4px solid #2563eb";
    card.innerHTML = `
      <div class="dossier-card-header" style="justify-content: space-between; flex-wrap: wrap;">
        <span>${hits.length > 0 ? "🚨 Divergências do Plano Diretor 2026 neste Ponto" : "📍 Vistoria Local do Ponto Selecionado"}</span>
        <span class="dossier-badge ${hits.length > 0 ? "dossier-badge-rose" : "dossier-badge-blue"}">${hits.length} achado(s) CIM</span>
      </div>
      ${
        hits.length > 0
          ? hits.map((h) => `
            <div style="margin-bottom:8px;padding:7px 9px;border-radius:6px;background:#fff1f2;border:1px solid #fecdd3;font-size:0.76rem;line-height:1.4;">
              <strong style="color:#9f1239;">${h.props.nome || h.layerName}</strong><br/>
              <span style="color:#334155;">${h.props.explicacao_cidada || ""}</span>
            </div>`).join("")
          : `<p style="font-size:0.76rem;color:#475569;margin-bottom:8px;">Ative os chips de divergência no rodapé do mapa para testar sobreposições adicionais neste ponto.</p>`
      }
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">
        <a class="btn-law-modal-link" style="min-height:44px;display:inline-flex;align-items:center;padding:0 12px;font-size:0.76rem;" href="${svUrl}" target="_blank" rel="noopener noreferrer">📍 Abrir Google Street View aqui ↗</a>
        <a class="btn-law-modal-link" style="min-height:44px;display:inline-flex;align-items:center;padding:0 12px;font-size:0.76rem;background:#1e3a8a;color:#fff;border-color:#1e3a8a;" href="validador/index.html?tab=approval">⚖️ Abrir Estúdio Técnico →</a>
      </div>
    `;
    bodyEl.insertBefore(card, bodyEl.firstChild);
  }

  function findZoneAtLatLng(lat, lng) {
    for (const entry of layerManager.layers.values()) {
      if (!entry.data || !entry.data.features) continue;
      for (const feat of entry.data.features) {
        const geom = feat.geometry;
        if (!geom) continue;
        const bbox = getFeatureBBox(feat);
        if (bbox && (lng < bbox[0] || lng > bbox[2] || lat < bbox[1] || lat > bbox[3])) continue;
        if (geom.type === "Polygon") {
          if (isPointInRing([lng, lat], geom.coordinates[0])) {
            return feat.properties;
          }
        } else if (geom.type === "MultiPolygon") {
          for (const poly of geom.coordinates) {
            if (isPointInRing([lng, lat], poly[0])) {
              return feat.properties;
            }
          }
        }
      }
    }
    return null;
  }

  const pinIcon = L.divIcon({
    className: "selection-pin-marker",
    html: `
      <div class="pin-marker-wrapper" style="display: flex; flex-direction: column; align-items: center; user-select: none;">
        <div class="pin-marker-head" style="background: #dc2626; color: #fff; width: 36px; height: 36px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(220,38,38,0.5), 0 2px 6px rgba(0,0,0,0.3); border: 2.5px solid #ffffff;">
          <span style="transform: rotate(45deg); font-size: 16px;">📍</span>
        </div>
        <div class="pin-marker-pulse" style="width: 14px; height: 14px; background: rgba(220,38,38,0.35); border-radius: 50%; margin-top: -6px;"></div>
      </div>
    `,
    iconSize: [36, 46],
    iconAnchor: [18, 44],
    tooltipAnchor: [0, -44]
  });

  function posicionarPin(lat, lng) {
    if (!pinMarker) {
      pinMarker = L.marker([lat, lng], {
        icon: pinIcon,
        draggable: true,
        autoPan: true,
        autoPanPadding: [50, 50],
        autoPanSpeed: 10,
        title: "Segure e arraste o pino para qualquer ponto do município"
      }).addTo(map);

      pinMarker.bindTooltip("📍 <strong>Segure e arraste</strong> para analisar qualquer ponto", {
        direction: "top",
        offset: [0, -42],
        className: "pin-tooltip",
        opacity: 0.95
      });

      pinMarker.on("dragstart", () => {
        pinMarker.setTooltipContent("📍 Arrastando pelo mapa...");
        pinMarker.openTooltip();
      });

      pinMarker.on("drag", (e) => {
        const pos = e.target.getLatLng();
        atualizarCoordenadas(pos.lat, pos.lng);
      });

      pinMarker.on("dragend", (e) => {
        const pos = e.target.getLatLng();
        atualizarCoordenadas(pos.lat, pos.lng, true);
        pinMarker.setTooltipContent("📍 <strong>Segure e arraste</strong> para analisar qualquer ponto");
        mostrarToast("📍 Ponto ajustado e analisado em todas as camadas!");
      });

      pinMarker.on("click", async (e) => {
        L.DomEvent.stopPropagation(e);
        const pos = pinMarker.getLatLng();
        atualizarCoordenadas(pos.lat, pos.lng, true);

        const activeCross = await ensureCrossEngineReady();
        if (activeCross && typeof activeCross.buildCrossDossierForPoint === "function") {
          const dossier = activeCross.buildCrossDossierForPoint(pos.lat, pos.lng, {
            zoneamentoGeoJson: layerManager.layers.get("zoneamento")?.data || layerManager.layers.get("zoneamento_lc4006")?.data,
            distritosGeoJson: layerManager.layers.get("distritos")?.data,
            apaGeoJson: layerManager.layers.get("apa_itupararanga")?.data
          });
          const zonaKey = dossier?.zoneamento_2006?.sigla || dossier?.zoneamento_2006?.denominacao;
          const legalContext = zonaKey
            ? legislationCatalog.getZoneLegalMetadata(zonaKey)
            : legislationCatalog.getZoneLegalMetadata("Geral");

          if (typeof attributeModal.showMultiLayerDossier === "function") {
            attributeModal.showMultiLayerDossier(dossier, legalContext);
            injectDivergenceSummaryIntoModal(pos.lat, pos.lng, findDivergencesAtLatLng(pos.lat, pos.lng));
            return;
          }
        }

        const zoneProps = findZoneAtLatLng(pos.lat, pos.lng);
        const zonaKey = zoneProps ? (zoneProps.zona || zoneProps.sigla || zoneProps.denominacao) : null;
        const legalContext = zonaKey
          ? legislationCatalog.getZoneLegalMetadata(zonaKey)
          : legislationCatalog.getZoneLegalMetadata("Geral");

        const modalTitle = zoneProps
          ? `Local: ${zoneProps.denominacao || zoneProps.zona}`
          : "Local Selecionado no Mapa";

        const baseProps = {
          "Latitude": pos.lat.toFixed(6),
          "Longitude": pos.lng.toFixed(6),
          "Coordenadas Projetadas": formatarCoordenadas(pos.lat, pos.lng),
          "Sistema de Referência": "SIRGAS 2000 (EPSG: 31983)",
          ...(zoneProps ? { "Zona Identificada": zoneProps.zona, "Denominação": zoneProps.denominacao || zoneProps.zona } : {})
        };

        if (legalContext && typeof attributeModal.showZoneLegalDetails === "function") {
          attributeModal.showZoneLegalDetails(modalTitle, baseProps, legalContext);
        } else {
          attributeModal.show(modalTitle, baseProps);
        }
      });
    } else {
      pinMarker.setLatLng([lat, lng]);
    }

    atualizarCoordenadas(lat, lng);
    mostrarToast("Local selecionado!");
  }

  if (btnSelectLocation) {
    btnSelectLocation.addEventListener("click", () => {
      modoSelecaoAtivo = !modoSelecaoAtivo;
      btnSelectLocation.classList.toggle("active-fab", modoSelecaoAtivo);
      btnSelectLocation.setAttribute("aria-pressed", String(modoSelecaoAtivo));

      if (modoSelecaoAtivo) {
        if (!pinMarker) {
          const center = map.getCenter();
          posicionarPin(center.lat, center.lng);
        } else {
          map.panTo(pinMarker.getLatLng(), { animate: true });
        }
        mostrarToast("Clique no mapa ou arraste o pino para selecionar");
      } else {
        if (pinMarker) {
          map.removeLayer(pinMarker);
          pinMarker = null;
          atualizarCoordenadas(config.center[0], config.center[1], true);
          mostrarToast("Seleção removida");
        }
      }
    });
  }

  map.on("click", async (e) => {
    if (modoSelecaoAtivo) {
      posicionarPin(e.latlng.lat, e.latlng.lng);
      return;
    }
    atualizarCoordenadas(e.latlng.lat, e.latlng.lng, true);
    const rasterHit = layerManager.lookupRasterFeatureAt(e.latlng.lat, e.latlng.lng);
    if (rasterHit) {
      await legislationCatalog.ensureReady();
      const props = rasterHit.properties || {};
      const title = props.nome || props.nome_classe || props.classe || rasterHit.entry.config.name;
      const zonaKey = props.zona || props.sigla || props.denominacao || props.codigo_classe || props.classe;
      const legalContext = legislationCatalog.getZoneLegalMetadata(zonaKey);
      if (legalContext && typeof attributeModal.showZoneLegalDetails === "function") {
        attributeModal.showZoneLegalDetails(title, props, legalContext);
      } else {
        attributeModal.show(title, props);
      }
    }
  });

  if (!window.matchMedia || window.matchMedia("(pointer: fine)").matches) {
    map.on("mousemove", (e) => {
      if (!modoSelecaoAtivo && !pinMarker) {
        atualizarCoordenadas(e.latlng.lat, e.latlng.lng);
      }
    });
  }

  // 9. Seletor de Basemaps
  const basemapChips = document.querySelectorAll(".basemap-chip");
  basemapChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      basemapChips.forEach((c) => {
        c.classList.remove("active");
        c.setAttribute("aria-checked", "false");
      });
      chip.classList.add("active");
      chip.setAttribute("aria-checked", "true");

      const chosen = chip.getAttribute("data-basemap");
      Object.keys(basemaps).forEach((key) => {
        if (map.hasLayer(basemaps[key])) map.removeLayer(basemaps[key]);
      });
      if (basemaps[chosen]) basemaps[chosen].addTo(map);
    });
  });

  // Tecla Escape fecha modais e painel flutuante
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (attributeModal && attributeModal.isOpen && attributeModal.isOpen()) {
        attributeModal.hide();
      }
      if (floatingPanel && floatingPanel.isOpen()) {
        floatingPanel.close();
      }
      if (isLegendOpen()) {
        closeActiveLegend();
      }
    }
  });

  // 11. Centralizar São Roque
  const btnReset = document.getElementById("btn-reset-zoom");
  if (btnReset) {
    btnReset.addEventListener("click", () => {
      map.setView(config.center, config.defaultZoom, { animate: true });
    });
  }

  // 12. Inicializar Acordeões de Legenda
  // Configura todos os acordeões de legenda para permitir expandir/colapsar
  const legendAccordions = document.querySelectorAll('.legend-accordion');
  legendAccordions.forEach(accordion => {
    const toggle = accordion.querySelector('.legend-toggle');
    const content = accordion.querySelector('.zone-legend-grid');
    
    if (toggle && content) {
      toggle.addEventListener('click', () => {
        const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
        const newState = !isExpanded;
        
        toggle.setAttribute('aria-expanded', String(newState));
        content.setAttribute('aria-hidden', String(!newState));
        
        // Atualiza o texto e ícone do botão
        const toggleText = toggle.querySelector('.legend-toggle-text');
        const toggleIcon = toggle.querySelector('.legend-icon');
        
        if (toggleText) {
          toggleText.textContent = newState ? '📊 Ocultar Legenda' : '📊 Ver Legenda';
        }
        if (toggleIcon) {
          toggleIcon.textContent = newState ? '▲' : '▼';
        }
        
        // Animação
        if (newState) {
          content.style.maxHeight = content.scrollHeight + 'px';
          content.style.opacity = '1';
        } else {
          content.style.maxHeight = '0';
          content.style.opacity = '0';
        }
      });
    }
  });

  // 13. Carregar Camadas Dinamicamente usando LayerRegistry (Lazy-Loading Mobile-First)
  console.log("[*] Iniciando carregamento sob demanda das camadas...");

  const urlParams = new URLSearchParams(window.location.search);
  const rawCamadas = (urlParams.get("camada") || urlParams.get("camadas") || "").trim();
  const forceVisibleIds = rawCamadas
    ? rawCamadas.split(",").map((s) => s.trim()).filter(Boolean)
    : null;

  if (config.layers && config.layers.length > 0) {
    await layerRegistry.loadLayersFromConfig(config.layers, {
      autoRegisterOpacity: true,
      forceVisibleIds
    });
    renderActiveLegend();
    console.log("[*] Registro de camadas concluído!");
  } else {
    renderActiveLegend();
    console.warn("[!] Nenhuma camada configurada para carregamento.");
  }

  // Conecta faixa rápida mobile-first de divergências (chips na zona do polegar)
  document.querySelectorAll("[data-quick-layer]").forEach((chip) => {
    const layerId = chip.getAttribute("data-quick-layer");
    const entry = layerManager.layers.get(layerId);
    const initialVis = Boolean(entry && entry.visible);
    chip.classList.toggle("active", initialVis);
    chip.setAttribute("aria-pressed", String(initialVis));
    chip.addEventListener("click", async () => {
      chip.disabled = true;
      try {
        const cur = layerManager.layers.get(layerId);
        const wantVisible = !(cur && cur.visible);
        if (wantVisible && !layerRegistry.isLoaded(layerId)) {
          mostrarToast("Carregando camada CIM...");
          await layerRegistry.ensureLayerLoaded(layerId, true);
        } else {
          layerManager.setVisible(layerId, wantVisible);
          layerRegistry.syncToggleUI(layerId, wantVisible);
        }
      } finally {
        chip.disabled = false;
      }
    });
  });

  // Mantém chips rápidos e legenda ativa sincronizados
  layerManager.subscribe((eventName, entry) => {
    if (eventName === "visibilityChanged" && entry && entry.config) {
      layerRegistry.syncToggleUI(entry.config.id, entry.visible);
      renderActiveLegend();
    } else if (eventName === "loaded") {
      renderActiveLegend();
    } else if (eventName === "loadError" && entry?.config) {
      mostrarToast(`Erro ao carregar ${entry.config.name || entry.config.id}`);
    }
  });

  // Deep-link de coordenadas ou enquadramento automático da camada solicitada via URL
  const qLat = parseFloat(urlParams.get("lat"));
  const qLng = parseFloat(urlParams.get("lng"));
  const qZoom = parseInt(urlParams.get("z") || urlParams.get("zoom") || "14", 10);
  if (Number.isFinite(qLat) && Number.isFinite(qLng)) {
    map.setView([qLat, qLng], Number.isFinite(qZoom) ? qZoom : 14, { animate: true });
    posicionarPin(qLat, qLng);
  } else if (forceVisibleIds && forceVisibleIds.length > 0) {
    const targetBounds = layerManager.getBounds(forceVisibleIds[0]);
    if (targetBounds && targetBounds.isValid && targetBounds.isValid()) {
      map.fitBounds(targetBounds, { padding: [36, 36], maxZoom: 15 });
    }
  }

  console.log("[*] São Roque GIS Hub: Interface imersiva full-screen Mobile-First ativa.");
});
