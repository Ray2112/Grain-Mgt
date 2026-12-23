// node tests/drier.test.js — Secador (Zhax 23-12-2026)
const assert = require('assert');
const D = require('../js/drier.js');
const L = D.loads([
  { uid: 'i1', kind: 'dryIn', kgIn: 30000, humIn: 18, t: 1000 },
  { uid: 'o1', kind: 'dryOut', inUid: 'i1', kgOut: 27200, humOut: 13, silo: 'S03', t: 1000 + 5 * 3600000 },
  { uid: 'i2', kind: 'dryIn', kgIn: 25000, humIn: 17, t: 2000 },
  { uid: 'i3', kind: 'dryIn', kgIn: 1, humIn: 1, t: 3000, test: true }
]);
assert.strictEqual(L.length, 2);
const a = L.find(x => x.in.uid === 'i1'), b = L.find(x => x.in.uid === 'i2');
assert.strictEqual(a.open, false); assert.strictEqual(a.shrinkKg, 2800); assert.strictEqual(a.shrinkPct, 9.3);
assert.strictEqual(a.waterKg, 1724); assert.strictEqual(a.hours, 5);
assert.strictEqual(b.open, true);
assert.deepStrictEqual(D.validateIn({ kgIn: '', humIn: '70' }), ['kgIn', 'humIn']);
assert.deepStrictEqual(D.validateOut({ kgOut: '27 200', humOut: '13,5', silo: '' }), ['silo']);
console.log('secador: OK');
