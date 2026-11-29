{
const NS='http://www.w3.org/2000/svg';
const svgPt=(svg,e)=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
function drag(svg,handles,onMove){ // handles: [{el,set(x,y)}]
  handles.forEach(h=>{h.el.style.cursor='grab';h.el.addEventListener('pointerdown',e=>{e.preventDefault();h.el.setPointerCapture(e.pointerId);
    const mv=ev=>{const p=svgPt(svg,ev);h.set(p.x,p.y);onMove()};const up=()=>{h.el.removeEventListener('pointermove',mv);h.el.removeEventListener('pointerup',up)};
    h.el.addEventListener('pointermove',mv);h.el.addEventListener('pointerup',up)})});
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
window.TOOLS={

body3d(el){el.innerHTML='<p class="note">Loading the 3D lab...</p>';import('./body3d.js').then(m=>m.mount(el)).catch(e=>{el.innerHTML='<p class="note">The 3D lab could not load in this browser.</p>';console.error(e)})},

light(el){
  el.innerHTML=`<h3>Lighting lab: move the light</h3><div class="ctl"><label>Light direction <input type="range" min="10" max="170" value="135" id="la"></label><label>Readout <span class="out" id="lr"></span></label></div>
  <div class="svgbox"><svg viewBox="0 0 640 260" role="img" aria-label="Sphere and dimples lit from a movable light">
  <defs><radialGradient id="sg" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#cfcfcf"/><stop offset=".78" stop-color="#4a4a4a"/><stop offset="1" stop-color="#8a8a8a"/></radialGradient>
  <radialGradient id="cs" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset=".6" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <linearGradient id="vx" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#555"/></linearGradient>
  <linearGradient id="cv" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#555"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
  <rect x="0" y="180" width="640" height="80" fill="#e9e8e3"/><rect x="0" y="0" width="640" height="180" fill="#f6f5f1"/>
  <ellipse id="sh" cx="200" cy="190" rx="78" ry="14" fill="url(#cs)"/><circle cx="200" cy="120" r="66" fill="url(#sg)"/>
  <g id="bulb"><circle r="10" fill="#ffd200" stroke="#111"/></g>
  <circle cx="470" cy="95" r="34" fill="#bbb"/><circle cx="470" cy="95" r="22" fill="url(#vx)" id="d1"/>
  <circle cx="570" cy="95" r="34" fill="#bbb"/><circle cx="570" cy="95" r="22" fill="url(#cv)" id="d2"/>
  <text x="470" y="152" text-anchor="middle" font-family="Archivo" font-size="13" fill="#333">Shading A</text><text x="570" y="152" text-anchor="middle" font-family="Archivo" font-size="13" fill="#333">Shading B</text>
  <text x="520" y="210" text-anchor="middle" font-family="Archivo" font-size="12" fill="#555">Which looks like a bump? It flips with the light.</text></svg></div>
  <p class="note">At 135° you are at the convention: upper left, 45° up. Watch the highlight, core shadow, reflected light rim and the cast shadow swing to the opposite side. Shading A matches a bump (convex) lit from the light's side; B matches a dent (concave).</p>`;
  const a=el.querySelector('#la'),sg=el.querySelector('#sg'),sh=el.querySelector('#sh'),bulb=el.querySelector('#bulb'),lr=el.querySelector('#lr'),
  vx=el.querySelector('#vx'),cv=el.querySelector('#cv');
  const up=()=>{const t=a.value*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    sg.setAttribute('fx',.5+.3*c);sg.setAttribute('fy',.5-.3*s);sg.setAttribute('cx',.5+.12*c);sg.setAttribute('cy',.5-.12*s);
    sh.setAttribute('cx',200-c*85);sh.setAttribute('rx',70+Math.abs(c)*40);
    bulb.setAttribute('transform',`translate(${200+c*120},${120-s*100})`);
    [[vx,1],[cv,-1]].forEach(([g,k])=>{g.setAttribute('x1',.5+k*.5*c);g.setAttribute('y1',.5-k*.5*s);g.setAttribute('x2',.5-k*.5*c);g.setAttribute('y2',.5+k*.5*s)});
    const conv=Math.abs(a.value-135)<=8;lr.textContent=`${a.value}°${conv?' · convention':''}`;lr.style.color=conv?'var(--ok)':''};
  a.oninput=up;up();
},

persp(el){
  el.innerHTML=`<h3>Perspective lab: drag the vanishing points</h3><div class="row"><button class="btn c" data-p="1">One-point</button><button class="btn" data-p="2">Two-point</button><button class="btn" data-p="3">Three-point</button></div>
  <div class="svgbox" style="margin-top:10px"><svg viewBox="0 0 640 360" role="img" aria-label="Box drawn in linear perspective with draggable vanishing points"></svg></div><p class="note" id="pn"></p>`;
  const svg=el.querySelector('svg'), pn=el.querySelector('#pn');
  let mode=1, V=[{x:320,y:150},{x:60,y:150},{x:580,y:150},{x:320,y:345}];
  const L=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const line=(a,b,c,w,d)=>`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c}" stroke-width="${w}" ${d?'stroke-dasharray="5 5"':''}/>`;
  const poly=(ps,f)=>`<polygon points="${ps.map(p=>p.x+','+p.y).join(' ')}" fill="${f}" stroke="#111" stroke-width="2"/>`;
  function draw(){let s='';const hy=mode===3?V[1].y:(mode===1?V[0].y:V[1].y);
    s+=`<line x1="0" y1="${hy}" x2="640" y2="${hy}" stroke="#2b6cff" stroke-width="2"/><text x="320" y="${hy+18}" text-anchor="middle" font-family="Archivo" font-size="12" fill="#3d8bff">Horizon line (eye level)</text>`;
    if(mode===1){const f=[{x:250,y:200},{x:390,y:200},{x:390,y:300},{x:250,y:300}],b=f.map(p=>L(p,V[0],.35));
      f.forEach(p=>s+=line(p,V[0],'#e5007e',1,1));s+=poly([f[0],f[1],b[1],b[0]],'#cfe9f7')+poly([f[1],f[2],b[2],b[1]],'#9fd3ee')+poly([f[3],f[0],b[0],b[3]],'#9fd3ee')+poly(f,'#e8f6fd');
      pn.textContent='One VP on the horizon. The front face stays flat to you; every receding edge converges to the VP.';}
    else{const v1=V[1],v2=V[2];V[1].y=V[2].y=hy;const top={x:320,y:190},bot={x:320,y:300};
      let tl=L(top,v1,.35),tr=L(top,v2,.35),bl=L(bot,v1,.35),br=L(bot,v2,.35);
            [top,bot].forEach(p=>{s+=line(p,v1,'#e5007e',1,1)+line(p,v2,'#e5007e',1,1)});
      const ix=(p1,p2,p3,p4)=>{const d=(p1.x-p2.x)*(p3.y-p4.y)-(p1.y-p2.y)*(p3.x-p4.x);if(Math.abs(d)<1e-6)return null;const t=((p1.x-p3.x)*(p3.y-p4.y)-(p1.y-p3.y)*(p3.x-p4.x))/d;return{x:p1.x+t*(p2.x-p1.x),y:p1.y+t*(p2.y-p1.y)}};
      const back=ix(tl,v2,tr,v1);if(back&&hy<top.y){s+=line(tl,v2,'#e5007e',1,1)+line(tr,v1,'#e5007e',1,1)+poly([top,tl,back,tr],'#e8f6fd')}
      if(mode===3){const v3=V[3];const sh=(p)=>L(p,v3,.22);const b2=sh(top),bl2=sh(tl),br2=sh(tr);
        [top,tl,tr].forEach(p=>s+=line(p,v3,'#00a0e3',1,1));
        s+=poly([top,tl,bl2,b2],'#9fd3ee')+poly([top,tr,br2,b2],'#cfe9f7');pn.textContent='Three-point: VP1 and VP2 on the horizon plus VP3 below (drag it). The verticals now converge too: a bird\'s-eye view.'}
      else{s+=poly([top,tl,bl,bot],'#9fd3ee')+poly([top,tr,br,bot],'#cfe9f7');pn.textContent='Two VPs on the horizon. Verticals stay vertical; you are looking at a corner.'}}
    const lab=(p,t,c)=>`<g class="h" data-i="${t}"><circle cx="${p.x}" cy="${p.y}" r="11" fill="${c}" stroke="#111" stroke-width="2"/><text x="${p.x}" y="${p.y-16}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="13" fill="currentColor">${mode===1?'VP':'VP'+(t===3?3:t)}</text></g>`;
    if(mode===1)s+=lab(V[0],0,'#ffd200');else{s+=lab(V[1],1,'#ffd200')+lab(V[2],2,'#ffd200');if(mode===3)s+=lab(V[3],3,'#00a0e3')}
    svg.innerHTML=s;svg.style.color='var(--ink)';
    drag(svg,[...svg.querySelectorAll('.h')].map(g=>({el:g,set:(x,y)=>{const i=+g.dataset.i;V[i].x=clamp(x,10,630);V[i].y=clamp(y,i===3?250:20,i===3?355:260);if(i===1||i===2){V[1].y=V[2].y=V[i].y}}})),draw);}
  el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{mode=+b.dataset.p;el.querySelectorAll('[data-p]').forEach(x=>x.classList.toggle('c',x===b));if(mode===3){V[1].y=V[2].y=60}else{V[1].y=V[2].y=150}draw()});
  draw();
},

type(el){
  el.innerHTML=`<h3>Type lab</h3><div class="ctl">
  <label>Typeface <select id="tf"><option value="'Source Serif 4',Georgia,serif">Serif (Source Serif)</option><option value="Archivo,Helvetica,sans-serif">Sans serif (Archivo)</option><option value="'Courier New',monospace">Monospace</option></select></label>
  <label>Size (pt) <input type="range" id="ts" min="8" max="36" value="16"></label>
  <label>Leading (pt) <input type="range" id="tl" min="8" max="54" value="19"></label>
  <label>Tracking <input type="range" id="tt" min="-60" max="300" value="0"></label></div>
  <div class="row"><label class="row mini"><input type="checkbox" id="ta" checked> Auto leading (120%)</label><label class="row mini"><input type="checkbox" id="tu"> UPPERCASE</label><label class="row mini"><input type="checkbox" id="tn"> Underline</label></div>
  <p class="out" id="tspec" style="margin:8px 0"></p>
  <div id="tsamp" style="background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:14px;max-width:62ch">The pickerel frog, <i>Lithobates palustris</i>, hops quickly through damp grass. Typography governs legibility for short headings and readability across long passages; leading, tracking and kerning tune both.</div>
  <h3 style="margin-top:16px">Point, pica, inch converter</h3><div class="ctl"><label>Points or pica notation (e.g. 45 or 3p9) <input id="pp" value="3p9"></label><label>Result <span class="out" id="po"></span></label></div>`;
  const q=s=>el.querySelector(s),samp=q('#tsamp');
  const up=()=>{const sz=+q('#ts').value;if(q('#ta').checked)q('#tl').value=Math.round(sz*1.2);const ld=q('#ta').checked?+(sz*1.2).toFixed(1):+q('#tl').value;
    samp.style.fontFamily=q('#tf').value;samp.style.fontSize=sz+'px';samp.style.lineHeight=ld+'px';samp.style.letterSpacing=(q('#tt').value/1000)+'em';
    samp.style.textTransform=q('#tu').checked?'uppercase':'none';samp.style.textDecoration=q('#tn').checked?'underline':'none';
    const r=ld/sz;q('#tspec').textContent=`${sz}/${ld} pt · tracking ${q('#tt').value} · ${r<1.05?'too tight':r>1.45?'too loose':'comfortable'}`};
  ['#tf','#ts','#tl','#tt','#ta','#tu','#tn'].forEach(s=>q(s).addEventListener('input',up));q('#tl').addEventListener('input',()=>{q('#ta').checked=false;up()});
  const cv=()=>{const v=q('#pp').value.trim().toLowerCase();let pt=NaN;const m=v.match(/^(\d+(?:\.\d+)?)p(\d+(?:\.\d+)?)?$/);if(m)pt=m[1]*12+(+(m[2]||0));else pt=parseFloat(v);
    q('#po').textContent=isNaN(pt)?'Enter a number':`${pt} pt = ${Math.floor(pt/12)}p${+(pt%12).toFixed(2)} = ${(pt/72).toFixed(3)} in`};
  q('#pp').oninput=cv;up();cv();
},

exposure(el){
  const SH=['1','1/2','1/4','1/8','1/15','1/30','1/50','1/60','1/100','1/125','1/250','1/500','1/1000'],F=[1.4,2,2.8,4,5.6,8,11,16,22],IS=[100,200,400,800,1600];
  const opt=(a,v)=>a.map(x=>`<option ${x==v?'selected':''}>${x}</option>`).join('');
  el.innerHTML=`<h3>Exposure simulator (lecture rules)</h3><p class="note">Baseline: 1/100 s, f/8, ISO 100. Lecture rules: doubling shutter time doubles the light; doubling the f/stop value halves it; doubling ISO doubles sensitivity.</p>
  <div class="ctl"><label>Shutter speed (s) <select id="es">${opt(SH,'1/100')}</select></label><label>Aperture (f/) <select id="ef">${opt(F,8)}</select></label><label>ISO <select id="ei">${opt(IS,100)}</select></label></div>
  <div class="row"><button class="btn" data-pre="1/50,16,100">Try 1/50 @ f/16</button><button class="btn" data-pre="1/100,16,200">Try 1/100 @ f/16, ISO 200</button><button class="btn" data-pre="1/1000,1.4,100">Freeze + shallow</button><button class="btn" data-pre="1/8,22,1600">Blur + deep + grain</button></div>
  <p class="out" id="eo" style="margin:12px 0 4px"></p><div class="prog" style="height:14px"><b id="eb"></b></div>
  <div class="ctl" id="em"></div>`;
  const q=s=>el.querySelector(s),tv=s=>{const p=s.split('/');return p.length>1?1/+p[1]:+p[0]};
  const meter=(name,frac,lo,hi)=>`<label>${name}<div class="prog" style="margin:4px 0"><b style="width:${clamp(frac,0,1)*100}%;background:var(--c)"></b></div><span class="note">${frac<.34?lo:frac>.66?hi:'in between'}</span></label>`;
  const up=()=>{const t=tv(q('#es').value),f=+q('#ef').value,iso=+q('#ei').value,E=(t/0.01)*(iso/100)/(f/8);
    const same=Math.abs(E-1)<.04;q('#eo').textContent=same?'Same exposure as the baseline':`${E>=1?E.toFixed(2)+'x more':(1/E).toFixed(2)+'x less'} light than the baseline (${E>1?'brighter':'darker'})`;
    q('#eo').style.color=same?'var(--ok)':'';q('#eb').style.width=clamp(50+Math.log2(E)*12,2,100)+'%';
    q('#em').innerHTML=meter('Depth of field',F.indexOf(f)/(F.length-1),'Shallow (wide aperture, bokeh)','Deep (small aperture)')+meter('Motion',SH.indexOf(q('#es').value)/(SH.length-1),'Motion blur likely (slow shutter)','Motion frozen (fast shutter)')+meter('Grain / noise',IS.indexOf(iso)/(IS.length-1),'Fine grain (slow film)','Grainy (fast film)')};
  ['#es','#ef','#ei'].forEach(s=>q(s).onchange=up);
  el.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{const[s,f,i]=b.dataset.pre.split(',');q('#es').value=s;q('#ef').value=f;q('#ei').value=i;up()});up();
},

mixer(el){
  const circ=(c,x,y,on)=>`<span style="position:absolute;left:${x}%;top:${y}%;width:46%;aspect-ratio:1;border-radius:50%;background:${c};mix-blend-mode:var(--bm);opacity:${on?1:0};transition:opacity .2s"></span>`;
  el.innerHTML=`<h3>Additive vs subtractive mixer</h3><div class="ctl"><div><div class="row mini" id="ra"></div><div id="add" style="--bm:screen;position:relative;background:#000;border-radius:10px;aspect-ratio:1.3;max-width:340px;isolation:isolate;margin-top:6px"></div><p class="note">RGB light: R + G + B = white</p></div>
  <div><div class="row mini" id="rs"></div><div id="sub" style="--bm:multiply;position:relative;background:#fff;border-radius:10px;aspect-ratio:1.3;max-width:340px;isolation:isolate;border:1px solid var(--line);margin-top:6px"></div><p class="note">CMY inks: no ink = white paper; all three = (muddy) black</p></div></div>
  <h3 style="margin-top:12px">Value contrast check</h3><div class="ctl"><label>Text on background <select id="vc"><option value="#e8312f,#2d7fc1">Red on blue</option><option value="#3fae49,#e8312f">Green on red</option><option value="#ffd200,#4b2c83">Yellow on purple</option><option value="#ffffff,#141414">White on black</option><option value="#f28c28,#00a0e3">Orange on cyan</option></select></label><label class="row mini" style="flex-direction:row"><input type="checkbox" id="vg"> View in greyscale</label></div>
  <div id="vs" style="padding:18px;border-radius:10px;font:800 26px Archivo,sans-serif">Mitochondrial cristae</div><p class="out mini" id="vr"></p>`;
  const st={add:[1,1,1],sub:[1,1,1]};
  const draw=()=>{el.querySelector('#add').innerHTML=circ('#ff0000',10,6,st.add[0])+circ('#00ff00',44,6,st.add[1])+circ('#0000ff',27,40,st.add[2]);
    el.querySelector('#sub').innerHTML=circ('#00aeef',27,6,st.sub[0])+circ('#ec008c',44,40,st.sub[1])+circ('#fff200',10,40,st.sub[2]);
    el.querySelector('#ra').innerHTML=['R','G','B'].map((n,i)=>`<button class="btn ${st.add[i]?'c':''}" data-k="add" data-i="${i}">${n}</button>`).join('');
    el.querySelector('#rs').innerHTML=['C','M','Y'].map((n,i)=>`<button class="btn ${st.sub[i]?'c':''}" data-k="sub" data-i="${i}">${n}</button>`).join('');
    el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{st[b.dataset.k][b.dataset.i]^=1;draw()})};
  const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
  const vc=()=>{const[f,b]=el.querySelector('#vc').value.split(','),vs=el.querySelector('#vs');vs.style.color=f;vs.style.background=b;vs.style.filter=el.querySelector('#vg').checked?'grayscale(1)':'none';
    const L1=lum(f),L2=lum(b),r=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);el.querySelector('#vr').textContent=`Value contrast ${r.toFixed(1)} : 1 · ${r<2.5?'low: hard to read, vanishes in greyscale':r<4.5?'moderate':'strong: stays legible'}`};
  el.querySelector('#vc').onchange=vc;el.querySelector('#vg').onchange=vc;draw();vc();
},

