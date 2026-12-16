// Shared bits for the 3D samples (/home-3d-2, /home-3d-3). /home-3d keeps its own copy.
export const REEL_ID = 'BSLUOz3mUM3EUbX22Zbf00mZBKC029cZBhPVbZsIAavCY';
export const IDS = [
  '9ePbcwpZJGkcscFAVV8EB01fx3aHY8wR01ExJvtYpqiMs', 'nNq5wLb00Kb9ihFatUZRG2T02LkAiwf3deENHgo1x8vmA', 'meomhCyllhtuY3xZadHeu7TXu02CpN3vGI4PBPpuKtiw',
  'u021AiWSBoeL02Do5Cv8dNRcs02dC7j101yj2KAxZrb5TKU', 'jGTKWk00JGBet6qSDJ6BwHS01l00zA8M01jJL9smzjfVmI8', '00V1pk5xxmR502aHfIqVmXWl4hJBMKqMVbri01N3MuATaE',
  'YMnBV2OstLZ01MFv0201b8fjKQ7hvIIKX8V1Ka7l00Fbqzg', 'eALIA4MM2LVTUiSSU98MZscPR9nnILLoEh8uM02Gw00J00', 'vYqkS01I6rmWIqtywzeqj5AYkHZlyg00XrY8GSrd4nnCg',
  '3b01KEOgIT5dHTFIWw7sbwbuVh8Xow3smVUMFaT4KeXY', 'dwPEyzO01d2gApJEPvQWZtvUt02HvFfDwNCcpYz9WsMSs', 'HFjXqbrP00hCuGUnHnIPMV79aCmyKHDJZgg5901uFM8y8',
  'ofEPmGoMkbhcdRQi1502uT1QF6QphjLPs9j4d8SZlNXA', 'vzEz2d7m02Dlc6EKZhAbXGvgzCRUvAmR00rwJEwFzZU02E',
];
const NAMES = {
  '9ePbcwpZJGkcscFAVV8EB01fx3aHY8wR01ExJvtYpqiMs': ['The Promise', 'Brand film'],
  'nNq5wLb00Kb9ihFatUZRG2T02LkAiwf3deENHgo1x8vmA': ['The Face-Off', 'Nike spec ad'],
  'meomhCyllhtuY3xZadHeu7TXu02CpN3vGI4PBPpuKtiw': ['The Double Magic', 'AI cosmetics ad'],
  '00V1pk5xxmR502aHfIqVmXWl4hJBMKqMVbri01N3MuATaE': ['Feature trailer', 'Feature film'],
  '3b01KEOgIT5dHTFIWw7sbwbuVh8Xow3smVUMFaT4KeXY': ['Feature trailer', 'Feature film'],
};
export const titleOf = (id) => (NAMES[id] || ['Brand film', 'ChatturAi'])[0];
export const kindOf = (id) => (NAMES[id] || ['Brand film', 'Brand film'])[1];
export const playUrl = (id) => `https://player.mux.com/${id}?autoplay=true`;
export const thumbUrl = (id) => `/mux-thumb/${id}`;
export const CRAFTS = ['Treatment', 'Shot design', 'Storyboard', 'Character', 'World', 'Cinematography', 'Generation', 'Edit', 'Colour', 'Sound', 'Score', 'Voice'];
export const LIME = 0xcdf000, INK = 0x0c0c0d;

export function dotTexture(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function labelTexture(THREE, text, ai, w = 512, h = 340) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = ai ? '#CDF000' : '#1E1E21'; g.fillRect(0, 0, w, h);
  g.strokeStyle = ai ? 'rgba(12,12,13,.15)' : 'rgba(244,241,235,.07)'; g.lineWidth = 6;
  for (let x = 0; x < w; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.fillStyle = ai ? '#0C0C0D' : '#F4F1EB';
  g.font = `600 ${text.length > 11 ? 50 : 60}px Inter, Arial, sans-serif`;
  g.textBaseline = 'bottom'; g.fillText(text, 30, h - 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* scroll progress of an element through the viewport, 0 → 1 */
export function progressOf(el) {
  const r = el.getBoundingClientRect();
  return Math.max(0, Math.min(1, -r.top / Math.max(1, el.offsetHeight - window.innerHeight)));
}

export function loadImage(src) {
  return new Promise((ok, fail) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = fail; i.src = src; });
}
