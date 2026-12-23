// Cópia semanal e protecção dos dados (Zhax, 23-12-2026). Ficheiro IGUAL na Grain-Mgt e na Prodn-Mgt.
// 1) /backup/<deviceId>.json: cópia de tudo o que está na app, actualizada quando os dados mudam; /backup/latest.json diz qual é a última.
// 2) /archive/<semana>_...json: cópia completa quando a semana (segunda a domingo) termina. Nunca escreve por cima de outra.
// 3) Só depois de o Dropbox confirmar a cópia (tamanho e content_hash iguais) saem da app as leituras terminadas com mais de
//    KEEP_DAYS dias. O que conta para o stock, trabalhos, paragens, rolos, manutenção e FSSC/reclamações fica sempre na app.
// 4) Telemóvel vazio: oferece trazer de volta a última cópia. Os PIN nunca vão nas cópias.
// 5) Mudança de computador: quando outro traz os dados de volta, este avisa e deixa de enviar (dois registos de stock ao mesmo
//    tempo dariam valores diferentes), até alguém escolher «Continuar neste».
// content_hash: SHA-256 dos SHA-256 de blocos de 4 MB (docs.dropboxapi.com, technical-reference/content-hash).
(function (root) {
  'use strict';
  const KEEP_DAYS = 7, BLOCK = 4 * 1024 * 1024, BACKUP_MS = 30 * 60000;
  const SECRET = ['pin', 'pinLock', 'rolePins', 'leaderPins', 'leaders'];
  const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  const sha256 = b => root.crypto.subtle.digest('SHA-256', b);

  async function contentHash(bytes, digest) {
    const d = digest || sha256, parts = [];
    for (let i = 0; i < bytes.length; i += BLOCK) parts.push(new Uint8Array(await d(bytes.slice(i, i + BLOCK))));
    const all = new Uint8Array(parts.length * 32);
    parts.forEach((p, i) => all.set(p, i * 32));
    return hex(await d(all));
  }
  // ---- datas (dias de produção AAAA-MM-DD) ----
  function addDays(day, n) { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); }
  // Última semana terminada (segunda a domingo) à data do dia de produção 'today': {id: 'AAAA-Wnn' (ISO 8601), start, end}
  function lastWeek(today) {
    const dow = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7, start = addDays(today, -dow - 7), thu = addDays(start, 3);
    const n = Math.floor((Date.parse(thu) - Date.parse(thu.slice(0, 4) + '-01-01')) / 86400000 / 7) + 1;
    return { id: thu.slice(0, 4) + '-W' + String(n).padStart(2, '0'), start, end: addDays(start, 6) };
  }
  // ---- cópia sem PIN ----
  function cleanCopy(data) {
    const strip = v => { if (!v || typeof v !== 'object' || Array.isArray(v)) return v; const o = Object.assign({}, v); SECRET.forEach(k => { delete o[k]; }); return o; };
    const c = Object.assign({}, data);
    ['settings', 'config'].forEach(s => { if (Array.isArray(c[s])) c[s] = c[s].filter(r => r && SECRET.indexOf(r.key) < 0).map(r => Object.assign({}, r, { value: strip(r.value) })); });
    return c;
  }
  // ---- ficheiro de um dia: junta o que já está no Dropbox (outro telemóvel, ou registos que já saíram da app) ----
  // Mesma chave: vale o registo deste telemóvel. Devolve o ficheiro com o manifesto recalculado.
  function mergeDay(file, remote, stores, keyOf, hashOf) {
    if (!remote || remote.kind !== file.kind || remote.prodDay !== file.prodDay || !!remote.test !== !!file.test || !remote.records) return { file, extra: 0 };
    let extra = 0;
    const records = {}, counts = {}, shifts = { D: 0, N: 0, none: 0 };
    stores.forEach(s => {
      const m = new Map();
      (Array.isArray(remote.records[s]) ? remote.records[s] : []).forEach(r => { if (r && typeof keyOf(s, r) === 'string') m.set(keyOf(s, r), r); });
      const mine = new Set(file.records[s].map(r => keyOf(s, r)));
      m.forEach((r, k) => { if (!mine.has(k)) extra++; });
      file.records[s].forEach(r => m.set(keyOf(s, r), r));
      records[s] = Array.from(m.keys()).sort((a, b) => a < b ? -1 : a > b ? 1 : 0).map(k => m.get(k));
      counts[s] = records[s].length;
      records[s].forEach(r => { const p = typeof r.shift === 'string' ? r.shift.slice(-1) : r.period; if (p === 'D' || p === 'N') shifts[p]++; else shifts.none++; });
    });
    const total = stores.reduce((a, s) => a + counts[s], 0);
    return { extra, file: Object.assign({}, file, { manifest: { counts, total, shifts, contentHash: hashOf(JSON.stringify(records)) }, records }) };
  }
  // ---- o que pode sair da app ----
  // Lista fechada: só leituras que não entram em contas de stock nem em trabalhos por acabar. Tudo o resto fica.
  // o: {before: 'AAAA-MM-DD' (dias anteriores a este), dayOf(store, rec), openWarnings(samples) -> [amostras]}
  const snapAt = s => (s.exportedAt ? Date.parse(s.exportedAt) : s.importedAt) || 0;
  function clearable(app, data, o) {
    const out = [], old = (s, r) => { const d = o.dayOf(s, r); return !!d && d < o.before; };
    const push = (store, key, r) => out.push({ store, key, json: JSON.stringify(r) });
    // um registo que substitui outro só sai se o substituído também sair (senão o antigo voltava a contar)
    const chain = (list, idK, refK) => { const ids = new Set(list.map(r => r[idK]));
      return (all) => { let n; const by = new Map(all.map(r => [r[idK], r])); do { n = ids.size; list.forEach(r => { if (ids.has(r[idK]) && r[refK] && by.has(r[refK]) && !ids.has(r[refK])) ids.delete(r[idK]); }); } while (ids.size !== n); return list.filter(r => ids.has(r[idK])); }; };
    if (app === 'moagem-app') {
      const mon = data.monitor || [], stamp = r => String(r.date) + ' ' + String(r.time || '');
      const groups = {};
      mon.forEach(r => { if (r.kind === 'SENSOR' || r.kind === 'ROUND') (groups[r.silo + '|' + r.kind] || (groups[r.silo + '|' + r.kind] = [])).push(r); });
      const bySilo = {};
      Object.keys(groups).forEach(g => groups[g].sort((a, b) => stamp(a) < stamp(b) ? 1 : -1).slice(2).forEach(r => { if (old('monitor', r)) (bySilo[r.silo] || (bySilo[r.silo] = [])).push(r); }));
      Object.keys(bySilo).forEach(silo => {   // o estado do silo tem de ficar igual sem essas leituras; senão ficam todas as desse silo
        const gone = new Set(bySilo[silo]);
        if (o.siloState && o.siloState(silo, mon) !== o.siloState(silo, mon.filter(r => !gone.has(r)))) return;
        bySilo[silo].forEach(r => push('monitor', r.seq, r));
      });
      return out;
    }
    const held = new Set();
    (data.holds || []).filter(h => h.status !== 'closed').forEach(h => [h.openedBySample].concat(h.samples || [], h.sampleId || []).forEach(x => held.add(x)));
    (o.openWarnings ? o.openWarnings(data.samples || []) : []).forEach(s => held.add(s.id));
    const sm = data.samples || [], smOut = chain(sm.filter(r => old('samples', r) && !held.has(r.id)), 'id', 'correctsId')(sm);
    smOut.forEach(r => push('samples', r.id, r));
    const gone = new Set(smOut.map(r => r.id));
    (data.alerts || []).filter(r => old('alerts', r) && (!r.sampleId || gone.has(r.sampleId))).forEach(r => push('alerts', r.id, r));
    (data.siloSnapshots || []).slice().sort((a, b) => snapAt(b) - snapAt(a)).slice(1).filter(r => old('siloSnapshots', r)).forEach(r => push('siloSnapshots', r.uid, r));
    const sr = data.shiftReadings || [], slot = r => [r.lineId, r.srKind, r.productId || '', r.point].join('|'), last = {};
    sr.forEach(r => { const k = slot(r), v = String(r.prodDay) + r.period; if (!last[k] || v > last[k]) last[k] = v; });   // a última leitura de cada ponto fica
    chain(sr.filter(r => old('shiftReadings', r) && String(r.prodDay) + r.period !== last[slot(r)]), 'uid', 'replaces')(sr).forEach(r => push('shiftReadings', r.uid, r));
    const voided = new Set((data.shiftLog || []).filter(r => r.kind === 'void').map(r => r.voids));
    (data.shiftLog || []).filter(r => (r.kind === 'maizeQc' || r.kind === 'runState') && !voided.has(r.uid) && old('shiftLog', r)).forEach(r => push('shiftLog', r.uid, r));
    return out;
  }
  // ---- trazer de volta ----
  // Junta a cópia aos poucos registos deste telemóvel. Só para telemóvel sem registos de stock (stockStores vazios).
  // Lojas com chave 'seq' (Grain-Mgt): chave numérica própria de cada telemóvel; os registos locais recebem chave nova.
  function restoreData(local, copy, o) {
    const out = Object.assign({}, copy);
    o.stores.forEach(s => {
      const idK = o.keyOf(s), had = new Set((copy[s] || []).map(r => r.uid || r[idK])), rest = (local[s] || []).filter(r => !had.has(r.uid || r[idK]));
      let max = (copy[s] || []).reduce((m, r) => typeof r.seq === 'number' && r.seq > m ? r.seq : m, 0);
      out[s] = (copy[s] || []).concat(rest.map(r => idK === 'seq' ? Object.assign({}, r, { seq: ++max }) : r));
    });
    const set = o.settings, have = new Set((copy[set] || []).map(r => r.key));
    out[set] = (copy[set] || []).map(r => {   // PIN e identificação são os deste telemóvel
      const mine = (local[set] || []).find(x => x.key === r.key);
      if (r.key !== 'main' || !mine) return r;
      const v = Object.assign({}, r.value, { deviceId: mine.value.deviceId }); SECRET.forEach(k => { if (mine.value[k] !== undefined) v[k] = mine.value[k]; });
      return Object.assign({}, r, { value: v });
    }).concat((local[set] || []).filter(r => !have.has(r.key)));
    return out;
  }

  // ---- execução ----
  // o: {app, tag, stores, stockStores, stateGet(), stateSet(v), exportAll(), clear(lista), restore(dados), valid(dados), today(), deviceId(), version,
  //     read(caminho) -> objecto | null se não existir (erro se não conseguiu ler), dayOf, siloState, openWarnings, keyOf, settings, onChange()}
  function make(o) {
    let st = null, offer = null;
    const state = async () => st || (st = (await o.stateGet()) || {});
    const save = async p => { st = Object.assign({}, await state(), p); await o.stateSet(st); };
    const count = d => o.stores.reduce((a, s) => a + ((d[s] || []).length), 0);
    async function put(tok, path, obj, add) {
      const text = JSON.stringify(obj), bytes = new TextEncoder().encode(text);
      const r = await fetch('https://content.dropboxapi.com/2/files/upload', { method: 'POST', body: text, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({ path, mode: add ? 'add' : 'overwrite', autorename: !!add, mute: true, strict_conflict: false }) } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const m = await r.json();
      if (m.size !== bytes.length || m.content_hash !== await contentHash(bytes)) throw new Error('cópia não confirmada');
      return m;
    }
    // Um telemóvel sem stock nem trabalhos pode ser novo ou ter perdido os dados: pergunta antes de passar a ser a «última cópia»
    async function decide(data) {
      const s = await state();
      if (s.decided) return true;
      if (o.stockStores.some(k => (data[k] || []).length)) { offer = null; await save({ decided: true }); return true; }
      const p = await o.read('/backup/latest.json');
      if (!p || p.deviceId === o.deviceId() || !p.path) { await save({ decided: true }); return true; }
      const was = offer && offer.at; offer = p; if (was !== p.at && o.onChange) o.onChange();
      return false;
    }
    // Os dados deste aparelho passaram para outro? A «última cópia» diz de quem os recebeu. Sem rede vale o que já se sabia.
    async function moved() {
      const s = await state();
      if (!s.decided) return false;
      let p; try { p = await o.read('/backup/latest.json'); } catch (e) { return !!s.moved; }
      if (p && p.deviceId !== o.deviceId() && p.movedFrom === o.deviceId() && p.movedAt !== s.movedAck) {
        if (!s.moved || s.moved.at !== p.movedAt) { await save({ moved: { at: p.movedAt, to: p.deviceId } }); if (o.onChange) o.onChange(); }
        return true;
      }
      if (s.moved) await save({ moved: null });
      return false;
    }
    // «Continuar neste»: este volta a ser o aparelho em uso e o outro passa a avisar
    async function stay() { const m = (await state()).moved; if (m) await save({ moved: null, movedAck: m.at, restoredFrom: m.to, restoredAt: new Date().toISOString(), pointer: false, backupAt: 0 }); }
    // Chamado depois do envio dos dias. clean: todos os dias foram enviados sem falhas
    async function run(tok, clean, force) {
      const data = await o.exportAll(), copy = cleanCopy(data), now = Date.now(), head = { deviceId: o.deviceId(), writerVersion: o.version };
      const s = await state();
      let err = null, sure = false;
      try { sure = await decide(data); } catch (e) { err = e; }
      const stable = Object.assign({}, copy, { exportedAt: '' });
      ['settings', 'config'].forEach(k => { if (stable[k]) stable[k] = stable[k].filter(r => r.key !== 'archive'); });
      const h = hex(await sha256(new TextEncoder().encode(JSON.stringify(stable))));
      if (count(data) && (s.backupHash !== h || (sure && !s.pointer)) && (force || now - (s.backupAt || 0) >= BACKUP_MS)) {
        const path = '/backup/' + o.deviceId() + '.json';
        await put(tok, path, Object.assign({}, copy, head));
        if (sure) await put(tok, '/backup/latest.json', Object.assign({ kind: 'backup-pointer', app: o.app, path, at: new Date(now).toISOString(), records: count(data), movedFrom: s.restoredFrom || null, movedAt: s.restoredAt || null }, head));
        await save({ backupHash: h, backupAt: now, pointer: sure });
      }
      const today = o.today(), w = lastWeek(today);
      if (sure && s.week !== w.id && count(data)) {
        const m = await put(tok, '/archive/' + w.id + '_' + o.tag + '_' + String(o.deviceId()).slice(0, 6) + '.json', Object.assign({}, copy, head, { week: w }), true);
        await save({ week: w.id, weekAt: new Date(now).toISOString(), weekPath: m.path_display || '', weekRecords: count(data), pendingClear: true });
      }
      if (sure && clean && (await state()).pendingClear) {
        const before = addDays(today, -KEEP_DAYS);
        // só sai o que está, igual, na cópia semanal confirmada: volta a lê-la do Dropbox
        const arch = await o.read((await state()).weekPath.replace(/^.*(\/archive\/)/, '$1'));
        if (!arch) throw new Error('cópia semanal não encontrada');
        const inCopy = {}; o.stores.forEach(k => { inCopy[k] = new Set((arch[k] || []).map(r => JSON.stringify(r))); });
        const list = clearable(o.app, data, { before, dayOf: o.dayOf, siloState: o.siloState, openWarnings: o.openWarnings }).filter(x => inCopy[x.store].has(x.json));
        // marca antes de apagar: a partir daqui os dias antigos são sempre juntos ao ficheiro que já está no Dropbox
        await save({ clearedBefore: list.length ? before : (await state()).clearedBefore || null });
        const n = list.length ? await o.clear(list) : 0;
        await save({ pendingClear: false, cleared: n });
        if (n && o.onCleared) await o.onCleared();
      }
      if (err) throw err;
    }
    async function restore() {
      const copy = await o.read(offer.path);
      if (!copy || !o.valid(copy)) throw new Error('cópia inválida');
      const merged = restoreData(await o.exportAll(), copy, o);
      await o.restore(merged);
      st = null; await save({ decided: true, pointer: false, backupAt: 0, moved: null, movedAck: null, restoredFrom: offer.deviceId, restoredAt: new Date().toISOString() });
      offer = null;
    }
    async function decline() { offer = null; await save({ decided: true, pointer: false, backupAt: 0 }); }
    return { run, state, moved, stay, restore, decline, offer: () => offer, info: () => st || {}, needsMerge: day => !!(st && st.clearedBefore && day < st.clearedBefore) };
  }
  const api = { KEEP_DAYS, contentHash, addDays, lastWeek, cleanCopy, mergeDay, clearable, restoreData, make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Archive = api;
})(typeof window !== 'undefined' ? window : this);
