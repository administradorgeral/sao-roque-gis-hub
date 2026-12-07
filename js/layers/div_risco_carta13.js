import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divRiscoCarta13Config = createDivergenceLayerConfig({
  id: "div-risco-carta13",
  name: "Manchas de Risco Carta XIII (746,35 ha / 59,35 ha em Conversão)",
  url: "data/div_conflito_risco_carta13_web.geojson",
  cor: "#db2777",
  defaultVisible: false,
  defaultOpacity: 0.75,
  weight: 2.0,
  description: "Reconstrução vetorial de manchas de risco hidrológico e geotécnico da Carta XIII (746,35 ha), destacando 59,35 ha sobre áreas convertidas de rural para urbano.",
  marcoLegal: "Lei Fed. 12.608/2012 (PNPDEC) + Estatuto da Cidade Art. 42-A + PGRI Ribeirão Guaçu 2024",
  tags: ["carta_xiii", "risco", "enchentes", "deslizamentos"],
});

export default divRiscoCarta13Config;
