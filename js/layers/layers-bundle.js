/**
 * Bundle Unificado das 40 Camadas do São Roque GIS Hub (Gerado automaticamente).
 * Elimina 42 requisições ESM sequenciais no carregamento inicial do mapa.
 */

/**
 * Factory compartilhada para as camadas de Divergência do Plano Diretor 2026 (Auditoria CIM).
 */

function createDivergenceLayerConfig(spec) {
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

// --- div_zonas_50_100m.js ---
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

// --- div_conversao_rural.js ---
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

// --- div_conflito_hidrico.js ---
export const divConflitoHidricoConfig = createDivergenceLayerConfig({
  id: "div-conflito-hidrico",
  name: "Áreas Hídricas na Conversão: APP & AHS (512,55 ha união)",
  url: "data/div_conflito_hidrico_app_web.geojson",
  cor: "#0284c7",
  defaultVisible: false,
  defaultOpacity: 0.72,
  weight: 1.8,
  description: "União real de 512,55 ha sem dupla contagem: 409,89 ha de APP representada e 508,70 ha de Áreas Hidrologicamente Sensíveis (AHS — PDA), com 406,04 ha sobrepostos. Emenda 01/PLC 03 restringe redução de APP em área consolidada a córregos canalizados (Art. 78 § 1º segue aberto; Lei 14.285/2021 aguarda ADI 7146/STF).",
  marcoLegal: "Código Florestal Art. 4º + Emenda 01/PLC 03 + ADI 7146/STF + PDA (LC 103/2020) + LCE/SP 1.413/2024 (SP-ÁGUAS)",
  tags: ["app_30m", "ahs", "hidrografia", "mananciais"],
});

// --- div_risco_carta13.js ---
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

// --- div_pl_vs_audiencias.js ---
export const divPlVsAudienciasConfig = createDivergenceLayerConfig({
  id: "div-pl-vs-audiencias",
  name: "Divergência Mapa do PL Protocolado × Audiências (37,93 ha)",
  url: "data/div_diferenca_pl_vs_audiencias_web.geojson",
  cor: "#e11d48",
  defaultVisible: false,
  defaultOpacity: 0.80,
  weight: 2.4,
  dashArray: "6, 3",
  description: "Diferença geométrica externa entre o KMZ protocolado na Câmara e o KMZ levado às Audiências Públicas: 36,49 ha só no PL e 1,44 ha só nas audiências (total 37,93 ha).",
  marcoLegal: "Estatuto da Cidade Art. 40 §4º I + ADI 6.453/SP (gestão democrática e transparência cartográfica)",
  tags: ["audiencias_publicas", "kmz_pl", "divergencia_mapa"],
});

// --- div_zoneamento_pl2026.js ---
export const divZoneamentoPl2026Config = createDivergenceLayerConfig({
  id: "div-zoneamento-pl2026",
  name: "Zoneamento Proposto PL 2026 Completo (KMZ Protocolado · 13 Zonas)",
  url: "data/div_zoneamento_pl2026_web.geojson",
  cor: "#ea580c",
  defaultVisible: false,
  defaultOpacity: 0.52,
  weight: 1.4,
  description: "Mapa integral do zoneamento protocolado (30.699,40 ha em 13 classes): inclui ZUE-AI (144,94 ha, ausente da lei), ZUPA (TO 10%→25% / CA 0,2→0,5, +150%), ZUE-IT (500 m² Emenda 05/PLC 04; AV 20%), ZUE-CM (AV 30%) e Macrozona Rural (Emenda 08/PLC 03 suprime PBZPA 10 km no Art. 68 § 1º).",
  marcoLegal: "KMZ Protocolado PLCs 03 e 04/2026 + 13 Emendas (01–08/PLC 03 + 01–05/PLC 04)",
  tags: ["zoneamento_2026", "zupa", "gabarito"],
});

// --- div_mata_camara_publico.js ---
export const divMataCamaraPublicoConfig = createDivergenceLayerConfig({
  id: "div-mata-camara-publico",
  name: "PNMSR Mata da Câmara & Amortecimento 500m (Limite Público)",
  url: "data/div_mata_camara_publico_web.geojson",
  cor: "#15803d",
  defaultVisible: false,
  defaultOpacity: 0.65,
  weight: 2.2,
  dashArray: "5, 4",
  description: "Perímetro público da Unidade de Conservação de Proteção Integral (120,04 ha) e sua Zona de Amortecimento externa de 500m (427,92 ha). Emenda 04/PLC 03 cria EIV/CONDEMA em 3 km (suprimindo certidão SABESP no Art. 15 § 2º e estendendo EIA/RIMA ao Art. 14); Emenda 05/PLC 04 reforça Planos de Manejo/órgão gestor (Art. 35 §§ 3º–7º). Sem dados LGPD.",
  marcoLegal: "SNUC (Lei Fed. 9.985/2000) + Lei Mun. 2.499/1999 + CONAMA 428/2010 + Emendas 04 e 06/PLC 03 + Emenda 05/PLC 04",
  tags: ["mata_da_camara", "uc", "zona_amortecimento", "lgpd_clean"],
});

// --- div_emendas_lc39_perimetros.js ---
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

// --- territorio_municipal.js ---
/**
 * Camada: Território Municipal (Estância Turística de São Roque)
 * Limite Municipal Contínuo Oficial (IBGE Censo 2022 - Cód. 3550605)
 * Base de Governança, Plano Diretor (LC 39/06) e Regime de Estância Turística (Lei Estadual nº 6.899/90 / LCE nº 1.261/15 / LC nº 140/25)
 * Vetor Nativo de Alta Precisão (SIRGAS 2000 UTM 23S) - 30.701,47 ha / 115,35 km de Perímetro
 */

export const territorioMunicipalConfig = {
  id: "territorio_municipal",
  name: "Território Municipal (Estância Turística)",
  categoria: "Planejamento Urbano e Governança Municipal",
  esfera: "Municipal / Estadual",
  orgao: "Prefeitura da Estância Turística de São Roque / IBGE (Cód. 3550605)",
  marco_legal: "Lei Orgânica nº 1.801/90, Lei Estadual nº 6.899/90, LCE nº 1.261/15, LC nº 39/06, LC nº 140/25, Lei nº 2.871/04",
  escala: "1:50.000",
  url: "data/territorio_municipal_sao_roque_web.geojson",
  defaultVisible: true,
  defaultOpacity: 0.85,
  cor: "#D4AF37",
  weight: 2.2,
  description: "Contorno municipal oficial contínuo (30.701,47 ha / 115,35 km de perímetro) · Regime Jurídico de Estância Turística, DADETUR, Plano Diretor (LC 39/06) e PDTur (LC 140/25)",
  tags: ["territorio_municipal", "estancia_turistica", "plano_diretor", "pdtur", "comtur", "dadetur", "ibge3550605"],
  
  style: (feature) => {
    return {
      fillColor: "#D4AF37",
      fillOpacity: 0.12,
      color: "#1E293B",
      weight: 2.2,
      opacity: 0.95,
      dashArray: null
    };
  }
};

// --- distritos.js ---
/**
 * Camada: Distritos Municipais Oficiais de São Roque (SP)
 * Base: Censo Demográfico IBGE 2022 e Lei Orgânica Municipal nº 1.801/1990
 * 4 Distritos: São Roque (Sede), Canguera, São João Novo e Mailasqui
 */

export const distritosConfig = {
  id: "distritos",
  name: "Distritos Municipais (IBGE 2022)",
  categoria: "Divisão Político-Administrativa",
  esfera: "Municipal",
  orgao: "Prefeitura de São Roque / IBGE (Cód. 3550605)",
  marco_legal: "Lei Orgânica nº 1.801/90, Lei Estadual de Criação de Distritos e Censo IBGE 2022",
  escala: "1:50.000",
  url: "data/distritos_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.70,
  cor: "#2563EB",
  weight: 2.2,
  description: "Divisão territorial oficial nos 4 Distritos Municipais: São Roque (Sede - 12.336 ha), Canguera (8.639 ha), São João Novo (6.409 ha) e Mailasqui (3.316 ha).",
  tags: ["distritos", "divisao_administrativa", "ibge2022", "sao_roque", "canguera", "mailasqui", "sao_joao_novo"],
  
  style: (feature) => {
    const props = feature?.properties || {};
    const color = props.cor_hex || "#2563EB";
    return {
      fillColor: color,
      fillOpacity: 0.18,
      color: color,
      weight: 2.5,
      opacity: 0.95,
      dashArray: "6, 4"
    };
  }
};

// --- setores_censitarios.js ---
/**
 * Camada: Setores Censitários de São Roque (IBGE Censo Demográfico 2022)
 * 188 Setores Censitários: 134 Urbanos e 54 Rurais
 * Base para indicadores demográficos, domicílios particulares e planejamento de serviços públicos
 */

export const setoresCensitariosConfig = {
  id: "setores_censitarios",
  name: "Setores Censitários (IBGE Censo 2022)",
  categoria: "Demografia e Estatística Territorial",
  esfera: "Federal / Municipal",
  orgao: "Instituto Brasileiro de Geografia e Estatística (IBGE)",
  marco_legal: "Lei Federal nº 5.534/1968, Censo Demográfico 2022 (IBGE 3550605)",
  escala: "1:25.000",
  url: "data/setores_censitarios_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.65,
  cor: "#64748B",
  weight: 1.2,
  description: "Malha com os 188 Setores Censitários oficiais do IBGE para o Censo 2022 em São Roque: 134 setores urbanos e 54 rurais, base para densidade de moradores e domicílios.",
  tags: ["setores_censitarios", "ibge2022", "demografia", "censo", "moradores", "domicilios"],
  
  style: (feature) => {
    const props = feature?.properties || {};
    const isUrbano = props.situacao === 'Urbana';
    return {
      fillColor: isUrbano ? "#3B82F6" : "#10B981",
      fillOpacity: 0.12,
      color: isUrbano ? "#1D4ED8" : "#047857",
      weight: 1.0,
      opacity: 0.85
    };
  }
};

// --- logradouros.js ---
/**
 * Camada: Sistema Viário e Logradouros de São Roque (SP)
 * 4.868 Trechos de Vias e 3.241 Logradouros Cadastrados
 * Rodovias (Castello Branco, Raposo Tavares, Quintino de Lima), Estradas Turísticas (Roteiro do Vinho), Avenidas e Ruas Residenciais
 * Base: OpenStreetMap 2024/2026, DER-SP e Plano Diretor (LC nº 39/06 e LC nº 40/06)
 */

export const logradourosConfig = {
  id: "logradouros",
  name: "Sistema Viário e Logradouros (3.241 Ruas)",
  categoria: "Infraestrutura Urbana e Mobilidade",
  esfera: "Municipal / Estadual / Federal",
  orgao: "Prefeitura de São Roque / DER-SP / CCR ViaOeste / OpenStreetMap",
  marco_legal: "Código de Trânsito Brasileiro (Lei nº 9.503/97), LC nº 40/06 (Sistema Viário e Recuos)",
  escala: "1:10.000",
  url: "data/logradouros_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.85,
  cor: "#475569",
  weight: 2.0,
  description: "Malha completa de logradouros de São Roque (3.241 ruas, avenidas, alamedas e estradas turísticas), com classificação hierárquica, tipo de pavimentação e sentidos de circulação.",
  tags: ["logradouros", "ruas", "sistema_viario", "enderecos", "mobilidade", "rodovias", "roteiro_do_vinho"],
  
  style: (feature) => {
    const props = feature?.properties || {};
    const t = props.tipo_via || "";
    
    // 1. Rodovias Principais (Castello Branco, Raposo Tavares, Rod. Quintino de Lima)
    if (t === 'motorway' || t === 'trunk' || t === 'primary') {
      return {
        color: "#DC2626",
        weight: 3.2,
        opacity: 0.95
      };
    }
    
    // 2. Avenidas Coletoras e Estradas Turísticas (Estrada do Vinho, etc.)
    if (t === 'secondary' || t === 'tertiary') {
      return {
        color: "#D97706",
        weight: 2.2,
        opacity: 0.90
      };
    }
    
    // 3. Ruas Locais, Residenciais e Alamedas
    return {
      color: "#64748B",
      weight: 1.4,
      opacity: 0.80
    };
  }
};

// --- zoneamento_pmd2006.js ---
/**
 * Camada: Zoneamento Municipal PMD 2006
 * Módulo individual para a camada de zoneamento homologado
 * Pode ser adicionado/removido independentemente do código principal
 */

export const zoneamentoConfig = {
  id: "zoneamento",
  name: "Zoneamento Municipal (Plano Diretor e Uso do Solo)",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque",
  marco_legal: "LC nº 39/2006 (Plano Diretor Estratégico), LC nº 40/2006 (Uso e Ocupação do Solo), LC nº 41/2006 (Código de Obras) e Lei Federal nº 10.257/2001 (Estatuto da Cidade)",
  escala: "1:10.000",
  url: "data/pmsr_zoneamento_pmd2006.geojson",
  defaultVisible: true,
  defaultOpacity: 0.55,
  cor: "#7c3aed",
  weight: 2,
  description: "31 Zonas Territoriais · LCs 39/06 e 40/06 · 14.974 Vértices",
  tags: ["zoneamento", "municipal", "homologado", "pmd2006", "lc39", "lc40", "plano_diretor"]
};

// --- zoneamento_minuta_pmd2006.js ---
/**
 * Camada: Minuta do Zoneamento PMD 2006
 * Módulo individual para a camada de minuta de zoneamento
 * Pode ser adicionado/removido independentemente do código principal
 */

export const minutaZoneamentoConfig = {
  id: "minuta-zoneamento",
  name: "Minuta do Zoneamento (Estudo Técnico PMD 2006)",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque",
  marco_legal: "Estudo Técnico Urbanístico / Minuta Técnica",
  escala: "1:10.000",
  url: "data/pmsr_zoneamento_minuta_pmd2006.geojson",
  defaultVisible: false,
  defaultOpacity: 0.50,
  cor: "#007fff",
  weight: 2,
  description: "33 Zonas/Polígonos · 14.638 Vértices · Áreas e Perímetros",
  tags: ["zoneamento", "municipal", "minuta", "estudo-tecnico", "pmd2006"]
};

// --- declividade.js ---
/**
 * Camada: Declividade do Terreno (Anexo 4.3.3-1 - PDA 2019 / IGC 1978)
 * Classificação Pedológica de Lepsch (1983) / Embrapa
 * Vetor Nativo extraído com precisão submétrica (SIRGAS 2000 UTM 23S)
 */

export const declividadeConfig = {
  id: "declividade",
  name: "Declividade do Terreno (Lepsch/Embrapa)",
  categoria: "Meio Físico e Topografia",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / IGC SP",
  marco_legal: "Lei Federal nº 6.766/79 (Art. 3º), LC Municipal nº 40/2006 (Art. 13 e 43), LC Municipal nº 39/2006 (Art. 18), Lei Federal nº 12.608/2012 (Art. 22 - PNPDEC) e Lei Federal nº 12.651/2012 (Art. 4º, V)",
  escala: "1:50.000",
  url: null,
  rasterUrl: "data/declividade_tema.webp",
  rasterBounds: [[-23.65389, -47.20889], [-23.4116, -46.99098]],
  classMetaUrl: "data/declividade_classes.json",
  defaultVisible: false,
  defaultOpacity: 0.65,
  cor: "#FF5500",
  weight: 1,
  description: "5 Classes Lepsch/Embrapa · Vetor Nativo SIRGAS 2000",
  tags: ["declividade", "relevo", "topografia", "lepsch", "embrapa", "pda2019", "geotecnica"],
  
  // Função de estilo por classe de declividade
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const cor = props.cor_hex || "#FFAA00";
    return {
      fillColor: cor,
      fillOpacity: 0.65,
      color: cor,
      weight: 1,
      opacity: 0.85
    };
  }
};

