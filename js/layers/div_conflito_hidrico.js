import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divConflitoHidricoConfig = createDivergenceLayerConfig({
  id: "div-conflito-hidrico",
  name: "Áreas Hídricas na Conversão: APP & AHS (512,55 ha união)",
  url: "data/div_conflito_hidrico_app_web.geojson",
  cor: "#0284c7",
  defaultVisible: false,
  defaultOpacity: 0.72,
  weight: 1.8,
  description: "União real de 512,55 ha sem dupla contagem: 409,89 ha de APP representada e 508,70 ha de Áreas Hidrologicamente Sensíveis (AHS — PDA), com 406,04 ha sobrepostos.",
  marcoLegal: "Código Florestal Art. 4º + PDA (LC 103/2020) + APA Itupararanga (Lei Est. 11.579/2003) + STJ Tema 1010",
  tags: ["app_30m", "ahs", "hidrografia", "mananciais"],
});

export default divConflitoHidricoConfig;
