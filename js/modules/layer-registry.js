/**
 * Módulo: Registro Dinâmico de Camadas (Mobile-First Lazy Loading)
 * Registra metadados, toggles e controles de opacidade imediatamente e baixa o GeoJSON
 * sob demanda apenas quando a camada estiver visível por padrão ou for ativada pelo usuário.
 */

export class LayerRegistry {
  constructor(layerManager, attributeModal, opacityManager) {
    this.layerManager = layerManager;
    this.attributeModal = attributeModal;
    this.opacityManager = opacityManager;
    this.loadedLayers = new Set();
    this.layerConfigs = new Map();
    this.loadingPromises = new Map();
    this.toggleElements = new Map();
  }

  /**
   * Registra todas as camadas a partir de um array de configurações e carrega
   * inicialmente apenas as marcadas como visíveis (ou solicitadas via URL).
   */
  async loadLayersFromConfig(layerConfigs, options = {}) {
    const { autoRegisterOpacity = true, forceVisibleIds = null } = options;
    const hasUrlOverride = Array.isArray(forceVisibleIds) && forceVisibleIds.length > 0;
    const overrideSet = hasUrlOverride ? new Set(forceVisibleIds) : null;

    const initialLoads = [];
    for (const config of layerConfigs) {
      this.layerConfigs.set(config.id, { ...config });
      const effectiveConfig = this.layerConfigs.get(config.id);
      if (hasUrlOverride) {
        effectiveConfig.defaultVisible = overrideSet.has(config.id) || config.id === "territorio_municipal";
      }

      await this.layerManager.registerLayer(effectiveConfig);
      this.setupVisibilityToggle(effectiveConfig);
      this.setupFitBoundsButton(effectiveConfig);
      if (autoRegisterOpacity && this.opacityManager) {
        this.registerOpacityControl(effectiveConfig);
      }

      if (effectiveConfig.defaultVisible && !this.loadedLayers.has(effectiveConfig.id)) {
        initialLoads.push(this.ensureLayerLoaded(effectiveConfig.id, true));
      }
    }

    return Promise.all(initialLoads);
  }

  /**
   * Garante que uma camada teve seu GeoJSON/Raster baixado antes de ficar visível.
   */
  async ensureLayerLoaded(layerId, makeVisible = true) {
    const config = this.layerConfigs.get(layerId);
    if (!config) return null;

    if (this.loadedLayers.has(layerId)) {
      if (makeVisible !== null) {
        this.layerManager.setVisible(layerId, Boolean(makeVisible));
        this.syncToggleUI(layerId, Boolean(makeVisible));
      }
      return this.layerManager.layers.get(layerId);
    }

    if (this.loadingPromises.has(layerId)) {
      const entry = await this.loadingPromises.get(layerId);
      if (makeVisible !== null) {
        this.layerManager.setVisible(layerId, Boolean(makeVisible));
        this.syncToggleUI(layerId, Boolean(makeVisible));
      }
      return entry;
    }

    this._setLoadingState(layerId, true);
    const styleFn = this.createStyleFunction(config);
    const loadPromise = this.layerManager
      .loadGeoJSONLayer(config.id, config.url, styleFn)
      .then((entry) => {
        this.loadedLayers.add(layerId);
        const savedOpacity = this.opacityManager ? this.opacityManager.getOpacity(layerId) : config.defaultOpacity;
        if (typeof savedOpacity === "number") {
          this.layerManager.setOpacity(layerId, savedOpacity);
        }
        if (makeVisible !== null) {
          this.layerManager.setVisible(layerId, Boolean(makeVisible));
          this.syncToggleUI(layerId, Boolean(makeVisible));
        }
        return entry;
      })
      .catch((err) => {
        console.error(`[LayerRegistry] Erro ao carregar camada ${layerId}:`, err);
        this.syncToggleUI(layerId, false);
        return null;
      })
      .finally(() => {
        this.loadingPromises.delete(layerId);
        this._setLoadingState(layerId, false);
      });

    this.loadingPromises.set(layerId, loadPromise);
    return loadPromise;
  }

  async loadLayer(config, options = {}) {
    return this.loadLayersFromConfig([config], options);
  }

