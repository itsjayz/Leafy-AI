import RiveCanvas from '@rive-app/canvas-advanced';
import type {
  Artboard,
  File as RiveFile,
  LinearAnimationInstance,
  RiveCanvas as RiveRuntime,
  WrappedRenderer,
} from '@rive-app/canvas-advanced';
import wasmUrl from '@rive-app/canvas-advanced/rive.wasm?url';

/*
 * What sobo-v01.riv actually contains (verified with scripts/inspect-riv.mjs
 * and by rendering it in the browser):
 *
 * - Artboard "SOBO-Motion-V02" (1080 x 1080, transparent background) holds the
 *   full set of linear animations used here.
 * - Its state machines ("State Machine", "State Machine Test") have no inputs.
 *   "State Machine" is driven by a view model number `numState`
 *   (0 Idle, 1 Hello, 2 Listen, 3 Yes, 4 Talk), but in both the Canvas2D and
 *   WebGL2 runtimes it renders a black frame with a Rive logo instead of the
 *   character, so it can't be shipped as is.
 *
 * So this file plays the named linear animations directly and crossfades
 * between them itself. Re-export the file so the state machine renders the
 * character, and this can switch to `numState` instead.
 */
export const SAGE_SRC = '/sobo-v01.riv';
export const SAGE_ARTBOARD = 'SOBO-Motion-V02';

export const POSES = {
  idle: 'Idle',
  listen: 'Listen',
  talk: 'Talk',
  hello: 'Hello',
  yes: 'Yes',
} as const;
export type SagePose = keyof typeof POSES;

/** Always-on layers, the same ones the file's own state machine keeps running. */
const OVERLAYS = ['Blink', 'Shine', 'Sparkles'];

/** Seconds for a new pose to fully take over. */
const CROSSFADE = 0.5;

/**
 * Per-pose tuning. The wave reads rushed at the file's own speed, so it plays
 * slower and eases in and out over a longer blend.
 */
const SPEED: Partial<Record<SagePose, number>> = { hello: 0.7 };
const BLEND: Partial<Record<SagePose, number>> = { hello: 0.9 };

let runtime: Promise<RiveRuntime> | null = null;
let fileBytes: Promise<Uint8Array> | null = null;

function loadRuntime() {
  runtime ??= RiveCanvas({ locateFile: () => wasmUrl });
  return runtime;
}

function loadBytes() {
  fileBytes ??= fetch(SAGE_SRC)
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load ${SAGE_SRC} (${r.status})`);
      return r.arrayBuffer();
    })
    .then((b) => new Uint8Array(b));
  return fileBytes;
}

interface Layer {
  instance: LinearAnimationInstance;
  speed: number;
  /** Seconds this layer takes to blend in. */
  blend: number;
  /** 0..1: how much this pose has taken over from the ones beneath it. */
  weight: number;
}

export interface SageHandle {
  setPose(pose: SagePose): void;
  /** Call when the canvas's CSS size changes. */
  resize(): void;
  destroy(): void;
}

const easeInOut = (t: number) => t * t * (3 - 2 * t);

export async function mountSage(canvas: HTMLCanvasElement, initialPose: SagePose): Promise<SageHandle> {
  const [rive, bytes] = await Promise.all([loadRuntime(), loadBytes()]);
  const file: RiveFile = await rive.load(bytes);
  const artboard: Artboard = file.artboardByName(SAGE_ARTBOARD);
  const renderer: WrappedRenderer = rive.makeRenderer(canvas);

  const instance = (name: string) => new rive.LinearAnimationInstance(artboard.animationByName(name), artboard);

  // Newest pose last. A pose switch mid-crossfade just adds a layer on top, so
  // the blend always starts from what is on screen now: no jumps.
  const layerFor = (pose: SagePose, from: SagePose, weight: number): Layer => ({
    instance: instance(POSES[pose]),
    speed: SPEED[pose] ?? 1,
    // Blending out of a slow pose is as gentle as blending into it.
    blend: Math.max(BLEND[pose] ?? CROSSFADE, BLEND[from] ?? CROSSFADE),
    weight,
  });
  const layers: Layer[] = [layerFor(initialPose, initialPose, 1)];
  let currentPose = initialPose;
  const overlays = OVERLAYS.map(instance);

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
    }
  };
  resize();

  let last = 0;
  let frameId = 0;
  const frame = (time: number) => {
    const dt = last ? Math.min((time - last) / 1000, 0.1) : 0;
    last = time;

    for (const layer of layers) {
      layer.instance.advance(dt * layer.speed);
      if (layer.weight < 1) layer.weight = Math.min(1, layer.weight + dt / layer.blend);
    }
    layers.forEach((layer, i) => layer.instance.apply(i === 0 ? 1 : easeInOut(layer.weight)));

    // Once the newest pose is fully in, everything under it is invisible.
    const top = layers[layers.length - 1];
    if (layers.length > 1 && top.weight >= 1) {
      layers.splice(0, layers.length - 1).forEach((l) => l.instance.delete());
    }

    for (const overlay of overlays) {
      overlay.advance(dt);
      overlay.apply(1);
    }
    artboard.advance(dt);

    renderer.beginFrame(true);
    renderer.save();
    renderer.align(
      rive.Fit.contain,
      rive.Alignment.center,
      { minX: 0, minY: 0, maxX: canvas.width, maxY: canvas.height },
      artboard.bounds,
    );
    artboard.draw(renderer);
    renderer.restore();

    frameId = rive.requestAnimationFrame(frame);
  };
  frameId = rive.requestAnimationFrame(frame);

  return {
    setPose(pose) {
      if (pose === currentPose) return;
      layers.push(layerFor(pose, currentPose, 0));
      currentPose = pose;
    },
    resize,
    destroy() {
      rive.cancelAnimationFrame(frameId);
      layers.forEach((l) => l.instance.delete());
      overlays.forEach((o) => o.delete());
      renderer.delete();
      artboard.delete();
      file.unref();
    },
  };
}
