// Full-screen low-poly valley with a placeholder post house, drawn through a pixel mosaic that clears.
// Drop a real model at src/models/chalet.glb and it replaces the placeholder (see MODEL_FILES).
import * as THREE from 'three';

export const MODEL_FILES = { chalet: 'chalet.glb' };
const MODELS = import.meta.glob('./models/*.glb', { query: '?url', import: 'default', eager: true });

// One light per room slide: sky top, horizon (also the fog), sun colour, sun position, sun and sky strength, star strength
const MOODS = [
  { top: '#27405f', low: '#c48a78', sun: '#ffbe86', pos: [-14, 7, 6], int: 2.5, amb: 0.8, stars: 0 },
  { top: '#16263c', low: '#86505a', sun: '#ff9a6c', pos: [14, 5, 2], int: 2.5, amb: 0.75, stars: 0.35 },
  { top: '#1d466b', low: '#7393a8', sun: '#fff0d8', pos: [-10, 9, 8], int: 1.7, amb: 0.75, stars: 0 },
  { top: '#2b3350', low: '#b58ba0', sun: '#ffc3c0', pos: [12, 6, 8], int: 2.6, amb: 0.8, stars: 0.15 },
  { top: '#070c18', low: '#24385a', sun: '#9db4ff', pos: [-8, 12, 8], int: 1.5, amb: 0.5, stars: 1 },
];

function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
const ridged = (x, y) => { let s = 0, a = 0.55, f = 1; for (let k = 0; k < 4; k++) { s += a * (1 - Math.abs(noise(x * f, y * f) * 2 - 1)); a *= 0.5; f *= 2.1; } return s; };
// valley floor in front, walls at both sides, high peaks behind
function ground(x, z) {
  const back = Math.max(0, -z - 7) / 34; const side = Math.max(0, Math.abs(x) - 9) / 26;
  const rise = Math.min(1.25, back ** 1.05 * 1.25 + side ** 1.4 * 0.75);
  return rise * (5 + ridged(x * 0.055 + 4, z * 0.06) * 19) - rise * 3.5 + noise(x * 0.22, z * 0.22) * 0.9 * Math.min(1, 0.35 + rise * 2) - 0.4;
}

