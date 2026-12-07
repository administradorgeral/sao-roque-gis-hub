import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divZonas50100mConfig = createDivergenceLayerConfig({
  id: "div-zonas-50-100m",
  name: "ZUEs 50m–100m fora da Mancha Urbana IBGE (1.141,71 ha)",
  url: "data/div_zonas_50_100m_fora_mancha_web.geojson",
  cor: "#dc2626",
  defaultVisible: true,
  defaultOpacity: 0.72,
  weight: 2.2,
  description: "92,5% das ZUEs Ocupação Estratégica e Desenvolvimento Econômico (Gabarito 50m / Alt. máx. 100m / CA 0,9 / AV OE 10% na Emenda 03/PLC 04) situam-se fora da mancha urbana consolidada IBGE (coincidem com ZPDS do PDA). Emenda 08/PLC 03 suprime a salvaguarda PBZPA 10 km do Aeroporto Catarina no Art. 68 § 1º.",
  marcoLegal: "PLC 04/2026 Anexo I + Emenda 03/PLC 04 + Emendas 02/03/05/08 PLC 03 + Estatuto da Cidade Art. 42-B",
  tags: ["50m_100m", "zue", "fora_mancha_ibge"],
});

export default divZonas50100mConfig;
