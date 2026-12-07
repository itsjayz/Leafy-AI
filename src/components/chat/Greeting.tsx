import { motion } from 'motion/react';
import { SUGGESTIONS } from '../../lib/suggestions';

const enter = (delay: number) => ({
  initial: { opacity: 0, y: 10, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { type: 'spring', bounce: 0, duration: delay > 0.5 ? 0.9 : 0.5, delay },
}) as const;

/** The question above the composer: quiet, so the composer leads. */
export function GreetingTitle({ delay = 0.1 }: { delay?: number }) {
  return (
    <motion.div {...enter(delay)} className="px-6 pb-4 text-center">
      <h1 className="text-balance font-display text-[clamp(1.3rem,2.3vw,1.7rem)] font-normal leading-snug tracking-[-0.015em] text-ivory-100">
        Every great discovery starts with a little{' '}
        <span className="whitespace-nowrap">
          <span className="glow-pill">
            <span className="font-serif italic tracking-[-0.005em]">curiosity</span>
          </span>
          .
        </span>
      </h1>
      <p className="mt-1.5 text-[14px] tracking-[0.005em] text-ivory-300">A question, an idea, or an unexplored path.</p>
    </motion.div>
  );
}

/** Starting points, directly under the composer they fill. */
export function Suggestions({ onPick, delay = 0.15 }: { onPick: (prompt: string) => void; delay?: number }) {
  return (
    <motion.ul
      {...enter(delay)}
      className="flex flex-wrap justify-center gap-2 px-4 pt-3.5"
      aria-label="Suggestions"
    >
      {SUGGESTIONS.map(({ icon: Icon, label, prompt }) => (
        <li key={label}>
          <button
            type="button"
            onClick={() => onPick(prompt)}
            className="press chip-button inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium"
          >
            <Icon className="size-3.5 text-magic-300" aria-hidden="true" />
            {label}
          </button>
        </li>
      ))}
    </motion.ul>
  );
}
