import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divConflitoHidricoConfig = createDivergenceLayerConfig({
  id: "div-conflito-hidrico",
  name: "Sobreposição Hídrica: APP 30m (409,89 ha) & AHS (508,70 ha)",
  url: "data/div_conflito_hidrico_app_web.geojson",
  cor: "#0284c7",
  defaultVisible: false,
  defaultOpacity: 0.72,
  weight: 1.8,
  description: "Áreas de Preservação Permanente hídrica de 30m (409,89 ha) e Áreas Hidromórficas Suscetíveis (508,70 ha) interceptadas pelo novo zoneamento.",
  marcoLegal: "Código Florestal Art. 4º (Lei Fed. 12.651/2012) + APA Itupararanga (Lei Est. 11.579/2003) + STJ Tema 1010",
  tags: ["app_30m", "ahs", "hidrografia", "mananciais"],
});

export default divConflitoHidricoConfig;
