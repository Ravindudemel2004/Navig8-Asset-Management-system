export const motionTokens = {
  fast: 120,
  base: 200,
  slow: 320,
  slower: 500,
} as const;

export const easings = {
  standard: "cubic-bezier(0.2, 0, 0, 1)",
  emphasized: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  decelerate: "cubic-bezier(0.05, 0.7, 0.1, 1)",
} as const;

export const motionDurations = {
  enter: "var(--motion-base, 200ms)",
  exit: "var(--motion-fast, 120ms)",
  pageTransition: "var(--motion-base, 200ms)",
  tap: "var(--motion-fast, 120ms)",
} as const;

export function isReducedMotion(query: MediaQueryList | MediaQueryList | null): boolean {
  if (!query) return false;
  return query.matches;
}

export function useReducedMotion(): boolean {
  const query = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const reduced = query ? query.matches : false;
  return reduced;
}
