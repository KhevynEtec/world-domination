// Rebeliões: crescem mês a mês à vista de todos, em território ocupado de qualquer país. A do próprio povo só ameaça o jogador.
import { B } from '../core/balance';
import { type Game, event, motive, refresh, tally } from '../core/game';
import { PROV, moveProvince } from '../core/provinces';
import { clamp, rand } from '../core/rng';
import { ao, de, em } from '../core/text';
import type { CountryId, Rebel, TerritoryId } from '../core/types';
import { C, name } from '../core/world';
import { ledger } from '../economy/economy';
import { captives, revive } from '../military/war';
import { mood, please } from './groups';
import { infl, setPatron } from './politics';
import { topple } from './world';

export const place = (t: TerritoryId) => (PROV[t] ? PROV[t].name : name(t));
const inPlace = (t: TerritoryId) => (PROV[t] ? `em ${PROV[t].name}` : em(t));
/** Rebelião em casa: o próprio povo contra o governo. */
export const home = (x: Rebel) => x.t === x.c;
const valid = (g: Game, x: Rebel) => g.s.c[x.c].alive && g.s.t[x.t]?.owner === x.c && (home(x) || (PROV[x.t] ? g.s.c[PROV[x.t].of].alive : !g.s.c[x.t].alive));
export const rebels = (g: Game): Rebel[] => (g.s.rebels ?? []).filter((x) => valid(g, x));
export const rebelsOf = (g: Game, c: CountryId) => rebels(g).filter((x) => x.c === c);
/** Tropas do dono diante do tamanho do lugar. */
const guard = (g: Game, x: { t: TerritoryId; c: CountryId }) => { const a = g.s.c[x.c].army; return ((a.arm + a.bat) * 10) / (1 + g.d.et[x.t]); };
/** Quanto cresce (ou encolhe) por mês, com as parcelas. */
export function rebelFactors(g: Game, x: Rebel) {
  const s = g.s.c[x.c], f = [{ n: 'Revolta que se espalha', v: 7 }, { n: s.stab < 55 ? 'País instável' : 'País estável', v: Math.round((55 - s.stab) * 0.3) }, { n: 'Tropas no lugar', v: -Math.round(clamp(guard(g, x) * 2.5, 0, 5)) }, { n: 'Cansaço da guerra', v: Math.round(s.exh * 0.06) }];
  if (home(x)) f.push({ n: 'Humor do povo', v: Math.round((40 - mood(g, 'povo')) * 0.15) }); else f.push({ n: 'Integração', v: -Math.round(g.s.t[x.t].integ * 0.06) });
  return f.filter((y) => y.v);
}
export const growth = (g: Game, x: Rebel) => rebelFactors(g, x).reduce((a, y) => a + y.v, 0);

