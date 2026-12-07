import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divPlVsAudienciasConfig = createDivergenceLayerConfig({
  id: "div-pl-vs-audiencias",
  name: "Divergência Mapa do PL Protocolado × Audiências (37,93 ha)",
  url: "data/div_diferenca_pl_vs_audiencias_web.geojson",
  cor: "#e11d48",
  defaultVisible: false,
  defaultOpacity: 0.80,
  weight: 2.4,
  dashArray: "6, 3",
  description: "Diferença geométrica externa entre o KMZ protocolado na Câmara e o KMZ levado às Audiências Públicas: 36,49 ha só no PL e 1,44 ha só nas audiências (total 37,93 ha).",
  marcoLegal: "Estatuto da Cidade Art. 40 §4º I + ADI 6.453/SP (gestão democrática e transparência cartográfica)",
  tags: ["audiencias_publicas", "kmz_pl", "divergencia_mapa"],
});

export default divPlVsAudienciasConfig;
