// node tests/shift-close.test.js — fecho do turno (Zhax 23-12-2026), igual nas duas apps
const assert = require('assert');
const SC = require('../js/shift-close.js');
const F = require('../js/fssc.js');
const checks = [{ key: 'stops', tab: 'stops', ok: true }, { key: 'maint', tab: 'maint', label: 'x', ok: false }].concat(SC.jobChecks([{ i: 0, label: 'Limpeza', pct: 60 }, { i: 1, label: 'B', pct: 100 }]));
let r = SC.collect(checks, {});
assert.deepStrictEqual(r.missing.map(c => c.key), ['maint', 'job0']);
r = SC.collect(checks, { maint: { pct: '50', why: 'peças' }, job0: { why: 'sem tempo' } });
assert.deepStrictEqual(r.missing, []);
assert.deepStrictEqual(r.points.map(p => [p.key, p.pct, p.reason]), [['maint', 50, 'peças'], ['job0', 60, 'sem tempo']]);
assert.strictEqual(SC.collect(checks, { maint: { pct: '120', why: 'x' }, job0: { why: 'y' } }).missing.length, 1, '% acima de 100 não conta');
// consumíveis do FSSC: última contagem por material, % face ao mínimo
const E = [{ uid: 'a', kind: 'cleanCount', t: 1, items: [{ name: 'Detergente', unit: 'l', stock: '30', min: '20' }] },
  { uid: 'b', kind: 'cleanCount', t: 2, items: [{ name: 'Detergente', unit: 'l', stock: '5', min: '20' }, { name: 'Lixívia', unit: 'l', stock: '10', min: '10' }] }];
const cs = F.cleanStock(E), d = cs.find(x => x.name === 'Detergente'), l = cs.find(x => x.name === 'Lixívia');
assert.strictEqual(d.pct, 25); assert.strictEqual(d.low, true); assert.strictEqual(l.pct, 100); assert.strictEqual(l.low, false);
assert.deepStrictEqual(F.validateCleanCount([]), ['material']); assert.deepStrictEqual(F.validateCleanCount([{ name: 'X', stock: '', min: '2' }]), ['inStock']);
console.log('fecho do turno + consumíveis FSSC: OK');
