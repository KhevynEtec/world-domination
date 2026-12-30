// Ocupação por província nos países grandes. O avanço (w.bar) continua mandando; aqui ele vira território com nome.
import { B } from '../core/balance';
import { type Game, clientsOf, event } from '../core/game';
import { PROV, PROVS_OF, type Province, pockets } from '../core/provinces';
import { clamp } from '../core/rng';
import { de } from '../core/text';
import type { CountryId, War } from '../core/types';
import { C, TERRITORIES } from '../core/world';
import P from '../data/projection.json';

const CAP = Object.fromEntries(TERRITORIES.map((t) => [t.id, t.cap ?? t.label]));
/** Peso no caminho até a rendição: a raiz da área, para a Sibéria não valer dez Moscous. */
const size = (p: Province) => Math.sqrt(p.km2);
const far = (a: number[], b: number[]) => { const dx = Math.abs(a[0] - b[0]); return Math.hypot(Math.min(dx, P.width - dx), a[1] - b[1]); };
export const invaded = (w: War): CountryId => (w.bar >= 0 ? w.def : w.att);
export const invader = (w: War): CountryId => (w.bar >= 0 ? w.att : w.def);
/** Províncias em disputa, ou null se o país invadido não tem divisão. */
export const arena = (g: Game, w: War): Province[] | null => { const c = invaded(w); return PROVS_OF[c] && g.s.t[c].owner === c ? PROVS_OF[c].filter((p) => !g.s.t[p.id]) : null; };
export const heldOf = (g: Game, w: War): string[] => { const c = invaded(w); return arena(g, w) ? (w.held ?? []).filter((x) => PROV[x]?.of === c && !g.s.t[x]) : []; };