wheel(el){
  const W=[['Yellow','#ffd200',1],['Yellow-orange','#ffaa00'],['Orange','#ff7f00',2],['Red-orange','#f24a1d'],['Red','#e3001b',1],['Red-violet','#b5007a'],['Violet','#6a1f8f',2],['Blue-violet','#3a2fa0'],['Blue','#0050b4',1],['Blue-green','#008c8c'],['Green','#16a34a',2],['Yellow-green','#9bc21b']];
  const H={monochromatic:[0],analogous:[-1,0,1],complementary:[0,6],'split complementary':[0,5,7],triadic:[0,4,8]};
  el.innerHTML=`<h3>Colour harmony wheel</h3><div class="ctl"><label>Harmony <select id="hh">${Object.keys(H).map(k=>`<option>${k}</option>`).join('')}</select></label><label>Base colour <span class="out mini" id="hb"></span></label></div>
  <div class="row" style="align-items:flex-start;gap:20px"><div class="svgbox" style="width:min(320px,100%)"><svg viewBox="-110 -110 220 220" role="img" aria-label="Twelve-part painter's colour wheel"></svg></div><div id="hs" style="flex:1;min-width:200px"></div></div>
  <p class="note">Tap a segment to set the base. Bold names are primaries; marked ones secondaries. Monochromatic shows tints toward white and tones toward dark.</p>`;
  let base=0;const svg=el.querySelector('svg');
  const seg=i=>{const a0=(i*30-105)*Math.PI/180,a1=((i+1)*30-105)*Math.PI/180,r0=42,r1=100;const p=(r,a)=>`${(r*Math.cos(a)).toFixed(2)} ${(r*Math.sin(a)).toFixed(2)}`;return `M${p(r0,a0)} L${p(r1,a0)} A${r1} ${r1} 0 0 1 ${p(r1,a1)} L${p(r0,a1)} A${r0} ${r0} 0 0 0 ${p(r0,a0)}Z`};
  const draw=()=>{const sel=H[el.querySelector('#hh').value].map(o=>(base+o+12)%12);
    svg.innerHTML=W.map((w,i)=>`<path d="${seg(i)}" fill="${w[1]}" opacity="${sel.includes(i)?1:.18}" stroke="var(--paper)" stroke-width="2" data-i="${i}" style="cursor:pointer"/>`).join('')+`<circle r="38" fill="var(--paper)"/>`;
    svg.querySelectorAll('path').forEach(p=>p.onclick=()=>{base=+p.dataset.i;draw()});
    el.querySelector('#hb').textContent=W[base][0];
    const mono=el.querySelector('#hh').value==='monochromatic';
    el.querySelector('#hs').innerHTML=mono?[.75,.5,.25,0,-.25,-.5].map(t=>`<div style="height:34px;border-radius:6px;margin-bottom:4px;background:color-mix(in srgb,${W[base][1]},${t>0?'#fff':'#000'} ${Math.abs(t)*100}%)"></div>`).join('')+'<p class="note">Top: tints (white added). Bottom: tones (darker).</p>'
      :sel.map(i=>`<div class="row" style="margin-bottom:6px"><span style="width:44px;height:30px;border-radius:6px;background:${W[i][1]};display:inline-block"></span><span class="ui" style="font-weight:${W[i][2]===1?800:400}">${W[i][0]}${W[i][2]===1?' (primary)':W[i][2]===2?' (secondary)':''}</span></div>`).join('')};
  el.querySelector('#hh').onchange=draw;draw();
},

