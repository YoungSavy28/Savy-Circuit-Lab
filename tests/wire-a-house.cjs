/* Lesson 6 checks: every activity's answer is clean, and the hands-on sequences (AFCI test, overload trip,
   GFCI TEST, interconnected alarms, doorbell, subpanel, service) behave like the real thing. */
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const dir = __dirname + '/../';
const ctx = { window: {}, document: { write() {} }, localStorage: { getItem() { return null; } } }; vm.createContext(ctx);
const run = p => vm.runInContext(fs.readFileSync(dir + p, 'utf8'), ctx, { filename: p });
run('cable-lab.js'); ctx.CableLab = ctx.window.CableLab; run('boxes-wiring.js'); ctx.BoxWiring = ctx.window.BoxWiring;
run('house-wiring.js'); ctx.HouseWiring = ctx.window.HouseWiring; run('house-six.js');
run('sim.js'); ctx.Sim = ctx.window.Sim; run('course.js'); ctx.COURSE = ctx.window.COURSE;
for (const f of ctx.COURSE.files) run('content/' + f + '.js');
const BW = ctx.BoxWiring, copy = s => JSON.parse(JSON.stringify(s));
const L = ctx.COURSE.lessons.find(l => l.id === 'house6');
assert.ok(L); assert.equal(L.parts.length, 15);
const part = id => L.parts.find(p => p.id === 'house6-' + id);
const H = st => BW.compute(st.parts, st.wires).stats.house;
const P = (st, type) => st.parts.find(p => p.type === type);
let checks = 0;
/* run a part's goals over a sequence of states, the way learn.js does (non-live goals stick once done) */
function play(id, st, steps) {
  const p = part(id), mem = {}, done = {};
  const ev = () => { const s = BW.compute(st.parts, st.wires).stats; p.tasks.forEach(t => { if (done[t.id] && !t.live) return; done[t.id] = !!t.check(s, mem); }); };
  ev(); steps.forEach(f => { f(st); ev(); });
  return done;
}
const all = (d, id) => { Object.entries(d).forEach(([k, v]) => assert.ok(v, id + ': goal ' + k + ' not reached')); checks += Object.keys(d).length; };

for (const p of L.parts) {
  p.quiz.forEach(q => { assert.ok(q.a >= 0 && q.a < q.o.length); checks++; });
  if (p.bench === false) { assert.ok(p.body.length > 50); continue; }
  const s = H(copy(p.answer)); assert.ok(s.ok || p.id === 'house6-service', p.id + ' answer warnings: ' + s.warnings.join(' | ')); checks++;
}
assert.ok(part('1').body.includes('floor plan') || part('1').body.includes('<svg')); checks++;

const lead = (st, k, t) => { const m = P(st, 'housemeter'); st.wires = st.wires.filter(w => w.a !== m.id + ':' + k); st.wires.push({ id: 'L' + k + Math.random(), a: m.id + ':' + k, b: t, c: 'p' }); };
all(play('service', copy(part('service').answer), [st => lead(st, 1, '1:1')]), 'service');
all(play('bedroom', copy(part('bedroom').answer), [st => BW.action(st.parts[0], 'afcitest'), st => BW.click(st.parts[0]), st => BW.click(st.parts[0])]), 'bedroom');
all(play('ac', copy(part('ac').start), [st => BW.click(st.parts[0]), st => BW.action(st.parts[0], 'amps:20'), st => BW.action(st.parts[1], 'plug:heater'), st => BW.click(st.parts[0])]), 'ac');
all(play('living', copy(part('living').answer), [st => { st.parts[1].pos = 1; }, st => { st.parts[2].pos = 1; }]), 'living');
all(play('kitchen', copy(part('kitchen').answer), [st => BW.action(st.parts[1], 'plug:kettle'), st => BW.later(st.parts, st.wires), st => BW.action(st.parts[1], 'plug:kettle'), st => BW.click(st.parts[0]), st => BW.click(st.parts[0])]), 'kitchen');
const rg = copy(part('range').answer); all(play('range', rg, [st => lead(st, 1, '2:2')]), 'range');
all(play('bath', copy(part('bath').answer), [st => BW.click(st.parts[1])]), 'bath');
all(play('smoke', copy(part('smoke').answer), [st => BW.click(st.parts[1])]), 'smoke');
all(play('laundry', copy(part('laundry').answer), []), 'laundry');
all(play('garage', copy(part('garage').answer), [st => BW.click(st.parts[2])]), 'garage');
all(play('doorbell', copy(part('doorbell').answer), [st => BW.click(st.parts[2]), st => BW.click(st.parts[2])]), 'doorbell');
all(play('inspection', copy(part('inspection').answer), []), 'inspection');

