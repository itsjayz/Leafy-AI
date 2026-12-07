import { motion } from 'motion/react';

/**
 * Leafy's thinking indicator: glowing clover flowers grow from a little patch
 * of moss, one after another, bloom, and twirl until the answer arrives.
 * Each head is four heart-shaped petals, like the clover in the reference.
 */

const GROUND = 52;

interface Flower {
  base: number; // x where the stem leaves the ground
  tip: [number, number];
  size: number;
  color: string;
  glow: string;
  delay: number; // s, when the stem starts growing
  spin: number; // s per turn; negative turns the other way
  sway: number; // s per sway cycle
}

const FLOWERS: Flower[] = [
  { base: 32, tip: [34, 13], size: 1.15, color: '#f7a8d9', glow: 'rgba(247,168,217,0.75)', delay: 0, spin: 3.2, sway: 4.2 },
  { base: 41, tip: [49, 25], size: 0.78, color: '#c6f08a', glow: 'rgba(198,240,138,0.7)', delay: 0.22, spin: -2.6, sway: 3.6 },
  { base: 24, tip: [15, 29], size: 0.7, color: '#a9eaa0', glow: 'rgba(169,234,160,0.65)', delay: 0.4, spin: 2.9, sway: 3.9 },
];

/** Stem growth, s. All three are in bloom by ~1.4s. */
const GROW = 0.55;

/** One heart-shaped petal pointing up, its tip at the flower's centre. */
const PETAL =
  'M0 0 C-5.6 -2.2 -7 -7.8 -3.8 -9.9 C-2 -11 -0.3 -9.6 0 -7 C0.3 -9.6 2 -11 3.8 -9.9 C7 -7.8 5.6 -2.2 0 0 Z';

export function CloverLoader({ size = 68 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={(size * 56) / 64}
      viewBox="0 0 64 56"
      className="clover-loader shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="clover-moss">
          <stop offset="0" stopColor="rgba(185,232,165,0.55)" />
          <stop offset="1" stopColor="rgba(185,232,165,0)" />
        </radialGradient>
      </defs>

      {/* The patch of moss they grow from. */}
      <motion.ellipse
        cx="32"
        cy={GROUND}
        rx="22"
        ry="3.5"
        fill="url(#clover-moss)"
        initial={{ opacity: 0, scaleX: 0.4 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />

      {FLOWERS.map((f, i) => {
        const [tx, ty] = f.tip;
        const h = GROUND - ty;
        const stem = `M${f.base} ${GROUND} Q${f.base + (tx - f.base) * 0.15} ${GROUND - h * 0.6} ${tx} ${ty}`;
        return (
          <g
            key={i}
            className="clover-sway"
            style={{ transformOrigin: `${f.base}px ${GROUND}px`, animationDuration: `${f.sway}s`, animationDelay: `${-i * 1.3}s` }}
          >
            <motion.path
              d={stem}
              fill="none"
              stroke="#7fae6a"
              strokeWidth="1.4"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: GROW, delay: f.delay, ease: [0.3, 0, 0.2, 1] }}
            />
            <g transform={`translate(${tx} ${ty})`}>
              {/* Blooms open as the stem arrives, with a little spring. */}
              <motion.g
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: f.size, opacity: 1 }}
                transition={{ type: 'spring', bounce: 0.35, duration: 0.7, delay: f.delay + GROW * 0.8 }}
                style={{ filter: `drop-shadow(0 0 4px ${f.glow})` }}
              >
                <g className="clover-twirl" style={{ animationDuration: `${Math.abs(f.spin)}s`, animationDirection: f.spin < 0 ? 'reverse' : 'normal' }}>
                  {[0, 90, 180, 270].map((a) => (
                    <path key={a} d={PETAL} fill={f.color} transform={`rotate(${a + 45})`} />
                  ))}
                  <circle r="1.3" fill="#fff8e8" />
                </g>
              </motion.g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