ppi(el){
  el.innerHTML=`<h3>Print resolution calculator</h3><div class="ctl"><label>Line screen (lpi) <select id="rl"><option>85</option><option>100</option><option selected>133</option><option>150</option><option>175</option></select></label>
  <label>Multiplier <select id="rm"><option value="2" selected>2x (lecture rule)</option><option value="1.5">1.5x (handout minimum)</option></select></label>
  <label>Print width (in) <input id="rw" type="number" value="8.5" min="0.5" step="0.5"></label><label>Print height (in) <input id="rh" type="number" value="11" min="0.5" step="0.5"></label>
  <label>Colour mode <select id="rc"><option value="4">CMYK (4 channels)</option><option value="3">RGB (3)</option><option value="1">Greyscale (1)</option></select></label></div>
  <p class="out" id="ro"></p><p class="note" id="rn"></p>`;
  const q=s=>el.querySelector(s);
  const up=()=>{const lpi=+q('#rl').value,m=+q('#rm').value,w=+q('#rw').value,h=+q('#rh').value,c=+q('#rc').value,ppi=Math.round(lpi*m);
    const px=[Math.round(w*ppi),Math.round(h*ppi)],mb=px[0]*px[1]*c/1048576;
    q('#ro').textContent=`${lpi} lpi x ${m} = ${ppi} ppi → ${px[0]} x ${px[1]} px`;
    q('#rn').textContent=`Uncompressed ${mb.toFixed(1)} MB. The same size for the web at 72 ppi would be ${Math.round(w*72)} x ${Math.round(h*72)} px. ${lpi===133&&m===2?'266 is usually rounded up to 300 ppi.':''}`};
  el.querySelectorAll('select,input').forEach(x=>x.oninput=up);up();
},

