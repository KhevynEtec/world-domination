import { newGame } from '../src/core/newgame'; import { advance } from '../src/core/turn'; import { bad, check, player, mul } from './inv';
const [from, to, mode] = [+process.argv[2], +process.argv[3], process.argv[4]]; const P = ['BRA', 'VAT', 'USA', 'IND', 'PRT', 'NGA', 'UKR', 'TUV', 'CHN', 'EGY', 'DEU', 'ISR'];
const t00 = Date.now(); let runs = 0;
for (let sd = from; sd < to && Date.now() - t00 < 48000; sd++) { const id = P[sd % P.length], g = newGame(id, sd * 7919), r = mul(sd); g.s.endless = true; const t0 = Date.now(); let m = 0;
  try { for (; m < 200; m++) { if (mode !== 'n') { if (mode === 'b') { const x = g.s.c[id]; x.stab = Math.max(x.stab, 60); x.exh = Math.min(x.exh, 30); if (m % 24 === 0) for (const q of ['arm','air','nav'] as const) x.army[q] = x.army[q] * 1.5 + 60; } player(g, r, 0.4); check(g, `${id}/${sd} pós-jogador`); } advance(g); check(g, `${id}/${sd} mês`); } } catch (e) { console.log('EXCEÇÃO', id, sd, m, (e as Error).stack?.split('\n').slice(0, 5).join('\n')); }
  runs++; console.log(id, sd, 'meses', m, 'vivos', g.d.alive.length, 'guerras', g.s.wars.length, 'own', g.d.own[id].length, 'resultado', JSON.stringify(g.s.result), Date.now() - t0, 'ms'); }
for (const [k, v] of bad) console.log(String(v.n).padStart(6), k, '|', v.ex.slice(0, 260)); console.log('partidas', runs);
