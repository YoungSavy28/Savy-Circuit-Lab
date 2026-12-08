/* Hands-on cable preparation and fishing in the existing SVG workbench. */
(function(root){
  'use strict';
  const catalog={
    nmb:{name:'NM-B',color:'#e9cc55',label:'12/2 WITH GROUND · CU · NM-B',use:'Dry indoor branch-circuit cable where the local wiring rules permit it.'},
    ufb:{name:'UF-B',color:'#8a9194',label:'12/2 WITH GROUND · CU · UF-B',use:'A cable identified for underground feeder/branch use, including direct burial under applicable rules.'},
    mc:{name:'MC',color:'#aeb9c3',label:'12 AWG CU · TYPE MC · CHECK LISTING',use:'Insulated conductors in interlocked armor. The exact cable listing controls permitted locations.'},
    thwn:{name:'THHN/THWN-2',color:'#d44a40',label:'12 AWG CU · THHN/THWN-2',use:'An individual insulated conductor for an approved raceway system. Read the actual wet-location marking.'},
    cat6:{name:'Cat 6',color:'#49a9dc',label:'CAT 6 · 4 PAIR · VERIFY FIRE RATING',use:'Twisted-pair data cable. Its communications, pathway and fire ratings matter; it is not branch-circuit power cable.'},
    coax:{name:'Coax',color:'#1e2226',label:'RG-6 · 75 OHM · CHECK LISTING',use:'A shielded center-conductor cable for compatible RF/video systems.'},
    soow:{name:'SOOW cord',color:'#25292c',label:'12/3 SOOW · FLEXIBLE CORD',use:'Flexible cord for permitted equipment uses. It is not a general replacement for permanent building wiring.'}
  };
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const box=[-410,-245,820,490], terms=[];
  const route=[[-60,-140],[-60,-50],[-60,60],[0,110]];
  const clone=s=>JSON.parse(JSON.stringify(s));
  const text=(x,y,t,cls='cl-text')=>'<text class="'+cls+'" x="'+x+'" y="'+y+'">'+esc(t)+'</text>';
  function button(action,label,x,y,w=115,on=false){
    const toggle=/^(type:|layer:|gauge:|length:|depth:|mark:|solid$|stranded$)/.test(action);
    return '<g class="cl-button'+(on?' on':'')+'" role="button" aria-label="'+esc(label)+'"'+(toggle?' aria-pressed="'+on+'"':'')+' tabindex="0" data-cable-action="'+action+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="30" rx="7"/>'+text(x+w/2,y+20,label,'cl-button-label')+'</g>';
  }

  /* Tool drawings. Each is centred so its working jaws/tip sit near (0,-45). */
  function toolShape(kind){
    const grips=(c1,c2)=>'<path class="cl-grip" d="M-6 -6 Q-13 14 -25 33 Q-22 40 -14 37 Q-4 17 1 -2z" fill="url(#'+c1+')"/><path class="cl-grip" d="M6 -6 Q13 14 25 33 Q22 40 14 37 Q4 17 -1 -2z" fill="url(#'+(c2||c1)+')"/>';
    const bolt='<circle class="cl-bolt" cx="0" cy="-9" r="5.5"/><path d="M-3 -9 h6" stroke="#4a525b" stroke-width="1.4"/>';
    if(kind==='wirenut')return '<g filter="url(#cl-soft)"><path d="M-22 6 Q-24 18 -16 18 H16 Q24 18 22 6 L17 -34 Q14 -46 0 -46 Q-14 -46 -17 -34z" fill="url(#rl-nutO)" stroke="#6b2a06" stroke-width="1"/>'+
      '<path d="M-24 -2 l-10 -8 v14z M24 -2 l10 -8 v14z" fill="url(#rl-nutO)" stroke="#6b2a06" stroke-width="1"/>'+
      '<path d="M-11 -40 L-17 14 M-4 -44 L-6 16 M4 -44 L6 16 M11 -40 L17 14" stroke="rgba(0,0,0,.25)" stroke-width="2" fill="none"/><path d="M-10 -36 Q-14 -10 -13 12" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';
    if(kind==='screwdriver')return '<rect x="-3.2" y="-62" width="6.4" height="64" fill="url(#cl-shaft)"/><path d="M-3.2 -62 L-1 -68 h2 l2.2 6z" fill="#8a939d"/>'+
      '<rect x="-7" y="-2" width="14" height="8" rx="2" fill="#2a2f35"/><rect x="-13" y="4" width="26" height="48" rx="10" fill="url(#rl-grip)" stroke="#6b1e08" stroke-width="1"/>'+
      '<path d="M-7 10 v36 M0 10 v38 M7 10 v36" stroke="rgba(0,0,0,.28)" stroke-width="2.4" stroke-linecap="round"/><rect x="-10" y="8" width="4" height="38" rx="2" fill="#fff" opacity=".28"/>';
    if(kind==='cutter')return grips('rl-grip')+'<path class="cl-steel" d="M-1 -6 C-6 -22 -24 -34 -22 -54 C-21 -64 -12 -70 -4 -66 C-10 -56 -6 -40 3 -24z"/>'+
      '<path class="cl-steel" d="M1 -6 C6 -22 24 -34 22 -54 C21 -64 12 -70 4 -66 C10 -56 6 -40 -3 -24z"/><path d="M-4 -66 C-9 -55 -5 -40 0 -28 C5 -40 9 -55 4 -66" fill="none" stroke="#e9eef3" stroke-width="1.2"/>'+bolt;
    if(kind==='ripper')return '<rect x="-15" y="-62" width="30" height="96" rx="11" fill="url(#cl-yellowtool)" stroke="#7a5a05" stroke-width="1.2"/>'+
      '<rect x="-9" y="-54" width="18" height="34" rx="5" fill="#2a2620"/><path d="M-6 -46 L0 -34 L6 -46" fill="url(#cl-shaft)" stroke="#d9e1e8" stroke-width=".8"/><path d="M-9 -40 h18" stroke="#57504a" stroke-width="1.5" stroke-dasharray="2 2"/>'+
      '<path d="M-9 -8 h18 M-9 0 h18 M-9 8 h18 M-9 16 h18" stroke="#9c7608" stroke-width="2.2" stroke-linecap="round"/><rect x="-12" y="-58" width="4" height="86" rx="2" fill="#fff" opacity=".3"/>';
    if(kind==='armor')return '<rect x="-12" y="-14" width="24" height="48" rx="9" fill="url(#rl-grip)" stroke="#6b1e08" stroke-width="1"/>'+
      '<path d="M-6 -4 v32 M0 -4 v34 M6 -4 v32" stroke="rgba(0,0,0,.25)" stroke-width="2"/>'+
      '<rect x="-30" y="-50" width="52" height="40" rx="8" fill="url(#rl-grip)" stroke="#6b1e08" stroke-width="1"/><rect x="-26" y="-34" width="44" height="9" rx="3" fill="#1f2328"/>'+
      '<circle cx="-4" cy="-30" r="11" fill="url(#cl-shaft)" stroke="#e2e7ec" stroke-width="1" stroke-dasharray="2.2 1.6"/><circle cx="-4" cy="-30" r="3" fill="#4a525b"/>'+
      '<path d="M-4 -30 L18 -60" stroke="url(#cl-shaft)" stroke-width="5" stroke-linecap="round"/><rect x="13" y="-72" width="10" height="16" rx="4" fill="#1d2126"/>';
    /* wire stripper: straight jaws with graduated gauge notches */
    return grips('cl-redgrip')+'<path class="cl-steel" d="M-11 -6 L-10 -66 Q0 -72 10 -66 L11 -6z"/><path d="M0 -70 V-6" stroke="#59616b" stroke-width="1"/>'+
      [[-58,2.6],[-48,3.1],[-38,3.7],[-28,4.4]].map(([y,r])=>'<circle cx="0" cy="'+y+'" r="'+r+'" fill="#20252b" stroke="#e6ebf0" stroke-width=".7"/>').join('')+
      '<text x="-7" y="-55" class="cl-engrave">14</text><text x="-7" y="-45" class="cl-engrave">12</text><text x="-7" y="-35" class="cl-engrave">10</text>'+bolt;
  }
  const TOOL_NAME={cutter:'Cable cutter',ripper:'Jacket ripper',stripper:'Wire stripper',armor:'Armor cutter',wirenut:'Twist-on connector',screwdriver:'Screwdriver'};
  function tool(kind,x,y){
    const lab=kind==='wirenut'?40:kind==='screwdriver'?69:55;
    const hit=kind==='wirenut'?'<rect class="cl-tool-hit" x="-35" y="-55" width="70" height="104"/>':kind==='screwdriver'?'<rect class="cl-tool-hit" x="-28" y="-70" width="56" height="133"/>':'<rect class="cl-tool-hit" x="-37" y="-72" width="74" height="132"/>';
    return '<g class="cl-tool" data-cable-tool="'+kind+'" role="button" aria-label="Drag '+(kind==='wirenut'?'wire nut':kind)+'" transform="translate('+x+','+y+')"><ellipse class="cl-tool-shadow" cx="4" cy="'+(kind==='wirenut'?22:40)+'" rx="30" ry="6"/>'+toolShape(kind)+text(0,lab,TOOL_NAME[kind],'cl-tool-label')+hit+'</g>';
  }
  /* The picture that follows the pointer while a tool is dragged: its jaws/tip sit on the pointer. */
  function ghost(kind,x,y){
    if(!TOOL_NAME[kind])return '';
    const dy=kind==='wirenut'?14:kind==='screwdriver'?66:40;
    return '<g class="cl-ghost" transform="translate('+x+','+(y+dy)+')">'+toolShape(kind)+'</g>';
  }
  /* One insulated conductor: dark edge, colour, gloss. */
  const conductor=(d,color,w=10)=>'<path d="'+d+'" fill="none" stroke="#0b0d10" stroke-width="'+(w+3)+'" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="'+(w/4)+'" transform="translate(0,'+(-w/4)+')" stroke-linecap="round"/>';
  const copper=(x1,x2,y,w)=>'<path d="M'+x1+' '+y+' H'+x2+'" stroke="#9a5424" stroke-width="'+(w+1.5)+'" stroke-linecap="round"/><path d="M'+x1+' '+y+' H'+x2+'" stroke="#d88a4c" stroke-width="'+w+'" stroke-linecap="round"/><path d="M'+x1+' '+(y-w/4)+' H'+x2+'" stroke="#ffd7ad" stroke-width="'+(w/4)+'" stroke-linecap="round"/>';
  function cable(p,legendLine=true){
    const c=catalog[p.cableType]||catalog.nmb, open=p.jacketRemoved||p.operation==='explore'||p.operation==='select', single=p.cableType==='thwn';
    const y0=single?28:20, ht=single?26:42;
    const end=p.cut&&p.operation==='cut'?0:open?75:280, len=end+280;
    let h='<rect class="cl-cable-shadow" x="-284" y="'+(y0+8)+'" width="'+(open?len+190:len)+'" height="'+(ht)+'" rx="14"/>';
    h+='<rect x="-280" y="'+y0+'" width="'+len+'" height="'+ht+'" rx="'+(ht/2)+'" fill="'+c.color+'"/>';
    if(p.cableType==='mc'){
      h+='<rect x="-280" y="20" width="'+len+'" height="42" rx="10" fill="url(#rl-steel)"/>';
      for(let x=-272;x<end-4;x+=11)h+='<path d="M'+x+' 21 q8 20 0 40" fill="none" stroke="#5d6670" stroke-width="3.2"/><path d="M'+(x+3)+' 22 q8 19 0 38" fill="none" stroke="#f1f4f7" stroke-width="1.2" opacity=".8"/>';
    }
    if(p.cableType==='ufb')h+='<path d="M-280 41 H'+end+'" stroke="#000" stroke-opacity=".18" stroke-width="2"/>';
    h+='<rect x="-280" y="'+y0+'" width="'+len+'" height="'+ht+'" rx="'+(ht/2)+'" fill="url(#rl-tube)" stroke="rgba(0,0,0,.45)" stroke-width="1.2"/>';
    // legend printed along the jacket, the way it is on real cable
    const dark=['nmb','mc'].includes(p.cableType), ink=dark?'#4d3d06':'#e9eef2';
    if(p.cableType!=='mc')for(let x=-272;x+190<end;x+=230)h+='<text class="cl-jacket-print" x="'+x+'" y="'+(y0+ht/2+4)+'" fill="'+ink+'">'+esc(c.label)+'</text>';
    else h+='<rect x="-252" y="33" width="214" height="16" rx="3" fill="#f2f2ee" opacity=".92"/><text class="cl-jacket-print" x="-246" y="45" fill="#333">'+esc(c.label)+'</text>';
    if(open&&end>-280)h+='<path d="M'+(end-2)+' '+(y0+2)+' l4 6 -4 6 4 6 -4 6 4 6 -4 6 4 4" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="1.4"/>';
    h+='<text class="cl-jacket-label" x="-115" y="47" opacity="0">'+esc(c.name)+'</text>';
    if(open){
      const strands=p.construction==='stranded'||p.cableType==='soow';
      if(p.cableType==='coax'){
        h+='<path d="M75 40 H140" stroke="#5d646c" stroke-width="24" stroke-linecap="butt"/><path d="M75 40 H140" stroke="url(#cl-braid)" stroke-width="22"/>';
        h+='<path d="M140 40 H225" stroke="#e9ecef" stroke-width="15"/><path d="M140 36 H225" stroke="#fff" stroke-width="3" opacity=".7"/>'+copper(225,272,40,4);
      } else {
        const colors=p.cableType==='cat6'?['#e07a2c','#2f7fc6','#3c9a46','#8a5d3c']:single?['#c63a31']:p.cableType==='soow'?['#1f2226','#eceee9','#2d9a50']:['#1f2228','#eeede7','bare'];
        colors.forEach((color,i)=>{const y=colors.length===1?40:4+i*(70/(colors.length-1));const d='M75 40 Q105 40 125 '+y+' H'+(i===0&&(p.stripped||p.operation==='explore')?232:260);
          if(color==='bare'){h+='<path d="'+d.replace(/H\d+$/,'H260')+'" fill="none" stroke="#9a5424" stroke-width="6"/><path d="'+d.replace(/H\d+$/,'H260')+'" fill="none" stroke="#d1834a" stroke-width="4.5"/><path d="'+d.replace(/H\d+$/,'H260')+'" fill="none" stroke="#ffd7ad" stroke-width="1.2" transform="translate(0,-1)"/>';
            h+='<path d="M80 41 Q105 41 125 '+(y+1)+' H170" fill="none" stroke="#e9dfc6" stroke-width="7" opacity=".55"/>';return;}
          h+=conductor(d,color,p.cableType==='cat6'?8:10);
          if(p.cableType==='cat6')h+='<path d="M125 '+(y-4)+' q10 12 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#f4f4f2" stroke-width="2.4"/>';
          if(i===0&&(p.stripped||p.operation==='explore')){
            h+=copper(230,275,y,strands?9:6.5);
            if(strands)for(let j=-3;j<=3;j+=2)h+='<path d="M232 '+(y+j)+' q11 -1.5 22 0 t21 0" fill="none" stroke="#ffd2a2" stroke-width=".9" opacity=".9"/>';
            if(p.damaged)h+='<path d="M249 '+(y-6)+' l-5 10 l9 -4" stroke="#ff5e64" stroke-width="3" fill="none"/><circle cx="249" cy="'+y+'" r="12" fill="none" stroke="#ff5e64" stroke-width="1.5" stroke-dasharray="3 3"/>';
          }
        });
      }
    }
    if(legendLine)h+=text(0,115,c.label,'cl-legend');
    return h;
  }
  function markup(p){
    let h='<rect class="cl-work-surface" x="-405" y="-240" width="810" height="480" rx="17"/>'+(p.operation.startsWith('fish')||p.operation==='snag'?'':'<rect x="-405" y="-240" width="810" height="480" rx="17" fill="url(#rl-mat)" opacity=".9"/>');
    if(p.operation.startsWith('fish')||p.operation==='snag')return h+wall(p);
    h+=text(0,-208,p.operation==='explore'?'Cable sample bench':p.operation==='select'?'Choose a wiring material':'Cable preparation bench','cl-heading');
    if(['explore','select'].includes(p.operation)){
      Object.entries(catalog).forEach(([k,c],i)=>{h+=button('type:'+k,c.name,-390+i*111,-184,105,p.cableType===k);});
      h+=cable(p,true)+text(0,155,(catalog[p.cableType]||catalog.nmb).use,'cl-caption');
      if(p.operation==='explore'){
        h+=button('layer:jacket','Jacket',-215,-105,105,p.layer==='jacket')+button('layer:insulation','Insulation',-102,-105,112,p.layer==='insulation')+button('layer:conductor','Conductor',18,-105,115,p.layer==='conductor');
        h+=button('solid','Solid',-125,185,110,p.construction!=='stranded')+button('stranded','Stranded',5,185,110,p.construction==='stranded');
      }else h+=button('confirm','Use this cable',-90,185,180);
      return h;
    }
    if(p.operation==='terminate'||p.operation==='terminal'){
      h+=tool(p.operation==='terminate'?'wirenut':'screwdriver',0,-90);
      h+=button('twist',p.operation==='terminate'?'Tighten connector':'Form clockwise loop',-210,170,200,p.twisted||p.looped);
      h+=button('tug','Tug / inspect',25,170,155,p.secure);
      h+=text(0,-180,p.operation==='terminate'?'Drag the connector onto the prepared wire ends.':'Place the conductor loop on the terminal screw, then use the screwdriver.','cl-caption');
    }
    if(p.operation==='measure'||p.operation==='cut'){
      // steel tape measure blade laid along the cable
      h+='<rect x="-296" y="72" width="592" height="26" rx="2" fill="url(#cl-tape)" stroke="#8d6d07" stroke-width="1"/><rect x="-300" y="70" width="8" height="30" rx="1.5" fill="url(#rl-steel)"/>';
      let ticks='';for(let i=0;i<=60;i++){const x=-280+i*(560/60);ticks+='M'+x+' 72 v'+(i%10===0?14:i%5===0?10:6)+' ';}
      h+='<path d="'+ticks+'" stroke="#1c1a14" stroke-width="1.2"/>';
      for(let i=0;i<=60;i+=10){const x=-280+i*(560/60);h+='<text class="cl-tape-num" x="'+(x+(i?0:6))+'" y="95">'+i+'</text>'+button('mark:'+i,String(i)+' cm',x-30,106,60,p.mark===i);}
      if(p.mark!==undefined){const x=-280+p.mark*(560/60);h+='<path class="cl-mark" d="M'+x+' 14 V70"/><path d="M'+(x-5)+' 14 h10" stroke="#ff6868" stroke-width="3"/>';}
      h+=text(0,175,'Practice blank: target length 30 cm. This is a measurement exercise.','cl-caption');
    }
    if(['cut','jacket','strip','repair','armor'].includes(p.operation)){
      h+=tool('cutter',-310,-85)+tool('ripper',-105,-85)+tool('stripper',105,-85)+tool('armor',310,-85);
      if(['strip','repair'].includes(p.operation)){
        h+=text(-205,155,'Stripper hole / SOLID copper','cl-caption');
        [10,12,14].forEach((g,i)=>{h+=button('gauge:'+g,'#'+g+' AWG',-365+i*100,172,95,p.gauge===g);});
        [8,12,20].forEach((v,i)=>{h+=button('length:'+v,v+' mm',-25+i*100,172,95,p.stripLength===v);});
        h+=text(125,155,'Example device strip gauge: 12 mm','cl-caption');
      }
      if(p.operation==='jacket'||p.operation==='armor')h+=button('depth:shallow','Controlled depth',-155,168,155,p.depth==='shallow')+button('depth:deep','Deep cut',15,168,130,p.depth==='deep');
      if(p.operation==='repair')h+=button('trim','Trim damaged end',-180,100,175)+button('accept','Inspect / accept',15,100,160);
      if(p.operation==='cut')h+='<circle class="cl-drop-zone" cx="0" cy="40" r="30"/>'+text(0,-175,'Drag the cable cutter onto the 30 cm mark.','cl-caption');
      if(p.operation==='jacket'||p.operation==='armor')h+='<circle class="cl-drop-zone" cx="75" cy="40" r="30"/>'+text(0,-175,p.operation==='armor'?'Drag the armor cutter to the cable end.':'Drag the jacket ripper to the cable end.','cl-caption');
      if(p.operation==='strip'||p.operation==='repair')h+='<circle class="cl-drop-zone" cx="240" cy="4" r="26"/>'+text(0,-175,'Choose the gauge and strip length, then drag the stripper onto the black lead.','cl-caption');
    }
    h+=cable(p,false);
    if(p.operation==='terminate'){
      h+=conductor('M150 -24 Q190 -24 222 -2','#1f2228',9)+'<path d="M222 -2 L246 6" stroke="#9a5424" stroke-width="7.5" stroke-linecap="round"/><path d="M222 -2 L246 6" stroke="#d88a4c" stroke-width="6" stroke-linecap="round"/>';
      if(p.nutPlaced)h+='<g transform="translate(252,4) rotate(90) scale(.95)"><path d="M-22 6 Q-24 18 -16 18 H16 Q24 18 22 6 L17 -34 Q14 -46 0 -46 Q-14 -46 -17 -34z" fill="url(#rl-nutO)" stroke="#6b2a06" stroke-width="1"/><path d="M-11 -40 L-17 14 M-4 -44 L-6 16 M4 -44 L6 16 M11 -40 L17 14" stroke="rgba(0,0,0,.25)" stroke-width="2" fill="none"/></g>'+(p.twisted?'<text class="cl-caption" x="262" y="-30">tight</text>':'');
      h+='<circle class="cl-drop-zone" cx="240" cy="4" r="27"/>';
    }
    if(p.operation==='terminal'){
      // side of a receptacle: ivory body, brass terminal screw on its plate
      h+='<rect x="206" y="-40" width="82" height="92" rx="8" fill="url(#rl-ivory)" stroke="#a79f8b" stroke-width="1.2"/><rect x="216" y="-20" width="50" height="48" rx="3" fill="url(#rl-brassshell)" stroke="#6c4f17" stroke-width="1"/>';
      if(p.looped)h+='<path d="M200 4 H222 A18 18 0 1 0 242 -14" stroke="#9a5424" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M200 4 H222 A18 18 0 1 0 242 -14" stroke="#d88a4c" stroke-width="6" fill="none" stroke-linecap="round"/>';
      h+='<circle class="cl-brass-screw" cx="240" cy="4" r="'+(p.screwTight?14:15)+'"/><path d="M231 13 l18 -18" stroke="#5f4512" stroke-width="3" stroke-linecap="round"/>';
    }
    h+=text(0,227,p.message||'Use the tools on this isolated practice specimen.','cl-feedback');
    return h;
  }
  function wall(p){
    let h=text(0,-209,'Fish a cable through an existing wall','cl-heading');
    // open stud bay: back of the far drywall, studs, top plate and fire blocking with its existing opening
    h+='<rect class="cl-wall" x="-148" y="-160" width="296" height="310" rx="2"/><rect x="-148" y="-160" width="296" height="310" fill="url(#cl-paper)" opacity=".5"/>';
    h+='<rect x="-148" y="-160" width="296" height="310" fill="url(#cl-cavityshade)"/>';
    const grain=(x,y,w,hh,v)=>{let g='';for(let k=1;k<4;k++)g+=v?'<path d="M'+(x+w*k/4)+' '+(y+4)+' q3 '+(hh/2)+' -1 '+(hh-8)+'" stroke="#7a522b" stroke-opacity=".45" stroke-width="1" fill="none"/>':'<path d="M'+(x+4)+' '+(y+hh*k/4)+' q'+(w/2)+' 3 '+(w-8)+' -1" stroke="#7a522b" stroke-opacity=".45" stroke-width="1" fill="none"/>';return g;};
    h+='<rect class="cl-stud" x="-164" y="-174" width="24" height="350"/>'+grain(-164,-174,24,350,true)+'<rect class="cl-stud" x="140" y="-174" width="24" height="350"/>'+grain(140,-174,24,350,true);
    h+='<rect class="cl-plate" x="-164" y="-182" width="328" height="20"/>'+grain(-164,-182,328,20,false)+'<ellipse cx="-60" cy="-172" rx="11" ry="5" fill="#15110c"/>';
    h+='<path class="cl-stud cl-block" d="M-140 -10 h58 v20 h-58z M-38 -10 h178 v20 h-178z"/>'+grain(-140,-10,58,20,false)+grain(-38,-10,178,20,false);
    h+='<path d="M-82 -10 v20 M-38 -10 v20" stroke="#3b2814" stroke-width="2"/>';
    // copper water pipe with couplings
    h+='<rect x="92" y="-104" width="16" height="186" fill="url(#rl-copperpipe)"/><rect x="89" y="-104" width="22" height="10" rx="2" fill="url(#rl-copperpipe)"/><rect x="89" y="72" width="22" height="10" rx="2" fill="url(#rl-copperpipe)"/>';
    // call-outs with leader lines so each label points at its feature
    h+='<path class="cl-leader" d="M196 -24 H112"/><circle cx="112" cy="-24" r="3" fill="#ffd081"/>'+text(250,-20,'Existing pipe','cl-caption');
    h+='<path class="cl-leader" d="M-206 4 H-84"/><circle cx="-84" cy="4" r="3" fill="#ffd081"/>'+text(-270,0,'Approved opening','cl-caption')+text(-270,14,'(gap in blocking)','cl-caption cl-sub');
    // drywall cut-out with an old-work box at the outlet location
    h+='<rect class="cl-outlet-opening" x="-33" y="88" width="66" height="63" rx="3"/><rect x="-25" y="95" width="50" height="49" rx="3" fill="url(#cl-bluebox)" stroke="#123a77" stroke-width="1.5"/><rect x="-18" y="101" width="36" height="37" rx="2" fill="#16325f"/>';
    h+='<path d="M-25 99 h-6 M25 99 h6 M-25 140 h-6 M25 140 h6" stroke="#c9d2dc" stroke-width="3"/><circle cx="0" cy="104" r="3" fill="#0d1f3d"/>';
    // fish tape reel
    h+='<circle cx="-56" cy="-161" r="30" fill="#000" opacity=".35" filter="url(#cl-soft)"/><circle class="cl-reel" cx="-60" cy="-165" r="28"/><circle cx="-60" cy="-165" r="22" fill="none" stroke="#9e4a10" stroke-width="2"/>';
    h+='<circle cx="-60" cy="-165" r="13" fill="#1b1f25"/><circle cx="-60" cy="-165" r="13" fill="none" stroke="#b9c5d3" stroke-width="3" stroke-dasharray="4 2"/><path d="M-60 -165 L-36 -187" stroke="#2a2f35" stroke-width="5" stroke-linecap="round"/><circle cx="-36" cy="-187" r="5" fill="#1d2126"/>';
    h+=button('survey','Survey / isolate',-390,-153,155,p.surveyed)+button('route','Choose clear route',-390,-111,155,p.routeChosen);
    h+=button('attach','Attach cable',210,90,160,p.attached)+button('wrap','Tape tapered joint',210,131,160,p.tapered)+button('backoff','Stop / back off',210,172,160,p.relieved);
    const i=p.fishIndex||0, drawn=route.slice(0,i+1);
    if(p.tip)drawn.push(p.tip);
    if(drawn.length){const d='M-60 -165 '+drawn.map(q=>'L'+q[0]+' '+q[1]).join(' ');h+='<path d="'+d+'" fill="none" stroke="#2c3238" stroke-width="6" stroke-linejoin="round"/><path class="cl-fishtape" d="'+d+'"/><path d="'+d+'" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1" stroke-linejoin="round" transform="translate(-1,-1)"/>';}
    if(p.attached){
      const pull=p.pullIndex||0, pts=route.slice(Math.max(0,route.length-1-pull));
      const d='M240 65 L0 110 '+pts.slice().reverse().map(q=>'L'+q[0]+' '+q[1]).join(' ');
      h+='<path d="'+d+'" fill="none" stroke="#6b5310" stroke-width="11" stroke-linejoin="round"/><path class="cl-pulled-cable" d="'+d+'"/><path d="'+d+'" fill="none" stroke="#fff6c9" stroke-opacity=".6" stroke-width="2" stroke-linejoin="round" transform="translate(-1,-2)"/>';
      h+='<rect x="185" y="54" width="70" height="22" rx="11" fill="#e3bf3c" stroke="#8f741b"/><rect x="185" y="54" width="70" height="22" rx="11" fill="url(#rl-tube)"/>';
      if(p.tapered)h+='<path d="M-2 110 l40 -8 v16z" fill="#2b2f35" stroke="#5b636c"/><path d="M6 108 l24 -4" stroke="#7d8690" stroke-width="1.5"/>';
    }
    const draggingPull=p.fished&&p.attached;
    const tip=draggingPull?route[Math.max(0,3-(p.pullIndex||0))]:route[i];
    h+='<g data-cable-drag="'+(draggingPull?'pull':'fish')+'" role="button" aria-label="'+(draggingPull?'Drag attached cable toward reel':'Drag fish tape tip')+'"><circle class="cl-tip" cx="'+tip[0]+'" cy="'+tip[1]+'" r="13"/><circle cx="'+tip[0]+'" cy="'+tip[1]+'" r="5" fill="url(#rl-brass)"/><circle class="cl-tip-hit" cx="'+tip[0]+'" cy="'+tip[1]+'" r="23"/></g>';
    const target=draggingPull?route[Math.max(0,2-(p.pullIndex||0))]:route[Math.min(3,i+1)];
    if(!p.pulled)h+='<circle class="cl-drop-zone" cx="'+target[0]+'" cy="'+target[1]+'" r="21"/>';
    h+=text(0,202,p.message||'Survey the route, then drag the fish tape tip to the next ring.','cl-feedback');
    return h;
  }
  /* Extra paint used only by these scenes. */
  const svgDefs='<filter id="cl-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/><feOffset dy="0"/></filter>'+
    '<linearGradient id="cl-shaft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d7680"/><stop offset=".4" stop-color="#f4f7fa"/><stop offset="1" stop-color="#7f8892"/></linearGradient>'+
    '<linearGradient id="cl-redgrip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d1010"/><stop offset=".4" stop-color="#f05252"/><stop offset=".7" stop-color="#c62828"/><stop offset="1" stop-color="#6e0d0d"/></linearGradient>'+
    '<linearGradient id="cl-yellowtool" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98a06"/><stop offset=".35" stop-color="#ffe066"/><stop offset=".7" stop-color="#f2c01f"/><stop offset="1" stop-color="#a87b05"/></linearGradient>'+
    '<linearGradient id="cl-tape" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe46b"/><stop offset=".5" stop-color="#f5cf2b"/><stop offset="1" stop-color="#d3a910"/></linearGradient>'+
    '<linearGradient id="cl-bluebox" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a92ea"/><stop offset="1" stop-color="#1f56b4"/></linearGradient>'+
    '<radialGradient id="cl-cavityshade" cx=".5" cy=".5" r=".7"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>'+
    '<pattern id="cl-paper" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#4a4b47"/><circle cx="2" cy="3" r=".7" fill="#5b5c57"/><circle cx="6.5" cy="7" r=".6" fill="#3e3f3b"/></pattern>'+
    '<pattern id="cl-braid" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#8f979f"/><path d="M0 0H6M0 3H6" stroke="#cfd6dd" stroke-width="1.3"/><path d="M0 0V6" stroke="#5d646c" stroke-width=".8"/></pattern>';
  function action(p,a){
    if(a.startsWith('type:')){p.cableType=a.split(':')[1];p.visited=Object.assign({},p.visited,{[p.cableType]:true});p.confirmed=false;p.message=catalog[p.cableType].use;}
    else if(a.startsWith('layer:')){p.layer=a.split(':')[1];p.layers=Object.assign({},p.layers,{[p.layer]:true});p.message={jacket:'Outer jacket: protects the complete cable assembly.',insulation:'Insulation: separates an individual conductor from other conductive parts.',conductor:'Copper conductor: the metal current path. Inspect it for damage.'}[p.layer];}
    else if(a==='twist'){if(p.operation==='terminate'){p.twisted=!!p.nutPlaced;p.message=p.twisted?'Connector tightened per its instructions. Tug and inspect each conductor.':'Place the connector over the prepared conductors first.';}else{p.looped=true;p.message='Clockwise conductor loop formed around the terminal. Use the screwdriver next.';}}
    else if(a==='tug'){p.secure=p.operation==='terminate'?!!p.nutPlaced&&!!p.twisted:!!p.looped&&!!p.screwTight;p.message=p.secure?'Connection retained during the simulated tug check. Inspect for exposed copper and follow the actual product instructions.':'Connection is not secure yet. Complete the connector or screw steps.';}
    else if(a==='solid'||a==='stranded'){p.construction=a;p.constructions=Object.assign({},p.constructions,{[a]:true});p.message=a==='solid'?'Solid: one metal conductor.':'Stranded: multiple fine wires form one conductor. Use its correct tool scale and terminal listing.';}
    else if(a==='confirm'){p.confirmed=p.cableType===p.required;p.message=p.confirmed?'Material matches this scenario. Still verify the exact listing and local rules.':'That material does not match this scenario. Read the task and jacket marking.';}
    else if(a.startsWith('mark:')){p.mark=Number(a.split(':')[1]);p.message=p.mark===30?'30 cm marked. Select the cable cutter in the next step.':'Check the ruler: the target is 30 cm.';}
    else if(a.startsWith('gauge:'))p.gauge=Number(a.split(':')[1]);
    else if(a.startsWith('length:'))p.stripLength=Number(a.split(':')[1]);
    else if(a.startsWith('depth:'))p.depth=a.split(':')[1];
    else if(a==='trim'){p.damaged=false;p.stripped=false;p.trimmed=true;p.message='Damaged end removed. Select #12 SOLID and the example device length, then strip again.';}
    else if(a==='accept'){p.accepted=!!p.stripped&&!p.damaged&&p.stripLength===12;p.message=p.accepted?'Clean copper and correct exposure: accepted for this practice specimen.':'Reject this end: trim damaged copper and prepare it again.';}
    else if(a==='survey'){p.surveyed=true;p.message='Model surveyed: power isolated, utilities identified, destination and existing approved opening confirmed.';}
    else if(a==='route'){p.routeChosen=!!p.surveyed;p.message=p.routeChosen?'Use the left passage through the existing opening. Keep clear of the pipe.':'Survey and isolate before choosing a route.';}
    else if(a==='attach'){p.attached=!!p.fished;p.message=p.attached?'Cable attached to the leader. Make a smooth tapered joint before pulling.':'First guide the fish tape to the outlet opening.';}
    else if(a==='wrap'){if(p.attached){p.tapered=true;p.message='Smooth taped joint prepared. Drag the attached leader back toward the reel.';}else p.message='Attach the cable before wrapping the joint.';}
    else if(a==='backoff'){p.relieved=!!p.snagged;p.snagged=false;p.message=p.relieved?'Pull stopped and backed off. Correct the joint and route before trying again.':'Use this when a pull snags. Never force it.';}
  }
  function safeSegment(a,b){
    const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4);
    for(let i=0;i<=steps;i++){
      const t=steps?i/steps:0,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
      if(x < -117 || x > 117 || y < -150 || y > 142)return false;
      if(y>=-12&&y<=12&&Math.abs(x+60)>20)return false;
      if(x>=80&&x<=115&&y>=-110&&y<=88)return false;
    }return true;
  }
  function drop(p,tool,x,y,trail=[]){
    if(tool==='fish'||tool==='pull'){
      if(!p.surveyed||!p.routeChosen){p.message='Stop: survey, isolate and choose the route before feeding.';return;}
      if(tool==='pull'&&(!p.tapered||p.snagged)){p.snagged=true;p.message='The joint snagged. Stop and back off; prepare a smooth joint. Do not force the pull.';return;}
      const index=tool==='pull'?3-(p.pullIndex||0):(p.fishIndex||0), next=tool==='pull'?index-1:index+1;
      if(next<0||next>3)return;
      const path=[route[index]].concat(trail,[[x,y]]);
      if(!path.slice(1).every((q,i)=>safeSegment(path[i],q))){p.message='Blocked route: keep inside the bay and use the existing opening. Do not force or drill blindly.';return;}
      if(Math.hypot(x-route[next][0],y-route[next][1])>26){p.message='Guide the tip to the next ring, one section at a time.';return;}
      if(tool==='fish'){p.fishIndex=next;p.fished=next===3;p.message=p.fished?'Fish tape reached the outlet opening. Attach the cable.':'Section fed. Continue to the next ring.';}
      else{p.pullIndex=(p.pullIndex||0)+1;p.pulled=p.pullIndex===3;p.message=p.pulled?'Cable pulled through. Inspect the jacket and finish the entry protection before use.':'Steady pull. Keep the joint clear and feed without kinks.';if(p.pulled&&p.relieved)p.recovered=true;}
      return;
    }
    if(tool==='wirenut'||tool==='screwdriver'){if(Math.hypot(x-240,y-4)>48){p.message='Place the connector or driver on the highlighted wire joint or terminal screw.';return;}if(tool==='wirenut'&&p.operation==='terminate'){p.nutPlaced=true;p.message='Connector placed over both prepared ends. Tighten according to its instructions.';}else if(tool==='screwdriver'&&p.operation==='terminal'){p.screwTight=!!p.looped;p.message=p.screwTight?'Terminal screw secured for the model. Real terminals require their specified torque.':'Form the correct loop before tightening.';}return;}
    const target=p.operation==='cut'?[0,40]:tool==='cutter'?[0,40]:tool==='ripper'||tool==='armor'?[75,40]:[240,4];
    if(Math.hypot(x-target[0],y-target[1])>48){p.message='Place the working jaws on the highlighted cable section.';return;}
    if(p.operation==='cut'&&(tool==='cutter'||(tool==='stripper'&&p.acceptStripperCut))){if(p.mark===30){p.cut=true;p.message='Cable cut square at the measured mark.';}else p.message='Measure and mark 30 cm before cutting.';}
    else if(p.operation==='jacket'&&tool==='ripper'){
      if(p.depth==='shallow'){p.jacketRemoved=true;p.message='Jacket opened with conductor insulation intact. Peel away the loosened jacket; inspect underneath.';}else{p.damaged=true;p.message='Too deep: inner insulation was damaged. Reset and use controlled depth.';}
    }else if(p.operation==='armor'&&tool==='armor'){
      if(p.depth==='shallow'){p.armorOpened=true;p.jacketRemoved=true;p.message='Armor opened without damaging insulation. Remove sharp scrap and use the fittings required for this exact cable.';}else{p.damaged=true;p.message='Excess depth damages the inner conductors. Reset and use the tool setting for the cable.';}
    }else if(['strip','repair'].includes(p.operation)&&tool==='stripper'){
      if(p.gauge===14){p.damaged=true;p.message='The #14 hole is too small for this #12 solid conductor: copper nicked. Trim back or reset.';}
      else if(p.gauge!==12)p.message='The selected hole did not strip cleanly. Use the correct SOLID gauge marking.';
      else if(p.stripLength!==12)p.message='Match the 12 mm strip gauge printed on this example device; other devices can differ.';
      else{p.stripped=true;p.message=p.damaged?'The nick is still present. Trim the damaged section before accepting.':'Insulation removed to the example strip gauge. Inspect the copper before accepting.';}
    }else p.message='Use the tool intended for this material and operation.';
  }
  function stats(p){return clone(p);}
  root.CableLab={catalog,terms,box,markup,action,drop,stats,safeSegment,route,ghost,svgDefs};
})(window);