/** Passos por terra de cada província até o alvo. */
function steps(goal: string): Map<string, number> {
  const d = new Map([[goal, 0]]), q = [goal];
  for (let i = 0; i < q.length; i++) for (const n of PROV[q[i]].nb) if (!d.has(n)) { d.set(n, d.get(q[i])! + 1); q.push(n); }
  return d;
}
/** Próxima província a cair: encostada nas ocupadas, na fronteira ou no litoral; rumo ao alvo, se houver. */
export function nextProvince(g: Game, w: War, held = heldOf(g, w)): Province | null {
  const all = arena(g, w); if (!all) return null;
  const has = new Set(held), rest = all.filter((p) => !has.has(p.id)); if (!rest.length) return null;
  const by = invader(w), from = CAP[by], mine = (c: CountryId) => (t: string) => g.s.t[t]?.owner === c;
  let open = rest.filter((p) => p.nb.some((n) => has.has(n)));
  if (!open.length && !held.length) {
    if (w.kind === 'land') { open = rest.filter((p) => p.out.some(mine(by)) || p.nb.some((n) => g.s.t[n]?.owner === by)); if (!open.length) open = rest.filter((p) => clientsOf(g, by).some((c) => p.out.some(mine(c)))); }
    if (!open.length) open = rest.filter((p) => p.sea);
  }
  if (!open.length) open = rest; // ilhas: desembarque na mais próxima
  if (w.orders[by]?.stance === 'cercar' && held.length) { const c = tighten(open, rest, has); if (c) return c; }
  const aim = w.aim?.[by], d = aim && !has.has(aim) && PROV[aim]?.of === invaded(w) ? steps(aim) : null;
  const v = (p: Province) => (d ? (p.id === aim ? -1 : d.get(p.id) ?? 99) * 1e5 : 0) + far(p.at, from);
  return open.reduce((a, b) => (v(b) < v(a) || (v(b) === v(a) && b.id < a.id) ? b : a));
}
/** Ordem de cercar: corta a província que isola mais território; sem corte possível, fecha o anel da capital e só então entra nela. */
function tighten(open: Province[], rest: Province[], has: Set<string>): Province | null {
  let best: Province | null = null, bv = 0; const total = rest.reduce((a, p) => a + size(p), 0), before = pockets(rest.map((p) => p.id)).flat().length;
  for (const p of open) { if (p.seat) continue; const cut = pockets(rest.filter((x) => x !== p).map((x) => x.id)), n = cut.flat(); if (n.length <= before) continue; const v = n.reduce((a, x) => a + size(PROV[x]), 0); if (v < total * B.SIEGE_MAX && v / size(p) > bv) { bv = v / size(p); best = p; } }
  if (best) return best;
  const seat = rest.find((p) => p.seat); if (!seat) return null;
  const ring = seat.nb.filter((n) => !has.has(n) && rest.some((p) => p.id === n)); if (!ring.length) return open.find((p) => p !== seat && !pockets(rest.map((x) => x.id)).flat().includes(p.id)) ?? seat;
  const d = steps(seat.id), l = open.filter((p) => p !== seat); return l.length ? l.reduce((a, b) => ((d.get(b.id) ?? 99) < (d.get(a.id) ?? 99) || ((d.get(b.id) ?? 99) === (d.get(a.id) ?? 99) && size(b) < size(a)) ? b : a)) : null;
}
export interface Front { siege: string[]; ring: boolean; loser: CountryId; held: string[]; total: number; next: string | null; p: number } // p: quanto falta, 0 a 1, para a próxima cair
export function occupation(g: Game, w: War): Front | null {
  const all = arena(g, w); if (!all) return null;
  const held = heldOf(g, w), n = nextProvince(g, w, held), sum = all.reduce((a, p) => a + size(p), 0), got = held.reduce((a, x) => a + size(PROV[x]), 0);
  return { siege: Object.keys(w.siege ?? {}).filter((x) => all.some((p) => p.id === x) && !held.includes(x)), ring: !!w.ring, loser: invaded(w), held, total: all.length, next: n?.id ?? null, p: n ? clamp(((Math.abs(w.bar) / 100) * sum - got) / size(n), 0, 0.99) : 1 };
}
export function canAim(g: Game, w: War, by: CountryId, id: string): string | null {
  const q = PROV[id], foe = w.att === by ? w.def : w.def === by ? w.att : null;
  if (!foe) return 'Só o líder da guerra escolhe o alvo';
  if (!q || q.of !== foe || g.s.t[foe].owner !== foe || g.s.t[id]) return 'Não é província do inimigo';
  if (invaded(w) === foe && w.held?.includes(id)) return 'Já está ocupada';
  return null;
}
export function setAim(g: Game, warId: number, by: CountryId, id: string | null): string | null {
  const w = g.s.wars.find((x) => x.id === warId); if (!w) return 'A guerra acabou';
  if (!id) { delete w.aim?.[by]; return null; }
  const e = canAim(g, w, by, id); if (e) return e; (w.aim ??= {})[by] = id; return null;
}
export const names = (ids: string[]) => { const n = ids.map((x) => PROV[x].name), k = n.length > 3 ? [...n.slice(0, 2), `mais ${n.length - 2}`] : n; return k.length < 2 ? k.join('') : k.slice(0, -1).join(', ') + ' e ' + k[k.length - 1]; };