// --- mdt.js ---
/**
 * Camada: MDT - Relevo e Hipsometria (Anexo 4.3.2-2 - PDA 2019 / IGC 1978)
 * Modelo Digital de Terreno Classificado em 5 Faixas Hipsométricas
 * Vetor Nativo SIRGAS 2000 UTM 23S (EPSG: 31983)
 */

export const mdtConfig = {
  id: "mdt",
  name: "MDT - Relevo e Hipsometria (Anexo 4.3.2-2)",
  categoria: "Topografia e Hipsometria",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / IGC SP",
  marco_legal: "Lei Federal nº 12.651/2012 Art. 4º, IX, STF ADPF 747/749, Resolução CONAMA nº 303/2002 e LC Municipal nº 39/2006 (Arts. 22 e 23 - Patrimônio Natural e Morros)",
  escala: "1:50.000",
  url: null,
  rasterUrl: "data/mdt_tema.webp",
  rasterBounds: [[-23.65382, -47.20926], [-23.41147, -46.99157]],
  classMetaUrl: "data/mdt_classes.json",
  defaultVisible: false,
  defaultOpacity: 0.65,
  cor: "#7AAB00",
  weight: 1,
  description: "5 Faixas Altimétricas (630m a 1.125m) · Vetor Nativo SIRGAS 2000",
  tags: ["mdt", "hipsometria", "relevo", "altitude", "saboo", "topo_de_morro", "pda2019"],
  
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const cor = props.cor_hex || "#7AAB00";
    return {
      fillColor: cor,
      fillOpacity: 0.65,
      color: cor,
      weight: 1,
      opacity: 0.85
    };
  }
};

