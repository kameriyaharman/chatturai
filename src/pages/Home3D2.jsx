// 3D Version 2 — "The Reel Wheel": films on a giant rotating reel, scroll turns it; a 12-sided craft prism rises at the end.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lines, VideoModal } from '../components/Chrome2';
import { HERO_POSTER, REEL_FULL, Voice, Pricing, Studio } from './Home2';
import { IDS, CRAFTS, LIME, INK, titleOf, kindOf, playUrl, thumbUrl, dotTexture, labelTexture, progressOf } from './three-shared';

const N = IDS.length, R = 9, STEP = (Math.PI * 2) / N;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

function useWheel(refs, onIndex, onPick) {
  useEffect(() => {
    let disposed = false, cleanup = () => {};
    (async () => {
      const THREE = await import('three');
      if (disposed) return;
      const { canvas, zone, hero, wheel, prism } = Object.fromEntries(Object.entries(refs).map(([k, r]) => [k, r.current]));
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
      catch { canvas.classList.add('nogl'); return; }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setClearColor(INK, 1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(INK, 14, 40);
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);

      /* the reel */
      const ring = new THREE.Group(); scene.add(ring);
      const loader = new THREE.TextureLoader();
      const geo = new THREE.PlaneGeometry(3.8, 2.1375), edgeGeo = new THREE.PlaneGeometry(3.98, 2.3);
      const frames = IDS.map((id, i) => {
        const tex = loader.load(thumbUrl(id)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        const g = new THREE.Group();
        const a = i * STEP;
        g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
        g.rotation.y = a;
        const pic = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0x9a9a9a, transparent: true }));
        const edge = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0 }));
        edge.position.z = -0.02;
        const refl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0x9a9a9a, transparent: true, opacity: 0.14, depthWrite: false }));
        refl.scale.y = -1; refl.position.y = -2.1375 - 0.5;
        g.add(edge, pic, refl);
        g.userData = { id, i, pic, edge, refl, f: 0 };
        pic.userData.group = g;
        ring.add(g);
        return g;
      });
      /* hub + spokes so it reads as a reel */
      const hub = new THREE.Mesh(new THREE.TorusGeometry(R - 2.2, 0.03, 8, 160), new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.35 }));
      hub.rotation.x = Math.PI / 2; hub.position.y = -1.25; ring.add(hub);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.4, 0.02, 8, 200), new THREE.MeshBasicMaterial({ color: 0xf4f1eb, transparent: true, opacity: 0.18 }));
      rim.rotation.x = Math.PI / 2; rim.position.y = 1.25; ring.add(rim);

      /* floor */
      const grid = new THREE.GridHelper(90, 90, LIME, 0x2a2a2e);
      grid.position.y = -1.32;
      [].concat(grid.material).forEach((m) => { m.transparent = true; m.opacity = 0.22; });
      scene.add(grid);
      const dot = dotTexture(THREE);
      const pool = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: LIME, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
      pool.scale.set(26, 10, 1); pool.position.set(0, -1.2, 0); scene.add(pool);

      /* dust */
      const n = 900, pos = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { pos[k * 3] = (Math.random() - 0.5) * 50; pos[k * 3 + 1] = Math.random() * 14 - 1; pos[k * 3 + 2] = (Math.random() - 0.5) * 50; }
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xf4f1eb, size: 0.07, map: dot, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
      scene.add(dust);

      /* the craft prism */
      const prismG = new THREE.Group(); scene.add(prismG);
      const ap = 2.7, fw = 2 * ap * Math.tan(Math.PI / 12), fh = 1.7;
      CRAFTS.forEach((c, k) => {
        const ai = c === 'Generation';
        const m = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: labelTexture(THREE, c, ai, 512, Math.round(512 * fh / fw)), fog: false }));
        const a = k * (Math.PI * 2 / 12);
        m.position.set(Math.sin(a) * ap, 0, Math.cos(a) * ap); m.rotation.y = a;
        prismG.add(m);
      });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(ap / Math.cos(Math.PI / 12), ap / Math.cos(Math.PI / 12), 0.04, 12), new THREE.MeshBasicMaterial({ color: 0x141416 }));
      cap.position.y = fh / 2; cap.rotation.y = Math.PI / 12; prismG.add(cap);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: LIME, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      glow.scale.set(9, 6, 1); glow.position.set(0, 0, ap + 0.5); scene.add(glow);
      const GEN = CRAFTS.indexOf('Generation'), genAngle = GEN * (Math.PI * 2 / 12);

      /* input */
      const pointer = new THREE.Vector2(), ndc = new THREE.Vector2(-9, -9), ray = new THREE.Raycaster();
      let hovered = null;
      const onMove = (e) => { pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ndc.copy(pointer); };
      const onClick = () => { if (hovered) onPick(hovered.userData.id); };
      window.addEventListener('pointermove', onMove, { passive: true });
      canvas.addEventListener('click', onClick);
      const size = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < 700 ? 66 : 50; camera.updateProjectionMatrix(); };
      size(); window.addEventListener('resize', size);
      let visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; canvas.style.visibility = visible ? 'visible' : 'hidden'; });
      io.observe(zone);

      let raf = 0, last = performance.now(), t = 0, rot = 0, lastIdx = -1, sa = 0, sc = 0;
      const look = new THREE.Vector3();
      const tick = (now) => {
        raf = requestAnimationFrame(tick);
        if (!visible || document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!reduce) t += dt;
        const k = Math.min(1, dt * 5);
        sa += (progressOf(hero) - sa) * k;
        const b = progressOf(wheel);
        sc += (progressOf(prism) - sc) * k;
        const a = ease(sa), c = ease(sc);

        /* wheel turns with scroll, snapping gently to the nearest film */
        const want = b * (N - 1) * STEP;
        rot += (want - rot) * k;
        ring.rotation.y = -rot + (reduce ? 0 : Math.sin(t * 0.25) * 0.01);
        const idx = Math.round(rot / STEP) % N;
        if (idx !== lastIdx) { lastIdx = idx; onIndex(idx); }

        /* camera: wide establishing shot → in front of the reel → over to the prism */
        const cx = 0, cy = lerp(lerp(7.5, 1.0, a), 1.6, c), cz = lerp(lerp(27, R + 7, a), R - 0.5, c);
        camera.position.x += (cx + pointer.x * 0.9 - camera.position.x) * k;
        camera.position.y += (cy + pointer.y * 0.4 - camera.position.y) * k;
        camera.position.z = cz;
        look.set(0, lerp(lerp(0, 0.2, a), -0.6, c), lerp(lerp(0, R, a), 0, c));
        camera.lookAt(look);

        frames.forEach((g) => {
          const u = g.userData;
          const front = u.i === idx ? 1 : 0;
          const hov = hovered === g ? 1 : 0;
          u.f += (Math.max(front, hov) - u.f) * Math.min(1, dt * 7);
          const s = 1 + u.f * 0.16;
          g.scale.set(s, s, 1);
          u.edge.material.opacity = u.f * (1 - c);
          u.pic.material.color.setScalar(0.55 + u.f * 0.45);
          u.pic.material.opacity = 1 - c * 0.85;
          u.refl.material.opacity = 0.14 * (1 - c);
        });
        hub.material.opacity = 0.35 * (1 - c);

        /* prism rises out of the floor and turns Generation to face you */
        prismG.visible = sc > 0.01;
        prismG.position.y = lerp(-6, -1.35, Math.min(1, c * 1.8));
        prismG.rotation.y = lerp(Math.PI * 1.2, -genAngle, ease(Math.min(1, Math.max(0, (sc - 0.25) / 0.75)))) + (reduce ? 0 : Math.sin(t * 0.6) * 0.04 * c);
        glow.position.y = prismG.position.y;
        glow.material.opacity = Math.max(0, (sc - 0.7) / 0.3) * (0.28 + Math.sin(t * 2) * 0.06);
        pool.material.opacity = 0.16 * (1 - c);
        [].concat(grid.material).forEach((m) => { m.opacity = 0.22 * (1 - c * 0.6); });
        dust.rotation.y = t * 0.01;

        ray.setFromCamera(ndc, camera);
        const hit = c < 0.2 ? ray.intersectObjects(frames.map((g) => g.userData.pic))[0] : null;
        const h = hit ? hit.object.userData.group : null;
        if (h !== hovered) { hovered = h; canvas.style.cursor = h ? 'pointer' : ''; }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);
      canvas.classList.add('ready');
      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect();
        window.removeEventListener('pointermove', onMove); window.removeEventListener('resize', size); canvas.removeEventListener('click', onClick);
        scene.traverse((o) => { o.geometry?.dispose?.(); [].concat(o.material || []).forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }); });
        renderer.dispose();
      };
    })();
    return () => { disposed = true; cleanup(); };
  }, []);
}

