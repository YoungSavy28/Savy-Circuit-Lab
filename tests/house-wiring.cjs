/* Lesson 5 checks: every activity's answer satisfies its goals, shorts trip the breaker,
   switches really control the light, and the meter reads what a real meter would. */
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const dir = __dirname + '/../';
const ctx = { window: {}, document: { write() {} }, localStorage: { getItem() { return null; } } }; vm.createContext(ctx);
const run = p => vm.runInContext(fs.readFileSync(dir + p, 'utf8'), ctx, { filename: p });
run('cable-lab.js'); ctx.CableLab = ctx.window.CableLab; run('boxes-wiring.js'); ctx.BoxWiring = ctx.window.BoxWiring; run('house-wiring.js'); ctx.HouseWiring = ctx.window.HouseWiring; run('house-six.js');
run('sim.js'); ctx.Sim = ctx.window.Sim; run('course.js'); ctx.COURSE = ctx.window.COURSE;
for (const f of ctx.COURSE.files) run('content/' + f + '.js');
const BW = ctx.BoxWiring, copy = s => JSON.parse(JSON.stringify(s));
const lesson = ctx.COURSE.lessons.find(l => l.id === 'house');
assert.ok(lesson, 'lesson 5 registered'); assert.equal(lesson.parts.length, 17);
let checks = 0;
const stats = st => BW.compute(st.parts, st.wires).stats;
const part = id => lesson.parts.find(p => p.id === 'house-' + id);
const lead = (st, meterId, k, target, id) => st.wires.push({ id, a: meterId + ':' + k, b: target, c: 'p' });
const drop = (st, id) => { st.wires = st.wires.filter(w => w.id !== id); };

for (const p of lesson.parts) {
  p.quiz.forEach(q => { assert.ok(q.a >= 0 && q.a < q.o.length, p.id + ' quiz'); checks++; });
  if (p.bench === false) continue;
  assert.equal(p.workbench, 'house'); assert.ok(p.start && p.answer && p.demo.length >= 1);
  const s = stats(copy(p.answer));
  assert.ok(!s.house.shortNow, p.id + ': answer has no short');
  if (!['panel-test', 'receptacle-test'].includes(p.id.replace('house-', ''))) assert.ok(s.house.ok, p.id + ': answer has no warnings: ' + s.house.warnings.join(' | '));
  p.tasks.filter(t => t.live).forEach(t => { assert.ok(t.check(s, {}), p.id + ' live task ' + t.id); checks++; });
}