// --- hidrografia.js ---
/**
 * Camada: Hidrografia e Corpos Hídricos (Anexo 4.3.7-1 - PDA 2019 / IGC 1978 / SABESP)
 * Rede Hidrográfica Vetorial Nativa (Rios, Córregos, Represas e Nascentes)
 * SIRGAS 2000 UTM 23S (EPSG: 31983)
 */

export const hidrografiaConfig = {
  id: "hidrografia",
  name: "Hidrografia e Corpos Hídricos (Anexo 4.3.7-1)",
  categoria: "Recursos Hídricos e Saneamento",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / IGC SP / SABESP",
  marco_legal: "Lei Federal nº 12.651/2012 (Art. 4º), Lei Federal nº 6.766/1979 (Art. 3º e 4º), Lei Estadual nº 11.579/2003 (APA Itupararanga), Lei Estadual nº 9.866/1997 (Mananciais SP), Resolução CONAMA nº 357/2005 e LC Municipal nº 39/2006 (Arts. 60-64 - Zonas de Proteção aos Mananciais)",
  escala: "1:50.000",
  url: "data/hidrografia_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.85,
  cor: "#00A2E8",
  weight: 2,
  description: "972 km de Cursos d'Água e 2.355 ha de Represas · Vetor Nativo SIRGAS 2000",
  tags: ["hidrografia", "rios", "corregos", "represas", "itupararanga", "app_hidrica", "nascentes", "sabesp", "pda2019"],
  
  // Função de estilo dinâmica para Linhas e Polígonos
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const geomType = (feature && feature.geometry && feature.geometry.type) || "";
    const isPoly = geomType.includes("Polygon");
    const cor = props.cor_hex || "#00A2E8";
    
    if (isPoly) {
      return {
        fillColor: cor,
        fillOpacity: 0.75,
        color: "#0077BE",
        weight: 1,
        opacity: 0.95
      };
    } else {
      const isMain = (props["Tipo de Feição"] || "").includes("Principal");
      return {
        color: cor,
        weight: isMain ? 2.5 : 1.5,
        opacity: 0.90
      };
    }
  }
};

// --- geomorfologico.js ---
/**
 * Camada: Compartimentos Geomorfológicos (Anexo 4.3.4-1 - PDA 2019 / Ross & Moroz 1997)
 * Unidades Morfoesculturais do Município de São Roque
 * Vetor Nativo de Alta Fidelidade (SIRGAS 2000 UTM 23S)
 */

export const geomorfologicoConfig = {
  id: "geomorfologico",
  name: "Compartimentos Geomorfológicos (Ross & Moroz)",
  categoria: "Geotécnica e Geomorfologia",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / IPT / Ross & Moroz",
  marco_legal: "Ross & Moroz (1997), IPT (1981), LCs nº 39/06, 40/06 e 41/06, Lei Estadual nº 11.579/03, Leis Federais nº 6.766/79, 12.608/12, 12.651/12 e STF ADPF 747/749",
  escala: "1:50.000",
  url: "data/geomorfologico_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.60,
  cor: "#FFAA00",
  weight: 1.5,
  description: "3 Unidades Morfoesculturais (Ross & Moroz 1997) · Planaltos de Jundiaí, Ibiúna e Paulistano",
  tags: ["geomorfologia", "relevo", "ross_moroz", "planalto_jundiai", "planalto_ibiuna", "planalto_paulistano", "ipt", "pda2019"],
  
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const cor = props.cor_hex || "#FFAA00";
    return {
      fillColor: cor,
      fillOpacity: 0.60,
      color: "#333333",
      weight: 1.5,
      opacity: 0.85
    };
  }
};

// --- geologia.js ---
/**
 * Camada: Unidades Geológicas e Substrato Rochoso (Anexo 4.3.5-1 - PDA 2019 / CPRM / IPT)
 * Geologia Estratigráfica e Litológica do Município de São Roque
 * Vetor Nativo de Alta Fidelidade (SIRGAS 2000 UTM 23S)
 */

export const geologiaConfig = {
  id: "geologia",
  name: "Geologia e Substrato Rochoso (Anexo 4.3.5-1)",
  categoria: "Geotécnica e Geomorfologia",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / CPRM / SGB / IPT",
  marco_legal: "CPRM (2006), IPT (1981), LCs nº 39/06, 40/06 e 41/06, Lei Estadual nº 11.579/03, Leis Federais nº 6.766/79 e 12.608/12",
  escala: "1:50.000",
  url: "data/geologia_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.60,
  cor: "#CDAA66",
  weight: 1.2,
  description: "7 Unidades Litoestratigráficas (CPRM 2006) · Granitos São Roque, Ibiúna e Itapevi, Fms. Estrada dos Romeiros e Piragibu, Grupos Itaberaba e Votuverava",
  tags: ["geologia", "substrato_rochoso", "cprm", "sgb", "granito_sao_roque", "granito_ibiuna", "estrada_romeiros", "piragibu", "votuverava", "pda2019"],
  
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const cor = props.cor_hex || "#CDAA66";
    return {
      fillColor: cor,
      fillOpacity: 0.60,
      color: "#333333",
      weight: 1.2,
      opacity: 0.85
    };
  }
};

// --- fragilidade_potencial.js ---
/**
 * Camada: Fragilidade Potencial do Município de São Roque
 * Anexo 7.3.1-1 - Plano Diretor Ambiental (PDA 2019)
 * Metodologia Ross (1994) / Crepani et al. (2008) / IPT (1981) / CPRM (2006)
 * Vetor Nativo de Alta Precisão (SIRGAS 2000 UTM 23S) - 5 Classes Morfodinâmicas
 */

export const fragilidadePotencialConfig = {
  id: "fragilidade_potencial",
  name: "Fragilidade Potencial e Erosão (Anexo 7.3.1-1)",
  categoria: "Ambiental e Geotécnica",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / PDA 2019",
  marco_legal: "Ross (1994), Crepani et al. (2008), LCs nº 39/06, 40/06 e 41/06, Leis Federais nº 6.766/79 e 12.608/12",
  escala: "1:50.000",
  url: null,
  rasterUrl: "data/fragilidade_potencial_tema.webp",
  rasterBounds: [[-23.65391, -47.20892], [-23.41153, -46.99105]],
  classMetaUrl: "data/fragilidade_potencial_classes.json",
  defaultVisible: false,
  defaultOpacity: 0.65,
  cor: "#FF0000",
  weight: 0.8,
  description: "5 Classes de Fragilidade Potencial e Vulnerabilidade à Erosão (Ross 1994 / PDA 2019) · Muito Fraca, Fraca, Média, Forte e Muito Forte",
  tags: ["fragilidade_potencial", "erosao", "vulnerabilidade", "ross", "crepani", "pda2019", "geotecnica", "relevo"],
  
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const cor = props.cor_hex || "#FFFF00";
    return {
      fillColor: cor,
      fillOpacity: 0.65,
      color: "#222222",
      weight: 0.8,
      opacity: 0.85
    };
  }
};

// --- pedologico.js ---
/**
 * Camada: Solos e Unidades Pedológicas (Anexo 4.3.6-1 - PDA 2019 / IAC / EMBRAPA)
 * Mapeamento Pedológico Oficial da Estância Turística de São Roque
 * Vetor Nativo de Alta Precisão (SIRGAS 2000 UTM 23S) - 5 Unidades Pedológicas
 */

