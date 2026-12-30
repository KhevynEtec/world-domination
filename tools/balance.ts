// Partidas automáticas para balanceamento. Uso: npm run balance -- [sementes] [meses]
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { bots, type Bot } from './bots';
import { C, name } from '../src/core/world';
const [seeds = '1', months = '240', only = ''] = process.argv.slice(2);
const cases: [string, Bot][] = [['BRA', 'none'], ['BRA', 'eco'], ['BRA', 'dip'], ['BRA', 'mil'], ['USA', 'eco'], ['USA', 'dip'], ['USA', 'mil'], ['LUX', 'eco'], ['LUX', 'dip'], ['BOL', 'eco'], ['NGA', 'mil'], ['JPN', 'eco'], ['VAT', 'farm'], ['LUX', 'farm'], ['BRA', 'farm']];
if (only) for (const o of only.split(',')) if (/^[A-Z]{3}[a-z]+$/.test(o) && !cases.some(([c, b]) => c + b === o)) cases.push([o.slice(0, 3), o.slice(3) as Bot]);
for (const [c, b] of cases) {
  if (only && !only.split(',').some((o) => o === b || o === c || o === c + b)) continue;
  for (let sd = 1; sd <= +seeds; sd++) {
    const t0 = performance.now(), g = newGame(c, sd * 7919, (process.env.DIFF as 'facil') || 'normal'); let worst = 0, wars = 0, annex = 0, seen = 0;
    while (g.s.month < +months && !g.s.result) {
      bots[b](g); const t = performance.now(); advance(g); worst = Math.max(worst, performance.now() - t);
      for (const e of g.s.events) if (e.m === g.s.month) { if (e.txt.startsWith('Guerra ')) wars++; if (e.txt.startsWith('Anexação')) annex++; }
      seen++;
    }
    const p = g.s.c[c];
    console.log(`${C[c].name}/${b}#${sd}`.padEnd(20), g.s.result ? `${g.s.result.win ? 'VITÓRIA' : 'derrota p/ ' + name(g.s.result.who)} ${g.s.result.path} m${g.s.month}` : `sem fim m${g.s.month}`,
      `| E ${Math.round(p.e0)}→${Math.round(g.d.e[c])} caixa ${Math.round(p.treasury)} estab ${Math.round(p.stab)} mand ${p.mandate.toFixed(0)} vassalo=${p.patron ?? '-'} terr ${g.d.own[c].length} | mundo: guerras ${wars} anexações ${annex} vivos ${g.d.alive.length} insolv ${g.d.alive.filter((x) => g.s.c[x].insolv).length} top ${g.d.rank.slice(0, 3).map((x) => x + (100 * g.d.e[x] / g.d.total).toFixed(1)).join(' ')} | ${((performance.now() - t0) / seen).toFixed(1)}ms/t máx ${worst.toFixed(0)} save ${(JSON.stringify(g.s).length / 1e3).toFixed(0)}k`);
  }
}
