// O mundo reage a quem fica parado: potências exigem dinheiro de quem acumula, e rivais disputam parceiros esquecidos.
// Tudo avisa antes, e tudo tem como evitar.
import { B } from '../core/balance';
import { type Game, event, motive, refresh, rel, sanctioned, treaty, warsOf } from '../core/game';
import { rand } from '../core/rng';
import { ao, de } from '../core/text';
import type { CountryId, Offer } from '../core/types';
import { C } from '../core/world';
import { ledger, slots } from '../economy/economy';
import { canDeclare, declareWar, forecast } from '../military/war';
import { drop, infl, sign } from '../politics/politics';

export const REFUSED = 'Exigência recusada';
const refusedBy = (g: Game, c: CountryId) => g.s.motives.find((m) => m.why === REFUSED && (m.a === c || m.b === c));
/** Quem tem força e motivo para exigir algo do jogador. */
function bully(g: Game): CountryId | null {
  const s = g.s, p = s.player, pool = new Set([...g.d.adj[p].keys(), ...g.d.rank.slice(0, 20)]); let best: CountryId | null = null, bv = 0;
  for (const c of pool) {
    const x = s.c[c]; if (c === p || x.patron === p || s.c[p].patron === c || x.insolv || warsOf(g, c).length || rel(g, p, c) > 45 || refusedBy(g, c) || canDeclare(g, c, p)) continue;
    if (!g.d.adj[p].has(c) && C[c].cont !== C[p].cont && rel(g, p, c) > -10) continue; // potência distante só incomoda se já houver atrito
    const v = forecast(g, c, p).ratio * (1 - rel(g, p, c) / 150) * (g.d.adj[p].has(c) ? 1.4 : 1);
    if (forecast(g, c, p).ratio >= B.PRESS_FORCE && v > bv) { bv = v; best = c; }
  }
  return best;
}
export const demandCost = (g: Game) => { const s = g.s.c[g.s.player]; return Math.round(Math.max(2 * ledger(g, g.s.player).revenue, s.treasury * B.PRESS_CASH)); };
export function pressureStep(g: Game) {
  const s = g.s, p = s.player, P = s.c[p]; if (s.month < B.PRESS_FROM || !P.alive) return;
  // recusou: a potência pode cumprir a ameaça, no mínimo dois meses depois
  if (!warsOf(g, p).length) for (const m of s.motives) { if (m.why !== REFUSED || m.v > -20 || m.v < -28) continue; const c = m.a === p ? m.b : m.a; if (!s.c[c].alive || canDeclare(g, c, p) || forecast(g, c, p).ratio < B.PRESS_FORCE || rand(s) > 0.3) continue; refresh(g); declareWar(g, c, p, REFUSED); return; }
  // parceiro esquecido há anos, sem influência nem investimento, aceita oferta melhor
  if (rand(s) < B.POACH) {
    const old = s.treaties.filter((t) => t.t === 'trade' && (t.a === p || t.b === p) && s.month - t.start >= 24).map((t) => (t.a === p ? t.b : t.a)).filter((b) => infl(g, p, b) < B.POACH_SAFE && !s.invest[p + '>' + b] && !treaty(g, 'ally', p, b) && s.c[b].patron !== p && rel(g, p, b) < 60).sort((a, b) => rel(g, p, a) - rel(g, p, b) || (a < b ? -1 : 1))[0];
    const c = old && g.d.rank.slice(0, 40).find((x) => x !== p && x !== old && !g.d.trade[x].includes(old) && !sanctioned(g, x, old) && rel(g, x, old) >= 10 && g.d.trade[x].length < slots(g, x));
    if (old && c) { drop(g, 'trade', p, old); sign(g, 'trade', c, old); event(g, 'economia', [c, old, p], `Parceiro perdido: acordo ${de(old)} passa ${ao(c)}`, 70); }
  }
  // quem junta dinheiro e tem defesa fraca chama atenção
  if (P.patron || warsOf(g, p).length || s.treaties.some((t) => t.t === 'truce' && t.end! - t.start > 6 && (t.a === p || t.b === p)) || s.offers.some((x) => x.t === 'demand') || s.month - (P.pressAt ?? 0) < B.PRESS_GAP) return;
  const hoard = P.treasury > B.PRESS_HOARD * ledger(g, p).revenue; if (rand(s) > (hoard ? 0.12 : 0.015)) return;
  const c = bully(g); if (!c) return;
  P.pressAt = s.month; s.offers.push({ id: s.nextId++, t: 'demand', from: c, until: s.month + 2, n: demandCost(g) });
  event(g, 'politica', [c, p], `Exigência ${de(c)} ${ao(p)}: pagamento ou consequências`, 60);
}
/** Pagar compra tempo; recusar (ou calar) azeda a relação e pode virar guerra em poucos meses. */
export function answerDemand(g: Game, x: Offer, pay: boolean): string | null {
  const s = g.s, p = s.player, P = s.c[p], n = x.n ?? 0;
  if (pay && P.treasury < n) return `Exige ${n} Cr no tesouro`;
  s.offers = s.offers.filter((y) => y.id !== x.id);
  if (pay) { P.treasury -= n; s.c[x.from].treasury += n; P.stab = Math.max(0, P.stab - 3); motive(g, x.from, p, 12, 'Exigência atendida'); event(g, 'politica', [p, x.from], `Pagamento ${de(p)} ${ao(x.from)}: ${n} Cr`, 40); return null; }
  motive(g, x.from, p, -30, REFUSED); P.stab = Math.min(100, P.stab + 2); event(g, 'politica', [p, x.from], `Recusa ${de(p)} à exigência ${de(x.from)}`, 40); return null;
}
