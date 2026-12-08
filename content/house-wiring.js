/* Lesson 5: wiring from the breaker panel.
   Every activity starts at the panel: 15 A breaker → device → load → neutral bar, with the
   equipment ground back to the ground bar. Switches really switch, a short really trips the
   breaker, and the multimeter reads the model's voltages. 120 V single-phase teaching model. */
(function () {
  'use strict';
  const clone = v => JSON.parse(JSON.stringify(v));
  const q = (question, options, answer, why) => ({ q: question, o: options, a: answer, why });
  const read = (id, title, goal, learn, quiz, extra) => Object.assign({ id: 'house-' + id, title, goal, mins: 5, bench: false, learn, tasks: [], quiz }, extra || {});
  const live = (id, text, check) => ({ id, text, check, live: true });
  const once = (id, text, check) => ({ id, text, check });
  const H = s => s.house || {};

  /* ---------- board layouts. Each named port maps to a part terminal. ---------- */
  function board(kind) {
    const parts = [], port = {};
    const add = (type, x, y, names, label, extra) => {
      const p = Object.assign({ id: parts.length + 1, type, x, y, rot: 0, label }, extra || {});
      if (type === 'wireconnector') p.ports = names;
      names.forEach((n, k) => { if (n) port[n] = p.id + ':' + k; }); parts.push(p); return p;
    };
    if (kind === 'heater') add('panel240', 170, 330, ['load', 'nbar', 'gbar', 'l2'], 'Main panel · double-pole 30 A breaker', { breaker: 'off' });
    else if (kind === 'install') add('panel', 170, 330, ['load', 'nbar', 'gbar'], 'Main panel · empty slot', { breaker: 'off', installed: false });
    else add('panel', 170, 330, ['load', 'nbar', 'gbar'], 'Main panel · click to switch breaker', { breaker: 'off' });
    if (kind === 'meter') add('housemeter', 520, 330, ['vlead', 'com'], 'Multimeter · click to turn dial', { mode: 'V' });
    if (kind === 'heater') {
      add('waterheater', 540, 340, ['wh-l1', 'wh-l2', 'wh-g'], 'Water heater · 240 V');
      add('housemeter', 830, 420, ['vlead', 'com'], 'Multimeter · click to turn dial', { mode: 'V' });
    }
    if (kind === 'gfci') {
      add('gfci', 540, 250, ['g-lh', 'g-ln', 'g-oh', 'g-on', 'g-g', 'g-bond'], 'GFCI receptacle · click TEST/RESET', { tripped: true });
      add('outletbox', 880, 250, ['rec-h', 'rec-n', 'rec-g', 'rec-bond'], 'Downstream receptacle');
      add('wireconnector', 700, 580, ['gnut'], 'Ground wire nut');
    }
    if (kind === 'split') {
      add('devicebox', 480, 230, ['sw-a', 'sw-b', 'sw-g', 'sw-bond'], 'Wall switch · click to flip');
      add('splitrec', 830, 250, ['s-top', 's-bot', 's-n', 's-g', 's-bond'], 'Half-switched receptacle');
      add('wireconnector', 400, 520, ['hnut'], 'Hot wire nut');
      add('wireconnector', 660, 600, ['gnut'], 'Ground wire nut');
    }
    if (kind === 'fourway') {
      add('threeway', 440, 230, ['a-t1', 'a-t2', 'a-com', 'a-g'], '3-way A · click to flip');
      add('fourway', 720, 230, ['f-i1', 'f-i2', 'f-o1', 'f-o2', 'f-g'], '4-way · click to flip');
      add('threeway', 1000, 230, ['b-t1', 'b-t2', 'b-com', 'b-g'], '3-way B · click to flip');
      add('houselamp', 1290, 250, ['lamp-h', 'lamp-n', 'lamp-g'], 'Ceiling light');
      add('wireconnector', 780, 580, ['gnut'], 'Ground wire nut');
    }
    if (kind === 'receptacle' || kind === 'install') {
      add('outletbox', 560, 250, ['rec-h', 'rec-n', 'rec-g', 'rec-bond'], 'Receptacle · metal box');
      add('wireconnector', 430, 560, ['gnut'], 'Ground wire nut');
    }
    if (kind === 'single' || kind === 'short') {
      add('devicebox', 520, 230, ['sw-a', 'sw-b', 'sw-g', 'sw-bond'], 'Single-pole switch · click to flip');
      add('houselamp', 860, 250, ['lamp-h', 'lamp-n', 'lamp-g'], 'Ceiling light');
      add('wireconnector', 640, 560, ['gnut'], 'Ground wire nut');
    }
    if (kind === 'threeway') {
      add('threeway', 470, 230, ['a-t1', 'a-t2', 'a-com', 'a-g'], '3-way switch A · click to flip');
      add('threeway', 780, 230, ['b-t1', 'b-t2', 'b-com', 'b-g'], '3-way switch B · click to flip');
      add('houselamp', 1090, 250, ['lamp-h', 'lamp-n', 'lamp-g'], 'Ceiling light');
      add('wireconnector', 700, 570, ['gnut'], 'Ground wire nut');
    }
    if (kind === 'dimmer') {
      add('dimmer', 520, 230, ['d-a', 'd-b', 'd-g'], 'Dimmer · click to adjust');
      add('houselamp', 860, 250, ['lamp-h', 'lamp-n', 'lamp-g'], 'Ceiling light');
      add('wireconnector', 640, 560, ['gnut'], 'Ground wire nut');
    }
    return { parts, port };
  }
  const ANSWERS = {
    meter: [['vlead', 'load', 'p'], ['com', 'nbar', 'p']],
    heater: [['load', 'wh-l1', 'h'], ['l2', 'wh-l2', 'sh'], ['gbar', 'wh-g', 'g']],
    gfci: [['load', 'g-lh', 'h'], ['nbar', 'g-ln', 'n'], ['g-oh', 'rec-h', 'h'], ['g-on', 'rec-n', 'n'], ['gbar', 'gnut', 'g'], ['gnut', 'g-g', 'g'], ['gnut', 'g-bond', 'g'], ['gnut', 'rec-g', 'g'], ['gnut', 'rec-bond', 'g']],
    split: [['load', 'hnut', 'h'], ['hnut', 'sw-a', 'h'], ['hnut', 's-top', 'h'], ['sw-b', 's-bot', 'sh'], ['nbar', 's-n', 'n'], ['gbar', 'gnut', 'g'], ['gnut', 'sw-g', 'g'], ['gnut', 'sw-bond', 'g'], ['gnut', 's-g', 'g'], ['gnut', 's-bond', 'g']],
    fourway: [['load', 'a-com', 'h'], ['a-t1', 'f-i1', 'sh'], ['a-t2', 'f-i2', 'h'], ['f-o1', 'b-t1', 'sh'], ['f-o2', 'b-t2', 'h'], ['b-com', 'lamp-h', 'h'], ['nbar', 'lamp-n', 'n'],
      ['gbar', 'gnut', 'g'], ['gnut', 'a-g', 'g'], ['gnut', 'f-g', 'g'], ['gnut', 'b-g', 'g'], ['gnut', 'lamp-g', 'g']],
    receptacle: [['load', 'rec-h', 'h'], ['nbar', 'rec-n', 'n'], ['gbar', 'gnut', 'g'], ['gnut', 'rec-g', 'g'], ['gnut', 'rec-bond', 'g']],
    single: [['load', 'sw-a', 'h'], ['sw-b', 'lamp-h', 'h'], ['nbar', 'lamp-n', 'n'], ['gbar', 'gnut', 'g'], ['gnut', 'sw-g', 'g'], ['gnut', 'sw-bond', 'g'], ['gnut', 'lamp-g', 'g']],
    threeway: [['load', 'a-com', 'h'], ['a-t1', 'b-t1', 'sh'], ['a-t2', 'b-t2', 'h'], ['b-com', 'lamp-h', 'h'], ['nbar', 'lamp-n', 'n'],
      ['gbar', 'gnut', 'g'], ['gnut', 'a-g', 'g'], ['gnut', 'b-g', 'g'], ['gnut', 'lamp-g', 'g']],
    dimmer: [['load', 'd-a', 'h'], ['d-b', 'lamp-h', 'h'], ['nbar', 'lamp-n', 'n'], ['gbar', 'gnut', 'g'], ['gnut', 'd-g', 'g'], ['gnut', 'lamp-g', 'g']]
  };
  function state(kind, edges, opts) {
    const b = board(kind), o = opts || {};
    const parts = clone(b.parts);
    if (o.breaker) parts[0].breaker = o.breaker;
    if (o.set) o.set(parts);
    const wires = edges.map((e, i) => Object.assign({ id: 'w' + (i + 1), a: b.port[e[0]], b: b.port[e[1]], c: e[2] }, e[3] || {}));
    return { parts, wires };
  }
  const withMeter = (st, x, y) => { st = clone(st); st.parts.push({ id: st.parts.length + 1, type: 'housemeter', x: x || 920, y: y || 560, rot: 0, mode: 'V', label: 'Multimeter · click to turn dial' }); return st; };
  /* meter helpers for goals */
  const on = (d, type, k) => d && d.type === type && d.k === k;
  const probe = (m, A, B) => (on(m.a, A[0], A[1]) && on(m.b, B[0], B[1])) || (on(m.a, B[0], B[1]) && on(m.b, A[0], A[1]));
  const reading = (s, A, B, test) => (H(s).meters || []).some(m => probe(m, A, B) && test(m));
  const volts = v => m => m.mode === 'V' && m.v !== null && Math.abs(m.v - v) < 5;
  const P = { load: ['panel', 0], nbar: ['panel', 1], gbar: ['panel', 2] };
  const help = 'Pick a conductor in the toolbar (black = hot, red = switched hot/traveler, white = neutral, bare = ground), then drag from one terminal circle to another. Click the panel to switch the breaker. Select <b>Meter test lead</b> and drag from a meter jack (VΩ or COM) to the terminal you want to probe; click the meter to turn its dial. Click a wire, then Delete, to remove it.';

  function activity(id, title, goal, kind, start, answer, learn, tasks, quiz, extra) {
    const half = clone(answer); half.wires = half.wires.slice(0, Math.ceil(half.wires.length / 2)); half.parts[0].breaker = 'off';
    const demoOn = clone(answer);
    return Object.assign({
      id: 'house-' + id, title, goal, mins: 8, workbench: 'house', numbers: false, bench: true,
      body: '<p><b>Live-circuit trainer.</b> The breaker feeds 120 V. Wire it, energize it, and test it with the meter. A mistake that connects hot to neutral or ground trips the breaker, just as it would in a house.</p>',
      learn, help, hint: learn.slice(0, 2).join(' '), start, answer, tasks, quiz,
      demo: [
        { text: '<b>' + title + '.</b> ' + goal + ' Always start at the panel with the breaker <b>OFF</b>.', state: start, ms: 5500 },
        { text: 'Run each conductor from the panel: <b>black hot</b> from the breaker, <b>white neutral</b> from the neutral bar, <b>bare ground</b> from the ground bar.', state: half, ms: 6000 },
        { text: 'Finished and energized. Now <b>prove it with your meter</b>, then press <b>Try it yourself</b>.', state: demoOn, ms: 7000 }
      ]
    }, extra || {});
  }

  /* ---------- reading parts ---------- */
  const intro = read('1', 'How a branch circuit works', 'Follow the current from the breaker to the load and back.', [
    'Every circuit in this lesson starts at the <b>breaker panel</b> (load center). The <b>15 A breaker</b> connects the hot bus to one branch circuit and opens automatically on an overload or a short.',
    '<b>Hot (black)</b> leaves the breaker and carries current <i>to</i> the load. The switch, or dimmer, goes in the hot. <b>Neutral (white)</b> carries the current <i>back</i> to the neutral bar.',
    '<b>Equipment ground (bare/green)</b> runs to the ground bar and bonds every metal box, device yoke and fixture. It carries current only during a fault, long enough for the breaker to trip.',
    'In the main panel the neutral and ground bars are joined by the <b>main bonding jumper</b>. That is the only place they are joined. Everywhere downstream they stay separate.',
    'A <b>dead short</b> is hot touching neutral. A <b>ground fault</b> is hot touching the grounding path. Both let thousands of amps flow for a split second: an arc flash, molten copper, a loud bang, and the breaker trips.',
    '<b>1-way</b> is what electricians call a <b>single-pole</b> switch: one switch controls the light. Controlling one light from <b>two</b> places takes two <b>3-way</b> switches. In the UK these are called two-way switches.'
  ], [
    q('Which conductor should a switch interrupt?', ['Neutral (white)', 'Hot (black)', 'Equipment ground', 'The main bonding jumper'], 1, 'Switching the hot de-energizes the fixture when the switch is off. A switched neutral leaves the fixture live.'),
    q('When should the equipment ground carry current?', ['All the time', 'Only when a light is on', 'Only during a fault, until the breaker trips', 'Never, it is just for show'], 2, 'The ground is the fault path. Normal current returns on the neutral.'),
    q('What happens in real life when hot touches neutral?', ['The light gets brighter', 'Nothing, the breaker absorbs it', 'A dead short: arc flash, damage, and the breaker trips', 'The neutral becomes hot forever'], 2, 'The fault current is huge until the breaker opens. That is why you de-energize and test before you work.')
  ], { body: '<p><b>Lesson 5 · Panel → device → load → back.</b> Wire single-pole switches, 3-way switches, a dimmer and a receptacle from the breaker panel, test every circuit with a multimeter, and find faults before they find you.</p>' });

  const testing = read('2', 'Test before you touch', 'Use a multimeter the way a professional does.', [
    '<b>Live-dead-live:</b> prove your meter on a known live source, test the circuit you will work on, then prove the meter again. A dead meter shows 0 V on a live wire.',
    '<b>V~ (AC volts)</b> is for checking whether something is energized. In a 120 V branch circuit: hot to neutral ≈ 120 V, hot to ground ≈ 120 V, neutral to ground ≈ 0 V.',
    '<b>Ω (resistance/continuity)</b> is only for <b>de-energized</b> circuits. Use it to check that a switch opens and closes, and that hot is <i>not</i> shorted to neutral before you turn the breaker on.',
    'Hold both probes by the finger guards. Use a meter and leads rated for the job (CAT III for panels). Turning a breaker off is not proof: the label could be wrong, so <b>always measure</b>.',
    'On the workbench: select <b>Meter test lead</b>, drag from the meter\'s <b>VΩ</b> jack (red lead) to one point, then from <b>COM</b> (black lead) to the other. Click the meter to turn its dial.'
  ], [
    q('You turned the breaker off. What next before touching the wires?', ['Start working', 'Verify 0 V with a proven meter', 'Measure Ω on the live wires', 'Flip the switch twice'], 1, 'Verify absence of voltage with a meter you have proven works: live-dead-live.'),
    q('A good 120 V receptacle reads what between neutral and ground?', ['About 120 V', 'About 240 V', 'About 0 V', 'OL'], 2, 'Neutral and ground are bonded at the panel, so they are at about the same potential.'),
    q('When is Ω (continuity) mode used?', ['On energized circuits', 'Only on de-energized circuits', 'Only on batteries', 'To find 120 V'], 1, 'Resistance measurements must be made with the power off.')
  ]);

  /* ---------- activities ---------- */
  const meterStart = state('meter', [], { breaker: 'on' }), meterAns = state('meter', ANSWERS.meter, { breaker: 'on' });
  const panelTest = activity('panel-test', 'Measure the panel with your multimeter', 'Read hot-to-neutral, hot-to-ground and neutral-to-ground, then prove the breaker is off.', 'meter', meterStart, meterAns, [
    'The breaker is ON. Select <b>Meter test lead</b>. Drag from the meter\'s <b>VΩ</b> jack to the <b>15 A BREAKER</b> screw, then from <b>COM</b> to the <b>NEUTRAL BAR</b>. Read about 120 V.',
    'Move the black lead to the <b>GROUND BAR</b>: about 120 V again. Then probe neutral bar to ground bar: about 0 V, because they are bonded here.',
    'To move a lead, click it, press Delete and draw it again. Finally click the panel to switch the breaker <b>OFF</b> and measure breaker-to-neutral: 0 V proves it is dead.'
  ], [
    once('hn', 'Measure about 120 V from the breaker screw to the neutral bar.', (s, m) => { const ok = reading(s, P.load, P.nbar, volts(120)); if (ok) m.live = true; return ok; }),
    once('hg', 'Measure about 120 V from the breaker screw to the ground bar.', s => reading(s, P.load, P.gbar, volts(120))),
    once('ng', 'Measure about 0 V from the neutral bar to the ground bar.', s => reading(s, P.nbar, P.gbar, m => m.mode === 'V' && m.v === 0)),
    once('dead', 'Switch the breaker OFF and verify 0 V from the breaker screw to neutral.', (s, m) => !!m.live && H(s).breaker === 'off' && reading(s, P.load, P.nbar, m2 => m2.mode === 'V' && m2.v === 0))
  ], [q('Breaker screw to ground bar reads 0 V while hot to neutral reads 120 V. What is likely wrong?', ['Nothing', 'The ground path is open', 'The breaker is off', 'The meter is in Ω'], 1, 'Hot should read about 120 V to ground too. 0 V means the ground path is not connected.')], { mins: 6 });

  const recStart = state('receptacle', []), recAns = state('receptacle', ANSWERS.receptacle, { breaker: 'on' });
  const receptacle = activity('receptacle', 'Panel to receptacle', 'Wire a receptacle from the breaker and check it with a plug-in tester.', 'receptacle', recStart, recAns, [
    'Breaker <b>OFF</b> first. Run <b>black</b> from the 15 A breaker to the receptacle\'s <b>brass</b> screw and <b>white</b> from the neutral bar to the <b>silver</b> screw.',
    'Run <b>bare</b> from the ground bar to the ground wire nut, then pigtails to the receptacle\'s green screw and to the metal box bond screw.',
    'Switch the breaker ON. The yellow plug-in tester in the top outlet lights two amber lights for <b>CORRECT</b>. It also tells you open ground, open neutral or hot/neutral reversed.'
  ], [
    live('hot', 'Black from the breaker to the brass screw, white from the neutral bar to the silver screw (check with breaker ON).', s => ['Correct', 'Open ground'].includes(H(s).tester)),
    live('grounds', 'Ground bar → wire nut → receptacle green screw and box bond.', s => !!H(s).groundsOk),
    live('correct', 'Switch the breaker ON: the plug-in tester shows CORRECT.', s => H(s).tester === 'Correct' && H(s).ok)
  ], [q('The tester lights show HOT/NEUTRAL REVERSED. What do you fix?', ['Swap the black and white at the receptacle', 'Remove the ground', 'Replace the breaker', 'Nothing, it still works'], 0, 'Black belongs on brass and white on silver. Reversed polarity makes parts of plugged-in equipment live when they should not be.')]);

  const recTestStart = withMeter(recAns, 900, 330);
  const recTest = activity('receptacle-test', 'Test the receptacle with your meter', 'Prove the receptacle with three voltage readings.', 'receptacle', recTestStart, (() => { const a = clone(recTestStart); const b = board('receptacle'); a.wires.push({ id: 'w90', a: '4:0', b: b.port['rec-h'], c: 'p' }, { id: 'w91', a: '4:1', b: b.port['rec-n'], c: 'p' }); return a; })(), [
    'A plug-in tester is quick, but a meter gives numbers. Leads go on the receptacle screws: red on <b>brass</b>, black on <b>silver</b>: about 120 V.',
    'Brass to green (ground): about 120 V. Silver to green: about 0 V. If brass-to-ground reads 0 V while brass-to-silver reads 120 V, the ground is open.'
  ], [
    once('bs', 'Brass to silver: about 120 V.', s => reading(s, ['outletbox', 0], ['outletbox', 1], volts(120))),
    once('bg', 'Brass to green: about 120 V.', s => reading(s, ['outletbox', 0], ['outletbox', 2], volts(120))),
    once('sg', 'Silver to green: about 0 V.', s => reading(s, ['outletbox', 1], ['outletbox', 2], m => m.mode === 'V' && m.v === 0))
  ], [q('Brass to silver reads 120 V but brass to green reads 0 V. What is the problem?', ['Reversed polarity', 'Open ground', 'Open neutral', 'Nothing'], 1, 'Hot should read about 120 V to ground. 0 V means the equipment ground is not connected.')], { mins: 5 });

  const singleStart = state('single', []), singleAns = state('single', ANSWERS.single, { breaker: 'on', set: ps => { ps[1].closed = true; } });
  const single = activity('single-pole', 'Single-pole (1-way) switch from the panel', 'Breaker → switch → light → neutral bar, with every ground bonded.', 'single', singleStart, singleAns, [
    'Breaker OFF. <b>Black</b> from the breaker to one brass switch screw. From the other brass screw, a <b>black</b> switch leg to the light\'s <b>brass</b> screw.',
    '<b>White</b> from the neutral bar straight to the light\'s <b>silver</b> screw. The neutral never goes through a single-pole switch.',
    '<b>Bare</b> from the ground bar to the wire nut, then pigtails to the switch green screw, the box bond and the light\'s ground.',
    'Breaker ON, then click the switch: the light turns on and off. Try putting the switch in the white wire instead: the warning shows the fixture stays live when off.'
  ], [
    once('on', 'Breaker ON and flip the switch: the light turns ON.', (s, m) => { if (H(s).lit && !H(s).switchedNeutral) m.on = true; return !!m.on; }),
    once('off', 'Flip the switch again: the light turns OFF.', (s, m) => !!m.on && H(s).energized && !H(s).lit && !H(s).switchedNeutral),
    live('hot', 'The switch breaks the HOT (no live fixture when switched off).', s => H(s).energized && !H(s).switchedNeutral && H(s).lamps.length > 0 && (H(s).lit || H(s).controls.some(c => !c.closed))),
    live('grounds', 'Every green screw, box bond and fixture ground is on the ground bar.', s => !!H(s).groundsOk),
    live('clean', 'No warnings in the status bar after the light has worked.', (s, m) => H(s).ok && (H(s).lit || !!m.on))
  ], [q('With the switch OFF you measure 120 V from the light\'s brass screw to ground. What is wrong?', ['Nothing', 'The switch is in the neutral', 'The breaker is too small', 'The ground is too long'], 1, 'If the switch interrupts the neutral, the fixture stays energized even when the light is off.')]);

  const openStart = withMeter(state('single', ANSWERS.single.map((e, i) => i === 2 ? e.concat([{ open: true }]) : e), { breaker: 'on', set: ps => { ps[1].closed = true; } }), 1060, 520);
  const troubleshoot = activity('troubleshoot', 'Troubleshoot: the light will not come on', 'Use the meter to find a hidden open neutral, then repair it.', 'single', openStart, singleAns, [
    'The breaker is on and the switch is on, but the light is dark. Something is <b>open</b>. Don\'t guess: measure.',
    'Red lead on the light\'s <b>brass</b> screw, black lead on its <b>ground</b> screw: 120 V means hot is arriving. Now move the red lead to the light\'s <b>silver</b> screw: 120 V to ground on a neutral means the neutral is broken (you are reading hot back through the bulb filament).',
    'Turn the breaker OFF and verify 0 V. Then click the white neutral wire, delete it and run a new one from the neutral bar to the silver screw. Breaker ON.'
  ], [
    once('hot', 'Measure about 120 V from the light\'s brass screw to its ground screw.', s => reading(s, ['houselamp', 0], ['houselamp', 2], volts(120))),
    once('found', 'Measure the light\'s silver screw to ground: 120 V means the neutral is open.', (s, m) => { const ok = reading(s, ['houselamp', 1], ['houselamp', 2], volts(120)) && H(s).openWires > 0; if (ok) m.found = true; return !!m.found; }),
    once('dead', 'Before repairing, switch the breaker OFF and verify 0 V at the light\'s brass screw.', (s, m) => !!m.found && H(s).breaker === 'off' && reading(s, ['houselamp', 0], ['houselamp', 2], m2 => m2.mode === 'V' && m2.v === 0)),
    live('fixed', 'Replace the open neutral and switch the breaker ON: the light works with no warnings.', s => H(s).openWires === 0 && H(s).ok && H(s).lit)
  ], [q('The light\'s silver (neutral) screw reads 120 V to ground with the switch on and the lamp dark. Most likely?', ['Open neutral', 'Open hot', 'Bad ground', 'Breaker off'], 0, 'With the neutral open, hot passes through the cold filament to the neutral screw, so it reads full voltage to ground.')], { mins: 8 });
  troubleshoot.demo = [{ text: '<b>Troubleshoot.</b> Breaker on, switch on, light dark. Use the meter to find out why before you touch anything.', state: openStart, ms: 7000 }];

  const twStart = state('threeway', []), twAns = state('threeway', ANSWERS.threeway, { breaker: 'on' });
  const threeway = activity('three-way', 'Two 3-way switches (light from two places)', 'Control one light from switch A or switch B.', 'threeway', twStart, twAns, [
    'Breaker OFF. <b>Black</b> from the breaker to the dark <b>COMMON</b> screw on switch A. From switch B\'s <b>COMMON</b>, black to the light\'s brass screw.',
    'Connect the two <b>TRAVELER</b> screws of A to the two traveler screws of B. In a 14/3 cable the travelers are usually the <b>red</b> and the <b>black</b>.',
    '<b>White</b> from the neutral bar to the light\'s silver screw. Bare from the ground bar to the wire nut, then to both switches\' green screws and the light.',
    'A 3-way switch has no ON or OFF printed on it: it just swaps COMMON between the two travelers. Flip either switch and the light changes. Put the hot on a traveler instead of common and it only works in some positions.'
  ], [
    once('on', 'Breaker ON: get the light ON.', (s, m) => { if (H(s).lit) m.on = true; return !!m.on; }),
    once('a', 'Flip switch A and the light changes.', (s, m) => trackToggle(s, m, 0)),
    once('b', 'Flip switch B and the light changes.', (s, m) => trackToggle(s, m, 1)),
    live('grounds', 'Both switches and the light are grounded.', s => !!H(s).groundsOk),
    live('clean', 'No warnings in the status bar.', s => H(s).ok)
  ], [
    q('Which screw on a 3-way switch gets the incoming hot (or goes to the light)?', ['Either traveler', 'The dark COMMON screw', 'The green screw', 'None, it goes on the neutral'], 1, 'The common is the pivot point. The two brass travelers run between the switches.'),
    q('The light only works when switch A is up. Most likely cause?', ['The hot is landed on a traveler screw instead of common', 'The neutral is too long', 'The bulb is too bright', 'The ground is on the green screw'], 0, 'If the hot is on a traveler, the circuit only completes in some switch positions.')
  ], { mins: 10 });
  /* remembers which 3-way switch was flipped when the light changed state */
  function trackToggle(s, m, which) {
    const tw = (H(s).controls || []).filter(c => c.type === 'threeway' || c.type === 'fourway');
    if (tw.length >= 2 && H(s).energized && H(s).ok) {
      const pos = tw.map(c => c.pos), lit = !!H(s).lit;
      if (m.prev && m.prev.lit !== lit && m.prev.pos.length === pos.length) {
        const changed = pos.map((v, i) => v !== m.prev.pos[i]);
        if (changed.filter(Boolean).length === 1) m['t' + changed.indexOf(true)] = true;
      }
      m.prev = { pos, lit };
    } else m.prev = null;
    return !!m['t' + which];
  }

  const dimStart = state('dimmer', []), dimAns = state('dimmer', ANSWERS.dimmer, { breaker: 'on', set: ps => { ps[1].level = 3; } });
  const dimmer = activity('dimmer', 'Wire a dimmer', 'Breaker → dimmer → light, then fade it up and down.', 'dimmer', dimStart, dimAns, [
    'A single-pole dimmer is wired just like a single-pole switch: <b>black</b> from the breaker to one terminal, <b>black</b> switch leg from the other terminal to the light. Neutral goes straight to the light.',
    'Ground the dimmer\'s green screw and the light. Dimmers make heat; never exceed the dimmer\'s wattage rating and use bulbs marked dimmable.',
    'Click the dimmer to step it: off → low → medium → full. Many smart dimmers <b>do</b> need a neutral: always read the instructions for the actual device.'
  ], [
    once('full', 'Breaker ON and set the dimmer to full: the light is fully bright.', (s, m) => { if ((H(s).lamps || []).some(l => l.lit && l.level === 1)) m.full = true; return !!m.full; }),
    once('low', 'Dim it to low.', (s, m) => { if ((H(s).lamps || []).some(l => l.lit && l.level > 0 && l.level < 0.5)) m.low = true; return !!m.low; }),
    once('off', 'Turn it off with the dimmer.', (s, m) => !!m.low && H(s).energized && !H(s).lit && H(s).controls.some(c => c.type === 'dimmer' && c.level === 0)),
    live('clean', 'Grounds connected and no warnings.', s => H(s).groundsOk && !(H(s).warnings || []).length && H(s).energized)
  ], [q('Why use dimmable bulbs and stay within the dimmer\'s rating?', ['Looks only', 'Overloading or mismatched loads cause heat, flicker and failure', 'It saves copper', 'Dimmers need 240 V'], 1, 'Dimmers control power electronically and heat up. Mismatched or excessive loads can overheat them.')]);


  /* ---------- install a breaker ---------- */
  const instStart = state('install', []), instAns = state('install', ANSWERS.receptacle, { breaker: 'on', set: ps => { ps[0].installed = true; } });
  const install = activity('install-breaker', 'Install a breaker and land the circuit', 'Snap a 15 A breaker into the panel, then land hot, neutral and ground.', 'install', instStart, instAns, [
    'In a real panel you turn the <b>main breaker OFF</b> and test before you start. Even then, the service wires and main lugs at the top are <b>still live</b>. Never touch them.',
    'Click the empty slot to install the breaker: hook its back on the mounting rail, then press it firmly onto the bus stab. A new breaker should start OFF.',
    'Land the <b>black</b> on the breaker screw, the <b>white</b> on the neutral bar and the <b>bare</b> on the ground bar (here through a pigtail to the receptacle and box). Tighten each screw to the torque marked on the breaker and the bars.',
    'Label the panel directory with what the circuit feeds, then switch the breaker ON and check it with the plug-in tester.'
  ], [
    once('install', 'Click the empty slot to install the breaker.', s => !!H(s).installed),
    live('wired', 'Black on the breaker, white on the neutral bar, bare on the ground bar, all reaching the receptacle.', s => ['Correct', 'Open ground'].includes(H(s).tester) || (H(s).installed && !H(s).energized && !H(s).shortNow && s.wires >= 5)),
    live('correct', 'Switch the new breaker ON: the plug-in tester shows CORRECT.', s => H(s).tester === 'Correct' && H(s).ok)
  ], [q('You turned the main breaker off. Which parts of the panel can still be live?', ['None', 'The neutral bar only', 'The service conductors and main lugs feeding the main breaker', 'Only the branch breakers'], 2, 'The utility side of the main breaker stays energized. Only the utility can de-energize it.')]);

  /* ---------- GFCI ---------- */
  const gStart = state('gfci', []), gAns = state('gfci', ANSWERS.gfci, { breaker: 'on', set: ps => { ps[1].tripped = false; } });
  const allOutlets = (s, r) => (H(s).outlets || []).length > 0 && H(s).outlets.every(o => o.result === r);
  const gfci = activity('gfci', 'Wire a GFCI that protects the next outlet', 'Supply on LINE, downstream receptacle on LOAD, then TEST and RESET.', 'gfci', gStart, gAns, [
    'A <b>GFCI</b> compares the current going out on the hot with the current coming back on the neutral. If more than about 5 mA is missing (leaking through a person or water), it trips in a fraction of a second.',
    'The panel feed goes on the <b>LINE</b> screws: black to LINE brass, white to LINE silver. The cable to the next receptacle goes on <b>LOAD</b>. Everything on LOAD is GFCI-protected too.',
    'Ground both the GFCI and the downstream receptacle and their boxes. New GFCIs come <b>tripped</b>: switch the breaker ON, then click the GFCI to press RESET.',
    'Click it again to press TEST: both outlets go dead. Curious? Run a hot wire from LOAD to the ground wire nut: the GFCI trips instead of the breaker.'
  ], [
    live('line', 'Panel feed on the GFCI LINE screws, downstream receptacle on LOAD.', s => (H(s).gfcis || []).some(g => g.armed) || (!H(s).energized && s.wires >= 4)),
    once('reset', 'Breaker ON, press RESET: the GFCI and the downstream receptacle both test CORRECT.', (s, m) => { if (H(s).ok && allOutlets(s, 'Correct')) m.reset = true; return !!m.reset; }),
    once('test', 'Press TEST: both outlets lose power.', (s, m) => { if (m.reset && H(s).energized && (H(s).gfcis || []).some(g => g.tripped) && allOutlets(s, 'off')) m.test = true; return !!m.test; }),
    once('again', 'Press RESET to restore power.', (s, m) => !!m.test && allOutlets(s, 'Correct')),
    live('grounds', 'Both devices and both boxes are grounded.', s => !!H(s).groundsOk)
  ], [
    q('Which screws get the cable coming from the panel?', ['LOAD', 'LINE', 'Either', 'Green'], 1, 'Supply goes on LINE. LOAD feeds downstream outlets that you want protected.'),
    q('How much leakage current trips a GFCI for personnel protection?', ['About 5 mA', '15 A', '1 A', '240 V'], 0, 'Class A GFCIs trip at about 4 to 6 mA, low enough to protect a person.')
  ], { mins: 10 });

  const gRevEdges = [['load', 'g-oh', 'h'], ['nbar', 'g-on', 'n'], ['g-lh', 'rec-h', 'h'], ['g-ln', 'rec-n', 'n'], ['gbar', 'gnut', 'g'], ['gnut', 'g-g', 'g'], ['gnut', 'g-bond', 'g'], ['gnut', 'rec-g', 'g'], ['gnut', 'rec-bond', 'g']];
  const gRevStart = state('gfci', gRevEdges, { breaker: 'on' });
  const gfciFix = activity('gfci-fix', 'Troubleshoot: the GFCI will not reset', 'Find the LINE/LOAD mix-up and fix it.', 'gfci', gRevStart, gAns, [
    'A customer says the bathroom GFCI will not reset. Someone landed the panel feed on <b>LOAD</b> and the downstream cable on <b>LINE</b>.',
    'Modern GFCIs refuse to reset when they are fed from LOAD. That is a safety feature: fed backwards, the outlet could be live but unprotected.',
    'Switch the breaker OFF, move the panel feed to LINE and the downstream cable to LOAD, switch the breaker back ON and press RESET.'
  ], [
    once('try', 'With the breaker ON, click the GFCI to try RESET: it will not reset.', (s, m) => { if (H(s).energized && (H(s).gfcis || []).some(g => g.tripped && !g.armed)) m.tried = true; return !!m.tried; }),
    once('off', 'Switch the breaker OFF before moving any wires.', (s, m) => { if (m.tried && H(s).breaker === 'off') m.off = true; return !!m.off; }),
    live('fixed', 'Feed on LINE, downstream on LOAD, breaker ON and RESET: both outlets CORRECT.', s => H(s).ok && allOutlets(s, 'Correct'))
  ], [q('A GFCI will not reset and has no power on its face. A likely cause?', ['Supply landed on LOAD instead of LINE', 'Too many grounds', 'The breaker is too big', 'The box is metal'], 0, 'With the supply on LOAD, the GFCI cannot latch. Check LINE/LOAD and that LINE is actually powered.')], { mins: 6 });
  gfciFix.demo = [{ text: '<b>Will not reset.</b> The feed is on LOAD. Try RESET, then turn the breaker off and move the feed to LINE.', state: gRevStart, ms: 7000 }];

  /* ---------- half-switched receptacle ---------- */
  const spStart = state('split', []), spAns = state('split', ANSWERS.split, { breaker: 'on', set: ps => { ps[1].closed = true; ps[2].tabBroken = true; } });
  const outlet = (s, face) => ((H(s).outlets || []).find(o => o.face === face) || {}).result;
  const swOpen = s => (H(s).controls || []).some(c => c.type === 'devicebox' && !c.closed), swClosed = s => (H(s).controls || []).some(c => c.type === 'devicebox' && c.closed);
  const split = activity('half-switched', 'Half-switched receptacle', 'Top outlet always on, bottom outlet controlled by the wall switch.', 'split', spStart, spAns, [
    'Common in living rooms: a lamp plugged into the bottom outlet turns on from the wall switch, and the top outlet always has power.',
    'Click the receptacle to <b>break the brass tab</b> between the two brass screws. That separates the top and bottom hots. Leave the silver (neutral) tab alone.',
    'Splice the panel <b>black</b> in the hot wire nut with two pigtails: one to the <b>top brass</b> screw, one to the switch. A <b>red</b> switch leg goes from the switch to the <b>bottom brass</b> screw.',
    '<b>White</b> from the neutral bar to the silver screw, and ground everything through the ground wire nut.'
  ], [
    live('tab', 'Break the brass tab on the receptacle.', s => !!H(s).tabBroken),
    once('top', 'Switch OFF: the top outlet still tests CORRECT.', s => swOpen(s) && outlet(s, 'top') === 'Correct' && H(s).tabBroken),
    once('bottom', 'Switch ON: the bottom outlet tests CORRECT.', (s, m) => { if (swClosed(s) && outlet(s, 'bottom') === 'Correct' && H(s).tabBroken) m.b = true; return !!m.b; }),
    once('bottomoff', 'Switch OFF again: the bottom outlet goes dead.', (s, m) => !!m.b && swOpen(s) && outlet(s, 'bottom') === 'off'),
    live('clean', 'Grounds connected and no warnings with the switch ON.', s => H(s).groundsOk && (H(s).ok || swOpen(s) && !(H(s).warnings || []).length))
  ], [q('Why break the tab on the brass (hot) side only?', ['It looks better', 'So the top and bottom outlets can have separate hots while sharing the neutral', 'To remove the ground', 'To make it 240 V'], 1, 'Breaking the hot-side tab splits the two hots. On a single circuit the neutral stays shared, so its tab stays intact.')], { mins: 9 });

  /* ---------- 4-way switches ---------- */
  const fwStart = state('fourway', []), fwAns = state('fourway', ANSWERS.fourway, { breaker: 'on' });
  const fourway = activity('four-way', '4-way switch (light from three places)', 'Add a 4-way between two 3-ways so three switches control one light.', 'fourway', fwStart, fwAns, [
    'For three or more locations: a <b>3-way</b> at each end and a <b>4-way</b> for every location in between. The hot goes to 3-way A\'s COMMON; 3-way B\'s COMMON goes to the light.',
    'Run the two travelers from 3-way A to the 4-way <b>IN</b> screws, and from the 4-way <b>OUT</b> screws on to 3-way B\'s travelers. The 4-way either passes the travelers straight through or crosses them.',
    'Check the device: on many 4-ways the IN pair and OUT pair are the two screws of the same color, but some are marked differently. Neutral goes straight to the light; ground everything.'
  ], [
    once('on', 'Breaker ON: get the light ON.', (s, m) => { if (H(s).lit) m.on = true; return !!m.on; }),
    once('a', 'Flip 3-way A and the light changes.', (s, m) => trackToggle(s, m, 0)),
    once('f', 'Flip the 4-way and the light changes.', (s, m) => trackToggle(s, m, 1)),
    once('b', 'Flip 3-way B and the light changes.', (s, m) => trackToggle(s, m, 2)),
    live('clean', 'All grounds connected and no warnings.', s => H(s).ok)
  ], [q('How many 4-way switches are needed to control a light from five places?', ['One', 'Two', 'Three', 'Five'], 2, 'Two 3-ways for the ends plus a 4-way for each of the three middle locations.')], { mins: 10 });

  /* ---------- 240 V appliance circuit ---------- */
  const htStart = state('heater', []), htAns = (() => { const a = state('heater', ANSWERS.heater, { breaker: 'on' }); a.wires.push({ id: 'w90', a: '3:0', b: '2:0', c: 'p' }, { id: 'w91', a: '3:1', b: '2:1', c: 'p' }); return a; })();
  const heater = activity('water-heater', '240 V water heater on a double-pole breaker', 'Feed a 240 V appliance from both hot legs and prove it with your meter.', 'heater', htStart, htAns, [
    'A <b>double-pole breaker</b> takes two spaces and connects to both hot legs of the panel: <b>L1</b> and <b>L2</b>. Each leg is 120 V to neutral; between them is <b>240 V</b>.',
    'A water heater is a pure 240 V load: it needs L1, L2 and the equipment ground. No neutral. In a 10/2 cable the white is used as the second hot, so <b>re-identify it</b> with red or black tape at both ends.',
    'Here the conductor is sized for the 30 A breaker (in real life the size comes from the nameplate and the code tables). Run L1 and L2 to the heater\'s L1/L2 screws and the bare to its ground.',
    'Breaker ON, then prove it: L1 to L2 ≈ 240 V, L1 to ground ≈ 120 V. Wire it hot-to-neutral by mistake and it only gets 120 V: a quarter of the heat.'
  ], [
    once('heat', 'Breaker ON: the heater is HEATING on 240 V.', s => (H(s).heaters || []).some(h => h.run === 240)),
    once('l1l2', 'Measure about 240 V between the heater\'s L1 and L2 screws.', s => reading(s, ['waterheater', 0], ['waterheater', 1], volts(240))),
    once('l1g', 'Measure about 120 V from L1 to the heater\'s ground screw.', s => reading(s, ['waterheater', 0], ['waterheater', 2], volts(120))),
    live('clean', 'Ground connected, no white conductor used as a hot without re-identifying it, and no warnings.', s => H(s).ok && (H(s).heaters || []).some(h => h.run === 240))
  ], [
    q('What voltage is between L1 and L2 in a typical home panel?', ['120 V', '208 V', '240 V', '0 V'], 2, 'The two legs of the split-phase service are 240 V apart. Each is 120 V to neutral.'),
    q('A 240 V heater wired from one hot leg and the neutral will...', ['Heat normally', 'Heat at about a quarter of its power', 'Heat twice as fast', 'Be fine because it is grounded'], 1, 'Half the voltage gives a quarter of the power for a resistive heater, so it barely heats.')
  ], { mins: 8 });

  /* fault drill: the switch was landed across hot and neutral. Closing it is a dead short. */
  const shortEdges = [['load', 'sw-a', 'h'], ['nbar', 'sw-b', 'n'], ['nbar', 'lamp-n', 'n'], ['gbar', 'gnut', 'g'], ['gnut', 'sw-g', 'g'], ['gnut', 'sw-bond', 'g'], ['gnut', 'lamp-g', 'g']];
  const shortStart = withMeter(state('short', shortEdges, { breaker: 'off', set: ps => { ps[1].closed = true; } }), 1060, 520);
  const shortAns = (() => { const a = withMeter(singleAns, 1060, 520); return a; })();
  const faultDrill = activity('find-the-short', 'Find the short before you energize', 'A helper wired this switch. Check it with Ω before you turn the breaker on.', 'short', shortStart, shortAns, [
    'Someone landed the <b>white neutral</b> on the switch instead of the light. With the switch ON, hot goes straight into neutral: a <b>dead short</b>.',
    'With the breaker <b>OFF</b>, click the meter to <b>Ω</b>. Probe the <b>15 A breaker</b> screw and the <b>neutral bar</b>. About 0 Ω means hot and neutral are connected: <b>do not energize</b>.',
    'Fix it: the switch\'s second brass screw goes to the light\'s brass screw with a black switch leg. Re-test: now you read the bulb (about 18 Ω) or OL, not 0 Ω. Then energize.',
    'Curious? Turn the breaker on before fixing it and watch what happens. In real life that is an arc flash that can burn you and the breaker trips. Fix the wiring, then reset the breaker: tripped → OFF → ON.'
  ], [
    once('found', 'Breaker OFF, meter on Ω: breaker screw to neutral bar reads about 0 Ω (short!).', (s, m) => { const ok = H(s).breaker !== 'on' && reading(s, P.load, P.nbar, x => x.mode === 'R' && x.ohm === 'short'); if (ok) m.found = true; return !!m.found; }),
    once('retest', 'Fix the wiring, then re-test with the switch ON: no longer 0 Ω.', (s, m) => !!m.found && !H(s).shortNow && H(s).controls.some(c => c.closed) && reading(s, P.load, P.nbar, x => x.mode === 'R' && (x.ohm === 'load' || x.ohm === 'open'))),
    live('lit', 'Energize: breaker ON, switch ON, light on with no warnings.', s => H(s).ok && H(s).lit)
  ], [q('Before energizing a new circuit, breaker screw to neutral bar reads 0 Ω with the switch on. What does it mean?', ['Perfect circuit', 'A short between hot and neutral', 'An open ground', 'The meter is broken'], 1, 'A healthy circuit reads the load (or OL with switches off), never 0 Ω between hot and neutral.')], { mins: 8 });
  faultDrill.demo = [
    { text: '<b>Find the short.</b> The neutral is landed on the switch. Breaker is OFF. Test with Ω before energizing.', state: shortStart, ms: 6500 },
    { text: 'If you energize this anyway: <b>BANG</b>. Arc flash at the switch, the conductor scorches and the breaker trips.', state: (() => { const s = clone(shortStart); s.parts[0].breaker = 'on'; return s; })(), ms: 6500 },
    { text: 'Fixed: the switch leg goes to the light. Re-test, then energize.', state: (() => { const s = clone(shortAns); s.parts[0].breaker = 'on'; s.parts[1].closed = true; return s; })(), ms: 6000 }
  ];

  const wrap = read('9', 'What really happens when it is wired wrong', 'Connect the simulator\'s warnings to real consequences.', [
    '<b>Dead short (hot to neutral):</b> a flash and a bang, melted copper and scorched insulation. The breaker trips in a fraction of a second. Don\'t reset it again and again; find the fault first.',
    '<b>Ground fault (hot to ground or a metal box):</b> also trips the breaker <i>if</i> the ground path is intact. If the ground is missing, the metal stays energized and the next person who touches it becomes the path.',
    '<b>Switched neutral:</b> the light turns off, but the fixture is still live. Someone changing the bulb can get shocked.',
    '<b>Reversed polarity:</b> the bulb screw shell or an appliance chassis is hot. It works, so it goes unnoticed until someone gets shocked.',
    '<b>Open neutral:</b> nothing works, yet the neutral reads 120 V to ground. On shared neutrals it can send high voltage to other loads.',
    'GFCI receptacles/breakers cut power when current leaks to ground (shock protection). AFCI breakers detect dangerous arcing (fire protection). The local code decides where each is required.'
  ], [
    q('The breaker trips the moment you reset it. What should you do?', ['Keep resetting it', 'Tape the handle ON', 'Turn it off, test and find the fault', 'Install a bigger breaker'], 2, 'A breaker that trips immediately is reporting a fault. Upsizing it removes the protection.'),
    q('Which mistake leaves a light fixture energized when the switch is off?', ['Switching the neutral', 'Grounding the box', 'Using a wire nut', 'Using a 15 A breaker'], 0, 'The switch must interrupt the hot.'),
    q('Why is a missing equipment ground dangerous?', ['It wastes power', 'A fault cannot trip the breaker and metal parts can stay live', 'It makes lights flicker', 'It reverses polarity'], 1, 'The ground gives fault current a low-resistance path so the breaker trips.')
  ]);

  COURSE.add({
    id: 'house', title: 'Wiring circuits from the panel',
    blurb: 'Start at the breaker panel: install a breaker, wire receptacles, GFCIs, a half-switched outlet, single-pole, 3-way and 4-way switches, a dimmer and a 240 V water heater. Test everything with a multimeter. Mistakes trip the breaker.',
    parts: [intro, testing, panelTest, install, receptacle, recTest, gfci, gfciFix, split, single, troubleshoot, threeway, fourway, dimmer, heater, faultDrill, wrap]
  });
})();
