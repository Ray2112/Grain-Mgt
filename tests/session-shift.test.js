// Zhax 18-12-2026: com turno aberto (login sem logout), o registo novo pertence a esse turno, seja qual for a hora
const assert = require('assert');
const L = require('../js/logic.js');
const rec = { date: '2026-12-18', time: '19:20', silo: 'S01', type: 'OPENING', kg: 1 };
const a = L.stampRecord('events', rec, { session: () => ({ id: '2026-12-18/D', crew: 'A' }) });
assert.strictEqual(a.shift, '2026-12-18/D'); assert.strictEqual(a.crew, 'A');
const b = L.stampRecord('events', rec, { session: () => null });
assert.strictEqual(b.shift, '2026-12-18/N', 'sem turno aberto: pela hora');
const c = L.stampRecord('events', Object.assign({ shift: '2026-12-19/D' }, rec), { session: () => ({ id: '2026-12-18/D', crew: 'A' }) });
assert.strictEqual(c.shift, '2026-12-19/D', 'turno explícito não muda');
// RECLASS não mexe na quantidade
const ev = [{ silo: 'S01', type: 'OPENING', kg: 100, date: '2026-12-18', time: '08:00' }, { silo: 'S01', type: 'RECLASS', kg: null, date: '2026-12-18', time: '09:00', from: {}, to: {} }];
assert.strictEqual(L.siloContents('S01', ev).kg, 100);
console.log('session-shift: ok');
