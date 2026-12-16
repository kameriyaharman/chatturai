// 3D sample — "Fly through the work": a WebGL tunnel of floating film frames, driven by scroll.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lines, VideoModal } from '../components/Chrome2';
import { HERO_POSTER, REEL_FULL, Pricing, Studio } from './Home2';

const IDS = [
  '9ePbcwpZJGkcscFAVV8EB01fx3aHY8wR01ExJvtYpqiMs', 'u021AiWSBoeL02Do5Cv8dNRcs02dC7j101yj2KAxZrb5TKU', 'nNq5wLb00Kb9ihFatUZRG2T02LkAiwf3deENHgo1x8vmA',
  'jGTKWk00JGBet6qSDJ6BwHS01l00zA8M01jJL9smzjfVmI8', 'meomhCyllhtuY3xZadHeu7TXu02CpN3vGI4PBPpuKtiw', 'YMnBV2OstLZ01MFv0201b8fjKQ7hvIIKX8V1Ka7l00Fbqzg',
  '00V1pk5xxmR502aHfIqVmXWl4hJBMKqMVbri01N3MuATaE', 'eALIA4MM2LVTUiSSU98MZscPR9nnILLoEh8uM02Gw00J00', 'vYqkS01I6rmWIqtywzeqj5AYkHZlyg00XrY8GSrd4nnCg',
  '3b01KEOgIT5dHTFIWw7sbwbuVh8Xow3smVUMFaT4KeXY', 'dwPEyzO01d2gApJEPvQWZtvUt02HvFfDwNCcpYz9WsMSs', 'HFjXqbrP00hCuGUnHnIPMV79aCmyKHDJZgg5901uFM8y8',
  'ofEPmGoMkbhcdRQi1502uT1QF6QphjLPs9j4d8SZlNXA', 'vzEz2d7m02Dlc6EKZhAbXGvgzCRUvAmR00rwJEwFzZU02E',
];
const NAMES = {
  '9ePbcwpZJGkcscFAVV8EB01fx3aHY8wR01ExJvtYpqiMs': 'The Promise · Brand film',
  'nNq5wLb00Kb9ihFatUZRG2T02LkAiwf3deENHgo1x8vmA': 'The Face-Off · Nike spec ad',
  'meomhCyllhtuY3xZadHeu7TXu02CpN3vGI4PBPpuKtiw': 'The Double Magic · Cosmetics ad',
  '00V1pk5xxmR502aHfIqVmXWl4hJBMKqMVbri01N3MuATaE': 'Feature trailer',
  '3b01KEOgIT5dHTFIWw7sbwbuVh8Xow3smVUMFaT4KeXY': 'Feature trailer',
};
const nameOf = (id) => NAMES[id] || 'Brand film';
const playUrl = (id) => `https://player.mux.com/${id}?autoplay=true`;
const FEATURED = IDS.filter((id) => NAMES[id] && !NAMES[id].startsWith('Feature'));
const CRAFTS = ['Treatment', 'Shot design', 'Storyboard', 'Character', 'World', 'Cinematography', 'Generation', 'Edit', 'Colour', 'Sound', 'Score', 'Voice'];

const LIME = 0xcdf000, INK = 0x0c0c0d;
const SPACING = 6, START_Z = -6, CAM_FROM = 10;
const TUNNEL_END = START_Z - (IDS.length - 1) * SPACING; // last frame
const BLOCKS_Z = TUNNEL_END - 22;
const CAM_TO = BLOCKS_Z + 16;

