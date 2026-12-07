import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divZonas50100mConfig = createDivergenceLayerConfig({
  id: "div-zonas-50-100m",
  name: "ZUEs 50m–100m fora da Mancha Urbana IBGE (1.141,71 ha)",
  url: "data/div_zonas_50_100m_fora_mancha_web.geojson",
  cor: "#dc2626",
  defaultVisible: true,
  defaultOpacity: 0.72,
  weight: 2.2,
  description: "92,5% das ZUEs Ocupação Estratégica e Desenvolvimento Econômico (Gabarito 50m na Emenda 03 / Altura máx. 100m) situam-se fora da mancha urbana consolidada IBGE (embora coincidam com a ZPDS do PDA).",
  marcoLegal: "PLC 04/2026 Anexo I + Emenda 03/2026 + PLC 03/2026 Art. 49 + Estatuto da Cidade Art. 42-B",
  tags: ["50m_100m", "zue", "fora_mancha_ibge"],
});

export default divZonas50100mConfig;
