// 3D Version 3 — "Particle Morph": 14,000 points re-form on scroll: logo → showreel frame → globe → craft timeline.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lines, VideoModal } from '../components/Chrome2';
import { HERO_POSTER, REEL_FULL, FILMS, Voice, Pricing, Studio } from './Home2';
import { REEL_ID, CRAFTS, INK, thumbUrl, progressOf, loadImage } from './three-shared';

const COUNT = 14000;

function samplePixels(img, w, h, test) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4;
    if (test(d[o], d[o + 1], d[o + 2], d[o + 3])) out.push([x, y, d[o] / 255, d[o + 1] / 255, d[o + 2] / 255]);
  }
  return out;
}

async function buildTargets() {
  const P = [0, 1, 2, 3].map(() => new Float32Array(COUNT * 3));
  const C = [0, 1, 2, 3].map(() => new Float32Array(COUNT * 3));
  const lime = [0.80, 0.94, 0], cream = [0.96, 0.95, 0.92];
  const jit = () => (Math.random() - 0.5);

  /* 0 · the ChatturAi mark */
  let logo = [];
  try { logo = samplePixels(await loadImage('/themes/advanced/img/logo.svg'), 220, 220, (r, g, b, a) => a > 120); } catch { /* falls back to a ring */ }
  for (let i = 0; i < COUNT; i++) {
    let x, y;
    if (logo.length) { const s = logo[(Math.random() * logo.length) | 0]; x = (s[0] / 220 - 0.5) * 9.5 + jit() * 0.05; y = -(s[1] / 220 - 0.5) * 9.5 + jit() * 0.05; }
    else { const a = Math.random() * Math.PI * 2; x = Math.cos(a) * 3.5; y = Math.sin(a) * 3.5; }
    P[0].set([x, y, jit() * 0.6], i * 3);
    const c = Math.random() < 0.9 ? lime : cream; C[0].set(c, i * 3);
  }

  /* 1 · a frame of the showreel, as a cinema screen */
  let px = [];
  try { px = samplePixels(await loadImage(thumbUrl(REEL_ID)), 160, 90, () => true); } catch { /* grey screen */ }
  for (let i = 0; i < COUNT; i++) {
    const s = px.length ? px[(Math.random() * px.length) | 0] : [Math.random() * 160, Math.random() * 90, 0.5, 0.5, 0.5];
    const x = (s[0] / 160 - 0.5) * 16 + jit() * 0.06, y = -(s[1] / 90 - 0.5) * 9 + jit() * 0.06;
    P[1].set([x, y, -Math.abs(x) * 0.08 + jit() * 0.1], i * 3);
    const boost = 1.25; C[1].set([Math.min(1, s[2] * boost), Math.min(1, s[3] * boost), Math.min(1, s[4] * boost)], i * 3);
  }

  /* 2 · the globe (rotated in the shader) */
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    const rad = 4.6 + (Math.random() < 0.12 ? 0.6 + Math.random() * 1.6 : 0);
    P[2].set([Math.cos(th) * r * rad, y * rad, Math.sin(th) * r * rad], i * 3);
    C[2].set(Math.random() < 0.22 ? lime : cream, i * 3);
  }

  /* 3 · the twelve crafts as an edit timeline */
  const bw = 1.12, gap = 0.18, total = CRAFTS.length * (bw + gap) - gap;
  for (let i = 0; i < COUNT; i++) {
    const k = i % CRAFTS.length, ai = CRAFTS[k] === 'Generation';
    const hgt = ai ? 4.2 : 1.6 + ((k * 37) % 7) / 10;
    const x0 = -total / 2 + k * (bw + gap);
    P[3].set([x0 + Math.random() * bw, -1.4 + Math.random() * hgt, jit() * 0.5], i * 3);
    C[3].set(ai ? lime : [0.55, 0.55, 0.53], i * 3);
  }
  return { P, C };
}