export const pedologicoConfig = {
  id: "pedologico",
  name: "Solos e Unidades Pedológicas (Anexo 4.3.6-1)",
  categoria: "Ambiental e Geotécnica",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / PDA 2019 / IAC / EMBRAPA",
  marco_legal: "IAC (1999), EMBRAPA Solos, LCs nº 39/06, 40/06 e 41/06, Lei Estadual nº 11.579/03, Leis Federais nº 6.766/79 e 12.608/12",
  escala: "1:50.000",
  url: "data/pedologico_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.65,
  cor: "#FFA77F",
  weight: 1.2,
  description: "5 Unidades Pedológicas Oficiais (IAC 1999 / EMBRAPA) · Argissolos Vermelho-Amarelos (PVA19, PVA41, PVA46, PVA55) e Latossolos (LVA17)",
  tags: ["pedologico", "solos", "argissolos", "latossolos", "cambissolos", "iac", "embrapa", "pda2019", "geotecnica"],
  
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const cor = props.cor_hex || "#FFA77F";
    return {
      fillColor: cor,
      fillOpacity: 0.65,
      color: "#444444",
      weight: 1.2,
      opacity: 0.85
    };
  }
};

// --- zoneamento_ambiental_pda2019.js ---
/**
 * Camada: Zoneamento Ambiental (PDA 2019 - Anexo 8.3.1-1)
 * Macrozoneamento Ambiental e Zonas Prioritárias da Estância Turística de São Roque
 * Vetor Nativo de Alta Precisão (SIRGAS 2000 UTM 23S) - 9 Zonas e Subzonas
 */

export const zoneamentoAmbientalConfig = {
  id: "zoneamento_ambiental_pda2019",
  name: "Zoneamento Ambiental (PDA 2019)",
  categoria: "Ambiental e Geotécnica",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / PDA 2019",
  marco_legal: "PDA (2019), LCs nº 39/06, 40/06 e 41/06, Lei Estadual nº 11.579/03, Leis Federais nº 12.651/12, 11.428/06 e 6.766/79",
  escala: "1:50.000",
  url: "data/zoneamento_ambiental_pda2019_sao_roque_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.65,
  cor: "#4CE600",
  weight: 1.2,
  description: "9 Zonas e Subzonas Ambientais Oficiais (Anexo 8.3.1-1) · ZPBIO, ZPURB, ZPED (Erosivos e Pluviais), ZPHID (Sensíveis, Rurais, Urbanos) e ZDES (Castelo e Socioambiental)",
  tags: ["zoneamento_ambiental", "pda2019", "macrozoneamento", "biodiversidade", "mananciais", "erosao", "castelo_branco", "itupararanga"],
  
  style: (feature) => {
    const props = (feature && feature.properties) || {};
    const cor = props.cor_hex || "#4CE600";
    return {
      fillColor: cor,
      fillOpacity: 0.65,
      color: "#222222",
      weight: 1.2,
      opacity: 0.85
    };
  }
};

// --- apa_itupararanga_limite.js ---
/**
 * Camada: Limite Norte da APA da Represa de Itupararanga
 * Linha Divisória Oficial Estadual (Lei Estadual nº 11.579/2003 / Decreto Estadual nº 52.879/2008)
 * Vetor Nativo de Alta Precisão (SIRGAS 2000 UTM 23S) - 18,59 km de Extensão
 */

export const apaItupararangaLimiteConfig = {
  id: "apa_itupararanga_limite",
  name: "APA da Represa de Itupararanga",
  categoria: "Unidade de Conservação Estadual",
  esfera: "Estadual",
  orgao: "Governo do Estado de São Paulo / Fundação Florestal / SEMIL-SP",
  marco_legal: "Lei Estadual nº 11.579/2003, Decreto Estadual nº 52.879/2008, Lei Estadual nº 9.866/1997, LCs Municipais nº 39/06 e 40/06",
  escala: "1:50.000",
  url: "data/apa_itupararanga_limite_sao_roque_web.geojson",
  defaultVisible: true,
  defaultOpacity: 0.85,
  cor: "#0070FF",
  weight: 2,
  description: "Área de Proteção Ambiental da Represa de Itupararanga: Polígono Territorial Sul (10.805,84 ha / 35,19% do município) delimitado ao norte pela linha divisória oficial de águas (18,59 km)",
  tags: ["apa_itupararanga", "limite_norte", "mananciais", "estadual", "fundacao_florestal", "semil", "lei11579"],
  
  style: (feature) => {
    const geomType = feature?.geometry?.type;
    const props = feature?.properties || {};
    const isLine = geomType === 'LineString' || 
                   props.codigo === 'LIMITE_NORTE_APA' || 
                   props.tipo_elemento === 'Linha Limite Setentrional';

    if (isLine) {
      return {
        color: "#E60000",
        weight: 3.5,
        opacity: 1.0,
        dashArray: "8, 4",
        lineCap: "round",
        lineJoin: "round"
      };
    }

    // Polígono Territorial da APA ao Sul da Linha (10.805,84 ha / 35,19% de São Roque)
    return {
      fillColor: props.cor_hex || "#0070FF",
      fillOpacity: 0.28,
      color: props.cor_borda || "#E60000",
      weight: 1.8,
      opacity: 0.9,
      dashArray: null
    };
  }
};

// --- zona_protecao_aeroportuaria_catarina.js ---
/**
 * Camada: Proteção Aeroportuária, Helipontos Homologados e TMA (DECEA / ANAC)
 * Servidões Aeronáuticas Federais (CBA - Lei Federal nº 7.565/1986 Arts. 43 a 47)
 * - Aeroporto Internacional Catarina (SBJH / Portaria 230/SAGA): Pista 13/31, PBZPA e ASA 20km
 * - Heliponto Vila Don Patto (SWVD / Portaria 176/DGCEA de 2014) - Estrada do Vinho
 * - Heliponto Taxaquara Golf Club (SIZT / Portaria 394/ICA de 2018)
 * - Heliponto NÓR Hotel & Spa (Portaria 1465/SAGA de 2023) - Bairro Gabriel Piza
 * - Superfície Horizontal Externa de Congonhas (SBSP / Portaria 28/ICA) e TMA-SP (10.603 ha / 34,5%)
 */

export const zonaProtecaoAeroportuariaCatarinaConfig = {
  id: "zona_protecao_aeroportuaria_catarina",
  name: "Proteção Aeroportuária e Helipontos (DECEA / ANAC)",
  categoria: "Infraestrutura Aeronáutica e Servidão Federal",
  esfera: "Federal",
  orgao: "Comando da Aeronáutica (COMAER) / DECEA / ANAC",
  marco_legal: "Lei Federal nº 7.565/86 (CBA Arts. 43-47), Lei 12.725/12 (ASA 20km), RBAC 155/161, ICA 11-408 (Emenda 08/PLC 03 suprimiu PBZPA no Art. 68 § 1º LC 39)",
  escala: "1:25.000",
  url: "data/zona_protecao_aeroportuaria_catarina_web.geojson",
  defaultVisible: false,
  defaultOpacity: 0.70,
  cor: "#EA580C",
  weight: 2,
  description: "Complexo de servidões aeronáuticas federais: Aeroporto Catarina (SBJH), 3 Helipontos Homologados (Vila Don Patto SWVD, Taxaquara SIZT, NÓR Hotel) e Congonhas (SBSP 45km / TMA-SP). Alerta: Emenda 08/PLC 03 suprimiu a salvaguarda PBZPA (10 km) no Art. 68 § 1º da LC 39, mas o CBA e a ICA 11-408 prevalecem.",
  tags: [
    "aeroporto_catarina", "sbjh", "helipontos", "vila_don_patto", "swvd", "taxaquara", "sizt", "nor_hotel",
    "congonhas", "sbsp", "tma_sp", "servidao_aeronautica", "decea", "sysaga", "anac", "gabarito", "pzph", "pbzpa", "asa_20km"
  ],
  
  style: (feature) => {
    const props = feature?.properties || {};
    const cod = props.codigo || "";

    // 1. Pista 13/31 - Aeroporto Catarina (SBJH)
    if (cod === 'PISTA_SBJH') {
      return {
        fillColor: "#0284C7",
        fillOpacity: 0.95,
        color: "#0369A1",
        weight: 2.5,
        opacity: 1.0
      };
    }

    // 2. FATO / TLOF (Piso de toque dos Helipontos: Vila Don Patto, Taxaquara, NÓR)
    if (cod.startsWith('FATO_')) {
      return {
        fillColor: "#DC2626",
        fillOpacity: 1.0,
        color: "#991B1B",
        weight: 3.0,
        opacity: 1.0
      };
    }

    // 3. PZPH (Superfície de Aproximação / Funil 1.000m dos Helipontos)
    if (cod.startsWith('PZPH_')) {
      return {
        fillColor: "#F43F5E",
        fillOpacity: 0.40,
        color: "#BE123C",
        weight: 2.2,
        opacity: 0.95,
        dashArray: "5, 3"
      };
    }

    // 4. Cone de Aproximação e Ruído do Aeroporto Catarina (PBZPA / SLO)
    if (cod === 'PBZPA_CONE_SLO') {
      return {
        fillColor: "#EA580C",
        fillOpacity: 0.35,
        color: "#C2410C",
        weight: 2.0,
        opacity: 0.90,
        dashArray: "6, 4"
      };
    }

    // 5. Superfície Horizontal Externa de Congonhas (SBSP / Raio 45 km / TMA-SP)
    if (cod === 'SHE_SBSP_CONGONHAS') {
      return {
        fillColor: "#8B5CF6",
        fillOpacity: 0.12,
        color: "#6D28D9",
        weight: 2.0,
        opacity: 0.85,
        dashArray: "8, 5"
      };
    }

    // 6. Área de Segurança Aeroportuária (ASA raio 20 km do Aeroporto Catarina)
    return {
      fillColor: "#F59E0B",
      fillOpacity: 0.12,
      color: "#D97706",
      weight: 1.8,
      opacity: 0.80,
      dashArray: "4, 4"
    };
  }
};

