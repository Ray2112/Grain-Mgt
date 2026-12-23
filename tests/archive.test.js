// node tests/archive.test.js — cópia semanal, limpeza e reposição (dados inventados; não contacta o Dropbox)
const assert = require('assert'), crypto = require('crypto');
const A = require('../js/archive.js');
const sha = async b => { const h = crypto.createHash('sha256').update(Buffer.from(b)).digest(); return h.buffer.slice(h.byteOffset, h.byteOffset + 32); };
const h = b => crypto.createHash('sha256').update(b).digest();
(async () => {
  // content_hash: blocos de 4 MB
  const big = Buffer.alloc(4 * 1024 * 1024 + 10, 7);
  assert.strictEqual(await A.contentHash(new Uint8Array(big), sha), h(Buffer.concat([h(big.subarray(0, 4194304)), h(big.subarray(4194304))])).toString('hex'));
  assert.strictEqual(await A.contentHash(new Uint8Array(0), sha), h(Buffer.alloc(0)).toString('hex'));
  // semana terminada (segunda a domingo) e número ISO
  assert.deepStrictEqual(A.lastWeek('2026-12-23'), { id: '2026-W51', start: '2026-12-14', end: '2026-12-20' });
  assert.strictEqual(A.lastWeek('2026-12-27').id, '2026-W51');
  assert.strictEqual(A.lastWeek('2026-12-28').id, '2026-W52');
  assert.strictEqual(A.lastWeek('2027-01-04').id, '2026-W53');
  assert.strictEqual(A.lastWeek('2027-01-11').id, '2027-W01');
  // PIN nunca vai na cópia
  const c = A.cleanCopy({ settings: [{ key: 'main', value: { pin: 1, rolePins: { chief: 'x' }, silos: [1] } }], config: [{ key: 'rolePins', value: 1 }, { key: 'cfg', value: { a: 1 } }] });
  assert.ok(!/rolePins|"pin"/.test(JSON.stringify(c))); assert.deepStrictEqual(c.settings[0].value.silos, [1]); assert.strictEqual(c.config.length, 1);
  // junção de um dia: nada do Dropbox se perde, vale o registo local
  const F = (u, w) => ({ kind: 'k', prodDay: '2026-12-01', test: false, records: { a: u }, writer: w });
  const m = A.mergeDay(F([{ uid: '2', v: 'novo', shift: '2026-12-01/D' }]), F([{ uid: '1', shift: '2026-12-01/N' }, { uid: '2', v: 'velho' }]), ['a'], (s, r) => r.uid, x => x);
  assert.strictEqual(m.extra, 1); assert.deepStrictEqual(m.file.records.a.map(r => r.v || r.uid), ['1', 'novo']);
  assert.deepStrictEqual(m.file.manifest.shifts, { D: 1, N: 1, none: 0 }); assert.strictEqual(m.file.manifest.contentHash, JSON.stringify(m.file.records));
  assert.strictEqual(A.mergeDay(F([]), null, ['a']).extra, 0);
  // limpeza Grain-Mgt: só leituras antigas; ficam as 2 últimas de cada silo, o stock e a manutenção
  const o = { before: '2026-12-16', dayOf: (s, r) => r.date || r.prodDay };
  const mon = [1, 2, 3, 4].map(n => ({ seq: n, kind: 'SENSOR', silo: 'S01', date: '2026-12-0' + n, time: '08:00' })).concat([{ seq: 5, kind: 'DISP', silo: 'S01', date: '2026-12-01' }, { seq: 6, kind: 'WEEKLY', silo: 'S01', date: '2026-11-01' }]);
  const g = { monitor: mon, events: [{ seq: 1, date: '2026-10-01' }], maint: [{ uid: 'x', date: '2026-10-01' }], fssc: [{ uid: 'y', date: '2026-10-01' }], lots: [{ id: 'l', date: '2026-10-01' }] };
  assert.deepStrictEqual(A.clearable('moagem-app', g, o).map(x => x.store + x.key), ['monitor2', 'monitor1']);
  assert.deepStrictEqual(A.clearable('moagem-app', g, Object.assign({ siloState: (s, l) => String(l.length) }, o)), [], 'estado do silo mudava: fica tudo');
  // limpeza Moagem de Milho
  const day = d => ({ prodDay: '2026-12-' + d });
  const p = { samples: [{ id: 'a', ...day('01') }, { id: 'b', ...day('01'), correctsId: 'a' }, { id: 'h', ...day('01') }, { id: 'w', ...day('02') }, { id: 'n', ...day('20') }, { id: 'z', ...day('02'), correctsId: 'h' }],
    holds: [{ status: 'open', openedBySample: 'h' }], alerts: [{ id: 1, sampleId: 'a', ...day('01') }, { id: 2, sampleId: 'h', ...day('01') }], siloSnapshots: [{ uid: 's1', importedAt: 1, ...day('01') }, { uid: 's2', importedAt: 2, ...day('02') }],
    shiftReadings: [{ uid: 'r1', period: 'D', lineId: 'C', srKind: 'grain', point: 'start', ...day('01') }, { uid: 'r2', period: 'D', lineId: 'C', srKind: 'grain', point: 'start', ...day('02') }],
    shiftLog: ['maizeQc', 'issue', 'login', 'warnClear', 'procMaint'].map((k, i) => ({ uid: 'L' + i, kind: k, ...day('01') })), jobs: [{ uid: 'j', ...day('01') }], binEvents: [{ uid: 'e', ...day('01') }], binStock: [{ uid: 'k', ...day('01') }], fssc: [{ uid: 'f', ...day('01') }], maint: [{ uid: 'm', ...day('01') }] };
  assert.deepStrictEqual(A.clearable('mill-qc', p, Object.assign({ openWarnings: l => l.filter(x => x.id === 'w') }, o)).map(x => x.store + ':' + x.key),
    ['samples:a', 'samples:b', 'alerts:1', 'siloSnapshots:s1', 'shiftReadings:r1', 'shiftLog:L0']);
  // reposição: registos locais ganham chave nova; PIN e deviceId são os do telemóvel
  const R = A.restoreData({ monitor: [{ seq: 1, uid: 'loc' }], events: [], settings: [{ key: 'main', value: { deviceId: 'novo', rolePins: { chief: 'p' }, silos: [] } }] },
    { monitor: [{ seq: 1, uid: 'old' }], events: [{ seq: 9, uid: 'e' }], settings: [{ key: 'main', value: { deviceId: 'velho', silos: ['S01'] } }, { key: 'archive', value: { week: 'W' } }] }, { stores: ['monitor', 'events'], settings: 'settings', keyOf: () => 'seq' });
  assert.deepStrictEqual(R.monitor.map(r => r.seq + r.uid), ['1old', '2loc']); assert.strictEqual(R.events.length, 1);
  assert.deepStrictEqual(R.settings[0].value, { deviceId: 'novo', silos: ['S01'], rolePins: { chief: 'p' } }); assert.strictEqual(R.settings.length, 2);
  // 23-12-2026: a cópia tem de ser aceite com todos os tipos de registo que a app grava (a lista fixa recusava a reposição)
  const L = require('../js/logic.js'), maintK = require('../js/maint.js').KINDS, fsscK = require('../js/fssc.js').KINDS;
  const bk = { app: 'moagem-app', format: 4, lots: [], events: [], settings: [], maint: maintK.concat('shiftIn', 'shiftOut', 'dryIn', 'dryOut').map((k, i) => ({ uid: 'm' + i, kind: k })), fssc: fsscK.concat('cleanCount').map((k, i) => ({ uid: 'f' + i, kind: k })) };
  assert.ok(L.validBackup(bk)); assert.ok(!L.validBackup(Object.assign({}, bk, { fssc: [{ uid: 'x', kind: '<img>' }] }))); assert.ok(!L.validBackup(Object.assign({}, bk, { maint: [{ uid: 'x' }] })));
  console.log('OK — cópia semanal, limpeza e reposição');
})().catch(e => { console.error(e); process.exit(1); });