const VERT = `
attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3;
attribute vec3 c0; attribute vec3 c1; attribute vec3 c2; attribute vec3 c3;
attribute float rnd;
uniform float uT; uniform float uTime; uniform float uSize; uniform float uPix;
varying vec3 vColor; varying float vA;
vec3 rotY(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z); }
void main(){
  float t = clamp(uT + (rnd - 0.5) * 0.45, 0.0, 3.0);
  float w0 = max(0.0, 1.0 - abs(t - 0.0)), w1 = max(0.0, 1.0 - abs(t - 1.0));
  float w2 = max(0.0, 1.0 - abs(t - 2.0)), w3 = max(0.0, 1.0 - abs(t - 3.0));
  vec3 g = rotY(p2, uTime * 0.25);
  vec3 pos = p0 * w0 + p1 * w1 + g * w2 + p3 * w3;
  float flight = sin(fract(t) * 3.14159);
  vec3 dir = normalize(vec3(sin(rnd * 91.7), cos(rnd * 47.3), sin(rnd * 13.1 + 1.0)));
  pos += dir * flight * (1.6 + rnd * 1.8);
  pos += vec3(sin(uTime * 0.7 + rnd * 40.0), cos(uTime * 0.6 + rnd * 30.0), sin(uTime * 0.5 + rnd * 20.0)) * 0.025;
  vColor = c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3;
  vA = 0.75 + 0.25 * sin(uTime * 2.0 + rnd * 60.0);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = uSize * uPix * (22.0 / -mv.z) * (0.6 + rnd * 0.8);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying vec3 vColor; varying float vA;
void main(){
  vec2 d = gl_PointCoord - 0.5; float r = dot(d, d);
  if (r > 0.25) discard;
  float a = smoothstep(0.25, 0.0, r);
  gl_FragColor = vec4(vColor, a * vA);
}`;

function useMorph(refs, onStage) {
  useEffect(() => {
    let disposed = false, cleanup = () => {};
    (async () => {
      const THREE = await import('three');
      const { P, C } = await buildTargets();
      if (disposed) return;
      const { canvas, zone } = { canvas: refs.canvas.current, zone: refs.zone.current };
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
      catch { canvas.classList.add('nogl'); return; }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const pix = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(pix);
      renderer.setClearColor(INK, 1);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P[0].slice(), 3));
      P.forEach((p, k) => geo.setAttribute(`p${k}`, new THREE.BufferAttribute(p, 3)));
      C.forEach((c, k) => geo.setAttribute(`c${k}`, new THREE.BufferAttribute(c, 3)));
      const rnd = new Float32Array(COUNT); for (let i = 0; i < COUNT; i++) rnd[i] = Math.random();
      geo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
      const uniforms = { uT: { value: 0 }, uTime: { value: 0 }, uSize: { value: 2.2 }, uPix: { value: pix } };
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      const holder = new THREE.Group(); holder.add(pts); scene.add(holder);

      const pointer = new THREE.Vector2();
      const onMove = (e) => pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      window.addEventListener('pointermove', onMove, { passive: true });
      const size = () => {
        renderer.setSize(innerWidth, innerHeight, false);
        camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
        uniforms.uSize.value = innerWidth < 700 ? 1.7 : 2.2;
      };
      size(); window.addEventListener('resize', size);
      let visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; canvas.style.visibility = visible ? 'visible' : 'hidden'; });
      io.observe(zone);

      let raf = 0, last = performance.now(), t = 0, cur = 0, lastStage = -1;
      const tick = (now) => {
        raf = requestAnimationFrame(tick);
        if (!visible || document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!reduce) t += dt;
        /* each stage holds still for a while, then morphs */
        const s = progressOf(zone) * 3, k = Math.min(2, Math.floor(s)), f = s - k;
        const target = Math.min(3, k + (f < 0.4 ? 0 : f > 0.85 ? 1 : (f - 0.4) / 0.45));
        cur += (target - cur) * Math.min(1, dt * 3.2);
        uniforms.uT.value = cur; uniforms.uTime.value = t;
        const stage = Math.round(cur);
        if (stage !== lastStage) { lastStage = stage; onStage(stage); }

        /* framing per stage: logo sits right of the headline on wide screens */
        const wide = innerWidth > 900;
        const w0 = Math.max(0, 1 - cur);
        holder.position.x = wide ? 4.2 * w0 : 0;
        holder.position.y = wide ? 0 : 3.2 * w0 + 1.2 * Math.max(0, 1 - Math.abs(cur - 2)) ;
        const dist = (wide ? 22 : 30) + (Math.max(0, 1 - Math.abs(cur - 1)) * (wide ? 2 : 8));
        camera.position.x += (pointer.x * 1.6 - camera.position.x) * Math.min(1, dt * 2.5);
        camera.position.y += (pointer.y * 1.0 - camera.position.y) * Math.min(1, dt * 2.5);
        camera.position.z += (dist - camera.position.z) * Math.min(1, dt * 3);
        camera.lookAt(holder.position.x * 0.6, holder.position.y * 0.6, 0);
        holder.rotation.y = Math.sin(t * 0.3) * 0.12 * (1 - Math.max(0, 1 - Math.abs(cur - 2)));
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);
      canvas.classList.add('ready');
      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect();
        window.removeEventListener('pointermove', onMove); window.removeEventListener('resize', size);
        geo.dispose(); mat.dispose(); renderer.dispose();
      };
    })();
    return () => { disposed = true; cleanup(); };
  }, []);
}

