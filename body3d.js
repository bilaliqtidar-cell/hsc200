import * as THREE from './vendor/three.module.min.js';

const FLESH='#a8443d';
const HUMAN_COL={skin:'#d6a387',brain:'#e6a2ae',heart:'#a3172b',lungs:'#e39a9e',liver:'#7a2b1c',stomach:'#d48b74',intestines:'#e2a487',kidneys:'#8a2a2a',bladder:'#e2c25a',pancreas:'#e8c08a',skeleton:'#eee5d0',eyes:'#f2f2f2'};
const NAMES={skin:'Skin',brain:'Brain',heart:'Heart',lungs:'Lungs',liver:'Liver',stomach:'Stomach',intestines:'Small and large intestine',kidneys:'Kidneys',bladder:'Urinary bladder',pancreas:'Pancreas',skeleton:'Bone (skeleton)',eyes:'Eyeballs'};
const LAYER={skin:'skin',skeleton:'skeleton',eyes:'organs',brain:'organs',heart:'organs',lungs:'organs',liver:'organs',stomach:'organs',intestines:'organs',kidneys:'organs',bladder:'organs',pancreas:'organs'};
const cache={};
export async function loadPack(name){
  if(cache[name]) return cache[name];
  const mod=await import(`./vendor/${name}.mesh.js`);const man=mod.man,bin=atob(mod.b64),u8=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const buf=u8.buffer;
  const out={};
  for(const [k,m] of Object.entries(man)){
    const q=new Int16Array(buf,m.p,m.n*3),pos=new Float32Array(m.n*3);
    for(let i=0;i<m.n*3;i++){const a=i%3;pos[i]=m.min[a]+(q[i]+32768)/65535*(m.max[a]-m.min[a])}
    const idx=m.w===2?new Uint16Array(buf,m.i,m.c):new Uint32Array(buf,m.i,m.c);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(idx.slice(),1));
    if(m.col!==undefined){const c=new Uint8Array(buf,m.col,m.n*3),f=new Float32Array(m.n*3);for(let i=0;i<f.length;i++)f[i]=Math.pow(c[i]/255,2.2);g.setAttribute('color',new THREE.BufferAttribute(f,3))}
    g.computeVertexNormals();g.computeBoundingSphere();out[k]=g;
  }
  return cache[name]=out;
}
function buildFrom(geos,inst,colors){
  const mk=(o)=>{const m=new THREE.MeshStandardMaterial(Object.assign({roughness:.6,metalness:0,clippingPlanes:inst.planes},o));inst.mats.push(m);return m};
  for(const [k,g] of Object.entries(geos)){
    if(k==='skin'){
      const a=new THREE.Mesh(g,mk(colors?{color:colors.skin,roughness:.5,side:THREE.FrontSide}:{vertexColors:true,roughness:.75,side:THREE.FrontSide}));a.userData.skin=1;a.userData.organ='Skin';
      const b=new THREE.Mesh(g,mk({color:FLESH,side:THREE.BackSide,roughness:.85,emissive:'#3a0d0b',emissiveIntensity:.35}));b.userData.cap=1;
      inst.root.add(a,b);inst.skinParts.push(a);inst.caps.push(b);
    }else{
      const m=new THREE.Mesh(g,mk({color:colors[k],side:THREE.DoubleSide,roughness:k==='skeleton'?.7:.45}));m.userData.organ=NAMES[k];m.userData.layer=LAYER[k];inst.root.add(m);inst.organs.push(m);
    }
  }
}