/* Shorts: hot straight to neutral trips the breaker, scorches the wire and asks for an arc flash. */
{
  const st = copy(part('single-pole').start); st.parts[0].breaker = 'on';
  st.wires.push({ id: 'bad', a: '1:0', b: '1:1', c: 'h' });
  const out = BW.compute(st.parts, st.wires);
  assert.equal(st.parts[0].breaker, 'tripped'); assert.ok(out.fx && out.msg.includes('Dead short')); assert.ok(st.wires[0].charred); checks += 3;
  const st2 = copy(part('single-pole').start); st2.parts[0].breaker = 'on'; st2.wires.push({ id: 'gf', a: '1:0', b: '1:2', c: 'h' });
  assert.ok(BW.compute(st2.parts, st2.wires).msg.includes('Ground fault')); checks++;
  // a tripped breaker resets to OFF first
  assert.ok(BW.click(st.parts[0]).includes('OFF')); assert.equal(st.parts[0].breaker, 'off'); checks += 2;
}
/* Single-pole: switch controls the light; switching the neutral is flagged. */
{
  const st = copy(part('single-pole').answer);
  assert.equal(stats(st).house.lit, true); st.parts[1].closed = false; assert.equal(stats(st).house.lit, false); checks += 2;
  const sn = copy(part('single-pole').answer); // put switch in neutral: breaker→lamp brass, lamp silver→switch→neutral bar
  sn.wires = [{ id: 'a', a: '1:0', b: '3:0', c: 'h' }, { id: 'b', a: '3:1', b: '2:0', c: 'n' }, { id: 'c', a: '2:1', b: '1:1', c: 'n' }].concat(sn.wires.filter(w => w.c === 'g'));
  sn.parts[1].closed = false; const s = stats(sn);
  assert.equal(s.house.switchedNeutral, true); assert.equal(s.house.lit, false); checks += 2;
}
/* 3-way: either switch toggles the light. */
{
  const st = copy(part('three-way').answer), lit = () => stats(st).house.lit, a = st.parts[1], b = st.parts[2];
  const l0 = lit(); a.pos = 1; assert.notEqual(lit(), l0); b.pos = 1; assert.equal(lit(), l0); a.pos = 0; assert.notEqual(lit(), l0); checks += 3;
  // the goal tracker credits each switch
  const t = part('three-way').tasks, m = {}; st.parts[1].pos = 0; st.parts[2].pos = 0;
  const ev = () => { const s = stats(st); t.forEach(x => x.check(s, m)); };
  ev(); st.parts[1].pos = 1; ev(); st.parts[2].pos = 1; ev();
  assert.ok(m.t0 && m.t1); checks++;
}
/* Dimmer levels. */
{
  const st = copy(part('dimmer').answer); const lv = () => stats(st).house.lamps[0].level;
  assert.equal(lv(), 1); st.parts[1].level = 1; assert.ok(lv() > 0 && lv() < 0.5); st.parts[1].level = 0; assert.equal(lv(), 0); checks += 3;
}
/* Meter: 120 hot-neutral, 120 hot-ground, 0 neutral-ground; Ω finds the short; open neutral reads 120 to ground. */
{
  const st = copy(part('panel-test').start), mid = 2;
  lead(st, mid, 0, '1:0', 'r'); lead(st, mid, 1, '1:1', 'k'); assert.equal(stats(st).house.meters[0].v, 120);
  drop(st, 'k'); lead(st, mid, 1, '1:2', 'k'); assert.equal(stats(st).house.meters[0].v, 120);
  drop(st, 'r'); lead(st, mid, 0, '1:1', 'r'); assert.equal(stats(st).house.meters[0].v, 0); checks += 3;
  const f = copy(part('find-the-short').start), meter = f.parts.find(p => p.type === 'housemeter');
  meter.mode = 'R'; lead(f, meter.id, 0, '1:0', 'r'); lead(f, meter.id, 1, '1:1', 'k');
  assert.equal(stats(f).house.meters[0].ohm, 'short'); checks++;
  const tasks = part('find-the-short').tasks, mem = {};
  assert.ok(tasks[0].check(stats(f), mem)); checks++;
  // energizing the drill without fixing it trips the breaker
  const boom = copy(part('find-the-short').start); boom.parts[0].breaker = 'on';
  assert.ok(BW.compute(boom.parts, boom.wires).fx); assert.equal(boom.parts[0].breaker, 'tripped'); checks += 2;
  const o = copy(part('troubleshoot').start), om = o.parts.find(p => p.type === 'housemeter');
  lead(o, om.id, 0, '3:1', 'r'); lead(o, om.id, 1, '3:2', 'k'); assert.equal(stats(o).house.meters[0].v, 120); checks++;
}
/* Receptacle tester patterns. */
{
  const st = copy(part('receptacle').answer); assert.equal(stats(st).house.tester, 'Correct');
  const rev = copy(st); rev.wires[0].b = '2:1'; rev.wires[1].b = '2:0'; assert.equal(stats(rev).house.tester, 'Hot/neutral reversed');
  const og = copy(st); og.wires = og.wires.filter(w => w.c !== 'g'); assert.equal(stats(og).house.tester, 'Open ground'); checks += 3;
}
/* Install a breaker: nothing is energized until it is installed. */
{
  const st = copy(part('install-breaker').answer); st.parts[0].installed = false; assert.equal(stats(st).house.energized, false);
  assert.ok(BW.click(st.parts[0]).includes('bus stab')); st.parts[0].breaker = 'on'; assert.equal(stats(st).house.tester, 'Correct'); checks += 3;
}
/* GFCI: RESET/TEST, protects LOAD, trips on a downstream ground fault, refuses to reset when fed from LOAD. */
{
  const st = copy(part('gfci').answer), out = () => stats(st).house.outlets.map(o => o.result).join(',');
  assert.equal(out(), 'Correct,Correct'); BW.click(st.parts[1]); assert.equal(out(), 'off,off');
  BW.click(st.parts[1]); assert.equal(out(), 'Correct,Correct'); checks += 3;
  const gf = copy(part('gfci').answer); gf.wires.push({ id: 'gf', a: '2:2', b: '4:0', c: 'h' });
  const r = BW.compute(gf.parts, gf.wires);
  assert.equal(gf.parts[1].tripped, true); assert.equal(gf.parts[0].breaker, 'on'); assert.ok(r.msg.includes('GFCI')); checks += 3;
  const rev = copy(part('gfci-fix').start); BW.click(rev.parts[1]); const rr = BW.compute(rev.parts, rev.wires);
  assert.equal(rev.parts[1].tripped, true); assert.ok(rr.msg.includes('will not reset')); checks += 2;
}
/* Half-switched receptacle: top always on, bottom follows the switch only after the tab is broken. */
{
  const st = copy(part('half-switched').answer), f = face => stats(st).house.outlets.find(o => o.face === face).result;
  assert.equal(f('top'), 'Correct'); assert.equal(f('bottom'), 'Correct'); st.parts[1].closed = false;
  assert.equal(f('top'), 'Correct'); assert.equal(f('bottom'), 'off'); assert.ok(stats(st).house.ok);
  st.parts[2].tabBroken = false; assert.equal(f('bottom'), 'Correct'); checks += 6;
}
/* 4-way: every one of the three switches changes the light; the goal tracker credits each. */
{
  const st = copy(part('four-way').answer), lit = () => stats(st).house.lit;
  [1, 2, 3].forEach(i => { const before = lit(); st.parts[i].pos = st.parts[i].pos ? 0 : 1; assert.notEqual(lit(), before); checks++; });
  const t = part('four-way').tasks, m = {}, ev = () => { const s = stats(st); t.forEach(x => x.check(s, m)); };
  ev(); [1, 2, 3].forEach(i => { st.parts[i].pos = st.parts[i].pos ? 0 : 1; ev(); });
  assert.ok(m.t0 && m.t1 && m.t2); checks++;
}
/* 240 V: heater runs on L1+L2, meter reads 240 V; hot-to-neutral gives a weak 120 V warning; L1 to L2 short trips. */
{
  const st = copy(part('water-heater').answer), s = stats(st).house;
  assert.equal(s.heaters[0].run, 240); assert.equal(s.meters[0].v, 240); checks += 2;
  const low = copy(st); low.wires[1] = { id: 'w2', a: '1:1', b: '2:1', c: 'n' }; const sl = stats(low).house;
  assert.equal(sl.heaters[0].run, 120); assert.ok(sl.warnings.some(w => w.includes('quarter'))); checks += 2;
  const ll = copy(st); ll.wires.push({ id: 'x', a: '1:0', b: '1:3', c: 'h' }); const rl = BW.compute(ll.parts, ll.wires);
  assert.ok(rl.msg.includes('Line-to-line')); assert.equal(ll.parts[0].breaker, 'tripped'); checks += 2;
}
console.log('Passed ' + checks + ' lesson 5 checks: 14 activities, GFCI, half-switched outlet, 4-way, 240 V, breaker install, shorts trip the breaker, switches/3-ways/dimmer control the light, meter readings and tester patterns.');
