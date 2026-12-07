import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useMotionValue, type AnimationPlaybackControls } from 'motion/react';

/**
 * The opening shot, from the storyboard:
 *   wide   Leafy small and deep in the forest, framed by foliage.
 *   push   the camera drifts in through the foliage.
 *   hello  close-up; Leafy waves: "Hi, I'm Leafy the sage".
 *   rise   Leafy rises to his place and the chat emerges from below.
 *   done   interactive.
 * Escape or the Skip button finishes it: the camera completes the same path,
 * faster, from wherever it is, so the chat only appears once Leafy is close.
 */
export type IntroPhase = 'wide' | 'push' | 'hello' | 'rise' | 'done';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Slow in, long glide, slow out: a camera on a dolly rather than a zoom. */
const GLIDE = [0.45, 0, 0.15, 1] as const;

const TIMING = {
  hold: 1400, // wide shot, ms
  push: 3.6, // dolly in, s
  /** The greeting starts this long before the push ends, while the camera settles. */
  overlap: 0.8, // s
  hello: 3500, // from the greeting to the rise, ms (Leafy keeps waving as he rises)
  rise: 2.2, // crane up, s
};

export function useIntro() {
  const reduced = useRef(prefersReducedMotion()).current;
  const push = useMotionValue(reduced ? 1 : 0);
  const rise = useMotionValue(reduced ? 1 : 0);
  const [phase, setPhase] = useState<IntroPhase>(reduced ? 'done' : 'wide');
  const run = useRef(0);
  const active = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => {
    if (reduced) return;
    const id = ++run.current;
    const alive = () => run.current === id;

    (async () => {
      await wait(TIMING.hold);
      if (!alive()) return;
      setPhase('push');
      active.current = animate(push, 1, { duration: TIMING.push, ease: GLIDE });
      // The glide's last stretch is a slow settle: greet during it, not after it.
      await wait((TIMING.push - TIMING.overlap) * 1000);
      if (!alive()) return;
      setPhase('hello');
      await wait(TIMING.hello);
      if (!alive()) return;
      setPhase('rise');
      active.current = animate(rise, 1, { duration: TIMING.rise, ease: GLIDE });
      await active.current;
      if (alive()) setPhase('done');
    })();

    return () => {
      run.current++;
      active.current?.stop();
    };
  }, [reduced, push, rise]);

  const skip = useCallback(() => {
    if (push.get() >= 1 && rise.get() >= 1) return;
    const id = ++run.current;
    const alive = () => run.current === id;
    active.current?.stop();
    // Finish the same path from the current camera: in first, then up.
    (async () => {
      if (push.get() < 1) {
        const left = 1 - push.get();
        active.current = animate(push, 1, { duration: 0.6 + 1.2 * left, ease: [0.3, 0, 0.2, 1] });
        await active.current;
        if (!alive()) return;
      }
      setPhase('rise');
      active.current = animate(rise, 1, { duration: 1.5, ease: GLIDE });
      await active.current;
      if (alive()) setPhase('done');
    })();
  }, [push, rise]);

  return { push, rise, phase, skip, uiVisible: phase === 'rise' || phase === 'done' };
}
