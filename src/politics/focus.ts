// Foco nacional: um objetivo de alguns meses, com recompensa única. Só o jogador tem. Metas, prazos e prêmios são valores de jogo.
import { B } from '../core/balance';
import { clamp } from '../core/rng';
import { type Game, clientsOf, dropped, event, treaty } from '../core/game';
import type { Path } from '../core/types';
import { sites } from '../economy/resources';
import { ledger, slots } from '../economy/economy';
import { armyValue } from '../military/power';

export interface Focus {
  id: string; name: string; goal: string; path: Path | null; need: number; months: number;
  prize: { rev?: number; pi?: number; stab?: number; threat?: number }; // rev: em meses de receita
  now: (g: Game) => number; // medida absoluta; o progresso é a diferença desde a escolha
  no?: (g: Game) => string | null;
}
const P = (g: Game) => g.s.player;
const levels = (g: Game) => Object.entries(g.s.invest).reduce((n, [k, v]) => n + (k.startsWith(P(g) + '>') ? v : 0), 0);
const allies = (g: Game) => g.d.alive.filter((x) => treaty(g, 'ally', P(g), x)).length;
const opened = (g: Game) => sites(g, P(g)).reduce((n, x) => n + (g.s.t[x.t].ex?.[x.d] ?? 0), 0);
export const FOCI: Focus[] = [
  { id: 'mercados', name: 'Abrir mercados', goal: 'Tenha 2 acordos comerciais a mais', path: 'economica', need: 2, months: 12, prize: { pi: 10 }, now: (g) => g.d.trade[P(g)].length, no: (g) => (slots(g, P(g)) - g.d.trade[P(g)].length < 2 ? 'Exige 2 vagas de acordo comercial livres' : null) },
  { id: 'capital', name: 'Investir no exterior', goal: 'Faça 3 investimentos em outros países', path: 'economica', need: 3, months: 12, prize: { pi: 8, stab: 2 }, now: levels },
  { id: 'jazidas', name: 'Explorar riquezas', goal: 'Conclua 2 níveis de exploração', path: 'economica', need: 2, months: 24, prize: { rev: 1 }, now: opened, no: (g) => (sites(g, P(g)).reduce((n, x) => n + 3 - x.lvl, 0) < 2 ? 'Não há jazidas a explorar no seu território' : null) },
  { id: 'esfera', name: 'Liderar outro país', goal: 'Ganhe 1 país associado ou vassalo', path: 'diplomatica', need: 1, months: 24, prize: { rev: 1, stab: 3 }, now: (g) => clientsOf(g, P(g)).length, no: (g) => (g.s.c[P(g)].patron ? 'Antes, deixe de seguir outro país' : null) },
  { id: 'alianca', name: 'Buscar um aliado', goal: 'Assine 1 aliança defensiva', path: 'diplomatica', need: 1, months: 18, prize: { pi: 10 }, now: allies },
  { id: 'rearmar', name: 'Reforçar as forças', goal: 'Tenha 30% mais em armas e veículos', path: 'militar', need: 30, months: 18, prize: { stab: 5 }, now: (g) => armyValue(g, P(g)) },
  { id: 'territorio', name: 'Ampliar o território', goal: 'Ganhe 1 território, por guerra ou acordo', path: 'militar', need: 1, months: 36, prize: { stab: 6, threat: -5 }, now: (g) => g.d.own[P(g)].length },
  { id: 'ordem', name: 'Acalmar o país', goal: 'Leve a estabilidade a 65', path: null, need: 65, months: 18, prize: { rev: 1 }, now: (g) => g.s.c[P(g)].stab, no: (g) => (g.s.c[P(g)].stab >= 60 ? 'Seu país já está estável' : null) },
];
export const FOCUS: Record<string, Focus> = Object.fromEntries(FOCI.map((f) => [f.id, f]));
/** Quanto já foi feito, na unidade da meta. */
export function done(g: Game): number {
  const s = g.s.focus; if (!s) return 0; const f = FOCUS[s.id], v = f.now(g);
  return clamp(f.id === 'rearmar' ? (s.base > 0 ? (v / s.base - 1) * 100 : v > 0 ? 100 : 0) : f.id === 'ordem' ? v : v - s.base, 0, f.need);
}
export const left = (g: Game) => (g.s.focus ? g.s.focus.at + FOCUS[g.s.focus.id].months - g.s.month : 0);
export const prizeOf = (g: Game, f: Focus) => ({ cr: Math.round((f.prize.rev ?? 0) * ledger(g, P(g)).revenue), pi: f.prize.pi ?? 0, stab: f.prize.stab ?? 0, threat: f.prize.threat ?? 0 });
export const prizeText = (g: Game, f: Focus) => { const p = prizeOf(g, f); return [p.cr && `+${p.cr} Cr`, p.pi && `+${p.pi} de influência`, p.stab && `+${p.stab} de estabilidade`, p.threat && `${p.threat} de ameaça`.replace('-', '−')].filter(Boolean).join(', '); };
export const waiting = (g: Game) => Math.max(0, (g.s.focusWait ?? 0) - g.s.month);
export function canFocus(g: Game, f: Focus): string | null {
  if (g.s.focus) return 'Conclua ou abandone o foco atual';
  const again = (g.s.focusDone?.[f.id] ?? -99) + B.FOCUS_AGAIN - g.s.month;
  if (again > 0) return `Já cumprido. Volta em ${again} ${again > 1 ? 'meses' : 'mês'}`;
  const w = waiting(g); if (w) return `Novo foco em ${w} ${w > 1 ? 'meses' : 'mês'}`;
  return f.no?.(g) ?? null;
}
export function setFocus(g: Game, f: Focus): string | null { const e = canFocus(g, f); if (e) return e; g.s.focus = { id: f.id, at: g.s.month, base: f.now(g) + (f.id === 'mercados' ? dropped(g, 'trade', P(g)) : f.id === 'alianca' ? dropped(g, 'ally', P(g)) : 0) }; return null; } // refazer o que você mesmo rompeu não conta
export function dropFocus(g: Game): string | null { if (!g.s.focus) return 'Nenhum foco em curso'; delete g.s.focus; g.s.focusWait = g.s.month + B.FOCUS_GAP; return null; }
export function focusStep(g: Game) {
  const s = g.s, x = s.focus; if (!x) return; const f = FOCUS[x.id], p = s.c[s.player];
  if (!p.alive) { delete s.focus; return; }
  if (done(g) >= f.need) {
    const z = prizeOf(g, f), txt = prizeText(g, f); p.treasury += z.cr; p.pi = Math.min(B.PI_MAX, p.pi + z.pi); p.stab = Math.min(100, p.stab + z.stab); p.threat = Math.max(0, p.threat + z.threat);
    (s.focusDone ??= {})[f.id] = s.month; delete s.focus; s.focusWait = s.month + B.FOCUS_GAP; event(g, 'politica', [s.player], `Foco cumprido, ${f.name.toLowerCase()}: ${txt}`, 60);
  } else if (left(g) <= 0) { delete s.focus; s.focusWait = s.month + B.FOCUS_GAP; event(g, 'politica', [s.player], `Prazo do foco encerrado: ${f.name.toLowerCase()}`, 40); }
}
