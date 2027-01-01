// Salvamento em LocalStorage: 2 posições automáticas alternadas + 3 manuais, com versão e migração.
import { SAVE_VERSION } from '../core/newgame';
import { startPrices } from '../economy/resources';
import type { GameState } from '../core/types';
import { DILEMMAS } from '../ai/dilemmas';
import { NATION } from '../core/nations';
import { FOCUS } from '../politics/focus';
import { TRAIT } from '../military/generals';
import { DOCTRINE } from '../politics/doctrines';
import { ASKS } from '../politics/demands';
import { SPY } from '../politics/spies';
import { B } from '../core/balance';
import { C, IDS, T, TERRITORIES, BASE_REL } from '../core/world';
import { PROV, tidyProvinces } from '../core/provinces';
const K = 'worlddom:'; export const SLOTS = ['1', '2', '3'];
export interface Meta { seed?: number; slot: string; player: string; month: number; at: number }
const MIGRATIONS: Record<number, (s: GameState) => GameState> = {
  1: (s) => ({ ...s, v: 2, projects: [], prices: startPrices() }), // 0.3: recursos naturais
  2: (s) => ({ ...s, v: 3 }), // 0.4: exigências e nações; só campos opcionais
};
export function validate(x: unknown): GameState {
  let s = x as GameState;
  if (!s || typeof s !== 'object' || typeof s.v !== 'number') throw new Error('Arquivo não reconhecido');
  if (s.v > SAVE_VERSION) throw new Error('Partida de uma versão mais nova do jogo');
  while (s.v < SAVE_VERSION) { const m = MIGRATIONS[s.v]; if (!m) throw new Error('Versão antiga sem migração'); s = m(s); }
  if (!C[s.player] || !Array.isArray(s.rel) || s.rel.length !== BASE_REL.length || !Array.isArray(s.wars) || !Array.isArray(s.events) || !Array.isArray(s.treaties)) throw new Error('Partida danificada');
  for (const id of IDS) { const c = s.c?.[id]; if (!c || !Number.isFinite(c.treasury) || !Number.isFinite(c.stab)) throw new Error('Partida danificada'); }
  for (const t of TERRITORIES) if (!s.t?.[t.id] || !Number.isFinite(s.t[t.id].gdp)) throw new Error('Partida danificada');
  for (const t in s.t) if (!T[t]) throw new Error('Partida danificada'); else if (PROV[t]) { const x = s.t[t]; if (!C[x.owner!] || !Number.isFinite(x.gdp) || !Number.isFinite(x.integ)) throw new Error('Partida danificada'); }
  tidyProvinces(s);
  const obj = (v: unknown) => !!v && typeof v === 'object', bad = !Number.isInteger(s.month) || s.month < 0 || !Number.isFinite(s.rng) || ![s.offers, s.motives, s.projects, s.prices, s.hist].every(Array.isArray) || ![s.sanctions, s.infl, s.inflCd, s.invest].every(obj)
    || IDS.some((id) => { const c = s.c[id]; return !obj(c.army) || !Object.values(c.army).every(Number.isFinite) || !Array.isArray(c.queue) || !obj(c.budget) || (c.patron && !C[c.patron]); })
    || TERRITORIES.some((t) => { const o = s.t[t.id].owner; return o !== null && !C[o]; }) || s.wars.some((w) => !C[w.att] || !C[w.def] || !obj(w.orders)) || s.treaties.some((t) => !C[t.a] || !C[t.b]);
  if (IDS.some((id) => s.c[id].nation !== undefined && !NATION[s.c[id].nation!])) throw new Error('Partida danificada');
  if (![undefined, 'militar', 'economica', 'diplomatica'].includes(s.goal)) delete s.goal;
  if (s.focus && (!FOCUS[s.focus.id] || !Number.isFinite(s.focus.at) || !Number.isFinite(s.focus.base))) delete s.focus;
  if (s.focusDone && !obj(s.focusDone)) delete s.focusDone;
  if (s.moves && !(Array.isArray(s.moves) && s.moves.every((m) => Array.isArray(m) && Number.isFinite(m[0]) && typeof m[1] === 'string' && (m[1][0] === '@' ? C[m[1].slice(1)] : T[m[1]]) && (m[2] === null || C[m[2]])))) delete s.moves;
  if (s.world && !Number.isFinite(s.world.until)) delete s.world;
  if (s.gov && (!['eco', 'soc', 'def', 'dip'].includes(s.gov.k) || !Number.isFinite(s.gov.until))) delete s.gov;
  if (s.later && !(Array.isArray(s.later) && s.later.every((x) => typeof x?.k === 'string' && Number.isFinite(x.m)))) delete s.later;
  if (s.ults) s.ults = Array.isArray(s.ults) ? s.ults.filter((u) => C[u?.a] && C[u.b] && Array.isArray(u.sa) && Array.isArray(u.sb) && [...u.sa, ...u.sb].every((c) => C[c]) && ['prov', 'money', 'free', 'vassal'].includes(u.want) && (u.want !== 'prov' || !!PROV[u.prov!]) && Number.isFinite(u.end) && Number.isFinite(u.grit)) : [];
  if (s.missions && !obj(s.missions)) delete s.missions;
  for (const k of ['intel', 'proof', 'did', 'broke'] as const) if (s[k] && !(obj(s[k]) && Object.values(s[k]!).every(Number.isFinite))) delete s[k];
  if (s.spies) s.spies = Array.isArray(s.spies) ? s.spies.filter((x) => C[x?.a] && C[x.b] && !!SPY[x.k] && Number.isFinite(x.end)) : [];
  for (const id of IDS) { const c = s.c[id]; if (c.doct) { const l = Array.isArray(c.doct) ? [...new Set(c.doct)].filter((d) => DOCTRINE[d]) : []; c.doct = l.filter((d, i) => !l.slice(0, i).includes(DOCTRINE[d].vs)).slice(0, B.DOCT_AT.length); } }
  if (Array.isArray(s.offers)) s.offers = s.offers.filter((o) => (o.t !== 'dilemma' || !!DILEMMAS[o.d ?? -1]) && (o.t !== 'ask' || !!ASKS[o.d ?? -1]));
  if (s.grp) { const x = s.grp; if (!obj(x) || !obj(x.mood) || !(['mil', 'emp', 'povo'] as const).every((k) => Number.isFinite(x.mood[k])) || !Number.isFinite(x.next)) delete s.grp; else { if (x.vow && !(ASKS[x.vow.d] && Number.isFinite(x.vow.until) && Number.isFinite(x.vow.n) && Number.isFinite(x.vow.got))) delete x.vow; if (x.court && !obj(x.court)) delete x.court; } }
  if (s.rebels) s.rebels = Array.isArray(s.rebels) ? s.rebels.filter((x) => (C[x?.t] || PROV[x?.t]) && C[x.c] && Number.isFinite(x.v) && Number.isFinite(x.start)) : [];
  if (s.council) {
    const x = s.council, ok = (c: unknown) => c === undefined || !!C[c as string], num = Number.isFinite, K = ['sancao', 'paz', 'livre', 'armas', 'fundo', 'apoio'];
    if (!num(x.again) || ![x.orders, x.laws, x.log].every(Array.isArray)) delete s.council;
    else {
      const m = x.motion; if (m && !(K.includes(m.k) && C[m.by] && ok(m.a) && ok(m.b) && num(m.start) && num(m.end) && m.sway && Object.entries(m.sway).every(([c, v]) => C[c] && Array.isArray(v) && C[v[0]] && num(v[1])))) delete x.motion;
      x.orders = x.orders.filter((r) => (r?.k === 'paz' || r?.k === 'livre') && C[r.who] && C[r.b] && num(r.until)); x.laws = x.laws.filter((l) => ['sancao', 'armas', 'fundo'].includes(l?.k) && ok(l.a) && num(l.until)); x.log = x.log.filter((l) => K.includes(l?.k) && C[l.by] && ok(l.a) && ok(l.b) && num(l.m) && num(l.yes) && num(l.no)).slice(0, 12);
    }
  }
  if (s.gens) s.gens = Array.isArray(s.gens) ? s.gens.filter((x) => typeof x?.n === 'string' && !!TRAIT[x.tr] && [x.id, x.xp, x.win, x.at].every(Number.isFinite) && (x.foe === undefined || !!C[x.foe])).slice(-40) : [];
  if (![undefined, 'facil', 'dificil'].includes(s.diff)) delete s.diff;
  if (s.teach !== undefined && !(Number.isInteger(s.teach) && s.teach! >= 1 && s.teach! <= 9)) delete s.teach;
  if (bad) throw new Error('Partida danificada');
  return s;
}
const round = (_k: string, v: unknown) => (typeof v === 'number' && !Number.isInteger(v) && Math.abs(v) > 1e-3 ? +v.toPrecision(9) : v);
export const serialize = (s: GameState) => JSON.stringify(s, round);
export const parse = (txt: string) => validate(JSON.parse(txt));
function put(slot: string, s: GameState): string | null {
  try { localStorage.setItem(K + slot, JSON.stringify({ at: Date.now(), player: s.player, month: s.month, seed: s.seed }) + '\n' + serialize(s)); return null; }
  catch (e) { return (e as Error).name === 'QuotaExceededError' ? 'Sem espaço no navegador: apague um salvamento' : 'O navegador bloqueou o salvamento'; }
}
export const saveSlot = (slot: string, s: GameState) => put(slot, s);
export const PREV = 'anterior';
/** Alterna entre duas posições da mesma partida. A partida que estava ali antes é guardada em 'anterior'. */
export function autosave(s: GameState, hiding = false): string | null {
  if (!s.month) return null; const M = metas().filter((m) => m.slot.startsWith('auto')).sort((a, b) => b.at - a.at), mine = M.filter((m) => m.seed === s.seed && m.player === s.player), other = M.find((m) => !mine.includes(m));
  if (other && !mine.length) try { const v = localStorage.getItem(K + other.slot)!; for (const m of M) localStorage.removeItem(K + m.slot); localStorage.setItem(K + PREV, v); } catch { /* sem espaço: segue */ }
  if (hiding && mine[0]) return put(mine[0].slot, s); // sair da aba não gasta a cópia de segurança
  return put(mine[0]?.slot === 'auto0' ? 'auto1' : 'auto0', s);
}
export function metas(): Meta[] {
  const out: Meta[] = [];
  try { for (const slot of ['auto0', 'auto1', PREV, ...SLOTS]) { const v = localStorage.getItem(K + slot); if (v) { try { out.push({ slot, ...JSON.parse(v.slice(0, v.indexOf('\n'))) }); } catch { /* ignora posição corrompida */ } } } } catch { /* armazenamento indisponível */ }
  return out;
}
export const latestAuto = () => metas().filter((m) => m.slot.startsWith('auto')).sort((a, b) => b.at - a.at)[0];
export function loadSlot(slot: string): GameState { const v = localStorage.getItem(K + slot); if (!v) throw new Error('Posição vazia'); return parse(v.slice(v.indexOf('\n') + 1)); }
export function removeSlot(slot: string) { try { localStorage.removeItem(K + slot); } catch { /* nada a fazer */ } }
/** Guarda um texto que pode não caber: devolve se deu certo. */
export const keep = (k: string, v: string) => { try { localStorage.setItem(K + k, v); return true; } catch { return false; } };
export const flag = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem(K + k, v); return localStorage.getItem(K + k); } catch { return null; } };
