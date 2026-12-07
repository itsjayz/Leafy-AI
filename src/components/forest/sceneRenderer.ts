/*
 * The living forest, built around where Leafy stands.
 *
 * Every layer is placed relative to Leafy's feet, so in every shot he stands
 * on the real forest floor, in the grass:
 *
 *   behind him   sky and trunks, the far ground and its shrubs
 *   his floor    the clearing he stands on; it runs from his feet to the
 *                bottom of the screen (the chat sits on it)
 *   in front     a grassy berm, the near ground and ferns, the opening
 *                curtain, vines and out-of-focus bokeh
 *
 * Layers follow his feet by depth: things behind him move less, things in
 * front move more. That parallax is what makes the camera moves read as
 * depth (the dolly in, the rise, the settle into a conversation).
 *
 * The composition radiates from Leafy: light rays fan out behind him, grass
 * and trunks lean away from him, and streaks of light cross the floor from his
 * feet. Once the chat appears, emphasis shifts to the composer: the rays and
 * Leafy's glow ease down and a pool of light rises on the floor around it.
 */
import { fernSprite, glowSprite, makeCanvas, mulberry32, rgba, shrubSprite, type RGB } from './sprites';

export type ForestMood = 'idle' | 'thinking' | 'responding' | 'error';
export interface Camera {
  push: number;
  rise: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Where Leafy rests once the intro is over: centre and visible height. */
export interface Home {
  x: number;
  y: number;
  visible: number;
}
export interface SceneOptions {
  getMood: () => ForestMood;
  getCamera: () => Camera;
  getHome: () => Home | null;
  /** The composer, which takes the light once the chat appears. */
  getFocus: () => Rect | null;
  /** 0 while Leafy is the subject, 1 once the chat has appeared. */
  getEmphasis: () => number;
  /** Visible character height the mascot canvas is sized for (scale 1). */
  getBaseVisible: () => number;
  reducedMotion: () => boolean;
}
export interface SceneHandle {
  invalidate(): void;
  destroy(): void;
}

/**
 * Leafy fills ~60% of the square artboard; his centre sits 2.5% below the
 * middle and the soles of his feet 0.4 of his visible height below that
 * (measured from rendered frames; the leaf sprouts make him taller than his body).
 */
export const CHARACTER = { fraction: 0.6, centerOffset: 0.025, feet: 0.405 };
/** Wide-shot vanishing point (fraction of viewport height). */
export const VANISH_Y = 0.47;
/** Leafy's size at the close-up, relative to his resting size. */
export const CLOSE_UP = 1.12;
const INTRO_FRACTION = 0.24;
/** Where the layers are designed to have Leafy's feet (fraction of height). */
const FEET_REF = 0.4;

const C = {
  spore: [214, 240, 196],
  firefly: [226, 244, 150],
  teal: [140, 222, 206],
  daisy: [240, 243, 228],
  puff: [228, 238, 224],
  bell: [150, 158, 255],
  ember: [240, 168, 72],
  magic: [185, 232, 165],
  fog: [110, 170, 160],
} satisfies Record<string, RGB>;

const MOODS: Record<ForestMood, { light: number; attract: number; glow: number }> = {
  idle: { light: 1, attract: 0, glow: 1 },
  thinking: { light: 1.6, attract: 1, glow: 1.5 },
  responding: { light: 1.25, attract: 0.2, glow: 1.15 },
  error: { light: 0.7, attract: 0, glow: 0.75 },
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const smooth = (current: number, target: number, dt: number, tau: number) =>
  current + (target - current) * (1 - Math.exp(-dt / tau));
/** Scale interpolation that reads as constant camera speed. */
const zoom = (from: number, to: number, t: number) => Math.exp(lerp(Math.log(from), Math.log(to), t));

interface LayerDef {
  /** Ground height at the centre, relative to Leafy's feet, in viewport heights (+ is below). */
  horizon: number;
  amp: number;
  /** How much the ground rises toward the sides (the valley Leafy stands in). */
  edge: number;
  top: string;
  bottom: string;
  parallax: number;
  /** Scale in the wide shot; 1 once the camera has pushed in. */
  intro: number;
  /** How closely the layer follows Leafy's feet: <1 behind him, >1 in front. */
  follow: number;
  spacing: number;
  tall: [number, number];
  bladeWidth: number;
  palette: string[];
  litColor?: string;
  flowerChance: number;
  stemColor: string;
  stemWidth: number;
  /** Outward lean, away from Leafy: the radiating composition. */
  radial: number;
  /** Plants this close to the centre (0..1 of half-width) are kept low. */
  clearing: number;
  shrubs: { count: number; tone: 'far' | 'mid' | 'dark'; size: [number, number]; minEdge: number };
}

const FAR: LayerDef = {
  horizon: -0.03, amp: 0.008, edge: 0.06, top: '#0d1f18', bottom: '#0a1913', parallax: 6,
  intro: 0.6, follow: 0.72, spacing: 3, tall: [10, 44], bladeWidth: 1.5,
  palette: ['rgba(42,84,66,0.6)', 'rgba(58,102,76,0.5)'], flowerChance: 0.04,
  stemColor: 'rgba(110,140,110,0.35)', stemWidth: 0.8, radial: 0.35, clearing: 0,
  shrubs: { count: 14, tone: 'far', size: [0.3, 0.6], minEdge: 0.12 },
};
const BERM: LayerDef = {
  horizon: 0.08, amp: 0.012, edge: 0.24, top: '#0b1a12', bottom: '#060f0a', parallax: 13,
  intro: 0.36, follow: 1.12, spacing: 3, tall: [14, 70], bladeWidth: 2.6,
  palette: ['#10281b', '#163322', '#0c2016'], litColor: '#2a5230', flowerChance: 0.08,
  stemColor: 'rgba(150,175,135,0.45)', stemWidth: 1.2, radial: 0.7, clearing: 0.3,
  shrubs: { count: 16, tone: 'mid', size: [0.55, 1.05], minEdge: 0.4 },
};
const NEAR: LayerDef = {
  horizon: 0.57, amp: 0.02, edge: 0.34, top: '#030805', bottom: '#010302', parallax: 22,
  intro: 0.26, follow: 1.3, spacing: 6, tall: [40, 190], bladeWidth: 6,
  palette: ['#020604', '#06110a'], flowerChance: 0.014,
  stemColor: 'rgba(40,50,35,0.8)', stemWidth: 2, radial: 0.55, clearing: 0.45,
  shrubs: { count: 6, tone: 'dark', size: [1, 1.6], minEdge: 0.55 },
};
/** The clearing floor itself: top edge runs through Leafy's feet. */
const FLOOR = { intro: 0.45, follow: 1, parallax: 10 };
const BG = { intro: 0.84, follow: 0.35, parallax: 5 };

interface Flower {
  type: 'puff' | 'daisy' | 'bell' | 'ember';
  r: number;
  color: RGB;
  phase: number;
}
interface Plant {
  x: number;
  base: number;
  h: number;
  w: number;
  lean: number;
  phase: number;
  speed: number;
  flex: number;
  tipX: number;
  tipY: number;
  flower?: Flower;
}
interface Shrub {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
}
interface Layer {
  def: LayerDef;
  phases: number[];
  blades: Map<string, Plant[]>;
  stems: Plant[];
  shrubs: Shrub[];
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  twinkle: number;
  color: RGB;
  firefly: boolean;
}
interface Bokeh {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}
interface Moss {
  x: number;
  y: number;
  r: number;
  alpha: number;
  color: RGB;
}
interface FogBank {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}
interface Fern {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  angle: number;
  scale: number;
  flip: boolean;
  phase: number;
}
interface Vine {
  x: number;
  len: number;
  phase: number;
  leaves: { t: number; side: number; size: number }[];
}
/** Grass around Leafy's feet, in units of his visible height; soles at (0, 0). */
interface Tuft {
  x: number;
  y: number;
  h: number;
  w: number;
  lean: number;
  phase: number;
  color: string;
}
interface Ray {
  angle: number;
  width: number;
  alpha: number;
  phase: number;
}

export function createScene(
  back: HTMLCanvasElement,
  front: HTMLCanvasElement,
  charEl: HTMLElement,
  opts: SceneOptions,
): SceneHandle {
  const bctx = back.getContext('2d')!;
  const fctx = front.getContext('2d')!;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let MARGIN = 0;
  let FX = 0; // reference feet position
  let FY = 0;

  let bg = makeCanvas(1, 1);
  let curtain = makeCanvas(1, 1);
  let far: Layer;
  let berm: Layer;
  let near: Layer;
  let floorPhases: number[] = [];
  let floorMoss: Moss[] = [];
  let streaks: { angle: number; width: number; alpha: number }[] = [];
  let rays: Ray[] = [];
  let particles: Particle[] = [];
  let bokeh: Bokeh[] = [];
  let fog: FogBank[] = [];
  let ferns: Fern[] = [];
  let vines: Vine[] = [];
  let backTufts: Tuft[] = [];
  let frontTufts: Tuft[] = [];
  let patchMoss: Moss[] = [];

  const spriteRand = mulberry32(77);
  const fernSprites = [0, 1, 2].map(() => fernSprite(spriteRand));
  const shrubSprites = {
    far: [0, 1, 2].map(() => shrubSprite(spriteRand, 'far')),
    mid: [0, 1, 2, 3].map(() => shrubSprite(spriteRand, 'mid')),
    dark: [0, 1, 2].map(() => shrubSprite(spriteRand, 'dark')),
  };

  const mood = { ...MOODS.idle, emphasis: 0 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const edgeOf = (x: number) => clamp(Math.abs(x / W - 0.5) * 2, 0, 1);

  function groundAt(def: LayerDef, phases: number[], x: number) {
    const u = x / W;
    const wave =
      0.5 * Math.sin(u * Math.PI * 2.6 + phases[0]) +
      0.3 * Math.sin(u * Math.PI * 6.2 + phases[1]) +
      0.2 * Math.sin(u * Math.PI * 14.6 + phases[2]);
    // A narrow screen sees less of the valley's sides, so they rise less.
    const aspect = clamp(W / H / 1.6, 0.45, 1);
    return FY + H * (def.horizon + def.amp * wave - def.edge * aspect * valley(u));
  }

  /** 0 at the centre, rising to the screen edges, then levelling off beyond them. */
  function valley(u: number) {
    const d = Math.abs(u - 0.5) * 2;
    return d < 1 ? d * d : 1 + 0.5 * Math.tanh((d - 1) * 4); // slopes match at the edge
  }

  function floorAt(x: number) {
    const u = x / W;
    const e = valley(u);
    return FY + H * (0.003 * Math.sin(u * 9 + floorPhases[0]) - 0.02 * e);
  }

  // ---------- Building (on resize) ----------

  function buildBackground(rand: () => number) {
    MARGIN = Math.round(Math.max(W, H) * 0.25);
    bg = makeCanvas(W + MARGIN * 2, H + MARGIN * 2);
    const g = bg.getContext('2d')!;
    g.translate(MARGIN, MARGIN);
    const full = [-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN * 2] as const;

    const sky = g.createLinearGradient(0, -MARGIN, 0, H + MARGIN);
    sky.addColorStop(0, '#020504');
    sky.addColorStop(0.45, '#06110e');
    sky.addColorStop(1, '#040a08');
    g.fillStyle = sky;
    g.fillRect(...full);

    const haze = g.createRadialGradient(FX, FY - H * 0.05, 0, FX, FY - H * 0.05, Math.max(W, H) * 0.7);
    haze.addColorStop(0, 'rgba(34,96,88,0.55)');
    haze.addColorStop(0.35, 'rgba(16,52,46,0.35)');
    haze.addColorStop(1, 'rgba(6,17,14,0)');
    g.fillStyle = haze;
    g.fillRect(...full);

    // Trunks splay outward from the clearing, paler and narrower with distance.
    const scale = clamp(W / 1440, 0.5, 1.4);
    const tiers = [
      { count: 10, spread: 0.42, width: [8, 22], top: 'rgba(14,34,30,0.45)', bottom: 'rgba(36,76,66,0.45)', rim: 0.03 },
      { count: 8, spread: 0.34, width: [16, 40], top: 'rgba(8,22,18,0.75)', bottom: 'rgba(22,52,44,0.7)', rim: 0.05 },
      { count: 4, spread: 0.2, width: [55, 130], top: '#010302', bottom: '#040b08', rim: 0.07 },
    ];
    tiers.forEach((tier, ti) => {
      for (let i = 0; i < tier.count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const u = side < 0 ? rand() * tier.spread : 1 - rand() * tier.spread;
        const x = u * W;
        const tw = (tier.width[0] + rand() * (tier.width[1] - tier.width[0])) * scale;
        const foot = FY + H * [0.02, 0.12, 0.45][ti];
        // Lean away from the centre, more the further out: the radiating frame.
        const lean = side * (0.03 + edgeOf(x) * 0.1) * (foot + MARGIN);
        const trunk = g.createLinearGradient(0, -MARGIN, 0, foot);
        trunk.addColorStop(0, tier.top);
        trunk.addColorStop(1, tier.bottom);
        g.fillStyle = trunk;
        g.beginPath();
        g.moveTo(x - tw * 0.4 + lean, -MARGIN);
        g.lineTo(x + tw * 0.4 + lean, -MARGIN);
        g.lineTo(x + tw * 0.62, foot);
        g.lineTo(x - tw * 0.62, foot);
        g.closePath();
        g.fill();
        const facing = x < W / 2 ? 1 : -1;
        const rim = g.createLinearGradient(x, 0, x + facing * tw * 0.6, 0);
        rim.addColorStop(0, 'rgba(120,200,170,0)');
        rim.addColorStop(1, `rgba(120,200,170,${tier.rim})`);
        g.fillStyle = rim;
        g.fill();
      }
      const mist = g.createLinearGradient(0, FY - H * 0.35, 0, FY + H * 0.1);
      mist.addColorStop(0, 'rgba(18,48,42,0)');
      mist.addColorStop(0.75, `rgba(18,52,46,${[0.4, 0.3, 0.12][ti]})`);
      mist.addColorStop(1, 'rgba(6,17,14,0)');
      g.fillStyle = mist;
      g.fillRect(-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN);
    });
  }

  function buildLayer(def: LayerDef, depth: number, rand: () => number): Layer {
    const s = clamp(H / 900, 0.6, 1.3);
    const density = W < 640 ? 1.35 : 1;
    const phases = [rand() * 6, rand() * 6, rand() * 6];
    const blades = new Map<string, Plant[]>();
    const stems: Plant[] = [];
    // Plant across a wider span than the screen so the wide shot is full too.
    for (let x = -0.3 * W; x < 1.3 * W; x += def.spacing * density * (0.6 + rand() * 0.8)) {
      const edge = edgeOf(x);
      if (depth === 2 && edge < def.clearing + rand() * 0.15) continue;
      const base = groundAt(def, phases, x) + rand() * 6;
      const tall = def.tall[0] + rand() * (def.tall[1] - def.tall[0]);
      const low = smoothstep(0, def.clearing + 0.25, edge);
      const h = tall * s * (depth === 0 ? 0.7 + 0.5 * edge : 0.3 + 1.2 * low);
      const color =
        def.litColor && edge < 0.4 && rand() < 0.5 ? def.litColor : def.palette[Math.floor(rand() * def.palette.length)];
      const outward = Math.sign(x - W / 2) * edge * def.radial;
      const plant: Plant = {
        x, base, h,
        w: def.bladeWidth * (0.7 + rand() * 0.6) * s,
        lean: (rand() - 0.5) * 0.35 + outward,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 0.7,
        flex: [0.6, 0.8, 0.45][depth] * (0.6 + rand() * 0.8),
        tipX: x, tipY: base - h,
      };
      const list = blades.get(color) ?? [];
      list.push(plant);
      blades.set(color, list);

      if (rand() < def.flowerChance * (0.25 + edge)) {
        const types: Flower['type'][] = ['puff', 'daisy', 'bell', 'ember'];
        const type = types[Math.floor(rand() * types.length)];
        const color = { puff: C.puff, daisy: C.daisy, bell: C.bell, ember: C.ember }[type];
        const stemH = (depth === 0 ? 30 + rand() * 70 : 30 + rand() * 70 + low * 80) * s;
        stems.push({
          x, base, h: stemH, w: 1,
          lean: (rand() - 0.5) * 0.2 + outward * 0.5,
          phase: rand() * Math.PI * 2,
          speed: 0.4 + rand() * 0.5,
          flex: 0.5 + rand() * 0.4,
          tipX: x, tipY: base - stemH,
          flower: { type, r: ([3, 6, 7][depth] + rand() * 4) * s, color, phase: rand() * Math.PI * 2 },
        });
      }
    }

    const shrubs: Shrub[] = [];
    const sprites = shrubSprites[def.shrubs.tone];
    // Shrubs scale with the width too, and on a narrow screen the ones in front
    // of Leafy keep to the sides so they never cover him.
    const narrow = W < 640;
    const minEdge = narrow && depth > 0 ? Math.max(def.shrubs.minEdge, 0.85) : def.shrubs.minEdge;
    const sw = clamp(W / 1100, 0.5, 1);
    for (let i = 0; i < def.shrubs.count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const u = 0.5 + side * (minEdge + rand() * (1.15 - minEdge)) * 0.5;
      const x = u * W;
      const scale = (def.shrubs.size[0] + rand() * (def.shrubs.size[1] - def.shrubs.size[0])) * s * sw;
      shrubs.push({ sprite: sprites[i % sprites.length], x, y: groundAt(def, phases, x) + 10 * s, scale, flip: rand() < 0.5 });
    }
    shrubs.sort((a, b) => a.y - b.y);
    return { def, phases, blades, stems, shrubs };
  }

  function buildLayers(rand: () => number) {
    const s = clamp(H / 900, 0.6, 1.3);
    far = buildLayer(FAR, 0, rand);
    berm = buildLayer(BERM, 1, rand);
    near = buildLayer(NEAR, 2, rand);
    floorPhases = [rand() * 6];

    // Moss across the floor in perspective: fine near Leafy, coarser toward us,
    // spreading out from his feet.
    floorMoss = [];
    const count = Math.round(clamp(W / 2.2, 180, 650));
    for (let i = 0; i < count; i++) {
      const depth = Math.pow(rand(), 1.6); // 0 at his feet, 1 at the bottom of the screen
      const y = FY + 4 + depth * (H * 1.05 - FY);
      const spread = (0.08 + depth * 0.9) * W * 0.6;
      const x = FX + (rand() + rand() - 1) * spread;
      const lit = clamp(1 - depth * 1.6, 0, 1);
      const bloom = rand() < 0.06;
      floorMoss.push({
        x, y,
        r: (bloom ? 1.4 + rand() * 1.4 : 0.6 + rand() * 1.4) * s * (0.6 + depth * 1.6),
        alpha: bloom ? 0.85 : (0.14 + rand() * 0.45) * (0.3 + lit),
        color: bloom ? C.ember : rand() < 0.6 ? [150, 200, 100] : [196, 226, 140],
      });
    }
    // Streaks of light running out across the floor from his feet.
    streaks = Array.from({ length: 11 }, (_, i) => ({
      angle: Math.PI / 2 + ((i - 5) / 5) * 1.25 + (rand() - 0.5) * 0.08,
      width: (2 + rand() * 6) * s,
      alpha: 0.035 + rand() * 0.04,
    }));
    // Rays fanning out behind him.
    rays = Array.from({ length: 18 }, (_, i) => ({
      angle: -Math.PI / 2 + ((i - 8.5) / 9) * 1.7 + (rand() - 0.5) * 0.06,
      width: 0.025 + rand() * 0.05,
      alpha: 0.03 + rand() * 0.04,
      phase: rand() * 6,
    }));

    const fs = clamp(Math.min(W, H) / 800, 0.6, 1.4);
    ferns = [
      { x: -0.04, y: 1.03, angle: -0.35, flip: false, scale: 1.15 },
      { x: 0.07, y: 1.06, angle: -0.8, flip: false, scale: 0.85 },
      { x: 1.04, y: 1.03, angle: 0.35, flip: true, scale: 1.2 },
      { x: 0.93, y: 1.07, angle: 0.75, flip: true, scale: 0.8 },
    ].map((p, i) => ({
      sprite: fernSprites[i % fernSprites.length],
      x: p.x * W, y: p.y * H, angle: p.angle, scale: p.scale * fs, flip: p.flip, phase: rand() * 6,
    }));

    fog = [0, 1, 2, 3].map((i) => ({
      x: rand() * W,
      y: FY + H * (i === 3 ? 0.3 : -0.04 + rand() * 0.1),
      w: W * (0.5 + rand() * 0.4),
      h: H * (0.12 + rand() * 0.1),
      speed: (6 + rand() * 10) * (i % 2 ? -1 : 1),
      alpha: 0.06 + rand() * 0.05,
    }));

    vines = [];
    const vineCount = W < 640 ? 3 : 6;
    for (let i = 0; i < vineCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const u = side < 0 ? 0.01 + rand() * 0.16 : 0.99 - rand() * 0.16;
      const leaves = Array.from({ length: 10 + Math.floor(rand() * 10) }, () => ({
        t: 0.15 + rand() * 0.85,
        side: rand() < 0.5 ? -1 : 1,
        size: 0.6 + rand() * 0.8,
      }));
      vines.push({ x: u * W, len: H * (0.12 + rand() * 0.26), phase: rand() * 6, leaves });
    }
  }

  function buildCurtain(rand: () => number) {
    // The foreground the camera starts behind: dark, close, out of focus.
    const cx = W / 2;
    const cy = H * VANISH_Y;
    const sharp = makeCanvas(W, H);
    const g = sharp.getContext('2d')!;
    const s = clamp(Math.min(W, H) / 800, 0.6, 1.6);

    g.fillStyle = '#010302';
    const trunk = (x0: number, x1: number, x2: number, x3: number) => {
      g.beginPath();
      g.moveTo(x0, H + 20);
      g.lineTo(x1, H + 20);
      g.lineTo(x3, -20);
      g.lineTo(x2, -20);
      g.closePath();
      g.fill();
    };
    // Splayed outward, like the frame of a sunburst.
    trunk(0.0 * W, 0.12 * W, -0.12 * W, 0.0 * W);
    trunk(0.88 * W, 1.0 * W, 1.0 * W, 1.12 * W);

    const big = (sprite: HTMLCanvasElement, x: number, y: number, sc: number) =>
      g.drawImage(sprite, x - (sprite.width * sc) / 2, y - sprite.height * sc, sprite.width * sc, sprite.height * sc);
    const dark = shrubSprites.dark;
    const k = Math.max(W, H * 0.8) / 260;
    big(dark[0], 0.12 * W, H * 1.04, 0.55 * k);
    big(dark[1], 0.32 * W, H * 1.1, 0.4 * k);
    big(dark[2], 0.84 * W, H * 0.86, 0.3 * k);
    big(dark[0], 0.95 * W, H * 1.05, 0.5 * k);
    big(dark[1], 0.68 * W, H * 1.12, 0.38 * k);

    // Dense blades along the bottom leaning outward, leaving a window onto the clearing.
    g.fillStyle = '#020604';
    g.beginPath();
    for (let x = -10; x < W + 10; x += 5 + rand() * 6) {
      const window = 1 - smoothstep(0.08, 0.2, Math.abs(x / W - 0.5));
      const h = H * (0.1 + rand() * 0.3) * (1 - window * 0.8);
      const lean = (Math.sign(x - cx) * 0.35 + (rand() - 0.5) * 0.4) * h;
      const w = (5 + rand() * 7) * s;
      g.moveTo(x - w / 2, H + 4);
      g.quadraticCurveTo(x + lean * 0.3, H - h * 0.55, x + lean, H - h);
      g.quadraticCurveTo(x + lean * 0.3 + w * 0.3, H - h * 0.55, x + w / 2, H + 4);
    }
    g.fill();

    g.globalCompositeOperation = 'source-atop';
    const rim = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.6);
    rim.addColorStop(0, 'rgba(170,220,140,0.42)');
    rim.addColorStop(0.45, 'rgba(70,120,70,0.18)');
    rim.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rim;
    g.fillRect(0, 0, W, H);

    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = cx + side * (0.22 + rand() * 0.25) * W;
      const y = H * (0.62 + rand() * 0.3);
      const r = (14 + rand() * 18) * s;
      g.globalAlpha = 0.35;
      g.drawImage(glowSprite([C.daisy, C.ember, C.bell, C.magic][i % 4]), x - r, y - r, r * 2, r * 2);
    }

    curtain = makeCanvas(W, H);
    const soft = curtain.getContext('2d')!;
    soft.filter = `blur(${Math.round(2 + 2 * s)}px)`;
    soft.drawImage(sharp, 0, 0);
  }

  function buildPatch(rand: () => number) {
    // The grass Leafy stands in, at his scale: behind and in front of his feet.
    backTufts = [];
    frontTufts = [];
    patchMoss = [];
    const tri = () => (rand() + rand()) / 2 - 0.5;
    for (let i = 0; i < 56; i++) {
      const x = tri() * 1.9;
      backTufts.push({
        x, y: -0.03 + rand() * 0.03,
        h: 0.06 + Math.abs(x) * 0.24 + rand() * 0.08,
        w: 0.014 + rand() * 0.012,
        lean: (rand() - 0.5) * 0.4 + x * 0.35,
        phase: rand() * 6,
        color: ['#16331f', '#234a2a', '#3d6a38'][Math.floor(rand() * 3)],
      });
    }
    for (let i = 0; i < 44; i++) {
      const x = tri() * 2;
      const center = Math.abs(x) < 0.28;
      frontTufts.push({
        x, y: 0.012 + rand() * 0.05,
        // Short in front of his feet so they show, taller to the sides.
        h: center ? 0.015 + rand() * 0.035 : 0.06 + rand() * 0.15,
        w: 0.016 + rand() * 0.014,
        lean: (rand() - 0.5) * 0.5 + x * 0.35,
        phase: rand() * 6,
        color: ['#07140c', '#0d2214', '#12301b'][Math.floor(rand() * 3)],
      });
    }
    for (let i = 0; i < 80; i++) {
      const x = tri() * 1.7;
      const bloom = rand() < 0.1;
      patchMoss.push({
        x, y: -0.005 + rand() * 0.06,
        r: bloom ? 0.008 + rand() * 0.006 : 0.004 + rand() * 0.007,
        alpha: bloom ? 0.9 : 0.3 + rand() * 0.5,
        color: bloom ? (rand() < 0.5 ? C.ember : C.daisy) : rand() < 0.6 ? [150, 200, 100] : [196, 226, 140],
      });
    }
  }

  function buildParticles(rand: () => number) {
    const count = Math.round(clamp((W * H) / 18000, 30, 100));
    particles = Array.from({ length: count }, () => {
      const firefly = rand() < 0.22;
      const palette = [C.spore, C.spore, C.teal, C.magic];
      return {
        x: rand() * W,
        y: H * (0.1 + rand() * 0.9),
        vx: (rand() - 0.5) * 6,
        vy: -(3 + rand() * 9),
        size: firefly ? 1.6 + rand() * 1.4 : 0.6 + rand() * 1.2,
        phase: rand() * Math.PI * 2,
        twinkle: 0.4 + rand() * 1.2,
        color: firefly ? C.firefly : palette[Math.floor(rand() * palette.length)],
        firefly,
      };
    });
    bokeh = Array.from({ length: W < 640 ? 5 : 9 }, () => ({
      x: rand() * W,
      y: rand() * H,
      r: (24 + rand() * 50) * clamp(W / 1440, 0.6, 1.2),
      vx: (rand() - 0.5) * 8,
      vy: -(2 + rand() * 5),
      alpha: 0.05 + rand() * 0.08,
      phase: rand() * 6,
    }));
  }

  function resize() {
    const rect = back.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    FX = W / 2;
    FY = H * FEET_REF;
    dpr = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.25 : 1.5);
    for (const c of [back, front]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    const rand = mulberry32(20261207);
    buildBackground(rand);
    buildLayers(rand);
    buildCurtain(rand);
    buildPatch(rand);
    buildParticles(rand);
  }

  // ---------- Camera ----------

  interface View {
    push: number;
    vx: number; // wide-shot vanishing point
    vy: number;
    charX: number;
    charY: number;
    charV: number; // Leafy's visible height on screen
    feetX: number;
    feetY: number;
  }

  function computeView(): View {
    const cam = opts.getCamera();
    const base = opts.getBaseVisible();
    const vx = W / 2;
    const vy = H * VANISH_Y;
    const home = opts.getHome() ?? { x: vx, y: vy, visible: base };
    const close = base * CLOSE_UP;
    const pushedV = zoom(close * INTRO_FRACTION, close, cam.push);
    const charX = lerp(vx, home.x, cam.rise);
    const charY = lerp(vy, home.y, cam.rise);
    const charV = lerp(pushedV, home.visible, cam.rise);
    return { push: cam.push, vx, vy, charX, charY, charV, feetX: charX, feetY: charY + CHARACTER.feet * charV };
  }

  /**
   * Puts a layer's own coordinates on screen: its reference feet point follows
   * Leafy's real feet by `follow`, and it scales about that point with the dolly.
   */
  function setLayerTransform(
    ctx: CanvasRenderingContext2D,
    v: View,
    layer: { intro: number; follow: number; parallax: number },
  ) {
    const s = zoom(layer.intro, 1, v.push);
    const tx = FX + (v.feetX - FX) * layer.follow + pointer.x * layer.parallax;
    const ty = FY + (v.feetY - FY) * layer.follow + pointer.y * layer.parallax * 0.4;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (tx - s * FX), dpr * (ty - s * FY));
  }

