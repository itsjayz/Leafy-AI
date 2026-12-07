const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Leafy's visible height at rest: large on the landing screen, small in a conversation. */
export function heroMetrics({ w, h }: { w: number; h: number }) {
  const mobile = w < 640;
  return {
    large: clamp(h * (mobile ? 0.24 : 0.28), 140, 290),
    small: clamp(h * 0.1, 64, mobile ? 76 : 92),
  };
}
