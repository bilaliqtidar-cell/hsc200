import * as THREE from './vendor/three.module.min.js';
import { CMYKHalftoneShader } from './vendor/jsm/CMYKHalftoneShader.js';
import { EffectComposer } from './vendor/jsm/EffectComposer.js';
import { RenderPass } from './vendor/jsm/RenderPass.js';
import { BokehPass } from './vendor/jsm/BokehPass.js';
import { OutputPass } from './vendor/jsm/OutputPass.js';
import { person, CREDIT } from './chars.js';

const D2R = Math.PI / 180;
const $ = (el, s) => el.querySelector(s);
const watch = (el, fn) => { const ro = new ResizeObserver(fn); ro.observe(el); return ro; };
const alive = el => document.body.contains(el);

/* ================= L9: CMYK process press ================= */
export function halftone(el) {
  el.innerHTML = `<h3>Process printing press (real CMYK halftone on slide photos)</h3>
  <div class="ctl">
    <label>Image <select id="pi"><option value="img/p_141_0.jpg">Medical illustration (liver, Jean A. Miller)</option><option value="img/p_342_1.jpg">Macro photo (fly)</option><option value="img/p_178_0.jpg">Prism spectrum</option><option value="img/p_140_2.jpg">Aerial perspective</option><option value="chart">Test chart (gradients)</option></select></label>
    <label>Screen angles <select id="pp"><option value="std">Standard: C 105° M 75° Y 90° K 45°</option><option value="mud">All four at 45° (mud)</option><option value="moire">C and K only 7° apart (moiré)</option><option value="custom">Custom (use sliders)</option></select></label>
    <label>Dot shape <select id="ps"><option value="1">Round dot</option><option value="2">Elliptical</option><option value="4">Square</option><option value="3">Line screen</option></select></label>
    <label>Line screen (coarse to fine) <input type="range" id="pr" min="2.5" max="16" step=".5" value="6"></label>
    <label>Loupe zoom <input type="range" id="pz" min="1" max="8" step=".1" value="1"></label>
    <label>Compare with original (wipe) <input type="range" id="pw" min="0" max="1" step=".01" value="0"></label>
  </div>
  <div class="row mini" id="pl"></div>
  <div class="ctl" id="pa"></div>
  <div style="position:relative"><canvas style="width:100%;aspect-ratio:4/3;border-radius:10px;border:1px solid var(--line);display:block;background:#fff;touch-action:none"></canvas></div>
  <p class="note" id="pn"></p>
  <p class="note" style="font-size:.78em">Shader adapted from the three.js HalftoneShader (MIT) and rewritten as four subtractive ink screens on white paper. Drag the image to pan when zoomed.</p>`;
  const cv = $(el, 'canvas');
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); }
  catch (e) { throw e; }
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(CMYKHalftoneShader.uniforms), vertexShader: CMYKHalftoneShader.vertexShader, fragmentShader: CMYKHalftoneShader.fragmentShader });
  const U = mat.uniforms; U.plates.value = new THREE.Vector4(1, 1, 1, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); scene.add(quad);
  const pan = new THREE.Vector2(0, 0); U.panOff.value = pan;
  const setPan = () => {};
  const loader = new THREE.TextureLoader();
  const chart = () => {
    const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 800, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 800, 150);
    const h = x.createLinearGradient(0, 0, 800, 0); ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'].forEach((s, i) => h.addColorStop(i / 6, s)); x.fillStyle = h; x.fillRect(0, 150, 800, 150);
    [['#00aeef', 'C'], ['#ec008c', 'M'], ['#fff200', 'Y'], ['#000', 'K']].forEach(([s], i) => { const q = x.createLinearGradient(0, 0, 800, 0); q.addColorStop(0, '#fff'); q.addColorStop(1, s); x.fillStyle = q; x.fillRect(0, 300 + i * 75, 800, 75); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  };
  const setImg = v => {
    const t = v === 'chart' ? chart() : loader.load(v, tx => { cv.style.aspectRatio = tx.image.width + '/' + tx.image.height; draw(); });
    if (v === 'chart') cv.style.aspectRatio = '4/3';
    t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; U.tDiffuse.value = t; draw();
  };
  const ch = ['C', 'M', 'Y', 'K'], inkCol = ['#00aeef', '#ec008c', '#e6d800', '#222'];
  const rot = { std: [105, 75, 90, 45], mud: [45, 45, 45, 45], moire: [52, 75, 90, 45] };
  $(el, '#pl').innerHTML = 'Plates on press: ' + ch.map((c, i) => `<label style="display:inline-flex;gap:4px;align-items:center;margin-right:10px"><input type="checkbox" data-pl="${i}" checked><b style="color:${inkCol[i]}">${c}</b></label>`).join('') + '<button class="btn" id="psep">Show one plate at a time</button>';
  $(el, '#pa').innerHTML = ch.map((c, i) => `<label>${c} angle <input type="range" data-an="${i}" min="0" max="180" value="${rot.std[i]}"><span class="out" id="ao${i}">${rot.std[i]}°</span></label>`).join('');
  const angles = () => [...el.querySelectorAll('[data-an]')].map(i => +i.value);
  const note = () => {
    const p = $(el, '#pp').value, a = angles(), on = [...el.querySelectorAll('[data-pl]')].map(i => i.checked);
    const cell = +$(el, '#pr').value, lpi = Math.round(150 * 6 / cell);
    let s = `Each ink sits on its own grid; dot size follows that ink's percentage in each cell. About ${lpi} lpi at this scale, so the file needs about ${2 * lpi} ppi (2 x lpi). `;
    if (on.filter(Boolean).length === 1) s = `Single plate (${ch[on.indexOf(true)]}): this is one separation, the sheet that inks one colour. Its grid runs at ${a[on.indexOf(true)]}°. ` + s;
    if (p === 'std') s += 'Zoom in: the four screens at 15° and 30° apart form small rosettes, which the eye reads as smooth colour.';
    else if (p === 'mud') s += 'All four screens on one angle: dots print on top of each other, so colours go dark and dull (mud), and slight misregistration shifts the colour.';
    else if (p === 'moire') s += 'C and K only 7° apart: the two grids beat against each other and a large wavy pattern (moiré) appears. That is why screens are separated by 30°.';
    $(el, '#pn').textContent = s;
  };
  let raf = 0;
  const draw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!alive(el)) return; render(); }); };
  const render = () => {
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    R.setPixelRatio(dpr); R.setSize(w, h, false);
    const a = angles();
    U.rotC.value = a[0] * D2R; U.rotM.value = a[1] * D2R; U.rotY.value = a[2] * D2R; U.rotK.value = a[3] * D2R;
    const on = [...el.querySelectorAll('[data-pl]')].map(i => i.checked ? 1 : 0); U.plates.value.set(...on);
    U.width.value = w * dpr; U.height.value = h * dpr; U.zoom.value = +$(el, '#pz').value;
    U.radius.value = +$(el, '#pr').value * dpr * U.zoom.value; U.shape.value = +$(el, '#ps').value; U.split.value = +$(el, '#pw').value;
    R.render(scene, cam); note();
  };
  $(el, '#pp').oninput = () => { const p = $(el, '#pp').value; if (rot[p]) el.querySelectorAll('[data-an]').forEach((i, k) => { i.value = rot[p][k]; $(el, '#ao' + k).textContent = rot[p][k] + '°'; }); draw(); };
  el.querySelectorAll('[data-an]').forEach(i => i.oninput = () => { $(el, '#pp').value = 'custom'; $(el, '#ao' + i.dataset.an).textContent = i.value + '°'; draw(); });
  ['#ps', '#pr', '#pz', '#pw'].forEach(s => $(el, s).oninput = draw);
  el.querySelectorAll('[data-pl]').forEach(i => i.oninput = draw);
  $(el, '#pi').oninput = () => setImg($(el, '#pi').value);
  let sep = -1;
  $(el, '#psep').onclick = () => { sep = (sep + 1) % 5; el.querySelectorAll('[data-pl]').forEach((i, k) => i.checked = sep === 4 || k === sep); $(el, '#psep').textContent = sep === 4 ? 'Show one plate at a time' : `Next plate (showing ${ch[sep]})`; if (sep === 4) sep = -1; draw(); };
  // drag to pan when zoomed
  let drag = null;
  cv.onpointerdown = e => { drag = [e.clientX, e.clientY, pan.x, pan.y]; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!drag) return; const z = +$(el, '#pz').value; pan.x = Math.max(-.5, Math.min(.5, drag[2] - (e.clientX - drag[0]) / cv.clientWidth / z)); pan.y = Math.max(-.5, Math.min(.5, drag[3] + (e.clientY - drag[1]) / cv.clientHeight / z)); setPan(); draw(); };
  cv.onpointerup = () => drag = null;
  watch(cv, draw);
  setImg($(el, '#pi').value);
}