  function placeCharacter(v: View) {
    const base = opts.getBaseVisible();
    const size = base / CHARACTER.fraction;
    const sc = v.charV / base;
    const x = v.charX - size / 2 + pointer.x * FLOOR.parallax;
    const y = v.charY - size / 2 - CHARACTER.centerOffset * size * sc + pointer.y * FLOOR.parallax * 0.4;
    charEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
  }

  // ---------- Drawing ----------

  function drawGround(ctx: CanvasRenderingContext2D, layer: Layer) {
    const d = layer.def;
    const top = FY + H * (d.horizon - d.edge);
    const grad = ctx.createLinearGradient(0, top, 0, FY + H * (d.horizon + 0.3));
    grad.addColorStop(0, d.top);
    grad.addColorStop(1, d.bottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    // Reaches well past the screen so a layer shrunk for the wide shot still covers.
    ctx.moveTo(-1.5 * W, H * 5);
    for (let x = -1.5 * W; x <= 2.5 * W; x += 16) ctx.lineTo(x, groundAt(d, layer.phases, x));
    ctx.lineTo(2.5 * W, H * 5);
    ctx.closePath();
    ctx.fill();
  }

  function swayOf(phase: number, speed: number, x: number, flex: number, t: number, gust: number) {
    return (Math.sin(t * speed + phase) * 0.55 + gust * Math.sin(t * 0.35 + x * 0.004) * 0.45) * flex;
  }

  function drawShrubs(ctx: CanvasRenderingContext2D, layer: Layer) {
    for (const s of layer.shrubs) {
      const w = s.sprite.width * s.scale;
      const h = s.sprite.height * s.scale;
      if (s.flip) {
        ctx.save();
        ctx.translate(s.x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(s.sprite, -w / 2, s.y - h, w, h);
        ctx.restore();
      } else ctx.drawImage(s.sprite, s.x - w / 2, s.y - h, w, h);
    }
  }

  function drawPlants(ctx: CanvasRenderingContext2D, layer: Layer, t: number) {
    for (const [color, list] of layer.blades) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const p of list) {
        const sway = swayOf(p.phase, p.speed, p.x, p.flex, t, 1);
        const tipX = p.x + p.lean * p.h + sway * p.h * 0.3;
        const tipY = p.base - p.h;
        const cx = p.x + (tipX - p.x) * 0.25;
        const cy = p.base - p.h * 0.55;
        ctx.moveTo(p.x - p.w / 2, p.base);
        ctx.quadraticCurveTo(cx - p.w * 0.2, cy, tipX, tipY);
        ctx.quadraticCurveTo(cx + p.w * 0.35, cy, p.x + p.w / 2, p.base);
        ctx.closePath();
      }
      ctx.fill();
    }

    ctx.strokeStyle = layer.def.stemColor;
    ctx.lineWidth = layer.def.stemWidth;
    ctx.beginPath();
    for (const p of layer.stems) {
      const sway = swayOf(p.phase, p.speed, p.x, p.flex, t, 1.2);
      p.tipX = p.x + p.lean * p.h + sway * p.h * 0.18;
      p.tipY = p.base - p.h + Math.abs(sway) * p.h * 0.03;
      ctx.moveTo(p.x, p.base);
      ctx.quadraticCurveTo(p.x + (p.tipX - p.x) * 0.2, p.base - p.h * 0.6, p.tipX, p.tipY);
    }
    ctx.stroke();
  }

