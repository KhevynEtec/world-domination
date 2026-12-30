// O fim de uma guerra para quem joga: quando chegou, o que cada destino custa e o que mudou depois.
import { type Game, derive, sideOf, warsOf } from '../core/game';
import type { CountryId, War } from '../core/types';
import { PROVINCES, provOwner } from '../core/provinces';
import type { Split } from './cession';
import { ledger } from '../economy/economy';
import { stabilityTarget } from '../politics/politics';
import { type Term, applyTerm, canTerm, captives, surrenderTerm, termVerdict } from './war';

/** Retrato do país antes e depois da paz. `stab` é para onde a estabilidade caminha, não o valor do mês. */
export interface Stand { net: number; threat: number; stab: number; lands: number }
export const stand = (g: Game, p: CountryId): Stand => ({ net: ledger(g, p).net, threat: g.s.c[p].threat, stab: stabilityTarget(g, p), lands: g.d.own[p].length });
export const foeOf = (w: War, p: CountryId) => (w.att === p ? w.def : w.att);
export const leads = (w: War, p: CountryId) => w.att === p || w.def === p;
/** O inimigo se rendeu e o líder precisa decidir o destino dele. */
export const won = (w: War, p: CountryId) => (w.att === p && w.capit === 1) || (w.def === p && w.capit === -1);
export const wonWars = (g: Game, p: CountryId) => warsOf(g, p).filter((w) => won(w, p));
/** Por que o inimigo não aceita esse fim hoje, ou null. */
export function refusal(g: Game, w: War, by: CountryId, t: Term, sp?: Split): string | null {
  const e = canTerm(g, w, by, t); if (e) return e;
  const v = termVerdict(g, w, by, t, sp).score; return v < 0 ? `O inimigo recusaria: faltam ${-v} pontos` : null;
}
/** Efeito exato da paz, calculado numa cópia da partida. */
export const preview = (g: Game, w: War, winner: CountryId, t: Term, who = winner, sp?: Split): Stand => stand(peaceGame(g, w, winner, t, sp), who);
/** A partida como ficaria logo depois da paz. */
export function peaceGame(g: Game, w: War, winner: CountryId, t: Term, sp?: Split): Game {
  const s = structuredClone(g.s), x: Game = { s, d: derive(s) };
  applyTerm(x, s.wars.find((y) => y.id === w.id)!, winner, t, sp); x.d = derive(s); return x;
}
export const surrenderPreview = (g: Game, w: War, p: CountryId) => preview(g, w, foeOf(w, p), surrenderTerm(g, w, p), p);
/** Meses até a rendição no ritmo do último mês; negativo quando quem cede é você; null com a frente parada. */
export function pace(w: War, p: CountryId): number | null {
  const k = sideOf(w, p) === 'a' ? 1 : -1, bar = w.bar * k, d = w.delta * k;
  if (Math.abs(d) < 0.5) return null;
  return d > 0 ? Math.max(1, Math.ceil((100 - bar) / d)) : Math.min(-1, -Math.ceil((100 + bar) / -d));
}

export type OutcomeKind = 'annex' | 'vassal' | 'reparation' | 'cede' | 'liberate' | 'white' | 'third' | 'lostVassal' | 'lostReparation' | 'lostCede';
export interface Outcome { foe: CountryId; kind: OutcomeKind; moved: { id: string; to: CountryId }[]; from: Stand; to: Stand }
export interface Mark { player: CountryId; at: Stand; wars: { id: number; foe: CountryId; held: CountryId[] }[]; prov: Record<string, CountryId | null>; rep: string[] }
const reps = (g: Game) => g.s.treaties.filter((t) => t.t === 'reparation').map((t) => t.a + t.b);
/** Guarda as guerras que o jogador lidera; null se não há nenhuma. */
export function mark(g: Game): Mark | null {
  const p = g.s.player, wars = warsOf(g, p).filter((w) => leads(w, p)); if (!wars.length) return null;
  return { player: p, at: stand(g, p), rep: reps(g), prov: Object.fromEntries(PROVINCES.map((q) => [q.id, provOwner(g.s, q.id)])), wars: wars.map((w) => { const foe = foeOf(w, p); return { id: w.id, foe, held: captives(g, foe) }; }) };
}
/** Compara com o retrato e diz como terminou cada guerra que sumiu, seja por ordem do jogador, da IA ou do mês. */
export function outcomes(g: Game, m: Mark | null): Outcome[] {
  if (!m || !g.s.c[m.player].alive) return [];
  const p = m.player, rep = reps(g).filter((x) => !m.rep.includes(x)), to = stand(g, p);
  return m.wars.filter((x) => !g.s.wars.some((w) => w.id === x.id)).map(({ foe, held }) => {
    const F = g.s.c[foe], P = g.s.c[p], went = (a: CountryId) => PROVINCES.filter((q) => m.prov[q.id] === a && provOwner(g.s, q.id) !== a).map((q) => ({ id: q.id, to: provOwner(g.s, q.id)! })), got = went(foe), gone = went(p);
    const kind: OutcomeKind = g.s.t[foe].owner === p ? 'annex' : !F.alive ? 'third' : F.patron === p && F.bond === 'vassal' ? 'vassal' : P.patron === foe && P.bond === 'vassal' ? 'lostVassal'
      : got.length ? 'cede' : gone.length ? 'lostCede' : rep.includes(p + foe) ? 'reparation' : rep.includes(foe + p) ? 'lostReparation' : held.some((c) => g.s.c[c].alive) ? 'liberate' : 'white';
    return { foe, kind, moved: kind === 'cede' ? got : kind === 'lostCede' ? gone : [], from: m.at, to };
  });
}
