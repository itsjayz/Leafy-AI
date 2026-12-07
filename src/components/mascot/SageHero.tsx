import type { RefObject } from 'react';
import { motion } from 'motion/react';
import { heroMetrics } from '../../lib/stage';

interface Props {
  compact: boolean;
  onWave: () => void;
  /** Leafy is drawn by the stage; this box marks where he rests. */
  homeRef: RefObject<HTMLDivElement | null>;
  viewport: { w: number; h: number };
  interactive: boolean;
}

const spring = { type: 'spring', bounce: 0, duration: 0.6 } as const;

/**
 * Leafy's place above the conversation. Large on the landing screen; once a
 * conversation starts it settles smaller in the same spot and the chat grows
 * beneath it. The box is also the button: tap Leafy to say hello.
 */
export function SageHero({ compact, onWave, homeRef, viewport, interactive }: Props) {
  const { large, small } = heroMetrics(viewport);
  const visible = compact ? small : large;

  return (
    <div className="relative flex w-full shrink-0 flex-col items-center">
      <motion.div
        ref={homeRef}
        className="relative mt-1"
        initial={false}
        animate={{ height: visible, width: visible * 0.62 }}
        transition={spring}
      >
        <button
          type="button"
          tabIndex={interactive ? 0 : -1}
          onPointerDown={onWave}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onWave()}
          aria-label="Leafy the sage. Say hello."
          className="sage-anchor absolute inset-0 rounded-[40%]"
        />
      </motion.div>

      {/* Breathing room under Leafy's feet. (The thinking flowers live in the conversation.) */}
      <div className="h-7" aria-hidden="true" />
    </div>
  );
}
