// Produção → Paragens da FMO - Silo Cereais (v0.21.0, Zhax 27-11-2026): como as Paragens da Moagem de Milho v2.27.0.
// Tipo (mecânica, eléctrica, processo, planeada, outra) → lista de códigos do Downtime Codes v3 → início, fim e duração →
// intervenção, consumíveis e comentários → PIN do chefe de turno (ou dos quatro de cima). Gravado na loja 'maint' como kind 'stop'
// com src 'prod' (o mesmo registo que o pipeline já lê); aparece também em Manutenção → Avarias.
// C: {lang, esc, toast, render, DB, L, who(pin) → Promise<{role,title}|null>, codes(), codesSource(), shiftNow(), crewOf(day, period), lines()}
(function (root) {
  'use strict';
  const T = {
    pt: { title: 'Paragens', newStop: 'Nova paragem', kind: 'Tipo', code: 'Código (Downtime Codes v3)', line: 'Área', equipment: 'Equipamento',
      byKind: 'Duração total por tipo', count: 'N.º', total: 'Total', start: 'Início', end: 'Fim', dur: 'Duração (min)', desc: 'O que aconteceu', action: 'Intervenção feita', cons: 'Consumíveis usados', comments: 'Comentários',
      pin: 'PIN', save: 'Gravar', cancel: 'Cancelar', none: 'Sem paragens neste turno.', list: 'Paragens do turno', saved: 'Gravado.', fail: 'Erro ao gravar',
      need: 'Preencha: tipo, código, início, fim e o que aconteceu', badTime: 'Hora inválida', day: 'Dia de produção', period: 'Turno', pD: 'Dia 07–19', pN: 'Noite 19–07', crew: 'Turma',
      k_mechanical: 'Mecânica', k_electrical: 'Eléctrica', k_process: 'Processo', k_planned: 'Planeada', k_other: 'Outra', fromMaint: 'registada na Manutenção', state: 'Estado', pending: 'Em curso (sem hora de fim)', done: 'Terminada (hora de fim)', running: 'Em curso desde {h}', fromPrev: 'vem do turno anterior', carried: 'Pendente no fim do turno: continua no turno seguinte.', finish: 'Terminar', runTitle: 'Paragens em curso', pendingNext: 'Pendente (passa ao turno seguinte)', runPick: 'Escolha «Terminada» ou «Pendente» para a paragem em curso', needStart: 'Preencha: tipo, código, início e o que aconteceu', runSaved: 'Paragem em curso gravada. Registe o fim quando terminar (ou no logout).' },
    en: { title: 'Stoppages', newStop: 'New stoppage', kind: 'Type', code: 'Code (Downtime Codes v3)', line: 'Area', equipment: 'Equipment',
      byKind: 'Total duration by type', count: 'No.', total: 'Total', start: 'Start', end: 'Finish', dur: 'Duration (min)', desc: 'What happened', action: 'Intervention done', cons: 'Consumables used', comments: 'Comments',
      pin: 'PIN', save: 'Save', cancel: 'Cancel', none: 'No stoppages this shift.', list: 'Shift stoppages', saved: 'Saved.', fail: 'Save failed',
      need: 'Fill in: type, code, start, finish and what happened', badTime: 'Invalid time', day: 'Production day', period: 'Shift', pD: 'Day 07–19', pN: 'Night 19–07', crew: 'Crew',
      k_mechanical: 'Mechanical', k_electrical: 'Electrical', k_process: 'Process', k_planned: 'Planned', k_other: 'Other', fromMaint: 'recorded in Maintenance', state: 'Status', pending: 'In progress (no finish time)', done: 'Done (finish time)', running: 'In progress since {h}', fromPrev: 'from the previous shift', carried: 'Pending at the end of the shift: continues in the next shift.', finish: 'Finish', runTitle: 'Stoppages in progress', pendingNext: 'Pending (moves to the next shift)', runPick: 'Choose «Done» or «Pending» for the stoppage in progress', needStart: 'Fill in: type, code, start and what happened', runSaved: 'Stoppage in progress saved. Record the finish when it ends (or at logout).' }
  };
  root.ProdStops = function (C) {
    const M = root.Maint;
    const st = { form: null, recs: [], sh: null };
    const t = k => (T[C.lang()] || T.pt)[k] || T.pt[k] || k;
    const esc = C.esc, $ = s => document.querySelector(s);
    const sh = () => st.sh || (st.sh = C.shiftNow());
    async function reload() { try { st.recs = await C.DB.all('maint'); } catch (e) { st.recs = []; } }
    const opt = (v, cur, lab) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(lab) + '</option>';
    // hora dentro do turno escolhido (07–19 ou 19–07) → ms locais
    function shiftMs(day, period, hm) {
      if (!/^\d{2}:\d{2}$/.test(hm || '')) return null;
      const h = Number(hm.slice(0, 2)), d = new Date(day + 'T' + hm + ':00');
      if (isNaN(d)) return null;
      if (period === 'N' && h < 7) d.setDate(d.getDate() + 1);
      return d.getTime();
    }
    function view() {
      const s = sh(), f = st.form;
      const list = M.effective(st.recs).filter(r => r.kind === 'stop' && r.prodDay === s.day && r.period === s.period).sort((a, b) => (a.startT || a.t) - (b.startT || b.t));
      let h = '<div class="card stack"><h2>' + esc(t('title')) + '</h2><div class="grid2"><label>' + esc(t('day')) + '<input type="date" id="ps_day" value="' + esc(s.day) + '"></label>' +
        '<label>' + esc(t('period')) + '<select id="ps_per">' + opt('D', s.period, t('pD')) + opt('N', s.period, t('pN')) + '</select></label></div>' +
        '<p class="small muted">' + esc(t('crew')) + ' ' + esc(C.crewOf(s.day, s.period) || '—') + '</p></div>';
      if (f) {
        const codes = f.stopKind ? M.codesForKind(f.stopKind, C.codes()) : [];
        const dur = M.minsBetween(f.startTime, f.endTime);
        h += '<div class="card stack"><h2>' + esc(t('newStop')) + '</h2><div class="grid2">' +
          '<label>' + esc(t('kind')) + ' *<select data-pf="stopKind"><option value="">—</option>' + M.STOP_KINDS.map(k => opt(k, f.stopKind, t('k_' + k))).join('') + '</select></label>' +
          '<label>' + esc(t('code')) + ' *<select data-pf="code"' + (f.stopKind ? '' : ' disabled') + '><option value="">—</option>' + codes.map(c => opt(c.code, f.code, c.code + ' ' + c.name)).join('') + '</select></label>' +
          '<label>' + esc(t('line')) + '<select data-pf="lineId"><option value="">—</option>' + C.lines().map(l => opt(l.id, f.lineId, l.name)).join('') + '</select></label>' +
          '<label>' + esc(t('equipment')) + '<input data-pf="equipment" value="' + esc(f.equipment) + '"></label>' +
          '<label>' + esc(t('start')) + ' *<input type="time" data-pf="startTime" value="' + esc(f.startTime) + '"></label>' +
          '<label>' + esc(t('state')) + ' *<select data-pf="state">' + opt('pending', f.state, t('pending')) + opt('done', f.state, t('done')) + '</select></label>' +
          (f.state === 'done' ? '<label>' + esc(t('end')) + ' *<input type="time" data-pf="endTime" value="' + esc(f.endTime) + '"></label>' : '') +
          '<label>' + esc(t('dur')) + '<input id="ps_dur" readonly tabindex="-1" value="' + esc(dur === null ? '—' : String(dur)) + '"></label></div>' +
          '<label>' + esc(t('desc')) + ' *<textarea rows="2" data-pf="description">' + esc(f.description) + '</textarea></label>' +
          '<label>' + esc(t('action')) + '<textarea rows="2" data-pf="action">' + esc(f.action) + '</textarea></label>' +
          '<label>' + esc(t('cons')) + '<textarea rows="2" data-pf="consumables">' + esc(f.consumables) + '</textarea></label>' +
          '<label>' + esc(t('comments')) + '<textarea rows="2" data-pf="comments">' + esc(f.comments) + '</textarea></label>' +
          '<label>' + esc(t('pin')) + ' *<input type="password" maxlength="4" autocomplete="off" id="ps_pin"></label>' +
          '<div class="grid2"><button type="button" class="btn" data-psact="cancel">' + esc(t('cancel')) + '</button><button type="button" class="btn primary" data-psact="save">' + esc(t('save')) + '</button></div></div>';
      } else h += '<button type="button" class="btn primary block" data-psact="new">＋ ' + esc(t('newStop')) + '</button>';
      const tot = list.reduce((a, r) => a + (Number(r.durationMin) || 0), 0);
      h += '<div class="card stack"><h2>' + esc(t('list')) + ' · ' + tot + ' min</h2>' + (list.length ? list.map(r =>
        (isRunning(r) ? '<div class="banner warn small"><b>' + esc(t('running', { h: hm(r.firstStartT || r.startT) })) + '</b>' + (r.continues ? ' (' + esc(t('fromPrev')) + ')' : '') + '</div>' +
          (st.fin === r.uid ? '<div class="grid2"><label>' + esc(t('end')) + ' *<input type="time" id="ps_finend" value="' + esc(C.L.nowTime(new Date())) + '"></label><label>' + esc(t('pin')) + ' *<input type="password" maxlength="4" autocomplete="off" id="ps_finpin"></label></div>' +
            '<div class="grid2"><button type="button" class="btn" data-psact="fincancel">' + esc(t('cancel')) + '</button><button type="button" class="btn primary" data-psact="finsave" data-uid="' + esc(r.uid) + '">' + esc(t('save')) + '</button></div>'
            : '<button type="button" class="btn small primary" data-psact="fin" data-uid="' + esc(r.uid) + '">' + esc(t('finish')) + '</button>') : '') +
        (r.carried ? '<div class="small muted">' + esc(t('carried')) + '</div>' : '') +
        '<div class="small"><b>' + esc((r.code || '') + ' ' + ((r.codeInfo && r.codeInfo.name) || '')) + '</b> · ' + esc(String(r.durationMin === null || r.durationMin === undefined ? '—' : r.durationMin)) + ' min' +
        (r.stopKind ? ' · ' + esc(t('k_' + r.stopKind)) : '') + (r.equipment ? ' · ' + esc(r.equipment) : '') + '<br>' + esc(r.description || '') +
        (r.action ? '<br><span class="muted">' + esc(t('action')) + ': ' + esc(r.action) + '</span>' : '') + (r.consumables ? '<br><span class="muted">' + esc(t('cons')) + ': ' + esc(r.consumables) + '</span>' : '') +
        '<br><span class="muted">' + esc(C.L.nowTime(new Date(r.t))) + ' · ' + esc(r.by || '') + (r.src === 'prod' ? '' : ' · ' + esc(t('fromMaint'))) + '</span></div>').join('<hr>') : '<p class="small muted">' + esc(t('none')) + '</p>') + '</div>';
      // wsl (Zhax, 08-12-2026): no fim do turno, duração total por tipo de paragem
      const byK = {}; list.forEach(r => { const k = M.STOP_KINDS.indexOf(r.stopKind) >= 0 ? r.stopKind : 'other'; byK[k] = byK[k] || { n: 0, min: 0 }; byK[k].n++; byK[k].min += Number(r.durationMin) || 0; });
      const ks = M.STOP_KINDS.filter(k => byK[k]);
      h += '<div class="card stack"><h2>' + esc(t('byKind')) + '</h2>' + (ks.length ? '<div class="tablewrap"><table class="tbl small"><tr><th>' + esc(t('kind')) + '</th><th>' + esc(t('count')) + '</th><th>min</th></tr>' +
        ks.map(k => '<tr><td>' + esc(t('k_' + k)) + '</td><td class="n">' + byK[k].n + '</td><td class="n">' + byK[k].min + '</td></tr>').join('') +
        '<tr><td><b>' + esc(t('total')) + '</b></td><td class="n"><b>' + list.length + '</b></td><td class="n"><b>' + tot + '</b></td></tr></table></div>' : '<p class="small muted">' + esc(t('none')) + '</p>') + '</div>';
      return h;
    }
    async function save() {
      const f = st.form, s = sh();
      const dur = M.minsBetween(f.startTime, f.endTime);
      const pending = f.state !== 'done';   // Zhax 16-12-2026: em curso → só o início; o fim entra depois (ou no logout)
      if (!f.stopKind || !f.code || !f.startTime || (!pending && !f.endTime) || !String(f.description || '').trim()) { C.toast(t(pending ? 'needStart' : 'need')); return; }
      const e = M.validateStop(Object.assign({}, f, { by: 'x' }, pending ? { endTime: undefined, durationMin: 1 } : {}), C.codes());   // em curso: sem fim nem duração
      if (e.length) { C.toast(t('need')); return; }
      const startT = shiftMs(s.day, s.period, f.startTime);
      if (startT === null || (!pending && dur === null)) { C.toast(t('badTime')); return; }
      const w = await C.who(($('#ps_pin') || {}).value); if (!w) return;
      const c = M.findCode(f.code, C.codes()), now = Date.now();
      const rec = { uid: (root.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'ps' + now.toString(36) + Math.random().toString(36).slice(2, 8),
        kind: 'stop', src: 'prod', prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period), t: now, date: C.L.today(new Date(now)), time: C.L.nowTime(new Date(now)),
        stopKind: f.stopKind, category: M.catOfCode(f.code), code: f.code, codeInfo: { code: c.code, name: c.name, tier3: c.tier3 || null, oee: c.oee || null, source: C.codesSource() },
        lineId: f.lineId || null, equipment: String(f.equipment || '').trim(), startT, endT: pending ? null : startT + dur * 60000, durationMin: pending ? null : dur, running: pending,
        description: String(f.description).trim(), action: String(f.action || '').trim(), consumables: String(f.consumables || '').trim(), comments: String(f.comments || '').trim(), by: w.title, role: w.role };
      try { await C.DB.add('maint', rec); } catch (err) { C.toast(t('fail')); return; }
      st.form = null; await reload(); C.toast(t(pending ? 'runSaved' : 'saved')); C.render();
    }
    // ----- Zhax 16-12-2026: paragens em curso — terminar, ou no logout «terminada» / «pendente» (passa ao turno seguinte) -----
    const isRunning = r => !!(r && r.running && (r.endT === null || r.endT === undefined));
    const hm = ms => { const d = new Date(ms); return isNaN(d) ? '—' : C.L.today(d).split('-').reverse().slice(0, 2).join('/') + ' ' + C.L.nowTime(d); };
    function shiftEnd(day, period) { const d = new Date(day + 'T' + (period === 'N' ? '07:00' : '19:00') + ':00'); if (period === 'N') d.setDate(d.getDate() + 1); return d.getTime(); }
    function nextShift(day, period) { if (period === 'D') return { day, period: 'N' }; const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + 1); return { day: C.L.today(d), period: 'D' }; }
    const runningOf = (day, period) => M.effective(st.recs).filter(r => r.kind === 'stop' && isRunning(r) && r.prodDay === day && r.period === period);
    function finished(r, endT) {
      if (!isFinite(endT) || endT < r.startT || endT - r.startT > 24 * 3600000) return null;
      return Object.assign({}, r, { endT, durationMin: Math.round((endT - r.startT) / 60000), running: false });
    }
    function carried(r, day, period) {
      const end = shiftEnd(day, period), nx = nextShift(day, period), now = Date.now();
      const closed = finished(r, Math.max(end, r.startT)); if (!closed) return null;
      const uid = (root.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'ps' + now.toString(36) + Math.random().toString(36).slice(2, 8);
      closed.carried = true; closed.carriedTo = uid;
      const next = Object.assign({}, r, { uid, prodDay: nx.day, period: nx.period, shift: nx.day + '/' + nx.period, crew: C.crewOf(nx.day, nx.period), t: end, startT: end, endT: null, durationMin: null,
        running: true, continues: r.uid, firstStartT: r.firstStartT || r.startT });
      delete next.carried; delete next.carriedTo;
      return [closed, next];
    }
    function logoutHtml(day, period) {
      const R = runningOf(day, period); if (!R.length) return '';
      return '<div class="lbl strong">' + esc(t('runTitle')) + ' *</div>' + R.map(r => '<div class="small"><b>' + esc(r.code || '') + '</b> ' + esc(r.description || '') + ' · ' + esc(t('running', { h: hm(r.firstStartT || r.startT) })) + '</div>' +
        '<div class="grid2"><label>' + esc(t('state')) + '<select class="ps_lo" data-uid="' + esc(r.uid) + '"><option value="">—</option>' + opt('done', '', t('done')) + opt('pending', '', t('pendingNext')) + '</select></label>' +
        '<label>' + esc(t('end')) + '<input type="time" class="ps_loend" data-uid="' + esc(r.uid) + '" value="' + esc(C.L.nowTime(new Date(Math.min(Date.now(), shiftEnd(day, period) - 60000)))) + '"></label></div>').join('');
    }
    // devolve {ops} (para DB.batch) ou {err}
    function logoutOps(day, period) {
      const ops = [];
      for (const r of runningOf(day, period)) {
        const v = (document.querySelector('.ps_lo[data-uid="' + r.uid + '"]') || {}).value || '';
        if (v === 'done') {
          const endT = shiftMs(day, period, (document.querySelector('.ps_loend[data-uid="' + r.uid + '"]') || {}).value || '');
          const fin = endT !== null && endT <= Date.now() + 5 * 60000 ? finished(r, endT) : null;
          if (!fin) return { err: t('badTime') + ': ' + (r.code || '') };
          ops.push({ store: 'maint', obj: fin, put: true });
        } else if (v === 'pending') {
          const c = carried(r, day, period); if (!c) return { err: t('badTime') + ': ' + (r.code || '') };
          ops.push({ store: 'maint', obj: c[0], put: true }, { store: 'maint', obj: c[1] });
        } else return { err: t('runPick') + ': ' + (r.code || '') + ' ' + (r.description || '') };
      }
      return { ops };
    }
    async function applyOps(ops) { if (ops && ops.length) { await C.DB.addMany(ops); await reload(); } }
    async function finSave(uid) {
      const r = runningOf(sh().day, sh().period).find(x => x.uid === uid) || M.effective(st.recs).find(x => x.uid === uid); if (!r) return;
      const endT = shiftMs(r.prodDay, r.period, ($('#ps_finend') || {}).value || '');
      const fin = endT !== null && endT <= Date.now() + 5 * 60000 ? finished(r, endT) : null;
      if (!fin) { C.toast(t('badTime')); return; }
      const w = await C.who(($('#ps_finpin') || {}).value); if (!w) return;
      try { await C.DB.put('maint', Object.assign(fin, { finishedBy: w.title })); } catch (err) { C.toast(t('fail')); return; }
      st.fin = null; await reload(); C.toast(t('saved')); C.render();
    }
    document.addEventListener('click', ev => {
      const el = ev.target.closest('[data-psact]'); if (!el) return;
      const a = el.dataset.psact;
      if (a === 'new') { st.form = { stopKind: '', code: '', lineId: '', equipment: '', startTime: '', endTime: '', description: '', action: '', consumables: '', comments: '', state: 'pending' }; C.render(); }
      else if (a === 'fin') { st.fin = el.dataset.uid; C.render(); }
      else if (a === 'fincancel') { st.fin = null; C.render(); }
      else if (a === 'finsave') finSave(el.dataset.uid);
      else if (a === 'cancel') { st.form = null; C.render(); }
      else if (a === 'save') save();
    });
    document.addEventListener('input', ev => {
      const k = ev.target.dataset && ev.target.dataset.pf; if (!k || !st.form) return;
      st.form[k] = ev.target.value;
      if (k === 'startTime' || k === 'endTime') { const d = M.minsBetween(st.form.startTime, st.form.endTime), o = $('#ps_dur'); if (o) o.value = d === null ? '—' : String(d); }
    });
    document.addEventListener('change', ev => {
      const k = ev.target.dataset && ev.target.dataset.pf;
      if (k && st.form) { st.form[k] = ev.target.value; if (k === 'stopKind') { st.form.code = ''; C.render(); } if (k === 'state') C.render(); return; }
      if (ev.target.id === 'ps_day' && ev.target.value) { sh().day = ev.target.value; C.render(); }
      if (ev.target.id === 'ps_per') { sh().period = ev.target.value === 'N' ? 'N' : 'D'; C.render(); }
    });
    return { view, reload, t, runningOf, logoutHtml, logoutOps, applyOps };
  };
})(typeof window !== 'undefined' ? window : this);
