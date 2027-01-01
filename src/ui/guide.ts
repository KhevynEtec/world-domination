// Orientação do jogador: qual o próximo passo mais útil e o passo do tutorial. Só lê as regras; quem abre telas é a interface.
import { DEP } from '../core/deposits';
import { B } from '../core/balance';
import { type Game, key, rel } from '../core/game';
import type { CountryId, Path } from '../core/types';
import { progress } from '../core/victory';
import { name } from '../core/world';
import { POOR, canInvest, dependence, investCost, ledger, maxBuy, slots, tradeValue } from '../economy/economy';
import * as R from '../economy/resources';
import { canDeclare, forecast, justification, outlook } from '../military/war';
import * as D from '../politics/politics';
import { nf, sgn } from './format';

export type Go = { panel: 'eco' | 'res' | 'dip' | 'win' | 'mil' | 'nations' } | { country: CountryId; act?: string };
export interface Hint { txt: string; icon: string; go: Go; wait?: boolean } // wait: ainda falta juntar dinheiro
const top = (l: CountryId[], v: (c: CountryId) => number) => { let b: CountryId | undefined, bv = -Infinity; for (const c of l) { const x = v(c); if (x > bv) { bv = x; b = c; } } return b; };
const others = (g: Game) => g.d.alive.filter((x) => x !== g.s.player);

/** Melhor parceiro que aceita comércio hoje. */
export function bestTrade(g: Game) { const p = g.s.player; return g.d.trade[p].length >= slots(g, p) ? undefined : top(others(g).filter((x) => !D.canPropose(g, 'trade', p, x) && D.verdict(g, 'trade', p, x).score >= 0), (x) => tradeValue(g, p, x)); }
export function bestSite(g: Game) { const p = g.s.player; return R.sites(g, p).filter((y) => !R.canExploit(g, p, y.t, y.d)).sort((a, b) => R.perLevel(g, b) - R.perLevel(g, a))[0]; }

/** O que fazer agora pelo caminho de vitória escolhido. */
export function goalHint(g: Game, goal: Path): Hint | null {
  const p = g.s.player;
  if (goal === 'economica') {
    // primeiro quem falta pouco; no empate, a maior economia. Vale guardar dinheiro por alguns meses para isso
    const cost = (x: CountryId) => investCost(g, p, x, g.s.invest[key(p, x)] ?? 0), L = ledger(g, p), cash = g.s.c[p].treasury, wait = (x: CountryId) => Math.ceil((cost(x) - cash) / Math.max(0.1, L.net));
    const c = top(others(g).filter((x) => { if (dependence(g, x, p) >= 0.25) return false; const no = canInvest(g, p, x); return !no || (no === POOR && L.net > 0 && wait(x) <= 3); }), (x) => Math.round(dependence(g, x, p) * 10) * 1e5 + g.d.e[x]);
    if (!c) return null; const k = canInvest(g, p, c) ? wait(c) : 0, n = `${nf(dependence(g, c, p) * 100)}% de 25%`;
    return { txt: k ? `Junte ${nf(cost(c))} Cr: ${name(c)}, ${k > 1 ? `${k} meses` : '1 mês'}` : `Invista: ${name(c)}, ${n}`, icon: 'eco', go: { country: c, act: 'inv' }, wait: k > 0 };
  }
  // missões: só quem pode mesmo seguir você, começando pelo que já está adiantado
  if (goal === 'diplomatica') { const c = top(others(g).filter((x) => D.infl(g, p, x) < 50 && !D.canInfluence(g, p, x) && g.d.e[x] < g.d.e[p] * 0.7 && !g.s.c[x].patron), (x) => ((D.votes(g, x) + 1) / D.inflCost(g, x)) * (1 + rel(g, p, x) / 70) * (0.4 + D.infl(g, p, x) / 25)); return c ? { txt: `Envie missão: ${name(c)}, ${nf(D.infl(g, p, c))} de 50`, icon: 'dip', go: { country: c, act: 'inf' } } : null; }
  const c = top([...g.d.adj[p].keys()].filter((x) => g.s.c[x]?.alive && !canDeclare(g, p, x) && justification(g, p, x) && outlook(forecast(g, p, x).ratio).lvl >= 4), (x) => g.d.e[x]);
  return c ? { txt: `Guerra possível: ${name(c)}. Veja os riscos`, icon: 'mil', go: { country: c, act: 'war' } } : { txt: 'Reforce suas forças', icon: 'mil', go: { panel: 'mil' } };
}
/** Leva direto ao que falta no foco em curso. */
export function focusGo(g: Game): Go {
  const p = g.s.player, id = g.s.focus?.id;
  if (id === 'mercados') { const c = bestTrade(g); return c ? { country: c, act: 'trade' } : { panel: 'dip' }; }
  if (id === 'capital') return goalHint(g, 'economica')?.go ?? { panel: 'eco' };
  if (id === 'jazidas') return { panel: 'res' };
  if (id === 'esfera') return goalHint(g, 'diplomatica')?.go ?? { panel: 'dip' };
  if (id === 'alianca') { const c = top(others(g).filter((x) => !D.canPropose(g, 'ally', p, x)), (x) => D.verdict(g, 'ally', p, x).score); return c ? { country: c, act: 'ally' } : { panel: 'dip' }; }
  if (id === 'territorio') return goalHint(g, 'militar')!.go;
  return { panel: id === 'ordem' ? 'eco' : 'mil' };
}
export function advice(g: Game): Hint {
  const p = g.s.player, s = g.s.c[p];
  if (s.treasury < 0) return { txt: 'Saia do vermelho: veja os gastos', icon: 'eco', go: { panel: 'eco' } };
  if (s.stab < 40) return { txt: `Estabilidade baixa: ${nf(s.stab)}. Veja por quê`, icon: 'win', go: { country: p } };
  const t = bestTrade(g); if (t) return { txt: `Feche comércio: ${name(t)}, ${sgn(tradeValue(g, p, t), 1)}/mês`, icon: 'dip', go: { country: t, act: 'trade' } };
  if (!g.s.goal && g.s.month > 0) return { txt: 'Escolha como vencer', icon: 'win', go: { panel: 'win' } };
  if (g.s.goal && s.treasury > B.IDLE_HINT * ledger(g, p).revenue) { // dinheiro parado rende menos que qualquer uso
    const k = g.s.goal === 'militar' ? null : goalHint(g, 'economica');
    if (g.s.goal === 'militar' && maxBuy(g, p, 'arm') > 0) return { txt: `${nf(s.treasury)} Cr parados: compre forças`, icon: 'mil', go: { panel: 'mil' } };
    if (k && 'country' in k.go) return { txt: `${nf(s.treasury)} Cr parados: invista (${name(k.go.country)})`, icon: 'eco', go: k.go };
  }
  const h = g.s.goal && goalHint(g, g.s.goal);
  if (s.pi >= B.PI_MAX - 1 && (g.s.goal !== 'economica' || !h || h.wait) && g.s.goal !== 'diplomatica') { const m = goalHint(g, 'diplomatica'); if (m && 'country' in m.go) return { txt: `Influência cheia: missão (${name(m.go.country)})`, icon: 'dip', go: m.go }; }
  if (h) return h;
  const x = bestSite(g); if (x) return { txt: `Explore ${DEP[x.d].name.toLowerCase()}: ${sgn(R.perLevel(g, x), 1)}/mês`, icon: 'res', go: { panel: 'res' } };
  if (s.pi >= 30) return { txt: 'Influência quase cheia: envie missões', icon: 'dip', go: { panel: 'dip' } };
  const P = progress(g, p), w = ([['econômica', P.eco.pct, 'economica'], ['diplomática', P.dip.pct, 'diplomatica'], ['militar', P.mil.up, 'militar']] as const).slice().sort((a, b) => +(b[2] === g.s.goal) - +(a[2] === g.s.goal) || b[1] - a[1])[0];
  return { txt: `Vitória ${w[0]}: ${nf(w[1] * 100)}%`, icon: 'win', go: { panel: 'win' } };
}

