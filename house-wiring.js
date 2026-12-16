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
    panelafci: { name: 'Breaker panel with AFCI breaker', terms: [[74, -22], [96, 96], [80, 156], [74, 12]], labels: ['AFCI BREAKER LOAD', 'NEUTRAL BAR', 'GROUND BAR', 'BREAKER NEUTRAL'], box: [-125, -195, 250, 390] },
    servicepanel: { name: 'Main service panel', terms: [[-26, -178], [96, 96], [80, 156], [26, -178]], labels: ['MAIN L1', 'NEUTRAL BAR', 'GROUND BAR', 'MAIN L2'], box: [-125, -195, 250, 390] },
    gfci: { name: 'GFCI receptacle in metal box', terms: [[42, -36], [-42, -36], [42, 18], [-42, 18], [28, 66], [-76, 65]], labels: ['LINE BRASS', 'LINE SILVER', 'LOAD BRASS', 'LOAD SILVER', 'GREEN', 'BOX BOND'], box: [-105, -100, 210, 200] },
    splitrec: { name: 'Half-switched receptacle in metal box', terms: [[42, -30], [42, 22], [-42, -4], [28, 64], [-76, 65]], labels: ['TOP BRASS', 'BOTTOM BRASS', 'SILVER', 'GREEN', 'BOX BOND'], box: [-105, -100, 210, 200] },
    fourway: { name: '4-way switch in metal box', terms: [[-42, -28], [-42, 22], [42, -28], [42, 22], [-28, 64]], labels: ['IN', 'IN', 'OUT', 'OUT', 'GREEN'], box: [-105, -100, 210, 200] },
    waterheater: { name: '240 V water heater', terms: [[-34, -100], [34, -100], [0, -70]], labels: ['L1', 'L2', 'GROUND'], box: [-80, -135, 160, 270] }
  });
  BW.types.p = { label: 'Meter test lead', color: '#e04040' };
  const HOUSE = ['panel', 'panel240', 'threeway', 'dimmer', 'houselamp', 'housemeter', 'gfci', 'splitrec', 'fourway', 'waterheater'];
  const PANELS = ['panel', 'panel240', 'panelafci', 'servicepanel'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const screw = (x, y, kind) => '<circle class="terminal-screw screw-' + kind + '" cx="' + x + '" cy="' + y + '" r="7.5"/><path class="screw-slot" d="M' + (x - 4) + ' ' + (y + 4) + ' l8 -8"/>';
  const port = (x, y, t, anchor) => '<text class="building-port" x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '">' + t + '</text>';

  /* ---------- drawings ---------- */
  function panelUnder(p) {
    const dp = p && (p.type === 'panel240' || p.type === 'panelafci'), svc = p && p.type === 'servicepanel';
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
        if (!svc && side === 'R' && (i === 2 || (dp && i === 3))) return; // our breaker is drawn on top, see markup
        const x = side === 'L' ? -66 : 6;
        if (svc) { h += '<rect class="slot-empty filler" x="' + x + '" y="' + (y - 14) + '" width="60" height="28" rx="3"/>'; return; }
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
    const st = p.breaker || 'off', dp = p.type === 'panel240', afci = p.type === 'panelafci';
    const amps = p.amps || (dp ? 30 : 15);
    let h = '';
    if (p.type === 'servicepanel') {
      h += '<rect class="brk-handle main" x="' + (st === 'on' ? -26 : -26) + '" y="' + (st === 'on' ? -152 : -140) + '" width="52" height="12" rx="3"/><text class="brk-state ' + st + '" x="0" y="-104">MAIN ' + (st === 'on' ? 'ON' : 'OFF') + '</text>';
      h += port(-40, -175, 'L1', 'end') + port(40, -175, 'L2', 'start');
      h += p.mbj ? '<circle class="terminal-screw screw-g" cx="96" cy="-16" r="6"/><path class="mbj" d="M96 -10 V-4"/>' : '<circle class="mbj-hole" cx="96" cy="-16" r="5"/><text class="slot-hint" x="96" y="-26" style="fill:#ff9b80">NO MBJ</text>';
    } else if (p.installed === false) {
      h += '<rect class="slot-empty" x="6" y="-34" width="60" height="28" rx="3"/><rect class="bus-stab" x="-2" y="-26" width="16" height="12" rx="2"/>';
      h += '<text class="brk-state off" x="36" y="-39">EMPTY</text>' + port(88, -19, 'BREAKER SCREW', 'start');
      h += '<text class="slot-hint" x="36" y="-16">click to install</text>';
    } else {
      const hx = st === 'on' ? 18 : st === 'off' ? 40 : 29, hgt = dp || afci ? 62 : 28;
      h += '<rect class="brk-body ours' + (st === 'tripped' ? ' tripped' : '') + (afci || p.gfci ? ' afci' : '') + '" x="6" y="-34" width="60" height="' + hgt + '" rx="3"/>';
      h += '<rect class="brk-handle ours" x="' + hx + '" y="-25" width="14" height="' + (dp ? 44 : 10) + '" rx="2"/>';
      if (dp) h += '<path d="M' + (hx + 2) + ' -10 h10" stroke="#9aa1a9" stroke-width="3"/>';
      if (afci || p.gfci) h += '<rect class="brk-test" x="14" y="' + (dp ? 14 : 2) + '" width="12" height="8" rx="2"/><text class="panel-print" x="44" y="' + (dp ? 21 : 9) + '" style="font-size:6px;fill:#ffd081">' + (afci ? (p.dual ? 'AFCI/GFCI' : 'AFCI') : 'GFCI') + '</text>';
      if (afci) h += '<path class="afci-pigtail" d="M66 12 h8"/>';
      h += '<text class="brk-state ' + st + '" x="36" y="-39">' + (st === 'on' ? 'ON' : st === 'off' ? 'OFF' : 'TRIPPED') + '</text>';
      if (st === 'tripped') h += '<path class="trip-flag" d="M50 -34 l6 -8 l4 8z"/>';
      h += '<path class="panel-print-bg" d="M8 -10 h20 v4 h-20z"/><text class="panel-print" x="18" y="-13" style="font-size:6px">' + amps + '</text>';
      h += dp ? port(88, -19, 'L1 · ' + amps + ' A', 'start') + port(88, 15, 'L2 · ' + amps + ' A', 'start') :
        afci ? port(88, -19, amps + ' A ' + (p.dual ? 'DUAL-FUNCTION' : 'AFCI') + ' · LOAD', 'start') + port(88, 15, 'BREAKER NEUTRAL', 'start') : port(88, -19, amps + ' A BREAKER', 'start');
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
  const DRAW = { panel: panelMarkup, panel240: panelMarkup, panelafci: panelMarkup, servicepanel: panelMarkup, threeway: threewayMarkup, dimmer: dimmerMarkup, houselamp: lampMarkup, housemeter: meterMarkup, gfci: gfciMarkup, splitrec: splitMarkup, fourway: fourwayMarkup, waterheater: heaterMarkup };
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
  const KINDS = { panel: ['h', 'n', 'g'], panel240: ['h', 'n', 'g', 'sh'], panelafci: ['h', 'n', 'g', 'n'], servicepanel: ['h', 'n', 'g', 'sh'], threeway: ['sh', 'sh', 'h', 'g'], dimmer: ['h', 'sh', 'g'], houselamp: ['h', 'n', 'g'], housemeter: ['sh', 'h'],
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
    panel: 'Click the breaker (outlined in gold) to switch it ON or OFF; click elsewhere on the panel to select it. A tripped breaker resets to OFF first. Wire from the breaker screw, the neutral bar and the ground bar.',
    panel240: 'A double-pole breaker connects to both hot legs (L1 and L2) at once: 240 V between them, 120 V from either one to neutral or ground. Click the breaker to switch it.',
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
  /* ampacity used for the wire-size checks (NM cable, 60 °C column) */
  const AMPACITY = { 14: 15, 12: 20, 10: 30, 8: 40, 6: 55 };
  /* largest breaker allowed on each size (240.4(B) lets 6 AWG at 55 A go on the next standard size, 60 A) */
  const MAXBRK = { 14: 15, 12: 20, 10: 30, 8: 40, 6: 60 };
  /* what can be plugged into a receptacle, in watts */
  const APPLIANCES = { lamp: ['Table lamp', 60], toaster: ['Toaster', 900], microwave: ['Microwave', 1200], kettle: ['Electric kettle', 1500], heater: ['Space heater', 1500], ac: ['Window A/C', 1100], washer: ['Washing machine', 700] };
  /* conductive edges: bonding jumpers, wires, then device contacts (so closing a switch onto a fault is blamed on the switch).
     gfciOn: set of GFCI ids whose contacts are closed. */
  function edges(parts, wires, controlsOpen, gfciOn) {
    const P = panelOf(parts), meterT = new Set();
    parts.filter(p => p.type === 'housemeter').forEach(p => { meterT.add(p.id + ':0'); meterT.add(p.id + ':1'); });
    const list = [];
    if (P.type !== 'servicepanel' || P.mbj) list.push({ a: P.id + ':1', b: P.id + ':2', bond: true });
    if (P.type === 'panelafci') list.push({ a: P.id + ':3', b: P.id + ':1', afciN: true });
    wires.forEach(w => { if (w.open || w.c === 'p' || meterT.has(w.a) || meterT.has(w.b)) return; list.push({ a: w.a, b: w.b, wire: w }); });
    parts.forEach(p => {
      if (p.type === 'splitrec' && !p.tabBroken) list.push({ a: p.id + ':0', b: p.id + ':1', dev: p });
      if (p.type === 'gfci' && gfciOn && gfciOn.has(p.id)) list.push({ a: p.id + ':0', b: p.id + ':2', dev: p, gfci: p }, { a: p.id + ':1', b: p.id + ':3', dev: p, gfci: p });
      if (p.type === 'subpanel') {
        if (p.bonded) list.push({ a: p.id + ':2', b: p.id + ':3', bond: true, subBond: p });
        if ((p.breaker || 'off') === 'on') list.push({ a: p.id + ':0', b: p.id + ':4', dev: p, sub: p });
      }
      if (controlsOpen) return;
      if (p.type === 'devicebox' && p.closed) list.push({ a: p.id + ':0', b: p.id + ':1', dev: p });
      if (p.type === 'threeway') list.push({ a: p.id + ':2', b: p.id + (p.pos ? ':1' : ':0'), dev: p });
      if (p.type === 'fourway') list.push(p.pos ? { a: p.id + ':0', b: p.id + ':3', dev: p } : { a: p.id + ':0', b: p.id + ':2', dev: p }, p.pos ? { a: p.id + ':1', b: p.id + ':2', dev: p } : { a: p.id + ':1', b: p.id + ':3', dev: p });
      if (p.type === 'dimmer' && (p.level || 0) > 0) list.push({ a: p.id + ':0', b: p.id + ':1', dev: p });
      if (p.type === 'bellbtn' && p.pressed) list.push({ a: p.id + ':0', b: p.id + ':1', dev: p });
    });
    return list;
  }
  function build(list, skipBond) { const u = uf(); list.forEach(e => { if (!(skipBond && e.bond)) u.join(e.a, e.b); }); return u; }
  /* energized sources: L1 at +120 V and L2 at -120 V, so L1 to L2 reads 240 V.
     With a meter base the utility is always live; otherwise the panel breaker is the source. */
  function sources(parts, P) {
    const mb = parts.find(p => p.type === 'meterbase');
    if (mb) return mb.blown ? [] : [{ t: mb.id + ':0', v: 120 }, { t: mb.id + ':1', v: -120 }];
    if (P.breaker !== 'on' || P.installed === false) return [];
    const s = [{ t: P.id + ':0', v: 120 }]; if (P.type === 'panel240') s.push({ t: P.id + ':3', v: -120 }); return s;
  }
  const refOf = (parts, P) => { const mb = parts.find(p => p.type === 'meterbase'); return mb ? mb.id + ':2' : P.id + ':1'; };
  function shorted(find, ref, src) {
    const nb = find(ref), roots = src.map(x => find(x.t));
    return roots.some(r => r === nb) || (roots.length > 1 && roots[0] === roots[1]);
  }

  function analyze(parts, wires) {
    const P = panelOf(parts);
    const NB = P.id + ':1', GB = P.id + ':2', REF = refOf(parts, P), src = sources(parts, P), energized = src.length > 0;
    /* pass 1: which GFCIs have proper LINE power (hot on LINE brass, neutral on LINE silver)? */
    const gfcis = parts.filter(p => p.type === 'gfci');
    const u1 = build(edges(parts, wires, false, new Set()));
    const srcRoots1 = src.map(x => u1.find(x.t));
    const armed = new Set(gfcis.filter(g => srcRoots1.includes(u1.find(g.id + ':0')) && u1.find(g.id + ':1') === u1.find(REF)).map(g => g.id));
    let msg = '';
    gfcis.forEach(g => {
      if (g.resetTry && !armed.has(g.id)) { g.tripped = true; msg = 'GFCI will not reset: there is no power on its LINE terminals. Is the breaker ON? Is the supply on LINE and not LOAD?'; }
      delete g.resetTry;
    });
    const closedG = new Set([...armed].filter(id => !parts.find(p => p.id === id).tripped));
    const list = edges(parts, wires, false, closedG), u = build(list), u2 = build(list, true), find = u.find, find2 = u2.find;
    const onParts = parts.map(p => p.type === 'devicebox' ? Object.assign({}, p, { closed: true }) : p.type === 'dimmer' ? Object.assign({}, p, { level: 3 }) : p.type === 'subpanel' ? Object.assign({}, p, { breaker: 'on' }) : p);
    const allG = build(edges(onParts, wires, false, new Set(gfcis.map(g => g.id))));
    const shortNow = src.length ? shorted(find, REF, src) : find(P.id + ':0') === find(NB) || (P.type === 'panel240' && (find(P.id + ':3') === find(NB) || find(P.id + ':3') === find(P.id + ':0')));
    const pot = new Map(); src.forEach(x => pot.set(find(x.t), x.v)); if (!pot.has(find(REF))) pot.set(find(REF), 0);
    const hotRoots = src.map(x => find(x.t)), isHot = r => hotRoots.includes(r), nRoot = find(REF);
    const powered = (h, n) => energized && isHot(find(h)) && find(n) === nRoot;
    const lamps = parts.filter(p => p.type === 'houselamp');
    for (let i = 0; i < 3; i++) lamps.forEach(l => {
      const a = find(l.id + ':0'), b = find(l.id + ':1');
      if (pot.has(a) && !pot.has(b)) pot.set(b, pot.get(a)); else if (pot.has(b) && !pot.has(a)) pot.set(a, pot.get(b));
    });
    parts.filter(p => p.type === 'groundrod' || p.type === 'waterpipe').forEach(p => { const r = find(p.id + ':0'); if (!pot.has(r)) pot.set(r, 0); });
    const warnings = [];
    const name = p => p.label ? p.label.split(' · ')[0] : defs[p.type].name;
    const loads = []; // { w: watts, v: 120 | 240, n: neutral terminal (for AFCI), id }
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
      if (lit) loads.push({ w: 60 * level, v: 120, n: l.id + (reversed ? ':0' : ':1'), id: l.id });
      return { id: l.id, lit, level, reversed };
    });
    /* fans */
    const fans = parts.filter(p => p.type === 'fan').map(f => { const on = powered(f.id + ':0', f.id + ':1'); f._on = on; if (on) loads.push({ w: 50, v: 120, n: f.id + ':1', id: f.id }); return { id: f.id, on }; });
    /* water heaters */
    const heaters = parts.filter(p => p.type === 'waterheater').map(h => {
      const a = find(h.id + ':0'), b = find(h.id + ':1');
      let run = null;
      if (isHot(a) && isHot(b) && a !== b) { run = 240; loads.push({ w: 4500, v: 240, id: h.id }); }
      else if ((isHot(a) && b === nRoot) || (isHot(b) && a === nRoot)) { run = 120; loads.push({ w: 1125, v: 120, n: h.id + ':1', id: h.id }); warnings.push(name(h) + ': it is on 120 V (hot to neutral), so it heats at a quarter of its power. A 240 V heater needs L1 and L2 from a double-pole breaker.'); }
      h._run = run; return { id: h.id, run };
    });
    /* 240/120 V appliances with a neutral: range and dryer (4-wire) */
    const appliances = parts.filter(p => p.type === 'range' || p.type === 'dryer').map(ap => {
      const a = find(ap.id + ':0'), b = find(ap.id + ':1'), hasN = find2(ap.id + ':2') === find2(NB) && energized;
      const v240 = energized && isHot(a) && isHot(b) && a !== b;
      const running = v240 && !!ap.on;
      ap._v240 = v240; ap._n = hasN; ap._run = running;
      if (running) loads.push({ w: ap.type === 'range' ? 4800 : 5400, v: 240, id: ap.id });
      if (v240 && !hasN) warnings.push(name(ap) + ': 240 V is there but no neutral, so the 120 V parts (clock, light, timer, motor) are dead. New work is 4-wire: L1, L2, neutral and ground.');
      if (find2(ap.id + ':2') === find2(GB) && find2(GB) !== find2(NB)) warnings.push(name(ap) + ': the neutral is landed on the ground. Old 3-wire hookups bonded them at the appliance; new installations must keep neutral and ground separate.');
      if (ap.needGfci && !P.gfci) warnings.push(name(ap) + ': a laundry-area 240 V receptacle needs GFCI protection (2020 NEC 210.8(A), kept by the NYC code). Use a 2-pole GFCI breaker.');
      return { id: ap.id, type: ap.type, v240, neutral: hasN, running };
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
      threeway: [[3, 'green screw']], fourway: [[4, 'green screw']], dimmer: [[2, 'green screw']], houselamp: [[2, 'ground']], waterheater: [[2, 'ground']],
      range: [[3, 'ground']], dryer: [[3, 'ground']], fan: [[2, 'ground']], xfmr: [[2, 'ground']], subpanel: [[3, 'ground bar']] };
    let groundsOk = true;
    parts.forEach(p => (GREENS[p.type] || []).forEach(([k, what]) => {
      const r = find2(p.id + ':' + k);
      if (r !== find2(GB)) { groundsOk = false; warnings.push(name(p) + ': the ' + what + ' is not connected to the ground bar.' + (r === find2(NB) ? ' It is on the neutral instead.' : '')); }
    }));
    /* subpanels: neutral and ground must stay separate downstream of the service */
    parts.filter(p => p.type === 'subpanel').forEach(sp => {
      if (sp.bonded) warnings.push(name(sp) + ': the bonding screw is still in. In a subpanel the neutral bar must be isolated from the can; otherwise normal neutral current flows on the ground wires and metal.');
      if (find2(sp.id + ':2') !== find2(NB)) warnings.push(name(sp) + ': its neutral bar is not connected to the main panel neutral.');
    });
    /* service: main bonding jumper, grounding electrodes, water pipe bond */
    let svc = null;
    const mbp = parts.find(p => p.type === 'meterbase');
    if (P.type === 'servicepanel') {
      svc = { l1: !!mbp && find(mbp.id + ':0') === find(P.id + ':0'), l2: !!mbp && find(mbp.id + ':1') === find(P.id + ':3'), n: !!mbp && find(mbp.id + ':2') === find(NB),
        rods: parts.filter(p => p.type === 'groundrod' && find2(p.id + ':0') === find2(GB)).length, water: parts.some(p => p.type === 'waterpipe' && find2(p.id + ':0') === find2(GB)) };
      if (!P.mbj) warnings.push('Main bonding jumper not installed: the ground bar is not connected to the neutral, so a ground fault could not trip a breaker.');
      const rods = parts.filter(p => p.type === 'groundrod'), onRods = rods.filter(r => find2(r.id + ':0') === find2(GB));
      if (rods.length && onRods.length < Math.min(2, rods.length)) warnings.push(onRods.length ? 'Only one ground rod is connected. A single rod must be proven 25 Ω or less, so the usual practice is a second rod at least 6 ft away.' : 'The grounding electrode conductor is not connected to the ground rods.');
      parts.filter(p => p.type === 'waterpipe').forEach(wp => { if (find2(wp.id + ':0') !== find2(GB)) warnings.push('The metal water pipe is not bonded. Bond it within 5 ft of where it enters the building.'); });
    }
    /* receptacles: tester patterns and plugged-in appliances */
    const testOutlet = (hT, nT, gT) => {
      if (!energized) return 'off';
      const hotOk = isHot(find(hT)), nOk = find2(nT) === find2(NB), gOk = find2(gT) === find2(GB);
      if (isHot(find(nT)) && find2(hT) === find2(NB)) return 'Hot/neutral reversed';
      if (!hotOk) return src.map(x => allG.find(x.t)).includes(allG.find(hT)) ? 'off' : 'Open hot';
      if (!nOk) return 'Open neutral'; if (!gOk) return 'Open ground'; return 'Correct';
    };
    const outlets = [];
    const plugLoads = (p, hT, nT) => { (p.plugs || []).forEach(k => { const ap = APPLIANCES[k]; if (ap && powered(hT, nT)) loads.push({ w: ap[1], v: 120, n: nT, id: p.id, plug: k }); }); p._plugOn = powered(hT, nT); };
    parts.forEach(p => {
      if (p.type === 'outletbox') { p._tester = (p.plugs || []).length ? null : testOutlet(p.id + ':0', p.id + ':1', p.id + ':2'); outlets.push({ id: p.id, type: p.type, face: 'main', result: testOutlet(p.id + ':0', p.id + ':1', p.id + ':2') }); plugLoads(p, p.id + ':0', p.id + ':1'); }
      if (p.type === 'gfci') { p._face = testOutlet(p.id + ':2', p.id + ':3', p.id + ':4'); outlets.push({ id: p.id, type: p.type, face: 'main', result: p._face }); plugLoads(p, p.id + ':2', p.id + ':3'); }
      if (p.type === 'splitrec') {
        p._top = testOutlet(p.id + ':0', p.id + ':2', p.id + ':3'); p._bottom = testOutlet(p.id + ':1', p.id + ':2', p.id + ':3');
        outlets.push({ id: p.id, type: p.type, face: 'top', result: p._top }, { id: p.id, type: p.type, face: 'bottom', result: p._bottom });
      }
    });
    const u1h = src.map(x => u1.find(x.t));
    parts.filter(p => p.type === 'outletbox' && p.needGfci).forEach(p => {
      const viaGfci = energized && isHot(find(p.id + ':0')) && !u1h.includes(u1.find(p.id + ':0'));
      if (energized && isHot(find(p.id + ':0')) && !viaGfci && !P.gfci) warnings.push(name(p) + ': this location needs GFCI protection (2020 NEC 210.8(A), kept by the NYC code). Feed it from a GFCI receptacle\'s LOAD side or use a GFCI breaker.');
    });
    outlets.forEach(o => { if (!['Correct', 'off'].includes(o.result)) warnings.unshift('Plug-in tester (' + name(parts.find(p => p.id === o.id)) + (o.face !== 'main' ? ', ' + o.face : '') + '): ' + o.result.toUpperCase() + '.'); });
    const tester = (outlets.find(o => o.type === 'outletbox') || outlets[0] || {}).result || null;
    /* smoke / CO alarms: powered by black + white, interconnected on the red */
    const alarms = parts.filter(p => p.type === 'smokealarm');
    const alarmInfo = alarms.map(al => {
      const on = powered(al.id + ':0', al.id + ':1'); al._on = on;
      if (energized && isHot(find(al.id + ':2'))) warnings.push(name(al) + ': the red interconnect is on 120 V. It is a low-energy signal wire; 120 V would destroy every alarm on it.');
      return { id: al.id, on, red: find(al.id + ':2') };
    });
    alarmInfo.forEach(a => {
      const al = parts.find(p => p.id === a.id);
      const source = alarmInfo.find(b => parts.find(p => p.id === b.id).testing && b.on);
      a.sounding = a.on && !!source && (source.id === a.id || (source.red === a.red && wires.some(w => w.a === a.id + ':2' || w.b === a.id + ':2')));
      al._sound = a.sounding;
    });
    /* doorbell: 120 V primary, about 16 V secondary, button, chime */
    const xf = parts.find(p => p.type === 'xfmr');
    let bell = null;
    if (xf) {
      const live = powered(xf.id + ':0', xf.id + ':1'), A = find(xf.id + ':3'), B = find(xf.id + ':4');
      if (live && A === B) warnings.push('The doorbell transformer\'s secondary is shorted. It will hum, overheat and (if it has one) its internal fuse opens.');
      if (energized && (isHot(A) || isHot(B))) warnings.push('120 V is on the bell wire. Line voltage and low-voltage wiring must never be connected.');
      if (live && A !== B && !pot.has(A)) { pot.set(A, 16); if (!pot.has(B)) pot.set(B, 0); }
      const ch = parts.find(p => p.type === 'chime'), bt = parts.find(p => p.type === 'bellbtn');
      const rings = !!ch && live && A !== B && ((find(ch.id + ':0') === A && find(ch.id + ':1') === B) || (find(ch.id + ':0') === B && find(ch.id + ':1') === A));
      if (rings && bt && !bt.pressed) warnings.push('The chime rings nonstop: the button is bypassed. The bell wire from the transformer must go through the button.');
      if (ch) ch._ring = rings;
      bell = { live, rings, pressed: !!(bt && bt.pressed) };
      if (live) loads.push({ w: 10, v: 120, n: xf.id + ':1', id: xf.id });
    }
    /* conductor colour, size and screw rules */
    const amps = P.type === 'servicepanel' ? 100 : (P.amps || (P.type === 'panel240' ? 30 : 15));
    const sub = parts.find(p => p.type === 'subpanel');
    wires.forEach(w => {
      if (w.c === 'p' || w.open || w.c === 'lv') return;
      const live = energized && isHot(find(w.a));
      if (live && w.c === 'n') warnings.push('A white conductor is carrying hot. Re-identify it with black or red tape at both ends, or use a black/red conductor.');
      if (live && w.c === 'g') warnings.push('A ground conductor is carrying hot. Bare/green is only for equipment grounding.');
      if (w.ga && w.c !== 'g') {
        const feeder = !sub || [w.a, w.b].some(t => t.startsWith(P.id + ':'));
        const brk = feeder ? amps : (sub.amps || 20);
        if (MAXBRK[w.ga] < brk) warnings.push(w.ga + ' AWG wire on a ' + brk + ' A breaker. ' + w.ga + ' AWG is good for ' + AMPACITY[w.ga] + ' A, so the breaker cannot protect it from overheating.');
      }
    });
    const count = {}; wires.forEach(w => { if (w.c !== 'p') [w.a, w.b].forEach(t => { count[t] = (count[t] || 0) + 1; }); });
    Object.entries(count).forEach(([t, n]) => {
      const d = describe(parts, t); if (!d || n < 2 || PANELS.concat(['wireconnector', 'housemeter', 'subpanel', 'groundrod', 'meterbase', 'smokealarm']).includes(d.type)) return;
      warnings.push('Two conductors under one screw (' + d.label.toLowerCase() + '). Use a pigtail and a wire connector.');
    });
    /* current: 120 V loads draw W/120 on one leg, 240 V loads draw W/240 on each leg */
    const current = Math.round(loads.reduce((a, l) => a + l.w / l.v, 0) * 10) / 10;
    /* which wires carry that current, and are any too small for it? */
    const carrying = w => !w.open && w.c !== 'p' && w.c !== 'g' && w.c !== 'lv' && current > 0 && (isHot(find(w.a)) || find(w.a) === nRoot);
    let heat = 0, hotWire = null;
    wires.forEach(w => {
      w._heat = 0;
      if (!carrying(w)) return;
      if (w.loose) { w._heat = 2; hotWire = hotWire || w; heat = 2; return; }
      if (w.ga) { const cap = AMPACITY[w.ga]; if (current > cap) { w._heat = 2; heat = 2; hotWire = hotWire || w; } else if (current > 0.8 * cap) { w._heat = 1; heat = Math.max(heat, 1); } }
    });
    if (heat === 2 && hotWire.loose) warnings.unshift('A loose connection is arcing and heating up. Arcing inside a wall is a leading cause of electrical fires: this is exactly what an AFCI is built to detect.');
    else if (heat === 2) warnings.unshift('🔥 ' + hotWire.ga + ' AWG wire carrying ' + current + ' A: the insulation is cooking and smoking, and the breaker will not trip because it is rated higher than the wire.');
    /* AFCI / dual-function breaker: the neutral must come back through the breaker */
    let afciTrip = '';
    if (P.type === 'panelafci' && energized && current > 0) {
      const u3 = build(list.filter(e => !e.afciN));
      if (loads.some(l => l.n && u3.find(l.n) === u3.find(NB))) afciTrip = 'The ' + (P.dual ? 'dual-function' : 'AFCI') + ' breaker tripped: the circuit neutral is on the neutral bar, so the breaker saw current go out and not come back through it. Land the white on the BREAKER NEUTRAL terminal.';
      else if (wires.some(w => w.loose && carrying(w))) afciTrip = 'The AFCI breaker tripped: it recognized the electrical signature of arcing at a loose connection. Tighten the connection, then reset the breaker.';
    }
    /* multimeters */
    const potOf = tid => tid ? (pot.has(find(tid)) ? pot.get(find(tid)) : null) : null;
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
    const mb = parts.find(p => p.type === 'meterbase'); if (mb) mb._spin = current > 0;
    const gfciInfo = gfcis.map(g => ({ id: g.id, tripped: !!g.tripped, armed: armed.has(g.id), face: g._face }));
    return { energized, shortNow, lampInfo, heaters, appliances, fans, alarms: alarmInfo, bell, warnings, groundsOk, switchedNeutral, tester, outlets, gfciInfo, meters, list, find, src, REF, msg, current, amps, heat, afciTrip, sub, svc };
  }

  const lineToLine = a => { if (a.src.length < 2) return false; const u = build(a.list); return u.find(a.src[0].t) === u.find(a.src[1].t); };
  /* re-checked a few seconds after an overload starts: still overloaded? the breaker's bimetal has heated up and it trips */
  BW.later = (parts, wires) => {
    const P = panelOf(parts); if (!P) return false;
    const a = analyze(parts, wires);
    if (a.sub && a.sub.breaker === 'on' && a.current > (a.sub.amps || 20)) { a.sub.breaker = 'tripped'; a.sub._tripMsg = a.current; return true; }
    if (P.breaker === 'on' && a.current > a.amps) { P.breaker = 'tripped'; P._tripMsg = a.current; P.trips = (P.trips || 0) + 1; return true; }
    return false;
  };
  function houseCompute(parts, wires) {
    const P = panelOf(parts);
    if (!P.breaker) P.breaker = P.type === 'servicepanel' ? 'off' : 'off';
    let fx = null, msg = '', later = null;
    let a = analyze(parts, wires); msg = a.msg;
    if (a.energized && a.shortNow) {
      /* find the connection that completed the short: replay the edges in order */
      const u = uf(); let culprit = null;
      for (const e of a.list) { u.join(e.a, e.b); if (shorted(u.find, a.REF, a.src)) { culprit = e; break; } }
      const u2 = build(a.list, true), ground = !shorted(u2.find, a.REF, a.src);
      /* the protective device closest to the fault opens: GFCI (ground faults), subpanel breaker, then the main source */
      const clears = drop => !shorted(build(a.list.filter(e => e !== drop && !(drop.gfci && e.gfci === drop.gfci))).find, a.REF, a.src);
      const gf = ground && a.list.filter(e => e.gfci).find(clears);
      const sb = a.list.find(e => e.sub && clears(e));
      let x = P.x + 74, y = P.y - 22;
      if (culprit && culprit.wire) { const pa = tpos(parts, culprit.wire.a), pb = tpos(parts, culprit.wire.b); x = (pa.x + pb.x) / 2; y = (pa.y + pb.y) / 2; }
      else if (culprit && culprit.dev) { x = culprit.dev.x; y = culprit.dev.y; }
      const mb = parts.find(p => p.type === 'meterbase');
      if (gf) {
        gf.gfci.tripped = true; fx = { x, y, small: true };
        msg = '⚡ Snap! The GFCI tripped in a fraction of a second: it sensed current leaking to ground. That speed is what keeps a person from being electrocuted. Fix the fault, then press RESET.';
      } else if (ground && (P.gfci || (P.type === 'panelafci' && P.dual)) && !sb) {
        P.breaker = 'tripped'; fx = { x, y, small: true };
        msg = '⚡ The ' + (P.gfci ? 'GFCI' : 'dual-function') + ' breaker tripped instantly on the ground fault, before it could become a bang. Fix the fault, then reset the breaker.';
      } else {
        if (culprit && culprit.wire) culprit.wire.charred = true; else if (culprit && culprit.dev) culprit.dev.scorch = (culprit.dev.scorch || 0) + 1;
        const kind = ground ? 'Ground fault: the hot conductor touched the grounding path.' : lineToLine(a) ? 'Line-to-line short: L1 touched L2 at 240 V.' : 'Dead short: hot connected straight to neutral.';
        if (sb) { sb.sub.breaker = 'tripped'; fx = { x, y, bx: sb.sub.x + 30, by: sb.sub.y - 20 }; msg = '💥 BANG! ' + kind + ' The 20 A breaker in the subpanel tripped (the closest breaker to the fault opens first). Fix it, then reset that breaker.'; }
        else if (mb) { mb.blown = true; fx = { x, y, bx: mb.x, by: mb.y }; msg = '💥 BOOM! ' + kind + ' On the service conductors there is no breaker in front of you: only the utility transformer\'s fuse. It blew, the street feed is out, and in real life that arc can kill. Click the meter to call the utility.'; }
        else {
          P.breaker = 'tripped'; P.trips = (P.trips || 0) + 1; P.scorch = 1; fx = { x, y, bx: P.x + 36, by: P.y - 20 };
          msg = '💥 BANG! ' + kind + ' The arc flash scorched the conductor and the breaker TRIPPED. Fix the wiring, then click the breaker: tripped → OFF → ON.';
        }
      }
      a = analyze(parts, wires);
    }
    if (a.afciTrip) { P.breaker = 'tripped'; msg = '⚡ ' + a.afciTrip; fx = { x: P.x + 36, y: P.y - 20, small: true }; a = analyze(parts, wires); }
    if (P._tripMsg) { msg = 'Click. The breaker tripped after a few seconds: ' + P._tripMsg + ' A on a ' + a.amps + ' A breaker. Overloads trip on heat, after seconds to minutes; only a short trips instantly. Unplug something, then reset it.'; delete P._tripMsg; }
    if (a.sub && a.sub._tripMsg) { msg = 'Click. The subpanel\'s 20 A breaker tripped after a few seconds: ' + a.sub._tripMsg + ' A is an overload. Unplug something, then reset it.'; delete a.sub._tripMsg; }
    if (a.energized && (a.current > a.amps || (a.sub && a.sub.breaker === 'on' && a.current > (a.sub.amps || 20)))) later = { ms: 4000 };
    const hotNow = wires.some(w => w._heat === 2);
    if (hotNow && !P._wasHot && !msg) msg = a.warnings[0].replace('🔥 ', '🔥 Smoke! ');
    P._wasHot = hotNow;
    const lit = a.lampInfo.some(l => l.lit);
    const ok = a.energized && !a.warnings.length && !a.shortNow;
    const loads = [];
    if (a.current > 0) loads.push(a.current + ' A of ' + (a.sub && a.sub.breaker === 'on' ? (a.sub.amps || 20) : a.amps) + ' A' + (a.current > a.amps ? ' OVERLOAD' : ''));
    if (a.lampInfo.length) loads.push('light ' + (lit ? 'ON' : 'off'));
    if (a.heaters.length) loads.push('heater ' + (a.heaters.some(h => h.run === 240) ? 'HEATING' : a.heaters.some(h => h.run) ? 'weak' : 'off'));
    if (a.gfciInfo.length) loads.push('GFCI ' + (a.gfciInfo.some(g => g.tripped) ? 'TRIPPED' : 'reset'));
    const mb = parts.find(p => p.type === 'meterbase');
    const head = mb ? 'Utility ' + (mb.blown ? 'FUSE BLOWN' : 'LIVE') + ' · main ' + (P.breaker === 'on' ? 'ON' : 'OFF') : 'Breaker ' + (P.installed === false ? 'NOT INSTALLED' : P.breaker === 'on' ? 'ON' : P.breaker === 'off' ? 'OFF' : 'TRIPPED');
    const status = head + ' · ' + loads.map(x => x + ' · ').join('') + (a.warnings[0] || (a.energized ? 'No wiring problems found.' : 'De-energized: test before you touch.'));
    const res = {}; parts.forEach(p => { res[p.id] = { ready: ok, lit: false }; });
    return {
      res, wireI: {}, faults: [], faultWires: new Set(), meters: [], meggers: [], clamps: [], blew: [], blewBat: [], blewFuse: [], fx, msg, later,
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
          openWires: wires.filter(w => w.open).length, charred: wires.filter(w => w.charred).length,
          current: a.current, amps: a.amps, overload: a.current > a.amps, heat: a.heat, loose: wires.filter(w => w.loose).length,
          appliances: a.appliances, fans: a.fans, alarms: a.alarms, bell: a.bell,
          sub: a.sub ? { breaker: a.sub.breaker || 'off', bonded: !!a.sub.bonded } : null,
          service: P.type === 'servicepanel' ? Object.assign({ mbj: !!P.mbj, main: P.breaker, blown: !!(mb && mb.blown) }, a.svc) : null,
          panel: { type: P.type, amps: a.amps, gfci: !!P.gfci, dual: !!P.dual },
          gauges: wires.filter(w => w.ga && w.c !== 'g').map(w => w.ga)
        }
      }
    };
  }
  BW.compute = (parts, wires) => panelOf(parts) ? houseCompute(parts, wires) : origCompute(parts, wires);
  BW.isHouse = parts => !!panelOf(parts);
  /* wire repairs offered in the inspector */
  BW.wireActions = w => w.loose ? [['tighten', 'Tighten connection']] : [];
  BW.wireAction = (w, k) => { if (k === 'tighten') { delete w.loose; return 'Tightened to the torque marked on the device. No more arcing.'; } return ''; };
  /* inspector buttons for parts: plug appliances into receptacles */
  BW.actions = p => {
    if (['outletbox', 'gfci'].includes(p.type) && p.plugsOk) return Object.entries(APPLIANCES).filter(([k]) => !p.plugsOk.length || p.plugsOk.includes(k)).map(([k, v]) => ['plug:' + k, (p.plugs || []).includes(k) ? 'Unplug ' + v[0].toLowerCase() : 'Plug in ' + v[0].toLowerCase() + ' (' + v[1] + ' W)']).concat((p.plugs || []).length ? [['unplug', 'Unplug everything']] : []);
    return [];
  };
  BW.action = (p, k) => {
    if (k === 'unplug') { p.plugs = []; return 'Everything unplugged.'; }
    if (k.startsWith('plug:')) { const a = k.slice(5); p.plugs = p.plugs || []; if (p.plugs.includes(a)) { p.plugs = p.plugs.filter(x => x !== a); return 'Unplugged the ' + APPLIANCES[a][0].toLowerCase() + '.'; } p.plugs.push(a); return 'Plugged in the ' + APPLIANCES[a][0].toLowerCase() + ': ' + APPLIANCES[a][1] + ' W ≈ ' + (APPLIANCES[a][1] / 120).toFixed(1) + ' A.'; }
    return '';
  };
  BW.opLabel = p => ({ panel: 'Switch breaker', panel240: 'Switch breaker', panelafci: 'Switch breaker', threeway: 'Flip switch', fourway: 'Flip switch', dimmer: 'Step dimmer', housemeter: 'Turn dial', gfci: 'TEST / RESET', splitrec: 'Break tab' }[p.type] || 'Operate');
  root.HouseWiring = { analyze, compute: houseCompute, testerMarkup, APPLIANCES, AMPACITY, DRAW, KINDS, HOUSE, PANELS, helpers: { screw, port, yoke, outletFace, esc } };
})(window);
