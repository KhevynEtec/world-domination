// Dados estáticos indexados. Não conhece geometria: só territórios e arestas.
import countriesJson from '../data/countries.json';
import territoriesJson from '../data/territories.json';
import edgesJson from '../data/edges.json';
import dip from '../data/diplomacy.json';
import { PROVINCES } from './provinces';
import type { CountryDef, CountryId, EdgeKind, TerritoryDef, TerritoryId } from './types';

export const COUNTRIES = countriesJson as unknown as CountryDef[];
export const TERRITORIES = territoriesJson as unknown as TerritoryDef[];
export const IDS: CountryId[] = COUNTRIES.map((c) => c.id).sort();
export const C: Record<CountryId, CountryDef> = Object.fromEntries(COUNTRIES.map((c) => [c.id, c]));
export const T: Record<TerritoryId, TerritoryDef> = Object.fromEntries(TERRITORIES.map((t) => [t.id, t]));
// províncias só contam como território quando cedidas; aqui ficam nome, área e população estimada
for (const p of PROVINCES) T[p.id] = { id: p.id, owner: p.of, name: p.name, label: p.at, cap: p.at, km2: p.km2, coastal: !!p.sea, gdp: 0, pop: (T[p.of].pop * p.eco) / 1000 };
export const EDGES = edgesJson as [TerritoryId, TerritoryId, EdgeKind, number][];
export const SUGGESTED = dip.suggested as CountryId[];
export const START_ALLIES = dip.allies as [CountryId, CountryId][];
/** Nomes trocados na partida atual (nações e províncias formadas). Só texto: nenhuma regra lê isto. */
let ALIAS: Record<string, { id: string; name: string; art: string }> = {};
export const setAliases = (a: typeof ALIAS) => { ALIAS = a; };
export const alias = (id: string) => ALIAS[id];
/** Qual bandeira mostrar: a da nação fundada ou a de origem. */
export const flagOf = (id: string) => ALIAS[id]?.id ?? id;
export const name = (id: CountryId) => ALIAS[id]?.name ?? C[id]?.name ?? T[id]?.name ?? id;

export const N = IDS.length;
export const IX: Record<CountryId, number> = Object.fromEntries(IDS.map((id, i) => [id, i]));
export const pairIx = (a: CountryId, b: CountryId) => {
  const i = IX[a], j = IX[b];
  return i < j ? (j * (j - 1)) / 2 + i : (i * (i - 1)) / 2 + j;
};

/** Motivos permanentes da relação inicial, por regra + pares curados. */
const PAIR = new Map((dip.pairs as [string, string, number, string][]).map(([a, b, v, w]) => [pairIx(a, b), [v, w] as const]));
export function baseFactors(a: CountryId, b: CountryId): { n: string; v: number }[] {
  const p = PAIR.get(pairIx(a, b));
  if (p) return [{ n: p[1][0].toUpperCase() + p[1].slice(1), v: p[0] }];
  const A = C[a], B = C[b], out: { n: string; v: number }[] = [];
  if (A.sub === B.sub) out.push({ n: 'Mesma região', v: 15 });
  else if (A.cont === B.cont) out.push({ n: 'Mesmo continente', v: 8 });
  for (const x of A.blocs) if (B.blocs.includes(x)) out.push({ n: x, v: (dip.blocRel as Record<string, number>)[x] ?? 10 });
  return out;
}
export const BASE_REL: number[] = [];
for (let j = 1; j < N; j++) for (let i = 0; i < j; i++) BASE_REL.push(Math.max(-95, Math.min(70, baseFactors(IDS[i], IDS[j]).reduce((s, f) => s + f.v, 0))));
for (const [k, [v]] of PAIR) BASE_REL[k] = v;
