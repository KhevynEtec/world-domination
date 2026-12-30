import type { GameState } from './types';
/** mulberry32 com o estado dentro do save: mesma semente + mesmas ordens = mesma partida. */
export function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