function labelTexture(THREE, text, ai) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 340;
  const g = c.getContext('2d');
  g.fillStyle = ai ? '#CDF000' : '#1E1E21'; g.fillRect(0, 0, 512, 340);
  g.strokeStyle = ai ? 'rgba(12,12,13,.15)' : 'rgba(244,241,235,.07)'; g.lineWidth = 6;
  for (let x = 0; x < 512; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 340); g.stroke(); }
  g.fillStyle = ai ? '#0C0C0D' : '#F4F1EB';
  g.font = `600 ${text.length > 11 ? 50 : 60}px Inter, Arial, sans-serif`;
  g.textBaseline = 'bottom'; g.fillText(text, 30, 310);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function dotTexture(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/* The WebGL scene. Everything is created once; scroll and pointer only move the camera. */
function useTunnel(canvasRef, zoneRef, onPick, onHover) {
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const THREE = await import('three');
      if (disposed) return;
      const canvas = canvasRef.current, zone = zoneRef.current;
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
      catch { canvas.classList.add('nogl'); return; }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setClearColor(INK, 1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(INK, 0.04);
      const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 220);

      /* film frames on a helix */
      const loader = new THREE.TextureLoader();
      const frames = [];
      const frameGeo = new THREE.PlaneGeometry(3.4, 1.9125);
      const edgeGeo = new THREE.PlaneGeometry(3.58, 2.09);
      IDS.forEach((id, i) => {
        const a = i * 2.39996 + 0.6;
        const r = 4.3 + (i % 3) * 0.55;
        const z = START_Z - i * SPACING;
        const grp = new THREE.Group();
        grp.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.6, z);
        grp.lookAt(0, 0, z + 9);
        const tex = loader.load(`/mux-thumb/${id}`);
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        const pic = new THREE.Mesh(frameGeo, new THREE.MeshBasicMaterial({ map: tex, color: 0xb8b8b8 }));
        const edge = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0 }));
        edge.position.z = -0.02;
        grp.add(edge, pic);
        grp.userData = { id, pic, edge, base: grp.position.clone(), phase: i * 1.3, hover: 0 };
        pic.userData.group = grp;
        scene.add(grp);
        frames.push(grp);
      });

      /* projector dust: lime + warm white points through the whole tunnel */
      const dot = dotTexture(THREE);
      const dust = [];
      [[1400, 0xf4f1eb, 0.06, 0.55], [600, LIME, 0.075, 0.85]].forEach(([n, color, size, opacity]) => {
        const pos = new Float32Array(n * 3);
        for (let k = 0; k < n; k++) {
          const ang = Math.random() * Math.PI * 2, rad = 1 + Math.random() * 9;
          pos[k * 3] = Math.cos(ang) * rad; pos[k * 3 + 1] = Math.sin(ang) * rad * 0.7;
          pos[k * 3 + 2] = CAM_FROM + 4 - Math.random() * (CAM_FROM + 4 - BLOCKS_Z + 8);
        }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dot, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
        scene.add(pts); dust.push(pts);
      });

      /* a soft projector glow far down the tunnel */
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: LIME, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      halo.scale.set(34, 22, 1);
      halo.position.set(0, -1, BLOCKS_Z - 14);
      scene.add(halo);

      /* twelve crafts as clips on an edit timeline */
      const blocks = [];
      const bw = 1.72, gap = 0.12, total = CRAFTS.length * (bw + gap) - gap;
      const side = new THREE.MeshBasicMaterial({ color: 0x141416 });
      CRAFTS.forEach((c, i) => {
        const ai = c === 'Generation';
        const geo = new THREE.BoxGeometry(bw, 1.15, 0.5);
        const front = new THREE.MeshBasicMaterial({ map: labelTexture(THREE, c, ai), fog: false });
        const m = new THREE.Mesh(geo, [side, side, side, side, front, side]);
        m.position.set(-total / 2 + bw / 2 + i * (bw + gap), -3.1, BLOCKS_Z);
        m.userData = { base: m.position.y, ai, i };
        scene.add(m); blocks.push(m);
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.1, 0.06), new THREE.MeshBasicMaterial({ color: 0xff3b30, fog: false }));
      head.position.set(-total / 2, -3.0, BLOCKS_Z + 0.32);
      scene.add(head);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: LIME, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      glow.scale.set(6, 4, 1);
      glow.position.copy(blocks[6].position); glow.position.z -= 0.4;
      scene.add(glow);

      /* input */
      const pointer = new THREE.Vector2(0, 0), ndc = new THREE.Vector2(-9, -9);
      const ray = new THREE.Raycaster();
      let hovered = null;
      const onMove = (e) => {
        const r = canvas.getBoundingClientRect();
        pointer.set((e.clientX / r.width) * 2 - 1, -(e.clientY / r.height) * 2 + 1);
        ndc.copy(pointer);
        onHover(null, e.clientX, e.clientY);
      };
      const onClick = () => { if (hovered) onPick(hovered.userData.id); };
      window.addEventListener('pointermove', onMove, { passive: true });
      canvas.addEventListener('click', onClick);

      /* size + visibility */
      const size = () => {
        const w = window.innerWidth, h = window.innerHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = w < 700 ? 70 : 55;
        camera.updateProjectionMatrix();
      };
      size();
      window.addEventListener('resize', size);
      let visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; canvas.style.visibility = visible ? 'visible' : 'hidden'; });
      io.observe(zone);

      /* loop */
      let raf = 0, p = 0, last = performance.now(), t = 0;
      const look = new THREE.Vector3();
      const tick = (now) => {
        raf = requestAnimationFrame(tick);
        if (!visible || document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!reduce) t += dt;
        const r = zone.getBoundingClientRect();
        const target = Math.max(0, Math.min(1, -r.top / Math.max(1, zone.offsetHeight - window.innerHeight)));
        p += (target - p) * Math.min(1, dt * 4.5);
        const z = CAM_FROM + (CAM_TO - CAM_FROM) * p;
        const sway = Math.sin(p * Math.PI * 3) * 0.6;
        camera.position.x += (pointer.x * 1.1 + sway - camera.position.x) * Math.min(1, dt * 3);
        camera.position.y += (pointer.y * 0.6 - camera.position.y) * Math.min(1, dt * 3);
        camera.position.z = z;
        look.set(camera.position.x * 0.3, camera.position.y * 0.3 - (p > 0.8 ? (p - 0.8) * 6 : 0), z - 10);
        camera.lookAt(look);
        camera.rotation.z = Math.sin(t * 0.2) * 0.015 + sway * -0.02;

        frames.forEach((g) => {
          const u = g.userData;
          g.position.y = u.base.y + Math.sin(t * 0.8 + u.phase) * 0.12;
          const want = hovered === g ? 1 : 0;
          u.hover += (want - u.hover) * Math.min(1, dt * 10);
          const s = 1 + u.hover * 0.12;
          g.scale.set(s, s, 1);
          u.edge.material.opacity = u.hover;
          u.pic.material.color.setScalar(0.72 + u.hover * 0.28);
        });
        dust.forEach((d, k) => { d.rotation.z = t * (k ? -0.02 : 0.012); });
        blocks.forEach((b) => {
          const u = b.userData;
          b.position.y = u.base + (u.ai ? 0.35 + Math.sin(t * 2) * 0.08 : Math.sin(t * 1.2 + u.i * 0.5) * 0.03);
        });
        head.position.x = -total / 2 + ((t * 0.12) % 1) * total;
        glow.material.opacity = 0.4 + Math.sin(t * 2) * 0.15;

        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(frames.map((g) => g.userData.pic))[0];
        const h = hit && hit.distance < 26 ? hit.object.userData.group : null;
        if (h !== hovered) {
          hovered = h;
          canvas.style.cursor = h ? 'pointer' : '';
          onHover(h ? nameOf(h.userData.id) : null);
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);
      canvas.classList.add('ready');

      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('resize', size);
        canvas.removeEventListener('click', onClick);
        scene.traverse((o) => { o.geometry?.dispose?.(); [].concat(o.material || []).forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }); });
        renderer.dispose();
      };
    })();
    return () => { disposed = true; cleanup(); };
  }, []);
}

