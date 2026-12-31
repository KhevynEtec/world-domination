// Paz com divisão de províncias: o que pode ser cedido, quem recebe e o que isso causa.
import { type Game, event, motive, refresh } from '../core/game';
import { B } from '../core/balance';
import { PROV, moveProvince, provOwner, provShare } from '../core/provinces';
import { clamp } from '../core/rng';
import { dread } from '../politics/doctrines';
import { ao, de, o } from '../core/text';
import type { CountryId, War } from '../core/types';
import { heldOf, invaded, names } from './occupation';

/** Província -> quem fica com ela. As que não aparecem voltam ao país derrotado. */
export type Split = Record<string, CountryId>;
const side = (w: War, by: CountryId) => (w.att === by || w.attAllies.includes(by) ? { foe: w.def, bar: w.bar, pals: w.attAllies } : { foe: w.att, bar: -w.bar, pals: w.defAllies });
/** Aliados que lutaram até o fim e podem receber parte. */
export const partners = (g: Game, w: War, by: CountryId) => side(w, by).pals.filter((x) => g.s.c[x].alive);
/** Províncias em jogo: as ocupadas (menos a da capital, que sempre volta) e as do meu país que o inimigo tomou antes. */
export function claimable(g: Game, w: War, by: CountryId): string[] {
  const { foe, bar } = side(w, by), held = bar > 0 && invaded(w) === foe ? heldOf(g, w).filter((x) => !PROV[x].seat) : [];
  return [...(bar >= B.CEDE_BAR ? g.d.own[foe].filter((x) => PROV[x]?.of === by) : []), ...held];
}
/** Parte da economia do inimigo que ele perderia (0..1). */
export const cost = (g: Game, foe: CountryId, ids: string[]) => ids.reduce((a, x) => a + worth(g, x), 0) / Math.max(1, g.d.e[foe]);
export const worth = (g: Game, id: string) => (g.s.t[id] ? g.d.et[id] : g.d.et[PROV[id].of] * provShare(g.s, id));
export const allMine = (g: Game, w: War, by: CountryId): Split => Object.fromEntries(claimable(g, w, by).map((x) => [x, by]));
/** Divisão pronta: metade da economia para o líder e o resto entre os aliados, sempre a quem está mais atrás na sua parte. */
export function fairSplit(g: Game, w: War, by: CountryId): Split {
  const pals = partners(g, w, by), out: Split = {}, got: Record<string, number> = {}, part = (c: CountryId) => (c === by ? 0.5 : 0.5 / pals.length); if (!pals.length) return allMine(g, w, by);
  const ids = claimable(g, w, by), home = ids.filter((x) => PROV[x].of === by); for (const x of home) out[x] = by;
  for (const x of ids.filter((y) => !out[y]).sort((a, b) => worth(g, b) - worth(g, a) || (a < b ? -1 : 1))) { const c = [by, ...pals].reduce((a, b) => ((got[b] ?? 0) / part(b) < (got[a] ?? 0) / part(a) ? b : a)); out[x] = c; got[c] = (got[c] ?? 0) + worth(g, x); }
  return out;
}
/** O que uma IA pede: o que era dela e até 35% da economia do vencido, na ordem em que tomou. */
export function modestSplit(g: Game, w: War, by: CountryId): Split {
  const sp = fairSplit(g, w, by), foe = side(w, by).foe, out: Split = {}; let c = 0;
  for (const x of claimable(g, w, by)) { const k = cost(g, foe, [x]); if (PROV[x].of !== by && c + k > 0.35) continue; if (PROV[x].of !== by) c += k; out[x] = sp[x]; }
  return out;
}
export function badSplit(g: Game, w: War, by: CountryId, sp: Split): string | null {
  const ok = new Set(claimable(g, w, by)), who = new Set([by, ...partners(g, w, by)]), k = Object.keys(sp);
  if (!k.length) return 'Escolha ao menos uma província';
  return k.some((x) => !ok.has(x) || !who.has(sp[x])) ? 'A divisão mudou: escolha de novo' : null;
}
/** Assina a cessão. A guerra já foi encerrada por quem chama; `pals` são os aliados que lutaram. */
export function cede(g: Game, by: CountryId, foe: CountryId, pals: CountryId[], sp: Split, calm = false) { // calm: entrega sem guerra, nada foi destruído
  const s = g.s, total = g.d.total, by0: Record<CountryId, string[]> = {}, w: Record<string, number> = {};
  for (const x of Object.keys(sp)) if (provOwner(s, x) === foe) { (by0[sp[x]] ??= []).push(x); w[x] = worth(g, x); }
  for (const c in by0) {
    const back = by0[c].filter((x) => PROV[x].of === c), won = by0[c].filter((x) => PROV[x].of !== c), v = won.reduce((a, x) => a + w[x], 0);
    for (const x of by0[c]) moveProvince(s, x, c, calm ? 1 : undefined);
    if (won.length) { s.c[c].threat = Math.min(100, s.c[c].threat + (4 + clamp((v / total) * 350, 0, 22)) * dread(g, c)); event(g, 'paz', [c, foe], `Ganho ${de(c)} ${calm ? 'por ultimato sobre' : 'na paz com'} ${o(foe)}: ${names(won)}`, 70); }
    if (back.length) { s.c[c].stab = Math.min(100, s.c[c].stab + 5); event(g, 'paz', [c, foe], `Retorno ${ao(c)}: ${names(back)}`, 70); }
  }
  s.c[foe].exh *= 0.6; motive(g, by, foe, -25, 'Tomou províncias');
  for (const p of pals) if (p !== by && s.c[p].alive) { if (by0[p]) motive(g, by, p, 25, 'Dividiu a conquista'); else if (Object.values(sp).includes(by) && Object.keys(sp).some((x) => PROV[x].of !== by)) motive(g, by, p, -12, 'Não dividiu a conquista'); }
  refresh(g);
}
