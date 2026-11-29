/* HSC200 World: a third-person open world that covers L2 to L11.
   Rendering: HDR linear pipeline -> UnrealBloom -> custom ACES + split-tone grade.
   People: Microsoft Rocketbox (MIT). Props and textures: Poly Haven (CC0). Audio: OpenGameArt (see credits). */
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/jsm/GLTFLoader.js';
import { EffectComposer } from './vendor/jsm/EffectComposer.js';
import { RenderPass } from './vendor/jsm/RenderPass.js';
import { ShaderPass } from './vendor/jsm/ShaderPass.js';
import { UnrealBloomPass } from './vendor/jsm/UnrealBloomPass.js';
import { BokehPass } from './vendor/jsm/BokehPass.js';
import { CMYKHalftoneShader } from './vendor/jsm/CMYKHalftoneShader.js';
import { parse as otParse } from './vendor/opentype.module.min.js';
import { person, PEOPLE, CREDIT } from './chars.js';

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const KEY = 'hsc200world_v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const store = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };

/* ---------- deterministic noise ---------- */
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
function fbm(x, z) { let a = 0, f = 1, w = .5; for (let i = 0; i < 5; i++) { a += w * vnoise(x * f, z * f); f *= 2.03; w *= .5; } return a; }
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- world layout ---------- */
const MAP = 360, RING = 50, PAD = 11;
const LECS = ['L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11'];
const ST = LECS.map((id, i) => { const a = i / 10 * TAU + .3; return { id, a, x: Math.cos(a) * RING, z: Math.sin(a) * RING }; });
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
function layout(x, z) { // returns {flat, path, cobble}
  const r = Math.hypot(x, z);
  let pad = 1e9, path = 1e9;
  for (const s of ST) { const ext = s.id === 'L3' ? 40 : 22, k = 1 + ext / RING; pad = Math.min(pad, Math.hypot(x - s.x, z - s.z), segDist(x, z, s.x, s.z, s.x * k, s.z * k) + 4); path = Math.min(path, segDist(x, z, 0, 0, s.x, s.z)); }
  const plaza = r;
  return { plaza, pad, path };
}
function rawHeight(x, z) {
  const r = Math.hypot(x, z);
  let h = (fbm(x * .012, z * .012) - .45) * 16 + (fbm(x * .05 + 9, z * .05) - .5) * 2.2;
  h += smooth(110, 175, r) * 26 * fbm(x * .02 + 3, z * .02 + 7); // hills ring the map
  return h;
}
const HMAP_N = 241, HSTEP = MAP / (HMAP_N - 1), HM = new Float32Array(HMAP_N * HMAP_N), SPL = new Float32Array(HMAP_N * HMAP_N * 4);
function buildHeight() {
  for (let j = 0; j < HMAP_N; j++) for (let i = 0; i < HMAP_N; i++) {
    const x = -MAP / 2 + i * HSTEP, z = -MAP / 2 + j * HSTEP, L = layout(x, z);
    const flatW = Math.max(1 - smooth(16, 34, L.plaza), 1 - smooth(PAD, PAD + 16, L.pad), 1 - smooth(3, 16, L.path));
    const base = rawHeight(x, z) * .75 * (.25 + .75 * smooth(30, 120, Math.hypot(x, z)));
    HM[j * HMAP_N + i] = lerp(base, 0, flatW);
  }
  // splat weights: grass, rock, dirt path, cobble (after heights, to get slope)
  for (let j = 0; j < HMAP_N; j++) for (let i = 0; i < HMAP_N; i++) {
    const x = -MAP / 2 + i * HSTEP, z = -MAP / 2 + j * HSTEP, L = layout(x, z);
    const hx = HM[j * HMAP_N + Math.min(i + 1, HMAP_N - 1)] - HM[j * HMAP_N + Math.max(i - 1, 0)];
    const hz = HM[Math.min(j + 1, HMAP_N - 1) * HMAP_N + i] - HM[Math.max(j - 1, 0) * HMAP_N + i];
    const slope = Math.hypot(hx, hz) / (2 * HSTEP);
    let cob = Math.max(1 - smooth(13, 15.5, L.plaza), 1 - smooth(PAD - 2.5, PAD - .5, L.pad));
    let dirt = (1 - smooth(1.6, 3.2, L.path)) * (1 - cob);
    let rock = smooth(.35, .7, slope + (fbm(x * .1, z * .1) - .5) * .4) * (1 - cob) * (1 - dirt);
    const patch = smooth(.55, .75, fbm(x * .04 + 20, z * .04)) * .6;
    dirt = Math.max(dirt, patch * (1 - cob) * (1 - rock));
    let grass = Math.max(0, 1 - cob - dirt - rock);
    const s = grass + rock + dirt + cob || 1, k = (j * HMAP_N + i) * 4;
    SPL[k] = grass / s; SPL[k + 1] = rock / s; SPL[k + 2] = dirt / s; SPL[k + 3] = cob / s;
  }
}
function heightAt(x, z) { // ground probe: bilinear on the same grid the terrain mesh uses
  const fx = clamp((x + MAP / 2) / HSTEP, 0, HMAP_N - 1.001), fz = clamp((z + MAP / 2) / HSTEP, 0, HMAP_N - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = HMAP_N;
  return lerp(lerp(HM[j * n + i], HM[j * n + i + 1], u), lerp(HM[(j + 1) * n + i], HM[(j + 1) * n + i + 1], u), v);
}
function splatAt(x, z) { const i = Math.round(clamp((x + MAP / 2) / HSTEP, 0, HMAP_N - 1)), j = Math.round(clamp((z + MAP / 2) / HSTEP, 0, HMAP_N - 1)), k = (j * HMAP_N + i) * 4; return [SPL[k], SPL[k + 1], SPL[k + 2], SPL[k + 3]]; }
const freeSpot = (x, z) => { const L = layout(x, z); return L.plaza > 24 && L.pad > PAD + 6 && L.path > 6 && Math.hypot(x, z) < MAP / 2 - 12; };

/* ---------- assets ---------- */
const gl = new GLTFLoader(), envCache = {};
function env(name) {
  if (!envCache[name]) envCache[name] = import(`./vendor/env/${name}.js`).then(m => {
    const bin = atob(m.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Promise((res, rej) => gl.parse(u8.buffer, './', g => res(g.scene), rej));
  });
  return envCache[name].then(s => { const c = s.clone(true); c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return c; });
}
const texL = new THREE.TextureLoader();
function tex(path, rep = 1, srgb = true) { const t = texL.load(path); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function toFloat(src) { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(src.attributes)) { const n = a.count * a.itemSize, f = new Float32Array(n); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent ? a.getComponent(i, c) : [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)][c]; g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } if (src.index) g.setIndex(src.index.clone()); return g; }
function fit(o, h) { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = h / Math.max(1e-4, b.max.y - b.min.y); o.scale.multiplyScalar(s); return o; }

/* ---------- text boards ---------- */
function board(title, lines = [], w = 2.4, accent = '#ffcf4a') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * .55); const x = c.getContext('2d');
  x.fillStyle = '#16181c'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = accent; x.fillRect(0, 0, c.width, 14);
  x.fillStyle = '#fff'; x.font = '700 66px Inter, Arial, sans-serif'; x.fillText(title, 40, 104);
  x.font = '400 38px Inter, Arial, sans-serif'; x.fillStyle = '#d6d9de';
  let y = 170; for (const l of lines) { for (const seg of wrap(x, l, c.width - 80)) { x.fillText(seg, 40, y); y += 48; } y += 8; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.Group(), h = w * c.height / c.width;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25 }));
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + .1, h + .1, .08), new THREE.MeshStandardMaterial({ color: '#3a2c20', roughness: .8 }));
  back.position.z = -.05; face.position.z = .001; g.add(back, face);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 1.4 + h / 2, 8), new THREE.MeshStandardMaterial({ color: '#2b2118', roughness: .8 })); p.position.set(s * (w / 2 - .1), -(h / 2 + .7) / 2 - .05, -.08); g.add(p); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const outer = new THREE.Group(); g.rotation.y = Math.PI; outer.add(g); outer.userData.h = h; return outer;
}
function relabel(lab, title, lines, w, accent) { const inner = lab.children[0]; inner.traverse(o => { if (o.material) { o.material.map?.dispose(); o.material.dispose(); } o.geometry?.dispose(); }); inner.clear(); const nb = board(title, lines, w, accent).children[0]; nb.children.filter(o => o.geometry?.type !== 'CylinderGeometry').forEach(o => inner.add(o)); }
function wrap(x, text, max) { const w = text.split(' '), out = []; let cur = ''; for (const s of w) { const t = cur ? cur + ' ' + s : s; if (x.measureText(t).width > max && cur) { out.push(cur); cur = s; } else cur = t; } if (cur) out.push(cur); return out; }

