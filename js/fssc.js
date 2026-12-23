/* Conformidade FSSC 22000 — regras puras (sem DOM nem base de dados). Ficheiro igual na Prodn-Mgt e na Grain-Mgt.
 * Loja 'fssc' (chave uid), registos que nunca se alteram (corrige-se com 'void'), com o campo kind:
 *   doc        — versão de um documento do SGSA: code, title, reqIds, version, owner, approvedOn, reviewMonths, location, status
 *   grade      — avaliação mensal de um requisito: month 'AAAA-MM', reqId, grade C|MI|MA|CR|NA, evidence, action, owner, due
 *   actionDone — acção de uma avaliação concluída: gradeUid, note
 *   close      — fecho do mês pelo supervisor de CQ com PIN (guarda a pontuação e as contagens)
 *   reopen     — reabertura de um mês fechado (PIN e motivo)
 *   complaint  — reclamação de cliente (só Prodn-Mgt): recebida em, cliente, produto, lote, motivo, descrição, segurança alimentar, responsável, prazo
 *   complaintEdit — correcção dos dados de uma reclamação (Chief Miller ou acima; Zhax 18-12-2026): campos novos + motivo; o último manda
 *   complaintUpd — seguimento: correcção (remedy), acção adicional (further), prevenção da repetição (prevention), fecho com verificação
 *   void       — anulação de um registo
 * Classificação (Zhax, 28-10-2026: como na auditoria FSSC, Parte 3 §6.2): Conforme, NC Menor, NC Maior, NC Crítica, N/A.
 * Pontuação (proposta FMIP, a confirmar): C = 1, Menor = 0,7, Maior = 0,3, Crítica = 0; média × 100 dos requisitos aplicáveis.
 * Qualquer Crítica limita o mês a 49 % (estado crítico); qualquer Maior limita a 89 %. N/A exige justificação e não conta.
 * Prodn-Mgt e Grain-Mgt avaliam a sua área; as pontuações ficam separadas (Zhax, 28-10-2026). */
