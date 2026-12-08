(function () {
  "use strict";

  const DATA = window.VALIDADOR_DATA || { pares: [], emendas: [], cenarios_emendas: {} };
  const STORAGE_KEY = "validador_pd_sr_revisao_v1";
  const CEN_DATA = DATA.cenarios_emendas || {};
  const EMENDAS_CAT = CEN_DATA.catalogo_emendas || CEN_DATA.catalogo_11_emendas || [];
  const ALL_EMENDA_IDS = EMENDAS_CAT.map((e) => e.id);
  const activeEmendas = new Set(ALL_EMENDA_IDS);
  let activeScenarioPresetId = "TODAS_13";
  let blockViewOverride = "CENARIO"; // "CENARIO" | "SEM_EMENDAS" | "COM_EMENDAS"

  function evaluateActiveScenario() {
    const regras = CEN_DATA.regras_interacao || [];
    const diag = [];
    for (const r of regras) {
      let ok = false;
      if (r.condicao_tipo === "A_ON_B_OFF") ok = activeEmendas.has(r.a) && !activeEmendas.has(r.b);
      else if (r.condicao_tipo === "XOR") ok = activeEmendas.has(r.a) !== activeEmendas.has(r.b);
      else if (r.condicao_tipo === "ALL_ON") ok = (r.emendas || []).every((id) => activeEmendas.has(id));
      else if (r.condicao_tipo === "IS_OFF") ok = (r.emendas || []).every((id) => !activeEmendas.has(id));
      if (ok) diag.push(r);
    }
    const gabZue = activeEmendas.has("PLC04-E03") ? "50m (Alt. máx. 100m)" : "100m direto (PLC 04)";
    const avOe = activeEmendas.has("PLC04-E03") ? "Mín. 10%" : "Mín. 2%";
    let pneEdu = "PNE 2014 vencido";
    if (activeEmendas.has("PLC03-E06") && activeEmendas.has("PLC03-E08")) {
      pneEdu = "CONFLITO Art. 142 (E06 × E08)";
    } else if (activeEmendas.has("PLC03-E06")) {
      pneEdu = "PNE 2026 + 15m PME + Trava Escolas";
    } else if (activeEmendas.has("PLC03-E08")) {
      pneEdu = "PNE 2026 s/ 15m e s/ §§ 6º–7º";
    }
    let oucZue = "Parcial / sem trava OUC";
    if (activeEmendas.has("PLC03-E05") && !activeEmendas.has("PLC03-E02")) {
      oucZue = "CONFLITO Art. 68 × Art. 36";
    } else if (activeEmendas.has("PLC03-E02") && activeEmendas.has("PLC03-E03") && activeEmendas.has("PLC03-E05")) {
      oucZue = "Trava OUC + Outorga Mombaça (c/ Art. 38, I)";
    }
    let sp274 = "Sem ampliação SP-274";
    if (activeEmendas.has("PLC03-E07") !== activeEmendas.has("PLC04-E04")) sp274 = "ANTINOMIA LC 39 × LC 40 na SP-274";
    else if (activeEmendas.has("PLC03-E07") && activeEmendas.has("PLC04-E04")) sp274 = "Par SP-274 casado (sem Anexo VI/estudo)";

    return {
      qtd: activeEmendas.size,
      total: ALL_EMENDA_IDS.length || (DATA.emendas || []).length,
      criticos: diag.filter((d) => d.severidade === "CRITICO").length,
      sinergias: diag.filter((d) => d.tipo === "SINERGIA_BLOCO" || d.tipo === "SINERGIA_E_CONTRAPONTO").length,
      gabZue,
      avOe,
      pneEdu,
      oucZue,
      sp274,
      diagnosticos: diag,
    };
  }

  function resolveConsolidatedBlock(recSem, recCom, versoesMap, emendasRelIds, modeOverride) {
    const mode = modeOverride || "CENARIO";
    if (mode === "SEM_EMENDAS") return { texto: recSem || "", label: "Cenário SEM Emendas (Texto-Base)", ativoPorEmenda: false };
    if (mode === "COM_EMENDAS") {
      return {
        texto: recCom || recSem || "",
        label: (emendasRelIds || []).length ? "Bloco COM Emenda(s) Aplicada(s)" : "Texto-Base (sem emenda neste artigo)",
        ativoPorEmenda: Boolean((emendasRelIds || []).length),
      };
    }
    const relIds = emendasRelIds || [];
    const activeHere = relIds.filter((id) => activeEmendas.has(id));
    if (!relIds.length || !activeHere.length) {
      return {
        texto: recSem || "",
        label: relIds.length ? `Sem Emendas neste dispositivo (${relIds.join(", ")} desligada(s))` : "Sem emenda incidente neste dispositivo",
        ativoPorEmenda: false,
      };
    }
    const comboKey = activeHere.join("+");
    if (versoesMap && versoesMap[comboKey]) {
      return {
        texto: versoesMap[comboKey],
        label: `Cenário Ativo — com ${activeHere.join(" + ")} aplicada(s)`,
        ativoPorEmenda: true,
      };
    }
    if (activeHere.length === 1 && versoesMap && versoesMap[activeHere[0]]) {
      return {
        texto: versoesMap[activeHere[0]],
        label: `Cenário Ativo — com ${activeHere[0]} aplicada`,
        ativoPorEmenda: true,
      };
    }
    return {
      texto: recCom || recSem || "",
      label: `Cenário Ativo — com ${activeHere.join(" + ")} aplicada(s)`,
      ativoPorEmenda: true,
    };
  }

  function applyScenarioPreset(presetId) {
    activeScenarioPresetId = presetId;
    activeEmendas.clear();
    const ps = (CEN_DATA.presets_cenarios || []).find((p) => p.id === presetId);
    if (ps) {
      for (const id of ps.emendas_ativas_ids || []) activeEmendas.add(id);
    } else if (presetId === "TODAS_13" || presetId === "TODAS_11") {
      for (const id of ALL_EMENDA_IDS) activeEmendas.add(id);
    }
    syncAllScenarioViews();
  }

  function renderGlobalScenarioBar() {
    const bar = document.getElementById("global-scenario-bar");
    if (!bar || !ALL_EMENDA_IDS.length) return;
    const ev = evaluateActiveScenario();
    const tot = ev.total || 13;
    const plc3Cnt = EMENDAS_CAT.filter((e) => Number(e.plc_alvo) === 3).length;
    const plc4Cnt = EMENDAS_CAT.filter((e) => Number(e.plc_alvo) === 4).length;
    const presets = [
      { id: "SEM_EMENDAS", lbl: `Sem Emendas (0/${tot})` },
      { id: "TODAS_13", lbl: `Todas (${tot}/${tot})` },
      { id: "BLOCO_PROTECAO_SEM_CONFLITO", lbl: "Prot.+OUC+CME (9)" },
      { id: "SO_PLC03_8", lbl: `Só PLC 03 (${plc3Cnt})` },
      { id: "SO_PLC04_5", lbl: `Só PLC 04 (${plc4Cnt})` },
      { id: "PACOTE_FOINA_0712", lbl: "Pacote 07/12 (2)" },
    ];
    bar.innerHTML = `
      <div class="scenario-presets-row">
        <span style="font-size:0.76rem;font-weight:700;color:#93c5fd;">Cenário de Emendas:</span>
        ${presets
          .map(
            (p) => `<button type="button" class="scenario-preset-btn js-global-preset ${activeScenarioPresetId === p.id ? "active" : ""}" data-preset="${esc(p.id)}">${esc(p.lbl)}</button>`
          )
          .join("")}
        <button type="button" class="scenario-preset-btn" id="btn-open-emendas-sim" style="border-color:rgba(59,130,246,0.5);">Personalizar 1 a 1 (${ev.qtd}/${tot}) ▾</button>
      </div>
      <div class="scenario-meta-strip">
        <span class="badge b-INFO">ZUE: ${esc(ev.gabZue)}</span>
        <span class="badge ${ev.criticos ? "b-CRITICO" : "b-OK"}">${ev.criticos} diagnóstico(s) crítico(s)</span>
        <span class="badge b-ALTO">${esc(ev.sp274)}</span>
      </div>`;
    bar.querySelectorAll(".js-global-preset").forEach((btn) => {
      btn.addEventListener("click", () => applyScenarioPreset(btn.dataset.preset));
    });
    const openBtn = document.getElementById("btn-open-emendas-sim");
    if (openBtn) openBtn.addEventListener("click", () => switchTab("annexes"));
  }

  function syncAllScenarioViews() {
    renderGlobalScenarioBar();
    renderDiffList();
    if (currentSelected) selectDevice(currentSelected.lei, currentSelected.artigo);
    renderAnnexesAndEmendas();
    renderAnnexDiffTable();
    renderConsolidList();
    renderApprovalPanel();
    if (currentChainArticle) selectChainArticle(currentChainArticle.lei, currentChainArticle.artigo);
  }

  let reviews = {};
  try {
    reviews = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch (e) {
    reviews = {};
  }

  function saveReviews() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtInlineMd(str) {
    return esc(str).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function reviewKey(lei, artigo) {
    return `${lei}::${artigo}`;
  }

  function hierStr(h) {
    if (!h) return "";
    return [h.titulo, h.capitulo, h.secao, h.subsecao].filter(Boolean).join(" › ");
  }

  function getAllAlerts() {
    const out = [];
    for (const par of DATA.pares) {
      for (const al of par.alertas || []) {
        out.push({
          ...al,
          lei: al.lei || par.lei,
          dimensao: al.dimensao || (String(al.regra || "").startsWith("TL") ? "TECNICA_LEGISLATIVA" : "CONTEUDO"),
        });
      }
    }
    for (const em of DATA.emendas || []) {
      for (const al of em.alertas || []) {
        out.push({
          ...al,
          lei: em.lei_alvo || "LC40",
          dimensao: al.dimensao || "TECNICA_LEGISLATIVA",
        });
      }
    }
    const semAlerts = (DATA.conceitos && DATA.conceitos.alertas_semanticos) || [];
    for (const al of semAlerts) {
      out.push({
        ...al,
        lei: al.lei || "LC40",
        dimensao: al.dimensao || "SEMANTICA_CONCEITOS",
      });
    }
    const v4Alerts = (DATA.consolidacao_e_anexos && DATA.consolidacao_e_anexos.alertas_consolidacao) || [];
    for (const al of v4Alerts) {
      out.push({
        ...al,
        lei: al.lei || "LC40",
        dimensao: al.dimensao || "ANEXOS_E_CONSOLIDACAO",
      });
    }
    return out;
  }

  function getAllDevices() {
    const out = [];
    for (const par of DATA.pares) {
      for (const c of par.comparativo || []) {
        out.push(c);
      }
    }
    return out;
  }

  function getAllRevocations() {
    const out = [];
    for (const par of DATA.pares) {
      for (const rv of par.revogacoes_auditadas || []) {
        out.push(rv);
      }
    }
    return out;
  }

  function switchTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabId);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabId}`);
    });
    if (tabId === "brief") {
      renderFormalBrief();
    } else if (tabId === "chains") {
      renderChainsOverviewAndList();
    }
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  function openDeviceInDiff(lei, artigo) {
    document.getElementById("flt-lei").value = lei;
    document.getElementById("flt-op").value = "ALL";
    document.getElementById("flt-dim").value = "ALL";
    document.getElementById("flt-only-alerts").checked = false;
    document.getElementById("flt-only-auds").checked = false;
    document.getElementById("flt-only-emendas").checked = false;
    document.getElementById("flt-search").value = "";
    renderDiffList();
    selectDevice(lei, artigo);
    switchTab("diff");
  }

  // TAB 1: VISÃO GERAL
  function renderOverview() {
    const allDevs = getAllDevices();
    const allAlerts = getAllAlerts();
    const allRevs = getAllRevocations();
    const allRems = DATA.pares.flatMap((p) => p.remissoes_quebradas || []);
    const changed = allDevs.filter((d) => d.operacao !== "MANTIDO_SEM_ALTERACAO").length;
    const tlAlerts = allAlerts.filter((a) => a.dimensao === "TECNICA_LEGISLATIVA");
    const ctAlerts = allAlerts.filter((a) => a.dimensao === "CONTEUDO");
    const critHigh = allAlerts.filter((a) => a.severidade === "CRITICO" || a.severidade === "ALTO");

    const kpis = [
      { label: "Dispositivos Mapeados", val: allDevs.length, sub: `${changed} com alteração/revogação/conflito` },
      { label: "Técnica Legislativa (TL01–TL07)", val: tlAlerts.length, sub: `${critHigh.filter((a) => a.dimensao === "TECNICA_LEGISLATIVA").length} críticos/altos (LC 95/98)` },
      { label: "Conteúdo & Mérito (CT01–CT03)", val: ctAlerts.length, sub: `${allRems.length} remissões quebradas` },
      { label: "Conceitos & Anexos (SN / AN)", val: allAlerts.filter((a) => a.dimensao === "SEMANTICA_CONCEITOS" || a.dimensao === "ANEXOS_E_CONSOLIDACAO").length, sub: "Glossário Art.4º + Parâmetros/Pós-Merge" },
      { label: "Revogações / Emendas", val: `${allRevs.length} / ${(DATA.emendas || []).length}`, sub: "Art. 2º PLC 03+04 / Emendas Dez/2026" },
    ];
    document.getElementById("kpi-grid").innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-val">${esc(k.val)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
      </div>`
      )
      .join("");

    const opsCount = {};
    for (const d of allDevs) {
      opsCount[d.operacao] = (opsCount[d.operacao] || 0) + 1;
    }
    const maxOp = Math.max(1, ...Object.values(opsCount));
    document.getElementById("ops-chart").innerHTML = Object.entries(opsCount)
      .sort((a, b) => b[1] - a[1])
      .map(
        ([k, v]) => `
      <div class="bar-row">
        <span class="bar-label" title="${esc(k)}">${esc(k)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(v / maxOp) * 100}%"></div></div>
        <span class="bar-num">${v}</span>
      </div>`
      )
      .join("");

    const ruleCount = {};
    for (const a of allAlerts) {
      ruleCount[a.regra] = (ruleCount[a.regra] || 0) + 1;
    }
    const maxRule = Math.max(1, ...Object.values(ruleCount));
    document.getElementById("rules-chart").innerHTML = Object.entries(ruleCount)
      .sort((a, b) => b[1] - a[1])
      .map(
        ([k, v]) => `
      <div class="bar-row">
        <span class="bar-label" title="${esc(k)}">${esc(k)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(v / maxRule) * 100}%;background:${k.startsWith("TL") ? "var(--high)" : "var(--info)"};"></div></div>
        <span class="bar-num">${v}</span>
      </div>`
      )
      .join("");

    const sortedCrit = [...critHigh].sort((a, b) => (a.severidade === "CRITICO" ? 0 : 1) - (b.severidade === "CRITICO" ? 0 : 1));
    document.getElementById("critical-alerts-table").innerHTML = `
      <table class="data-table">
        <thead><tr><th>Sev.</th><th>Dimensão</th><th>Lei</th><th>Regra</th><th>Dispositivo</th><th>Pág.</th><th>Descrição</th></tr></thead>
        <tbody>
          ${sortedCrit
            .map(
              (a) => `
            <tr>
              <td><span class="badge b-${esc(a.severidade)}">${esc(a.severidade)}</span></td>
              <td><span class="badge b-OP">${esc(a.dimensao)}</span></td>
              <td>${esc(a.lei)}</td>
              <td><code>${esc(a.regra)}</code></td>
              <td><button class="btn js-jump" data-lei="${esc(a.lei)}" data-art="${esc(a.artigo)}">${esc(a.artigo)}</button></td>
              <td>${esc(a.pagina || "—")}</td>
              <td>${esc(a.descricao)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    document.querySelectorAll(".js-jump").forEach((btn) => {
      btn.addEventListener("click", () => {
        const art = btn.dataset.art;
        if (allDevs.some((d) => d.lei === btn.dataset.lei && d.artigo === art)) {
          openDeviceInDiff(btn.dataset.lei, art);
        } else {
          switchTab("annexes");
        }
      });
    });
  }

  // TAB 2: QUADRO COMPARATIVO
  let currentSelected = null;

  function getFilteredDevices() {
    const lei = document.getElementById("flt-lei").value;
    const op = document.getElementById("flt-op").value;
    const dim = document.getElementById("flt-dim").value;
    const onlyAlerts = document.getElementById("flt-only-alerts").checked;
    const onlyAuds = document.getElementById("flt-only-auds").checked;
    const onlyEmendas = document.getElementById("flt-only-emendas").checked;
    const q = document.getElementById("flt-search").value.trim().toLowerCase();

    return getAllDevices().filter((d) => {
      if (lei !== "ALL" && d.lei !== lei) return false;
      if (op === "CHANGED" && d.operacao === "MANTIDO_SEM_ALTERACAO") return false;
      if (op !== "ALL" && op !== "CHANGED" && d.operacao !== op) return false;
      if (dim !== "ALL" && !(d.alertas || []).some((a) => a.dimensao === dim)) return false;
      if (onlyAlerts && (!d.alertas || d.alertas.length === 0)) return false;
      if (onlyAuds && (!d.auds_relacionados || d.auds_relacionados.length === 0)) return false;
      if (onlyEmendas && (!d.emendas_relacionadas || d.emendas_relacionadas.length === 0)) return false;
      if (q) {
        const hay = `${d.lei} art. ${d.artigo} ${d.artigo} ${hierStr(d.hierarquia)} ${d.vigente_ativo} ${d.proposto_plc} ${d.vigente_tachado}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getLinkedArticleChainInfo(lei, artigo) {
    const arts = (DATA.cadeias_e_artigos || {}).artigos_interligados || [];
    return arts.find((x) => x.lei === lei && x.artigo === artigo) || null;
  }

  function unitSummaryStr(ru) {
    if (!ru) return "";
    const parts = [];
    if (ru.alteradas) parts.push(`${ru.alteradas} alt.`);
    if (ru.acrescidas) parts.push(`${ru.acrescidas} acr.`);
    if (ru.revogadas) parts.push(`${ru.revogadas} rev.`);
    if (ru.suprimidas) parts.push(`${ru.suprimidas} supr.`);
    if (ru.conflitos) parts.push(`${ru.conflitos} confl.`);
    if (ru.mantidas_elipse) parts.push(`${ru.mantidas_elipse} elipse`);
    if (!parts.length && ru.ja_tachadas) parts.push("já tachado");
    if (!parts.length && ru.mantidas) parts.push(`${ru.mantidas} unid. mant.`);
    return parts.join(" · ");
  }

  function renderDiffList() {
    const list = getFilteredDevices();
    document.getElementById("flt-count").textContent = `${list.length} dispositivos exibidos`;
    const container = document.getElementById("art-list");
    container.innerHTML = list
      .map((d) => {
        const activeCls = currentSelected && currentSelected.lei === d.lei && currentSelected.artigo === d.artigo ? "active" : "";
        const rk = reviewKey(d.lei, d.artigo);
        const revStatus = reviews[rk]?.status || "";
        const hText = hierStr(d.hierarquia);
        const hShort = hText ? hText.split(" › ").slice(-1)[0] : "Estrutura geral";
        const uSum = unitSummaryStr(d.resumo_unidades);
        const linkInfo = getLinkedArticleChainInfo(d.lei, d.artigo);
        const cadBadges = linkInfo && (linkInfo.cadeias_ids || []).length
          ? linkInfo.cadeias_ids.map((c) => `<span class="badge b-ALTO">${esc(c)}</span>`).join(" ")
          : "";
        let snippetSrc = d.vigente_visual || d.proposto_visual || d.proposto_plc || d.vigente_ativo || "";
        if (!snippetSrc && d.vigente_inteiro_tachado) {
          snippetSrc = "[Já tachado/revogado na compilação vigente]";
        }
        const snippet = snippetSrc.replace(/\s+/g, " ").slice(0, 88);
        return `
          <div class="art-item ${activeCls}" data-lei="${esc(d.lei)}" data-art="${esc(d.artigo)}">
            <div class="art-item-top">
              <span class="art-item-title">${esc(d.lei)} • Art. ${esc(d.artigo)}</span>
              <div style="display:flex;gap:4px;flex-wrap:wrap;">
                ${d.alertas.length ? `<span class="badge b-${esc(d.alertas[0].severidade)}">${d.alertas.length} al.</span>` : ""}
                <span class="badge b-op-${esc(d.operacao)}">${esc(d.operacao)}</span>
              </div>
            </div>
            <div style="font-size:0.74rem;color:#93c5fd;margin-top:3px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <span>${esc(hShort)}</span>
              ${uSum ? `<span style="color:var(--muted);">· ${esc(uSum)}</span>` : ""}
              ${cadBadges}
            </div>
            <div class="art-item-snippet">${revStatus ? `[${esc(revStatus)}] ` : ""}${esc(snippet || "—")}</div>
          </div>`;
      })
      .join("");

    container.querySelectorAll(".art-item").forEach((el) => {
      el.addEventListener("click", () => selectDevice(el.dataset.lei, el.dataset.art));
    });
  }

  let unitsOnlyChanged = false;

  function selectDevice(lei, artigo) {
    const filteredList = getFilteredDevices();
    const d = getAllDevices().find((x) => x.lei === lei && x.artigo === artigo);
    if (!d) return;
    currentSelected = { lei, artigo };
    renderDiffList();

    const curIdx = filteredList.findIndex((x) => x.lei === lei && x.artigo === artigo);
    const prevDev = curIdx > 0 ? filteredList[curIdx - 1] : null;
    const nextDev = curIdx >= 0 && curIdx < filteredList.length - 1 ? filteredList[curIdx + 1] : null;

    const rawMode = document.getElementById("flt-raw-mode").checked;
    const viewModeEl = document.getElementById("flt-view-mode");
    const viewMode = viewModeEl ? viewModeEl.value : "UNIDADES";
    const rk = reviewKey(lei, artigo);
    const rv = reviews[rk] || { status: "Pendente", nota: "" };

    const alertsHtml = d.alertas.length
      ? d.alertas
          .map(
            (a) => `<div style="margin-bottom:6px;"><span class="badge b-${esc(a.severidade)}">${esc(a.severidade)}</span> <span class="badge b-OP">${esc(a.dimensao || "")}</span> <code>${esc(a.regra)}</code> — ${esc(a.descricao)}</div>`
          )
          .join("")
      : `<span class="badge b-OK">Sem alertas automáticos</span>`;

    const emendasHtml = (d.emendas_relacionadas || []).length
      ? d.emendas_relacionadas
          .map((e) => {
            const eid = e.id || e.numero;
            const isOn = activeEmendas.has(eid);
            return `<div style="margin-bottom:4px;"><span class="badge ${isOn ? "b-INFO" : "b-OP"}">${esc(e.numero)} · ${isOn ? "ATIVA" : "DESLIGADA"}</span> ${esc(e.resumo)}</div>`;
          })
          .join("")
      : `<span style="color:var(--muted);">Nenhuma emenda incidente</span>`;

    const linkInfo = getLinkedArticleChainInfo(lei, artigo);
    const chainsMetaHtml = linkInfo
      ? [
          ...(linkInfo.cadeias_ids || []).map((c) => `<span class="badge b-ALTO">${esc(c)}</span>`),
          ...(linkInfo.tem_localizacao_real ? [`<a href="${esc(linkInfo.street_view_url)}" target="_blank" rel="noopener noreferrer" style="color:#93c5fd;">Street View ↗</a>`] : []),
        ].join(" ") || `<span style="color:var(--muted);">Sem cadeia crítica direta</span>`
      : `<span style="color:var(--muted);">Sem cadeia crítica direta</span>`;

    const hText = hierStr(d.hierarquia) || "Estrutura geral da lei";
    const notasText = (d.notas_compilacao || []).join(" ; ");
    const txtVig = rawMode ? (d.vigente_bruto || d.vigente_ativo) : (d.vigente_visual || d.vigente_ativo);
    const txtProp = rawMode ? (d.proposto_bruto || d.proposto_plc) : (d.proposto_visual || d.proposto_plc);
    const simReal = d.similaridade_consolidada_pct !== undefined ? d.similaridade_consolidada_pct : d.similaridade_pct;
    const uSumStr = unitSummaryStr(d.resumo_unidades);

    const struckDetailsHtml = d.vigente_tachado
      ? `
      <details class="details-struck">
        <summary>Trecho tachado na compilação vigente (${esc(d.vigente_percentual_tachado)}% do artigo)</summary>
        <div class="text-box text-box-struck" style="margin-top:8px;">${esc(d.vigente_tachado)}</div>
      </details>`
      : "";

    let comparativoCoreHtml = "";
    const unidadesAll = d.unidades_comparadas || [];
    if (viewMode === "UNIDADES" && !rawMode && unidadesAll.length) {
      const unidadesExibidas = unitsOnlyChanged
        ? unidadesAll.filter((u) => u.status !== "MANTIDO" && u.status !== "MANTIDO_POR_ELIPSE")
        : unidadesAll;
      const statusLabels = {
        MANTIDO: "MANTIDO",
        MANTIDO_POR_ELIPSE: "MANTIDO POR ELIPSE [...]",
        ALTERADO: "ALTERADO",
        ACRESCIDO: "ACRESCIDO",
        REVOGADO: "REVOGADO",
        SUPRIMIDO_POR_NOVA_REDACAO: "SUPRIMIDO P/ NOVA REDAÇÃO",
        CONFLITO: "CONFLITO ART.1º×2º",
        JA_TACHADO_VIGENTE: "JÁ TACHADO NA VIGENTE",
      };
      comparativoCoreHtml = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <h4 style="margin:0;">4. Quadro Uniforme Item a Item (${unidadesExibidas.length} de ${unidadesAll.length} unidades exibidas)</h4>
          <label style="font-size:0.81rem;color:var(--muted);display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input type="checkbox" id="chk-units-changed" ${unitsOnlyChanged ? "checked" : ""} /> Somente unidades alteradas/acrescidas/revogadas
          </label>
        </div>
        ${
          unidadesExibidas.length
            ? `
        <table class="unit-table">
          <thead>
            <tr>
              <th style="width:19%;">Unidade &amp; Status</th>
              <th style="width:39%;">Texto Vigente</th>
              <th style="width:42%;">Proposta / Redline Palavra-a-Palavra</th>
            </tr>
          </thead>
          <tbody>
            ${unidadesExibidas
              .map(
                (u) => `
              <tr class="unit-row-${esc(u.status)}">
                <td>
                  <strong>${esc(u.unidade)}</strong><br />
                  <span class="u-badge u-${esc(u.status)}">${esc(statusLabels[u.status] || u.status)}</span>
                </td>
                <td>${esc(u.vigente || "— (inexistente na vigente) —")}</td>
                <td>${u.diff_html || esc(u.proposto || "—")}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`
            : `<p style="color:var(--muted);font-size:0.84rem;margin:8px 0;">Nenhuma subunidade modificada neste artigo (todas mantidas).</p>`
        }
        ${struckDetailsHtml}
      </div>`;
    } else {
      comparativoCoreHtml = `
      <div>
        <h4 style="margin:0 0 8px;">4. Texto Integral Lado a Lado (${rawMode ? "Modo Bruto PDF Forense" : "Texto Padronizado"})</h4>
        <div class="cols-2" style="margin-top:0;">
          <div>
            <h4>Texto Vigente (${rawMode ? "Bruto PDF" : "Padronizado"})</h4>
            <div class="text-box">${esc(txtVig || "— (inexistente ou totalmente tachado na vigente) —")}</div>
          </div>
          <div>
            <h4>Texto Proposto (${rawMode ? "Bruto PDF" : "Padronizado"} — PLC ${String(d.plc).padStart(2, "0")}/2026)</h4>
            <div class="text-box">${esc(txtProp || "— (sem redação proposta no Art. 1º) —")}</div>
          </div>
        </div>
        <div style="margin-top:12px;">
          <h4>Redline Palavra-a-Palavra (&lt;del&gt; / &lt;ins&gt;)</h4>
          <div class="text-box">${d.diff_html || "—"}</div>
        </div>
        ${struckDetailsHtml}
      </div>`;
    }

    const emIdsDev = (d.emendas_relacionadas || []).map((e) => e.id || e.numero);
    const resolvedBlock = resolveConsolidatedBlock(
      d.texto_consolidado_v4 || d.resultante_simulado || "—",
      d.texto_consolidado_com_emendas || d.texto_consolidado_v4 || "—",
      d.versoes_emendas || {},
      emIdsDev,
      blockViewOverride
    );
    const consolidadoFinalTxt = resolvedBlock.texto;

    document.getElementById("art-detail").innerHTML = `
      <div class="diff-nav-bar">
        <div>
          <h2 style="margin:0 0 4px;">${esc(d.lei)} — Art. ${esc(d.artigo)}</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span class="badge b-op-${esc(d.operacao)}">${esc(d.operacao)}</span>
            <span class="badge b-INFO" title="Similaridade real após expansão de elipses">Similaridade consolidada: ${simReal}%</span>
            ${uSumStr ? `<span class="badge b-OP">${esc(uSumStr)}</span>` : ""}
            ${d.caput_eliptico ? `<span class="badge b-MEDIO">Elipses expandidas [...]</span>` : ""}
            ${d.vigente_inteiro_tachado ? `<span class="badge b-CRITICO">Tachado na Vigente</span>` : ""}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button id="btn-prev-dev" class="btn" ${prevDev ? "" : "disabled"}>← Anterior</button>
          <button id="btn-next-dev" class="btn" ${nextDev ? "" : "disabled"}>Próximo →</button>
          <button id="btn-open-in-tab10" class="btn btn-primary">Ver na Aba 10 (Cadeias &amp; Street View)</button>
        </div>
      </div>

      <div class="meta-grid-4">
        <div class="meta-cell">
          <div class="meta-cell-lbl">1. Localização na Lei</div>
          <div>${esc(hText)}</div>
        </div>
        <div class="meta-cell">
          <div class="meta-cell-lbl">2. Páginas Oficiais</div>
          <div>Vigente: <strong>${d.paginas_vigente.join(", ") || "—"}</strong><br />PLC ${String(d.plc).padStart(2, "0")}/2026: <strong>${d.paginas_plc.join(", ") || "—"}</strong></div>
        </div>
        <div class="meta-cell">
          <div class="meta-cell-lbl">3. Emendas &amp; Rastreabilidade</div>
          <div>${emendasHtml}</div>
        </div>
        <div class="meta-cell">
          <div class="meta-cell-lbl">Cadeias &amp; Território (Aba 10)</div>
          <div>${chainsMetaHtml}</div>
        </div>
      </div>

      <div style="margin-bottom:12px;background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:10px 12px;">
        <div class="meta-cell-lbl" style="margin-bottom:6px;">Alertas Automáticos &amp; Notas de Compilação</div>
        <div>${alertsHtml}</div>
        ${notasText ? `<div style="color:var(--muted);font-size:0.79rem;margin-top:6px;"><strong>Notas editoriais purificadas:</strong> ${esc(notasText)}</div>` : ""}
      </div>

      ${comparativoCoreHtml}

      <div style="margin-top:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
          <h4 style="margin:0;">5. Bloco Consolidado da Legislação (${esc(resolvedBlock.label)})</h4>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="scenario-preset-btn js-blk-mode ${blockViewOverride === "CENARIO" ? "active" : ""}" data-mode="CENARIO">Seguir Cenário Ativo (${activeEmendas.size}/11)</button>
            <button type="button" class="scenario-preset-btn js-blk-mode ${blockViewOverride === "SEM_EMENDAS" ? "active" : ""}" data-mode="SEM_EMENDAS">Sem Emendas (Texto-Base)</button>
            <button type="button" class="scenario-preset-btn js-blk-mode ${blockViewOverride === "COM_EMENDAS" ? "active" : ""}" data-mode="COM_EMENDAS">Com Emenda(s) do Artigo</button>
          </div>
        </div>
        <div class="text-box">${esc(consolidadoFinalTxt)}</div>
      </div>

      <div class="review-box">
        <strong>6. Revisão Humana Assistida (salvo localmente no navegador)</strong>
        <div style="display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap;">
          <select id="rev-status">
            ${["Pendente", "Validado", "Contestar", "Emenda sugerida"]
              .map((st) => `<option value="${st}" ${rv.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
          </select>
          <button id="btn-save-rev" class="btn btn-primary">Salvar Parecer</button>
          <span id="rev-saved-msg" style="font-size:0.8rem;color:var(--ok);"></span>
        </div>
        <textarea id="rev-nota" placeholder="Registre observações jurídicas/técnicas sobre este dispositivo...">${esc(rv.nota)}</textarea>
      </div>
    `;

    const chkUnits = document.getElementById("chk-units-changed");
    if (chkUnits) {
      chkUnits.addEventListener("change", () => {
        unitsOnlyChanged = chkUnits.checked;
        selectDevice(lei, artigo);
      });
    }
    document.querySelectorAll(".js-blk-mode").forEach((b) => {
      b.addEventListener("click", () => {
        blockViewOverride = b.dataset.mode;
        selectDevice(lei, artigo);
      });
    });
    const prevBtn = document.getElementById("btn-prev-dev");
    if (prevBtn && prevDev) prevBtn.addEventListener("click", () => selectDevice(prevDev.lei, prevDev.artigo));
    const nextBtn = document.getElementById("btn-next-dev");
    if (nextBtn && nextDev) nextBtn.addEventListener("click", () => selectDevice(nextDev.lei, nextDev.artigo));
    const btnTab10 = document.getElementById("btn-open-in-tab10");
    if (btnTab10) btnTab10.addEventListener("click", () => openArticleInChains(lei, artigo, true));

    const btnSaveRev = document.getElementById("btn-save-rev");
    if (btnSaveRev) {
      btnSaveRev.addEventListener("click", () => {
        reviews[rk] = {
          status: document.getElementById("rev-status").value,
          nota: document.getElementById("rev-nota").value,
          atualizado_em: new Date().toISOString(),
        };
        saveReviews();
        const savedMsg = document.getElementById("rev-saved-msg");
        if (savedMsg) savedMsg.textContent = "Salvo!";
        renderDiffList();
        renderFormalBrief();
      });
    }
  }

  ["flt-lei", "flt-op", "flt-dim", "flt-only-alerts", "flt-only-auds", "flt-only-emendas"].forEach((id) => {
    document.getElementById(id).addEventListener("change", renderDiffList);
  });
  ["flt-raw-mode", "flt-view-mode"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", () => {
        if (currentSelected) selectDevice(currentSelected.lei, currentSelected.artigo);
      });
    }
  });
  document.getElementById("flt-search").addEventListener("input", renderDiffList);

  // TAB 3: REVOGAÇÕES
  function renderRevocations() {
    const lei = document.getElementById("rev-flt-lei").value;
    const onlyIssues = document.getElementById("rev-flt-issues").checked;
    const q = document.getElementById("rev-flt-search").value.trim().toLowerCase();

    const rows = getAllRevocations().filter((r) => {
      if (lei !== "ALL" && r.lei !== lei) return false;
      const hasConflito = r.impacto_alvos.some((i) => i.conflito_com_art1);
      const hasOrfa = r.impacto_alvos.some((i) => i.citado_por_artigos_ativos.length > 0);
      const hasIssue = r.alvo_indeterminado || r.alvo_ja_tachado_vigente || r.alvo_nao_encontrado || hasConflito || hasOrfa;
      if (onlyIssues && !hasIssue) return false;
      if (q) {
        const hay = `${r.lei} ${r.inciso} ${r.artigos_alvo.join(",")} ${r.texto_clausula} ${r.texto_vigente_recuperado}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("revocations-container").innerHTML = `
      <table class="data-table">
        <thead>
          <tr><th>Lei / Inciso</th><th>Alvo</th><th>Escopo</th><th>Sinalizações</th><th>Cláusula no PLC</th><th>Texto Vigente Recuperado (Purificado)</th></tr>
        </thead>
        <tbody>
          ${rows
            .map((r) => {
              const badges = [];
              if (r.impacto_alvos.some((i) => i.conflito_com_art1)) badges.push('<span class="badge b-CRITICO">CONFLITO ART. 1º</span>');
              if (r.alvo_indeterminado) badges.push('<span class="badge b-ALTO">ALVO INDETERMINADO</span>');
              if (r.alvo_ja_tachado_vigente) badges.push('<span class="badge b-ALTO">JÁ TACHADO</span>');
              if (r.alvo_nao_encontrado) badges.push('<span class="badge b-CRITICO">NÃO ENCONTRADO</span>');
              const cits = r.impacto_alvos.flatMap((i) => i.citado_por_artigos_ativos);
              if (cits.length) badges.push(`<span class="badge b-ALTO">CITADO POR: ${esc(cits.join(", "))}</span>`);
              return `
                <tr>
                  <td><strong>${esc(r.lei)}</strong><br/>Inc. ${esc(r.inciso)} (p.${r.pagina})</td>
                  <td>${esc(r.artigos_alvo.map((a) => "Art. " + a).join(", ") || "—")}</td>
                  <td><span class="badge b-OP">${esc(r.escopo)}</span></td>
                  <td>${badges.join("<br/>") || '<span class="badge b-OK">OK</span>'}</td>
                  <td>${esc(r.texto_clausula)}</td>
                  <td><div class="text-box" style="max-height:170px;">${esc(r.texto_vigente_recuperado)}</div></td>
                </tr>`;
            })
            .join("")}
        </tbody>
      </table>`;
  }

  ["rev-flt-lei", "rev-flt-issues"].forEach((id) => document.getElementById(id).addEventListener("change", renderRevocations));
  document.getElementById("rev-flt-search").addEventListener("input", renderRevocations);

  // TAB 4: EMENDAS (13), CENÁRIOS & ANEXOS
  function renderAnnexesAndEmendas() {
    const simContainer = document.getElementById("emendas-scenarios-simulator");
    const catList = CEN_DATA.catalogo_emendas || CEN_DATA.catalogo_11_emendas || [];
    if (simContainer && catList.length) {
      const ev = evaluateActiveScenario();
      const presets = CEN_DATA.presets_cenarios || [];
      const em3List = catList.filter((e) => e.plc_alvo === 3);
      const em4List = catList.filter((e) => e.plc_alvo === 4);
      const renderChkList = (arr, title) => `
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px;">
          <h4 style="margin:0 0 8px;font-size:0.9rem;color:#93c5fd;">${esc(title)}</h4>
          ${arr
            .map((e) => {
              const checked = activeEmendas.has(e.id);
              return `
              <label class="emenda-check-row ${checked ? "active" : ""}">
                <input type="checkbox" class="js-emenda-chk" value="${esc(e.id)}" ${checked ? "checked" : ""} />
                <div>
                  <div><strong>${esc(e.numero)}</strong> · <span class="badge ${esc(e.badge_classe || "b-INFO")}">${esc(e.orientacao_label)}</span></div>
                  <div style="font-size:0.77rem;color:var(--muted);margin-top:2px;">Alvo: ${esc(e.lei_alvo)} (${esc((e.artigos_alvo || []).join(", "))}) — ${esc(e.resumo_simples)}</div>
                </div>
              </label>`;
            })
            .join("")}
        </div>`;

      simContainer.innerHTML = `
        <div class="scenario-presets-row" style="margin-bottom:12px;">
          ${presets
            .map(
              (p) => `<button type="button" class="scenario-preset-btn js-tab4-preset ${activeScenarioPresetId === p.id ? "active" : ""}" data-preset="${esc(p.id)}">${esc(p.titulo)}</button>`
            )
            .join("")}
        </div>
        <div class="kpi-grid" style="margin-bottom:12px;">
          <div class="kpi-card"><div class="kpi-label">Emendas Ligadas</div><div class="kpi-val">${ev.qtd} / ${ev.total}</div><div class="kpi-sub">Individuais ou combinadas</div></div>
          <div class="kpi-card"><div class="kpi-label">Gabarito ZUE</div><div class="kpi-val" style="font-size:1.05rem;">${esc(ev.gabZue)}</div><div class="kpi-sub">Área Verde ZUE-OE: ${esc(ev.avOe)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Educação / PNE</div><div class="kpi-val" style="font-size:1.02rem;">${esc(ev.pneEdu)}</div><div class="kpi-sub">LC 39 Art. 142</div></div>
          <div class="kpi-card"><div class="kpi-label">OUC ZUEs &amp; SP-274</div><div class="kpi-val" style="font-size:0.95rem;">${esc(ev.oucZue)}</div><div class="kpi-sub">${esc(ev.sp274)}</div></div>
        </div>
        <div class="emendas-grid-2col">
          ${renderChkList(em3List, `PLC 03/2026 — Plano Diretor (LC 39 · ${em3List.length} emendas)`)}
          ${renderChkList(em4List, `PLC 04/2026 — Zoneamento/Uso do Solo (LC 40 · ${em4List.length} emendas)`)}
        </div>
        <div style="margin-top:14px;">
          <h4 style="margin:0 0 8px;">Diagnóstico Dinâmico desta Combinação (${ev.diagnosticos.length} interações / efeitos detectados)</h4>
          ${
            ev.diagnosticos.length
              ? ev.diagnosticos
                  .map(
                    (dg) => `
                  <div class="scenario-diag-card sev-${esc(dg.severidade)}">
                    <div><span class="badge b-${esc(dg.severidade)}">${esc(dg.severidade)}</span> <span class="badge b-OP">${esc(dg.id)} · ${esc(dg.tipo)}</span> <strong>${esc(dg.titulo)}</strong></div>
                    <div style="margin-top:4px;line-height:1.45;">${esc(dg.descricao)}</div>
                    <div style="margin-top:4px;font-size:0.79rem;color:#93c5fd;"><strong>Encaminhamento:</strong> ${esc(dg.recomendacao)}</div>
                  </div>`
                  )
                  .join("")
              : `<span class="badge b-OK">Nenhuma interação conflitante disparada nesta combinação.</span>`
          }
        </div>`;

      simContainer.querySelectorAll(".js-tab4-preset").forEach((b) => {
        b.addEventListener("click", () => applyScenarioPreset(b.dataset.preset));
      });
      simContainer.querySelectorAll(".js-emenda-chk").forEach((chk) => {
        chk.addEventListener("change", () => {
          activeScenarioPresetId = "CUSTOM";
          if (chk.checked) activeEmendas.add(chk.value);
          else activeEmendas.delete(chk.value);
          syncAllScenarioViews();
        });
      });
    }

    const fltPlc = document.getElementById("em-flt-plc") ? document.getElementById("em-flt-plc").value : "ALL";
    const fltQ = document.getElementById("em-flt-search") ? document.getElementById("em-flt-search").value.trim().toLowerCase() : "";
    const emList = (DATA.emendas || []).filter((em) => {
      if (fltPlc !== "ALL" && String(em.plc_alvo) !== fltPlc) return false;
      if (fltQ) {
        const hay = `${em.numero} ${em.autor} ${em.lei_alvo} ${(em.artigos_alvo || []).join(" ")} ${em.resumo} ${em.texto_marcado}`.toLowerCase();
        if (!hay.includes(fltQ)) return false;
      }
      return true;
    });

    const catById = Object.fromEntries((catList || []).map((x) => [x.id, x]));
    const emHtml = emList
      .map((em) => {
        const eid = em.id || em.numero;
        const meta = catById[eid] || {};
        const isOn = activeEmendas.has(eid);
        const alHtml = (em.alertas || [])
          .map((a) => `<div style="margin-top:4px;"><span class="badge b-${esc(a.severidade)}">${esc(a.severidade)}</span> <span class="badge b-OP">${esc(a.dimensao || "")}</span> ${esc(a.descricao)}</div>`)
          .join("");
        const tabsHtml = (em.tabelas || [])
          .map(
            (t) => `
          <p style="font-size:0.82rem;color:var(--muted);">Tabela (p. ${t.pagina}) — células tachadas: <strong>${t.celulas_tachadas.length}</strong></p>
          <div style="overflow-x:auto;">
            <table class="data-table">
              ${t.linhas
                .map(
                  (row) =>
                    `<tr>${row.map((c) => `<td class="${c.tachado ? "cell-struck" : ""}">${esc(c.texto)}</td>`).join("")}</tr>`
                )
                .join("")}
            </table>
          </div>`
          )
          .join("");
        return `
          <div class="card" style="background:var(--surface-2);border-left:4px solid ${isOn ? "#3b82f6" : "#64748b"};">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center;">
              <div>
                <strong>${esc(em.numero)} — ${esc(em.autor)}</strong>
                <span class="badge b-OP">${esc(em.lei_alvo)} (${esc((em.artigos_alvo || []).join(", "))})</span>
                <span class="badge ${isOn ? "b-INFO" : "b-OP"}">${isOn ? "Ligada no cenário" : "Desligada no cenário"}</span>
              </div>
              <span class="badge b-OP">Protocolo ${esc(em.protocolo)}</span>
            </div>
            <p style="margin:6px 0;">${esc(em.resumo)}</p>
            ${
              meta.efeito_individual_sozinha
                ? `<div style="font-size:0.81rem;background:rgba(15,23,42,0.5);border-radius:6px;padding:8px 10px;margin:6px 0;">
                    <div><strong>Se votada sozinha:</strong> ${esc(meta.efeito_individual_sozinha)}</div>
                    <div style="margin-top:3px;"><strong>O que resolve:</strong> ${esc(meta.o_que_resolve)} &nbsp;|&nbsp; <strong>Não resolve:</strong> ${esc(meta.o_que_nao_resolve)}</div>
                   </div>`
                : ""
            }
            ${alHtml}
            <details style="margin-top:8px;">
              <summary style="cursor:pointer;color:var(--accent);">Ver texto purificado, blocos normativos e tabelas</summary>
              <div class="text-box" style="margin-top:8px;">${esc(em.texto_marcado)}</div>
              ${tabsHtml}
            </details>
          </div>`;
      })
      .join("");
    document.getElementById("emendas-container").innerHTML = emHtml || `<p style="color:var(--muted);">Nenhuma emenda corresponde ao filtro.</p>`;

    const plc4 = DATA.pares.find((p) => p.plc === 4);
    const tabs = (plc4 && plc4.anexos_tabelas) || [];
    document.getElementById("annex-tables-container").innerHTML = tabs
      .map(
        (t) => `
      <div style="margin-bottom:20px;">
        <h4>Página ${t.pagina} (Tabela ${t.indice_tabela + 1}) — Células tachadas detectadas: <span class="badge ${t.celulas_tachadas.length ? "b-CRITICO" : "b-OK"}">${t.celulas_tachadas.length}</span></h4>
        <div style="overflow-x:auto;">
          <table class="data-table">
            ${t.linhas
              .map(
                (row) => `<tr>${row.map((c) => `<td class="${c.tachado ? "cell-struck" : ""}">${esc(c.texto)}</td>`).join("")}</tr>`
              )
              .join("")}
          </table>
        </div>
      </div>`
      )
      .join("");
  }

  // TAB 5: GRAFO & REGRAS
  function renderGraphAndRules() {
    const rems = DATA.pares.flatMap((p) => p.remissoes_quebradas || []);
    document.getElementById("remissoes-container").innerHTML = rems.length
      ? `<table class="data-table">
          <thead><tr><th>Lei</th><th>Artigo Origem</th><th>Operação</th><th>Artigo Citado (Alvo)</th><th>Motivo</th></tr></thead>
          <tbody>
            ${rems
              .map(
                (r) => `
              <tr>
                <td>${esc(r.lei)}</td>
                <td><button class="btn js-jump-rem" data-lei="${esc(r.lei)}" data-art="${esc(r.artigo_origem)}">Art. ${esc(r.artigo_origem)}</button></td>
                <td><span class="badge b-OP">${esc(r.operacao_origem)}</span></td>
                <td><strong>Art. ${esc(r.artigo_destino)}</strong></td>
                <td>${esc(r.motivo)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`
      : `<p style="color:var(--ok);">Nenhuma remissão interna quebrada detectada.</p>`;

    document.querySelectorAll(".js-jump-rem").forEach((b) => {
      b.addEventListener("click", () => openDeviceInDiff(b.dataset.lei, b.dataset.art));
    });

    renderAllRulesTable();
  }

  function renderAllRulesTable() {
    const dim = document.getElementById("rule-flt-dim").value;
    const sev = document.getElementById("rule-flt-sev").value;
    const q = document.getElementById("rule-flt-search").value.trim().toLowerCase();
    const rows = getAllAlerts().filter((a) => {
      if (dim !== "ALL" && a.dimensao !== dim) return false;
      if (sev !== "ALL" && a.severidade !== sev) return false;
      if (q) {
        const hay = `${a.dimensao} ${a.lei} ${a.regra} ${a.artigo} ${a.descricao}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("all-rules-container").innerHTML = `
      <table class="data-table">
        <thead><tr><th>Sev.</th><th>Dimensão</th><th>Lei</th><th>Regra</th><th>Dispositivo</th><th>Pág.</th><th>Descrição</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (a) => `
            <tr>
              <td><span class="badge b-${esc(a.severidade)}">${esc(a.severidade)}</span></td>
              <td><span class="badge b-OP">${esc(a.dimensao)}</span></td>
              <td>${esc(a.lei)}</td>
              <td><code>${esc(a.regra)}</code></td>
              <td>${esc(a.artigo)}</td>
              <td>${esc(a.pagina || "—")}</td>
              <td>${esc(a.descricao)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  document.getElementById("rule-flt-dim").addEventListener("change", renderAllRulesTable);
  document.getElementById("rule-flt-sev").addEventListener("change", renderAllRulesTable);
  document.getElementById("rule-flt-search").addEventListener("input", renderAllRulesTable);

  document.getElementById("btn-export-review").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(reviews, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "revisao_humana_pd_sao_roque.json";
    a.click();
  });

  document.getElementById("inp-import-review").addEventListener("change", (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        reviews = JSON.parse(reader.result);
        saveReviews();
        renderDiffList();
        renderFormalBrief();
        alert("Revisão importada com sucesso.");
      } catch (e) {
        alert("JSON inválido.");
      }
    };
    reader.readAsText(file);
  });

  // TAB 6: CONCEITOS & EFEITO CASCATA
  function renderConcepts() {
    const con = DATA.conceitos || {};
    const res = con.resumo || {};
    const st = res.por_status || {};
    const kpis = [
      { label: "Entradas no Glossário", val: res.total_entradas_glossario || 0, sub: "LC 40 Art. 4º + Emenda 02" },
      { label: "Suprimidos / Colisões", val: (st.CONCEITO_SUPRIMIDO_POR_SOBRESCRITA || 0) + (st.COLISAO_EMENDA || 0), sub: "Sobrescritas sem substituto / Emenda 02" },
      { label: "Deslocados / Redefinidos", val: (st.CONCEITO_DESLOCADO_E_INCISO_SOBRESCRITO || 0) + (st.CONCEITO_REDEFINIDO || 0) + (st.CONCEITO_RENOMEADO || 0), sub: "Mudança de inciso ou alcance" },
      { label: "Mantidos em Cascata Silenciosa", val: res.artigos_lc40_mantidos_atingidos_em_cascata || 0, sub: "Arts. LC 40 não alterados mas afetados" },
      { label: "Siglas / Marcos Federais", val: `${res.total_siglas_zonas || 0} / ${res.total_termos_federais_auditados || 0}`, sub: "Zonas inter-leis / Termos federais" },
    ];
    document.getElementById("concepts-kpi-grid").innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-val">${esc(k.val)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
      </div>`
      )
      .join("");

    renderGlossaryTable();

    const feds = con.termos_federais || [];
    document.getElementById("federal-terms-container").innerHTML = `
      <table class="data-table">
        <thead><tr><th>Termo Estratégico</th><th>Status Art. 4º</th><th>Freq. LC 39 (V→R)</th><th>Freq. LC 40 (V→R)</th><th>Referência Federal</th><th>Ponto de Atenção</th></tr></thead>
        <tbody>
          ${feds
            .map(
              (f) => `
            <tr>
              <td><strong>${esc(f.termo)}</strong></td>
              <td><span class="badge b-${f.definicao_art4_status.includes("SUPRIMIDO") || f.definicao_art4_status.includes("QUEBRADA") ? "CRITICO" : "OP"}">${esc(f.definicao_art4_status)}</span></td>
              <td>${f.freq_lc39_vig} → ${f.freq_lc39_res}</td>
              <td>${f.freq_lc40_vig} → ${f.freq_lc40_res}</td>
              <td>${esc(f.referencia_federal)}</td>
              <td>${esc(f.ponto_atencao)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    const sigs = con.coerencia_siglas || [];
    document.getElementById("siglas-container").innerHTML = `
      <table class="data-table">
        <thead><tr><th>Sigla / Zona</th><th>LC 39</th><th>LC 40</th><th>Anexos PLC 4</th><th>Alinhamento</th><th>Artigos LC 39 / LC 40</th></tr></thead>
        <tbody>
          ${sigs
            .map(
              (s) => `
            <tr>
              <td><strong>${esc(s.sigla)}</strong></td>
              <td>${s.em_lc39 ? "SIM" : "—"}</td>
              <td>${s.em_lc40 ? "SIM" : "—"}</td>
              <td>${s.em_anexos_plc4 ? "SIM" : "—"}</td>
              <td><span class="badge b-${s.alinhamento === "PRESENTE_EM_AMBAS" ? "OK" : "MEDIO"}">${esc(s.alinhamento)}</span></td>
              <td style="font-size:0.78rem;"><strong>LC39:</strong> ${esc(s.artigos_lc39.join(", ") || "—")}<br/><strong>LC40:</strong> ${esc(s.artigos_lc40.join(", ") || "—")}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  function renderGlossaryTable() {
    const con = DATA.conceitos || {};
    const status = document.getElementById("con-flt-status").value;
    const q = document.getElementById("con-flt-search").value.trim().toLowerCase();
    const rows = (con.glossario_alinhado || []).filter((g) => {
      if (status !== "ALL" && g.status !== status) return false;
      if (q) {
        const hay = `${g.inciso} ${g.termo_vigente} ${g.termo_proposto} ${g.definicao_vigente} ${g.definicao_proposta} ${g.nota}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("glossary-container").innerHTML = `
      <table class="data-table">
        <thead><tr><th>Inciso</th><th>Status</th><th>Vigente × Proposto / Redline</th><th>Efeito Cascata (clique no artigo)</th></tr></thead>
        <tbody>
          ${rows
            .map((g) => {
              const sevCls =
                g.status.includes("SUPRIMIDO") || g.status === "COLISAO_EMENDA"
                  ? "CRITICO"
                  : g.status.includes("DESLOCADO")
                  ? "ALTO"
                  : g.status.includes("REDEFINIDO") || g.status.includes("RENOMEADO")
                  ? "MEDIO"
                  : "OK";
              const c40 = g.cascata_lc40 || { alterados: [], mantidos_silenciosos: [] };
              const chipsMant = c40.mantidos_silenciosos
                .map((a) => `<button class="btn js-jump-con" data-lei="LC40" data-art="${esc(a)}" style="padding:2px 6px;font-size:0.74rem;margin:2px;border-color:var(--med);">LC40 Art.${esc(a)} (mantido)</button>`)
                .join("");
              const chipsAlt = c40.alterados
                .slice(0, 12)
                .map((a) => `<button class="btn js-jump-con" data-lei="LC40" data-art="${esc(a)}" style="padding:2px 6px;font-size:0.74rem;margin:2px;">LC40 Art.${esc(a)}</button>`)
                .join("");
              return `
                <tr>
                  <td><strong>${esc(g.inciso)}</strong><br/><span style="font-size:0.75rem;color:var(--muted);">Sim: ${g.similaridade_pct}%</span></td>
                  <td><span class="badge b-${sevCls}">${esc(g.status)}</span></td>
                  <td>
                    <div><strong>Vigente:</strong> ${esc(g.termo_vigente || "—")} &nbsp;|&nbsp; <strong>Proposto:</strong> ${esc(g.termo_proposto || "—")}</div>
                    <div style="font-size:0.8rem;color:var(--muted);margin:4px 0;">${esc(g.nota)}</div>
                    ${g.diff_html ? `<div class="text-box" style="max-height:150px;">${g.diff_html}</div>` : `<div class="text-box" style="max-height:120px;">${esc(g.definicao_vigente || g.definicao_proposta)}</div>`}
                  </td>
                  <td>
                    <div style="font-size:0.78rem;color:var(--muted);margin-bottom:4px;">LC40: ${c40.alterados.length} alterados, ${c40.mantidos_silenciosos.length} mantidos silenciosos</div>
                    <div>${chipsMant}${chipsAlt}</div>
                  </td>
                </tr>`;
            })
            .join("")}
        </tbody>
      </table>`;

    document.querySelectorAll(".js-jump-con").forEach((b) => {
      b.addEventListener("click", () => openDeviceInDiff(b.dataset.lei, b.dataset.art));
    });
  }

  document.getElementById("con-flt-status").addEventListener("change", renderGlossaryTable);
  document.getElementById("con-flt-search").addEventListener("input", renderGlossaryTable);

  // TAB 7: ANEXOS, LEI PROJETADA & RISCOS
  function renderRisksAndAnnexes() {
    const v4 = DATA.consolidacao_e_anexos || {};
    const sr = v4.resumo || {};
    const kpis = [
      { label: "Parâmetros Auditados", val: sr.parametros_anexos_comparados || 0, sub: "MUE + MCU (Anexos I/III/VI)" },
      { label: "Artigos Consolidados", val: sr.total_artigos_consolidados || 0, sub: `${sr.elipses_restauradas || 0} com elipse [...] expandida` },
      { label: "Zonas Órfãs Pós-Merge", val: sr.zonas_orfas_ocorrencias || 0, sub: "Menções a ZUCA/ZUCAe/ZUCV/S.João" },
      { label: "Riscos Críticos / Altos", val: `${sr.riscos_criticos || 0} / ${sr.riscos_altos || 0}`, sub: `Total de ${sr.riscos_totais || 0} riscos mapeados` },
      { label: "Fonte Vigente Truncada", val: sr.truncamento_vigente_detectado ? "SIM" : "NAO", sub: "Quadros IV/VI/VIII/IX (pp.23–33 LC40)" },
    ];
    document.getElementById("risks-kpi-grid").innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-val">${esc(k.val)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
      </div>`
      )
      .join("");

    renderAnnexDiffTable();
    renderRiskMatrixTable();
    renderOrphanZones();
    renderConsolidList();
  }

  function renderAnnexDiffTable() {
    const v4 = DATA.consolidacao_e_anexos || {};
    const mz = document.getElementById("anx-flt-mz").value;
    const q = document.getElementById("anx-flt-search").value.trim().toLowerCase();
    const em3On = activeEmendas.has("PLC04-E03");
    const rows = (v4.anexos_comparados || []).filter((ap) => {
      if (mz !== "ALL" && ap.macrozona !== mz) return false;
      if (q) {
        const hay = `${ap.zona} ${ap.parametro} ${ap.observacao} ${ap.anexo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    document.getElementById("annex-diff-container").innerHTML = `
      <p style="margin:0 0 8px;font-size:0.82rem;color:var(--muted);">
        Coluna em destaque conforme cenário atual: <strong>${em3On ? "Emenda 03/PLC 04 LIGADA (Gabarito 50m / Alt. máx. 100m)" : "Emenda 03/PLC 04 DESLIGADA (vale PLC 04 original: 100m direto)"}</strong>
      </p>
      <table class="data-table">
        <thead><tr><th>Macrozona / Anexo</th><th>Zona</th><th>Parâmetro</th><th>Vigente</th><th style="${!em3On ? "color:#93c5fd;" : ""}">PLC 04/2026</th><th style="${em3On ? "color:#93c5fd;" : ""}">Emenda 03 (PLC 04)</th><th>Variação</th><th>Risco</th><th>Fonte / Obs.</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (ap) => `
            <tr>
              <td><strong>${esc(ap.macrozona)}</strong><br/><span style="font-size:0.76rem;color:var(--muted);">${esc(ap.anexo)}</span></td>
              <td><strong>${esc(ap.zona)}</strong></td>
              <td>${esc(ap.parametro)}</td>
              <td>${esc(ap.valor_vigente)}</td>
              <td style="${!em3On ? "font-weight:700;background:rgba(59,130,246,0.08);" : ""}"><strong>${esc(ap.valor_plc4)}</strong></td>
              <td style="${em3On ? "font-weight:700;background:rgba(59,130,246,0.08);" : ""}">${esc(ap.valor_emenda3)}</td>
              <td><strong>${esc(ap.variacao_pct)}</strong></td>
              <td><span class="badge b-${esc(ap.risco_nivel)}">${esc(ap.risco_nivel)}</span></td>
              <td style="font-size:0.78rem;"><strong>${esc(ap.fonte_vigente)}</strong><br/>${esc(ap.observacao)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  function renderRiskMatrixTable() {
    const v4 = DATA.consolidacao_e_anexos || {};
    const pil = document.getElementById("rsk-flt-pilar").value;
    const ac = document.getElementById("rsk-flt-acao").value;
    const rows = (v4.matriz_risco || []).filter((r) => {
      if (pil !== "ALL" && r.pilar !== pil) return false;
      if (ac !== "ALL" && r.tipo_acao !== ac) return false;
      return true;
    });
    document.getElementById("risk-matrix-container").innerHTML = `
      <table class="data-table">
        <thead><tr><th>ID</th><th>Sev.</th><th>Pilar</th><th>Risco &amp; Evidência</th><th>Fundamento / Jurisprudência</th><th>Ação Recomendada</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (r) => `
            <tr>
              <td><strong>${esc(r.id_risco)}</strong></td>
              <td><span class="badge b-${esc(r.severidade)}">${esc(r.severidade)}</span></td>
              <td><span class="badge b-OP">${esc(r.pilar)}</span></td>
              <td><strong>${esc(r.titulo)}</strong><br/><span style="font-size:0.8rem;color:var(--muted);">${esc(r.evidencia_local)}</span><br/><span style="font-size:0.76rem;">AUDs: ${esc(r.auds_relacionados)}</span></td>
              <td style="font-size:0.8rem;">${esc(r.fundamento_legal_jurisprudencia)}</td>
              <td><span class="badge b-INFO">${esc(r.tipo_acao)}</span><br/><span style="font-size:0.8rem;">${esc(r.recomendacao_objetiva)}</span></td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  function renderOrphanZones() {
    const v4 = DATA.consolidacao_e_anexos || {};
    const rows = v4.zonas_orfas_pos_merge || [];
    document.getElementById("orphan-zones-container").innerHTML = `
      <table class="data-table">
        <thead><tr><th>Lei</th><th>Artigo</th><th>Operação</th><th>Zona Citada</th><th>Trecho Pós-Merge</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (z) => `
            <tr>
              <td>${esc(z.lei)}</td>
              <td><button class="btn js-jump-rsk" data-lei="${esc(z.lei)}" data-art="${esc(z.artigo)}">Art. ${esc(z.artigo)}</button></td>
              <td><span class="badge b-OP">${esc(z.operacao)}</span></td>
              <td><span class="badge b-ALTO">${esc(z.zona_citada)}</span></td>
              <td style="font-size:0.8rem;">${esc(z.trecho)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
    document.querySelectorAll(".js-jump-rsk").forEach((b) => {
      b.addEventListener("click", () => openDeviceInDiff(b.dataset.lei, b.dataset.art));
    });
  }

  function renderConsolidList() {
    const v4 = DATA.consolidacao_e_anexos || {};
    const lei = document.getElementById("consolid-flt-lei").value;
    const emModeEl = document.getElementById("consolid-flt-emenda-mode");
    const emMode = emModeEl ? emModeEl.value : "CENARIO";
    const onlyEmEl = document.getElementById("consolid-flt-only-emenda");
    const onlyEm = onlyEmEl ? onlyEmEl.checked : false;
    const onlyElipse = document.getElementById("consolid-flt-elipse").checked;
    const q = document.getElementById("consolid-flt-search").value.trim().toLowerCase();
    const rows = (v4.consolidados || []).filter((c) => {
      if (c.lei !== lei) return false;
      if (onlyEm && !(c.emendas_ids && c.emendas_ids.length)) return false;
      if (onlyElipse && !c.teve_elipse_restaurada) return false;
      if (q) {
        const hay = `art. ${c.artigo} ${c.operacao} ${c.texto_consolidado} ${c.texto_consolidado_com_emendas || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    document.getElementById("consolid-list-container").innerHTML = rows
      .slice(0, 60)
      .map((c) => {
        const res = resolveConsolidatedBlock(
          c.texto_consolidado,
          c.texto_consolidado_com_emendas || c.texto_consolidado,
          c.versoes_emendas || {},
          c.emendas_ids || [],
          emMode
        );
        return `
      <div style="margin-bottom:10px;border:1px solid ${res.ativoPorEmenda ? "rgba(59,130,246,0.55)" : "var(--border)"};border-radius:6px;padding:10px;background:var(--surface-2);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <strong>${esc(c.lei)} — Art. ${esc(c.artigo)}</strong>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${c.emendas_ids && c.emendas_ids.length ? `<span class="badge ${res.ativoPorEmenda ? "b-INFO" : "b-OP"}">${esc(res.label)}</span>` : ""}
            ${c.teve_elipse_restaurada ? '<span class="badge b-INFO">ELIPSE [...] EXPANDIDA</span>' : ""}
            <span class="badge b-OP">${esc(c.operacao)}</span>
          </div>
        </div>
        <div class="text-box" style="max-height:220px;">${esc(res.texto)}</div>
      </div>`;
      })
      .join("");
  }

  document.getElementById("anx-flt-mz").addEventListener("change", renderAnnexDiffTable);
  document.getElementById("anx-flt-search").addEventListener("input", renderAnnexDiffTable);
  document.getElementById("rsk-flt-pilar").addEventListener("change", renderRiskMatrixTable);
  document.getElementById("rsk-flt-acao").addEventListener("change", renderRiskMatrixTable);
  document.getElementById("consolid-flt-lei").addEventListener("change", renderConsolidList);
  if (document.getElementById("consolid-flt-emenda-mode")) {
    document.getElementById("consolid-flt-emenda-mode").addEventListener("change", renderConsolidList);
  }
  if (document.getElementById("consolid-flt-only-emenda")) {
    document.getElementById("consolid-flt-only-emenda").addEventListener("change", renderConsolidList);
  }
  document.getElementById("consolid-flt-elipse").addEventListener("change", renderConsolidList);
  document.getElementById("consolid-flt-search").addEventListener("input", renderConsolidList);
  if (document.getElementById("em-flt-plc")) {
    document.getElementById("em-flt-plc").addEventListener("change", renderAnnexesAndEmendas);
  }
  if (document.getElementById("em-flt-search")) {
    document.getElementById("em-flt-search").addEventListener("input", renderAnnexesAndEmendas);
  }

  // TAB 8: PARECER FORMAL & RISCO REAL
  function buildLiveMetrics(pf) {
    const mv = (pf && pf.metricas_ao_vivo) || {};
    const allDevs = getAllDevices();
    const allAlerts = getAllAlerts();
    const revEntries = Object.entries(reviews || {}).filter(([, r]) => r && (r.status !== "Pendente" || (r.nota || "").trim()));
    return {
      gerado_em: DATA.gerado_em || mv.gerado_em || "—",
      total_dispositivos: allDevs.length || mv.total_dispositivos || 0,
      elipses_restauradas: mv.elipses_restauradas || 0,
      elipses_residuais: mv.elipses_residuais ?? 0,
      alertas_totais: allAlerts.length || mv.alertas_totais || 0,
      alertas_tl: allAlerts.filter((a) => a.dimensao === "TECNICA_LEGISLATIVA").length,
      alertas_ct: allAlerts.filter((a) => a.dimensao === "CONTEUDO").length,
      alertas_sn: allAlerts.filter((a) => a.dimensao === "SEMANTICA_CONCEITOS").length,
      alertas_an: allAlerts.filter((a) => a.dimensao === "ANEXOS_E_CONSOLIDACAO").length,
      alertas_crit: allAlerts.filter((a) => a.severidade === "CRITICO").length,
      alertas_alt: allAlerts.filter((a) => a.severidade === "ALTO").length,
      zonas_orfas: mv.zonas_orfas_ocorrencias || 0,
      auds_abertos: mv.auds_abertos || 0,
      auds_totais: mv.auds_totais || 0,
      revisoes_locais: revEntries,
    };
  }

  function renderFormalBrief() {
    const v4 = DATA.consolidacao_e_anexos || {};
    const pf = v4.parecer_formal;
    const container = document.getElementById("formal-brief-container");
    if (!pf) {
      container.innerHTML = "<p>Dados do parecer formal não carregados.</p>";
      return;
    }
    const selTier = document.getElementById("brief-flt-tier").value;
    const cab = pf.cabecalho || {};
    const live = buildLiveMetrics(pf);

    const kpisHtml = `
      <div class="kpi-grid" style="margin-bottom:18px;">
        <div class="kpi-card"><div class="kpi-label">Dispositivos Consolidados</div><div class="kpi-val">${live.total_dispositivos}</div><div class="kpi-sub">${live.elipses_restauradas} elipses/pontilhados expandidos (${live.elipses_residuais} resquícios)</div></div>
        <div class="kpi-card"><div class="kpi-label">Alertas Ao Vivo (4 Dimensões)</div><div class="kpi-val">${live.alertas_totais}</div><div class="kpi-sub">TL=${live.alertas_tl} · CT=${live.alertas_ct} · SN=${live.alertas_sn} · AN=${live.alertas_an}</div></div>
        <div class="kpi-card"><div class="kpi-label">Críticos / Altos</div><div class="kpi-val">${live.alertas_crit} / ${live.alertas_alt}</div><div class="kpi-sub">Auditados 100% nos PDFs brutos</div></div>
        <div class="kpi-card"><div class="kpi-label">Zonas Órfãs / AUDs Abertos</div><div class="kpi-val">${live.zonas_orfas} / ${live.auds_abertos}</div><div class="kpi-sub">Base R7CJ total: ${live.auds_totais} AUDs</div></div>
        <div class="kpi-card"><div class="kpi-label">Pareceres Locais Salvos</div><div class="kpi-val">${live.revisoes_locais.length}</div><div class="kpi-sub">Sincronizado com Aba 2 (localStorage)</div></div>
      </div>`;

    const secaoHtml = (pf.secao_o_que_esta_havendo || [])
      .map(
        (s) => `
      <div class="brief-prose-block">
        <h4>${esc(s.titulo)}</h4>
        <p>${fmtInlineMd(s.texto)}</p>
      </div>`
      )
      .join("");

    const tiers = (pf.classificacao_defensabilidade || []).filter((t) => selTier === "ALL" || t.nivel === selTier);
    const tiersHtml = tiers
      .map((t) => {
        const tCls = t.nivel.startsWith("NIVEL_1") ? "tier-1" : t.nivel.startsWith("NIVEL_2") ? "tier-2" : "tier-3";
        const bCls = t.nivel.startsWith("NIVEL_1") ? "b-CRITICO" : t.nivel.startsWith("NIVEL_2") ? "b-ALTO" : "b-INFO";
        const itemsHtml = (t.itens || [])
          .map((it) => {
            const jp = it.jump || {};
            return `
            <div class="tier-card">
              <div class="tier-card-top">
                <div class="tier-card-title"><span class="badge ${bCls}">${esc(it.id)}</span> ${esc(it.titulo)}</div>
                ${
                  jp.tab
                    ? `<button class="btn js-jump-brief no-print" data-lei="${esc(jp.lei || "")}" data-art="${esc(jp.artigo || "")}" data-tab="${esc(jp.tab)}">Ver evidência (${esc(jp.lei)} ${esc(jp.artigo)})</button>`
                    : ""
                }
              </div>
              <div class="tier-field"><strong>Base Legal &amp; Jurisprudência Validada (STF / STJ / TJSP):</strong> ${fmtInlineMd(it.precedente_validado)}</div>
              <div class="tier-field"><strong>Enquadramento Concreto em São Roque:</strong> ${fmtInlineMd(it.situacao_sao_roque)}</div>
              <div class="tier-field"><strong>Providência / Ônus Probatório:</strong> ${fmtInlineMd(it.o_que_verificar_antes)}</div>
            </div>`;
          })
          .join("");
        return `
          <div class="tier-block ${tCls}">
            <div class="tier-header">
              <h4>${esc(t.titulo_nivel)}</h4>
              <p>${esc(t.descricao_nivel)}</p>
            </div>
            ${itemsHtml}
          </div>`;
      })
      .join("");

    const encHtml = (pf.condicoes_probatorias_e_encaminhamentos || [])
      .map((e) => `<li style="margin-bottom:8px;line-height:1.55;">${fmtInlineMd(e)}</li>`)
      .join("");

    const revRowsHtml = live.revisoes_locais.length
      ? `<table class="data-table">
          <thead><tr><th>Dispositivo</th><th>Parecer / Status</th><th>Observações Registradas</th><th>Atualizado em</th></tr></thead>
          <tbody>
            ${live.revisoes_locais
              .map(([k, r]) => {
                const [lei, art] = k.split("::");
                return `
                  <tr>
                    <td><button class="btn js-jump-brief no-print" data-lei="${esc(lei)}" data-art="${esc(art)}" data-tab="diff">${esc(lei)} — Art. ${esc(art)}</button></td>
                    <td><span class="badge b-OP">${esc(r.status)}</span></td>
                    <td>${esc(r.nota || "—")}</td>
                    <td style="font-size:0.78rem;color:var(--muted);">${esc(r.atualizado_em || "")}</td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>`
      : `<p style="color:var(--muted);font-size:0.88rem;">Nenhuma anotação humana registrada ainda na Aba 2 (Quadro Comparativo). Qualquer parecer salvo lá aparecerá aqui automaticamente.</p>`;

    container.innerHTML = `
      <header class="brief-header">
        <h2>${esc(cab.titulo)}</h2>
        <p class="brief-sub">${esc(cab.subtitulo)}</p>
        <p class="brief-meta"><strong>Última geração do pipeline:</strong> ${esc(live.gerado_em)} &nbsp;|&nbsp; <strong>Objeto:</strong> ${esc(cab.objeto)}</p>
        <div class="brief-callout"><strong>Critério Jurídico-Científico:</strong> ${fmtInlineMd(cab.nota_metodologica)}</div>
      </header>

      ${kpisHtml}

      <section class="brief-section">
        <h3>I. O Que Realmente Está Acontecendo nos Projetos em Tramitação</h3>
        ${secaoHtml}
      </section>

      <section class="brief-section">
        <h3>II. O Que É Risco Real e Juridicamente Defensável (Filtro STF / STJ / TJSP)</h3>
        ${tiersHtml}
      </section>

      <section class="brief-section">
        <h3>III. Encaminhamentos Técnicos e Diligências Probatórias</h3>
        <ul style="padding-left:20px;margin:0;">${encHtml}</ul>
      </section>

      <section class="brief-section">
        <h3>IV. Síntese Dinâmica da Revisão Humana Local (localStorage)</h3>
        ${revRowsHtml}
      </section>
    `;

    container.querySelectorAll(".js-jump-brief").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetTab = btn.dataset.tab;
        const lei = btn.dataset.lei;
        const art = btn.dataset.art;
        if (targetTab === "diff" && getAllDevices().some((d) => d.lei === lei && d.artigo === art)) {
          openDeviceInDiff(lei, art);
        } else {
          switchTab(targetTab || "risks");
        }
      });
    });
  }

  document.getElementById("brief-flt-tier").addEventListener("change", renderFormalBrief);
  document.getElementById("btn-print-brief").addEventListener("click", () => window.print());
  document.getElementById("btn-export-brief-md").addEventListener("click", () => {
    const v4 = DATA.consolidacao_e_anexos || {};
    const pf = v4.parecer_formal;
    if (!pf) return;
    const live = buildLiveMetrics(pf);
    const cab = pf.cabecalho || {};
    const md = [
      `# ${cab.titulo}`,
      "",
      `> ${cab.subtitulo} | **Gerado em:** ${live.gerado_em}`,
      "",
      `**Dispositivos consolidados:** ${live.total_dispositivos} (elipses expandidas: ${live.elipses_restauradas}, resquícios: ${live.elipses_residuais}) | **Alertas:** ${live.alertas_totais} (TL=${live.alertas_tl}, CT=${live.alertas_ct}, SN=${live.alertas_sn}, AN=${live.alertas_an}; CRÍTICO=${live.alertas_crit}, ALTO=${live.alertas_alt})`,
      "",
      "## I. O Que Realmente Está Acontecendo",
      ...(pf.secao_o_que_esta_havendo || []).flatMap((s) => [`### ${s.titulo}`, "", s.texto, ""]),
      "## II. O Que É Risco Real e Juridicamente Defensável",
      ...(pf.classificacao_defensabilidade || []).flatMap((t) => [
        `### ${t.titulo_nivel}`,
        `*${t.descricao_nivel}*`,
        "",
        ...(t.itens || []).flatMap((it) => [
          `#### ${it.id} — ${it.titulo}`,
          `- **Base Legal & Jurisprudência:** ${it.precedente_validado}`,
          `- **Enquadramento em São Roque:** ${it.situacao_sao_roque}`,
          `- **Providência:** ${it.o_que_verificar_antes}`,
          "",
        ]),
      ]),
      "## III. Encaminhamentos",
      ...(pf.condicoes_probatorias_e_encaminhamentos || []).map((e) => `- ${e}`),
      "",
      "## IV. Anotações da Revisão Humana Local",
      ...(live.revisoes_locais.length
        ? live.revisoes_locais.map(([k, r]) => `- **${k.replace("::", " Art. ")}** [${r.status}]: ${r.nota || "—"}`)
        : ["- Nenhuma anotação registrada até o momento."]),
    ].join("\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "PARECER_TECNICO_JURIDICO_ATUALIZADO.md";
    a.click();
  });

  // TAB 9: CONDICOES DE APROVACAO & MODAL DE FONTES
  let activeModalAxis = null;

  function renderModalSourcesList() {
    const body = document.getElementById("sources-modal-body");
    const cntEl = document.getElementById("sources-modal-count");
    const q = (document.getElementById("sources-modal-search").value || "").trim().toLowerCase();
    if (!activeModalAxis) return;
    const allSources = activeModalAxis.fontes || [];
    const filtered = allSources.filter((s) => {
      if (!q) return true;
      const hay = `${s.titulo} ${s.categoria} ${s.pagina_ref} ${s.nota_verificacao} ${s.url}`.toLowerCase();
      return hay.includes(q);
    });
    cntEl.textContent = `${filtered.length} de ${allSources.length} fonte(s)`;
    if (!filtered.length) {
      body.innerHTML = `<p style="color:var(--muted);">Nenhuma fonte corresponde ao filtro informado.</p>`;
      return;
    }
    body.innerHTML = filtered
      .map(
        (s) => `
      <div class="source-item">
        <div class="source-top">
          <span class="source-cat">${esc(s.categoria)}</span>
          <span class="badge b-OP">${esc(s.pagina_ref || "Documento")}</span>
        </div>
        <div class="source-title">${esc(s.titulo)}</div>
        <p class="source-note">${esc(s.nota_verificacao)}</p>
        <div class="source-link-row">
          <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" class="btn">Abrir Documento Oficial ↗</a>
        </div>
      </div>`
      )
      .join("");
  }

  function openAxisSourcesModal(axisId) {
    const painel = DATA.painel_aprovacao || {};
    const eixo = (painel.eixos || []).find((e) => e.id === axisId);
    if (!eixo) return;
    activeModalAxis = eixo;
    document.getElementById("sources-modal-title").textContent = `Fontes Oficiais — ${eixo.titulo}`;
    document.getElementById("sources-modal-sub").textContent = eixo.escopo_curto || "";
    document.getElementById("sources-modal-search").value = "";
    renderModalSourcesList();
    const modal = document.getElementById("sources-modal");
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeAxisSourcesModal() {
    const modal = document.getElementById("sources-modal");
    modal.hidden = true;
    activeModalAxis = null;
    document.body.style.overflow = "";
  }

  function renderApprovalPanel() {
    const painel = DATA.painel_aprovacao || {};
    const cab = painel.cabecalho || {};
    const eixos = painel.eixos || [];
    const headerBox = document.getElementById("approval-header-box");
    const tblBox = document.getElementById("approval-table-container");
    if (!eixos.length) {
      headerBox.innerHTML = `<p style="color:var(--muted);">Dados do painel de aprovação ainda não carregados.</p>`;
      tblBox.innerHTML = "";
      return;
    }

    const cnt = cab.contagem_semaforo || {};
    const legHtml = (cab.legenda || [])
      .map(
        (l) => `
      <div class="legend-item">
        <span class="sem-pill sem-${esc(l.codigo)}">${esc(l.rotulo)}</span>
        <span>${esc(l.descricao)}</span>
      </div>`
      )
      .join("");

    headerBox.innerHTML = `
      <div class="approval-top-row">
        <div>
          <h2 style="margin:0 0 4px;font-size:1.22rem;">${esc(cab.titulo)}</h2>
          <p style="margin:0;color:var(--muted);font-size:0.86rem;">
            ${esc(cab.subtitulo)} &nbsp;|&nbsp; <strong>Atualizado em:</strong> ${esc(DATA.gerado_em || "—")} (${esc(cab.documentos_oficiais_indexados || 28)} docs / ${esc((cab.paginas_oficiais_indexadas || 4341).toLocaleString("pt-BR"))} págs)
          </p>
        </div>
        <div class="approval-counters">
          <span class="sem-pill sem-IMPEDITIVO">Impeditivos: ${cnt.IMPEDITIVO || 0}</span>
          <span class="sem-pill sem-CONDICIONADO">Condicionados: ${cnt.CONDICIONADO || 0}</span>
          <span class="sem-pill sem-ATENCAO">Atenção: ${cnt.ATENCAO || 0}</span>
          <button id="btn-jump-tab10" class="btn" type="button">Ver Cadeias &amp; Multiesfera →</button>
        </div>
      </div>
      <div class="brief-callout" style="margin-top:12px;">
        <strong>Conclusão Objetiva:</strong> ${esc(cab.veredito_geral)}
      </div>
      <div class="legend-grid">${legHtml}</div>
    `;

    const fltSem = document.getElementById("approval-flt-sem").value;
    const fltQ = (document.getElementById("approval-flt-search").value || "").trim().toLowerCase();
    const filtered = eixos.filter((ex) => {
      if (fltSem !== "ALL" && ex.semaforo !== fltSem) return false;
      if (fltQ) {
        const hay = `${ex.titulo} ${ex.escopo_curto} ${(ex.o_que_vimos || []).join(" ")} ${ex.motivo_classificacao}`.toLowerCase();
        if (!hay.includes(fltQ)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      tblBox.innerHTML = `<p style="color:var(--muted);">Nenhum eixo corresponde aos filtros selecionados.</p>`;
      return;
    }

    tblBox.innerHTML = `
      <table class="data-table approval-table">
        <thead>
          <tr>
            <th style="width:19%;">Eixo Temático</th>
            <th style="width:41%;">O que vimos nos documentos oficiais</th>
            <th style="width:28%;">Semáforo e Resumo dos Motivos</th>
            <th style="width:12%;text-align:center;">Fontes</th>
          </tr>
        </thead>
        <tbody>
          ${filtered
            .map(
              (ex) => `
            <tr>
              <td>
                <div style="font-weight:700;font-size:0.93rem;color:#f8fafc;">${esc(ex.titulo)}</div>
                <div style="font-size:0.79rem;color:var(--muted);margin-top:4px;">${esc(ex.escopo_curto)}</div>
              </td>
              <td>
                <ul class="findings-list">
                  ${(ex.o_que_vimos || []).map((v) => `<li>${esc(v)}</li>`).join("")}
                </ul>
              </td>
              <td class="sem-cell">
                <span class="sem-pill sem-${esc(ex.semaforo)}">${esc(ex.semaforo_rotulo)}</span>
                <p class="sem-reason">${esc(ex.motivo_classificacao)}</p>
              </td>
              <td style="text-align:center;vertical-align:middle;">
                <button class="btn btn-primary js-open-axis-sources" data-axis="${esc(ex.id)}">
                  Fontes (${(ex.fontes || []).length})
                </button>
              </td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    tblBox.querySelectorAll(".js-open-axis-sources").forEach((btn) => {
      btn.addEventListener("click", () => openAxisSourcesModal(btn.dataset.axis));
    });
    const btnJumpTab10 = document.getElementById("btn-jump-tab10");
    if (btnJumpTab10) {
      btnJumpTab10.addEventListener("click", () => switchTab("chains"));
    }

    renderApprovalSimulation(painel);
    renderNucleoCertificado();
  }

  function renderNucleoCertificado() {
    const box = document.getElementById("nucleo-certificado-box");
    const nc = DATA.nucleo_certificado;
    if (!box || !nc) return;
    const estN = nc.estatisticas_nucleo || {};
    const estC = nc.estatisticas_corpus || {};
    const sent = nc.sentinelas_adin || [];
    const ret = nc.retiradas_saneamento || [];
    const pc = nc.pontos_cegos_declividade || [];
    const resD = nc.resumo_declividade_h2b || {};
    const ativas = nc.normas_ativas || [];

    box.innerHTML = `
      <div class="approval-top-row" style="margin-bottom:10px;">
        <div>
          <h3 style="margin:0 0 4px;">Núcleo Normativo Certificado (${esc(estC.coletadas_integral || 57)}/${esc(estC.normas_incluidas_total || 57)} — 100%), Sentinelas ADIN &amp; Declividade</h3>
          <p style="margin:0;color:var(--muted);font-size:0.84rem;">
            Total no catálogo: <strong>${esc(estN.normas_total || 81)}</strong> normas (<strong>${esc(estN.normas_incluidas || 57)}</strong> ativas em confronto, <strong>${esc((estC.total_artigos_indexados || 0).toLocaleString("pt-BR"))}</strong> artigos numerados indexados em fontes primárias oficiais, 0 pendentes).
          </p>
        </div>
        <div class="approval-counters">
          <span class="sem-pill sem-ATENCAO">Corpus 100% (${esc(estC.coletadas_integral || 57)}/${esc(estC.normas_incluidas_total || 57)})</span>
          <span class="sem-pill sem-IMPEDITIVO">Sentinelas ADIN: ${esc(sent.length)}</span>
        </div>
      </div>

      <h4 style="margin:12px 0 6px;">Sentinelas Anti-Ressurreição (Leis Declaradas Inconstitucionais pelo TJSP)</h4>
      <table class="data-table" style="margin-bottom:14px;">
        <thead><tr><th style="width:18%;">Norma / ADIN</th><th style="width:18%;">Status no PLC</th><th>Diagnóstico Documental</th></tr></thead>
        <tbody>
          ${sent.map((s) => `
            <tr>
              <td>
                <strong>${esc(s.id)}</strong> · ${esc(s.norma)}<br/>
                <span style="font-size:0.78rem;color:var(--muted);">${esc(s.adin)} · ${esc(s.julgamento)}</span>
              </td>
              <td>
                <span class="sem-pill ${s.ressurreicao === "RESSURREICAO_LITERAL" ? "sem-IMPEDITIVO" : "sem-ATENCAO"}">
                  ${s.ressurreicao === "RESSURREICAO_LITERAL" ? "Ressurreição Literal (PLC 04)" : "Sem Ressurreição"}
                </span>
              </td>
              <td>
                ${esc(s.diagnostico)}
                ${s.fonte_url ? `<div style="margin-top:4px;"><a href="${esc(s.fonte_url)}" target="_blank" rel="noopener noreferrer">Fonte primária ↗</a></div>` : ""}
              </td>
            </tr>`).join("")}
        </tbody>
      </table>

      <div class="grid-2" style="gap:14px;margin-bottom:14px;">
        <div>
          <h4 style="margin:0 0 6px;">Saneamento de Entradas Errôneas (4 retiradas → substitutas)</h4>
          <table class="data-table">
            <thead><tr><th>Retirada</th><th>Motivo</th><th>Substituta Oficial</th></tr></thead>
            <tbody>
              ${ret.map((r) => `
                <tr>
                  <td><strong>${esc(r.id)}</strong> · ${esc(r.erronea)}</td>
                  <td style="font-size:0.82rem;">${esc(r.motivo)}</td>
                  <td style="font-size:0.82rem;"><strong>${esc(r.substituta)}</strong></td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
        <div>
          <h4 style="margin:0 0 6px;">Pontos Cegos de Declividade (${esc(resD.area_declividade_mapeada_ha || 28622.67)} ha mapeados · lacuna ${esc(resD.lacuna_nao_mapeada_ha || 2137.85)} ha)</h4>
          <table class="data-table">
            <thead><tr><th>Corte Legal</th><th>Classe Agregada (Área)</th><th>Normas</th></tr></thead>
            <tbody>
              ${pc.map((p) => `
                <tr>
                  <td><strong>${esc(p.limite_legal)}</strong></td>
                  <td>${esc(p.classe_agregada)}${p.area_ha ? ` (${esc(p.area_ha.toLocaleString("pt-BR"))} ha)` : ""}</td>
                  <td style="font-size:0.8rem;">${esc((p.normas_aplicaveis || []).join("; "))}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <details>
        <summary style="cursor:pointer;font-weight:600;color:var(--accent);">Ver catálogo das ${esc(ativas.length)} normas ativas com links oficiais primários ▾</summary>
        <div style="margin-top:8px;max-height:320px;overflow:auto;">
          <table class="data-table">
            <thead><tr><th>ID</th><th>Esfera</th><th>Identificação Oficial</th><th>Artigos</th><th>Fonte Primária</th></tr></thead>
            <tbody>
              ${ativas.map((a) => `
                <tr>
                  <td><strong>${esc(a.id)}</strong>${a.sentinel_adin ? ' <span class="sem-pill sem-IMPEDITIVO" style="font-size:0.7rem;padding:1px 6px;">ADIN</span>' : ""}</td>
                  <td>${esc(a.esfera)}</td>
                  <td>${esc(a.identificacao)}</td>
                  <td>${esc(a.total_artigos)}</td>
                  <td>${a.fonte_url ? `<a href="${esc(a.fonte_url)}" target="_blank" rel="noopener noreferrer">Abrir ↗</a>` : "—"}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </details>
    `;
  }

  function renderApprovalSimulation(painel) {
    const box = document.getElementById("approval-sim-container");
    if (!box) return;
    const sim = painel.simulacao_se_votado_assim || {};
    const vc = sim.validacao_cartografica_cim || {};
    const kpl = vc.kmz_pl_vs_r7ar || {};
    const sob = vc.sobreposicoes_zonas_50m_100m || {};
    const impasses = sim.impasses_dia_um_juridicos || [];
    const distritos = sim.estresse_por_distrito || [];
    if (!impasses.length && !distritos.length) {
      box.innerHTML = "";
      return;
    }

    const total50 = Number(sob.zonas_50m_100m_total_ha || 0);
    const foraMancha = Number(sob.zonas_50m_100m_fora_mancha_ibge_ha || 0);
    const pctFora = total50 > 0 ? ((foraMancha / total50) * 100).toFixed(1) : "0.0";

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0;">Cenário Validado no CIM (EPSG:31983): O Que Acontece se a Lei For Votada Hoje Assim</h3>
          <p style="margin:4px 0 0;font-size:0.82rem;color:var(--muted);">
            Confronto independente entre o KMZ oficial protocolado na Câmara (Zoneamentos_PL_2026.kmz), base IBGE/OSM e textos dos PLCs 03 e 04 + ${ALL_EMENDA_IDS.length || 13} Emendas (01–08/PLC 03 e 01–05/PLC 04).
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="btn btn-primary" href="${esc((sim.links_mapas_cim && sim.links_mapas_cim.simulador_3d) || "simulador_3d_sao_roque.html")}" target="_blank" rel="noopener noreferrer">Abrir Simulador 3D Animado ↗</a>
          <a class="btn" href="${esc((sim.links_mapas_cim && sim.links_mapas_cim.storymap_geolibre) || "storymap_cim_sao_roque.html")}" target="_blank" rel="noopener noreferrer">Abrir Story Map + Cortina ↗</a>
        </div>
      </div>

      <div class="kpi-grid" style="margin-bottom:14px;">
        <div class="kpi-card">
          <div class="kpi-label">KMZ Protocolado × Estudos</div>
          <div class="kpi-val">${esc(kpl.intersecao_pct ?? 100)}%</div>
          <div class="kpi-sub">${esc((kpl.area_a_ha || 0).toLocaleString("pt-BR"))} ha · dif. ${esc(kpl.diferenca_simetrica_ha ?? 0)} ha</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Zonas 50m–100m fora da Mancha IBGE</div>
          <div class="kpi-val">${esc(pctFora)}%</div>
          <div class="kpi-sub">${esc(foraMancha.toLocaleString("pt-BR"))} ha de ${esc(total50.toLocaleString("pt-BR"))} ha fora da área urbanizada</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Zonas 50m–100m s/ APP &amp; Risco</div>
          <div class="kpi-val">${esc(Number(sob.zonas_50m_100m_sobre_app30m_osm_ha || 0).toFixed(1))} / ${esc(Number(sob.zonas_50m_100m_sobre_risco_carta13_ha || 0).toFixed(1))} ha</div>
          <div class="kpi-sub">Sobreposição em APP 30m (OSM) / Risco Carta XIII</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Impasses Jurídicos no Dia 1</div>
          <div class="kpi-val">${impasses.length} travas</div>
          <div class="kpi-sub">Alvarás, cartórios e risco de ADI no TJSP</div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin:12px 0 8px;">
        <h4 style="margin:0;">Impasses Práticos Imediatos Pós-Sanção (Dia 1) — ${impasses.length} travas identificadas</h4>
        <select id="sim-flt-cat">
          <option value="ALL">Todas as Categorias (${impasses.length})</option>
          ${[...new Set(impasses.map((im) => im.categoria).filter(Boolean))]
            .map((cat) => `<option value="${esc(cat)}">${esc(cat)}</option>`)
            .join("")}
        </select>
      </div>
      <table class="data-table" style="margin-bottom:16px;">
        <thead><tr><th style="width:17%;">Categoria &amp; Esferas</th><th style="width:22%;">Dispositivo</th><th style="width:35%;">O que trava na prática</th><th style="width:26%;">Consequência Imediata</th></tr></thead>
        <tbody id="sim-impasses-tbody">
          ${impasses
            .map((im) => {
              const totEm = ALL_EMENDA_IDS.length || 13;
              const cond = im.condicao_emenda || "SEMPRE";
              let condBadge = `<span class="badge b-CRITICO">ATIVO (${activeEmendas.size}/${totEm})</span>`;
              let rowStyle = "";
              if (cond.startsWith("COM_EMENDA:")) {
                const raw = cond.slice("COM_EMENDA:".length).trim();
                const isAnd = raw.includes("&");
                const reqs = raw.split(isAnd ? "&" : "|").map((s) => s.trim()).filter(Boolean);
                const isOn = isAnd ? reqs.every((r) => activeEmendas.has(r)) : reqs.some((r) => activeEmendas.has(r));
                condBadge = isOn
                  ? `<span class="badge b-CRITICO">ATIVADO POR EMENDA (${esc(reqs.join(isAnd ? " + " : "/"))})</span>`
                  : `<span class="badge b-OK">INATIVO SEM A COMBINAÇÃO</span>`;
                if (!isOn) rowStyle = "opacity:0.45;";
              } else if (cond.includes("PLC03-E07") && !activeEmendas.has("PLC03-E07") && !activeEmendas.has("PLC04-E04")) {
                condBadge = `<span class="badge b-OK">NÃO ATIVADO (SP-274 OFF)</span>`;
                rowStyle = "opacity:0.45;";
              } else if (im.id === "DIA1-17" && activeEmendas.has("PLC03-E08")) {
                condBadge = `<span class="badge b-ALTO">MITIGADO EM OODC POR PLC03-E08</span>`;
              } else if (im.id === "DIA1-09" && activeEmendas.has("PLC03-E01")) {
                condBadge = `<span class="badge b-ALTO">MITIGADO PARCIAL POR PLC03-E01</span>`;
              }
              return `
            <tr data-cat="${esc(im.categoria || "")}" style="${rowStyle}">
              <td>
                <div class="badge b-ALTO" style="margin-bottom:4px;">${esc(im.id)} · ${esc(im.categoria || "")}</div>
                <div style="margin-bottom:4px;">${condBadge}</div>
                <div style="font-size:0.75rem;color:var(--muted);">${esc(im.esferas || "")}</div>
              </td>
              <td><strong>${esc(im.dispositivo)}</strong></td>
              <td>${esc(im.o_que_acontece_na_pratica)}</td>
              <td style="color:#fecaca;">${esc(im.consequencia)}</td>
            </tr>`;
            })
            .join("")}
        </tbody>
      </table>

      <h4 style="margin:12px 0 8px;">Estresse Territorial por Distrito (188 Setores IBGE 2022 × Rede Viária OSM até Santa Casa)</h4>
      <p style="margin:0 0 8px;font-size:0.8rem;color:var(--muted);">
        Nota: a malha setorial oficial IBGE usada na validação espacial traz geometria dos 188 setores sem atributo tabular de população/domicílios por setor; exibimos os indicadores espaciais verificados.
      </p>
      <table class="data-table">
        <thead>
          <tr>
            <th>Distrito</th><th>Setores IBGE</th><th>Área Total (ha)</th><th>Conv. Rural→Urbano</th><th>Avanço s/ PDA</th>
            <th>Zonas 50m–100m</th><th>APP / AHS Hídrico</th><th>Conv. em Risco (C. XIII)</th><th>Dist. Viária Santa Casa</th>
          </tr>
        </thead>
        <tbody>
          ${distritos
            .map(
              (d) => `
            <tr>
              <td><strong>${esc(d.distrito)}</strong></td>
              <td>${esc(d.setores ?? "—")}</td>
              <td>${esc(Number(d.area_total_ha || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))} ha</td>
              <td>${esc(Number(d.conversao_rural_urbano_ha).toFixed(2))} ha</td>
              <td>${esc(Number(d.expansao_sobre_pda_ha).toFixed(2))} ha</td>
              <td>${esc(Number(d.zonas_50_100m_ha).toFixed(2))} ha</td>
              <td>${esc(Number(d.hidrico_app_ahs_ha).toFixed(2))} ha</td>
              <td>${esc(Number(d.conversao_em_risco_carta13_ha).toFixed(2))} ha</td>
              <td>${esc(Number(d.dist_rede_principal_santa_casa_km).toFixed(2))} km</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;

    const fltCat = document.getElementById("sim-flt-cat");
    if (fltCat) {
      fltCat.addEventListener("change", () => {
        const val = fltCat.value;
        document.querySelectorAll("#sim-impasses-tbody tr").forEach((tr) => {
          tr.style.display = val === "ALL" || tr.dataset.cat === val ? "" : "none";
        });
      });
    }
  }

  document.getElementById("approval-flt-sem").addEventListener("change", renderApprovalPanel);
  document.getElementById("approval-flt-search").addEventListener("input", renderApprovalPanel);
  document.getElementById("sources-modal-close").addEventListener("click", closeAxisSourcesModal);
  document.getElementById("sources-modal-search").addEventListener("input", renderModalSourcesList);
  document.getElementById("sources-modal").addEventListener("click", (ev) => {
    if (ev.target.id === "sources-modal") closeAxisSourcesModal();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !document.getElementById("sources-modal").hidden) {
      closeAxisSourcesModal();
    }
  });
  document.getElementById("btn-export-approval-md").addEventListener("click", () => {
    const painel = DATA.painel_aprovacao || {};
    const cab = painel.cabecalho || {};
    const eixos = painel.eixos || [];
    if (!eixos.length) return;
    const lines = [
      `# ${cab.titulo || "Painel de Condições de Aprovação por Eixo"}`,
      "",
      `> ${cab.subtitulo || ""}`,
      `> Portal Oficial: ${cab.portal_oficial_url || ""}`,
      "",
      `**Conclusão:** ${cab.veredito_geral || ""}`,
      "",
      "| Eixo | O que vimos | Semáforo e Motivos | Fontes |",
      "|---|---|---|---|",
      ...eixos.map((ex) => {
        const vimos = (ex.o_que_vimos || []).join(" / ").replace(/\|/g, "/");
        const mot = `**${ex.semaforo} (${ex.semaforo_rotulo})** — ${ex.motivo_classificacao}`.replace(/\|/g, "/");
        const fts = (ex.fontes || []).map((f) => `[${f.titulo} (${f.pagina_ref})](${f.url})`).join("; ").replace(/\|/g, "/");
        return `| **${ex.titulo}** | ${vimos} | ${mot} | ${fts} |`;
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "PAINEL_CONDICOES_APROVACAO_8_EIXOS.md";
    a.click();
  });

  // TAB 10: CADEIAS COMBINADAS & ARTIGO A ARTIGO INTERLIGADO + STREET VIEW
  let currentChainArticle = null;
  let activeNormFilter = "";

  const SPHERE_LABELS = {
    MUNICIPAL: "Municipal",
    ESTADUAL: "Estadual",
    FEDERAL: "Federal",
    JURISPRUDENCIA: "Tribunais",
  };

  function setActiveNormFilter(code, label) {
    activeNormFilter = code || "";
    const wrap = document.getElementById("chains-active-norm-wrap");
    const badge = document.getElementById("chains-active-norm-badge");
    if (wrap && badge) {
      if (activeNormFilter) {
        badge.textContent = `Norma ativa: ${label || activeNormFilter}`;
        wrap.hidden = false;
        wrap.style.display = "inline-flex";
      } else {
        wrap.hidden = true;
        wrap.style.display = "none";
      }
    }
  }

  function getGmapsKey() {
    const inp = document.getElementById("gmaps-embed-key");
    return (inp && inp.value.trim()) || sessionStorage.getItem("sr_pd_gmaps_embed_key") || "";
  }

  function renderStreetViewEmbed(container, config) {
    if (!container) return;
    if (!config.apiKey || !config.location) {
      container.innerHTML = "";
      return;
    }
    const params = new URLSearchParams({
      key: config.apiKey,
      solution_id: "gmp_git_agentskills_v1",
      location: config.location,
      heading: String(config.heading || 0),
      pitch: String(config.pitch || 0),
      fov: String(config.fov || 90),
    });
    const iframe = document.createElement("iframe");
    iframe.loading = "lazy";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.title = "Google Street View — São Roque/SP";
    iframe.src = `https://www.google.com/maps/embed/v1/streetview?${params.toString()}`;
    container.innerHTML = "";
    container.appendChild(iframe);
  }

  function getFilteredChainArticles() {
    const data = DATA.cadeias_e_artigos || {};
    const arts = data.artigos_interligados || [];
    const lei = document.getElementById("chains-flt-lei").value;
    const cad = document.getElementById("chains-flt-cad").value;
    const esfera = (document.getElementById("chains-flt-esfera") || {}).value || "ALL";
    const onlySv = document.getElementById("chains-flt-sv").checked;
    const onlyChanged = document.getElementById("chains-flt-changed").checked;
    const q = document.getElementById("chains-flt-search").value.trim().toLowerCase();

    return arts.filter((a) => {
      if (lei !== "ALL" && a.lei !== lei) return false;
      if (cad === "ANY_CHAIN" && (!a.cadeias_ids || a.cadeias_ids.length === 0)) return false;
      if (cad !== "ALL" && cad !== "ANY_CHAIN" && !(a.cadeias_ids || []).includes(cad)) return false;
      if (esfera !== "ALL" && !(a.esferas_impactadas || []).includes(esfera)) return false;
      if (activeNormFilter && !(a.normas_multiesfera || []).some((n) => n.codigo === activeNormFilter)) return false;
      if (onlySv && !a.tem_localizacao_real) return false;
      if (onlyChanged && a.operacao === "MANTIDO_SEM_ALTERACAO") return false;
      if (q) {
        const normsStr = (a.normas_multiesfera || []).map((n) => `${n.codigo} ${n.esfera} ${n.norma} ${n.motivo}`).join(" ");
        const hay = `${a.lei} art. ${a.artigo} ${a.artigo} ${a.hierarquia} ${a.impacto_na_cidade} ${a.local_referencia} ${(a.cadeias_ids || []).join(" ")} ${(a.zonas_citadas || []).map((z) => z.sigla).join(" ")} ${(a.anexos_citados || []).join(" ")} ${normsStr} ${a.texto_consolidado}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function openArticleInChains(lei, artigo, resetFilters = true) {
    if (resetFilters) {
      document.getElementById("chains-flt-lei").value = "ALL";
      document.getElementById("chains-flt-cad").value = "ALL";
      if (document.getElementById("chains-flt-esfera")) {
        document.getElementById("chains-flt-esfera").value = "ALL";
      }
      setActiveNormFilter("", "");
      document.getElementById("chains-flt-sv").checked = false;
      document.getElementById("chains-flt-changed").checked = false;
      document.getElementById("chains-flt-search").value = "";
    }
    switchTab("chains");
    renderChainArticlesList();
    selectChainArticle(lei, artigo);
    const explorer = document.getElementById("chains-explorer-anchor");
    if (explorer && explorer.scrollIntoView) {
      explorer.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderMultisphereMatrix() {
    const ce = DATA.cadeias_e_artigos || {};
    const matriz = ce.matriz_multiesfera || [];
    const selEl = document.getElementById("chains-flt-sphere-matrix");
    const box = document.getElementById("chains-multisphere-matrix");
    if (!box) return;
    const sphereFlt = selEl ? selEl.value : "ALL";
    const items = matriz.filter((m) => sphereFlt === "ALL" || m.esfera === sphereFlt);

    box.innerHTML = items
      .map(
        (m) => `
      <div class="norm-card">
        <div class="norm-card-top">
          <span class="sphere-pill sphere-${esc(m.esfera)}">${esc(SPHERE_LABELS[m.esfera] || m.esfera)}</span>
          <span style="font-size:0.77rem;color:var(--muted);">${esc(m.qtd_artigos_afetados)} artigo(s) · ${esc((m.cadeias_relacionadas || []).join(", "))}</span>
        </div>
        <div style="font-weight:700;font-size:0.89rem;color:#f8fafc;">${esc(m.norma)}</div>
        <div style="font-size:0.79rem;color:var(--muted);line-height:1.42;">${esc(m.papel_confluencia)}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;padding-top:4px;">
          <span style="font-size:0.74rem;color:var(--muted);">${esc(m.orgao_origem)}</span>
          <button class="btn js-filter-by-norm" data-code="${esc(m.codigo)}" data-norm="${esc(m.norma)}" style="padding:3px 8px;font-size:0.76rem;">Filtrar ${esc(m.qtd_artigos_afetados)} artigos</button>
        </div>
      </div>`
      )
      .join("");

    box.querySelectorAll(".js-filter-by-norm").forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveNormFilter(btn.dataset.code, btn.dataset.norm);
        document.getElementById("chains-flt-lei").value = "ALL";
        document.getElementById("chains-flt-cad").value = "ALL";
        if (document.getElementById("chains-flt-esfera")) {
          document.getElementById("chains-flt-esfera").value = "ALL";
        }
        document.getElementById("chains-flt-sv").checked = false;
        document.getElementById("chains-flt-changed").checked = false;
        document.getElementById("chains-flt-search").value = "";
        renderChainArticlesList();
        const filtered = getFilteredChainArticles();
        if (filtered.length > 0) selectChainArticle(filtered[0].lei, filtered[0].artigo);
        const explorer = document.getElementById("chains-explorer-anchor");
        if (explorer && explorer.scrollIntoView) explorer.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function renderChainsCards() {
    const ce = DATA.cadeias_e_artigos || {};
    const rg = ce.resumo_grafo || {};
    const cads = ce.cadeias_combinadas || [];

    const kpis = [
      { label: "Cadeias Combinadas", val: rg.total_cadeias || 0, sub: "Artigos acoplados atuando juntos" },
      { label: "Confluência Multiesfera", val: `${rg.total_normas_multiesfera || 0} normas`, sub: `${rg.artigos_com_confluencia_multiesfera || 0} artigos em 4 esferas (Mun/Est/Fed/Jud)` },
      { label: "Arestas de Interação", val: rg.total_arestas_acoplamento || 0, sub: `${rg.conceitos_cascata || 0} conceitos Art.4º · ${rg.remissoes_diretas || 0} remissões` },
      { label: "Zonas / Anexos Ligados", val: `${rg.zonas_citadas || 0} / ${rg.anexos_citados || 0}`, sub: `${rg.zonas_orfas || 0} menções a zonas órfãs pós-merge` },
      { label: "Pontos no Street View", val: rg.territoriais_street_view || 0, sub: "Vias e zonas ancoradas no CIM/OSM" },
    ];
    document.getElementById("chains-kpi-grid").innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-val">${esc(k.val)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
      </div>`
      )
      .join("");

    document.getElementById("chains-cards-grid").innerHTML = cads
      .map((cad) => {
        const pecasHtml = (cad.pecas || [])
          .map(
            (p) => `
          <button class="piece-chip js-chain-piece" data-lei="${esc(p.lei)}" data-art="${esc(p.artigo)}" title="${esc(p.papel)}">
            ${esc(p.lei)} Art. ${esc(p.artigo)} · ${esc(p.papel)}
          </button>`
          )
          .join("");
        const anexosHtml = (cad.anexos_e_emendas || [])
          .map((x) => `<span class="badge b-OP">${esc(x)}</span>`)
          .join(" ");
        const conflHtml = (cad.confluencia_multiesfera || [])
          .map(
            (cm) => `
          <button class="sphere-pill sphere-${esc(cm.esfera)} js-chain-norm" data-code="${esc(cm.codigo)}" data-norm="${esc(cm.norma)}" style="cursor:pointer;" title="${esc(cm.papel_confluencia)}">
            ${esc(SPHERE_LABELS[cm.esfera] || cm.esfera)}: ${esc(cm.norma)}
          </button>`
          )
          .join(" ");
        const svHtml = (cad.pontos_street_view || [])
          .map(
            (pt) => `
          <div class="chain-sv-row">
            <span><strong>${esc(pt.nome)}:</strong> ${esc(pt.papel_na_cadeia)}</span>
            <a class="btn" style="padding:4px 9px;font-size:0.78rem;" href="${esc(pt.street_view_url)}" target="_blank" rel="noopener noreferrer">Abrir Street View ↗</a>
          </div>`
          )
          .join("");

        return `
        <article class="chain-card">
          <div class="chain-card-head">
            <h4 class="chain-card-title"><span class="sem-pill sem-${esc(cad.semaforo)}">${esc(cad.id)} · ${esc(cad.semaforo)}</span> ${esc(cad.titulo)}</h4>
            <button class="btn js-filter-by-cad" data-cad="${esc(cad.id)}" style="white-space:nowrap;font-size:0.77rem;">Filtrar peças</button>
          </div>
          <div style="font-size:0.84rem;line-height:1.48;color:var(--text);">
            <strong>Como as peças se combinam:</strong> ${esc(cad.resumo_mecanismo)}
          </div>
          <div class="chain-pieces-wrap">${pecasHtml}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">${anexosHtml}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <span style="font-size:0.77rem;font-weight:700;color:#cbd5e1;">Confluência multiesfera:</span>
            ${conflHtml}
          </div>
          <div style="font-size:0.84rem;line-height:1.48;background:rgba(15,23,42,0.55);border:1px solid var(--border);border-radius:8px;padding:9px 11px;">
            <strong style="color:#fca5a5;">Efeito real na cidade:</strong> ${esc(cad.impacto_combinado)}
          </div>
          <div class="chain-sv-list">${svHtml}</div>
        </article>`;
      })
      .join("");

    document.querySelectorAll(".js-chain-piece").forEach((btn) => {
      btn.addEventListener("click", () => {
        openArticleInChains(btn.dataset.lei, btn.dataset.art, true);
      });
    });
    document.querySelectorAll(".js-filter-by-cad").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cadId = btn.dataset.cad;
        document.getElementById("chains-flt-cad").value = cadId;
        document.getElementById("chains-flt-lei").value = "ALL";
        document.getElementById("chains-flt-sv").checked = false;
        document.getElementById("chains-flt-changed").checked = false;
        document.getElementById("chains-flt-search").value = "";
        renderChainArticlesList();
        const filtered = getFilteredChainArticles();
        if (filtered.length > 0) {
          selectChainArticle(filtered[0].lei, filtered[0].artigo);
        }
        const explorer = document.getElementById("chains-explorer-anchor");
        if (explorer && explorer.scrollIntoView) {
          explorer.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
    document.querySelectorAll(".js-chain-norm").forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveNormFilter(btn.dataset.code, btn.dataset.norm);
        document.getElementById("chains-flt-cad").value = "ALL";
        document.getElementById("chains-flt-lei").value = "ALL";
        if (document.getElementById("chains-flt-esfera")) {
          document.getElementById("chains-flt-esfera").value = "ALL";
        }
        renderChainArticlesList();
        const filtered = getFilteredChainArticles();
        if (filtered.length > 0) selectChainArticle(filtered[0].lei, filtered[0].artigo);
        const explorer = document.getElementById("chains-explorer-anchor");
        if (explorer && explorer.scrollIntoView) explorer.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function renderChainArticlesList() {
    const list = getFilteredChainArticles();
    const ce = DATA.cadeias_e_artigos || {};
    const tot = (ce.artigos_interligados || []).length;
    document.getElementById("chains-flt-count").textContent = `${list.length} de ${tot} artigos`;

    const el = document.getElementById("chains-art-list");
    el.innerHTML = list
      .map((a) => {
        const active = currentChainArticle && currentChainArticle.lei === a.lei && currentChainArticle.artigo === a.artigo ? "active" : "";
        const cadBadges = (a.cadeias_ids || [])
          .map((c) => `<span class="badge b-ALTO">${esc(c)}</span>`)
          .join("");
        const svBadge = a.tem_localizacao_real ? `<span class="badge b-INFO" title="Possui ponto no Street View">SV</span>` : "";
        const couplings = (a.conceitos_cascata || []).length + (a.artigos_citados || []).length + (a.citado_por || []).length + (a.anexos_citados || []).length;
        return `
        <div class="art-item ${active}" data-lei="${esc(a.lei)}" data-art="${esc(a.artigo)}">
          <div class="art-item-top">
            <span class="art-item-title">${esc(a.lei)} · Art. ${esc(a.artigo)}</span>
            <span style="display:flex;gap:4px;flex-wrap:wrap;">
              ${cadBadges}
              ${svBadge}
              <span class="badge b-OP">${couplings} lig.</span>
            </span>
          </div>
          <div class="art-item-snippet">${esc(a.impacto_na_cidade || a.texto_consolidado)}</div>
        </div>`;
      })
      .join("");

    el.querySelectorAll(".art-item").forEach((row) => {
      row.addEventListener("click", () => selectChainArticle(row.dataset.lei, row.dataset.art));
    });
  }

  function selectChainArticle(lei, artigo) {
    const ce = DATA.cadeias_e_artigos || {};
    const a = (ce.artigos_interligados || []).find((x) => x.lei === lei && x.artigo === artigo);
    if (!a) return;
    currentChainArticle = a;

    document.querySelectorAll("#chains-art-list .art-item").forEach((row) => {
      row.classList.toggle("active", row.dataset.lei === lei && row.dataset.art === artigo);
    });

    const cadChips = (a.cadeias_ids || []).length
      ? a.cadeias_ids.map((cid) => `<button class="piece-chip piece-chip-warn js-jump-cad" data-cad="${esc(cid)}">${esc(cid)}</button>`).join(" ")
      : `<span style="color:var(--muted);font-size:0.82rem;">Sem cadeia crítica atribuída diretamente</span>`;

    const refOutChips = (a.artigos_citados || []).length
      ? a.artigos_citados
          .map((r) => `<button class="piece-chip js-jump-art-chain" data-lei="${esc(r.lei)}" data-art="${esc(r.artigo)}">${esc(r.lei)} Art. ${esc(r.artigo)}</button>`)
          .join(" ")
      : `<span style="color:var(--muted);font-size:0.82rem;">Nenhuma remissão direta</span>`;

    const refInChips = (a.citado_por || []).length
      ? a.citado_por
          .map((r) => `<button class="piece-chip js-jump-art-chain" data-lei="${esc(r.lei)}" data-art="${esc(r.artigo)}">${esc(r.lei)} Art. ${esc(r.artigo)}</button>`)
          .join(" ")
      : `<span style="color:var(--muted);font-size:0.82rem;">Não referenciado por outros artigos</span>`;

    const concChips = (a.conceitos_cascata || []).length
      ? a.conceitos_cascata
          .map((c) => `<span class="piece-chip piece-chip-amber" title="${esc(c.status)}">${esc(c.inciso)} ${esc(c.termo)}</span>`)
          .join(" ")
      : `<span style="color:var(--muted);font-size:0.82rem;">Sem dependência detectada do Art. 4º</span>`;

    const zonaChips = (a.zonas_citadas || []).length
      ? a.zonas_citadas
          .map((z) => `<span class="piece-chip ${z.orfa ? "piece-chip-warn" : ""}">${esc(z.sigla)}${z.orfa ? " (ÓRFÃ)" : ""}</span>`)
          .join(" ")
      : `<span style="color:var(--muted);font-size:0.82rem;">Sem sigla de zona no texto</span>`;

    const anexoChips = [
      ...(a.anexos_citados || []).map((x) => `<span class="badge b-INFO">${esc(x)}</span>`),
      ...(a.emendas_relacionadas || []).map((x) => `<span class="badge b-ALTO">Emenda ${esc(x)}</span>`),
      ...(a.revogacoes_relacionadas || []).map((x) => `<span class="badge b-CRITICO">${esc(x)}</span>`),
    ].join(" ") || `<span style="color:var(--muted);font-size:0.82rem;">Sem anexo/emenda/revogação direta</span>`;

    const apiKey = getGmapsKey();
    const svHtml = a.tem_localizacao_real
      ? `
      <div class="sv-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>Ponto Territorial Real (OSM/CIM):</strong> ${esc(a.local_referencia)}<br />
            <span style="font-size:0.78rem;color:var(--muted);">Coordenadas: ${esc(Number(a.lat).toFixed(6))}, ${esc(Number(a.lng).toFixed(6))} · Direção: ${esc(a.heading)}°</span>
          </div>
          <a class="btn btn-primary" href="${esc(a.street_view_url)}" target="_blank" rel="noopener noreferrer">Abrir no Google Street View ↗</a>
        </div>
        <div id="sv-embed-container" class="${apiKey ? "sv-iframe-wrap" : ""}"></div>
        ${
          apiKey
            ? `<div class="sv-tos-note">Painel isolado via Google Maps Embed API (modo <code>streetview</code>, uso gratuito com chave GCP própria, separado dos mapas MapLibre/OSM nos termos da Google Maps Platform).</div>`
            : `<div class="sv-tos-note">O botão azul abre o panorama oficial gratuito via Google Maps URLs (sem necessidade de chave). Caso deseje visualizar embutido aqui no painel, informe opcionalmente sua chave da <strong>Maps Embed API</strong> acima.</div>`
        }
      </div>`
      : `
      <div class="sv-panel">
        <span style="font-size:0.84rem;color:var(--muted);">Dispositivo de caráter normativo/procedimental geral, sem ponto único georreferenciado. Acompanhe os pontos reais nas cadeias combinadas associadas acima.</span>
      </div>`;

    const detail = document.getElementById("chains-art-detail");
    detail.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;border-bottom:1px solid var(--border);padding-bottom:12px;">
        <div>
          <h3 style="margin:0;">${esc(a.lei)} — Art. ${esc(a.artigo)} <span class="badge b-OP">${esc(a.operacao)}</span></h3>
          <div style="font-size:0.82rem;color:var(--muted);margin-top:4px;">${esc(a.hierarquia || "Estrutura geral da lei")}</div>
        </div>
        <button class="btn js-open-diff-from-chain" data-lei="${esc(a.lei)}" data-art="${esc(a.artigo)}">Ver Diff Vigente × PLC (Aba 2)</button>
      </div>

      <div style="margin-top:12px;background:rgba(59,130,246,0.08);border-left:4px solid var(--accent);border-radius:6px;padding:10px 12px;font-size:0.88rem;line-height:1.52;">
        <strong>Impacto Combinado na Cidade:</strong> ${esc(a.impacto_na_cidade)}
      </div>

      <div class="coupling-grid">
        <div class="coupling-box">
          <h4>Cadeias Combinadas</h4>
          <div class="chain-pieces-wrap">${cadChips}</div>
        </div>
        <div class="coupling-box">
          <h4>Este artigo depende de (Cita)</h4>
          <div class="chain-pieces-wrap">${refOutChips}</div>
        </div>
        <div class="coupling-box">
          <h4>Dependem deste artigo (Citado por)</h4>
          <div class="chain-pieces-wrap">${refInChips}</div>
        </div>
        <div class="coupling-box">
          <h4>Glossário em Cascata (Art. 4º LC 40)</h4>
          <div class="chain-pieces-wrap">${concChips}</div>
        </div>
        <div class="coupling-box">
          <h4>Zonas Mencionadas no Texto</h4>
          <div class="chain-pieces-wrap">${zonaChips}</div>
        </div>
        <div class="coupling-box">
          <h4>Anexos, Emendas &amp; Revogações</h4>
          <div class="chain-pieces-wrap">${anexoChips}</div>
        </div>
      </div>

      ${svHtml}

      <div class="multisphere-detail-box">
        <h4 style="margin:0 0 8px;font-size:0.86rem;color:#93c5fd;text-transform:uppercase;letter-spacing:0.03em;">Confluência Multiesfera (Outras Leis, Resoluções e Precedentes Incidentes)</h4>
        ${
          (a.normas_multiesfera || []).length
            ? (a.normas_multiesfera || [])
                .map(
                  (nm) => `
                <div class="norm-hit-row">
                  <span class="sphere-pill sphere-${esc(nm.esfera)}">${esc(SPHERE_LABELS[nm.esfera] || nm.esfera)}</span>
                  <div>
                    <strong>${esc(nm.norma)}</strong>
                    <div style="font-size:0.78rem;color:var(--muted);">${esc(nm.motivo)}</div>
                  </div>
                </div>`
                )
                .join("")
            : `<span style="font-size:0.82rem;color:var(--muted);">Nenhuma colisão ou incidência externa específica mapeada diretamente neste dispositivo.</span>`
        }
      </div>

      <div style="margin-top:14px;">
        ${(() => {
          const rb = resolveConsolidatedBlock(
            a.texto_consolidado,
            a.texto_consolidado_com_emendas || a.texto_consolidado,
            a.versoes_emendas || {},
            a.emendas_ids || [],
            "CENARIO"
          );
          return `<h4 style="margin:0 0 6px;font-size:0.9rem;">Bloco Consolidado (${esc(rb.label)}) ${a.teve_elipse_restaurada ? '<span class="badge b-INFO">[...] expandido</span>' : ""}</h4><div class="text-box">${esc(rb.texto)}</div>`;
        })()}
      </div>
    `;

    if (a.tem_localizacao_real && apiKey) {
      renderStreetViewEmbed(document.getElementById("sv-embed-container"), {
        apiKey,
        location: `${Number(a.lat).toFixed(6)},${Number(a.lng).toFixed(6)}`,
        heading: a.heading || 0,
        pitch: 0,
        fov: 90,
      });
    }

    detail.querySelectorAll(".js-jump-art-chain").forEach((btn) => {
      btn.addEventListener("click", () => selectChainArticle(btn.dataset.lei, btn.dataset.art));
    });
    detail.querySelectorAll(".js-jump-cad").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("chains-flt-cad").value = btn.dataset.cad;
        renderChainArticlesList();
      });
    });
    const diffBtn = detail.querySelector(".js-open-diff-from-chain");
    if (diffBtn) {
      diffBtn.addEventListener("click", () => openDeviceInDiff(diffBtn.dataset.lei, diffBtn.dataset.art));
    }
  }

  function renderChainsOverviewAndList() {
    renderChainsCards();
    renderMultisphereMatrix();
    renderChainArticlesList();
    if (!currentChainArticle) {
      const first = getFilteredChainArticles()[0];
      if (first) selectChainArticle(first.lei, first.artigo);
    }
  }

  const keyInp = document.getElementById("gmaps-embed-key");
  if (keyInp) {
    const savedKey = sessionStorage.getItem("sr_pd_gmaps_embed_key");
    if (savedKey) keyInp.value = savedKey;
    keyInp.addEventListener("change", () => {
      const val = keyInp.value.trim();
      if (val) sessionStorage.setItem("sr_pd_gmaps_embed_key", val);
      else sessionStorage.removeItem("sr_pd_gmaps_embed_key");
      if (currentChainArticle) selectChainArticle(currentChainArticle.lei, currentChainArticle.artigo);
    });
  }
  const clearKeyBtn = document.getElementById("btn-clear-gmaps-key");
  if (clearKeyBtn) {
    clearKeyBtn.addEventListener("click", () => {
      sessionStorage.removeItem("sr_pd_gmaps_embed_key");
      if (keyInp) keyInp.value = "";
      if (currentChainArticle) selectChainArticle(currentChainArticle.lei, currentChainArticle.artigo);
    });
  }
  const toggleSvgBtn = document.getElementById("btn-toggle-chain-svg");
  if (toggleSvgBtn) {
    toggleSvgBtn.addEventListener("click", () => {
      const card = document.getElementById("chains-diagram-card");
      if (card) card.hidden = !card.hidden;
    });
  }
  ["chains-flt-lei", "chains-flt-cad", "chains-flt-esfera"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderChainArticlesList);
  });
  const fltSphereMat = document.getElementById("chains-flt-sphere-matrix");
  if (fltSphereMat) fltSphereMat.addEventListener("change", renderMultisphereMatrix);
  const btnClearNorm = document.getElementById("btn-clear-norm-filter");
  if (btnClearNorm) {
    btnClearNorm.addEventListener("click", () => {
      setActiveNormFilter("", "");
      renderChainArticlesList();
    });
  }
  ["chains-flt-sv", "chains-flt-changed"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderChainArticlesList);
  });
  const chainsSearch = document.getElementById("chains-flt-search");
  if (chainsSearch) chainsSearch.addEventListener("input", renderChainArticlesList);

  const btnExpChainsMd = document.getElementById("btn-export-chains-md");
  if (btnExpChainsMd) {
    btnExpChainsMd.addEventListener("click", () => {
      const ce = DATA.cadeias_e_artigos || {};
      const cads = ce.cadeias_combinadas || [];
      const lines = [
        "# Cadeias Combinadas de Interação Normativa — Plano Diretor de São Roque/SP",
        "",
        ...cads.flatMap((cad) => [
          `## ${cad.id} [${cad.semaforo}] — ${cad.titulo}`,
          "",
          `- **Mecanismo Combinado:** ${cad.resumo_mecanismo}`,
          `- **Peças Acopladas:** ${(cad.pecas || []).map((p) => `${p.lei} Art. ${p.artigo}`).join("; ")}`,
          `- **Confluência Multiesfera:** ${(cad.confluencia_multiesfera || []).map((cm) => `[${cm.esfera}] ${cm.norma}`).join("; ")}`,
          `- **Impacto na Cidade:** ${cad.impacto_combinado}`,
          `- **Street View:** ${(cad.pontos_street_view || []).map((pt) => `[${pt.nome}](${pt.street_view_url})`).join(" | ")}`,
          "",
        ]),
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "CADEIAS_NORMATIVAS_SAO_ROQUE.md";
      a.click();
    });
  }

  const btnExpChainsCsv = document.getElementById("btn-export-chains-csv");
  if (btnExpChainsCsv) {
    btnExpChainsCsv.addEventListener("click", () => {
      const arts = (DATA.cadeias_e_artigos || {}).artigos_interligados || [];
      const csvEsc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = ["lei", "artigo", "operacao", "cadeias", "conceitos_art4", "zonas", "anexos", "esferas", "normas_multiesfera", "impacto_na_cidade", "local_referencia", "street_view_url"];
      const rows = arts.map((a) =>
        [
          a.lei,
          a.artigo,
          a.operacao,
          (a.cadeias_ids || []).join("; "),
          (a.conceitos_cascata || []).map((c) => `${c.inciso} ${c.termo}`).join("; "),
          (a.zonas_citadas || []).map((z) => z.sigla).join("; "),
          (a.anexos_citados || []).join("; "),
          (a.esferas_impactadas || []).join("; "),
          (a.normas_multiesfera || []).map((n) => `[${n.esfera}] ${n.norma}`).join("; "),
          a.impacto_na_cidade,
          a.local_referencia,
          a.street_view_url,
        ]
          .map(csvEsc)
          .join(",")
      );
      const blob = new Blob(["\uFEFF" + [header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "ARTIGO_A_ARTIGO_CONSOLIDADO_IMPACTO_CIDADE.csv";
      a.click();
    });
  }

  renderGlobalScenarioBar();
  renderOverview();
  renderDiffList();
  const firstList = getFilteredDevices();
  if (firstList.length > 0) {
    selectDevice(firstList[0].lei, firstList[0].artigo);
  }
  renderRevocations();
  renderAnnexesAndEmendas();
  renderGraphAndRules();
  renderConcepts();
  renderRisksAndAnnexes();
  renderFormalBrief();
  renderApprovalPanel();
  renderChainsOverviewAndList();

  // Deep-link a partir da versão Mobile Cidadão (?tab=...&lei=...&art=...)
  try {
    const qs = new URLSearchParams(window.location.search);
    const qTab = qs.get("tab");
    const qLei = qs.get("lei");
    const qArt = qs.get("art");
    if (qLei && qArt) {
      if (qTab === "chains") openArticleInChains(qLei, qArt, true);
      else openDeviceInDiff(qLei, qArt);
    } else if (qTab) {
      switchTab(qTab);
    }
  } catch (e) {
    // URLSearchParams seguro
  }
})();
