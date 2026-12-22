// Full-screen photograph of the house at the top of the home page. Two pictures taken from the same spot, blue hour and noon,
// are lit differently for each room slide; the windows light up one after another. It clears from pixel blocks when the page opens.
import { img, photoOf, format } from './data.js';
import { firstScreen } from './photo.js';

// day: 0 blue hour, 1 noon. tint and power colour the light. lamps: how brightly the windows glow
const MOODS = [
  { day: 0, tint: [1.0, 1.0, 1.0], lamps: 1 }, // blue hour
  { day: 1, tint: [0.80, 0.82, 0.86], lamps: 0 }, // noon
  { day: 0, tint: [1.22, 0.98, 0.94], lamps: 0.55 }, // first light
  { day: 1, tint: [0.92, 0.72, 0.52], lamps: 0 }, // low sun
  { day: 0, tint: [0.34, 0.40, 0.56], lamps: 1.25 }, // night
];

const VERT = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D dusk, noon; uniform vec2 res, fit, off; uniform float cell, clear, day, lamps, sweep, texel; uniform vec3 tint;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 23758.54); }
vec3 photo(vec2 f, float lod){
  vec2 uv = off + (f / res - .5) * fit + .5; uv.y = 1. - uv.y;
  vec3 a = textureLod(dusk, uv, lod).rgb, b = day > .001 ? textureLod(noon, uv, lod).rgb : a;
  float lamp = smoothstep(.10, .34, min(a.r, a.g * 1.3) - a.b); // lit window panes are the only strongly yellow parts
  float on = smoothstep(uv.x - .04, uv.x + .04, sweep * 1.1);
  vec3 c = a * tint; c = mix(c, a * vec3(.30, .34, .46), lamp * (1. - min(1., lamps) * on)); c = mix(c, a * (.9 + .25 * lamps), lamp * min(1., lamps) * on);
  return mix(c, b * tint, day);
}
vec3 block(vec2 f, float s){ return photo((floor(f / s) + .5) * s, max(0., log2(s * texel) - .5)); }
void main(){
  vec2 f = gl_FragCoord.xy; float big = cell * 2.;
  float k1 = clear * 1.7 - h(floor(f / big)) * .5, k2 = clear * 1.7 - h(floor(f / cell) + 9.) * .6, k3 = clear * 1.7 - h(floor(f / (cell * .5)) + 4.) * .7;
  float s = k1 < .35 ? big : k2 < .6 ? cell : k3 < .98 ? cell * .5 : 0.;
  o = vec4(s > 0. ? block(f, s) : photo(f, max(0., log2(texel))), 1.);
}`;

const load = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };
// decoded away from the main thread, so handing it to the graphics card does not hold a frame
const bitmap = (im) => (self.createImageBitmap ? createImageBitmap(im).catch(() => im) : im);

export async function startHero(canvas) {
  const px = Math.max(innerWidth, innerHeight * 16 / 9) * Math.min(2, devicePixelRatio); const size = px < 1400 ? 'm' : px < 2000 && format === 'avif' ? 'x' : 'l'; // the preload in index.html picks the same way
  const first = await load(img('house-blue', size));
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL2');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = new Proxy({}, { get: (c, k) => (c[k] ??= gl.getUniformLocation(prog, k)) });
  const texture = (unit, im) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  texture(0, await bitmap(first)); gl.uniform1i(u.dusk, 0); gl.uniform1i(u.noon, 1); let noon = false;

  const cur = { day: 0, lamps: 1, tint: [...MOODS[0].tint], sweep: 0, scroll: 0 }; let to = MOODS[0], scrollT = 0, clear = 0, lit = false;
  let raf = 0, last = 0, visible = true, paused = false, dirty = true; const W = first.naturalWidth, H = first.naturalHeight;
  const resize = () => { const d = Math.min(devicePixelRatio, 2), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); gl.viewport(0, 0, canvas.width, canvas.height); dirty = true; kick(); };
  function frame(now) {
    raf = 0; if (!visible || paused || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(60, now - last) : 16.7; last = now; let moving = false;
    const ease = (a, b, rate) => { const d = b - a; if (Math.abs(d) < 0.0008) return b; moving = true; return a + d * (1 - Math.exp(-dt / rate)); };
    cur.day = ease(cur.day, noon ? to.day : 0, 420); cur.lamps = ease(cur.lamps, to.lamps, 420); cur.tint = cur.tint.map((v, i) => ease(v, to.tint[i], 420)); cur.scroll = ease(cur.scroll, scrollT, 110);
    if (lit && cur.sweep < 1) { cur.sweep = Math.min(1, cur.sweep + dt / 2600); moving = true; }
    if (moving || dirty) {
      dirty = false; const w = canvas.width, h = canvas.height, box = w / h, pic = W / H; const zoom = 1.02 + cur.scroll * 0.16;
      const fx = Math.min(1, box / pic) / zoom, fy = Math.min(1, pic / box) / zoom; // the part of the picture on screen
      gl.uniform2f(u.res, w, h); gl.uniform2f(u.fit, fx, fy); gl.uniform2f(u.off, Math.max(-(1 - fx) / 2, Math.min((1 - fx) / 2, box < 1 ? -0.13 : 0)), -Math.min((1 - fy) / 2, cur.scroll * 0.05));
      gl.uniform1f(u.cell, Math.max(24, Math.round(w / (box < 1 ? 9 : 22)))); gl.uniform1f(u.texel, (fx * W) / w); gl.uniform1f(u.clear, clear);
      gl.uniform1f(u.day, cur.day); gl.uniform1f(u.lamps, cur.lamps); gl.uniform1f(u.sweep, cur.sweep); gl.uniform3fv(u.tint, cur.tint); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (moving) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new ResizeObserver(resize).observe(canvas); resize();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; kick(); }).observe(canvas); document.addEventListener('visibilitychange', () => { dirty = true; kick(); });
  canvas.addEventListener('webglcontextlost', () => { const im = new Image(); im.alt = photoOf('house-blue').title; im.className = 'hero__gl'; im.src = first.src; canvas.replaceWith(im); });
  // the noon picture follows once the first one is on screen
  firstScreen.then(() => load(img('house-day', size))).then(bitmap).then((im) => { texture(1, im); noon = true; dirty = true; kick(); }).catch(() => {});
  return {
    mood(i) { to = MOODS[i % MOODS.length]; kick(); },
    scroll(t) { scrollT = Math.min(1, Math.max(0, t)); kick(); },
    pause(v) { if (paused === v) return; paused = v; if (!v) { dirty = true; kick(); } },
    clear(v) { clear = v; dirty = true; if (v > 0.55) lit = true; kick(); },
    still() { clear = 1; cur.sweep = 1; dirty = true; kick(); },
  };
}
