// Game = estado salvo (s) + derivados recalculáveis (d). Utilitários de leitura usados por todos os módulos.
import { em } from './text';
import { B } from './balance';
import type { CountryId, EventKind, GameState, Law, TerritoryId, Treaty, TreatyType, War } from './types';
import { NATION } from './nations';
import { PROV, PROVS_OF, cededOf } from './provinces';
import { C, EDGES, IDS, T, TERRITORIES, pairIx, setAliases } from './world';

export interface Derived {
  e: Record<CountryId, number>; et: Record<TerritoryId, number>; total: number; gdp: Record<CountryId, number>;
  own: Record<CountryId, TerritoryId[]>; adj: Record<CountryId, Map<CountryId, 'land' | 'sea'>>;
  trade: Record<CountryId, CountryId[]>; rank: CountryId[]; alive: CountryId[];
}
export interface Game { s: GameState; d: Derived }

const ORIGIN: Record<CountryId, TerritoryId[]> = {};
for (const t of TERRITORIES) if (t.owner) (ORIGIN[t.owner] ??= []).push(t.id);
export const originTerritories = (c: CountryId) => ORIGIN[c];

export function derive(s: GameState): Derived {
  const e: Record<string, number> = {}, et: Record<string, number> = {}, gdp: Record<string, number> = {};
  const own: Record<string, string[]> = {}, adj: Derived['adj'] = {}, trade: Derived['trade'] = {};
  for (const id of IDS) { e[id] = 0; gdp[id] = 0; own[id] = []; adj[id] = new Map(); trade[id] = []; }
  const cut = Object.keys(s.t).filter((t) => PROV[t]), split = new Set(cut.map((t) => PROV[t].of));
  for (const o of IDS) {
    let sum = 0; const parts = split.size ? ORIGIN[o].flatMap((t) => (split.has(t) ? [t, ...cededOf(s, t).map((p) => p.id)] : [t])) : ORIGIN[o];
    for (const t of parts) sum += s.t[t].gdp;
    const E = B.E_K * Math.sqrt(sum); // calculado na origem e rateado: dividir em províncias não infla o total
    for (const t of parts) {
      const st = s.t[t], share = (E * st.gdp) / sum;
      et[t] = share;
      if (!st.owner) continue;
      e[st.owner] += st.owner === o ? share : share * (0.35 + (0.65 * st.integ) / 100);
      gdp[st.owner] += st.gdp; own[st.owner].push(t);
    }
  }
  const touch = (x: string | null, y: string | null, kind: 'land' | 'sea') => { if (x && y && x !== y && adj[x].get(y) !== 'land') { adj[x].set(y, kind); adj[y].set(x, kind); } };
  /** Toda a divisa de a com b foi cedida. */
  const lost = (a: string, b: string) => { if (!split.has(a)) return false; const l = PROVS_OF[a].filter((p) => p.out.includes(b)); return l.length > 0 && l.every((p) => s.t[p.id]); };
  for (const [a, b, k] of EDGES) {
    if (k === 'land' && split.size && (lost(a, b) || lost(b, a))) continue;
    touch(s.t[a].owner, s.t[b].owner, k === 'land' ? 'land' : 'sea');
  }
  for (const id of cut) { // província cedida: faz divisa com o país de origem, com outras cedidas e com quem está do outro lado
    const p = PROV[id], x = s.t[id].owner;
    for (const n of p.nb) touch(x, (s.t[n] ?? s.t[p.of]).owner, 'land'); for (const t of p.out) touch(x, s.t[t].owner, 'land'); if (p.sea) touch(x, s.t[p.of].owner, 'sea');
  }
  for (const t of s.treaties) if (t.t === 'trade') { trade[t.a].push(t.b); trade[t.b].push(t.a); }
  const al: Parameters<typeof setAliases>[0] = {};
  for (const id of IDS) { const q = NATION[s.c[id].nation ?? '']; if (q) al[id] = q; }
  for (const t in s.t) { const q = NATION[s.t[t].prov ?? '']; if (q && !al[t]) al[t] = q; }
  setAliases(al);
  const alive = IDS.filter((id) => s.c[id].alive);
  let total = 0;
  for (const id of alive) total += e[id];
  return { e, et, gdp, own, adj, trade, total, alive, rank: [...alive].sort((a, b) => e[b] - e[a] || (a < b ? -1 : 1)) };
}
export const refresh = (g: Game) => { g.d = derive(g.s); };

