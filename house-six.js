/* Lesson 6 hardware: utility meter base, ground rods, water-pipe bond, garage subpanel, range, dryer,
   bath exhaust fan, interconnected smoke/CO alarms, doorbell transformer, button and chime, and
   appliances plugged into receptacles. The circuit behaviour lives in house-wiring.js. */
(function (root) {
  'use strict';
  const BW = root.BoxWiring, HW = root.HouseWiring, defs = BW.defs, { screw, port, esc } = HW.helpers;
  Object.assign(defs, {
    meterbase: { name: 'Utility meter base', terms: [[-30, 74], [30, 74], [0, 88]], labels: ['LOAD L1', 'LOAD L2', 'LOAD NEUTRAL'], box: [-62, -100, 124, 200] },
    groundrod: { name: 'Ground rod', terms: [[0, -44]], labels: ['ROD CLAMP'], box: [-34, -64, 68, 150] },
    waterpipe: { name: 'Metal water pipe', terms: [[0, -16]], labels: ['PIPE CLAMP'], box: [-90, -40, 180, 80] },
    subpanel: { name: 'Garage subpanel', terms: [[-30, -124], [30, -124], [-62, 40], [62, 104], [56, -40]], labels: ['FEED L1', 'FEED L2', 'NEUTRAL BAR', 'GROUND BAR', '20 A BREAKER'], box: [-100, -150, 200, 300] },
    range: { name: 'Electric range', terms: [[-46, -96], [46, -96], [0, -96], [0, -66]], labels: ['L1', 'L2', 'NEUTRAL', 'GROUND'], box: [-95, -120, 190, 240] },
    dryer: { name: 'Electric dryer', terms: [[-46, -96], [46, -96], [0, -96], [0, -66]], labels: ['L1', 'L2', 'NEUTRAL', 'GROUND'], box: [-85, -120, 170, 240] },
    fan: { name: 'Bath exhaust fan', terms: [[44, -34], [-44, -34], [0, 52]], labels: ['BLACK', 'WHITE', 'GROUND'], box: [-66, -66, 132, 132] },
    smokealarm: { name: 'Smoke/CO alarm', terms: [[-38, 38], [0, 50], [38, 38]], labels: ['BLACK', 'WHITE', 'RED'], box: [-58, -58, 116, 116] },
    xfmr: { name: 'Doorbell transformer', terms: [[-46, -30], [-46, 6], [-26, 46], [48, -22], [48, 18]], labels: ['BLACK 120 V', 'WHITE 120 V', 'GROUND', '16 V', '16 V'], box: [-70, -66, 140, 132] },
    bellbtn: { name: 'Doorbell button', terms: [[-18, 34], [18, 34]], labels: ['BTN', 'BTN'], box: [-38, -48, 76, 96] },
    chime: { name: 'Door chime', terms: [[-30, 36], [30, 36]], labels: ['TRANS', 'FRONT'], box: [-74, -54, 148, 108] }
  });
  BW.types.lv = { label: 'Bell wire · 18 AWG low voltage', color: '#d9d4c3' };
  ['meterbase', 'groundrod', 'waterpipe', 'subpanel', 'range', 'dryer', 'fan', 'smokealarm', 'xfmr', 'bellbtn', 'chime'].forEach(t => HW.HOUSE.push(t));
  Object.assign(HW.KINDS, {
    meterbase: ['h', 'sh', 'n'], groundrod: ['g'], waterpipe: ['g'], subpanel: ['h', 'sh', 'n', 'g', 'h'], range: ['h', 'sh', 'n', 'g'], dryer: ['h', 'sh', 'n', 'g'],
    fan: ['h', 'n', 'g'], smokealarm: ['h', 'n', 'sh'], xfmr: ['h', 'n', 'g', 'lv', 'lv'], bellbtn: ['lv', 'lv'], chime: ['lv', 'lv']
  });

  /* ---------- drawings ---------- */
  const D = HW.DRAW;
  D.meterbase = p => {
    let h = '<path class="svc-drop" d="M-30 -100 V-80 M30 -100 V-80 M0 -100 V-80"/><text class="panel-print light" x="0" y="-104">FROM UTILITY</text>';
    h += '<rect class="box-shadow" x="-54" y="-72" width="116" height="176" rx="14"/><rect class="mb-pan" x="-58" y="-78" width="116" height="176" rx="14"/>';
    h += '<circle class="mb-ring" cx="0" cy="-6" r="44"/><circle class="mb-glass" cx="0" cy="-6" r="38"/><rect class="mb-face" x="-26" y="-30" width="52" height="30" rx="3"/>';
    h += '<text class="mb-kwh" x="0" y="-12">' + (p.blown ? '----' : '04 731') + '</text><text class="panel-print" x="0" y="-2" style="fill:#3a4047">kWh</text>';
    h += '<rect class="mb-disk' + (p._spin ? ' spin' : '') + '" x="-18" y="6" width="36" height="4" rx="2"/><path class="bulb-shine" d="M-26 -30 Q-32 -16 -26 -4"/>';
    h += '<rect class="mb-lugs" x="-46" y="58" width="92" height="38" rx="4"/>';
    h += screw(-30, 74, 'h') + screw(30, 74, 'h') + screw(0, 88, 'n');
    h += port(-30, 112, 'L1') + port(30, 112, 'L2') + port(0, 106, 'N');
    if (p.blown) h += '<text class="scorch-txt" x="0" y="128">UTILITY FUSE BLOWN · click to call</text>';
    return h;
  };
  D.groundrod = () => '<rect class="earth" x="-32" y="-30" width="64" height="112" rx="4"/><path class="earth-grain" d="M-26 -10 h10 M6 4 h14 M-20 30 h12 M4 52 h16 M-24 70 h10"/>' +
    '<rect class="rod" x="-4" y="-56" width="8" height="136" rx="3"/><rect class="acorn" x="-9" y="-52" width="18" height="14" rx="4"/>' + screw(0, -44, 'g') + '<text class="panel-print light" x="0" y="96">8 FT COPPER-CLAD ROD</text>';
  D.waterpipe = () => '<rect class="wall-cut" x="-90" y="-36" width="24" height="72"/><rect class="pipe" x="-66" y="-10" width="150" height="20" rx="4"/><rect class="pipe-joint" x="40" y="-14" width="14" height="28" rx="3"/>' +
    '<rect class="pipe-clamp" x="-12" y="-16" width="24" height="32" rx="4"/>' + screw(0, -16, 'g') + '<text class="panel-print light" x="10" y="30">METAL WATER SERVICE · BOND HERE</text>';
  D.subpanel = p => {
    const st = p.breaker || 'off';
    let h = '<rect class="box-shadow" x="-92" y="-142" width="194" height="296" rx="8"/><rect class="panel-can" x="-96" y="-146" width="192" height="292" rx="7"/><rect class="panel-pan" x="-84" y="-134" width="168" height="268" rx="4"/>';
    h += '<rect class="panel-bus" x="-6" y="-108" width="12" height="160" rx="2"/>';
    [-80, -40, 0].forEach((y, i) => ['L', 'R'].forEach(sd => { if (sd === 'R' && i === 1) return; const x = sd === 'L' ? -54 : 6; h += '<rect class="slot-empty filler" x="' + x + '" y="' + (y - 12) + '" width="48" height="24" rx="3"/>'; }));
    const hx = st === 'on' ? 16 : st === 'off' ? 32 : 24;
    h += '<rect class="brk-body ours' + (st === 'tripped' ? ' tripped' : '') + '" x="6" y="-52" width="48" height="24" rx="3"/><rect class="brk-handle ours" x="' + hx + '" y="-45" width="12" height="10" rx="2"/>';
    h += '<text class="brk-state ' + st + '" x="30" y="-57">' + (st === 'on' ? 'ON' : st === 'off' ? 'OFF' : 'TRIPPED') + '</text><text class="panel-print" x="16" y="-31" style="font-size:6px">20</text>';
    h += '<rect class="sub-main" x="-42" y="-132" width="84" height="18" rx="3"/><text class="panel-print" x="0" y="-120">MAIN LUGS · 60 A FEED</text>';
    // isolated neutral bar on white insulators, ground bar bonded to the can
    h += '<rect class="insulator" x="-72" y="-28" width="20" height="8" rx="2"/><rect class="insulator" x="-72" y="104" width="20" height="8" rx="2"/><rect class="panel-bar" x="-70" y="-24" width="16" height="132" rx="2"/>';
    for (let y = -14; y <= 100; y += 14) h += '<circle class="bar-screw" cx="-62" cy="' + y + '" r="3.2"/>';
    h += '<rect class="panel-bar ground" x="-30" y="96" width="104" height="16" rx="2"/>';
    for (let x = -20; x <= 66; x += 13) h += '<circle class="bar-screw" cx="' + x + '" cy="104" r="3.2"/>';
    h += p.bonded ? '<circle class="terminal-screw screw-g" cx="-62" cy="-36" r="6"/><path class="mbj" d="M-62 -30 V-24"/><text class="slot-hint" x="-30" y="-38" style="fill:#ff9b80">BOND SCREW IN</text>' : '<circle class="mbj-hole" cx="-62" cy="-36" r="4"/><text class="slot-hint" x="-30" y="-38">bond screw out</text>';
    h += port(-44, -121, 'L1', 'end') + port(44, -121, 'L2', 'start') + port(-76, 44, 'NEUTRAL', 'end') + port(62, 124, 'GROUND') + port(68, -37, '20 A', 'start');
    if (p.scorch) h += '<ellipse class="scorch" cx="50" cy="-40" rx="12" ry="8"/>';
    return h;
  };
  const termBlock = () => '<rect class="term-block" x="-64" y="-108" width="128" height="58" rx="5"/>' + screw(-46, -96, 'h') + screw(46, -96, 'h') + screw(0, -96, 'n') + screw(0, -66, 'g') +
    port(-46, -76, 'L1') + port(46, -76, 'L2') + port(-14, -93, 'N', 'end') + port(14, -63, 'GND', 'start');
  D.range = p => {
    const run = p._run, clock = p._v240 && p._n;
    let h = '<rect class="box-shadow" x="-84" y="-46" width="176" height="170" rx="8"/><rect class="appl-body" x="-88" y="-50" width="176" height="170" rx="8"/><rect class="cooktop" x="-84" y="-46" width="168" height="66" rx="5"/>';
    [[-46, -24], [46, -24], [-46, 2], [46, 2]].forEach(([x, y], i) => { h += '<circle class="burner' + (run && i < 2 ? ' on' : '') + '" cx="' + x + '" cy="' + y + '" r="' + (i < 2 ? 15 : 11) + '"/><circle class="burner-coil' + (run && i < 2 ? ' on' : '') + '" cx="' + x + '" cy="' + y + '" r="' + (i < 2 ? 9 : 6) + '"/>'; });
    h += '<rect class="appl-panel" x="-84" y="24" width="168" height="18" rx="3"/><text class="appl-clock' + (clock ? ' on' : '') + '" x="0" y="37">' + (clock ? '12:00' : '--:--') + '</text>';
    h += '<rect class="oven-door" x="-74" y="48" width="148" height="64" rx="6"/><rect class="oven-window' + (run ? ' on' : '') + '" x="-50" y="58" width="100" height="40" rx="4"/>';
    h += termBlock() + '<text class="sw-pos" x="0" y="136">' + (run ? 'HEATING · click to turn off' : p._v240 ? 'ready · click to turn on' : 'no 240 V') + '</text>';
    return h;
  };
  D.dryer = p => {
    const run = p._run;
    let h = '<rect class="box-shadow" x="-74" y="-46" width="156" height="170" rx="10"/><rect class="appl-body" x="-78" y="-50" width="156" height="170" rx="10"/><rect class="appl-panel" x="-74" y="-46" width="148" height="26" rx="4"/>';
    h += '<circle class="dial" cx="-50" cy="-33" r="8"/><text class="appl-clock' + (p._v240 && p._n ? ' on' : '') + '" x="30" y="-28">' + (p._v240 && p._n ? (run ? '0:42' : 'READY') : '----') + '</text>';
    h += '<circle class="drum-door" cx="0" cy="46" r="48"/><circle class="drum-glass" cx="0" cy="46" r="38"/><g class="drum' + (run ? ' spin' : '') + '" style="transform-origin:0px 46px"><path class="drum-cloth" d="M-20 40 q10 -14 24 -4 q12 10 -6 18z M8 56 q14 -6 16 8"/></g>';
    h += termBlock() + '<text class="sw-pos" x="0" y="136">' + (run ? 'DRYING · click to stop' : p._v240 ? 'ready · click to start' : 'no 240 V') + '</text>';
    return h;
  };
  D.fan = p => {
    let h = '<rect class="box-shadow" x="-58" y="-56" width="120" height="120" rx="6"/><rect class="fan-housing" x="-62" y="-62" width="124" height="124" rx="6"/><circle class="fan-well" cx="0" cy="0" r="44"/>';
    h += '<g class="fan-blades' + (p._on ? ' spin' : '') + '">' + [0, 72, 144, 216, 288].map(a => '<path class="fan-blade" transform="rotate(' + a + ')" d="M0 0 C10 -6 30 -12 36 -4 C30 6 12 6 0 0z"/>').join('') + '<circle class="fan-hub" r="7"/></g>';
    h += '<g class="fan-grille">' + [-36, -24, -12, 0, 12, 24, 36].map(y => '<path d="M' + (-Math.sqrt(44 * 44 - y * y)) + ' ' + y + ' H' + Math.sqrt(44 * 44 - y * y) + '"/>').join('') + '</g>';
    h += screw(44, -34, 'h') + screw(-44, -34, 'n') + screw(0, 52, 'g') + port(44, -48, 'BLACK') + port(-44, -48, 'WHITE') + port(20, 66, 'GROUND', 'start');
    h += '<text class="sw-pos" x="0" y="82">' + (p._on ? 'running' : 'off') + '</text>';
    return h;
  };
  D.smokealarm = p => {
    let h = '<path class="octagon" d="M-22 -54 H22 L54 -22 V22 L22 54 H-22 L-54 22 V-22z"/>';
    h += '<circle class="alarm-shadow" cx="3" cy="4" r="40"/><circle class="alarm-body" r="40"/><circle class="alarm-ring" r="30"/>';
    for (let i = 0; i < 12; i++) h += '<rect class="alarm-slot" x="-1.5" y="-28" width="3" height="9" rx="1.5" transform="rotate(' + i * 30 + ')"/>';
    h += '<circle class="alarm-btn" r="10"/><text class="gfci-btn-txt" y="2" style="fill:#555;font-size:5px">TEST</text>';
    h += '<circle class="alarm-led' + (p._sound ? ' alarm' : p._on ? ' on' : '') + '" cx="20" cy="-20" r="3"/>';
    if (p._sound) h += '<g class="alarm-waves"><path d="M50 -30 a40 40 0 0 1 0 60"/><path d="M62 -40 a52 52 0 0 1 0 80"/><path d="M-50 -30 a40 40 0 0 0 0 60"/><path d="M-62 -40 a52 52 0 0 0 0 80"/></g><text class="alarm-beep" x="0" y="-64">BEEP BEEP BEEP</text>';
    h += screw(-38, 38, 'h') + screw(0, 50, 'n') + screw(38, 38, 'sh') + port(-52, 42, 'BLACK', 'end') + port(0, 70, 'WHITE') + port(52, 42, 'RED', 'start');
    h += '<text class="sw-pos" x="0" y="100">' + (p.testing ? 'TEST held · click to release' : p._on ? 'powered · click to TEST' : 'no power') + '</text>';
    return h;
  };
  D.xfmr = p => {
    let h = '<rect class="box-shadow" x="-56" y="-52" width="120" height="112" rx="8"/><rect class="building-shell" x="-62" y="-58" width="120" height="112" rx="8"/><rect class="box-interior" x="-52" y="-48" width="100" height="92" rx="4"/>';
    h += '<rect class="xf-core" x="-2" y="-40" width="52" height="76" rx="4"/><path class="xf-lam" d="M2 -30 h44 M2 -20 h44 M2 -10 h44 M2 0 h44 M2 10 h44 M2 20 h44"/><rect class="xf-label" x="6" y="-8" width="36" height="22" rx="2"/>';
    h += '<text class="wh-plate-txt" x="24" y="2" style="font-size:5px">120 V → 16 V</text><text class="wh-plate-txt" x="24" y="9" style="font-size:5px">10 VA</text>';
    h += screw(-46, -30, 'h') + screw(-46, 6, 'n') + screw(-26, 46, 'g') + screw(48, -22, 'h') + screw(48, 18, 'h');
    h += port(-58, -27, '120 V BLACK', 'end') + port(-58, 9, '120 V WHITE', 'end') + port(-26, 66, 'GROUND') + port(60, -19, '16 V', 'start') + port(60, 21, '16 V', 'start');
    return h;
  };
  D.bellbtn = p => '<rect class="box-shadow" x="-26" y="-36" width="56" height="80" rx="8"/><rect class="btn-plate" x="-30" y="-40" width="60" height="80" rx="8"/><circle class="btn-ring" cy="-6" r="17"/>' +
    '<circle class="btn-press' + (p.pressed ? ' down' : '') + '" cy="-6" r="' + (p.pressed ? 10 : 12) + '"/>' + screw(-18, 34, 'h') + screw(18, 34, 'h') + '<text class="sw-pos" x="0" y="58">' + (p.pressed ? 'pressed · click to let go' : 'click to press') + '</text>';
  D.chime = p => {
    let h = '<rect class="box-shadow" x="-64" y="-44" width="136" height="96" rx="10"/><rect class="chime-cover" x="-70" y="-50" width="140" height="96" rx="10"/><rect class="chime-bar" x="-50" y="-34" width="100" height="10" rx="3"/><rect class="chime-bar" x="-50" y="-16" width="100" height="10" rx="3"/>';
    if (p._ring) h += '<text class="ding" x="0" y="-60">♪ DING-DONG ♪</text>';
    h += screw(-30, 36, 'h') + screw(30, 36, 'h') + port(-30, 58, 'TRANS') + port(30, 58, 'FRONT');
    return h;
  };
  /* appliances plugged into a receptacle, drawn to its left with their cords */
  const ICON = {
    lamp: on => '<path class="ap-shade' + (on ? ' on' : '') + '" d="M-14 -18 h28 l8 18 h-44z"/><rect class="ap-chrome" x="-2" y="0" width="4" height="14"/><rect class="ap-chrome" x="-10" y="14" width="20" height="4" rx="2"/>',
    toaster: on => '<rect class="ap-chrome" x="-20" y="-14" width="40" height="30" rx="8"/><path class="ap-slot' + (on ? ' on' : '') + '" d="M-12 -14 v8 M0 -14 v8 M12 -14 v8"/>',
    microwave: on => '<rect class="ap-body" x="-26" y="-16" width="52" height="34" rx="3"/><rect class="ap-window' + (on ? ' on' : '') + '" x="-22" y="-12" width="32" height="26" rx="2"/><rect class="ap-keys" x="14" y="-12" width="8" height="26"/>',
    kettle: on => '<path class="ap-chrome" d="M-14 16 L-12 -10 Q0 -20 12 -10 L14 16z"/><path class="ap-handle" d="M12 -6 q12 4 4 18"/><circle class="ap-led' + (on ? ' on' : '') + '" cx="0" cy="10" r="2.5"/>',
    heater: on => '<rect class="ap-body" x="-22" y="-18" width="44" height="34" rx="4"/>' + [-12, -6, 0, 6, 12].map(x => '<path class="ap-coil' + (on ? ' on' : '') + '" d="M' + x + ' -12 v22"/>').join(''),
    ac: on => '<rect class="ap-body" x="-26" y="-16" width="52" height="32" rx="3"/>' + [-8, -2, 4, 10].map(y => '<path class="ap-vent' + (on ? ' on' : '') + '" d="M-20 ' + y + ' h28"/>').join('') + '<rect class="ap-keys" x="12" y="-10" width="8" height="20"/>',
    washer: on => '<rect class="ap-body" x="-20" y="-20" width="40" height="40" rx="3"/><circle class="ap-window' + (on ? ' on' : '') + '" cx="0" cy="4" r="12"/>'
  };
  function plugged(p, faceY) {
    const list = p.plugs || []; if (!list.length) return '';
    let h = '';
    list.forEach((k, i) => {
      const y = -80 + i * 74, x = -196, on = !!p._plugOn;
      h += '<path class="ap-cord" d="M' + (x + 38) + ' ' + y + ' C' + (x + 90) + ' ' + y + ' -60 ' + faceY + ' -18 ' + (faceY + 4) + '"/>';
      h += '<g transform="translate(' + x + ',' + y + ')"><rect class="ap-card' + (on ? ' on' : '') + '" x="-40" y="-32" width="80" height="66" rx="8"/><g transform="translate(0,-6)">' + ICON[k](on) + '</g><text class="ap-label" y="27">' + esc(HW.APPLIANCES[k][0]) + ' · ' + HW.APPLIANCES[k][1] + ' W</text></g>';
    });
    h += '<rect class="plug-head" x="-22" y="' + (faceY - 4) + '" width="16" height="18" rx="3"/>';
    return h;
  }
  const baseMarkup = BW.markup;
  BW.markup = p => {
    let h = baseMarkup(p);
    if (p.type === 'outletbox') h += plugged(p, -26);
    if (p.type === 'gfci') h += plugged(p, 28);
    return h;
  };
  const baseUnder = BW.underlay;
  BW.underlay = p => p.type === 'xfmr' ? '' : baseUnder(p);

  /* ---------- operating the new parts ---------- */
  const baseClickable = BW.clickable, baseClick = BW.click, baseTip = BW.tip, baseActions = BW.actions, baseAction = BW.action, baseOp = BW.opLabel;
  /* a click on a panel only operates it when it lands on the breaker; anywhere else just selects it */
  const inBox = (pt, x0, y0, x1, y1) => !pt || (pt.x >= x0 && pt.x <= x1 && pt.y >= y0 && pt.y <= y1);
  BW.clickable = (p, pt) => {
    if (p.type === 'servicepanel') return inBox(pt, -48, -172, 48, -104);
    if (p.type === 'panel' || p.type === 'panel240' || p.type === 'panelafci') return inBox(pt, 4, -50, 84, p.type === 'panel' ? 0 : 34);
    if (p.type === 'subpanel') return inBox(pt, -2, -64, 64, -22);
    return ['meterbase', 'range', 'dryer', 'smokealarm', 'bellbtn'].includes(p.type) || baseClickable(p);
  };
  BW.click = p => {
    if (p.type === 'meterbase') { if (p.blown) { p.blown = false; return 'The utility replaced the transformer fuse. Only the utility can de-energize the service: find the short before they come back.'; } return 'The meter base belongs to the utility. Its line side is always live; you cannot switch it off.'; }
    if (p.type === 'subpanel') {
      const st = p.breaker || 'off';
      if (st === 'tripped') { p.breaker = 'off'; return 'Subpanel breaker reset to OFF.'; }
      p.breaker = st === 'on' ? 'off' : 'on'; return 'Subpanel 20 A breaker ' + p.breaker.toUpperCase() + '.';
    }
    if (p.type === 'range' || p.type === 'dryer') { p.on = !p.on; return p.on ? (p.type === 'range' ? 'Two burners set to HIGH.' : 'Dryer started on high heat.') : 'Turned off.'; }
    if (p.type === 'smokealarm') { p.testing = !p.testing; return p.testing ? 'Holding TEST. Every interconnected alarm should sound.' : 'Released TEST.'; }
    if (p.type === 'bellbtn') { p.pressed = !p.pressed; return ''; }
    return baseClick(p);
  };
  BW.opLabel = p => ({ meterbase: 'Call the utility', subpanel: 'Switch 20 A breaker', range: 'Burners on/off', dryer: 'Start/stop', smokealarm: 'Press TEST', bellbtn: 'Press button', servicepanel: 'Switch main' }[p.type] || baseOp(p));
  BW.tip = p => ({
    meterbase: 'The utility\'s side: L1 and L2 are 240 V apart and 120 V to the neutral. There is no breaker in front of these wires.',
    servicepanel: 'Service conductors land on the MAIN L1 and L2 lugs and the neutral bar. The main bonding jumper joins neutral and ground here, and only here. Run the grounding electrode conductor from the ground bar to the rods and the water pipe.',
    panelafci: 'An AFCI (or dual-function) breaker watches the circuit for arcing. The circuit white lands on the BREAKER NEUTRAL terminal, not the neutral bar.',
    groundrod: 'Grounding electrode. Connect the grounding electrode conductor to its clamp.',
    waterpipe: 'Metal water service: bond it to the grounding system within 5 ft of where it enters.',
    subpanel: 'A subpanel gets a 4-wire feeder: L1, L2, neutral and ground. Its neutral bar is isolated: remove the bonding screw. Click to switch its 20 A breaker.',
    range: 'A range uses 240 V for the elements and 120 V (L1 to neutral) for the clock, lights and controls: 4-wire, L1, L2, N, G.',
    dryer: 'A dryer uses 240 V for the heater and 120 V for the motor and timer: 4-wire, L1, L2, N, G.',
    fan: 'A bath fan: black to the switch leg, white to neutral, ground to ground.',
    smokealarm: 'Black and white power it from the lighting circuit. The red interconnect links all the alarms: when one sounds, they all sound.',
    xfmr: 'The transformer\'s 120 V side is in a junction box. Its 16 V screws feed the bell wire to the button and chime.',
    bellbtn: 'The button just closes the low-voltage loop: transformer → button → chime → transformer.',
    chime: 'TRANS goes to the transformer, FRONT goes to the front door button.'
  }[p.type] || ((p.type === 'outletbox' || p.type === 'gfci') && p.plugsOk ? 'Plug appliances in with the buttons below. The status bar adds up the current: watts ÷ 120 V = amps.' + (p.type === 'gfci' ? ' Click the device for TEST/RESET.' : '') : '') || baseTip(p));
  BW.actions = p => {
    if (p.type === 'servicepanel') return [['mbj', p.mbj ? 'Remove main bonding jumper' : 'Install main bonding jumper']];
    if (p.type === 'subpanel') return [['bond', p.bonded ? 'Remove bonding screw' : 'Install bonding screw']];
    if ((p.type === 'panel240' || p.type === 'panel') && p.gfciSwap) return [['gfci', p.gfci ? 'Swap back to a standard breaker' : 'Swap in a ' + (p.type === 'panel240' ? '2-pole ' : '') + 'GFCI breaker']];
    if (p.type === 'panelafci') return [['afcitest', 'Press the breaker\'s TEST button']];
    if (p.type === 'panel' && p.ampsSwap) return [15, 20, 30].map(a => ['amps:' + a, 'Use a ' + a + ' A breaker' + (p.amps === a ? ' ✓' : '')]);
    return baseActions(p);
  };
  BW.action = (p, k) => {
    if (k === 'mbj') { p.mbj = !p.mbj; return p.mbj ? 'Main bonding jumper installed: neutral and ground are joined in the service panel, the one place they are allowed to be.' : 'Main bonding jumper removed.'; }
    if (k === 'bond') { p.bonded = !p.bonded; return p.bonded ? 'Bonding screw installed.' : 'Bonding screw removed: the subpanel neutral bar is now isolated from the can and the ground bar.'; }
    if (k === 'gfci') { p.gfci = !p.gfci; return p.gfci ? 'GFCI breaker installed. It has a TEST button and trips on about 5 mA of leakage to ground.' : 'Standard breaker installed.'; }
    if (k === 'afcitest') { if (p.breaker !== 'on') return 'The breaker has to be ON to test it.'; p.breaker = 'tripped'; p.tested = (p.tested || 0) + 1; return 'TEST pressed: the ' + (p.dual ? 'dual-function' : 'AFCI') + ' breaker tripped. That proves its electronics work. Reset it: tripped → OFF → ON.'; }
        if (k.startsWith('amps:')) { p.amps = +k.slice(5); return p.amps + ' A breaker installed.'; }
    return baseAction(p, k);
  };
})(window);