clado(el){
  const taxa=['Sharks and relatives','Ray-finned fish','Amphibians','Primates','Rodents and rabbits','Crocodiles and relatives','Dinosaurs and birds'];
  const traits=[['Vertebrae',[0,1,2,3,4,5,6],'Vertebrata'],['Bony skeleton',[1,2,3,4,5,6],''],['Four limbs',[2,3,4,5,6],'Tetrapoda'],['Amniotic egg',[3,4,5,6],'Amniota'],['Hair',[3,4],'Mammalia'],['Two postorbital fenestra',[5,6],'']];
  el.innerHTML=`<h3>Cladogram builder</h3><p class="note">Tap a character to see which taxa share it. Each shared derived character marks one clade, once (parsimony).</p><div class="row" id="ct">${traits.map((t,i)=>`<button class="btn" data-t="${i}">${t[0]}</button>`).join('')}</div>
  <div class="svgbox" style="margin-top:10px"><svg viewBox="0 0 700 350" role="img" aria-label="Cladogram of seven vertebrate groups"></svg></div><p class="out mini" id="cn"></p>`;
  const X=i=>50+i*100,svg=el.querySelector('svg');
  const nodes=[{k:4,c:[3,4],y:150},{k:5,c:[5,6],y:150},{k:3,c:['n0','n1'],y:195},{k:2,c:[2,'n2'],y:235},{k:1,c:[1,'n3'],y:270},{k:0,c:[0,'n4'],y:305}];
  const cxOf=c=>typeof c==='number'?X(c):nodes[+c.slice(1)].x;
  nodes.forEach(n=>{const xs=n.c.map(cxOf);n.x=(Math.min(...xs)+Math.max(...xs))/2});
  let sel=-1;
  const draw=()=>{const hi=sel>=0?traits[sel][1]:[];let s='';
    taxa.forEach((t,i)=>{const on=hi.includes(i);s+=`<text x="${X(i)}" y="30" text-anchor="middle" font-family="Archivo" font-size="12" font-weight="${on?800:400}" fill="${on?'#e5007e':'currentColor'}">${t.split(' ').slice(0,2).join(' ')}</text>${t.split(' ').length>2?`<text x="${X(i)}" y="44" text-anchor="middle" font-family="Archivo" font-size="12" fill="${on?'#e5007e':'currentColor'}">${t.split(' ').slice(2).join(' ')}</text>`:''}`});
    nodes.forEach(n=>{const cx=n.c.map(c=>typeof c==='number'?{x:X(c),y:52,leaf:c}:{x:nodes[+c.slice(1)].x,y:nodes[+c.slice(1)].y,node:nodes[+c.slice(1)]});
      const inClade=c=>c.leaf!==undefined?hi.includes(c.leaf):traits[c.node.k][1].every(v=>hi.includes(v));
      cx.forEach(c=>{const on=sel>=0&&inClade(c);s+=`<path d="M${c.x} ${c.y} V${n.y} H${n.x}" fill="none" stroke="${on?'#e5007e':'currentColor'}" stroke-width="${on?3:1.5}"/>`});
      const t=traits[n.k],on=sel===n.k;const rt=n.x>520;s+=`<line x1="${n.x-8}" y1="${n.y+12}" x2="${n.x+8}" y2="${n.y+2}" stroke="#e5007e" stroke-width="3"/><text x="${rt?n.x-12:n.x+12}" y="${n.y+18}" text-anchor="${rt?'end':'start'}" font-family="Archivo" font-size="11" font-weight="${on?800:400}" fill="currentColor">${t[0]}</text>`});
    s+=`<text x="${nodes[5].x}" y="342" text-anchor="middle" font-family="Archivo" font-size="11" fill="currentColor">common ancestor</text>`;
    svg.innerHTML=s;svg.style.color='var(--ink)';
    el.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('c',+b.dataset.t===sel));
    el.querySelector('#cn').textContent=sel<0?'':`${traits[sel][0]}: ${traits[sel][1].map(i=>taxa[i]).join(', ')}${traits[sel][2]?' → clade '+traits[sel][2]:''}${sel===0?' (sharks are the outgroup)':''}`};
  el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{sel=sel===+b.dataset.t?-1:+b.dataset.t;draw()});draw();
},

