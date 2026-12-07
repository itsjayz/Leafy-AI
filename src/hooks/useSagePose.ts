import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatStatus } from '../types/chat';
import type { SagePose } from '../components/mascot/sageRuntime';

interface Inputs {
  status: ChatStatus;
  /** The user has text in the composer. */
  typing: boolean;
  /** Increments when a reply finishes normally. */
  completed: number;
}

/**
 * The Hello animation loops wave → rest → wave. At the 0.7× speed it plays at
 * (see sageRuntime.ts), the second wave ends and the arm is down by ~7.4s, so
 * Leafy settles back only after both waves have finished. Measured by filming
 * the loop frame by frame; re-check if the speed or the .riv changes.
 */
const HELLO_MS = 7400;
const YES_MS = 2800;

/**
 * Maps the chat flow to the sage's poses:
 *   idle → Idle, typing → Listen, thinking → Listen, responding → Talk,
 *   reply finished → Yes for a moment, then back to Idle.
 * A wave (Hello) plays at the intro's close-up, on a new chat, and when Leafy is tapped.
 */
export function useSagePose({ status, typing, completed }: Inputs) {
  const [moment, setMoment] = useState<{ pose: SagePose; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const play = useCallback((pose: SagePose, ms: number) => {
    clearTimeout(timer.current);
    setMoment({ pose, key: Date.now() });
    timer.current = setTimeout(() => setMoment(null), ms);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (completed > 0) play('yes', YES_MS);
  }, [completed, play]);

  // A new request always takes priority over a lingering moment.
  useEffect(() => {
    if (status === 'thinking') {
      clearTimeout(timer.current);
      setMoment(null);
    }
  }, [status]);

  const wave = useCallback(() => play('hello', HELLO_MS), [play]);

  let pose: SagePose;
  if (status === 'thinking') pose = 'listen';
  else if (status === 'responding') pose = 'talk';
  else if (moment) pose = moment.pose;
  else if (typing) pose = 'listen';
  else pose = 'idle';

  return { pose, wave };
}