export async function startHero(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const software = /swiftshader|llvmpipe|software/i.test(gpu);
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const stored = Number(sessionStorage.getItem('ch-quality'));
  let dprCap = stored > 0 ? stored : software ? 0.75 : lowPower ? 1.25 : 1.6;

  const scene = new THREE.Scene();
  const m0 = MOODS[0];
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 220);
  scene.fog = new THREE.Fog(m0.low, 26, 96);
  const hemi = new THREE.HemisphereLight(m0.top, 0xb8aa9c, m0.amb * 2);
  const sun = new THREE.DirectionalLight(m0.sun, m0.int);
  scene.add(hemi, sun);

  // sky: vertical gradient with stars
  const skyM = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(m0.top) }, low: { value: new THREE.Color(m0.low) }, stars: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low; uniform float stars;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){ vec3 n = normalize(d); float t = smoothstep(.02, .42, n.y); vec3 c = mix(low, top, t);
        vec2 q = vec2(atan(n.x, -n.z), n.y) * 90.; vec2 g = floor(q); float r = h(g);
        float s = smoothstep(.16, .0, length(fract(q) - .5 - (vec2(h(g+3.), h(g+7.)) - .5) * .6)) * step(.955, r);
        gl_FragColor = vec4(c + s * stars * t, 1.); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), skyM));

  // terrain: flat shaded, snow on gentle slopes and rock on steep ones
  const geo = new THREE.PlaneGeometry(130, 84, 104, 68).toNonIndexed(); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -24);
  const p = geo.attributes.position; const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (noise(p.getX(i) * 3.1, p.getZ(i) * 2.7) - 0.5) * 0.9; const z = p.getZ(i);
    p.setXYZ(i, x, ground(p.getX(i), z), z);
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal; const snow = new THREE.Color(0xf3f1ee), rock = new THREE.Color(0x4a4642), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const steep = nrm.getY(i); const k = Math.min(1, Math.max(0, (steep - 0.5) / 0.22 + (hash(i, 3) - 0.5) * 0.35));
    c.copy(rock).lerp(snow, p.getZ(i) > -8 && Math.abs(p.getX(i)) < 16 ? 1 : k);
    for (let j = 0; j < 3; j++) c.toArray(cols, (i + j) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })));

  // placeholder post house and a few village houses
  const flat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95 });
  const wood = flat(0x5a3a28), stone = flat(0xb9afa2), roofM = flat(0xf7f5f2), dark = flat(0x2b211b);
  const winM = new THREE.MeshBasicMaterial({ color: 0xffcf85 });
  const prism = (w, h, d) => {
    const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
  };
  function house(w, h, d, floors, bays) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.38, d), stone); base.position.y = h * 0.19;
    const top = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 0.62, d * 1.04), wood); top.position.y = h * 0.69;
    const gable = new THREE.Mesh(prism(w * 1.02, h * 0.42, d * 1.04), wood); gable.position.y = h;
    const roof = new THREE.Mesh(prism(w * 1.16, h * 0.52, d * 1.34), roofM); roof.position.y = h * 0.97;
    const eave = new THREE.Mesh(new THREE.BoxGeometry(w * 1.17, h * 0.035, d * 1.36), dark); eave.position.y = h * 0.965;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(h * 0.14, h * 0.5, h * 0.14), stone); chim.position.set(w * 0.28, h * 1.45, d * 0.12);
    g.add(base, top, gable, roof, eave, chim);
    const wg = new THREE.PlaneGeometry(w / bays * 0.36, h / floors * 0.42); const n = floors * bays; const wins = new THREE.InstancedMesh(wg, winM, n); const mt = new THREE.Matrix4();
    for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) mt.makeTranslation((b + 0.5) / bays * w - w / 2, (f + 0.52) / floors * h, d * 0.525), wins.setMatrixAt(f * bays + b, mt);
    g.add(wins); return g;
  }
  let chalet = house(6.4, 2.7, 2.6, 3, 8); chalet.position.set(-1.4, ground(-1.4, 0) - 0.05, 0); chalet.rotation.y = 0.32; scene.add(chalet);
  [[5.4, -5, 0.9, -0.3], [7.4, -3.2, 0.75, 0.2], [3.8, -7.5, 0.8, 0.5], [-9.6, -5, 0.8, 0.6], [8.8, -7, 0.85, -0.5]].forEach(([x, z, s, ry]) => {
    const h = house(2.2, 1.3, 1.5, 2, 3); h.scale.setScalar(s); h.position.set(x, ground(x, z) - 0.05, z); h.rotation.y = ry; scene.add(h);
  });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.4, 0.8), stone); tower.position.set(6.4, ground(6.4, -7) + 1.6, -7);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.6, 4), dark); spire.rotation.y = Math.PI / 4; spire.position.set(6.4, ground(6.4, -7) + 4.6, -7);
  scene.add(tower, spire);

  // pines
  const N = 520; const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 1.9, 5).translate(0, 0.9, 0), flat(0x24382f), N);
  const caps = new THREE.InstancedMesh(new THREE.ConeGeometry(0.25, 0.75, 5).translate(0, 1.55, 0), roofM, N);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), pr = rand(21); let n = 0;
  for (let t = 0; t < 9000 && n < N; t++) {
    const x = (pr() - 0.5) * 78, z = 9 - pr() * 38; const y = ground(x, z);
    if (Math.abs(x) < 11 && z > -10 && !(z > 4.5 && Math.abs(x) > 6)) continue;
    if (y > 9 || noise(x * 0.16 + 9, z * 0.16) < 0.42) continue;
    const s = 0.75 + pr() * 0.95; mt.compose(new THREE.Vector3(x, y - 0.12, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pr() * 6), new THREE.Vector3(s, s * (0.9 + pr() * 0.4), s));
    pines.setMatrixAt(n, mt); caps.setMatrixAt(n, mt); n++;
  }
  pines.count = caps.count = n; scene.add(pines, caps);

  // optional real model
  const modelUrl = Object.entries(MODELS).find(([k]) => k.endsWith(`/${MODEL_FILES.chalet}`))?.[1];
  if (modelUrl) {
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(modelUrl);
      scene.remove(chalet); gltf.scene.position.copy(chalet.position); gltf.scene.rotation.copy(chalet.rotation); chalet = gltf.scene; scene.add(chalet);
    } catch { /* keep the placeholder */ }
  }

  /* pixel mosaic: big blocks break into smaller ones and clear; the pointer turns blocks back on, and they fade */
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: software ? 0 : 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  let gw = 1, gh = 1, heat = new Float32Array(1), bytes = new Uint8Array(1), heatTex = new THREE.DataTexture(bytes, 1, 1, THREE.RedFormat);
  const quadM = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { t: { value: target.texture }, heat: { value: heatTex }, res: { value: new THREE.Vector2() }, grid: { value: new THREE.Vector2(1, 1) }, cell: { value: 64 }, clear: { value: 0 }, keep: { value: 1 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t, heat; uniform vec2 res, grid; uniform float cell, clear, keep;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1))) * 23758.54); }
      vec3 block(vec2 f, float s){ vec2 c = (floor(f / s) + .5) * s; return textureLod(t, clamp(c / res, vec2(.002), vec2(.998)), max(0., log2(s) - 1.)).rgb; }
      void main(){
        vec2 f = gl_FragCoord.xy; float big = cell * 2.;
        float k1 = clear * 1.7 - h(floor(f / big)) * .5; float k2 = clear * 1.7 - h(floor(f / cell) + 9.) * .6; float k3 = clear * 1.7 - h(floor(f / (cell * .5)) + 4.) * .7;
        float s = k1 < .35 ? big : k2 < .6 ? cell : k3 < .98 ? cell * .5 : 0.;
        vec2 g = floor(f / cell); float e = f.x / res.x;
        if (h(g + 2.) < keep * (.34 * smoothstep(.16, .0, e) + .3 * smoothstep(.9, 1., e))) s = max(s, h(g + 5.) < .5 ? cell : cell * .5);
        float w = texture2D(heat, (floor(f / (cell * .5)) + .5) / grid).r;
        if (w > .12) s = max(s, w > .55 ? cell : cell * .5);
        gl_FragColor = vec4(s > 0. ? block(f, s) : texture2D(t, f / res).rgb, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadM); quad.frustumCulled = false; const flatCam = new THREE.Camera(); const quadScene = new THREE.Scene(); quadScene.add(quad);

  let dirty = true, visible = true, paused = false, raf = 0, hot = false;
  const col = (v) => new THREE.Color(v);
  const cur = { top: col(m0.top), low: col(m0.low), sun: col(m0.sun), pos: new THREE.Vector3(...m0.pos), int: m0.int, amb: m0.amb, stars: 0 };
  const to = { top: col(m0.top), low: col(m0.low), sun: col(m0.sun), pos: new THREE.Vector3(...m0.pos), int: m0.int, amb: m0.amb, stars: 0 };
  let scrollT = 0, scrollC = 0; const lookT = { x: 0, y: 0 }, lookC = { x: 0, y: 0 }; let moodLeft = 1;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio, dprCap); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const W = canvas.width, H = canvas.height; target.setSize(W, H); quadM.uniforms.res.value.set(W, H);
    const cell = Math.max(24, Math.round(W / (w < 700 ? 9 : 22))); quadM.uniforms.cell.value = cell;
    gw = Math.ceil(W / (cell / 2)); gh = Math.ceil(H / (cell / 2)); heat = new Float32Array(gw * gh); bytes = new Uint8Array(gw * gh);
    heatTex.dispose(); heatTex = new THREE.DataTexture(bytes, gw, gh, THREE.RedFormat); heatTex.unpackAlignment = 1; heatTex.needsUpdate = true; quadM.uniforms.heat.value = heatTex;
    quadM.uniforms.grid.value.set(gw, gh);
    camera.aspect = w / h; camera.fov = w / h < 1 ? 46 : 34; camera.updateProjectionMatrix(); dirty = true; kick();
  }

  function frame() {
    raf = 0; if (!visible || paused || document.hidden) return;
    const k = 0.06; let moving = false;
    if (moodLeft > 0.004) {
      moodLeft *= 1 - k; cur.top.lerp(to.top, k); cur.low.lerp(to.low, k); cur.sun.lerp(to.sun, k); cur.pos.lerp(to.pos, k);
      cur.int += (to.int - cur.int) * k; cur.amb += (to.amb - cur.amb) * k; cur.stars += (to.stars - cur.stars) * k; moving = true;
    }
    if (Math.abs(scrollT - scrollC) > 0.0005) { scrollC += (scrollT - scrollC) * 0.14; moving = true; }
    if (Math.abs(lookT.x - lookC.x) + Math.abs(lookT.y - lookC.y) > 0.001) { lookC.x += (lookT.x - lookC.x) * 0.06; lookC.y += (lookT.y - lookC.y) * 0.06; moving = true; }
    if (moving || dirty) {
      skyM.uniforms.top.value.copy(cur.top); skyM.uniforms.low.value.copy(cur.low); skyM.uniforms.stars.value = cur.stars; scene.fog.color.copy(cur.low);
      hemi.color.copy(cur.top).lerp(cur.low, 0.2); hemi.intensity = cur.amb * 2; sun.color.copy(cur.sun); sun.position.copy(cur.pos); sun.intensity = cur.int;
      const wide = camera.aspect < 1 ? -1.4 : 0;
      camera.position.set(lookC.x * 3 + scrollC * 1.5 + wide, 5.2 - lookC.y * 1.6 - scrollC * 1.4, 25 - scrollC * 9);
      camera.lookAt(lookC.x * 0.8 + wide * 0.9, 5.9 - scrollC * 2.2, -10);
      renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); dirty = false;
    }
    if (hot) {
      let any = false; for (let i = 0; i < heat.length; i++) if (heat[i] > 0) { heat[i] = heat[i] < 0.03 ? 0 : heat[i] * 0.955; any = any || heat[i] > 0; bytes[i] = heat[i] * 255; }
      heatTex.needsUpdate = true; hot = any;
    }
    renderer.render(quadScene, flatCam);
    if (moving || hot) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  new ResizeObserver(resize).observe(canvas); resize();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);

  // frame-time governor: lowers the pixel ratio a step at a time, never raises it
  let slow = 0, last = 0;
  const gov = (now) => {
    const dt = now - last; last = now;
    if (raf && dt > 40 && dt < 500) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 40 && dprCap > 0.8 && !software) { dprCap = Math.max(0.8, dprCap - 0.25); sessionStorage.setItem('ch-quality', String(dprCap)); resize(); slow = 0; }
    requestAnimationFrame(gov);
  };
  requestAnimationFrame(gov);

  await renderer.compileAsync(scene, camera); dirty = true; frame();
  return {
    mood(i) { const m = MOODS[i % MOODS.length]; to.top.set(m.top); to.low.set(m.low); to.sun.set(m.sun); to.pos.set(...m.pos); to.int = m.int; to.amb = m.amb; to.stars = m.stars; moodLeft = 1; kick(); },
    scroll(t) { scrollT = Math.min(1, Math.max(0, t)); kick(); },
    look(x, y) { lookT.x = x; lookT.y = y; kick(); },
    pause(v) { if (paused === v) return; paused = v; if (!v) kick(); },
    clear(v) { quadM.uniforms.clear.value = v; kick(); },
    // x, y in 0..1 from the top left
    touch(x, y) {
      const cx = x * canvas.width / (quadM.uniforms.cell.value / 2), cy = (1 - y) * canvas.height / (quadM.uniforms.cell.value / 2); const R = 2.6;
      for (let j = Math.max(0, Math.floor(cy - R)); j <= Math.min(gh - 1, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(gw - 1, cx + R); i++) {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy); if (d < R && hash(i, j) > d / R * 0.8) heat[j * gw + i] = Math.max(heat[j * gw + i], 1 - d / R * 0.6);
      }
      hot = true; kick();
    },
  };
}