halftone(el){const H=this.halftone2;el.innerHTML='<p class="note">Loading the press...</p>';import('./fx.js').then(m=>m.halftone(el)).catch(e=>{console.error(e);H(el)})},
dof(el){el.innerHTML='<p class="note">Loading the camera...</p>';import('./fx.js').then(m=>m.dof(el)).catch(e=>{el.innerHTML='<p class="note">The camera lab could not load in this browser.</p>';console.error(e)})},
glyph(el){el.innerHTML='<p class="note">Loading the fonts...</p>';import('./glyph.js').then(m=>m.mount(el)).catch(e=>{el.innerHTML='<p class="note">The type lab could not load.</p>';console.error(e)})},
halftone2(el){
  el.innerHTML=`<h3>Halftone lab</h3><div class="ctl"><label>Screen <select id="hm"><option value="k">Black only (K 45°)</option><option value="cmyk">CMYK process (K45 M75 Y90 C105)</option><option value="moire">Two screens, close angles (moiré)</option><option value="same">CMYK all at 45° (mud)</option></select></label>
  <label>Line screen (coarse to fine) <input type="range" id="hl" min="5" max="18" value="10"></label><label>Second screen offset (moiré mode) <input type="range" id="ho" min="0" max="20" value="6"></label></div>
  <canvas width="640" height="320" style="width:100%;border-radius:10px;border:1px solid var(--line);background:#fff"></canvas><p class="note" id="hn"></p>`;
  const cv=el.querySelector('canvas'),x=cv.getContext('2d');
  const src=(px,py)=>{const dx=(px-200)/120,dy=(py-160)/120,r=dx*dx+dy*dy;let g=px/640;if(r<1){const lz=Math.sqrt(1-r);g=1-clamp(.15+.85*(-.55*dx-.55*dy+.6*lz),0,1)*.95}else g=.08+.45*(px/640);
    const hue=px/640;return{k:clamp(g,0,1),c:clamp(1-Math.abs(hue-.2)*2.2,0,1)*.9,m:clamp(1-Math.abs(hue-.55)*2.2,0,1)*.9,y:clamp(1-Math.abs(hue-.9)*2.2,0,1)*.9}};
  const screen=(ang,ch,col,cell)=>{const a=ang*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),R=900;x.fillStyle=col;
    for(let u=-R;u<R;u+=cell)for(let v=-R;v<R;v+=cell){const px=320+u*ca-v*sa,py=160+u*sa+v*ca;if(px<-cell||py<-cell||px>640+cell||py>320+cell)continue;
      const d=src(clamp(px,0,639),clamp(py,0,319))[ch];if(d<.02)continue;x.beginPath();x.arc(px,py,Math.sqrt(d)*cell*.62,0,7);x.fill()}};
  const draw=()=>{const m=el.querySelector('#hm').value,cell=+el.querySelector('#hl').value*1.4,off=+el.querySelector('#ho').value;
    x.globalCompositeOperation='source-over';x.fillStyle='#fff';x.fillRect(0,0,640,320);x.globalCompositeOperation='multiply';
    const n=el.querySelector('#hn');
    if(m==='k'){screen(45,'k','#111',cell);n.textContent='Each dot sits in an equal grid cell; its size follows the grey value. Finer screen (more lpi) needs more file ppi: 2 x lpi.'}
    else if(m==='cmyk'){screen(105,'c','#00aeef',cell);screen(75,'m','#ec008c',cell);screen(90,'y','#fff200',cell);screen(45,'k','#111',cell*1.0);n.textContent='Four screens at K 45°, M 75°, Y 90°, C 105°. Look closely for the small rosettes.'}
    else if(m==='moire'){screen(45,'k','#111',cell);screen(45+off,'k','#111',cell);n.textContent=off?'Two screens a few degrees apart interfere: that wavy pattern is moiré.':'Offset 0: the screens sit exactly on top of each other.'}
    else{['c','m','y','k'].forEach((ch,i)=>screen(45,ch,['#00aeef','#ec008c','#fff200','#111'][i],cell));n.textContent='All four at 45°: dots pile on top of each other and the colour turns to mud.'}};
  el.querySelectorAll('select,input').forEach(i=>i.oninput=draw);draw();
},

