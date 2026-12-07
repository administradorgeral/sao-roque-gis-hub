/**
 * Factory compartilhada para as camadas de Divergência do Plano Diretor 2026 (Auditoria CIM).
 */

export function createDivergenceLayerConfig(spec) {
  const {
    id,
    name,
    url,
    cor,
    description,
    marcoLegal = "Auditoria CIM / PLCs 03 e 04-2026 / Estatuto da Cidade (Lei Fed. 10.257/2001)",
    defaultVisible = false,
    defaultOpacity = 0.72,
    weight = 2.0,
    dashArray = null,
    tags = [],
  } = spec;

  return {
    id,
    name,
    categoria: "Divergências Plano Diretor 2026 (CIM)",
    esfera: "Auditoria Técnica / Multiesfera",
    orgao: "Auditoria Espacial CIM · Sistema Cidadão São Roque",
    marco_legal: marcoLegal,
    escala: "1:10.000 (SIRGAS 2000 UTM 23S)",
    url,
    defaultVisible,
    defaultOpacity,
    cor,
    weight,
    description,
    isDivergencia: true,
    tags: ["divergencia_cim", "plano_diretor_2026", ...tags],
    style: (feature) => {
      const props = feature?.properties || {};
      const featCor = props.cor_hex || cor;
      return {
        color: props.cor_borda || featCor,
        weight,
        opacity: 0.95,
        fillColor: featCor,
        fillOpacity: defaultOpacity * 0.72,
        dashArray,
      };
    },
  };
}