export default function Home3D() {
  const canvas = useRef(null);
  const zone = useRef(null);
  const tip = useRef(null);
  const [video, setVideo] = useState(null);

  useTunnel(canvas, zone, (id) => setVideo({ src: playUrl(id), title: nameOf(id) }), (label, x, y) => {
    const el = tip.current; if (!el) return;
    if (label !== undefined && label !== null) { el.textContent = `${label}  ·  click to play`; el.classList.add('on'); }
    else if (label === null && x === undefined) el.classList.remove('on');
    if (x !== undefined) el.style.transform = `translate(${x + 18}px, ${y + 16}px)`;
  });

  return (
    <main className="h3d">
      <canvas ref={canvas} className="h3d-canvas" aria-hidden="true" style={{ backgroundImage: `url(${HERO_POSTER})` }}></canvas>
      <div className="h3d-tip" ref={tip} aria-hidden="true"></div>

      <div className="h3d-zone" ref={zone}>
        <section className="h3d-hero">
          <div className="shell">
            <Lines as="h1" lines={['For brands,', 'writers and', 'producers.']} />
            <div className="h3d-row">
              <p data-r="">Cinematic AI films. You bring what you have written; we build everything after it.</p>
              <div className="h3d-act" data-r="" style={{ '--i': 1 }}>
                <button type="button" className="reel-btn" onClick={() => setVideo({ src: REEL_FULL, title: 'ChatturAi showreel' })}><i aria-hidden="true"></i>Play showreel</button>
                <Link className="btn btn-lime" to="/contact">Talk to us</Link>
              </div>
            </div>
            <span className="h3d-hint">Scroll to fly through the work</span>
          </div>
        </section>

        <section className="h3d-work">
          <div className="shell">
            <div className="h3d-panel">
              <Lines lines={['Fly through', 'the work']} />
              <p data-r="">Every frame floating here is a film we made. Hover one to light it up, click to play it.</p>
              <ul data-r="" style={{ '--i': 1 }}>
                {FEATURED.map((id) => (
                  <li key={id}><button type="button" onClick={() => setVideo({ src: playUrl(id), title: nameOf(id) })}><i aria-hidden="true"></i>{nameOf(id)}</button></li>
                ))}
              </ul>
              <Link className="btn btn-ghost" to="/portfolio" data-r="" style={{ '--i': 2 }}>See all 18 films</Link>
            </div>
          </div>
        </section>

        <section className="h3d-craft">
          <div className="shell">
            <Lines lines={['Made with AI.', 'Not by AI.']} />
            <p data-r="">Twelve crafts go into every film. The tools do one: generation. People do the other eleven, from the treatment to the final mix.</p>
          </div>
        </section>
      </div>

      <div className="h3d-after">
        <Pricing />
        <Studio />
      </div>

      {video && <VideoModal src={video.src} title={video.title} onClose={() => setVideo(null)} />}
    </main>
  );
}
