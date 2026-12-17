/** Small helpers shared by the screens. */
export const $ = <T extends HTMLElement = HTMLElement>(s: string): T => document.querySelector(s) as T;
export const esc = (s: unknown): string => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** Turns shake, flashes and swinging off for people who ask their computer for less motion. */
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

export function money(v: number): string {
  v = Math.round(v);
  const a = Math.abs(v);
  const s = v < 0 ? '-' : '';
  if (a >= 1e6) return `${s}£${Number((a / 1e6).toFixed(3))}m`;
  if (a >= 1e3) return `${s}£${Math.round(a / 1e3)}k`;
  return `${s}£${a}`;
}