export default function Home3D3() {
  const refs = { canvas: useRef(null), zone: useRef(null) };
  const [stage, setStage] = useState(0);
  const [video, setVideo] = useState(null);
  useMorph(refs, setStage);

  return (
    <main className="x3 x3m">
      <canvas ref={refs.canvas} className="x3-canvas" aria-hidden="true" style={{ backgroundImage: `url(${HERO_POSTER})` }}></canvas>
      <div className="x3-zone" ref={refs.zone}>
        <section className="x3m-st">
          <div className="x3m-stick">
          <div className={stage === 0 ? 'shell x3m-copy on' : 'shell x3m-copy'}>
            <h1 className="title">For brands, writers and producers.</h1>
            <p>Cinematic AI films. You bring what you have written; we build everything after it.</p>
            <div className="x3-act">
              <button type="button" className="reel-btn" onClick={() => setVideo({ src: REEL_FULL, title: 'ChatturAi showreel' })}><i aria-hidden="true"></i>Play showreel</button>
              <Link className="btn btn-lime" to="/contact">Talk to us</Link>
            </div>
          </div>
          <div className={stage === 1 ? 'shell x3m-copy low on' : 'shell x3m-copy low'}>
            <h2 className="title">Every frame is built, not shot.</h2>
            <p>That picture is a still from our showreel, drawn here in 14,000 points. The real thing is sharper.</p>
            <div className="x3-act"><button type="button" className="reel-btn" onClick={() => setVideo({ src: REEL_FULL, title: 'ChatturAi showreel' })}><i aria-hidden="true"></i>Watch the showreel</button></div>
          </div>
          <div className={stage === 2 ? 'shell x3m-copy low on' : 'shell x3m-copy low'}>
            <h2 className="title">India. Working worldwide.</h2>
            <p>A ten-person film studio making brand films, trailers and features for clients across the world. 100+ films since 2025.</p>
          </div>
          <div className={stage === 3 ? 'shell x3m-copy low on' : 'shell x3m-copy low'}>
            <h2 className="title">Made with AI. Not by AI.</h2>
            <p>Twelve crafts go into every film. The tall lime one is generation, the only step the tools do. People do the other eleven.</p>
            <div className="x3m-crafts">{CRAFTS.map((c) => <span key={c} className={c === 'Generation' ? 'ai' : ''}>{c}</span>)}</div>
          </div>
          <div className="x3m-dots" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={stage === i ? 'on' : ''}></i>)}</div>
          </div>
        </section>
      </div>

      <section className="sec x3-after">
        <div className="shell">
          <div className="sec-head">
            <Lines lines={['Selected work']} />
            <p data-r="">Brand films, feature trailers and reels. Click any one to play it.</p>
          </div>
          <div className="x3m-films">
            {FILMS.map((f, i) => (
              <button type="button" key={f.title} className="x3m-film" data-r="" style={{ '--i': i }} onClick={() => setVideo(f)}>
                <img src={f.img} alt="" loading="lazy" />
                <span><b>{f.title}</b><small>{f.kind}</small></span>
              </button>
            ))}
          </div>
          <div className="viewer-foot" data-r=""><Link className="btn btn-ghost" to="/portfolio">See all 18 films</Link></div>
        </div>
      </section>
      <div className="x3-after">
        <Voice />
        <Pricing />
        <Studio />
      </div>
      {video && <VideoModal src={video.src} title={video.title} onClose={() => setVideo(null)} />}
    </main>
  );
}