export default function Home3D2() {
  const refs = { canvas: useRef(null), zone: useRef(null), hero: useRef(null), wheel: useRef(null), prism: useRef(null) };
  const [idx, setIdx] = useState(0);
  const [video, setVideo] = useState(null);
  useWheel(refs, setIdx, (id) => setVideo({ src: playUrl(id), title: titleOf(id) }));
  const id = IDS[idx];

  const go = (d) => {
    const w = refs.wheel.current; if (!w) return;
    const i = (idx + d + N) % N;
    window.scrollTo({ top: w.offsetTop + (i / (N - 1)) * (w.offsetHeight - window.innerHeight) + 2, behavior: 'smooth' });
  };

  return (
    <main className="x3">
      <canvas ref={refs.canvas} className="x3-canvas" aria-hidden="true" style={{ backgroundImage: `url(${HERO_POSTER})` }}></canvas>
      <div className="x3-zone" ref={refs.zone}>
        <section className="x3-hero" ref={refs.hero}>
          <div className="shell x3-hero-in">
            <Lines as="h1" lines={['For brands,', 'writers and', 'producers.']} />
            <div className="x3-row">
              <p data-r="">Cinematic AI films. You bring what you have written; we build everything after it.</p>
              <div className="x3-act" data-r="" style={{ '--i': 1 }}>
                <button type="button" className="reel-btn" onClick={() => setVideo({ src: REEL_FULL, title: 'ChatturAi showreel' })}><i aria-hidden="true"></i>Play showreel</button>
                <Link className="btn btn-lime" to="/contact">Talk to us</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="x3-wheel" ref={refs.wheel}>
          <div className="x3-wheel-ui">
            <div className="shell x3-film">
              <div className="x3-count tnum">{String(idx + 1).padStart(2, '0')} <span>/ {N}</span></div>
              <div className="x3-name">
                <h2 className="title" key={id}>{titleOf(id)}</h2>
                <span>{kindOf(id)}</span>
              </div>
              <div className="x3-ctrl">
                <button type="button" className="x3-arrow" onClick={() => go(-1)} aria-label="Previous film">←</button>
                <button type="button" className="btn btn-lime" onClick={() => setVideo({ src: playUrl(id), title: titleOf(id) })}>Play this film</button>
                <button type="button" className="x3-arrow" onClick={() => go(1)} aria-label="Next film">→</button>
              </div>
            </div>
          </div>
        </section>

        <section className="x3-prism" ref={refs.prism}>
          <div className="shell x3-prism-in">
            <Lines lines={['Made with AI.', 'Not by AI.']} />
            <p data-r="">Twelve crafts go into every film. Turn them all the way round and only one is done by the tools.</p>
          </div>
        </section>
      </div>

      <div className="x3-after">
        <Voice />
        <Pricing />
        <Studio />
      </div>
      {video && <VideoModal src={video.src} title={video.title} onClose={() => setVideo(null)} />}
    </main>
  );
}