  createStyleFunction(config) {
    if (typeof config.style === "function") {
      return config.style;
    }
    return (feature) => {
      const color = feature.properties?.cor_hex || feature.properties?.cor || config.cor || config.defaultColor || "#2563eb";
      const weight = config.weight || 2;
      const opacity = config.defaultOpacity || 1.0;

      return {
        color,
        weight,
        fillColor: color,
        fillOpacity: opacity * 0.75,
        opacity: 0.95,
      };
    };
  }

  syncToggleUI(layerId, checked) {
    const toggle = this.toggleElements.get(layerId);
    if (toggle) {
      toggle.checked = Boolean(checked);
    }
    document.querySelectorAll(`[data-quick-layer="${layerId}"]`).forEach((chip) => {
      chip.classList.toggle("active", Boolean(checked));
      chip.setAttribute("aria-pressed", String(Boolean(checked)));
    });
  }

  setupVisibilityToggle(config) {
    const possibleIds = [
      `toggle-${config.id}`,
      `toggle-${config.id.replace(/_/g, "-")}`,
      `toggle-${config.id.replace(/pmd2006/g, "")}`,
    ];

    let toggle = null;
    for (const id of possibleIds) {
      toggle = document.getElementById(id);
      if (toggle) break;
    }

    if (toggle && toggle instanceof HTMLInputElement) {
      this.toggleElements.set(config.id, toggle);
      toggle.checked = Boolean(config.defaultVisible);
      toggle.addEventListener("change", async (e) => {
        const wantVisible = Boolean(e.target.checked);
        if (wantVisible && !this.loadedLayers.has(config.id)) {
          await this.ensureLayerLoaded(config.id, true);
        } else {
          this.layerManager.setVisible(config.id, wantVisible);
          this.syncToggleUI(config.id, wantVisible);
        }
      });
    } else {
      console.warn(`[LayerRegistry] Toggle não encontrado para ${config.id}. IDs tentados: ${possibleIds.join(", ")}`);
    }
  }

  setupFitBoundsButton() {
    // Mantido por compatibilidade com chamadores existentes.
  }

  registerOpacityControl(config) {
    if (!this.opacityManager) return;

    const possibleIds = [
      `opacity-${config.id}`,
      `opacity-${config.id.replace(/_/g, "-")}`,
      `opacity-${config.id.replace(/pmd2006/g, "")}`,
    ];

    let slider = null;
    for (const id of possibleIds) {
      slider = document.getElementById(id);
      if (slider) break;
    }

    if (slider) {
      const initialValue = config.defaultOpacity || 0.55;
      this.opacityManager.registerControl(config.id, slider, initialValue);
    } else {
      console.warn(`[LayerRegistry] Slider de opacidade não encontrado para ${config.id}`);
    }
  }

  async unloadLayer(layerId) {
    if (!this.loadedLayers.has(layerId)) return;
    if (this.opacityManager) {
      this.opacityManager.unregisterControl(layerId);
    }
    this.layerManager.setVisible(layerId, false);
    this.loadedLayers.delete(layerId);
    this.syncToggleUI(layerId, false);
  }

  async reloadLayer(layerId, newConfig = null) {
    const config = newConfig || this.getLayerConfig(layerId);
    if (!config) return;
    await this.unloadLayer(layerId);
    await this.loadLayer(config);
  }

  getLayerConfig(layerId) {
    return this.layerConfigs.get(layerId) || null;
  }

  isLoaded(layerId) {
    return this.loadedLayers.has(layerId);
  }

  _setLoadingState(layerId, isLoading) {
    const toggle = this.toggleElements.get(layerId);
    const card = toggle ? toggle.closest(".layer-card") : null;
    if (card) {
      card.classList.toggle("is-loading", Boolean(isLoading));
      card.setAttribute("aria-busy", String(Boolean(isLoading)));
    }
    document.querySelectorAll(`[data-quick-layer="${layerId}"]`).forEach((chip) => {
      chip.classList.toggle("is-loading", Boolean(isLoading));
      chip.setAttribute("aria-busy", String(Boolean(isLoading)));
    });
  }

  getVisibleLayers() {
    const visible = [];
    for (const entry of this.layerManager.layers.values()) {
      if (entry.visible) visible.push(entry);
    }
    return visible;
  }

  getLoadedLayers() {
    return new Set(this.loadedLayers);
  }

  async clearAll() {
    for (const layerId of Array.from(this.loadedLayers)) {
      await this.unloadLayer(layerId);
    }
  }
}
