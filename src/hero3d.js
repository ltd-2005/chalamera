// Low-poly alpine valley with a placeholder chalet, drawn into the oval hero window.
// Drop a real model at public/models/chalet.glb and it replaces the placeholder (see MODEL_FILES).
import * as THREE from 'three';

export const MODEL_FILES = { chalet: 'chalet.glb' };
const MODELS = import.meta.glob('./models/*.glb', { query: '?url', import: 'default', eager: true });

// One mood per room slide: sky, fog, sun colour, sun position
const MOODS = [
  { sky: '#cfd9e6', sun: '#fff1d6', pos: [6, 9, 5], int: 2.2 },
  { sky: '#e9cdb4', sun: '#ffd2a0', pos: [-8, 5, 4], int: 2.4 },
  { sky: '#b9c8d8', sun: '#ffffff', pos: [0, 12, 3], int: 2.0 },
  { sky: '#d5c9de', sun: '#ffc6b8', pos: [9, 4, -2], int: 2.2 },
  { sky: '#18202f', sun: '#8fa6ff', pos: [-4, 7, 6], int: 1.1 },
];

const colDist = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export async function startHero(canvas) {
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const stored = Number(sessionStorage.getItem('ch-quality'));
  let dprCap = Number.isFinite(stored) && stored > 0 ? stored : lowPower ? 1.25 : 1.75;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, dprCap));
  const scene = new THREE.Scene();
  const sky = new THREE.Color(MOODS[0].sky);
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 22, 62);
  const camera = new THREE.PerspectiveCamera(38, 5 / 8, 0.1, 120);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8472, 1.1);
  const sun = new THREE.DirectionalLight(MOODS[0].sun, MOODS[0].int);
  sun.position.set(...MOODS[0].pos);
  scene.add(hemi, sun);

  // terrain: a noisy plane, flat shaded
  const r = rand(7);
  const geo = new THREE.PlaneGeometry(60, 60, 60, 60);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const ridge = Math.max(0, (-z - 4) * 0.5) ** 1.15;
    const h = Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.5 + ridge * (0.7 + Math.sin(x * 0.4) * 0.35) + r() * 0.25;
    const valley = Math.exp(-((x - 1) ** 2) / 30) * 1.4;
    p.setY(i, h - valley * (z > -6 ? 1 : 0.2));
  }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe9ecef, flatShading: true, roughness: 1 }));
  scene.add(ground);

  // placeholder chalet
  const chalet = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a32, flatShading: true, roughness: 0.9 });
  const roofM = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, flatShading: true, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 1.8), wood);
  body.position.y = 0.75;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.2, 4), roofM);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.0, 1, 0.62); roof.position.y = 2.05;
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd58a }));
  glow.position.set(0.6, 0.9, 0.93);
  chalet.add(body, roof, glow);
  chalet.position.set(1, -0.35, 0);
  scene.add(chalet);

  // pines
  const pineG = new THREE.ConeGeometry(0.45, 1.5, 5);
  const pineM = new THREE.MeshStandardMaterial({ color: 0x2f4a3c, flatShading: true, roughness: 1 });
  const pines = new THREE.InstancedMesh(pineG, pineM, 90);
  const m = new THREE.Matrix4(); const pr = rand(21);
  for (let i = 0; i < 90; i++) {
    const x = (pr() - 0.5) * 34, z = (pr() - 0.5) * 24 + 2;
    if (Math.abs(x - 1) < 3 && Math.abs(z) < 2.5) { m.makeScale(0, 0, 0); pines.setMatrixAt(i, m); continue; }
    const s = 0.7 + pr() * 1.1;
    const y = geo.attributes.position.getY(Math.round(((z + 30) / 60) * 60) * 61 + Math.round(((x + 30) / 60) * 60)) || 0;
    m.compose(new THREE.Vector3(x, y + 0.6 * s - 0.4, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    pines.setMatrixAt(i, m);
  }
  scene.add(pines);

  // Optional real model: drop src/models/chalet.glb and it replaces the placeholder
  const modelUrl = Object.entries(MODELS).find(([k]) => k.endsWith(`/${MODEL_FILES.chalet}`))?.[1];
  if (modelUrl) {
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(modelUrl);
      scene.remove(chalet); gltf.scene.position.copy(chalet.position); scene.add(gltf.scene);
    } catch { /* keep the placeholder */ }
  }

  // render on demand
  let need = true, visible = true, raf = 0;
  const target = { ...MOODS[0] };
  const cur = { sky: new THREE.Color(MOODS[0].sky), sun: new THREE.Color(MOODS[0].sun), pos: new THREE.Vector3(...MOODS[0].pos), int: MOODS[0].int };
  const to = { sky: cur.sky.clone(), sun: cur.sun.clone(), pos: cur.pos.clone(), int: cur.int };
  let scrollT = 0, scrollCur = 0; const lookT = { x: 0, y: 0 }, lookC = { x: 0, y: 0 };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, dprCap));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); need = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  function frame() {
    raf = 0;
    if (!visible || document.hidden) return;
    const k = 0.07;
    cur.sky.lerp(to.sky, k); cur.sun.lerp(to.sun, k); cur.pos.lerp(to.pos, k); cur.int += (to.int - cur.int) * k;
    scrollCur += (scrollT - scrollCur) * 0.12;
    sky.copy(cur.sky); scene.fog.color.copy(cur.sky);
    sun.color.copy(cur.sun); sun.position.copy(cur.pos); sun.intensity = cur.int;
    lookC.x += (lookT.x - lookC.x) * 0.06; lookC.y += (lookT.y - lookC.y) * 0.06;
    camera.position.set(1 + scrollCur * 3 + lookC.x * 3.2, 6.2 - scrollCur * 2 - lookC.y * 1.6, 19 - scrollCur * 7);
    camera.lookAt(1, 2.4, -2);
    renderer.render(scene, camera);
    const moving = colDist(cur.sky, to.sky) + colDist(cur.sun, to.sun) > 0.004 || Math.abs(scrollT - scrollCur) > 0.0005 || cur.pos.distanceTo(to.pos) > 0.01 || Math.abs(lookT.x - lookC.x) + Math.abs(lookT.y - lookC.y) > 0.0005;
    need = moving;
    if (need) raf = requestAnimationFrame(frame);
  }
  const kick = () => { need = true; if (!raf) raf = requestAnimationFrame(frame); };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);

  // frame-time governor: step the pixel ratio down only, never up
  let slow = 0, last = performance.now();
  const gov = () => {
    const now = performance.now(); const dt = now - last; last = now;
    if (raf && dt > 40 && dt < 500) slow++; else if (dt <= 40) slow = Math.max(0, slow - 1);
    if (slow > 40 && dprCap > 0.8) { dprCap = Math.max(0.8, dprCap - 0.25); sessionStorage.setItem('ch-quality', String(dprCap)); resize(); slow = 0; }
    requestAnimationFrame(gov);
  };
  requestAnimationFrame(gov);

  frame();
  return {
    mood(i) {
      const mo = MOODS[i % MOODS.length];
      to.sky.set(mo.sky); to.sun.set(mo.sun); to.pos.set(...mo.pos); to.int = mo.int; kick();
    },
    scroll(t) { scrollT = Math.min(1, Math.max(0, t)); kick(); },
    look(x, y) { lookT.x = x; lookT.y = y; kick(); },
  };
}
