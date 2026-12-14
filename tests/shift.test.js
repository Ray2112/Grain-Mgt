// 0.12.0: login / logout de turno da secção de silos (Zhax, 13-11-2026)
const assert = require('assert');
const R = require('../js/shift-rules.js');
const L = require('../js/logic.js');
assert.deepStrictEqual(R.SCALES, ['BA01', 'BA02', 'BA03', 'BA04']);
const a = R.readScales({ BA01: '1.000.000', BA02: '', BA03: 'x' });
assert.deepStrictEqual([a.values.BA01, a.values.BA02, a.bad], [1000000, null, ['BA03']]);
const q = R.scaleKg({ BA01: 1000, BA02: 500, BA03: 10000, BA04: 20000 }, { BA01: 31000, BA02: 500, BA03: 70000, BA04: 19000 });
assert.deepStrictEqual([q.kg.BA01, q.kg.BA02, q.kg.BA03, q.kg.BA04, q.negative], [30000, 0, 60000, null, ['BA04']]);
const d = { lots: [{ date: '2026-11-13', time: '08:00', kg: 30000 }, { date: '2026-11-13', time: '20:00', kg: 1 }, { date: '2026-11-13', time: '09:00', kg: 5, test: true }],
  events: [{ type: 'OUT', bin: 'B01', kg: 40000, date: '2026-11-13', time: '10:00' }, { type: 'OUT', bin: 'B02', kg: 20000, date: '2026-11-14', time: '06:00' }, { type: 'TRANSFER', date: '2026-11-13', time: '11:00' }] };
const r = R.shiftRecords('2026-11-13/D', d, L.shiftOf);
assert.deepStrictEqual([r.trucks, r.receivedKg, r.sentKg, r.transfers.length], [1, 30000, 40000, 1], 'só o turno de dia; teste fora');
assert.strictEqual(R.shiftRecords('2026-11-13/N', d, L.shiftOf).sentKg, 20000, '06:00 do dia seguinte é turno da noite');
const ck = R.scaleChecks({ BA01: 30000, BA02: 0, BA03: 60000, BA04: null }, r);
assert.deepStrictEqual([ck.reception.diffKg, ck.feed.scaleKg, ck.feed.diffKg], [0, null, null]);
assert.strictEqual(R.planKg({ days: { '2026-11-13': [{ targetKg: 200000 }] } }, '2026-11-13'), 200000);
assert.strictEqual(R.planKg(null, '2026-11-13'), null);
assert.strictEqual(R.pct(190000, 200000), 95); assert.strictEqual(R.pct(3, 0), null);
console.log('shift (silos): OK');

// 0.12.1: trabalhos nas duas línguas; listas antigas (texto) continuam válidas
assert.strictEqual(R.jobText({ pt: 'Controlo de pragas', en: 'Pest control' }, 'en'), 'Pest control');
assert.strictEqual(R.jobText('Limpeza', 'en'), 'Limpeza', 'trabalho escrito à mão fica como foi escrito');
assert.deepStrictEqual(R.normJobs(['Limpeza X', { pt: 'A', en: '' }]), [{ pt: 'Limpeza X', en: 'Limpeza X' }, { pt: 'A', en: 'A' }]);
assert.strictEqual(R.normJobs(undefined).length, 3);
assert.deepStrictEqual(R.normJobs(['Controlo de pragas'])[0], { pt: 'Controlo de pragas', en: 'Pest control' }, 'trabalho de origem gravado na 0.12.0 ganha o inglês');
console.log('jobs pt/en: OK');
// 0.14.0: leituras das balanças com vírgula a cada 3 algarismos
assert.deepStrictEqual([R.num('1,234,567'), R.readScales({ BA01: '2,190,000' }).values.BA01, R.fmtScale(2190000)], [1234567, 2190000, '2,190,000']);
console.log('scales 1,234,567: OK');
// 0.24.0 (Zhax, 14-12-2026): reconciliação do turno por silo e por tipo e grau
{
  const silos = [{ id: 'S05', cereal: 'Milho', colour: 'Branco', grade: 'G1' }, { id: 'S06', cereal: 'Milho', colour: 'Branco', grade: 'G1' }, { id: 'S07', cereal: 'Milho', colour: 'Amarelo', grade: 'G2' }, { id: 'S08' }];
  const ev = [
    { type: 'OUT', silo: 'S05', kg: 8000, date: '2026-12-14', time: '09:00' },
    { type: 'TRANSFER', silo: 'S05', toSilo: 'S06', kg: 5000, date: '2026-12-14', time: '10:00' },
    { type: 'IN', silo: 'S07', kg: 30000, date: '2026-12-14', time: '11:00' },
    { type: 'ADJUST', silo: 'S07', kg: -200, date: '2026-12-14', time: '12:00' },
    { type: 'OUT', silo: 'S07', kg: 999, date: '2026-12-14', time: '21:00' },          // turno da noite: fora
    { type: 'OUT', silo: 'S05', kg: 1, date: '2026-12-14', time: '09:30', test: true } // teste: fora
  ];
  const m = R.siloMovement('2026-12-14/D', { events: ev }, L.shiftOf, { S05: 50000, S06: 0, S07: 1000, S08: 0 }, { S05: 37000, S06: 5000, S07: 30800, S08: 0 }, silos);
  const s5 = m.rows.find(x => x.silo === 'S05'), s7 = m.rows.find(x => x.silo === 'S07');
  assert.deepStrictEqual([s5.out, s5.trOut, s5.expected, s5.diff], [8000, 5000, 37000, 0]);
  assert.deepStrictEqual([s7.inKg, s7.adj, s7.expected, s7.diff], [30000, -200, 30800, 0]);
  assert.ok(!m.rows.find(x => x.silo === 'S08'), 'silo sem stock nem movimento não aparece');
  assert.deepStrictEqual(m.groups.map(g => [g.group, g.start, g.end]), [['Milho · Amarelo · G2', 1000, 30800], ['Milho · Branco · G1', 50000, 42000]]);
  assert.deepStrictEqual([m.total.start, m.total.inKg, m.total.out, m.total.trIn, m.total.trOut, m.total.expected, m.total.end, m.total.diff], [51000, 30000, 8000, 5000, 5000, 72800, 72800, 0]);
  const m2 = R.siloMovement('2026-12-14/D', { events: ev }, L.shiftOf, { S05: 50000 }, { S05: 36000 }, silos);
  assert.strictEqual(m2.rows.find(x => x.silo === 'S05').diff, -1000, 'falta de 1000 kg aparece como diferença');
  console.log('shift reconciliation: OK');
}
