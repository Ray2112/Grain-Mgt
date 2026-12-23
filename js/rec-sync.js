// Envio dos ficheiros diários de registos para o Dropbox (Grain-Mgt 0.7.0). Usa os módulos puros dropbox-auth.js,
// dropbox-upload.js e day-records.js; a rede e o armazenamento ficam aqui.
// Sessão própria (app de escrita Mill-App-Sync), separada da sessão de leitura do bins-status (feed-sync.js).
// Após cada gravação (com espera), ao abrir/voltar à app e a cada 15 min: envia os dias alterados e fecha o dia
// que terminou (reenvio após as 07:00; vazio se não houver registos). Falhas ficam pendentes e visíveis.
(function (root) {
  'use strict';
  const KEY = 'grain-mgt.recSync', STATE = 'grain-mgt.recState.v1', SENT = 'grain-mgt.recSent.v1', GEN = 'grain-mgt.recSentGen.v1', STATUS = 'grain-mgt.recStatus.v1';
  const SKEW = 60 * 1000;
  const cfg = () => root.RecConfig || {};
  const A = () => root.DropboxAuth, U = () => root.DropboxUpload, R = () => root.DayRecords, L = () => root.Logic;
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('storage', e); } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignorar */ } }
  };
  const redirect = () => location.origin + location.pathname.replace(/index\.html$/i, '');
  const configured = () => !!(cfg().appKey && A() && U() && R() && L());
  const signedIn = () => A().linked(ls.get(KEY, null));
  let ctx = { deviceId: null, site: '' };

  async function signIn() {
    if (!configured()) throw new Error('envio para o Dropbox não configurado');
    const getRandom = b => crypto.getRandomValues(b);
    const verifier = A().randomToken(getRandom), state = A().randomToken(getRandom);
    sessionStorage.setItem(STATE, JSON.stringify({ verifier, state }));
    const challenge = await A().challengeOf(verifier, d => crypto.subtle.digest('SHA-256', d));
    location.href = A().buildAuthorizeUrl({ appKey: cfg().appKey, redirectUri: redirect(), challenge, state });
  }
  // Só trata o retorno se o "state" for o desta sessão (o retorno da app de leitura fica para feed-sync.js).
  async function handleReturn() {
    if (!configured()) return null;
    const p = new URLSearchParams(location.search);
    if (!p.get('code') && !p.get('error')) return null;
    let st = null;
    try { st = JSON.parse(sessionStorage.getItem(STATE) || 'null'); } catch (e) { st = null; }
    if (!st || st.state !== p.get('state')) return null;
    sessionStorage.removeItem(STATE);
    history.replaceState(null, '', location.pathname);
    if (p.get('error')) return { ok: false, code: 'cancelled', msg: 'Dropbox (envio): ligação cancelada.' };
    try {
      const req = A().buildTokenRequest({ appKey: cfg().appKey, code: p.get('code'), verifier: st.verifier, redirectUri: redirect() });
      const r = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body });
      const json = await r.json().catch(() => null);
      if (!r.ok) return { ok: false, code: 'refused', status: r.status, msg: 'Dropbox (envio) recusou o código (' + r.status + ').' };
      ls.set(KEY, A().parseTokenResponse(json, Date.now()));
      schedule();
      return { ok: true, code: 'rec_connected', msg: 'Envio para o Dropbox ligado.' };
    } catch (e) { return { ok: false, code: 'network', msg: 'Dropbox (envio): falha de rede.' }; }
  }
  function signOut() { ls.del(KEY); }
  async function token() {
    const s = ls.get(KEY, null);
    if (!A().linked(s)) return null;
    if (s.accessToken && s.expiresAt - SKEW > Date.now()) return s.accessToken;
    const req = A().buildRefreshRequest({ appKey: cfg().appKey, refreshToken: s.refreshToken });
    const r = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body });
    const json = await r.json().catch(() => null);
    if (!r.ok) {
      if (A().isRefused(r.status, json)) ls.set(KEY, Object.assign({}, s, { refused: true }));
      throw new Error('renovação recusada (' + r.status + ')');
    }
    const next = Object.assign({}, s, A().parseTokenResponse(json, Date.now()));
    if (!next.refreshToken) next.refreshToken = s.refreshToken;
    ls.set(KEY, next);
    return next.accessToken;
  }

  let timer = null, busy = false, again = false, tried = false;   // tried: já houve uma tentativa desde que a app abriu
  function schedule() {
    if (!configured() || !signedIn()) return;
    clearTimeout(timer);
    timer = setTimeout(() => sync(false), cfg().debounceMs || 5000);
  }
  async function sync(manual) {
    if (!configured()) return { ok: 0, failed: 0 };
    if (!signedIn()) return { ok: 0, failed: 0, notSignedIn: true };
    if (busy) { again = true; return null; }
    busy = true;
    const sent = ls.get(SENT, {}), sentGen = ls.get(GEN, {}), prev = ls.get(STATUS, {});
    let ok = 0, failed = 0, lastErr = null, undated = 0;
    try {
      const data = await root.DB.exportAll();
      const tok = await token();
      if (!tok) throw new Error('sem sessão');
      const arch = archive(); if (arch) await arch.state();
      if (arch && await arch.moved()) { busy = false; tried = true; if (ctx.onDone) ctx.onDone(); return { ok: 0, failed: 0, moved: true }; }
      const now = Date.now(), yd = new Date(now - 24 * 3600000);
      const yesterday = L().shiftOf(L().today(yd), L().nowTime(yd)).date;
      const fin = { now, dayEnd: R().dayEnd, sentGen };
      for (const test of [false, true]) {
        const dir = test ? cfg().recordsTestDir : cfg().recordsDir;
        const built = R().buildDayFiles(data, { shiftOf: L().shiftOf, test, now, writerVersion: L().APP_VERSION, masterVersion: L().MASTER_VERSION,
          deviceId: ctx.deviceId, site: ctx.site, ensureDays: test ? [] : [yesterday] });
        if (!test) undated = Object.keys(built.undated).reduce((s, k) => s + built.undated[k], 0);
        for (const day of R().pendingDays(built, dir, sent, fin)) {
          const path = R().dayPath(dir, day), f = built.files[day];
          try {
            const mg = await joinDay(arch, f.file, path, day, sent);
            if (mg.same && fin.dayEnd(day) <= mg.remoteAt) { sent[path] = f.hash; sentGen[path] = mg.remoteAt; continue; }
            const req = U().buildUploadRequest({ accessToken: tok, path, content: JSON.stringify(mg.file), keep: !mg.file.manifest.total });
            const r = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body });
            if (!r.ok && !(!mg.file.manifest.total && U().keptExisting(r.status, await r.text()))) throw new Error('HTTP ' + r.status);
            sent[path] = f.hash; sentGen[path] = Date.parse(f.file.generatedAt); ok++;
          } catch (e) { failed++; lastErr = day + ': ' + (e && e.message || e); }
        }
      }
      if (arch) { try { await arch.run(tok, !failed, manual === true); } catch (e) { failed++; lastErr = 'cópia: ' + (e && e.message || e); } }
      // estado dos silos (só quando muda; o exportedAt não entra na comparação)
      if (cfg().silosStatusPath) {
        const body = silosStatus(data, new Date(now).toISOString());
        const h = hashText(JSON.stringify(Object.assign({}, body, { exportedAt: '' })));
        // telemóvel sem nenhum movimento de silo (novo ou com os dados apagados): não apaga o stock enviado por outro
        if (body.events.length && ls.get(SILOS_SENT, null) !== h) {
          try {
            const req = U().buildUploadRequest({ accessToken: tok, path: cfg().silosStatusPath, content: JSON.stringify(body) });
            const r = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body });
            if (!r.ok) throw new Error('HTTP ' + r.status);
            ls.set(SILOS_SENT, h); ok++;
          } catch (e) { failed++; lastErr = 'silos-status: ' + (e && e.message || e); }
        }
      }
    } catch (e) { failed++; lastErr = String(e && e.message || e); }
    ls.set(SENT, sent); ls.set(GEN, sentGen);
    const t0 = new Date().toISOString();
    ls.set(STATUS, { lastTryAt: t0, lastOkAt: failed ? (prev.lastOkAt || null) : t0, sentNow: ok, failed, lastError: failed ? lastErr : null, undated });
    busy = false; tried = true;
    if (ctx.onDone) { try { ctx.onDone(); } catch (e) { console.warn('recSync', e); } }
    if (again) { again = false; schedule(); }
    return { ok, failed, lastErr };
  }
  function status() { return ls.get(STATUS, {}); }
  // 0.11.0 (Zhax, 13-11-2026): a Grain-Mgt é o único registo das descargas silo → bin. Depois de cada gravação envia o
  // estado dos silos (formato da cópia de segurança: silos, eventos e eventos de armazenagem, sem registos de teste)
  // para /Apps/Mill-App-Sync/silos-status.json; a Prodn-Mgt lê-o (Mill-App-Read) e recebe as descargas automaticamente.
  const SILOS_SENT = 'grain-mgt.silosSent.v1';
  function silosStatus(data, nowIso) {
    const real = x => x && !x.test;
    const all = (data.settings || []).filter(s => s && s.key === 'main'), main = root.Archive ? root.Archive.cleanCopy({ settings: all }).settings : all;   // sem PIN
    return { kind: 'silos-status', schema: 1, writer: 'grain-mgt', writerVersion: L().APP_VERSION, app: 'moagem-app', format: data.format,
      exportedAt: nowIso, settings: main, events: (data.events || []).filter(real), sevents: (data.sevents || []).filter(real) };
  }
  const hashText = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
  // 0.10.0: estado para o aviso no topo — 'off' (sem ligação), 'failed', 'unsent' (dia de ontem por enviar) ou null
  function issue() {
    if (!configured()) return null;
    if (!signedIn()) return { kind: 'off' };
    const st = status();
    if (st.failed) return { kind: 'failed', error: st.lastError || '' };
    if (!tried) return null;   // ao abrir, o envio automático corre primeiro; só avisa se não resolver
    const yd = new Date(Date.now() - 24 * 3600000);
    const day = L().shiftOf(L().today(yd), L().nowTime(yd)).date;
    if (!ls.get(SENT, {})[R().dayPath(cfg().recordsDir, day)]) return { kind: 'unsent', day };
    return null;
  }
  // Zhax 23-12-2026: cópia semanal, protecção e limpeza (js/archive.js). A leitura usa a ligação de leitura (Mill-App-Read).
  const APP_DIR = '/Apps/Mill-App-Sync', MERGED = 'grain-mgt.recMerged.v1';
  let arc = null;
  function archive() {
    if (arc || !root.Archive || !root.DB || !root.DB.clearCopied || !ctx.deviceId) return arc;
    arc = root.Archive.make({ app: 'moagem-app', tag: 'FMO_GrainMgt', stores: R().STORES, stockStores: ['lots', 'events'], settings: 'settings',
      keyOf: s => s === 'events' || s === 'monitor' ? 'seq' : s === 'lots' || s === 'sevents' ? 'id' : 'uid', version: L().APP_VERSION, deviceId: () => ctx.deviceId,
      stateGet: () => root.DB.getSetting('archive', null), stateSet: v => root.DB.setSetting('archive', v), exportAll: root.DB.exportAll, clear: root.DB.clearCopied,
      restore: root.DB.importAll, valid: L().validBackup, today: () => L().shiftOf(L().today(), L().nowTime()).date, dayOf: (s, r) => R().dayOf(r, L().shiftOf),
      siloState: ctx.siloState, onCleared: ctx.onCleared, read: p => readFile(APP_DIR + p) });
    return arc;
  }
  async function readFile(path) { try { return await root.FeedSync.fetchJson(path); } catch (e) { if (e && e.message === 'FILE_MISSING') return null; throw e; } }
  // Primeiro envio de um dia por este telemóvel, ou dia cujas leituras já saíram da app: junta-se ao que está no Dropbox, nunca o substitui
  async function joinDay(arch, file, path, day, sent) {
    const merged = ls.get(MERGED, {});
    if (!file.manifest.total || !root.Archive || !root.FeedSync || (sent[path] && !merged[path] && !(arch && arch.needsMerge(day)))) return { file };
    if (!root.FeedSync.configured() || !root.FeedSync.signedIn()) { if (sent[path] || (arch && arch.needsMerge(day))) throw new Error('falta a ligação de leitura'); return { file }; }
    const remote = await readFile(APP_DIR + path), m = root.Archive.mergeDay(file, remote, R().STORES, (s, r) => r.uid, R().hashOf);
    if (m.extra) { merged[path] = 1; ls.set(MERGED, merged); }
    return { file: m.file, same: !!(remote && remote.manifest && remote.manifest.contentHash === m.file.manifest.contentHash), remoteAt: remote ? Date.parse(remote.generatedAt) : 0 };
  }
  function setContext(c) { ctx = Object.assign({}, ctx, c || {}); }
  if (root.document) {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') schedule(); });
    if (root.addEventListener) root.addEventListener('online', schedule);   // a rede voltou: envia o que ficou pendente
    setInterval(schedule, 15 * 60000);
  }
  root.RecSync = { configured, signedIn, signIn, signOut, handleReturn, schedule, sync, status, issue, setContext, silosStatus, archive };
})(typeof window !== 'undefined' ? window : this);
