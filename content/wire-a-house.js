/* Lesson 6: wire a two-story one-family house in New York City, room by room.
   Follows the 2025 NYC Electrical Code (the 2020 NEC with NYC amendments, in effect since Dec 21, 2025).
   Every activity starts at a panel. The floor plan lights up rooms as their activities are finished.
   Teaching model only: the approved DOB plans, the inspector and your instructor have the final word. */
(function () {
  'use strict';
  const clone = v => JSON.parse(JSON.stringify(v));
  const q = (question, options, answer, why) => ({ q: question, o: options, a: answer, why });
  const live = (id, text, check) => ({ id, text, check, live: true });
  const once = (id, text, check) => ({ id, text, check });
  const H = s => s.house || {};

  /* ---------- floor plan: rooms light up when their activities are done ---------- */
  const ROOMS = [
    // [floor, label, x, y, w, h, activity ids]
    ['Basement', 'Service & grounding', 10, 30, 150, 80, ['service']],
    ['Basement', 'Laundry', 160, 30, 110, 80, ['laundry']],
    ['Basement', 'Unfinished basement', 10, 110, 260, 70, ['inspection']],
    ['1st floor', 'Living room', 10, 30, 150, 90, ['living']],
    ['1st floor', 'Kitchen', 160, 30, 110, 90, ['kitchen', 'range']],
    ['1st floor', 'Front entry', 10, 120, 90, 60, ['doorbell']],
    ['1st floor', 'Garage', 100, 120, 170, 60, ['garage']],
    ['2nd floor', 'Bedroom', 10, 30, 130, 90, ['bedroom', 'ac']],
    ['2nd floor', 'Bathroom', 140, 30, 130, 70, ['bath']],
    ['2nd floor', 'Hallway & stairs', 140, 100, 130, 80, ['smoke']],
    ['2nd floor', 'Bedrooms 2 & 3', 10, 120, 130, 60, ['bedroom', 'ac']]
  ];
  function roomDone(ids) {
    let prog = {}; try { prog = JSON.parse(localStorage.getItem('circuitlab:progress') || '{}'); } catch (e) { /* no storage */ }
    return ids.every(id => { const part = LESSON_PARTS.find(p => p.id === 'house6-' + id); const g = prog['house6-' + id]; return part && g && part.tasks.every(t => g.tasks && g.tasks[t.id]); });
  }
  let LESSON_PARTS = [];
  function floorPlan() {
    const floors = ['Basement', '1st floor', '2nd floor'];
    let doneCount = 0;
    const svg = floors.map((f, i) => {
      let h = '<g transform="translate(' + (i * 290) + ',0)"><text class="fp-floor" x="140" y="18">' + f.toUpperCase() + '</text><rect class="fp-outline" x="6" y="26" width="268" height="158" rx="4"/>';
      ROOMS.filter(r => r[0] === f).forEach(r => {
        const done = roomDone(r[6]); if (done) doneCount++;
        h += '<rect class="fp-room' + (done ? ' done' : '') + '" x="' + r[2] + '" y="' + r[3] + '" width="' + r[4] + '" height="' + r[5] + '"/>';
        h += '<text class="fp-name" x="' + (r[2] + r[4] / 2) + '" y="' + (r[3] + r[5] / 2 - 2) + '">' + r[1] + '</text><text class="fp-state' + (done ? ' done' : '') + '" x="' + (r[2] + r[4] / 2) + '" y="' + (r[3] + r[5] / 2 + 12) + '">' + (done ? '💡 wired & tested' : 'not wired yet') + '</text>';
      });
      return h + '</g>';
    }).join('');
    return '<figure class="floorplan"><svg viewBox="0 0 870 190" role="img" aria-label="House floor plan showing which rooms are wired">' + svg + '</svg><figcaption>Your house: ' + doneCount + ' of ' + ROOMS.length + ' areas wired and tested. Finish a room\'s activities to light it up.</figcaption></figure>';
  }

  /* ---------- workbench layouts ---------- */
  function board(kind) {
    const parts = [], port = {};
    const add = (type, x, y, names, label, extra) => {
      const p = Object.assign({ id: parts.length + 1, type, x, y, rot: 0, label }, extra || {});
      if (type === 'wireconnector') p.ports = names;
      names.forEach((n, k) => { if (n) port[n] = p.id + ':' + k; }); parts.push(p); return p;
    };
    const nut = (n, x, y, label) => add('wireconnector', x, y, [n], label);
    const PANEL = ['load', 'nbar', 'gbar'], AFCI = ['load', 'nbar', 'gbar', 'brkn'], DP = ['load', 'nbar', 'gbar', 'l2'];
    const meter = (x, y) => add('housemeter', x, y, ['vlead', 'com'], 'Multimeter · click to turn dial', { mode: 'V' });
    if (kind === 'service') {
      add('servicepanel', 470, 360, ['sp-l1', 'sp-nb', 'sp-gb', 'sp-l2'], 'Main service panel · 100 A', { breaker: 'off', mbj: false });
      add('meterbase', 150, 150, ['mb-l1', 'mb-l2', 'mb-n'], 'Utility meter · always live');
      add('groundrod', 170, 660, ['rod1'], 'Ground rod 1');
      add('groundrod', 320, 660, ['rod2'], 'Ground rod 2 · 6 ft+ away');
      add('waterpipe', 760, 640, ['pipe'], 'Water service');
      meter(820, 330);
    }
    if (kind === 'bedroom') {
      add('panelafci', 170, 330, AFCI, 'Panel · 15 A AFCI breaker', { breaker: 'off', amps: 15 });
      add('devicebox', 540, 200, ['sw-a', 'sw-b', 'sw-g', 'sw-bond'], 'Bedroom switch · click to flip');
      add('houselamp', 880, 210, ['lamp-h', 'lamp-n', 'lamp-g'], 'Ceiling light');
      add('outletbox', 880, 560, ['rec-h', 'rec-n', 'rec-g', 'rec-bond'], 'Bedroom receptacle (tamper-resistant)', { plugsOk: ['lamp', 'heater'] });
      nut('hnut', 420, 470, 'Hot wire nut'); nut('nnut', 560, 470, 'Neutral wire nut'); nut('gnut', 640, 640, 'Ground wire nut');
    }
    if (kind === 'ac') {
      add('panel', 170, 330, PANEL, 'Panel · A/C circuit breaker', { breaker: 'on', amps: 30, ampsSwap: true });
      add('outletbox', 640, 260, ['rec-h', 'rec-n', 'rec-g', 'rec-bond'], 'A/C receptacle (NYC 210.52(J))', { plugsOk: ['ac', 'heater'], plugs: ['ac', 'heater'] });
      nut('gnut', 520, 560, 'Ground wire nut');
    }
    if (kind === 'living') {
      add('panelafci', 170, 330, AFCI, 'Panel · 15 A AFCI breaker', { breaker: 'off', amps: 15 });
      add('threeway', 470, 200, ['a-t1', 'a-t2', 'a-com', 'a-g'], '3-way at front door · click');
      add('threeway', 790, 200, ['b-t1', 'b-t2', 'b-com', 'b-g'], '3-way at kitchen door · click');
      add('houselamp', 1100, 210, ['lamp-h', 'lamp-n', 'lamp-g'], 'Living room ceiling light');
      add('outletbox', 790, 560, ['rec-h', 'rec-n', 'rec-g', 'rec-bond'], 'Living room receptacle', { plugsOk: ['lamp', 'heater'] });
      nut('hnut', 420, 480, 'Hot wire nut'); nut('nnut', 560, 640, 'Neutral wire nut'); nut('gnut', 980, 470, 'Ground wire nut');
    }
    if (kind === 'kitchen') {
      add('panelafci', 170, 330, AFCI, 'Panel · 20 A dual-function (AFCI + GFCI)', { breaker: 'off', amps: 20, dual: true });
      add('outletbox', 600, 240, ['r1-h', 'r1-n', 'r1-g', 'r1-bond'], 'Countertop receptacle 1', { plugsOk: ['toaster', 'microwave', 'kettle'] });
      add('outletbox', 940, 240, ['r2-h', 'r2-n', 'r2-g', 'r2-bond'], 'Countertop receptacle 2', { plugsOk: ['toaster', 'microwave', 'kettle'] });
      nut('hnut', 440, 520, 'Hot wire nut'); nut('nnut', 600, 560, 'Neutral wire nut'); nut('gnut', 780, 600, 'Ground wire nut');
    }
    if (kind === 'range') {
      add('panel240', 170, 330, DP, 'Panel · 50 A 2-pole breaker', { breaker: 'off', amps: 50 });
      add('range', 620, 330, ['rg-l1', 'rg-l2', 'rg-n', 'rg-g'], 'Range · 240/120 V');
      meter(930, 420);
    }
    if (kind === 'bath') {
      add('panel', 170, 330, PANEL, 'Panel · 20 A bathroom circuit', { breaker: 'off', amps: 20 });
      add('gfci', 540, 220, ['g-lh', 'g-ln', 'g-oh', 'g-on', 'g-g', 'g-bond'], 'Vanity GFCI receptacle · click TEST/RESET', { tripped: true });
      add('devicebox', 840, 220, ['sw-a', 'sw-b', 'sw-g', 'sw-bond'], 'Light & fan switch · click to flip');
      add('houselamp', 1130, 200, ['lamp-h', 'lamp-n', 'lamp-g'], 'Vanity light');
      add('fan', 1130, 470, ['fan-h', 'fan-n', 'fan-g'], 'Exhaust fan');
      nut('hnut', 420, 500, 'Hot wire nut'); nut('snut', 980, 360, 'Switched-hot wire nut'); nut('nnut', 640, 520, 'Neutral wire nut'); nut('gnut', 840, 620, 'Ground wire nut');
    }
    if (kind === 'smoke') {
      add('panelafci', 170, 330, AFCI, 'Panel · 15 A AFCI (hall lights & alarms)', { breaker: 'off', amps: 15 });
      add('smokealarm', 520, 260, ['a1-b', 'a1-w', 'a1-r'], 'Hallway alarm · click TEST');
      add('smokealarm', 800, 260, ['a2-b', 'a2-w', 'a2-r'], 'Bedroom 1 alarm');
      add('smokealarm', 1080, 260, ['a3-b', 'a3-w', 'a3-r'], 'Bedroom 2 alarm');
    }
    if (kind === 'laundry') {
      add('panel240', 170, 330, DP, 'Panel · 30 A 2-pole dryer breaker', { breaker: 'off', amps: 30, gfciSwap: true });
      add('dryer', 620, 330, ['dr-l1', 'dr-l2', 'dr-n', 'dr-g'], 'Dryer on a 14-30 receptacle', { needGfci: true });
      meter(910, 420);
    }
    if (kind === 'garage') {
      add('panel240', 170, 330, DP, 'Main panel · 60 A 2-pole feeder breaker', { breaker: 'off', amps: 60 });
      add('subpanel', 560, 330, ['sp-l1', 'sp-l2', 'sp-nb', 'sp-gb', 'sp-brk'], 'Garage subpanel · click its 20 A breaker', { breaker: 'off', bonded: true, amps: 20 });
      add('gfci', 900, 220, ['g-lh', 'g-ln', 'g-oh', 'g-on', 'g-g', 'g-bond'], 'Garage GFCI · click TEST/RESET', { tripped: true, plugsOk: ['heater', 'lamp'] });
      add('outletbox', 1200, 220, ['out-h', 'out-n', 'out-g', 'out-bond'], 'Outdoor weather-resistant receptacle');
      nut('gnut', 1000, 560, 'Ground wire nut');
    }
    if (kind === 'doorbell') {
      add('panel', 170, 330, PANEL, 'Panel · 15 A lighting circuit', { breaker: 'off', amps: 15 });
      add('xfmr', 520, 300, ['xf-b', 'xf-w', 'xf-g', 'xf-a', 'xf-c'], 'Doorbell transformer on a junction box');
      add('bellbtn', 820, 130, ['btn-1', 'btn-2'], 'Front door button · click');
      add('chime', 840, 470, ['ch-t', 'ch-f'], 'Chime in the hallway');
      meter(1080, 300);
    }
    if (kind === 'inspection') {
      add('panel', 170, 330, PANEL, 'Panel · 20 A basement circuit', { breaker: 'on', amps: 20, gfciSwap: true });
      add('devicebox', 520, 200, ['sw-a', 'sw-b', 'sw-g', 'sw-bond'], 'Basement light switch', { closed: true });
      add('houselamp', 860, 200, ['lamp-h', 'lamp-n', 'lamp-g'], 'Basement light');
      add('outletbox', 860, 540, ['rec-h', 'rec-n', 'rec-g', 'rec-bond'], 'Unfinished-basement receptacle', { needGfci: true });
      nut('hnut', 420, 480, 'Hot wire nut'); nut('nnut', 600, 470, 'Neutral wire nut'); nut('gnut', 640, 640, 'Ground wire nut');
    }
    return { parts, port };
  }
  /* edges: [from, to, colour, AWG or 0, extra] */
  const ANSWERS = {
    service: [['mb-l1', 'sp-l1', 'h', 0], ['mb-l2', 'sp-l2', 'sh', 0], ['mb-n', 'sp-nb', 'n', 0], ['sp-gb', 'rod1', 'g', 0], ['rod1', 'rod2', 'g', 0], ['sp-gb', 'pipe', 'g', 0], ['vlead', 'sp-l1', 'p'], ['com', 'sp-l2', 'p']],
    bedroom: [['load', 'hnut', 'h', 14], ['hnut', 'sw-a', 'h', 14], ['hnut', 'rec-h', 'h', 14], ['sw-b', 'lamp-h', 'h', 14], ['brkn', 'nnut', 'n', 14], ['nnut', 'lamp-n', 'n', 14], ['nnut', 'rec-n', 'n', 14],
      ['gbar', 'gnut', 'g', 14], ['gnut', 'sw-g', 'g', 14], ['gnut', 'sw-bond', 'g', 14], ['gnut', 'lamp-g', 'g', 14], ['gnut', 'rec-g', 'g', 14], ['gnut', 'rec-bond', 'g', 14]],
    ac: [['load', 'rec-h', 'h', 12], ['nbar', 'rec-n', 'n', 12], ['gbar', 'gnut', 'g', 12], ['gnut', 'rec-g', 'g', 12], ['gnut', 'rec-bond', 'g', 12]],
    living: [['load', 'hnut', 'h', 14], ['hnut', 'a-com', 'h', 14], ['hnut', 'rec-h', 'h', 14], ['a-t1', 'b-t1', 'sh', 14], ['a-t2', 'b-t2', 'h', 14], ['b-com', 'lamp-h', 'h', 14],
      ['brkn', 'nnut', 'n', 14], ['nnut', 'lamp-n', 'n', 14], ['nnut', 'rec-n', 'n', 14], ['gbar', 'gnut', 'g', 14], ['gnut', 'a-g', 'g', 14], ['gnut', 'b-g', 'g', 14], ['gnut', 'lamp-g', 'g', 14], ['gnut', 'rec-g', 'g', 14], ['gnut', 'rec-bond', 'g', 14]],
    kitchen: [['load', 'hnut', 'h', 12], ['hnut', 'r1-h', 'h', 12], ['hnut', 'r2-h', 'h', 12], ['brkn', 'nnut', 'n', 12], ['nnut', 'r1-n', 'n', 12], ['nnut', 'r2-n', 'n', 12],
      ['gbar', 'gnut', 'g', 12], ['gnut', 'r1-g', 'g', 12], ['gnut', 'r1-bond', 'g', 12], ['gnut', 'r2-g', 'g', 12], ['gnut', 'r2-bond', 'g', 12]],
    range: [['load', 'rg-l1', 'h', 6], ['l2', 'rg-l2', 'sh', 6], ['nbar', 'rg-n', 'n', 6], ['gbar', 'rg-g', 'g', 10], ['vlead', 'rg-l1', 'p'], ['com', 'rg-l2', 'p']],
    bath: [['load', 'hnut', 'h', 12], ['hnut', 'g-lh', 'h', 12], ['hnut', 'sw-a', 'h', 12], ['sw-b', 'snut', 'h', 12], ['snut', 'lamp-h', 'h', 12], ['snut', 'fan-h', 'h', 12],
      ['nbar', 'nnut', 'n', 12], ['nnut', 'g-ln', 'n', 12], ['nnut', 'lamp-n', 'n', 12], ['nnut', 'fan-n', 'n', 12],
      ['gbar', 'gnut', 'g', 12], ['gnut', 'g-g', 'g', 12], ['gnut', 'g-bond', 'g', 12], ['gnut', 'sw-g', 'g', 12], ['gnut', 'sw-bond', 'g', 12], ['gnut', 'lamp-g', 'g', 12], ['gnut', 'fan-g', 'g', 12]],
    smoke: [['load', 'a1-b', 'h', 14], ['a1-b', 'a2-b', 'h', 14], ['a2-b', 'a3-b', 'h', 14], ['brkn', 'a1-w', 'n', 14], ['a1-w', 'a2-w', 'n', 14], ['a2-w', 'a3-w', 'n', 14], ['a1-r', 'a2-r', 'sh', 14], ['a2-r', 'a3-r', 'sh', 14]],
    laundry: [['load', 'dr-l1', 'h', 10], ['l2', 'dr-l2', 'sh', 10], ['nbar', 'dr-n', 'n', 10], ['gbar', 'dr-g', 'g', 10], ['vlead', 'dr-l1', 'p'], ['com', 'dr-l2', 'p']],
    garage: [['load', 'sp-l1', 'h', 6], ['l2', 'sp-l2', 'sh', 6], ['nbar', 'sp-nb', 'n', 6], ['gbar', 'sp-gb', 'g', 10], ['sp-brk', 'g-lh', 'h', 12], ['sp-nb', 'g-ln', 'n', 12], ['g-oh', 'out-h', 'h', 12], ['g-on', 'out-n', 'n', 12],
      ['sp-gb', 'gnut', 'g', 12], ['gnut', 'g-g', 'g', 12], ['gnut', 'g-bond', 'g', 12], ['gnut', 'out-g', 'g', 12], ['gnut', 'out-bond', 'g', 12]],
    doorbell: [['load', 'xf-b', 'h', 14], ['nbar', 'xf-w', 'n', 14], ['gbar', 'xf-g', 'g', 14], ['xf-a', 'ch-t', 'lv'], ['xf-c', 'btn-1', 'lv'], ['btn-2', 'ch-f', 'lv'], ['vlead', 'xf-a', 'p'], ['com', 'xf-c', 'p']],
    inspection: [['load', 'hnut', 'h', 12], ['hnut', 'sw-a', 'h', 12], ['hnut', 'rec-h', 'h', 12], ['sw-b', 'lamp-h', 'h', 12], ['nbar', 'nnut', 'n', 12], ['nnut', 'lamp-n', 'n', 12], ['nnut', 'rec-n', 'n', 12],
      ['gbar', 'gnut', 'g', 12], ['gnut', 'sw-g', 'g', 12], ['gnut', 'sw-bond', 'g', 12], ['gnut', 'lamp-g', 'g', 12], ['gnut', 'rec-g', 'g', 12], ['gnut', 'rec-bond', 'g', 12]]
  };
  function state(kind, edges, opts) {
    const b = board(kind), o = opts || {};
    const parts = clone(b.parts);
    if (o.set) o.set(parts);
    const wires = edges.map((e, i) => { const w = { id: 'w' + (i + 1), a: b.port[e[0]], b: b.port[e[1]], c: e[2] }; if (e[3]) w.ga = e[3]; return Object.assign(w, e[4] || {}); });
    return { parts, wires };
  }
  const P0 = ps => ps[0];
  const on = (d, type, k) => d && d.type === type && d.k === k;
  const probe = (m, A, B) => (on(m.a, A[0], A[1]) && on(m.b, B[0], B[1])) || (on(m.a, B[0], B[1]) && on(m.b, A[0], A[1]));
  const reading = (s, A, B, test) => (H(s).meters || []).some(m => probe(m, A, B) && test(m));
  const volts = v => m => m.mode === 'V' && m.v !== null && Math.abs(m.v - v) < 5;
  const outlet = (s, id) => ((H(s).outlets || []).find(o => o.id === id) || {}).result;
  const help = 'Pick a conductor and a <b>wire size</b> in the toolbar, then drag from terminal to terminal. Bigger wire looks thicker. Click the breaker (outlined in gold) to switch it; select a part for more buttons (plug in an appliance, press TEST, remove a bonding screw). <b>Meter test lead</b>: drag from a meter jack to a terminal.';

  function activity(id, title, goal, kind, start, answer, learn, tasks, quiz, extra) {
    const half = clone(answer); half.wires = half.wires.slice(0, Math.ceil(half.wires.length / 2));
    if (half.parts[0].breaker === 'on' && !/service|ac|inspection/.test(kind)) half.parts[0].breaker = 'off';
    return Object.assign({
      id: 'house6-' + id, title, goal, mins: 10, workbench: 'house', numbers: false, bench: true, gauges: true, house6: true,
      body: '<p><b>NYC house project.</b> ' + goal + '</p>',
      learn, help, hint: learn.slice(0, 2).join(' '), start, answer, tasks, quiz,
      demo: [
        { text: '<b>' + title + '.</b> ' + goal + ' Start at the panel with the breaker OFF.', state: start, ms: 5500 },
        { text: 'Halfway: conductors run from the panel, sized for the breaker.', state: half, ms: 5500 },
        { text: 'Finished and energized. Test it, then press <b>Try it yourself</b>.', state: answer, ms: 6500 }
      ]
    }, extra || {});
  }
  /* reading parts; extra.bodyFn makes a live body (the floor plan is redrawn every time the part opens) */
  const read = (id, title, goal, learn, quiz, extra) => {
    const e = Object.assign({}, extra || {}), fn = e.bodyFn; delete e.bodyFn;
    const p = Object.assign({ id: 'house6-' + id, title, goal, mins: 6, bench: false, learn, tasks: [], quiz }, e);
    if (fn) Object.defineProperty(p, 'body', { get: fn, enumerable: true });
    return p;
  };

  /* ---------- 1. reading: wiring a house in NYC ---------- */
  const intro = read('1', 'Wiring a house in New York City', 'Meet the house and the NYC rules you will wire it to.', [
    'The house: a <b>two-story one-family house</b> with a basement and an attached garage, in one of the boroughs. You will wire it room by room, starting at the panel every time.',
    'NYC has its own electrical code. Since <b>December 21, 2025</b>, the <b>2025 NYC Electrical Code</b> is the 2020 NEC plus NYC amendments. Where NYC amends a rule, NYC wins.',
    'In NYC the work is done by (or under) a <b>licensed master electrician</b>, with an <b>electrical permit from the Department of Buildings</b>, and it is inspected. The usual order: service → <b>rough-in</b> (boxes and cable, walls open) → inspection → <b>trim-out</b> (devices, fixtures) → final inspection.',
    '<b>Wiring method:</b> NYC\'s amendment to 334.12 keeps NM cable (Romex) out of dwellings <b>exceeding 3 floors above grade</b>. This 2-story house can use NM, which is what you\'ll do here. Taller buildings use MC or AC (BX) cable or conduit, and many NYC electricians use BX in houses too.',
    '<b>NYC extra:</b> living rooms, bedrooms and dining rooms each need a receptacle for an <b>air conditioner</b> on its <b>own circuit</b> (NYC 210.52(J) and 210.11(C)(5)), unless the house has central air.',
    'NYC also limits <b>voltage drop</b> to 5% total, from the service to the farthest outlet (NYC 210.19), so long runs may need bigger wire.'
  ], [
    q('Which NEC edition is the 2025 NYC Electrical Code based on?', ['2008', '2017', '2020', '2023'], 2, 'The 2025 NYC Electrical Code adopts the 2020 NEC with NYC amendments.'),
    q('Which NYC-specific outlet does a bedroom need (without central air)?', ['A 240 V range outlet', 'An A/C receptacle on its own circuit', 'A USB outlet', 'A doorbell outlet'], 1, 'NYC 210.52(J) and 210.11(C)(5): an air-conditioner receptacle on an individual branch circuit.'),
    q('Why may this house use NM (Romex) cable?', ['It never may in NYC', 'It is a one-family dwelling of no more than 3 floors above grade', 'Because it has a basement', 'Because the inspector allows anything'], 1, 'NYC keeps NM out of dwellings that exceed 3 floors above grade.')
  ], { bodyFn: () => '<p><b>Lesson 6 · Wire a house (NYC).</b> Every room starts at the breaker panel, and each one lights up below when you finish it.</p>' + floorPlan(), mins: 7 });

  /* ---------- 2. reading: plan the circuits and the panel schedule ---------- */
  const SCHED = [
    ['1', 'Bedroom 1 lights & receptacles', '15 A AFCI', '14/2 NM'], ['3', 'Bedroom 1 A/C (NYC)', '20 A AFCI', '12/2 NM'], ['5', 'Bedrooms 2 & 3 lights & receptacles', '15 A AFCI', '14/2 NM'],
    ['7, 9', 'Bedrooms 2 & 3 A/C (NYC, one each)', '20 A AFCI', '12/2 NM'], ['11', 'Living room lights & receptacles', '15 A AFCI', '14/2 NM'], ['13', 'Living & dining A/C (NYC, one each)', '20 A AFCI', '12/2 NM'],
    ['15, 17', 'Kitchen countertop (2 small-appliance circuits)', '20 A dual-function', '12/2 NM'], ['19', 'Dishwasher', '20 A dual-function', '12/2 NM'], ['21', 'Refrigerator', '20 A AFCI', '12/2 NM'],
    ['2/4', 'Range', '50 A 2-pole', '6/3 NM'], ['6/8', 'Dryer', '30 A 2-pole GFCI', '10/3 NM'], ['10', 'Washer', '20 A dual-function', '12/2 NM'],
    ['12', 'Bathroom receptacle, light & fan', '20 A (GFCI receptacle)', '12/2 NM'], ['14', 'Hallways, stairs & smoke/CO alarms', '15 A AFCI', '14/3 NM'], ['16', 'Basement lights & receptacles', '20 A GFCI', '12/2 NM'],
    ['18/20', 'Garage subpanel feeder', '60 A 2-pole', '6/3 with ground'], ['22', 'Doorbell transformer (on a lighting circuit)', 'on circuit 14', '14/2 NM']
  ];
  const sched = '<table class="sched"><thead><tr><th>#</th><th>Circuit</th><th>Breaker</th><th>Cable</th></tr></thead><tbody>' + SCHED.map(r => '<tr><td>' + r.join('</td><td>') + '</td></tr>').join('') + '</tbody></table>';
  const plan = read('2', 'Plan the circuits and the panel schedule', 'Know which rooms need which circuits, protection and wire size.', [
    '<b>Breaker ↔ wire:</b> 15 A → 14 AWG, 20 A → 12 AWG, 30 A → 10 AWG, 50 A range → 6 AWG. The breaker protects the <b>wire</b>, so it can never be bigger than the wire allows.',
    '<b>Receptacle spacing (210.52):</b> no point along a wall more than 6 ft from a receptacle (so roughly one every 12 ft). Countertops: none more than 2 ft from one. Hallways 10 ft or longer get one. Outdoors: front and back. Bathrooms: within 3 ft of the sink.',
    '<b>Required circuits (210.11):</b> at least two 20 A small-appliance circuits for the kitchen countertop, a 20 A laundry circuit, a 20 A bathroom circuit, a 20 A garage circuit, and the NYC A/C circuits.',
    '<b>GFCI (210.8, 2020 NEC):</b> bathrooms, kitchen countertops, within 6 ft of sinks, garages, outdoors, basements, laundry areas (including the 240 V dryer receptacle) and the dishwasher.',
    '<b>AFCI (210.12):</b> 120 V, 15/20 A outlets in kitchens, family/dining/living rooms, bedrooms, closets, hallways, laundry areas and similar rooms. Where both are needed, use a <b>dual-function</b> breaker.',
    '<b>Also:</b> tamper-resistant receptacles throughout (406.12), a switched lighting outlet in every habitable room, bathroom, hallway, stairway (switch at each level), garage and outdoor entrance (210.70), and hardwired, interconnected smoke/CO alarms required by the NYC Building Code.',
    'The panel schedule below is a typical design for this house. Real circuits come from the approved DOB plans.'
  ], [
    q('What size copper wire goes on a 20 A breaker?', ['14 AWG', '12 AWG', '10 AWG', '18 AWG'], 1, '20 A requires 12 AWG copper (or bigger).'),
    q('A bedroom receptacle circuit needs which protection under the 2020 NEC (kept by NYC for houses)?', ['None', 'GFCI only', 'AFCI', 'A fuse'], 2, '210.12 requires AFCI protection for bedroom outlets.'),
    q('Why use a dual-function breaker for kitchen countertop receptacles?', ['They need both AFCI and GFCI protection', 'It is cheaper than wire', 'It doubles the amps', 'NYC bans GFCI receptacles'], 0, 'Kitchens are on both the AFCI and the GFCI lists.')
  ], { body: '<p><b>The panel schedule</b> for your house:</p>' + sched, mins: 8 });

  /* ---------- activities ---------- */
  const svcStart = state('service', []), svcAns = state('service', ANSWERS.service, { set: ps => { ps[0].mbj = true; } });
  const service = activity('service', 'Service entrance and grounding', 'Land the utility\'s service on the main panel, bond it, and ground it to rods and the water pipe.', 'service', svcStart, svcAns, [
    'The utility\'s <b>meter base</b> is always live: there is no breaker in front of the service conductors. In real life the utility de-energizes them; here you are wiring a new service before it is connected, so treat them as live.',
    'Land <b>L1 (black)</b> and <b>L2 (red)</b> on the MAIN lugs, and the <b>neutral</b> on the neutral bar. Then select the panel and <b>install the main bonding jumper</b>: the only place neutral and ground are joined.',
    'Run the <b>grounding electrode conductor</b> (bare) from the ground bar to rod 1, then on to rod 2 at least 6 ft away, and bond the <b>metal water pipe</b> within 5 ft of where it enters.',
    'Test with the meter: L1 to L2 ≈ 240 V, L1 to neutral ≈ 120 V. Then switch the <b>main OFF</b> and measure the main lugs again: still 240 V. The line side of the main is always live.'
  ], [
    live('svc', 'L1, L2 and neutral from the meter base to the main lugs and neutral bar.', s => { const v = H(s).service || {}; return v.l1 && v.l2 && v.n; }),
    live('mbj', 'Install the main bonding jumper (select the panel).', s => !!(H(s).service || {}).mbj),
    live('gec', 'Ground bar to both ground rods and the water pipe.', s => { const v = H(s).service || {}; return v.rods >= 2 && v.water; }),
    once('v240', 'Measure about 240 V between the MAIN L1 and MAIN L2 lugs.', s => reading(s, ['servicepanel', 0], ['servicepanel', 3], volts(240))),
    once('v120', 'Measure about 120 V from MAIN L1 to the neutral bar.', s => reading(s, ['servicepanel', 0], ['servicepanel', 1], volts(120))),
    once('offlive', 'Switch the main OFF: the main lugs still read 240 V.', s => (H(s).service || {}).main !== 'on' && reading(s, ['servicepanel', 0], ['servicepanel', 3], volts(240)))
  ], [
    q('You switch the main breaker OFF. Are the main lugs dead?', ['Yes', 'No: they are on the line side and stay live', 'Only L1 is dead', 'Only at night'], 1, 'The main breaker only de-energizes what is after it. The service conductors and main lugs stay live until the utility disconnects them.'),
    q('Where are the neutral and ground bonded together?', ['At every receptacle', 'At the service (main panel) only', 'In every subpanel', 'Nowhere'], 1, 'The main bonding jumper is installed only at the service disconnect.')
  ], { gauge: 6, mins: 12 });

  const bedStart = state('bedroom', []), bedAns = state('bedroom', ANSWERS.bedroom, { set: ps => { ps[0].breaker = 'on'; ps[1].closed = true; } });
  const bedroom = activity('bedroom', 'Bedroom on an AFCI breaker', 'Switched ceiling light and a receptacle on a 15 A AFCI breaker, wired with 14 AWG.', 'bedroom', bedStart, bedAns, [
    'Bedrooms need <b>AFCI</b> protection (210.12). This AFCI breaker has a <b>BREAKER NEUTRAL</b> terminal: land the circuit <b>white there, not on the neutral bar</b>. The breaker watches current going out on black and coming back on white.',
    '15 A breaker → <b>14 AWG</b>. Splice the hot in the hot wire nut to feed the switch and the receptacle; splice the whites in the neutral nut. The switch leg goes from the switch to the light.',
    'Ground everything through the ground wire nut: switch, both box bonds, light and receptacle. Bedroom receptacles must be <b>tamper-resistant</b>.',
    'Press the AFCI breaker\'s TEST button (select the panel): it trips. Then try landing the white on the neutral bar instead and turning on the light: it trips again.'
  ], [
    once('light', 'Breaker ON, switch ON: the light works with no warnings.', (s, m) => { if (H(s).lit && H(s).ok) m.light = true; return !!m.light; }),
    once('rec', 'The receptacle tests CORRECT.', s => outlet(s, 4) === 'Correct'),
    once('test', 'Press the AFCI TEST button: it trips. Reset it (tripped → OFF → ON).', (s, m) => { if (H(s).breaker === 'tripped' && m.light) m.tripped = true; return !!m.tripped && H(s).breaker === 'on'; }),
    live('grounds', 'All grounds and box bonds connected.', s => !!H(s).groundsOk),
    live('size', 'Every conductor is 14 AWG or bigger for the 15 A breaker.', s => (H(s).gauges || []).length > 0 && H(s).gauges.every(g => g <= 14))
  ], [q('An AFCI breaker trips the moment the light turns on. The white is on the neutral bar. Why?', ['The bulb is too big', 'The current went out through the breaker but came back around it', 'AFCIs hate lights', 'The ground is too long'], 1, 'Load current must return through the breaker\'s neutral connection so it can compare the two.')], { gauge: 14 });

  const acStart = state('ac', ANSWERS.ac), acAns = state('ac', ANSWERS.ac, { set: ps => { ps[0].amps = 20; ps[1].plugs = ['ac']; } });
  const ac = activity('ac', 'NYC A/C circuit: why the breaker must match the wire', 'A dedicated 20 A circuit for a window air conditioner, and what happens when someone "fixes" tripping with a bigger breaker.', 'ac', acStart, acAns, [
    'NYC requires an <b>A/C receptacle on its own circuit</b> in bedrooms, living rooms and dining rooms. This one is wired correctly with <b>12 AWG</b>, good for 20 A.',
    'The breaker kept tripping because someone ran a space heater on it too, so they swapped in a <b>30 A breaker</b>. Look at the wire: 21.7 A through 12 AWG, the insulation is smoking, and the breaker will never trip. <b>That is how house fires start.</b>',
    'Fix it like a pro: breaker OFF, select the panel and put the <b>20 A</b> breaker back, unplug the space heater (this circuit is for the A/C only), then breaker ON.'
  ], [
    once('see', 'Watch the 12 AWG wire overheat while the 30 A breaker stays ON.', (s, m) => { if (H(s).heat === 2 && H(s).breaker === 'on' && H(s).amps === 30) m.saw = true; return !!m.saw; }),
    once('off', 'Switch the breaker OFF.', (s, m) => !!m.saw && H(s).breaker !== 'on'),
    live('amps', 'Install the correct 20 A breaker for 12 AWG.', s => H(s).amps === 20),
    live('heater', 'Unplug the space heater (select the receptacle): the A/C has its own circuit.', s => H(s).energized && H(s).current > 0 && H(s).current <= 10),
    live('run', 'Breaker ON: the A/C runs with no warnings.', s => H(s).ok && H(s).current > 8)
  ], [q('A 20 A circuit with 12 AWG wire keeps tripping. What is the correct fix?', ['Install a 30 A breaker', 'Reduce the load or add a circuit', 'Wrap the breaker in tape', 'Use 14 AWG'], 1, 'The breaker protects the wire. Upsizing it lets the wire overheat.')], { gauge: 12, mins: 7 });

  const livStart = state('living', []), livAns = state('living', ANSWERS.living, { set: ps => { ps[0].breaker = 'on'; } });
  const living = activity('living', 'Living room: 3-way switches at two doors', 'Control the ceiling light from both entrances, and feed a receptacle from the same AFCI circuit.', 'living', livStart, livAns, [
    'A room with two entrances needs a switch at each: two <b>3-way</b> switches. The panel hot is spliced in the hot nut to feed 3-way A\'s <b>COMMON</b> and the receptacle.',
    'Travelers run between the two 3-ways (red and black of a 14/3 cable). 3-way B\'s COMMON goes to the light. Whites go through the neutral nut to the <b>breaker neutral</b>.',
    'Ground both switches, the light and the receptacle with its box. Then flip each switch.'
  ], [
    once('a', 'Flip the switch at the front door: the light changes.', (s, m) => track(s, m, 0)),
    once('b', 'Flip the switch at the kitchen door: the light changes.', (s, m) => track(s, m, 1)),
    once('rec', 'The receptacle tests CORRECT.', s => outlet(s, 5) === 'Correct'),
    live('clean', 'All grounds connected and no warnings.', s => H(s).ok)
  ], [q('Which switches let you control a light from exactly two places?', ['Two single-pole switches', 'Two 3-way switches', 'One 4-way switch', 'A dimmer and a single-pole'], 1, 'Two 3-ways; add a 4-way for each extra location.')]);
  function track(s, m, which) {
    const tw = (H(s).controls || []).filter(c => c.type === 'threeway');
    if (tw.length >= 2 && H(s).energized && H(s).groundsOk) {
      const pos = tw.map(c => c.pos), lit = !!H(s).lit;
      if (m.prev && m.prev.lit !== lit) { const ch = pos.map((v, i) => v !== m.prev.pos[i]); if (ch.filter(Boolean).length === 1) m['t' + ch.indexOf(true)] = true; }
      m.prev = { pos, lit };
    } else m.prev = null;
    return !!m['t' + which];
  }

  const kitStart = state('kitchen', []), kitAns = state('kitchen', ANSWERS.kitchen, { set: ps => { ps[0].breaker = 'on'; ps[1].plugs = ['toaster', 'microwave']; } });
  const kitchen = activity('kitchen', 'Kitchen countertop circuit and an overload', 'Wire a 20 A dual-function countertop circuit, then overload it and see why kitchens get two of them.', 'kitchen', kitStart, kitAns, [
    'Countertop receptacles are on <b>20 A</b> small-appliance circuits (12 AWG). Kitchens need both AFCI and GFCI, so this is a <b>dual-function breaker</b>: white to its BREAKER NEUTRAL terminal.',
    'Splice hot and neutral in wire nuts to feed both receptacles, and ground both devices and boxes.',
    'Then select receptacle 1 and plug in the toaster (7.5 A), the microwave (10 A) <b>and</b> the kettle (12.5 A): 30 A on a 20 A breaker. It won\'t trip instantly: the overload heats the breaker\'s bimetal strip and it trips a few seconds later.',
    'That is why the code requires <b>at least two</b> 20 A small-appliance circuits for the countertop. Unplug the kettle, reset the breaker, and run the toaster and microwave together.'
  ], [
    once('wired', 'Both countertop receptacles test CORRECT.', s => outlet(s, 2) === 'Correct' && outlet(s, 3) === 'Correct'),
    once('trip', 'Plug in the toaster, microwave and kettle: the breaker trips after a few seconds.', (s, m) => { if (H(s).current > 20) m.over = true; if (m.over && H(s).breaker === 'tripped') m.trip = true; return !!m.trip; }),
    once('fix', 'Unplug the kettle, reset the breaker: toaster and microwave run (17.5 A).', (s, m) => !!m.trip && H(s).breaker === 'on' && H(s).current > 15 && H(s).current <= 20),
    live('clean', 'Grounds connected, no warnings.', s => H(s).groundsOk && !(H(s).warnings || []).length && H(s).energized)
  ], [q('Toaster 900 W + microwave 1200 W + kettle 1500 W on one 120 V circuit is about...', ['10 A', '20 A', '30 A', '60 A'], 2, '3600 W ÷ 120 V = 30 A, which overloads a 20 A circuit.')], { gauge: 12 });

  const rgStart = state('range', []), rgAns = state('range', ANSWERS.range, { set: ps => { ps[0].breaker = 'on'; ps[1].on = true; } });
  const range = activity('range', 'Kitchen range: 50 A, 240/120 V, 4-wire', 'Feed an electric range with 6/3 NM from a 50 A double-pole breaker.', 'range', rgStart, rgAns, [
    'A range uses <b>240 V</b> (L1 to L2) for the elements and <b>120 V</b> (L1 to neutral) for the clock, light and controls, so it needs 4 wires: L1, L2, neutral and ground.',
    '50 A breaker → <b>6 AWG</b> conductors (6/3 NM; its ground is 10 AWG). Land black on L1, red on L2, white on the neutral and bare on ground.',
    'Old 3-wire hookups bonded the neutral to the frame. New installations keep neutral and ground separate (250.140).',
    'Breaker ON, turn on two burners, then measure L1–L2 (≈240 V) and L1 to neutral (≈120 V) at the range.'
  ], [
    once('heat', 'Breaker ON and burners on: the elements glow.', s => (H(s).appliances || []).some(a => a.type === 'range' && a.running)),
    live('clock', 'The clock is lit: the neutral is connected (4-wire).', s => (H(s).appliances || []).some(a => a.type === 'range' && a.neutral && a.v240)),
    once('v240', 'Measure about 240 V between the range\'s L1 and L2.', s => reading(s, ['range', 0], ['range', 1], volts(240))),
    once('v120', 'Measure about 120 V from L1 to the range\'s neutral.', s => reading(s, ['range', 0], ['range', 2], volts(120))),
    live('clean', 'Conductors sized for 50 A and no warnings.', s => H(s).ok)
  ], [q('Why does a range need a neutral if its elements run on 240 V?', ['It does not', 'For the 120 V clock, light and controls', 'To carry the ground', 'For the 240 V elements'], 1, 'The 120 V parts run from one hot leg to the neutral.')], { gauge: 6 });

  const bathStart = state('bath', []), bathAns = state('bath', ANSWERS.bath, { set: ps => { ps[0].breaker = 'on'; ps[1].tripped = false; ps[2].closed = true; } });
  const bath = activity('bath', 'Bathroom: GFCI receptacle, light and exhaust fan', 'One 20 A bathroom circuit: a GFCI at the vanity, and a switch for the light and fan.', 'bath', bathStart, bathAns, [
    'Bathroom receptacles need a <b>20 A</b> circuit (12 AWG) and <b>GFCI</b> protection. A 20 A circuit that serves only this bathroom may also feed its light and fan.',
    'Hot nut: panel black → GFCI <b>LINE</b> brass and the switch. Switched-hot nut: switch → light and fan. Neutral nut: neutral bar → GFCI LINE silver, light and fan.',
    'Ground every device and box. New GFCIs come tripped: press RESET once the breaker is ON.',
    'The fan matters: it removes moisture, which protects the house and the wiring.'
  ], [
    once('gfci', 'Breaker ON, RESET the GFCI: it tests CORRECT.', s => outlet(s, 2) === 'Correct'),
    once('light', 'Flip the switch: the light and the fan both run.', s => H(s).lit && (H(s).fans || []).some(f => f.on)),
    once('test', 'Press TEST on the GFCI: the receptacle goes dead, the light and fan keep running (they are on LINE).', s => (H(s).gfcis || []).some(g => g.tripped) && H(s).lit && outlet(s, 2) === 'off'),
    live('clean', 'Every device and box grounded.', s => !!H(s).groundsOk)
  ], [q('Why does the light stay on when the vanity GFCI trips?', ['Lights ignore GFCIs', 'It is fed from the hot splice, not from the GFCI\'s LOAD side', 'The fan powers it', 'GFCIs only protect 240 V'], 1, 'Only what is connected to the GFCI\'s face and LOAD terminals is protected and switched off by it.')], { gauge: 12, mins: 12 });

  const smStart = state('smoke', []), smAns = state('smoke', ANSWERS.smoke, { set: ps => { ps[0].breaker = 'on'; } });
  const smoke = activity('smoke', 'Interconnected smoke/CO alarms', 'Hardwire three alarms and interconnect them so one sounds them all.', 'smoke', smStart, smAns, [
    'The NYC Building Code requires smoke alarms in each sleeping room, outside sleeping areas and on every story, plus CO alarms. In new work they are <b>hardwired with battery backup</b> and <b>interconnected</b>.',
    'Run <b>14/3</b>: black and white power every alarm from the 15 A AFCI hall circuit (white to the breaker neutral). The <b>red</b> is the interconnect between alarms.',
    'Each alarm has a wiring harness: its leads are wire-nutted to the cable, so you can daisy-chain from alarm to alarm here. Never put 120 V on the red.',
    'Select an alarm and press TEST: all three should sound.'
  ], [
    live('power', 'All three alarms have power (green light).', s => (H(s).alarms || []).length === 3 && H(s).alarms.every(a => a.on)),
    once('inter', 'Press TEST on one alarm: all three sound.', s => (H(s).alarms || []).length === 3 && H(s).alarms.every(a => a.sounding)),
    live('clean', 'No warnings.', s => H(s).ok)
  ], [q('What does the red conductor in a 14/3 cable do between smoke alarms?', ['Carries 240 V', 'Interconnects the alarms so one sounds them all', 'It is the ground', 'Nothing'], 1, 'The red is the interconnect signal wire.')], { gauge: 14 });

  const lnStart = state('laundry', []), lnAns = state('laundry', ANSWERS.laundry, { set: ps => { ps[0].breaker = 'on'; ps[0].gfci = true; ps[1].on = true; } });
  const laundry = activity('laundry', 'Basement laundry: 240 V dryer', 'A 30 A, 4-wire dryer circuit with the GFCI protection a laundry area needs.', 'laundry', lnStart, lnAns, [
    'Dryers take a <b>30 A</b> 2-pole breaker and <b>10/3</b> cable (10 AWG): L1, L2, neutral (motor and timer) and ground, to a 4-wire 14-30 receptacle.',
    'Under the 2020 NEC (which NYC adopted), receptacles in a <b>laundry area</b> up to 250 V need <b>GFCI</b> protection, so this circuit gets a 2-pole GFCI breaker. Select the panel to swap it in.',
    'Breaker ON, start the dryer, then measure 240 V between L1 and L2.'
  ], [
    once('run', 'Breaker ON, start the dryer: it runs and its timer lights.', s => (H(s).appliances || []).some(a => a.type === 'dryer' && a.running && a.neutral)),
    live('gfci', 'A 2-pole GFCI breaker protects the laundry receptacle.', s => !!(H(s).panel || {}).gfci),
    once('v240', 'Measure about 240 V across the dryer\'s L1 and L2.', s => reading(s, ['dryer', 0], ['dryer', 1], volts(240))),
    live('clean', '10 AWG on 30 A, grounded, no warnings.', s => H(s).ok)
  ], [q('Which breaker and wire feed a typical electric dryer?', ['15 A, 14 AWG', '20 A, 12 AWG', '30 A, 10 AWG', '50 A, 6 AWG'], 2, '30 A 2-pole with 10 AWG copper.')], { gauge: 10 });

  const gStart = state('garage', []), gAns = state('garage', ANSWERS.garage, { set: ps => { ps[0].breaker = 'on'; ps[1].breaker = 'on'; ps[1].bonded = false; ps[2].tripped = false; } });
  const garage = activity('garage', 'Garage subpanel and outdoor receptacle', 'Feed a garage subpanel, isolate its neutral, and wire a GFCI garage receptacle that also protects the outdoor one.', 'garage', gStart, gAns, [
    'A <b>60 A 2-pole</b> breaker feeds the subpanel with <b>6 AWG</b> L1, L2 and neutral plus a ground: a <b>4-wire feeder</b>. Neutral and ground stay separate all the way.',
    'Subpanels often ship with a <b>bonding screw</b>. In a subpanel it must come <b>out</b>: select the subpanel and remove it. Only the main panel bonds neutral to ground.',
    'From the subpanel\'s 20 A breaker, run 12 AWG to the garage <b>GFCI LINE</b> screws (garages need a 20 A circuit and GFCI). Its <b>LOAD</b> side feeds the outdoor weather-resistant receptacle, which is protected too.',
    'Switch on the main feeder breaker, then click the subpanel to switch on its 20 A breaker, and RESET the GFCI.'
  ], [
    live('feeder', '4-wire feeder: L1, L2, neutral and ground from the main panel to the subpanel (main breaker ON).', s => H(s).energized && !(H(s).warnings || []).some(w => /neutral bar is not connected|ground bar is not connected/.test(w))),
    live('bond', 'Remove the subpanel\'s bonding screw.', s => (H(s).sub || {}).bonded === false),
    once('gfci', 'Sub breaker ON, GFCI RESET: garage and outdoor receptacles both test CORRECT.', s => (H(s).outlets || []).length === 2 && H(s).outlets.every(o => o.result === 'Correct')),
    once('test', 'Press TEST on the GFCI: the outdoor receptacle goes dead too.', s => (H(s).gfcis || []).some(g => g.tripped) && outlet(s, 4) === 'off'),
    live('clean', 'No warnings.', s => H(s).ok)
  ], [q('Why must the bonding screw come out of a subpanel?', ['It is decorative', 'So neutral current does not flow on the ground wires and metal', 'To save a screw', 'The inspector likes it'], 1, 'Bonding at a subpanel would put normal neutral current on equipment grounding conductors.')], { gauge: 12, mins: 12 });

  const dbStart = state('doorbell', []), dbAns = state('doorbell', ANSWERS.doorbell, { set: ps => { ps[0].breaker = 'on'; } });
  const doorbell = activity('doorbell', 'Doorbell: low-voltage wiring', 'A transformer steps 120 V down to about 16 V for the button and chime.', 'doorbell', dbStart, dbAns, [
    'The <b>transformer</b> mounts on a junction box: its 120 V side (black, white, ground) connects to a lighting circuit inside the box. Its <b>16 V</b> screws are outside the box.',
    'Select <b>Bell wire</b> in the toolbar. One 16 V screw goes to the chime\'s <b>TRANS</b> terminal; the other goes to the front-door <b>button</b>; the button\'s other side goes to the chime\'s <b>FRONT</b> terminal.',
    'Line voltage and low voltage never share a wire or a terminal. Press the button: ding-dong. Measure about 16 V across the transformer\'s secondary.'
  ], [
    live('power', 'The transformer\'s 120 V side is wired (black, white, ground).', s => !!(H(s).bell || {}).live && H(s).groundsOk),
    once('ring', 'Press the button: the chime rings.', s => !!(H(s).bell || {}).rings && (H(s).bell || {}).pressed),
    once('quiet', 'Let go of the button: the chime stops.', (s, m) => { if ((H(s).bell || {}).rings) m.rang = true; return !!m.rang && !(H(s).bell || {}).rings && (H(s).bell || {}).live; }),
    once('v16', 'Measure about 16 V across the transformer\'s 16 V screws.', s => reading(s, ['xfmr', 3], ['xfmr', 4], volts(16))),
    live('clean', 'No warnings (no 120 V on bell wire).', s => H(s).ok)
  ], [q('Why use a transformer for a doorbell?', ['It makes the chime louder', 'So the button and bell wire run at a safe low voltage', 'To save copper only', 'It is not needed'], 1, 'The transformer isolates the button wiring and keeps it at about 16 V.')], { gauge: 14 });

  /* inspection: a basement circuit with five hidden mistakes */
  const inspEdges = ANSWERS.inspection.map(e => e.slice());
  inspEdges[2] = ['hnut', 'rec-n', 'h', 12]; inspEdges[6] = ['nnut', 'rec-h', 'n', 12];   // reversed polarity at the receptacle
  inspEdges[3] = ['sw-b', 'lamp-h', 'h', 14];                                             // 14 AWG switch leg on a 20 A breaker
  inspEdges[5] = ['nnut', 'lamp-n', 'n', 12, { loose: true }];                            // loose neutral at the light
  inspEdges.splice(9, 1);                                                                 // switch box bond missing
  const inspStart = state('inspection', inspEdges), inspAns = state('inspection', ANSWERS.inspection, { set: ps => { ps[0].gfci = true; } });
  const inspection = activity('inspection', 'Final inspection: find and fix the mistakes', 'The inspector failed this basement circuit. Find all five problems with your meter, tester and eyes, then fix them.', 'inspection', inspStart, inspAns, [
    'Read the status bar and the plug-in tester first; select wires to see their size. Turn the breaker OFF before you change anything.',
    'Look for: a wire too small for the breaker, a loose connection (the light circuit is arcing and smoking), reversed polarity at the receptacle, a missing box bond, and a receptacle that needs GFCI protection in an unfinished basement.',
    'Fix the loose one by selecting it and tightening it. Replace the undersized wire with 12 AWG. Swap the reversed conductors. Add the bond pigtail. Select the panel and swap in a GFCI breaker. Then breaker ON and retest.'
  ], [
    live('loose', 'Tighten the loose connection.', s => H(s).loose === 0),
    live('size', 'Replace the 14 AWG wire: everything on the 20 A breaker is 12 AWG.', s => (H(s).gauges || []).length > 0 && H(s).gauges.every(g => g <= 12)),
    live('polarity', 'Fix the reversed polarity: the tester no longer says HOT/NEUTRAL REVERSED.', s => H(s).energized && H(s).tester !== 'Hot/neutral reversed' && H(s).tester !== 'off'),
    live('bond', 'Bond the switch box.', s => !!H(s).groundsOk),
    live('gfci', 'GFCI-protect the basement receptacle.', s => !!(H(s).panel || {}).gfci),
    live('pass', 'Breaker ON: the light works, the tester says CORRECT, no warnings. Inspection passed.', s => H(s).ok && H(s).lit && H(s).tester === 'Correct')
  ], [q('A connection is loose. Why is that dangerous if the circuit still works?', ['It is not', 'It arcs and heats inside the box or wall and can start a fire', 'It makes the light brighter', 'It wastes the neutral'], 1, 'Loose connections arc and overheat; AFCIs exist to catch that.')], { gauge: 12, mins: 14 });
  inspection.demo = [{ text: '<b>Inspection.</b> Five mistakes are hidden in this circuit. The status bar, the tester and the wire sizes are your clues.', state: inspStart, ms: 7000 }];

  const wrap = read('wrap', 'House wired: what you did and why', 'Review the house, the NYC rules and what failures look like in real life.', [
    '<b>Service:</b> the line side of the main is always live. Bond neutral to ground at the service only, and ground to rods and the water pipe.',
    '<b>Breaker ↔ wire:</b> the breaker protects the wire. A bigger breaker on small wire lets the wire overheat without tripping, which starts fires.',
    '<b>Protection:</b> GFCI saves people from shock (wet and outdoor areas); AFCI catches arcing (living areas and bedrooms); dual-function does both.',
    '<b>Overloads</b> trip after a delay; <b>shorts</b> trip instantly with an arc flash; <b>loose connections</b> arc and heat without tripping a normal breaker.',
    '<b>NYC:</b> the 2025 NYC Electrical Code (2020 NEC plus amendments), a licensed electrician, a DOB permit and inspections; A/C receptacle circuits; NM only in dwellings up to 3 floors.'
  ], [
    q('Someone puts a 30 A breaker on 14 AWG wire. What can happen?', ['Nothing', 'The wire can overheat and burn before the breaker trips', 'The breaker trips sooner', 'The voltage doubles'], 1, '14 AWG is good for 15 A; a 30 A breaker cannot protect it.'),
    q('Where is the only place the neutral and ground are bonded?', ['Every box', 'The subpanel', 'The service / main panel', 'The meter only'], 2, 'At the service disconnect, with the main bonding jumper.'),
    q('Which device protects against arcing from a damaged cord or loose connection?', ['GFCI', 'AFCI', 'Surge protector', 'A bigger breaker'], 1, 'Arc-fault circuit interrupters detect arcing signatures.')
  ], { bodyFn: () => '<p><b>Your finished house.</b></p>' + floorPlan(), mins: 6 });

  LESSON_PARTS = [intro, plan, service, bedroom, ac, living, kitchen, range, bath, smoke, laundry, garage, doorbell, inspection, wrap];
  COURSE.add({
    id: 'house6', title: 'Wire a house (NYC)',
    blurb: 'Wire a two-story NYC one-family house room by room, from the utility service and grounding to AFCI bedrooms, NYC A/C circuits, a kitchen, bath, laundry, garage subpanel, smoke alarms and the doorbell. Finish with the inspection.',
    parts: LESSON_PARTS
  });
})();
