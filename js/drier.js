/* Secador de grão (Zhax 23-12-2026). Milho recebido com humidade alta vai primeiro ao Secador e depois, pelo transportador,
 * para os silos. Aqui segue-se cada carga: entrada no secador (kg e humidade) → saída seca para o silo (kg, humidade, silo).
 * O stock do silo continua a entrar pela Recepção (lote com a classificação); a saída do secador pode ligar-se a esse lote.
 * Registos na loja 'maint': kind 'dryIn' e 'dryOut' (dryOut.inUid = uid da entrada).
 * C: {lang, esc, toast, render, DB, L, who(pin), silos(), lots()}. Eventos próprios: data-dact.
 */
(function (root) {
  'use strict';
  const T = {
    pt: { title: 'Secador — milho húmido', note: 'Milho com humidade alta: entra no Secador e sai seco para o silo pelo transportador. Registe a entrada e depois a saída; o lote da Recepção liga-se à saída.',
      add: 'Entrada no secador', out: 'Saída para o silo', open: 'No secador', closed: 'Últimas cargas secas', none: 'Sem cargas no secador.',
      date: 'Data', time: 'Hora', supplier: 'Fornecedor', guia: 'Guia', plate: 'Matrícula', kgIn: 'Peso húmido (kg)', humIn: 'Humidade à entrada (%)',
      kgOut: 'Peso seco (kg)', humOut: 'Humidade à saída (%)', silo: 'Silo', lot: 'Lote da Recepção (opcional)', notes: 'Notas', pin: 'PIN',
      save: 'Gravar', cancel: 'Cancelar', saved: 'Gravado.', fail: 'Não foi possível gravar.', bad: 'Falta ou inválido', shrink: 'Quebra',
      water: 'Água retirada', inT: 'Entrou', outT: 'Saiu', dryTime: 'Tempo no secador' },
    en: { title: 'Drier — wet maize', note: 'High-moisture maize goes into the Drier and leaves dry to the silo by conveyor. Record the entry, then the exit; the Intake lot links to the exit.',
      add: 'Into the drier', out: 'Out to the silo', open: 'In the drier', closed: 'Latest dried loads', none: 'No loads in the drier.',
      date: 'Date', time: 'Time', supplier: 'Supplier', guia: 'Guia', plate: 'Plate', kgIn: 'Wet weight (kg)', humIn: 'Moisture in (%)',
      kgOut: 'Dry weight (kg)', humOut: 'Moisture out (%)', silo: 'Silo', lot: 'Intake lot (optional)', notes: 'Notes', pin: 'PIN',
      save: 'Save', cancel: 'Cancel', saved: 'Saved.', fail: 'Could not save.', bad: 'Missing or invalid', shrink: 'Shrink',
      water: 'Water removed', inT: 'In', outT: 'Out', dryTime: 'Time in drier' }
  };
  const num = v => { const s = String(v === undefined || v === null ? '' : v).trim().replace(/\s/g, '').replace(',', '.'); if (s === '') return null; const n = Number(s); return isFinite(n) ? n : NaN; };
  const r1 = n => Math.round(n * 10) / 10;

  // Puro: cargas do secador (abertas e fechadas) com quebra e água retirada
  function loads(recs) {
    const R = (recs || []).filter(r => r && !r.test);
    const outs = R.filter(r => r.kind === 'dryOut');
    return R.filter(r => r.kind === 'dryIn').sort((a, b) => b.t - a.t).map(i => {
      const o = outs.filter(x => x.inUid === i.uid).sort((a, b) => b.t - a.t)[0] || null;
      const shrinkKg = o && typeof o.kgOut === 'number' && typeof i.kgIn === 'number' ? Math.round((i.kgIn - o.kgOut) * 1000) / 1000 : null;
      const shrinkPct = shrinkKg !== null && i.kgIn > 0 ? r1(shrinkKg / i.kgIn * 100) : null;
      // perda de água esperada pela humidade: kg × (h1 − h2) ÷ (100 − h2)
      const waterKg = o && typeof i.humIn === 'number' && typeof o.humOut === 'number' && typeof i.kgIn === 'number' && o.humOut < 100 ? Math.round(i.kgIn * (i.humIn - o.humOut) / (100 - o.humOut)) : null;
      return { in: i, out: o, open: !o, shrinkKg, shrinkPct, waterKg, hours: o ? r1((o.t - i.t) / 3600000) : null };
    });
  }
  function validateIn(f) {
    const e = [], kg = num(f.kgIn), h = num(f.humIn);
    if (kg === null || isNaN(kg) || kg <= 0) e.push('kgIn');
    if (h === null || isNaN(h) || h < 0 || h > 60) e.push('humIn');
    return e;
  }
  function validateOut(f) {
    const e = [], kg = num(f.kgOut), h = num(f.humOut);
    if (kg === null || isNaN(kg) || kg <= 0) e.push('kgOut');
    if (h === null || isNaN(h) || h < 0 || h > 60) e.push('humOut');
    if (!String(f.silo || '').trim()) e.push('silo');
    return e;
  }

  root.Drier = function (C) {
    const t = k => (T[C.lang()] || T.pt)[k] || T.pt[k] || k;
    const esc = C.esc, st = { recs: [], form: null };
    const nf = n => n === null || n === undefined ? '—' : String(n).replace('.', ',');
    const fk = n => n === null || n === undefined ? '—' : Math.round(n).toLocaleString('pt-PT');
    async function reload() { try { st.recs = (await C.DB.all('maint')).filter(r => r.kind === 'dryIn' || r.kind === 'dryOut'); } catch (e) { st.recs = []; } }
    const inp = (k, v, x) => '<input data-df="' + k + '" value="' + esc(v === undefined || v === null ? '' : v) + '" ' + (x || '') + '>';
    const lab = (k, h) => '<label>' + esc(t(k)) + h + '</label>';
    function card() {
      const L = loads(st.recs), op = L.filter(x => x.open), cl = L.filter(x => !x.open).slice(0, 10), f = st.form;
      let h = '<div class="card stack"><h2>🔥 ' + esc(t('title')) + '</h2><p class="small muted">' + esc(t('note')) + '</p>';
      if (f && f.kind === 'in') h += '<div class="stack">' + '<div class="grid2">' + lab('supplier', inp('supplier', f.supplier)) + lab('guia', inp('guia', f.guia)) + lab('plate', inp('plate', f.plate)) +
        lab('kgIn', inp('kgIn', f.kgIn, 'inputmode="decimal"')) + lab('humIn', inp('humIn', f.humIn, 'inputmode="decimal"')) + '</div>' + lab('notes', inp('notes', f.notes)) + lab('pin', '<input type="password" maxlength="4" data-df="pin" autocomplete="off">') +
        '<div class="row"><button type="button" class="btn primary" data-dact="savein">' + esc(t('save')) + '</button><button type="button" class="btn" data-dact="cancel">' + esc(t('cancel')) + '</button></div></div>';
      else if (!f) h += '<button type="button" class="btn primary" data-dact="newin">＋ ' + esc(t('add')) + '</button>';
      h += '<div class="lbl strong">' + esc(t('open')) + ' (' + op.length + ')</div>' + (op.length ? op.map(x => {
        const i = x.in, mine = f && f.kind === 'out' && f.inUid === i.uid;
        return '<div class="hold"><b>' + esc(i.date + ' ' + i.time) + '</b> · ' + esc(i.supplier || '—') + (i.guia ? ' · ' + esc(i.guia) : '') + (i.plate ? ' · ' + esc(i.plate) : '') +
          '<br>' + fk(i.kgIn) + ' kg · ' + nf(i.humIn) + ' %' + (i.notes ? ' · ' + esc(i.notes) : '') +
          (mine ? '<div class="stack"><div class="grid2">' + lab('kgOut', inp('kgOut', f.kgOut, 'inputmode="decimal"')) + lab('humOut', inp('humOut', f.humOut, 'inputmode="decimal"')) +
            lab('silo', '<select data-df="silo"><option value="">—</option>' + (C.silos() || []).map(s => '<option value="' + esc(s.id) + '"' + (f.silo === s.id ? ' selected' : '') + '>' + esc(s.id) + '</option>').join('') + '</select>') +
            lab('lot', '<select data-df="lotId"><option value="">—</option>' + recentLots().map(l => '<option value="' + esc(l.id) + '"' + (f.lotId === l.id ? ' selected' : '') + '>' + esc((l.code || l.id).slice(0, 14) + ' · ' + l.date + ' · ' + fk(l.kg) + ' kg · ' + nf(l.hum) + ' %') + '</option>').join('') + '</select>') + '</div>' +
            lab('notes', inp('notes', f.notes)) + lab('pin', '<input type="password" maxlength="4" data-df="pin" autocomplete="off">') +
            '<div class="row"><button type="button" class="btn primary" data-dact="saveout">' + esc(t('save')) + '</button><button type="button" class="btn" data-dact="cancel">' + esc(t('cancel')) + '</button></div></div>'
            : (f ? '' : ' <button type="button" class="btn small" data-dact="newout" data-uid="' + esc(i.uid) + '">' + esc(t('out')) + '</button>')) + '</div>';
      }).join('') : '<p class="small muted">' + esc(t('none')) + '</p>');
      if (cl.length) h += '<div class="lbl strong">' + esc(t('closed')) + '</div><div style="overflow-x:auto"><table class="tbl small"><tr><th>' + esc(t('inT')) + '</th><th class="n">kg</th><th class="n">%</th><th>' + esc(t('outT')) + '</th><th class="n">kg</th><th class="n">%</th><th>' + esc(t('silo')) + '</th><th class="n">' + esc(t('shrink')) + '</th><th class="n">' + esc(t('water')) + '</th></tr>' +
        cl.map(x => '<tr><td>' + esc(x.in.date + ' ' + x.in.time) + '<br><span class="muted">' + esc(x.in.supplier || '') + '</span></td><td class="n">' + fk(x.in.kgIn) + '</td><td class="n">' + nf(x.in.humIn) + '</td><td>' + esc(x.out.date + ' ' + x.out.time) + (x.out.lotCode ? '<br><span class="muted">' + esc(x.out.lotCode) + '</span>' : '') + '</td><td class="n">' + fk(x.out.kgOut) + '</td><td class="n">' + nf(x.out.humOut) + '</td><td>' + esc(x.out.silo) + '</td><td class="n">' + fk(x.shrinkKg) + ' kg<br>' + nf(x.shrinkPct) + ' %</td><td class="n">' + fk(x.waterKg) + ' kg</td></tr>').join('') + '</table></div>';
      return h + '</div>';
    }
    function recentLots() {
      const since = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10), used = st.recs.filter(r => r.kind === 'dryOut' && r.lotId).map(r => r.lotId);
      return (C.lots() || []).filter(l => !l.cancelled && !l.test && l.cereal === 'Milho' && (l.date || '') >= since && used.indexOf(l.id) < 0).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    }
    function grab() { document.querySelectorAll('[data-df]').forEach(el => { if (st.form && el.dataset.df !== 'pin') st.form[el.dataset.df] = el.value; }); }
    async function save(rec) {
      const now = new Date();
      Object.assign(rec, { date: C.L.today(now), time: C.L.nowTime(now), t: now.getTime() });
      try { await C.DB.add('maint', rec); } catch (e) { C.toast(t('fail')); return; }
      st.form = null; await reload(); C.toast(t('saved')); C.render();
    }
    document.addEventListener('change', e => {
      if (!st.form || !e.target.dataset || e.target.dataset.df !== 'lotId') return;
      grab(); const l = (C.lots() || []).find(x => x.id === st.form.lotId);
      if (l) { if (!st.form.kgOut) st.form.kgOut = l.kg; if (!st.form.humOut && l.hum !== null && l.hum !== undefined) st.form.humOut = l.hum; if (!st.form.silo && (l.dest || [])[0]) st.form.silo = typeof l.dest[0] === 'string' ? l.dest[0] : (l.dest[0].silo || ''); C.render(); }
    });
    document.addEventListener('click', async e => {
      const el = e.target.closest('[data-dact]'); if (!el) return;
      const a = el.dataset.dact;
      if (a === 'newin') { st.form = { kind: 'in' }; C.render(); return; }
      if (a === 'newout') { st.form = { kind: 'out', inUid: el.dataset.uid }; C.render(); return; }
      if (a === 'cancel') { st.form = null; C.render(); return; }
      const pinEl = document.querySelector('[data-df="pin"]'), pin = pinEl ? pinEl.value : '';
      grab(); const f = st.form; if (!f) return;
      if (a === 'savein') {
        const er = validateIn(f); if (er.length) { C.toast(t('bad') + ': ' + er.map(t).join(', ')); return; }
        const w = await C.who(pin); if (!w) return;
        await save({ kind: 'dryIn', supplier: String(f.supplier || '').trim(), guia: String(f.guia || '').trim(), plate: String(f.plate || '').trim(), kgIn: num(f.kgIn), humIn: num(f.humIn), notes: String(f.notes || '').trim(), by: w.title, role: w.role });
      }
      if (a === 'saveout') {
        const er = validateOut(f); if (er.length) { C.toast(t('bad') + ': ' + er.map(t).join(', ')); return; }
        const w = await C.who(pin); if (!w) return;
        const l = f.lotId ? (C.lots() || []).find(x => x.id === f.lotId) : null;
        await save({ kind: 'dryOut', inUid: f.inUid, kgOut: num(f.kgOut), humOut: num(f.humOut), silo: f.silo, lotId: l ? l.id : '', lotCode: l ? (l.code || l.id) : '', notes: String(f.notes || '').trim(), by: w.title, role: w.role });
      }
    });
    return { card, reload, loads: () => loads(st.recs) };
  };
  root.Drier.loads = loads; root.Drier.validateIn = validateIn; root.Drier.validateOut = validateOut;
  if (typeof module !== 'undefined' && module.exports) module.exports = { loads, validateIn, validateOut };
})(typeof window !== 'undefined' ? window : globalThis);
