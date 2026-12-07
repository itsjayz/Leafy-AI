import { useEffect, useRef, type RefObject } from 'react';
import type { MotionValue } from 'motion/react';
import { CHARACTER, createScene, type ForestMood, type SceneHandle } from './sceneRenderer';
import { SageMascot } from '../mascot/SageMascot';
import type { SagePose } from '../mascot/sageRuntime';

interface Props {
  mood: ForestMood;
  push: MotionValue<number>;
  rise: MotionValue<number>;
  /** Element marking where Leafy rests once the intro is over. */
  homeRef: RefObject<HTMLElement | null>;
  /** The composer, which takes the light once the chat appears. */
  focusRef: RefObject<HTMLElement | null>;
  /** Shift emphasis from Leafy to the chat. */
  chatFocused: boolean;
  /** Leafy's visible height at scale 1. */
  baseVisible: number;
  pose: SagePose;
  /** Darken the forest behind text once there is something to read. */
  veil: boolean;
}

const rectOf = (el: HTMLElement | null) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/**
 * The whole scene, back to front: forest behind, Leafy, forest in front.
 * The renderer positions Leafy every frame so he moves with the camera.
 */
export function ForestStage({ mood, push, rise, homeRef, focusRef, chatFocused, baseVisible, pose, veil }: Props) {
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const charRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneHandle | null>(null);
  const moodRef = useRef(mood);
  const baseRef = useRef(baseVisible);
  const emphasisRef = useRef(chatFocused ? 1 : 0);

  useEffect(() => {
    moodRef.current = mood;
    baseRef.current = baseVisible;
    emphasisRef.current = chatFocused ? 1 : 0;
    sceneRef.current?.invalidate();
  }, [mood, baseVisible, chatFocused]);

  useEffect(() => {
    const back = backRef.current;
    const front = frontRef.current;
    const char = charRef.current;
    if (!back || !front || !char) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mount = () => {
      sceneRef.current?.destroy();
      sceneRef.current = createScene(back, front, char, {
        getMood: () => moodRef.current,
        getCamera: () => ({ push: push.get(), rise: rise.get() }),
        getBaseVisible: () => baseRef.current,
        getEmphasis: () => emphasisRef.current,
        getFocus: () => rectOf(focusRef.current),
        reducedMotion: () => query.matches,
        getHome: () => {
          const r = rectOf(homeRef.current);
          return r && { x: r.x + r.w / 2, y: r.y + r.h / 2, visible: r.h };
        },
      });
    };
    mount();
    query.addEventListener('change', mount);
    return () => {
      query.removeEventListener('change', mount);
      sceneRef.current?.destroy();
      sceneRef.current = null;
    };
  }, [push, rise, homeRef, focusRef]);

  const size = baseVisible / CHARACTER.fraction;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <canvas ref={backRef} className="absolute inset-0 h-full w-full" />
      <div className="forest-vignette absolute inset-0" />
      <div
        className="reading-veil absolute inset-0 transition-opacity duration-700"
        style={{ opacity: veil ? 1 : 0 }}
      />
      <div
        ref={charRef}
        className="absolute left-0 top-0 will-change-transform"
        style={{ width: size, height: size, transformOrigin: '50% 50%' }}
      >
        <SageMascot pose={pose} className="h-full w-full" />
      </div>
      <canvas ref={frontRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
