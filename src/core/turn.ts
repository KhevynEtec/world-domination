// O mês, na ordem do brief. As decisões da IA (passo 7) valem no mês seguinte.
import { logMoves } from './dominion';
import { aiStep, hush } from '../ai/ai';
import { B } from './balance';
import { economyStep } from '../economy/economy';
import { resourceStep } from '../economy/resources';
import { joinWar, warStep } from '../military/war';
import { answerSide, ultStep } from '../military/ultimatum';
import { influenceStep, relationStep, stabilityStep } from '../politics/politics';
import { answerBid, answerDemand, pressureStep } from '../ai/pressure';
import { DILEMMAS } from '../ai/dilemmas';
import { type Game, event, refresh } from './game';
import { race, victoryStep } from './victory';
import { de } from './text';
import { nationStep } from '../politics/nations';
import { doctrineStep } from '../politics/doctrines';
import { spyStep } from '../politics/spies';
import { councilStep } from '../politics/council';
import { focusStep } from '../politics/focus';
import { worldStep } from '../politics/world';
import { missionStep } from '../politics/missions';
import { internalStep } from '../politics/internal';
import { answerAsk } from '../politics/demands';
import { tidyRebels } from '../politics/rebels';

const WAY = { economica: 'econômica', diplomatica: 'diplomática', militar: 'militar' };
/** Avisa uma vez quando um rival passa de metade e de 80% do caminho. */
function raceNews(g: Game) {
  const r = race(g)[0]; if (!r || g.s.result || g.s.month < 24) return;
  const lvl = r.v >= 0.8 ? 80 : r.v >= 0.5 ? 50 : 0, txt = `Corrida mundial: avanço ${de(r.c)}, mais de ${lvl}% da vitória ${WAY[r.path]}`;
  if (lvl && !g.s.events.some((e) => e.txt === txt)) event(g, 'sistema', [r.c, g.s.player], txt, lvl);
}
/** O mês inteiro, de uma vez. */
export function advance(g: Game): Game { for (const _ of monthParts(g)); return g; }
/** O mesmo mês em fatias curtas. Entre elas o estado está no meio do caminho: ninguém lê nem altera a partida até a última. */
export function* monthParts(g: Game): Generator<void, void> {
  const s = g.s;
  if (s.result && !s.endless) return;
  s.month++;
  refresh(g);
  resourceStep(g);
  yield; economyStep(g);      // 1 receitas e despesas · 2 produção · 3 comércio
  refresh(g);
  yield; relationStep(g);     // 4 relações
  influenceStep(g);
  yield; warStep(g);          // 5 conflitos
  stabilityStep(g);    // 6 estabilidade
  yield; internalStep(g);
  worldStep(g);        // crises mundiais, golpes e trocas de governo
  yield* aiStep(g);           // 7 inteligência artificial
  yield; nationStep(g);
  doctrineStep(g);
  spyStep(g);          // espiões voltam com o resultado; a IA manda os dela
  pressureStep(g);     // o mundo reage a quem fica parado
  yield; refresh(g); ultStep(g); // ultimatos: lados, respostas e guerras que saem deles
  refresh(g); councilStep(g); // conselho mundial: pautas, votos e ordens
  refresh(g);
  yield; victoryStep(g);
  raceNews(g);
  focusStep(g);
  missionStep(g);
  for (const o of s.offers) if (o.t === 'dilemma' && o.until < s.month) { const p = s.c[s.player]; p.stab = Math.max(0, p.stab - 4); p.pi = Math.max(0, p.pi - 2); event(g, 'politica', [s.player], `${DILEMMAS[o.d!].title}: governo não respondeu`, 30); } // omissão também custa
  for (const o of s.offers) if (o.t === 'ask' && o.until < s.month) answerAsk(g, o, false, true);
  for (const o of s.offers) if (o.t === 'demand' && o.until < s.month) answerDemand(g, o, false);
  for (const o of s.offers) if (o.t === 'side' && o.until < s.month) answerSide(g, o, null);
  for (const o of s.offers) if (o.t === 'bid' && o.until < s.month) answerBid(g, o, false);
  for (const o of s.offers) if (o.t === 'call' && o.until < s.month) joinWar(g, s.player, o.war!, false); // calar é recusar
  for (const o of s.offers) if (o.until < s.month) hush(g, o, B.QUIET_LATE);
  s.offers = s.offers.filter((o) => o.until >= s.month && s.c[o.from].alive && (!o.on || s.c[o.on].alive) && (o.war === undefined || s.wars.some((w) => w.id === o.war)) && (o.ult === undefined || !!s.ults?.some((u) => u.id === o.ult)));
  tidyRebels(g);
  const p = s.c[s.player];
  logMoves(s);
  s.hist.push([Math.round(g.d.e[s.player]), Math.round(p.stab), Math.round(p.treasury)]);
  if (s.events.length > 2500) { // o que é do jogador fica para o livro da partida: sai primeiro o que é só do mundo
    let n = s.events.length - 2500; s.events = s.events.filter((e) => n <= 0 || (e.w >= 10 && e.ids.includes(s.player)) || !n--); if (s.events.length > 2500) s.events.splice(0, s.events.length - 2500);
  }
}
