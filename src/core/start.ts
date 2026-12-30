// Arsenal inicial: VALOR DE JOGO derivado de PIB, população e ajuste curado; não representa forças reais.
import { B, EQ } from './balance';
import type { Arsenal, CountryDef } from './types';
export const ARSENAL_MIX = (coast: boolean): Arsenal => (coast ? { arm: 0.36, air: 0.22, bat: 0.24, nav: 0.18 } : { arm: 0.46, air: 0.22, bat: 0.32, nav: 0 });
export function startLots(d: CountryDef): Arsenal {
  const f = (4 + 6 * d.gdp[0] ** 0.45 * d.pop[0] ** 0.15) * B.ARS_K * d.mil;
  return { arm: f / EQ.arm.cost, air: f / EQ.air.cost, bat: f / EQ.bat.cost, nav: f / EQ.nav.cost };
}
