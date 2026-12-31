import { DILEMMAS } from '../src/ai/dilemmas';
// Jogadores automáticos simples, um por caminho de vitória.
import { askVote, canAsk, canMove, defy, items, motion, move as moveCouncil, myOrders, obey, poll, setVote, swing, trial } from '../src/politics/council';
import { type Game, clientsOf, key, rel, warsOf } from '../src/core/game';
import { buy, canInvest, dependence, invest, investCost, ledger, maxBuy, slots, tradeValue } from '../src/economy/economy';
import { canExploit, canProspect, exploit, exploitCost, perLevel, prospect, prospectCost, sites } from '../src/economy/resources';
import { askBack, backers, balance, canUlt, canWant, dropUlt, giveUlt, strike, ultsOf, wantedProvs, yieldUlt, yieldVerdict } from '../src/military/ultimatum';
import { worth } from '../src/military/cession';
import { applyTerm, canDeclare, canTerm, declareWar, forecast, proposePeace } from '../src/military/war';
import { canInfluence, canIntegrate, canPropose, infl, inflCost, influence, integrate, propose, verdict, votes } from '../src/politics/politics';
import { answerDilemma } from '../src/politics/internal';
import { FOCI, canFocus, setFocus } from '../src/politics/focus';
import { answerBid } from '../src/ai/pressure';
import { power } from '../src/military/power';
import { adopt, canAdopt } from '../src/politics/doctrines';
import { candidates, canHire, hire, roster } from '../src/military/generals';
import { canSpy, sendSpy, spyOdds } from '../src/politics/spies';
import { ASKS, answerAsk, canCourt, court } from '../src/politics/demands';
import { mood } from '../src/politics/groups';
import { calm, rebelsOf } from '../src/politics/rebels';
import type { Doct } from '../src/core/types';
/** Grupos e rebeliões, como quem lê os avisos: promete o que já ia fazer, agrada quem está à beira da crise. */
function inside(g: Game) {
  if (!process.env.SEM_GEN && !canHire(g) && (!roster(g).length || g.s.c[g.s.player].pi > 28)) hire(g, candidates(g)[0].n);
  const p = g.s.player; for (const o of g.s.offers.filter((y) => y.t === 'ask')) answerAsk(g, o, ![0, 2].includes(o.d!) || ASKS[o.d!].ok(g, 0));
  const k = (['mil', 'emp', 'povo'] as const).filter((y) => mood(g, y) < 32).sort((a, b) => mood(g, a) - mood(g, b))[0]; if (k && !canCourt(g, k)) court(g, k);
  for (const r of rebelsOf(g, p)) if (r.v > 30 && calm(g, r.t, 'negociar')) { if (r.v > 55) calm(g, r.t, 'reprimir'); }
}
export type Bot = 'none' | 'eco' | 'dip' | 'mil' | 'ult' | 'farm';
/** Responde a um ultimato como gente: busca apoio e só entrega o que é pequeno diante de força muito maior. */
function replyUlt(g: Game) {
  const p = g.s.player, u = ultsOf(g).find((x) => x.b === p); if (!u) return; for (const { x, v } of backers(g, u, 'b').slice(0, 2)) if (v.score >= 0) askBack(g, u.id, p, x);
  if (g.s.month >= u.end - 1 && u.want !== 'vassal' && balance(g, u).ratio > 1.5) yieldUlt(g, u);
}
/** Doutrinas e espiões, no gosto de cada robô. */
function extras(g: Game, war: boolean, l: Doct[]) {
  const p = g.s.player; if (process.env.SEM_NOVO) return; const d = l.find((x) => !canAdopt(g, p, x)); if (d) adopt(g, p, d);
  if (war && g.s.c[p].pi > 20 && g.s.c[p].threat < 24) { const t = [...g.d.adj[p].keys()].filter((b) => g.s.c[b]?.alive && !canSpy(g, p, b, 'motivo') && spyOdds(g, p, b, 'motivo').p > 45 && forecast(g, p, b).ratio > 1.5).sort((a, b) => g.d.e[b] - g.d.e[a])[0]; if (t) sendSpy(g, p, t, 'motivo'); }
}
const ROAD: [Doct[], Doct[], Doct[]] = [['expansao', 'terra', 'industria', 'mar'], ['comercio', 'dialogo', 'mar', 'fortaleza'], ['dialogo', 'comercio', 'fortaleza', 'mar']];
/** Conselho: vota pelo próprio interesse, pede os votos que faltam e propõe quando ganha. */
function assembly(g: Game, dip: boolean) {
  if (process.env.SEM_CONSELHO) { g.s.council = { again: 1e9, orders: [], laws: [], log: [] }; return; }
  const p = g.s.player; for (const r of myOrders(g)) (dip ? obey : defy)(g, r);
  if (dip && !motion(g)) { const k = items(g, 'apoio')[0]; if (k && !canMove(g, p, k) && poll(g, trial(g, k, p)).ok) moveCouncil(g, p, k); }
  const m = motion(g); if (!m) return; if (m.mine === undefined) setVote(g, m.a === p && m.k !== 'apoio' ? -1 : m.k === 'apoio' ? -1 : m.k === 'armas' ? (dip ? 1 : -1) : m.a && rel(g, p, m.a) > 20 ? -1 : 1);
  if (dip || m.a === p || m.by === p) for (let i = 0; i < 6; i++) { const P = poll(g, m); if ((m.mine! > 0) === P.ok && Math.abs(P.yes - P.no) > 8) break; const t = swing(g, P).find((x) => !canAsk(g, x.c)); if (!t || askVote(g, t.c)) break; }
}
function common(g: Game) { replyUlt(g); inside(g); assembly(g, false);
  if (!process.env.SEM_FOCO && !g.s.focus) { const l = FOCI.filter((y) => !canFocus(g, y)), f = l[Math.floor(g.s.month / 5) % l.length]; if (f) setFocus(g, f); }
  const p = g.s.player, x = g.s.c[p];
  for (const o of [...g.s.offers]) { if (o.t === 'dilemma') answerDilemma(g, o.d!, pickOpt(g, o.d!)); if (o.t === 'bid') { answerBid(g, o, x.treasury > (o.n ?? 0) * 1.5); continue; } g.s.offers = g.s.offers.filter((y) => y !== o); }
  if (g.d.trade[p].length < slots(g, p)) { const b = g.d.alive.filter((o) => o !== p && !canPropose(g, 'trade', p, o) && verdict(g, 'trade', p, o).score >= 0).sort((a, c) => tradeValue(g, p, c) - tradeValue(g, p, a))[0]; if (b) propose(g, 'trade', p, b); }
  x.budget = { inv: 2, soc: x.stab < 55 ? 4 : 3, dip: 1, mil: 1 };
  if (ledger(g, p).net < 0) x.budget.inv = 0;
  const s = sites(g, p).filter((y) => !canExploit(g, p, y.t, y.d)).sort((a, b) => a.lvl - b.lvl || perLevel(g, b) - perLevel(g, a))[0]; if (s && exploitCost(s) < x.treasury * 0.5) exploit(g, p, s.t, s.d); else if (!canProspect(g, p) && prospectCost(g, p) < x.treasury * 0.2) prospect(g, p);
  for (const w of warsOf(g, p)) if (w.def === p) { const n = maxBuy(g, p, 'bat'); if (n) buy(g, p, 'bat', n); w.orders[p] = { pct: 95, stance: 'conter' }; if (w.bar < 10) proposePeace(g, w, p, 'white'); }
}
export const bots: Record<Bot, (g: Game) => void> = {
  none: () => {},
  eco(g) {
    common(g); extras(g, false, ROAD[1]); const p = g.s.player, x = g.s.c[p];
    for (let i = 0; i < 2; i++) {
      const c = g.d.alive.filter((o) => o !== p && dependence(g, o, p) < 0.26 && !canInvest(g, p, o) && investCost(g, p, o, g.s.invest[key(p, o)] ?? 0) < x.treasury - ledger(g, p).revenue).sort((a, b) => (dependence(g, b, p) - dependence(g, a, p)) * 3 || g.d.e[b] - g.d.e[a])[0];
      if (c) invest(g, p, c);
    }
    const near = (o: string) => dependence(g, o, p) + (infl(g, p, o) >= 50 ? -1 : infl(g, p, o) / 200), t = g.d.alive.filter((o) => o !== p && !canInfluence(g, p, o) && infl(g, p, o) < 60 && dependence(g, o, p) > 0.09).sort((a, b) => near(b) - near(a))[0]; if (t && x.pi > 12) influence(g, p, t); // influência segura parceiros e soma dependência
  },
  dip(g) {
    if (g.s.month >= 9) assembly(g, true); common(g); extras(g, false, ROAD[2]); const p = g.s.player, x = g.s.c[p]; x.budget.dip = 4;
    for (let i = 0; i < 3; i++) { const t = g.d.alive.filter((o) => o !== p && g.d.e[o] * 1.2 < g.d.e[p] && !canInfluence(g, p, o) && infl(g, p, o) < 65).sort((a, b) => (infl(g, p, b) / 20 + (votes(g, b) / inflCost(g, b)) * 2 + rel(g, p, b) / 60) - (infl(g, p, a) / 20 + (votes(g, a) / inflCost(g, a)) * 2 + rel(g, p, a) / 60))[0]; if (t) influence(g, p, t); }
    const al = g.d.alive.find((o) => o !== p && !canPropose(g, 'ally', p, o) && verdict(g, 'ally', p, o).score >= 0); if (al) propose(g, 'ally', p, al);
  },
  /** Conquista por pressão: ultimato a quem deve ceder, guerra no resto. */
  ult(g) {
    const p = g.s.player, mine = ultsOf(g).find((u) => u.a === p);
    if (mine) { for (const { x, v } of backers(g, mine, 'a').slice(0, 2)) if (v.score >= 0) askBack(g, mine.id, p, x); if (mine.ready) { if (balance(g, mine).ratio > 1.6) strike(g, mine); else dropUlt(g, mine); } }
    else if (g.s.c[p].threat < 30 && g.s.c[p].stab > 46) {
      const t = g.d.alive.filter((o) => o !== p && !canUlt(g, p, o)).flatMap((b) => (['vassal', 'prov'] as const).filter((w) => !canWant(g, p, b, w)).map((want) => { const prov = want === 'prov' ? wantedProvs(g, p, b)[0] : undefined, v = yieldVerdict(g, { a: p, b, sa: [], sb: [], want, prov }).score; return { b, want, prov, v, u: want === 'vassal' ? g.d.e[b] : worth(g, prov!) }; })).filter((x) => x.v >= 14).sort((a, b) => b.u - a.u)[0];
      if (t) giveUlt(g, p, t.b, t.want, t.prov);
    }
    if (!ultsOf(g).some((u) => u.a === p || u.b === p)) bots.mil(g); else { const w = warsOf(g, p); if (w.length) bots.mil(g); else common(g); }
  },
  mil(g) {
    common(g); extras(g, true, ROAD[0]); const p = g.s.player, x = g.s.c[p], war = warsOf(g, p); x.budget = { inv: 1, soc: 4, dip: 1, mil: war.length ? 2 : 1 };
    const L = ledger(g, p), q = (['arm', 'air', 'arm', 'nav', 'bat'] as const)[g.s.month % 5]; const n = maxBuy(g, p, q);
    const spare = Math.floor((x.treasury - L.revenue * 2) / 20); if (n && spare > 0) buy(g, p, q, Math.min(n, spare));
    for (const w of war) if (w.att === p) { if (!canTerm(g, w, p, 'annex') && !proposePeace(g, w, p, x.threat > 14 ? 'vassal' : 'annex')) continue; if (w.capit === 1) { applyTerm(g, w, p, x.threat > 14 && !canTerm(g, w, p, 'vassal') ? 'vassal' : 'annex'); continue; } if (g.s.month - w.start > 15 && w.delta < 2) { if (proposePeace(g, w, p, 'reparation')) proposePeace(g, w, p, 'white'); } }
    if (!warsOf(g, p).length && x.stab > 46 && x.threat < 24 && x.exh < 25 && x.treasury > L.revenue * 2) {
      const t = g.d.alive.filter((o) => o !== p && !canDeclare(g, p, o)).map((o) => [o, forecast(g, p, o)] as const).filter(([, f]) => f.ratio > 1.5).sort((a, b) => g.d.e[b[0]] * b[1].reach!.proj ** 3 - g.d.e[a[0]] * a[1].reach!.proj ** 3)[0];
      if (t) declareWar(g, p, t[0]);
    }
    const pact = g.d.rank.slice(0, 12).find((o) => o !== p && power(g, o) > power(g, p) && !canPropose(g, 'nap', p, o) && verdict(g, 'nap', p, o).score >= 0); if (pact) propose(g, 'nap', p, pact);
    const it = clientsOf(g, p).find((o) => !canIntegrate(g, p, o)); if (it) integrate(g, p, it);
  },
  /** Exploração relatada por jogador: esperar anos, investir em todo mundo, trocar tudo por exército e conquistar no vermelho. */
  farm(g) {
    common(g); const p = g.s.player, x = g.s.c[p], start = +(globalThis as { FARM_START?: number }).FARM_START! || 360;
    if (g.s.month < start) {
      x.budget = { inv: 0, soc: 4, dip: 0, mil: 0 };
      for (let i = 0; i < 6; i++) { const c = g.d.alive.filter((o) => o !== p && !canInvest(g, p, o)).sort((a, b) => investCost(g, p, a, g.s.invest[key(p, a)] ?? 0) / g.d.e[a] - investCost(g, p, b, g.s.invest[key(p, b)] ?? 0) / g.d.e[b])[0]; if (!c) break; invest(g, p, c); }
      return;
    }
    x.budget = { inv: 0, soc: 4, dip: 0, mil: 2 };
    for (const [q, f] of [['arm', 0.5], ['nav', 0.6], ['air', 0.6], ['bat', 1]] as const) { const n = Math.floor(maxBuy(g, p, q) * f); if (n) buy(g, p, q, n); }
    for (const w of warsOf(g, p)) if (w.att === p) { if (!canTerm(g, w, p, 'annex')) proposePeace(g, w, p, 'annex'); if (w.capit === 1) applyTerm(g, w, p, 'annex'); }
    while (warsOf(g, p).length < 3) { const t = g.d.alive.filter((o) => o !== p && !canDeclare(g, p, o)).map((o) => [o, forecast(g, p, o).ratio] as const).filter(([, r]) => r > 1.4).sort((a, b) => g.d.e[b[0]] - g.d.e[a[0]])[0]; if (!t || declareWar(g, p, t[0])) break; }
  },
};

/** Responde como quem lê as opções: estabilidade quando ela falta, depois economia e dinheiro. */
function pickOpt(g: Game, d: number) { const low = g.s.c[g.s.player].stab < 60 ? 1 : 0.3, v = DILEMMAS[d].opts.map(({ eff: e }) => (e.stab ?? 0) * low + (e.cr ?? 0) + (e.gdp ?? 0) * 2 + (e.pi ?? 0) * 0.15 - (e.threat ?? 0) * 0.2 + (e.gov === 'soc' ? low * 4 : e.gov ? 2 : 0)); return v.indexOf(Math.max(...v)); }
