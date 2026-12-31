// Política interna: rebeliões, grupos, dilemas do jogador e avisos.
import { DILEMMAS } from '../ai/dilemmas';
import { ledger } from '../economy/economy';
import { type Game, event } from '../core/game';
import { rand, clamp } from '../core/rng';
import { GOV_MONTHS, fits, follow } from './world';
import { groupStep } from './demands';
import { please } from './groups';
import { rebelStep } from './rebels';

export function internalStep(g: Game) {
  const s = g.s;
  rebelStep(g); groupStep(g);
  const p = s.c[s.player]; if (!p.alive) return;
  if (p.stab < 20 && s.month % 3 === 0) event(g, 'politica', [s.player], 'Crise interna: receita em queda e risco de revoltas', 80);
  else if (p.stab < 40 && s.month % 6 === 0) event(g, 'politica', [s.player], 'Instabilidade: receita reduzida e ofensivas bloqueadas', 60);
  if (s.month >= 3 && !s.offers.some((o) => o.t === 'dilemma') && rand(s) < 0.11) {
    const rev = ledger(g, s.player).revenue, hot = ['unstable', 'leader', 'war', 'debt'];
    const recent = new Set(s.events.filter((e) => e.k === 'politica' && e.ids[0] === s.player && e.m > s.month - 80).map((e) => e.txt.split(':')[0]));
    const ok = DILEMMAS.map((d, i) => [d, i] as const).filter(([d]) => !recent.has(d.title) && fits(g, d.when, rev));
    if (!ok.length) return;
    const now = ok.filter(([d]) => hot.includes(d.when ?? '')), pool = now.length && rand(s) < 0.6 ? now : ok, [, i] = pool[Math.floor(rand(s) * pool.length)]; // o que combina com o momento vem primeiro
    s.offers.push({ id: s.nextId++, t: 'dilemma', from: s.player, until: s.month + 2, d: i });
  }
}
export function answerDilemma(g: Game, d: number, opt: number) {
  const s = g.s, p = s.c[s.player], o = DILEMMAS[d].opts[opt], e = o.eff, L = ledger(g, s.player);
  p.treasury += (e.cr ?? 0) * L.revenue * 0.8; p.stab = clamp(p.stab + (e.stab ?? 0), 0, 100); p.pi = clamp(p.pi + (e.pi ?? 0), 0, 40);
  p.exh = clamp(p.exh + (e.exh ?? 0), 0, 100); p.trust = clamp(p.trust + (e.trust ?? 0), 0, 100); p.threat = clamp(p.threat + (e.threat ?? 0), 0, 100);
  p.ind += (e.ind ?? 0) * 0.05 * g.d.e[s.player];
  if (e.gdp) for (const t of g.d.own[s.player]) s.t[t].gdp *= 1 + e.gdp / 100;
  for (const k of ['mil', 'emp', 'povo'] as const) if (e[k]) please(g, k, e[k]!);
  if (e.gov) s.gov = { k: e.gov, until: s.month + GOV_MONTHS };
  if (o.next) follow(g, o.next, o.wait ?? 6);
  event(g, 'politica', [s.player], `${DILEMMAS[d].title}: ${o.label.toLowerCase()}`, 20);
}
