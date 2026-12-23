/* Moagem — Registos v0.3.0: interface. Sem frameworks, para manter simples de manter.
   Recepção com classificação por graus (SOP-OPS-001), silos com capacidade, descarga em sequência,
   inspecções periódicas e autorização por PIN do supervisor. */
(function () {
  'use strict';
  const t = function (k, v) { let s = I18n.t(k); if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; };   // 0.19.0: com valores {x}
  const tf = function (k, v) { let s = I18n.t(k); Object.keys(v || {}).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; };   // 0.12.1
  const dxMsg = function (r) { return r.code ? tf('dx_' + r.code, { s: r.status }) : r.msg; };
  const L = window.Logic;
  const $ = function (sel, el) { return (el || document).querySelector(sel); };
  const esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const loc = function () { return I18n.lang === 'pt' ? 'pt-PT' : 'en-GB'; };
  const fmtNum = function (n, d) { return (n === null || n === undefined || isNaN(n)) ? '—' : Number(n).toLocaleString(loc(), { maximumFractionDigits: d === undefined ? 2 : d }); };
  const fmt1 = function (n) { return (n === null || n === undefined || isNaN(n)) ? '—' : Number(n).toLocaleString(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  const fmtKg = function (n) { return fmtNum(n, 0) + ' kg'; };
  // Quantidades em kg sem casas decimais (arredondadas) / whole kg only
  const roundKg = function (v) { return v === null || v === undefined || isNaN(v) ? v : Math.round(v); };
  const lt = function (iso) { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : L.today(d) + ' ' + L.nowTime(d); }; // hora local / local time
  const clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  const CEREALS = ['Milho', 'Trigo', 'Arroz'];
  const CER_KEY = { Milho: 'maize', Trigo: 'wheat', Arroz: 'rice' };
  const COLOURS = ['Amarelo', 'Branco'];
  const SILO_GRADES = ['G1', 'G2', 'OFF', 'PRI'];
  const ACCEPT_GRADES = ['G1', 'G2', 'OFF', 'PRI'];
  const ODOURS = ['N', 'MUSTY', 'SOUR', 'VISIBLE', 'BRIDGE'];
  const DISPS = ['RELEASE_NORMAL', 'RELEASE_PRIORITY', 'SEGREGATE', 'REJECT'];
  // SOP-OPS-002 Rev 0.1, Tabelas 5.1–5.3 e §5.5
  const SOP_STORE = { moist: ['13.00', '13.50', '14.00', '15.00'], temp: ['25.0', '30.0', '35.0', '40.0'], dt: ['2.0', '3.0'], shifts: ['07:00', '19:00'], weeklyDays: '7', amberRounds: '2', clearShifts: '3' };
  const PLABEL = { hum: 'moisture', brk: 'broken', fm: 'foreign', dis: 'diseased', sw: 'sw', fat: 'fat', afla: 'afla', don: 'don', fum: 'fum' };
  // Limites do SOP-OPS-001 Rev 1.0, §7 (matriz de classificação do milho)
  const SOP_MAIZE = { hum: ['13.0', '14.0', '15.0'], brk: ['3.0', '6.0', '10.0'], fm: ['1.0', '2.0', '3.0'], dis: ['0.5', '1.0', '2.0'], sw: ['72', '68', '64'], humLow: '12.5' };
  const blankG = function () { return { hum: ['', '', ''], brk: ['', '', ''], fm: ['', '', ''], dis: ['', '', ''], sw: ['', '', ''], humLow: '' }; };
  const blankM = function () { return { afla: '', don: '', fum: '', aflaRequired: false, donRequired: false, fumRequired: false }; };

  function defaults() {
    return {
      lang: 'pt', millName: '', site: '', operator: '', silos: [], suppliers: [],
      grading: { Milho: clone(SOP_MAIZE), Trigo: blankG(), Arroz: blankG() },
      myco: { Milho: blankM(), Trigo: blankM(), Arroz: blankM() },
      st: clone(SOP_STORE),
      pin: null, rolePins: {}, lastBackup: null, schema: 4
    };
  }
  // Migração das definições v0.1 / migrate v0.1 settings
  function migrate(saved) {
    const s = Object.assign(defaults(), saved || {});
    const d = defaults();
    CEREALS.forEach(function (c) {
      s.grading[c] = Object.assign(d.grading[c], (saved && saved.grading && saved.grading[c]) || {});
      s.myco[c] = Object.assign(d.myco[c], (saved && saved.myco && saved.myco[c]) || {});
    });
    if (saved && saved.limits && !saved.myco) {
      const old = { Milho: saved.limits.Milho, Trigo: saved.limits.Trigo };
      Object.keys(old).forEach(function (c) { if (old[c]) L.MYCO.forEach(function (k) { s.myco[c][k] = old[c][k] || ''; s.myco[c][k + 'Required'] = !!old[c][k + 'Required']; }); });
      delete s.limits;
    }
    const sn = L.normalizeSilos((s.silos || []).map(function (x) { return { id: x.id, cap: x.cap || '', cereal: x.cereal || '', colour: x.colour || '', grade: x.grade || '', points: x.points || '1' }; }));
    s.silos = sn.silos;
    S.siloReport = sn;
    s.st = Object.assign(d.st, s.st || {});
    delete s.insp;
    s.schema = 4;
    return s;
  }

  const S = { tab: 'home', session: null, sub: { prod: 'shift', qc: 'monit', report: 'prod' }, settings: null, lots: [], events: [], mon: [], sev: [], form: null, sheet: null, unlocked: false, q: '' };

  // ---------------- carregar / load ----------------
  function load() {
    return Promise.all([DB.all('lots'), DB.all('events'), DB.all('monitor'), DB.all('sevents'), DB.getSetting('main', null)]).then(function (r) {
      S.lots = r[0].sort(L.lotOrder);
      S.events = r[1];
      S.mon = r[2];
      S.sev = r[3];
      S.settings = migrate(r[4]);
      I18n.set(S.settings.lang); loadSession();
      // Lotes antigos (chave = código REC): chave passa a UUID; código guardado. Snapshot antes de qualquer alteração
      const origLots = S.lots, origEvents = S.events, lotMap = {}, lotItems = [];
      S.lots = origLots.map(function (l) {
        if (l.code) return l;
        const u = L.lotUpgrade(l, L.newUid());
        lotMap[u.oldId] = u.newId;
        lotItems.push({ store: 'lots', obj: u.lot, put: true }, { store: 'lots', del: u.oldId });
        return u.lot;
      });
      if (Object.keys(lotMap).length) lotItems.unshift({ store: 'settings', obj: { key: 'pre_lot_uuid_snapshot', value: { takenAt: new Date().toISOString(), lots: origLots, events: origEvents } }, put: true });
      let needSave = false;
      // v0.21.0 (Zhax, 27-11-2026): PIN por função; o PIN de supervisor e os PIN dos chefes (com nome) são apagados uma vez
      if (!S.settings.pinReset021) { S.settings.pin = null; delete S.settings.leaders; S.settings.rolePins = {}; S.settings.pinReset021 = true; needSave = true; }
      if (!S.settings.deviceId) { S.settings.deviceId = L.newUid().replace(/-/g, '').slice(0, 12); needSave = true; }
      DB.setDevice(S.settings.deviceId); syncCtx();
      // Migração por registo: renomeia silos (S1→S01) e atribui uid/deviceId a registos antigos; tudo numa transacção
      const rep = S.siloReport, idMap = rep ? rep.idMap : {}, items = [];
      lotItems.forEach(function (i) { items.push(i); });
      [['lots', S.lots], ['events', S.events], ['monitor', S.mon], ['sevents', S.sev]].forEach(function (pair) {
        pair[1].forEach(function (rec) {
          const u = L.upgradeRecord(pair[0], rec, pair[0] === 'lots' ? {} : idMap, S.settings.deviceId, undefined, lotMap);
          if (u.changed) items.push({ store: pair[0], obj: u.rec, put: true });
        });
      });
      if (!items.length && !needSave) return null;
      return (items.length ? DB.addMany(items) : Promise.resolve()).then(saveSettings).then(function () { return load(); });
    });
  }
  // Zhax 18-12-2026: turno aberto neste telemóvel (login sem logout); sem ele, o turno pela hora
  function sessionS() { try { return SU && SU.sessionShift ? SU.sessionShift() : null; } catch (e) { return null; } }   // SU ainda não criado → sem turno aberto
  function shiftNowS() { const ss = sessionS(); if (ss) return { day: ss.day, period: ss.period }; const sh = L.shiftOf(L.today(), L.nowTime()); return { day: sh.date, period: sh.window }; }
  function saveSettings() { syncCtx(); return DB.setSetting('main', S.settings); }   // o contexto (operador, turma, teste) acompanha sempre as Definições
  // Contexto dos registos novos (dispositivo, ID do operador, modo de teste, inícios de turno)
  function syncCtx() {
    DB.setContext({ deviceId: S.settings.deviceId, operatorId: S.settings.operatorId || null, test: !!S.settings.testMode,
      starts: (S.settings.st && S.settings.st.shifts) || null, session: sessionS });
  }
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }

  // ---------------- PIN por função (v0.21.0, Zhax 27-11-2026) ----------------
  // O mesmo modelo da FMO - Moagem de Milho v2.27.0 (js/roles.js): sem PIN é só leitura; cada gravação pede o PIN de uma função
  // com direito nessa secção; o registo grava o título da função (sem nomes). Os PIN antigos (supervisor e chefes com nome) foram
  // apagados uma vez (pinReset021). Nota: o PIN fica (em resumo SHA-256) neste telemóvel. Impede alterações casuais; não é segurança forte.
  const LOCK_KEY = 'grain-mgt.pinLock.v1';
  function sha256(str) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('nocrypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (b) {
      return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    });
  }
  let pinLock = (function () { try { return JSON.parse(localStorage.getItem(LOCK_KEY) || 'null') || { fails: 0, until: 0 }; } catch (e) { return { fails: 0, until: 0 }; } })();
  const RP = window.Roles.make({ sha: sha256, pins: function () { return (S.settings && S.settings.rolePins) || {}; }, lock: function () { return pinLock; },
    setLock: function (l) { pinLock = l; try { localStorage.setItem(LOCK_KEY, JSON.stringify(l)); } catch (e) { /* só em memória */ } }, lang: function () { return I18n.lang; } });
  // → Promise<{role, title} | null>; mostra a mensagem quando o PIN não serve
  function gate(scope, pin) { return sessWho(pin, scope).then(function (w) { if (w.err) { toast(w.err); return null; } S.settings.operator = w.title; return w; }); }
  // ----- sessão (Início), wsl (Zhax, 08-12-2026), como na Moagem de Milho: login com função + PIN; com sessão os registos não pedem PIN
  // e gravam o título da função; as secções sem direito ficam só leitura. Termina ao fim de 30 min sem uso ou na mudança de turno.
  // Decisões dos quatro de cima ('top') e Definições pedem sempre o PIN escrito. Fica só neste telemóvel.
  const SESSION_IDLE = 10 * 60000, SESSION_KEY = 'fmo.grain.session', FRESH_SCOPES = ['top', 'settings', 'admin'];
  const ROLE_GROUPS = { mgmt: ['pm', 'head', 'chief'], sup: ['sup'], leader: window.Roles.LEAD, maint: window.Roles.MLEAD, qc: window.Roles.QC, fssc: window.Roles.FSSC, admin: window.Roles.ADMIN };
  const TAB_SCOPE = { prod: 'prod', qc: 'qc', maint: 'maint', fssc: 'fssc' };
  const shiftKey = function () { const sh = L.shiftOf(L.today(), L.nowTime()); return sh.date + '/' + sh.window; };
  const rolePins = function () { return (S.settings && S.settings.rolePins) || {}; };
  const noPins = function () { return !window.Roles.ALL.some(function (k) { return rolePins()[k]; }); };
  function loadSession() { try { S.session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { S.session = null; } }
  function saveSession() { try { if (S.session) localStorage.setItem(SESSION_KEY, JSON.stringify(S.session)); else localStorage.removeItem(SESSION_KEY); } catch (e) { /* só memória */ } }
  function sessionOk() {
    const x = S.session;
    if (x && (Date.now() - x.last > SESSION_IDLE || x.shift !== shiftKey() || !rolePins()[x.role])) { S.session = null; saveSession(); }
    return !!S.session;
  }
  function touchSession() { if (S.session) { S.session.last = Date.now(); saveSession(); } }
  // Zhax 16-12-2026: escrever também conta como uso; ao fim de 10 min sem uso o ecrã volta a pedir o login
  document.addEventListener('input', function () { if (S.session && sessionOk()) touchSession(); });
  setInterval(function () { if (S.session && !sessionOk()) render(); }, 20000);
  const sessTitle = function () { return window.Roles.title(S.session.role, I18n.lang); };
  // Zhax 14-12-2026: «Gravar» pede sempre o PIN, mesmo com sessão em Início (a sessão só decide que secções se alteram)
  const PIN_EVERY_SAVE = true;
  function sessWho(pin, scope) {
    if (!PIN_EVERY_SAVE && !String(pin || '').trim() && FRESH_SCOPES.indexOf(scope) < 0 && sessionOk()) {
      if (!window.Roles.can(S.session.role, scope)) return Promise.resolve({ err: window.Roles.tx(I18n.lang, 'noRight', { r: sessTitle() }) });
      touchSession();
      return Promise.resolve({ role: S.session.role, title: window.Roles.title(S.session.role, 'pt'), titleEn: window.Roles.title(S.session.role, 'en') });
    }
    return RP.who(pin, scope);
  }
  function canEdit(tab) {
    const sc = TAB_SCOPE[tab]; if (!sc || noPins()) return true;
    return sessionOk() && window.Roles.can(S.session.role, sc);
  }
  function sessionLogin() {
    const grp = ($('#hm_grp') || {}).value, pin = ($('#hm_pin') || {}).value;
    if (!ROLE_GROUPS[grp]) { toast(t('hm_pick')); return; }
    RP.who(pin, null).then(function (w) {
      if (w.err) { toast(w.err); return; }
      if (ROLE_GROUPS[grp].indexOf(w.role) < 0) { toast(window.Roles.tx(I18n.lang, 'noRight', { r: window.Roles.title(w.role, I18n.lang) })); return; }
      const n = Date.now(); S.session = { role: w.role, group: grp, at: n, last: n, shift: shiftKey() }; saveSession();
      S.settings.operator = w.title; toast(t('hm_welcome').replace('{r}', sessTitle())); render();
    });
  }
  function sessionLogout() { S.session = null; saveSession(); toast(t('hm_out')); S.tab = 'home'; render(); }
  // Zhax 14-12-2026: Enter depois do PIN entra (Início) / abre os PIN (Administrador)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target) return;
    if (e.target.id === 'hm_pin') { e.preventDefault(); sessionLogin(); }
    else if (e.target.id === 'pinAdminOpen') { e.preventDefault(); pinAdminOpen(); }
  });
  // Depois de desenhar: PIN dos registos escondido com sessão; secções sem direito só leitura
  const PIN_KEEP = '[data-keep],[name="auth_pin"],#wa_pin,#restorepin,#hm_pin,[data-mf="pin"],[data-ff="pin"]';
  const RO_ALLOW = '[data-action="tab"],[data-action="sub"],#repday,#repwin,#ps_day,#ps_per,#sh_day,#sh_win,summary';
  function afterRender() {
    if (window.Drafts) window.Drafts.afterRender();
    const main = $('#main'); if (!main || S.tab === 'settings') return;
    if (!PIN_EVERY_SAVE && sessionOk()) document.querySelectorAll('#main input[type="password"],#sheet input[type="password"]').forEach(function (i) { if (!i.matches(PIN_KEEP)) (i.closest('label') || i).style.display = 'none'; });
    if (!canEdit(S.tab)) {
      main.querySelectorAll('input,select,textarea,button').forEach(function (e) { if (!e.matches(RO_ALLOW)) e.disabled = true; });
      main.insertAdjacentHTML('afterbegin', '<div class="banner b-warn" role="status">' + esc(sessionOk() ? t('hm_ro_role').replace('{r}', sessTitle()) : t('hm_ro')) +
        ' <button type="button" class="btn small" data-action="tab" data-tab="home">' + esc(t('tab_home')) + '</button></div>');
    }
  }
  // ----- Início: idioma, sessão e resumo da semana (segunda até hoje) -----
  // Zhax 14-12-2026: sem «altera / só leitura» — as secções que a função altera a negrito, as outras em letra clara
  function homeView() {
    const ok = sessionOk(), secs = ['prod', 'qc', 'maint', 'fssc'];
    let h = '<form id="langform" class="card stack" novalidate><h2>' + esc(t('language')) + '</h2><select name="lang"><option value="pt" ' + (I18n.lang === 'pt' ? 'selected' : '') + '>Português</option><option value="en" ' + (I18n.lang === 'en' ? 'selected' : '') + '>English</option></select></form>';
    h += '<div class="card stack"><h2>' + esc(t('hm_session')) + '</h2>' + (ok
      ? '<p><b>' + esc(sessTitle()) + '</b> · ' + esc(t('hm_since').replace('{h}', new Date(S.session.at).toTimeString().slice(0, 5))) + '</p><p class="small">' +
        secs.map(function (v) { return canEdit(v) ? '<b>' + esc(t('tab_' + v)) + '</b>' : '<span class="ro-light">' + esc(t('tab_' + v)) + '</span>'; }).join(' · ') + '</p><button type="button" class="btn" data-action="hm-logout">' + esc(t('hm_logout')) + '</button>'
      : '<label>' + esc(t('hm_role')) + ' *<select id="hm_grp"><option value="">—</option>' + Object.keys(ROLE_GROUPS).map(function (g) { return '<option value="' + g + '">' + esc(t('hmg_' + g)) + '</option>'; }).join('') + '</select></label>' +
        '<label>' + esc(t('pin')) + ' *<input id="hm_pin" type="password" maxlength="4" autocomplete="off"></label><button type="button" class="btn primary block" data-action="hm-login">' + esc(t('hm_login')) + '</button>' +
        (noPins() ? '<p class="small muted">' + esc(t('pin_first')) + '</p>' : '')) + '<p class="small muted">' + esc(t('hm_note')) + '</p></div>';
    return restoreCard() + h + dashCard() + weekCard();
  }
  // Zhax 18-12-2026 (tarde): painel na página inicial, próprio dos silos (stock, ocupação, estado do grão, entradas/saídas, lotes)
  function dashCard() {
    const COL = ['#34d399', '#86efac', '#facc15', '#fb923c', '#f87171', '#b91c1c'];
    const tn = function (kg) { return fmtNum((Number(kg) || 0) / 1000, 1) + ' t'; };
    const rows = S.settings.silos.map(function (s) { const ss = siloSt(s), cap = L.binState(s, S.events).cap; return { s: s, ss: ss, kg: ss.kg || 0, cap: cap !== null && cap > 0 ? cap : null }; });
    const stock = rows.reduce(function (a, r) { return a + Math.max(0, r.kg); }, 0), capT = rows.reduce(function (a, r) { return a + (r.cap || 0); }, 0);
    const used = capT ? Math.min(100, stock / capT * 100) : null, full = rows.filter(function (r) { return r.kg > 0; });
    const lvN = [0, 0, 0]; let held = 0;
    full.forEach(function (r) { if (r.ss.noData) return; lvN[r.ss.level >= 4 ? 2 : r.ss.level >= 2 ? 1 : 0]++; if (r.ss.held) held++; });
    const today = L.today(), d0 = L.addDays(today, -6), days = [];
    for (let i = 0; i < 7; i++) days.push({ d: L.addDays(d0, i), inn: 0, out: 0 });
    S.events.forEach(function (e) { const x = days.find(function (y) { return y.d === e.date; }), kg = L.num(e.kg); if (!x || kg === null || isNaN(kg) || kg <= 0) return; if (e.type === 'IN') x.inn += kg; if (e.type === 'OUT') x.out += kg; });
    const sIn = days.reduce(function (a, x) { return a + x.inn; }, 0), sOut = days.reduce(function (a, x) { return a + x.out; }, 0);
    const q = days.reduce(function (a, x) { const r = qcDay(x.d, ''); return { acc: a.acc + (r.acc || 0), held: a.held + (r.held || 0), rej: a.rej + (r.rej || 0) }; }, { acc: 0, held: 0, rej: 0 }), qn = q.acc + q.held + q.rej;
    const tile = function (cls, lab, val, sub) { return '<div class="db-tile ' + cls + '"><span>' + esc(lab) + '</span><b>' + val + '</b><small>' + sub + '</small></div>'; };
    let h = '<div class="card db stack"><h2>' + esc(t('db_title')) + '</h2><p class="small db-sub">' + esc(t('db_note')) + '</p><div class="db-tiles">' +
      tile('c1', t('db_stock'), esc(tn(stock)), esc(used !== null ? t('db_of_cap').replace('{p}', fmtNum(used, 0)).replace('{c}', tn(capT)) : t('cap_not_set'))) +
      tile('c2', t('db_cond'), '<i style="color:' + COL[0] + ';font-style:normal">' + lvN[0] + '</i> · <i style="color:' + COL[2] + ';font-style:normal">' + lvN[1] + '</i> · <i style="color:' + COL[4] + ';font-style:normal">' + lvN[2] + '</i>', esc(t('db_cond_sub').replace('{n}', full.length).replace('{h}', held).replace('{x}', full.filter(function (r) { return r.ss.noData; }).length))) +
      tile('c3', t('db_flow'), esc(tn(sIn)) + ' / ' + esc(tn(sOut)), esc(t('db_flow_sub'))) +
      tile('c4', t('db_lots'), qn ? fmtNum(q.acc / qn * 100, 0) + '%' : '—', esc(t('db_lots_sub').replace('{a}', q.acc).replace('{h}', q.held).replace('{r}', q.rej))) + '</div>';
    // ocupação por silo: barra horizontal na cor do estado do grão
    const empt = rows.filter(function (r) { return !(r.kg > 0); }).map(function (r) { return r.s.id; });
    h += '<div class="db-panel"><h3>' + esc(t('db_fill')) + '</h3>' + (full.length ? full.map(function (r) {
      const pct = r.cap ? Math.max(0, Math.min(100, r.kg / r.cap * 100)) : null, c = r.kg > 0 && !r.ss.noData ? (COL[r.ss.level] || COL[0]) : '#64748b';
      return '<div class="db-bar"><span class="mono">' + esc(r.s.id) + '</span><div class="db-track"><div style="width:' + (pct === null ? (r.kg > 0 ? 100 : 0) : pct.toFixed(1)) + '%;background:' + c + (pct === null ? ';opacity:.4' : '') + '"></div></div><small>' + (r.kg > 0 ? esc(tn(r.kg)) + (pct !== null ? ' · ' + fmtNum(pct, 0) + '%' : '') + '<br>' + esc(siloDesig(r.s)) : esc(t('silo_empty'))) + '</small></div>';
    }).join('') : '<p class="small db-sub">' + esc(t('no_stock')) + '</p>') + (empt.length ? '<p class="small db-sub">' + esc(t('db_empty').replace('{s}', empt.join(', '))) + '</p>' : '') + '</div>';
    // entradas e saídas, 7 dias
    const W = 320, H = 120, pl = 30, pb = 16, pt = 6, mx = Math.max(1, Math.max.apply(null, days.map(function (x) { return Math.max(x.inn, x.out); })));
    const bw = (W - pl - 6) / 7, Y = function (v) { return pt + (H - pt - pb) * (1 - v / mx); };
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(t('db_flow')) + '"><line x1="' + pl + '" x2="' + (W - 6) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#4b5b73"/><text x="' + (pl - 4) + '" y="' + (Y(mx) + 8) + '" font-size="9" text-anchor="end" fill="#a9b6c9">' + esc(tn(mx)) + '</text>';
    days.forEach(function (x, i) {
      const x0 = pl + i * bw, w = bw * 0.36;
      g += '<g><title>' + esc(x.d.split('-').reverse().join('/') + ' · ' + t('mov_in') + ' ' + tn(x.inn) + ' · ' + t('mov_out') + ' ' + tn(x.out)) + '</title>';
      if (x.inn) g += '<rect x="' + (x0 + bw * 0.1).toFixed(1) + '" y="' + Y(x.inn).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (Y(0) - Y(x.inn)).toFixed(1) + '" rx="2" fill="#34d399"/>';
      if (x.out) g += '<rect x="' + (x0 + bw * 0.54).toFixed(1) + '" y="' + Y(x.out).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (Y(0) - Y(x.out)).toFixed(1) + '" rx="2" fill="#38bdf8"/>';
      g += '<rect x="' + x0.toFixed(1) + '" y="' + pt + '" width="' + bw.toFixed(1) + '" height="' + (H - pt - pb) + '" fill="transparent"/></g><text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 4) + '" font-size="9" text-anchor="middle" fill="#a9b6c9">' + esc(x.d.slice(8, 10) + '/' + x.d.slice(5, 7)) + '</text>';
    });
    h += '<div class="db-panel"><h3>' + esc(t('db_flow7')) + '</h3>' + g + '</svg><p class="small db-sub"><span style="color:#34d399">■</span> ' + esc(t('mov_in')) + ' · <span style="color:#38bdf8">■</span> ' + esc(t('mov_out')) + '</p></div>';
    // anel: ocupação total
    if (used !== null) {
      const r = 38, L2 = 2 * Math.PI * r;
      h += '<div class="db-panel db-donut"><svg viewBox="0 0 100 100" width="110" role="img" aria-label="' + esc(t('db_stock')) + '"><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="#2d3a4f" stroke-width="11"/><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="#38bdf8" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + (used / 100 * L2).toFixed(1) + ' ' + L2.toFixed(1) + '" transform="rotate(-90 50 50)"/><text x="50" y="55" font-size="15" font-weight="700" text-anchor="middle" fill="#fff">' + fmtNum(used, 0) + '%</text></svg>' +
        '<div class="small db-sub">' + esc(t('db_used')) + '<br><b style="color:#fff">' + esc(tn(stock)) + '</b> / ' + esc(tn(capT)) + '<br>' + esc(t('db_free')) + ' ' + esc(tn(Math.max(0, capT - stock))) + '</div></div>';
    }
    return h + '</div>';
  }
  function weekCard() {
    const today = L.shiftOf(L.today(), L.nowTime()).date, d0 = new Date(today + 'T12:00:00Z'), dow = (d0.getUTCDay() + 6) % 7, days = [];
    for (let i = dow; i >= 0; i--) days.push(new Date(d0.getTime() - i * 86400000).toISOString().slice(0, 10));
    const dd = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }, n0 = function (v) { return fmtNum(v, 0); };
    const maint = window.__shiftUI && window.__shiftUI.recs ? window.__shiftUI.recs() : [];
    const R = days.map(function (d) { const r = window.GrainReport.summary(window.GrainBook.items({ lots: S.lots, events: S.events, mon: S.mon, maint: maint }, d, L.shiftOf), '', L.shiftOf), q = qcDay(d, '');
      return { d: d, trucks: r.intake.trucks, kg: r.intake.kg, out: r.discharge.kg, stops: r.stops.min, acc: q.acc, held: q.held, rej: q.rej }; });
    const sum = function (k) { return R.reduce(function (a, r) { return a + (Number(r[k]) || 0); }, 0); };
    const stops = window.Maint.effective(MU.entries()).filter(function (e) { return e.kind === 'stop' && days.indexOf(e.prodDay) >= 0; }), byK = {};
    stops.forEach(function (e) { const k = window.Maint.STOP_KINDS.indexOf(e.stopKind) >= 0 ? e.stopKind : 'other'; byK[k] = (byK[k] || 0) + (Number(e.durationMin) || 0); });
    const kpi = function (v, l) { return '<div class="kpi"><div class="big2">' + v + '</div><div class="small muted">' + esc(l) + '</div></div>'; };
    return '<div class="card stack"><h2>' + esc(t('hm_week').replace('{a}', dd(days[0])).replace('{b}', dd(days[days.length - 1]))) + '</h2><div class="grid2">' +
      kpi(sum('trucks') + ' · ' + fmtKg(sum('kg')), t('rp_intake')) + kpi(fmtKg(sum('out')), t('rp_out')) + kpi(sum('stops') + ' min', t('rp_stops')) + kpi(sum('acc') + ' / ' + sum('held') + ' / ' + sum('rej'), t('hm_lots')) + '</div>' +
      '<div class="tablewrap"><table class="tbl small"><tr><th>' + esc(t('rec_day')) + '</th><th>' + esc(t('wk_trucks')) + '</th><th>' + esc(t('rp_intake')) + ' (kg)</th><th>' + esc(t('rp_out')) + ' (kg)</th><th>' + esc(t('rp_stops')) + ' (min)</th></tr>' +
      R.map(function (r) { return '<tr><td>' + dd(r.d) + '</td><td class="n">' + r.trucks + '</td><td class="n">' + n0(r.kg) + '</td><td class="n">' + n0(r.out) + '</td><td class="n">' + r.stops + '</td></tr>'; }).join('') +
      '<tr><td><b>' + esc(t('wk_total')) + '</b></td><td class="n"><b>' + sum('trucks') + '</b></td><td class="n"><b>' + n0(sum('kg')) + '</b></td><td class="n"><b>' + n0(sum('out')) + '</b></td><td class="n"><b>' + sum('stops') + '</b></td></tr></table></div>' +
      '<h3>' + esc(PS.t('byKind')) + '</h3>' + (Object.keys(byK).length ? '<div class="small">' + window.Maint.STOP_KINDS.filter(function (k) { return byK[k]; }).map(function (k) { return esc(PS.t('k_' + k)) + ': <b>' + byK[k] + ' min</b>'; }).join(' · ') + '</div>' : '<p class="small muted">' + esc(t('hm_nodata')) + '</p>') + '</div>';
  }
  const topPinSet = function () { return window.Roles.ADMIN.concat(window.Roles.TOP).some(function (k) { return S.settings.rolePins && S.settings.rolePins[k]; }); };
  const pinLabel = function (name, lab, keep) { return '<label>' + esc(lab || t('pin')) + ' *<input name="' + name + '" type="password" maxlength="4" autocomplete="off"' + (keep ? ' data-keep="1"' : '') + '></label>'; };
  const roleName = function (k) { return window.Roles.ALL.indexOf(k) >= 0 ? window.Roles.title(k, I18n.lang) : t('role_' + k); };
  // Bloco de autorização (fora do grau, prioridade, silo de outro grau): PIN de Supervisor ou acima + motivo
  function authBlock(needs, v) {
    v = v || {};
    return '<div class="authbox stack"><div class="strong">⚠ ' + esc(t('auth_needed')) + '</div><ul class="small">' + needs.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
      (topPinSet() ? '' : '<p class="warn">' + esc(t('pin_not_set')) + '</p>') +
      '<label>' + esc(t('auth_reason')) + '<input name="auth_reason" value="' + esc(v.auth_reason) + '" autocomplete="off"></label>' +
      '<label>' + esc(t('auth_pin')) + '<input name="auth_pin" type="password" maxlength="4" autocomplete="off" value="' + esc(v.auth_pin) + '"></label></div>';
  }
  // → Promise<{at, by, role, reason, items} | null>
  function verifyAuth(v, needs) {
    if (!(v.auth_reason || '').trim()) { toast(t('auth_fill')); return Promise.resolve(null); }
    return gate('top', v.auth_pin).then(function (w) { return w ? { at: new Date().toISOString(), by: w.title, role: w.role, reason: v.auth_reason.trim(), items: needs } : null; });
  }

  // ---------------- casca / shell ----------------
  // Linhas de moagem e bins de milho sujo (B01–B04, mestre na app de Registos de QC) / mill lines and dirty-maize bins
  // 0.14.0 (Zhax, 14-11-2026): linha SG01 junto com C e D. Para SG01 a bin B01–B04 é opcional (assumido: não passa pelas bins da moagem)
  const LINES = ['C', 'D', 'SG01'], DIRTY_BINS = ['B01', 'B02', 'B03', 'B04'], NO_BIN_LINES = ['SG01'];
  // v0.21.0 (Zhax, 27-11-2026): separadores como na Moagem de Milho — Produção, Controlo de Qualidade, Manutenção, FSSC, Relatórios, Definições
  const TITLES = { home: 'tab_home', prod: 'prod_title', qc: 'qc_title', maint: 'maint_title', fssc: 'fssc_title', report: 'rp_title', settings: 'settings_title' };
  const SUBS = { prod: ['shift', 'stops', 'intake', 'silos'], qc: ['monit', 'sensors', 'samples'], report: ['prod', 'qc', 'maint', 'fssc'] };
  function subNav(tab) {
    return '<div class="card"><div class="chips">' + SUBS[tab].map(function (k) { return '<button type="button" class="btn small' + (S.sub[tab] === k ? ' primary' : '') + '" data-action="sub" data-tab="' + tab + '" data-sub="' + k + '" aria-pressed="' + (S.sub[tab] === k) + '">' + esc(t('sb_' + tab + '_' + k)) + '</button>'; }).join('') + '</div></div>';
  }
  function renderShell() {
    document.title = t('app_name');
    $('#title').textContent = t(TITLES[S.tab]);
    $('#mill').textContent = S.settings.millName || t('app_name');
    $('#badge').textContent = t('offline_badge');
    const ub = $('#appUpdate'); if (ub) { ub.textContent = '⟳ ' + t('upd_btn'); ub.title = t('upd_note'); }
    $('#footer').textContent = t('footer');
    document.querySelectorAll('nav button').forEach(function (b) {
      b.querySelector('span').textContent = t('tab_' + b.dataset.tab);
      b.setAttribute('aria-current', b.dataset.tab === S.tab ? 'page' : 'false');
    });
  }
  // ---------------- avisos (0.14.1) ----------------
  // Cada aviso tem chave; «Limpar todos os avisos» (Definições, parte protegida por PIN) grava em 'maint' um registo kind 'warnAck'
  // com as chaves, o nome e o motivo. Um aviso volta se o texto mudar; os do dia (login, envio) voltam no dia seguinte.
  function warnAcks() {
    const recs = window.__shiftUI && window.__shiftUI.recs ? window.__shiftUI.recs() : [];
    return new Set([].concat.apply([], recs.filter(function (r) { return r.kind === 'warnAck'; }).map(function (r) { return r.keys || []; })));
  }
  function warnList(all) {
    const out = [], day = L.shiftOf(L.today(), L.nowTime()).date;
    const add = function (tab, icon, text, attrs, daily) { out.push({ key: (daily ? day + ':' : '') + text, tab: tab, text: text, html: '<div class="banner b-warn" role="status" data-action="tab" ' + attrs + '>' + icon + ' ' + esc(text) + '</div>' }); };
    MU.warnings().forEach(function (w) { add('maint', '🔧', MU.warnText(w), 'data-tab="maint"'); });
    FU.warnings().forEach(function (w) { add('fssc', '✔', FU.warnText(w), 'data-tab="fssc"'); });
    const sw = sensorWarnings().filter(function (w) { return !w.ack; });
    if (sw.length) add('qc', '🌡', t('sn_banner').replace('{n}', sw.filter(function (w) { return !w.suspect; }).length).replace('{m}', sw.filter(function (w) { return w.suspect; }).length), 'data-tab="qc" data-sub="sensors"');
    const so = window.__shiftUI && window.__shiftUI.issueOut ? window.__shiftUI.issueOut() : null;   // 0.17.0: até ao logout, não se limpa
    if (so) out.push({ key: null, sticky: true, tab: 'prod', text: so, html: '<div class="banner b-warn" role="status" data-action="tab" data-tab="prod" data-sub="shift">👷 ' + esc(so) + '</div>' });
    const sl = window.__shiftUI ? window.__shiftUI.issue() : null;
    if (sl) add('prod', '👷', sl, 'data-tab="prod" data-sub="shift"', true);
    const up = window.RecSync && window.RecSync.issue ? window.RecSync.issue() : null;
    if (up) add('settings', '☁', t('up_' + up.kind).replace('{e}', up.error || '').replace('{d}', up.day || ''), 'data-tab="settings"', true);
    if (all) return out;
    const ack = warnAcks();
    return out.filter(function (w) { return w.sticky || !ack.has(w.key); });
  }
  function warnCard() {
    const list = warnList().filter(function (w) { return !w.sticky; });
    return '<div class="card stack"><h2>' + esc(t('wa_title')) + '</h2>' + (list.length ? '<p class="small muted">' + esc(t('wa_note')) + '</p>' +
      list.map(function (w) { return '<div class="small">• ' + esc(w.text) + '</div>'; }).join('') +
      '<label>' + esc(t('wa_reason')) + '<textarea id="wa_reason" rows="2"></textarea></label><label>' + esc(t('pin')) + ' *<input id="wa_pin" type="password" maxlength="4" autocomplete="off"></label>' +
      '<button type="button" class="btn primary" data-action="warn-clear">' + esc(t('wa_btn').replace('{n}', list.length)) + '</button>' : '<p class="small muted">' + esc(t('wa_none')) + '</p>') + '</div>';
  }
  function clearWarnings() {
    const list = warnList().filter(function (w) { return !w.sticky; }), reason = ($('#wa_reason') || {}).value || '';
    if (!S.unlocked) { toast(t('pin')); return; }
    if (!reason.trim()) { toast(t('wa_need')); return; }
    gate('top', ($('#wa_pin') || {}).value).then(function (w) {
      if (!w) return;
      const now = new Date();
      return DB.add('maint', { kind: 'warnAck', keys: list.map(function (x) { return x.key; }), texts: list.map(function (x) { return x.text; }), by: w.title, role: w.role, reason: reason.trim(),
        date: L.today(now), time: L.nowTime(now), t: now.getTime() }).then(function () { return window.__shiftUI.reload(); }).then(function () { toast(t('wa_done').replace('{n}', list.length)); render(); });
    });
  }
  function render() {
    renderShell();
    const main = $('#main');
    if (S.tab === 'home') main.innerHTML = homeView();
    if (S.tab === 'prod') {
      const k = S.sub.prod;
      main.innerHTML = subNav('prod') + (k === 'shift' ? SU.view() : k === 'stops' ? PS.view() : k === 'intake' ? (S.form && S.formAt === 'prod' ? intakeForm() : intakeList()) : silosView());
    }
    if (S.tab === 'qc') {
      const k = S.sub.qc;
      main.innerHTML = subNav('qc') + (S.form && S.formAt === 'qc' && k === 'samples' ? intakeForm() : k === 'monit' ? inspView() : k === 'sensors' ? sensorsView() : samplesView());
    }
    if (S.tab === 'maint') main.innerHTML = MU.view();
    if (S.tab === 'fssc') main.innerHTML = FU.view();
    if (S.tab === 'report') main.innerHTML = subNav('report') + reportView();
    // 0.14.1: avisos no topo a partir de uma só lista, com chave, para poderem ser limpos (Definições → Avisos, com PIN)
    warnList().filter(function (w) { return w.tab !== S.tab; }).reverse().forEach(function (w) { main.insertAdjacentHTML('afterbegin', w.html); });
    if (S.tab === 'settings') main.innerHTML = settingsView();
    if (S.form && $('#lotform')) updateDyn();
    // Aviso permanente enquanto o modo de teste estiver ligado (os registos novos ficam marcados test:true)

    if (S.settings && S.settings.testMode) main.insertAdjacentHTML('afterbegin', '<div class="banner b-warn" role="status"><b>' + esc(t('test_banner')) + '</b></div>');
    renderSheet();
    afterRender();
  }

  // ---------------- etiquetas / labels ----------------
  function cerName(c) { return CER_KEY[c] ? t(CER_KEY[c]) : (c || '—'); }
  function gradeName(g) { return L.LOT_GRADES.indexOf(g) >= 0 ? t('g_' + g) : '—'; }
  function siloDesig(s) {
    if (!s.cereal || !s.grade) return t('not_designated');
    return cerName(s.cereal) + (s.colour ? ' ' + s.colour : '') + ' · ' + gradeName(s.grade);
  }
  function gradeBadge(g) { return L.LOT_GRADES.indexOf(g) >= 0 ? '<span class="badge g-' + g + '">' + esc(gradeName(g)) + '</span>' : ''; }
  function statusBadge(st) { return L.STATUS.indexOf(st) >= 0 ? '<span class="badge b-' + st + '">' + esc(t('st_' + st)) + '</span>' : ''; }
  function placeName(p) { return p === 'INTAKE' ? t('tab_intake') : p; }
  function siloById(id) { return S.settings.silos.find(function (s) { return s.id === id; }); }
  function siloHasHistory(id) { return S.events.some(function (e) { return e.silo === id || e.toSilo === id; }) || S.mon.some(function (i) { return i.silo === id; }); }
  function backupDue() {
    if (!S.lots.length && !S.events.length) return false;
    const lb = S.settings.lastBackup;
    return !lb || L.daysBetween(lb.slice(0, 10), L.today()) > 7;
  }

  // ---------------- recepção: lista / intake list ----------------
  function lotRow(l) {
    const dest = (l.dest && l.dest.length) ? ' · ' + l.dest.map(function (d) { return esc(d.silo); }).join('+') : (l.silo ? ' · ' + esc(l.silo) : '');
    let act = l.status === 'HELD' ? '<button class="btn small" data-action="release" data-id="' + esc(l.id) + '">' + esc(t('decide_held')) + '</button>' : '';
    if (S.cycleLot === l.id) act += '<div class="grid2"><label>' + esc(t('pit_start')) + '<input type="time" id="cy_a" value="' + esc(l.pitStart || '') + '"></label><label>' + esc(t('silo_end')) + '<input type="time" id="cy_b" value="' + esc(l.siloEnd || '') + '"></label></div>' +
      '<label>' + esc(t('pin')) + ' *<input id="cy_pin" type="password" maxlength="4" autocomplete="off"></label><button class="btn small primary" data-action="cycle-save" data-id="' + esc(l.id) + '">' + esc(t('save')) + '</button> <button class="btn small" data-action="cycle-cancel">' + esc(t('cancel')) + '</button>';
    else if (!l.cancelled) act += ' <button class="btn small" data-action="cycle" data-id="' + esc(l.id) + '">⏱ ' + esc(typeof l.cycleMin === 'number' ? t('cycle_n', { m: l.cycleMin }) : t('cycle_add')) + '</button>';
    return '<div class="card row"><div class="grow"><div class="mono">' + esc(l.code || l.id) + '</div><div class="muted small">' +
      esc(cerName(l.cereal)) + (l.colour ? ' ' + esc(l.colour) : '') + ' · ' + esc(l.supplier) + ' · ' + fmtKg(L.num(l.kg, 'kg')) + dest + '</div>' + act + '</div>' +
      '<div class="stack right">' + statusBadge(l.status) + gradeBadge(l.grade) + '</div></div>';
  }
  function intakeList() {
    const d = L.today();
    let h = '';
    if (backupDue()) h += '<p class="warn">' + esc(t('backup_due')) + '</p>';
    h += '<button class="btn primary block" data-action="new-lot">+ ' + esc(t('new_lot')) + '</button>';
    const held = S.lots.filter(function (l) { return l.status === 'HELD'; });
    if (held.length) h += '<h2>' + esc(t('lots_held')) + ' (' + held.length + ')</h2>' + held.map(lotRow).join('');
    h += '<label class="search">' + esc(t('search')) + '<input id="q" type="search" value="' + esc(S.q) + '" placeholder="' + esc(t('search_ph')) + '"></label>';
    h += '<div id="lotlist">' + lotListHtml(d) + '</div>';
    return h;
  }
  function lotListHtml(d) {
    const q = S.q.trim().toLowerCase();
    if (q) {
      const m = S.lots.filter(function (l) { return ((l.code || l.id) + ' ' + l.supplier + ' ' + (l.plate || '') + ' ' + (l.guia || '')).toLowerCase().indexOf(q) >= 0; });
      return m.length ? m.slice(0, 100).map(lotRow).join('') + (m.length > 100 ? '<p class="muted small">' + esc(t('more_results')) + '</p>' : '') : '<p class="muted">' + esc(t('no_results')) + '</p>';
    }
    const todays = S.lots.filter(function (l) { return l.date === d; });
    const older = S.lots.filter(function (l) { return l.date !== d; }).slice(0, 30);
    const cs = cycleStats(todays);
    let h = '<h2>' + esc(t('lots_today')) + '</h2>' + (cs ? '<p class="small">⏱ ' + esc(t('cycle_stats', { n: cs.n, a: cs.avg, m: cs.max })) + '</p>' : '') + (todays.length ? todays.map(lotRow).join('') : '<p class="muted">' + esc(t('no_lots')) + '</p>');
    if (older.length) h += '<h2>' + esc(t('lots_older')) + '</h2>' + older.map(lotRow).join('') + '<p class="muted small">' + esc(t('use_search')) + '</p>';
    return h;
  }

  // ---------------- recepção: formulário / intake form ----------------
  function newForm() {
    return { mode: 'new', date: L.today(), time: L.nowTime(), guia: '', supplier: '', origin: '', cereal: 'Milho', colour: '', plate: '', kg: '',
      hum: '', fat: '', fm: '', brk: '', dis: '', sw: '', ins: 'N', odor: 'Normal', afla: '', don: '', fum: '',
      dest: [], notes: '', pin: '', auth_pin: '', auth_reason: '', pitStart: '', siloEnd: '' };
  }
  // 0.19.0 (Zhax, 17-11-2026): tempo de ciclo fosso → silo de cada camião (lote): hora de início da descarga no fosso e hora em que o grão fica no silo
  function cycleMin(a, b) {
    if (!/^\d{2}:\d{2}$/.test(a || '') || !/^\d{2}:\d{2}$/.test(b || '')) return null;
    const m = x => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5));
    return (m(b) - m(a) + 1440) % 1440;
  }
  function cycleStats(lots) {
    const v = lots.map(function (l) { return l.cycleMin; }).filter(function (x) { return typeof x === 'number' && x > 0; });
    return v.length ? { n: v.length, avg: Math.round(v.reduce(function (s, x) { return s + x; }, 0) / v.length), max: Math.max.apply(null, v) } : null;
  }
  function releaseForm(lot) {
    return Object.assign(clone(lot), { mode: 'release', qcGrade: '', qcReason: '', dest: [], pin: '', auth_pin: '', auth_reason: '' });
  }
  function field(name, label, extra, mode) {
    const f = S.form, v = f[name];
    const invalid = (extra || '').indexOf('decimal') >= 0 && L.bad(v, mode);
    return '<label>' + esc(label) + '<input name="' + name + '" value="' + esc(v) + '"' + (extra || '') + (invalid ? ' aria-invalid="true"' : '') + '></label>';
  }
  const DEC = ' type="text" inputmode="decimal"';
  function seg(name, opts, value) {
    return '<div class="seg" role="group"><input type="hidden" name="' + name + '" value="' + esc(value) + '">' + opts.map(function (o) {
      const on = value === o[0];
      return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" data-action="seg" data-name="' + name + '" data-value="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function intakeForm() {
    const f = S.form;
    let h = '<form id="lotform" class="card stack" autocomplete="off" novalidate>';
    if (f.mode === 'release') {
      h += '<h2>' + esc(t('decide_held')) + ' · <span class="mono">' + esc(f.code || f.id) + '</span></h2>' + lotSummary(f);
      const r = L.intakeClass(f, gcfg(f.cereal), mcfg(f.cereal), f.cereal === 'Milho' ? S.settings.st : null);
      const opts = L.releaseOptions(r.matrix, r.priority);
      h += '<label>' + esc(t('qc_decision')) + '<select name="qcGrade"><option value="">—</option>' + opts.map(function (g) {
        return '<option value="' + g + '"' + (f.qcGrade === g ? ' selected' : '') + '>' + esc(g === 'REJ' ? t('st_REJECTED') : t('release_as') + ' ' + gradeName(g)) + '</option>';
      }).join('') + '<option value="HELD"' + (f.qcGrade === 'HELD' ? ' selected' : '') + '>' + esc(t('keep_held')) + '</option></select></label>';
      h += '<p class="small muted">' + esc(r.matrix ? t('release_note') : t('release_note_none')) + '</p>';
      h += field('qcReason', t('qc_reason'));
      h += '<div id="dyn"></div>' + pinLabel('pin', t('pin_top'), true);   // v0.21.0: decisão do CQ sobre lote retido — Supervisor ou acima
    } else {
      h += '<h2>' + esc(t('new_lot')) + ' · <span class="mono">' + esc(L.newLotCode(f.date || L.today(), S.lots, S.settings.deviceId).code) + '</span></h2>';
      h += '<label>' + esc(t('cereal')) + '<select name="cereal">' + CEREALS.map(function (c) { return '<option value="' + c + '"' + (f.cereal === c ? ' selected' : '') + '>' + esc(cerName(c)) + '</option>'; }).join('') + '</select></label>';
      if (f.cereal === 'Milho') h += '<div class="lbl">' + esc(t('colour')) + '</div>' + seg('colour', COLOURS.map(function (c) { return [c, c]; }), f.colour);
      h += '<div class="grid2">' + field('date', t('date'), ' type="date"') + field('time', t('time'), ' type="time"') + '</div>';
      h += '<label>' + esc(t('supplier')) + '<input name="supplier" list="suppliers" value="' + esc(f.supplier) + '"></label>';
      h += '<datalist id="suppliers">' + S.settings.suppliers.map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>';
      h += '<div class="grid2">' + field('guia', t('guia')) + field('plate', t('plate')) + '</div>';
      h += '<div class="grid2">' + field('origin', t('origin')) + field('kg', t('net_kg'), DEC, 'kg') + '</div>';
      h += '<div class="grid2">' + field('pitStart', t('pit_start'), ' type="time"') + field('siloEnd', t('silo_end'), ' type="time"') + '</div>';
      h += siloPickHtml(f);
      h += '<h3>' + esc(t('quality')) + '</h3>';
      h += '<div class="grid2">' + field('hum', t('moisture'), DEC) + field('fat', t('fat'), DEC) + '</div>';
      h += '<div class="grid2">' + field('fm', t('foreign'), DEC) + field('brk', t('broken'), DEC) + '</div>';
      h += '<div class="grid2">' + field('dis', t('diseased'), DEC) + field('sw', t('sw'), DEC) + '</div>';
      h += '<div class="lbl">' + esc(t('odour')) + '</div>' + seg('odor', [['Normal', t('normal')], ['Anormal', t('abnormal')]], f.odor);
      h += '<div class="lbl">' + esc(t('infestation')) + '</div>' + seg('ins', [['N', t('no')], ['S', t('yes')]], f.ins);
      h += '<details' + (f.afla || f.don || f.fum ? ' open' : '') + '><summary class="lbl">' + esc(t('myco_optional')) + '</summary><div class="grid3">' +
        field('afla', t('afla'), DEC) + field('don', t('don'), DEC) + field('fum', t('fum'), DEC) + '</div></details>';
      h += '<div id="dyn"></div>';
      h += field('notes', t('notes')) + pinLabel('pin');   // v0.21.0: grava com o PIN (chefe de turno ou os quatro de cima); o responsável é o título da função
    }
    h += '<div class="grid2"><button type="button" class="btn" data-action="cancel-lot">' + esc(t('cancel')) + '</button><button type="submit" class="btn primary">' + esc(f.mode === 'release' ? t('confirm') : t('save_lot')) + '</button></div>';
    return h + '</form>';
  }
  function lotSummary(l) {
    const rows = [['net_kg', fmtKg(L.num(l.kg, 'kg'))], ['moisture', l.hum], ['fat', l.fat], ['foreign', l.fm], ['broken', l.brk], ['diseased', l.dis], ['sw', l.sw],
      ['odour', l.odor === 'Anormal' ? t('abnormal') : t('normal')], ['infestation', l.ins === 'S' ? t('yes') : t('no')], ['afla', l.afla], ['don', l.don], ['fum', l.fum]];
    return '<div class="small muted">' + esc(cerName(l.cereal)) + (l.colour ? ' ' + esc(l.colour) : '') + ' · ' + esc(l.supplier) + ' · ' + esc(l.date) + ' ' + esc(l.time) + '</div>' +
      '<div class="kv small">' + rows.filter(function (r) { return r[1] !== null && r[1] !== undefined && r[1] !== ''; }).map(function (r) { return '<span>' + esc(t(r[0])) + '</span><b>' + esc(r[1]) + '</b>'; }).join('') + '</div>' +
      ((l.holdReasons || []).length ? '<p class="warn small">' + esc(t('held_because')) + ' ' + l.holdReasons.map(function (x) { return esc(t('hold_' + x)); }).join(' · ') + '</p>' : '');
  }
  // Silo de carga (escolha explícita). Silos incompatíveis com cereal/cor ficam desativados; o grau é verificado ao decidir.
  function siloPickHtml(f) {
    const item = { cereal: f.cereal, colour: f.colour || '', grade: '' };
    const cur = (f.dest || [])[0] || '';
    const opts = S.settings.silos.map(function (s) {
      const fit = L.siloFit(item, s), ss = siloSt(s), free = L.freeSpace(s, S.events);
      const off = !fit.ok || ss.held || ss.rejected || free === null || free <= 0;
      const info = fit.ok ? (s.grade ? gradeName(s.grade) : '') + ' · ' + (free === null ? t('cap_not_set') : t('free') + ' ' + fmtKg(free)) : t('silo_not_allowed');
      return '<option value="' + esc(s.id) + '"' + (cur === s.id ? ' selected' : '') + (off ? ' disabled' : '') + '>' + esc(s.id + ' · ' + siloDesig(s) + ' · ' + info) + '</option>';
    }).join('');
    return '<label>' + esc(t('load_silo')) + ' *<select name="siloPick"><option value="">—</option>' + opts + '</select></label>';
  }
  function gcfg(c) { return S.settings.grading[c] || {}; }
  function mcfg(c) { return S.settings.myco[c] || {}; }

  // Grau efectivo e decisão / effective grade and decision
  function formDecision() {
    const f = S.form;
    const r = L.intakeClass(f, gcfg(f.cereal), mcfg(f.cereal), f.cereal === 'Milho' ? S.settings.st : null);
    if (f.mode === 'release') {
      const g = f.qcGrade;
      return { r: r, grade: ACCEPT_GRADES.indexOf(g) >= 0 ? g : null, status: g === 'REJ' ? 'REJECTED' : g === 'HELD' || !g ? 'HELD' : 'ACCEPTED', kg: L.num(f.kg, 'kg') };
    }
    const status = r.code === 'REJ' ? 'REJECTED' : (r.code === 'HOLD' || r.code === 'NONE') ? 'HELD' : ACCEPT_GRADES.indexOf(r.code) >= 0 ? 'ACCEPTED' : null;
    return { r: r, grade: status === 'ACCEPTED' ? r.code : null, status: status, kg: L.num(f.kg, 'kg') };
  }
  // Silos possíveis para um item (cereal/cor/grau) / candidate silos
  function candidates(item, excludeId) {
    return S.settings.silos.filter(function (s) { return s.id !== excludeId; }).map(function (s) {
      let fit = L.siloFit(item, s);
      const ss = siloSt(s);
      // 0.12.0: silo em Vermelho / retido é aviso, não exclusão
      const free = L.freeSpace(s, S.events);
      return { s: s, fit: fit, free: free, ss: ss };
    });
  }
  function destPlan(item, kg, order) {
    const slots = order.map(function (id) { const s = siloById(id); return { id: id, avail: s ? (L.freeSpace(s, S.events) || 0) : 0 }; });
    const a = L.allocate(kg || 0, slots);
    const mism = a.parts.filter(function (p) { const s = siloById(p.silo); return s && L.siloFit(item, s).mismatch; }).map(function (p) { return p.silo; });
    return { parts: a.parts, short: a.short, mismatch: mism };
  }
  function resultBox(d) {
    const f = S.form, r = d.r;
    let cls = 'd3', title = '', body = [];
    const why = function (x) { return esc(t(PLABEL[x.k])) + ' ' + esc(fmtNum(x.v)) + ' → ' + esc(gradeName(L.GRADES[x.level])); };
    if (f.mode === 'release') {
      cls = 'd3'; title = t('matrix_grade') + ': ' + (r.matrix ? gradeName(r.matrix) : t('not_graded'));
      body = r.reasons.map(why);
    } else if (r.code === 'INVALID') { cls = 'd2'; title = t('check_values'); body = [r.invalid.map(function (k) { return esc(t(PLABEL[k])); }).join(', ')]; }
    else if (r.code === 'INCOMPLETE') { title = t('enter_values'); body = [r.missing.map(function (k) { return esc(t(PLABEL[k])); }).join(', ')]; }
    else if (r.code === 'NONE') { cls = 'd1'; title = t('not_graded'); body = [esc(t('no_grading_limits'))]; }
    else if (r.code === 'HOLD') { cls = 'd1'; title = t('HOLD'); body = r.hold.map(function (x) { return esc(t('hold_' + x)); }).concat([esc(t('matrix_grade')) + ': ' + esc(r.matrix ? gradeName(r.matrix) : t('not_graded')), esc(t('hold_note'))]); }
    else if (r.code === 'REJ') { cls = 'd2'; title = t('g_REJ'); body = r.reasons.filter(function (x) { return x.level === 3; }).map(why).concat([esc(t('reject_note'))]); }
    else if (r.code === 'PRI') { cls = 'd1'; title = gradeName('PRI'); body = r.reasons.map(why).concat([esc(t('pri_note')) + ' ' + esc(gradeName(r.baseGrade)) + '.']); }
    else { cls = r.code === 'OFF' ? 'd1' : 'd0'; title = gradeName(r.code); body = r.reasons.map(why); if (!body.length) body = [esc(t('all_ok'))]; if (r.code === 'OFF') body.push(esc(t('off_note'))); }
    let h = '<div class="decision ' + cls + '"><div class="small caps">' + esc(f.mode === 'release' ? t('qc_info') : t('auto_grade')) + '</div><div class="big">' + esc(title) + '</div>' +
      body.map(function (b) { return '<div>' + b + '</div>'; }).join('');
    if (r.notes.indexOf('low_moisture') >= 0) h += '<div class="small">' + esc(t('low_moisture')) + '</div>';
    if (r.moistBand !== null && r.moistBand !== undefined) h += '<div class="small"><span class="dot lv' + r.moistBand + '"></span>' + esc(t('storage_band')) + ': <b>' + esc(t('lv_' + r.moistBand)) + '</b> — ' + esc(t('mb_' + r.moistBand)) + '</div>';
    if (r.notAssessed.length) h += '<div class="small">' + esc(t('not_assessed')) + r.notAssessed.map(function (k) { return esc(t(PLABEL[k])); }).join(', ') + '</div>';
    if (f.mode !== 'release' && d.kg !== null && !isNaN(d.kg)) h += '<div class="small">' + esc(t('kg_read_as')) + ' ' + fmtKg(d.kg) + '</div>';
    return h + '</div>';
  }
  function pickerHtml(item, kg, order, plan, opts) {
    opts = opts || {};
    const cands = candidates(item, opts.exclude);
    const avail = cands.filter(function (c) { return c.fit.ok && !c.fit.mismatch && c.free !== null && c.free > 0 && order.indexOf(c.s.id) < 0; });
    const other = cands.filter(function (c) { return c.fit.ok && c.fit.mismatch && order.indexOf(c.s.id) < 0; });
    const blocked = cands.filter(function (c) { return c.fit.ok && !c.fit.mismatch && (c.free === null || c.free <= 0) && order.indexOf(c.s.id) < 0; });
    let h = '<div class="stack"><div class="lbl strong">' + esc(t('silos_for')) + ' ' + esc(cerName(item.cereal)) + (item.colour ? ' ' + esc(item.colour) : '') + ' · ' + esc(gradeName(item.grade)) + '</div>';
    h += avail.length ? '<div class="chips">' + avail.map(function (c) { return '<button type="button" class="chip" data-action="dest-add" data-silo="' + esc(c.s.id) + '">+ ' + esc(c.s.id) + ' <span class="muted">' + esc(t('free')) + ' ' + fmtKg(c.free) + '</span></button>'; }).join('') + '</div>'
      : '<p class="warn small">' + esc(t('no_silo_available')) + '</p>';
    const heldC = cands.filter(function (c) { return c.fit.why === 'held' && order.indexOf(c.s.id) < 0 && L.siloFit(item, c.s).ok; });
    if (heldC.length) h += '<div class="small flag">' + heldC.map(function (c) { return esc(c.s.id) + ': ' + esc(t('silo_held_short')); }).join(' · ') + '</div>';
    if (blocked.length) h += '<div class="small muted">' + blocked.map(function (c) { return esc(c.s.id) + ': ' + esc(c.free === null ? t('cap_not_set') : t('silo_full')); }).join(' · ') + '</div>';
    if (order.length) {
      h += '<div class="lbl">' + esc(t('dest_order')) + '</div>';
      h += order.map(function (id, i) {
        const p = plan.parts.find(function (x) { return x.silo === id; });
        const s = siloById(id);
        const mism = plan.mismatch.indexOf(id) >= 0;
        const blend = blendWarn(item, s);
        return (blend ? '<p class="warn small">' + esc(blend) + '</p>' : '') + '<div class="row destrow' + (mism ? ' mism' : '') + '"><span class="mono">' + (i + 1) + '. ' + esc(id) + '</span><span class="grow small muted">' + esc(s ? siloDesig(s) : '') + '</span><span class="strong">' + (p ? fmtKg(p.kg) : '0 kg') + '</span>' +
          '<button type="button" class="btn small" data-action="dest-rm" data-silo="' + esc(id) + '" aria-label="' + esc(t('remove')) + '">✕</button></div>';
      }).join('');
      if (plan.short > 0) h += '<p class="warn small">' + esc(t('short_space')) + ' ' + fmtKg(plan.short) + '</p>';
    }
    if (other.length) {
      h += '<details><summary class="small">' + esc(t('other_grade_silos')) + '</summary><div class="chips">' + other.map(function (c) {
        const full = c.free === null || c.free <= 0;
        return '<button type="button" class="chip warnchip" data-action="dest-add" data-silo="' + esc(c.s.id) + '"' + (full ? ' disabled' : '') + '>⚠ ' + esc(c.s.id) + ' · ' + esc(gradeName(c.s.grade)) + ' <span class="muted">' + esc(full ? (c.free === null ? t('cap_not_set') : t('silo_full')) : t('free') + ' ' + fmtKg(c.free)) + '</span></button>';
      }).join('') + '</div></details>';
    }
    return h + '</div>';
  }
  function authNeeds(grade, plan) {
    const n = [];
    if (grade === 'OFF') n.push(t('auth_offgrade'));
    if (grade === 'PRI') n.push(t('auth_pri'));
    plan.mismatch.forEach(function (id) { n.push(t('auth_mismatch') + ' ' + id + ' (' + gradeName(siloById(id).grade) + ' ≠ ' + gradeName(grade) + ')'); });
    return n;
  }
  function updateDyn() {
    const box = $('#dyn'); if (!box || !S.form) return;
    const f = S.form, d = formDecision();
    let h = resultBox(d);
    if (d.status === 'ACCEPTED' && d.grade) {
      const item = { cereal: f.cereal, colour: f.colour, grade: d.grade, hum: f.hum };
      if (f.cereal === 'Milho' && !f.colour) h += '<p class="warn">' + esc(t('need_colour')) + '</p>';
      else {
        const plan = destPlan(item, d.kg, f.dest);
        h += pickerHtml(item, d.kg, f.dest, plan);
        const needs = authNeeds(d.grade, plan);
        if (needs.length) h += authBlock(needs, f);
      }
    } else if (f.mode === 'release' && d.status === 'REJECTED') h += '<p class="warn small">' + esc(t('reject_note')) + '</p>';
    box.innerHTML = h;
  }
  // Identificador único do lote (UUID). Código REC-AAMMDD-NN é só apresentação / lot key = UUID, code = display only
  function newId() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : L.newUid(); }
  // Grava novo lote: chave UUID, código calculado a partir dos lotes existentes / save: UUID key + display code
  function addLotUnique(lot, events, tries) {
    tries = tries || 0;
    return DB.all('lots').then(function (all) {
      if (!lot.id) { lot.id = newId(); lot.uid = lot.id; }
      const nc = L.newLotCode(lot.date, all, S.settings && S.settings.deviceId);
      lot.code = nc.code; lot.codeState = nc.codeState;
      return DB.addMany([{ store: 'lots', obj: lot }].concat(events.map(function (e) { e.lot = lot.id; e.lots = [lot.id]; return { store: 'events', obj: e }; })));
    }).catch(function (err) {
      if (tries < 3 && err && err.name === 'ConstraintError') { lot.id = ''; lot.uid = ''; return addLotUnique(lot, events, tries + 1); }
      throw err;
    });
  }
  function saveLot() {
    const f = S.form;
    if (f.mode === 'release') return saveRelease();
    const kg = roundKg(L.num(f.kg, 'kg'));
    if (!f.date || !f.supplier.trim() || !f.cereal || kg === null || isNaN(kg) || kg <= 0) { toast(t('need_fields')); return; }
    if (f.cereal === 'Milho' && !f.colour) { toast(t('need_colour')); return; }
    const d = formDecision(), r = d.r;
    if (r.code === 'INVALID') { toast(t('check_values')); return; }
    if (r.code === 'INCOMPLETE') { toast(t('enter_values') + ': ' + r.missing.map(function (k) { return t(PLABEL[k]); }).join(', ')); return; }
    gate('prod', f.pin).then(function (w) { if (w) saveLotAs(f, d, r, kg, w); });
  }
  function saveLotAs(f, d, r, kg, w) {
    f.responsible = w.title;
    const now = new Date().toISOString();
    const lot = {
      id: newId(), uid: '', date: f.date, time: f.time, guia: f.guia, supplier: f.supplier.trim(), origin: f.origin, cereal: f.cereal, colour: f.cereal === 'Milho' ? f.colour : '',
      plate: f.plate, kg: kg, hum: L.num(f.hum), fat: L.num(f.fat), fm: L.num(f.fm), brk: L.num(f.brk), dis: L.num(f.dis), sw: L.num(f.sw),
      ins: f.ins, odor: f.odor, afla: L.num(f.afla), don: L.num(f.don), fum: L.num(f.fum),
      pitStart: f.pitStart || '', siloEnd: f.siloEnd || '', cycleMin: cycleMin(f.pitStart, f.siloEnd),
      matrix: r.matrix, auto: r.code, reasons: r.reasons, holdReasons: r.hold, gradeNotes: r.notes, grade: d.grade, status: d.status,
      dest: [], auth: [], responsible: w.title, role: w.role, notes: f.notes, createdAt: now,
      history: [{ at: now, status: d.status, grade: d.grade, by: w.title }]
    };
    lot.uid = lot.id;
    finishAccept(lot, d, f, function (lot2, evs) {
      addLotUnique(lot2, evs).then(function () { return after(f.responsible, lot2.supplier); }).then(function () {
        S.form = null; render(); toast(t('saved') + ': ' + (lot2.code || lot2.id) + ' · ' + t('st_' + lot2.status) + (lot2.grade ? ' · ' + gradeName(lot2.grade) : ''));
      }).catch(function () { toast(t('save_failed')); });
    });
  }
  // Para lotes aceites: valida silos, capacidade e autorizações; depois chama done(lot, events)
  function finishAccept(lot, d, f, done) {
    if (d.status !== 'ACCEPTED') { done(lot, []); return; }
    const item = { cereal: lot.cereal, colour: lot.colour, grade: d.grade };
    if (!f.dest.length) { toast(t('need_silo')); return; }
    const plan = destPlan(item, lot.kg, f.dest);
    if (plan.short > 0) { toast(t('short_space') + ' ' + fmtKg(plan.short)); return; }
    const bad = f.dest.filter(function (id) { const s = siloById(id); return !s || !L.siloFit(item, s).ok; });   // 0.12.0: Vermelho / retido não bloqueia
    if (bad.length) { toast(t('silo_not_allowed') + ' ' + bad.join(', ')); return; }
    const needs = authNeeds(d.grade, plan);
    const badIn = L.binCheck(plan.parts.map(function (p) { return { silo: p.silo, type: 'IN', kg: p.kg }; }), S.events);
    if (badIn.length) { toast(binMsg(badIn[0])); return; }
    const go = function (auth) {
      const by = (f.mode === 'release' ? f.qcName : f.responsible) || '';
      if (auth) lot.auth = (lot.auth || []).concat([auth]);
      lot.dest = plan.parts;
      const evs = plan.parts.map(function (p) {
        return { date: L.today(), time: L.nowTime(), silo: p.silo, type: 'IN', lot: lot.id, lots: [lot.id], kg: p.kg, place: 'INTAKE', prodLot: '', operator: by.trim(),
          notes: plan.mismatch.indexOf(p.silo) >= 0 ? t('auth_mismatch') + ' — ' + (auth ? auth.by + ': ' + auth.reason : '') : '', auth: plan.mismatch.indexOf(p.silo) >= 0 ? auth : null };
      });
      if (f.mode === 'new') evs.forEach(function (e) { e.date = f.date; e.time = f.time; });
      done(lot, evs);
    };
    if (!needs.length) { go(null); return; }
    verifyAuth(f, needs).then(function (auth) { if (!auth) return; f.auth_pin = ''; go(auth); });
  }
  function saveRelease() {
    const f = S.form;
    if (!f.qcGrade) { toast(t('need_qc_decision')); return; }
    if (!(f.qcReason || '').trim()) { toast(t('need_qc_fields')); return; }
    const d = formDecision();
    const lot = S.lots.find(function (l) { return l.id === f.id; });
    if (!lot || lot.status !== 'HELD') { toast(t('save_failed')); return; }
    gate('top', f.pin).then(function (w) { if (!w) return; f.qcName = w.title; saveReleaseAs(f, d, lot); });
  }
  function saveReleaseAs(f, d, lot) {
    const now = new Date().toISOString();
    const upd = clone(lot);
    upd.status = d.status; upd.grade = d.grade;
    upd.qc = (upd.qc || []).concat([{ at: now, decision: f.qcGrade, by: f.qcName.trim(), reason: f.qcReason.trim() }]);
    upd.history = (upd.history || []).concat([{ at: now, status: d.status, grade: d.grade, by: f.qcName.trim(), reason: f.qcReason.trim() }]);
    finishAccept(upd, d, f, function (lot2, evs) {
      DB.addMany([{ store: 'lots', obj: lot2, put: true }].concat(evs.map(function (e) { return { store: 'events', obj: e }; })))
        .then(function () { return after(f.qcName, null); })
        .then(function () { S.form = null; render(); toast(t('saved') + ': ' + (lot2.code || lot2.id) + ' · ' + t('st_' + lot2.status)); })
        .catch(function () { toast(t('save_failed')); });
    });
  }
  function after(person, supplier) {
    if (supplier && S.settings.suppliers.indexOf(supplier) < 0) S.settings.suppliers.push(supplier);
    return saveSettings().then(load);
  }

  // ---------------- silos ----------------
  // Estado de armazenagem de um silo (SOP-OPS-002) / storage status of a silo
  function siloSt(s, recs) {
    const c = L.siloContents(s.id, S.events);
    const byId = {}; S.lots.forEach(function (l) { byId[l.id] = l; });
    return Object.assign(L.siloStatus({ siloId: s.id, recs: recs || S.mon, sevents: S.sev.filter(function (e) { return e.silo === s.id; }),
      lots: c.lots.map(function (id) { return byId[id]; }).filter(Boolean), emptyStamp: c.lastEmpty ? L.recStamp(c.lastEmpty) : null,
      st: S.settings.st, now: { date: L.today(), time: L.nowTime() }, kg: c.kg }), { kg: c.kg, lots: c.lots });
  }
  function lvChip(ss) {
    if (ss.noData) return '<span class="badge b-none">' + esc(t('lv_nodata')) + '</span>';
    return '<span class="badge lv' + ss.level + '">' + esc(t('lv_' + ss.level)) + '</span>';
  }
  function drvText(d, ss) {
    const ev = ss.lastEval || {};
    // registos SENSOR: ponto = (cabo − 1) × 8 + sensor
    const sensRec = ss.lastTemp && ss.lastTemp.kind === 'SENSOR';
    const pl = function (p) { return sensRec ? t('sn_cable') + ' ' + (Math.floor((p - 1) / 8) + 1) + ' · ' + t('sn_sensor') + ' ' + ((p - 1) % 8 + 1) : 'P' + p; };
    if (d.p === 'temp') return t('drv_temp') + ' ' + fmt1(d.v) + ' °C' + (ev.maxPoint ? ' (' + pl(ev.maxPoint) + ')' : '') + (sensRec ? ' — ' + t('sn_by') : '');
    if (d.p === 'dt') return 'ΔT ' + (d.v > 0 ? '+' : '') + fmt1(d.v) + ' °C' + (ev.dtPoint ? ' (' + pl(ev.dtPoint) + ')' : '');
    if (d.p === 'odour') return t('od_' + d.v);
    if (d.p === 'fault') return t('drv_fault');
    if (d.p === 'moist') return t('drv_moist') + ' ' + fmtNum(d.v) + ' %';
    if (d.p === 'moist_entry') return t('drv_moist_entry') + ' ' + fmtNum(d.v) + ' %';
    if (d.p === 'moist_rise') return t('drv_moist_rise') + ' +' + fmtNum(d.v) + ' %';
    if (d.p === 'insects') return t('drv_insects') + ': ' + fmtNum(d.v, 0);
    if (d.p === 'treat_pending') return t('drv_treat') + ' ' + d.v;
    return d.p;
  }
  function drvList(ss, minLevel) {
    const ds = ss.drivers.filter(function (d) { return d.level >= (minLevel || 0); });
    return ds.length ? '<div class="drivers">' + ds.map(function (d) { return '<span class="drv"><span class="dot lv' + d.level + '"></span>' + esc(drvText(d, ss)) + '</span>'; }).join('') + '</div>' : '';
  }
  function ageText(ss) {
    if (ss.ageDays !== null) return t('age') + ': ' + ss.ageDays + ' ' + t('days');
    if (ss.unknownAge) return t('age_unknown');
    return '';
  }
  // Aviso "não misturar húmido em seco" (SOP-OPS-002 passo 3, erro 5)
  function blendWarn(item, s) {
    if (!s || item.hum === undefined) return '';
    const lb = L.moistBand(item.hum, S.settings.st);
    if (lb === null) return '';
    const ss = siloSt(s);
    if (!ss.lots.length || ss.kg <= 0) return '';
    const m = ss.drivers.find(function (d) { return d.p === 'moist' || d.p === 'moist_entry'; });
    if (!m || lb <= m.level) return '';
    return s.id + ': ' + t('blend_warn') + ' (' + t('lv_' + lb) + ' → ' + t('lv_' + m.level) + ')';
  }
  function silosView() {
    if (!S.settings.silos.length) return '<p class="warn">' + esc(t('no_silos')) + '</p>';
    const lotsById = {}; S.lots.forEach(function (l) { lotsById[l.id] = l; });
    let h = '<button class="btn primary block" data-action="discharge">' + esc(t('act_out')) + '</button>' + reconCard() + (DR ? DR.card() : '') + fifoCard() + tempLegend();
    S.settings.silos.forEach(function (s) {
      const ss = siloSt(s), c = { kg: ss.kg, lots: ss.lots };
      const bs = L.binState(s, S.events), cap = bs.cap;
      const hasCap = cap !== null && cap > 0;
      const pct = hasCap ? Math.min(100, Math.round(c.kg / cap * 100)) : null;
      const full = bs.state === 'FULL';
      const blockOut = ss.held || ss.rejected;
      h += '<div class="card stack"><div class="row"><div class="grow"><div class="big2">' + esc(s.id) + ' ' + lvChip(ss) + '</div><div class="small muted">' + esc(siloDesig(s)) + (ageText(ss) ? ' · ' + esc(ageText(ss)) : '') + '</div></div>' +
        '<div class="right"><div class="strong">' + fmtKg(c.kg) + '</div><div class="small muted">' + (hasCap ? esc(t('of')) + ' ' + fmtKg(cap) + ' · ' + pct + '%' : esc(t('cap_not_set'))) + '</div></div></div>';
      const tsc = tempScale(s.id);
      if (hasCap || tsc) h += '<div class="qtrow"><div class="grow">' + (hasCap ? '<div class="bar' + (full ? ' full' : '') + '"><div style="width:' + pct + '%"></div></div>' : '') + '</div>' + tsc + '</div>';
      if (full) h += '<div class="badge b-REJECTED fit">' + esc(t('silo_full')) + '</div>';
      if (bs.state === 'EMPTY') h += '<div class="badge b-HELD fit">' + esc(t('silo_empty')) + '</div>';
      if (bs.state === 'NEG') h += '<p class="warn small">' + esc(t('negative_stock')) + '</p>';
      if (!S.events.some(function (e) { return e.type === 'OPENING' && e.silo === s.id; })) h += '<button type="button" class="btn small" data-action="silo-opening" data-silo="' + esc(s.id) + '">' + esc(t('act_opening')) + '</button>';
      if (ss.holdWarn) h += '<p class="warn">⚠ ' + esc(t('warn_red_banner')) + '</p><button type="button" class="btn small" data-action="corr-status" data-silo="' + esc(s.id) + '">' + esc(t('corr_status')) + '</button>';
      if (ss.rejectWarn) h += '<p class="warn">⚠ ' + esc(t('warn_reject_banner')) + '</p>';
      h += drvList(ss, 1);
      h += '<details><summary class="small muted">' + esc(t('lots_in_silo')) + ' (' + c.lots.length + ')</summary>' +
        (c.lots.length ? c.lots.map(function (id) { const l = lotsById[id]; return '<div class="row small"><span class="mono grow">' + esc(l ? (l.code || l.id) : id) + '</span><span class="muted">' + (l ? esc(l.date) + ' · ' + esc(cerName(l.cereal)) + (l.colour ? ' ' + esc(l.colour) : '') + ' · ' + esc(gradeName(l.grade)) + ' · ' + esc(l.supplier) : '') + '</span></div>'; }).join('') : '<div class="muted small">' + esc(t('empty_silo')) + '</div>') + '</details>';
      const dis = c.kg > 0 && !blockOut ? '' : ' disabled';
      h += '<div class="grid2"><button class="btn small" data-action="discharge" data-silo="' + esc(s.id) + '"' + dis + '>' + esc(t('act_out_short')) + '</button>' +
        '<button class="btn small" data-action="silo-transfer" data-silo="' + esc(s.id) + '"' + dis + '>' + esc(t('act_transfer')) + '</button>' +
        '<button class="btn small" data-action="silo-empty" data-silo="' + esc(s.id) + '">' + esc(t('act_empty')) + '</button>' +
        '<button class="btn small" data-action="corr-stock" data-silo="' + esc(s.id) + '">' + esc(t('corr_stock')) + '</button></div></div>';   // Zhax 14-12-2026: corrigir a quantidade no próprio silo (PIN Supervisor ou acima + justificação)
    });
    h += corrLog();
    const evs = L.sortEvents(S.events).reverse().slice(0, 50);
    h += '<h2>' + esc(t('events')) + '</h2>' + movChart();
    h += '<details class="card"><summary><b>' + esc(t('mov_list')) + '</b> (' + evs.length + ')</summary>';
    h += evs.length ? evs.map(function (e) {
      const what = e.type === 'TRANSFER' ? esc(e.silo) + ' → ' + esc(e.toSilo) : esc(e.silo);
      return '<div class="card row small"><div class="grow"><strong>' + esc(t('ev_' + e.type)) + '</strong> · ' + what + (e.place && e.type === 'OUT' ? ' → ' + esc(placeName(e.place)) + (e.bin ? ' · ' + esc(e.bin) : '') : '') + (e.auth ? ' · <span class="flag">⚠ ' + esc(t('authorized')) + '</span>' : '') +
        '<div class="muted">' + esc(e.date) + ' ' + esc(e.time) + (e.lots && e.lots.length ? ' · ' + e.lots.map(function (x) { return esc(L.lotLabel(S.lots, x)); }).join(', ') : '') + (e.prodLot ? ' · ' + esc(e.prodLot) : '') + (e.operator ? ' · ' + esc(e.operator) : '') + '</div></div><div>' + (e.kg ? fmtKg(e.kg) : (e.type === 'EMPTY' && e.writeOff ? '−' + fmtKg(e.writeOff) : '')) + '</div></div>';
    }).join('') : '<p class="muted">' + esc(t('no_events')) + '</p>';
    return h + '</details>';
  }

  // Zhax 18-12-2026 (tarde): movimentos em gráfico — kg por dia nos últimos 14 dias (entradas para cima, saídas para a moagem para baixo, transferências à parte)
  function movChart() {
    const N = 14, d0 = L.addDays(L.today(), -(N - 1)), days = [];
    for (let i = 0; i < N; i++) days.push({ d: L.addDays(d0, i), inn: 0, out: 0, tr: 0 });
    const bySilo = {};
    S.events.forEach(function (e) {
      const i = days.findIndex(function (x) { return x.d === e.date; }), kg = L.num(e.kg);
      if (i < 0 || kg === null || isNaN(kg) || kg <= 0) return;
      const k = e.type === 'IN' ? 'inn' : e.type === 'OUT' ? 'out' : e.type === 'TRANSFER' ? 'tr' : null;
      if (!k) return;
      days[i][k] += kg;
      const add = function (id, f) { if (!id) return; bySilo[id] = bySilo[id] || { inn: 0, out: 0, trIn: 0, trOut: 0 }; bySilo[id][f] += kg; };
      if (k === 'inn') add(e.silo, 'inn'); else if (k === 'out') add(e.silo, 'out'); else { add(e.silo, 'trOut'); add(e.toSilo, 'trIn'); }
    });
    const tot = days.reduce(function (a, x) { return { inn: a.inn + x.inn, out: a.out + x.out, tr: a.tr + x.tr }; }, { inn: 0, out: 0, tr: 0 });
    if (!tot.inn && !tot.out && !tot.tr) return '<p class="small muted">' + esc(t('mov_none')) + '</p>';
    const W = 340, H = 170, pl = 34, pr = 6, pt = 8, pb = 18, mid = pt + (H - pt - pb) / 2;
    const mx = Math.max.apply(null, days.map(function (x) { return Math.max(x.inn, x.out, x.tr); })) || 1, half = (H - pt - pb) / 2;
    const bw = (W - pl - pr) / N, ton = function (v) { return fmtNum(v / 1000, v >= 10000 ? 0 : 1) + ' t'; };
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(t('mov_chart')) + '">';
    g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + mid + '" y2="' + mid + '" stroke="#999"/>';
    g += '<text x="' + (pl - 4) + '" y="' + (pt + 8) + '" font-size="9" text-anchor="end" fill="#666">' + esc(ton(mx)) + '</text><text x="' + (pl - 4) + '" y="' + (H - pb) + '" font-size="9" text-anchor="end" fill="#666">' + esc(ton(mx)) + '</text>';
    days.forEach(function (x, i) {
      const x0 = pl + i * bw, w = Math.max(2, bw * 0.38);
      const hi = x.inn / mx * half, ho = x.out / mx * half, ht = x.tr / mx * half;
      const tip = x.d.split('-').reverse().join('/') + ' · ' + t('mov_in') + ' ' + ton(x.inn) + ' · ' + t('mov_out') + ' ' + ton(x.out) + ' · ' + t('mov_tr') + ' ' + ton(x.tr);
      g += '<g><title>' + esc(tip) + '</title>';
      if (hi) g += '<rect x="' + (x0 + bw * 0.08).toFixed(1) + '" y="' + (mid - hi).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hi.toFixed(1) + '" fill="#2F7D4A"/>';
      if (ht) g += '<rect x="' + (x0 + bw * 0.54).toFixed(1) + '" y="' + (mid - ht).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + ht.toFixed(1) + '" fill="#4A78A8"/>';
      if (ho) g += '<rect x="' + (x0 + bw * 0.08).toFixed(1) + '" y="' + mid + '" width="' + w.toFixed(1) + '" height="' + ho.toFixed(1) + '" fill="#C27A12"/>';
      g += '<rect x="' + x0.toFixed(1) + '" y="' + pt + '" width="' + bw.toFixed(1) + '" height="' + (H - pt - pb) + '" fill="transparent"/></g>';
      if (i % 2 === (N - 1) % 2) g += '<text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 5) + '" font-size="9" text-anchor="middle" fill="#666">' + esc(x.d.slice(8, 10) + '/' + x.d.slice(5, 7)) + '</text>';
    });
    g += '</svg>';
    const key = function (c, k, v) { return '<span class="small"><span style="display:inline-block;width:10px;height:10px;background:' + c + ';margin-right:4px"></span>' + esc(t(k)) + ' <b>' + esc(ton(v)) + '</b></span>'; };
    const ids = Object.keys(bySilo).sort();
    const tbl = '<div class="tablewrap"><table class="tbl small"><tr><th>' + esc(t('silo')) + '</th><th>' + esc(t('mov_in')) + '</th><th>' + esc(t('mov_out')) + '</th><th>' + esc(t('mov_trin')) + '</th><th>' + esc(t('mov_trout')) + '</th></tr>' +
      ids.map(function (id) { const b = bySilo[id], c = function (v) { return v ? esc(ton(v)) : '—'; }; return '<tr><td class="mono">' + esc(id) + '</td><td>' + c(b.inn) + '</td><td>' + c(b.out) + '</td><td>' + c(b.trIn) + '</td><td>' + c(b.trOut) + '</td></tr>'; }).join('') + '</table></div>';
    return '<div class="card stack"><div class="small muted">' + esc(t('mov_note', { n: N })) + '</div>' + g +
      '<div class="row" style="gap:12px;flex-wrap:wrap">' + key('#2F7D4A', 'mov_in', tot.inn) + key('#C27A12', 'mov_out', tot.out) + key('#4A78A8', 'mov_tr', tot.tr) + '</div>' + tbl + '</div>';
  }

  // Zhax 14-12-2026: registo das correcções de quantidade (quando, quem, silo, antes → depois, justificação)
  function corrLog() {
    const adj = L.sortEvents(S.events.filter(function (e) { return e.type === 'ADJUST' || e.type === 'RECLASS'; })).reverse();
    let h = '<details class="card"><summary><b>' + esc(t('corr_log')) + '</b> (' + adj.length + ')</summary><p class="small muted">' + esc(t('corr_note')) + '</p>';
    if (!adj.length) return h + '<p class="muted small">' + esc(t('corr_log_none')) + '</p></details>';
    h += '<div class="tablewrap"><table class="tbl small"><tr><th>' + esc(t('date')) + '</th><th>' + esc(t('silo')) + '</th><th>' + esc(t('corr_before')) + '</th><th>' + esc(t('corr_after')) + '</th><th>' + esc(t('corr_reason')) + '</th><th>' + esc(t('corr_by')) + '</th></tr>' +
      adj.slice(0, 100).map(function (e) {
        const dz = function (d) { return d && typeof d === 'object' ? siloDesig(d) : null; };
        const from = dz(e.from) || (function (v) { return v === null || isNaN(v) ? '—' : fmtKg(v); })(L.num(e.from)), to = dz(e.to) || (function (v) { return v === null || isNaN(v) ? '—' : fmtKg(v); })(L.num(e.to));
        return '<tr><td>' + esc(e.date) + ' ' + esc(e.time) + '</td><td class="mono">' + esc(e.silo) + '</td><td>' + (e.type === 'RECLASS' ? esc(from) : from) + '</td><td>' + (e.type === 'RECLASS' ? esc(to) : to) +
          '</td><td>' + esc(e.reason || e.notes || '') + '</td><td>' + esc(e.operator || '') + '</td></tr>';
      }).join('') + '</table></div>';
    return h + '</details>';
  }

  // Conciliação com a Mill-QC: descargas para as bins (esta app) vs receção nas bins (ficheiro). Tolerância 0 kg (P4).
  const evMs = function (e) { return new Date(e.date + 'T' + (e.time || '00:00')).getTime(); }; // hora local do telemóvel
  const fmtDiff = function (d) { return (d > 0 ? '+' : d < 0 ? '−' : '') + fmtNum(Math.abs(d), 3) + ' kg'; };
  function refreshRecon() {
    S.recon = { loading: true }; render();
    window.FeedSync.fetchStatus().then(function (st) { S.recon = { status: st }; })
      .catch(function (e) { S.recon = { error: e.message, last: window.FeedSync.lastStatus() }; })
      .then(function () { if (S.tab === 'prod') render(); });
  }
  // ---------------- FIFO (0.15.0) ----------------
  const fifoKg = function (id) { return siloSt(siloById(id)).kg; };
  function fifoCard() {
    if (!window.Fifo) return '';
    const q = window.Fifo.queues(S.settings.silos, S.events, fifoKg), lotsById = {};
    S.lots.forEach(function (l) { lotsById[l.id] = l; });
    const dm = function (e) { return e ? String(e.date || '').split('-').reverse().slice(0, 2).join('/') + ' ' + (e.time || '') : '—'; };
    const lotTxt = function (e) { return (e.from ? t('fifo_from') + ' ' + e.from + (e.lots.length ? ' · ' : '') : '') + e.lots.map(function (id) { return (lotsById[id] && (lotsById[id].code || lotsById[id].id)) || id; }).join(', '); };
    return '<div class="card stack"><h2>' + esc(t('fifo_title')) + '</h2><p class="small muted">' + esc(t('fifo_note')) + '</p>' +
      (q.length ? q.map(function (g) {
        return '<div class="lbl strong">' + esc(g.grade ? siloDesig(g) : t('not_designated')) + '</div>' + g.silos.map(function (s) {
          return '<details><summary>' + s.pos + '. <b>' + esc(s.id) + '</b> · ' + esc(t('fifo_since')) + ' ' + esc(dm(s.firstIn)) + ' · ' + fmtKg(s.kg) + (s.pos === 1 ? ' · <b>' + esc(t('fifo_next')) + '</b>' : '') + '</summary>' +
            (s.entries.length ? '<table class="tbl small"><tr><th>' + esc(t('fifo_when')) + '</th><th>' + esc(t('fifo_lot')) + '</th><th>kg</th></tr>' + s.entries.map(function (e) {
              return '<tr><td>' + esc(dm(e)) + '</td><td>' + esc(lotTxt(e) || (e.type === 'OPENING' ? t('fifo_opening') : '—')) + '</td><td>' + fmtKg(e.kg) + '</td></tr>'; }).join('') + '</table>'
              : '<p class="small muted">' + esc(t('fifo_noentry')) + '</p>') + '</details>';
        }).join('');
      }).join('') : '<p class="small muted">' + esc(t('fifo_empty')) + '</p>') + '</div>';
  }
  function fifoWarns(ids) {
    if (!window.Fifo) return [];
    return ids.map(function (id) { const f = window.Fifo.outOfOrder(id, ids, S.settings.silos, S.events, fifoKg); return f ? t('fifo_warn').replace('{s}', id).replace('{f}', f) : null; }).filter(Boolean);
  }
  // 0.20.0 (Zhax, 17-11-2026): bins D/M — só tipo (cor), grau, quantidade, % cheia e movimento do mês (descargas registadas aqui)
  function reconCard() {
    const r = S.recon;
    let h = '<div class="card stack"><div class="row"><h2 class="grow">' + esc(t('bm_title')) + '</h2>';
    if (!window.FeedSync || !window.FeedSync.configured() || !window.BinsFeed) return h + '</div><p class="small muted">' + esc(FEED_MSG.FEED_NOT_CONFIGURED) + '.</p></div>';
    h += '<button type="button" class="btn small" data-action="recon-refresh"' + (r && r.loading ? ' disabled' : '') + '>' + esc(r && r.loading ? t('rc_reading') : t('bm_read')) + '</button></div>';
    const status = r && (r.status || r.last);
    const bins = status && status.bins ? status.bins : DIRTY_BINS.map(function (b) { return { id: b }; });
    h += '<table class="tbl"><tr><th></th><th>' + esc(t('bm_type')) + '</th><th>' + esc(t('bm_grade')) + '</th><th>kg</th><th>%</th></tr>' +   /* Zhax 23-12-2026: sem a coluna MTD */
      bins.map(function (b) {
        const cap = Number(b.binCapKg) || null, kg = typeof b.kg === 'number' ? b.kg : null;
        return '<tr><td class="strong">' + esc(b.id) + '</td><td>' + esc(b.colour || '—') + '</td><td>' + esc(b.grade || '—') + '</td><td class="n">' + (kg === null ? '—' : fmtKg(kg)) +
          '</td><td class="n">' + (kg !== null && cap ? Math.round(kg / cap * 1000) / 10 + ' %' : '—') + '</td></tr>';
      }).join('') + '</table>';
    return h + '</div>';
  }

  // ---------------- monitorização / storage monitoring (SOP-OPS-002) ----------------
  function shiftLabel(sh) { return sh.date + ' · ' + t('shift') + ' ' + sh.start + '–' + sh.end; }
  function inspView() {
    if (!S.settings.silos.length) return '<p class="warn">' + esc(t('no_silos')) + '</p>';
    // Zhax 18-12-2026: só os silos com milho (os vazios não são analisados)
    const every = S.settings.silos.map(function (s) { return { s: s, ss: siloSt(s) }; });
    const all = every.filter(function (x) { return withMaize(x.s, x.ss); }), skipped = every.filter(function (x) { return !withMaize(x.s, x.ss); }).map(function (x) { return x.s.id; });
    let h = window.__tempTrend ? window.__tempTrend.card(S.temps, all.map(function (x) { return x.s.id; })) : '';
    h += '<p class="small muted">' + esc(t('mon_only_maize', { n: all.length })) + (skipped.length ? ' ' + esc(t('mon_skipped', { s: skipped.join(', ') })) : '') + '</p>';   // 0.13.0: tendência do mês (silo-temps.json do pipeline)
    all.forEach(function (x) {
      const s = x.s, ss = x.ss;
      const openEv = S.sev.find(function (e) { return e.silo === s.id && e.status === 'OPEN'; });
      h += '<div class="card stack"><div class="row"><div class="grow"><div class="big2">' + esc(s.id) + ' ' + lvChip(ss) + '</div><div class="small muted">' + esc(siloDesig(s)) + ' · ' + fmtKg(ss.kg) + (ageText(ss) ? ' · ' + esc(ageText(ss)) : '') + '</div></div></div>';
      if (ss.level === 5) h += '<p class="holdbar">🚨 ' + esc(t('emerg_banner')) + '</p>';
      if (ss.holdWarn) h += '<p class="warn">⚠ ' + esc(t('warn_red_banner')) + '</p>';
      if (ss.rejectWarn) h += '<p class="warn">⚠ ' + esc(t('warn_reject_banner')) + '</p>';
      if (ss.level === 3) h += '<p class="warn small">' + esc(t('orange_banner')) + '</p>';
      if (ss.lastDisp && !ss.holdWarn) h += '<p class="small">' + esc(t('disp_last')) + ': <b>' + esc(t('disp_' + ss.lastDisp.decision)) + '</b> — ' + esc(ss.lastDisp.by) + ', ' + esc(ss.lastDisp.date) + '</p>';
      h += drvList(ss, 0);
      if (ss.weeklyDue) h += '<div class="small flag">⏰ ' + esc(t('weekly_due')) + (ss.lastWeekly ? ' (' + esc(t('last')) + ': ' + esc(ss.lastWeekly.date) + ')' : '') + '</div>';
      else if (ss.lastWeekly) h += '<div class="small muted">' + esc(t('weekly_last')) + ': ' + esc(ss.lastWeekly.date) + '</div>';
      if (openEv) h += '<div class="row small"><span class="grow flag">⚠ ' + esc(t('event_open')) + ' ' + esc(openEv.date) + '</span><button class="btn small" data-action="mon-event" data-id="' + esc(openEv.id) + '">' + esc(t('event_btn')) + '</button></div>';
      h += '<div class="grid2">' +
        '<button class="btn small" data-action="mon-weekly" data-silo="' + esc(s.id) + '">' + esc(t('act_weekly')) + '</button>' +
        '<button class="btn small" data-action="mon-treat" data-silo="' + esc(s.id) + '">' + esc(t('act_treat')) + '</button></div>';
      if (ss.holdWarn) h += '<button class="btn small primary" data-action="mon-disp" data-silo="' + esc(s.id) + '">' + esc(t('act_disp')) + '</button>';
      h += '</div>';
    });
    // Revisão semanal de idade (passo 8)
    const rev = all.filter(function (x) { return x.ss.kg > 0; }).sort(function (a, b) {
      if (b.ss.level !== a.ss.level) return b.ss.level - a.ss.level;
      const aa = a.ss.ageDays === null ? 99999 : a.ss.ageDays, bb = b.ss.ageDays === null ? 99999 : b.ss.ageDays;
      return bb - aa;
    });
    h += '<h2>' + esc(t('age_review')) + '</h2><p class="small muted">' + esc(t('age_review_note')) + '</p>';
    h += rev.length ? '<div class="card"><table class="lim"><thead><tr><th>' + esc(t('silo')) + '</th><th>' + esc(t('status')) + '</th><th>' + esc(t('age')) + '</th><th>kg</th></tr></thead><tbody>' +
      rev.map(function (x) { return '<tr><td><b>' + esc(x.s.id) + '</b><div class="small muted">' + esc(siloDesig(x.s)) + '</div></td><td>' + lvChip(x.ss) + '</td><td>' + (x.ss.ageDays !== null ? x.ss.ageDays + ' ' + esc(t('days')) : '<span class="flag">' + esc(t('unknown')) + '</span>') + '</td><td>' + fmtKg(x.ss.kg) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">' + esc(t('no_stock')) + '</p>';
    // Eventos fechados recentes e histórico
    const ids = all.map(function (x) { return x.s.id; });
    const hist = S.mon.filter(function (r) { return ids.indexOf(r.silo) >= 0; }).sort(function (a, b) { return L.recStamp(b) < L.recStamp(a) ? -1 : 1; }).slice(0, 40);
    h += '<h2>' + esc(t('mon_history')) + '</h2>' + monCharts(all);
    h += hist.length ? '<details class="card"><summary><b>' + esc(t('mon_list')) + '</b> (' + hist.length + ')</summary>' + hist.map(monRow).join('') + '</details>' : '<p class="muted">' + esc(t('no_insp')) + '</p>';
    const closed = S.sev.filter(function (e) { return e.status === 'CLOSED' && ids.indexOf(e.silo) >= 0; }).slice(-10).reverse();
    if (closed.length) h += '<h2>' + esc(t('events_closed')) + '</h2>' + closed.map(function (e) { return '<div class="card small"><b>' + esc(e.silo) + '</b> · ' + esc(e.date) + ' → ' + esc(lt(e.closedAt).slice(0, 10)) + ' · ' + esc(t('lv_' + e.level)) + '<div>' + esc(t('cause')) + ': ' + esc(e.cause) + ' — ' + esc(e.closedBy) + '</div></div>'; }).join('');
    return h;
  }
  // Zhax 18-12-2026: silo com milho = cereal Milho e quantidade > 0 no registo deste telemóvel
  function withMaize(s, ss) { return !!(s && s.cereal === 'Milho' && s.grade && (s.cereal !== 'Milho' || s.colour) && ss && ss.kg > 0); }   // Zhax 18-12 (tarde): só silos com conteúdo atribuído (cereal, cor, grau) e quantidade
  // Zhax 18-12-2026: histórico em gráfico — por silo com milho, temperatura máxima (voltas e semanal) dos últimos 30 dias,
  // ponto na cor do nível; humidade semanal por baixo. Só o que foi registado (sem pontos inventados).
  function monCharts(all) {
    const since = L.addDays(L.today(), -30), W = 320, H = 110, pl = 30, pr = 8, pt = 8, pb = 20;
    const cards = all.map(function (x) {
      const rs = S.mon.filter(function (r) { return r.silo === x.s.id && r.date >= since && (r.kind === 'ROUND' || r.kind === 'WEEKLY'); }).sort(function (a, b) { return L.recStamp(a) < L.recStamp(b) ? -1 : 1; });
      const pts = rs.map(function (r) {
        const e = L.roundEval(r, r.kind === 'ROUND' ? prevRoundOf(r) : prevWeeklyOf(r), S.settings.st);
        return { r: r, t: new Date(r.date + 'T' + (r.time || '12:00')).getTime(), v: e.maxT, lv: e.level };
      }).filter(function (p) { return p.v !== null && isFinite(p.t); });
      const wk = rs.filter(function (r) { return r.kind === 'WEEKLY' && L.num(r.moist) !== null && !isNaN(L.num(r.moist)); });
      let svg = '<p class="small muted">' + esc(t('mon_no_temp')) + '</p>';
      if (pts.length) {
        const t0 = new Date(since + 'T00:00').getTime(), t1 = Date.now(), vs = pts.map(function (p) { return p.v; });
        const lo = Math.floor(Math.min.apply(null, vs) / 5) * 5, hi = Math.max(lo + 10, Math.ceil(Math.max.apply(null, vs) / 5) * 5);
        const X = function (tm) { return pl + (W - pl - pr) * Math.max(0, Math.min(1, (tm - t0) / Math.max(1, t1 - t0))); }, Y = function (v) { return pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo)); };
        const COL = ['#1F6B3A', '#4F8A3C', '#C98A00', '#D2621B', '#A3261C', '#5E0B0B'];
        let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(x.s.id + ' ' + t('mon_tmax')) + '">';
        [lo, (lo + hi) / 2, hi].forEach(function (v) { g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#ddd"/><text x="' + (pl - 4) + '" y="' + (Y(v) + 4) + '" font-size="10" text-anchor="end" fill="#666">' + fmtNum(v, 0) + '</text>'; });
        [0, 10, 20, 30].forEach(function (d) { const tm = t0 + d * 86400000; g += '<text x="' + X(tm) + '" y="' + (H - 5) + '" font-size="10" text-anchor="middle" fill="#666">' + esc(L.addDays(since, d).slice(8, 10) + '/' + L.addDays(since, d).slice(5, 7)) + '</text>'; });
        g += '<polyline fill="none" stroke="#555" stroke-width="1.5" points="' + pts.map(function (p) { return X(p.t).toFixed(1) + ',' + Y(p.v).toFixed(1); }).join(' ') + '"/>';
        g += pts.map(function (p) { return '<circle cx="' + X(p.t).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="3.5" fill="' + (COL[p.lv] || COL[0]) + '"><title>' + esc(p.r.date + ' ' + (p.r.time || '') + ' · ' + fmt1(p.v) + ' °C · ' + t('lv_' + p.lv)) + '</title></circle>'; }).join('');
        svg = g + '</svg>';
      }
      const last = pts[pts.length - 1];
      return '<div class="card stack"><div class="row"><div class="grow"><b>' + esc(x.s.id) + '</b> ' + lvChip(x.ss) + '<div class="small muted">' + esc(siloDesig(x.s)) + ' · ' + fmtKg(x.ss.kg) + '</div></div>' +
        (last ? '<div class="small">' + esc(t('mon_tmax')) + ': <b>' + fmt1(last.v) + ' °C</b><div class="muted">' + esc(last.r.date.split('-').reverse().join('/')) + '</div></div>' : '') + '</div>' + svg +
        (wk.length ? '<div class="small">' + esc(t('moisture')) + ': ' + wk.slice(-4).map(function (r) { return esc(r.date.slice(8, 10) + '/' + r.date.slice(5, 7)) + ' <b>' + fmtNum(L.num(r.moist)) + ' %</b>'; }).join(' · ') + '</div>' : '') + '</div>';
    });
    return '<p class="small muted">' + esc(t('mon_chart_note')) + '</p>' + (cards.length ? cards.join('') : '<p class="muted">' + esc(t('mon_none_maize')) + '</p>');
  }
  function prevRoundOf(r) {
    let prev = null;
    S.mon.forEach(function (x) { if (x.kind === 'ROUND' && x.silo === r.silo && L.recStamp(x) < L.recStamp(r) && (!prev || L.recStamp(x) > L.recStamp(prev))) prev = x; });
    return prev;
  }
  function prevWeeklyOf(r) {
    let prev = null;
    S.mon.forEach(function (x) { if (x.kind === 'WEEKLY' && x.silo === r.silo && L.recStamp(x) < L.recStamp(r) && (!prev || L.recStamp(x) > L.recStamp(prev))) prev = x; });
    return prev;
  }
  function monRow(r) {
    let body = '', lv = null;
    if (r.kind === 'ROUND') {
      const e = L.roundEval(r, prevRoundOf(r), S.settings.st); lv = e.level;
      body = r.points.map(function (p, i) { return 'P' + (i + 1) + ' ' + (p.fault ? t('fault_short') : fmt1(L.num(p.t))); }).join(' · ') + ' °C · ' + (e.maxDT !== null ? 'ΔT ' + fmt1(e.maxDT) + ' · ' : '') + t('od_' + r.odour);
    } else if (r.kind === 'WEEKLY') {
      lv = L.moistBand(r.moist, S.settings.st);
      if (L.num(r.insects) > 0) lv = Math.max(lv || 0, 2);
      body = t('moisture') + ' ' + fmtNum(L.num(r.moist)) + ' · ' + t('insects_live') + ' ' + fmtNum(L.num(r.insects), 0) + (r.insectType ? ' (' + r.insectType + ')' : '') + ' · ' + t('damaged') + ' ' + (r.damaged === 'S' ? t('yes') : t('no'));
    } else if (r.kind === 'TREAT') body = r.provider + ' · ' + t('cert') + ' ' + r.cert + (r.method ? ' · ' + r.method : '');
    else if (r.kind === 'DISP') body = t('disp_' + r.decision) + ' — ' + r.basis;
    else if (r.kind === 'SENSOR') { const th = L.storeTh(S.settings.st).t; lv = th && r.maxT !== null && r.maxT !== undefined ? L.bandTemp(r.maxT, th) : null; body = 'Ø ' + fmt1(r.avgT) + ' · ' + t('sn_max') + ' ' + fmt1(r.maxT) + ' °C'; }
    else if (r.kind === 'OVERRIDE') body = (r.status === 'HELD' ? t('corr_hold') : t('corr_clear')) + (r.role ? ' · ' + roleName(r.role) : '') + ' — ' + (r.reason || '');
    return '<div class="card small"><div class="row"><b class="grow">' + esc(t('k_' + r.kind)) + ' · ' + esc(r.silo) + ' · ' + esc(r.date) + ' ' + esc(r.time) + '</b>' + (lv !== null ? '<span class="badge lv' + lv + '">' + esc(t('lv_' + lv)) + '</span>' : '') + '</div><div class="muted">' + esc(body) + ' · ' + esc(r.by) + '</div>' + (r.notes ? '<div>' + esc(r.notes) + '</div>' : '') + '</div>';
  }
  // Abre ou actualiza o evento Âmbar/Vermelho do silo (passo 10) / open or update the silo event
  function syncEvent(siloId) {
    const s = siloById(siloId); if (!s) return Promise.resolve();
    const ss = siloSt(s);
    const trig = ss.drivers.filter(function (d) { return d.level >= 2; }).map(function (d) { return d.p === 'moist_rise' ? 'moist_rise@' + ss.lastWeekly.seq : d.p; });
    if (!trig.length) return Promise.resolve();
    const open = S.sev.find(function (e) { return e.silo === siloId && e.status === 'OPEN'; });
    if (open) {
      const nt = trig.filter(function (x) { return open.triggers.indexOf(x) < 0; });
      if (!nt.length && ss.level <= open.level) return Promise.resolve();
      open.triggers = open.triggers.concat(nt); open.level = Math.max(open.level, ss.level);
      return DB.put('sevents', open);
    }
    const id = ('EV-' + L.today().replace(/-/g, '').slice(2) + '-' + siloId.replace(/[^A-Za-z0-9]/g, '').slice(0, 10) + '-' + Date.now().toString(36)).slice(0, 40);
    return DB.add('sevents', { id: id, silo: siloId, date: L.today(), time: L.nowTime(), openedAt: new Date().toISOString(), level: ss.level, triggers: trig, status: 'OPEN', actions: [] });
  }

  // ---------------- folhas (modais) / sheets ----------------
  function sv(name, dflt) { const v = S.sheet.v[name]; return v === undefined ? (dflt === undefined ? '' : dflt) : v; }
  function selInput(name, label, opts) {
    return '<label>' + esc(label) + '<select name="' + name + '"><option value="">—</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (sv(name) === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
  }
  function sInput(name, label, extra, dflt) { return '<label>' + esc(label) + '<input name="' + name + '" value="' + esc(sv(name, dflt)) + '"' + (extra || '') + '></label>'; }
  function openSheet(kind, data) {
    S.sheet = Object.assign({ kind: kind, v: { date: L.today(), time: L.nowTime() } }, data || {}); renderSheet();
    if (kind === 'out') refreshFeed();
  }
  // Estado das bins (Mill-QC) para a descarga. Sem ficheiro válido => a passagem pede confirmação ao operador.
  function refreshFeed() {
    if (!window.FeedSync || !window.FeedSync.configured()) { S.feed = { error: 'NOT_CONFIGURED' }; return updateSheetDyn(); }
    S.feed = { loading: true };
    window.FeedSync.fetchStatus().then(function (st) { S.feed = { status: st, at: Date.now() }; })
      .catch(function (e) { S.feed = { error: e.message, last: window.FeedSync.lastStatus() }; })
      .then(function () { if (S.sheet && S.sheet.kind === 'out') updateSheetDyn(); });
  }
  // Verificação de alimentação para a descarga: bin escolhida + silos da descarga (mesmo cereal/cor/grau)
  function feedCheckNow(sh) {
    const bin = sh.v.bin, silo = sh.order.length ? siloById(sh.order[0]) : null;
    const kg = roundKg(L.num(sh.v.kg, 'kg'));
    const status = S.feed && S.feed.status ? S.feed.status : (S.feed && S.feed.error ? (S.feed.last || null) : null);
    if (!bin || !window.BinsFeed) return null;
    const silo0 = silo ? { id: silo.id, cereal: silo.cereal, colour: silo.colour, grade: silo.grade } : null;
    if (!status) return { ok: false, reasons: [{ code: S.feed && S.feed.error ? 'FEED_' + S.feed.error : 'FEED_LOADING' }] };
    return window.BinsFeed.feedCheck(status, bin, silo0, Date.now(), (kg && kg > 0) ? kg : undefined);
  }
  // 0.12.1: mensagens na língua escolhida (chaves fm_* em i18n.js)
  const FEED_MSG = new Proxy({}, { get: function (o, k) { const v = I18n.t('fm_' + String(k)); return v === 'fm_' + String(k) ? undefined : v; } });
  function feedText(c) {
    if (!c) return '';
    const msgs = c.reasons.map(function (r) { return FEED_MSG[r.code] || (r.code.indexOf('FEED_') === 0 ? tf('fm_FEED_OTHER', { c: r.code.slice(5) }) : r.code); });
    if (c.ok) return '<p class="small">' + esc(tf('fd_ok', { b: sh_bin(), kg: fmtKg(c.bin.kg), m: c.freshness.ageMin })) + '</p>';
    return '<p class="warn small">⚠ ' + esc(t('feed_warn') + ': ' + msgs.join('; ')) + '</p>';   // 0.12.0: aviso, não paragem
  }
  function sh_bin() { return S.sheet && S.sheet.v.bin ? S.sheet.v.bin : ''; }
  // v0.21.0 (Zhax, 27-11-2026): cada folha grava com um PIN; quem tem direito: Produção (descargas, transferências, vazio, abertura),
  // CQ (inspecção semanal, tratamento, eventos) — chefes de turno A–D e os quatro de cima; disposição, correcções de stock e de estado
  // (libertar um silo retido) — só Supervisor ou acima
  const SHEET_SCOPE = { out: 'prod', transfer: 'prod', empty: 'prod', opening: 'prod', weekly: 'qc', treat: 'qc', event: 'qc', disp: 'top', adjust: 'top', override: 'top' };
  function renderSheet() { renderSheet0(); if (window.Drafts) window.Drafts.afterRender(); if (!PIN_EVERY_SAVE && S.sheet && sessionOk()) $('#sheet').querySelectorAll('input[type="password"]').forEach(function (i) { if (!i.matches(PIN_KEEP)) (i.closest('label') || i).style.display = 'none'; }); }
  function renderSheet0() {
    const el = $('#sheet');
    if (!S.sheet) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    const sh = S.sheet;
    const titles = { opening: t('act_opening'), out: t('act_out'), transfer: t('act_transfer'), empty: t('act_empty'), weekly: t('act_weekly'), treat: t('act_treat'), disp: t('act_disp'), event: t('event_btn'), adjust: t('corr_stock'), override: t('corr_status') };
    let h = '<form class="sheet-card stack" id="sheetform" novalidate><h2>' + esc(titles[sh.kind]) + (sh.silo ? ' · ' + esc(sh.silo) : '') + '</h2>';
    if (sh.kind !== 'event') h += '<div class="grid2">' + sInput('date', t('date'), ' type="date"') + sInput('time', t('time'), ' type="time"') + '</div>';
    if (sh.kind === 'out') {
      // 0.18.0 (Zhax, 16-11-2026): descarga para SG01 não pede bin de milho sujo
      h += '<div class="grid2">' + selInput('line', t('line') + ' *', LINES.map(function (l) { return [l, l]; })) + '<div id="outbin"' + (NO_BIN_LINES.indexOf(sv('line')) >= 0 ? ' hidden' : '') + '>' + selInput('bin', t('dirty_bin') + ' *', DIRTY_BINS.map(function (b) { return [b, b]; })) + '</div></div>';
      h += '<div class="grid2">' + sInput('kg', t('kg') + ' *', DEC) + sInput('prodLot', t('prod_lot')) + '</div>';
    }
    if (sh.kind === 'transfer') {
      const src = siloById(sh.silo);
      const item = { cereal: src.cereal, colour: src.colour, grade: src.grade };
      const opts = candidates(item, sh.silo).filter(function (c) { return c.fit.ok; });
      h += '<p class="small muted">' + esc(t('from')) + ' ' + esc(sh.silo) + ': ' + esc(siloDesig(src)) + ' · ' + fmtKg(L.siloContents(sh.silo, S.events).kg) + '</p>';
      h += '<label>' + esc(t('to_silo')) + ' *<select name="toSilo"><option value="">—</option>' + opts.map(function (c) {
        return '<option value="' + esc(c.s.id) + '"' + (sv('toSilo') === c.s.id ? ' selected' : '') + '>' + esc(c.s.id + ' · ' + gradeName(c.s.grade) + ' · ' + (c.free === null ? t('cap_not_set') : t('free') + ' ' + fmtKg(c.free)) + (c.fit.mismatch ? ' ⚠' : '')) + '</option>';
      }).join('') + '</select></label>' + sInput('kg', t('kg') + ' *', DEC);
      if (!src.cereal || !src.grade) h += '<p class="warn small">' + esc(t('src_not_designated')) + '</p>';
    }
    if (sh.kind === 'empty') {
      const bal = L.siloContents(sh.silo, S.events).kg;
      h += '<p class="warn">' + esc(t('confirm_empty')) + '</p>';
      if (bal > 0) h += '<p class="warn"><b>' + esc(t('writeoff_warn')) + ' ' + fmtKg(bal) + '.</b> ' + esc(t('writeoff_reason_needed')) + '</p>' + sInput('reason', t('writeoff_reason') + ' *');
      h += '<p class="small muted">' + esc(t('empty_then_corr')) + '</p>';
    }
    if (sh.kind === 'opening') {
      h += '<p class="small muted">' + esc(t('opening_note')) + '</p>' + sInput('kg', t('opening_kg') + ' *', DEC);
    }
    if (sh.kind === 'weekly') {
      const tp = lastTempOf(sh.silo), pts = tp ? tp.points : [];
      h += '<p class="small muted">' + esc(t('temp_note')) + '</p><div class="points">';
      for (let i = 0; i < 3; i++) {
        const pp = pts[i];
        h += '<div class="pt"><label>' + esc(t(['pt_base', 'pt_mid', 'pt_top'][i])) + ' (°C)<input name="p_' + i + '" type="text" inputmode="decimal" value="' + esc(sv('p_' + i)) + '"></label>' +
          '<span class="small muted">' + esc(t('prev')) + ': ' + (pp ? (pp.fault ? t('fault_short') : esc(fmt1(L.num(pp.t)))) : '—') + '</span>' +
          '<span class="check"><input type="checkbox" name="f_' + i + '"' + (sv('f_' + i) ? ' checked' : '') + '> ' + esc(t('fault')) + '</span></div>';
      }
      h += '</div><label>' + esc(t('odour_visual')) + '<select name="odour">' + ODOURS.map(function (o) { return '<option value="' + o + '"' + (sv('odour', 'N') === o ? ' selected' : '') + '>' + esc(t('od_' + o)) + '</option>'; }).join('') + '</select></label>';
    }
    if (sh.kind === 'weekly') {
      const pw = lastWeeklyOf(sh.silo);
      h += '<div class="grid2">' + sInput('moist', t('moisture') + ' *', DEC) + '<div class="lbl">' + esc(t('prev_week')) + '<div class="strong">' + (pw ? esc(fmtNum(L.num(pw.moist))) + ' % (' + esc(pw.date) + ')' : '—') + '</div></div></div>';
      h += '<div class="grid2">' + sInput('insects', t('insects_live') + ' *', ' type="text" inputmode="numeric"') + sInput('insectType', t('insect_type')) + '</div>';
      h += '<div class="lbl">' + esc(t('damaged')) + '</div>' + seg('damaged', [['N', t('no')], ['S', t('yes')]], sv('damaged', 'N'));
      h += sInput('notes', t('notes'));
    }
    if (sh.kind === 'treat') {
      h += '<p class="warn small">' + esc(t('treat_warn')) + '</p>' + '<div class="grid2">' + sInput('provider', t('provider') + ' *') + sInput('cert', t('cert') + ' *') + '</div>' + sInput('method', t('method')) +
        '<div class="lbl">' + esc(t('safe_declared')) + '</div>' + seg('safe', [['N', t('no')], ['S', t('yes')]], sv('safe', 'N')) + sInput('notes', t('notes'));
    }
    if (sh.kind === 'disp') {
      h += '<p class="small muted">' + esc(t('disp_note')) + '</p><label>' + esc(t('disp_decision')) + ' *<select name="decision"><option value="">—</option>' + DISPS.map(function (d) { return '<option value="' + d + '"' + (sv('decision') === d ? ' selected' : '') + '>' + esc(t('disp_' + d)) + '</option>'; }).join('') + '</select></label>' +
        sInput('basis', t('disp_basis') + ' *');
    }
    if (sh.kind === 'adjust') {
      // Zhax 18-12-2026: corrigir o conteúdo (cereal, cor, grau) e/ou a quantidade sem marcar vazio
      const book = L.siloContents(sh.silo, S.events).kg, sx = siloById(sh.silo) || {};
      const csel = function (name, opts, cur) { const v = sv(name, cur || ''); return '<select name="' + name + '"><option value="">—</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      h += '<p class="small">' + esc(t('corr_now')) + ': <b>' + esc(siloDesig(sx)) + '</b> · <b>' + fmtKg(book) + '</b></p><p class="small muted">' + esc(t('corr_cnote')) + '</p>' +
        '<div class="grid3"><label>' + esc(t('cereal')) + csel('cer', CEREALS.map(function (c) { return [c, cerName(c)]; }), sx.cereal) + '</label><label>' + esc(t('colour')) + csel('col', COLOURS.map(function (c) { return [c, c]; }), sx.colour) +
        '</label><label>' + esc(t('grade')) + csel('grade', SILO_GRADES.map(function (g) { return [g, gradeName(g)]; }), sx.grade) + '</label></div>' +
        sInput('kg', t('corr_new_kg'), DEC) + sInput('reason', t('corr_reason') + ' *');
    }
    if (sh.kind === 'override') {
      // Zhax 18-12-2026 (tarde): «Corrigir estado» também muda o tipo (cor) e o grau
      const ox = siloById(sh.silo) || {};
      const osel = function (name, opts, cur) { const v = sv(name, cur || ''); return '<select name="' + name + '"><option value="">—</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      h += '<p class="small">' + esc(t('corr_now')) + ': <b>' + esc(siloDesig(ox)) + '</b></p>' +
        '<label>' + esc(t('corr_status')) + '<select name="status"><option value="">—</option><option value="HELD"' + (sv('status') === 'HELD' ? ' selected' : '') + '>' + esc(t('corr_hold')) + '</option><option value="CLEAR"' + (sv('status') === 'CLEAR' ? ' selected' : '') + '>' + esc(t('corr_clear')) + '</option></select></label>' +
        '<div class="grid2">' + (ox.cereal === 'Milho' ? '<label>' + esc(t('colour')) + osel('col', COLOURS.map(function (c) { return [c, c]; }), ox.colour) + '</label>' : '') +
        '<label>' + esc(t('grade')) + osel('grade', SILO_GRADES.map(function (g) { return [g, gradeName(g)]; }), ox.grade) + '</label></div>' +
        '<p class="small muted">' + esc(t('corr_snote')) + '</p>' + sInput('reason', t('corr_reason') + ' *');
    }
    if (sh.kind === 'event') {
      const ev = S.sev.find(function (e) { return e.id === sh.id; });
      h += '<p class="small"><b>' + esc(ev.silo) + '</b> · ' + esc(t('opened')) + ' ' + esc(ev.date) + ' ' + esc(ev.time) + ' · <span class="badge lv' + ev.level + '">' + esc(t('lv_' + ev.level)) + '</span></p>' +
        '<p class="small">' + esc(t('triggers')) + ': ' + ev.triggers.map(function (x) { return esc(t('tr_' + x.split('@')[0])); }).join(', ') + '</p>' +
        (ev.actions.length ? '<div class="small stack">' + ev.actions.map(function (a) { return '<div>• ' + esc(lt(a.at)) + ' — ' + esc(a.text) + ' (' + esc(a.by) + ')</div>'; }).join('') + '</div>' : '') +
        '<p class="small muted">' + esc(t('event_note')) + '</p>' + sInput('action', t('event_action')) +
        '<div class="authbox stack"><span class="check"><input type="checkbox" name="closeIt"' + (sv('closeIt') ? ' checked' : '') + '> ' + esc(t('event_close')) + '</span>' + sInput('cause', t('cause')) +
        '<span class="check"><input type="checkbox" name="unknown"' + (sv('unknown') ? ' checked' : '') + '> ' + esc(t('cause_unknown')) + '</span></div>';
    }
    h += '<div id="sheetdyn"></div>' + pinLabel('pin', SHEET_SCOPE[sh.kind] === 'top' ? t('pin_top') : t('pin'), SHEET_SCOPE[sh.kind] === 'top');
    h += '<div class="grid2"><button type="button" class="btn" data-action="close-sheet">' + esc(t('cancel')) + '</button><button type="submit" class="btn primary">' + esc(t('confirm')) + '</button></div></form>';
    el.innerHTML = h;
    updateSheetDyn();
  }
  function lastTempOf(id) { let p = null; S.mon.forEach(function (x) { if (x.kind === 'WEEKLY' && x.silo === id && Array.isArray(x.points) && x.points.length && (!p || L.recStamp(x) > L.recStamp(p))) p = x; }); return p; }
  function lastWeeklyOf(id) { let p = null; S.mon.forEach(function (x) { if (x.kind === 'WEEKLY' && x.silo === id && (!p || L.recStamp(x) > L.recStamp(p))) p = x; }); return p; }
  // Temperatura: 3 pontos fixos (base, meio, topo) / temperature: 3 fixed points (base, middle, top)
  function sheetTemps() {
    const pts = []; for (let i = 0; i < 3; i++) pts.push({ t: sv('p_' + i), fault: !!sv('f_' + i) });
    return { points: pts, odour: sv('odour', 'N') };
  }
  // Silos com grão e não retidos (para descarga) / stocked and not held
  function stocked() {
    return S.settings.silos.map(function (s) { const ss = siloSt(s); return { s: s, kg: ss.kg, ss: ss }; }).filter(function (x) { return x.kg > 0; });
  }
  // Silos ainda por escolher, da mesma designação do 1.º silo escolhido (ou da única designação com grão), pela ordem FIFO
  function fillCandidates() {
    const sh = S.sheet, G = window.Fifo.queues(S.settings.silos, S.events, fifoKg);
    const first = sh.order.length ? siloById(sh.order[0]) : null;
    const g = first ? G.find(function (x) { return x.cereal === (first.cereal || '') && x.colour === (first.colour || '') && x.grade === (first.grade || ''); }) : (G.length === 1 ? G[0] : null);
    return g ? g.silos.map(function (x) { return x.id; }).filter(function (id) { return sh.order.indexOf(id) < 0; }) : [];
  }
  function outFill() {
    const c = fillCandidates();
    for (let i = 0; i < c.length && outPlan().a.short > 0; i++) S.sheet.order = S.sheet.order.concat([c[i]]);
    updateSheetDyn();
  }
  function outPlan() {
    const kg = roundKg(L.num(sv('kg'), 'kg'));
    const slots = S.sheet.order.map(function (id) { return { id: id, avail: Math.max(0, L.siloContents(id, S.events).kg) }; });
    return { kg: kg, a: L.allocate(kg > 0 ? kg : 0, slots) };
  }
  // Mensagem de bin fora de limites / bin out-of-limit message
  function binMsg(b) {
    return b.silo + ': ' + (b.state === 'NEG' ? t('negative_stock') : t('bin_over_cap') + ' ' + fmtKg(b.cap));
  }
  function transferCheck() {
    const sh = S.sheet, kg = roundKg(L.num(sv('kg'), 'kg')), to = siloById(sv('toSilo')), src = siloById(sh.silo);
    const bal = L.siloContents(sh.silo, S.events).kg;
    const res = { kg: kg, errors: [], needs: [] };
    const sss = siloSt(src);
    if (sss.holdWarn || sss.rejectWarn) res.warns = [sh.silo + ': ' + t('warn_red_short')];
    if (kg === null) res.errors.push(t('need_kg'));
    else if (isNaN(kg) || kg <= 0) res.errors.push(t('check_values') + ': ' + t('kg'));
    else if (kg > bal) res.errors.push(t('more_than_stock') + ' ' + fmtKg(bal));
    if (kg > 0 && to && !res.errors.length) L.binCheck([{ silo: sh.silo, type: 'TRANSFER', toSilo: to.id, kg: kg }], S.events).forEach(function (b) { res.errors.push(binMsg(b)); });
    if (!to) res.errors.push(t('need_to_silo'));
    else {
      const free = L.freeSpace(to, S.events);
      if (free === null) res.errors.push(to.id + ': ' + t('cap_not_set'));
      else if (kg > free) res.errors.push(t('more_than_space') + ' ' + fmtKg(free));
      const fit = L.siloFit({ cereal: src.cereal, colour: src.colour, grade: src.grade }, to);
      const tss = siloSt(to);
      if (!fit.ok) res.errors.push(t('silo_not_allowed') + ' ' + to.id);
      else if (tss.holdWarn || tss.rejectWarn || tss.level >= 4) res.warns = (res.warns || []).concat([to.id + ': ' + t('warn_red_short')]);
      else if (fit.mismatch) res.needs.push(t('auth_mismatch') + ' ' + to.id + ' (' + gradeName(to.grade) + ' ≠ ' + gradeName(src.grade) + ')');
    }
    return res;
  }
  function updateSheetDyn() {
    const box = $('#sheetdyn'); if (!box || !S.sheet) return;
    const sh = S.sheet;
    let h = '';
    if (sh.kind === 'out') {
      const p = outPlan(), st = stocked();
      h += '<div class="lbl strong">' + esc(t('discharge_order')) + '</div><p class="small muted">' + esc(t('discharge_note')) + '</p>';
      h += sh.order.map(function (id, i) {
        const part = p.a.parts.find(function (x) { return x.silo === id; });
        const s = siloById(id);
        return '<div class="row destrow"><span class="mono">' + (i + 1) + '. ' + esc(id) + '</span><span class="grow small muted">' + esc(s ? siloDesig(s) : '') + ' · ' + fmtKg(L.siloContents(id, S.events).kg) + '</span><span class="strong">' + (part ? '−' + fmtKg(part.kg) : '0 kg') + '</span>' +
          '<button type="button" class="btn small" data-action="out-rm" data-silo="' + esc(id) + '" aria-label="' + esc(t('remove')) + '">✕</button></div>';
      }).join('');
      h += '<div class="lbl">' + esc(t('silos_with_grain')) + '</div>';
      if (st.length) h += '<div class="chips">' + st.map(function (x) {
        const blocked = false, red = x.ss.holdWarn || x.ss.rejectWarn, on = sh.order.indexOf(x.s.id) >= 0;   // 0.12.0: aviso, não bloqueio
        return '<button type="button" class="chip' + (on ? ' on' : '') + (blocked ? ' warnchip' : '') + '" data-action="out-add" data-silo="' + esc(x.s.id) + '"' + (blocked ? ' disabled' : '') + '>' + (on ? '✓ ' : (blocked ? '⛔ ' : '+ ')) + esc(x.s.id) + ' <span class="muted">' + esc(blocked ? t('silo_held_short') : gradeName(x.s.grade) + ' · ' + fmtKg(x.kg)) + '</span></button>';
      }).join('') + '</div>';
      else h += '<p class="small muted">' + esc(t('no_grain_silos')) + '</p>';
      // Zhax 15-12-2026: diz que silos ficam de fora (sem grão registado neste telemóvel) e como os acertar
      const off = S.settings.silos.filter(function (s) { return !st.some(function (x) { return x.s.id === s.id; }); }).map(function (s) { return s.id; });
      if (off.length) h += '<p class="small muted">' + esc(t('silos_zero').replace('{s}', off.join(', '))) + '</p>';
      if (p.kg !== null && !isNaN(p.kg) && p.kg > 0) {
        h += '<p class="small">' + esc(t('kg_read_as')) + ' ' + fmtKg(p.kg) + '</p>';
        if (p.a.short > 0) h += '<p class="warn small">' + esc(t('short_stock')) + ' ' + fmtKg(p.a.short) + ' — ' + esc(sh.order.length < 2 ? t('short_need_queue') : t('short_last_silo').replace('{s}', sh.order[sh.order.length - 1])) + '</p>';
        // Zhax 14-12-2026: escolher automaticamente os silos (mesma designação, ordem FIFO) até cobrir a quantidade
        if (p.a.short > 0 && fillCandidates().length) h += '<button type="button" class="btn small" data-action="out-fill">' + esc(t('out_fill')) + '</button>';
        const reds = sh.order.filter(function (id) { const q = siloSt(siloById(id)); return q.holdWarn || q.rejectWarn; });
        if (reds.length) h += '<p class="warn small">⚠ ' + esc(reds.join(', ') + ': ' + t('warn_red_short')) + '</p>';
      }
      const grades = Array.from(new Set(sh.order.map(function (id) { const s = siloById(id); return s ? s.cereal + s.colour + s.grade : ''; })));
      if (grades.length > 1) h += '<p class="warn small">' + esc(t('mixed_discharge')) + '</p>';
      if (sh.v.bin && sh.order.length) h += '<div class="stack">' + feedText(feedCheckNow(sh)) + '</div>';
    }
    if (sh.kind === 'transfer') {
      const c = transferCheck();
      if (c.kg !== null && !isNaN(c.kg) && c.kg > 0) h += '<p class="small">' + esc(t('kg_read_as')) + ' ' + fmtKg(c.kg) + '</p>';
      if (sv('kg') !== '' || sv('toSilo') !== '') h += c.errors.map(function (e) { return '<p class="warn small">' + esc(e) + '</p>'; }).join('');
      if (c.warns) h += c.warns.map(function (e) { return '<p class="warn small">⚠ ' + esc(e) + '</p>'; }).join('');   // 0.12.0: avisos, não bloqueiam
      if (c.needs.length) h += authBlock(c.needs, sh.v);
    }
    if (sh.kind === 'weekly') {
      const r = sheetTemps();
      if (r.points.some(function (p) { return !p.fault && L.bad(p.t); })) h += '<p class="warn small">' + esc(t('check_values')) + '</p>';
      else {
        const e = L.roundEval(r, lastTempOf(sh.silo), S.settings.st);
        const parts = [];
        if (e.maxT !== null) parts.push('<span class="drv"><span class="dot lv' + (e.lv.temp || 0) + '"></span>' + esc(t('drv_temp')) + ' ' + esc(fmt1(e.maxT)) + ' °C (P' + e.maxPoint + ')</span>');
        if (e.maxDT !== null) parts.push('<span class="drv"><span class="dot lv' + (e.lv.dt || 0) + '"></span>ΔT ' + (e.maxDT > 0 ? '+' : '') + esc(fmt1(e.maxDT)) + ' °C (P' + e.dtPoint + ')</span>');
        if (e.fault) parts.push('<span class="drv"><span class="dot lv2"></span>' + esc(t('drv_fault')) + '</span>');
        h += '<div class="decision d3"><div class="small caps">' + esc(t('round_result')) + '</div><div class="big2"><span class="badge lv' + e.level + '">' + esc(t('lv_' + e.level)) + '</span></div><div class="drivers">' + parts.join('') + '</div>' + (e.level >= 2 ? '<div class="small">' + esc(t('lvact_' + Math.min(e.level, 5))) + '</div>' : '') + '</div>';
      }
    }
    if (sh.kind === 'weekly') {
      const lv = L.moistBand(sv('moist'), S.settings.st), ins = L.num(sv('insects'));
      const pw = lastWeeklyOf(sh.silo);
      const notes = [];
      if (lv !== null) notes.push('<span class="drv"><span class="dot lv' + lv + '"></span>' + esc(t('moisture')) + ': ' + esc(t('lv_' + lv)) + '</span>');
      if (pw && L.num(sv('moist')) !== null && L.num(sv('moist')) > L.num(pw.moist)) notes.push('<span class="drv"><span class="dot lv2"></span>' + esc(t('drv_moist_rise')) + '</span>');
      if (ins > 0) notes.push('<span class="drv"><span class="dot lv2"></span>' + esc(t('drv_insects')) + '</span>');
      if (notes.length) h += '<div class="drivers">' + notes.join('') + '</div>';
    }
    box.innerHTML = h;
  }
  function submitSheet() {
    const sh = S.sheet;
    if (sh.kind !== 'event' && !sv('date')) { toast(t('need_fields')); return; }
    gate(SHEET_SCOPE[sh.kind] || 'prod', sv('pin')).then(function (w) { if (w && S.sheet === sh) { sh.v.pin = ''; submitSheetAs(w); } });
  }
  function submitSheetAs(w) {
    const sh = S.sheet, v = sh.v, who = w.title;
    const base = { date: sv('date'), time: sv('time'), silo: sh.silo, operator: who, notes: '' };
    const monBase = { date: sv('date'), time: sv('time'), silo: sh.silo, by: who, notes: sv('notes').trim(), createdAt: new Date().toISOString() };
    let p;
    if (sh.kind === 'out') {
      if (!sv('line') || (!sv('bin') && NO_BIN_LINES.indexOf(sv('line')) < 0)) { toast(t('need_line')); return; }
      const pl = outPlan();
      if (pl.kg === null || isNaN(pl.kg) || pl.kg <= 0) { toast(t('need_kg')); return; }
      if (!sh.order.length) { toast(t('need_silo')); return; }
      // 0.12.0 (Zhax, 13-11-2026): nada bloqueia a descarga. Stock insuficiente só com fila (o silo seguinte); o que faltar
      // fica no último silo da fila (saldo negativo = aviso, corrigido depois pela contagem). Silo Vermelho / retido, capacidade e
      // verificação da bin ficam como avisos gravados na descarga.
      if (pl.a.short > 0 && sh.order.length < 2) { toast(t('short_stock') + ' ' + fmtKg(pl.a.short) + ' — ' + t('short_need_queue')); return; }
      const parts = pl.a.parts.map(function (x) { return { silo: x.silo, kg: x.kg }; });
      if (pl.a.short > 0) {
        const last = sh.order[sh.order.length - 1], lp = parts.find(function (x) { return x.silo === last; });
        if (lp) lp.kg = Math.round((lp.kg + pl.a.short) * 1000) / 1000; else parts.push({ silo: last, kg: pl.a.short });
      }
      const warns = [];
      if (pl.a.short > 0) warns.push(t('short_stock') + ' ' + fmtKg(pl.a.short) + ' → ' + sh.order[sh.order.length - 1]);
      sh.order.forEach(function (id) { const q = siloSt(siloById(id)); if (q.holdWarn || q.rejectWarn) warns.push(id + ': ' + t('warn_red_short')); });
      fifoWarns(parts.map(function (x) { return x.silo; })).forEach(function (w) { warns.push(w); });   // 0.15.0: fora da ordem FIFO = aviso
      L.binCheck(parts.map(function (x) { return { silo: x.silo, type: 'OUT', kg: x.kg }; }), S.events).forEach(function (b) { warns.push(binMsg(b)); });
      const fc = feedCheckNow(sh);
      if (fc && !fc.ok) warns.push(t('feed_warn') + ': ' + fc.reasons.map(function (r) { return FEED_MSG[r.code] || r.code; }).join('; '));
      const feedNote = warns.length ? t('warn_prefix') + ' ' + warns.join(' · ') : '';
      p = DB.addMany(parts.map(function (part) {
        return { store: 'events', obj: Object.assign({}, base, { silo: part.silo, type: 'OUT', kg: part.kg, place: sv('line'), bin: NO_BIN_LINES.indexOf(sv('line')) >= 0 ? '' : sv('bin'), prodLot: sv('prodLot'), lots: L.siloContents(part.silo, S.events).lots, notes: feedNote, warnings: warns }) };
      }));
      if (warns.length) toast(t('saved_with_warn'));
    }
    if (sh.kind === 'transfer') {
      const c = transferCheck();
      if (c.errors.length) { toast(c.errors[0]); return; }
      const ev = Object.assign({}, base, { type: 'TRANSFER', toSilo: sv('toSilo'), kg: c.kg, lots: L.lotsCarried(sh.silo, S.events) });
      const fw = fifoWarns([sh.silo]); if (fw.length) { ev.warnings = fw; ev.notes = t('warn_prefix') + ' ' + fw.join(' · '); toast(fw[0]); }   // 0.15.0: aviso FIFO
      const go = function (auth) { if (auth) { ev.auth = auth; ev.notes = t('auth_mismatch') + ' — ' + auth.by + ': ' + auth.reason; } return DB.add('events', ev); };
      if (c.needs.length) {
        verifyAuth(v, c.needs).then(function (auth) { if (auth) finishSheet(go(auth), who); });
        return;
      }
      p = go(null);
    }
    if (sh.kind === 'empty') {
      const bal = L.siloContents(sh.silo, S.events).kg;
      if (bal > 0 && !sv('reason').trim()) { toast(t('writeoff_reason_needed')); return; }
      p = DB.add('events', Object.assign({}, base, { type: 'EMPTY', kg: null, writeOff: bal > 0 ? bal : 0, notes: sv('reason').trim(), lots: [] }));
    }
    if (sh.kind === 'opening') {
      const kg0 = roundKg(L.num(sv('kg'), 'kg'));
      if (kg0 === null || isNaN(kg0) || kg0 <= 0) { toast(t('need_kg')); return; }
      if (S.events.some(function (e) { return e.type === 'OPENING' && e.silo === sh.silo; })) { toast(t('opening_exists')); return; }
      p = DB.add('events', Object.assign({}, base, { type: 'OPENING', kg: kg0, lots: [], notes: '' }));
    }
    if (sh.kind === 'weekly') {
      const m = L.num(sv('moist')), ins = L.num(sv('insects')), tp = sheetTemps();
      if (m === null || isNaN(m) || ins === null || isNaN(ins) || ins < 0 || Math.round(ins) !== ins) { toast(t('need_weekly')); return; }
      if (tp.points.some(function (x) { return !x.fault && (L.num(x.t) === null || isNaN(L.num(x.t))); })) { toast(t('need_all_points')); return; }
      p = DB.add('monitor', Object.assign({}, monBase, { kind: 'WEEKLY', moist: m, insects: ins, insectType: sv('insectType').trim(), damaged: sv('damaged', 'N'),
        points: tp.points.map(function (x) { return { t: x.fault ? null : L.num(x.t), fault: x.fault }; }), odour: tp.odour }))
        .then(load).then(function () { return syncEvent(sh.silo); });
    }
    if (sh.kind === 'treat') {
      if (!sv('provider').trim() || !sv('cert').trim()) { toast(t('need_treat')); return; }
      p = DB.add('monitor', Object.assign({}, monBase, { kind: 'TREAT', provider: sv('provider').trim(), cert: sv('cert').trim(), method: sv('method').trim(), safe: sv('safe', 'N') }))
        .then(load).then(function () { return syncEvent(sh.silo); });
    }
    if (sh.kind === 'disp') {
      if (!sv('decision') || !sv('basis').trim()) { toast(t('need_disp')); return; }
      finishSheet(DB.add('monitor', Object.assign({}, monBase, { kind: 'DISP', decision: sv('decision'), basis: sv('basis').trim(), role: w.role })), who);
      return;
    }
    if (sh.kind === 'adjust') {
      const kgTxt = sv('kg').trim(), nv = kgTxt === '' ? null : L.num(kgTxt, 'kg'), reason = sv('reason').trim(), book = L.siloContents(sh.silo, S.events).kg;
      const sx = siloById(sh.silo) || {}, from = { cereal: sx.cereal || '', colour: sx.colour || '', grade: sx.grade || '' };
      const to = { cereal: sv('cer', from.cereal), colour: sv('col', from.colour), grade: sv('grade', from.grade) };
      if (to.cereal !== 'Milho') to.colour = '';
      const reclass = to.cereal !== from.cereal || to.colour !== from.colour || to.grade !== from.grade;
      if (kgTxt !== '' && (nv === null || isNaN(nv) || nv < 0)) { toast(t('need_kg')); return; }
      if (reclass && (!to.cereal || !to.grade || (to.cereal === 'Milho' && !to.colour))) { toast(t('corr_need_desig')); return; }
      const kgChange = nv !== null && nv !== book;
      if (!kgChange && !reclass) { toast(t('corr_no_change')); return; }
      if (!reason) { toast(t('need_reason')); return; }
      const items = [];
      if (reclass) items.push({ store: 'events', obj: Object.assign({}, base, { type: 'RECLASS', kg: null, from: from, to: to, bookKg: book, reason: reason, notes: reason, role: w.role }) });
      if (kgChange) items.push({ store: 'events', obj: Object.assign({}, base, { type: 'ADJUST', kg: Math.round((nv - book) * 1000) / 1000, from: book, to: nv, reason: reason, notes: reason, role: w.role }) });
      if (reclass) { sx.cereal = to.cereal; sx.colour = to.colour; sx.grade = to.grade; }   // a designação do silo muda já (gravada com as Definições)
      finishSheet(DB.addMany(items), who);
      return;
    }
    if (sh.kind === 'override') {
      const st = sv('status'), reason = sv('reason').trim(), ox = siloById(sh.silo) || {};
      const from = { cereal: ox.cereal || '', colour: ox.colour || '', grade: ox.grade || '' };
      const to = { cereal: from.cereal, colour: from.cereal === 'Milho' ? sv('col', from.colour) : '', grade: sv('grade', from.grade) };
      const reclass = to.colour !== from.colour || to.grade !== from.grade;
      if (!st && !reclass) { toast(t('need_status')); return; }
      if (reclass && (!to.grade || (to.cereal === 'Milho' && !to.colour))) { toast(t('corr_need_desig')); return; }
      if (!reason) { toast(t('need_reason')); return; }
      const items = [];
      if (st) items.push({ store: 'monitor', obj: Object.assign({}, monBase, { kind: 'OVERRIDE', status: st, reason: reason, role: w.role }) });   // v0.21.0: Supervisor ou acima, pelo PIN
      if (reclass) {
        items.push({ store: 'events', obj: Object.assign({}, base, { type: 'RECLASS', kg: null, from: from, to: to, bookKg: L.siloContents(sh.silo, S.events).kg, reason: reason, notes: reason, role: w.role }) });
        ox.cereal = to.cereal; ox.colour = to.colour; ox.grade = to.grade;   // gravada com as Definições (finishSheet)
      }
      finishSheet(DB.addMany(items), who);
      return;
    }
    if (sh.kind === 'event') {
      const ev = clone(S.sev.find(function (e) { return e.id === sh.id; }));
      const act = sv('action').trim(), closeIt = !!sv('closeIt');
      const cause = sv('unknown') ? t('cause_unknown_txt') : sv('cause').trim();
      if (!act && !closeIt) { toast(t('need_event_input')); return; }
      if (closeIt && !cause) { toast(t('need_cause')); return; }
      if (act) ev.actions.push({ at: new Date().toISOString(), by: who, text: act });
      if (closeIt) { ev.status = 'CLOSED'; ev.cause = cause; ev.closedBy = who; ev.closedAt = new Date().toISOString(); }
      p = DB.put('sevents', ev);
    }
    finishSheet(p, who);
  }
  function finishSheet(p, who) {
    p.then(function () { return saveSettings(); }).then(load).then(function () { S.sheet = null; render(); toast(t('saved')); })
      .catch(function () { toast(t('save_failed')); });
  }

  // ---------------- exportar / export ----------------
  // 0.14.0: Registos do dia (js/grain-book.js), como na Prodn-Mgt; a exportação e a cópia de segurança ficam por baixo
  function recordsView() {
    const day = S.repDay || L.shiftOf(L.today(), L.nowTime()).date, cat = S.recCat || '';   // v0.21.0: o mesmo dia do relatório
    const all = window.GrainBook.items({ lots: S.lots, events: S.events, mon: S.mon, maint: (window.__shiftUI && window.__shiftUI.recs ? window.__shiftUI.recs() : []) }, day, L.shiftOf);
    const counts = {}; all.forEach(function (x) { counts[x.cat] = (counts[x.cat] || 0) + 1; });
    const list = all.filter(function (x) { return !cat || x.cat === cat; }).slice().reverse();
    return '<div class="card stack"><h2>' + esc(t('rec_title')) + ' · ' + esc(day) + '</h2>' +
      '<div class="chips">' + [''].concat(window.GrainBook.CATS).filter(function (c) { return !c || counts[c]; }).map(function (c) {
        return '<button type="button" class="chip' + (cat === c ? ' on' : '') + '" data-action="reccat" data-cat="' + c + '">' + esc(c ? window.GrainBook.catName(c, I18n.lang) : t('rec_all')) + ' ' + (c ? counts[c] : all.length) + '</button>'; }).join('') + '</div></div>' +
      '<div class="card stack">' + (list.length ? list.map(function (x) { return '<div class="row small"><span class="mono">' + esc(L.nowTime(new Date(x.t))) + '</span><span class="grow">' + esc(window.GrainBook.text(x, I18n.lang, fmtKg)) + '</span><span class="muted">' + esc(window.GrainBook.catName(x.cat, I18n.lang)) + '</span></div>'; }).join('') : '<p class="small muted">' + esc(t('rec_none')) + '</p>') + '</div>' + exportView();
  }
  // ---------------- Relatório (0.15.0) ----------------
  function repData() {
    const day = S.repDay || L.shiftOf(L.today(), L.nowTime()).date, win = S.repWin || '';
    const items = window.GrainBook.items({ lots: S.lots, events: S.events, mon: S.mon, maint: (window.__shiftUI && window.__shiftUI.recs ? window.__shiftUI.recs() : []) }, day, L.shiftOf);
    return { day: day, win: win, r: window.GrainReport.summary(items, win, L.shiftOf) };
  }
  function prodReport() {
    const x = repData(), r = x.r, kpi = function (v, l) { return '<div class="kpi"><div class="big2">' + v + '</div><div class="small muted">' + esc(l) + '</div></div>'; };
    return '<div class="card stack"><h2>' + esc(t('rp_title')) + '</h2>' + goneNote(x.day) + '<div class="grid2"><label>' + esc(t('rec_day')) + '<input type="date" id="repday" value="' + esc(x.day) + '"></label>' +
      '<label>' + esc(t('rp_shift')) + '<select id="repwin"><option value="">' + esc(t('rp_whole')) + '</option><option value="D"' + (x.win === 'D' ? ' selected' : '') + '>' + esc(t('rp_D')) + '</option><option value="N"' + (x.win === 'N' ? ' selected' : '') + '>' + esc(t('rp_N')) + '</option></select></label></div>' +
      '<div class="grid2">' + kpi(r.intake.trucks + ' · ' + fmtKg(r.intake.kg), t('rp_intake')) + kpi(r.discharge.n + ' · ' + fmtKg(r.discharge.kg), t('rp_out')) +
        kpi(r.transfer.n + ' · ' + fmtKg(r.transfer.kg), t('rp_tr')) + kpi(r.stops.n + ' · ' + r.stops.min + ' min', t('rp_stops')) + '</div>' +
      '<button type="button" class="btn primary block" data-action="rep-xlsx"' + (r.count ? '' : ' disabled') + '>' + esc(t('rp_xlsx')) + '</button></div>' +
      '<div class="card stack"><h2>' + esc(t('rp_intake')) + '</h2>' + (Object.keys(r.intake.byCereal).length ? Object.keys(r.intake.byCereal).map(function (k) { return '<div class="row small"><span class="grow">' + esc(cerName(k.split(' ')[0]) + (k.indexOf(' ') > 0 ? ' ' + k.slice(k.indexOf(' ') + 1) : '')) + '</span><span>' + r.intake.byCereal[k].trucks + ' · ' + fmtKg(r.intake.byCereal[k].kg) + '</span></div>'; }).join('') : '<p class="small muted">—</p>') + '</div>' +
      '<div class="card stack"><h2>' + esc(t('rp_out')) + '</h2>' + (Object.keys(r.discharge.byLine).length ? Object.keys(r.discharge.byLine).map(function (k) { return '<div class="row small"><span class="grow">' + esc(k) + '</span><span>' + fmtKg(r.discharge.byLine[k]) + '</span></div>'; }).join('') : '<p class="small muted">—</p>') +
        (r.discharge.warned ? '<p class="small warn">' + esc(t('rp_warned').replace('{n}', r.discharge.warned)) + '</p>' : '') + '</div>' +
      '<div class="card stack"><h2>' + esc(t('rp_shifts')) + '</h2>' + (r.shifts.length ? r.shifts.map(function (s) { return '<div class="small">' + esc((s.period === 'N' ? t('rp_N') : t('rp_D')) + ' · ' + s.leader + (s.pin === 'ok' ? ' 🔒' : s.pin ? ' · ' + t('rp_nopin') : '') + ' · ' + t('rp_in') + ' ' + s.at + ' · ' + (s.out ? t('rp_outsh') + ' ' + s.out.date + ' ' + s.out.time : t('rp_noout'))) + '</div>'; }).join('') : '<p class="small muted">—</p>') + '</div>' +
      '<div class="card stack"><h2>' + esc(t('rp_stock')) + '</h2>' + (r.stockEnd ? '<table class="tbl small">' + r.stockEnd.map(function (s) { return '<tr><td>' + esc(s.silo) + '</td><td>' + fmtKg(s.kg) + '</td></tr>'; }).join('') + '</table>' : '<p class="small muted">' + esc(t('rp_nostock')) + '</p>') + '</div>';
  }
  // v0.21.0 (Zhax, 27-11-2026): Relatórios por secção (Produção, CQ, Manutenção, FSSC), só de leitura, cada um com o resumo dos
  // últimos 7 dias de produção até ao dia escolhido — como na Moagem de Milho v2.27.0
  function reportView() {
    const k = S.sub.report;
    if (k === 'prod') return prodReport() + week7('prod') + recordsView() + exportView();
    const day = S.repDay || L.shiftOf(L.today(), L.nowTime()).date, win = S.repWin || '';
    const head = '<div class="card stack"><h2>' + esc(t('rp_title')) + ' · ' + esc(t('sb_report_' + k)) + '</h2>' + goneNote(day) + '<div class="grid2"><label>' + esc(t('rec_day')) + '<input type="date" id="repday" value="' + esc(day) + '"></label>' +
      (k === 'fssc' ? '' : '<label>' + esc(t('rp_shift')) + '<select id="repwin"><option value="">' + esc(t('rp_whole')) + '</option><option value="D"' + (win === 'D' ? ' selected' : '') + '>' + esc(t('rp_D')) + '</option><option value="N"' + (win === 'N' ? ' selected' : '') + '>' + esc(t('rp_N')) + '</option></select></label>') + '</div></div>';
    // Zhax 23-12-2026: Excel também para CQ, Manutenção e FSSC, como na Moagem de Milho
    const xbtn = '<div class="card"><button type="button" class="btn primary block" data-action="sec-xlsx" data-k="' + k + '">' + esc(t('rp_xlsx')) + '</button></div>';
    return head + (k === 'qc' ? qcReport(day, win) : k === 'maint' ? maintReport(day, win) : fsscReport(day)) + xbtn + week7(k);
  }
  const kpiBox = function (v, l) { return '<div class="kpi"><div class="big2">' + v + '</div><div class="small muted">' + esc(l) + '</div></div>'; };
  const pct1 = function (v) { return typeof v === 'number' && isFinite(v) ? String(Math.round(v * 10) / 10).replace('.', ',') + ' %' : '—'; };
  // Zhax 18-12-2026: o turno gravado no registo manda; sem ele, pela data e hora
  const inWin = function (r, day, win) { const sh = /^\d{4}-\d{2}-\d{2}\/[DN]$/.test(r.shift || '') ? { date: r.shift.slice(0, 10), window: r.shift.slice(11) } : L.shiftOf(r.date, r.time); return sh.date === day && (!win || sh.window === win); };
  function qcDay(day, win) {
    const lots = S.lots.filter(function (l) { return !l.cancelled && l.date && inWin(l, day, win); });
    const mon = S.mon.filter(function (r) { return r.date && inWin(r, day, win); });
    const of = function (k) { return mon.filter(function (r) { return r.kind === k; }).length; };
    return { lots: lots, acc: lots.filter(function (l) { return l.status === 'ACCEPTED'; }).length, held: lots.filter(function (l) { return l.status === 'HELD'; }).length, rej: lots.filter(function (l) { return l.status === 'REJECTED'; }).length,
      weekly: of('WEEKLY'), treat: of('TREAT'), disp: of('DISP'), override: of('OVERRIDE'), events: S.sev.filter(function (e) { return e.date && inWin(e, day, win); }).length };
  }
  function qcReport(day, win) {
    const q = qcDay(day, win), byG = {};
    q.lots.filter(function (l) { return l.grade; }).forEach(function (l) { byG[l.grade] = (byG[l.grade] || 0) + 1; });
    const held = S.settings.silos.filter(function (x) { const ss = siloSt(x); return ss.holdWarn || ss.rejectWarn; }).map(function (x) { return x.id; });
    return '<div class="card stack"><div class="grid2">' + kpiBox(q.lots.length, t('rp_q_lots')) + kpiBox(q.acc + ' / ' + q.held + ' / ' + q.rej, t('rp_q_ahr')) +
      kpiBox(q.weekly, t('k_WEEKLY')) + kpiBox(q.treat, t('k_TREAT')) + kpiBox(q.disp + q.override, t('rp_q_disp')) + kpiBox(q.events, t('rp_q_events')) + '</div>' +
      '<p class="small"><b>' + esc(t('rp_q_grades')) + ':</b> ' + (Object.keys(byG).length ? Object.keys(byG).map(function (g) { return esc(gradeName(g)) + ' ' + byG[g]; }).join(' · ') : '—') + '</p>' +
      '<p class="small"><b>' + esc(t('rp_q_heldnow')) + ':</b> ' + esc(held.join(', ') || '—') + '</p></div>';
  }
  function maintReport(day, win) {
    const E = window.Maint.effective(MU.entries()).filter(function (e) { return e.prodDay === day && (!win || e.period === win); });
    const of = function (x) { return E.filter(function (e) { return e.kind === x; }); }, mt = MU.t;
    const stopMin = of('stop').reduce(function (a, e) { return a + (Number(e.durationMin) || 0); }, 0);
    return '<div class="card stack"><div class="grid2">' + kpiBox(of('stop').length + ' · ' + stopMin + ' min', mt('t_stops')) + kpiBox(of('work').length, mt('t_work')) +
      kpiBox(of('pmJob').length + ' / ' + of('pmUpdate').filter(function (e) { return e.status === 'done'; }).length, mt('t_pm')) + kpiBox(of('consumable').length, mt('t_cons')) + '</div>' +
      of('mLogin').map(function (e) { return '<div class="small"><b>' + esc(mt('slogin')) + ' · ' + esc(e.period === 'N' ? t('rp_N') : t('rp_D')) + '</b> · ' + esc(e.by || '') + '<br>' + esc((e.pm || []).map(function (x) { return x.label; }).concat((e.bds || []).map(function (b) { return b.description; })).join(' | ') || '—') + '</div>'; }).join('') +
      of('mLogout').map(function (e) { return '<div class="small"><b>' + esc(mt('slogout')) + ' · ' + esc(e.period === 'N' ? t('rp_N') : t('rp_D')) + '</b><br>' + esc((e.items || []).map(function (x) { return x.label + ': ' + x.pct + ' %'; }).join(' | ') || '—') + '</div>'; }).join('') +
      of('stop').map(function (e) { return '<div class="small">' + esc((e.code || '') + ' · ' + (e.durationMin || '') + ' min · ' + (e.description || '') + (e.action ? ' · ' + e.action : '') + ' · ' + (e.by || '')) + '</div>'; }).join('') + '</div>';
  }
  function fsscReport(day) {
    const F = window.Fssc, R = (window.FsscReqs || {}).REQS || [], E = FU.entries(), mo = day.slice(0, 7), today = L.shiftOf(L.today(), L.nowTime()).date;
    const sc = F.score(R, 'grain', F.grades(E, mo)), tr = F.trainingMonth(F.trainings(E, today), mo);
    return '<div class="card stack"><h3>' + esc(mo) + '</h3><div class="grid2">' + kpiBox(pct1(sc.score), t('fs_score')) + kpiBox(sc.graded + '/' + sc.applicable, t('fs_graded')) +
      kpiBox(F.monthState(E, mo).closed ? t('yes') : t('no'), t('fs_closed')) + kpiBox(F.actions(E, today).filter(function (a) { return !a.done; }).length, t('fs_actions')) +
      kpiBox(F.complaints(E, today).filter(function (c) { return c.open; }).length, t('fs_complaints')) + kpiBox(tr.held + '/' + tr.planned, t('fs_training')) + '</div></div>';
  }
  function week7(ty) {
    const day = S.repDay || L.shiftOf(L.today(), L.nowTime()).date, days = [];
    for (let i = 6; i >= 0; i--) days.push(new Date(Date.parse(day + 'T12:00:00Z') - i * 86400000).toISOString().slice(0, 10));
    const dd = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7); };
    const tot = function (rows, i) { return rows.reduce(function (a, r) { return a + (typeof r[i] === 'number' ? r[i] : 0); }, 0); };
    const tbl = function (head, rows, foot) {
      return '<div class="tablewrap"><table class="tbl small"><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="n"' : '') + '>' + (typeof c === 'number' ? fmtNum(c, 0) : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') +
        (foot ? '<tr>' + foot.map(function (c, i) { return '<td' + (i ? ' class="n"' : '') + '><b>' + (typeof c === 'number' ? fmtNum(c, 0) : esc(c)) + '</b></td>'; }).join('') + '</tr>' : '') + '</table></div>';
    };
    const title = '<h2>' + esc(t('wk7Title')) + ' · ' + dd(days[0]) + '–' + dd(days[6]) + '</h2>';
    let body = '';
    if (ty === 'prod') {
      const maint = window.__shiftUI && window.__shiftUI.recs ? window.__shiftUI.recs() : [];
      const R = days.map(function (d) { const r = window.GrainReport.summary(window.GrainBook.items({ lots: S.lots, events: S.events, mon: S.mon, maint: maint }, d, L.shiftOf), '', L.shiftOf);
        const outs = maint.filter(function (x) { return x.kind === 'shiftOut' && x.prodDay === d && typeof x.pctDone === 'number'; });
        return [dd(d), r.intake.trucks, r.intake.kg, r.discharge.kg, r.transfer.kg, r.stops.min, outs.length ? pct1(outs.reduce(function (a, x) { return a + x.pctDone; }, 0) / outs.length) : '—']; });
      body = tbl([t('rec_day'), t('wk_trucks'), t('rp_intake') + ' (kg)', t('rp_out') + ' (kg)', t('rp_tr') + ' (kg)', t('rp_stops') + ' (min)', t('wk_done')], R, [t('wk_total'), tot(R, 1), tot(R, 2), tot(R, 3), tot(R, 4), tot(R, 5), '']);
    } else if (ty === 'qc') {
      const R = days.map(function (d) { const q = qcDay(d, ''); return [dd(d), q.lots.length, q.acc, q.held, q.rej, q.weekly, q.treat, q.events]; });
      body = tbl([t('rec_day'), t('rp_q_lots'), t('st_ACCEPTED'), t('st_HELD'), t('st_REJECTED'), t('k_WEEKLY'), t('k_TREAT'), t('rp_q_events')], R, [t('wk_total'), tot(R, 1), tot(R, 2), tot(R, 3), tot(R, 4), tot(R, 5), tot(R, 6), tot(R, 7)]);
    } else if (ty === 'maint') {
      const E = window.Maint.effective(MU.entries()), mt = MU.t;
      const R = days.map(function (d) { const x = E.filter(function (e) { return e.prodDay === d; }), of = function (k) { return x.filter(function (e) { return e.kind === k; }); };
        return [dd(d), of('stop').length, of('stop').reduce(function (a, e) { return a + (Number(e.durationMin) || 0); }, 0), of('pmUpdate').filter(function (e) { return e.status === 'done'; }).length, of('consumable').length]; });
      body = tbl([t('rec_day'), mt('t_stops'), 'min', mt('t_pm') + ' ✔', mt('t_cons')], R, [t('wk_total'), tot(R, 1), tot(R, 2), tot(R, 3), tot(R, 4)]);
    } else if (ty === 'fssc') {
      const E = window.Fssc.effective(FU.entries());
      const R = days.map(function (d) { const outs = E.filter(function (e) { return e.kind === 'oaLogout' && e.day === d; }), ps = [].concat.apply([], outs.map(function (o) { return (o.items || []).map(function (i) { return Number(i.pct); }).filter(isFinite); }));
        return [dd(d), E.some(function (e) { return e.kind === 'oaLogin' && e.day === d; }) ? '✔' : '—', ps.length ? pct1(ps.reduce(function (a, v) { return a + v; }, 0) / ps.length) : '—',
          E.filter(function (e) { return e.kind === 'actionDone' && String(e.date || e.prodDay || '').slice(0, 10) === d; }).length, E.filter(function (e) { return e.kind === 'complaint' && e.received === d; }).length, E.filter(function (e) { return e.kind === 'trainingAtt' && e.heldOn === d; }).length]; });
      body = tbl([t('rec_day'), t('wk_login'), t('wk_done'), t('fs_actions') + ' ✔', t('fs_complaints'), t('fs_training')], R, [t('wk_total'), '', '', tot(R, 3), tot(R, 4), tot(R, 5)]);
    }
    return '<div class="card stack">' + title + body + '</div>';
  }
  // CQ → Amostras de recepção: resultado da classificação de cada lote (só leitura); os lotes retidos decidem-se aqui (Supervisor ou acima)
  function samplesView() {
    const held = S.lots.filter(function (l) { return l.status === 'HELD'; });
    const recent = S.lots.filter(function (l) { return !l.cancelled; }).slice(0, 40);
    const row = function (l) {
      const v = [['moisture', l.hum], ['foreign', l.fm], ['broken', l.brk], ['diseased', l.dis], ['sw', l.sw]].filter(function (x) { return x[1] !== null && x[1] !== undefined && x[1] !== ''; });
      return '<div class="card stack"><div class="row"><div class="grow"><div class="mono">' + esc(l.code || l.id) + '</div><div class="small muted">' + esc(l.date + ' ' + l.time) + ' · ' + esc(cerName(l.cereal)) + (l.colour ? ' ' + esc(l.colour) : '') + ' · ' + esc(l.supplier) + ' · ' + fmtKg(L.num(l.kg, 'kg')) + '</div></div>' +
        '<div class="stack right">' + statusBadge(l.status) + gradeBadge(l.grade) + '</div></div><div class="small">' + v.map(function (x) { return esc(t(x[0])) + ' ' + esc(fmtNum(x[1])); }).join(' · ') + '</div>' +
        (l.status === 'HELD' ? '<button class="btn small" data-action="release" data-id="' + esc(l.id) + '">' + esc(t('decide_held')) + '</button>' : '') + '</div>';
    };
    return (held.length ? '<h2>' + esc(t('lots_held')) + ' (' + held.length + ')</h2>' + held.map(row).join('') : '') +
      '<h2>' + esc(t('sm_recent')) + '</h2>' + (recent.length ? recent.filter(function (l) { return l.status !== 'HELD'; }).map(row).join('') : '<p class="muted">' + esc(t('no_lots')) + '</p>');
  }
  // wsl (Zhax, 08-12-2026): no resumo do relatório, paragens por tipo (n.º e minutos) do dia ou do turno escolhido
  function stopsByKindRows(day, win) {
    const E = window.Maint.effective(MU.entries()).filter(function (e) { return e.kind === 'stop' && e.prodDay === day && (!win || e.period === win); }), byK = {};
    E.forEach(function (e) { const k = window.Maint.STOP_KINDS.indexOf(e.stopKind) >= 0 ? e.stopKind : 'other'; byK[k] = byK[k] || [0, 0]; byK[k][0]++; byK[k][1] += Number(e.durationMin) || 0; });
    return [[PS.t('byKind'), 'n', 'min']].concat(window.Maint.STOP_KINDS.filter(function (k) { return byK[k]; }).map(function (k) { return [PS.t('k_' + k), byK[k][0], byK[k][1]]; }));
  }
  function reportXlsx() {
    const X = window.XLSX, x = repData(), r = x.r; if (!X) return;
    const wb = X.utils.book_new(), add = function (n, rows) { X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), n.slice(0, 31)); };
    const per = x.win === 'D' ? t('rp_D') : x.win === 'N' ? t('rp_N') : t('rp_whole');
    add(t('rp_sum'), [[(I18n.lang === 'en' ? 'FMO - Grain Silos — ' : 'FMO - Silo Cereais — ') + t('rp_title'), x.day, per], [], ['', 'n', 'kg'], [t('rp_intake'), r.intake.trucks, r.intake.kg], [t('rp_out'), r.discharge.n, r.discharge.kg], [t('rp_tr'), r.transfer.n, r.transfer.kg],
      [t('rp_stops'), r.stops.n, r.stops.min + ' min'], [t('rp_monit'), r.monit.n, ''], []].concat(stopsByKindRows(x.day, x.win)).concat([[],
      [t('rp_intake')]]).concat(Object.keys(r.intake.byCereal).map(function (k) { return [k, r.intake.byCereal[k].trucks, r.intake.byCereal[k].kg]; }))
      .concat([[], [t('rp_out')]]).concat(Object.keys(r.discharge.byLine).map(function (k) { return [k, '', r.discharge.byLine[k]]; }))
      .concat([[], [t('rp_shifts')]]).concat(r.shifts.map(function (s) { return [s.period === 'N' ? t('rp_N') : t('rp_D'), s.leader, s.at, s.out ? s.out.date + ' ' + s.out.time : t('rp_noout'), s.pin === 'ok' ? 'PIN' : t('rp_nopin')]; })));
    add(t('rp_stock'), [['Silo', 'kg']].concat(r.stockEnd ? r.stockEnd.map(function (s) { return [s.silo, s.kg]; }) : [[t('rp_nostock')]]));
    add(t('rp_all'), [[t('date'), t('time'), t('rp_cat'), t('rp_desc')]].concat(r.items.map(function (i) { return [i.rec.date, i.rec.time, window.GrainBook.catName(i.cat, I18n.lang), window.GrainBook.text(i, I18n.lang, fmtKg)]; })));
    X.writeFile(wb, x.day + (x.win ? '_' + (I18n.lang === 'en' ? (x.win === 'D' ? 'Day' : 'Night') : (x.win === 'D' ? 'Dia' : 'Noite')) : '') + (I18n.lang === 'en' ? '_Silos_Report.xlsx' : '_Silos_Relatorio.xlsx'));
  }
  function secXlsx(k) {
    const X = window.XLSX; if (!X) return;
    const day = S.repDay || L.shiftOf(L.today(), L.nowTime()).date, win = k === 'fssc' ? '' : (S.repWin || ''), en = I18n.lang === 'en', b = function (pt, e) { return en ? e : pt; };
    const wb = X.utils.book_new(), add = function (n, rows) { X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), String(n).replace(/[:\\/?*\[\]]/g, '-').slice(0, 31)); };
    const per = win === 'D' ? t('rp_D') : win === 'N' ? t('rp_N') : t('rp_whole'), title = [(en ? 'FMO - Grain Silos — ' : 'FMO - Silo Cereais — ') + t('rp_title') + ' · ' + t('sb_report_' + k), k === 'fssc' ? day.slice(0, 7) : day, k === 'fssc' ? '' : per];
    const dt = function (e) { return (e.date || '') + ' ' + (e.time || ''); }, sh = function (e) { return e.period === 'N' ? t('rp_N') : e.period === 'D' ? t('rp_D') : ''; };
    if (k === 'qc') {
      const q = qcDay(day, win);
      add(b('Resumo', 'Summary'), [title, [], [t('rp_q_lots'), q.lots.length], [t('st_ACCEPTED'), q.acc], [t('st_HELD'), q.held], [t('st_REJECTED'), q.rej], [t('k_WEEKLY'), q.weekly], [t('k_TREAT'), q.treat], [t('rp_q_disp'), q.disp + q.override], [t('rp_q_events'), q.events]]);
      add(b('Lotes', 'Lots'), [[t('date'), t('time'), t('lot_code'), t('supplier'), t('cereal'), t('colour'), t('net_kg'), b('Humidade %', 'Moisture %'), b('Gordura %', 'Fat %'), b('Mat. estranha %', 'Foreign matter %'), b('Partidos %', 'Broken %'), b('Doentes %', 'Diseased %'), 'Aflatoxina', 'DON', b('Grau', 'Grade'), b('Estado', 'Status')]]
        .concat(q.lots.map(function (l) { return [l.date, l.time, l.code || l.id, l.supplier, cerName(l.cereal), l.colour || '', l.kg, l.hum, l.fat, l.fm, l.brk, l.dis, l.afla, l.don, l.grade ? gradeName(l.grade) : '', t('st_' + l.status)]; })));
      const mon = S.mon.filter(function (r) { return r.date && inWin(r, day, win); });
      add(b('Monitorização', 'Monitoring'), [[t('date'), t('time'), 'Silo', b('Tipo', 'Kind'), b('Resultado', 'Result'), b('Notas', 'Notes'), b('Por', 'By')]].concat(mon.map(function (r) { return [r.date, r.time, r.silo, r.kind, r.result || r.reading || r.decision || '', r.notes || '', r.by || r.responsible || '']; })));
      if (window.Drier && DR) add(b('Secador', 'Drier'), [[b('Entrada', 'In'), 'kg', '%', b('Saída', 'Out'), 'kg', '%', 'Silo', b('Lote', 'Lot'), b('Quebra kg', 'Shrink kg'), b('Água kg', 'Water kg')]].concat(DR.loads().filter(function (x) { return x.in.date === day || (x.out && x.out.date === day); })
        .map(function (x) { return [dt(x.in), x.in.kgIn, x.in.humIn, x.out ? dt(x.out) : '', x.out ? x.out.kgOut : '', x.out ? x.out.humOut : '', x.out ? x.out.silo : '', x.out ? x.out.lotCode || '' : '', x.shrinkKg === null ? '' : x.shrinkKg, x.waterKg === null ? '' : x.waterKg]; })));
    } else if (k === 'maint') {
      const mt = MU.t, E = window.Maint.effective(MU.entries()).filter(function (e) { return e.prodDay === day && (!win || e.period === win); }).sort(function (a, c) { return a.t - c.t; });
      const of = function (kk) { return E.filter(function (e) { return e.kind === kk; }); };
      add(b('Resumo', 'Summary'), [title, [], [mt('t_stops'), of('stop').length, of('stop').reduce(function (a, e) { return a + (Number(e.durationMin) || 0); }, 0) + ' min'], [mt('t_work'), of('work').length], [mt('t_pm'), of('pmJob').length], [mt('t_cons'), of('consumable').length]]);
      add(b('Turno', 'Shift'), [[t('date') + ' ' + t('time'), t('rp_shift'), b('Tipo', 'Kind'), b('Detalhe', 'Detail'), b('Por', 'By')]].concat(E.filter(function (e) { return e.kind === 'mLogin' || e.kind === 'mLogout'; }).map(function (e) {
        return [dt(e), sh(e), e.kind === 'mLogin' ? mt('slogin') : mt('slogout'), e.kind === 'mLogin' ? (e.pm || []).map(function (x) { return x.label; }).concat((e.bds || []).map(function (x) { return x.description; })).join(' | ') : (e.items || []).map(function (x) { return x.label + ': ' + x.pct + ' %'; }).join(' | '), e.by || '']; })));
      add(mt('t_stops'), [[t('date') + ' ' + t('time'), t('rp_shift'), b('Código', 'Code'), 'min', b('Descrição', 'Description'), b('Acção', 'Action'), b('Por', 'By')]].concat(of('stop').map(function (e) { return [dt(e), sh(e), e.code || '', e.durationMin == null ? '' : e.durationMin, e.description || '', e.action || '', e.by || '']; })));
      add(mt('t_work'), [[t('date') + ' ' + t('time'), t('rp_shift'), b('Equipamento', 'Equipment'), 'min', b('Descrição', 'Description'), b('Por', 'By')]].concat(of('work').map(function (e) { return [dt(e), sh(e), e.equipment || '', e.durationMin == null ? '' : e.durationMin, e.description || '', e.by || '']; })));
      add(mt('t_pm'), [[t('date') + ' ' + t('time'), t('rp_shift'), b('Equipamento', 'Equipment'), b('Tarefa', 'Task'), b('Estado', 'Status'), b('Por', 'By')]].concat(E.filter(function (e) { return e.kind === 'pmJob' || e.kind === 'pmUpdate'; }).map(function (e) { return [dt(e), sh(e), e.equipment || '', e.task || '', e.kind === 'pmJob' ? b('Planeada', 'Planned') : (e.status || ''), e.by || '']; })));
      add(mt('t_cons'), [[t('date') + ' ' + t('time'), t('rp_shift'), b('Artigo', 'Item'), b('Qtd', 'Qty'), b('Unidade', 'Unit'), b('Por', 'By')]].concat(of('consumable').map(function (e) { return [dt(e), sh(e), e.item || '', e.qty, e.unit || '', e.by || '']; })));
    } else {
      const F = window.Fssc, R = (window.FsscReqs || {}).REQS || [], E = FU.entries(), mo = day.slice(0, 7), today = L.shiftOf(L.today(), L.nowTime()).date, G = F.grades(E, mo), sc = F.score(R, 'grain', G);
      add('FSSC', [title, [], [t('fs_score'), sc.score == null ? '' : sc.score + ' %'], [t('fs_graded'), sc.graded + '/' + sc.applicable], [t('fs_closed'), F.monthState(E, mo).closed ? t('yes') : t('no')]]);
      add(b('Requisitos', 'Requirements'), [['Ref', b('Requisito', 'Requirement'), b('Nota', 'Grade'), b('Evidência', 'Evidence'), b('Acção', 'Action'), b('Prazo', 'Due')]].concat(F.applicable(R, 'grain').map(function (r) { const g = G[r.id]; return [r.ref, en ? r.en : r.pt, g ? g.grade : '', g ? g.evidence || '' : '', g ? g.action || '' : '', g ? g.due || '' : '']; })));
      add(t('fs_actions'), [[b('Mês', 'Month'), 'Ref', b('Nota', 'Grade'), b('Acção', 'Action'), b('Prazo', 'Due'), b('Estado', 'Status')]].concat(F.actions(E, today).map(function (a) { return [a.grade.month, a.grade.reqId, a.grade.grade, a.grade.action || '', a.grade.due || '', a.done ? b('Fechada', 'Closed') : b('Aberta', 'Open')]; })));
      add(t('fs_complaints'), [['ID', b('Recebida', 'Received'), b('Cliente', 'Customer'), b('Produto', 'Product'), b('Motivos', 'Reasons'), b('Descrição', 'Description'), b('Estado', 'Status')]].concat(F.complaints(E, today).filter(function (c) { return String(c.complaint.received || '').slice(0, 7) === mo || c.open; })
        .map(function (c) { return [c.id, c.complaint.received || '', c.complaint.customer || '', c.complaint.product || '', F.reasonsOf(c.complaint).join(', '), c.complaint.description || '', c.open ? b('Aberta', 'Open') : b('Fechada', 'Closed')]; })));
      const tr = F.trainings(E, today).filter(function (x) { return String(x.training.date || '').slice(0, 7) === mo; });
      add(t('fs_training'), [[t('date'), b('Tema', 'Topic'), b('Estado', 'Status'), b('Presentes', 'Present'), '%']].concat(tr.map(function (x) { return [x.training.date, x.training.topic || '', x.state, x.present == null ? '' : x.present, x.attendancePct == null ? '' : x.attendancePct]; })));
      const cs = F.cleanStock(E);
      add(b('Consumíveis', 'Consumables'), [[b('Material', 'Material'), b('Unidade', 'Unit'), 'Stock', b('Mínimo', 'Minimum'), '%', b('Data', 'Date')]].concat(cs.map(function (c) { return [c.name, c.unit || '', c.stock, c.min, c.pct == null ? '' : c.pct, c.date || '']; })));
    }
    X.writeFile(wb, (k === 'fssc' ? day.slice(0, 7) : day) + (win ? '_' + (en ? (win === 'D' ? 'Day' : 'Night') : (win === 'D' ? 'Dia' : 'Noite')) : '') + '_' + t('sb_report_' + k).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[:\\/?*\[\]]/g, '-').replace(/\s+/g, '-') + (en ? '_Silos_Report.xlsx' : '_Silos_Relatorio.xlsx'));
  }
  function exportView() {
    const d = L.today();
    return '<div class="card stack"><div class="grid2"><label>' + esc(t('export_from')) + '<input id="exfrom" type="date" value="' + d.slice(0, 8) + '01"></label><label>' + esc(t('export_to')) + '<input id="exto" type="date" value="' + d + '"></label></div>' +
      '<button class="btn primary block" data-action="export-xlsx">' + esc(t('export_xlsx')) + '</button><p class="muted small">' + esc(t('export_note')) + '</p></div>';
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function exportXlsx() {
    const from = $('#exfrom').value, to = $('#exto').value;
    const inRange = function (d) { return (!from || d >= from) && (!to || d <= to); };
    const pt = I18n.lang === 'pt';
    const yn = function (v) { return v === 'S' ? t('yes') : v === 'N' ? t('no') : ''; };
    const H21 = [t('date'), t('time'), t('lot_code'), t('guia'), t('supplier'), t('origin'), t('cereal'), t('colour'), t('plate'), t('net_kg'), t('pit_start'), t('silo_end'), t('cycle_add') + ' (min)',
      t('moisture'), t('fat'), t('foreign'), t('broken'), t('diseased'), t('sw'), t('odour'), t('infestation'), t('afla'), t('don'), t('fum'),
      t('x_matrix'), t('x_reasons'), t('x_status'), t('x_grade'), t('x_dest'), t('x_auth'), t('x_qc'), t('responsible'), t('notes')];
    const rows21 = S.lots.filter(function (l) { return inRange(l.date); }).sort(function (a, b) { return (a.code || a.id) < (b.code || b.id) ? -1 : 1; }).map(function (l) {
      return [l.date, l.time, l.code || l.id, l.guia, l.supplier, l.origin, cerName(l.cereal), l.colour || '', l.plate, l.kg, l.pitStart || '', l.siloEnd || '', typeof l.cycleMin === 'number' ? l.cycleMin : '', l.hum, l.fat, l.fm, l.brk, l.dis, l.sw,
        l.odor === 'Anormal' ? t('abnormal') : t('normal'), yn(l.ins), l.afla, l.don, l.fum,
        l.matrix ? gradeName(l.matrix) : '', (l.reasons || []).map(function (x) { return x.k ? t(PLABEL[x.k]) + ' ' + x.v + ' → ' + gradeName(L.GRADES[x.level]) : t(x); }).concat((l.holdReasons || []).map(function (x) { return t('hold_' + x); })).join('; '),
        t('st_' + l.status), l.grade ? gradeName(l.grade) : '', (l.dest || []).map(function (d) { return d.silo + ': ' + d.kg; }).join('; ') || l.silo || '',
        (l.auth || []).map(function (a) { return a.by + ' — ' + a.reason + ' [' + a.items.join('; ') + '] ' + lt(a.at); }).join(' | '),
        (l.qc || []).map(function (q) { return q.by + ': ' + (q.decision === 'HELD' ? t('keep_held') : q.decision === 'REJ' ? t('st_REJECTED') : gradeName(q.decision)) + ' — ' + q.reason; }).join(' | '),
        l.responsible, l.notes];
    });
    const H13 = [t('date'), t('time'), t('silo'), t('x_move'), t('x_lots'), t('kg'), t('x_fromto'), t('prod_lot'), t('operator'), t('x_auth'), t('notes')];
    const rows13 = L.sortEvents(S.events.filter(function (e) { return inRange(e.date); })).map(function (e) {
      const where = e.type === 'TRANSFER' ? e.silo + ' → ' + e.toSilo : e.type === 'OUT' ? placeName(e.place) : e.type === 'IN' ? t('tab_intake') : '';
      const kg = e.type === 'EMPTY' ? (e.writeOff ? -e.writeOff : null) : e.kg;
      return [e.date, e.time, e.silo, t('ev_' + e.type), (e.lots || []).map(function (x) { return L.lotLabel(S.lots, x); }).join(', '), kg, where, e.prodLot || '', e.operator, e.auth ? e.auth.by + ' — ' + e.auth.reason : '', e.notes];
    });
    const desig = function (id) { const x = siloById(id); return x ? siloDesig(x) : ''; };
    const HA = [t('date'), t('shift'), t('time'), t('silo'), t('x_product'), t('x_maxtemp'), t('x_point'), t('x_maxdt'), t('odour_visual'), t('status'), t('operator'), t('x_points'), t('notes')];
    const rowsA = S.mon.filter(function (r) { return r.kind === 'ROUND' && inRange(r.date); }).sort(function (a, b) { return L.recStamp(a) < L.recStamp(b) ? -1 : 1; }).map(function (r) {
      const e = L.roundEval(r, prevRoundOf(r), S.settings.st), sh = L.shiftOf(r.date, r.time, S.settings.st.shifts);
      return [r.date, sh.start + '–' + sh.end, r.time, r.silo, desig(r.silo), e.maxT, e.maxPoint ? 'P' + e.maxPoint : '', e.maxDT, t('od_' + r.odour), t('lv_' + e.level), r.by,
        r.points.map(function (p, i) { return 'P' + (i + 1) + '=' + (p.fault ? t('fault_short') : p.t); }).join('; '), r.notes];
    });
    const HB = [t('date'), t('silo'), t('x_product'), t('moisture'), t('prev_week'), t('insects_live'), t('insect_type'), t('damaged'), t('status'), t('notes'), t('qc_name')];
    const rowsB = S.mon.filter(function (r) { return r.kind === 'WEEKLY' && inRange(r.date); }).sort(function (a, b) { return L.recStamp(a) < L.recStamp(b) ? -1 : 1; }).map(function (r) {
      const pw = prevWeeklyOf(r); let lv = L.moistBand(r.moist, S.settings.st);
      if (r.insects > 0 || (pw && r.moist > pw.moist)) lv = Math.max(lv || 0, 2);
      return [r.date, r.silo, desig(r.silo), r.moist, pw ? pw.moist : '', r.insects, r.insectType, yn(r.damaged), lv !== null ? t('lv_' + lv) : '', r.notes, r.by];
    });
    const HT = [t('date'), t('time'), t('silo'), t('x_type'), t('x_details'), t('x_by')];
    const rowsT = S.mon.filter(function (r) { return (r.kind === 'TREAT' || r.kind === 'DISP') && inRange(r.date); }).sort(function (a, b) { return L.recStamp(a) < L.recStamp(b) ? -1 : 1; }).map(function (r) {
      return [r.date, r.time, r.silo, t('k_' + r.kind), r.kind === 'TREAT' ? r.provider + ' · ' + t('cert') + ' ' + r.cert + (r.method ? ' · ' + r.method : '') + ' · ' + t('safe_declared') + ': ' + yn(r.safe) : t('disp_' + r.decision) + ' — ' + r.basis, r.by];
    });
    const HE = ['ID', t('silo'), t('opened'), t('status'), t('triggers'), t('x_actions'), t('x_evstate'), t('cause'), t('x_closed')];
    const rowsE = S.sev.filter(function (e) { return inRange(e.date); }).map(function (e) {
      return [e.id, e.silo, e.date + ' ' + e.time, t('lv_' + e.level), e.triggers.map(function (x) { return t('tr_' + x.split('@')[0]); }).join('; '), e.actions.map(function (a) { return lt(a.at) + ' ' + a.by + ': ' + a.text; }).join(' | '), e.status === 'OPEN' ? t('x_open') : t('x_closed_st'), e.cause || '', e.closedBy ? e.closedBy + ' ' + lt(e.closedAt) : ''];
    });
    const HR = [t('silo'), t('x_product'), t('kg'), t('status'), t('age'), t('x_oldest'), t('x_held'), t('x_drivers')];
    const rowsR = S.settings.silos.map(function (x) { const ss = siloSt(x); const ls = S.lots.filter(function (l) { return ss.lots.indexOf(l.id) >= 0; }).map(function (l) { return l.date; }).sort();
      return [x.id, siloDesig(x), ss.kg, ss.noData ? t('lv_nodata') : t('lv_' + ss.level), ss.ageDays, ls[0] || '', ss.holdWarn ? t('yes') : t('no'), ss.drivers.map(function (d) { return drvText(d, ss) + ' (' + t('lv_' + d.level) + ')'; }).join('; ')]; });
    const wb = XLSX.utils.book_new();
    const title = (S.settings.millName || (pt ? '[NOME DA EMPRESA]' : '[COMPANY NAME]')) + ' — ';
    const sub = t('x_exported') + ' ' + L.today() + ' ' + L.nowTime() + ' · ' + from + ' → ' + to;
    function sheet(name, head, rows, ttl) {
      const ws = XLSX.utils.aoa_to_sheet([[title + ttl], [sub], [], head].concat(rows));
      ws['!cols'] = head.map(function (h) { return { wch: Math.max(10, Math.min(30, String(h).length + 2)) }; });
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
    sheet('RG-21', H21, rows21, t('x_rg21'));
    sheet('RG-13', H13, rows13, t('x_rg13'));
    sheet(pt ? 'Anexo A' : 'Annex A', HA, rowsA, t('x_annexA'));
    sheet(pt ? 'Anexo B' : 'Annex B', HB, rowsB, t('x_annexB'));
    sheet(pt ? 'Tratamentos-Disposicoes' : 'Treatments-Dispositions', HT, rowsT, t('x_treat'));
    sheet(pt ? 'Eventos' : 'Events', HE, rowsE, t('x_events'));
    sheet(pt ? 'Revisao-idade' : 'Age-review', HR, rowsR, t('x_review') + ' ' + L.today());
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    download(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), L.today() + '_Moagem_Recepcao-Silos-Armazenagem_' + from + '_' + to + '.xlsx');
  }
  function backup(silent) {
    return DB.exportAll().then(function (data) {
      download(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), L.today() + '_' + L.nowTime().replace(':', '') + '_Moagem_copia-seguranca' + (silent ? '_antes-de-restaurar' : '') + '.json');
      S.settings.lastBackup = new Date().toISOString();
      return saveSettings();
    });
  }
  function restore(file, input) {
    if (!file) return;
    const pinEl = $('#restorepin');
    const reset = function () { if (input) input.value = ''; };
    gate('top', pinEl ? pinEl.value : '').then(function (w) {
      if (!w) { reset(); return; }
      return file.text().then(function (txt) {
        let data; try { data = JSON.parse(txt); } catch (e) { throw new Error('bad'); }
        if (!L.validBackup(data)) throw new Error('bad');
        const ms = L.backupMasterSummary(data);
        const masterNote = (ms.older + ms.newer + ms.missing) ?'\n\n' + t('restore_master_warn') + ' ' + ms.same + ' / ' + ms.older + ' / ' + ms.newer + ' / ' + ms.missing : '';
        if (!confirm(t('restore_confirm') + masterNote)) { reset(); return; }
        // Cópia automática dos dados actuais antes de restaurar / automatic safety copy first
        return backup(true).then(function () { return DB.importAll(data); }).then(load).then(function () { S.unlocked = false; render(); toast(t('restored')); });
      });
    }).catch(function () { reset(); toast(t('bad_backup')); });
  }

  // ---------------- envio dos registos para o Dropbox (0.7.0) ----------------
  // Zhax 23-12-2026: uma só ligação por telemóvel. «Ligar ao Dropbox» trata do envio e da leitura, uma a seguir à outra;
  // depois de ligado não há nada a fazer todos os dias.
  const DX_CHAIN = 'grain-mgt.dxChain';
  function dxLinks() { return [window.RecSync, window.FeedSync].filter(function (x) { return x && x.configured(); }); }
  function dxNext() {
    const x = dxLinks().filter(function (y) { return !y.signedIn(); })[0];
    try { if (x) sessionStorage.setItem(DX_CHAIN, '1'); else sessionStorage.removeItem(DX_CHAIN); } catch (e) { /* só uma ligação de cada vez */ }
    return x ? x.signIn() : Promise.resolve();
  }
  // Depois do retorno do Dropbox: segue para a ligação que falta, ou pára se esta falhou ou foi cancelada
  function dxAfter(r) {
    let on = false; try { on = sessionStorage.getItem(DX_CHAIN) === '1'; sessionStorage.removeItem(DX_CHAIN); } catch (e) { /* */ }
    if (on && r && r.ok) dxNext().catch(function (e) { toast(e.message); });
  }
  // Zhax 23-12-2026: telemóvel sem dados e com cópia no Dropbox → oferece trazê-la de volta (js/archive.js)
  const arcOf = function () { return window.RecSync && window.RecSync.archive ? window.RecSync.archive() : null; };
  function restoreCard() {
    const a = arcOf(), mv = a && a.info().moved;
    if (mv) return '<div class="card stack"><h2>⚠ ' + esc(t('ar_moved_t')) + '</h2><p class="warn">' + esc(tf('ar_moved', { d: lt(mv.at) })) + '</p><button type="button" class="btn" data-action="ar-stay">' + esc(t('ar_stay')) + '</button></div>';
    const o = a && a.offer(); if (!o) return '';
    return '<div class="card stack"><h2>' + esc(t('ar_title')) + '</h2><p>' + esc(tf('ar_text', { d: lt(o.at), n: o.records })) + '</p><button type="button" class="btn primary block" data-action="ar-restore">' + esc(t('ar_restore')) +
      '</button><button type="button" class="btn" data-action="ar-decline">' + esc(t('ar_decline')) + '</button></div>';
  }
  // Dia cujas leituras já passaram para o Dropbox: o ecrã avisa, para ninguém ler zeros como «sem registos»
  function goneNote(day) { const a = arcOf(); return a && a.needsMerge(day) ? '<p class="warn small">' + esc(tf('ar_gone', { d: a.info().clearedBefore })) + '</p>' : ''; }
  function recSyncCard() {
    const R = window.RecSync, links = dxLinks();
    if (!links.length) return '';
    const all = links.every(function (x) { return x.signedIn(); }), st = R.status();
    let line = t('dx_rec_none');
    if (st.lastTryAt) {
      line = st.lastOkAt ? tf('dx_rec_last', { d: lt(st.lastOkAt) }) : t('dx_rec_never');
      if (st.failed) line += ' ' + tf('dx_rec_fail', { e: st.lastError });
      if (st.undated) line += ' ' + tf('dx_rec_undated', { n: st.undated });
    }
    return '<div class="card stack"><h2>Dropbox</h2><p class="small muted">' + esc(all ? t('dx_all_on') : t('dx_all_off')) + '</p><p class="small">' + esc(line) + '</p><p class="small">' + esc(function (a) { const s = a ? a.info() : {}; return s.weekAt ? tf('ar_line', { w: s.week, d: lt(s.weekAt), n: s.weekRecords }) : t('ar_none'); }(arcOf())) + '</p>' +
      (all ? '' : '<button type="button" class="btn primary" data-action="dx-link">' + esc(t('dx_connect')) + '</button>') +
      '<div class="grid2">' + (R.signedIn() ? '<button type="button" class="btn" data-action="rec-now">' + esc(t('dx_rec_now')) + '</button>' : '') +
      (links.some(function (x) { return x.signedIn(); }) ? '<button type="button" class="btn" data-action="dx-unlink">' + esc(t('dx_disconnect')) + '</button>' : '') + '</div></div>';
  }

  // ---------------- definições / settings ----------------
  // v0.21.0 (Zhax, 27-11-2026): Definições só com o PIN dos quatro de cima (PM, Head Miller, Chief Miller, Supervisor).
  // Fora do bloqueio ficam só a língua e o quadro dos PIN (um PIN ainda não definido grava-se livremente; mudar um já definido pede o do Chief Miller).
  function settingsView() {
    const s = S.settings;
    let h = '<form id="langform" class="card stack" novalidate><h2>' + esc(t('language')) + '</h2><select name="lang"><option value="pt" ' + (s.lang === 'pt' ? 'selected' : '') + '>Português</option><option value="en" ' + (s.lang === 'en' ? 'selected' : '') + '>English</option></select></form>';
    if (!S.unlocked && sessSettings()) S.unlocked = true;   // Zhax 22-12-2026: sessão activa com direito às Definições → sem voltar a pedir o PIN
    h += pinSection();
    if (!S.unlocked) {
      h += '<form id="unlockform" class="card stack" novalidate><h2>🔒 ' + esc(t('protected')) + '</h2><p class="small muted">' + esc(t('protected_note')) + '</p>' + protSummary();
      h += topPinSet() ? '<div class="grid2b"><input name="unlockpin" type="password" maxlength="4" autocomplete="off" aria-label="' + esc(t('pin')) + '" placeholder="' + esc(t('pin')) + '"><button class="btn primary" type="submit">' + esc(t('unlock')) + '</button></div>'
        : '<p class="warn small">' + esc(t('pin_first')) + '</p>';
      h += '</form>';
    } else {
      h += recSyncCard() +
        // Zhax 16-12-2026: secção «Geral» retirada (nome da moagem, local e ID do operador ficam como estão); o modo de teste fica (decisão de 14-12-2026)
        '<form id="generalform" class="stack" novalidate><div class="card stack"><label class="row"><input type="checkbox" name="testMode"' + (s.testMode ? ' checked' : '') + '> ' + esc(t('test_mode')) + '</label></div>' +
        '<div class="card stack"><h2>' + esc(t('suppliers_cfg')) + '</h2>' + s.suppliers.map(function (x, i) {
          return '<div class="grid2b"><input name="sup_' + i + '" value="' + esc(x) + '" aria-label="' + esc(t('supplier')) + '"><button type="button" class="btn small" data-action="rm-sup" data-i="' + i + '">' + esc(t('remove')) + '</button></div>';
        }).join('') + '<button type="button" class="btn small" data-action="add-sup">+ ' + esc(t('add_supplier')) + '</button><button class="btn primary" type="submit">' + esc(t('save')) + '</button></div></form>';
      h += '<form id="protform" class="stack" novalidate>' + protEditor() + '</form>' + SU.jobsEditor() + warnCard() + backupCard();
    }
    h += '<p class="small muted">v' + esc(L.APP_VERSION) + '</p>';   // Zhax 22-12-2026: só o número da versão, sem notas
    return h;
  }
  // Zhax 14-12-2026: com PIN de Administrador definido, o quadro dos PIN só abre com esse PIN (nem os quatro de cima o vêem).
  // Sem PIN de Administrador (telemóveis já em uso) fica como antes, para ninguém ficar bloqueado; definir o do Administrador
  // pela primeira vez pede o PIN do Chief Miller (como mudar um PIN já definido).
  function pinSection() {
    const rp = S.settings.rolePins || {};
    if (rp.admin && !S.pinAdmin && sessSettings() && S.session.role === 'admin') S.pinAdmin = true;   // 22-12-2026: sessão do Administrador
    if (!rp.admin || S.pinAdmin) return rolePinCard();
    return '<div class="card stack"><h2>🔒 ' + esc(t('pin_title')) + '</h2><div class="grid2b">' +
      '<input id="pinAdminOpen" type="password" maxlength="4" autocomplete="off" aria-label="' + esc(t('pin_admin')) + '" placeholder="' + esc(t('pin_admin')) + '">' +
      '<button type="button" class="btn primary" data-action="pin-admin-open">' + esc(t('unlock')) + '</button></div></div>';
  }
  async function pinAdminOpen() {
    const w = await RP.who(($('#pinAdminOpen') || {}).value, 'admin');
    if (w.err) { toast(w.err); return; }
    S.pinAdmin = true; render();
  }
  // Quadro dos PIN por função (como na Moagem de Milho): estado e PIN novo de cada função
  function rolePinCard() {
    const rp = S.settings.rolePins || {}, any = window.Roles.ALL.some(function (k) { return rp[k]; }), adm = !!(rp.admin && S.pinAdmin);
    return '<div class="card stack"><h2>' + esc(t('pin_title')) + '</h2><p class="small muted">' + esc(adm ? t('pin_admin_note') : t('pin_roles_note')) + '</p>' + (rp.admin ? '' : '<p class="warn small">' + esc(t('pin_admin_first')) + '</p>') + '<div class="tablewrap"><table class="tbl"><tr><th></th><th>' + esc(t('status')) + '</th><th>' + esc(t('pin_new')) + '</th></tr>' +
      window.Roles.ALL.map(function (k) {
        return '<tr><td>' + esc(roleName(k)) + '</td><td><span class="badge ' + (rp[k] ? 'b-ACCEPTED' : 'b-HELD') + '">' + esc(rp[k] ? t('pin_is_set_short') : t('pin_not_set_short')) + '</span></td>' +
          '<td><input data-rpin="' + k + '" type="password" maxlength="4" autocomplete="new-password" style="width:6em"></td></tr>';
      }).join('') + '</table></div>' +
      (any && !adm ? '<label>' + esc(t('pin_chief_change')) + '<input id="pinChief" type="password" maxlength="4" autocomplete="off"></label>' : '') +
      '<button type="button" class="btn primary" data-action="rpin-save">' + esc(t('pin_save')) + '</button>' +
      (adm ? '<button type="button" class="btn" data-action="pin-admin-close">' + esc(t('pin_admin_close')) + '</button>' : '') + '</div>';
  }
  async function rolePinSave() {
    const R = window.Roles, rp = Object.assign({}, S.settings.rolePins || {});
    const nw = Array.prototype.slice.call(document.querySelectorAll('[data-rpin]')).filter(function (el) { return el.value !== ''; }).map(function (el) { return { role: el.dataset.rpin, pin: el.value }; });
    if (!nw.length) { toast(t('pin_none_typed')); return; }
    if (nw.some(function (x) { return !R.PIN_RE.test(x.pin); })) { toast(t('pin_format')); return; }
    // um PIN por função — o mesmo PIN em duas funções daria direitos errados
    if (nw.some(function (x, i) { return nw.some(function (y, j) { return j !== i && y.pin === x.pin; }); })) { toast(t('pin_dup')); return; }
    try {
      for (const x of nw) for (const k of R.ALL) if (k !== x.role && !nw.some(function (y) { return y.role === k; }) && await RP.ok(rp[k], x.pin)) { toast(t('pin_dup')); return; }
      if (rp.admin && !S.pinAdmin) { toast(t('pin_admin_only')); return; }   // Zhax 14-12-2026: só o Administrador
      const anySet = R.ALL.some(function (k) { return rp[k]; });
      if (!rp.admin && nw.some(function (x) { return rp[x.role] || (x.role === 'admin' && anySet); })) {   // mudar um PIN já definido (ou o 1.º PIN de Administrador): PIN do Chief Miller (sem Chief Miller definido: um dos quatro de cima)
        const w = await RP.who(($('#pinChief') || {}).value, 'top');
        if (w.err) { toast(w.err); return; }
        if (rp.chief && w.role !== 'chief') { toast(t('pin_chief_only')); return; }
      }
      for (const x of nw) rp[x.role] = await RP.makePin(x.pin, Array.from(crypto.getRandomValues(new Uint8Array(16))).map(function (b) { return b.toString(16).padStart(2, '0'); }).join(''));
    } catch (e) { toast(t('pin_nocrypto')); return; }
    S.settings.rolePins = rp;
    await saveSettings(); render(); toast(t('pin_saved'));
  }
  function backupCard() {
    return '<div class="card stack"><h2>' + esc(t('backup')) + '</h2>' + (backupDue() ? '<p class="warn">' + esc(t('backup_due')) + '</p>' : '') + '<p>' + esc(t('backup_note')) + '</p><p class="small muted">' + esc(t('last_backup')) + ': ' + esc(S.settings.lastBackup ? lt(S.settings.lastBackup) : t('never')) + '</p>' +
      '<button class="btn block" data-action="backup">' + esc(t('backup_save')) + '</button>' +
      '<div class="stack restorebox"><div class="lbl strong">' + esc(t('backup_restore')) + '</div><p class="small muted">' + esc(t('restore_note')) + '</p>' +
      '<label>' + esc(t('pin')) + '<input id="restorepin" type="password" maxlength="4" autocomplete="off"></label>' +
      '<label class="btn block filebtn">' + esc(t('choose_file')) + '<input type="file" id="restore" accept="application/json,.json" hidden></label></div>' +
      '<button type="button" class="btn" data-action="lock">' + esc(t('lock')) + '</button></div>';
  }
  function protSummary() {
    const s = S.settings;
    const g = s.grading.Milho;
    let h = '<div class="small"><b>' + esc(t('silos_cfg')) + ':</b> ' + (s.silos.length ? s.silos.map(function (x) { return esc(x.id) + ' (' + esc(siloDesig(x)) + (L.num(x.cap, 'kg') ? ', ' + fmtKg(L.num(x.cap, 'kg')) : '') + ')'; }).join(' · ') : esc(t('none'))) + '</div>';
    h += '<div class="small"><b>' + esc(t('maize')) + ':</b> ' + L.PARAMS.map(function (p) { return esc(t(PLABEL[p[0]])) + ' ' + (p[1] === 'max' ? '≤' : '≥') + ' ' + g[p[0]].map(function (x) { return esc(x || '—'); }).join(' / '); }).join(' · ') + '</div>';
    return h;
  }
  function protEditor() {
    const s = S.settings;
    let h = '<div class="card stack"><div class="row"><h2 class="grow">🔓 ' + esc(t('silos_cfg')) + '</h2></div><p class="small muted">' + esc(t('silos_note')) + '</p>';
    h += s.silos.map(function (x, i) {
      const hist = siloHasHistory(x.id) && !x._new;
      const stock = L.siloContents(x.id, S.events);
      const locked = stock.kg > 0 || stock.lots.length > 0;
      const sel = function (name, opts, val, dis) { return '<select name="' + name + '_' + i + '"' + (dis ? ' disabled' : '') + '><option value="">—</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (val === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      return '<div class="silocfg stack"><div class="grid2"><label>' + esc(t('silo_id')) + '<input name="silo_id_' + i + '" value="' + esc(x.id) + '"' + (hist ? ' readonly' : '') + '></label><label>' + esc(t('silo_cap')) + '<input name="silo_cap_' + i + '" type="text" readonly value="' + esc(L.binCapKg(x) === null ? '' : String(L.binCapKg(x))) + '"></label></div>' +
        '<div class="grid3"><label>' + esc(t('cereal')) + sel('silo_cer', CEREALS.map(function (c) { return [c, cerName(c)]; }), x.cereal, locked) + '</label><label>' + esc(t('colour')) + sel('silo_col', COLOURS.map(function (c) { return [c, c]; }), x.colour, locked) + '</label><label>' + esc(t('grade')) + sel('silo_grade', SILO_GRADES.map(function (g) { return [g, gradeName(g)]; }), x.grade) + '</label></div>' +
        (locked ? '<p class="small muted">' + esc(t('silo_locked_note')) + '</p>' : '') +
        (hist ? '<p class="small muted">' + esc(t('silo_hist_note')) + '</p>' : '<button type="button" class="btn small" data-action="rm-silo" data-i="' + i + '">' + esc(t('remove')) + '</button>') + '</div>';
    }).join('') + '<button type="button" class="btn small" data-action="add-silo">+ ' + esc(t('add_silo')) + '</button></div>';
    h += '<div class="card stack"><h2>' + esc(t('corr_title')) + '</h2><p class="small muted">' + esc(t('corr_note')) + '</p>' + s.silos.map(function (x) {
      return '<div class="row small"><span class="grow mono">' + esc(x.id) + '</span><button type="button" class="btn small" data-action="corr-stock" data-silo="' + esc(x.id) + '">' + esc(t('corr_stock')) + '</button><button type="button" class="btn small" data-action="corr-status" data-silo="' + esc(x.id) + '">' + esc(t('corr_status')) + '</button></div>';
    }).join('') + '</div>';
    CEREALS.forEach(function (c) {
      const g = s.grading[c], m = s.myco[c];
      h += '<div class="card stack"><h2>' + esc(t('grading_cfg')) + ' · ' + esc(cerName(c)) + '</h2>' + (c === 'Milho' ? '<p class="small muted">' + esc(t('sop_source')) + '</p>' : '<p class="small muted">' + esc(t('no_preset')) + '</p>');
      h += '<table class="lim"><thead><tr><th></th><th>' + esc(t('g_G1')) + '</th><th>' + esc(t('g_G2')) + '</th><th>' + esc(t('g_OFF')) + '</th></tr></thead><tbody>';
      L.PARAMS.forEach(function (p) {
        h += '<tr><th>' + esc(t(PLABEL[p[0]])) + ' <span class="muted">' + (p[1] === 'max' ? '≤' : '≥') + '</span></th>' + [0, 1, 2].map(function (j) { return '<td><input name="g_' + c + '_' + p[0] + '_' + j + '" type="text" inputmode="decimal" value="' + esc(g[p[0]][j]) + '" aria-label="' + esc(t(PLABEL[p[0]]) + ' ' + t('g_' + SILO_GRADES[j])) + '"></td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table><p class="small muted">' + esc(t('reject_rule')) + '</p>';
      h += '<label>' + esc(t('hum_low')) + '<input name="g_' + c + '_humLow" type="text" inputmode="decimal" value="' + esc(g.humLow) + '"></label>';
      h += '<div class="lbl strong">' + esc(t('myco_limits')) + '</div><div class="grid3">' + L.MYCO.map(function (k) {
        return '<label>' + esc(t(k)) + '<input name="m_' + c + '_' + k + '" type="text" inputmode="decimal" value="' + esc(m[k]) + '"><span class="check"><input type="checkbox" name="mr_' + c + '_' + k + '"' + (m[k + 'Required'] ? ' checked' : '') + '> ' + esc(t('required_test')) + '</span></label>';
      }).join('') + '</div><p class="small muted">' + esc(t('myco_note')) + '</p></div>';
    });
    const st = s.st;
    const row = function (key, labels, unit) { return '<div class="lbl strong">' + esc(t('stc_' + key)) + '</div><div class="grid' + (labels.length === 2 ? '2' : '4') + '">' + labels.map(function (l, j) { return '<label>' + esc(l) + '<input name="st_' + key + '_' + j + '" type="text" inputmode="decimal" value="' + esc(st[key][j]) + '"></label>'; }).join('') + '</div>'; };
    h += '<div class="card stack"><h2>' + esc(t('storage_cfg')) + '</h2><p class="small muted">' + esc(t('storage_src')) + '</p>' +
      row('moist', [t('lv_0') + ' ≤', t('lv_1') + ' ≤', t('lv_2') + ' ≤', t('lv_3') + ' ≤']) + '<p class="small muted">' + esc(t('stc_moist_note')) + '</p>' +
      row('temp', [t('lv_0') + ' ≤', t('lv_1') + ' ≤', t('lv_2') + ' ≤', t('lv_4') + ' ≤']) + '<p class="small muted">' + esc(t('stc_temp_note')) + '</p>' +
      row('dt', [t('lv_2') + ' ≥', t('lv_4') + ' ≥']) +
      '<div class="grid2"><label>' + esc(t('stc_shifts')) + '<input name="st_shifts" value="' + esc(st.shifts.join(', ')) + '" disabled></label><label>' + esc(t('stc_weekly')) + '<input name="st_weeklyDays" inputmode="numeric" value="' + esc(st.weeklyDays) + '"></label></div>' +
      '<div class="grid2"><label>' + esc(t('stc_amber')) + '<input name="st_amberRounds" inputmode="numeric" value="' + esc(st.amberRounds) + '"></label><label>' + esc(t('stc_clear')) + '<input name="st_clearShifts" inputmode="numeric" value="' + esc(st.clearShifts) + '"></label></div></div>';
    // Zhax 15-12-2026: gravar as alterações aos silos (conteúdo, capacidade) pede o PIN outra vez
    h += '<label>' + esc(t('pin')) + ' *<input name="protpin" type="password" maxlength="4" autocomplete="off"></label>';
    h += '<div class="grid2"><button type="button" class="btn" data-action="lock">' + esc(t('lock')) + '</button><button class="btn primary" type="submit">' + esc(t('save_protected')) + '</button></div>';
    return h;
  }
  // Lê o editor protegido para uma cópia; devolve {s, errors} / read protected editor
  function readProt(form) {
    const v = Object.fromEntries(new FormData(form).entries());
    const s = clone(S.settings), errors = [];
    const oldSilos = S.settings.silos;
    s.silos = oldSilos.map(function (x, i) {
      const hist = siloHasHistory(x.id) && !x._new;
      const st = L.siloContents(x.id, S.events);
      const locked = st.kg > 0 || st.lots.length > 0;
      const idv = hist ? x.id : (v['silo_id_' + i] || '').trim();
      const capCode = L.binCapKg({ id: idv });
      return { id: idv, cap: capCode === null ? '' : String(capCode),
        cereal: locked ? x.cereal : (v['silo_cer_' + i] || ''), colour: locked ? x.colour : (v['silo_col_' + i] || ''), grade: v['silo_grade_' + i] || '', points: '3', _new: x._new };
    });
    const ids = {};
    s.silos.forEach(function (x) {
      if (!x.id) errors.push(t('err_silo_id'));
      else if (ids[x.id]) errors.push(t('err_silo_dup') + ' ' + x.id); ids[x.id] = true;
      const cap = L.num(x.cap, 'kg');
      if (cap !== null && (isNaN(cap) || cap <= 0)) errors.push(x.id + ': ' + t('silo_cap'));
      if (x.cereal === 'Milho' && x.grade && !x.colour) errors.push(x.id + ': ' + t('err_colour'));
      if (x.cereal !== 'Milho') x.colour = '';
      if (!/^\d{1,2}$/.test(x.points) || +x.points < 1 || +x.points > 50) errors.push(x.id + ': ' + t('err_points'));
      const kg = L.siloContents(x.id, S.events).kg;
      if (cap !== null && !isNaN(cap) && kg > cap) errors.push(x.id + ': ' + t('err_cap_below_stock') + ' ' + fmtKg(kg));
    });
    CEREALS.forEach(function (c) {
      L.PARAMS.forEach(function (p) {
        const arr = [0, 1, 2].map(function (j) { return (v['g_' + c + '_' + p[0] + '_' + j] || '').trim(); });
        const filled = arr.filter(Boolean).length;
        const n = arr.map(function (x) { return L.num(x); });
        if (n.some(function (x) { return x !== null && isNaN(x); })) errors.push(cerName(c) + ' · ' + t(PLABEL[p[0]]) + ': ' + t('err_number'));
        else if (filled && filled < 3) errors.push(cerName(c) + ' · ' + t(PLABEL[p[0]]) + ': ' + t('err_three'));
        else if (filled === 3 && (p[1] === 'max' ? !(n[0] <= n[1] && n[1] <= n[2]) : !(n[0] >= n[1] && n[1] >= n[2]))) errors.push(cerName(c) + ' · ' + t(PLABEL[p[0]]) + ': ' + t(p[1] === 'max' ? 'err_order_up' : 'err_order_down'));
        s.grading[c][p[0]] = arr;
      });
      s.grading[c].humLow = (v['g_' + c + '_humLow'] || '').trim();
      if (L.bad(s.grading[c].humLow)) errors.push(cerName(c) + ' · ' + t('hum_low') + ': ' + t('err_number'));
      L.MYCO.forEach(function (k) {
        s.myco[c][k] = (v['m_' + c + '_' + k] || '').trim();
        s.myco[c][k + 'Required'] = !!v['mr_' + c + '_' + k];
        if (L.bad(s.myco[c][k])) errors.push(cerName(c) + ' · ' + t(k) + ': ' + t('err_number'));
        if (s.myco[c][k + 'Required'] && !s.myco[c][k]) errors.push(cerName(c) + ' · ' + t(k) + ': ' + t('err_required_no_limit'));
      });
    });
    [['moist', 4, 'up'], ['temp', 4, 'up'], ['dt', 2, 'up']].forEach(function (q) {
      const arr = []; for (let j = 0; j < q[1]; j++) arr.push((v['st_' + q[0] + '_' + j] || '').trim());
      const n = arr.map(function (x) { return L.num(x); });
      if (n.some(function (x) { return x === null || isNaN(x); })) errors.push(t('stc_' + q[0]) + ': ' + t('err_number'));
      else if (n.some(function (x, j) { return j > 0 && x <= n[j - 1]; })) errors.push(t('stc_' + q[0]) + ': ' + t('err_ascending'));
      s.st[q[0]] = arr;
    });
    s.st.shifts = ['07:00', '19:00'];   // turnos fixos (ver logic.js SHIFT_STARTS); o campo é só de leitura
    ['weeklyDays', 'amberRounds', 'clearShifts'].forEach(function (k) { s.st[k] = (v['st_' + k] || '').trim(); if (!/^\d{1,3}$/.test(s.st[k]) || +s.st[k] < 1) errors.push(t('stc_' + ({ weeklyDays: 'weekly', amberRounds: 'amber', clearShifts: 'clear' })[k]) + ': ' + t('err_number')); });
    return { s: s, errors: errors };
  }
  function keepProtDraft() { const f = $('#protform'); if (f && S.unlocked) { const r = readProt(f); S.settings.silos = r.s.silos; S.settings.grading = r.s.grading; S.settings.myco = r.s.myco; S.settings.st = r.s.st; } }
  function readGeneral(form) {
    const v = Object.fromEntries(new FormData(form).entries());
    const s = S.settings;
    if ('millName' in v) s.millName = v.millName || ''; if ('site' in v) s.site = v.site || '';   // campos já não mostrados: os valores ficam
    if ('operatorId' in v) s.operatorId = (v.operatorId || '').trim() || null; s.testMode = v.testMode === 'on';
    s.suppliers = s.suppliers.map(function (x, i) { return (v['sup_' + i] || '').trim(); }).filter(Boolean);
  }
  // Zhax 18-12-2026: Definições só para o Administrador (enquanto não houver PIN de Administrador, abrem com os quatro de cima)
  function setScope() { return (S.settings.rolePins || {}).admin ? 'admin' : 'settings'; }
  function sessSettings() { return sessionOk() && window.Roles.can(S.session.role, setScope()); }
  function unlockSubmit(form) {
    const pin = form.querySelector('[name=unlockpin]');
    gate(setScope(), pin ? pin.value : '').then(function (w) { if (w) { S.unlocked = true; render(); } });
  }
  function protSubmit(form) {
    if (!S.unlocked) return;
    const r = readProt(form);
    if (r.errors.length) { toast(r.errors[0]); return; }
    const pin = form.querySelector('[name=protpin]');
    gate(setScope(), pin ? pin.value : '').then(function (w) {
      if (!w) return;
      r.s.silos.forEach(function (x) { delete x._new; });
      S.settings = r.s;
      saveSettings().then(function () { S.unlocked = false; render(); toast(t('settings_saved')); });
    });
  }

  // ---------------- eventos / events ----------------
  document.addEventListener('click', function (e) {
    if (sessionOk()) touchSession();   // 10 min sem uso → fim da sessão
    const b = e.target.closest('[data-action]'); if (!b || b.disabled) return;
    const a = b.dataset.action;
    if (a === 'hm-login') { sessionLogin(); return; }
    if (a === 'hm-logout') { sessionLogout(); return; }
    if (a === 'app-update') { appUpdate(); return; }
    if (a === 'tab') { if (S.tab === 'settings' && b.dataset.tab !== 'settings') { S.unlocked = false; S.pinAdmin = false; } S.tab = b.dataset.tab; if (b.dataset.sub) S.sub[S.tab] = b.dataset.sub; S.sheet = null; render(); window.scrollTo(0, 0); }
    if (a === 'sub') { S.sub[b.dataset.tab] = b.dataset.sub; S.sheet = null; render(); window.scrollTo(0, 0); return; }
    if (a === 'new-lot') { S.form = newForm(); S.formAt = 'prod'; render(); window.scrollTo(0, 0); }
    if (a === 'cycle') { S.cycleLot = b.dataset.id; render(); return; }
    if (a === 'cycle-cancel') { S.cycleLot = null; render(); return; }
    if (a === 'cycle-save') {
      const l = S.lots.find(function (x) { return x.id === b.dataset.id; }), pa = ($('#cy_a') || {}).value || '', pb = ($('#cy_b') || {}).value || '';
      if (!l) return;
      const m = cycleMin(pa, pb);
      if (m === null) { toast(t('need_fields')); return; }
      gate('prod', ($('#cy_pin') || {}).value).then(function (w) {
        if (!w) return;
        const upd = Object.assign({}, l, { pitStart: pa, siloEnd: pb, cycleMin: m, history: (l.history || []).concat([{ at: new Date().toISOString(), cycleMin: m, by: w.title }]) });
        return DB.addMany([{ store: 'lots', obj: upd, put: true }]).then(load).then(function () { S.cycleLot = null; render(); toast(t('saved')); });
      }).catch(function () { toast(t('save_failed')); });
      return;
    }
    if (a === 'release') { const l = S.lots.find(function (x) { return x.id === b.dataset.id; }); if (l) { S.form = releaseForm(l); S.formAt = S.tab === 'qc' ? 'qc' : 'prod'; render(); window.scrollTo(0, 0); } }
    if (a === 'cancel-lot') { S.form = null; render(); }
    if (a === 'seg') {
      const form = b.closest('form'), name = b.dataset.name, val = b.dataset.value;
      const hid = form.querySelector('input[type=hidden][name="' + name + '"]'); if (hid) hid.value = val;
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      if (form.id === 'lotform') { S.form[name] = val; if (name === 'colour') S.form.dest = []; updateDyn(); }
      if (form.id === 'sheetform') { S.sheet.v[name] = val; updateSheetDyn(); }
    }
    if (a === 'dest-add') { if (S.form.dest.indexOf(b.dataset.silo) < 0) S.form.dest.push(b.dataset.silo); updateDyn(); }
    if (a === 'dest-rm') { S.form.dest = S.form.dest.filter(function (x) { return x !== b.dataset.silo; }); updateDyn(); }
    if (a === 'discharge') { openSheet('out', { order: b.dataset.silo ? [b.dataset.silo] : [] }); }
    if (a === 'ar-restore') { arcOf().restore().then(function () { toast(t('ar_done')); setTimeout(function () { location.reload(); }, 1200); }).catch(function (e) { toast(tf('ar_fail', { e: e.message })); }); return; }
    if (a === 'ar-stay') { if (confirm(t('ar_stay_sure'))) arcOf().stay().then(function () { render(); window.RecSync.schedule(); }); return; }
    if (a === 'ar-decline') { if (confirm(t('ar_sure'))) arcOf().decline().then(function () { render(); window.RecSync.schedule(); }); return; }
    if (a === 'dx-link') { dxNext().catch(function (e) { toast(e.message); }); return; }
    if (a === 'dx-unlink') { dxLinks().forEach(function (x) { x.signOut(); }); S.feed = null; S.recon = null; render(); toast(t('dx_feed_off_toast')); return; }
    if (a === 'rec-now') {
      if (!window.RecSync.signedIn()) { toast(t('dx_rec_not')); return; }
      window.RecSync.sync(true).then(function (r) { render(); if (r) toast(r.failed ? tf('dx_rec_failed', { n: r.failed }) : tf('dx_rec_sent', { n: r.ok })); });
      return;
    }
    if (a === 'recon-refresh') { refreshRecon(); return; }
    if (a === 'warn-clear') { clearWarnings(); return; }
    if (a === 'rpin-save') { rolePinSave(); return; }
    if (a === 'pin-admin-open') { pinAdminOpen(); return; }
    if (a === 'pin-admin-close') { S.pinAdmin = false; render(); return; }
    if (a === 'rep-xlsx') { reportXlsx(); return; }
    if (a === 'sec-xlsx') { secXlsx(b.dataset.k); return; }
    if (a === 'reccat') { S.recCat = b.dataset.cat || ''; render(); return; }
    if (a === 'out-add') { // alterna: seleciona / desseleciona (ordem de descarga = ordem de seleção)
      const id = b.dataset.silo;
      S.sheet.order = S.sheet.order.indexOf(id) >= 0 ? S.sheet.order.filter(function (x) { return x !== id; }) : S.sheet.order.concat([id]);
      updateSheetDyn();
    }
    if (a === 'silo-opening') openSheet('opening', { silo: b.dataset.silo });
    if (a === 'out-fill') { outFill(); return; }
    if (a === 'out-rm') { S.sheet.order = S.sheet.order.filter(function (x) { return x !== b.dataset.silo; }); updateSheetDyn(); }
    if (a === 'silo-transfer') openSheet('transfer', { silo: b.dataset.silo });
    if (a === 'silo-empty') openSheet('empty', { silo: b.dataset.silo });
    if (a === 'corr-stock') openSheet('adjust', { silo: b.dataset.silo });
    if (a === 'corr-status') openSheet('override', { silo: b.dataset.silo });
    if (a === 'mon-weekly') openSheet('weekly', { silo: b.dataset.silo });
    if (a === 'mon-treat') openSheet('treat', { silo: b.dataset.silo });
    if (a === 'mon-disp') openSheet('disp', { silo: b.dataset.silo });
    if (a === 'mon-event') openSheet('event', { id: b.dataset.id });
    if (a === 'close-sheet') { S.sheet = null; renderSheet(); }
    if (a === 'export-xlsx') exportXlsx();
    if (a === 'backup') backup(false).then(render);
    if (a === 'lock') { S.unlocked = false; S.pinAdmin = false; load().then(render); }
    if (a === 'add-silo') { keepProtDraft(); S.settings.silos.push({ id: 'S' + String(S.settings.silos.length + 1).padStart(2, '0'), cap: '', cereal: '', colour: '', grade: '', points: '1', _new: true }); render(); }
    if (a === 'rm-silo') { keepProtDraft(); const x = S.settings.silos[+b.dataset.i]; if (x && !(siloHasHistory(x.id) && !x._new)) S.settings.silos.splice(+b.dataset.i, 1); render(); }
    if (a === 'add-sup') { readGeneral($('#generalform')); S.settings.suppliers.push(' '); render(); }
    if (a === 'rm-sup') { readGeneral($('#generalform')); S.settings.suppliers.splice(+b.dataset.i, 1); render(); }
  });
  const DYN_FIELDS = ['kg', 'hum', 'fat', 'fm', 'brk', 'dis', 'sw', 'afla', 'don', 'fum', 'qcGrade'];
  document.addEventListener('input', function (e) {
    const el = e.target;
    if (el.id === 'q') { S.q = el.value; $('#lotlist').innerHTML = lotListHtml(L.today()); return; }
    if (S.form && el.form && el.form.id === 'lotform' && el.name) {
      S.form[el.name] = el.value;
      if (DYN_FIELDS.indexOf(el.name) >= 0) { updateDyn(); el.toggleAttribute('aria-invalid', L.bad(el.value, el.name === 'kg' ? 'kg' : undefined)); }
    }
    if (S.sheet && el.form && el.form.id === 'sheetform' && el.name) {
      S.sheet.v[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      if (/^(kg|toSilo|moist|insects|odour|p_\d+|f_\d+)$/.test(el.name)) updateSheetDyn();
    }
  });
  document.addEventListener('change', function (e) {
    const el = e.target;
    if (S.form && el.form && el.form.id === 'lotform' && el.name) {
      S.form[el.name] = el.value;
      if (el.name === 'siloPick') { S.form.dest = el.value ? [el.value] : []; updateDyn(); }
      else if (el.name === 'cereal') { S.form.dest = []; S.form.colour = ''; render(); }
      else if (el.name === 'date') render();
      else if (el.name === 'qcGrade') { S.form.dest = []; updateDyn(); }
    }
    if (S.sheet && el.form && el.form.id === 'sheetform' && el.name) S.sheet.v[el.name] = el.type === 'checkbox' ? el.checked : el.value; // sem redesenhar: o 'input' já tratou (evita perder o foco)
    if (S.sheet && S.sheet.kind === 'out' && el.form && el.form.id === 'sheetform' && el.name === 'line') {   // 0.18.0: SG01 sem bin
      const nb = NO_BIN_LINES.indexOf(el.value) >= 0, box = document.getElementById('outbin');
      if (box) box.hidden = nb;
      if (nb) { S.sheet.v.bin = ''; const b = el.form.querySelector('[name="bin"]'); if (b) b.value = ''; }
    }
    if (el.id === 'recday' && el.value) { S.recDay = el.value; render(); return; }   // 0.14.0: dia dos Registos
    if (el.id === 'repday' && el.value) { S.repDay = el.value; render(); return; }   // 0.15.0: Relatório
    if (el.id === 'repwin') { S.repWin = el.value; render(); return; }
    if (el.id === 'restore') restore(el.files[0], el);
    if (el.name === 'lang' && el.form && el.form.id === 'langform') {
      S.settings.lang = el.value === 'en' ? 'en' : 'pt'; I18n.set(S.settings.lang);
      saveSettings().then(function () { render(); toast(t('settings_saved')); });
    }
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    const id = e.target.id;
    if (id === 'lotform') saveLot();
    if (id === 'sheetform') submitSheet();
    if (id === 'generalform' && S.unlocked) { readGeneral(e.target); saveSettings().then(function () { render(); toast(t('settings_saved')); }); }
    if (id === 'unlockform') unlockSubmit(e.target);
    if (id === 'protform') protSubmit(e.target);
  });

  // ---------------- sensores de temperatura dos silos (v0.8.0) ----------------
  // silo-temps.json escrito pelo pipeline FMIP em /Apps/Mill-CD/ a partir dos relatórios RTF do sistema de monitorização
  // (Dropbox /Temperature Readings/). Lido com a sessão de leitura (a mesma do bins-status). Cada relatório novo cria, em
  // cada silo com stock e com sensores no grão, um registo SENSOR que conta como leitura SOP-OPS-002 (Zhax, 28-10-2026):
  // Âmbar+ abre evento, Vermelho retém o silo até disposição do CQ ou correcção de estado (supervisor de CQ / Director de Produção).
  const X = window.SiloSensors;
  const TEMPS_KEY = 'grain-mgt.siloTemps.v1';
  function readTemps() { try { const T = JSON.parse(localStorage.getItem(TEMPS_KEY) || 'null'); return X.valid(T) ? T : null; } catch (e) { return null; } }
  S.temps = readTemps();
  S.ackForm = null;
  const sensorReport = function () { return S.temps ? X.report(S.temps) : null; };
  function sensorAcks() {
    const set = new Set();
    window.Maint.effective(MU.entries()).forEach(function (r) { if (r.kind === 'sensorAck' && r.key) set.add(r.key); });
    return set;
  }
  // Avarias e suspeitas dos sensores + diferenças entre os sensores e o stock da app
  function sensorWarnings() {
    const rep = sensorReport(); if (!rep) return [];
    const acks = sensorAcks();
    const w = X.warnings(rep, acks);
    Object.keys(rep.silos).forEach(function (sid) {
      if (!siloById(sid)) return;
      const kg = L.siloContents(sid, S.events).kg, cov = rep.silos[sid].coverage;
      const f = kg > 0 && !cov ? 'no_grain' : (kg <= 0 && cov ? 'grain_empty' : null);
      if (f) { const key = sid + '|' + f; w.push({ type: f, silo: sid, key: key, ack: acks.has(key), suspect: true }); }
    });
    return w;
  }
  function sensorText(f) {
    const at = f.c ? (t('sn_cable') + ' ' + f.c + (f.s ? ' · ' + t('sn_sensor') + ' ' + f.s : '')) : '';
    if (f.type === 'cable') return f.silo + ' ' + at + ': ' + t('sn_f_cable');
    if (f.type === 'error') return f.silo + ' ' + at + ': ' + t('sn_f_error');
    if (f.type === 'range') return f.silo + ' ' + at + ': ' + t('sn_f_range') + (f.t !== null && f.t !== undefined ? ' (' + fmt1(f.t) + ' °C)' : '');
    if (f.type === 'jump') return f.silo + ' ' + at + ': ' + t('sn_f_jump') + ' (' + fmt1(f.prev) + ' → ' + fmt1(f.t) + ' °C)';
    if (f.type === 'stuck') return f.silo + ' ' + at + ': ' + t('sn_f_stuck') + ' (' + fmt1(f.t) + ' °C, ' + f.n + ' ' + t('sn_reports') + ')';
    return f.silo + ': ' + t('sn_f_' + f.type);
  }
  // Zhax 18-12-2026: botão «Actualizar» no topo — envia os registos deste telemóvel, traz os dados mais recentes da Dropbox
  // (plano, temperaturas dos silos, estado das bins) e carrega a versão nova da app se houver
  let updating = false;
  function appUpdate() {
    if (updating) return; updating = true; toast(t('upd_running'));
    const res = [], step = function (k, p) { return Promise.resolve(p).then(function (r) { res.push((r === false ? '– ' : '✓ ') + t(k)); }, function () { res.push('✗ ' + t(k)); }); };
    const R = window.RecSync, F = window.FeedSync;
    let newer = null;
    (R && R.signedIn && R.signedIn() ? step('upd_send', R.sync(false)) : Promise.resolve(res.push('✗ ' + t('upd_off'))))
      .then(function () { return step('upd_plan', SU.refreshPlan ? SU.refreshPlan() : false); })
      .then(function () { return step('upd_temps', refreshTemps(false)); })
      .then(function () { return step('upd_bins', F && F.signedIn && F.signedIn() ? F.fetchStatus().then(function (st) { S.feed = { status: st, at: Date.now() }; }) : false); })
      .then(function () {
        const sw = navigator.serviceWorker ? navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).catch(function () {}) : Promise.resolve();
        return sw.then(function () { return fetch('sw.js?u=' + Date.now(), { cache: 'no-store' }); }).then(function (r) { return r.text(); })
          .then(function (txt) { const m = /moagem-v([\d.]+)/.exec(txt); if (m && m[1] !== L.APP_VERSION) newer = m[1]; }).catch(function () {});
      })
      .then(function () {
        updating = false;
        if (newer) { toast(t('upd_new').replace('{v}', newer)); setTimeout(function () { location.reload(); }, 1500); return; }
        return load().then(MU.reload).then(FU.reload).then(SU.reload).then(PS.reload).then(function () { return DR ? DR.reload() : null; }).then(function () { render(); toast(res.join(' · ') + ' · v' + L.APP_VERSION); });
      });
  }
  function refreshTemps(manual) {
    const F = window.FeedSync, cfg = window.FeedConfig || {};
    if (!F || !cfg.siloTempsPath || !F.signedIn()) { if (manual) toast(t('sn_signin')); return Promise.resolve(false); }
    return F.fetchJson(cfg.siloTempsPath).then(function (T) {
      if (!X.valid(T)) throw new Error('INVALID');
      S.temps = T;
      try { localStorage.setItem(TEMPS_KEY, JSON.stringify(T)); } catch (e) { /* sem espaço: só em memória */ }
      return importSensors();
    }).then(function (n) { if (manual) toast(t('sn_updated') + (n ? ' · ' + n + ' ' + t('sn_records') : '')); render(); return true; })
      .catch(function (e) { if (manual) toast(t('sn_fail') + ' (' + e.message + ')'); return false; });
  }
  // Relatórios ainda não importados: na primeira vez só o mais recente; depois, todos os mais recentes que o último importado.
  function importSensors() {
    const T = S.temps; if (!T || !T.reports.length) return Promise.resolve(0);
    const have = S.mon.filter(function (r) { return r.kind === 'SENSOR' && r.reportId; }).map(function (r) { return r.reportId; }).sort();
    const last = have[have.length - 1] || null;
    const todo = last ? T.reports.filter(function (r) { return r.id > last; }) : T.reports.slice(-1);
    const items = [], touched = [];
    todo.forEach(function (r) {
      const i = T.reports.indexOf(r), prev = T.reports[i - 1] || null;
      Object.keys(r.silos).forEach(function (sid) {
        if (!siloById(sid) || !(L.siloContents(sid, S.events).kg > 0)) return;
        const e = X.evalSilo(r.silos[sid], prev ? prev.silos[sid] : null);
        if (!e.coverage) return;
        items.push({ store: 'monitor', obj: { kind: 'SENSOR', silo: sid, date: r.date, time: r.time, reportId: r.id, points: X.sopPoints(r.silos[sid]),
          maxT: e.maxT, avgT: e.avgT, by: t('sn_by'), notes: '', createdAt: new Date().toISOString() } });
        if (touched.indexOf(sid) < 0) touched.push(sid);
      });
    });
    if (!items.length) return Promise.resolve(0);
    return DB.addMany(items).then(load).then(function () {
      return touched.reduce(function (p, sid) { return p.then(function () { return syncEvent(sid); }); }, Promise.resolve());
    }).then(load).then(function () { return items.length; });
  }
  // Escala vertical da temperatura do silo (topo → base), cores das faixas SOP-OPS-002 (Tabela 5.1)
  function tempScale(sid) {
    const rep = sensorReport(); if (!rep || !rep.silos[sid]) return '';
    const e = rep.silos[sid], th = L.storeTh(S.settings.st).t;
    const cells = e.levels.map(function (lv) {
      const cls = lv.avg === null ? (lv.air ? 'tsc-air' : 'tsc-none') : (th ? 'lv' + L.bandTemp(lv.avg, th) : 'tsc-none');
      return '<div class="tsc-cell ' + cls + '" title="' + esc(t('sn_sensor') + ' ' + lv.level + ': ' + (lv.avg === null ? (lv.air ? t('sn_air') : '—') : fmt1(lv.avg) + ' °C')) + '"></div>';
    }).join('');
    const txt = e.coverage ? '<div class="strong">Ø ' + fmt1(e.avgT) + ' °C</div><div class="small muted">' + esc(t('sn_max')) + ' ' + fmt1(e.maxT) + ' °C</div>'
      : '<div class="small muted">' + esc(t('sn_no_grain')) + '</div>';
    return '<div class="tsc" aria-label="' + esc(t('sn_scale')) + '"><div class="tsc-col"><span class="tsc-lb">' + esc(t('pt_top')) + '</span>' + cells + '<span class="tsc-lb">' + esc(t('pt_base')) + '</span></div><div class="tsc-txt">' + txt +
      '<div class="small muted">' + esc(rep.date.slice(8, 10) + '/' + rep.date.slice(5, 7) + ' ' + rep.time) + '</div></div></div>';
  }
  function tempLegend() {
    const th = L.storeTh(S.settings.st).t; if (!th || !sensorReport()) return '';
    const b = [['lv0', '≤ ' + fmt1(th[0])], ['lv1', '≤ ' + fmt1(th[1])], ['lv2', '≤ ' + fmt1(th[2])], ['lv4', '≤ ' + fmt1(th[3])], ['lv5', '> ' + fmt1(th[3])], ['tsc-air', t('sn_air')]];
    return '<div class="tsc-leg small">' + esc(t('sn_legend')) + ': ' + b.map(function (x) { return '<span><i class="' + x[0] + '"></i>' + esc(x[1]) + (x[0] === 'tsc-air' ? '' : ' °C') + '</span>'; }).join('') + '</div>';
  }
  // Separador Manutenção → Sensores
  function sensorsView() {
    const rep = sensorReport(), th = L.storeTh(S.settings.st).t;
    let h = '<section class="card stack"><h3>' + esc(t('sn_title')) + '</h3>';
    if (!rep) return h + '<p class="muted">' + esc(t('sn_none')) + '</p><button class="btn" data-action="temps-refresh">' + esc(t('sn_refresh')) + '</button></section>';
    h += '<p class="small">' + esc(t('sn_report')) + ' <b>' + esc(rep.date + ' ' + rep.time) + '</b>' + (rep.ambient !== null ? ' · ' + esc(t('sn_ambient')) + ' ' + fmt1(rep.ambient) + ' °C' : '') + ' · ' + S.temps.reports.length + ' ' + esc(t('sn_reports')) + '</p>' +
      '<p class="small muted">' + esc(t('sn_rules')) + '</p><button class="btn small" data-action="temps-refresh">' + esc(t('sn_refresh')) + '</button></section>';
    const ws = sensorWarnings();
    const item = function (f) {
      const form = S.ackForm && S.ackForm.key === f.key;
      return '<div class="card small ' + (f.ack ? 'muted' : '') + '"><div class="row"><span class="grow">' + (f.suspect ? '⚠ ' : '✖ ') + esc(sensorText(f)) + '</span>' +
        (f.ack ? '<span class="badge b-none">' + esc(t('sn_acked')) + '</span>' : (form ? '' : '<button type="button" class="btn small" data-action="temps-ack" data-key="' + esc(f.key) + '" data-silo="' + esc(f.silo) + '">' + esc(t('sn_ack')) + '</button>')) + '</div>' +
        (form ? '<div class="stack"><label>' + esc(t('corr_reason')) + ' *<input id="ack_reason" value="' + esc(S.ackForm.reason) + '"></label><label>' + esc(t('pin')) + ' *<input id="ack_pin" type="password" maxlength="4" autocomplete="off"></label>' +
          '<div class="grid2"><button type="button" class="btn" data-action="temps-ack-cancel">' + esc(t('cancel')) + '</button><button type="button" class="btn primary" data-action="temps-ack-save">' + esc(t('save')) + '</button></div></div>' : '') + '</div>';
    };
    const open = ws.filter(function (f) { return !f.ack; }), acked = ws.filter(function (f) { return f.ack; });
    h += '<h2>' + esc(t('sn_faults')) + ' (' + open.length + ')</h2>' + (open.length ? open.map(item).join('') : '<p class="muted">' + esc(t('sn_no_faults')) + '</p>');
    if (acked.length) h += '<details><summary class="small muted">' + esc(t('sn_acked')) + ' (' + acked.length + ')</summary>' + acked.map(item).join('') + '</details>';
    h += '<h2>' + esc(t('sn_silos')) + '</h2>' + tempLegend();
    Object.keys(rep.silos).sort().forEach(function (sid) {
      const e = rep.silos[sid], band = th && e.maxT !== null ? L.bandTemp(e.maxT, th) : null;
      const grid = rep && S.temps.reports[S.temps.reports.length - 1].silos[sid];
      h += '<details class="card"><summary class="row"><b class="grow">' + esc(sid) + '</b>' + (band !== null ? '<span class="badge lv' + band + '">' + esc(t('lv_' + band)) + '</span>' : '<span class="badge b-none">' + esc(t('sn_no_grain')) + '</span>') +
        '<span class="small">' + (e.coverage ? 'Ø ' + fmt1(e.avgT) + ' · ' + esc(t('sn_max')) + ' ' + fmt1(e.maxT) + ' °C' : '') + (e.faults.length + e.cableFaults.length ? ' · ✖' + (e.faults.length + e.cableFaults.length) : '') + (e.suspects.length ? ' · ⚠' + e.suspects.length : '') + '</span></summary>' +
        '<div class="tablewrap"><table class="tsc-grid"><tr><th></th>' + [1, 2, 3, 4, 5, 6, 7].map(function (s) { return '<th>' + s + '</th>'; }).join('') + '</tr>' +
        grid.map(function (sens, ci) {
          return '<tr><th>' + esc(t('sn_cable')) + ' ' + (ci + 1) + '</th>' + [0, 1, 2, 3, 4, 5, 6].map(function (si) {
            const x = sens[si]; if (!x) return '<td></td>';
            if (x.z === 'e') return '<td class="tsc-err">✖</td>';
            const g = x.z === 'g' || x.z === 'a';
            return '<td class="' + (g && th ? 'lv' + L.bandTemp(x.t, th) : 'tsc-air') + '">' + fmt1(x.t) + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</table></div><p class="small muted">' + esc(t('sn_grid_note')) + '</p></details>';
    });
    return h;
  }
  function ackSave() {
    const f = S.ackForm; if (!f) return;
    const reason = ($('#ack_reason') || {}).value || '';
    if (!reason.trim()) { toast(t('need_reason')); return; }
    gate('qc', ($('#ack_pin') || {}).value).then(function (w) {
      if (!w) return;
      S.ackForm = null;
      MU.add({ kind: 'sensorAck', key: f.key, silo: f.silo, reason: reason.trim(), by: w.title, role: w.role });
    });
  }
  document.addEventListener('click', function (ev) {
    const b = ev.target.closest('[data-action^="temps-"]'); if (!b) return;
    const a = b.dataset.action;
    if (a === 'temps-refresh') refreshTemps(true);
    if (a === 'temps-ack') { S.ackForm = { key: b.dataset.key, silo: b.dataset.silo, reason: '' }; render(); }
    if (a === 'temps-ack-cancel') { S.ackForm = null; render(); }
    if (a === 'temps-ack-save') ackSave();
  });

  // ---------------- manutenção / maintenance (js/maint-ui.js, igual na Prodn-Mgt) ----------------
  // Mesma lista de códigos FMO que a Prodn-Mgt (js/maint-codes.js). Sem rolos (só na Prodn-Mgt).
  // Zhax 16-12-2026: área da avaria / paragem na secção de silos (antes Recepção, Silos, Linha C, Linha D; os registos antigos mostram o código)
  const MAINT_AREAS = [['INTAKE', 'Recepção', 'Intake'], ['CLEANING', 'Limpeza', 'Cleaning'], ['STORAGE', 'Armazenagem', 'Storage'], ['TRANSFER', 'Transferência', 'Transfer']];
  const maintLines = function () { return MAINT_AREAS.map(function (a) { return { id: a[0], name: I18n.lang === 'en' ? a[2] : a[1] }; }); };
  const MU = window.MaintUI({ lang: function () { return I18n.lang; }, esc: esc, toast: toast, render: render,
    load: function () { return DB.all('maint'); }, add: function (rec) { return DB.add('maint', rec); },
    pmTasks: function () { return (window.PmList && window.PmList.TASKS) || []; },   // lista de preventiva da secção de silos (Silos Section - Prevention.xlsx)
    codes: function () { return window.MaintCodes.CODES; }, codesSource: function () { return window.MaintCodes.SOURCE; }, lines: maintLines, passages: function () { return []; }, rolls: false,
    shiftNow: shiftNowS,   // Zhax 18-12-2026: turno aberto (login sem logout) manda
    crewOf: function (day, period) { return L.crewOf(day, period === 'N' ? '20:00' : '08:00'); },
    operator: function () { return (S.settings && S.settings.operator) || ''; },
    setOperator: function (n) { if (S.settings && S.settings.operator !== n) { S.settings.operator = n; saveSettings(); } },
    // v0.21.0 (Zhax, 27-11-2026): o módulo da Moagem de Milho v2.27.0 — só PIN (chefes de turno da manutenção A–D e os quatro de cima)
    who: function (pin) { return sessWho(pin, 'maint'); },
    checkPin: function (pin) { return RP.who(pin, 'maint').then(function (w) { return w.err ? { ok: false, msg: w.err } : { ok: true }; }); },
    pinMsg: function (r) { return (r && r.msg) || t('pin'); } });

  // ---------------- conformidade FSSC 22000 (js/fssc-ui.js, igual na Prodn-Mgt) ----------------
  // Área: recepção e silos; pontuação separada da Prodn-Mgt (Zhax, 28-10-2026). PIN de supervisor desta app.
  const FU = window.FsscUI({ lang: function () { return I18n.lang; }, esc: esc, toast: toast, render: render, area: 'grain',
    load: function () { return DB.all('fssc'); }, add: function (rec) { return DB.add('fssc', rec); },
    operator: function () { return (S.settings && S.settings.operator) || ''; },
    // v0.21.0: só PIN (FSSC 1 e 2 e os quatro de cima); formação ligada, como na Moagem de Milho
    pin: function (pin) { return RP.who(pin, 'fssc').then(function (w) { return { ok: !w.err, msg: w.err || '' }; }); },
    // 22-12-2026: com `roles` (ex.: corrigir uma reclamação — Chief Miller e acima) só essas funções gravam
    who: function (pin, roles) { return sessWho(pin, 'fssc').then(function (w) { return w.err || !roles || roles.indexOf(w.role) >= 0 ? w : { err: window.Roles.tx(I18n.lang, 'noRight', { r: window.Roles.title(w.role, I18n.lang) }) }; }); }, training: true, roleTitles: function () { return window.Roles.ALL.map(function (k) { return window.Roles.title(k, I18n.lang); }); },
    // Reclamações (Zhax, 28-10-2026): cliente interno — FMO (moagem) ou FRA (fábrica de rações) — ou externo (outras moagens)
    complaints: true,
    customers: [{ id: 'FMO', label: 'FMO — Moagem' }, { id: 'FRA', label: 'FRA — Fábrica de rações' }],
    products: function () { const out = []; CEREALS.forEach(function (c) { if (c === 'Milho') COLOURS.forEach(function (k) { out.push(c + ' ' + k); }); else out.push(c); }); return out; },
    lots: function () { return S.lots.map(function (l) { return l.code || l.id; }).filter(Boolean); } });

  // ---------------- turno: login e logout da secção de silos (js/shift-ui.js, 0.12.0) ----------------
  const SU = window.ShiftUI({ S: S, L: L, DB: DB, esc: esc, fmtKg: function (n) { return fmtNum(n, 0); }, toast: toast, render: render, saveSettings: saveSettings, siloSt: siloSt,
    lang: function () { return I18n.lang; }, t: t, unlocked: function () { return !!S.unlocked; }, who: function (pin) { return gate('prod', pin); },
    pmDue: function () { const w = MU.warnings().find(function (x) { return x.type === 'pm_tasks_overdue'; }); return w ? w.n : 0; },
    maintOpen: function (day, win) { const g = window.Maint.secLog(MU.entries(), 'shift', day, win); return !!(g.login && !g.logout); },   /* Zhax 23-12-2026: fecho do turno */
    fsscOpen: function (day) { const g = window.Fssc.oaDay(FU.entries(), day); return !!(g.login && !g.logout); } });
  window.__shiftUI = SU;
  // Produção → Paragens (v0.21.0): registadas pelo chefe de turno; mesmo registo 'stop' que a Manutenção mostra em Avarias
  const PS = window.__prodStops = window.ProdStops({ lang: function () { return I18n.lang; }, esc: esc, toast: toast, render: render, DB: DB, L: L,
    who: function (pin) { return gate('prod', pin); }, codes: function () { return window.MaintCodes.CODES; }, codesSource: function () { return window.MaintCodes.SOURCE; },
    shiftNow: shiftNowS,   // Zhax 18-12-2026: turno aberto (login sem logout) manda
    crewOf: function (day, period) { return L.crewOf(day, period === 'N' ? '20:00' : '08:00'); }, lines: maintLines });
  /* Zhax 23-12-2026: Secador — milho húmido do secador para os silos */
  const DR = window.Drier ? window.Drier({ lang: function () { return I18n.lang; }, esc: esc, toast: toast, render: render, DB: DB, L: L,
    who: function (pin) { return gate('prod', pin); }, silos: function () { return S.settings.silos; }, lots: function () { return S.lots; } }) : null;
  window.__tempTrend = window.TempTrend ? window.TempTrend({ esc: esc, lang: function () { return I18n.lang; }, render: render, temps: function () { return S.temps; } }) : null;

  // ---------------- arranque / start ----------------
  // O retorno do Dropbox pode ser da sessão de envio (RecSync) ou da de leitura (FeedSync): cada uma só trata o seu.
  // Zhax 14-12-2026: o que se escreve fica até «Cancelar» ou gravar com sucesso (js/drafts.js)
  if (window.Drafts) { window.Drafts.init({ roots: ['#main', '#sheet'], view: function () { return S.tab; }, render: render, cancelText: function () { return t('cancel'); }, skip: RO_ALLOW + ',select[name="lang"]' });
    DB.onWrite(function () { window.Drafts.written(); }); }
  load().then(MU.reload).then(FU.reload).then(SU.reload).then(PS.reload).then(function () { return DR ? DR.reload() : null; }).then(function () {
    render(); DB.persist();
    DB.onWrite(function () { Promise.all([SU.reload(), PS.reload(), MU.reload(), DR ? DR.reload() : null]).then(function () { if (S.tab === 'prod' || S.tab === 'maint') render(); }); });
    SU.refreshPlan().then(function () { if (S.tab === 'prod') render(); }); setInterval(function () { SU.refreshPlan(); }, 3600000);
    refreshTemps(false); setInterval(function () { refreshTemps(false); }, 3600000);
    const R = window.RecSync;
    if (R) { R.setContext({ siloState: function (id, recs) { const s = siloById(id); return s ? JSON.stringify(siloSt(s, recs)) : ''; }, onCleared: load, deviceId: S.settings.deviceId, site: S.settings.site || '', onDone: function () { if (S.tab === 'home' && !/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) render(); } }); DB.onWrite(R.schedule); if (arcOf()) arcOf().state(); }   // onDone: o aviso de envio sai sozinho
    (R ? R.handleReturn() : Promise.resolve(null)).then(function (r) {
      if (r) { toast(dxMsg(r)); render(); dxAfter(r); return; }
      if (window.FeedSync) return window.FeedSync.handleReturn().then(function (r2) { if (r2) { toast(dxMsg(r2)); render(); dxAfter(r2); } });
    }).then(function () { if (R) R.schedule(); });
  });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
  window.__app = { S: S, importSensors: importSensors, render: render }; // apenas para testes / for tests only
})();