bits(el){
  el.innerHTML=`<h3>Bit depth explorer</h3><div class="ctl"><label>Bits per pixel <input type="range" id="bn" min="1" max="8" value="1"></label><label>Values <span class="out" id="bo"></span></label></div>
  <div class="row"><button class="btn" id="b24">Show 24-bit colour</button></div><div id="br" style="display:flex;height:56px;border-radius:8px;overflow:hidden;margin-top:10px;border:1px solid var(--line)"></div><p class="note" id="bnote"></p>`;
  const q=s=>el.querySelector(s);
  const up=()=>{const n=+q('#bn').value,v=2**n;q('#bo').textContent=`2^${n} = ${v}`;
    q('#br').innerHTML=Array.from({length:v},(_,i)=>`<i style="flex:1;background:rgb(${Math.round(i/(v-1)*255)},${Math.round(i/(v-1)*255)},${Math.round(i/(v-1)*255)})"></i>`).join('');
    q('#bnote').textContent=n===1?'1 bit: black or white.':n===8?'8 bits = 1 byte = 256 shades of grey (or 256 characters: a complete font).':`${n} bits: ${v} shades of grey.`};
  q('#bn').oninput=up;
  q('#b24').onclick=()=>{q('#bo').textContent='2^24 = 16,777,216';q('#br').innerHTML='<i style="flex:1;background:linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)"></i>';q('#bnote').textContent='24 bits = 8 bits each for R, G, B: about 16.7 million colours. (The slide prints 16,777,222; the exact value is 16,777,216.)'};
  up();
},

