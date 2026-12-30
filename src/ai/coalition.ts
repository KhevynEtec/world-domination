// Coalizão contra quem assusta o mundo. A IA decide e a tela avisa com as mesmas funções: o aviso nunca promete outra regra.
import { B, PROFILE } from '../core/balance';
import { type Game, rel, treaty, warsOf } from '../core/game';
import type { CountryId } from '../core/types';
import { best } from '../core/victory';
import { canDeclare, forecast } from '../military/war';
import { power } from '../military/power';

const free = (g: Game, y: CountryId, o: CountryId) => !(['nap', 'ally', 'truce'] as const).some((t) => treaty(g, t, y, o));
/** Em condições de liderar um ataque. */
export const fit = (g: Game, c: CountryId) => { const x = g.s.c[c]; return !warsOf(g, c).length && x.exh <= 25 && x.stab >= 45 && !x.insolv && !x.patron; };
/** Até que mês uma guerra recente adia a próxima coalizão; 0 se não adia. */
export const pauseUntil = (g: Game, o: CountryId) => g.s.treaties.reduce((m, t) => (t.t === 'truce' && (t.a === o || t.b === o) && t.start > g.s.month - B.COALITION_GAP && t.end! - t.start > 6 ? Math.max(m, Math.min(t.start + B.COALITION_GAP, t.end!)) : m), 0);
/** Quem acompanharia c contra o, e se juntos teriam força. */
export function plan(g: Game, c: CountryId, o: CountryId): { pals: CountryId[]; strong: boolean } {
  const s = g.s, pals = g.d.rank.slice(0, 20).filter((y) => y !== c && y !== o && y !== s.player && !s.c[y].patron && s.c[y].stab >= 45 && !warsOf(g, y).length && rel(g, y, o) < -10 && rel(g, y, c) > -20 && free(g, y, o)).sort((a, b) => power(g, b) - power(g, a)).slice(0, 2);
  const f = forecast(g, c, o), ratio = (f.fa + pals.reduce((a, y) => a + power(g, y) * 0.35 * 0.6, 0)) / (f.fd + 0.5);
  return { pals, strong: ratio >= Math.min(1.8, PROFILE[s.c[c].profile].minR) };
}

export interface Risk {
  level: 'low' | 'mid' | 'high'; threat: number; limit: number; near: boolean; // near: o limite caiu porque a vitória está perto
  from: number; heads: CountryId[]; pals: CountryId[]; wary: CountryId[]; // from: mês em que o ataque passa a ser possível
}
/** Limite de ameaça que provoca coalizão: menor para quem está quase vencendo. */
export const limitOf = (g: Game, p: CountryId) => (g.s.month > 24 && best(g, p) >= 0.9 ? 20 : B.COALITION);
export function risk(g: Game, p: CountryId): Risk {
  const s = g.s, threat = s.c[p].threat, limit = limitOf(g, p), from = Math.max(s.month + 1, pauseUntil(g, p)), then = threat - B.THREAT_DECAY * (from - s.month - 1), top = g.d.rank.slice(0, 20).filter((c) => c !== p && s.c[c].alive);
  const heads: CountryId[] = [], pals = new Set<CountryId>();
  if (then >= limit) for (const c of top) if (fit(g, c) && rel(g, c, p) <= -30 && !canDeclare(g, c, p)) { const x = plan(g, c, p); if (x.strong) { heads.push(c); x.pals.forEach((y) => pals.add(y)); } }
  const wary = top.filter((c) => rel(g, c, p) < -10 && !s.c[c].patron && free(g, c, p)).sort((a, b) => rel(g, a, p) - rel(g, b, p));
  return { level: then >= limit ? 'high' : threat >= 40 || threat >= limit ? 'mid' : 'low', threat, limit, near: limit < B.COALITION, from, heads, pals: [...pals].filter((y) => !heads.includes(y)), wary: wary.slice(0, 5) };
}
export const calmIn = (r: Risk) => Math.max(1, Math.ceil((r.threat - r.limit) / B.THREAT_DECAY + 0.01));
