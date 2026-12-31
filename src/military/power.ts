import { B, EQ } from '../core/balance';
import { startLots } from '../core/start';
import { COUNTRIES } from '../core/world';
import type { Game } from '../core/game';
import { assault, has } from '../politics/doctrines';
import { morale } from '../politics/groups';
import { type CountryId, EQS } from '../core/types';
/** Arsenal em Cr que cada país sustentava no início: base de pessoal e estrutura. */
const BASE: Record<CountryId, number> = Object.fromEntries(COUNTRIES.map((d) => [d.id, startLots(d).arm * EQ.arm.cost]));
export function armyCap(g: Game, c: CountryId) {
  let v = 0;
  for (const t of g.d.own[c]) if (BASE[t]) v += t === c ? BASE[t] * Math.max(1, g.d.et[t] / g.s.c[c].e0) : BASE[t] * B.ARMY_CONQ * (g.s.t[t].integ / 100);
  return Math.max(20, v * B.ARMY_CAP);
}
export const armyValue = (g: Game, c: CountryId, queued = false) => EQS.reduce((s, q) => s + g.s.c[c].army[q] * EQ[q].cost, 0) + (queued ? g.s.c[c].queue.reduce((s, d) => s + d.n * EQ[d.eq].cost, 0) : 0);
/** Acima da capacidade, o equipamento extra fica quase todo sem tripulação. */
export const crewed = (g: Game, c: CountryId) => Math.min(1, (armyCap(g, c) / Math.max(1, armyValue(g, c))) ** B.ARMY_OVER);
const ready = (g: Game, c: CountryId) => crewed(g, c) * [0.8, 1, 1.15][g.s.c[c].budget.mil] * (0.85 + (0.15 * g.s.c[c].stab) / 60) * morale(g, c);
/** Baterias do defensor reduzem o valor da aviação atacante. */
export const airShield = (g: Game, a: CountryId, d: CountryId) => {
  const air = g.s.c[a].army.air * EQ.air.cost, bat = g.s.c[d].army.bat * EQ.bat.cost;
  return air <= 0 ? 1 : Math.max(0.4, 1 - (0.6 * bat) / air);
};
export function attackPower(g: Game, c: CountryId, foe?: CountryId, sea = false) {
  const x = g.s.c[c].army, arm = x.arm * EQ.arm.atk;
  const sum = arm + x.air * EQ.air.atk * (foe ? airShield(g, c, foe) : 0.75) + (sea ? x.nav * EQ.nav.atk : 0);
  return Math.min(sum, arm * 3) * ready(g, c) * assault(g, c, sea); // sem blindados a ofensiva não anda
}
export function defensePower(g: Game, c: CountryId) {
  const x = g.s.c[c].army;
  return EQS.reduce((s, q) => s + x[q] * EQ[q].def, 0) * ready(g, c) * (has(g, c, 'fortaleza') ? 1.2 : 1);
}
export const power = (g: Game, c: CountryId) => (attackPower(g, c) + defensePower(g, c)) / 2;
