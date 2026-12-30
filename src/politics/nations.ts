// Formar nações: reunir as terras certas e fundar um novo Estado, ou dar nome novo a um território tomado.
import { type Game, event, motive, refresh, warsOf } from '../core/game';
import { NATION, type Nation, nationsBy } from '../core/nations';
import { de } from '../core/text';
import type { CountryId, TerritoryId } from '../core/types';
import { name } from '../core/world';
import { ledger } from '../economy/economy';

export const PROV_PI = 4, NATION_PI = 20;
/** Vale território próprio e, para nações, também o de vassalo ou Estado associado. */
export const holds = (g: Game, c: CountryId, t: TerritoryId, q: Nation) => { const o = g.s.t[t].owner; return o === c || (q.kind === 'nation' && !!o && o === t && g.s.c[o].patron === c); };
export const have = (g: Game, c: CountryId, q: Nation) => q.need.filter((t) => holds(g, c, t, q)).length;
export const formCost = (g: Game, c: CountryId, q: Nation) => (q.kind === 'province' ? { pi: PROV_PI, cr: Math.round(ledger(g, c).revenue * 0.5) } : { pi: NATION_PI, cr: Math.round(ledger(g, c).revenue * 4) });
export const formed = (g: Game, c: CountryId, q: Nation) => (q.kind === 'province' ? g.s.t[q.need[0]].prov === q.id && g.s.t[q.need[0]].owner === c : g.s.c[c].nation === q.id);
export function canForm(g: Game, c: CountryId, q: Nation): string | null {
  const s = g.s.c[c], k = have(g, c, q), cost = formCost(g, c, q);
  if (!q.by.includes(c)) return `Só pode ser fundada por: ${q.by.map(name).join(', ')}`;
  if (formed(g, c, q)) return 'Já formada';
  if (q.kind === 'nation' && g.d.alive.some((x) => g.s.c[x].nation === q.id)) return 'Outro país já fundou esta nação';
  if (k < q.min) return q.kind === 'province' ? `Precisa ter ${name(q.need[0])}` : `Controle mais ${q.min - k} ${q.min - k > 1 ? 'territórios' : 'território'} da lista`;
  if (s.bond === 'vassal') return 'Vassalos não fundam nações';
  if (warsOf(g, c).length) return 'Encerre suas guerras antes';
  if (q.kind === 'nation' && s.stab < 50) return 'Estabilidade mínima: 50';
  if (s.pi < cost.pi) return `Exige ${cost.pi} pontos de influência`;
  return s.treasury < cost.cr ? `Exige ${cost.cr} Cr` : null;
}
export function form(g: Game, c: CountryId, q: Nation): string | null {
  const e = canForm(g, c, q); if (e) return e;
  const s = g.s.c[c], cost = formCost(g, c, q), old = de(c);
  s.pi -= cost.pi; s.treasury -= cost.cr;
  for (const t of q.need) if (g.s.t[t].owner === c && t !== c) g.s.t[t].integ = Math.max(g.s.t[t].integ, q.kind === 'province' ? 50 : 60);
  if (q.kind === 'province') { g.s.t[q.need[0]].prov = q.id; refresh(g); event(g, 'politica', [c, q.need[0]], `Nova província ${old}: ${q.name}`, 60); return null; }
  s.nation = q.id; s.nationAt = g.s.month; s.stab = Math.min(100, s.stab + 6);
  s.threat = Math.min(100, s.threat + 8); // vizinhos entendem o recado
  for (const x of rest(g, c)) motive(g, c, x, -20, 'Reivindica seu território');
  refresh(g); event(g, 'politica', [c], `Fundação ${de(c)} pelo governo ${old}`, 95); return null;
}
/** Donos do que ainda falta à nação já fundada: atacá-los tem justificativa. */
export const rest = (g: Game, c: CountryId): CountryId[] => { const q = NATION[g.s.c[c].nation ?? '']; return q ? [...new Set(q.need.filter((t) => !holds(g, c, t, q)).map((t) => g.s.t[t].owner!).filter(Boolean))] : []; };
export const claims = (g: Game, c: CountryId, b: CountryId) => { const q = NATION[g.s.c[c].nation ?? '']; return !!q && q.need.some((t) => t !== c && g.s.t[t].owner === b); };
export const ready = (g: Game, c: CountryId) => nationsBy(c).filter((q) => !canForm(g, c, q));
/** A IA também funda nações quando reúne as terras. */
export function nationStep(g: Game) { if (g.s.month % 6) return; for (const c of [...g.d.alive]) if (c !== g.s.player) { const q = ready(g, c)[0]; if (q) form(g, c, q); } }
