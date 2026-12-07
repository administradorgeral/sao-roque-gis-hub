import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divMataCamaraPublicoConfig = createDivergenceLayerConfig({
  id: "div-mata-camara-publico",
  name: "PNMSR Mata da Câmara & Amortecimento 500m (Limite Público)",
  url: "data/div_mata_camara_publico_web.geojson",
  cor: "#15803d",
  defaultVisible: false,
  defaultOpacity: 0.65,
  weight: 2.2,
  dashArray: "5, 4",
  description: "Perímetro público da Unidade de Conservação de Proteção Integral (120,04 ha) e sua Zona de Amortecimento externa de 500m (427,92 ha). Sem dados pessoais LGPD.",
  marcoLegal: "SNUC (Lei Fed. 9.985/2000) + Lei Mun. 2.499/1999 + Resolução CONAMA 428/2010",
  tags: ["mata_da_camara", "uc", "zona_amortecimento", "lgpd_clean"],
});

export default divMataCamaraPublicoConfig;
