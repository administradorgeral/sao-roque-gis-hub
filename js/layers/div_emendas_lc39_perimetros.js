import { createDivergenceLayerConfig } from "./div_layer_factory.js";

export const divEmendasLc39PerimetrosConfig = createDivergenceLayerConfig({
  id: "div-emendas-lc39-perimetros",
  name: "Perímetros das Emendas ao PLC 03 (Raio 3 km UC + OUC ZUEs)",
  url: "data/div_emendas_lc39_perimetros_web.geojson",
  cor: "#16a34a",
  defaultVisible: false,
  defaultOpacity: 0.55,
  weight: 2.2,
  dashArray: "6, 4",
  description:
    "Sobreposição territorial das Emendas ao PLC 03/2026: (1) Raio de 3 km no entorno do PNMSR Mata da Câmara (4.835,33 ha = 15,8% do município) com EIV/CONDEMA/audiência pela Emenda 04/PLC 03 (com efeito colateral no Art. 15 § 2º SABESP e Art. 14); e (2) ZUEs Econômica e Estratégica (1.234,89 ha) sujeitas à OUC e outorga AEIU 7 Mombaça (Emendas 02/03/05 PLC 03) — onde a Emenda 08/PLC 03 suprime a salvaguarda PBZPA 10 km no Art. 68 § 1º.",
  marcoLegal: "Emendas 02, 03, 04, 05 e 08/2026 (PLC 03/2026) + Emenda 03/PLC 04 + Lei Mun. 6.171/2025 + SNUC",
  tags: ["emendas_plc03", "mata_da_camara_3km", "ouc_zues", "lgpd_clean"],
});

export default divEmendasLc39PerimetrosConfig;