// ---------- respostas ----------
export type Calm = 'negociar' | 'reprimir' | 'autonomia';
export const calmCost = (g: Game, x: Rebel) => Math.max(2, Math.round(home(x) ? ledger(g, x.c).revenue : Math.min(ledger(g, x.c).revenue * 1.5, 0.3 * g.d.et[x.t])));
export function canCalm(g: Game, x: Rebel, how: Calm): string | null {
  const s = g.s.c[x.c], w = (x.wait ?? 0) - g.s.month;
  if (how === 'autonomia') return home(x) ? 'É o seu próprio país' : !PROV[x.t] && s.patron ? 'Quem segue outro país não pode ter associados' : null;
  if (w > 0) return `Nova ação em ${w} ${w > 1 ? 'meses' : 'mês'}`;
  if (how === 'reprimir') return guard(g, x) < 0.3 ? 'Faltam blindados ou baterias para este lugar' : null;
  return s.pi < B.REB_PI ? `Exige ${B.REB_PI} pontos de influência` : s.treasury < calmCost(g, x) ? 'Tesouro insuficiente' : null;
}
export function calm(g: Game, t: TerritoryId, how: Calm): string | null {
  const s = g.s, x = rebels(g).find((y) => y.t === t); if (!x) return 'Rebelião encerrada'; const no = canCalm(g, x, how); if (no) return no;
  const O = s.c[x.c], T = s.t[t], mine = x.c === s.player;
  if (how === 'negociar') { O.pi -= B.REB_PI; O.treasury -= calmCost(g, x); x.v -= B.REB_TALK; if (!home(x)) T.integ = Math.min(100, T.integ + 4); else please(g, 'povo', 6); }
  if (how === 'reprimir') { x.v -= B.REB_FORCE; O.stab = Math.max(0, O.stab - 3); O.threat = Math.min(100, O.threat + 4); O.trust = Math.max(0, O.trust - 3); if (!home(x)) T.integ = Math.max(0, T.integ - 5); if (mine) { please(g, 'povo', -8); please(g, 'mil', 3); tally(g, 'crush'); } }
  if (how === 'autonomia') { free(g, x, true); if (mine) { please(g, 'mil', -6); please(g, 'povo', 4); } return null; }
  x.wait = s.month + 3; if (x.v <= 0) over(g, x, how === 'negociar'); return null;
}
function over(g: Game, x: Rebel, talk = false) {
  g.s.rebels = g.s.rebels!.filter((y) => y !== x); if (x.c === g.s.player) { event(g, 'politica', [x.c], `Fim da rebelião ${inPlace(x.t)}`, 60); if (talk) tally(g, 'talk'); }
}
/** O lugar sai das mãos de quem ocupa. Por acordo, o país libertado passa a segui-lo como associado. */
function free(g: Game, x: Rebel, deal = false) {
  const s = g.s, { t, c } = x; s.rebels = s.rebels!.filter((y) => y !== x);
  if (PROV[t]) { const h = PROV[t].of; moveProvince(s, t, h); refresh(g); if (deal) motive(g, h, c, 30, 'Província devolvida'); event(g, 'politica', [h, c], deal ? `Acordo: ${PROV[t].name} volta ${ao(h)}` : `Revolta em ${PROV[t].name}: a província volta ${ao(h)}`, 60); return; }
  revive(g, t, c); refresh(g);
  if (deal) { s.infl[`${c}>${t}`] = Math.max(65, infl(g, c, t)); setPatron(g, t, c, 'assoc'); motive(g, t, c, 40, 'Autonomia concedida'); refresh(g); }
  event(g, 'politica', [t, c], deal ? `Autonomia ${de(t)}: novo país associado ${ao(c)}` : `Revolta: independência ${de(t)} em relação ${ao(c)}`, 60);
}
const rise = (g: Game, t: TerritoryId, c: CountryId, v = 15) => { const s = g.s; (s.rebels ??= []).push({ t, c, v, start: s.month }); if (c === s.player) event(g, 'politica', [c], t === c ? 'Rebelião no país: o povo quer derrubar o governo' : `Rebelião ${inPlace(t)}: começou agora e pode crescer`, 82); };
/** O povo se levanta contra o governo do jogador, se a estabilidade já está baixa. */
export function startHome(g: Game) { const p = g.s.player; if (g.s.c[p].stab < 45 && !rebelsOf(g, p).some(home)) rise(g, p, p, 20); }
/** Tira da lista o que perdeu o sentido (território trocou de mãos, país caiu). */
export function tidyRebels(g: Game) { if (g.s.rebels) { g.s.rebels = rebels(g); if (!g.s.rebels.length) delete g.s.rebels; } }

export function rebelStep(g: Game) {
  const s = g.s; tidyRebels(g);
  for (const c of [...g.d.alive]) { // onde começam
    if (g.d.own[c].length <= C[c].terr && !captives(g, c).length) continue; const x = s.c[c];
    for (const t of [...g.d.own[c].filter((q) => PROV[q] && s.c[PROV[q].of].alive), ...captives(g, c)]) {
      if (s.t[t].integ >= B.REB_SAFE || s.rebels?.some((r) => r.t === t)) continue;
      const risk = clamp((68 - x.stab) / 68, 0, 1) * 0.22 * (1 - s.t[t].integ / 100) + (guard(g, { t, c }) < 0.6 ? 0.03 : 0); if (risk > 0 && rand(s) < risk) rise(g, t, c);
    }
  }
  for (const x of rebels(g)) {
    if (!s.rebels!.includes(x) || !valid(g, x)) continue;
    if (x.start < s.month) x.v = Math.min(100, x.v + growth(g, x));
    if (x.v <= 0 || (!home(x) && s.t[x.t].integ >= B.REB_SAFE + 10)) { over(g, x); continue; }
    if (x.v >= 100) {
      const O = s.c[x.c]; if (!home(x)) { free(g, x); O.stab = Math.max(0, O.stab - 4); continue; }
      s.rebels = s.rebels!.filter((y) => y !== x); topple(g, `Rebelião vence ${em(x.c)}: o governo caiu, com perda de tesouro, influência e tropas`); please(g, 'povo', 30); continue;
    }
    if (x.c !== s.player && x.v > 40 && rand(s) < 0.3) { if (canCalm(g, x, 'negociar') || rand(s) < 0.5) calm(g, x.t, 'reprimir'); else calm(g, x.t, 'negociar'); } // a máquina usa as mesmas respostas
  }
  tidyRebels(g);
}
