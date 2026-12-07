import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divConversaoRuralConfig = createDivergenceLayerConfig({
  id: "div-conversao-rural",
  name: "Conversão Rural→Urbano (2.357,43 ha) & Avanço PDA (1.323,30 ha)",
  url: "data/div_conversao_rural_urbano_pda_web.geojson",
  cor: "#d97706",
  defaultVisible: false,
  defaultOpacity: 0.68,
  weight: 1.8,
  description: "Comparação LC 40/2006 × PL 2026: 2.357,43 ha de área rural convertidos em urbana/expansão, sendo 1.323,30 ha sobre zonas de proteção do PDA 2019 sem esgoto.",
  marcoLegal: "LC 39/40-2006 × PLCs 03/04-2026 + PDA 2019 + Lei Fed. 14.026/2020 (Saneamento)",
  tags: ["conversao_rural", "pda_2019", "saneamento"],
});

export default divConversaoRuralConfig;
