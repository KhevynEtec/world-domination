// Acompanha a exploração "esperar e comprar o mundo". Uso: npx vite-node tools/farm.ts VAT 480
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { bots } from './bots';
import { power } from '../src/military/power';
import { ledger } from '../src/economy/economy';
import { EQ } from '../src/core/balance';
import { EQS } from '../src/core/types';
(globalThis as { FARM_START?: number }).FARM_START = +(process.argv[4] ?? 360);
const [c = 'VAT', m = '480'] = process.argv.slice(2), g = newGame(c, 7919); g.s.endless = true;
while (g.s.month < +m && !g.s.result && g.s.c[c].alive) { bots.farm(g); advance(g); if (g.s.month % 30 === 0) { const x = g.s.c[c], L = ledger(g, c), top = Math.max(...g.d.alive.map((o) => power(g, o))); console.log(c, 'm' + g.s.month, 'caixa', Math.round(x.treasury), 'receita', L.revenue.toFixed(1), 'saldo', L.net.toFixed(1), 'invest', L.returns.toFixed(1), 'E', g.d.e[c].toFixed(1), 'exército', Math.round(EQS.reduce((a, q) => a + x.army[q] * EQ[q].cost, 0)), 'força', Math.round(power(g, c)), 'maior', Math.round(top), 'estab', Math.round(x.stab), 'terr', g.d.own[c].length); } }
console.log(c, 'fim', g.s.month, JSON.stringify(g.s.result), 'vivo', g.s.c[c].alive, 'terr', g.d.own[c].length);
