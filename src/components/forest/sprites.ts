/** Pre-rendered pieces of the forest, drawn once and reused every frame. */

export type RGB = readonly [number, number, number];
export const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const glowCache = new Map<string, HTMLCanvasElement>();
/** Soft radial light, tinted. Drawn with 'lighter' for glows and bokeh. */
export function glowSprite(color: RGB) {
  const key = color.join(',');
  let sprite = glowCache.get(key);
  if (!sprite) {
    sprite = makeCanvas(64, 64);
    const g = sprite.getContext('2d')!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, rgba(color, 1));
    grd.addColorStop(0.18, rgba(color, 0.55));
    grd.addColorStop(0.45, rgba(color, 0.12));
    grd.addColorStop(1, rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    glowCache.set(key, sprite);
  }
  return sprite;
}

/** A soft, out-of-focus fern frond. Anchor at (24, height - 16). */
export function fernSprite(rand: () => number) {
  const size = 420;
  const sharp = makeCanvas(size, size);
  const g = sharp.getContext('2d')!;
  const grad = g.createLinearGradient(0, size, size, 0);
  grad.addColorStop(0, '#030703');
  grad.addColorStop(0.55, '#16200b');
  grad.addColorStop(1, 'rgba(118,108,40,0.9)');
  g.fillStyle = grad;
  g.strokeStyle = grad;

  const p0 = { x: 24, y: size - 16 };
  const p1 = { x: 70 + rand() * 40, y: 110 + rand() * 40 };
  const p2 = { x: size - 40, y: 50 + rand() * 50 };
  const at = (t: number) => ({
    x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x,
    y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y,
  });
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(p0.x, p0.y);
  g.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
  g.stroke();

  const n = 30;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const p = at(t);
    const q = at(Math.min(1, t + 0.01));
    const ang = Math.atan2(q.y - p.y, q.x - p.x);
    const len = 78 * Math.pow(1 - t, 0.7) + 10;
    for (const side of [-1, 1]) {
      const a = ang + side * 1.05;
      const tx = p.x + Math.cos(a) * len;
      const ty = p.y + Math.sin(a) * len;
      const nx = Math.cos(a + Math.PI / 2) * len * 0.16;
      const ny = Math.sin(a + Math.PI / 2) * len * 0.16;
      const mx = (p.x + tx) / 2;
      const my = (p.y + ty) / 2;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.quadraticCurveTo(mx + nx, my + ny, tx, ty);
      g.quadraticCurveTo(mx - nx, my - ny, p.x, p.y);
      g.fill();
    }
  }

  const soft = makeCanvas(size, size);
  const s = soft.getContext('2d')!;
  s.filter = 'blur(3px)';
  s.drawImage(sharp, 0, 0);
  return soft;
}

export type ShrubTone = 'far' | 'mid' | 'dark';
const SHRUB_TONES: Record<ShrubTone, { base: RGB; lit: RGB; alpha: number }> = {
  far: { base: [16, 42, 36], lit: [62, 112, 96], alpha: 0.75 },
  mid: { base: [5, 16, 10], lit: [52, 96, 58], alpha: 1 },
  dark: { base: [2, 6, 4], lit: [26, 40, 18], alpha: 1 },
};

/** A dome of leaves, lit from above. Anchor at bottom centre. */
export function shrubSprite(rand: () => number, tone: ShrubTone) {
  const w = 260;
  const h = 190;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d')!;
  const t = SHRUB_TONES[tone];
  const leaves = 190;
  for (let i = 0; i < leaves; i++) {
    // Sample inside a half-ellipse dome, back-to-front so lit leaves sit on top.
    const u = (i / leaves) * 0.85 + rand() * 0.15;
    const ang = Math.PI + rand() * Math.PI;
    const rad = Math.sqrt(rand());
    const x = w / 2 + Math.cos(ang) * rad * w * 0.46;
    const y = h - 6 + Math.sin(ang) * rad * h * 0.9 * (0.55 + u * 0.45);
    const height = 1 - y / h;
    const light = Math.min(1, height * 1.3 * (0.4 + rand() * 0.6));
    const col = t.base.map((b, k) => Math.round(b + (t.lit[k] - b) * light)) as unknown as RGB;
    g.fillStyle = rgba(col, t.alpha);
    g.beginPath();
    g.ellipse(x, y, 6 + rand() * 10, 3 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}