/** Fecha o mês da frente: toma ou devolve províncias conforme o avanço. Devolve false se o país não tem divisão. */
export function occupy(g: Game, w: War): boolean {
  const all = arena(g, w); if (!all) { delete w.held; return false; }
  const s = g.s, held = heldOf(g, w), before = new Set(held), sum = all.reduce((a, p) => a + size(p), 0), want = Math.abs(w.bar) >= 99.5 ? Infinity : (Math.abs(w.bar) / 100) * sum, lost: string[] = [];
  let got = held.reduce((a, x) => a + size(PROV[x]), 0);
  for (;;) { const last = PROV[held[held.length - 1]]; if (!last || got <= want + size(last) * 0.3) break; held.pop(); lost.push(last.id); got -= size(last); } // folga: a frente não vai e volta por pouco
  if (!lost.length) for (;;) { const n = nextProvince(g, w, held); if (!n || got + size(n) > want + 1e-6) break; held.push(n.id); got += size(n); }
  w.held = held; const a = invader(w), d = invaded(w), won = held.filter((x) => !before.has(x)), seat = won.find((x) => PROV[x].seat);
  if (w.aim?.[a] && held.includes(w.aim[a])) delete w.aim[a];
  if (won.length) event(g, 'guerra', [a, d], `Avanço ${de(a)} em ${names(won)}`, 45);
  if (lost.length) event(g, 'guerra', [d, a], `Reação ${de(d)}: ${names(lost)} de volta`, 40);
  if (seat && !w.seat) { w.seat = true; s.c[d].stab = Math.max(0, s.c[d].stab - B.SEAT_STAB); s.c[d].exh = Math.min(100, s.c[d].exh + B.SEAT_EXH); event(g, 'guerra', [a, d], `Queda de ${C[d].capital}, capital ${de(d)}: estabilidade −${B.SEAT_STAB}, cansaço +${B.SEAT_EXH}`, 70); }
  return true;
}

/** Cerco: bolsão sem saída cai em dois meses, com as tropas dentro; capital cercada desgasta o país todo mês. */
export function siegeStep(g: Game, w: War) {
  const s = g.s, a = invader(w), d = invaded(w), all = arena(g, w), D = s.c[d], tire = () => { D.exh = Math.min(100, D.exh + B.RING_EXH); };
  if (!all) { // país sem divisão: a capital é cercada quando três quartos do território caíram
    delete w.siege; const on = Math.abs(w.bar) >= B.CAP_SIEGE && Math.abs(w.bar) < 100; if (on) { tire(); if (!w.ring) event(g, 'guerra', [a, d], `Cerco de ${C[d].capital}: o cansaço ${de(d)} sobe mais rápido`, 44); } if (on) w.ring = true; else delete w.ring; return;
  }
  const held = heldOf(g, w), has = new Set(held), free = all.filter((p) => !has.has(p.id)).map((p) => p.id), sum = all.reduce((x, p) => x + size(p), 0), was = w.siege ?? {}, now: Record<string, number> = {};
  const fleet = s.c[a].army.nav > D.army.nav * 1.5 + 1; // com a marinha dominada, porto não abastece
  if (held.length) for (const c of pockets(free)) {
    const share = c.reduce((x, i) => x + size(PROV[i]), 0) / sum;
    if (share > B.SIEGE_MAX || !c.some((i) => PROV[i].nb.some((n) => has.has(n))) || (!fleet && c.some((i) => PROV[i].sea))) continue;
    const since = Math.min(...c.map((i) => was[i] ?? s.month));
    if (s.month - since < B.SIEGE_MONTHS) { if (c.every((i) => !(i in was))) event(g, 'guerra', [a, d], `Cerco ${de(a)} a ${names(c)}: sem suprimento, cai em ${B.SIEGE_MONTHS} meses`, 44); for (const i of c) now[i] = since; continue; }
    held.push(...c); w.bar = clamp(w.bar + Math.sign(w.bar) * share * 100, -100, 100); for (const q of ['arm', 'air', 'bat'] as const) D.army[q] *= 1 - Math.min(0.12, share);
    event(g, 'guerra', [a, d], `Tropas cercadas se rendem em ${names(c)}`, 44);
  }
  w.held = held; if (Object.keys(now).length) w.siege = now; else delete w.siege;
  const seat = all.find((p) => p.seat), on = !!seat && !held.includes(seat.id) && held.length > 0 && seat.nb.length > 0 && seat.nb.every((n) => held.includes(n) || g.s.t[n]);
  if (on) { tire(); if (!w.ring) event(g, 'guerra', [a, d], `Cerco de ${C[d].capital}: o cansaço ${de(d)} sobe mais rápido`, 44); w.ring = true; } else delete w.ring;
}