  function drawFlower(ctx: CanvasRenderingContext2D, f: Flower, x: number, y: number, t: number, dim: boolean) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 0.6 + f.phase);
    if (!dim) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(0.32 * pulse * mood.glow, 0, 1) * ctx.globalAlpha;
      const s = f.r * 7;
      ctx.drawImage(glowSprite(f.color), x - s / 2, y - s / 2, s, s);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = dim ? 0.5 : 0.9;
    ctx.fillStyle = rgba(f.color, 1);
    ctx.strokeStyle = rgba(f.color, 0.6);
    switch (f.type) {
      case 'puff': {
        ctx.lineWidth = f.r * 0.08;
        ctx.beginPath();
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2 + f.phase;
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * f.r, y + Math.sin(a) * f.r);
        }
        ctx.stroke();
        break;
      }
      case 'daisy': {
        ctx.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + f.phase;
          ctx.ellipse(x + Math.cos(a) * f.r * 0.5, y + Math.sin(a) * f.r * 0.5, f.r * 0.5, f.r * 0.18, a, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.fillStyle = rgba(C.ember, 1);
        ctx.beginPath();
        ctx.arc(x, y, f.r * 0.18, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      default: {
        const n = f.type === 'bell' ? 4 : 3;
        ctx.beginPath();
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + f.phase;
          const px = x + Math.cos(a) * f.r * 0.45;
          const py = y + Math.sin(a) * f.r * 0.45;
          ctx.moveTo(px + f.r * 0.32, py);
          ctx.arc(px, py, f.r * 0.32, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFlowers(ctx: CanvasRenderingContext2D, layer: Layer, t: number, dim: boolean) {
    for (const p of layer.stems) drawFlower(ctx, p.flower!, p.tipX, p.tipY, t, dim);
  }

  function drawMoss(ctx: CanvasRenderingContext2D, list: Moss[]) {
    for (const m of list) {
      ctx.globalAlpha = clamp(m.alpha * (0.7 + 0.3 * mood.light), 0, 1);
      ctx.fillStyle = rgba(m.color, 1);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawLayer(ctx: CanvasRenderingContext2D, layer: Layer, t: number, dim: boolean) {
    drawGround(ctx, layer);
    drawShrubs(ctx, layer);
    drawPlants(ctx, layer, t);
    drawFlowers(ctx, layer, t, dim);
  }

  /** The clearing floor, in layer space: its top edge runs through the feet point. */
  function drawFloor(ctx: CanvasRenderingContext2D) {
    const grad = ctx.createLinearGradient(0, FY - H * 0.02, 0, H);
    grad.addColorStop(0, '#16301f');
    grad.addColorStop(0.12, '#0d1f15');
    grad.addColorStop(0.5, '#07130d');
    grad.addColorStop(1, '#040a07');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-1.5 * W, H * 5);
    for (let x = -1.5 * W; x <= 2.5 * W; x += 16) ctx.lineTo(x, floorAt(x));
    ctx.lineTo(2.5 * W, H * 5);
    ctx.closePath();
    ctx.fill();

    // The lit clearing where he stands.
    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    ctx.translate(FX, FY + H * 0.01);
    ctx.scale(1, 0.32);
    const r = W * 0.36;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, `rgba(170,220,120,${0.16 * mood.light * (1 - 0.55 * mood.emphasis)})`);
    glow.addColorStop(0.45, `rgba(80,150,90,${0.06 * mood.light})`);
    glow.addColorStop(1, 'rgba(30,60,40,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    // Light streaks running out from his feet: the radiating floor.
    const reach = H * 1.2;
    const fade = ctx.createRadialGradient(FX, FY, 0, FX, FY, reach);
    fade.addColorStop(0, `rgba(185,232,165,${0.9 * (1 - 0.7 * mood.emphasis)})`);
    fade.addColorStop(0.5, 'rgba(185,232,165,0.25)');
    fade.addColorStop(1, 'rgba(185,232,165,0)');
    ctx.fillStyle = fade;
    for (const s of streaks) {
      ctx.globalAlpha = s.alpha * mood.light;
      const ex = FX + Math.cos(s.angle) * reach;
      const ey = FY + Math.sin(s.angle) * reach;
      const nx = -Math.sin(s.angle) * s.width;
      const ny = Math.cos(s.angle) * s.width;
      ctx.beginPath();
      ctx.moveTo(FX, FY + 2);
      ctx.lineTo(ex + nx * 6, ey + ny * 6);
      ctx.lineTo(ex - nx * 6, ey - ny * 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawMoss(ctx, floorMoss);
  }

  function drawTufts(ctx: CanvasRenderingContext2D, tufts: Tuft[], t: number) {
    for (const tuft of tufts) {
      const sway = Math.sin(t * 0.9 + tuft.phase) * 0.12;
      const tipX = tuft.x + tuft.lean * tuft.h + sway * tuft.h;
      ctx.fillStyle = tuft.color;
      ctx.beginPath();
      ctx.moveTo(tuft.x - tuft.w / 2, tuft.y);
      ctx.quadraticCurveTo(tuft.x, tuft.y - tuft.h * 0.6, tipX, tuft.y - tuft.h);
      ctx.quadraticCurveTo(tuft.x + tuft.w * 0.3, tuft.y - tuft.h * 0.5, tuft.x + tuft.w / 2, tuft.y);
      ctx.fill();
    }
  }

  function setPatchTransform(ctx: CanvasRenderingContext2D, v: View) {
    const px = pointer.x * FLOOR.parallax;
    const py = pointer.y * FLOOR.parallax * 0.4;
    ctx.setTransform(dpr * v.charV, 0, 0, dpr * v.charV, dpr * (v.feetX + px), dpr * (v.feetY + py));
  }

  function drawPatchBack(ctx: CanvasRenderingContext2D, v: View, t: number) {
    setPatchTransform(ctx, v);
    // Contact shadow: where his feet press into the moss.
    ctx.save();
    ctx.scale(1, 0.12);
    const shadow = ctx.createRadialGradient(0, 0.05, 0, 0, 0.05, 0.42);
    shadow.addColorStop(0, 'rgba(0,0,0,0.55)');
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(-0.5, -0.5, 1, 1.1);
    ctx.restore();
    drawTufts(ctx, backTufts, t);
    drawMoss(ctx, patchMoss);
  }

  function drawRays(ctx: CanvasRenderingContext2D, v: View, t: number) {
    // A sunburst fanning out behind him; it softens once the chat takes focus.
    const reach = Math.max(W, H) * 1.1;
    const strength = mood.light * (1 - 0.75 * mood.emphasis);
    const grad = ctx.createRadialGradient(v.charX, v.charY, v.charV * 0.2, v.charX, v.charY, reach);
    grad.addColorStop(0, 'rgba(190,240,200,1)');
    grad.addColorStop(0.35, 'rgba(150,220,200,0.35)');
    grad.addColorStop(1, 'rgba(150,220,200,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = grad;
    for (const r of rays) {
      const a = r.angle + Math.sin(t * 0.08 + r.phase) * 0.02;
      ctx.globalAlpha = r.alpha * strength * (0.8 + 0.2 * Math.sin(t * 0.3 + r.phase));
      ctx.beginPath();
      ctx.moveTo(v.charX, v.charY);
      ctx.lineTo(v.charX + Math.cos(a - r.width) * reach, v.charY + Math.sin(a - r.width) * reach);
      ctx.lineTo(v.charX + Math.cos(a + r.width) * reach, v.charY + Math.sin(a + r.width) * reach);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The pool of light he lives in.
    const breathe = 1 + 0.06 * Math.sin(t * 0.5);
    const radius = Math.max(70, v.charV * 0.55) * 3.4 * breathe;
    const pool = ctx.createRadialGradient(v.charX, v.charY, 0, v.charX, v.charY, radius);
    const k = mood.light * (1 - 0.6 * mood.emphasis);
    pool.addColorStop(0, `rgba(205,240,190,${0.15 * k})`);
    pool.addColorStop(0.3, `rgba(90,170,140,${0.1 * k})`);
    pool.addColorStop(1, 'rgba(20,60,50,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(v.charX - radius, v.charY - radius, radius * 2, radius * 2);
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawFocusLight(ctx: CanvasRenderingContext2D) {
    // Once the chat appears, the floor around the composer takes the light.
    const rect = opts.getFocus();
    if (!rect || mood.emphasis < 0.01) return;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.28);
    const r = Math.max(rect.w * 0.75, 220);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, `rgba(185,232,165,${0.34 * mood.emphasis})`);
    glow.addColorStop(0.4, `rgba(110,190,140,${0.14 * mood.emphasis})`);
    glow.addColorStop(1, 'rgba(40,90,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawHaze(ctx: CanvasRenderingContext2D, v: View) {
    // Aerial perspective: a band of mist sitting on the far ground behind him.
    const y = v.feetY;
    const g = ctx.createLinearGradient(0, y - H * 0.3, 0, y + H * 0.04);
    g.addColorStop(0, 'rgba(18,56,48,0)');
    g.addColorStop(0.8, 'rgba(18,56,48,0.32)');
    g.addColorStop(1, 'rgba(18,56,48,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - H * 0.3, W, H * 0.34);
  }

  function drawFog(ctx: CanvasRenderingContext2D, t: number, which: 'back' | 'front', v: View) {
    const sprite = glowSprite(C.fog);
    const dy = v.feetY - FY;
    ctx.globalCompositeOperation = 'lighter';
    fog.forEach((f, i) => {
      if ((i === 3) !== (which === 'front')) return;
      const span = W + f.w;
      const x = ((((f.x + t * f.speed) % span) + span) % span) - f.w / 2;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(sprite, x - f.w / 2, f.y + dy - f.h / 2, f.w, f.h);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function stepParticles(dt: number, v: View, t: number) {
    const orbitR = Math.max(70, v.charV * 0.55) * 1.7;
    const reach = Math.max(W, H) * 0.65;
    for (const p of particles) {
      let vx = p.vx + Math.sin(t * 0.3 + p.phase) * 4;
      let vy = p.vy;
      if (mood.attract > 0.01) {
        const dx = v.charX - p.x;
        const dy = v.charY - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const influence = mood.attract * clamp(1 - d / reach, 0, 1);
        const radial = ((d - orbitR) / d) * 0.9;
        const ox = dx * radial - (dy / d) * 34;
        const oy = dy * radial + (dx / d) * 34;
        vx += (ox - vx) * influence;
        vy += (oy - vy) * influence;
      }
      p.x += vx * dt;
      p.y += vy * dt;
      if (p.y < -12) {
        p.y = H + 12;
        p.x = Math.random() * W;
      }
      if (p.x < -12) p.x = W + 12;
      if (p.x > W + 12) p.x = -12;
    }
    for (const b of bokeh) {
      b.x += (b.vx + Math.sin(t * 0.2 + b.phase) * 3) * dt;
      b.y += b.vy * dt;
      if (b.y < -b.r) {
        b.y = H + b.r;
        b.x = Math.random() * W;
      }
      if (b.x < -b.r) b.x = W + b.r;
      if (b.x > W + b.r) b.x = -b.r;
    }
  }

  function drawParticles(ctx: CanvasRenderingContext2D, t: number) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      const s = Math.sin(t * p.twinkle + p.phase);
      const a = p.firefly ? Math.pow(Math.max(0, s), 3) * 0.9 : 0.35 + 0.3 * s;
      ctx.globalAlpha = clamp(a * mood.glow, 0, 1);
      const size = p.size * (p.firefly ? 9 : 6);
      ctx.drawImage(glowSprite(p.color), p.x - size / 2, p.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawBokeh(ctx: CanvasRenderingContext2D, t: number) {
    ctx.globalCompositeOperation = 'lighter';
    const sprite = glowSprite(C.spore);
    for (const b of bokeh) {
      ctx.globalAlpha = b.alpha * (0.75 + 0.25 * Math.sin(t * 0.4 + b.phase)) * mood.glow;
      ctx.drawImage(sprite, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** `out`/`down` push each fern off its own corner (used while they drift in). */
  function drawFerns(ctx: CanvasRenderingContext2D, t: number, out = 0, down = 0) {
    for (const f of ferns) {
      ctx.save();
      ctx.translate(f.x + (f.x < W / 2 ? -out : out), f.y + down);
      ctx.rotate(f.angle + Math.sin(t * 0.5 + f.phase) * 0.025);
      ctx.scale(f.flip ? -f.scale : f.scale, f.scale);
      ctx.drawImage(f.sprite, -24, -(f.sprite.height - 16));
      ctx.restore();
    }
  }

  function drawVines(ctx: CanvasRenderingContext2D, t: number) {
    const s = clamp(H / 900, 0.6, 1.3);
    ctx.setTransform(dpr, 0, 0, dpr, dpr * pointer.x * 26, 0);
    ctx.strokeStyle = '#030805';
    ctx.fillStyle = '#04100a';
    ctx.lineWidth = 2 * s;
    for (const v of vines) {
      const sway = Math.sin(t * 0.4 + v.phase) * v.len * 0.06;
      const endX = v.x + sway;
      const at = (u: number) => ({
        x: (1 - u) ** 2 * v.x + 2 * (1 - u) * u * (v.x + sway * 0.2) + u * u * endX,
        y: u * v.len,
      });
      ctx.beginPath();
      ctx.moveTo(v.x, -4);
      ctx.quadraticCurveTo(v.x + sway * 0.2, v.len * 0.5, endX, v.len);
      ctx.stroke();
      for (const leaf of v.leaves) {
        const p = at(leaf.t);
        const len = 13 * leaf.size * s;
        const a = Math.PI / 2 + leaf.side * 0.9;
        ctx.beginPath();
        ctx.ellipse(p.x + Math.cos(a) * len * 0.5, p.y + Math.sin(a) * len * 0.5, len * 0.55, len * 0.22, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function renderBack(v: View, t: number) {
    const ctx = bctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // Solid base first, so a dropped cache never smears frames together.
    ctx.fillStyle = '#06110e';
    ctx.fillRect(0, 0, W, H);

    setLayerTransform(ctx, v, BG);
    ctx.drawImage(bg, -MARGIN, -MARGIN);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRays(ctx, v, t);

    setLayerTransform(ctx, v, FAR);
    drawLayer(ctx, far, t, false);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFog(ctx, t, 'back', v);
    drawHaze(ctx, v);

    setLayerTransform(ctx, v, FLOOR);
    drawFloor(ctx);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawParticles(ctx, t);

    // A breath of mist directly behind Leafy separates him from the forest.
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.12 * (1 - 0.6 * mood.emphasis);
    const m = v.charV * 3.2;
    ctx.drawImage(glowSprite(C.fog), v.charX - m / 2, v.charY - m * 0.45, m, m * 0.8);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    drawPatchBack(ctx, v, t);
  }

  function renderFront(v: View, t: number) {
    const ctx = fctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);

    // The grass he stands in, in front of his feet.
    setPatchTransform(ctx, v);
    drawTufts(ctx, frontTufts, t);

    setLayerTransform(ctx, v, BERM);
    drawLayer(ctx, berm, t, false);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFog(ctx, t, 'front', v);

    // Near ground, fading in over most of the push as the curtain clears.
    const nearAlpha = smoothstep(0.2, 0.95, v.push);
    if (nearAlpha > 0.01) {
      ctx.globalAlpha = nearAlpha;
      setLayerTransform(ctx, v, NEAR);
      drawLayer(ctx, near, t, true);
      ctx.globalAlpha = 1;
    }

    // The ferns are right at the lens: rather than growing out of the middle of
    // the frame, they drift in from the bottom corners at full size as the
    // camera settles, during the slow end of the push.
    const fernIn = smoothstep(0.5, 1, v.push);
    if (fernIn > 0.01) {
      const settled = { ...v, push: 1 };
      setLayerTransform(ctx, settled, { intro: 1, follow: 1.4, parallax: NEAR.parallax * 1.2 });
      const away = 1 - fernIn;
      ctx.globalAlpha = fernIn;
      drawFerns(ctx, t, away * W * 0.18, away * H * 0.22);
      ctx.globalAlpha = 1;
    }

    drawFocusLight(ctx);

    // The opening curtain sweeps past the lens during the push.
    const curtainAlpha = 1 - smoothstep(0.4, 0.9, v.push);
    if (curtainAlpha > 0.01) {
      const s = zoom(1, 5.5, v.push);
      const sway = Math.sin(t * 0.5) * 3;
      ctx.globalAlpha = curtainAlpha;
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (v.vx * (1 - s) + sway), dpr * v.vy * (1 - s));
      ctx.drawImage(curtain, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    drawVines(ctx, t);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBokeh(ctx, t);
  }

  function render(t: number, dt: number) {
    const target = MOODS[opts.getMood()];
    mood.light = smooth(mood.light, target.light, dt, 0.8);
    mood.attract = smooth(mood.attract, target.attract, dt, 1.2);
    mood.glow = smooth(mood.glow, target.glow, dt, 0.8);
    mood.emphasis = smooth(mood.emphasis, opts.getEmphasis(), dt, 0.9);
    pointer.x = smooth(pointer.x, pointer.tx, dt, 0.6);
    pointer.y = smooth(pointer.y, pointer.ty, dt, 0.6);

    const v = computeView();
    placeCharacter(v);
    stepParticles(dt, v, t);
    renderBack(v, t);
    renderFront(v, t);
  }

  // ---------- Loop & lifecycle ----------

  let frameId = 0;
  let last = 0;
  const loop = (now: number) => {
    const t = now / 1000;
    const dt = last ? Math.min(t - last, 0.05) : 0;
    last = t;
    render(t, dt);
    frameId = requestAnimationFrame(loop);
  };

  const staticFrame = () => {
    Object.assign(mood, MOODS[opts.getMood()], { attract: 0, emphasis: opts.getEmphasis() });
    render(8, 0);
  };

  // Reduced motion: still frames, redrawn only when something changes.
  let staticKey = '';
  const staticLoop = () => {
    const home = opts.getHome();
    const focus = opts.getFocus();
    const key = `${opts.getMood()}|${opts.getEmphasis()}|${home?.x}|${home?.y}|${home?.visible}|${focus?.y}`;
    if (key !== staticKey) {
      staticKey = key;
      staticFrame();
    }
    frameId = requestAnimationFrame(staticLoop);
  };

  const start = () => {
    cancelAnimationFrame(frameId);
    last = 0;
    staticKey = '';
    frameId = requestAnimationFrame(opts.reducedMotion() ? staticLoop : loop);
  };

  const onResize = () => {
    resize();
    staticKey = '';
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = e.clientX / W - 0.5;
    pointer.ty = e.clientY / H - 0.5;
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
  };
  const onRestored = () => {
    resize();
    start();
  };

  resize();
  start();
  window.addEventListener('resize', onResize);
  window.addEventListener('pointermove', onPointer, { passive: true });
  for (const c of [back, front]) {
    c.addEventListener('contextlost', onLost);
    c.addEventListener('contextrestored', onRestored);
  }

  return {
    invalidate() {
      staticKey = '';
    },
    destroy() {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
      for (const c of [back, front]) {
        c.removeEventListener('contextlost', onLost);
        c.removeEventListener('contextrestored', onRestored);
      }
    },
  };
}