// --- ahs.js ---
/**
 * Camada: Áreas Hidrologicamente Sensíveis (AHS)
 * Plano Diretor Ambiental de São Roque (PDA 2019) - Anexo 4.2.5.1-1
 * Proteção de Nascentes, Cursos d'Água, Várzeas e Recarga de Aquíferos
 * Código Florestal (Lei Federal nº 12.651/2012), Lei Estadual nº 9.866/1997 e LC Municipal nº 39/2006 (Arts. 60-64)
 * Vetor Nativo de Alta Precisão (7.527 polígonos dissolvidos contínuos / 7.514,71 ha / 24,48% do território)
 */

export const ahsConfig = {
  id: "ahs",
  name: "Áreas Hidrologicamente Sensíveis (AHS)",
  categoria: "Recursos Hídricos e Proteção Ambiental",
  esfera: "Federal / Estadual / Municipal",
  orgao: "Prefeitura de São Roque / SP-ÁGUAS (antigo DAEE) / CETESB / Fundação Florestal",
  marco_legal: "Lei Federal nº 12.651/12 (Arts. 4º e 6º), Lei Estadual nº 9.866/97, Lei Estadual nº 11.579/03, LC nº 39/06 (Arts. 60-64)",
  escala: "1:35.000",
  url: null,
  rasterUrl: "data/ahs_tema.webp",
  rasterBounds: [[-23.653929, -47.208883], [-23.411531, -46.990932]],
  classMetaUrl: "data/ahs_classes.json",
  defaultVisible: false,
  defaultOpacity: 0.70,
  cor: "#A80084",
  weight: 1.2,
  description: "Mapeamento oficial de Áreas Hidrologicamente Sensíveis (AHS - PDA 2019 / Anexo 4.2.5.1-1): APPs de cursos d'água (30m a 100m) e nascentes (raio 50m), várzeas inundáveis e planícies aluviais (7.514,71 ha / 24,48% de São Roque).",
  tags: ["ahs", "hidrografia_sensivel", "apps", "nascentes", "recursos_hidricos", "pda2019", "mananciais", "codigo_florestal"],
  
  style: (feature) => {
    return {
      fillColor: "#A80084",
      fillOpacity: 0.65,
      color: "#700058",
      weight: 1.2,
      opacity: 0.95
    };
  }
};

// --- vegetacao_arborea.js ---
/**
 * Camada: Vegetação Nativa Arbórea (Bioma Mata Atlântica)
 * Plano Diretor Ambiental de São Roque (PDA 2019) - Anexo 5.3.2.1-1
 * Cobertura Florestal Nativa Oficial: 15.613,05 ha (50,85% do território de São Roque)
 * Estágio Avançado e Médio (#267300 - 15.145,72 ha / 49,33%) e Estágio Inicial (#55FF00 - 467,33 ha / 1,52%)
 * Marco Legal: Lei Federal nº 11.428/2006 (Lei da Mata Atlântica), Decreto Federal nº 6.660/2008, 
 * Lei Federal nº 12.651/2012 (Código Florestal), Lei Estadual nº 11.579/2003 (APA Itupararanga) e LC Municipal nº 39/2006 (Arts. 60-64)
 */

export const vegetacaoArboreaConfig = {
  id: "vegetacao_arborea",
  name: "Vegetação Nativa Arbórea (Mata Atlântica)",
  categoria: "Cobertura Vegetal e Biodiversidade",
  esfera: "Federal / Estadual / Municipal",
  orgao: "Prefeitura de São Roque / CETESB / Fundação Florestal / IBAMA",
  marco_legal: "Lei Federal nº 11.428/06 (Mata Atlântica), Dec. Federal nº 6.660/08, Res. CONAMA 1/94, Lei Estadual nº 11.579/03, LC nº 39/06",
  escala: "1:35.000",
  url: null,
  rasterUrl: "data/vegetacao_arborea_tema.webp",
  rasterBounds: [[-23.653859, -47.208874], [-23.411531, -46.991625]],
  classMetaUrl: "data/vegetacao_arborea_classes.json",
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#267300",
  weight: 1.0,
  description: "Mapeamento oficial de Vegetação Nativa Arbórea (PDA 2019 / Anexo 5.3.2.1-1): 15.613,05 ha de remanescentes da Mata Atlântica (50,85% do município), compreendendo Estágio Avançado/Médio (15.145,72 ha / 49,33%) e Estágio Inicial (467,33 ha / 1,52%). Base do Ecoturismo e Patrimônio Natural da Estância Turística.",
  tags: ["vegetacao_arborea", "mata_atlantica", "floresta", "biodiversidade", "cetesb", "pda2019", "ecoturismo", "reserva_legal"],
  
  style: (feature) => {
    const props = feature?.properties || {};
    const cod = props.codigo_classe || props.codigo;
    
    // 1. Estágio Inicial (#55FF00 - Verde Claro / Lima)
    if (cod === 'VN_INICIAL' || cod === 'VN_INI' || props.cor_hex === '#55FF00') {
      return {
        fillColor: "#55FF00",
        fillOpacity: 0.75,
        color: "#3BB300",
        weight: 1.0,
        opacity: 0.95
      };
    }
    
    // 2. Estágio Avançado e Médio (#267300 - Verde Escuro Florestal)
    return {
      fillColor: "#267300",
      fillOpacity: 0.70,
      color: "#1A4D00",
      weight: 1.0,
      opacity: 0.95
    };
  }
};

// --- rbcv_cinturao_verde.js ---
/**
 * Camada: Reserva da Biosfera do Cinturão Verde da Cidade de São Paulo (RBCV / UNESCO)
 * Programa O Homem e a Biosfera (Man and the Biosphere - MaB / UNESCO 1994)
 * Marco Estatutário da Rede Mundial de Reservas da Biosfera (Resolução 28 C/2.4 UNESCO 1995)
 * Marco Legal Federal: Lei Federal nº 9.985/2000 (SNUC Art. 41), Dec. 4.340/2002, Dec. 12.035/2024 (COBRAMAB)
 * Marco Estadual e Municipal: Dec. Estadual nº 47.094/2002, LC Municipal nº 39/2006 (Arco Florestal da Macrozona Rural) e Lei nº 2.499/1999 (Parque Mata da Câmara - Zona Núcleo)
 * Abrangência Macroregional: 73 municípios paulistas (Macrometrópole e Interior)
 */

export const rbcvCinturaoVerdeConfig = {
  id: "rbcv_cinturao_verde",
  name: "Reserva da Biosfera do Cinturão Verde (RBCV / UNESCO)",
  categoria: "Patrimônio Internacional e Governança Regional",
  esfera: "Internacional / Federal / Estadual",
  orgao: "UNESCO / MaB / COBRAMAB / Instituto Florestal / Fundação Florestal",
  marco_legal: "Resolução 28 C/2.4 UNESCO, Lei Federal nº 9.985/00 (Art. 41), Dec. 12.035/24, Dec. Est. 47.094/02, LC nº 39/06",
  escala: "1:1.300.000 (Macroregional)",
  url: "data/rbcv_cinturao_verde_web.geojson",
  rasterUrl: "data/rbcv_cinturao_verde_regional.webp?v=20261115_depara",
  rasterBounds: [[-25.35371, -47.53558], [-22.44058, -45.30193]],
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#38A800",
  weight: 2.2,
  description: "Reserva da Biosfera do Cinturão Verde da Cidade de São Paulo (RBCV / UNESCO 1994): Abrange São Roque e 72 municípios paulistas. Zonas-Núcleo de proteção integral estrita (Parque da Mata da Câmara), Zonas de Amortecimento (APA Itupararanga) e Perímetro Regional Homologado.",
  tags: ["rbcv", "cinturao_verde", "unesco", "mab", "reserva_biosfera", "cobramab", "mata_atlantica", "mata_da_camara", "patrimonio_mundial"],
  
  style: (feature) => {
    const props = feature?.properties || {};
    const cod = props.codigo;

    // 1. Limite Oficial RBCV (Linha regional contínua)
    if (cod === 'RBCV_LIMITE' || props.id === 'rbcv_limite') {
      return {
        color: "#0F172A",
        weight: 2.5,
        opacity: 1.0,
        dashArray: "6, 4",
        fill: false
      };
    }

    // 2. Zonas-Núcleo (Verde Esmeralda - Proteção Integral Estrita)
    return {
      fillColor: "#38A800",
      fillOpacity: 0.65,
      color: "#267300",
      weight: 1.5,
      opacity: 0.95
    };
  }
};