/* ---------- species config ---------- */
const SP={
  human:{name:'Human',pack:'human',colors:HUMAN_COL,center:[0,.86,0],dist:3.4,
    axes:{'+z':['Anterior','the front (ventral side)'],'-z':['Posterior','the back (dorsal side)'],'+x':['Left lateral','the body\'s left side'],'-x':['Right lateral','the body\'s right side'],'+y':['Superior','the top of the head'],'-y':['Inferior','the soles of the feet']},
    presets:[['Anterior',[0,0,1]],['Posterior',[0,0,-1]],['Left lateral',[1,0,0]],['Right lateral',[-1,0,0]],['Superior',[0,1,.001]],['Inferior',[0,-1,.001]]],
    planes:{sagittal:{axis:'x',min:-.3,max:.3,v:.09,halves:['left','right'],col:'#3d7fb8'},midsagittal:{axis:'x',fixed:0,halves:['equal left','equal right'],col:'#3d7fb8'},
      coronal:{axis:'z',min:-.14,max:.14,v:0,halves:['anterior (ventral)','posterior (dorsal)'],col:'#3fae6a'},transverse:{axis:'y',min:.05,max:1.72,v:1.27,halves:['superior','inferior'],col:'#d0504a'}},
    labels:[['Superior',[0,1.82,0]],['Inferior',[0,-.06,.05]],['Anterior (ventral)',[0,1.05,.3]],['Posterior (dorsal)',[0,1.05,-.3]],['Lateral',[.46,1.05,0]],['Lateral',[-.46,1.05,0]],['Medial',[.06,.5,.1]],['Proximal',[.2,1.3,.05]],['Distal',[.3,.78,.05]]]},
  dog:{name:'Quadruped (fox)',pack:'fox',colors:null,center:[0,.22,-.06],dist:1.5,
    axes:{'+z':['Cranial','the head end (rostral at the nose)'],'-z':['Caudal','the tail end'],'+x':['Left lateral','the animal\'s left side'],'-x':['Right lateral','the animal\'s right side'],'+y':['Dorsal','the back'],'-y':['Ventral','the belly']},
    presets:[['Left lateral',[1,0,0]],['Right lateral',[-1,0,0]],['Cranial',[0,0,1]],['Caudal',[0,0,-1]],['Dorsal',[0,1,.001]],['Ventral',[0,-1,.001]]],
    planes:{sagittal:{axis:'x',min:-.065,max:.065,v:.025,halves:['left','right'],col:'#3d7fb8'},midsagittal:{axis:'x',fixed:0,halves:['equal left','equal right'],col:'#3d7fb8'},
      coronal:{axis:'y',min:.02,max:.43,v:.26,halves:['dorsal (back)','ventral (belly)'],col:'#3fae6a',alias:'Coronal (called the dorsal plane in animals)'},transverse:{axis:'z',min:-.5,max:.39,v:.05,halves:['cranial (head end)','caudal (tail end)'],col:'#d0504a'}},
    labels:[['Dorsal',[0,.42,-.08]],['Ventral',[0,.06,-.06]],['Cranial',[0,.46,.3]],['Rostral',[0,.36,.46]],['Caudal',[0,.24,-.6]],['Lateral',[.16,.26,-.05]],['Proximal',[.09,.25,.16]],['Distal',[.09,.03,.17]]]}
};

