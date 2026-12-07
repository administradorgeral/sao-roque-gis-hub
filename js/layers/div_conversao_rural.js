import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divConversaoRuralConfig = createDivergenceLayerConfig({
  id: "div-conversao-rural",
  name: "Conversão Rural→Urbano (2.357,43 ha) & Proteção PDA (1.323,30 ha)",
  url: "data/div_conversao_rural_urbano_pda_web.geojson",
  cor: "#d97706",
  defaultVisible: false,
  defaultOpacity: 0.68,
  weight: 1.8,
  description: "Comparação 2006 × PL 2026: 2.357,43 ha convertidos a uso não rural (saldo líquido 1.424,35 ha após reversão de 933,08 ha a Rural), com 1.323,30 ha sobre zonas de proteção ambiental do PDA (LC 103/2020).",
  marcoLegal: "LC 39/40-2006 × PLCs 03/04-2026 + PDA (LC 103/2020) + Estatuto da Cidade Art. 42-B",
  tags: ["conversao_rural", "pda_2019", "saneamento"],
});

export default divConversaoRuralConfig;
