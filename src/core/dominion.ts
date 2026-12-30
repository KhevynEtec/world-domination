// Escala de domínio: até onde o país chegou, por fronteiras, e o registro que permite rever a expansão. Só leitura das regras.
import { type Game, clientsOf, sizeOf } from './game';
import { PROV } from './provinces';
import type { CountryId, GameState } from './types';
import { C, COUNTRIES, IDS, TERRITORIES } from './world';

export const LEVELS = ['Local', 'Fronteira', 'Regional', 'Continental', 'Mundial'] as const;
export const SUB: Record<string, string> = { 'Western Asia': 'Oriente Médio e Cáucaso', 'Eastern Africa': 'África Oriental', 'Southern Europe': 'Sul da Europa', 'Western Africa': 'África Ocidental', Caribbean: 'Caribe', 'South America': 'América do Sul', 'South-Eastern Asia': 'Sudeste Asiático', 'Eastern Europe': 'Leste Europeu', 'Northern Europe': 'Norte da Europa', 'Southern Asia': 'Sul da Ásia', 'Western Europe': 'Europa Ocidental', 'Middle Africa': 'África Central', 'Central America': 'América Central', 'Northern Africa': 'Norte da África', 'Eastern Asia': 'Leste Asiático', 'Southern Africa': 'Sul da África', 'Central Asia': 'Ásia Central', Micronesia: 'Micronésia', Melanesia: 'Melanésia', Polynesia: 'Polinésia', 'Australia and New Zealand': 'Austrália e Nova Zelândia', 'Northern America': 'América do Norte' };
export const CONT: Record<string, string> = { Africa: 'África', Asia: 'Ásia', Europe: 'Europa', 'North America': 'América do Norte e Central', Oceania: 'Oceania', 'South America': 'América do Sul' };
const count = (k: 'sub' | 'cont', v: string) => COUNTRIES.filter((c) => c[k] === v).length, LAND = TERRITORIES.reduce((a, t) => a + t.km2, 0);

/** Países sob controle: o próprio, os que ocupou inteiros e os que lhe obedecem. Província solta conta só como fronteira. */
export function realm(g: Game, c: CountryId): CountryId[] { return [...new Set([c, ...g.d.own[c].filter((t) => C[t]), ...clientsOf(g, c)])]; }
export interface Step { name: string; have: number; need: number; desc: string }
export interface Dominion { level: number; ids: CountryId[]; steps: Step[]; land: number; econ: number; provs: number }
export function dominion(g: Game, c: CountryId): Dominion {
  const ids = realm(g, c), me = C[c], inSub = ids.filter((x) => C[x].sub === me.sub).length, inCont = ids.filter((x) => C[x].cont === me.cont).length, provs = g.d.own[c].filter((t) => PROV[t]).length;
  const half = (n: number) => Math.max(3, Math.ceil(n / 2)), nSub = count('sub', me.sub), nCont = count('cont', me.cont);
  // onde região e continente são a mesma coisa (América do Sul), o degrau regional pede só um terço
  // regiões com menos de três países (Austrália e Nova Zelândia, América do Norte) contam pelo continente
  const reg = nSub >= 3 ? { have: inSub, need: nSub === nCont ? Math.ceil(nSub / 3) : half(nSub), at: SUB[me.sub] } : { have: inCont, need: 3, at: CONT[me.cont] };
  const steps: Step[] = [
    { name: LEVELS[1], have: ids.length - 1 + (provs ? 1 : 0), need: 1, desc: 'Um país ou província a mais sob seu controle' },
    { name: LEVELS[2], have: reg.have, need: reg.need, desc: `Países controlados: ${reg.at}` },
    { name: LEVELS[3], have: inCont, need: Math.max(reg.need + 1, half(nCont)), desc: `Países controlados: ${CONT[me.cont]}` },
    { name: LEVELS[4], have: ids.length, need: Math.ceil(IDS.length / 3), desc: 'Um terço dos países do mundo' },
  ];
  let level = 0; while (level < 4 && steps[level].have >= steps[level].need) level++;
  const land = [...ids.filter((x) => x !== c && g.s.c[x].patron === c), c].flatMap((x) => g.d.own[x]).reduce((a, t) => a + sizeOf(g, t, 'km2'), 0) / LAND;
  return { level, ids, steps, land, econ: ids.filter((x) => g.s.c[x].alive).reduce((a, x) => a + g.d.e[x], 0) / g.d.total, provs };
}

// ---------- registro da expansão ----------
export interface Shot { owner: Record<string, CountryId | null>; ceded: Record<string, CountryId>; patron: Record<CountryId, CountryId> }
/** O mapa como estava num mês. */
export function mapAt(s: GameState, month: number): Shot {
  const x: Shot = { owner: Object.fromEntries(TERRITORIES.map((t) => [t.id, t.owner])), ceded: {}, patron: {} };
  for (const [m, w, who] of s.moves ?? []) { if (m > month) break; if (w[0] === '@') { if (who) x.patron[w.slice(1)] = who; else delete x.patron[w.slice(1)]; } else if (PROV[w]) { if (who) x.ceded[w] = who; else delete x.ceded[w]; } else x.owner[w] = who; }
  return x;
}
/** Anota o que mudou de mãos desde a última vez. Roda no fim do mês; guarda só as mudanças. */
export function logMoves(s: GameState) {
  const was = mapAt(s, Infinity), out: NonNullable<GameState['moves']> = [];
  for (const t of TERRITORIES) if (s.t[t.id].owner !== was.owner[t.id]) out.push([s.month, t.id, s.t[t.id].owner]);
  for (const p of new Set([...Object.keys(was.ceded), ...Object.keys(s.t).filter((x) => PROV[x])])) { const o = s.t[p]?.owner ?? null; if (o !== (was.ceded[p] ?? null)) out.push([s.month, p, o]); }
  for (const c of IDS) { const o = s.c[c].patron; if (o !== (was.patron[c] ?? null)) out.push([s.month, '@' + c, o]); }
  if (out.length) s.moves = [...(s.moves ?? []), ...out];
}
/** Meses em que o mapa mudou, começando pela fotografia inicial. */
export const changes = (s: GameState) => [0, ...new Set((s.moves ?? []).map((m) => m[0]).filter((m) => m > 0))];