/* real-life behaviour */
{ // overload trips only after the delay; 12 AWG on 30 A smokes without tripping
  const st = copy(part('ac').start); const s = H(st); assert.equal(s.heat, 2); assert.equal(s.breaker, 'on'); assert.equal(BW.later(st.parts, st.wires), false); checks += 3;
  const k = copy(part('kitchen').answer); BW.action(k.parts[1], 'plug:kettle'); const out = BW.compute(k.parts, k.wires);
  assert.ok(out.later && H(k).breaker === 'on'); assert.equal(BW.later(k.parts, k.wires), true); assert.equal(k.parts[0].breaker, 'tripped'); checks += 3;
}
{ // AFCI: neutral on the bar trips; a loose connection trips; without AFCI a loose connection smokes
  const b = copy(part('bedroom').answer); const w = b.wires.find(x => x.a === '1:3'); w.a = '1:1'; BW.compute(b.parts, b.wires); assert.equal(b.parts[0].breaker, 'tripped'); checks++;
  const c = copy(part('bedroom').answer); c.wires.find(x => x.c === 'h').loose = true; const m = BW.compute(c.parts, c.wires).msg; assert.ok(/arcing/.test(m)); assert.equal(c.parts[0].breaker, 'tripped'); checks += 2;
  const i = copy(part('inspection').start); assert.ok(H(i).heat === 2 && H(i).loose === 1); checks++;
}
{ // dual-function breaker trips quietly on a ground fault; subpanel fault trips the subpanel breaker; service short blows the utility fuse
  const k = copy(part('kitchen').answer); k.wires.push({ id: 'gf', a: '4:0', b: '6:0', c: 'h' }); const r = BW.compute(k.parts, k.wires);
  assert.equal(k.parts[0].breaker, 'tripped'); assert.ok(r.msg.includes('dual-function')); checks += 2;
  const g = copy(part('garage').answer); g.parts[2].tripped = true; g.wires.push({ id: 'sc', a: '2:4', b: '2:2', c: 'h' }); BW.compute(g.parts, g.wires);
  assert.equal(g.parts[1].breaker, 'tripped'); assert.equal(g.parts[0].breaker, 'on'); checks += 2;
  const sv = copy(part('service').answer); sv.wires.push({ id: 'x', a: '2:0', b: '2:1', c: 'h' }); const rs = BW.compute(sv.parts, sv.wires);
  assert.ok(sv.parts[1].blown && rs.msg.includes('utility')); checks++;
}
{ // subpanel bonding screw, missing MBJ, 120 V on the alarm interconnect, 3-wire range
  const g = copy(part('garage').answer); g.parts[1].bonded = true; assert.ok(H(g).warnings.some(w => /bonding screw/.test(w))); checks++;
  const sv = copy(part('service').answer); sv.parts[0].mbj = false; assert.ok(H(sv).warnings.some(w => /bonding jumper/.test(w))); checks++;
  const sm = copy(part('smoke').answer); sm.wires.push({ id: 'r', a: '1:0', b: '2:2', c: 'sh', ga: 14 }); assert.ok(H(sm).warnings.some(w => /interconnect/.test(w))); checks++;
  const r = copy(part('range').answer); r.wires = r.wires.filter(w => w.b !== '2:2'); assert.ok(H(r).warnings.some(w => /no neutral/.test(w))); checks++;
}
console.log('Passed ' + checks + ' lesson 6 checks: 12 activities with their hands-on sequences, overload delay, undersized wire, AFCI, dual-function, subpanel, service and alarm behaviour.');