// --- carta_01_macrozoneamento_2026.js ---
/**
 * Camada: Carta I - Macrozoneamento Municipal (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Art. 49, Parágrafo único e Anexo I da Minuta de Revisão da LC nº 39/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188 - Chefe de Divisão de Engenharia)
 * Órgão: Departamento de Planejamento e Meio Ambiente (DPMA) / Prefeitura de São Roque
 */

export const carta01Macrozoneamento2026Config = {
  id: "carta_01_macrozoneamento_2026",
  name: "Carta I: Macrozoneamento Municipal (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Art. 49 e Anexo I da Minuta de Revisão da LC nº 39/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:25.000 (Indicada)",
  rasterUrl: "data/carta_01_macrozoneamento_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.65394, -47.20889], [-23.41153, -46.99093]],
  url: "data/territorio_municipal_sao_roque_web.geojson",
  style: (feature) => ({
    color: "#E11D48",
    weight: 2.5,
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#E11D48",
  weight: 2.0,
  description: "Carta I Oficial da Revisão do Plano Diretor (2024–2026 / Revisão 05): Macrozoneamento Municipal em 3 Macrozonas estruturantes — Macrozona de Consolidação Urbana (Sede, Maylasky, São João Novo, Canguera), Macrozona de Urbanização Específica (Turismo, Mananciais, Castello, Mombaça) e Macrozona Rural (20.000 m² mínimo INCRA, Ecoturismo e Enogastronomia). Responsável Técnico: Eng. Civil David de Mello Berger (CREA: 5070025188).",
  tags: ["plano_diretor_2026", "macrozoneamento", "carta_01", "lc_39_2006", "david_berger", "urbanizacao_especifica", "consolidacao_urbana", "rural", "mombaca", "roteiro_vinho"]
};

// --- carta_02_zue_2026.js ---
/**
 * Camada: Carta II - Zoneamentos da Macrozona de Urbanização Específica (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 66 a 100 e Quadros I, II, III e IV da Minuta de Revisão da LC nº 40/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188 - Chefe de Divisão de Engenharia)
 * Órgão: Departamento de Planejamento e Meio Ambiente (DPMA) / Prefeitura da Estância Turística de São Roque
 */

export const carta02Zue2026Config = {
  id: "carta_02_zue_2026",
  name: "Carta II: Zoneamentos da Macrozona de Urbanização Específica (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 66 a 100 e Quadros I a IV da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:25.000 (Indicada)",
  rasterUrl: "data/carta_02_zue_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.65394, -47.20889], [-23.41153, -46.99093]],
  url: "data/territorio_municipal_sao_roque_web.geojson",
  style: (feature) => ({
    color: "#007FFF",
    weight: 2.5,
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#007FFF",
  weight: 2.0,
  description: "Carta II Oficial da Revisão do Plano Diretor (2024–2026 / Revisão 05): Zoneamentos da Macrozona de Urbanização Específica (153,33 km² totais). Divide o território periurbano em 5 zonas: ZUE - Chácaras em Manancial (49,19 km²), ZUE - Interesse Turístico (89,92 km²), ZUE - Ocupação Estratégica (7,58 km²), ZUE - Desenvolvimento Econômico (4,77 km²) e ZUE - Atividades Especiais Raposo Tavares (1,87 km²). Responsável Técnico: Eng. Civil David de Mello Berger (CREA: 5070025188).",
  tags: [
    "plano_diretor_2026",
    "zue",
    "urbanizacao_especifica",
    "carta_02",
    "lc_40_2006",
    "david_berger",
    "chacaras_manancial",
    "interesse_turistico",
    "mombaca",
    "castello_branco",
    "desenvolvimento_economico",
    "ocupacao_estrategica",
    "raposo_tavares",
    "apa_itupararanga"
  ]
};

// --- carta_03_consolidacao_urbana_2026.js ---
/**
 * Camada: Carta III - Zoneamentos da Macrozona de Consolidação Urbana (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 101 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188 - Chefe de Divisão de Engenharia)
 * Órgão: Departamento de Planejamento e Meio Ambiente (DPMA) / Prefeitura da Estância Turística de São Roque
 */

export const carta03ConsolidacaoUrbana2026Config = {
  id: "carta_03_consolidacao_urbana_2026",
  name: "Carta III: Zoneamentos da Macrozona de Consolidação Urbana (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 101 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:25.000 (Indicada)",
  rasterUrl: "data/carta_03_consolidacao_urbana_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.65394, -47.20889], [-23.41153, -46.99093]],
  url: "data/territorio_municipal_sao_roque_web.geojson",
  style: (feature) => ({
    color: "#FF7F00",
    weight: 2.5,
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#FF7F00",
  weight: 2.0,
  description: "Carta III Oficial da Revisão do Plano Diretor (2024–2026 / Revisão 05): Zoneamentos da Macrozona de Consolidação Urbana (39,22 km² totais). Articula a malha urbana dos 4 perímetros consolidados (Sede, Maylasky, São João Novo e Canguera) em 6 zonas urbanas estruturantes: ZUR-bd (6,31 km²), ZUR-md (18,88 km²), ZUR-ad (2,70 km²), Zona Urbana Central (0,63 km²), Zona Urbana Industrial (1,55 km²) e ZUPA - Preservação Ambiental (9,15 km²). Responsável Técnico: Eng. Civil David de Mello Berger (CREA: 5070025188).",
  tags: [
    "plano_diretor_2026",
    "consolidacao_urbana",
    "carta_03",
    "lc_40_2006",
    "david_berger",
    "zur_bd",
    "zur_md",
    "zur_ad",
    "zona_central",
    "zona_industrial",
    "zupa",
    "sede",
    "maylasky",
    "sao_joao_novo",
    "canguera"
  ]
};

// --- carta_04_sede_2026.js ---
/**
 * Camada: Carta IV - Zoneamentos da Macrozona de Consolidação Urbana: Sede (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 101, I, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188 - Chefe de Divisão de Engenharia)
 * Órgão: Departamento de Planejamento e Meio Ambiente (DPMA) / Prefeitura da Estância Turística de São Roque
 */

export const carta04Sede2026Config = {
  id: "carta_04_sede_2026",
  name: "Carta IV: Consolidação Urbana - Sede (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 101, I, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:12.500 (Indicada)",
  rasterUrl: "data/carta_04_sede_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.58853, -47.18916], [-23.47295, -47.09810]],
  url: "data/distrito_sede_sao_roque.geojson",
  style: (feature) => ({
    color: "#2563EB",
    weight: 3.0,
    dashArray: "4, 4",
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#DDA56E",
  weight: 2.0,
  description: "Carta IV Oficial da Revisão do Plano Diretor (2024–2026 / Revisão 05): Zoneamentos detalhados da Macrozona de Consolidação Urbana no Distrito Sede (escala 1:12.500). Abrange o Centro Histórico (Zona Central), ZUR-bd, ZUR-md 1, ZUR-ad, Zona Industrial e ZUPA (Preservação Ambiental / Mata da Câmara), regulamentando coeficientes, recuos, IPTU progressivo e Transferência do Potencial Construtivo (TPC). Responsável Técnico: Eng. Civil David de Mello Berger (CREA: 5070025188).",
  tags: [
    "plano_diretor_2026",
    "sede",
    "carta_04",
    "lc_40_2006",
    "david_berger",
    "centro_historico",
    "zur_bd",
    "zur_md",
    "zur_ad",
    "zona_central",
    "zona_industrial",
    "zupa",
    "brasital",
    "mata_da_camara",
    "ferrovia"
  ]
};

// --- carta_05_maylasky_2026.js ---
/**
 * Camada: Carta V - Zoneamentos da Macrozona de Consolidação Urbana: Maylasky (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 101, II, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188 - Chefe de Divisão de Engenharia)
 * Órgão: Departamento de Planejamento e Meio Ambiente (DPMA) / Prefeitura da Estância Turística de São Roque
 */

export const carta05Maylasky2026Config = {
  id: "carta_05_maylasky_2026",
  name: "Carta V: Consolidação Urbana - Maylasky (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 101, II, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:12.500 (Indicada)",
  rasterUrl: "data/carta_05_maylasky_mapa.webp?v=20261115_nowindrose",
  rasterBounds: [[-23.67791, -47.09913], [-23.54788, -46.94378]],
  url: "data/distrito_maylasky_sao_roque.geojson",
  style: (feature) => ({
    color: "#D97706",
    weight: 3.0,
    dashArray: "4, 4",
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#EF4444",
  weight: 2.0,
  description: "Carta V Oficial da Revisão do Plano Diretor (2024–2026 / Revisão 05): Zoneamentos detalhados da Macrozona de Consolidação Urbana no Distrito de Maylasky (escala 1:12.500). Abrange bairros estruturantes como Sun Valley, Las Brisas, Recanto do Sabiá, Patrimônio do Carmo, Vila Vilma, Sanroqville, Jd. Vera Cruz, além da Zona de Urbanização de Média Densidade 2 (ZUR-md 2), ZUR-bd, e o polo industrial e logístico ao longo da ferrovia e Rod. Engº Renê Benedito da Silva. Responsável Técnico: Eng. Civil David de Mello Berger (CREA: 5070025188).",
  tags: [
    "plano_diretor_2026",
    "maylasky",
    "mailasqui",
    "carta_05",
    "lc_40_2006",
    "david_berger",
    "sun_valley",
    "las_brisas",
    "patrimonio_do_carmo",
    "zur_bd",
    "zur_md_2",
    "zona_industrial",
    "zupa",
    "ferrovia",
    "rene_benedito"
  ]
};

// --- carta_06_sao_joao_novo_2026.js ---
/**
 * Camada: Carta VI - Zoneamentos da Macrozona de Consolidação Urbana: São João Novo (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 101, III, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188 - Chefe de Divisão de Engenharia)
 * Órgão: Departamento de Planejamento e Meio Ambiente (DPMA) / Prefeitura da Estância Turística de São Roque
 */

export const carta06SaoJoaoNovo2026Config = {
  id: "carta_06_sao_joao_novo_2026",
  name: "Carta VI: Consolidação Urbana - São João Novo (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 101, III, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:12.500 (Indicada)",
  rasterUrl: "data/carta_06_sao_joao_novo_mapa.webp?v=20261115_nowindrose",
  rasterBounds: [[-23.55159, -47.08063], [-23.42156, -46.92527]],
  url: "data/distrito_sao_joao_novo.geojson",
  style: (feature) => ({
    color: "#7C3AED",
    weight: 3.0,
    dashArray: "4, 4",
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#06B6D4",
  weight: 2.0,
  description: "Carta VI Oficial da Revisão do Plano Diretor (2024–2026 / Revisão 05): Zoneamentos detalhados da Macrozona de Consolidação Urbana no Distrito de São João Novo (escala 1:12.500). Abrange núcleos residenciais e chácaras como Boqueirão, Mont Serrat, Vila Bello, São Julião, Vila Santa Terezinha, Vila Vinhas, Vila Antártica, Mirante da Serra, Sítio Bela Vista, Chácaras Alpinas, além de ZUR-md 2, ZUR-bd, ZUPA e a interface aeroportuária com o Aeroporto Catarina (SBJH). Responsável Técnico: Eng. Civil David de Mello Berger (CREA: 5070025188).",
  tags: [
    "plano_diretor_2026",
    "sao_joao_novo",
    "carta_06",
    "lc_40_2006",
    "david_berger",
    "boqueirao",
    "mont_serrat",
    "sao_juliao",
    "zur_bd",
    "zur_md_2",
    "zupa",
    "catarina",
    "ferrovia",
    "rene_benedito"
  ]
};

// --- carta_07_canguera_2026.js ---
/**
 * Camada: Carta VII - Zoneamentos da Macrozona de Consolidação Urbana: Canguera (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 101, IV, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188 - Chefe de Divisão de Engenharia)
 * Órgão: Departamento de Planejamento e Meio Ambiente (DPMA) / Prefeitura da Estância Turística de São Roque
 */

export const carta07Canguera2026Config = {
  id: "carta_07_canguera_2026",
  name: "Carta VII: Consolidação Urbana - Canguera (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 101, IV, 102 a 150 e Quadros V a IX da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:12.500 (Indicada)",
  rasterUrl: "data/carta_07_canguera_mapa.webp?v=20261115_nowindrose",
  rasterBounds: [[-23.66545, -47.29555], [-23.53541, -47.14019]],
  url: "data/distrito_canguera.geojson",
  style: (feature) => ({
    color: "#059669",
    weight: 3.0,
    dashArray: "4, 4",
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#10B981",
  weight: 2.0,
  description: "Carta VII Oficial da Revisão do Plano Diretor (2024–2026 / Revisão 05): Zoneamentos detalhados da Macrozona de Consolidação Urbana no Distrito de Canguera (escala 1:12.500). Abrange o polo turístico e residencial de Canguera, incluindo Bairro Goianã, Campininha, Jd. Suíça Paulista, Vinhedos III, Jd. Sta Vitória, Rancharia, Vale das Flores, Bairro do Pavão, Jd. Felicidade, Residencial Vaiente, Recanto do Matão, Paisagem Colonial, Jd. Nova Canguera, Vila Belmiro, ao longo da Estrada do Vinho e Rod. Quintino de Lima (SP-077), regulamentando ZUR-md 2, ZUR-bd, ZUPA e Corredores Comerciais Turísticos. Responsável Técnico: Eng. Civil David de Mello Berger (CREA: 5070025188).",
  tags: [
    "plano_diretor_2026",
    "canguera",
    "carta_07",
    "lc_40_2006",
    "david_berger",
    "estrada_do_vinho",
    "quintino_de_lima",
    "campininha",
    "pavao",
    "zur_bd",
    "zur_md_2",
    "zupa",
    "rota_do_vinho"
  ]
};

// --- carta_08_corredores_2026.js ---
/**
 * Camada: Carta VIII - Corredores de Comércio, Serviços e Turismo (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 151 a 165 da Minuta de Revisão da LC nº 40/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188)
 */

export const carta08Corredores2026Config = {
  id: "carta_08_corredores_2026",
  name: "Carta VIII: Corredores de Comércio, Serviços e Turismo (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 151 a 165 da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:25.000 (Indicada)",
  rasterUrl: "data/carta_08_corredores_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.65394, -47.20889], [-23.41153, -46.99093]],
  url: "data/territorio_municipal_sao_roque_web.geojson",
  style: (feature) => ({
    color: "#2563EB",
    weight: 2.5,
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#F59E0B",
  weight: 2.0,
  description: "Carta VIII Oficial da Revisão do Plano Diretor: Corredores de Comércio, Serviços e Turismo ao longo dos eixos estruturantes (Estrada do Vinho, Rod. Raposo Tavares SP-270, Rod. Lívio Tagliassachi, Rod. Quintino de Lima SP-077 e Rod. Engº Renê Benedito da Silva).",
  tags: ["plano_diretor_2026", "carta_08", "corredores_comerciais", "rota_do_vinho", "turismo", "raposo_tavares"]
};

// --- carta_09_aeis_2026.js ---
/**
 * Camada: Carta IX - Áreas de Especial Interesse (AEIS, AEIT, AEIU) (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Arts. 166 a 180 da Minuta de Revisão da LC nº 40/2006 e LC nº 39/2006 (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188)
 */

export const carta09Aeis2026Config = {
  id: "carta_09_aeis_2026",
  name: "Carta IX: Áreas de Especial Interesse - AEIS, AEIT, AEIU (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Arts. 166 a 180 da Minuta de Revisão da LC nº 40/2006 (Agosto/2026 - Revisão 05)",
  escala: "1:25.000 (Indicada)",
  rasterUrl: "data/carta_09_aeis_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.65394, -47.20889], [-23.41153, -46.99093]],
  url: "data/territorio_municipal_sao_roque_web.geojson",
  style: (feature) => ({
    color: "#9333EA",
    weight: 2.5,
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#8B5CF6",
  weight: 2.0,
  description: "Carta IX Oficial da Revisão do Plano Diretor: Delimitação das Áreas de Especial Interesse Social (AEIS 1, 2 e 3 para habitação de interesse social e regularização fundiária), Áreas de Especial Interesse Turístico (AEIT) e Áreas de Especial Interesse Urbanístico (AEIU).",
  tags: ["plano_diretor_2026", "carta_09", "aeis", "aeit", "aeiu", "habitacao_social", "regularizacao_fundiaria"]
};

// --- carta_10_viario_sede_2026.js ---
/**
 * Camada: Carta X - Propostas do Sistema Viário e de Drenagem: Sede (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Diretrizes do Sistema Viário Estruturador e Bacias de Macrodrenagem (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188)
 */

export const carta10ViarioSede2026Config = {
  id: "carta_10_viario_sede_2026",
  name: "Carta X: Sistema Viário e Drenagem - Sede (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Diretrizes Viárias e de Drenagem da Minuta do Plano Diretor 2026 (Agosto/2026 - Revisão 05)",
  escala: "1:12.500 (Indicada)",
  rasterUrl: "data/carta_10_viario_sede_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.58853, -47.18916], [-23.47295, -47.09810]],
  url: "data/distrito_sede_sao_roque.geojson",
  style: (feature) => ({
    color: "#1E293B",
    weight: 3.0,
    dashArray: "4, 4",
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#3B82F6",
  weight: 2.0,
  description: "Carta X Oficial da Revisão do Plano Diretor: Propostas viárias estruturantes, anéis de contorno, ciclovias, faixas non aedificandi e bacias de retenção de macrodrenagem do Distrito Sede de São Roque.",
  tags: ["plano_diretor_2026", "carta_10", "sede", "sistema_viario", "drenagem", "mobilidade"]
};

// --- carta_11_viario_maylasky_2026.js ---
/**
 * Camada: Carta XI - Propostas do Sistema Viário e de Drenagem: Maylasky (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Diretrizes do Sistema Viário e Drenagem Distrital (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188)
 */

export const carta11ViarioMaylasky2026Config = {
  id: "carta_11_viario_maylasky_2026",
  name: "Carta XI: Sistema Viário e Drenagem - Maylasky (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Diretrizes Viárias e de Drenagem da Minuta do Plano Diretor 2026 (Agosto/2026 - Revisão 05)",
  escala: "1:12.500 (Indicada)",
  rasterUrl: "data/carta_11_viario_maylasky_mapa.webp?v=20261115_nowindrose",
  rasterBounds: [[-23.67791, -47.09913], [-23.54788, -46.94378]],
  url: "data/distrito_maylasky_sao_roque.geojson",
  style: (feature) => ({
    color: "#B45309",
    weight: 3.0,
    dashArray: "4, 4",
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#0284C7",
  weight: 2.0,
  description: "Carta XI Oficial da Revisão do Plano Diretor: Propostas viárias e diretrizes de drenagem do Distrito de Maylasky, integrando o eixo da Rodovia Engº Renê Benedito da Silva, travessias da ferrovia e escoamento hídrico do Córrego Maylasky.",
  tags: ["plano_diretor_2026", "carta_11", "maylasky", "sistema_viario", "drenagem", "rene_benedito"]
};

// --- carta_12_viario_canguera_2026.js ---
/**
 * Camada: Carta XII - Propostas do Sistema Viário e de Drenagem: Canguera (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Diretrizes do Sistema Viário e Drenagem Distrital (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188)
 */

export const carta12ViarioCanguera2026Config = {
  id: "carta_12_viario_canguera_2026",
  name: "Carta XII: Sistema Viário e Drenagem - Canguera (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Diretrizes Viárias e de Drenagem da Minuta do Plano Diretor 2026 (Agosto/2026 - Revisão 05)",
  escala: "1:12.500 (Indicada)",
  rasterUrl: "data/carta_12_viario_canguera_mapa.webp?v=20261115_nowindrose",
  rasterBounds: [[-23.66545, -47.29555], [-23.53541, -47.14019]],
  url: "data/distrito_canguera.geojson",
  style: (feature) => ({
    color: "#047857",
    weight: 3.0,
    dashArray: "4, 4",
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.75,
  cor: "#0D9488",
  weight: 2.0,
  description: "Carta XII Oficial da Revisão do Plano Diretor: Propostas viárias e diretrizes de drenagem do Distrito de Canguera, contemplando a Estrada do Vinho, Rod. Quintino de Lima (SP-077), ciclovias turísticas e proteção das calhas de macrodrenagem de Itupararanga.",
  tags: ["plano_diretor_2026", "carta_12", "canguera", "sistema_viario", "drenagem", "estrada_do_vinho"]
};

// --- carta_13_obras_prioritarias_2026.js ---
/**
 * Camada: Carta XIII - Intervenções e Obras Prioritárias SRQ-01 a SRQ-22 (Revisão do Plano Diretor 2024–2026)
 * Base Legal: Anexo de Obras Estruturantes e Ações Prioritárias da Minuta de Revisão do Plano Diretor (Revisão 05 - Agosto/2026)
 * Autoria Técnica: Eng. Civil David de Mello Berger (CREA: 5070025188)
 */

export const carta13ObrasPrioritarias2026Config = {
  id: "carta_13_obras_prioritarias_2026",
  name: "Carta XIII: Obras Estruturantes Prioritárias SRQ-01 a SRQ-22 (Plano Diretor 2026)",
  categoria: "Planejamento Urbano e Ordenamento Territorial",
  esfera: "Municipal",
  orgao: "Prefeitura da Estância Turística de São Roque / DPMA",
  marco_legal: "Programa de Intervenções e Obras Prioritárias da Minuta do Plano Diretor (Agosto/2026 - Revisão 05)",
  escala: "1:25.000 (Indicada)",
  rasterUrl: "data/carta_13_obras_prioritarias_mapa.webp?v=20261115_transp",
  rasterBounds: [[-23.65394, -47.20889], [-23.41153, -46.99093]],
  url: "data/territorio_municipal_sao_roque_web.geojson",
  style: (feature) => ({
    color: "#DC2626",
    weight: 2.5,
    fillOpacity: 0.0,
    opacity: 0.95
  }),
  defaultVisible: false,
  defaultOpacity: 0.80,
  cor: "#DC2626",
  weight: 2.2,
  description: "Carta XIII Oficial da Revisão do Plano Diretor: Mapeamento oficial das 22 Obras Estruturantes Prioritárias (SRQ-01 a SRQ-22) abrangendo intervenções em áreas de risco geológico/inundação, canalizações, novas pontes, duplicações de acessos e grandes eixos de infraestrutura.",
  tags: ["plano_diretor_2026", "carta_13", "obras_prioritarias", "srq01_srq22", "infraestrutura", "areas_de_risco", "drenagem"]
};

export const ALL_LAYERS = [
  divZonas50100mConfig,
  divConversaoRuralConfig,
  divConflitoHidricoConfig,
  divRiscoCarta13Config,
  divPlVsAudienciasConfig,
  divZoneamentoPl2026Config,
  divMataCamaraPublicoConfig,
  divEmendasLc39PerimetrosConfig,
  territorioMunicipalConfig,
  distritosConfig,
  setoresCensitariosConfig,
  logradourosConfig,
  zoneamentoConfig,
  minutaZoneamentoConfig,
  declividadeConfig,
  mdtConfig,
  hidrografiaConfig,
  geomorfologicoConfig,
  geologiaConfig,
  fragilidadePotencialConfig,
  pedologicoConfig,
  zoneamentoAmbientalConfig,
  apaItupararangaLimiteConfig,
  zonaProtecaoAeroportuariaCatarinaConfig,
  ahsConfig,
  vegetacaoArboreaConfig,
  rbcvCinturaoVerdeConfig,
  carta01Macrozoneamento2026Config,
  carta02Zue2026Config,
  carta03ConsolidacaoUrbana2026Config,
  carta04Sede2026Config,
  carta05Maylasky2026Config,
  carta06SaoJoaoNovo2026Config,
  carta07Canguera2026Config,
  carta08Corredores2026Config,
  carta09Aeis2026Config,
  carta10ViarioSede2026Config,
  carta11ViarioMaylasky2026Config,
  carta12ViarioCanguera2026Config,
  carta13ObrasPrioritarias2026Config
];

export function getLayersByTag(tag) {
  return ALL_LAYERS.filter(layer => layer.tags && layer.tags.includes(tag));
}

export function getLayerById(layerId) {
  return ALL_LAYERS.find(layer => layer.id === layerId);
}