vector(el){
  el.innerHTML=`<h3>Vector vs pixel zoom</h3><div class="ctl"><label>Zoom <input type="range" id="vz" min="1" max="10" value="1"></label><label>Scale <span class="out" id="vo"></span></label></div>
  <div class="ctl"><div><div style="height:220px;overflow:hidden;border-radius:10px;border:1px solid var(--line);background:#fff;position:relative"><svg id="vs" viewBox="0 0 40 40" style="position:absolute;left:50%;top:50%;width:200px;height:200px;transform-origin:0 0"><circle cx="20" cy="20" r="14" fill="#e5007e"/><path d="M8 30 C 14 8, 26 8, 32 30" stroke="#111" stroke-width="1.5" fill="none"/></svg></div><p class="note">Vector: paths are recalculated at any size. No resolution.</p></div>
  <div><div style="height:220px;overflow:hidden;border-radius:10px;border:1px solid var(--line);background:#fff;position:relative"><canvas id="vc" width="40" height="40" style="position:absolute;left:50%;top:50%;width:200px;height:200px;image-rendering:pixelated;transform-origin:0 0"></canvas></div><p class="note">Pixels: a fixed grid. Enlarging shows the pixels (pixellation).</p></div></div>`;
  const c=el.querySelector('#vc').getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,40,40);c.fillStyle='#e5007e';c.beginPath();c.arc(20,20,14,0,7);c.fill();c.strokeStyle='#111';c.lineWidth=1.5;c.beginPath();c.moveTo(8,30);c.bezierCurveTo(14,8,26,8,32,30);c.stroke();
  const up=()=>{const z=+el.querySelector('#vz').value;const t=`scale(${z}) translate(-100px,-100px)`;el.querySelector('#vs').style.transform=t;el.querySelector('#vc').style.transform=t;el.querySelector('#vo').textContent=z+'x'};
  el.querySelector('#vz').oninput=up;up();
},

