import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/jsm/GLTFLoader.js';
import { clone } from './vendor/jsm/SkeletonUtils.js';

/* Real people: Microsoft Rocketbox Avatar Library (MIT) with its motion-capture clips. */
export const CREDIT = 'People and motion capture: <a href="https://github.com/microsoft/Microsoft-Rocketbox" target="_blank" rel="noopener">Microsoft Rocketbox Avatar Library</a> (MIT License).';
export const PEOPLE = {
  Male_Adult_01: ['m', 'Man (casual)'], Male_Adult_05: ['m', 'Man (jacket)'], Business_Male_01: ['m', 'Man (suit)'], Medical_Male_01: ['m', 'Doctor (man)'],
  Female_Adult_01: ['f', 'Woman (casual)'], Female_Adult_05: ['f', 'Woman (jeans)'], Business_Female_01: ['f', 'Woman (suit)'], Medical_Female_01: ['f', 'Nurse (woman)']
};
const cache = {};
const loader = new GLTFLoader();
function get(name) {
  if (!cache[name]) cache[name] = import(`./vendor/people/${name}.js`).then(m => {
    const bin = atob(m.b64), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Promise((res, rej) => loader.parse(u8.buffer, './', res, rej));
  });
  return cache[name];
}
async function clips(sex) {
  const [i, w, r] = await Promise.all(['idle', 'walk', 'run'].map(k => get(`${sex}_${k}_neutral_01`)));
  const out = {};
  [['Idle', i], ['Walk', w], ['Run', r]].forEach(([n, g]) => { const c = g.animations[0].clone(); c.name = n; out[n] = c; });
  return out;
}
/* Returns { root, mixer, play(name) } standing on y = 0, scaled to `height` metres. */
export async function person(name, height = 1.75) {
  const sex = PEOPLE[name][0];
  const [g, C] = await Promise.all([get(name), clips(sex)]);
  const root = clone(g.scene);
  root.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      const m = o.material; if (m && m.map) { m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; }
    }
  });
  const mixer = new THREE.AnimationMixer(root), acts = {};
  Object.values(C).forEach(c => { acts[c.name] = mixer.clipAction(c); });
  acts.Idle.play(); mixer.update(0); root.updateMatrixWorld(true);
  // measure with the bones posed (bind pose is a T-pose)
  const box = new THREE.Box3(), v = new THREE.Vector3();
  root.traverse(o => { if (o.isSkinnedMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); box.expandByPoint(v); } } });
  const h = box.max.y - box.min.y || 1, s = height / h;
  const wrap = new THREE.Group(); wrap.add(root); root.scale.setScalar(s); root.position.y = -box.min.y * s;
  let cur = acts.Idle;
  const play = (n, fade = .3) => {
    const a = acts[n]; if (!a || a === cur) return a;
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); cur.crossFadeTo(a, fade, false); a.play(); cur = a; return a;
  };
  return { root: wrap, mixer, play, acts, sex };
}
