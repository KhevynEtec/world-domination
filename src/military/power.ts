import { EQ } from '../core/balance';
import type { Game } from '../core/game';
import { type CountryId, EQS } from '../core/types';
const ready = (g: Game, c: CountryId) => [0.8, 1, 1.15][g.s.c[c].budget.mil] * (0.85 + (0.15 * g.s.c[c].stab) / 60);
/** Baterias do defensor reduzem o valor da aviação atacante. */
export const airShield = (g: Game, a: CountryId, d: CountryId) => {
  const air = g.s.c[a].army.air * EQ.air.cost, bat = g.s.c[d].army.bat * EQ.bat.cost;
  return air <= 0 ? 1 : Math.max(0.4, 1 - (0.6 * bat) / air);
};
export function attackPower(g: Game, c: CountryId, foe?: CountryId, sea = false) {
  const x = g.s.c[c].army, arm = x.arm * EQ.arm.atk;
  const sum = arm + x.air * EQ.air.atk * (foe ? airShield(g, c, foe) : 0.75) + (sea ? x.nav * EQ.nav.atk : 0);
  return Math.min(sum, arm * 3) * ready(g, c); // sem blindados a ofensiva não anda
}
export function defensePower(g: Game, c: CountryId) {
  const x = g.s.c[c].army;
  return EQS.reduce((s, q) => s + x[q] * EQ[q].def, 0) * ready(g, c);
}
export const power = (g: Game, c: CountryId) => (attackPower(g, c) + defensePower(g, c)) / 2;
