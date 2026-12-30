// Política interna: revoltas em territórios ocupados, dilemas do jogador e avisos.
import { ao, de } from '../core/text';
import { DILEMMAS } from '../ai/dilemmas';
import { ledger } from '../economy/economy';
import { type Game, event, refresh } from '../core/game';
import { rand, clamp } from '../core/rng';
import { PROV, moveProvince } from '../core/provinces';
import { C } from '../core/world';
import { GOV_MONTHS, fits, follow } from './world';
import { captives, revive } from '../military/war';

export function internalStep(g: Game) {
  const s = g.s;
  for (const c of [...g.d.alive]) {
    const x = s.c[c];
    if (g.d.own[c].length <= C[c].terr && !captives(g, c).length) continue;
    const risky = (t: string) => { const guard = (x.army.arm + x.army.bat) * 10 / (1 + g.d.et[t]); return clamp((45 - x.stab) / 45, 0, 1) * 0.12 + (guard < 0.6 ? 0.03 : 0); }; // guarnição relativa ao tamanho do ocupado
    for (const t of g.d.own[c].filter((q) => PROV[q])) { // província cedida volta para casa, se a casa ainda existe
      const h = PROV[t].of, r = s.t[t].integ >= 60 || !s.c[h].alive ? 0 : risky(t); if (!(r > 0 && rand(s) < r)) continue;
      moveProvince(s, t, h); refresh(g); x.stab = Math.max(0, x.stab - 2); event(g, 'politica', [h, c], `Revolta em ${PROV[t].name}: a província volta ${ao(h)}`, 60);
    }
    for (const t of captives(g, c)) {
      const it = s.t[t].integ; if (it >= 60) continue;
      const risk = risky(t);
      if (risk > 0 && rand(s) < risk) {
        revive(g, t, c); refresh(g); x.stab = Math.max(0, x.stab - 4);
        event(g, 'politica', [t, c], `Revolta: independência ${de(t)} em relação ${ao(c)}`, 60);
      }
    }
  }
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
  if (e.gov) s.gov = { k: e.gov, until: s.month + GOV_MONTHS };
  if (o.next) follow(g, o.next, o.wait ?? 6);
  event(g, 'politica', [s.player], `${DILEMMAS[d].title}: ${o.label.toLowerCase()}`, 20);
}
