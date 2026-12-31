// Recursos naturais: exploração por níveis, prospecção e preços mundiais. As jazidas pertencem ao território, não ao dono.
import { B } from '../core/balance';
import { DEP, DEPS, type Dep, LEVEL0, RICH0 } from '../core/deposits';
import { HOST } from '../core/hosts';
import { PROV } from '../core/provinces';
import { type Game, event, sizeOf, warsOf } from '../core/game';
import { clamp, rand } from '../core/rng';
import { de, em } from '../core/text';
import { crisisOf } from '../politics/world';
import type { CountryId, GameState, TerritoryId } from '../core/types';

/** Parte da jazida que está em `t`: províncias cedidas levam a sua; o país de origem fica com o resto (0 a 1). */
export function share(g: Game, t: TerritoryId, d: Dep): number {
  const q = PROV[t], h = HOST[q ? q.of : t]?.[d]; if (!h) return q ? 0 : 1;
  return q ? (h.includes(t) ? 1 / h.length : 0) : h.reduce((n, x) => n + (g.s.t[x] ? 0 : 1), 0) / h.length;
}
const src = (t: TerritoryId) => PROV[t]?.of ?? t;
export const rich = (g: Game, t: TerritoryId, d: Dep) => Math.min(3, (share(g, t, d) ? RICH0[src(t)]?.[d] ?? 0 : 0) + (g.s.t[t].found?.[d] ?? 0));
export const level = (g: Game, t: TerritoryId, d: Dep) => (share(g, t, d) ? LEVEL0[src(t)]?.[d] ?? 0 : 0) + (g.s.t[t].ex?.[d] ?? 0);
export const price = (g: Game, d: Dep) => g.s.prices[DEPS.indexOf(d)];
const part = (g: Game, t: TerritoryId, d: Dep) => share(g, t, d) || 1; // achado na partida, fora das províncias conhecidas: inteiro
/** Jazidas de uma província, das mais valiosas às menos, esteja ela cedida ou não. */
export const depsAt = (g: Game, id: string): Dep[] => { const c = PROV[id].of, h = HOST[c] ?? {}, f = g.s.t[id]?.found ?? {}; return DEPS.filter((d) => h[d]?.includes(id) || f[d]).sort((a, b) => DEP[b].value * (RICH0[c]?.[b] ?? 1) - DEP[a].value * (RICH0[c]?.[a] ?? 1)); };
export interface Site { t: TerritoryId; d: Dep; rich: number; lvl: number; part: number } // part: fração da jazida original que está neste território
export function sites(g: Game, c: CountryId): Site[] {
  const out: Site[] = [];
  for (const t of g.d.own[c]) if (RICH0[src(t)] || g.s.t[t].found) for (const d of DEPS) { const r = rich(g, t, d); if (r) out.push({ t, d, rich: r, lvl: level(g, t, d), part: part(g, t, d) }); }
  return out;
}
/** Renda mensal por nível de uma jazida, ao preço de hoje. */
export const perLevel = (g: Game, x: Site) => B.DEP_INCOME * DEP[x.d].value * x.rich * x.part * price(g, x.d) * (g.s.t[x.t].integ / 100);
export function extraction(g: Game, c: CountryId): number { let v = 0; for (const x of sites(g, c)) if (x.lvl) v += perLevel(g, x) * x.lvl; return v; }
/** Melhoria no recurso estratégico: +1 a cada 2 níveis abertos na partida. */
export function depBonus(g: Game, c: CountryId, group: number): number {
  let n = 0; for (const t of g.d.own[c]) { const e = g.s.t[t].ex; if (e) for (const d in e) if (DEP[d as Dep].group === group) n += e[d as Dep]!; }
  return Math.floor(n / 2);
}
/** Explorações sujas no nível máximo desgastam o apoio interno. */
export const pollution = (g: Game, c: CountryId) => Math.min(6, 2 * sites(g, c).filter((x) => DEP[x.d].dirty && x.lvl === 3 && (g.s.t[x.t].ex?.[x.d] ?? 0) > 0).length);

