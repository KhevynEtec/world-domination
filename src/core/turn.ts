// O mês, na ordem do brief. As decisões da IA (passo 7) valem no mês seguinte.
import { aiStep } from '../ai/ai';
import { economyStep } from '../economy/economy';
import { resourceStep } from '../economy/resources';
import { joinWar, warStep } from '../military/war';
import { influenceStep, relationStep, stabilityStep } from '../politics/politics';
import { DILEMMAS } from '../ai/dilemmas';
import { type Game, event, refresh } from './game';
import { victoryStep } from './victory';
import { internalStep } from '../politics/internal';

export function advance(g: Game): Game {
  const s = g.s;
  if (s.result && !s.endless) return g;
  s.month++;
  refresh(g);
  resourceStep(g);
  economyStep(g);      // 1 receitas e despesas · 2 produção · 3 comércio
  refresh(g);
  relationStep(g);     // 4 relações
  influenceStep(g);
  warStep(g);          // 5 conflitos
  stabilityStep(g);    // 6 estabilidade
  internalStep(g);
  aiStep(g);           // 7 inteligência artificial
  refresh(g);
  victoryStep(g);
  for (const o of s.offers) if (o.t === 'dilemma' && o.until < s.month) { const p = s.c[s.player]; p.stab = Math.max(0, p.stab - 4); p.pi = Math.max(0, p.pi - 2); event(g, 'politica', [s.player], `${DILEMMAS[o.d!].title}: governo não respondeu`, 30); } // omissão também custa
  for (const o of s.offers) if (o.t === 'call' && o.until < s.month) joinWar(g, s.player, o.war!, false); // calar é recusar
  s.offers = s.offers.filter((o) => o.until >= s.month && s.c[o.from].alive && (o.war === undefined || s.wars.some((w) => w.id === o.war)));
  const p = s.c[s.player];
  s.hist.push([Math.round(g.d.e[s.player]), Math.round(p.stab), Math.round(p.treasury)]);
  if (s.events.length > 2500) s.events.splice(0, s.events.length - 2500);
  return g;
}