// ---------- primeira renda ----------
/** Primeira renda possível: comércio e, se ninguém aceitar, uma jazida. */
export function firstIncome(g: Game): { kind: 'trade'; c: CountryId; v: number } | { kind: 'site'; n: string; v: number } | null {
  const t = bestTrade(g); if (t) return { kind: 'trade', c: t, v: tradeValue(g, g.s.player, t) };
  const x = bestSite(g); return x ? { kind: 'site', n: DEP[x.d].name.toLowerCase(), v: R.perLevel(g, x) } : null;
}
/** Cresce quando o jogador cria uma fonte de renda. */
export const incomes = (g: Game) => { const p = g.s.player; let n = g.d.trade[p].length + g.s.projects.filter((x) => x.c === p).length; for (const k in g.s.invest) if (k.startsWith(p + '>')) n += g.s.invest[k]; return n; };
/** A dica do alto da tela durante o tutorial: a primeira renda. */
export const teachHint = (g: Game): Hint | null => { const f = firstIncome(g); return !f ? null : f.kind === 'trade' ? { txt: `Feche comércio: ${name(f.c)}, ${sgn(f.v, 1)}/mês`, icon: 'dip', go: { country: f.c, act: 'trade' } } : { txt: `Explore ${f.n}: ${sgn(f.v, 1)}/mês`, icon: 'res', go: { panel: 'res' } }; };

// ---------- tutorial: em que passo o jogador está ----------
/** Passos da abertura, na ordem. `g.s.teach` guarda o número do passo (a partir de 1). */
export const STEPS = ['pais', 'numeros', 'dica', 'acordo', 'mes', 'resumo', 'fechar', 'paineis', 'caminho'] as const;
export type Step = (typeof STEPS)[number];
export const stepAt = (n: number): Step => STEPS[n - 1];
export function startTeach(g: Game) { g.s.teach = 1; }
/** Passar o mês cumpre o passo do mês, mesmo para quem se adiantou. */
export function teachMonth(g: Game) { if (g.s.teach && g.s.teach <= 5) g.s.teach = 6; }
/** O passo certo para o que está na tela. Fechou a ficha no meio? Volta à dica. O que pedir já foi feito? Segue. */
export function settle(g: Game, v: { panel: string | null; recap: boolean }): number {
  let n = g.s.teach!;
  if (n === 4 && !v.panel) n = 3;
  if (n === 3 && v.panel) n = 4;
  if (n === 3 && !firstIncome(g)) n = 5; // ninguém aceita nada hoje: não trava
  if (n === 6) { if (v.panel === 'report') n = 7; else if (!v.panel && !v.recap) n = 8; }
  if (n === 7 && !v.panel) n = 8;
  return n;
}