/* ================= L5: depth-of-field camera ================= */
const lensClass = f => f <= 20 ? 'fisheye range (20 mm or less): curvilinear distortion' : f < 40 ? 'wide angle (24 to 35 mm): wide view, rectilinear distortion up close' : f <= 58 ? '"normal" (about 50 mm): close to human field of view' : 'telephoto (75 mm and up): narrow view, compresses distance';
const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22];

export async function dof(el) {
  el.innerHTML = `<h3>Camera lab: aperture, focus and focal length</h3>
  <div class="ctl">
    <label>Aperture <input type="range" id="ca" min="0" max="8" step="1" value="1"><span class="out" id="cao"></span></label>
    <label>Focus on <select id="cf"><option value="0">Woman in front (2 m)</option><option value="1" selected>Man, middle (4 m)</option><option value="2">Woman in suit (7 m)</option><option value="3">Doctor, far (12 m)</option></select></label>
    <label>Focal length <input type="range" id="cl" min="16" max="200" step="1" value="50"><span class="out" id="clo"></span></label>
    <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="cd"> Dolly zoom: keep the 4 m man the same size</label>
  </div>
  <div style="position:relative"><canvas style="width:100%;aspect-ratio:3/2;border-radius:10px;border:1px solid var(--line);display:block;background:#222"></canvas>
  <div id="cvf" style="position:absolute;left:10px;bottom:8px;font:600 12px/1.3 ui-monospace,monospace;color:#fff;text-shadow:0 1px 2px #000"></div></div>
  <p class="note" id="cn">Loading the people...</p>
  <p class="note" style="font-size:.78em">${CREDIT} Blur: three.js BokehPass (MIT) with a thin-lens circle of confusion.</p>`;
  const cv = $(el, 'canvas');
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fb3cf'); scene.fog = new THREE.Fog('#8fb3cf', 25, 70);
  const cam = new THREE.PerspectiveCamera(30, 1.5, .1, 120);
  scene.add(new THREE.HemisphereLight('#dfe9f5', '#6b5a48', 1.1));
  const sun = new THREE.DirectionalLight('#fff3dd', 2.2); sun.position.set(4, 8, 6); scene.add(sun);
  // ground: checker tiles so sharpness is easy to judge at every depth
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d');
  gx.fillStyle = '#c9c2b4'; gx.fillRect(0, 0, 64, 64); gx.fillStyle = '#8f877a'; gx.fillRect(0, 0, 32, 32); gx.fillRect(32, 32, 32, 32);
  const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(40, 80); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 80), new THREE.MeshStandardMaterial({ map: gt, roughness: .95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -30; scene.add(ground);
  // background lights (become bokeh discs when blurred) and columns
  const bulbs = new THREE.Group();
  for (let i = 0; i < 46; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(.08 + Math.random() * .1, .9, .65) })); b.position.set(-9 + (i % 23) * .8, 2.2 + Math.floor(i / 23) * .7 + Math.sin(i) * .15, -24 - Math.floor(i / 23) * 2); bulbs.add(b); }
  scene.add(bulbs);
  for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.5, 4, .5), new THREE.MeshStandardMaterial({ color: '#b7ad9c', roughness: .8 })); c.position.set(i % 2 ? 3.2 : -3.2, 2, -2 - i * 3.2); scene.add(c); }
  const DIST = [2, 4, 7, 12], XS = [-.55, .45, -.35, .6];
  const people = [];
  const composer = new EffectComposer(R);
  composer.addPass(new RenderPass(scene, cam));
  const bokeh = new BokehPass(scene, cam, { focus: 4, aperture: .01, maxblur: .025 });
  composer.addPass(bokeh); composer.addPass(new OutputPass());
  const CAM_Z = 0;
  const st = { f: 50 };
  const render = () => {
    if (!alive(el)) return;
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    R.setPixelRatio(dpr); R.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h);
    const N = STOPS[+$(el, '#ca').value], f = +$(el, '#cl').value, fi = +$(el, '#cf').value, dolly = $(el, '#cd').checked;
    // dolly zoom: move the camera so person 2 fills the same height as at 50 mm from 4 m
    const back = dolly ? 4 * f / 50 - 4 : 0;
    cam.position.set(0, 1.45, CAM_Z + back); cam.lookAt(0, 1.05, -14);
    cam.aspect = w / h; cam.fov = 2 * Math.atan(12 / f) / D2R; cam.updateProjectionMatrix();
    const s = DIST[fi] + back; // subject distance from the camera in metres
    const fm = f / 1000, D = f / N; // focal length (m), aperture diameter (mm)
    bokeh.uniforms.focus.value = s;
    bokeh.uniforms.aperture.value = D * (fm / Math.max(s - fm, .01)) / 24; // CoC as a fraction of the 24 mm frame height
    bokeh.uniforms.maxblur.value = .03;
    composer.render();
    // depth of field limits (hyperfocal method, CoC 0.03 mm)
    const H = f * f / (N * .03) / 1000 + fm, near = s * (H - fm) / (H + s - 2 * fm), far = s < H ? s * (H - fm) / (H - s) : Infinity;
    $(el, '#cao').textContent = 'f/' + N; $(el, '#clo').textContent = f + ' mm';
    $(el, '#cvf').innerHTML = `f/${N} · ${f} mm · focus ${s.toFixed(1)} m<br>sharp from ${near.toFixed(1)} m to ${far === Infinity ? 'infinity' : far.toFixed(1) + ' m'}`;
    const depth = far === Infinity ? 'deep' : (far - near) < 1.5 ? 'very shallow' : (far - near) < 5 ? 'shallow' : 'moderate';
    $(el, '#cn').textContent = `Depth of field is ${depth} (${far === Infinity ? 'to infinity' : (far - near).toFixed(1) + ' m'} of acceptable sharpness). ${N <= 2.8 ? 'Wide aperture (low f-number): shallow DoF, background melts into bokeh discs; lots of light, so a faster shutter.' : N >= 11 ? 'Small aperture (high f-number): deep DoF, nearly everything sharp; little light, so a slower shutter or higher ISO.' : 'Middle aperture.'} Each full stop (f/2 to f/2.8) halves the light. Lens: ${lensClass(f)}.${dolly ? ' Dolly zoom on: the 4 m man stays the same size while the background grows or shrinks. That is telephoto compression.' : ''}`;
  };
  let raf = 0; const draw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  el.querySelectorAll('input,select').forEach(i => i.oninput = draw);
  watch(cv, draw);
  draw();
  const who = ['Female_Adult_01', 'Male_Adult_01', 'Business_Female_01', 'Medical_Male_01'], hs = [1.66, 1.78, 1.68, 1.8];
  const ppl = await Promise.all(who.map((n, i) => person(n, hs[i])));
  ppl.forEach((p, i) => { p.root.position.set(XS[i], 0, -DIST[i]); p.root.rotation.y = (i % 2 ? -1 : 1) * .35; scene.add(p.root); p.mixer.update(i * 2.3); people.push(p); });
  const clock = new THREE.Clock();
  const loop = () => { if (!alive(el)) return; requestAnimationFrame(loop); const r = cv.getBoundingClientRect(); const dt = clock.getDelta(); if (r.bottom < 0 || r.top > innerHeight) return; people.forEach(p => p.mixer.update(dt)); render(); };
  loop();
}
