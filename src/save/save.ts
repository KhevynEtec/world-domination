// Salvamento em LocalStorage: 2 posições automáticas alternadas + 3 manuais, com versão e migração.
import { SAVE_VERSION } from '../core/newgame';
import type { GameState } from '../core/types';
import { C, IDS, TERRITORIES, BASE_REL } from '../core/world';
const K = 'worlddom:'; export const SLOTS = ['1', '2', '3'];
export interface Meta { slot: string; player: string; month: number; at: number }
const MIGRATIONS: Record<number, (s: GameState) => GameState> = {}; // ex.: { 1: (s) => ({ ...s, v: 2 }) }
export function validate(x: unknown): GameState {
  let s = x as GameState;
  if (!s || typeof s !== 'object' || typeof s.v !== 'number') throw new Error('Arquivo não reconhecido');
  if (s.v > SAVE_VERSION) throw new Error('Partida de uma versão mais nova do jogo');
  while (s.v < SAVE_VERSION) { const m = MIGRATIONS[s.v]; if (!m) throw new Error('Versão antiga sem migração'); s = m(s); }
  if (!C[s.player] || !Array.isArray(s.rel) || s.rel.length !== BASE_REL.length || !Array.isArray(s.wars) || !Array.isArray(s.events) || !Array.isArray(s.treaties)) throw new Error('Partida danificada');
  for (const id of IDS) { const c = s.c?.[id]; if (!c || !Number.isFinite(c.treasury) || !Number.isFinite(c.stab)) throw new Error('Partida danificada'); }
  for (const t of TERRITORIES) if (!s.t?.[t.id] || !Number.isFinite(s.t[t.id].gdp)) throw new Error('Partida danificada');
  return s;
}
const round = (_k: string, v: unknown) => (typeof v === 'number' && !Number.isInteger(v) && Math.abs(v) > 1e-3 ? +v.toPrecision(9) : v);
export const serialize = (s: GameState) => JSON.stringify(s, round);
export const parse = (txt: string) => validate(JSON.parse(txt));
let flip = 0;
function put(slot: string, s: GameState): string | null {
  try { localStorage.setItem(K + slot, JSON.stringify({ at: Date.now(), player: s.player, month: s.month }) + '\n' + serialize(s)); return null; }
  catch (e) { return (e as Error).name === 'QuotaExceededError' ? 'Sem espaço no navegador: apague um salvamento' : 'O navegador bloqueou o salvamento'; }
}
export const saveSlot = (slot: string, s: GameState) => put(slot, s);
export function autosave(s: GameState) { const slot = 'auto' + (flip = 1 - flip); return put(slot, s); }
export function metas(): Meta[] {
  const out: Meta[] = [];
  try { for (const slot of ['auto0', 'auto1', ...SLOTS]) { const v = localStorage.getItem(K + slot); if (v) { try { out.push({ slot, ...JSON.parse(v.slice(0, v.indexOf('\n'))) }); } catch { /* ignora posição corrompida */ } } } } catch { /* armazenamento indisponível */ }
  return out;
}
export const latestAuto = () => metas().filter((m) => m.slot.startsWith('auto')).sort((a, b) => b.at - a.at)[0];
export function loadSlot(slot: string): GameState { const v = localStorage.getItem(K + slot); if (!v) throw new Error('Posição vazia'); return parse(v.slice(v.indexOf('\n') + 1)); }
export function removeSlot(slot: string) { try { localStorage.removeItem(K + slot); } catch { /* nada a fazer */ } }
export const flag = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem(K + k, v); return localStorage.getItem(K + k); } catch { return null; } };
