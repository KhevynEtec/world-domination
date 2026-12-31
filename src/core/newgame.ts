import { alliesOf, derive, treaty, type Game } from './game';
import { ARSENAL_MIX, startLots } from './start';
import { slots, tradeValue } from '../economy/economy';
import { sign, stabilityTarget } from '../politics/politics';
import { firstGeneral } from '../military/generals';
import { power } from '../military/power';
import { startPrices } from '../economy/resources';
import type { CountryId, CountryState, Diff, GameState, Profile } from './types';
import { BASE_REL, C, COUNTRIES, IDS, START_ALLIES, TERRITORIES, pairIx } from './world';
import { EQS } from './types';

export const SAVE_VERSION = 3;

/** Perfil por indicadores (percentis), nunca por juízo sobre o país real. */
function assignProfiles(g: Game) {
  const pct = (f: (c: CountryId) => number) => { const o = [...IDS].sort((a, b) => f(a) - f(b) || (a < b ? -1 : 1)); return Object.fromEntries(o.map((c, i) => [c, i / (IDS.length - 1)])); };
  const nb = (c: CountryId) => [...g.d.adj[c].keys()];
  const pc = (c: CountryId) => C[c].gdp[0] / C[c].pop[0];
  const mil = pct((c) => { const n = nb(c).map((x) => power(g, x)); return n.length ? power(g, c) / (n.reduce((a, b) => a + b, 0) / n.length) : 0; });
  const threat = pct((c) => Math.max(0, ...nb(c).map((x) => power(g, x))) / (power(g, c) + 1));
  const rich = pct(pc), size = pct((c) => C[c].gdp[0]), blocs = pct((c) => C[c].blocs.length + pc(c) / 1e4);
  for (const c of IDS) {
    const v: [Profile, number][] = [['exp', mil[c] * 0.75 + size[c] * 0.2], ['eco', rich[c] * 0.55 + size[c] * 0.4], ['dip', blocs[c] * 0.6 + (1 - mil[c]) * 0.33], ['def', threat[c] * 0.92]];
    v.sort((a, b) => b[1] - a[1]);
    g.s.c[c].profile = v[0][1] - v[1][1] < 0.035 ? 'equ' : v[0][0];
  }
}
function openingTrade(g: Game) {
  const score = (a: CountryId, b: CountryId) => tradeValue(g, a, b) * (C[a].sub === C[b].sub ? 1.8 : C[a].cont === C[b].cont ? 1.3 : 1) * (1 + g.s.rel[pairIx(a, b)] / 100);
  for (let round = 0; round < 6; round++) for (const a of g.d.rank) {
    if (g.d.trade[a].length >= slots(g, a) - 1) continue; // deixa uma vaga para o jogo
    let best: CountryId | null = null, bs = 0;
    for (const b of g.d.rank) {
      if (a === b || g.d.trade[a].includes(b) || g.d.trade[b].length >= slots(g, b) - 1 || g.s.rel[pairIx(a, b)] < -10) continue;
      const v = score(a, b); if (v > bs) { bs = v; best = b; }
    }
    if (best) sign(g, 'trade', a, best);
  }
}
export function newGame(player: CountryId, seed: number, diff: Diff = 'normal'): Game {
  const c: Record<CountryId, CountryState> = {};
  const s: GameState = {
    v: SAVE_VERSION, seed, rng: seed | 0, month: 0, player, c, t: {}, rel: [...BASE_REL], motives: [], treaties: [], sanctions: {}, infl: {}, inflCd: {}, invest: {}, projects: [], prices: startPrices(),
    wars: [], events: [], offers: [], nextId: 1, hist: [], result: null, endless: false, did: {},
  };
  if (diff !== 'normal') s.diff = diff;
  for (const t of TERRITORIES) s.t[t.id] = { owner: t.owner, gdp: t.gdp, integ: 100 };
  for (const id of IDS) c[id] = {
    alive: true, profile: 'equ', treasury: 0, stab: 55, army: { arm: 0, air: 0, bat: 0, nav: 0 }, queue: [], ind: 0, budget: { inv: 2, soc: 2, dip: 1, mil: 1 },
    exh: 0, threat: 0, trust: 60, pi: 8, patron: null, bond: null, bondSince: 0, growth: 2.5, insolv: 0, mandate: 0, ecoMonths: 0, milMonths: 0, e0: 0,
  };
  const g: Game = { s, d: derive(s) };
  for (const def of COUNTRIES) {
    const x = c[def.id], mix = ARSENAL_MIX(def.coastal), cr = startLots(def);
    for (const q of EQS) x.army[q] = cr[q] * mix[q];
    x.treasury = 6 + 0.45 * g.d.e[def.id]; x.ind = 5 + 0.12 * g.d.e[def.id]; x.e0 = g.d.e[def.id];
  }
  assignProfiles(g);
  for (const [a, b] of START_ALLIES) if (!treaty(g, 'ally', a, b) && alliesOf(g, a).length < 7) sign(g, 'ally', a, b);
  openingTrade(g);
  for (const id of IDS) c[id].stab = stabilityTarget(g, id);
  g.d = derive(s); firstGeneral(g);
  return g;
}
/** Dificuldade 1 a 5 com motivo, a partir das condições iniciais. */
export function difficulty(g: Game, id: CountryId): { lvl: number; why: string } {
  const r = g.d.rank.indexOf(id), nb = [...g.d.adj[id].keys()], me = power(g, id);
  const strong = nb.filter((x) => power(g, x) > me * 1.8 && g.s.rel[pairIx(id, x)] < 20).length, st = g.s.c[id].stab;
  let p = r / 45 + Math.min(1.2, strong * 0.4) + (st < 45 ? 0.8 : st < 55 ? 0.3 : 0);
  const why = strong >= 2 ? 'vizinhos bem mais fortes' : st < 45 ? 'política instável' : r > 120 ? 'economia muito pequena' : r > 45 ? 'economia modesta' : r < 12 ? 'grande potência' : 'condições sólidas';
  p = Math.max(0, Math.min(4, p));
  return { lvl: 1 + Math.round(p), why };
}
