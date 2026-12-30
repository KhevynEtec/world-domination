// Coalizão contra quem assusta o mundo. A IA decide e a tela avisa com as mesmas funções: o aviso nunca promete outra regra.
import { B, DIFF, PROFILE } from '../core/balance';
import { type Game, event, rel, treaty, warsOf } from '../core/game';
import { o as art } from '../core/text';
import type { CountryId } from '../core/types';
import { best } from '../core/victory';
import { canDeclare, forecast } from '../military/war';
import { power } from '../military/power';

const free = (g: Game, y: CountryId, o: CountryId) => !(['nap', 'ally', 'truce'] as const).some((t) => treaty(g, t, y, o));
/** Em condições de liderar um ataque. */
export const fit = (g: Game, c: CountryId) => { const x = g.s.c[c]; return !warsOf(g, c).length && x.exh <= 25 && x.stab >= 45 && !x.insolv && !x.patron; };
/** Já está se defendendo: ninguém mais entra. Quem só ataca não ganha essa proteção. */
export const attacked = (g: Game, o: CountryId) => g.s.wars.some((w) => w.def === o || w.defAllies.includes(o));
/** Primeiro mês em que um ataque é possível: o mundo avisa antes, e quem acabou de ser atacado tem fôlego. */
export const opens = (g: Game, o: CountryId) => { const x = g.s.c[o], m = g.s.month; return Math.max((x.alarm ?? m) + B.COALITION_NOTICE, x.hitAt === undefined ? 0 : x.hitAt + B.COALITION_GAP); };
/** Quanto mais assusta, menos inimizade é preciso e mais países se juntam. */
export const relMax = (g: Game, o: CountryId) => Math.min(-10, B.COALITION_REL + Math.max(0, g.s.c[o].threat - B.COALITION) * 0.5);
const seats = (g: Game, o: CountryId) => 2 + Math.min(4, Math.floor(Math.max(0, g.s.c[o].threat - B.COALITION) / B.COALITION_ALLY));
/** Quem acompanharia c contra o, e se juntos teriam força. */
export function plan(g: Game, c: CountryId, o: CountryId): { pals: CountryId[]; strong: boolean } {
  const s = g.s, pals = g.d.rank.slice(0, 20).filter((y) => y !== c && y !== o && y !== s.player && !s.c[y].patron && s.c[y].stab >= 45 && !warsOf(g, y).length && rel(g, y, o) < -10 && rel(g, y, c) > -20 && free(g, y, o)).sort((a, b) => power(g, b) - power(g, a)).slice(0, seats(g, o));
  const f = forecast(g, c, o), ratio = (f.fa + pals.reduce((a, y) => a + power(g, y) * 0.35 * 0.6, 0)) / (f.fd + 0.5);
  return { pals, strong: ratio >= Math.min(1.8, PROFILE[s.c[c].profile].minR) };
}
/** Marca quem passou do limite e avisa o jogador; some quando a ameaça cai com folga. */
export function alarms(g: Game, hunted: (o: CountryId) => boolean) {
  for (const o of g.d.alive) {
    const x = g.s.c[o];
    if (hunted(o)) { if (x.alarm === undefined) { x.alarm = g.s.month; if (o === g.s.player) event(g, 'politica', [o], `Potências discutem uma coalizão contra ${art(o)}`, 80); } }
    else if (x.alarm !== undefined && x.threat < baseLimit(g, o) - 5) delete x.alarm;
  }
}

export interface Risk {
  level: 'low' | 'mid' | 'high'; threat: number; limit: number; near: boolean; // near: o limite caiu porque a vitória está perto
  from: number; heads: CountryId[]; pals: CountryId[]; wary: CountryId[]; // from: mês em que o ataque passa a ser possível
}
/** Limite de ameaça que provoca coalizão: menor para quem está quase vencendo, e muda com a dificuldade só para o jogador. */
export const baseLimit = (g: Game, p: CountryId) => B.COALITION + (p === g.s.player ? DIFF[g.s.diff ?? 'normal'].fear : 0);
export const limitOf = (g: Game, p: CountryId) => (g.s.month > 24 && best(g, p) >= 0.9 ? B.COALITION_NEAR : baseLimit(g, p));
export function risk(g: Game, p: CountryId): Risk {
  const s = g.s, threat = s.c[p].threat, limit = limitOf(g, p), from = Math.max(s.month + 1, opens(g, p)), then = threat - B.THREAT_DECAY * (from - s.month - 1), top = g.d.rank.slice(0, 20).filter((c) => c !== p && s.c[c].alive);
  const heads: CountryId[] = [], pals = new Set<CountryId>();
  if (then >= limit) for (const c of top) if (fit(g, c) && rel(g, c, p) <= relMax(g, p) && !canDeclare(g, c, p)) { const x = plan(g, c, p); if (x.strong) { heads.push(c); x.pals.forEach((y) => pals.add(y)); } }
  const wary = top.filter((c) => rel(g, c, p) < -10 && !s.c[c].patron && free(g, c, p)).sort((a, b) => rel(g, a, p) - rel(g, b, p));
  return { level: then >= limit ? 'high' : threat >= 40 || threat >= limit ? 'mid' : 'low', threat, limit, near: limit < baseLimit(g, p), from, heads, pals: [...pals].filter((y) => !heads.includes(y)), wary: wary.slice(0, 5) };
}
export const calmIn = (r: Risk) => Math.max(1, Math.ceil((r.threat - r.limit) / B.THREAT_DECAY + 0.01));
