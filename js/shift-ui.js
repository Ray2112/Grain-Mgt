// Separador Turno da Grain-Mgt (0.12.0, Zhax 13-11-2026): login no início do turno e logout no fim, pelo chefe de turno da
// secção de silos. Registos na loja 'maint' (kind 'shiftIn' / 'shiftOut'), por isso o ficheiro diário do Dropbox não muda.
// C: {S, L, DB, esc, fmtKg, toast, render, saveSettings, siloSt, lang}. Eventos próprios: data-sact.
(function (root) {
  'use strict';
  const R = () => root.ShiftRules;
  const T = {
    pt: {
      title: 'Turno — login e logout (secção de silos)', day: 'Dia', shift: 'Turno', sD: 'Dia 07–19', sN: 'Noite 19–07',
      login: 'Login de turno', loginHelp: 'Início do turno: trabalhos a fazer, estado e comentários; grava com o PIN. Depois de gravado, o login fica só de leitura. O stock dos silos é registado sozinho.',
      leaderPin: 'PIN', leaderPinBad: 'PIN errado', leaderPinNone: 'aviso: este chefe ainda não tem PIN (o supervisor define-o em Definições)', ldTitle: 'Chefes de turno (secção de silos)', ldNote: 'Um por turma. Cada chefe entra e sai do turno com o seu PIN. Escreva um PIN só para o criar ou mudar; vazio = fica como está. Mudar o nome apaga o PIN. Fica só neste telemóvel.', ldPin: 'PIN (4 a 8 algarismos)', ldSet: '(definido)', ldNotSet: '(sem PIN)', ldSave: 'Gravar chefes de turno', ldSaved: 'Chefes de turno gravados', ldFormat: 'O PIN tem 4 a 8 algarismos', 
      outMissing: 'Turno de {s} de {d} ({l}) com login e sem logout: faça o logout no separador Turno.', outGo: 'Ir para esse turno',
      leader: 'Chefe de turno (secção de silos)', ops: 'Operadores de serviço', jobs: 'Trabalhos a fazer', jobsAuto: 'Da app (hoje)', jobsList: 'Lista (editável)',
      jobAdd: 'Acrescentar à lista', jobRm: 'Retirar', jobExtra: 'Outro trabalho (só neste turno)', trucks: 'Camiões esperados',
      state: 'Estado', rec1: 'Recepção 1', rec2: 'Recepção 2', feed: 'Alimentação da moagem', on: 'Ligada', off: 'Desligada',
      scalesStart: 'Leituras iniciais das balanças (kg)', scalesEnd: 'Leituras finais das balanças (kg)', scalesHelp: 'Totalizador de cada balança. Em branco fica sem leitura (nunca zero).',
      BA01: 'BA01 Recepção 1', BA02: 'BA02 Recepção 2', BA03: 'BA03 Alimentação moagem', BA04: 'BA04 Alimentação moagem',
      comments: 'Comentários', saveLogin: 'Gravar login', logout: 'Logout de turno', acts: 'Actividades feitas', saveLogout: 'Gravar logout', name: 'Nome',
      report: 'Relatório do turno (Excel)', start: 'Início', end: 'Fim', qty: 'Quantidade (kg)', checks: 'Balanças e registos (aviso)',
      rcTitle: 'Reconciliação do turno', rcStart: 'Início', rcIn: 'Entrou', rcOut: 'Saiu', rcAdj: 'Correcções', rcEnd: 'Fim', rcDiff: 'Diferença', rcExp: 'Esperado', rcGroup: 'Tipo · grau', rcTotal: 'Total', rcGroups: 'Totais por tipo e grau (kg)', rcSilos: 'Movimento de cada silo (kg)',
      rcLine: 'Início {s} + recebido {i} − descarregado {o} ± correcções {a} = {e} kg esperado · fim {f} kg.', rcOk: 'Bate certo', rcBad: 'Diferença de {d} kg — ver registos fora do turno ou em falta',
      rcHelp: 'Entrou/Saiu incluem transferências entre silos (no total anulam-se). Correcções = Corrigir quantidade, quantidade inicial e silos marcados vazios. O fim é o stock agora (antes do logout) ou no logout.',
      totTitle: 'Totais do turno', totRec: 'Recebido (camiões)', totTr: 'Transferido entre silos', totOut: 'Descarregado', totTo: 'para {p}',
      chkRec: 'BA01 + BA02 contra as recepções registadas', chkFeed: 'BA03 + BA04 contra as descargas para a linha', diff: 'diferença',
      targets: 'Objectivos', tFeed: 'Enviado para a moagem contra o plano do dia', tTrucks: 'Camiões recebidos contra os esperados',
      planNone: 'sem plano do OEE para o dia', planOff: 'plano não lido (ligue a leitura do Dropbox em Definições)',
      stockStart: 'Stock dos silos no início', stockEnd: 'Stock dos silos no fim', saved: 'Gravado.', need: 'Preencha', bad: 'Valor inválido',
      missing: 'Turno de {s} sem login: registe-o no separador Turno.', notDone: 'não feito',
      scStops: 'paragens registadas', scHeld: '{n} lote(s) retido(s) à espera de decisão', scTrucks: 'camião(ões) recebido(s)', scNoFeed: 'Alimentação ligada sem descarga para a moagem registada',
      scSent: 'enviado para a moagem', scQcOk: 'Sem inspecções em atraso', scMaint: 'Login de manutenção sem logout', scFssc: 'Acções em aberto (FSSC) com login sem logout', scLoggedOut: 'Sem login em aberto',
      a_red: 'Silos com leitura Vermelha / disposição pendente: {s}', a_weekly: 'Inspecção semanal devida: {s}', a_treat: 'Tratamento pendente de verificação: {s}',
      a_plan: 'Descarga para a moagem: plano do dia {kg}', a_pm: 'Preventiva em atraso ou devida esta semana: {n} tarefa(s)',
      trucksRec: 'Camiões recebidos', sentKg: 'Enviado para B01–B04', recKg: 'Recebido', transfers: 'Transferências entre silos', empties: 'Silos esvaziados',
      stops: 'Paragens (Manut.)', monit: 'Registos de monitorização',
      crew: 'Turma', saveFail: 'Erro ao gravar', xDate: 'Data', xTime: 'Hora', xLot: 'Lote', xGuia: 'Guia', xSupplier: 'Fornecedor', xPlate: 'Matrícula', xCereal: 'Cereal', xColour: 'Cor', xBin: 'Bin', xLine: 'Linha', xOperator: 'Operador', xWarnings: 'Avisos', xFrom: 'De', xTo: 'Para', xKind: 'Tipo', xSilo: 'Silo', xBy: 'Por', xType: 'Tipo', xCode: 'Código', xDur: 'Duração (min)', xFault: 'Falha', xAction: 'Acção', xStock: 'Stock dos silos',
      pin: 'PIN', pct: '% feito', pctHelp: 'Para cada trabalho do login, quanto ficou feito (0–100 %).', pctNeed: 'Indique o % feito de cada trabalho (0–100)', handover: 'Notas de passagem de turno', pctAvg: 'Média feita', pctNoLogin: 'Não se escolheram trabalhos no login.', pctOther: 'Outros trabalhos feitos (% feito; em branco = não feito)', pctBad: 'O % tem de estar entre 0 e 100',
      jobsEdit: 'A lista edita-se em Definições (PIN).', jobPick: 'Escolha o trabalho', jobOther: 'Outro', jobOtherText: 'Texto (para «Outro»)', jobPickAdd: 'Juntar trabalho', jobOtherNeed: 'Escreva o trabalho «Outro»'
    },
    en: {
      title: 'Shift — login and logout (silo section)', day: 'Day', shift: 'Shift', sD: 'Day 07–19', sN: 'Night 19–07',
      login: 'Shift login', loginHelp: 'Start of the shift: jobs to be done, state and comments; saved with the PIN. Once saved, the login is read-only. The silo stock is recorded automatically.',
      leaderPin: 'PIN', leaderPinBad: 'Wrong PIN', leaderPinNone: 'warning: this leader has no PIN yet (the supervisor sets it in Settings)', ldTitle: 'Shift leaders (silo section)', ldNote: 'One per crew. Each leader logs in and out of the shift with their own PIN. Type a PIN only to create or change it; blank = unchanged. Changing the name clears the PIN. Stays on this phone only.', ldPin: 'PIN (4 to 8 digits)', ldSet: '(set)', ldNotSet: '(no PIN)', ldSave: 'Save shift leaders', ldSaved: 'Shift leaders saved', ldFormat: 'The PIN has 4 to 8 digits', 
      outMissing: '{s} shift of {d} ({l}) has a login and no logout: log it out in the Shift tab.', outGo: 'Go to that shift',
      leader: 'Shift leader (silo section)', ops: 'Operators on duty', jobs: 'Jobs to be done', jobsAuto: 'From the app (today)', jobsList: 'List (editable)',
      jobAdd: 'Add to the list', jobRm: 'Remove', jobExtra: 'Other job (this shift only)', trucks: 'Trucks expected',
      state: 'State', rec1: 'Reception 1', rec2: 'Reception 2', feed: 'Feed to the mill', on: 'On', off: 'Off',
      scalesStart: 'Initial scale readings (kg)', scalesEnd: 'Final scale readings (kg)', scalesHelp: 'Each scale totaliser. Left blank = no reading (never zero).',
      BA01: 'BA01 Reception 1', BA02: 'BA02 Reception 2', BA03: 'BA03 Feed to mill', BA04: 'BA04 Feed to mill',
      comments: 'Comments', saveLogin: 'Save login', logout: 'Shift logout', acts: 'Activities done', saveLogout: 'Save logout', name: 'Name',
      report: 'Shift report (Excel)', start: 'Start', end: 'End', qty: 'Quantity (kg)', checks: 'Scales and records (warning)',
      rcTitle: 'Shift reconciliation', rcStart: 'Start', rcIn: 'In', rcOut: 'Out', rcAdj: 'Corrections', rcEnd: 'End', rcDiff: 'Difference', rcExp: 'Expected', rcGroup: 'Type · grade', rcTotal: 'Total', rcGroups: 'Totals by type and grade (kg)', rcSilos: 'Movement of each silo (kg)',
      rcLine: 'Start {s} + received {i} − discharged {o} ± corrections {a} = {e} kg expected · end {f} kg.', rcOk: 'Reconciles', rcBad: 'Difference of {d} kg — check records outside the shift or missing',
      rcHelp: 'In/Out include transfers between silos (they cancel out in the total). Corrections = Correct quantity, opening quantity and silos marked empty. End is the stock now (before logout) or at logout.',
      totTitle: 'Shift totals', totRec: 'Received (trucks)', totTr: 'Transferred between silos', totOut: 'Discharged', totTo: 'to {p}',
      chkRec: 'BA01 + BA02 against the recorded intakes', chkFeed: 'BA03 + BA04 against the discharges to the line', diff: 'difference',
      targets: 'Targets', tFeed: 'Sent to the mill against the day plan', tTrucks: 'Trucks received against expected',
      planNone: 'no OEE plan for the day', planOff: 'plan not read (connect Dropbox reading in Settings)',
      stockStart: 'Silo stock at the start', stockEnd: 'Silo stock at the end', saved: 'Saved.', need: 'Fill in', bad: 'Invalid value',
      missing: '{s} shift has no login: record it in the Shift tab.', notDone: 'not done',
      scStops: 'stoppages recorded', scHeld: '{n} lot(s) on hold awaiting a decision', scTrucks: 'truck(s) received', scNoFeed: 'Mill feed on with no discharge to the mill recorded',
      scSent: 'sent to the mill', scQcOk: 'No inspections overdue', scMaint: 'Maintenance login without logout', scFssc: 'FSSC open actions login without logout', scLoggedOut: 'No open login',
      a_red: 'Silos with a Red reading / disposition pending: {s}', a_weekly: 'Weekly inspection due: {s}', a_treat: 'Treatment pending verification: {s}',
      a_plan: 'Discharge to the mill: day plan {kg}', a_pm: 'Preventive overdue or due this week: {n} task(s)',
      trucksRec: 'Trucks received', sentKg: 'Sent to B01–B04', recKg: 'Received', transfers: 'Silo transfers', empties: 'Silos emptied',
      stops: 'Stoppages (Maint.)', monit: 'Monitoring records',
      crew: 'Crew', saveFail: 'Save failed', xDate: 'Date', xTime: 'Time', xLot: 'Lot', xGuia: 'Waybill', xSupplier: 'Supplier', xPlate: 'Plate', xCereal: 'Cereal', xColour: 'Colour', xBin: 'Bin', xLine: 'Line', xOperator: 'Operator', xWarnings: 'Warnings', xFrom: 'From', xTo: 'To', xKind: 'Kind', xSilo: 'Silo', xBy: 'By', xType: 'Type', xCode: 'Code', xDur: 'Duration (min)', xFault: 'Fault', xAction: 'Action', xStock: 'Silo stock',
      pin: 'PIN', pct: '% done', pctHelp: 'For each login job, how much was done (0–100 %).', pctNeed: 'Enter the % done of each job (0–100)', handover: 'Shift handover notes', pctAvg: 'Average done', pctNoLogin: 'No jobs were picked at login.', pctOther: 'Other jobs done (% done; blank = not done)', pctBad: 'The % must be between 0 and 100',
      jobsEdit: 'The list is edited in Settings (PIN).', jobPick: 'Pick the job', jobOther: 'Other', jobOtherText: 'Text (for "Other")', jobPickAdd: 'Add job', jobOtherNeed: 'Write the "Other" job'
    }
  };
  root.ShiftUI = function (C) {
    const st = { sel: null, recs: [], plan: null, planErr: null };
    const tl = (lang, k, v) => { let s = (T[lang] || T.pt)[k] || T.pt[k] || k; if (v) Object.keys(v).forEach(x => { s = s.split('{' + x + '}').join(v[x]); }); return s; };
    const t = (k, v) => tl(C.lang(), k, v);
    const both = (k, v) => ({ pt: tl('pt', k, v), en: tl('en', k, v) });   // 0.12.1: textos gravados nas duas línguas
    const jt = j => R().jobText(j, C.lang());
    const esc = C.esc, fmtKg = v => (typeof v === 'number' && isFinite(v)) ? C.fmtKg(v) : '—';
    const $ = s => document.querySelector(s);
    const cur = () => { const sh = C.L.shiftOf(C.L.today(), C.L.nowTime()); return { day: sh.date, win: sh.window }; };
    // 0.17.0 (Zhax, 14-11-2026): turno com login e sem logout não desaparece — o separador abre nele e há um alerta até ao logout
    function openShift() {
      const c = cur(), from = Date.now() - 3 * 24 * 3600000;
      const ins = st.recs.filter(r => r.kind === 'shiftIn' && (r.t || 0) >= from && r.shift !== c.day + '/' + c.win).sort((a, b) => b.t - a.t);
      return ins.find(r => !st.recs.some(o => o.kind === 'shiftOut' && o.shift === r.shift)) || null;
    }
    const sel = () => st.sel || (st.sel = (o => o ? { day: o.prodDay, win: o.period } : cur())(openShift()));
    // Zhax 18-12-2026: tudo o que se grava entre o login e o logout pertence a esse turno (todos os separadores), seja qual for a hora.
    // Turno aberto = o login mais recente deste telemóvel ainda sem logout. Assumido: deixa de contar 12 h depois do fim do turno.
    function sessionShift() {
      const now = Date.now(), li = (st.recs || []).filter(r => r.kind === 'shiftIn' && r.prodDay && r.period && (r.t || 0) <= now + 60000).sort((a, b) => b.t - a.t)[0];
      if (!li || (st.recs || []).some(o => o.kind === 'shiftOut' && o.shift === li.shift)) return null;
      const [y, m, d] = li.prodDay.split('-').map(Number), end = li.period === 'D' ? new Date(y, m - 1, d, 19).getTime() : new Date(y, m - 1, d + 1, 7).getTime();
      if (now > end + 12 * 3600000) return null;
      return { id: li.prodDay + '/' + li.period, day: li.prodDay, period: li.period, crew: li.crew || null };
    }
    const outMsg = o => t('outMissing', { s: o.period === 'N' ? t('sN') : t('sD'), d: String(o.date || '').split('-').reverse().join('/'), l: o.leader || '' });
    function issueOut() { const o = openShift(); return o ? outMsg(o) : null; }
    const sid = s => s.day + '/' + s.win;
    const rec = (kind, s) => st.recs.filter(r => r.kind === kind && r.shift === sid(s)).sort((a, b) => b.t - a.t)[0] || null;
    async function reload() { try { st.recs = await C.DB.all('maint'); } catch (e) { st.recs = []; } }
    async function refreshPlan() {
      st.planErr = null;
      try { if (root.FeedSync && root.FeedSync.signedIn()) st.plan = await root.FeedSync.fetchJson('/Apps/Mill-CD/production-plan.json'); else st.planErr = 'off'; }
      catch (e) { st.planErr = String(e && e.message || e); }
    }
    const jobsList = () => (C.S.settings.shiftJobs = R().normJobs(C.S.settings.shiftJobs));
    // Trabalhos sugeridos pela própria app (estado dos silos, monitorização, plano, preventiva)
    // trabalhos da app e da lista que não vieram no login (para o % no logout)
    function extraJobs(li) {
      const have = (li.jobs || []).map(j => jt(j));
      return autoJobs(li.prodDay).concat(jobsList()).filter(j => have.indexOf(jt(j)) < 0);
    }
    function autoJobs(day) {
      const out = [], sil = C.S.settings.silos || [];
      const ss = sil.map(s => ({ s, q: C.siloSt(s) }));
      const red = ss.filter(x => x.q.holdWarn || x.q.rejectWarn).map(x => x.s.id); if (red.length) out.push(both('a_red', { s: red.join(', ') }));
      const wk = ss.filter(x => x.q.weeklyDue).map(x => x.s.id); if (wk.length) out.push(both('a_weekly', { s: wk.join(', ') }));
      const tr = ss.filter(x => (x.q.drivers || []).some(d => d.code === 'treat_pending')).map(x => x.s.id); if (tr.length) out.push(both('a_treat', { s: tr.join(', ') }));
      const pk = R().planKg(st.plan, day); if (pk !== null) out.push(both('a_plan', { kg: fmtKg(pk) + ' kg' }));
      const pm = C.pmDue ? C.pmDue() : 0; if (pm) out.push(both('a_pm', { n: pm }));
      return out;
    }
    // v0.21.0 (Zhax, 27-11-2026): sem nomes nem PIN por chefe guardado aqui — o PIN é o da função (js/roles.js), como na Moagem de Milho
    // Zhax 23-12-2026: fecho do turno — cada separador tem de ficar registado; o que ficar por concluir leva % feito e motivo
    const SC = root.ShiftClose ? root.ShiftClose({ lang: C.lang, esc }) : null;
    const prevSid = s => { if (s.win === 'N') return s.day + '/D'; const d = new Date(s.day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10) + '/N'; };
    const prevOut = s => { const id = prevSid(s); return (st.recs || []).filter(o => o.kind === 'shiftOut' && o.shift === id).sort((a, b) => b.t - a.t)[0] || null; };
    const pointsCard = s => { const lo = prevOut(s); return SC && lo ? SC.pointsCard(lo, prevSid(s).split('/').reverse().join(' · ')) : ''; };
    function tabChecks(li, s) {
      const id = sid(s), r = R().shiftRecords(id, C.S, C.L.shiftOf), out = [];
      const stops = (st.recs || []).filter(x => x.kind === 'stop' && x.shift === id);
      out.push({ key: 'stops', tab: 'stops', label: stops.length + ' ' + t('scStops'), ok: true });
      const held = r.lots.filter(l => l.status === 'HELD');
      out.push({ key: 'intake', tab: 'intake', label: held.length ? t('scHeld', { n: held.length }) : r.trucks + ' ' + t('scTrucks'), ok: !held.length });
      const feedOn = (($('#sh_feed') || {}).value || li.state.feed) === 'on';
      out.push({ key: 'silos', tab: 'silos', label: feedOn && !(r.sentKg > 0) ? t('scNoFeed') : fmtKg(r.sentKg) + ' kg ' + t('scSent'), ok: !(feedOn && !(r.sentKg > 0)) });
      const wk = (C.S.settings.silos || []).filter(x => (C.siloSt(x) || {}).weeklyDue).map(x => x.id);
      out.push({ key: 'qc', tab: 'qc', label: wk.length ? t('a_weekly', { s: wk.join(', ') }) : t('scQcOk'), ok: !wk.length });
      const mo = C.maintOpen ? C.maintOpen(s.day, s.win) : false;
      out.push({ key: 'maint', tab: 'maint', label: mo ? t('scMaint') : t('scLoggedOut'), ok: !mo });
      const fo = C.fsscOpen ? C.fsscOpen(s.day) : false;
      out.push({ key: 'fssc', tab: 'fssc', label: fo ? t('scFssc') : t('scLoggedOut'), ok: !fo });
      const pcts = [...document.querySelectorAll('.sh_pct')].map(x => ({ i: Number(x.dataset.i), label: jt((li.jobs || [])[Number(x.dataset.i)]), pct: String(x.value || '').trim() === '' ? null : Number(String(x.value).replace(',', '.')) }));
      return out.concat(root.ShiftClose ? root.ShiftClose.jobChecks(pcts) : []);
    }
    function refreshClose() { const s = sel(), li = rec('shiftIn', s), box = $('#sh_close'); if (SC && li && box) box.innerHTML = SC.html(tabChecks(li, s)); }
    const pinField = id => '<label>' + esc(t('pin')) + ' *<input type="password" maxlength="4" autocomplete="off" id="' + id + '"></label>';
    const stock = () => (C.S.settings.silos || []).map(s => ({ silo: s.id, kg: C.L.siloContents(s.id, C.S.events).kg }));
    const chips = () => (st.picked || []).map((j, i) => '<span class="chip on">' + esc(jt(j)) + ' <button type="button" class="btn small" data-sact="unpick" data-i="' + i + '">✕</button></span>').join(' ');
    function pickJob() {
      const v = ($('#sh_jobsel') || {}).value || 'other', txt = (($('#sh_extra') || {}).value || '').trim();
      if (!v) { C.toast(t('jobPick')); return; }
      const j = v === 'other' ? (txt ? txt : null) : (st.offer || [])[Number(v)];
      if (!j) { C.toast(t('jobOtherNeed')); return; }
      st.picked = (st.picked || []).concat([j]);
      $('#sh_jobs').innerHTML = chips(); if ($('#sh_jobsel')) $('#sh_jobsel').value = ''; $('#sh_extra').value = '';
    }
    function scaleInputs(prefix, vals) {
      return '<p class="small muted">' + esc(t('scalesHelp')) + '</p><div class="grid2">' + R().SCALES.map(k =>
        '<label>' + esc(t(k)) + '<input inputmode="numeric" data-scale="1" id="' + prefix + k + '" placeholder="1,234,567" value="' + esc(vals && vals[k] != null ? R().fmtScale(vals[k]) : '') + '"></label>').join('') + '</div>';
    }
    const scaleVals = p => { const o = {}; R().SCALES.forEach(k => { const e = $('#' + p + k); o[k] = e ? e.value : ''; }); return o; };
    const onOff = (id, v) => '<label>' + esc(t(id)) + '<select id="sh_' + id + '"><option value="on"' + (v === 'on' ? ' selected' : '') + '>' + esc(t('on')) + '</option><option value="off"' + (v === 'off' ? ' selected' : '') + '>' + esc(t('off')) + '</option></select></label>';
    function view() {
      const s = sel(), li = rec('shiftIn', s), lo = rec('shiftOut', s), op = openShift();
      let h = (op ? '<div class="banner b-warn" role="status">⚠ ' + esc(outMsg(op)) + (op.shift === sid(s) ? '' : ' <button type="button" class="btn small" data-sact="goopen">' + esc(t('outGo')) + '</button>') + '</div>' : '') +
        '<div class="card stack"><h2>' + esc(t('title')) + '</h2><div class="grid2"><label>' + esc(t('day')) + '<input type="date" id="sh_day" value="' + esc(s.day) + '"></label>' +
        '<label>' + esc(t('shift')) + '<select id="sh_win"><option value="D"' + (s.win === 'D' ? ' selected' : '') + '>' + esc(t('sD')) + '</option><option value="N"' + (s.win === 'N' ? ' selected' : '') + '>' + esc(t('sN')) + '</option></select></label></div></div>';
      // Zhax 16-12-2026: paragens em curso deste turno (incluindo as que vieram pendentes do turno anterior)
      const runs = root.__prodStops ? root.__prodStops.runningOf(s.day, s.win) : [];
      if (runs.length && !lo) h += '<div class="banner b-warn" role="status">⚠ ' + esc(root.__prodStops.t('runTitle')) + ': ' + runs.map(r => esc((r.code || '') + ' ' + (r.description || ''))).join(' · ') + '</div>';
      if (!li) {
        const auto = autoJobs(s.day);
        st.offer = auto.concat(jobsList());
        h += pointsCard(s) + '<div class="card stack"><h2>' + esc(t('login')) + '</h2><p class="small muted">' + esc(t('loginHelp')) + '</p>' +
          '<div class="lbl strong">' + esc(t('jobs')) + '</div>' +
          (auto.length ? '<div class="small muted">' + esc(t('jobsAuto')) + '</div>' + auto.map((j, i) => '<label class="check"><input type="checkbox" class="sh_job" data-i="' + i + '" checked> ' + esc(jt(j)) + '</label>').join('') : '') +
          // 0.14.1: como na Prodn-Mgt — escolher na lista e juntar (fica como etiqueta, retira-se com ✕); «Outro» leva texto
          // Zhax 14-12-2026: a lista toda à vista, para marcar (antes estava escondida num menu com «Juntar»)
          '<div class="small muted">' + esc(t('jobsList')) + '</div>' + jobsList().map((j, i) => '<label class="check"><input type="checkbox" class="sh_job" data-i="' + (auto.length + i) + '"> ' + esc(jt(j)) + '</label>').join('') +
          '<label>' + esc(t('jobOtherText')) + '<input id="sh_extra"></label>' +
          '<button type="button" class="btn small" data-sact="pickjob">＋ ' + esc(t('jobPickAdd')) + '</button><div id="sh_jobs" class="chips">' + chips() + '</div>' +
          '<p class="small muted">' + esc(t('jobsEdit')) + '</p>' +
          '<label>' + esc(t('trucks')) + '<input inputmode="numeric" id="sh_trucks"></label>' +
          '<div class="lbl strong">' + esc(t('state')) + '</div><div class="grid2">' + onOff('rec1', 'on') + onOff('rec2', 'on') + onOff('feed', 'on') + '</div>' +
          '<label>' + esc(t('comments')) + '<textarea id="sh_comments" rows="2"></textarea></label>' + pinField('sh_pin') +
          '<button type="button" class="btn primary block" data-sact="login">' + esc(t('saveLogin')) + '</button></div>';
        return h;
      }
      h += '<div class="card stack"><h2>' + esc(t('login')) + ' · ' + esc(li.date + ' ' + li.time) + '</h2>' +
        '<p><b>' + esc(t('leader')) + ':</b> ' + esc(li.leader) + ' · ' + esc(li.crew ? t('crew') + ' ' + li.crew : '') + (li.operators ? '<br><b>' + esc(t('ops')) + ':</b> ' + esc(li.operators) : '') + '</p>' +
        '<p><b>' + esc(t('jobs')) + ':</b> ' + esc((li.jobs || []).map(jt).join(' | ') || '—') + '</p>' +
        '<p class="small">' + esc(t('rec1')) + ' ' + esc(t(li.state.rec1)) + ' · ' + esc(t('rec2')) + ' ' + esc(t(li.state.rec2)) + ' · ' + esc(t('feed')) + ' ' + esc(t(li.state.feed)) + '</p>' +
        (li.comments ? '<p class="small">' + esc(li.comments) + '</p>' : '') + '</div>' + (lo ? '' : pointsCard(s));
      const r = R().shiftRecords(sid(s), C.S, C.L.shiftOf);
      if (!lo) {
        const pre = [];   // 0.20.0: os totais estão no cartão acima (sem repetir aqui)
        const stops = st.recs.filter(x => x.kind === 'stop' && x.shift === sid(s)); if (stops.length) pre.push(t('stops') + ': ' + stops.map(x => (x.code || '') + ' ' + (x.durationMin || '') + ' min').join(', '));
        h += totalsCard(r) + reconCard(s, li, null) + '<div class="card stack"><h2>' + esc(t('logout')) + '</h2><div class="grid2">' + onOff('rec1', li.state.rec1) + onOff('rec2', li.state.rec2) + onOff('feed', li.state.feed) + '</div>' +
          '<div class="lbl strong">' + esc(t('pct')) + ' *</div><p class="small muted">' + esc(t('pctHelp')) + '</p>' +
          ((li.jobs || []).length ? '<table class="tbl">' + li.jobs.map((j, i) => '<tr><td>' + esc(jt(j)) + '</td><td class="n"><input class="sh_pct" data-i="' + i + '" inputmode="numeric" maxlength="3" style="width:4.5em;display:inline-block"> %</td></tr>').join('') + '</table>' : '<p class="small muted">' + esc(t('pctNoLogin')) + '</p>') +
          // Zhax 14-12-2026: os outros trabalhos da lista também aparecem no logout, com o % feito (em branco = não feito)
          (extraJobs(li).length ? '<div class="lbl strong">' + esc(t('pctOther')) + '</div><table class="tbl">' + extraJobs(li).map((j, i) => '<tr><td>' + esc(jt(j)) + '</td><td class="n"><input class="sh_pctx" data-i="' + i + '" inputmode="numeric" maxlength="3" style="width:4.5em;display:inline-block"> %</td></tr>').join('') + '</table>' : '') +
          (root.__prodStops ? root.__prodStops.logoutHtml(s.day, s.win) : '') +
          (SC ? '<div id="sh_close">' + SC.html(tabChecks(li, s)) + '</div>' : '') +   // Zhax 16-12-2026: paragens em curso — terminada ou pendente
          '<label>' + esc(t('acts')) + '<textarea id="sh_acts" rows="3">' + esc(pre.join('\n')) + '</textarea></label>' +
          '<label>' + esc(t('handover')) + '<textarea id="sh_handover" rows="2"></textarea></label>' +
          '<label>' + esc(t('comments')) + '<textarea id="sh_comments" rows="2"></textarea></label>' + pinField('sh_pin') +
          '<button type="button" class="btn primary block" data-sact="logout">' + esc(t('saveLogout')) + '</button></div>';
        return h;
      }
      const tg = lo.targets;
      h += totalsCard(r) + reconCard(s, li, lo) + '<div class="card stack"><h2>' + esc(t('logout')) + ' · ' + esc(lo.date + ' ' + lo.time) + '</h2>' +
        '<div class="lbl strong">' + esc(t('targets')) + '</div><p class="small">' + esc(t('tFeed')) + ': ' + (tg.feed.planKg === null ? esc(tg.feed.note === 'off' ? t('planOff') : tg.feed.note === 'none' ? t('planNone') : tg.feed.note) : fmtKg(tg.feed.daySentKg) + ' / ' + fmtKg(tg.feed.planKg) + ' kg = ' + (tg.feed.pct === null ? '—' : String(tg.feed.pct).replace('.', ',') + ' %')) + '</p>' +
        '<p class="small">' + esc(t('tTrucks')) + ': ' + tg.trucks.received + ' / ' + (tg.trucks.expected === null ? '—' : tg.trucks.expected) + (tg.trucks.pct === null ? '' : ' = ' + String(tg.trucks.pct).replace('.', ',') + ' %') + '</p>' +
        (lo.jobPct && lo.jobPct.length ? '<table class="tbl small">' + lo.jobPct.map(x => '<tr><td>' + esc(jt(x.job)) + '</td><td class="n">' + x.pct + ' %</td></tr>').join('') + '<tr><td><b>' + esc(t('pctAvg')) + '</b></td><td class="n"><b>' + (lo.pctDone === null || lo.pctDone === undefined ? '—' : String(lo.pctDone).replace('.', ',') + ' %') + '</b></td></tr></table>' : '') +
        '<p class="small"><b>' + esc(t('acts')) + ':</b><br>' + esc(lo.activities || '—').replace(/\n/g, '<br>') + '</p>' + (lo.handover ? '<p class="small"><b>' + esc(t('handover')) + ':</b> ' + esc(lo.handover) + '</p>' : '') + (lo.comments ? '<p class="small">' + esc(lo.comments) + '</p>' : '') +
        '<p class="small muted">' + esc(lo.by || '') + '</p>' +
        '<button type="button" class="btn block" data-sact="xlsx">' + esc(t('report')) + '</button></div>';
      return h;
    }
    // 0.19.0 (Zhax, 17-11-2026): sem leituras de balança; totais do turno pelos registos
    function totalsCard(r) {
      const row = (lab, n, kg) => '<tr><td>' + esc(lab) + '</td><td class="n">' + n + '</td><td class="n">' + fmtKg(kg) + '</td></tr>';
      return '<div class="card stack"><h2>' + esc(t('totTitle')) + '</h2><table class="tbl"><tr><th></th><th>n</th><th>kg</th></tr>' +
        row(t('totRec'), r.trucks, r.receivedKg) + row(t('totTr'), r.transfers.length, r.transferKg) + row(t('totOut'), r.outs.length, r.outKg) +
        Object.keys(r.byPlace).sort().map(k => row('  ' + t('totTo', { p: k }), r.byPlace[k].n, r.byPlace[k].kg)).join('') +
        '<tr><td>' + esc(t('empties')) + '</td><td class="n">' + r.empties.length + '</td><td>' + esc(r.empties.map(e => e.silo).join(', ')) + '</td></tr></table></div>';
    }
    // Zhax 14-12-2026: reconciliação do turno — totais por tipo e grau, movimento de cada silo, linha de fecho
    function reconCard(s, li, lo) {
      if (!li) return '';
      const map = a => { const o = {}; (a || []).forEach(x => { o[x.silo] = x.kg; }); return o; };
      const m = R().siloMovement(sid(s), C.S, C.L.shiftOf, map(li.stockStart), map(lo ? lo.stockEnd : stock()), C.S.settings.silos || []);
      const k = v => v === null || v === undefined ? '—' : fmtKg(v);
      const io = x => [k(x.start), k(x.inKg === null ? null : x.inKg + x.trIn), k(x.out === null ? null : x.out + x.trOut), k(x.adj === null ? null : Math.round((x.adj - x.writeOff) * 1000) / 1000), k(x.end),
        x.diff === null ? '—' : (Math.abs(x.diff) < 0.5 ? '✓' : '<b class="warn">' + k(x.diff) + '</b>')];
      const head = first => '<tr><th>' + esc(first) + '</th><th class="n">' + esc(t('rcStart')) + '</th><th class="n">' + esc(t('rcIn')) + '</th><th class="n">' + esc(t('rcOut')) + '</th><th class="n">' + esc(t('rcAdj')) + '</th><th class="n">' + esc(t('rcEnd')) + '</th><th class="n">' + esc(t('rcDiff')) + '</th></tr>';
      const line = (lab, x) => '<tr><td>' + lab + '</td>' + io(x).map(v => '<td class="n">' + v + '</td>').join('') + '</tr>';
      const T = m.total, ok = T.diff !== null && Math.abs(T.diff) < 0.5;
      return '<div class="card stack"><h2>' + esc(t('rcTitle')) + '</h2>' +
        (m.rows.length ? '<p class="small">' + esc(t('rcLine', { s: k(T.start), i: k(T.inKg), o: k(T.out), a: k(Math.round((T.adj - T.writeOff) * 1000) / 1000), e: k(T.expected), f: k(T.end) })) + ' ' +
          (T.diff === null ? '' : ok ? '<b>✓ ' + esc(t('rcOk')) + '</b>' : '<b class="warn">' + esc(t('rcBad', { d: k(T.diff) })) + '</b>') + '</p>' +
          '<div class="lbl strong">' + esc(t('rcGroups')) + '</div><div style="overflow-x:auto"><table class="tbl small">' + head(t('rcGroup')) + m.groups.map(g => line(esc(g.group), g)).join('') + line('<b>' + esc(t('rcTotal')) + '</b>', T) + '</table></div>' +
          '<div class="lbl strong">' + esc(t('rcSilos')) + '</div><div style="overflow-x:auto"><table class="tbl small">' + head(t('xSilo')) + m.rows.map(x => line(esc(x.silo) + '<br><span class="muted">' + esc(x.group) + '</span>', x)).join('') + '</table></div>' +
          '<p class="small muted">' + esc(t('rcHelp')) + '</p>'
          : '<p class="small muted">—</p>') + '</div>';
    }
    function scalesOrToast(p) {
      const r = R().readScales(scaleVals(p));
      if (r.bad.length) { C.toast(t('bad') + ': ' + r.bad.join(', ')); return null; }
      return r.values;
    }
    async function add(rec) { try { await C.DB.add('maint', rec); } catch (e) { C.toast(t('saveFail')); return false; } await reload(); C.toast(t('saved')); C.render(); return true; }
    async function login() {
      const s = sel();
      const tr = R().num($('#sh_trucks').value);
      if (tr !== null && (isNaN(tr) || tr < 0)) { C.toast(t('bad') + ': ' + t('trucks')); return; }
      const w = await C.who(($('#sh_pin') || {}).value); if (!w) return;   // v0.21.0: PIN do chefe de turno (ou dos quatro de cima); grava o título da função
      const leader = w.title;
      const jobs = [...document.querySelectorAll('.sh_job')].filter(x => x.checked).map(x => (st.offer || [])[Number(x.dataset.i)]).filter(Boolean)
        .concat(st.picked || []);   // escolhidos na lista ({pt, en}) e «Outro» escrito à mão (fica como foi escrito)
      const now = new Date(); st.picked = [];
      await add({ kind: 'shiftIn', shift: sid(s), prodDay: s.day, period: s.win, crew: C.L.crewOf(s.day, s.win === 'N' ? '20:00' : '08:00'), date: C.L.today(now), time: C.L.nowTime(now), t: now.getTime(),
        leader, role: w.role, leaderPin: 'ok', jobs, trucksExpected: tr, planKg: R().planKg(st.plan, s.day),
        state: { rec1: $('#sh_rec1').value, rec2: $('#sh_rec2').value, feed: $('#sh_feed').value }, stockStart: stock(), comments: $('#sh_comments').value.trim(), by: leader });
    }
    async function logout() {
      const s = sel(), li = rec('shiftIn', s); if (!li) return;
      const acts = $('#sh_acts').value.trim(), handover = (($('#sh_handover') || {}).value || '').trim();
      // v0.21.0 (Zhax, 27-11-2026): % feito de cada trabalho do login, como na Moagem de Milho
      const jobPct = [...document.querySelectorAll('.sh_pct')].map(x => ({ job: (li.jobs || [])[Number(x.dataset.i)], pct: String(x.value || '').trim() === '' ? null : Number(String(x.value).replace(',', '.')) }));
      if (jobPct.some(x => x.pct === null || !isFinite(x.pct) || x.pct < 0 || x.pct > 100)) { C.toast(t('pctNeed')); return; }
      const xs = extraJobs(li), more = [...document.querySelectorAll('.sh_pctx')].filter(x => String(x.value || '').trim() !== '').map(x => ({ job: xs[Number(x.dataset.i)], pct: Number(String(x.value).replace(',', '.')), extra: true }));
      if (more.some(x => !x.job || !isFinite(x.pct) || x.pct < 0 || x.pct > 100)) { C.toast(t('pctBad')); return; }
      // Zhax 15-12-2026: nada além do % dos trabalhos do login segura o logout
      jobPct.push(...more);
      const pctDone = jobPct.length ? Math.round(jobPct.reduce((a, x) => a + x.pct, 0) / jobPct.length * 10) / 10 : null;
      const PSx = root.__prodStops, ro = PSx ? PSx.logoutOps(s.day, s.win) : { ops: [] };
      if (ro.err) { C.toast(ro.err); return; }
      const cl = SC ? SC.read(tabChecks(li, s)) : { missing: [], points: [] };
      if (cl.missing.length) { C.toast(SC.missText(cl.missing)); return; }
      const w = await C.who(($('#sh_pin') || {}).value); if (!w) return;
      const by = w.title;
      try { if (PSx) await PSx.applyOps(ro.ops); } catch (e) { C.toast(C.t('save_failed') || 'Erro'); return; }
      const actsTxt = jobPct.map(x => jt(x.job) + ': ' + x.pct + ' %').concat(acts ? [acts] : []).join('\n');
      const r = R().shiftRecords(sid(s), C.S, C.L.shiftOf);
      // enviado no dia de produção até agora: turno de dia + (no turno da noite) este turno, pelos registos de descarga
      const daySent = s.win === 'N' ? Math.round((R().shiftRecords(s.day + '/D', C.S, C.L.shiftOf).sentKg + r.sentKg) * 1000) / 1000 : r.sentKg;
      const plan = R().planKg(st.plan, s.day) !== null ? R().planKg(st.plan, s.day) : li.planKg;
      const now = new Date();
      await add({ kind: 'shiftOut', shift: sid(s), prodDay: s.day, period: s.win, crew: li.crew, date: C.L.today(now), time: C.L.nowTime(now), t: now.getTime(), inUid: li.uid,
        state: { rec1: $('#sh_rec1').value, rec2: $('#sh_rec2').value, feed: $('#sh_feed').value }, activities: actsTxt, jobPct, pctDone, handover, role: w.role,
        receivedKg: r.receivedKg, sentKg: r.sentKg, trucks: r.trucks, transferKg: r.transferKg, outKg: r.outKg, byPlace: r.byPlace,
        targets: { feed: { planKg: plan, daySentKg: daySent, pct: R().pct(daySent, plan), note: plan === null ? (st.planErr === 'off' ? 'off' : 'none') : '' },   // código; o texto sai na língua de quem lê
          trucks: { expected: li.trucksExpected, received: r.trucks, pct: R().pct(r.trucks, li.trucksExpected) } },
        stockEnd: stock(), comments: $('#sh_comments').value.trim(), by, leaderPin: 'ok', openPoints: cl.points });
      if (SC) SC.reset();
    }
    function xlsx() {
      const X = root.XLSX, s = sel(), li = rec('shiftIn', s), lo = rec('shiftOut', s), r = R().shiftRecords(sid(s), C.S, C.L.shiftOf);
      if (!X || !li) return;
      const wb = X.utils.book_new(), add = (n, rows) => X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), n.slice(0, 31));
      add('Turno', [[(C.lang() === 'en' ? 'FMO - Grain Silos — ' : 'FMO - Silo Cereais — ') + t('title'), sid(s)], [], [t('leader'), li.leader], [t('crew'), li.crew], [t('jobs'), (li.jobs || []).map(jt).join(' | ')],
        [t('state') + ' (' + t('login') + ')', [t('rec1') + ' ' + t(li.state.rec1), t('rec2') + ' ' + t(li.state.rec2), t('feed') + ' ' + t(li.state.feed)].join(', ')], [t('comments'), li.comments], [],
        ['', 'n', 'kg'], [t('totRec'), r.trucks, r.receivedKg], [t('totTr'), r.transfers.length, r.transferKg], [t('totOut'), r.outs.length, r.outKg],
        ...Object.keys(r.byPlace).sort().map(k => [t('totTo', { p: k }), r.byPlace[k].n, r.byPlace[k].kg]), [],
        [t('logout'), lo ? lo.date + ' ' + lo.time : t('notDone')], [],
        [t('tFeed'), lo ? lo.targets.feed.daySentKg : '', lo ? lo.targets.feed.planKg : '', lo ? lo.targets.feed.pct : ''], [t('tTrucks'), lo ? lo.targets.trucks.received : '', lo ? lo.targets.trucks.expected : '', lo ? lo.targets.trucks.pct : ''],
        [t('acts'), lo ? lo.activities : ''], [t('comments'), lo ? lo.comments : '']]);
      add(t('recKg'), [[t('xDate'), t('xTime'), t('xLot'), t('xGuia'), t('xSupplier'), t('xPlate'), t('xCereal'), t('xColour'), 'kg'], ...r.lots.map(l => [l.date, l.time, l.code || l.id, l.guia, l.supplier, l.plate, l.cereal, l.colour, l.kg])]);
      add(t('sentKg'), [[t('xDate'), t('xTime'), t('xSilo'), t('xBin'), t('xLine'), 'kg', t('xOperator'), t('xWarnings')], ...r.outs.map(e => [e.date, e.time, e.silo, e.bin, e.place, e.kg, e.operator, (e.warnings || []).join(' · ')])]);
      add(t('transfers'), [[t('xDate'), t('xTime'), t('xFrom'), t('xTo'), 'kg', t('xOperator')], ...r.transfers.map(e => [e.date, e.time, e.silo, e.toSilo, e.kg, e.operator])]);
      add(t('monit'), [[t('xDate'), t('xTime'), t('xKind'), t('xSilo'), t('xBy')], ...C.S.mon.filter(m => m.date && (/^\d{4}-\d{2}-\d{2}\/[DN]$/.test(m.shift || '') ? m.shift : C.L.shiftOf(m.date, m.time).id) === sid(s)).map(m => [m.date, m.time, m.kind, m.silo, m.by])]);
      add(t('stops'), [[t('xTime'), t('xType'), t('xCode'), t('xDur'), t('xFault'), t('xAction'), t('xBy')], ...st.recs.filter(x => x.kind === 'stop' && x.shift === sid(s)).map(x => [x.time, x.stopKind || x.category, x.code, x.durationMin, x.description, x.action || '', x.by])]);
      const end = lo ? lo.stockEnd : [];
      add(t('xStock'), [[t('xSilo'), t('stockStart') + ' (kg)', t('stockEnd') + ' (kg)'], ...(li.stockStart || []).map(x => [x.silo, x.kg, (end.find(y => y.silo === x.silo) || {}).kg])]);
      // Zhax 14-12-2026: reconciliação do turno (por tipo e grau, e por silo)
      const map = a => { const o = {}; (a || []).forEach(x => { o[x.silo] = x.kg; }); return o; };
      const mv = R().siloMovement(sid(s), C.S, C.L.shiftOf, map(li.stockStart), map(lo ? lo.stockEnd : stock()), C.S.settings.silos || []);
      const mrow = (lab, x) => [lab, x.start, x.inKg, x.trIn, x.out, x.trOut, x.adj, x.writeOff, x.expected, x.end, x.diff];
      const mhead = first => [first, t('rcStart'), t('rcIn'), t('rcIn') + ' (transf.)', t('rcOut'), t('rcOut') + ' (transf.)', t('rcAdj'), 'Write-off', t('rcExp'), t('rcEnd'), t('rcDiff')];
      add(t('rcTitle'), [[t('rcGroups')], mhead(t('rcGroup')), ...mv.groups.map(g => mrow(g.group, g)), mrow(t('rcTotal'), mv.total), [], [t('rcSilos')], mhead(t('xSilo')), ...mv.rows.map(x => mrow(x.silo + ' (' + x.group + ')', x))]);
      X.writeFile(wb, s.day + '_' + (C.lang() === 'en' ? (s.win === 'D' ? 'Day' : 'Night') + '_Silos_Shift-Report' : (s.win === 'D' ? 'Dia' : 'Noite') + '_Silos_Relatorio-Turno') + '.xlsx');
    }
    function issue() {
      const c = cur(), now = new Date(), [h, m] = C.L.nowTime(now).split(':').map(Number);
      const since = c.win === 'D' ? (h - 7) * 60 + m : ((h >= 19 ? h - 19 : h + 5) * 60 + m);
      if (since < 30 || rec('shiftIn', c)) return null;
      return t('missing', { s: c.win === 'D' ? t('sD') : t('sN') });
    }
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-sact]'); if (!el) return;
      const a = el.dataset.sact;
      if (a === 'login') login(); else if (a === 'logout') logout(); else if (a === 'xlsx') xlsx();
      else if (a === 'pickjob') pickJob();
      else if (a === 'goopen') { const o = openShift(); if (o) { st.sel = { day: o.prodDay, win: o.period }; C.render(); } }
      else if (a === 'unpick') { (st.picked || []).splice(Number(el.dataset.i), 1); const c = $('#sh_jobs'); if (c) c.innerHTML = chips(); }
      else if (a === 'jobadd' && C.unlocked()) {
        // Zhax 16-12-2026: a lista mostra-se só na língua escolhida; o trabalho novo fica com o mesmo texto nas duas línguas
        const txt = (($('#sj_txt') || {}).value || '').trim();
        if (!txt) { C.toast(C.t('sj_need')); return; }
        jobsList().push({ pt: txt, en: txt }); C.saveSettings(); C.render();
      } else if (a === 'jobrm' && C.unlocked()) { jobsList().splice(Number(el.dataset.i), 1); C.saveSettings(); C.render(); }
    });
    document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('sh_pct')) refreshClose(); });
    document.addEventListener('change', e => {
      if (e.target.id === 'sh_feed') refreshClose();
      if (e.target.dataset && e.target.dataset.scale) { const v = R().num(e.target.value); if (typeof v === 'number' && isFinite(v) && v >= 0) e.target.value = R().fmtScale(v); }   // 0.14.0: 1,234,567
      if (e.target.id === 'sh_day' && e.target.value) { sel().day = e.target.value; C.render(); }
      if (e.target.id === 'sh_win') { sel().win = e.target.value === 'N' ? 'N' : 'D'; C.render(); }
    });
    // Definições (só desbloqueado com o PIN de supervisor): lista dos trabalhos do turno, em português e em inglês
    function jobsEditor() {
      return '<div class="card stack"><h2>' + esc(C.t('sj_title')) + '</h2><p class="small muted">' + esc(C.t('sj_note')) + '</p>' +
        jobsList().map((j, i) => '<div class="row"><span class="grow small">' + esc(jt(j)) + '</span>' +
          '<button type="button" class="btn small" data-sact="jobrm" data-i="' + i + '">' + esc(C.t('sj_rm')) + '</button></div>').join('') +
        '<label>' + esc(C.t('sj_new')) + '<input id="sj_txt"></label>' +
        '<button type="button" class="btn small" data-sact="jobadd">' + esc(C.t('sj_add')) + '</button></div>';
    }
    return { sessionShift, view, issue, issueOut, reload, refreshPlan, jobsEditor, recs: () => st.recs };
  };
})(typeof window !== 'undefined' ? window : this);