export const rel = (g: Game, a: CountryId, b: CountryId) => (a === b ? 100 : g.s.rel[pairIx(a, b)]);
export const key = (a: CountryId, b: CountryId) => a + '>' + b;
// Índice de tratados por par, refeito só quando a lista muda.
let ixArr: Treaty[] | null = null, ixLen = -1, ixMap = new Map<string, Treaty>();
export function treaty(g: Game, t: TreatyType, a: CountryId, b: CountryId): Treaty | undefined {
  const arr = g.s.treaties;
  if (arr !== ixArr || arr.length !== ixLen) { ixArr = arr; ixLen = arr.length; ixMap = new Map(); for (const x of arr) ixMap.set(x.t + (x.a < x.b ? x.a + x.b : x.b + x.a), x); }
  return ixMap.get(t + (a < b ? a + b : b + a));
}
export const alliesOf = (g: Game, c: CountryId) => g.s.treaties.filter((x) => x.t === 'ally' && (x.a === c || x.b === c)).map((x) => (x.a === c ? x.b : x.a));
export const sideOf = (w: War, c: CountryId): 'a' | 'd' | null => (w.att === c || w.attAllies.includes(c) ? 'a' : w.def === c || w.defAllies.includes(c) ? 'd' : null);
const NONE: War[] = [];
export const warsOf = (g: Game, c: CountryId) => (g.s.wars.length ? g.s.wars.filter((w) => sideOf(w, c)) : NONE);
export function atWar(g: Game, a: CountryId, b: CountryId) {
  for (const w of g.s.wars) { const x = sideOf(w, a); if (x) { const y = sideOf(w, b); if (y && y !== x) return true; } }
  return false;
}
export const enemiesOf = (g: Game, c: CountryId) => new Set(warsOf(g, c).flatMap((w) => (sideOf(w, c) === 'a' ? [w.def, ...w.defAllies] : [w.att, ...w.attAllies])));
export const sanctioned = (g: Game, a: CountryId, b: CountryId) => key(a, b) in g.s.sanctions || key(b, a) in g.s.sanctions;
// Índices do que é lido centenas de vezes por mês. Valem até o próximo derive() ou até um `stir()`: quem muda líder ou cria e apaga investimento chama.
let turn = 0, bondS: GameState | null = null, bondD: Derived | null = null, bondAt = -1, bonds = new Map<CountryId, CountryId[]>(), invS: GameState | null = null, invD: Derived | null = null, invAt = -1, invs = new Map<CountryId, CountryId[]>();
export const stir = () => { turn++; };
const NOBODY: CountryId[] = [];
export function clientsOf(g: Game, c: CountryId): readonly CountryId[] {
  if (bondS !== g.s || bondD !== g.d || bondAt !== turn) { bondS = g.s; bondD = g.d; bondAt = turn; bonds = new Map(); for (const x of g.d.alive) { const p = g.s.c[x].patron; if (p) { const l = bonds.get(p); if (l) l.push(x); else bonds.set(p, [x]); } } }
  return bonds.get(c) ?? NOBODY;
}
/** Países onde c tem investimento, na ordem em que foram feitos. */
export function investedBy(g: Game, c: CountryId): readonly CountryId[] {
  if (invS !== g.s || invD !== g.d || invAt !== turn) { invS = g.s; invD = g.d; invAt = turn; invs = new Map(); for (const k in g.s.invest) { const a = k.slice(0, 3), l = invs.get(a); if (l) l.push(k.slice(4)); else invs.set(a, [k.slice(4)]); } }
  return invs.get(c) ?? NOBODY;
}
export const coastal = (g: Game, c: CountryId) => g.d.own[c].some((t) => T[t].coastal);
export const popOf = (g: Game, c: CountryId) => g.d.own[c].reduce((s, t) => s + sizeOf(g, t, 'pop'), 0);
/** Área ou população de um território, sem as províncias que ele perdeu. */
export const sizeOf = (g: Game, t: TerritoryId, k: 'km2' | 'pop') => cededOf(g.s, t).reduce((a, p) => a - T[p.id][k], T[t][k]);

