(function () {
  "use strict";

  const DATA = window.VALIDADOR_DATA || {};
  const PAINEL = DATA.painel_aprovacao || {};
  const CADEIAS_DATA = DATA.cadeias_e_artigos || {};
  const CENARIOS = DATA.cenarios_emendas || {};
  const EMENDAS_LIST = CENARIOS.catalogo_emendas || CENARIOS.catalogo_11_emendas || [];
  const TOT_EMENDAS = EMENDAS_LIST.length || 13;
  let activeEmendas = new Set(EMENDAS_LIST.map((e) => e.id));

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Preferências visuais (tema claro/escuro e tamanho da letra)
  const savedTheme = localStorage.getItem("sr_cid_theme") || "light";
  const savedFont = localStorage.getItem("sr_cid_font") || "normal";
  if (savedTheme === "dark") document.documentElement.setAttribute("data-theme", "dark");
  if (savedFont === "large") document.documentElement.setAttribute("data-font", "large");

  const themeBtn = document.getElementById("btn-theme-toggle");
  const fontBtn = document.getElementById("btn-font-toggle");
  function syncToggleLabels() {
    if (themeBtn) themeBtn.textContent = document.documentElement.getAttribute("data-theme") === "dark" ? "☀️" : "🌙";
    if (fontBtn) fontBtn.textContent = document.documentElement.getAttribute("data-font") === "large" ? "A-" : "A+";
  }
  syncToggleLabels();

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      if (next === "dark") document.documentElement.setAttribute("data-theme", "dark");
      else document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("sr_cid_theme", next);
      syncToggleLabels();
    });
  }
  if (fontBtn) {
    fontBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-font") === "large" ? "normal" : "large";
      if (next === "large") document.documentElement.setAttribute("data-font", "large");
      else document.documentElement.removeAttribute("data-font");
      localStorage.setItem("sr_cid_font", next);
      syncToggleLabels();
    });
  }

  // Navegação Inferior Fixa e Atalhos Internos
  function switchView(viewId) {
    document.querySelectorAll(".bnav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === viewId));
    document.querySelectorAll(".m-view").forEach((v) => v.classList.toggle("active", v.id === `view-${viewId}`));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelectorAll(".bnav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });
  document.addEventListener("click", (ev) => {
    const goBtn = ev.target.closest(".js-go-view");
    if (goBtn && goBtn.dataset.goView) {
      switchView(goBtn.dataset.goView);
    }
  });

  function evalRule(rule, activeSet) {
    const t = rule.condicao_tipo;
    const ems = rule.emendas || [];
    if (t === "ALL_ON") return ems.length > 0 && ems.every((id) => activeSet.has(id));
    if (t === "IS_OFF") return ems.length > 0 && ems.every((id) => !activeSet.has(id));
    if (t === "A_ON_B_OFF") return activeSet.has(rule.a) && !activeSet.has(rule.b);
    if (t === "XOR") return activeSet.has(rule.a) !== activeSet.has(rule.b);
    return false;
  }

  function evalImpasseState(im, activeSet) {
    const cond = String(im.condicao_emenda || "");
    if (cond.startsWith("COM_EMENDA:")) {
      const raw = cond.slice("COM_EMENDA:".length).trim();
      const isAnd = raw.includes("&");
      const ids = raw.split(isAnd ? "&" : "|").map((s) => s.trim()).filter(Boolean);
      const ativo = isAnd ? ids.every((id) => activeSet.has(id)) : ids.some((id) => activeSet.has(id));
      return {
        ativo,
        badge: ativo ? `ATIVO (${ids.join(isAnd ? " + " : " / ")})` : "INATIVO NESTE CENÁRIO",
        classe: ativo ? "m-pill-crit" : "m-pill-muted",
      };
    }
    if (cond.startsWith("AGRAVADO_POR_EMENDA")) {
      const agrav = activeSet.has("PLC03-E07") || activeSet.has("PLC04-E04");
      return {
        ativo: true,
        badge: agrav ? "AGRAVADO POR EMENDA" : im.esferas || "DIA 1",
        classe: "m-pill-crit",
      };
    }
    if (im.id === "DIA1-09" && activeSet.has("PLC03-E01")) {
      return {
        ativo: true,
        badge: "MITIGAÇÃO PARCIAL (PLC03-E01)",
        classe: "m-pill-warn",
      };
    }
    if (im.id === "DIA1-17" && activeSet.has("PLC03-E03") && activeSet.has("PLC03-E08")) {
      return {
        ativo: true,
        badge: "MITIGAÇÃO OODC (PLC03-E08)",
        classe: "m-pill-warn",
      };
    }
    return { ativo: true, badge: im.esferas || "DIA 1", classe: "m-pill-crit" };
  }

  function resolveBlocoTexto(b, emsAtivasNoArt) {
    const ver = b.versoes_emendas || {};
    const comboKey = (emsAtivasNoArt || []).join("+");
    if (comboKey && ver[comboKey]) return ver[comboKey];
    if (emsAtivasNoArt && emsAtivasNoArt.length === 1 && ver[emsAtivasNoArt[0]]) return ver[emsAtivasNoArt[0]];
    return b.com_emendas;
  }

  function activePresetMatch() {
    const presets = CENARIOS.presets_cenarios || [];
    return presets.find((p) => {
      const ids = p.emendas_ativas_ids || [];
      return ids.length === activeEmendas.size && ids.every((id) => activeEmendas.has(id));
    });
  }

  const STORY_MAP_LAYER = {
    "CAD-01": "div-zonas-50-100m,div-emendas-lc39-perimetros",
    "CAD-02": "div-conversao-rural",
    "CAD-03": "div-zoneamento-pl2026",
    "CAD-04": "div-mata-camara-publico,div-conflito-hidrico",
    "CAD-05": "div-risco-carta13",
    "CAD-06": "div-pl-vs-audiencias",
    "CAD-07": "div-emendas-lc39-perimetros,div-mata-camara-publico",
  };

  const FALLBACK_CIM_SUMMARY = {
    camadas: [
      { id: "div-zonas-50-100m", titulo: "ZUEs 50m–100m fora da mancha urbana", area_ha: 1141.71, destaque: "92,5% fora da área urbanizada IBGE (de 1.234,89 ha; Gab. 50m / Alt. máx. 100m)", cor: "#dc2626" },
      { id: "div-conversao-rural", titulo: "Conversão Rural→Urbano & Proteção PDA", area_ha: 2357.43, destaque: "2.357,43 ha brutos (saldo líq. 1.424,35 ha após 933,08 ha revertidos) · 1.323,30 ha em proteção do PDA", cor: "#d97706" },
      { id: "div-conflito-hidrico", titulo: "Áreas Hídricas (APP & AHS — União Real)", area_ha: 512.55, destaque: "512,55 ha (união real sem dupla contagem: 409,89 ha APP e 508,70 ha AHS, com 406,04 ha comuns)", cor: "#0284c7" },
      { id: "div-risco-carta13", titulo: "Manchas Prioritárias Carta XIII (Triagem)", area_ha: 746.35, destaque: "746,35 ha reconstruídos na Carta XIII (59,35 ha sobre conversão rural; triagem, não setor R3/R4 IPT)", cor: "#db2777" },
      { id: "div-pl-vs-audiencias", titulo: "Divergência Mapa do PL × Audiências", area_ha: 37.93, destaque: "37,93 ha de diferença externa (36,49 ha só no PL + 1,44 ha só nas audiências)", cor: "#e11d48" },
      { id: "div-zoneamento-pl2026", titulo: "Zoneamento Proposto PL 2026 (13 Zonas)", area_ha: 30699.4, destaque: "Mapa completo do KMZ protocolado na Câmara (inclui ZUPA +150% e ZUEs 50-100m)", cor: "#ea580c" },
      { id: "div-mata-camara-publico", titulo: "Mata da Câmara & Amortecimento 500m (Público)", area_ha: 547.96, destaque: "120,04 ha de Parque + 427,92 ha de Zona de Amortecimento (100% público/sem LGPD)", cor: "#15803d" },
      { id: "div-emendas-lc39-perimetros", titulo: "Perímetros das Emendas ao PLC 03 (Raio 3 km UC + OUC ZUEs)", area_ha: 4835.33, destaque: "4.835,33 ha (15,8% de São Roque) no raio de 3 km do PNMSR Mata da Câmara (Emenda 04/PLC 03) + 1.234,89 ha de ZUEs Econômica/Estratégica em OUC (Emendas 02, 03 e 05/PLC 03)", cor: "#16a34a" },
    ],
    distritos: [
      { distrito: "Canguera", lat: -23.61401, lng: -47.12956 },
      { distrito: "Mailasqui", lat: -23.58018, lng: -47.0729 },
      { distrito: "São João Novo", lat: -23.53324, lng: -47.04691 },
      { distrito: "São Roque", lat: -23.50317, lng: -47.13796 },
    ],
  };
  let cimSummary = FALLBACK_CIM_SUMMARY;

  // Dados simples para cidadãos ligados às 7 cadeias reais (saneamento factual e probatório)
  const SIMPLE_STORIES = [
    {
      cadId: "CAD-01",
      titulo: "Prédios 50–100m, OUC/Catarina (E08) e lote mínimo pela metade na ZUE Turística (E05/PLC 04)",
      resumoSimples:
        "92,5% das ZUEs verticais ficam fora da mancha urbana (IBGE). Sem Emenda 03/PLC 04 o gabarito vai a 100m direto; com ela vai a 50m (altura máx. 100m), sobe Área Verde em Manancial (10%→30%), ZUE-IT (10%→20%) e ZUE-OE (2%→10%), e Emenda 05/PLC 03 quebra sem Emenda 02. Além disso, Emenda 08/PLC 03 apaga a proteção aeronáutica do Aeroporto Catarina (§ 1º Art. 68) com texto genérico sobre todo o Art. 68 e Emenda 05/PLC 04 reduz o lote da ZUE-IT de 1.000 m² para até 500 m² priorizando acesso controlado.",
      ondeImpacta: "Vetor Norte (Castello Branco / Mombaça), raio de 10 km do Aeroporto Catarina e ZUE Turística.",
      shareKey: "predios",
    },
    {
      cadId: "CAD-02",
      titulo: "Ampliação industrial em Maylasky (SP-274): Emendas espelhadas PLC 03-07 e PLC 04-04 em colisão",
      resumoSimples:
        "A Emenda 07/PLC 03 e a Emenda 04/PLC 04 ampliam a ZUCAe / Corredor de Maylasky para o lado direito da Rod. Eng. Renê Benedito (SP-274, trecho São João Novo–Maylasky). Votar só uma cria conflito direto entre LC 39 e LC 40; mesmo juntas, faltam índices no Anexo VI, definição da profundidade dos lotes lindeiros, estudo de tráfego na rodovia e avaliação de impacto na rede de saúde (único hospital SUS municipal, distante 7,2 km, com 70 leitos SUS e pico de 91% na UTI em ago/2024).",
      ondeImpacta: "Maylasky, São João Novo e eixo da SP-274 (a ~7,2 km de deslocamento viário até a Santa Casa na Sede).",
      shareKey: "maylasky",
    },
    {
      cadId: "CAD-03",
      titulo: "Alvará e registro em risco em São João Novo e corredores",
      resumoSimples:
        "O PLC 04 altera e revoga o Art. 80 ao mesmo tempo; a Emenda 03/PLC 04 tacha a linha de São João Novo no Anexo III; ZUCA e ZUCAe ficam apenas no Anexo VII (sem índices no Anexo VI) e ZUCV sumiu das tabelas — somando 19 ocorrências que comprometem alvarás e certidões.",
      ondeImpacta: "São João Novo e corredores comerciais da cidade.",
      shareKey: "sjn",
    },
    {
      cadId: "CAD-04",
      titulo: "ZUPA (+150%), APP canalizada (Emenda 01/PLC 03) e lacunas sobre mananciais",
      resumoSimples:
        "A taxa de ocupação e o coeficiente na ZUPA sobem 150% (TO 10%→25% e CA 0,2→0,5). A Emenda 01/PLC 03 melhora o Art. 8º restringindo redução de APP aos trechos já canalizados, mas o Art. 78 §1º ainda prevê descaracterização sem rito estadual e a ZUE Manancial segue fora do Art. 122 parágrafo único.",
      ondeImpacta: "Entorno da Mata da Câmara e bacia da APA Itupararanga.",
      shareKey: "agua",
    },
    {
      cadId: "CAD-05",
      titulo: "Adensamento central sobre bacia de cheias do Guaçu e 5 nós viários revogados",
      resumoSimples:
        "Mantém alto potencial construtivo central (ZUR-ad CA máx. 4,0 / 24m–30m e ZUC CA máx. 4,8) enquanto revoga 5 intervenções viárias do Art. 125 sem PlanMob e sem macrodrenagem equivalente em bacia onde o PGRI Guaçu 2024 aponta de 1.018 a 1.848 imóveis expostos.",
      ondeImpacta: "Centro, Av. Antonino Dias Bastos, Av. John Kennedy e acessos à Santa Casa.",
      shareKey: "enchentes",
    },
    {
      cadId: "CAD-06",
      titulo: "Orçamento (PPA/LDO/LOA), quilombolas (1.500m AEIA-7) e remanejamento na OUC",
      resumoSimples:
        "Em 2025 Urbanismo liquidou 35,5% da dotação prevista sem vínculo PPA/LDO/LOA nos PLCs. A Emenda 03/PLC 03 destina contrapartidas a até 1.500m da AEIA-7 ao Fundo Quilombola e a Emenda 02/PLC 03 vincula OUC ao Mombaça (Art. 85), porém falta certificação do mapa de 347,51 ha do Quilombo do Carmo e lei do FMQ.",
      ondeImpacta: "Orçamento municipal de obras, Mombaça (AEIU 7) e entorno quilombola em Canguera.",
      shareKey: "orcamento",
    },
    {
      cadId: "CAD-07",
      titulo: "Colisão na Educação (Emenda 06 CME × Emenda 08) + EIV 3 km sem certidão da SABESP",
      resumoSimples:
        "A Emenda 06/PLC 03 (CME) atualiza o PNE 2026–2036, fixa 15 meses para o PME e proíbe fechar escolas sem audiência — MAS a Emenda 08/PLC 03 reescreve o mesmo Art. 142 cortando os 15 meses e as travas escolares! Na área ambiental, Emenda 04 cria EIV em 3 km da Mata da Câmara, porém apaga a certidão de água/esgoto da concessionária no Art. 15 § 2º.",
      ondeImpacta: "Escolas municipais (rurais/bairros) e raio de 3 km do PNMSR Mata da Câmara (4.835 ha).",
      shareKey: "emendas13",
    },
  ];

  // Central de compartilhamento cívico-informativo
  const SHARE_TOPICS = [
    {
      id: "geral",
      chip: "Resumo Geral",
      titulo: "PLANO DIRETOR 2026: O QUE CORRIGIR ANTES DO VOTO",
      numero: "2 Eixos Impeditivos · 14–20 Impasses Dia 1",
      corpo: "Cruzamos PLCs 03/04 e todas as 13 emendas (8 LC 39 + 5 LC 40): há avanços em UCs, OODC e educação, mas persistem contradições literais (Arts. 80/108), colisões entre emendas (E06×E08) e lacunas de suporte (Art. 42-B).",
      fonte: "28 docs Consulta Pública (4.341 págs) + PLCs 03/04 + 13 Emendas (PLC 03 01–08 + PLC 04 01–05).",
    },
    {
      id: "emendas13",
      chip: "13 Emendas",
      titulo: "PACOTE DAS 13 EMENDAS: AVANÇOS, CHOQUES E COLATERAIS",
      numero: "8 EMENDAS NO PLC 03 + 5 NO PLC 04",
      corpo: "Emendas recentes trazem transição OODC, SP-ÁGUAS, Área Verde (30% Manancial / 20% ZUE-IT) e proteção a UCs, mas Emenda 08 apaga regra do Aeroporto Catarina (§ 1º Art. 68) e colide com Emenda 06 nas escolas, Emenda 04 apaga certidão SABESP e Emenda 05/PLC 04 corta lote da ZUE-IT a 500 m².",
      fonte: "Emendas 01–08/PLC 03 + Emendas 01–05/PLC 04 e Regras de Interação (INT-01 a INT-15).",
    },
    {
      id: "educacao",
      chip: "Educação (E06 × E08)",
      titulo: "CHOQUE NO ART. 142: EMENDA 06 (CME) × EMENDA 08",
      numero: "LEI 15.388/2026 · TRAVA CONTRA FECHAR ESCOLAS",
      corpo: "A Emenda 06 (CME) atualiza PNE 2026–2036, fixa 15 meses para o PME e exige estudo + audiência + CME para fechar escolas (§§ 6º–7º). A Emenda 08 reescreve o mesmo Art. 142 sem o prazo de 15 meses e sem os §§ 6º–7º.",
      fonte: "Emendas 06 e 08/2026 ao PLC 03 (Art. 142) + Lei 15.388/2026 + Lei 14.640/2023.",
    },
    {
      id: "predios",
      chip: "Prédios 50–100m",
      titulo: "ZUES DE 50m–100m FORA DA ÁREA URBANIZADA",
      numero: "92,5% FORA DA MANCHA URBANA (IBGE)",
      corpo: "1.141,71 ha de ZUEs com gabarito 50m / altura máx. 100m ficam fora da mancha urbanizada atual do IBGE, com 14,75 ha em APP 30m e 12,61 ha sobre manchas prioritárias da Carta XIII (triagem).",
      fonte: "Validação cartográfica independente (EPSG:31983) sobre o KMZ oficial protocolado na Câmara.",
    },
    {
      id: "agua",
      chip: "Água, Esgoto e PDA",
      titulo: "EXPANSÃO URBANA COM DÉFICIT DE SANEAMENTO",
      numero: "33% ÁGUA RURAL · 61,3% ESGOTO",
      corpo: "A área rural tem só 33% de cobertura de água (ARSESP 2025) e o atendimento de esgoto é 61,3% (51,6% coleta SNIS). A conversão rural→urbano (2.357 ha brutos; 1.424 ha líquidos) incide 1.323 ha sobre zonas ambientais do PDA.",
      fonte: "ARSESP Ano-Base 2025, SNIS 2024, Plano de Diretrizes (p. 121) e auditoria espacial CIM.",
    },
    {
      id: "garagem",
      chip: "Vagas e Obras",
      titulo: "CONTRADIÇÕES NO TEXTO GERAM IMPASSE NO DIA 1",
      numero: "ART. 80 E ART. 108 EM CONFLITO LITERAL",
      corpo: "O PLC 04 altera e revoga os mesmos Arts. 80 e 108 ao mesmo tempo, e sobrescreve 'área construída' no Art. 4º — criando insegurança imediata para garagens, alvarás e cartórios.",
      fonte: "Confronto literal dos PDFs oficiais do PLC 04/2026 (Art. 1º × Art. 2º, XXII e XXX).",
    },
    {
      id: "maylasky",
      chip: "Maylasky",
      titulo: "SP-274 (MAYLASKY–SJN): CORREDOR SEM ESTUDO VIÁRIO E SEM ÍNDICES",
      numero: "SEM ANEXO VI · SEM LARGURA DA FAIXA · 7,2 km DA SANTA CASA",
      corpo: "Emendas 07/PLC 03 e 04/PLC 04 ampliam a ZUCAe na SP-274 sem índices no Anexo VI, sem profundidade definida dos lotes e sem estudo viário ou audiência, enquanto o PLC 03 revoga o Art. 126. A 7,2 km do único hospital SUS (70 leitos; pico de 91% na UTI em ago/2024), o eixo exige estudos prévios.",
      fonte: "Emendas 07/PLC 03 e 04/PLC 04, CNES 2082721, CEJAM 2024, FNS 03/2026 e atas oficiais.",
    },
    {
      id: "enchentes",
      chip: "Enchentes Centro",
      titulo: "ADENSAMENTO CENTRAL EM BACIA DE CHEIAS DO GUAÇU",
      numero: "1.018 A 1.848 IMÓVEIS EXPOSTOS (PGRI)",
      corpo: "Mantém CA até 4,0 (ZUR-ad) e 4,8 (ZUC) enquanto revoga 5 nós viários do Art. 125 sem PlanMob aprovado, sobre bacia onde a modelagem do PGRI Guaçu 2024 aponta risco de cheias.",
      fonte: "PGRI Guaçu 2024 (p. 14) e Diagnóstico Físico-Territorial da Prefeitura (p. 120).",
    },
    {
      id: "sjn",
      chip: "São João Novo",
      titulo: "SÃO JOÃO NOVO: ART. 80 EM CONFLITO E LINHA TACHADA",
      numero: "628,5 ha CONVERTIDOS · EMENDA 03",
      corpo: "A Emenda 03 tacha 'ZUE - Chácaras São João Novo', o Art. 80 é alterado e revogado no mesmo PLC e 19 trechos citam siglas sem índices no Anexo VI, gerando insegurança para alvarás.",
      fonte: "Emenda 03/2026 (Anexo III) + Consolidação LC 40 × PLC 04.",
    },
    {
      id: "orcamento",
      chip: "Orçamento",
      titulo: "METAS URBANAS SEM VÍNCULO COM PPA, LDO E LOA",
      numero: "35,5% LIQUIDADO EM URBANISMO (2025)",
      corpo: "Em 2025 a função Urbanismo liquidou 35,5% da dotação atualizada e os PLCs não trazem o vínculo orçamentário (PPA/LDO/LOA) recomendado pela própria Controladoria Interna.",
      fonte: "Prestação de Contas 2025 (Siscam) e Memorando da Controladoria Interna (p. 728).",
    },
  ];

  function waUrlFor(text) {
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  function formatShareText(topic) {
    return (
      `${topic.titulo}\n` +
      `Dado verificado: ${topic.numero}\n\n` +
      `${topic.corpo}\n\n` +
      `Fonte: ${topic.fonte}\n` +
      `Sistema Cidadão & Mapas GIS: https://administradorgeral.github.io/sao-roque-gis-hub/\n` +
      `Consulta Pública Oficial: https://www.saoroque.sp.gov.br/servicos/consulta-publica-revisao-plano-diretor`
    );
  }

  // 1. RENDER INÍCIO
  function renderHome() {
    const cab = PAINEL.cabecalho || {};
    const cnt = cab.contagem_semaforo || {};
    const sim = PAINEL.simulacao_se_votado_assim || {};
    const impasses = sim.impasses_dia_um_juridicos || [];
    const ativosCount = impasses.filter((im) => evalImpasseState(im, activeEmendas).ativo).length;
    const presetAtual = activePresetMatch();
    const nomeCenario = presetAtual ? presetAtual.titulo : `Cenário Personalizado (${activeEmendas.size}/${TOT_EMENDAS} emendas)`;
    const plc3Cnt = EMENDAS_LIST.filter((e) => Number(e.plc_alvo) === 3).length || 8;
    const plc4Cnt = EMENDAS_LIST.filter((e) => Number(e.plc_alvo) === 4).length || 5;
    const sob = (sim.validacao_cartografica_cim || {}).sobreposicoes_zonas_50m_100m || {};
    const tot50 = Number(sob.zonas_50m_100m_total_ha || 1234.89);
    const fora50 = Number(sob.zonas_50m_100m_fora_mancha_ibge_ha || 1141.71);
    const pctFora = tot50 > 0 ? ((fora50 / tot50) * 100).toFixed(1) : "92.5";

    const txtDocs = cab.paginas_com_texto_indexado || 3277;
    document.getElementById("home-verdict-banner").innerHTML = `
      <h2>O que precisa ser corrigido antes da votação</h2>
      <p>Cruzamos <strong>${esc(cab.documentos_oficiais_indexados || 28)} documentos oficiais da Consulta Pública (${esc((cab.paginas_oficiais_indexadas || 4341).toLocaleString("pt-BR"))} páginas totais; ${esc(txtDocs.toLocaleString("pt-BR"))} com texto pesquisável)</strong> com os PLCs 03/04 e todas as <strong>${esc(TOT_EMENDAS)} emendas (${esc(plc3Cnt)} ao PLC 03 + ${esc(plc4Cnt)} ao PLC 04)</strong>: 2 eixos têm vícios impeditivos e 6 exigem estudos prévios.</p>
    `;

    document.getElementById("home-kpis").innerHTML = `
      <div class="m-kpi"><div class="m-kpi-val">${esc(cnt.IMPEDITIVO || 2)} / ${esc(cnt.CONDICIONADO || 6)}</div><div class="m-kpi-lbl">Eixos impeditivos / condicionados</div></div>
      <div class="m-kpi"><div class="m-kpi-val">${esc(ativosCount)} / ${esc(impasses.length)}</div><div class="m-kpi-lbl">Impasses ativos no cenário (${esc(activeEmendas.size)} emendas)</div></div>
      <div class="m-kpi"><div class="m-kpi-val">${esc(pctFora.replace(".", ","))}%</div><div class="m-kpi-lbl">Das ZUEs 50–100m fora da mancha IBGE</div></div>
      <div class="m-kpi"><div class="m-kpi-val">${esc(TOT_EMENDAS)}</div><div class="m-kpi-lbl">Emendas analisadas (${esc(plc3Cnt)} PLC 03 + ${esc(plc4Cnt)} PLC 04)</div></div>
    `;

    const strip = document.getElementById("home-scenario-strip");
    if (strip) {
      strip.innerHTML = `
        <div class="scenario-mini-head">
          <strong>⚖️ Simulação ativa: ${esc(nomeCenario)}</strong>
          <span class="m-pill m-pill-info">${esc(activeEmendas.size)}/${esc(TOT_EMENDAS)} ligadas</span>
        </div>
        <div class="m-btn-row-wrap">
          <button class="m-btn m-btn-sm m-btn-primary js-go-view" data-go-view="emendas" type="button">Simular Com/Sem Emendas &amp; Blocos da Lei →</button>
          <button class="m-btn m-btn-sm m-btn-outline" id="btn-home-toggle-sem" type="button">${activeEmendas.size === 0 ? `Ligar todas (${TOT_EMENDAS})` : `Comparar Sem Emendas (0/${TOT_EMENDAS})`}</button>
        </div>`;
      const tBtn = document.getElementById("btn-home-toggle-sem");
      if (tBtn) {
        tBtn.addEventListener("click", () => {
          activeEmendas = activeEmendas.size === 0 ? new Set(EMENDAS_LIST.map((e) => e.id)) : new Set();
          renderHome();
          renderTravasView();
          renderEmendasView();
        });
      }
    }

    const cads = CADEIAS_DATA.cadeias_combinadas || [];
    const cadMap = Object.fromEntries(cads.map((c) => [c.id, c]));

    const balancedHtml = `
      <article class="m-card" style="border-left:4px solid #15803d;">
        <div class="m-card-head">
          <h3 class="m-card-title">Avanços e salvaguardas nos projetos e emendas</h3>
          <span class="m-pill m-pill-ok">CONTRAPROVA</span>
        </div>
        <p class="m-simple-box">Para informar com equilíbrio: os textos e emendas trazem proteção a mata nativa (E01/PLC 04, E04/PLC 03), APP restrita a córregos canalizados (E01/PLC 03), PNE 2026–2036 e trava contra fechar escolas (E06/PLC 03), transição OODC + SP-ÁGUAS + Caputera + fossas regulares (E08/PLC 03), Planos de Manejo UCs e blindagem contra decreto na ZUE-IT (E05/PLC 04), OUC/FMQ (E02/03/05 PLC 03), AEIA-12 e 933 ha revertidos a Rural.</p>
      </article>`;

    document.getElementById("home-stories").innerHTML =
      balancedHtml +
      SIMPLE_STORIES.map((st) => {
      const cad = cadMap[st.cadId] || {};
      const firstPiece = (cad.pecas || [])[0];
      const normChips = (cad.confluencia_multiesfera || [])
        .slice(0, 4)
        .map((n) => `<span class="m-pill m-pill-info">${esc(n.norma)}</span>`)
        .join(" ");
      const shareTopic = SHARE_TOPICS.find((t) => t.id === st.shareKey) || SHARE_TOPICS[0];
      const mapLayerId = STORY_MAP_LAYER[st.cadId] || "div-zonas-50-100m";

      return `
      <article class="m-card">
        <div class="m-card-head">
          <h3 class="m-card-title">${esc(st.titulo)}</h3>
          <span class="m-pill ${cad.semaforo === "IMPEDITIVO" ? "m-pill-crit" : "m-pill-warn"}">${esc(cad.semaforo || "ALERTA")}</span>
        </div>
        <p class="m-simple-box">${esc(st.resumoSimples)}</p>
        <div class="m-impact-strip"><strong>Onde pesa mais:</strong> ${esc(st.ondeImpacta)}</div>
        <div class="m-btn-row-wrap">
          <a class="m-btn m-btn-sm m-btn-primary" href="mapa.html?camada=${encodeURIComponent(mapLayerId)}">🗺️ Ver no Mapa GIS →</a>
          <a class="m-btn m-btn-sm m-btn-whatsapp" href="${esc(waUrlFor(formatShareText(shareTopic)))}" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>
          <button class="m-btn m-btn-sm m-btn-outline js-open-share-topic" data-topic="${esc(st.shareKey)}" type="button">🖼️ Card PNG</button>
        </div>
        <details class="legal-drawer">
          <summary>⚖️ Ver base jurídica, artigos envolvidos e leis superiores</summary>
          <div class="legal-drawer-body">
            <p><strong>Mecanismo normativo combinado (${esc(st.cadId)}):</strong> ${esc(cad.resumo_mecanismo || "")}</p>
            <p><strong>Artigos acoplados:</strong> ${esc((cad.pecas || []).map((p) => `${p.lei} Art. ${p.artigo}`).join(", "))}</p>
            <div class="chip-wrap" style="margin:6px 0 10px;">${normChips}</div>
            ${
              firstPiece
                ? `<a class="m-btn m-btn-sm m-btn-primary" href="validador/index.html?tab=diff&lei=${encodeURIComponent(firstPiece.lei)}&art=${encodeURIComponent(firstPiece.artigo)}">Abrir ${esc(firstPiece.lei)} Art. ${esc(firstPiece.artigo)} no Comparador Técnico →</a>`
                : ""
            }
          </div>
        </details>
      </article>`;
    }).join("");

    document.querySelectorAll(".js-open-share-topic").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedShareTopicId = btn.dataset.topic;
        renderShareCenter();
        switchView("share");
      });
    });
  }

  // 2. RENDER SEU BAIRRO
  const BAIRRO_CHIPS = [
    { id: "ALL", label: "Toda São Roque", q: "" },
    { id: "centro", label: "Centro / Guaçu", q: "antonino" },
    { id: "maylasky", label: "Maylasky", q: "maylasky" },
    { id: "sjn", label: "São João Novo", q: "são joão" },
    { id: "canguera", label: "Canguera / Quilombo", q: "canguera" },
    { id: "mata", label: "Mata da Câmara / Manancial", q: "mata da câmara" },
    { id: "vetor", label: "Vetor Norte 50–100m", q: "zue" },
    { id: "vagas", label: "Garagens / Art. 108", q: "108" },
  ];
  let activeBairroChip = "ALL";

  function renderBairroView() {
    const sim = PAINEL.simulacao_se_votado_assim || {};
    const distritos = sim.estresse_por_distrito || [];
    const q = (document.getElementById("bairro-search").value || "").trim().toLowerCase();

    document.getElementById("bairro-chips").innerHTML = BAIRRO_CHIPS.map(
      (c) => `<button class="m-chip ${activeBairroChip === c.id ? "active" : ""}" data-id="${esc(c.id)}" data-q="${esc(c.q)}" type="button">${esc(c.label)}</button>`
    ).join("");

    document.querySelectorAll("#bairro-chips .m-chip").forEach((ch) => {
      ch.addEventListener("click", () => {
        activeBairroChip = ch.dataset.id;
        document.getElementById("bairro-search").value = ch.dataset.q;
        renderBairroView();
      });
    });

    const filteredDist = distritos.filter((d) => !q || d.distrito.toLowerCase().includes(q) || q.includes("zue"));
    const distLinkMap = Object.fromEntries((cimSummary.distritos || []).map((x) => [x.distrito.toLowerCase(), x]));
    document.getElementById("bairro-districts-wrap").innerHTML = filteredDist
      .map((d) => {
        const isLinhaReta = String(d.metodo_viario || "").includes("linha_reta");
        const distLbl = isLinhaReta
          ? "Distância em linha reta até a Santa Casa (malha desconexa)"
          : "Distância viária até a Santa Casa (único hospital SUS)";
        const dl = distLinkMap[String(d.distrito || "").toLowerCase()];
        const mapHref = dl
          ? `mapa.html?camada=div-zonas-50-100m,div-conversao-rural&lat=${encodeURIComponent(dl.lat)}&lng=${encodeURIComponent(dl.lng)}&z=14`
          : "mapa.html?camada=div-conversao-rural";
        return `
      <div class="m-card">
        <div class="m-card-head">
          <h3 class="m-card-title">Distrito: ${esc(d.distrito)}</h3>
          <span class="m-pill m-pill-info">${esc(d.setores)} setores IBGE</span>
        </div>
        <div class="m-metric-row">
          <div class="m-metric-box"><strong>${esc(Number(d.conversao_rural_urbano_ha).toFixed(1).replace(".", ","))} ha</strong>Conversão rural → não rural (2006×2026)</div>
          <div class="m-metric-box"><strong>${esc(Number(d.expansao_sobre_pda_ha).toFixed(1).replace(".", ","))} ha</strong>Conversão sobre proteção ambiental do PDA</div>
          <div class="m-metric-box"><strong>${esc(Number(d.hidrico_app_ahs_ha).toFixed(1).replace(".", ","))} ha</strong>União APP 30m / AHS na área convertida</div>
          <div class="m-metric-box"><strong>${esc(Number(d.dist_rede_principal_santa_casa_km).toFixed(2).replace(".", ","))} km</strong>${esc(distLbl)}</div>
        </div>
        <div class="m-btn-row-wrap" style="margin-top:10px;">
          <a class="m-btn m-btn-sm m-btn-primary" href="${esc(mapHref)}">🗺️ Ver ${esc(d.distrito)} no Mapa GIS →</a>
        </div>
      </div>`;
      })
      .join("");

    const arts = (CADEIAS_DATA.artigos_interligados || []).filter((a) => a.tem_localizacao_real);
    const filteredArts = arts.filter((a) => {
      if (!q) return a.cadeias_ids && a.cadeias_ids.length > 0;
      const hay = `${a.lei} ${a.artigo} ${a.local_referencia} ${a.impacto_na_cidade} ${a.texto_consolidado}`.toLowerCase();
      return hay.includes(q);
    });
    const shown = filteredArts.slice(0, 18);
    document.getElementById("bairro-art-count").textContent = `${filteredArts.length} dispositivo(s) encontrado(s)${filteredArts.length > 18 ? " (exibindo os 18 principais)" : ""}.`;

    document.getElementById("bairro-articles-list").innerHTML = shown
      .map(
        (a) => `
      <article class="m-card">
        <div class="m-card-head">
          <h4 class="m-card-title">${esc(a.lei)} — Art. ${esc(a.artigo)}</h4>
          <span class="m-pill m-pill-warn">${esc(a.operacao)}</span>
        </div>
        <p class="m-simple-box">${esc(a.impacto_na_cidade)}</p>
        <div class="m-btn-row-wrap">
          <a class="m-btn m-btn-sm m-btn-primary" href="${esc(a.street_view_url)}" target="_blank" rel="noopener noreferrer">📍 Ver local no Google Street View ↗</a>
          <a class="m-btn m-btn-sm m-btn-outline" href="validador/index.html?tab=diff&lei=${encodeURIComponent(a.lei)}&art=${encodeURIComponent(a.artigo)}">⚖️ Ver texto comparado</a>
        </div>
      </article>`
      )
      .join("");
  }
  document.getElementById("bairro-search").addEventListener("input", () => {
    activeBairroChip = "CUSTOM";
    renderBairroView();
  });

  // 3. RENDER DIA 1 (14 BASE + CONDICIONAIS A EMENDAS)
  let activeTravaCat = "ALL";

  function renderTravasView() {
    const impasses = (PAINEL.simulacao_se_votado_assim || {}).impasses_dia_um_juridicos || [];
    const withState = impasses.map((im) => ({ ...im, _st: evalImpasseState(im, activeEmendas) }));
    const ativosCount = withState.filter((x) => x._st.ativo).length;
    const heading = document.getElementById("travas-heading");
    if (heading) {
      heading.textContent = `${ativosCount} Impasses Jurídicos no Dia 1 (${activeEmendas.size}/${TOT_EMENDAS} emendas ligadas)`;
    }
    const banner = document.getElementById("travas-scenario-banner");
    if (banner) {
      banner.innerHTML = `
        <div class="scenario-mini-head">
          <span><strong>Cenário:</strong> ${esc(activeEmendas.size)}/${TOT_EMENDAS} emendas ativas (14 base + ${Math.max(0, ativosCount - 14)} por emendas)</span>
          <button class="m-btn m-btn-sm m-btn-outline js-go-view" data-go-view="emendas" type="button">Ajustar Emendas</button>
        </div>`;
    }

    const cats = ["ALL", ...new Set(impasses.map((i) => i.categoria).filter(Boolean))];
    document.getElementById("travas-cat-chips").innerHTML = cats
      .map(
        (c) => `<button class="m-chip ${activeTravaCat === c ? "active" : ""}" data-cat="${esc(c)}" type="button">${esc(c === "ALL" ? `Todas (${ativosCount}/${impasses.length} ativas)` : c)}</button>`
      )
      .join("");
    document.querySelectorAll("#travas-cat-chips .m-chip").forEach((b) => {
      b.addEventListener("click", () => {
        activeTravaCat = b.dataset.cat;
        renderTravasView();
      });
    });

    const filtered = withState
      .filter((i) => activeTravaCat === "ALL" || i.categoria === activeTravaCat)
      .sort((a, b) => Number(b._st.ativo) - Number(a._st.ativo));

    document.getElementById("travas-list").innerHTML = filtered
      .map(
        (im) => `
      <article class="m-card ${im._st.ativo ? "" : "trava-inactive"}">
        <div class="m-card-head">
          <h3 class="m-card-title">${esc(im.id)} · ${esc(im.categoria || "")}</h3>
          <span class="m-pill ${esc(im._st.classe)}">${esc(im._st.badge)}</span>
        </div>
        <p class="m-simple-box"><strong>O que trava na prática:</strong> ${esc(im.o_que_acontece_na_pratica)}</p>
        <div class="m-impact-strip"><strong>Consequência imediata:</strong> ${esc(im.consequencia)}</div>
        <details class="legal-drawer">
          <summary>⚖️ Ver dispositivo legal envolvido</summary>
          <div class="legal-drawer-body">
            <p><strong>Referência normativa:</strong> ${esc(im.dispositivo)}</p>
            ${im.condicao_emenda ? `<p><strong>Condição de emenda:</strong> ${esc(im.condicao_emenda)}</p>` : ""}
            <div class="m-btn-row-wrap">
              <a class="m-btn m-btn-sm m-btn-whatsapp" href="${esc(waUrlFor(`${im.dispositivo}\n\n${im.o_que_acontece_na_pratica}\nConsequência: ${im.consequencia}\n\nFonte: Auditoria do Plano Diretor de São Roque`))}" target="_blank" rel="noopener noreferrer">💬 Enviar no WhatsApp</a>
              <a class="m-btn m-btn-sm m-btn-outline" href="validador/index.html?tab=approval">Ver tabela completa no Modo Técnico →</a>
            </div>
          </div>
        </details>
      </article>`
      )
      .join("");
  }

  // 4B. SIMULADOR DAS 13 EMENDAS (INDIVIDUAIS / CONJUNTO) + BLOCOS COMPARADOS
  function renderEmendasView() {
    const presetsEl = document.getElementById("emendas-presets");
    const diagsEl = document.getElementById("emendas-diagnostics");
    const togglesEl = document.getElementById("emendas-toggles");
    const blocosEl = document.getElementById("emendas-blocos-wrap");
    if (!presetsEl || !diagsEl || !togglesEl || !blocosEl) return;

    const presets = CENARIOS.presets_cenarios || [];
    const currentPreset = activePresetMatch();
    presetsEl.innerHTML = presets
      .map(
        (p) =>
          `<button class="m-chip ${currentPreset && currentPreset.id === p.id ? "active" : ""}" data-preset="${esc(p.id)}" type="button">${esc(p.titulo.split("—")[0].trim())} (${esc(p.qtd_ativas)}/${esc(TOT_EMENDAS)})</button>`
      )
      .join("");
    presetsEl.querySelectorAll(".m-chip").forEach((b) => {
      b.addEventListener("click", () => {
        const p = presets.find((x) => x.id === b.dataset.preset);
        if (!p) return;
        activeEmendas = new Set(p.emendas_ativas_ids || []);
        renderEmendasView();
        renderHome();
        renderTravasView();
      });
    });

    const rules = (CENARIOS.regras_interacao || []).filter((r) => evalRule(r, activeEmendas));
    diagsEl.innerHTML =
      rules.length === 0
        ? `<div class="diag-card diag-info"><h4>Cenário neutro (sem alertas especiais de acoplamento disparados)</h4><p>Experimente ligar/desligar emendas abaixo para testar conflitos entre si e efeitos colaterais.</p></div>`
        : rules
            .map((r) => {
              const cls =
                r.severidade === "CRITICO"
                  ? "diag-crit"
                  : r.severidade === "ALTO"
                  ? "diag-alto"
                  : r.tipo === "SINERGIA_BLOCO" || r.tipo === "SINERGIA_E_CONTRAPONTO"
                  ? "diag-ok"
                  : "diag-info";
              return `
          <article class="diag-card ${cls}">
            <h4>[${esc(r.id)} · ${esc(r.severidade)}] ${esc(r.titulo)}</h4>
            <p>${esc(r.descricao)}</p>
            ${r.recomendacao ? `<p style="margin-top:5px;"><strong>Correção recomendada:</strong> ${esc(r.recomendacao)}</p>` : ""}
          </article>`;
            })
            .join("");

    const blocos = CENARIOS.blocos_comparados || [];
    const renderGroup = (label, list) =>
      `<div class="emenda-group-title">${esc(label)}</div>` +
      list
        .map((e) => {
          const isOn = activeEmendas.has(e.id);
          const badgeCls =
            e.badge_classe === "b-CRITICO" || e.orientacao_efeito === "PERMISSIVA"
              ? "m-pill-crit"
              : e.orientacao_efeito === "PROTETIVA" || e.orientacao_efeito === "PROTETIVA_SOCIAL" || e.orientacao_efeito === "COMPENSATORIA"
              ? "m-pill-ok"
              : "m-pill-warn";
          const riscosTxt = Array.isArray(e.riscos_introduzidos)
            ? e.riscos_introduzidos.filter(Boolean).join(" • ")
            : String(e.riscos_introduzidos || "");
          const artsBlocos = blocos.filter((b) => (b.emendas_ids || []).includes(e.id));
          return `
          <article class="emenda-toggle-card ${isOn ? "is-on" : "is-off"}">
            <div class="emenda-toggle-head">
              <div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                  <span class="m-pill ${badgeCls}">${esc(e.orientacao_label || e.orientacao_efeito)}</span>
                  <span class="m-pill m-pill-info">${esc(e.lei_alvo)} · Arts. ${esc((e.artigos_alvo || []).join(", "))}</span>
                </div>
                <h3 class="m-card-title">${esc(e.numero)}</h3>
              </div>
              <label class="emenda-switch">
                <input type="checkbox" class="js-emenda-chk" data-eid="${esc(e.id)}" ${isOn ? "checked" : ""}>
                <span>${isOn ? "Ligada" : "Desligada"}</span>
              </label>
            </div>
            <p class="m-simple-box" style="margin-top:8px;">${esc(e.resumo_simples)}</p>
            ${riscosTxt ? `<div class="m-impact-strip"><strong>Atenção / Efeito colateral:</strong> ${esc(riscosTxt)}</div>` : ""}
            <details class="legal-drawer">
              <summary>⚖️ Base jurídica, efeito isolado e bloco da lei (${artsBlocos.length} artigo(s))</summary>
              <div class="legal-drawer-body">
                <p><strong>Análise jurídica:</strong> ${esc(e.resumo_juridico)}</p>
                <p><strong>Sozinha (sem outras emendas):</strong> ${esc(e.efeito_individual_sozinha)}</p>
                <p><strong>O que resolve:</strong> ${esc(e.o_que_resolve)}</p>
                <p><strong>O que não resolve:</strong> ${esc(e.o_que_nao_resolve)}</p>
                ${artsBlocos
                  .map((b) => {
                    const emsAt = (b.emendas_ids || []).filter((id) => activeEmendas.has(id));
                    const txtCom = emsAt.length ? resolveBlocoTexto(b, emsAt) : resolveBlocoTexto(b, [e.id]);
                    return `
                  <div class="bloco-compare-grid">
                    <div class="bloco-box"><div class="bloco-box-title">${esc(b.lei)} Art. ${esc(b.artigo)} — Sem emendas</div>${esc(b.sem_emendas || "Inexistente no PLC original (artigo novo proposto apenas por emenda)")}</div>
                    <div class="bloco-box com-emenda"><div class="bloco-box-title">${esc(b.lei)} Art. ${esc(b.artigo)} — Com emenda (${esc(emsAt.length ? emsAt.join(" + ") : e.id)})</div>${esc(txtCom)}</div>
                  </div>`;
                  })
                  .join("")}
                <div class="m-btn-row-wrap" style="margin-top:8px;">
                  ${e.camada_mapa_id ? `<a class="m-btn m-btn-sm m-btn-primary" href="mapa.html?camada=${encodeURIComponent(e.camada_mapa_id)}">🗺️ Ver no Mapa GIS →</a>` : ""}
                  <a class="m-btn m-btn-sm m-btn-outline" href="validador/index.html?tab=annexes">Simulador Completo no Técnico →</a>
                </div>
              </div>
            </details>
          </article>`;
        })
        .join("");

    const plc03 = EMENDAS_LIST.filter((e) => Number(e.plc_alvo) === 3);
    const plc04 = EMENDAS_LIST.filter((e) => Number(e.plc_alvo) === 4);
    togglesEl.innerHTML =
      renderGroup(`PLC 03/2026 (LC 39 — Plano Diretor) · ${plc03.length} Emendas`, plc03) +
      renderGroup(`PLC 04/2026 (LC 40 — Uso e Ocupação do Solo) · ${plc04.length} Emendas`, plc04);

    togglesEl.querySelectorAll(".js-emenda-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        if (chk.checked) activeEmendas.add(chk.dataset.eid);
        else activeEmendas.delete(chk.dataset.eid);
        renderEmendasView();
        renderHome();
        renderTravasView();
      });
    });

    blocosEl.innerHTML = blocos
      .map((b) => {
        const emsAtivasNoArt = (b.emendas_ids || []).filter((id) => activeEmendas.has(id));
        const usaCom = emsAtivasNoArt.length > 0;
        const textoExibido = usaCom ? resolveBlocoTexto(b, emsAtivasNoArt) : b.sem_emendas || "Dispositivo não existe no PLC sem emendas.";
        return `
        <article class="m-card">
          <div class="m-card-head">
            <h3 class="m-card-title">${esc(b.lei)} — Art. ${esc(b.artigo)}</h3>
            <span class="m-pill ${usaCom ? "m-pill-info" : "m-pill-muted"}">${usaCom ? `COM EMENDA (${emsAtivasNoArt.join(" + ")})` : "SEM EMENDA (TEXTO-BASE)"}</span>
          </div>
          <div class="bloco-box ${usaCom ? "com-emenda" : ""}" style="margin-top:6px;">
            <div class="bloco-box-title">${usaCom ? "Redação consolidada COM a(s) emenda(s) selecionada(s)" : "Redação do PLC sem emendas"}</div>
            ${esc(textoExibido)}
          </div>
        </article>`;
      })
      .join("");
  }

  // 4. RENDER 8 TEMAS + BOTTOM SHEET DE FONTES
  function openSourcesSheet(axisId) {
    const ex = (PAINEL.eixos || []).find((x) => x.id === axisId);
    if (!ex) return;
    document.getElementById("m-sheet-title").textContent = ex.titulo;
    document.getElementById("m-sheet-sub").textContent = `${(ex.fontes || []).length} fonte(s) oficial(is) verificada(s)`;
    document.getElementById("m-sheet-body").innerHTML = (ex.fontes || [])
      .map(
        (f) => `
      <div class="sheet-source">
        <div style="font-size:0.74rem;font-weight:700;color:var(--accent);text-transform:uppercase;">${esc(f.categoria)} · ${esc(f.pagina_ref)}</div>
        <div style="font-weight:700;margin:3px 0 4px;">${esc(f.titulo)}</div>
        <div style="font-size:0.83rem;color:var(--muted);margin-bottom:8px;">${esc(f.nota_verificacao)}</div>
        <a class="m-btn m-btn-sm m-btn-primary" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">Abrir documento oficial ↗</a>
      </div>`
      )
      .join("");
    document.getElementById("m-sheet-overlay").hidden = false;
  }

  function closeSourcesSheet() {
    document.getElementById("m-sheet-overlay").hidden = true;
  }
  document.getElementById("m-sheet-close").addEventListener("click", closeSourcesSheet);
  document.getElementById("m-sheet-overlay").addEventListener("click", (ev) => {
    if (ev.target.id === "m-sheet-overlay") closeSourcesSheet();
  });

  function renderEixosView() {
    const eixos = PAINEL.eixos || [];
    document.getElementById("eixos-list").innerHTML = eixos
      .map(
        (ex) => `
      <article class="m-card">
        <div class="m-card-head">
          <h3 class="m-card-title">${esc(ex.titulo)}</h3>
          <span class="m-pill ${ex.semaforo === "IMPEDITIVO" ? "m-pill-crit" : "m-pill-warn"}">${esc(ex.semaforo_rotulo)}</span>
        </div>
        <p class="m-simple-box">${esc(ex.motivo_classificacao)}</p>
        <div class="m-btn-row-wrap">
          <button class="m-btn m-btn-sm m-btn-primary js-open-sheet" data-axis="${esc(ex.id)}" type="button">📄 Fontes Oficiais (${(ex.fontes || []).length})</button>
        </div>
        <details class="legal-drawer">
          <summary>⚖️ Ver achados detalhados deste tema</summary>
          <div class="legal-drawer-body">
            ${(ex.o_que_vimos || []).map((v) => `<p>• ${esc(v)}</p>`).join("")}
          </div>
        </details>
      </article>`
      )
      .join("");

    document.querySelectorAll(".js-open-sheet").forEach((btn) => {
      btn.addEventListener("click", () => openSourcesSheet(btn.dataset.axis));
    });

    const rg = CADEIAS_DATA.resumo_grafo || {};
    const pe = rg.normas_por_esfera || {};
    document.getElementById("eixos-multisphere-summary").innerHTML = [
      `<span class="m-pill m-pill-info">Municipal: ${esc(pe.MUNICIPAL || 7)} leis/decretos</span>`,
      `<span class="m-pill m-pill-ok">Estadual: ${esc(pe.ESTADUAL || 6)} normas/CONSEMA</span>`,
      `<span class="m-pill m-pill-warn">Federal: ${esc(pe.FEDERAL || 10)} leis/resoluções</span>`,
      `<span class="m-pill m-pill-crit">Tribunais: ${esc(pe.JURISPRUDENCIA || 4)} precedentes STF/STJ/TJSP</span>`,
    ].join("");
  }

  // 5. GERADOR DE CARD PNG (CANVAS LOCAL) + COMPARTILHAMENTO NATIVO
  let selectedShareTopicId = "geral";

  function wrapCanvasLines(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawShareCard(topic) {
    const canvas = document.getElementById("share-canvas");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    // Fundo institucional alto contraste
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Faixa superior vermelha de alerta
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(0, 0, W, 130);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText("PLANO DIRETOR DE SÃO ROQUE / SP", 64, 82);

    // Selo Assim Não Dá
    ctx.fillStyle = "#fecaca";
    ctx.font = "bold 54px sans-serif";
    let y = 240;
    for (const ln of wrapCanvasLines(ctx, topic.titulo, W - 128)) {
      ctx.fillText(ln, 64, y);
      y += 66;
    }

    // Caixa do dado principal verificado
    y += 26;
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(64, y, W - 128, 136);
    ctx.fillStyle = "#ffffff";
    let numFontPx = 46;
    ctx.font = `bold ${numFontPx}px sans-serif`;
    while (ctx.measureText(topic.numero).width > W - 188 && numFontPx > 30) {
      numFontPx -= 2;
      ctx.font = `bold ${numFontPx}px sans-serif`;
    }
    ctx.fillText(topic.numero, 94, y + 84);
    y += 204;

    // Explicação em Linguagem Simples
    ctx.fillStyle = "#f8fafc";
    ctx.font = "38px sans-serif";
    for (const ln of wrapCanvasLines(ctx, topic.corpo, W - 128)) {
      ctx.fillText(ln, 64, y);
      y += 54;
    }

    // Rodapé com fonte oficial
    ctx.fillStyle = "#334155";
    ctx.fillRect(64, H - 270, W - 128, 2);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("FONTE OFICIAL VERIFICADA:", 64, H - 216);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "27px sans-serif";
    let fy = H - 172;
    for (const ln of wrapCanvasLines(ctx, topic.fonte, W - 128)) {
      ctx.fillText(ln, 64, fy);
      fy += 38;
    }
    ctx.fillStyle = "#64748b";
    ctx.font = "24px sans-serif";
    ctx.fillText("Validador Legislativo Comparado · Dados oficiais da Consulta Pública e PLCs 03–04/2026", 64, H - 48);
  }

  function renderShareCenter() {
    document.getElementById("share-topic-chips").innerHTML = SHARE_TOPICS.map(
      (t) => `<button class="m-chip ${selectedShareTopicId === t.id ? "active" : ""}" data-id="${esc(t.id)}" type="button">${esc(t.chip)}</button>`
    ).join("");
    document.querySelectorAll("#share-topic-chips .m-chip").forEach((b) => {
      b.addEventListener("click", () => {
        selectedShareTopicId = b.dataset.id;
        renderShareCenter();
      });
    });

    const topic = SHARE_TOPICS.find((t) => t.id === selectedShareTopicId) || SHARE_TOPICS[0];
    drawShareCard(topic);
    document.getElementById("btn-wa-share").href = waUrlFor(formatShareText(topic));
  }

  document.getElementById("btn-download-png").addEventListener("click", () => {
    const canvas = document.getElementById("share-canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `sao-roque-assim-nao-da-${selectedShareTopicId}.png`;
    a.click();
  });

  document.getElementById("btn-copy-text").addEventListener("click", async () => {
    const topic = SHARE_TOPICS.find((t) => t.id === selectedShareTopicId) || SHARE_TOPICS[0];
    const txt = formatShareText(topic);
    const toast = document.getElementById("copy-feedback");
    try {
      await navigator.clipboard.writeText(txt);
      toast.textContent = "Texto verificado copiado para a área de transferência!";
    } catch (e) {
      toast.textContent = "Use o botão 'Enviar Texto no WhatsApp' para compartilhar diretamente.";
    }
    setTimeout(() => {
      toast.textContent = "";
    }, 3500);
  });

  document.getElementById("btn-web-share").addEventListener("click", async () => {
    const topic = SHARE_TOPICS.find((t) => t.id === selectedShareTopicId) || SHARE_TOPICS[0];
    const txt = formatShareText(topic);
    const canvas = document.getElementById("share-canvas");
    if (navigator.share) {
      try {
        if (canvas && canvas.toBlob && navigator.canShare) {
          const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
          const file = blob ? new File([blob], `sao-roque-${topic.id}.png`, { type: "image/png" }) : null;
          if (file && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: topic.titulo, text: txt, files: [file] });
            return;
          }
        }
        await navigator.share({ title: topic.titulo, text: txt });
        return;
      } catch (e) {
        // Fallback se o usuário cancelar ou o navegador recusar arquivo
      }
    }
    window.open(waUrlFor(txt), "_blank", "noopener,noreferrer");
  });

  function renderMapasView() {
    const wrap = document.getElementById("mapas-layers-list");
    if (!wrap) return;
    const layers = cimSummary.camadas || FALLBACK_CIM_SUMMARY.camadas;
    wrap.innerHTML = layers
      .map(
        (c) => `
      <article class="m-card" style="border-left:4px solid ${esc(c.cor || "#dc2626")};">
        <div class="m-card-head">
          <h3 class="m-card-title">${esc(c.titulo)}</h3>
          <span class="m-pill m-pill-warn">${esc(Number(c.area_ha || 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 }))} ha</span>
        </div>
        <p class="m-simple-box">${esc(c.destaque || "")}</p>
        <div class="m-btn-row-wrap">
          <a class="m-btn m-btn-sm m-btn-primary" href="mapa.html?camada=${encodeURIComponent(c.id)}">🗺️ Abrir camada no Mapa GIS →</a>
        </div>
      </article>`
      )
      .join("");
  }

  async function initCimSummary() {
    try {
      const resp = await fetch("data/div_resumo_auditoria_cim.json?v=20261207e");
      if (resp.ok) {
        const parsed = await resp.json();
        if (parsed && Array.isArray(parsed.camadas)) {
          cimSummary = parsed;
        }
      }
    } catch (e) {
      // Usa FALLBACK_CIM_SUMMARY quando aberto fora de servidor HTTP
    }
    renderMapasView();
    renderBairroView();
  }

  renderHome();
  renderMapasView();
  renderBairroView();
  renderTravasView();
  renderEixosView();
  renderEmendasView();
  renderShareCenter();
  initCimSummary();

  const initView = new URLSearchParams(window.location.search).get("view");
  if (initView === "mapa") {
    window.location.replace("mapa.html");
  } else if (initView && document.getElementById(`view-${initView}`)) {
    switchView(initView);
  }
})();
