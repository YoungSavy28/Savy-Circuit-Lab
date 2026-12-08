/* Building-wiring components for the existing SVG workbench.
   Connectivity exercises share its drag/wire/undo editor; no mains physics. */
(function (root) {
  'use strict';
  const TYPES = {
    h: { label: 'Hot · black', color: '#ffb23e' },
    sh: { label: 'Switched hot · red', color: '#ff7979' },
    n: { label: 'Neutral · white', color: '#edf2ff' },
    g: { label: 'Ground · bare/green', color: '#5dd6a0' }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const terminals = spec => spec.groups.flatMap(g => g.nodes);

  function validate(spec, wires) {
    const nodes = terminals(spec), byId = new Map(nodes.map(n => [n.id, n]));
    const parent = new Map(nodes.map(n => [n.id, n.id]));
    const find = id => { let p = id; while (parent.get(p) !== p) p = parent.get(p); return p; };
    const degree = new Map(nodes.map(n => [n.id, 0]));
    const seen = new Set();
    for (const w of wires) {
      if (!Array.isArray(w) || w.length !== 3 || !byId.has(w[0]) || !byId.has(w[1]) || w[0] === w[1] || !TYPES[w[2]]) {
        return { ok: false, message: 'Remove an invalid connection and try again.' };
      }
      const key = [w[0], w[1]].sort().join('|');
      if (seen.has(key)) return { ok: false, message: 'Remove the duplicate connection.' };
      seen.add(key);
      for (const id of w.slice(0, 2)) {
        degree.set(id, degree.get(id) + 1);
        if (degree.get(id) > (byId.get(id).capacity || 1) && !byId.get(id).hub) return { ok: false, message: byId.get(id).label + ': use the splice connector to branch; this terminal accepts one trainer wire.' };
      }
      parent.set(find(w[0]), find(w[1]));
    }
    let best = null;
    for (const nets of [spec.nets].concat(spec.alternatives || [])) {
      const netOf = new Map(); nets.forEach((net, i) => net.forEach(id => netOf.set(id, i)));
      let error = '';
      for (const w of wires) {
        if (netOf.get(w[0]) !== netOf.get(w[1])) {
          error = 'Wrong path: ' + byId.get(w[0]).label + ' and ' + byId.get(w[1]).label + ' must be separate. Check hot, neutral, ground and switched-hot functions.'; break;
        }
        const net = nets[netOf.get(w[0])];
        const kind = net.map(id => byId.get(id).kind).find(k => k !== 'switch');
        if (w[2] !== kind) { error = 'Conductor label mismatch: use ' + TYPES[kind].label + ' for the path at ' + byId.get(w[0]).label + '.'; break; }
      }
      if (error) { if (!best) best = { ok: false, message: error }; continue; }
      const missing = nets.flatMap(net => net.filter(id => find(id) !== find(net[0]) || degree.get(id) === 0));
      if (!missing.length) return { ok: true, message: 'Connections correct. All required paths, including the metal-box bond, are connected. This checks the diagram only.' };
      return { ok: false, incomplete: true, message: 'Keep going: the path to ' + byId.get(missing[0]).label + ' is incomplete. Check every connector and grounding pigtail.' };
    }
    return best || { ok: false, message: 'Check the connections.' };
  }

  const defs = {
    trainingfeed: {name:'Supply cable',terms:[[78,-46],[88,0],[78,46]],labels:['HOT','NEUTRAL','GROUND'],box:[-95,-85,190,170]},
    outletbox: {name:'Duplex receptacle in metal box',terms:[[42,-24],[-42,-24],[28,64],[-76,65]],labels:['BRASS','SILVER','GREEN','BOX BOND'],box:[-105,-100,210,200]},
    devicebox: {name:'Single-pole switch in metal box',terms:[[42,-28],[42,22],[-28,64],[-76,65]],labels:['BRASS 1','BRASS 2','GREEN','BOX BOND'],box:[-105,-100,210,200]},
    junctionbox: {name:'Open junction box',terms:[[-45,-20],[-45,35],[45,-20],[65,60]],labels:['HOT SPLICE','NEUTRAL','GROUND','BOX BOND'],box:[-105,-90,210,180]},
    pullbox: {name:'Open pull box',terms:[[-140,-55],[-140,0],[-140,55],[140,-55],[140,0],[140,55],[55,65]],labels:['IN · H','IN · N','IN · G','OUT · H','OUT · N','OUT · G','BOX BOND'],box:[-150,-90,300,180]},
    wireconnector: {name:'Splice connector',terms:[[0,0]],labels:['CONNECTOR'],box:[-40,-25,80,50]},
    cableend: {name:'Outgoing cable',terms:[[-78,-46],[-88,0],[-78,46]],labels:['HOT','NEUTRAL','GROUND'],box:[-95,-85,190,170]},
    buildingload: {name:'Light fixture socket',terms:[[48,22],[-48,22],[0,78]],labels:['BRASS','SILVER','GROUND'],box:[-90,-100,180,200]}
  };
  const isPart=p=>!!defs[p.type];
  function terminalKind(p,k) {
    if(p.type==='outletbox')return ['h','n','g','g'][k];
    if(p.type==='devicebox')return ['h','h','g','g'][k];
    if(p.type==='junctionbox')return ['h','n','g','g'][k];
    if(p.type==='pullbox')return ['h','n','g','h','n','g','g'][k];
    if(p.type==='wireconnector')return (p.ports?.[0]||'').startsWith('n')?'n':(p.ports?.[0]||'').startsWith('h')?'h':'g';
    return ['h','n','g'][k];
  }
  /* Shared SVG paint for the realistic hardware (steel, brass, copper, glass, wood). */
  const svgDefs=
    '<linearGradient id="rl-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4e8ec"/><stop offset=".32" stop-color="#aab3bd"/><stop offset=".55" stop-color="#8d96a0"/><stop offset=".8" stop-color="#c3cad1"/><stop offset="1" stop-color="#9aa3ad"/></linearGradient>'+
    '<radialGradient id="rl-boxin" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#7b838c"/><stop offset=".7" stop-color="#535a63"/><stop offset="1" stop-color="#363c43"/></radialGradient>'+
    '<linearGradient id="rl-tube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".22" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>'+
    '<linearGradient id="rl-tubev" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".3" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>'+
    '<linearGradient id="rl-ivory" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset=".6" stop-color="#eee8d9"/><stop offset="1" stop-color="#d6cfbd"/></linearGradient>'+
    '<linearGradient id="rl-body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b4a36"/><stop offset=".5" stop-color="#7d6649"/><stop offset="1" stop-color="#4a3c2c"/></linearGradient>'+
    '<radialGradient id="rl-brass" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff3bf"/><stop offset=".45" stop-color="#d4a640"/><stop offset="1" stop-color="#7d5a16"/></radialGradient>'+
    '<radialGradient id="rl-silver" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c4cad2"/><stop offset="1" stop-color="#6f7780"/></radialGradient>'+
    '<radialGradient id="rl-greenscrew" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#a8f0be"/><stop offset=".5" stop-color="#2c9b52"/><stop offset="1" stop-color="#0d4f26"/></radialGradient>'+
    '<linearGradient id="rl-copper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0a0"/><stop offset=".35" stop-color="#d9874a"/><stop offset="1" stop-color="#8b4a1f"/></linearGradient>'+
    '<linearGradient id="rl-brassshell" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6420"/><stop offset=".35" stop-color="#f1d27c"/><stop offset=".6" stop-color="#c39434"/><stop offset="1" stop-color="#6f4f17"/></linearGradient>'+
    '<radialGradient id="rl-porcelain" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e8e5de"/><stop offset="1" stop-color="#bdb8ad"/></radialGradient>'+
    '<radialGradient id="rl-glass" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".35" stop-color="#dfe6ee" stop-opacity=".45"/><stop offset="1" stop-color="#8d99aa" stop-opacity=".35"/></radialGradient>'+
    '<radialGradient id="rl-glasslit" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#fffef2"/><stop offset=".5" stop-color="#ffeaa8"/><stop offset="1" stop-color="#ffc45c"/></radialGradient>'+
    '<linearGradient id="rl-nutY" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b47c0c"/><stop offset=".35" stop-color="#ffe07a"/><stop offset=".7" stop-color="#f2b322"/><stop offset="1" stop-color="#a06c08"/></linearGradient>'+
    '<linearGradient id="rl-nutG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f5a2b"/><stop offset=".35" stop-color="#6fd896"/><stop offset=".7" stop-color="#25a052"/><stop offset="1" stop-color="#0c4a22"/></linearGradient>'+
    '<linearGradient id="rl-nutO" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8460e"/><stop offset=".35" stop-color="#ffb06a"/><stop offset=".7" stop-color="#ee7a24"/><stop offset="1" stop-color="#93390a"/></linearGradient>'+
    '<linearGradient id="rl-grip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c2d12"/><stop offset=".4" stop-color="#ff7a3c"/><stop offset=".7" stop-color="#e2501e"/><stop offset="1" stop-color="#85240c"/></linearGradient>'+
    '<linearGradient id="rl-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6d3f"/><stop offset=".25" stop-color="#d1a26a"/><stop offset=".55" stop-color="#be8d55"/><stop offset=".8" stop-color="#d8ac76"/><stop offset="1" stop-color="#94673a"/></linearGradient>'+
    '<linearGradient id="rl-woodh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8ac76"/><stop offset=".5" stop-color="#be8d55"/><stop offset="1" stop-color="#94673a"/></linearGradient>'+
    '<linearGradient id="rl-copperpipe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a3f17"/><stop offset=".35" stop-color="#f2a66c"/><stop offset=".6" stop-color="#c46d34"/><stop offset="1" stop-color="#6c3511"/></linearGradient>'+
    '<pattern id="rl-mat" width="40" height="40" patternUnits="userSpaceOnUse" x="-405" y="-240"><rect width="40" height="40" fill="#173027"/><path d="M0 0H40M0 0V40" stroke="#2f5a48" stroke-width="1.2"/><path d="M20 0V40M0 20H40" stroke="#22463a" stroke-width=".6"/></pattern>'+
    '<pattern id="rl-insul" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#2b2622"/><path d="M0 13 q6.5 -9 13 0 t13 0" stroke="#3d342c" stroke-width="2" fill="none"/></pattern>';
  const BOXES=['outletbox','devicebox','junctionbox','pullbox'];
  /* Box shells are drawn under the wires, so conductors lie inside the box and land on device screws. */
  function underlay(p){
    if(!BOXES.includes(p.type))return '';
    const b=defs[p.type].box, x=b[0]+5,y=b[1]+5,w=b[2]-10,hh=b[3]-10;
    let h='<rect class="box-shadow" x="'+(x+4)+'" y="'+(y+6)+'" width="'+w+'" height="'+hh+'" rx="10"/>';
    h+='<rect class="building-shell" x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="9"/>';
    h+='<rect class="box-interior" x="'+(x+11)+'" y="'+(y+11)+'" width="'+(w-22)+'" height="'+(hh-22)+'" rx="4"/>';
    h+='<path class="box-wall-light" d="M'+(x+11)+' '+(y+11)+' h'+(w-22)+' l-7 7 h'+(-(w-36))+' v'+(hh-36)+' l-7 7z"/>';
    // concentric knockouts stamped in the back of the box
    const ko=p.type==='pullbox'?[[-90,-40],[90,-40],[-90,40],[90,40],[0,-45]]:p.type==='junctionbox'?[[-62,-62],[62,62],[0,-62]]:[[-62,-66],[62,-66],[-62,12]];
    ko.forEach(([cx,cy])=>{h+='<circle class="box-knockout" cx="'+cx+'" cy="'+cy+'" r="11"/><circle class="box-knockout ko-inner" cx="'+cx+'" cy="'+cy+'" r="6"/>';});
    // corner mounting holes on the flange
    [[x+7,y+7],[x+w-7,y+7],[x+7,y+hh-7],[x+w-7,y+hh-7]].forEach(([cx,cy])=>{h+='<circle class="flange-hole" cx="'+cx+'" cy="'+cy+'" r="2.6"/>';});
    if(p.type==='outletbox'||p.type==='devicebox')h+=[-84,84].map(cy=>'<rect class="box-ear" x="-12" y="'+(cy-6)+'" width="24" height="12" rx="2"/>').join('');
    if(p.type==='pullbox')h+='<text class="box-stamp" x="0" y="-66">PULL BOX · STEEL</text>';
    return h;
  }
  const wireNut=(x,y,grad,w=40)=>{
    const s=w/40;
    return '<g class="wire-nut" transform="translate('+x+','+y+') scale('+s+')"><path class="nut-skirt" d="M-20 6 Q-20 14 -14 14 H14 Q20 14 20 6 L16 -8 Q14 -15 0 -15 Q-14 -15 -16 -8z" fill="url(#'+grad+')"/>'+
      '<path class="nut-ribs" d="M-11 -12 L-15 11 M-4 -14 L-5 13 M4 -14 L5 13 M11 -12 L15 11"/><path class="nut-shine" d="M-9 -11 Q-12 0 -11 10"/></g>';
  };
  const screwHead=(x,y,kind)=>'<circle class="terminal-screw screw-'+kind+'" cx="'+x+'" cy="'+y+'" r="7.5"/><path class="screw-slot" d="M'+(x-4)+' '+(y+4)+' l8 -8"/>';
  function markup(p) {
    const d=defs[p.type];let h='';
    if(p.type==='outletbox'||p.type==='devicebox') {
      // yoke/strap with plaster ears and the two mounting screws
      h+='<path class="mounting-strap" d="M-24 -92 h48 v14 h-11 V78 h11 v14 h-48 v-14 h11 V-78 h-11z"/>';
      h+='<ellipse class="strap-hole" cx="0" cy="-84" rx="3.5" ry="5.5"/><ellipse class="strap-hole" cx="0" cy="84" rx="3.5" ry="5.5"/>';
      h+=[-84,84].map(y=>'<circle class="strap-screw" cx="0" cy="'+y+'" r="4.5"/><path class="screw-slot" d="M-3 '+y+' h6"/>').join('');
      h+='<rect class="device-side" x="-41" y="-55" width="82" height="111" rx="7"/>';
      h+='<rect class="device-side-shine" x="-38" y="-52" width="10" height="105" rx="4"/>';
      if(p.type==='outletbox'){
        h+='<rect class="building-device" x="-29" y="-60" width="58" height="121" rx="10"/>';
        h+=[-32,17].map(y=>'<path class="receptacle-face" d="M-20 '+(y-6)+' Q0 '+(y-15)+' 20 '+(y-6)+' V'+(y+30)+' Q0 '+(y+40)+' -20 '+(y+30)+'z"/>'+
          '<rect class="slot" x="-12" y="'+(y+2)+'" width="4" height="15" rx="1"/><rect class="slot" x="8.5" y="'+(y+3)+'" width="4" height="11" rx="1"/>'+
          '<path class="slot" d="M-4.5 '+(y+30)+' v-5 a4.5 4.5 0 0 1 9 0 v5z"/>').join('');
        h+='<rect class="break-tab" x="34" y="-6" width="9" height="10" rx="1.5"/><rect class="break-tab" x="-43" y="-6" width="9" height="10" rx="1.5"/>';
        h+='<text class="device-print" x="0" y="-66">15A 125V</text>';
      } else {
        h+='<rect class="building-device" x="-29" y="-60" width="58" height="121" rx="10"/>';
        h+='<rect class="switch-slot" x="-12" y="-34" width="24" height="64" rx="5"/>';
        const ty=p.closed?-30:4;
        h+='<rect class="building-toggle" x="-9" y="'+ty+'" width="18" height="26" rx="4"/><rect class="toggle-shine" x="-7" y="'+(ty+2)+'" width="5" height="22" rx="2.5"/>';
        h+='<text class="toggle-print" x="0" y="'+(p.closed?-36:41)+'">'+(p.closed?'ON':'OFF')+'</text>';
        h+='<text class="building-state" x="0" y="-66">'+(p.closed?'ON':'OFF')+'</text>';
      }
    }
    if(p.type==='trainingfeed'||p.type==='cableend') {
      const flip=p.type==='cableend'?-1:1;
      h='<g transform="scale('+flip+',1)"><rect class="cable-shadow" x="-88" y="-20" width="100" height="48" rx="12"/>';
      h+='<rect class="cable-sheath" x="-90" y="-24" width="100" height="48" rx="11"/><rect x="-90" y="-24" width="100" height="48" rx="11" fill="url(#rl-tube)"/>';
      h+='<path class="sheath-cut" d="M10 -22 l-4 8 4 8 -4 8 4 8 -4 8 4 6"/>';
      const ins=['#1f2228','#efeee8',null];
      [[78,-46],[88,0],[78,46]].forEach(([x,y],k)=>{
        const sy=(k-1)*13, dd='M2 '+sy+' Q32 '+sy+' 45 '+y+' H'+(x-12);
        if(ins[k])h+='<path class="cable-tail-outline" d="'+dd+'"/><path class="cable-tail" stroke="'+ins[k]+'" d="'+dd+'"/><path class="cable-tail-sheen" d="'+dd+'"/>';
        else h+='<path class="bare-ground" d="'+dd+' H'+x+'"/><path class="bare-ground-sheen" d="'+dd+' H'+x+'"/>';
        h+='<path class="copper-tip" d="M'+(x-13)+' '+y+' H'+x+'"/><path class="copper-tip-sheen" d="M'+(x-13)+' '+(y-1.3)+' H'+x+'"/>';
      });h+='</g>';
      h+='<text class="jacket-print" x="'+(-40*flip)+'" y="-4">12/2 W/G</text><text class="jacket-print" x="'+(-40*flip)+'" y="8">TYPE NM-B 600V</text>';
      h+='<text class="building-small" x="0" y="76">'+(p.type==='trainingfeed'?'ISOLATED SUPPLY CABLE':'OUTGOING CABLE')+'</text>';
    }
    if(p.type==='buildingload') {
      h+='<circle class="fixture-shadow" cx="4" cy="34" r="54"/><circle class="fixture-base" cx="0" cy="28" r="54"/><circle class="fixture-rim" cx="0" cy="28" r="46"/>';
      h+=[[-38,52],[38,52]].map(([x,y])=>'<ellipse class="strap-hole" cx="'+x+'" cy="'+y+'" rx="5" ry="3.5"/>').join('');
      h+='<circle class="building-glow" cx="0" cy="-35" r="78" fill="url(#glowGrad)" opacity="0"/>';
      h+='<rect class="socket-base" x="-24" y="-4" width="48" height="40" rx="5"/><path class="socket-ridges" d="M-24 5 q24 6 48 0 M-24 14 q24 6 48 0 M-24 23 q24 6 48 0"/>';
      h+='<path class="building-lamp" d="M-17 -2 v-10 C-60 -52 -34 -92 0 -92 C34 -92 60 -52 17 -12 V-2z"/>';
      h+='<path class="bulb-stem" d="M-6 -4 L-4 -30 M6 -4 L4 -30"/><path class="bulb-filament" d="M-4 -30 q2 -6 4 0 q2 -6 4 0"/>';
      h+='<path class="bulb-shine" d="M-30 -60 Q-34 -76 -18 -84"/>';
    }
    if(p.type==='junctionbox')h+=[[-45,-20,'rl-nutY'],[-45,35,'rl-nutY'],[45,-20,'rl-nutG']].map(([x,y,g])=>wireNut(x,y,g,44)).join('');
    if(p.type==='wireconnector')h=wireNut(0,0,terminalKind(p,0)==='g'?'rl-nutG':'rl-nutY',46);
    d.terms.forEach(([x,y],k)=>{
      const kind=terminalKind(p,k),screw=!['trainingfeed','cableend','pullbox','wireconnector'].includes(p.type);
      // junction-box splices land in wire nuts; only its bonding screw is a screw head
      if(screw&&(p.type!=='junctionbox'||k===3))h+=screwHead(x,y,kind);
      let tx=x,ty=y-13,anchor='middle';
      if(p.type==='outletbox'||p.type==='devicebox') {if(k<2){tx=x<0?x-12:x+12;ty=y+3;anchor=x<0?'end':'start';}else ty=y+20;}
      if(p.type==='buildingload'){if(k<2){tx=x<0?x-12:x+12;ty=y+3;anchor=x<0?'end':'start';}else ty=y+17;}
      if(p.type==='junctionbox'&&k<3)ty=y-19;
      if(p.type!=='wireconnector')h+='<text class="building-port" x="'+tx+'" y="'+ty+'" text-anchor="'+anchor+'">'+d.labels[k]+'</text>';
    });
    return h;
  }
  function compute(parts, wires) {
    const feed = parts.find(p => p.type === 'trainingfeed' && p.plan);
    let result = { ok:false, incomplete:true, message:'Use Give me the parts to restore the exercise.' }, paths = {};
    let spec = null;
    if (feed) {
      const map = new Map();
      parts.forEach(p => (p.ports || []).forEach((id,k) => map.set(id, p.id + ':' + k)));
      const raw = feed.plan;
      if (terminals(raw).every(n => map.has(n.id))) {
        spec = { ...raw, groups: raw.groups.map(g => ({ ...g, nodes:g.nodes.map(n => ({ ...n, id:map.get(n.id) })) })),
          nets:raw.nets.map(net => net.map(id => map.get(id))), alternatives:(raw.alternatives || []).map(ns => ns.map(net => net.map(id => map.get(id)))) };
        const ws = wires.map(w => [w.a,w.b,w.c]);
        result = validate(spec,ws);
        if (wires.some(w => w.open)) result = { ok:false, message:'Replace the open wire before completing this circuit.' };
        if (result.ok || result.incomplete) {
          const parent = new Map(terminals(spec).map(n => [n.id,n.id]));
          const find = id => parent.get(id) === id ? id : find(parent.get(id));
          ws.forEach(w => parent.set(find(w[0]),find(w[1])));
          const kinds = new Map(terminals(spec).map(n => [n.id,n.kind]));
          const candidates = [spec.nets].concat(spec.alternatives || []);
          // Choose the valid orientation before checking partial paths.
          const chosen = candidates.find(ns => {
            const ni = new Map(); ns.forEach((net,i) => net.forEach(id => ni.set(id,i)));
            return ws.every(w => ni.get(w[0]) === ni.get(w[1]));
          }) || spec.nets;
          chosen.forEach(net => {
            const kind = net.map(id => kinds.get(id)).find(k => k !== 'switch');
            paths[kind] = net.every(id => find(id) === find(net[0]) && ws.some(w => w[0] === id || w[1] === id));
          });
        }
      }
    }
    const sw = parts.find(p => p.type === 'devicebox');
    const functional = !!result.ok && (!sw || !!sw.closed);
    const res = {}; parts.filter(isPart).forEach(p => { res[p.id] = { ready:!!result.ok, lit:functional && p.type === 'buildingload' }; });
    return { res, wireI:{}, faults:[], faultWires:new Set(), meters:[], meggers:[], clamps:[], blew:[], blewBat:[], blewFuse:[],
      stats:{ bulbs:[],lit:functional ? parts.filter(p => p.type === 'buildingload').length : 0,blown:0,off:0,batteries:0,blownBat:0,shorts:0,faults:[],wiresRed:0,wiresBlack:0,
        switches:parts.filter(p => p.type === 'devicebox').map(p => ({id:p.id,closed:!!p.closed})),junctions:0,wires:wires.length,parts:parts.length,sel:null,meters:[],meggers:[],clamps:[],provers:0,cables:0,blownFuses:0,hidden:0,
        building:{correct:!!result.ok,safe:!!(result.ok || result.incomplete),message:result.message,paths,functional} }
    };
  }
  root.BoxWiring = { validate, defs, isPart, markup, underlay, svgDefs, compute, terminalKind, types:TYPES };
})(window);

