import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divRiscoCarta13Config = createDivergenceLayerConfig({
  id: "div-risco-carta13",
  name: "Manchas Prioritárias Carta XIII (746,35 ha — triagem)",
  url: "data/div_conflito_risco_carta13_web.geojson",
  cor: "#db2777",
  defaultVisible: false,
  defaultOpacity: 0.75,
  weight: 2.0,
  description: "Triagem das manchas magenta das 22 áreas prioritárias da Carta XIII (746,35 ha, com 59,35 ha sobre conversão rural→urbano; não equivale automaticamente a setor R3/R4 oficial do IPT).",
  marcoLegal: "Lei Fed. 12.608/2012 (PNPDEC) + Estatuto da Cidade Arts. 42-A e 42-B + PGRI Ribeirão Guaçu 2024",
  tags: ["carta_xiii", "risco", "enchentes", "deslizamentos"],
});

export default divRiscoCarta13Config;