bezier(el){
  el.innerHTML=`<h3>Bézier curve: drag the points</h3><div class="svgbox"><svg viewBox="0 0 640 300" role="img" aria-label="Editable Bezier curve with two anchor points and two control points"></svg></div><p class="note" id="bzn">Two anchor points (squares) and two control points (circles). The handles sit tangent to the curve. Keep each segment to about a quarter circle (90°) or less.</p>`;
  const svg=el.querySelector('svg');const P=[{x:90,y:230},{x:180,y:70},{x:470,y:70},{x:560,y:230}];
  const draw=()=>{const [a,b,c,d]=P;const lab=(p,t,dy)=>`<text x="${p.x}" y="${p.y+dy}" text-anchor="middle" font-family="Archivo" font-size="13" fill="currentColor">${t}</text>`;
    svg.innerHTML=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#00a0e3" stroke-width="1.5"/><line x1="${d.x}" y1="${d.y}" x2="${c.x}" y2="${c.y}" stroke="#00a0e3" stroke-width="1.5"/>
    <path d="M${a.x} ${a.y} C ${b.x} ${b.y}, ${c.x} ${c.y}, ${d.x} ${d.y}" fill="none" stroke="#e5007e" stroke-width="4"/>
    ${[0,3].map(i=>`<rect class="h" data-i="${i}" x="${P[i].x-9}" y="${P[i].y-9}" width="18" height="18" fill="#ffd200" stroke="#111" stroke-width="2"/>`).join('')}
    ${[1,2].map(i=>`<circle class="h" data-i="${i}" cx="${P[i].x}" cy="${P[i].y}" r="9" fill="#00a0e3" stroke="#111" stroke-width="2"/>`).join('')}
    ${lab(a,'anchor point',30)}${lab(d,'anchor point',30)}${lab(b,'control point',-16)}${lab(c,'control point',-16)}${lab({x:(a.x+d.x)/2+(b.x+c.x-a.x-d.x)*.375,y:(a.y+d.y)/2+(b.y+c.y-a.y-d.y)*.375},'line segment',28)}`;
    svg.style.color='var(--ink)';
    drag(svg,[...svg.querySelectorAll('.h')].map(h=>({el:h,set:(x,y)=>{P[+h.dataset.i]={x:clamp(x,10,630),y:clamp(y,10,290)}}})),draw)};
  draw();
},

scale(el){
  const O=[['Atoms',1e-10],['Small molecules',1e-9],['Proteins',5e-9],['Ribosomes',2.5e-8],['Viruses',1e-7],['Smallest bacteria',3e-7],['Mitochondria',1e-6],['Most bacteria',2e-6],['Nucleus',5e-6],['Most plant and animal cells',3e-5],['Fish egg',1e-3],['Bird egg',5e-2],['Human height',1.7]];
  const R=[['Electron microscope',1e-10,1e-4,'#00a0e3'],['Light microscope',2e-7,1e-3,'#16a34a'],['Unaided human eye',1e-4,10,'#e5007e']];
  const lo=-10,hi=0.5,X=v=>20+(Math.log10(v)-lo)/(hi-lo)*600;
  el.innerHTML=`<h3>What can each instrument see?</h3><div class="ctl"><label>Object <select id="so">${O.map((o,i)=>`<option value="${i}" ${i===6?'selected':''}>${o[0]}</option>`).join('')}</select></label></div>
  <div class="svgbox"><svg viewBox="0 0 640 170" role="img" aria-label="Logarithmic size scale with instrument ranges"></svg></div><p class="out mini" id="sr"></p>`;
  const svg=el.querySelector('svg'),fmt=v=>v>=1?+v.toPrecision(2)+' m':v>=1e-2?+(v*1e2).toPrecision(2)+' cm':v>=1e-3?+(v*1e3).toPrecision(2)+' mm':v>=1e-6?+(v*1e6).toPrecision(2)+' µm':+(v*1e9).toPrecision(2)+' nm';
  const draw=()=>{const o=O[+el.querySelector('#so').value];let s='';
    [1e-10,1e-9,1e-8,1e-7,1e-6,1e-5,1e-4,1e-3,1e-2,1e-1,1].forEach(v=>s+=`<line x1="${X(v)}" y1="20" x2="${X(v)}" y2="130" stroke="currentColor" stroke-opacity=".15"/><text x="${X(v)}" y="150" text-anchor="middle" font-family="Archivo" font-size="10" fill="currentColor">${fmt(v)}</text>`);
    R.forEach((r,i)=>s+=`<rect x="${X(r[1])}" y="${30+i*30}" width="${Math.min(X(r[2]),630)-X(r[1])}" height="20" rx="10" fill="${r[3]}" opacity=".85"/><text x="${X(r[1])+8}" y="${44+i*30}" font-family="Archivo" font-size="11" font-weight="700" fill="#fff">${r[0]}</text>`);
    s+=`<line x1="${X(o[1])}" y1="18" x2="${X(o[1])}" y2="132" stroke="#ffd200" stroke-width="4"/><circle cx="${X(o[1])}" cy="18" r="6" fill="#ffd200" stroke="#111"/>`;
    svg.innerHTML=s;svg.style.color='var(--ink)';
    const can=R.filter(r=>o[1]>=r[1]&&o[1]<=r[2]).map(r=>r[0]);el.querySelector('#sr').textContent=`${o[0]} (~${fmt(o[1])}): ${can.length?can.join(', '):'none of these'}`};
  el.querySelector('#so').onchange=draw;draw();
}
};
}
