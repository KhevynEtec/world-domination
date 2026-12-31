// O mundo reage a quem fica parado: potências exigem dinheiro de quem acumula, e rivais disputam parceiros esquecidos.
// Tudo avisa antes, e tudo tem como evitar.
import { B, DIFF } from '../core/balance';
import { type Game, atWar, event, motive, refresh, rel, sanctioned, stir, treaty, warsOf } from '../core/game';
import { rand } from '../core/rng';
import { ao, de, o, por, plural } from '../core/text';
import type { CountryId, Offer } from '../core/types';
import { C } from '../core/world';
import { progress } from '../core/victory';
import { dependents, investCost, ledger, slots } from '../economy/economy';
import { canDeclare, declareWar, forecast } from '../military/war';
import { drop, infl, sign } from '../politics/politics';

// ---------- disputa por parceiros ----------
/** Parceiros que um rival consegue tentar: dependem de você, mas sem associação, aliança nem influência que os segure. */
export const exposed = (g: Game): CountryId[] => { const p = g.s.player; return dependents(g, p).filter((b) => infl(g, p, b) < B.BID_SAFE && g.s.c[b].patron !== p && !treaty(g, 'ally', p, b) && (g.s.quiet?.['bid>' + b] ?? 0) <= g.s.month); };
export const bidCost = (g: Game, b: CountryId) => Math.round(Math.max(1, 0.5 * investCost(g, g.s.player, b, 1) + 0.35 * ledger(g, g.s.player).revenue));
/** Quem avança rápido no caminho econômico vê rivais cobrirem suas ofertas. Avisa antes e tem duas saídas: pagar ou ter influência. */
function bidStep(g: Game) {
  const s = g.s, p = s.player, P = s.c[p]; if (s.month < B.BID_FROM || s.month - (P.bidAt ?? 0) < DIFF[s.diff ?? 'normal'].bid * (progress(g, p).eco.pct >= 0.8 ? 0.6 : 1) || s.offers.some((o) => o.t === 'bid')) return;
  if (progress(g, p).eco.pct < B.BID_LEAD || rand(s) > 0.5) return;
  const b = exposed(g).sort((x, y) => g.d.e[y] - g.d.e[x] || (x < y ? -1 : 1))[0]; if (!b) return;
  const c = g.d.rank.slice(0, 15).filter((x) => x !== p && x !== b && s.c[x].patron !== p && !s.c[x].insolv && !treaty(g, 'ally', p, x) && rel(g, p, x) < 45 && rel(g, x, b) > -10 && !sanctioned(g, x, b) && !atWar(g, x, b)).sort((x, y) => rel(g, p, x) - rel(g, p, y) || (x < y ? -1 : 1))[0]; if (!c) return;
  P.bidAt = s.month; s.offers.push({ id: s.nextId++, t: 'bid', from: c, on: b, until: s.month + 2, n: bidCost(g, b) });
  event(g, 'economia', [c, b, p], `Disputa ${de(c)} com ${o(p)} ${por(b)}`, 55);
}
/** Cobrir garante o parceiro por alguns anos; ceder (ou calar) faz perder um nível de investimento ou o acordo. */
export function answerBid(g: Game, x: Offer, pay: boolean): string | null {
  const s = g.s, p = s.player, P = s.c[p], b = x.on!, n = x.n ?? 0, k = p + '>' + b;
  if (pay && P.treasury < n) return `Exige ${n} Cr no tesouro`;
  s.offers = s.offers.filter((y) => y.id !== x.id); if (!s.c[b]?.alive) return null;
  if (pay) { P.treasury -= n; s.c[b].treasury += n; (s.quiet ??= {})['bid>' + b] = s.month + B.BID_AGAIN; motive(g, p, b, 8, 'Oferta coberta'); event(g, 'economia', [p, b, x.from], `Oferta coberta: ${o(b)} ${plural(b) ? 'ficam' : 'fica'} com ${o(p)}`, 30); return null; }
  if (s.invest[k]) { if (--s.invest[k] <= 0) delete s.invest[k]; const q = x.from + '>' + b; s.invest[q] = Math.min(3, (s.invest[q] ?? 0) + 1); stir(); }
  else if (treaty(g, 'trade', p, b)) { drop(g, 'trade', p, b); if (!treaty(g, 'trade', x.from, b) && g.d.trade[x.from].length < slots(g, x.from)) sign(g, 'trade', x.from, b); }
  (s.quiet ??= {})['bid>' + b] = s.month + 12; event(g, 'economia', [x.from, b, p], `Parceiro disputado: ${o(b)} ${plural(b) ? 'se aproximam' : 'se aproxima'} ${de(x.from)}`, 50); return null;
}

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
  bidStep(g);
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
