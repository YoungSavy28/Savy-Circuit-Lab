/* Lesson 5: branch circuits from the breaker panel.
   Adds an energized-circuit model on top of the building workbench (boxes-wiring.js):
   the breaker feeds a real hot, the neutral and ground bars are bonded at the panel,
   switches/dimmers open and close contacts, and a hot-to-neutral or hot-to-ground
   connection is a dead short: arc flash, scorched conductor and a tripped breaker.
   It is a teaching model of 120 V single-phase wiring, not a code or load calculation. */
(function (root) {
  'use strict';
  const BW = root.BoxWiring;
  const defs = BW.defs;
  Object.assign(defs, {
    panel: { name: 'Breaker panel (load center)', terms: [[74, -22], [96, 96], [80, 156]], labels: ['15 A BREAKER', 'NEUTRAL BAR', 'GROUND BAR'], box: [-125, -195, 250, 390] },
    threeway: { name: '3-way switch in metal box', terms: [[42, -28], [42, 22], [-42, 22], [-28, 64]], labels: ['TRAVELER', 'TRAVELER', 'COMMON', 'GREEN'], box: [-105, -100, 210, 200] },
    dimmer: { name: 'Single-pole dimmer in metal box', terms: [[42, -28], [42, 22], [-28, 64]], labels: ['BRASS', 'BRASS', 'GREEN'], box: [-105, -100, 210, 200] },
    houselamp: { name: 'Ceiling light fixture', terms: [[48, 22], [-48, 22], [0, 78]], labels: ['BRASS', 'SILVER', 'GROUND'], box: [-90, -100, 180, 200] },
    housemeter: { name: 'Digital multimeter', terms: [[-22, 72], [22, 72]], labels: ['V Ω', 'COM'], box: [-62, -86, 124, 172] },
    panel240: { name: 'Breaker panel with double-pole breaker', terms: [[74, -22], [96, 96], [80, 156], [74, 12]], labels: ['L1 · 30 A', 'NEUTRAL BAR', 'GROUND BAR', 'L2 · 30 A'], box: [-125, -195, 250, 390] },
    gfci: { name: 'GFCI receptacle in metal box', terms: [[42, -36], [-42, -36], [42, 18], [-42, 18], [28, 66], [-76, 65]], labels: ['LINE BRASS', 'LINE SILVER', 'LOAD BRASS', 'LOAD SILVER', 'GREEN', 'BOX BOND'], box: [-105, -100, 210, 200] },
    splitrec: { name: 'Half-switched receptacle in metal box', terms: [[42, -30], [42, 22], [-42, -4], [28, 64], [-76, 65]], labels: ['TOP BRASS', 'BOTTOM BRASS', 'SILVER', 'GREEN', 'BOX BOND'], box: [-105, -100, 210, 200] },
    fourway: { name: '4-way switch in metal box', terms: [[-42, -28], [-42, 22], [42, -28], [42, 22], [-28, 64]], labels: ['IN', 'IN', 'OUT', 'OUT', 'GREEN'], box: [-105, -100, 210, 200] },
    waterheater: { name: '240 V water heater', terms: [[-34, -100], [34, -100], [0, -70]], labels: ['L1', 'L2', 'GROUND'], box: [-80, -135, 160, 270] }
  });
  BW.types.p = { label: 'Meter test lead', color: '#e04040' };
  const HOUSE = ['panel', 'panel240', 'threeway', 'dimmer', 'houselamp', 'housemeter', 'gfci', 'splitrec', 'fourway', 'waterheater'];
  const PANELS = ['panel', 'panel240'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const screw = (x, y, kind) => '<circle class="terminal-screw screw-' + kind + '" cx="' + x + '" cy="' + y + '" r="7.5"/><path class="screw-slot" d="M' + (x - 4) + ' ' + (y + 4) + ' l8 -8"/>';
  const port = (x, y, t, anchor) => '<text class="building-port" x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '">' + t + '</text>';

  /* ---------- drawings ---------- */
  function panelUnder(p) {
    const dp = p && p.type === 'panel240';
    let h = '<rect class="box-shadow" x="-116" y="-181" width="244" height="384" rx="8"/>';
    h += '<rect class="panel-can" x="-122" y="-190" width="244" height="380" rx="7"/><rect class="panel-pan" x="-108" y="-176" width="216" height="352" rx="4"/>';
    [-80, -40, 40, 80].forEach(x => { h += '<circle class="box-knockout" cx="' + x + '" cy="-183" r="5"/>'; });
    // main breaker
    h += '<rect class="brk-body" x="-40" y="-166" width="80" height="52" rx="4"/><rect class="brk-handle main" x="-26" y="-150" width="52" height="14" rx="3"/><text class="panel-print" x="0" y="-121">MAIN 100 A</text>';
    h += '<rect class="panel-bus" x="-7" y="-104" width="14" height="176" rx="2"/>';
    const rows = [-88, -54, -20, 14, 48];
    const amps = [20, 15, 20, 30, 20, 15, 15, 20, 20, 15];
    rows.forEach((y, i) => {
      ['L', 'R'].forEach(side => {
        if (side === 'R' && (i === 2 || (dp && i === 3))) return; // our breaker is drawn on top, see markup
        const x = side === 'L' ? -66 : 6;
        h += '<rect class="brk-body" x="' + x + '" y="' + (y - 14) + '" width="60" height="28" rx="3"/><rect class="brk-handle" x="' + (side === 'L' ? x + 34 : x + 12) + '" y="' + (y - 5) + '" width="14" height="10" rx="2"/>';
        h += '<text class="panel-print" x="' + (x + (side === 'L' ? 14 : 46)) + '" y="' + (y + 3) + '">' + amps[i * 2 + (side === 'R' ? 1 : 0)] + '</text>';
        if (side === 'L') h += '<path class="panel-wire" d="M' + x + ' ' + y + ' h-30"/>';
      });
    });
    // left neutral bar with the other circuits' white wires, right neutral bar for our circuit
    h += '<rect class="panel-bar" x="-104" y="-60" width="12" height="150" rx="2"/>';
    for (let y = -50; y <= 80; y += 13) h += '<circle class="bar-screw" cx="-98" cy="' + y + '" r="3.2"/>';
    h += '<rect class="panel-bar" x="88" y="-4" width="16" height="118" rx="2"/>';
    for (let y = 6; y <= 106; y += 13) h += '<circle class="bar-screw" cx="96" cy="' + y + '" r="3.6"/>';
    h += '<path class="panel-wire bare" d="M96 114 V140" style="stroke:#c9ced4;stroke-width:4"/>';
    h += '<circle class="terminal-screw screw-g" cx="96" cy="-16" r="6"/><path class="mbj" d="M96 -10 V-4"/><text class="panel-print light" x="96" y="-27">BOND</text>';
    // ground bar along the bottom
    h += '<rect class="panel-bar ground" x="-70" y="148" width="166" height="16" rx="2"/>';
    for (let x = -60; x <= 90; x += 13) h += '<circle class="bar-screw" cx="' + x + '" cy="156" r="3.6"/>';
    h += '<path class="panel-wire bare" d="M-108 156 H-70"/>';
    h += '<text class="panel-print light" x="40" y="80" text-anchor="middle">NEUTRAL</text><text class="panel-print light" x="40" y="89" text-anchor="middle">BAR →</text>';
    h += '<text class="panel-print light" x="0" y="183">GROUND BAR</text>';
    return h;
  }
  function panelMarkup(p) {
    const st = p.breaker || 'off', dp = p.type === 'panel240';
    let h = '';
    if (p.installed === false) {
      h += '<rect class="slot-empty" x="6" y="-34" width="60" height="28" rx="3"/><rect class="bus-stab" x="-2" y="-26" width="16" height="12" rx="2"/>';
      h += '<text class="brk-state off" x="36" y="-39">EMPTY</text>' + port(88, -19, 'BREAKER SCREW', 'start');
      h += '<text class="slot-hint" x="36" y="-16">click to install</text>';
    } else {
      const hx = st === 'on' ? 18 : st === 'off' ? 40 : 29, hgt = dp ? 62 : 28;
      h += '<rect class="brk-body ours' + (st === 'tripped' ? ' tripped' : '') + '" x="6" y="-34" width="60" height="' + hgt + '" rx="3"/>';
      h += '<rect class="brk-handle ours" x="' + hx + '" y="-25" width="14" height="' + (dp ? 44 : 10) + '" rx="2"/>';
      if (dp) h += '<path d="M' + (hx + 2) + ' -10 h10" stroke="#9aa1a9" stroke-width="3"/>';
      h += '<text class="brk-state ' + st + '" x="36" y="-39">' + (st === 'on' ? 'ON' : st === 'off' ? 'OFF' : 'TRIPPED') + '</text>';
      if (st === 'tripped') h += '<path class="trip-flag" d="M50 -34 l6 -8 l4 8z"/>';
      h += '<path class="panel-print-bg" d="M8 -10 h20 v4 h-20z"/><text class="panel-print" x="18" y="-13" style="font-size:6px">' + (dp ? 30 : 15) + '</text>';
      h += dp ? port(88, -19, 'L1 · 30 A', 'start') + port(88, 15, 'L2 · 30 A', 'start') : port(88, -19, '15 A BREAKER', 'start');
    }
    h += port(110, 99, 'NEUTRAL', 'start') + port(80, 141, 'GROUND');
    if ((p.scorch || 0) > 0) h += '<ellipse class="scorch" cx="66" cy="-20" rx="14" ry="9"/>';
    return h;
  }
  function yoke() {
    return '<path class="mounting-strap" d="M-24 -92 h48 v14 h-11 V78 h11 v14 h-48 v-14 h11 V-78 h-11z"/>' +
      '<ellipse class="strap-hole" cx="0" cy="-84" rx="3.5" ry="5.5"/><ellipse class="strap-hole" cx="0" cy="84" rx="3.5" ry="5.5"/>' +
      [-84, 84].map(y => '<circle class="strap-screw" cx="0" cy="' + y + '" r="4.5"/><path class="screw-slot" d="M-3 ' + y + ' h6"/>').join('') +
      '<rect class="device-side" x="-41" y="-55" width="82" height="111" rx="7"/><rect class="device-side-shine" x="-38" y="-52" width="10" height="105" rx="4"/>';
  }
  function threewayMarkup(p) {
    const up = !p.pos;
    let h = yoke() + '<rect class="building-device" x="-29" y="-60" width="58" height="121" rx="10"/><rect class="switch-slot" x="-12" y="-34" width="24" height="64" rx="5"/>';
    const ty = up ? -30 : 4;
    h += '<rect class="building-toggle" x="-9" y="' + ty + '" width="18" height="26" rx="4"/><rect class="toggle-shine" x="-7" y="' + (ty + 2) + '" width="5" height="22" rx="2.5"/>';
    h += '<text class="device-print" x="0" y="-66">3-WAY</text>';
    h += screw(42, -28, 'h') + screw(42, 22, 'h') + '<circle class="terminal-screw screw-common" cx="-42" cy="22" r="7.5"/><path class="screw-slot" d="M-46 26 l8 -8"/>' + screw(-28, 64, 'g');
    h += port(54, -25, 'TRAVELER', 'start') + port(54, 25, 'TRAVELER', 'start') + port(-54, 25, 'COMMON', 'end') + port(-28, 84, 'GREEN');
    h += '<text class="sw-pos" x="0" y="116">' + (up ? '▲ up' : '▼ down') + '</text>';
    return h;
  }
  function dimmerMarkup(p) {
    const lv = p.level || 0;
    let h = yoke() + '<rect class="building-device" x="-29" y="-60" width="58" height="121" rx="10"/>';
    h += '<rect class="dim-rocker" x="-21" y="-52" width="42" height="64" rx="5"/><rect class="toggle-shine" x="-18" y="-49" width="6" height="58" rx="3"/>';
    h += '<rect class="dim-track" x="-4" y="18" width="8" height="38" rx="4"/>';
    const sy = 50 - lv * 10;
    h += '<rect class="dim-slider" x="-13" y="' + (sy - 6) + '" width="26" height="12" rx="3"/>';
    for (let i = 1; i <= 3; i++) h += '<circle class="dim-led' + (lv >= i ? ' on' : '') + '" cx="15" cy="' + (52 - i * 10) + '" r="2"/>';
    h += '<text class="device-print" x="0" y="-66">DIMMER</text>';
    h += screw(42, -28, 'h') + screw(42, 22, 'h') + screw(-28, 64, 'g');
    h += port(54, -25, 'BRASS', 'start') + port(54, 25, 'BRASS', 'start') + port(-28, 84, 'GREEN');
    h += '<text class="sw-pos" x="0" y="116">' + (lv ? ['', 'low', 'medium', 'full'][lv] : 'off') + '</text>';
    return h;
  }
  function lampMarkup(p) {
    const lv = p._lvl || 0;
    let h = '<circle class="fixture-shadow" cx="4" cy="34" r="54"/><circle class="fixture-base" cx="0" cy="28" r="54"/><circle class="fixture-rim" cx="0" cy="28" r="46"/>';
    h += [[-38, 52], [38, 52]].map(([x, y]) => '<ellipse class="strap-hole" cx="' + x + '" cy="' + y + '" rx="5" ry="3.5"/>').join('');
    if (lv) h += '<circle cx="0" cy="-40" r="' + (60 + 40 * lv) + '" fill="url(#glowGrad)" opacity="' + (0.35 + 0.65 * lv) + '"/>';
    h += '<rect class="socket-base" x="-24" y="-4" width="48" height="40" rx="5"/><path class="socket-ridges" d="M-24 5 q24 6 48 0 M-24 14 q24 6 48 0 M-24 23 q24 6 48 0"/>';
    h += '<path class="building-lamp' + (lv ? ' lit' : '') + '" style="' + (lv ? 'opacity:' + (0.55 + 0.45 * lv) : '') + '" d="M-17 -2 v-10 C-60 -52 -34 -92 0 -92 C34 -92 60 -52 17 -12 V-2z"/>';
    h += '<path class="bulb-stem" d="M-6 -4 L-4 -30 M6 -4 L4 -30"/><path class="bulb-filament' + (lv ? ' lit' : '') + '" d="M-4 -30 q2 -6 4 0 q2 -6 4 0"/><path class="bulb-shine" d="M-30 -60 Q-34 -76 -18 -84"/>';
    h += screw(48, 22, 'h') + screw(-48, 22, 'n') + screw(0, 78, 'g');
    h += port(60, 25, 'BRASS', 'start') + port(-60, 25, 'SILVER', 'end') + port(0, 98, 'GROUND');
    return h;
  }
  function meterMarkup(p) {
    const mode = p.mode || 'V', d = p._disp || '';
    let h = '<rect class="dmm-holster" x="-60" y="-84" width="120" height="168" rx="16"/><rect class="dmm-body" x="-50" y="-74" width="100" height="148" rx="9"/>';
    h += '<rect class="dmm-lcd" x="-40" y="-66" width="80" height="38" rx="4"/>';
    h += '<text class="dmm-read' + (p._warn ? ' warn' : '') + '" x="34" y="-40">' + esc(d) + '</text>';
    h += '<text class="dmm-unit" x="-36" y="-56">' + (mode === 'V' ? 'AC' : mode === 'R' ? 'Ω ·))' : '') + '</text>';
    const ang = { off: -70, V: -20, R: 30 }[mode] || 0;
    h += '<circle class="dmm-dial" cx="0" cy="8" r="22"/><path class="dmm-pointer" d="M0 8 V-10" transform="rotate(' + ang + ' 0 8)"/>';
    h += '<text class="dmm-dialtxt" x="-32" y="-12">OFF</text><text class="dmm-dialtxt" x="-10" y="-17">V~</text><text class="dmm-dialtxt" x="22" y="-10">Ω</text>';
    h += '<circle class="dmm-jack red" cx="-22" cy="54" r="7"/><circle class="dmm-jack" cx="22" cy="54" r="7"/><text class="dmm-dialtxt" x="-22" y="44">VΩ</text><text class="dmm-dialtxt" x="22" y="44">COM</text>';
    return h;
  }
  const outletFace = y => '<path class="receptacle-face" d="M-20 ' + (y - 6) + ' Q0 ' + (y - 15) + ' 20 ' + (y - 6) + ' V' + (y + 24) + ' Q0 ' + (y + 33) + ' -20 ' + (y + 24) + 'z"/>' +
    '<rect class="slot" x="-12" y="' + (y + 1) + '" width="4" height="13" rx="1"/><rect class="slot" x="8.5" y="' + (y + 2) + '" width="4" height="10" rx="1"/><path class="slot" d="M-4.5 ' + (y + 25) + ' v-4 a4.5 4.5 0 0 1 9 0 v4z"/>';
  function gfciMarkup(p) {
    let h = yoke() + '<rect class="building-device" x="-29" y="-60" width="58" height="121" rx="10"/>';
    h += outletFace(-42) + outletFace(28);
    h += '<rect class="gfci-btn test" x="-17" y="-8" width="15" height="11" rx="2"/><rect class="gfci-btn reset" x="2" y="-8" width="15" height="11" rx="2"/>';
    h += '<text class="gfci-btn-txt" x="-9.5" y="-1">TEST</text><text class="gfci-btn-txt" x="9.5" y="-1">RESET</text>';
    h += '<circle class="gfci-led' + (p._face === 'Correct' ? ' on' : p.tripped ? ' tripped' : '') + '" cx="21" cy="-14" r="2.2"/>';
    h += screw(42, -36, 'h') + screw(-42, -36, 'n') + screw(42, 18, 'h') + screw(-42, 18, 'n') + screw(28, 66, 'g') + screw(-76, 65, 'g');
    h += port(54, -33, 'LINE', 'start') + port(-54, -33, 'LINE', 'end') + port(54, 21, 'LOAD', 'start') + port(-54, 21, 'LOAD', 'end') + port(28, 86, 'GREEN') + port(-76, 86, 'BOX BOND');
    h += '<text class="sw-pos" x="0" y="116">' + (p.tripped ? 'TRIPPED · click = RESET' : 'click = TEST') + '</text>';
    if (p._face) h += '<g transform="translate(0,76)">' + testerMarkup(p._face) + '</g>';
    return h;
  }
  function splitMarkup(p) {
    let h = yoke() + '<rect class="building-device" x="-29" y="-60" width="58" height="121" rx="10"/>' + outletFace(-36) + outletFace(18);
    h += p.tabBroken ? '<path class="break-tab" d="M38 -14 h8 v4 h-8z M38 6 h8 v4 h-8z"/>' : '<rect class="break-tab" x="37" y="-16" width="10" height="28" rx="1.5"/>';
    h += screw(42, -30, 'h') + screw(42, 22, 'h') + screw(-42, -4, 'n') + screw(28, 64, 'g') + screw(-76, 65, 'g');
    h += port(54, -27, 'TOP', 'start') + port(54, 25, 'BOTTOM', 'start') + port(-54, -1, 'SILVER', 'end') + port(28, 84, 'GREEN') + port(-76, 86, 'BOX BOND');
    h += '<text class="sw-pos" x="0" y="116">' + (p.tabBroken ? 'tab broken off' : 'tab intact · click to break') + '</text>';
    if (p._top) h += '<g transform="translate(0,0) scale(.85)">' + testerMarkup(p._top) + '</g>';
    if (p._bottom) h += '<g transform="translate(0,62) scale(.85)">' + testerMarkup(p._bottom) + '</g>';
    return h;
  }
  function fourwayMarkup(p) {
    const up = !p.pos;
    let h = yoke() + '<rect class="building-device" x="-29" y="-60" width="58" height="121" rx="10"/><rect class="switch-slot" x="-12" y="-34" width="24" height="64" rx="5"/>';
    const ty = up ? -30 : 4;
    h += '<rect class="building-toggle" x="-9" y="' + ty + '" width="18" height="26" rx="4"/><rect class="toggle-shine" x="-7" y="' + (ty + 2) + '" width="5" height="22" rx="2.5"/>';
    h += '<text class="device-print" x="0" y="-66">4-WAY</text>';
    h += screw(-42, -28, 'h') + screw(-42, 22, 'h') + screw(42, -28, 'h') + screw(42, 22, 'h') + screw(-28, 64, 'g');
    h += port(-54, -25, 'IN', 'end') + port(-54, 25, 'IN', 'end') + port(54, -25, 'OUT', 'start') + port(54, 25, 'OUT', 'start') + port(-28, 84, 'GREEN');
    h += '<text class="sw-pos" x="0" y="116">' + (up ? 'straight' : 'crossed') + '</text>';
    return h;
  }
  function heaterMarkup(p) {
    const on = p._run === 240, low = p._run === 120;
    let h = '<ellipse class="fixture-shadow" cx="6" cy="128" rx="70" ry="10"/>';
    h += '<rect class="wh-tank" x="-66" y="-112" width="132" height="236" rx="22"/><rect class="wh-shine" x="-56" y="-100" width="16" height="210" rx="8"/>';
    h += '<rect class="wh-jbox" x="-50" y="-126" width="100" height="40" rx="5"/><text class="panel-print" x="0" y="-88" style="fill:#3a4047">JUNCTION BOX</text>';
    h += '<rect class="wh-plate" x="-34" y="-30" width="68" height="44" rx="3"/><text class="wh-plate-txt" x="0" y="-16">240 V · 4500 W</text><text class="wh-plate-txt" x="0" y="-6">ELECTRIC</text><text class="wh-plate-txt" x="0" y="4">WATER HEATER</text>';
    h += '<rect class="wh-cover" x="-26" y="32" width="52" height="40" rx="4"/><path class="wh-element' + (on ? ' on' : low ? ' low' : '') + '" d="M-16 52 h32 q4 0 4 -4 t-4 -4 h-28 q-4 0 -4 -4 t4 -4 h28"/>';
    h += '<text class="wh-status' + (on ? ' on' : low ? ' low' : '') + '" x="0" y="100">' + (on ? 'HEATING · 240 V' : low ? 'ONLY 120 V · WEAK' : 'COLD') + '</text>';
    h += screw(-34, -100, 'h') + screw(34, -100, 'h') + screw(0, -70, 'g');
    h += port(-34, -114, 'L1') + port(34, -114, 'L2') + port(0, -54, 'GROUND');
    return h;
  }
  function testerMarkup(res) {
    const pattern = { 'Correct': [0, 1, 1], 'Open ground': [0, 1, 0], 'Open neutral': [0, 0, 1], 'Open hot': [0, 0, 0], 'Hot/neutral reversed': [1, 1, 0], off: [0, 0, 0] }[res] || [0, 0, 0];
    let h = '<g class="tester"><rect x="-16" y="-48" width="32" height="44" rx="6" class="tester-body"/>';
    pattern.forEach((on, i) => { h += '<circle cx="' + (-8 + i * 8) + '" cy="-38" r="3" class="tester-led' + (on ? (i === 0 ? ' red' : ' on') : '') + '"/>'; });
    h += '<text class="tester-txt" x="0" y="-18">' + (res === 'off' ? 'NO POWER' : res.toUpperCase()) + '</text></g>';
    return h;
  }

  /* ---------- wrap the existing BoxWiring functions ---------- */
  const origMarkup = BW.markup, origUnder = BW.underlay, origKind = BW.terminalKind, origCompute = BW.compute;
  const DRAW = { panel: panelMarkup, panel240: panelMarkup, threeway: threewayMarkup, dimmer: dimmerMarkup, houselamp: lampMarkup, housemeter: meterMarkup, gfci: gfciMarkup, splitrec: splitMarkup, fourway: fourwayMarkup, waterheater: heaterMarkup };
  BW.markup = p => {
    let h = DRAW[p.type] ? DRAW[p.type](p) : origMarkup(p);
    if (p.scorch && !PANELS.includes(p.type)) h += '<ellipse class="scorch" cx="0" cy="0" rx="26" ry="34"/><text class="scorch-txt" x="0" y="' + (p.type === 'devicebox' ? 112 : 130) + '">scorched by the arc</text>';
    if (p.type === 'outletbox' && p._tester) h += testerMarkup(p._tester);
    return h;
  };
  BW.underlay = p => {
    if (PANELS.includes(p.type)) return panelUnder(p);
    if (['threeway', 'dimmer', 'fourway'].includes(p.type)) return origUnder({ type: 'devicebox' });
    if (['gfci', 'splitrec'].includes(p.type)) return origUnder({ type: 'outletbox' });
    if (HOUSE.includes(p.type)) return '';
    return origUnder(p);
  };
  const KINDS = { panel: ['h', 'n', 'g'], panel240: ['h', 'n', 'g', 'sh'], threeway: ['sh', 'sh', 'h', 'g'], dimmer: ['h', 'sh', 'g'], houselamp: ['h', 'n', 'g'], housemeter: ['sh', 'h'],
    gfci: ['h', 'n', 'h', 'n', 'g', 'g'], splitrec: ['h', 'sh', 'n', 'g', 'g'], fourway: ['sh', 'sh', 'sh', 'sh', 'g'], waterheater: ['h', 'sh', 'g'] };
  BW.terminalKind = (p, k) => KINDS[p.type] ? KINDS[p.type][k] : origKind(p, k);
  /* clicking a part operates it */
  BW.clickable = p => ['panel', 'panel240', 'threeway', 'dimmer', 'housemeter', 'gfci', 'splitrec', 'fourway'].includes(p.type);
  BW.click = p => {
    if (PANELS.includes(p.type)) {
      if (p.installed === false) { p.installed = true; p.breaker = 'off'; return 'Breaker hooked onto the rail and pressed firmly onto the bus stab. It starts OFF. Now land the circuit conductor on its screw.'; }
      const st = p.breaker || 'off';
      if (st === 'tripped') { p.breaker = 'off'; return 'Breaker reset to OFF. A tripped breaker must go fully OFF before it can be switched ON. Find the fault before you turn it back on.'; }
      p.breaker = st === 'on' ? 'off' : 'on';
      return p.breaker === 'on' ? 'Breaker ON: the circuit is energized. Treat every conductor as live.' : 'Breaker OFF. Still verify with your meter before touching anything.';
    }
    if (p.type === 'threeway' || p.type === 'fourway') { p.pos = p.pos ? 0 : 1; return ''; }
    if (p.type === 'dimmer') { p.level = ((p.level || 0) + 1) % 4; return ''; }
    if (p.type === 'housemeter') { const order = ['V', 'R', 'off']; p.mode = order[(order.indexOf(p.mode || 'V') + 1) % 3]; return 'Meter set to ' + { V: 'AC volts (V~)', R: 'resistance / continuity (Ω)', off: 'OFF' }[p.mode] + '.'; }
    if (p.type === 'gfci') {
      if (!p.tripped) { p.tripped = true; return 'TEST pressed: the GFCI tripped. Its own outlets and everything wired to LOAD lost power.'; }
      p.tripped = false; p.resetTry = true; return 'RESET pressed.';
    }
    if (p.type === 'splitrec') {
      if (!p.tabBroken) { p.tabBroken = true; return 'Brass tab snapped off with pliers. The top and bottom outlets now have separate hot terminals (the neutral tab stays intact).'; }
      p.tabBroken = false; return 'Installed a new receptacle (tabs intact). A broken tab cannot be put back.';
    }
    return '';
  };
  BW.tip = p => ({
    panel: 'Click the panel to switch the 15 A breaker ON or OFF. A tripped breaker resets to OFF first. Wire from the breaker screw, the neutral bar and the ground bar.',
    panel240: 'A double-pole breaker connects to both hot legs (L1 and L2) at once: 240 V between them, 120 V from either one to neutral or ground. Click to switch it.',
    threeway: 'Click to flip it. A 3-way switch has no ON or OFF: it connects COMMON to one traveler or the other.',
    fourway: 'Click to flip it. A 4-way passes the two travelers straight through, or crosses them.',
    dimmer: 'Click to step the dimmer: off → low → medium → full.',
    housemeter: 'Click to turn the dial: V~ → Ω → OFF. Select Meter test lead in the toolbar, then drag from a meter jack to the terminal you want to probe.',
    houselamp: 'Brass is the hot side (center contact). Silver is the neutral (screw shell). Green is the equipment ground.',
    gfci: 'Supply goes on LINE. Downstream outlets go on LOAD and are protected too. Click: TEST trips it, RESET restores power (only if LINE is powered).',
    splitrec: 'Click to break the brass tab so the top and bottom outlets can be fed separately. Never break the silver (neutral) tab on a single circuit.',
    waterheater: 'A 240 V heater needs both hot legs (L1 and L2) plus the equipment ground. No neutral.'
  }[p.type] || '');

  /* ---------- the energized-circuit analysis ---------- */
  const ROT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function tpos(parts, tid) {
    const [pid, k] = tid.split(':').map(Number), p = parts.find(q => q.id === pid); if (!p || !defs[p.type]) return { x: 0, y: 0 };
    const t = defs[p.type].terms[k] || [0, 0], [c, s] = ROT[p.rot || 0];
    return { x: p.x + t[0] * c - t[1] * s, y: p.y + t[0] * s + t[1] * c };
  }
  const describe = (parts, tid) => {
    if (!tid) return null; const [pid, k] = tid.split(':').map(Number), p = parts.find(q => q.id === pid);
    return p ? { pid, k, type: p.type, label: (defs[p.type].labels[k] || '') } : null;
  };
  function uf() {
    const par = new Map(), find = x => { if (!par.has(x)) par.set(x, x); let r = x; while (par.get(r) !== r) r = par.get(r); par.set(x, r); return r; };
    return { find, join: (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) par.set(ra, rb); } };
  }
  const panelOf = parts => parts.find(p => PANELS.includes(p.type));
  /* conductive edges: bonding jumper, wires, then device contacts (so closing a switch onto a fault is blamed on the switch).
     gfciOn: set of GFCI ids whose contacts are closed. */
  function edges(parts, wires, controlsOpen, gfciOn) {
    const P = panelOf(parts), meterT = new Set();
    parts.filter(p => p.type === 'housemeter').forEach(p => { meterT.add(p.id + ':0'); meterT.add(p.id + ':1'); });
    const list = [{ a: P.id + ':1', b: P.id + ':2', bond: true }];
    wires.forEach(w => { if (w.open || w.c === 'p' || meterT.has(w.a) || meterT.has(w.b)) return; list.push({ a: w.a, b: w.b, wire: w }); });
    parts.forEach(p => {
      if (p.type === 'splitrec' && !p.tabBroken) list.push({ a: p.id + ':0', b: p.id + ':1', dev: p });
      if (p.type === 'gfci' && gfciOn && gfciOn.has(p.id)) list.push({ a: p.id + ':0', b: p.id + ':2', dev: p, gfci: p }, { a: p.id + ':1', b: p.id + ':3', dev: p, gfci: p });
      if (controlsOpen) return;
      if (p.type === 'devicebox' && p.closed) list.push({ a: p.id + ':0', b: p.id + ':1', dev: p });
      if (p.type === 'threeway') list.push({ a: p.id + ':2', b: p.id + (p.pos ? ':1' : ':0'), dev: p });
      if (p.type === 'fourway') list.push(p.pos ? { a: p.id + ':0', b: p.id + ':3', dev: p } : { a: p.id + ':0', b: p.id + ':2', dev: p }, p.pos ? { a: p.id + ':1', b: p.id + ':2', dev: p } : { a: p.id + ':1', b: p.id + ':3', dev: p });
      if (p.type === 'dimmer' && (p.level || 0) > 0) list.push({ a: p.id + ':0', b: p.id + ':1', dev: p });
    });
    return list;
  }
  function build(list, skipBond) { const u = uf(); list.forEach(e => { if (!(skipBond && e.bond)) u.join(e.a, e.b); }); return u; }
  /* energized sources: L1 at +120 V and (double-pole) L2 at -120 V, so L1 to L2 reads 240 V */
  function sources(P) {
    if (P.breaker !== 'on' || P.installed === false) return [];
    const s = [{ t: P.id + ':0', v: 120 }]; if (P.type === 'panel240') s.push({ t: P.id + ':3', v: -120 }); return s;
  }
  function shorted(find, P, src) {
    const nb = find(P.id + ':1'), roots = src.map(x => find(x.t));
    return roots.some(r => r === nb) || (roots.length > 1 && roots[0] === roots[1]);
  }

  function analyze(parts, wires) {
    const P = panelOf(parts);
    const NB = P.id + ':1', GB = P.id + ':2', src = sources(P), energized = src.length > 0;
    /* pass 1: which GFCIs have proper LINE power (hot on LINE brass, neutral on LINE silver)? */
    const gfcis = parts.filter(p => p.type === 'gfci');
    const u1 = build(edges(parts, wires, false, new Set()));
    const srcRoots1 = src.map(x => u1.find(x.t));
    const armed = new Set(gfcis.filter(g => srcRoots1.includes(u1.find(g.id + ':0')) && u1.find(g.id + ':1') === u1.find(NB)).map(g => g.id));
    let msg = '';
    gfcis.forEach(g => {
      if (g.resetTry && !armed.has(g.id)) { g.tripped = true; msg = 'GFCI will not reset: there is no power on its LINE terminals. Is the breaker ON? Is the supply on LINE and not LOAD?'; }
      delete g.resetTry;
    });
    const closedG = new Set([...armed].filter(id => !parts.find(p => p.id === id).tripped));
    const list = edges(parts, wires, false, closedG), u = build(list), u2 = build(list, true), find = u.find, find2 = u2.find;
    /* the same circuit with every switch on and every GFCI reset: an outlet that would be hot then is "switched off", not broken */
    const onParts = parts.map(p => p.type === 'devicebox' ? Object.assign({}, p, { closed: true }) : p.type === 'dimmer' ? Object.assign({}, p, { level: 3 }) : p);
    const allG = build(edges(onParts, wires, false, new Set(gfcis.map(g => g.id))));
    const shortNow = src.length ? shorted(find, P, src) : find(P.id + ':0') === find(NB) || (P.type === 'panel240' && (find(P.id + ':3') === find(NB) || find(P.id + ':3') === find(P.id + ':0')));
    const pot = new Map(); src.forEach(x => pot.set(find(x.t), x.v)); if (!pot.has(find(NB))) pot.set(find(NB), 0);
    const hotRoots = src.map(x => find(x.t)), isHot = r => hotRoots.includes(r), nRoot = find(NB);
    const lamps = parts.filter(p => p.type === 'houselamp');
    for (let i = 0; i < 3; i++) lamps.forEach(l => {
      const a = find(l.id + ':0'), b = find(l.id + ':1');
      if (pot.has(a) && !pot.has(b)) pot.set(b, pot.get(a)); else if (pot.has(b) && !pot.has(a)) pot.set(a, pot.get(b));
    });
    const potOf = tid => tid ? (pot.has(find(tid)) ? pot.get(find(tid)) : null) : null;
    const warnings = [];
    const name = p => p.label ? p.label.split(' · ')[0] : defs[p.type].name;
    /* lamps */
    const dimmers = parts.filter(p => p.type === 'dimmer');
    const lampInfo = lamps.map(l => {
      const a = find(l.id + ':0'), b = find(l.id + ':1');
      const lit = energized && ((isHot(a) && b === nRoot) || (isHot(b) && a === nRoot));
      if (isHot(a) && isHot(b) && a !== b) warnings.push(name(l) + ': 240 V across a 120 V lamp. It would flash and burn out.');
      let level = lit ? 1 : 0;
      dimmers.forEach(d => { if (lit && (d.level || 0) > 0 && isHot(find(d.id + ':0'))) level = Math.min(level, d.level / 3); });
      const reversed = lit && isHot(b);
      if (reversed) warnings.push(name(l) + ': the silver screw shell is hot. Hot and neutral are reversed at the fixture.');
      if (find2(l.id + ':1') === find2(GB) && find2(l.id + ':1') !== find2(NB)) warnings.push(name(l) + ': the return is on the ground path. The ground must never carry normal current; run the white neutral to the neutral bar.');
      return { id: l.id, lit, level, reversed };
    });
    /* water heaters */
    const heaters = parts.filter(p => p.type === 'waterheater').map(h => {
      const a = find(h.id + ':0'), b = find(h.id + ':1');
      let run = null;
      if (isHot(a) && isHot(b) && a !== b) run = 240;
      else if ((isHot(a) && b === nRoot) || (isHot(b) && a === nRoot)) { run = 120; warnings.push(name(h) + ': it is on 120 V (hot to neutral), so it heats at a quarter of its power. A 240 V heater needs L1 and L2 from a double-pole breaker.'); }
      h._run = run; return { id: h.id, run };
    });
    /* switch in the neutral / switch that does not control the light */
    const controls = parts.filter(p => ['devicebox', 'threeway', 'fourway', 'dimmer'].includes(p.type));
    let switchedNeutral = false;
    if (energized && controls.length && lamps.length) {
      const uo = build(edges(parts, wires, true, closedG)), ho = src.map(x => uo.find(x.t));
      lamps.forEach(l => { if (ho.includes(uo.find(l.id + ':0')) || ho.includes(uo.find(l.id + ':1'))) switchedNeutral = true; });
      if (switchedNeutral) warnings.push('The fixture stays energized with the switch off. The switch must break the HOT (black) conductor, not the neutral.');
    }
    /* equipment grounding */
    const GREENS = { devicebox: [[2, 'green screw'], [3, 'box bond']], outletbox: [[2, 'green screw'], [3, 'box bond']], gfci: [[4, 'green screw'], [5, 'box bond']], splitrec: [[3, 'green screw'], [4, 'box bond']],
      threeway: [[3, 'green screw']], fourway: [[4, 'green screw']], dimmer: [[2, 'green screw']], houselamp: [[2, 'ground']], waterheater: [[2, 'ground']] };
    let groundsOk = true;
    parts.forEach(p => (GREENS[p.type] || []).forEach(([k, what]) => {
      const r = find2(p.id + ':' + k);
      if (r !== find2(GB)) { groundsOk = false; warnings.push(name(p) + ': the ' + what + ' is not connected to the ground bar.' + (r === find2(NB) ? ' It is on the neutral instead.' : '')); }
    }));
    /* conductor colour and screw rules */
    wires.forEach(w => {
      if (w.c === 'p' || w.open) return;
      const live = energized && isHot(find(w.a));
      if (live && w.c === 'n') warnings.push('A white conductor is carrying hot. Re-identify it with black or red tape at both ends, or use a black/red conductor.');
      if (live && w.c === 'g') warnings.push('A ground conductor is carrying hot. Bare/green is only for equipment grounding.');
    });
    const count = {}; wires.forEach(w => { if (w.c !== 'p') [w.a, w.b].forEach(t => { count[t] = (count[t] || 0) + 1; }); });
    Object.entries(count).forEach(([t, n]) => {
      const d = describe(parts, t); if (!d || n < 2 || PANELS.concat(['wireconnector', 'housemeter']).includes(d.type)) return;
      warnings.push('Two conductors under one screw (' + d.label.toLowerCase() + '). Use a pigtail and a wire connector.');
    });
    /* plug-in tester for any receptacle face: hot, neutral and ground terminals */
    const testOutlet = (hT, nT, gT) => {
      if (!energized) return 'off';
      const hotOk = isHot(find(hT)), nOk = find2(nT) === find2(NB), gOk = find2(gT) === find2(GB);
      if (isHot(find(nT)) && find2(hT) === find2(NB)) return 'Hot/neutral reversed';
      if (!hotOk) return src.map(x => allG.find(x.t)).includes(allG.find(hT)) ? 'off' : 'Open hot';
      if (!nOk) return 'Open neutral'; if (!gOk) return 'Open ground'; return 'Correct';
    };
    const outlets = [];
    parts.forEach(p => {
      if (p.type === 'outletbox') { p._tester = testOutlet(p.id + ':0', p.id + ':1', p.id + ':2'); outlets.push({ id: p.id, type: p.type, face: 'main', result: p._tester }); }
      if (p.type === 'gfci') { p._face = testOutlet(p.id + ':2', p.id + ':3', p.id + ':4'); outlets.push({ id: p.id, type: p.type, face: 'main', result: p._face }); }
      if (p.type === 'splitrec') {
        p._top = testOutlet(p.id + ':0', p.id + ':2', p.id + ':3'); p._bottom = testOutlet(p.id + ':1', p.id + ':2', p.id + ':3');
        outlets.push({ id: p.id, type: p.type, face: 'top', result: p._top }, { id: p.id, type: p.type, face: 'bottom', result: p._bottom });
      }
    });
    outlets.forEach(o => { if (!['Correct', 'off'].includes(o.result)) warnings.unshift('Plug-in tester (' + name(parts.find(p => p.id === o.id)) + (o.face !== 'main' ? ', ' + o.face : '') + '): ' + o.result.toUpperCase() + '.'); });
    const tester = (outlets.find(o => o.type === 'outletbox') || outlets[0] || {}).result || null;
    /* multimeters */
    const meters = parts.filter(p => p.type === 'housemeter').map(m => {
      const lead = k => { let t = null; wires.forEach(w => { if (w.a === m.id + ':' + k) t = w.b; else if (w.b === m.id + ':' + k) t = w.a; }); return t; };
      const ta = lead(0), tb = lead(1), mode = m.mode || 'V';
      let v = null, ohm = null, text = '', live = false;
      const pa = potOf(ta), pb = potOf(tb);
      if (mode === 'V') {
        v = ta && tb && pa !== null && pb !== null ? Math.abs(pa - pb) : 0;
        text = v ? (v + 0.3).toFixed(1) : '0.0';
      } else if (mode === 'R') {
        live = energized && (Math.abs(pa || 0) > 0 || Math.abs(pb || 0) > 0);
        if (live) text = 'LIVE!';
        else if (!ta || !tb) text = 'OL';
        else if (find(ta) === find(tb)) { ohm = 'short'; text = '0.3'; }
        else if (lamps.some(l => { const a = find(l.id + ':0'), b = find(l.id + ':1'); return (a === find(ta) && b === find(tb)) || (b === find(ta) && a === find(tb)); })) { ohm = 'load'; text = '18.4'; }
        else if (parts.some(h => h.type === 'waterheater' && ((find(h.id + ':0') === find(ta) && find(h.id + ':1') === find(tb)) || (find(h.id + ':1') === find(ta) && find(h.id + ':0') === find(tb))))) { ohm = 'load'; text = '12.8'; }
        else { ohm = 'open'; text = 'OL'; }
      }
      m._disp = text; m._warn = live;
      return { id: m.id, mode, a: describe(parts, ta), b: describe(parts, tb), v, ohm, live, text };
    });
    if (meters.some(m => m.live)) warnings.unshift('Your meter is on Ω with the circuit energized. Turn the breaker OFF before checking resistance or continuity.');
    lamps.forEach(l => { l._lvl = (lampInfo.find(x => x.id === l.id) || {}).level || 0; });
    const gfciInfo = gfcis.map(g => ({ id: g.id, tripped: !!g.tripped, armed: armed.has(g.id), face: g._face }));
    return { energized, shortNow, lampInfo, heaters, warnings, groundsOk, switchedNeutral, tester, outlets, gfciInfo, meters, list, find, src, msg };
  }

  const lineToLine = a => { if (a.src.length < 2) return false; const u = build(a.list); return u.find(a.src[0].t) === u.find(a.src[1].t); };
  function houseCompute(parts, wires) {
    const P = panelOf(parts);
    if (!P.breaker) P.breaker = 'off';
    let fx = null, msg = '';
    let a = analyze(parts, wires); msg = a.msg;
    if (a.energized && a.shortNow) {
      /* find the connection that completed the short: replay the edges in order */
      const u = uf(); let culprit = null;
      for (const e of a.list) { u.join(e.a, e.b); if (shorted(u.find, P, a.src)) { culprit = e; break; } }
      const u2 = build(a.list, true), ground = !shorted(u2.find, P, a.src);
      /* a ground fault downstream of a GFCI trips the GFCI (it senses the leakage) before the breaker */
      const gf = ground && a.list.filter(e => e.gfci).map(e => e.gfci).find(g => !shorted(build(a.list.filter(e => e.gfci !== g)).find, P, a.src));
      let x = P.x + 74, y = P.y - 22;
      if (culprit && culprit.wire) { const pa = tpos(parts, culprit.wire.a), pb = tpos(parts, culprit.wire.b); x = (pa.x + pb.x) / 2; y = (pa.y + pb.y) / 2; }
      else if (culprit && culprit.dev) { x = culprit.dev.x; y = culprit.dev.y; }
      if (gf) {
        gf.tripped = true; fx = { x, y, small: true, bx: gf.x, by: gf.y };
        msg = '⚡ Snap! The GFCI tripped in a fraction of a second: it sensed current leaking to ground. That speed is what keeps a person from being electrocuted. Fix the fault, then press RESET.';
      } else {
        if (culprit && culprit.wire) culprit.wire.charred = true; else if (culprit && culprit.dev) culprit.dev.scorch = (culprit.dev.scorch || 0) + 1;
        P.breaker = 'tripped'; P.trips = (P.trips || 0) + 1; P.scorch = 1;
        fx = { x, y, bx: P.x + 36, by: P.y - 20 };
        msg = '💥 BANG! ' + (ground ? 'Ground fault: the hot conductor touched the grounding path.' : lineToLine(a) ? 'Line-to-line short: L1 touched L2 at 240 V.' : 'Dead short: hot connected straight to neutral.') +
          ' The arc flash scorched the conductor and the breaker TRIPPED. Fix the wiring, then click the panel: tripped → OFF → ON.';
      }
      a = analyze(parts, wires);
    }
    const lit = a.lampInfo.some(l => l.lit);
    const ok = a.energized && !a.warnings.length && !a.shortNow;
    const loads = [];
    if (a.lampInfo.length) loads.push('light ' + (lit ? 'ON' : 'off'));
    if (a.heaters.length) loads.push('heater ' + (a.heaters.some(h => h.run === 240) ? 'HEATING' : a.heaters.some(h => h.run) ? 'weak' : 'off'));
    if (a.gfciInfo.length) loads.push('GFCI ' + (a.gfciInfo.some(g => g.tripped) ? 'TRIPPED' : 'reset'));
    const status = 'Breaker ' + (P.installed === false ? 'NOT INSTALLED' : P.breaker === 'on' ? 'ON' : P.breaker === 'off' ? 'OFF' : 'TRIPPED') + ' · ' + loads.map(x => x + ' · ').join('') +
      (a.warnings[0] || (a.energized ? 'No wiring problems found.' : 'De-energized: test before you touch.'));
    const res = {}; parts.forEach(p => { res[p.id] = { ready: ok, lit: false }; });
    return {
      res, wireI: {}, faults: [], faultWires: new Set(), meters: [], meggers: [], clamps: [], blew: [], blewBat: [], blewFuse: [], fx, msg,
      stats: {
        bulbs: [], lit: a.lampInfo.filter(l => l.lit).length, blown: 0, off: 0, batteries: 0, blownBat: 0, shorts: 0, faults: [], wiresRed: 0, wiresBlack: 0,
        switches: parts.filter(p => p.type === 'devicebox').map(p => ({ id: p.id, closed: !!p.closed })), junctions: 0, wires: wires.length, parts: parts.length, sel: null,
        meters: [], meggers: [], clamps: [], provers: 0, cables: 0, blownFuses: 0, hidden: 0,
        building: { correct: ok, safe: !a.shortNow, message: status, paths: {}, functional: false },
        house: {
          breaker: P.breaker, installed: P.installed !== false, energized: a.energized, trips: P.trips || 0, shortNow: a.shortNow, lamps: a.lampInfo, lit, heaters: a.heaters, warnings: a.warnings, ok,
          groundsOk: a.groundsOk, switchedNeutral: a.switchedNeutral, tester: a.tester, outlets: a.outlets, gfcis: a.gfciInfo, meters: a.meters,
          controls: parts.filter(p => ['devicebox', 'threeway', 'fourway', 'dimmer'].includes(p.type)).map(p => ({ id: p.id, type: p.type, closed: !!p.closed, pos: p.pos || 0, level: p.level || 0 })),
          tabBroken: parts.filter(p => p.type === 'splitrec').every(p => p.tabBroken),
          openWires: wires.filter(w => w.open).length, charred: wires.filter(w => w.charred).length
        }
      }
    };
  }
  BW.compute = (parts, wires) => panelOf(parts) ? houseCompute(parts, wires) : origCompute(parts, wires);
  BW.isHouse = parts => !!panelOf(parts);
  root.HouseWiring = { analyze, compute: houseCompute, testerMarkup };
})(window);
