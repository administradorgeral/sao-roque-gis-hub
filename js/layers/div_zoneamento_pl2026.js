import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divZoneamentoPl2026Config = createDivergenceLayerConfig({
  id: "div-zoneamento-pl2026",
  name: "Zoneamento Proposto PL 2026 Completo (KMZ Protocolado · 13 Zonas)",
  url: "data/div_zoneamento_pl2026_web.geojson",
  cor: "#ea580c",
  defaultVisible: false,
  defaultOpacity: 0.52,
  weight: 1.4,
  description: "Mapa integral do zoneamento protocolado (30.699,40 ha em 13 classes): inclui ZUEs 50m–100m, ZUPA (TO 10%→25% e CA 0,2→0,5, +150%) e Macrozona Rural.",
  marcoLegal: "KMZ Protocolado PLCs 03 e 04/2026 + 13 Emendas (01–08/PLC 03 + 01–05/PLC 04)",
  tags: ["zoneamento_2026", "zupa", "gabarito"],
});

export default divZoneamentoPl2026Config;