export function event(g: Game, k: EventKind, ids: CountryId[], txt: string, w = 10) {
  g.s.events.push({ m: g.s.month, k, ids, txt, w });
}
/** Regra do conselho mundial em vigor. */
export const law = (g: Game, k: Law['k'], a?: CountryId) => { const l = g.s.council?.laws; return l?.length ? l.find((x) => x.k === k && x.a === a && x.until > g.s.month) : undefined; };
/** Conta um feito do jogador, para as conquistas. */
export function tally(g: Game, k: string) { if (g.s.did) g.s.did[k] = (g.s.did[k] ?? 0) + 1; }
/** Motivo temporário que pesa na relação e some 1 ponto por mês. */
export function motive(g: Game, a: CountryId, b: CountryId, v: number, why: string) {
  if (a === b || !C[a] || !C[b]) return;
  const m = g.s.motives.find((x) => x.why === why && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
  if (m) m.v = Math.max(-80, Math.min(60, m.v + v));
  else g.s.motives.push({ a, b, v, why });
  const i = pairIx(a, b);
  g.s.rel[i] = Math.max(-100, Math.min(100, g.s.rel[i] + v)); // efeito imediato
}
export const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const START_YEAR = 2026;
export const dateOf = (m: number) => `${MONTHS[m % 12]}/${START_YEAR + Math.floor(m / 12)}`;
/** Os dois lutam do mesmo lado em alguma guerra. */
export const comrades = (g: Game, a: CountryId, b: CountryId) => g.s.wars.some((w) => { const x = sideOf(w, a); return !!x && x === sideOf(w, b); });
/** Espionar, sancionar ou acusar não combina com aliança, liderança ou luta lado a lado. */
export const close = (g: Game, a: CountryId, b: CountryId) => !!treaty(g, 'ally', a, b) || g.s.c[b].patron === a || comrades(g, a, b);
/** Dois países passam a andar juntos: espiões voltam sem resultado, provas e sanções entre eles caem. */
export function reconcile(g: Game, a: CountryId, b: CountryId) {
  const s = g.s, p = s.player, both = (x: { a: CountryId; b: CountryId }) => (x.a === a && x.b === b) || (x.a === b && x.b === a);
  if (s.spies?.some(both)) { const mine = s.spies.some((x) => both(x) && x.a === p), y = a === p ? b : a; s.spies = s.spies.filter((x) => !both(x)); if (mine) event(g, 'politica', [p, y], `Missão cancelada: seu espião ${em(y)} volta para casa, agora que os dois países andam juntos`, 50); }
  for (const k of [key(a, b), key(b, a)]) { if (s.proof) delete s.proof[k]; delete s.sanctions[k]; }
}
/** Meses até `a` e `b` voltarem a assinar um tratado que um deles rompeu. */
export const grudge = (g: Game, t: TreatyType, a: CountryId, b: CountryId) => Math.max(0, (g.s.broke?.[`${t}>${key(a, b)}`] ?? 0) - g.s.month, (g.s.broke?.[`${t}>${key(b, a)}`] ?? 0) - g.s.month);
/** Tratados que `a` rompeu há pouco: não contam como novos em focos e promessas. */
export const dropped = (g: Game, t: TreatyType, a: CountryId) => Object.keys(g.s.broke ?? {}).filter((k) => k.startsWith(`${t}>${a}>`) && g.s.broke![k] > g.s.month).length;