export function mount(el){
  el.innerHTML=`<h3>3D anatomy lab: orientation and planes of section</h3>
  <div class="row" style="margin-bottom:8px"><button class="btn c" data-sp="human">Human</button><button class="btn" data-sp="dog">Quadruped (fox)</button>
  <label class="row mini" style="margin-left:auto"><input type="checkbox" data-o="labels" checked> Direction labels</label><label class="row mini"><input type="checkbox" data-o="skin" checked> Skin</label><label class="row mini"><input type="checkbox" data-o="xray"> X-ray skin</label><label class="row mini"><input type="checkbox" data-o="skel" checked> Skeleton</label><label class="row mini"><input type="checkbox" data-o="org" checked> Organs</label><span data-hx style="display:contents"><label class="row mini"><input type="checkbox" data-x="muscles"> Muscles</label><label class="row mini"><input type="checkbox" data-x="arteries"> Arteries</label><label class="row mini"><input type="checkbox" data-x="veins"> Veins</label><label class="row mini"><input type="checkbox" data-x="nerves"> Cranial nerves</label></span><label class="row mini"><input type="checkbox" data-o="spin"> Auto-rotate</label></div>
  <div class="b3" style="position:relative;height:min(68vh,560px);border-radius:12px;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#2a2c31,#0c0c0e);touch-action:none">
    <canvas style="display:block;width:100%;height:100%;cursor:grab"></canvas>
    <div data-labels style="position:absolute;inset:0;pointer-events:none"></div>
    <div style="position:absolute;left:12px;top:12px;background:rgba(10,10,12,.78);color:#fff;border-radius:10px;padding:10px 14px;max-width:min(320px,70%);pointer-events:none">
      <div style="font:600 11px Archivo,sans-serif;opacity:.7">YOU ARE LOOKING AT A</div><div data-view style="font:800 22px/1.15 Archivo,sans-serif;color:#ffd200"></div><div data-viewsub style="font:13px/1.4 Archivo,sans-serif;opacity:.85;margin-top:3px"></div></div>
    <div data-pick style="position:absolute;right:12px;bottom:12px;background:rgba(10,10,12,.78);color:#fff;border-radius:8px;padding:6px 10px;font:600 13px Archivo,sans-serif;display:none"></div>
    <div data-err style="position:absolute;inset:0;display:none;place-items:center;color:#fff;font:15px Archivo,sans-serif;text-align:center;padding:20px"></div>
  </div>
  <p class="note" style="margin-top:6px">Drag to rotate · scroll or pinch to zoom · tap a structure to name it. The model's own body sets the directions, not the screen.</p><p class="note" data-credit></p>
  <div class="row" data-presets></div>
  <div class="tool" style="background:var(--paper);border:1px solid var(--line);margin-top:12px">
    <h3>Slicer</h3>
    <div class="row">${['off','sagittal','midsagittal','coronal','transverse'].map(k=>`<button class="btn ${k==='off'?'c':''}" data-pl="${k}">${k==='off'?'No cut':k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div>
    <div class="ctl" data-slctl style="display:none"><label data-poswrap>Cut position <input type="range" data-pos min="0" max="1000" value="500"></label>
      <label>Show <select data-show><option value="a">One half (see the cut face)</option><option value="b">The other half</option><option value="both">Both halves, pulled apart</option></select></label>
      <label>Pull apart <input type="range" data-gap min="0" max="100" value="35"></label><label class="row mini" style="flex-direction:row;align-items:center"><input type="checkbox" data-plate checked> Show plane</label></div>
    <p class="out mini" data-plnote style="margin:6px 0 0">Choose a plane to cut the body.</p>
  </div>`;
  const q=s=>el.querySelector(s), canvas=q('canvas'), box=q('.b3');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true})}catch(e){const er=q('[data-err]');er.style.display='grid';er.textContent='3D needs WebGL, which this browser has turned off. Try Chrome or Safari with hardware acceleration on.';return}
  renderer.localClippingEnabled=true; renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(35,1,.01,50);
  scene.add(new THREE.HemisphereLight('#f3f1ec','#2b2420',.75));
  const key=new THREE.DirectionalLight('#fff',1.6); scene.add(key); // positioned relative to camera: upper left, 45°
  const rim=new THREE.DirectionalLight('#9fc3ff',.45); scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1.2,64),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.35}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;scene.add(floor);
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));plate.visible=false;scene.add(plate);
  const plateEdge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1,1)),new THREE.LineBasicMaterial({color:'#fff',transparent:true,opacity:.6}));plate.add(plateEdge);

  const st={x:{},skin:true,skel:true,org:true,sp:'human',theta:0,phi:Math.PI/2-.08,dist:3.3,target:new THREE.Vector3(),plane:'off',pos:.5,show:'a',gap:.35,labels:true,xray:false,spin:false,plateOn:true};
  let A=null,B=null;
  function makeInst(geos){const inst={root:new THREE.Group(),planes:[],mats:[],skinParts:[],caps:[],organs:[]};buildFrom(geos,inst,SP[st.sp].colors);scene.add(inst.root);return inst}
  function dispose(inst){if(!inst)return;scene.remove(inst.root);inst.mats.forEach(m=>m.dispose())}
  const loading=q('[data-err]');
  let want='human';
  async function setSpecies(sp){want=sp;const c=SP[sp];
    el.querySelectorAll('[data-sp]').forEach(b=>b.classList.toggle('c',b.dataset.sp===sp));
    loading.style.display='grid';loading.textContent='Loading the model...';
    let geos;try{geos=await loadPack(c.pack)}catch(e){loading.textContent='The model could not load. Check your connection and reload.';return}
    if(want!==sp)return; loading.style.display='none'; st.sp=sp;
    dispose(A);dispose(B);A=makeInst(geos);B=makeInst(geos);st.target.set(...c.center);st.dist=c.dist;
    st.theta=sp==='human'?0:Math.PI/2;st.phi=Math.PI/2-.12;
    q('[data-presets]').innerHTML=c.presets.map(([n,v],i)=>`<button class="btn mini" data-pv="${i}">${n} view</button>`).join('');
    el.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>{const v=c.presets[+b.dataset.pv][1];st.theta=Math.atan2(v[0],v[2]);st.phi=Math.acos(Math.max(-1,Math.min(1,v[1])))});
    q('[data-credit]').innerHTML=sp==='human'?'Human model: <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html">BodyParts3D</a>, © The Database Center for Life Science, licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC Attribution 4.0 International</a> (real adult male anatomy from MRI; reduced in polygon count for the web). Muscles, arteries, veins and cranial nerves come from the BodyParts3D is-a set; it has no peripheral nerves or spinal cord.'
      :'Quadruped model: <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox">Fox</a> by PixelMannen (CC0), rigging by tomkranis (CC BY 4.0), glTF by AsoboStudio and scurest (CC BY 4.0); smoothed for display. A fox is a canid (dog family). This model is the body surface only, so cuts show solid tissue, not organs.';
    q('[data-hx]').style.display=sp==='human'?'contents':'none'; if(sp==='human')extras(); buildLabels(); applyXray(); applyLayers(); setPlane('off');}
  function applyLayers(){[A,B].forEach(I=>{if(!I)return;I.organs.forEach(m=>{const L=m.userData.layer;m.visible=L==='skeleton'?st.skel:L==='organs'?st.org:!!st.x[L]})})}
  const XCOL={muscles:['#a8372f','Skeletal muscle',.55],arteries:['#d8262b','Artery',.35],veins:['#2f55b8','Vein',.35],nerves:['#f2d14b','Cranial nerve',.4]};
  let X=null;
  function addExtra(I){if(!I||I.extra||!X)return;I.extra=1;for(const [k,g] of Object.entries(X)){const mt=new THREE.MeshStandardMaterial({color:XCOL[k][0],roughness:XCOL[k][2],side:THREE.DoubleSide,clippingPlanes:I.planes});I.mats.push(mt);const m=new THREE.Mesh(g,mt);m.userData.organ=XCOL[k][1];m.userData.layer=k;I.root.add(m);I.organs.push(m)}}
  async function extras(){if(st.sp!=='human')return;const need=Object.values(st.x).some(Boolean);if(!need)return applyLayers();
    if(!X){loading.style.display='grid';loading.textContent='Loading muscles, vessels and nerves (1.6 MB)...';try{X=await loadPack('human2')}catch(e){loading.textContent='Extra layers could not load.';return}loading.style.display='none'}
    if(st.sp!=='human')return;addExtra(A);addExtra(B);applyLayers()}
  function applyXray(){[A,B].forEach(I=>{if(!I)return;I.skinParts.forEach(m=>{m.material.transparent=st.xray;m.material.opacity=st.xray?.16:1;m.material.depthWrite=!st.xray});I.skinParts.forEach(m=>m.visible=st.skin);I.caps.forEach(m=>m.visible=!st.xray&&st.skin)})}
  // ---- slicer
  const axisVec={x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1)};
  function setPlane(k){st.plane=k;el.querySelectorAll('[data-pl]').forEach(b=>b.classList.toggle('c',b.dataset.pl===k));
    const d=SP[st.sp].planes[k];q('[data-slctl]').style.display=k==='off'?'none':'grid';
    if(d){q('[data-poswrap]').style.display=d.fixed!==undefined?'none':'flex';const v=d.fixed!==undefined?d.fixed:d.v;q('[data-pos]').value=Math.round((v-d.min)/(d.max-d.min)*1000)||500;}
    updatePlane();}
  function cutValue(d){return d.fixed!==undefined?d.fixed:d.min+(+q('[data-pos]').value/1000)*(d.max-d.min)}
  function updatePlane(){
    if(!A)return; const d=SP[st.sp].planes[st.plane];
    [A,B].forEach(I=>{I.planes.length=0;I.root.position.set(0,0,0)});
    if(!d){B.root.visible=false;A.root.visible=true;plate.visible=false;q('[data-plnote]').textContent='Choose a plane to cut the body.';return}
    const n=axisVec[d.axis],v=cutValue(d),gap=st.show==='both'?st.gap*(st.sp==='human'?.7:.9):0;
    A.planes.push(new THREE.Plane(n.clone().negate(),v)); // keeps axis < v
    B.planes.push(new THREE.Plane(n.clone(),-v));        // keeps axis > v
    A.root.visible=st.show!=='b';B.root.visible=st.show!=='a';
    A.root.position.copy(n).multiplyScalar(-gap/2);B.root.position.copy(n).multiplyScalar(gap/2);
    plate.visible=st.plateOn&&st.show!=='both';plate.material.color.set(d.col);
    const c=SP[st.sp].center,size=st.sp==='human'?[.9,2]:[1.2,.9];
    plate.rotation.set(0,0,0);plate.position.set(...c);
    if(d.axis==='x'){plate.rotation.y=Math.PI/2;plate.scale.set(st.sp==='human'?.6:1.1,st.sp==='human'?1.95:.6,1);plate.position.x=v}
    if(d.axis==='y'){plate.rotation.x=-Math.PI/2;plate.scale.set(st.sp==='human'?.9:.3,st.sp==='human'?.5:1.1,1);plate.position.y=v}
    if(d.axis==='z'){plate.scale.set(st.sp==='human'?.9:.3,st.sp==='human'?1.95:.6,1);plate.position.z=v}
    [A,B].forEach(I=>I.mats.forEach(m=>m.needsUpdate=true));
    const nm=d.alias||st.plane[0].toUpperCase()+st.plane.slice(1);
    const showing=st.show==='both'?'both halves':`${st.show==='a'?d.halves[1]:d.halves[0]} part`;
    q('[data-plnote]').textContent=`${nm} plane: divides the body into ${d.halves[0]} and ${d.halves[1]} parts. Showing the ${showing}.${st.plane==='sagittal'?' Slide it to the midline and it becomes midsagittal.':''}`;
  }
  el.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>setPlane(b.dataset.pl));
  q('[data-pos]').oninput=updatePlane; q('[data-show]').onchange=()=>{st.show=q('[data-show]').value;updatePlane()};
  q('[data-gap]').oninput=()=>{st.gap=+q('[data-gap]').value/100;updatePlane()}; q('[data-plate]').onchange=()=>{st.plateOn=q('[data-plate]').checked;updatePlane()};
  el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>setSpecies(b.dataset.sp));
  el.querySelectorAll('[data-x]').forEach(c=>c.onchange=()=>{st.x[c.dataset.x]=c.checked;extras()});
  el.querySelectorAll('[data-o]').forEach(c=>c.onchange=()=>{st[c.dataset.o]=c.checked;if(c.dataset.o==='xray'||c.dataset.o==='skin')applyXray();if(c.dataset.o==='skel'||c.dataset.o==='org')applyLayers()});
  // ---- labels
  let labelEls=[];
  function buildLabels(){const lw=q('[data-labels]');lw.innerHTML=SP[st.sp].labels.map(([t])=>`<span style="position:absolute;transform:translate(-50%,-50%);font:700 12px Archivo,sans-serif;color:#111;background:#ffd200;border-radius:5px;padding:2px 6px;white-space:nowrap">${t}</span>`).join('');labelEls=[...lw.children]}
  // ---- controls
  const ptrs=new Map();let pinch0=0,dist0=0,downAt=null;
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});downAt={x:e.clientX,y:e.clientY,t:Date.now()};canvas.style.cursor='grabbing';
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);dist0=st.dist}});
  canvas.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const p=ptrs.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(ptrs.size===1){st.theta-=dx*.008;st.phi=Math.max(.03,Math.min(Math.PI-.03,st.phi-dy*.008))}
    else if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0)st.dist=Math.max(.6,Math.min(5,dist0*pinch0/d))}});
  const up=e=>{ptrs.delete(e.pointerId);canvas.style.cursor='grab';if(ptrs.size<2)pinch0=0;
    if(downAt&&Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y)<5&&Date.now()-downAt.t<400)pick(e);downAt=null};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();st.dist=Math.max(.6,Math.min(5,st.dist*(1+Math.sign(e.deltaY)*.08)))},{passive:false});
  // ---- picking
  const ray=new THREE.Raycaster();
  function pick(e){const r=canvas.getBoundingClientRect();const m=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(m,cam);
    const objs=[];[A,B].forEach(I=>{if(I.root.visible)I.root.traverse(o=>{if(o.isMesh)objs.push(o)})});
    const hits=ray.intersectObjects(objs.filter(o=>o.visible),false).filter(h=>{const I=[A,B].find(I=>{let p=h.object;while(p){if(p===I.root)return true;p=p.parent}return false});return !I.planes.length||I.planes[0].distanceToPoint(h.point.clone().sub(I.root.position))>=-1e-4});
    const h=hits.find(h=>!(st.xray&&h.object.userData.skin));
    const tag=q('[data-pick]');if(!h){tag.style.display='none';return}
    tag.textContent=h.object.userData.cap?'Cut surface (inside the body)':h.object.userData.organ;tag.style.display='block';}
  // ---- view naming
  function viewName(dir){const ax=SP[st.sp].axes;const comps=[['x',dir.x],['y',dir.y],['z',dir.z]].map(([k,v])=>({k:(v>=0?'+':'-')+k,a:Math.abs(v)})).sort((a,b)=>b.a-a.a);
    const p=ax[comps[0].k],s=ax[comps[1].k];
    if(comps[1].a>.42*comps[0].a/.9&&comps[1].a>.38){return [`${p[0]} + ${s[0].toLowerCase()} (oblique)`,`Mostly ${p[1]}, angled toward ${s[1]}.`]}
    return [`${p[0]} view`,`You are looking at ${p[1]}.`]}
  // ---- loop
  const tmp=new THREE.Vector3();let last=performance.now(),lastView='';
  function frame(now){
    if(!el.isConnected){renderer.dispose();dispose(A);dispose(B);return}
    if(!A){requestAnimationFrame(frame);return}
    const dt=Math.min(.05,(now-last)/1000);last=now;if(st.spin&&!ptrs.size)st.theta+=dt*.5;
    const w=box.clientWidth,h=box.clientHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    const dir=new THREE.Vector3(Math.sin(st.phi)*Math.sin(st.theta),Math.cos(st.phi),Math.sin(st.phi)*Math.cos(st.theta));
    cam.position.copy(st.target).addScaledVector(dir,st.dist);cam.lookAt(st.target);
    // key light: upper left of the viewer, 45° up
    const right=new THREE.Vector3().crossVectors(cam.getWorldDirection(tmp),cam.up).normalize();
    key.position.copy(cam.position).addScaledVector(right,-2).add(new THREE.Vector3(0,2,0));key.target.position.copy(st.target);key.target.updateMatrixWorld();
    rim.position.copy(st.target).addScaledVector(dir,-3).add(new THREE.Vector3(0,1,0));
    const [vn,vs]=viewName(dir);if(vn!==lastView){q('[data-view]').textContent=vn;q('[data-viewsub]').textContent=vs;lastView=vn}
    renderer.render(scene,cam);
    const C=new THREE.Vector3(...SP[st.sp].center);
    labelEls.forEach((l,i)=>{if(!st.labels){l.style.display='none';return}const a=new THREE.Vector3(...SP[st.sp].labels[i][1]);
      if(a.clone().sub(C).normalize().dot(dir)<-.35){l.style.display='none';return}
      const p=tmp.copy(a).project(cam);
      if(p.z>1||Math.abs(p.x)>1.05||Math.abs(p.y)>1.05){l.style.display='none';return}l.style.display='block';l.style.left=((p.x+1)/2*w)+'px';l.style.top=((1-p.y)/2*h)+'px'});
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);setSpecies('human');
}