(function (root) {
  'use strict';
  const KINDS = ['doc', 'grade', 'actionDone', 'close', 'reopen', 'complaint', 'complaintUpd', 'complaintEdit', 'void', 'training', 'trainingAtt', 'oaLogin', 'oaLogout', 'cleanCount'];   /* 23-12-2026: contagem dos materiais de limpeza (separador Consumíveis) */   // v2.21.0: login/logout do dia (Acções em aberto)
  // Motivos de reclamação (lista FMIP para farinha de milho; 'other' com descrição)
  const COMPLAINT_REASONS = ['foreign', 'infestation', 'quality', 'moisture', 'mixed', 'weight', 'packaging', 'labelling', 'allergen', 'taste', 'other'];
  // Cliente interno (Grain-Mgt: FMO moagem, FRA fábrica de rações) ou externo (outras moagens) — Zhax, 28-10-2026
  const CUSTOMER_TYPES = ['internal', 'external'];
  const GRADES = ['C', 'MI', 'MA', 'CR', 'NA'];
  const POINTS = { C: 1, MI: 0.7, MA: 0.3, CR: 0 };
  const CAP = { CR: 49, MA: 89 };
  const BANDS = [[90, 'good'], [75, 'fair'], [0, 'poor']];
  const DOC_STATUS = ['approved', 'draft', 'withdrawn'];
  const CLOSE_BY_DAY = 10;   // o mês tem de estar fechado até ao dia 10 do mês seguinte (proposta FMIP)
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/, MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
  const txt = v => String(v === null || v === undefined ? '' : v).trim();
  const byTime = (a, b) => (a.t || 0) - (b.t || 0) || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0);

  const monthOf = d => String(d).slice(0, 7);
  function addMonths(m, n) { const y = +m.slice(0, 4), mo = +m.slice(5, 7) - 1 + n; const d = new Date(Date.UTC(y, mo, 1)); return d.toISOString().slice(0, 7); }
  function addMonthsDay(d, n) {   // data + n meses (dia limitado ao fim do mês)
    const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n, day = +d.slice(8, 10);
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day, last))).toISOString().slice(0, 10);
  }

  function effective(entries) {
    const voided = new Set((entries || []).filter(e => e && e.kind === 'void').map(e => e.voids));
    return (entries || []).filter(e => e && e.kind !== 'void' && !voided.has(e.uid)).sort(byTime);
  }
  const applicable = (reqs, area) => (reqs || []).filter(r => r.area === 'both' || r.area === area);

  // ---------- validação ----------
  function validateGrade(o, req) {
    const e = [];
    if (!req) e.push('reqId');
    if (!MONTH_RE.test(o.month || '')) e.push('month');
    if (GRADES.indexOf(o.grade) < 0) e.push('grade');
    if ((o.grade === 'NA' || o.grade === 'MI' || o.grade === 'MA' || o.grade === 'CR') && !txt(o.evidence)) e.push('evidence');
    if (o.grade === 'MI' || o.grade === 'MA' || o.grade === 'CR') {
      if (!txt(o.action)) e.push('action');
      if (!txt(o.owner)) e.push('owner');
      if (!DAY_RE.test(o.due || '')) e.push('due');
    }
    if (!txt(o.by)) e.push('by');
    return e;
  }
  function validateDoc(o, reqs) {
    const e = [];
    if (!txt(o.code)) e.push('code');
    if (!txt(o.title)) e.push('title');
    const ids = (reqs || []).map(r => r.id);
    if (!Array.isArray(o.reqIds) || !o.reqIds.length || o.reqIds.some(x => ids.indexOf(x) < 0)) e.push('reqIds');
    if (DOC_STATUS.indexOf(o.status) < 0) e.push('status');
    if (o.status === 'approved') {
      if (!txt(o.version)) e.push('version');
      if (!DAY_RE.test(o.approvedOn || '')) e.push('approvedOn');
      const m = Number(o.reviewMonths);
      if (!Number.isInteger(m) || m < 1 || m > 60) e.push('reviewMonths');
    }
    if (!txt(o.owner)) e.push('owner');
    if (!txt(o.by)) e.push('by');
    return e;
  }

  // ---------- documentos ----------
  // Versão em vigor de cada documento (último registo por código) e o seu estado em 'today'
  function docs(entries, today) {
    const last = {};
    effective(entries).filter(e => e.kind === 'doc').forEach(d => { last[txt(d.code).toUpperCase()] = d; });
    return Object.keys(last).sort().map(k => {
      const d = last[k];
      const next = d.status === 'approved' && DAY_RE.test(d.approvedOn || '') && d.reviewMonths ? addMonthsDay(d.approvedOn, Number(d.reviewMonths)) : null;
      const state = d.status !== 'approved' ? d.status : (next && today > next ? 'overdue' : 'ok');
      return { doc: d, code: k, nextReview: next, state };
    });
  }
  // Cobertura documental dos requisitos aplicáveis que exigem informação documentada
  function docCoverage(reqs, area, entries, today) {
    const D = docs(entries, today).filter(x => x.state !== 'withdrawn');
    const rows = applicable(reqs, area).filter(r => r.doc).map(r => {
      const mine = D.filter(x => (x.doc.reqIds || []).indexOf(r.id) >= 0);
      const state = mine.some(x => x.state === 'ok') ? 'ok' : mine.some(x => x.state === 'overdue') ? 'overdue' : mine.some(x => x.state === 'draft') ? 'draft' : 'missing';
      return { req: r, docs: mine, state };
    });
    const ok = rows.filter(x => x.state === 'ok').length;
    return { rows, ok, total: rows.length, pct: rows.length ? Math.round(ok / rows.length * 1000) / 10 : null };
  }

  // ---------- avaliação mensal ----------
  // Última avaliação de cada requisito no mês
  function grades(entries, month) {
    const g = {};
    effective(entries).filter(e => e.kind === 'grade' && e.month === month).forEach(e => { g[e.reqId] = e; });
    return g;
  }
  const bandOf = s => s === null ? null : BANDS.find(b => s >= b[0])[1];
  function score(reqs, area, G) {
    const A = applicable(reqs, area);
    const counts = { C: 0, MI: 0, MA: 0, CR: 0, NA: 0, open: 0 };
    let pts = 0, n = 0;
    const bySec = {};
    A.forEach(r => {
      const g = G[r.id];
      const S = bySec[r.sec] || (bySec[r.sec] = { pts: 0, n: 0, graded: 0, total: 0 });
      S.total++;
      if (!g) { counts.open++; return; }
      counts[g.grade]++; S.graded++;
      if (g.grade === 'NA') return;
      pts += POINTS[g.grade]; n++; S.pts += POINTS[g.grade]; S.n++;
    });
    let raw = n ? Math.round(pts / n * 1000) / 10 : null, s = raw;
    if (s !== null && counts.CR) s = Math.min(s, CAP.CR);
    else if (s !== null && counts.MA) s = Math.min(s, CAP.MA);
    Object.keys(bySec).forEach(k => { const S = bySec[k]; S.score = S.n ? Math.round(S.pts / S.n * 1000) / 10 : null; });
    return { score: s, raw, band: counts.CR ? 'critical' : bandOf(s), counts, applicable: A.length, graded: A.length - counts.open, complete: counts.open === 0, bySec };
  }
  // Mês fechado? (último fecho depois da última reabertura)
  function monthState(entries, month) {
    const E = effective(entries).filter(e => e.month === month && (e.kind === 'close' || e.kind === 'reopen'));
    const last = E[E.length - 1] || null;
    return { closed: !!(last && last.kind === 'close'), close: last && last.kind === 'close' ? last : null, history: E };
  }
  // Acções das avaliações Menor/Maior/Crítica (de todos os meses): aberta, concluída, em atraso
  function actions(entries, today) {
    const E = effective(entries);
    const done = {};
    E.filter(e => e.kind === 'actionDone').forEach(e => { done[e.gradeUid] = e; });
    const latest = {};
    E.filter(e => e.kind === 'grade').forEach(e => { latest[e.month + '|' + e.reqId] = e; });
    return Object.keys(latest).map(k => latest[k]).filter(g => g.grade === 'MI' || g.grade === 'MA' || g.grade === 'CR').map(g => {
      const d = done[g.uid] || null;
      return { grade: g, done: d, overdue: !d && DAY_RE.test(g.due || '') && today > g.due, daysLate: !d && today > g.due ? Math.round((Date.parse(today) - Date.parse(g.due)) / 86400000) : 0 };
    }).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.grade.due < b.grade.due ? -1 : 1));
  }
  // ---------- reclamações de clientes ----------
  // ID legível e único entre telemóveis: RC-AAMMDD-XXXX (data de recepção + início do uid)
  const complaintId = c => 'RC-' + String(c.received || '').replace(/-/g, '').slice(2) + '-' + String(c.uid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase();
  // Zhax 22-12-2026: uma reclamação pode ter vários motivos. `reasons` = lista; `reason` = o primeiro (registos antigos e relatórios)
  const reasonsOf = c => { const r = c && Array.isArray(c.reasons) && c.reasons.length ? c.reasons : c && c.reason ? [c.reason] : []; return r.filter((x, i) => r.indexOf(x) === i); };
  function validateComplaint(o) {
    const e = [];
    if (!DAY_RE.test(o.received || '')) e.push('received');
    if (!txt(o.customer)) e.push('customer');
    if (o.customerType !== undefined && o.customerType !== null && CUSTOMER_TYPES.indexOf(o.customerType) < 0) e.push('customerType');
    if (!txt(o.product)) e.push('product');
    if (!txt(o.lot)) e.push('lot');
    const rs = reasonsOf(o);
    if (!rs.length || rs.some(r => COMPLAINT_REASONS.indexOf(r) < 0)) e.push('reason');
    if (!txt(o.description)) e.push('description');
    if (!txt(o.owner)) e.push('owner');
    if (!DAY_RE.test(o.due || '') || (DAY_RE.test(o.received || '') && o.due < o.received)) e.push('due');
    if (!txt(o.by)) e.push('by');
    return e;
  }
  // Zhax 18-12-2026: correcção dos dados de uma reclamação já gravada (Chief Miller ou acima, com motivo)
  const EDIT_FIELDS = ['received', 'customer', 'customerType', 'customerId', 'ref', 'product', 'lot', 'reason', 'reasons', 'description', 'foodSafety', 'owner', 'due'];
  function validateComplaintEdit(o, c) {
    const e = c ? validateComplaint(Object.assign({}, c, o, { by: o.by })) : ['complaint'];
    if (!txt(o.editReason)) e.push('editReason');
    return e;
  }
  // Seguimento: pelo menos um campo; fechar exige correcção e prevenção (já registadas ou neste registo) e a verificação da eficácia
  function validateComplaintUpd(o, c) {
    const e = [];
    if (!c) e.push('complaint');
    const has = k => !!(txt(o[k]) || (c && txt(c[k])));
    if (!txt(o.remedy) && !txt(o.further) && !txt(o.prevention) && o.status !== 'closed') e.push('remedy');
    if (o.status === 'closed') {
      if (!has('remedy')) e.push('remedy');
      if (!has('prevention')) e.push('prevention');
      if (!txt(o.verification)) e.push('verification');
    }
    if (!txt(o.by)) e.push('by');
    return e;
  }
  // Estado de cada reclamação: campos de seguimento = o último texto registado de cada um; fechada pelo último 'closed'
  function complaints(entries, today) {
    const E = effective(entries);
    const ups = E.filter(e => e.kind === 'complaintUpd'), eds = E.filter(e => e.kind === 'complaintEdit').sort((a, b) => (a.t || 0) - (b.t || 0));
    return E.filter(e => e.kind === 'complaint').map(c0 => {
      const edits = eds.filter(x => x.complaintUid === c0.uid), c = Object.assign({}, c0);
      edits.forEach(x => { EDIT_FIELDS.forEach(k => { if (x[k] !== undefined) c[k] = x[k]; }); if (x.reason !== undefined && x.reasons === undefined) c.reasons = [x.reason]; });
      c.reasons = reasonsOf(c); c.reason = c.reasons[0] || c.reason || null;
      const s = { remedy: '', further: '', prevention: '', status: 'open', verification: '', closedOn: null, closedBy: null };
      const mine = ups.filter(u => u.complaintUid === c.uid);
      mine.forEach(u => {
        ['remedy', 'further', 'prevention'].forEach(k => { if (txt(u[k])) s[k] = txt(u[k]); });
        if (u.status === 'closed') { s.status = 'closed'; s.verification = txt(u.verification); s.closedOn = u.date || null; s.closedBy = u.by; }
        else if (u.status === 'open') s.status = 'open';
      });
      const open = s.status !== 'closed';
      return Object.assign({ complaint: c, id: complaintId(c0), uid: c.uid, updates: mine, edits, open, overdue: open && DAY_RE.test(c.due || '') && today > c.due,
        daysOpen: DAY_RE.test(c.received || '') ? Math.round((Date.parse(open ? today : (s.closedOn || today)) - Date.parse(c.received)) / 86400000) : null }, s);
    }).sort((a, b) => (a.open === b.open ? 0 : a.open ? -1 : 1) || (a.complaint.received < b.complaint.received ? 1 : -1));
  }

  // Avisos: mês anterior por fechar depois do dia 10; acções em atraso; documentos com revisão em atraso; Crítica no último mês fechado
  function warnings(entries, reqs, area, today) {
    const w = [];
    const prev = addMonths(monthOf(today), -1);
    if (+today.slice(8, 10) > CLOSE_BY_DAY && !monthState(entries, prev).closed) w.push({ type: 'month_open', month: prev, level: 'warn' });
    actions(entries, today).filter(a => a.overdue).forEach(a => w.push({ type: 'action_overdue', level: a.grade.grade === 'CR' || a.grade.grade === 'MA' ? 'bad' : 'warn',
      reqId: a.grade.reqId, month: a.grade.month, grade: a.grade.grade, due: a.grade.due, daysLate: a.daysLate, owner: a.grade.owner }));
    docs(entries, today).filter(d => d.state === 'overdue').forEach(d => w.push({ type: 'doc_review', level: 'warn', code: d.code, title: d.doc.title, nextReview: d.nextReview }));
    const S = monthState(entries, prev);
    if (S.closed && S.close.counts && S.close.counts.CR) w.push({ type: 'month_critical', level: 'bad', month: prev, n: S.close.counts.CR });
    complaints(entries, today).filter(c => c.open && (c.overdue || c.complaint.foodSafety)).forEach(c => w.push({ type: c.complaint.foodSafety ? 'complaint_fs' : 'complaint_overdue',
      level: c.complaint.foodSafety || c.overdue ? 'bad' : 'warn', id: c.id, customer: c.complaint.customer, customerType: c.complaint.customerType || null, due: c.complaint.due, overdue: c.overdue }));
    cleanStock(entries).filter(x => x.low).forEach(x => w.push({ type: 'clean_low', level: x.pct <= 50 ? 'bad' : 'warn', name: x.name, pct: x.pct }));
    trainings(entries, today).filter(x => x.state === 'overdue').forEach(x => w.push({ type: 'training_overdue', level: 'warn', topic: x.training.topic, date: x.training.date }));
    return w;
  }

  // ---------- formação (Zhax, 14-11-2026: «Learning Skills» — formações previstas, presenças e temas, em FSSC) ----------
  // 'training' = formação planeada {date, time, topic, trainer, audience, expected, notes, by};
  // 'trainingAtt' = presenças de uma formação feita {trainingUid, heldOn, attendees: [nomes], notes, by}. A última conta.
  const trimS = v => String(v == null ? '' : v).trim();
  function validateTraining(f) {
    const e = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimS(f.date))) e.push('trDate');
    if (!trimS(f.topic)) e.push('trTopic');
    const x = trimS(f.expected);
    if (x && !(/^\d+$/.test(x) && Number(x) > 0)) e.push('trExpected');
    if (!trimS(f.by)) e.push('by');
    return e;
  }
  const namesOf = txt => String(txt || '').split(/[\n,;]+/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
  function validateAttendance(f) {
    const e = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimS(f.heldOn))) e.push('trHeldOn');
    if (!namesOf(f.attendees).length) e.push('trAttendees');
    if (!trimS(f.by)) e.push('by');
    return e;
  }
  function trainings(entries, today) {
    const E = effective(entries), att = {};
    E.filter(e => e.kind === 'trainingAtt').forEach(a => { att[a.trainingUid] = a; });
    return E.filter(e => e.kind === 'training').map(tr => {
      const a = att[tr.uid] || null, exp = Number(tr.expected) || null;
      const n = a ? (a.attendees || []).length : null;
      return { training: tr, att: a, state: a ? 'held' : (tr.date < today ? 'overdue' : 'upcoming'), present: n,
        attendancePct: a && exp ? Math.round(n / exp * 1000) / 10 : null };
    }).sort((x, y) => (x.training.date + (x.training.time || '')) < (y.training.date + (y.training.time || '')) ? -1 : 1);
  }
  // Resumo do mês 'AAAA-MM': planeadas, feitas, presenças (só formações com n.º previsto contam para a %)
  function trainingMonth(list, month) {
    const inM = d => String(d || '').slice(0, 7) === month;
    const planned = list.filter(x => inM(x.training.date)), held = list.filter(x => x.att && inM(x.att.heldOn));
    const withExp = held.filter(x => Number(x.training.expected) > 0);
    const exp = withExp.reduce((s, x) => s + Number(x.training.expected), 0), pres = withExp.reduce((s, x) => s + x.present, 0);
    return { planned: planned.length, held: held.length, people: held.reduce((s, x) => s + x.present, 0), attendancePct: exp ? Math.round(pres / exp * 1000) / 10 : null,
      topics: held.map(x => x.training.topic) };
  }

  // ---------- v2.21.0 (Zhax, 26-11-2026): MTD e Acções em aberto ----------
  // Pontuação de cada mês do ano até ao mês actual: mês fechado = pontuação do fecho; mês aberto = pontuação calculada (parcial)
  function ytd(entries, reqs, area, today) {
    const y = String(today).slice(0, 4), cur = String(today).slice(0, 7), out = [];
    for (let m = 1; m <= 12; m++) {
      const mo = y + '-' + String(m).padStart(2, '0');
      if (mo > cur) break;
      const st = monthState(entries, mo), sc = st.closed ? { score: st.close.score } : score(reqs, area, grades(entries, mo));
      out.push({ month: mo, score: isFinite(sc.score) && sc.score !== null ? sc.score : null, closed: st.closed });
    }
    const cl = out.filter(x => x.closed && x.score !== null);
    return { months: out, avgClosed: cl.length ? Math.round(cl.reduce((a, x) => a + x.score, 0) / cl.length * 10) / 10 : null, nClosed: cl.length };
  }
  // Planeado vs feito no mês (%): requisitos avaliados, acções com prazo no mês concluídas, formações dadas, % feito dos logouts do dia
  const pctOf = (a, b) => b ? Math.round(a / b * 1000) / 10 : null;
  function monthPlan(entries, reqs, area, month, today) {
    const sc = score(reqs, area, grades(entries, month));
    const A = actions(entries, today).filter(a => String(a.grade.due || '').slice(0, 7) === month);
    const T = trainingMonth(trainings(entries, today), month);
    const outs = effective(entries).filter(e => e.kind === 'oaLogout' && String(e.day || '').slice(0, 7) === month);
    const pcts = [].concat(...outs.map(o => (o.items || []).map(x => Number(x.pct)).filter(x => isFinite(x))));
    return {
      reqs: { planned: sc.applicable, done: sc.graded, pct: pctOf(sc.graded, sc.applicable) },
      actions: { planned: A.length, done: A.filter(a => a.done).length, pct: pctOf(A.filter(a => a.done).length, A.length) },
      training: { planned: T.planned, done: T.held, pct: pctOf(T.held, T.planned) },
      daily: { days: outs.length, pct: pcts.length ? Math.round(pcts.reduce((a, x) => a + x, 0) / pcts.length * 10) / 10 : null }
    };
  }
  // Login / logout do dia (Acções em aberto): o último login do dia e o seu logout
  function oaDay(entries, day) {
    const E = effective(entries).filter(e => e.day === day);
    const login = E.filter(e => e.kind === 'oaLogin').sort((a, b) => b.t - a.t)[0] || null;
    const logout = login ? E.filter(e => e.kind === 'oaLogout' && e.loginUid === login.uid).sort((a, b) => b.t - a.t)[0] || null : null;
    return { login, logout };
  }
  // % de adequação de um material de limpeza = stock ÷ mínimo × 100 (dono: «Formula correct»); sem mínimo → null
  function adequacy(stock, min) {
    const a = Number(String(stock).replace(',', '.')), b = Number(String(min).replace(',', '.'));
    if (String(stock).trim() === '' || String(min).trim() === '' || !isFinite(a) || !isFinite(b) || b <= 0 || a < 0) return null;
    return Math.round(a / b * 1000) / 10;
  }

  // Zhax 23-12-2026: separador «Consumíveis» do FSSC — materiais de limpeza: a última contagem de cada material conta
  // (cleanCount {items:[{name, unit, stock, min}]}; os logins antigos das Acções em aberto com materiais também contam)
  const matKey = n => String(n || '').trim().toLowerCase();
  function cleanStock(entries) {
    const by = {};
    effective(entries).forEach(e => {
      const rows = e.kind === 'cleanCount' ? e.items : e.kind === 'oaLogin' ? e.mats : null;
      (rows || []).forEach(r => { const k = matKey(r.name); if (!k) return;
        const o = by[k] || {}; by[k] = { name: String(r.name).trim(), unit: String(r.unit || o.unit || '').trim(), stock: r.stock !== undefined && String(r.stock).trim() !== '' ? r.stock : o.stock,
          min: r.min !== undefined && String(r.min).trim() !== '' ? r.min : o.min, date: e.date || o.date || null, by: e.by || o.by || '' }; });
    });
    return Object.keys(by).sort().map(k => Object.assign(by[k], { pct: adequacy(by[k].stock, by[k].min) }))
      .map(x => Object.assign(x, { low: x.pct !== null && x.pct < 100 }));
  }
  function validateCleanCount(items) {
    const e = [], ok = v => { const n = Number(String(v).replace(',', '.')); return String(v).trim() !== '' && isFinite(n) && n >= 0; };
    if (!(items || []).length) e.push('material');
    if ((items || []).some(r => !ok(r.stock))) e.push('inStock');
    if ((items || []).some(r => !ok(r.min))) e.push('minStock');
    return e;
  }
  const api = { cleanStock, validateCleanCount, ytd, monthPlan, oaDay, adequacy, validateTraining, validateAttendance, namesOf, trainings, trainingMonth, KINDS, GRADES, POINTS, CAP, DOC_STATUS, CLOSE_BY_DAY, COMPLAINT_REASONS, reasonsOf, CUSTOMER_TYPES, monthOf, addMonths, addMonthsDay, effective, applicable,
    validateGrade, validateDoc, docs, docCoverage, grades, score, bandOf, monthState, actions, complaintId, validateComplaint, validateComplaintUpd, validateComplaintEdit, EDIT_FIELDS, complaints, warnings };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Fssc = api;
})(typeof window !== 'undefined' ? window : this);