const projects = (g: Game, c: CountryId) => g.s.projects.filter((p) => p.c === c);
export const crews = (g: Game, c: CountryId) => 1 + (g.d.e[c] >= 150 ? 1 : 0) + (g.d.e[c] >= 600 ? 1 : 0);
export const freeCrews = (g: Game, c: CountryId) => crews(g, c) - projects(g, c).length;
export const exploitCost = (x: Site) => B.DEP_INCOME * DEP[x.d].value * x.rich * x.part * B.DEP_PAYBACK * (1 + 0.25 * x.lvl);
export const exploitMonths = (x: Site) => 4 + 3 * x.lvl;
const site = (g: Game, t: TerritoryId, d: Dep): Site => ({ t, d, rich: rich(g, t, d), lvl: level(g, t, d), part: part(g, t, d) });
export function canExploit(g: Game, c: CountryId, t: TerritoryId, d: Dep): string | null {
  const x = site(g, t, d), s = g.s.c[c];
  if (g.s.t[t].owner !== c) return 'O território não é seu';
  if (!x.rich) return 'Não há jazida conhecida';
  if (x.lvl >= 3) return 'Exploração no máximo';
  if (g.s.projects.some((p) => p.t === t && p.d === d)) return 'Obra em andamento';
  if (g.s.t[t].integ < 50) return 'Território ainda não integrado (mínimo 50%)';
  if (s.insolv > 0) return 'Contas em crise';
  if (freeCrews(g, c) < 1) return 'Todas as equipes estão ocupadas';
  if (s.treasury < exploitCost(x)) return 'Tesouro insuficiente';
  return null;
}
export function exploit(g: Game, c: CountryId, t: TerritoryId, d: Dep): string | null {
  const e = canExploit(g, c, t, d); if (e) return e; const x = site(g, t, d);
  g.s.c[c].treasury -= exploitCost(x); g.s.projects.push({ c, t, d, end: g.s.month + exploitMonths(x) }); return null;
}
export const prospectCost = (g: Game, c: CountryId) => 6 + 0.05 * g.d.e[c];
export const prospectChance = (g: Game, c: CountryId) => clamp(0.12 + Math.log10(Math.max(1, g.d.own[c].reduce((a, t) => a + sizeOf(g, t, 'km2'), 0) / 1e4)) * 0.16, 0.08, 0.6);
export function canProspect(g: Game, c: CountryId): string | null {
  const s = g.s.c[c];
  if (projects(g, c).some((p) => !p.d)) return 'Busca em andamento';
  if (g.d.own[c].reduce((a, t) => a + sizeOf(g, t, 'km2'), 0) < 2000) return 'Território pequeno demais para procurar jazidas';
  if ((s.finds ?? 0) >= B.DEP_FINDS) return 'O subsolo já foi todo mapeado';
  if (s.insolv > 0) return 'Contas em crise';
  if (freeCrews(g, c) < 1) return 'Todas as equipes estão ocupadas';
  if (s.treasury < prospectCost(g, c)) return 'Tesouro insuficiente';
  return null;
}
export function prospect(g: Game, c: CountryId): string | null {
  const e = canProspect(g, c); if (e) return e;
  g.s.c[c].treasury -= prospectCost(g, c); g.s.projects.push({ c, t: g.d.own[c].includes(c) ? c : g.d.own[c][0], d: null, end: g.s.month + 6 }); return null;
}
export const startPrices = () => DEPS.map(() => 1);
export function resourceStep(g: Game) {
  const s: GameState = g.s;
  for (const p of s.projects.filter((x) => x.end <= s.month)) {
    if (s.t[p.t]?.owner !== p.c || !s.c[p.c].alive) continue; // obra perdida com o território
    if (p.d) {
      const t = s.t[p.t]; t.ex = { ...t.ex, [p.d]: (t.ex?.[p.d] ?? 0) + 1 };
      if (p.c === s.player) event(g, 'economia', [p.c], `${DEP[p.d].name}: exploração ${em(p.t)} chega ao nível ${level(g, p.t, p.d)}`, 15);
    } else if (rand(s) < prospectChance(g, p.c)) {
      const min = DEPS.filter((d) => !DEP[d].renew && rich(g, p.t, d) < 3), d = min[Math.floor(rand(s) * min.length)]; if (!d) continue;
      const t = s.t[p.t]; t.found = { ...t.found, [d]: (t.found?.[d] ?? 0) + 1 }; s.c[p.c].finds = (s.c[p.c].finds ?? 0) + 1;
      event(g, 'economia', [p.c], `Descoberta ${de(p.c)}: nova jazida de ${DEP[d].name.toLowerCase()}`, 30);
    } else if (p.c === s.player) event(g, 'economia', [p.c], `Busca ${de(p.c)} não encontrou jazida`, 5);
  }
  s.projects = s.projects.filter((x) => x.end > s.month && s.t[x.t]?.owner === x.c);
  // preço: volta à média, treme, e sobe quando grandes produtores estão em guerra
  DEPS.forEach((d, i) => {
    let tot = 0, war = 0; for (const c of g.d.alive) { const v = (RICH0[c]?.[d] ?? 0) ** 2; tot += v; if (v && warsOf(g, c).length) war += v; }
    const goal = 1 + (d === 'mad' || d === 'ter' ? 0.8 : 1.6) * (war / Math.max(1, tot)) + ((crisisOf(g)?.price?.[i] ?? 1) - 1), was = s.prices[i];
    const v = clamp(was + (goal - was) * 0.08 + (rand(s) - 0.5) * 0.12, 0.5, 2.2); s.prices[i] = v;
    if (was < 1.5 && v >= 1.5) event(g, 'economia', [topOf(d)], `${DEP[d].name} em alta: preço ${Math.round((v - 1) * 100)}% acima do normal`, 45);
    if (was > 0.7 && v <= 0.7) event(g, 'economia', [topOf(d)], `${DEP[d].name} em baixa: preço ${Math.round((1 - v) * 100)}% abaixo do normal`, 45);
  });
}
const topOf = (d: Dep): CountryId => Object.keys(RICH0).filter((c) => RICH0[c][d] === 3)[0] ?? 'USA';
/** Principais donos de uma jazida, para comparação e mapa. */
export const richCountry = (g: Game, c: CountryId, d: Dep) => g.d.own[c].reduce((a, t) => Math.max(a, rich(g, t, d)), 0);
export const wealth = (g: Game, c: CountryId) => sites(g, c).reduce((a, x) => a + DEP[x.d].value * x.rich * x.part, 0);
