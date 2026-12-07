(function () {
  "use strict";

  const DATA = window.VALIDADOR_DATA || {};
  const PAINEL = DATA.painel_aprovacao || {};
  const CADEIAS_DATA = DATA.cadeias_e_artigos || {};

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
  document.querySelectorAll(".js-go-view").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.goView));
  });

  const STORY_MAP_LAYER = {
    "CAD-01": "div-zonas-50-100m",
    "CAD-02": "div-conversao-rural",
    "CAD-03": "div-zoneamento-pl2026",
    "CAD-04": "div-mata-camara-publico,div-conflito-hidrico",
    "CAD-05": "div-risco-carta13",
    "CAD-06": "div-pl-vs-audiencias",
  };

  const FALLBACK_CIM_SUMMARY = {
    camadas: [
      { id: "div-zonas-50-100m", titulo: "Prédios de 50m–100m fora da mancha urbana", area_ha: 1141.71, destaque: "92,5% fora da área urbanizada IBGE (de 1.234,89 ha)", cor: "#dc2626" },
      { id: "div-conversao-rural", titulo: "Conversão Rural→Urbano & Avanço sobre PDA", area_ha: 2357.43, destaque: "2.357,43 ha convertidos + 1.323,30 ha sobre áreas do PDA sem esgoto", cor: "#d97706" },
      { id: "div-conflito-hidrico", titulo: "Conflitos Hídricos (APP 30m & AHS)", area_ha: 918.59, destaque: "409,89 ha em APP hídrica + 508,70 ha em Área Hidromórfica Suscetível", cor: "#0284c7" },
      { id: "div-risco-carta13", titulo: "Áreas de Risco (Carta XIII) & Conversão", area_ha: 746.35, destaque: "746,35 ha na Carta XIII (59,35 ha em conversão rural→urbano)", cor: "#db2777" },
      { id: "div-pl-vs-audiencias", titulo: "Divergência Mapa do PL × Audiências", area_ha: 37.93, destaque: "37,93 ha de diferença externa (36,49 ha só no PL + 1,44 ha só nas audiências)", cor: "#e11d48" },
      { id: "div-zoneamento-pl2026", titulo: "Zoneamento Proposto PL 2026 (13 Zonas)", area_ha: 30699.4, destaque: "Mapa completo do KMZ protocolado na Câmara (inclui ZUPA +150% e ZUEs 50-100m)", cor: "#ea580c" },
      { id: "div-mata-camara-publico", titulo: "Mata da Câmara & Amortecimento 500m (Público)", area_ha: 547.96, destaque: "120,04 ha de Parque + 427,92 ha de Zona de Amortecimento (100% público/sem LGPD)", cor: "#15803d" },
    ],
    distritos: [
      { distrito: "Canguera", lat: -23.61401, lng: -47.12956 },
      { distrito: "Mailasqui", lat: -23.58018, lng: -47.0729 },
      { distrito: "São João Novo", lat: -23.53324, lng: -47.04691 },
      { distrito: "São Roque", lat: -23.50317, lng: -47.13796 },
    ],
  };
  let cimSummary = FALLBACK_CIM_SUMMARY;

  // Dados simples para cidadãos ligados às 6 cadeias reais
  const SIMPLE_STORIES = [
    {
      cadId: "CAD-01",
      titulo: "Prédios de até 50m–100m em área sem água e esgoto",
      resumoSimples:
        "92,5% das áreas liberadas para prédios altos ficam fora da mancha urbana atual. Além disso, a lei apaga a definição básica de 'área construída', travando o cálculo de obras na Prefeitura.",
      ondeImpacta: "Vetor Norte (Castello Branco / Lívio Tagliassachi) e loteamentos novos.",
      shareKey: "predios",
    },
    {
      cadId: "CAD-02",
      titulo: "Indústrias em Maylasky + corte de vias + UTI em 91%",
      resumoSimples:
        "A Emenda 04 amplia usos industriais no corredor de Maylasky sem estudo de trânsito nem audiência, enquanto o PLC 03 revoga diretrizes viárias previstas desde 2006. A Santa Casa já opera com UTI perto do limite (91%).",
      ondeImpacta: "Maylasky, Raposo Tavares e Rod. Renê Benedito da Silva (7,2 km da Santa Casa).",
      shareKey: "maylasky",
    },
    {
      cadId: "CAD-03",
      titulo: "Alvará e cartório travados em São João Novo e corredores",
      resumoSimples:
        "O mesmo projeto reescreve e apaga o Art. 80 ao mesmo tempo, enquanto a Emenda 03 risca a linha de São João Novo na tabela e 19 trechos citam siglas de zonas que sumiram dos anexos.",
      ondeImpacta: "São João Novo e corredores comerciais da cidade.",
      shareKey: "sjn",
    },
    {
      cadId: "CAD-04",
      titulo: "Mais cimento ao redor de mananciais e da Mata da Câmara",
      resumoSimples:
        "A taxa de ocupação na ZUPA sobe de 10% para 25% (+150%) e o projeto flexibiliza faixas de rios urbanos, batendo de frente com as regras da APA Itupararanga e do Código Florestal.",
      ondeImpacta: "Entorno da Mata da Câmara e bacia da APA Itupararanga.",
      shareKey: "agua",
    },
    {
      cadId: "CAD-05",
      titulo: "Centro mais adensado onde já alaga, sem obras viárias",
      resumoSimples:
        "Mantém alta densidade no Centro ao mesmo tempo em que apaga 5 projetos viários do Art. 125 em área onde estudos registram de 1.018 a 1.848 imóveis em risco de cheia do Ribeirão Guaçu.",
      ondeImpacta: "Centro, Av. Antonino Dias Bastos, Av. John Kennedy e acesso à Santa Casa.",
      shareKey: "enchentes",
    },
    {
      cadId: "CAD-06",
      titulo: "Metas sem orçamento garantido e mapa quilombola pendente",
      resumoSimples:
        "A execução real de Urbanismo em 2025 foi de apenas 35,5% e os projetos não mostram de onde sai o dinheiro (PPA/LDO/LOA). Em Canguera, falta compatibilizar o mapa de expansão com os 347,5 ha do Quilombo do Carmo.",
      ondeImpacta: "Toda a cidade e área de transição em Canguera.",
      shareKey: "orcamento",
    },
  ];

  // Central de compartilhamento ("Assim Não Dá!")
  const SHARE_TOPICS = [
    {
      id: "geral",
      chip: "Resumo Geral",
      titulo: "ASSIM NÃO DÁ PARA APROVAR!",
      numero: "2 Eixos Impeditivos + 6 Condicionados",
      corpo: "O texto protocolado tem conflitos literais (muda e apaga o mesmo artigo), 14 travas imediatas no Dia 1 e zero estudo completo de água, esgoto, trânsito e saúde.",
      fonte: "Análise de 28 documentos oficiais da Prefeitura (4.341 págs) + PLCs 03 e 04 + Emendas 01–04/2026.",
    },
    {
      id: "predios",
      chip: "Prédios 50–100m",
      titulo: "PRÉDIOS DE 50m–100m FORA DA CIDADE!",
      numero: "92,5% FORA DA MANCHA URBANA",
      corpo: "1.141,71 ha liberados para prédios altos ficam fora da área urbanizada atual do IBGE, avançando sobre 14,75 ha de APP hídrica e 12,61 ha de áreas de risco.",
      fonte: "Validação cartográfica independente (EPSG:31983) sobre o KMZ oficial protocolado na Câmara.",
    },
    {
      id: "agua",
      chip: "Água e Esgoto",
      titulo: "EXPANSÃO SEM ÁGUA E ESGOTO!",
      numero: "33% NA ÁREA RURAL · 61,3% ESGOTO",
      corpo: "Só 33% da área rural tem água encanada (ARSESP 2025) e 1.323 ha da expansão urbana avançam onde hoje não há cobertura de esgoto no plano de saneamento.",
      fonte: "ARSESP Ano-Base 2025, Plano de Diretrizes (p. 121) e base espacial CIM.",
    },
    {
      id: "garagem",
      chip: "Vagas e Obras",
      titulo: "ERROS QUE TRAVAM ALVARÁS NO DIA 1!",
      numero: "ART. 80 E ART. 108 EM CONFLITO",
      corpo: "O PLC 04 altera e revoga os mesmos Arts. 80 e 108 ao mesmo tempo, e apaga 'área construída' do Art. 4º — travando garagens, obras e cartórios desde o 1º dia.",
      fonte: "Confronto direto dos PDFs oficiais do PLC 04/2026 (Art. 1º × Art. 2º, XXII e XXX).",
    },
    {
      id: "maylasky",
      chip: "Maylasky",
      titulo: "MAYLASKY: INDÚSTRIA SEM RUA E SEM HOSPITAL!",
      numero: "UTI 91% · 7,2 km DA SANTA CASA",
      corpo: "Emenda 04 amplia indústrias sem estudo nem audiência enquanto o PLC 03 revoga diretrizes viárias de 2006. A Santa Casa tem apenas 70 leitos SUS e UTI a 91%.",
      fonte: "CNES 2082721, CEJAM 2024, FNS 2026 e atas comunitárias oficiais.",
    },
    {
      id: "enchentes",
      chip: "Enchentes Centro",
      titulo: "MAIS PRÉDIOS ONDE O GUAÇU JÁ ALAGA!",
      numero: "1.018 A 1.848 IMÓVEIS EM RISCO",
      corpo: "Mantém adensamento máximo no Centro enquanto apaga 5 melhorias viárias previstas no Art. 125 desde 2006, sem plano de mobilidade (PlanMob).",
      fonte: "PGRI Guaçu 2024 (p. 14) e Diagnóstico Físico-Territorial da Prefeitura (p. 120).",
    },
    {
      id: "sjn",
      chip: "São João Novo",
      titulo: "SÃO JOÃO NOVO RISCA E FICA NO LIMBO!",
      numero: "603 ha SEM ESGOTO · LINHA TACHADA",
      corpo: "A Emenda 03 tacha 'ZUE - Chácaras São João Novo', o Art. 80 está em conflito e 19 trechos citam zonas extintas dos anexos, gerando insegurança para alvarás.",
      fonte: "Emenda 03/2026 (Anexo III) + Consolidação LC 40 × PLC 04.",
    },
    {
      id: "orcamento",
      chip: "Dinheiro e Regras",
      titulo: "OBRAS NO PAPEL SEM ORÇAMENTO!",
      numero: "35,5% EXECUTADO EM URBANISMO",
      corpo: "Em 2025 a função Urbanismo liquidou só 35,5% da dotação prevista e os PLCs não têm vínculo com PPA, LDO e LOA cobrado pelo Controle Interno.",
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
    const sob = (sim.validacao_cartografica_cim || {}).sobreposicoes_zonas_50m_100m || {};
    const tot50 = Number(sob.zonas_50m_100m_total_ha || 1234.89);
    const fora50 = Number(sob.zonas_50m_100m_fora_mancha_ibge_ha || 1141.71);
    const pctFora = tot50 > 0 ? ((fora50 / tot50) * 100).toFixed(1) : "92.5";

    document.getElementById("home-verdict-banner").innerHTML = `
      <h2>Assim não dá para votar sem corrigir antes</h2>
      <p>Cruzamos <strong>${esc(cab.documentos_oficiais_indexados || 28)} documentos oficiais da Prefeitura (${esc((cab.paginas_oficiais_indexadas || 4341).toLocaleString("pt-BR"))} páginas)</strong> com os Projetos de Lei e Emendas: nenhum dos 8 temas está pronto para aprovação sem ajustes ou estudos obrigatórios.</p>
    `;

    document.getElementById("home-kpis").innerHTML = `
      <div class="m-kpi"><div class="m-kpi-val">${esc(cnt.IMPEDITIVO || 2)} / ${esc(cnt.CONDICIONADO || 6)}</div><div class="m-kpi-lbl">Eixos impeditivos / condicionados</div></div>
      <div class="m-kpi"><div class="m-kpi-val">${esc(impasses.length)}</div><div class="m-kpi-lbl">Travas práticas já no Dia 1</div></div>
      <div class="m-kpi"><div class="m-kpi-val">${esc(pctFora)}%</div><div class="m-kpi-lbl">Das zonas 50–100m fora da mancha urbana</div></div>
      <div class="m-kpi"><div class="m-kpi-val">${esc(cab.documentos_oficiais_indexados || 28)}</div><div class="m-kpi-lbl">Documentos oficiais da Prefeitura checados</div></div>
    `;

    const cads = CADEIAS_DATA.cadeias_combinadas || [];
    const cadMap = Object.fromEntries(cads.map((c) => [c.id, c]));

    document.getElementById("home-stories").innerHTML = SIMPLE_STORIES.map((st) => {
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
          <div class="m-metric-box"><strong>${esc(Number(d.conversao_rural_urbano_ha).toFixed(1))} ha</strong>Área rural convertida em urbana</div>
          <div class="m-metric-box"><strong>${esc(Number(d.expansao_sobre_pda_ha).toFixed(1))} ha</strong>Avanço sem esgoto no plano atual</div>
          <div class="m-metric-box"><strong>${esc(Number(d.hidrico_app_ahs_ha).toFixed(1))} ha</strong>Sobreposição em áreas hídricas</div>
          <div class="m-metric-box"><strong>${esc(Number(d.dist_rede_principal_santa_casa_km).toFixed(2))} km</strong>Distância viária até a Santa Casa</div>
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

  // 3. RENDER DIA 1 (14 IMPASSES)
  let activeTravaCat = "ALL";

  function renderTravasView() {
    const impasses = (PAINEL.simulacao_se_votado_assim || {}).impasses_dia_um_juridicos || [];
    const cats = ["ALL", ...new Set(impasses.map((i) => i.categoria).filter(Boolean))];
    document.getElementById("travas-cat-chips").innerHTML = cats
      .map(
        (c) => `<button class="m-chip ${activeTravaCat === c ? "active" : ""}" data-cat="${esc(c)}" type="button">${esc(c === "ALL" ? `Todas (${impasses.length})` : c)}</button>`
      )
      .join("");
    document.querySelectorAll("#travas-cat-chips .m-chip").forEach((b) => {
      b.addEventListener("click", () => {
        activeTravaCat = b.dataset.cat;
        renderTravasView();
      });
    });

    const filtered = impasses.filter((i) => activeTravaCat === "ALL" || i.categoria === activeTravaCat);
    document.getElementById("travas-list").innerHTML = filtered
      .map(
        (im) => `
      <article class="m-card">
        <div class="m-card-head">
          <h3 class="m-card-title">${esc(im.id)} · ${esc(im.categoria || "")}</h3>
          <span class="m-pill m-pill-crit">${esc(im.esferas || "")}</span>
        </div>
        <p class="m-simple-box"><strong>O que trava na prática:</strong> ${esc(im.o_que_acontece_na_pratica)}</p>
        <div class="m-impact-strip"><strong>Consequência imediata:</strong> ${esc(im.consequencia)}</div>
        <details class="legal-drawer">
          <summary>⚖️ Ver dispositivo legal envolvido</summary>
          <div class="legal-drawer-body">
            <p><strong>Referência normativa:</strong> ${esc(im.dispositivo)}</p>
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
      `<span class="m-pill m-pill-info">Municipal: ${esc(pe.MUNICIPAL || 6)} leis/decretos</span>`,
      `<span class="m-pill m-pill-ok">Estadual: ${esc(pe.ESTADUAL || 5)} normas/CONSEMA</span>`,
      `<span class="m-pill m-pill-warn">Federal: ${esc(pe.FEDERAL || 9)} leis/resoluções</span>`,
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
    ctx.font = "bold 46px sans-serif";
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
      const resp = await fetch("data/div_resumo_auditoria_cim.json?v=20261207");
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
  renderShareCenter();
  initCimSummary();

  const initView = new URLSearchParams(window.location.search).get("view");
  if (initView === "mapa") {
    window.location.replace("mapa.html");
  } else if (initView && document.getElementById(`view-${initView}`)) {
    switchView(initView);
  }
})();