/* ---------- post: ACES + split tone grade ---------- */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1.05 }, time: { value: 0 }, vig: { value: .32 }, warm: { value: new THREE.Color(1.0, .78, .5) }, cool: { value: new THREE.Color(.55, .68, .85) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure,time,vig; uniform vec3 warm,cool; varying vec2 vUv;
  vec3 aces(vec3 x){ const float a=2.51,b=.03,c=2.43,d=.59,e=.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.); }
  float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
  vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c)); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    vec3 c = texture2D(tDiffuse,vUv).rgb*exposure;
    c = aces(c);
    float l = lum(c);
    // cool, desaturated shadows; warm amber highlights
    float sh = 1.-smoothstep(.0,.42,l), hi = smoothstep(.45,1.,l);
    c = mix(c, vec3(l), sh*.45);
    c *= mix(vec3(1.), cool, sh*.55);
    c = mix(c, c*warm*1.25, hi*.45);
    // contrast S-curve
    c = clamp(c,0.,1.); c = c*c*(3.-2.*c)*.35 + c*.65;
    // vignette + fine grain
    vec2 q = vUv-.5; c *= 1.-vig*dot(q,q)*2.2;
    c += (h(vUv*vec2(1920.,1080.)+time)-.5)*.018;
    gl_FragColor = vec4(toSRGB(clamp(c,0.,1.)),1.);
  }`
};

/* ======================================================================== */
export async function mount(el) {
  const W = load();
  el.innerHTML = `<div class="wld" style="position:relative;width:100%;height:min(78vh,760px);border-radius:14px;overflow:hidden;background:#0d0f12;color:#fff;font:14px/1.4 Inter,system-ui,sans-serif;user-select:none">
  <canvas style="position:absolute;inset:0;width:100%;height:100%;display:block;outline:none" tabindex="0"></canvas>
  <div data-hud style="position:absolute;inset:0;pointer-events:none;display:none">
    <div style="position:absolute;left:14px;top:12px;background:#0009;padding:8px 12px;border-radius:10px;backdrop-filter:blur(4px)"><div style="font-weight:700;letter-spacing:.04em">HSC200 WORLD</div><div data-stamps style="display:flex;gap:4px;margin-top:6px"></div><div data-obj style="font-size:12px;opacity:.85;margin-top:5px;max-width:260px"></div></div>
    <canvas data-map width="180" height="180" style="position:absolute;right:12px;top:12px;width:180px;height:180px;border-radius:50%;background:#0008;border:2px solid #ffffff40"></canvas>
    <div data-prompt style="position:absolute;left:50%;bottom:70px;transform:translateX(-50%);background:#000a;padding:8px 14px;border-radius:999px;font-weight:600;display:none"></div>
    <div data-photo style="position:absolute;inset:0;display:none;border:2px solid #fff6;margin:22px;border-radius:6px"><div style="position:absolute;left:50%;top:50%;width:28px;height:28px;margin:-14px;border:2px solid #ffcf4a;border-radius:4px"></div><div data-pinfo style="position:absolute;left:12px;bottom:10px;font:600 13px ui-monospace,monospace;text-shadow:0 1px 2px #000"></div></div>
    <div data-flash style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s"></div>
    <div style="position:absolute;left:14px;bottom:10px;font-size:12px;opacity:.8;background:#0007;padding:6px 10px;border-radius:8px">WASD move · Shift run · Mouse look (click to lock) · E talk · C camera · M map · T time of day · F fullscreen · Esc release mouse</div>
    <div data-fps style="position:absolute;right:14px;bottom:10px;font:12px ui-monospace,monospace;opacity:.7"></div>
  </div>
  <div data-panel style="position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#0008"></div>
  <div data-map2 style="position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#000b"></div>
  <div data-start style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 30% 20%,#3b2a17,#0d0f12 70%)">
    <div style="max-width:620px;padding:26px">
      <div style="font-size:12px;letter-spacing:.2em;opacity:.7">HSC200 · OPEN WORLD</div>
      <h2 style="margin:.2em 0 .3em;font-size:30px">Walk the course</h2>
      <p style="opacity:.85;margin:0 0 14px">Ten districts, one per lecture. Each has a person to talk to and a live demo: planes of section on a statue, a lamp avenue that converges, giant type on a baseline, a real camera with aperture, RGB light mixing, a walk-through cladogram, a halftone billboard, a powers-of-ten scale walk and more. Pass each district's 3-question check to earn its stamp.</p>
      <div style="font-weight:600;margin-bottom:6px">Choose who you play</div>
      <div data-pick style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px"></div>
      <button data-enter class="btn pri" style="font-size:16px;padding:10px 22px" disabled>Loading the world... 0%</button>
      <p style="font-size:11px;opacity:.6;margin-top:12px">${CREDIT} Props, sky and ground textures: Poly Haven (CC0). Audio via OpenGameArt: birds by isaiah658 (CC0), wind by AntumDeluge (CC-BY 3.0), water by HippoDevelopment (CC-BY 3.0), footsteps by Fantozzi (CC0). Best on a laptop or desktop with headphones.</p>
    </div></div></div>`;
  const root = el.querySelector('.wld'), cv = root.querySelector('canvas'), q = s => root.querySelector(s);
  const alive = () => document.body.contains(root);
  const PICK = Object.entries(PEOPLE).filter(([k]) => !k.startsWith('Medical'));
  let who = W.who && PICK.some(([k]) => k === W.who) ? W.who : 'Female_Adult_01';
  q('[data-pick]').innerHTML = PICK.map(([k, v]) => `<button class="btn" data-who="${k}" style="font-size:12px;padding:6px">${v[1]}</button>`).join('');
  const markPick = () => root.querySelectorAll('[data-who]').forEach(b => { b.style.outline = b.dataset.who === who ? '2px solid #ffcf4a' : 'none'; });
  root.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { who = b.dataset.who; markPick(); });
  markPick();

  /* ----- renderer, scene ----- */
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const fogCol = new THREE.Color('#a9b4bd');
  scene.fog = new THREE.FogExp2(fogCol, .0105);
  const cam = new THREE.PerspectiveCamera(55, 1.6, .1, 900);
  const sky = tex('img/sky.jpg', 1); sky.mapping = THREE.EquirectangularReflectionMapping; sky.wrapS = THREE.ClampToEdgeWrapping;
  scene.background = sky; scene.backgroundIntensity = 1.6;
  const pm = new THREE.PMREMGenerator(R);
  const envRT = await new Promise(res => texL.load('img/sky.jpg', t => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; res(pm.fromEquirectangular(t)); }));
  scene.environment = envRT.texture; scene.environmentIntensity = .55;
  const hemi = new THREE.HemisphereLight('#9db6d6', '#4a3d30', .45); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffd3a0', 3.4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -38; sc.right = sc.top = 38; sc.near = 1; sc.far = 200; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  const TIMES = [[18, 125, '#ffd3a0', 3.4, 'Golden hour'], [55, 160, '#fff1dc', 3.0, 'Midday'], [9, 250, '#ff9a5a', 2.6, 'Sunset'], [32, 60, '#ffe2bd', 3.2, 'Morning']];
  let tIdx = W.t || 0;
  const setTime = () => { const [el_, az, col, I] = TIMES[tIdx]; sun.color.set(col); sun.intensity = I; sun.userData.dir = new THREE.Vector3(Math.cos(el_ * D2R) * Math.cos(az * D2R), Math.sin(el_ * D2R), Math.cos(el_ * D2R) * Math.sin(az * D2R)); hemi.intensity = .3 + el_ / 120; fogCol.set(tIdx === 2 ? '#b8a89a' : '#a9b4bd'); };
  setTime();

  R.info.autoReset = false;
  const composer = new EffectComposer(R);
  composer.addPass(new RenderPass(scene, cam));
  const bokeh = new BokehPass(scene, cam, { focus: 5, aperture: .01, maxblur: .02 }); bokeh.enabled = false; composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .85, .55, .78); composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader); composer.addPass(grade);

  const progress = (p, s) => { const b = q('[data-enter]'); b.textContent = s || `Loading the world... ${Math.round(p * 100)}%`; };
  let steps = 0; const TOTAL = 34; const tick = () => progress(++steps / TOTAL);

  /* ----- terrain: mid-poly heightfield with vertex-painted splat ----- */
  buildHeight(); tick();
  const tg = new THREE.PlaneGeometry(MAP, MAP, HMAP_N - 1, HMAP_N - 1); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position, spl = new Float32Array(p.count * 4), col = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) { const i = k % HMAP_N, j = Math.floor(k / HMAP_N); p.setY(k, HM[j * HMAP_N + i]); for (let c = 0; c < 4; c++) spl[k * 4 + c] = SPL[(j * HMAP_N + i) * 4 + c];
      const x = p.getX(k), z = p.getZ(k), v = .82 + fbm(x * .03 + 50, z * .03) * .36; col[k * 3] = v * 1.02; col[k * 3 + 1] = v; col[k * 3 + 2] = v * .94; }
    tg.setAttribute('splat', new THREE.BufferAttribute(spl, 4)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals(); }
  const TR = 70;
  const T = { g: tex('img/t_aerial_grass_rock.jpg', TR), r: tex('img/t_rocky_terrain_02.jpg', TR), d: tex('img/t_brown_mud_leaves_01.jpg', TR), c: tex('img/t_cobblestone_floor_08.jpg', TR),
    gn: tex('img/t_aerial_grass_rock_n.jpg', TR, false), rn: tex('img/t_rocky_terrain_02_n.jpg', TR, false), dn: tex('img/t_brown_mud_leaves_01_n.jpg', TR, false), cn: tex('img/t_cobblestone_floor_08_n.jpg', TR, false) };
  const tmat = new THREE.MeshStandardMaterial({ map: T.g, normalMap: T.gn, vertexColors: true, roughness: .92, normalScale: new THREE.Vector2(1.2, 1.2) });
  tmat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tR: { value: T.r }, tD: { value: T.d }, tC: { value: T.c }, nR: { value: T.rn }, nD: { value: T.dn }, nC: { value: T.cn } });
    sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', '#include <color_pars_vertex>\nattribute vec4 splat; varying vec4 vSplat; varying vec2 vWorldXZ;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvSplat = splat; vWorldXZ = (modelMatrix*vec4(position,1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
      uniform sampler2D tR,tD,tC,nR,nD,nC; varying vec4 vSplat; varying vec2 vWorldXZ;
      vec4 wts(){ vec4 w=vSplat; float n=texture2D(tD,vMapUv*.07).r; w.y*=1.+n; w.z*=.6+n; return w/max(dot(w,vec4(1.)),1e-3); }`)
      .replace('#include <map_fragment>', `vec4 w=wts(); vec2 uvB=vMapUv*.37; // second, rotated scale hides tiling
        vec4 g=mix(texture2D(map,vMapUv),texture2D(map,uvB),.4);
        vec4 sampledDiffuseColor = g*w.x + texture2D(tR,vMapUv)*w.y + texture2D(tD,vMapUv)*w.z + texture2D(tC,vMapUv*1.6)*w.w;
        diffuseColor *= sampledDiffuseColor;`)
      .replace('texture2D( normalMap, vNormalMapUv )', '(texture2D(normalMap,vNormalMapUv)*w.x + texture2D(nR,vNormalMapUv)*w.y + texture2D(nD,vNormalMapUv)*w.z + texture2D(nC,vNormalMapUv*1.6)*w.w)');
  };
  const terrain = new THREE.Mesh(tg, tmat); terrain.receiveShadow = true; scene.add(terrain); tick();

  /* ----- colliders (proxies hit by the controller's raycasts) ----- */
  const colliders = [], cmat = new THREE.MeshBasicMaterial({ visible: false });
  const collide = (x, z, r, h = 2, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), cmat); m.position.set(x, (y ?? heightAt(x, z)) + h / 2, z); scene.add(m); colliders.push(m); return m; };
  const collideBox = (obj, pad = 0) => { obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj).expandByScalar(pad), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), cmat); m.position.copy(c); scene.add(m); colliders.push(m); };

  /* ----- foliage: instanced, distance-bucketed LOD ----- */
  seed = 7;
  const trees = []; for (let n = 0; n < 2600 && trees.length < 520; n++) { const x = (rnd() - .5) * (MAP - 20), z = (rnd() - .5) * (MAP - 20); if (!freeSpot(x, z) || fbm(x * .03, z * .03) < .42) continue; trees.push([x, heightAt(x, z), z, .8 + rnd() * .7, rnd() * TAU]); }
  const bark = tex('img/t_bark_brown_02.jpg', 1), barkN = tex('img/t_bark_brown_02_n.jpg', 1, false);
  function coniferGeo(levels, seg, jitter) {
    const parts = [];
    const trunk = new THREE.CylinderGeometry(.12, .24, 3.2, seg); trunk.translate(0, 1.6, 0); parts.push([trunk, 0]);
    for (let i = 0; i < levels; i++) { const t = i / levels, r = 2.3 * (1 - t * .78), h = 2.6 - t * .9; const c = new THREE.ConeGeometry(r, h, seg * 2, 3, true); c.translate(0, 2.2 + i * 1.45 + h / 2, 0);
      const p = c.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = vnoise(x * 3 + i * 7, z * 3 + y) - .5; p.setXYZ(k, x * (1 + n * jitter), y + n * jitter * .5, z * (1 + n * jitter)); } c.computeVertexNormals(); parts.push([c, 1]); }
    return parts;
  }
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2f4a26', roughness: .85, side: THREE.DoubleSide, normalMap: T.gn, normalScale: new THREE.Vector2(.8, .8) });
  const trunkMat = new THREE.MeshStandardMaterial({ map: bark, normalMap: barkN, roughness: .95 });
  function mergeParts(parts, idx) { const gs = parts.filter(p => p[1] === idx).map(p => p[0].toNonIndexed()); let n = 0; gs.forEach(g => n += g.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0; gs.forEach(g => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return G; }
  const nearParts = coniferGeo(6, 10, .35), farParts = coniferGeo(3, 5, .2);
  const TN = [mergeParts(nearParts, 0), mergeParts(nearParts, 1)], TF = [mergeParts(farParts, 0), mergeParts(farParts, 1)];
  // wind sway for leaves
  const windU = { value: 0 };
  const sway = m => { m.onBeforeCompile = sh => { sh.uniforms.uWind = windU; sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x*.13 + instanceMatrix[3].z*.17;
      #else
      float ph = 0.;
      #endif
      float k = max(position.y-1.,0.)*.035; transformed.x += sin(uWind*1.3+ph)*k; transformed.z += cos(uWind*1.1+ph*1.3)*k*.7;`); }; };
  sway(leafMat);
  const mkI = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); im.castShadow = true; im.receiveShadow = true; im.count = 0; im.frustumCulled = false; scene.add(im); return im; };
  const treeNear = [mkI(TN[0], trunkMat, trees.length), mkI(TN[1], leafMat, trees.length)], treeFar = [mkI(TF[0], trunkMat, trees.length), mkI(TF[1], leafMat, trees.length)];
  treeFar.forEach(m => m.castShadow = false);
  trees.forEach(t => collide(t[0], t[2], .35 * t[3], 3));
  // grass: mid-poly curved blade clumps, dense near the player only
  const blade = (() => { const pos = [], col = []; for (let b = 0; b < 7; b++) { const a = b / 9 * TAU + Math.random(), r = .12 + Math.random() * .18, ox = Math.cos(a) * r, oz = Math.sin(a) * r, h = .35 + Math.random() * .35, lean = (Math.random() - .5) * .4, w = .035, dx = Math.cos(a + 1.57) * w, dz = Math.sin(a + 1.57) * w;
      const segs = 2; for (let s = 0; s < segs; s++) { const t0 = s / segs, t1 = (s + 1) / segs, y0 = t0 * h, y1 = t1 * h, l0 = lean * t0 * t0, l1 = lean * t1 * t1, w0 = 1 - t0, w1 = 1 - t1;
        const P = [[ox - dx * w0 + l0, y0, oz - dz * w0], [ox + dx * w0 + l0, y0, oz + dz * w0], [ox + dx * w1 + l1, y1, oz + dz * w1], [ox - dx * w1 + l1, y1, oz - dz * w1]];
        [[0, 1, 2], [0, 2, 3]].forEach(tri => tri.forEach(i => { pos.push(...P[i]); const c = lerp(.35, 1, P[i][1] / h); col.push(c * .55, c * .75, c * .32); })); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
  const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }); sway(grassMat);
  grassMat.onBeforeCompile = (orig => sh => { orig(sh); sh.vertexShader = sh.vertexShader.replace('float k = max(position.y-1.,0.)*.035;', 'float k = position.y*.18;'); })(grassMat.onBeforeCompile);
  const grassPts = []; seed = 3; for (let n = 0; n < 90000; n++) { const x = (rnd() - .5) * (MAP - 10), z = (rnd() - .5) * (MAP - 10); const s = splatAt(x, z); if (s[0] < .55 || rnd() > s[0]) continue; grassPts.push(x, heightAt(x, z), z, rnd() * TAU, .7 + rnd() * .7); }
  const GRASS_MAX = 7000, grass = mkI(blade, grassMat, GRASS_MAX); grass.castShadow = false;
  // rocks: real Poly Haven boulder near, low-poly displaced proxy far
  seed = 11; const rocks = []; for (let n = 0; n < 900 && rocks.length < 90; n++) { const x = (rnd() - .5) * (MAP - 20), z = (rnd() - .5) * (MAP - 20); if (!freeSpot(x, z)) continue; const s = splatAt(x, z); if (s[1] < .25 && rnd() > .12) continue; rocks.push([x, heightAt(x, z) - .15, z, .6 + rnd() * 1.4, rnd() * TAU]); }
  const rockTex = tex('img/t_rock_face.jpg', 1), rockN = tex('img/t_rock_face_n.jpg', 1, false);
  const rockLo = (() => { const g = new THREE.IcosahedronGeometry(1, 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(p, k); const n = .75 + vnoise(v.x * 2 + 5, v.z * 2 + v.y * 2) * .5; v.multiplyScalar(n); v.y = Math.max(v.y * .65, -.3); p.setXYZ(k, v.x * 1.2, v.y + .2, v.z * .8); } g.computeVertexNormals(); return g; })();
  const rockFar = mkI(rockLo, new THREE.MeshStandardMaterial({ map: rockTex, normalMap: rockN, roughness: .95 }), rocks.length);
  rocks.forEach(r => collide(r[0], r[2], .9 * r[3], 1.4 * r[3]));
  let rockNear = null, fernIM = null; const ferns = [];
  seed = 5; for (let n = 0; n < 4000 && ferns.length < 700; n++) { const x = (rnd() - .5) * (MAP - 20), z = (rnd() - .5) * (MAP - 20); if (!freeSpot(x, z) || fbm(x * .03, z * .03) < .45) continue; ferns.push([x, heightAt(x, z), z, .8 + rnd() * .8, rnd() * TAU]); }
  tick();

  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), vS = new THREE.Vector3(), vP = new THREE.Vector3(), YUP = new THREE.Vector3(0, 1, 0);
  function lodUpdate(px, pz) {
    let a = 0, b = 0;
    for (const t of trees) { const d = Math.hypot(t[0] - px, t[2] - pz); qq.setFromAxisAngle(YUP, t[4]); vS.setScalar(t[3]); m4.compose(vP.set(t[0], t[1], t[2]), qq, vS);
      if (d < 55) { treeNear[0].setMatrixAt(a, m4); treeNear[1].setMatrixAt(a++, m4); } else if (d < 260) { treeFar[0].setMatrixAt(b, m4); treeFar[1].setMatrixAt(b++, m4); } }
    treeNear.forEach(m => { m.count = a; m.instanceMatrix.needsUpdate = true; }); treeFar.forEach(m => { m.count = b; m.instanceMatrix.needsUpdate = true; });
    let g = 0; for (let i = 0; i < grassPts.length && g < GRASS_MAX; i += 5) { const dx = grassPts[i] - px, dz = grassPts[i + 2] - pz; if (dx * dx + dz * dz > 36 * 36) continue; qq.setFromAxisAngle(YUP, grassPts[i + 3]); vS.setScalar(grassPts[i + 4]); m4.compose(vP.set(grassPts[i], grassPts[i + 1], grassPts[i + 2]), qq, vS); grass.setMatrixAt(g++, m4); }
    grass.count = g; grass.instanceMatrix.needsUpdate = true;
    let rn = 0, rf = 0; for (const r of rocks) { const d = Math.hypot(r[0] - px, r[2] - pz); qq.setFromAxisAngle(YUP, r[4]); vS.setScalar(r[3]); m4.compose(vP.set(r[0], r[1], r[2]), qq, vS); if (d < 30 && rockNear && rn < 8) rockNear.forEach(m => m.setMatrixAt(rn, m4)), rn++; else rockFar.setMatrixAt(rf++, m4); }
    rockFar.count = rf; rockFar.instanceMatrix.needsUpdate = true; if (rockNear) rockNear.forEach(m => { m.count = rn; m.instanceMatrix.needsUpdate = true; });
    if (fernIM) { let f = 0; for (const t of ferns) { if (Math.hypot(t[0] - px, t[2] - pz) > 22 || f >= 28) continue; qq.setFromAxisAngle(YUP, t[4]); vS.setScalar(t[3]); m4.compose(vP.set(t[0], t[1], t[2]), qq, vS); fernIM.forEach(m => m.setMatrixAt(f, m4)); f++; } fernIM.forEach(m => { m.count = f; m.instanceMatrix.needsUpdate = true; }); }
  }
  async function instFromEnv(name, n, scale = 1) { const o = await env(name); const out = []; o.updateMatrixWorld(true); o.traverse(m => { if (m.isMesh) { const g = toFloat(m.geometry); g.applyMatrix4(m.matrixWorld); g.scale(scale, scale, scale); const im = mkI(g, m.material, n); out.push(im); } }); return out; }

  /* ----- plaza and fountain ----- */
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex('img/t_cobblestone_floor_08.jpg', 2), normalMap: tex('img/t_cobblestone_floor_08_n.jpg', 2, false), roughness: .85 });
  const prof = [[0, 0], [3.4, 0], [3.6, .15], [3.6, .7], [3.3, .75], [3.2, .35], [0, .35]].map(p => new THREE.Vector2(p[0], p[1]));
  const basin = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), stoneMat); basin.castShadow = basin.receiveShadow = true; scene.add(basin);
  const waterMat = new THREE.MeshStandardMaterial({ color: '#2a4a55', roughness: .04, metalness: .2, normalMap: tex('img/t_rocky_terrain_02_n.jpg', 3, false), normalScale: new THREE.Vector2(.25, .25), envMapIntensity: 1.4 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.25, 48), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = .6; scene.add(water);
  const col_ = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 1.9, 16), stoneMat); col_.position.y = 1; col_.castShadow = true; scene.add(col_);
  const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.2, .1], [1.3, .35], [1.1, .3], [0, .2]].map(p => new THREE.Vector2(p[0], p[1])), 32), stoneMat); bowl.position.y = 1.9; bowl.castShadow = true; scene.add(bowl);
  // water droplets (instanced, animated)
  const DROPS = 260, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 5, 4), new THREE.MeshStandardMaterial({ color: '#cfe8ff', emissive: '#9fc7e6', emissiveIntensity: .6, roughness: .1 }), DROPS); drops.frustumCulled = false; scene.add(drops);
  const dropSeed = Array.from({ length: DROPS }, (_, i) => [Math.random() * TAU, Math.random(), .8 + Math.random() * .5]);
  collide(0, 0, 3.7, 2.5, 0);
  // plaza lamps and benches (Poly Haven)
  const lampLights = [];
  async function plazaProps() {
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16, x = Math.cos(a) * 12.5, z = Math.sin(a) * 12.5; const l = await env('street_lamp_01'); l.position.set(x, 0, z); l.rotation.y = -a; scene.add(l); collide(x, z, .25, 4, 0); const pl = new THREE.PointLight('#ffb36b', 0, 10, 1.6); pl.position.set(x, 3.6, z); scene.add(pl); lampLights.push(pl); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a) * 8.6, z = Math.sin(a) * 8.6; const b = await env('painted_wooden_bench'); b.position.set(x, 0, z); b.rotation.y = -a + Math.PI / 2; scene.add(b); collideBox(b, .05); }
    tick();
  }

  /* ----- stations ----- */
  const STN = {}; // id -> {group, npc, booth:Vector3, info}
  const lecture = id => (window.HSC.L || []).find(l => l.id === id);
  const frameOf = s => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = Math.atan2(s.x, s.z); scene.add(g); return g; }; // local -z faces the plaza
  const worldOf = (g, x, z) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(x, 0, z).applyMatrix4(g.matrixWorld); return v; };
  const placeL = (g, o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const NPCS = { L2: 'Medical_Female_01', L3: 'Male_Adult_05', L4: 'Business_Female_01', L5: 'Male_Adult_01', L6: 'Female_Adult_05', L7: 'Business_Male_01', L8: 'Medical_Male_01', L9: 'Female_Adult_01', L10: 'Medical_Male_01', L11: 'Business_Male_01' };
  const INFO = {
    L2: ['Conventions', ['Sagittal plane: left and right parts. Midsagittal: equal halves.', 'Coronal (frontal; dorsal plane in animals): front and back.', 'Transverse: top and bottom. Watch the planes cut the horse.', 'The bust shows highlight, core shadow, reflected light and cast shadow.']],
    L3: ['Perspective', ['Linear perspective: the lamp avenue converges to a vanishing point on the horizon.', 'The horizon sits at your eye level.', 'Aerial perspective: far hills turn paler, bluer and less detailed (the fog).']],
    L4: ['Typography', ['Giant Garamond letters sit on a red baseline.', 'Green: x-height. Blue: cap height. g and p drop to the descender line.', '1 pt = 1/72 inch; 12 pt = 1 pica; 6 picas = 1 inch.']],
    L5: ['Photography', ['Press C anywhere for camera mode. Scroll = aperture (f-stop). Q/E = focal length.', 'Low f-number: shallow depth of field. High f-number: deep.', 'Telephoto compresses distance; wide angle exaggerates it.']],
    L6: ['Colour', ['Three spotlights: red, green, blue light. Where they overlap: cyan, magenta, yellow, and white in the centre.', 'That is additive (RGB) colour. Ink is subtractive (CMYK).']],
    L7: ['Production', ['Same image, three resolutions. More pixels per inch = finer detail.', 'Print needs about 2 x the line screen: 150 lpi needs 300 ppi.', 'JPEG is lossy; TIFF and PNG are lossless. CMYK has the smallest gamut.']],
    L8: ['Palaeontology', ['Walk the cladogram from the root. Each gate is a shared derived trait.', 'Sharks are the outgroup. Amniotic egg splits mammals from reptiles and birds.', 'Hair groups primates with rodents; two post-orbital fenestrae group crocodiles with dinosaurs and birds.']],
    L9: ['Reproduction', ['Four printing families: relief (raised), intaglio (recessed), planographic (flat), stencil/screen (through).', 'The billboard is a live CMYK halftone. Its cyan screen drifts: watch moiré appear when two angles get close.']],
    L10: ['Microscopy', ['Walk the powers-of-ten path. Eye limit about 0.1 mm.', 'Light microscope limit about 0.2 micrometres (wavelength of light 400 to 700 nm).', 'Electron microscopes resolve far smaller: molecules.']],
    L11: ['Electronic production', ['Pixel circle vs vector circle: zoom in and the pixels stair-step; the vector stays smooth.', 'The wall counts in binary: 8 bits = 1 byte = 256 values.', '24-bit colour = 8 bits each for R, G, B = 16,777,216 colours.']]
  };
  const dyn = []; // per-frame demo updates
  const npcs = [];
  async function buildStation(s) {
    const g = frameOf(s), id = s.id, [name, lines] = INFO[id], L = lecture(id);
    const b = board(`${id} · ${name}`, lines, 3.2); placeL(g, b, -4.6, -7.4, 0, 2.2 + b.userData.h / 2); const bw = worldOf(g, -4.6, -7.4); collide(bw.x, bw.z, .4, 3, 0);
    const npc = await person(NPCS[id], PEOPLE[NPCS[id]][0] === 'f' ? 1.67 : 1.79);
    placeL(g, npc.root, 0, -5.5, Math.PI); npc.mixer.update(Math.random() * 5); npcs.push(npc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1.05, 48), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: .8 })); ring.rotation.x = -Math.PI / 2; placeL(g, ring, 0, -6.8, 0, .03); dyn.push(t => { ring.material.opacity = .45 + .35 * Math.sin(t * 3); });
    const booth = worldOf(g, 0, -6.8); const nw = worldOf(g, 0, -5.5); collide(nw.x, nw.z, .35, 2, 0);
    STN[id] = { g, npc, booth, name, L };
    await (DEMO[id] || (async () => { }))(g, s);
    tick();
  }
  const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .6 }, o));
  const DEMO = {
    async L2(g) {
      const horse = fit(await env('horse_statue_01'), 2.4); const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 1.4), stoneMat); plinth.castShadow = plinth.receiveShadow = true;
      placeL(g, plinth, 2.5, 1.5, 0, .5); placeL(g, horse, 2.5, 1.5, Math.PI / 2, 1); const pw = worldOf(g, 2.5, 1.5); collide(pw.x, pw.z, 1.5, 2, 0);
      horse.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(horse), hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
      const planes = [['Sagittal', '#3d7fb8', new THREE.Euler(0, g.rotation.y + Math.PI / 2, 0)], ['Dorsal (coronal)', '#3fae6a', new THREE.Euler(Math.PI / 2, 0, 0)], ['Transverse', '#d0504a', new THREE.Euler(0, g.rotation.y, 0)]];
      const pm = planes.map(([n, c, e]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false })); m.rotation.copy(e); m.position.copy(hc); scene.add(m); return m; });
      const lab = board('Plane: Sagittal', ['Head-to-tail cut: left and right parts.'], 1.6, '#3d7fb8'); placeL(g, lab, 2.5, -0.4, 0, 2.5); let cur = -1;
      dyn.push(t => { const i = Math.floor(t / 4) % 3, ph = (t % 4) / 4; pm.forEach((m, k) => m.visible = k === i);
        const axis = [new THREE.Vector3(Math.cos(g.rotation.y), 0, -Math.sin(g.rotation.y)), new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y))][i];
        const span = [hs.z || .6, hs.y, hs.x][i] * .9; pm[i].position.copy(hc).addScaledVector(axis, (Math.sin(ph * TAU)) * span * .5);
        if (i !== cur) { cur = i; const txt = [['Plane: Sagittal', 'Head-to-tail cut: left and right parts. Through the midline = midsagittal.', '#3d7fb8'], ['Plane: Dorsal (coronal)', 'Parallel to the back: dorsal and ventral parts. In humans: coronal, front and back.', '#3fae6a'], ['Plane: Transverse', 'Across the body: cranial and caudal parts.', '#d0504a']][i]; relabel(lab, txt[0], [txt[1]], 1.6, txt[2]); } });
      const bust = fit(await env('marble_bust_01'), .75); const ped = new THREE.Mesh(new THREE.CylinderGeometry(.3, .35, 1.1, 20), M('#ddd8cf')); ped.castShadow = ped.receiveShadow = true;
      placeL(g, ped, -2.6, 1.8, 0, .55); placeL(g, bust, -2.6, 1.8, Math.PI, 1.1); const bw = worldOf(g, -2.6, 1.8); collide(bw.x, bw.z, .45, 2, 0);
      const spot = new THREE.SpotLight('#fff2dd', 30, 6, .5, .4, 1.5); spot.castShadow = true; spot.shadow.mapSize.set(512, 512); scene.add(spot); spot.target.position.set(bw.x, 1.45, bw.z); scene.add(spot.target);
      dyn.push(t => { const a = t * .5; spot.position.set(bw.x + Math.cos(a) * 1.6, 2.6, bw.z + Math.sin(a) * 1.6); });
    },
    async L3(g) {
      for (let i = 0; i < 9; i++) for (const sx of [-2.4, 2.4]) { const l = await env('street_lamp_01'); const z = 2 + i * 4; placeL(g, l, sx, z, sx < 0 ? Math.PI / 2 : -Math.PI / 2, 0); const w = worldOf(g, sx, z); collide(w.x, w.z, .25, 4); }
      const road = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 38), M('#3b3a38', { roughness: .95, map: tex('img/t_rocky_terrain_02.jpg', 6) })); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; placeL(g, road, 0, 19, 0, .04);
      const line = new THREE.Mesh(new THREE.PlaneGeometry(.12, 38), M('#e8d27a', { emissive: '#e8d27a', emissiveIntensity: .2 })); line.rotation.x = -Math.PI / 2; placeL(g, line, 0, 19, 0, .05);
      const b2 = board('Stand at the start and look down the road', ['Parallel lines converge to one vanishing point (one-point perspective).', 'Equal lamp spacing looks shorter as it recedes (foreshortening); lamps shrink (diminution).'], 2.4, '#ffcf4a'); placeL(g, b2, 3.6, -2, -Math.PI / 6, 2.6);
    },
    async L4(g) {
      const m = await import('./vendor/font_garamond.js'); const bin = atob(m.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const font = otParse(u8.buffer), size = 3.2, word = 'Hxgp', glyphs = font.stringToGlyphs(word), upm = font.unitsPerEm, sc = size / upm;
      let x = -font.getAdvanceWidth(word, size) / 2; const grp = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: '#d9c9a8', roughness: .35, metalness: .05, map: tex('img/t_rock_face.jpg', .3) });
      for (const gl_ of glyphs) {
        const p = gl_.getPath(0, 0, size), sp = new THREE.ShapePath();
        for (const c of p.commands) { if (c.type === 'M') sp.moveTo(c.x, -c.y); else if (c.type === 'L') sp.lineTo(c.x, -c.y); else if (c.type === 'Q') sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y); else if (c.type === 'C') sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y); }
        const shapes = sp.toShapes(false);
        const geo = new THREE.ExtrudeGeometry(shapes, { depth: .45, bevelEnabled: true, bevelThickness: .03, bevelSize: .02, bevelSegments: 2, curveSegments: 8 });
        const me = new THREE.Mesh(geo, mat); me.castShadow = me.receiveShadow = true; me.position.x = x; grp.add(me); x += gl_.advanceWidth * sc;
      }
      const lift = -font.charToGlyph('p').getBoundingBox().y1 * sc + .1; grp.position.set(0, lift, 6); grp.rotation.y = Math.PI; g.add(grp);
      const xh = (font.tables.os2.sxHeight || 400) * sc, cap = (font.tables.os2.sCapHeight || 650) * sc, desc = font.charToGlyph('p').getBoundingBox().y1 * sc;
      [[0, '#d0504a', 'Baseline'], [xh, '#2f9e63', 'x-height'], [cap, '#2b7bb9', 'Cap height'], [desc, '#c27a1d', 'Descender']].forEach(([y, c, n]) => { const bar = new THREE.Mesh(new THREE.BoxGeometry(9, .05, .05), M(c, { emissive: c, emissiveIntensity: 1.4 })); placeL(g, bar, 0, 5.75, 0, lift + y); const lb = board(n, [], .9, c); lb.children[0].children.filter(o => o.geometry?.type === 'CylinderGeometry').forEach(o => o.visible = false); placeL(g, lb, 5.3, 5.75, 0, lift + y + .15); });
      const w = worldOf(g, 0, 6.2); collide(w.x, w.z, 4.4, 4);
      const shelf = await env('wooden_bookshelf_worn'); placeL(g, shelf, 4.5, -1, -Math.PI / 2); const sw = worldOf(g, 4.5, -1); collide(sw.x, sw.z, .7, 2.2, 0);
    },
    async L5(g) {
      const tbl = await env('wooden_table_02'); placeL(g, tbl, 2.2, -2.8, 0); const cam_ = fit(await env('vintage_video_camera'), .42); placeL(g, cam_, 2.2, -2.8, Math.PI, .8);
      const tw = worldOf(g, 2.2, -2.8); collide(tw.x, tw.z, .7, 1, 0);
      const extras = ['Female_Adult_05', 'Business_Male_01', 'Female_Adult_01']; for (let i = 0; i < 3; i++) { const p = await person(extras[i], i === 1 ? 1.8 : 1.66); placeL(g, p.root, (i - 1) * 1.6, 3 + i * 4, Math.PI + (i - 1) * .3); p.mixer.update(i * 3); npcs.push(p); const w = worldOf(g, (i - 1) * 1.6, 3 + i * 4); collide(w.x, w.z, .3, 2, 0); }
    },
    async L6(g) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, .06, 64), M('#f4f1ea', { roughness: .9 })); disc.receiveShadow = true; placeL(g, disc, 0, 2.5, 0, .03);
      const cols = ['#ff2020', '#20ff40', '#2040ff']; const sp = cols.map((c, i) => { const s = new THREE.SpotLight(c, 220, 12, .32, .35, 1.2); s.castShadow = true; s.shadow.mapSize.set(512, 512); scene.add(s, s.target); return s; });
      const ctr = worldOf(g, 0, 2.5); const ped = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.2, 8), M('#555')); placeL(g, ped, 0, 2.5, 0, 1.1); const blk = new THREE.Mesh(new THREE.BoxGeometry(.25, .9, .25), M('#eee')); placeL(g, blk, .6, 2.9, 0, .45);
      dyn.push(t => sp.forEach((s, i) => { const a = i / 3 * TAU + t * .25, r = .9 + .35 * Math.sin(t * .7); s.position.set(ctr.x + Math.cos(a) * 3.2, 5.5, ctr.z + Math.sin(a) * 3.2); s.target.position.set(ctr.x + Math.cos(a) * r * .55, 0, ctr.z + Math.sin(a) * r * .55); }));
      collide(ctr.x, ctr.z, .2, 2, 0);
    },
    async L7(g) {
      const img = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.src = 'img/p_342_1.jpg'; });
      [[40, '72 ppi (screen)'], [90, '150 ppi'], [400, '300 ppi (print: 2 x 150 lpi)']].forEach(([w, n], i) => {
        const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * .53); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false;
        const fr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.28), new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .35, roughness: .8 }));
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.42, .08), M('#202022')); back.position.z = -.05; const gg = new THREE.Group(); gg.add(back, fr); const lb = board(n, [], 1.4); lb.children[0].children.filter(o => o.geometry?.type === 'CylinderGeometry').forEach(o => o.visible = false); lb.position.set(0, -1.05, 0); lb.rotation.y = Math.PI; gg.add(lb);
        placeL(g, gg, (1 - i) * 2.9, 1.5, Math.PI, 2.2); const w_ = worldOf(g, (i - 1) * 2.9, 1.5); collide(w_.x, w_.z, .4, 3, 0);
      });
    },
    async L8(g) {
      const path = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1), m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, len), M('#b9a47f', { map: tex('img/t_brown_mud_leaves_01.jpg', 1), roughness: 1 })); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(x2 - x1, z2 - z1); m.receiveShadow = true; placeL(g, m, (x1 + x2) / 2, (z1 + z2) / 2, 0, .05); };
      const gate = (x, z, txt, c) => { const a = new THREE.Mesh(new THREE.TorusGeometry(1.1, .08, 8, 24, Math.PI), M(c, { emissive: c, emissiveIntensity: .8 })); placeL(g, a, x, z, 0, 0); const b = board(txt, [], 1.3, c); b.children[0].children.filter(o => o.geometry?.type === 'CylinderGeometry').forEach(o => o.visible = false); placeL(g, b, x, z, 0, 1.55); };
      const tip = async (x, z, txt, extra) => { const b = board(txt, extra ? [extra] : [], 1.5, '#ffcf4a'); placeL(g, b, x, z, 0, 1.8 + b.userData.h / 2); const w = worldOf(g, x, z); collide(w.x, w.z, .25, 2, 0); };
      path(0, 0, 0, 16); gate(0, 1, 'Vertebrae (all)', '#8fd0ff');
      path(0, 3, -4, 4); await tip(-4.6, 4.2, 'Sharks', 'Outgroup');
      const shark = fit(await env('bronze_shark_statue'), 1); placeL(g, shark, -4.6, 3, 0, 0);
      gate(0, 4.5, 'Bony skeleton', '#7ec27e'); path(0, 6, 4, 7); await tip(4.6, 7.2, 'Ray-finned fish');
      gate(0, 8, 'Four limbs', '#d3b25c'); path(0, 9.5, -4, 10.5); await tip(-4.6, 10.7, 'Amphibians');
      gate(0, 11.5, 'Amniotic egg', '#e08b5a'); path(0, 13, -3, 15.5); path(0, 13, 3, 15.5);
      gate(-1.6, 14.3, 'Hair', '#c58bd8'); path(-3, 15.5, -5, 17.5); path(-3, 15.5, -1.4, 18); await tip(-5.5, 18, 'Primates'); await tip(-1.2, 18.6, 'Rodents and rabbits');
      gate(1.6, 14.3, 'Two post-orbital fenestrae', '#e06b6b'); path(3, 15.5, 1.4, 18); path(3, 15.5, 5, 17.5); await tip(1.2, 18.6, 'Crocodiles'); await tip(5.5, 18, 'Dinosaurs and birds');
      const rk = await env('rock_moss_set_01'); placeL(g, rk, 7.5, 2, 0); const tr = await env('dead_tree_trunk'); placeL(g, tr, -7, 8, .6); const rw = worldOf(g, 7.5, 2); collide(rw.x, rw.z, 3, 1.5, 0);
    },
    async L9(g) {
      const blocks = [['Relief', 'raised areas take ink'], ['Intaglio', 'ink sits in recessed lines'], ['Planographic', 'flat: grease vs water'], ['Stencil / screen', 'ink passes through openings']];
      blocks.forEach(([n, d], i) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, .9, 1.1), M('#6b5a48', { map: bark })); base.castShadow = base.receiveShadow = true; placeL(g, base, -4.2 + i * 2.8, -2, 0, .45);
        const top = new THREE.Group(); const ink = M('#111', { roughness: .3 }), plate = M('#b8b2a6', { roughness: .5, metalness: .4 });
        if (i === 0) { top.add(new THREE.Mesh(new THREE.BoxGeometry(1, .06, 1), plate)); for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.18, .12, .8), ink); r.position.set(-.3 + k * .3, .09, 0); top.add(r); } }
        if (i === 1) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, .12, 1), plate); top.add(p); for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.08, .02, .8), ink); r.position.set(-.3 + k * .3, .055, 0); top.add(r); } }
        if (i === 2) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, .08, 1), M('#c9c4b4', { roughness: .9 })); top.add(p); const r = new THREE.Mesh(new THREE.CircleGeometry(.3, 32), ink); r.rotation.x = -Math.PI / 2; r.position.y = .041; top.add(r); }
        if (i === 3) { const fr = new THREE.Mesh(new THREE.TorusGeometry(.5, .04, 4, 4), M('#888')); fr.rotation.x = Math.PI / 2; fr.rotation.z = Math.PI / 4; top.add(fr); const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.66, .66), new THREE.MeshStandardMaterial({ color: '#e7e1d2', transparent: true, opacity: .55, side: THREE.DoubleSide })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = .02; top.add(mesh); const hole = new THREE.Mesh(new THREE.RingGeometry(.12, .2, 4), ink); hole.rotation.x = -Math.PI / 2; hole.position.y = .03; top.add(hole); }
        top.traverse(o => { if (o.isMesh) o.castShadow = true; }); placeL(g, top, -4.2 + i * 2.8, -2, 0, .93);
        const lb = board(n, [d], 1.3); placeL(g, lb, -4.2 + i * 2.8, -2.7, 0, 1.6 + lb.userData.h / 2); const w = worldOf(g, -4.2 + i * 2.8, -2); collide(w.x, w.z, .7, 1, 0);
      });
      const t = tex('img/p_141_0.jpg', 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1);
      const mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(CMYKHalftoneShader.uniforms), vertexShader: CMYKHalftoneShader.vertexShader, fragmentShader: CMYKHalftoneShader.fragmentShader });
      mat.uniforms.tDiffuse.value = t; mat.uniforms.plates.value = new THREE.Vector4(1, 1, 1, 1); mat.uniforms.width.value = 1200; mat.uniforms.height.value = 860; mat.uniforms.radius.value = 9; mat.uniforms.rotK.value = 45 * D2R; mat.uniforms.rotM.value = 75 * D2R; mat.uniforms.rotY.value = 90 * D2R;
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.3), mat); const fr = new THREE.Mesh(new THREE.BoxGeometry(6.3, 4.6, .2), M('#1c1c1e')); fr.position.z = -.11; const hb = new THREE.Group(); hb.add(fr, bb);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.2, 3, .2), M('#1c1c1e')); p.position.set(s * 2.6, -3.6, -.1); p.castShadow = true; hb.add(p); }
      placeL(g, hb, 0, 5, Math.PI, 5.1); const bw = worldOf(g, 0, 5); collide(bw.x, bw.z, 3.2, 2, 0);
      const lab = board('C 105° M 75° Y 90° K 45°', [], 2.4, '#00aeef'); lab.children[0].children.filter(o => o.geometry?.type === 'CylinderGeometry').forEach(o => o.visible = false); placeL(g, lab, 0, 4.9, 0, 2.55);
      let last = -1;
      dyn.push(tt => { const c = 105 - 60 * (.5 - .5 * Math.cos(tt * .12)); mat.uniforms.rotC.value = c * D2R; const ci = Math.round(c); if (Math.abs(ci - last) >= 3) { last = ci; relabel(lab, `C ${ci}° M 75° Y 90° K 45°${Math.abs(ci - 45) < 12 || Math.abs(ci - 75) < 12 ? '  (moiré!)' : ''}`, [], 2.4, '#00aeef'); } });
      const vice = await env('bench_vice_01'); fit(vice, .5); const tbl = await env('wooden_picnic_table'); placeL(g, tbl, 5.8, 1.2, Math.PI / 2); placeL(g, vice, 5.8, 1.2, 0, .75); const tw = worldOf(g, 5.8, 1.2); collide(tw.x, tw.z, 1.5, 1, 0);
    },
    async L10(g) {
      const tbl = await env('wooden_table_02'); placeL(g, tbl, -2.2, -2.8, 0); const mic = fit(await env('vintage_microscope'), .5); placeL(g, mic, -2.2, -2.8, Math.PI, .8); const tw = worldOf(g, -2.2, -2.8); collide(tw.x, tw.z, .7, 1, 0);
      const steps = [['1 m', 'A person: 1.7 m', 1.0], ['1 mm', 'A flea (Hooke, Micrographia 1665)', .82], ['0.1 mm', 'Naked-eye limit', .68], ['10 µm', 'A cell (cork cells, Hooke)', .55], ['1 µm', 'A mitochondrion; bacteria', .44], ['0.2 µm', 'Light microscope limit (wavelength 400 to 700 nm)', .34], ['10 nm', 'Cristae membranes: electron microscope only', .25], ['0.1 nm', 'Atoms: STM / best EM', .17]];
      steps.forEach(([n, d, h], i) => { const z = 1 + i * 2.4; const col = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, h * 3, 12), M(i < 3 ? '#5aa0d8' : i < 6 ? '#7ec27e' : '#e08b5a', { emissive: i === 5 ? '#ffcf4a' : '#000', emissiveIntensity: i === 5 ? 1.5 : 0 })); placeL(g, col, 1.4, z, 0, h * 1.5); const b = board(n, [d], 1.5, i === 5 ? '#ffcf4a' : '#8fd0ff'); b.children[0].children.filter(o => o.geometry?.type === 'CylinderGeometry').forEach(o => o.visible = false); placeL(g, b, -.2, z, Math.PI / 2, 1.4); const w = worldOf(g, 1.4, z); collide(w.x, w.z, .2, 3, 0); });
    },
    async L11(g) {
      const R0 = 1.6, n = 15, cube = new THREE.BoxGeometry(.22, .22, .22), mat = M('#2b7bb9', { emissive: '#1a4f7a', emissiveIntensity: .5 });
      const px = new THREE.InstancedMesh(cube, mat, n * n); let k = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i - n / 2 + .5) * .22, y = (j - n / 2 + .5) * .22, r = Math.hypot(x, y); if (Math.abs(r - R0 * .62) < .13) { m4.makeTranslation(x, y, 0); px.setMatrixAt(k++, m4); } } px.count = k; px.castShadow = true; placeL(g, px, -2.6, 2.5, 0, 2.2);
      const vec = new THREE.Mesh(new THREE.TorusGeometry(R0 * .62, .09, 16, 128), M('#d0504a', { emissive: '#7a1d17', emissiveIntensity: .5 })); vec.castShadow = true; placeL(g, vec, 2.6, 2.5, 0, 2.2);
      const l1 = board('Pixels (raster)', ['Stair-steps up close.'], 1.4), l2 = board('Vector (Bézier)', ['Smooth at any size.'], 1.4); placeL(g, l1, -2.6, 2.3, 0, 1.2 + l1.userData.h / 2); placeL(g, l2, 2.6, 2.3, 0, 1.2 + l2.userData.h / 2);
      const bulbs = []; for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), M('#333', { emissive: '#ffcf4a', emissiveIntensity: 0 })); placeL(g, b, -2.45 + i * .7, 6.5, 0, 1.6); bulbs.push(b); }
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.6, .3), M('#2a2a2e')); placeL(g, wall, 0, 6.8, 0, 1.3); const ww = worldOf(g, 0, 6.8); collide(ww.x, ww.z, 3.2, 2.6, 0);
      const lab = board('00000000 = 0', [], 1.9, '#ffcf4a'); lab.children[0].children.filter(o => o.geometry?.type === 'CylinderGeometry').forEach(o => o.visible = false); placeL(g, lab, 0, 6.6, 0, 2.55); let lastV = -1;
      dyn.push(t => { const v = Math.floor(t * 2) % 256; if (v === lastV) return; lastV = v; bulbs.forEach((b, i) => b.material.emissiveIntensity = (v >> (7 - i)) & 1 ? 4 : 0); relabel(lab, `${v.toString(2).padStart(8, '0')} = ${v}`, [], 1.9, '#ffcf4a'); });
      [-2.6, 2.6].forEach(x => { const w = worldOf(g, x, 2.5); collide(w.x, w.z, 1.2, 3, 0); });
    }
  };

  /* ----- player ----- */
  const P = { pos: new THREE.Vector3(0, 0, 9), vel: new THREE.Vector2(), yaw: Math.PI, y: 0, vy: 0, dist: 0 };
  let player = null;
  const camS = { yaw: Math.PI, pitch: .22, d: 4.6 };
  const keys = {};
  let locked = false, mode = 'play', photo = { N: 2.8, f: 50 };

  /* ----- audio (spatialized) ----- */
  const listener = new THREE.AudioListener(); cam.add(listener); scene.add(cam);
  let A = null; const buffers = {}, stepPool = [];
  async function audio() {
    const m = await import('./vendor/audio.js'); A = m.A; const ctx = listener.context;
    await Promise.all(Object.entries(A).map(async ([k, b64]) => { const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); buffers[k] = await ctx.decodeAudioData(u8.buffer); }));
    const wind = new THREE.Audio(listener); wind.setBuffer(buffers.wind); wind.setLoop(true); wind.setVolume(.22); wind.play();
    const fount = new THREE.PositionalAudio(listener); fount.setBuffer(buffers.water); fount.setLoop(true); fount.setRefDistance(3); fount.setRolloffFactor(1.6); fount.setVolume(.9); fount.position.set(0, 1, 0); scene.add(fount); fount.play();
    seed = 21; for (let i = 0; i < 6; i++) { const t = trees[Math.floor(rnd() * trees.length)]; if (!t) continue; const b = new THREE.PositionalAudio(listener); b.setBuffer(buffers.birds); b.setLoop(true); b.setRefDistance(7); b.setRolloffFactor(1.2); b.setVolume(.7); b.position.set(t[0], t[1] + 5, t[2]); scene.add(b); b.offset = rnd() * 25; b.play(); }
    for (let i = 0; i < 4; i++) { const s = new THREE.PositionalAudio(listener); s.setRefDistance(2); s.setVolume(.55); stepPool.push(s); }
  }
  let stepI = 0, foot = 0;
  function footstep() { if (!stepPool.length || !player) return; const s = stepPool[stepI++ % stepPool.length], sp = splatAt(P.pos.x, P.pos.z), kind = sp[3] > .5 ? 'Stone' : 'Sand', side = foot++ % 2 ? 'L' : 'R', n = 1 + Math.floor(Math.random() * 3); const buf = buffers[`step_${kind}${side}${n}`]; if (!buf) return; if (s.isPlaying) s.stop(); s.setBuffer(buf); s.setPlaybackRate(.92 + Math.random() * .16); player.root.add(s); s.play(); }

  /* ----- input ----- */
  const onKey = (e, d) => {
    if (!alive()) return detach(); if (q('[data-start]').style.display !== 'none') return; if (mode === 'menu') { if (d && (e.code === 'KeyM' || e.code === 'Escape') && q('[data-map2]').style.display === 'flex') toggleMap(); return; }
    const k = e.code; keys[k] = d;
    if (!d) return;
    if (k === 'KeyE' && mode === 'play' && near) openPanel(near);
    else if (k === 'KeyC') { if (mode === 'play') { mode = 'photo'; bokeh.enabled = true; q('[data-photo]').style.display = 'block'; } else if (mode === 'photo') { mode = 'play'; bokeh.enabled = false; q('[data-photo]').style.display = 'none'; } }
    else if (k === 'KeyM') toggleMap();
    else if (k === 'KeyT') { tIdx = (tIdx + 1) % TIMES.length; W.t = tIdx; store(W); setTime(); toast('Time: ' + TIMES[tIdx][4]); }
    else if (k === 'KeyF') { (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.())?.catch?.(() => { }); }
    else if (mode === 'photo' && k === 'KeyQ') photo.f = clamp(photo.f - 8, 16, 200);
    else if (mode === 'photo' && k === 'KeyE') photo.f = clamp(photo.f + 8, 16, 200);
    else if (mode === 'photo' && k === 'Space') { const fl = q('[data-flash]'); fl.style.transition = 'none'; fl.style.opacity = .9; requestAnimationFrame(() => { fl.style.transition = 'opacity .5s'; fl.style.opacity = 0; }); }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault();
  };
  const kd = e => onKey(e, true), ku = e => onKey(e, false);
  const mm = e => { if (!alive()) return detach(); if (locked || drag) { camS.yaw -= e.movementX * .0028; camS.pitch = clamp(camS.pitch + e.movementY * .0022, -.35, 1.1); } };
  let drag = false;
  cv.addEventListener('mousedown', () => { if (mode === 'menu') return; if (cv.requestPointerLock) cv.requestPointerLock(); else drag = true; cv.focus(); });
  addEventListener('mouseup', () => drag = false);
  const plc = () => { locked = document.pointerLockElement === cv; };
  cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'photo') { const st = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22]; let i = st.indexOf(photo.N); i = clamp(i + (e.deltaY > 0 ? 1 : -1), 0, st.length - 1); photo.N = st[i]; } else camS.d = clamp(camS.d + e.deltaY * .004, 2.2, 11); }, { passive: false });
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('mousemove', mm); document.addEventListener('pointerlockchange', plc);
  function detach() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('mousemove', mm); document.removeEventListener('pointerlockchange', plc); try { listener.context.close(); } catch (e) { } R.dispose(); }

  /* ----- quiz panel ----- */
  let near = null;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function openPanel(id) {
    mode = 'menu'; document.exitPointerLock?.(); Object.keys(keys).forEach(k => keys[k] = false);
    const st = STN[id], L = st.L, qs = shuffle(L.mcq.slice()).slice(0, 3); let i = 0, right = 0;
    const pan = q('[data-panel]'); pan.style.display = 'flex';
    const npcName = PEOPLE[NPCS[id]][1].replace(/ \(.*\)/, '');
    const show = () => {
      if (i === qs.length) { const ok = right === qs.length; if (ok) { W.stamps = W.stamps || {}; W.stamps[id] = 1; store(W); }
        pan.innerHTML = `<div style="background:#16181c;border:1px solid #fff2;border-radius:14px;padding:20px;max-width:520px"><div style="font-size:12px;opacity:.7">${id} · ${esc(L.title)}</div><h3 style="margin:.3em 0">${ok ? 'Stamp earned.' : `${right}/3. Not yet.`}</h3><p style="opacity:.85">${ok ? 'All three right. On to the next district.' : 'You need all three. Read the explanations, then try a new set.'}</p><div class="row"><button class="btn pri" data-x>Back to the world</button>${ok ? '' : '<button class="btn" data-r>New set</button>'}<a class="btn" href="#l${L.num}" data-lec>Open Lecture ${L.num}</a></div></div>`;
        pan.querySelector('[data-x]').onclick = close; pan.querySelector('[data-r]')?.addEventListener('click', () => { close(); openPanel(id); }); pan.querySelector('[data-lec]').onclick = () => close(); hud(); return; }
      const m = qs[i], opts = shuffle([m[1], m[2], m[3], m[4]]);
      pan.innerHTML = `<div style="background:#16181c;border:1px solid #fff2;border-radius:14px;padding:20px;max-width:560px;width:92%"><div style="font-size:12px;opacity:.7">${esc(npcName)} · ${id} ${esc(st.name)} · question ${i + 1} of 3</div><h3 style="margin:.4em 0 .8em;line-height:1.35">${esc(m[0])}</h3><div style="display:grid;gap:8px">${opts.map(o => `<button class="btn" data-o style="text-align:left">${esc(o)}</button>`).join('')}</div><p data-ex style="opacity:.85;min-height:1.4em;margin-top:10px"></p><div class="row"><button class="btn pri" data-n style="display:none">Next</button><button class="btn" data-x>Leave</button></div></div>`;
      pan.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const ok = b.textContent === m[1]; if (ok) right++; pan.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (x.textContent === m[1]) x.style.outline = '2px solid #3fae6a'; }); if (!ok) b.style.outline = '2px solid #d0504a'; pan.querySelector('[data-ex]').textContent = (ok ? 'Right. ' : 'Not quite. ') + m[5]; pan.querySelector('[data-n]').style.display = ''; });
      pan.querySelector('[data-n]').onclick = () => { i++; show(); }; pan.querySelector('[data-x]').onclick = close;
    };
    const close = () => { pan.style.display = 'none'; mode = 'play'; cv.focus(); };
    show();
  }
  function toggleMap() {
    const m = q('[data-map2]'); if (m.style.display === 'flex') { m.style.display = 'none'; mode = 'play'; return; }
    mode = 'menu'; document.exitPointerLock?.(); m.style.display = 'flex';
    m.innerHTML = `<div style="background:#16181c;border-radius:14px;padding:16px;text-align:center"><canvas width="460" height="460" style="width:min(460px,80vw);border-radius:50%;background:#2a3324"></canvas><p style="opacity:.8;margin:.6em 0 0">Click a district to fast-travel. M to close.</p></div>`;
    const c = m.querySelector('canvas'), x = c.getContext('2d'); drawMap(x, 460, 2.6, true);
    c.onclick = e => { const r = c.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 460 - 230, mz = (e.clientY - r.top) / r.height * 460 - 230, s = 230 / 160; for (const st of ST) { if (Math.hypot(st.x * s - mx, st.z * s - mz) < 22) { const b = STN[st.id]?.booth; if (b) { const dx = -b.x, dz = -b.z, l = Math.hypot(dx, dz); P.pos.set(b.x + dx / l * 2.2, 0, b.z + dz / l * 2.2); P.y = heightAt(P.pos.x, P.pos.z); P.yaw = Math.atan2(-dx, -dz); camS.yaw = Math.atan2(dx, dz); camS.pitch = .18; P.vel.set(0, 0); lodUpdate(P.pos.x, P.pos.z); } m.style.display = 'none'; mode = 'play'; } } };
  }
  function drawMap(x, S, zoom, big) {
    const s = S / 2 / (big ? 160 : 70), cx = S / 2, ox = big ? 0 : P.pos.x, oz = big ? 0 : P.pos.z;
    x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(cx, cx, cx, 0, TAU); x.clip(); x.fillStyle = '#2c3528'; x.fillRect(0, 0, S, S);
    x.strokeStyle = '#a58c62'; x.lineWidth = 3; ST.forEach(st => { x.beginPath(); x.moveTo(cx - ox * s, cx - oz * s); x.lineTo(cx + (st.x - ox) * s, cx + (st.z - oz) * s); x.stroke(); });
    x.fillStyle = '#9a9a92'; x.beginPath(); x.arc(cx - ox * s, cx - oz * s, 15 * s, 0, TAU); x.fill();
    if (big) { x.fillStyle = '#1e2a1a'; trees.forEach(t => { x.fillRect(cx + t[0] * s - 1, cx + t[2] * s - 1, 2, 2); }); }
    ST.forEach(st => { const X = cx + (st.x - ox) * s, Z = cx + (st.z - oz) * s, got = W.stamps?.[st.id]; x.fillStyle = got ? '#ffcf4a' : '#e9e9e9'; x.beginPath(); x.arc(X, Z, big ? 18 : 9, 0, TAU); x.fill(); x.fillStyle = '#111'; x.font = `700 ${big ? 13 : 9}px Inter,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(st.id, X, Z); });
    const X = cx + (P.pos.x - ox) * s, Z = cx + (P.pos.z - oz) * s; x.translate(X, Z); x.rotate(-P.yaw + Math.PI); x.fillStyle = '#ff5a3c'; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 7); x.lineTo(-6, 7); x.closePath(); x.fill();
    x.restore();
  }
  let toastT = 0; const toast = s => { const p = q('[data-prompt]'); p.textContent = s; p.style.display = 'block'; toastT = 2; };
  function hud() {
    q('[data-stamps]').innerHTML = LECS.map(id => `<span style="font:700 10px Inter;padding:3px 5px;border-radius:5px;background:${W.stamps?.[id] ? '#ffcf4a' : '#ffffff22'};color:${W.stamps?.[id] ? '#111' : '#fff'}">${id}</span>`).join('');
    const got = LECS.filter(id => W.stamps?.[id]).length;
    q('[data-obj]').textContent = got === 10 ? 'All 10 stamps. You walked the whole course.' : `Stamps ${got}/10. Next: ${LECS.find(id => !W.stamps?.[id])}. Press M for the map.`;
  }

  /* ----- build everything ----- */
  const tasks = [plazaProps(), ...ST.map(buildStation),
    instFromEnv('namaqualand_boulder_02', 8).then(r => { rockNear = r; tick(); }),
    instFromEnv('fern_02', 28).then(r => { fernIM = r; r.forEach(m => m.castShadow = false); tick(); })];
  person(who, PEOPLE[who][0] === 'f' ? 1.67 : 1.79).then(p => { player = p; scene.add(p.root); ['Walk', 'Run'].forEach(n => { p.acts[n].play(); p.acts[n].setEffectiveWeight(0); }); tick(); });
  await Promise.all(tasks);
  while (!player) await new Promise(r => setTimeout(r, 50));
  lodUpdate(P.pos.x, P.pos.z); hud();
  const go = q('[data-enter]'); go.disabled = false; go.textContent = 'Enter the world';
  go.onclick = async () => {
    if (player && W.who !== who) { scene.remove(player.root); player = await person(who, PEOPLE[who][0] === 'f' ? 1.67 : 1.79); scene.add(player.root); ['Walk', 'Run'].forEach(n => { player.acts[n].play(); player.acts[n].setEffectiveWeight(0); }); }
    W.who = who; store(W); q('[data-start]').style.display = 'none'; q('[data-hud]').style.display = 'block'; cv.focus(); cv.requestPointerLock?.();
    try { await listener.context.resume(); await audio(); } catch (e) { console.warn('audio', e); }
  };

  /* ----- main loop ----- */
  const clock = new THREE.Clock(); let lodT = 0, t = 0, fpsA = 0, fpsN = 0;
  const ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), dirV = new THREE.Vector3(), mapCtx = q('[data-map]').getContext('2d');
  const RADIUS = .38;
  function resize() { const w = root.clientWidth, h = root.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.5); R.setPixelRatio(dpr); R.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h); bloom.setSize(w * dpr / 2, h * dpr / 2); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(root); resize();

  function move(dt) {
    // input relative to camera yaw
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const run = keys.ShiftLeft || keys.ShiftRight, active = mode === 'play' || mode === 'photo';
    let ix = 0, iz = 0; if (active && (f || s)) { const cy = Math.cos(camS.yaw), sy = Math.sin(camS.yaw); ix = -sy * f + cy * s; iz = -cy * f - sy * s; const l = Math.hypot(ix, iz); ix /= l; iz /= l; }
    const target = (ix || iz) ? (run ? 4.3 : 1.55) : 0;
    // weighted acceleration: heavier start, quicker stop, slower turn when running
    const cur = P.vel.length(), accel = target > cur ? (run ? 5.5 : 4.2) : 9;
    const tvx = ix * target, tvz = iz * target, k = 1 - Math.exp(-accel * dt / Math.max(.6, Math.abs(target - cur) + .6));
    P.vel.x = lerp(P.vel.x, tvx, k); P.vel.y = lerp(P.vel.y, tvz, k);
    let dx = P.vel.x * dt, dz = P.vel.y * dt;
    // collision raycasts (knee + chest, centre + two whiskers), slide along hit normals
    const sp = Math.hypot(dx, dz);
    if (sp > 1e-5) {
      for (let pass = 0; pass < 2; pass++) {
        const len = Math.hypot(dx, dz); if (len < 1e-6) break; dirV.set(dx / len, 0, dz / len);
        let best = null;
        for (const h of [.45, 1.25]) for (const a of [0, .6, -.6]) {
          const d = dirV.clone().applyAxisAngle(YUP, a); ray.set(tmp.set(P.pos.x, P.y + h, P.pos.z), d); ray.far = len + RADIUS;
          const hit = ray.intersectObjects(colliders, false)[0]; if (hit && (!best || hit.distance < best.distance)) best = hit;
        }
        if (!best) break;
        const n = best.face.normal.clone().transformDirection(best.object.matrixWorld); n.y = 0; n.normalize();
        const into = dx * n.x + dz * n.z; if (into < 0) { dx -= into * n.x; dz -= into * n.z; }
        const pen = RADIUS - best.distance; if (pen > 0) { dx += n.x * pen * .5; dz += n.z * pen * .5; }
      }
    }
    P.pos.x = clamp(P.pos.x + dx, -MAP / 2 + 8, MAP / 2 - 8); P.pos.z = clamp(P.pos.z + dz, -MAP / 2 + 8, MAP / 2 - 8);
    // ground probe with a damped spring (weight on landing / slopes)
    const gy = heightAt(P.pos.x, P.pos.z); P.y = lerp(P.y, gy, 1 - Math.exp(-14 * dt));
    const v = P.vel.length();
    if (v > .15) { const want = Math.atan2(P.vel.x, P.vel.y); let dd = want - P.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); P.yaw += dd * (1 - Math.exp(-(run ? 6 : 10) * dt)); }
    // animation: blend weights by speed, playback rate matched to ground speed (root-motion style)
    const wI = clamp(1 - v / .7, 0, 1), wR = clamp((v - 1.7) / 2.2, 0, 1), wW = clamp(1 - wI - wR, 0, 1);
    const a = player.acts; a.Idle.setEffectiveWeight(wI); a.Walk.setEffectiveWeight(wW); a.Run.setEffectiveWeight(wR);
    a.Walk.timeScale = clamp(v / 1.45, .5, 1.5); a.Run.timeScale = clamp(v / 3.9, .7, 1.3);
    player.root.position.set(P.pos.x, P.y, P.pos.z); player.root.rotation.y = P.yaw;
    // footsteps from distance travelled (stride ~0.75 m walk, 1.25 m run)
    P.dist += v * dt; const stride = v > 2.6 ? 1.25 : .75; if (P.dist > stride) { P.dist = 0; if (v > .4) footstep(); }
  }
  function camera(dt) {
    const tgt = tmp.set(P.pos.x, P.y + 1.55, P.pos.z);
    const d = mode === 'photo' ? 1.6 : camS.d, cp = Math.cos(camS.pitch);
    const want = new THREE.Vector3(tgt.x + Math.sin(camS.yaw) * cp * d, tgt.y + Math.sin(camS.pitch) * d, tgt.z + Math.cos(camS.yaw) * cp * d);
    if (mode === 'photo') { const side = new THREE.Vector3(Math.cos(camS.yaw), 0, -Math.sin(camS.yaw)); want.addScaledVector(side, .55); }
    // camera collision: pull in if a collider sits between head and camera
    const dir = want.clone().sub(tgt), L = dir.length(); dir.normalize(); ray.set(tgt, dir); ray.far = L; const h = ray.intersectObjects(colliders, false)[0];
    if (h) want.copy(tgt).addScaledVector(dir, Math.max(.6, h.distance - .25));
    want.y = Math.max(want.y, heightAt(want.x, want.z) + .3);
    cam.position.lerp(want, 1 - Math.exp(-12 * dt));
    const look = tgt.clone(); if (mode === 'photo') look.add(new THREE.Vector3(-Math.sin(camS.yaw), 0, -Math.cos(camS.yaw)).multiplyScalar(5));
    cam.lookAt(look);
    const fl = mode === 'photo' ? photo.f : 30; cam.fov = lerp(cam.fov, 2 * Math.atan(12 / fl) / D2R, 1 - Math.exp(-8 * dt)); cam.updateProjectionMatrix();
    if (mode === 'photo') {
      ray.setFromCamera(new THREE.Vector2(0, 0), cam); ray.far = 200; const hit = ray.intersectObjects([terrain, ...colliders.filter(c => c.position.distanceTo(cam.position) < 60)], false)[0];
      const s = hit ? hit.distance : 30, fm = photo.f / 1000; bokeh.uniforms.focus.value = lerp(bokeh.uniforms.focus.value, s, .2);
      bokeh.uniforms.aperture.value = (photo.f / photo.N) * (fm / Math.max(s - fm, .01)) / 24; bokeh.uniforms.maxblur.value = .03;
      const H = photo.f * photo.f / (photo.N * .03) / 1000, near_ = s * H / (H + s), far_ = s < H ? s * H / (H - s) : Infinity;
      q('[data-pinfo]').innerHTML = `f/${photo.N} · ${photo.f} mm (${photo.f < 24 ? 'fisheye range' : photo.f < 40 ? 'wide' : photo.f <= 58 ? 'normal' : 'telephoto'}) · AF ${s.toFixed(1)} m<br>DoF ${near_.toFixed(1)} m to ${far_ === Infinity ? '∞' : far_.toFixed(1) + ' m'} · scroll aperture · Q/E zoom · Space shutter · C exit`;
    }
  }
  function loop() {
    if (!alive()) { detach(); return; }
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), .05); t += dt; windU.value = t; grade.uniforms.time.value = t;
    if (player && q('[data-start]').style.display === 'none') { move(dt); camera(dt); }
    else { const a = t * .05; cam.position.set(Math.cos(a) * 30, 9, Math.sin(a) * 30); cam.lookAt(0, 2, 0); }
    player?.mixer.update(dt); npcs.forEach(n => n.mixer.update(dt));
    dyn.forEach(f => f(t));
    // sun + shadow frustum follow the player
    const sd = sun.userData.dir; sun.position.set(P.pos.x + sd.x * 80, P.y + sd.y * 80, P.pos.z + sd.z * 80); sun.target.position.set(P.pos.x, P.y, P.pos.z);
    lampLights.forEach(l => l.intensity = tIdx === 2 ? 18 : 0);
    waterMat.normalMap.offset.set(t * .02, t * .013);
    for (let i = 0; i < DROPS; i++) { const [a, o, s] = dropSeed[i], ph = (t * .6 + o) % 1, r = .25 + ph * 1.1 * s; vP.set(Math.cos(a) * r, 2.3 + ph * 1.2 - ph * ph * 2.1, Math.sin(a) * r); m4.makeTranslation(vP.x, vP.y, vP.z); drops.setMatrixAt(i, m4); } drops.instanceMatrix.needsUpdate = true;
    lodT -= dt; if (lodT < 0) { lodT = .5; lodUpdate(P.pos.x, P.pos.z); }
    // interaction
    near = null; let nd = 2.6; for (const id of LECS) { const st = STN[id]; if (!st) continue; const d = Math.hypot(st.booth.x - P.pos.x, st.booth.z - P.pos.z); if (d < nd) { nd = d; near = id; } }
    const pr = q('[data-prompt]'); toastT -= dt;
    if (toastT <= 0) { if (near && mode === 'play') { pr.style.display = 'block'; pr.textContent = `E · Talk to ${PEOPLE[NPCS[near]][1].replace(/ \(.*\)/, '')} (${near} ${STN[near].name})${W.stamps?.[near] ? ' · stamped' : ''}`; } else pr.style.display = 'none'; }
    // NPCs turn to face you when you're close
    for (const id of LECS) { const st = STN[id]; if (!st) continue; const n = st.npc.root, wp = n.getWorldPosition(tmp.clone()), d = Math.hypot(wp.x - P.pos.x, wp.z - P.pos.z); if (d < 6) { const want = Math.atan2(P.pos.x - wp.x, P.pos.z - wp.z) - st.g.rotation.y; let dd = want - n.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); n.rotation.y += dd * (1 - Math.exp(-3 * dt)); } }
    if (q('[data-hud]').style.display !== 'none') drawMap(mapCtx, 180, 1, false);
    R.info.reset(); composer.render(dt);
    fpsA += dt; fpsN++; if (fpsA > 1) { q('[data-fps]').textContent = `${Math.round(fpsN / fpsA)} fps · ${R.info.render.triangles.toLocaleString()} tris`; fpsA = 0; fpsN = 0; }
  }
  loop();
}
