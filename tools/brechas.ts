/** Robô que tenta trapacear. Uso: npx vite-node tools/brechas.ts <de> <até> [meses]
 *  1) laço: sequência de 1 ou 2 ações que se repete no mesmo mês, melhora algo e não piora nada;
 *  2) prêmio instantâneo: foco escolhido e cumprido no mesmo mês, só ligando e desligando o que já se tinha;
 *  3) contradição: jogo aleatório com todas as ações; depois de cada mês, nada pode coexistir com o que o nega. */
import { newGame } from '../src/core/newgame'; import { advance } from '../src/core/turn'; import { derive, treaty, type Game, alliesOf, clientsOf, warsOf, rel, atWar, sideOf, motive } from '../src/core/game'; import type { GameState } from '../src/core/types';
import { invest } from '../src/economy/economy'; import * as D from '../src/politics/politics'; import * as W from '../src/military/war'; import * as U from '../src/military/ultimatum'; import * as K from '../src/politics/council'; import * as N from '../src/military/generals';
import { FOCI, done, setFocus, dropFocus } from '../src/politics/focus'; import { SPIES, sendSpy } from '../src/politics/spies'; import { answerAsk, court } from '../src/politics/demands'; import { calm, rebelsOf } from '../src/politics/rebels'; import { DOCTRINES, adopt } from '../src/politics/doctrines'; import { prospect } from '../src/economy/resources';
import { bad, check, player, mul } from './inv';
type Act = [string, (g: Game) => unknown];
const pick = <T>(l: T[], r: () => number) => l[Math.floor(r() * l.length)];
function targets(g: Game, r: () => number) { const p = g.s.player, near = [...g.d.adj[p].keys()], pool = [...near.slice(0, 4), ...g.d.rank.slice(0, 3), ...alliesOf(g, p), ...clientsOf(g, p), ...(g.s.spies ?? []).filter((x) => x.a === p).map((x) => x.b), pick(g.d.alive, r), pick(g.d.alive, r)]; return [...new Set(pool)].filter((x) => x !== p); }
function acts(g: Game, r: () => number): Act[] {
  const p = g.s.player, l: Act[] = [];
  for (const b of targets(g, r)) {
    for (const t of ['trade', 'nap', 'ally'] as const) l.push([`propor ${t} ${b}`, (g) => D.propose(g, t, p, b)], [`romper ${t} ${b}`, (g) => D.breakTreaty(g, t, p, b)]);
    l.push([`influir ${b}`, (g) => D.influence(g, p, b)], [`investir ${b}`, (g) => invest(g, p, b)], [`ajudar ${b}`, (g) => D.gift(g, p, b)], [`sancionar ${b}`, (g) => D.sanction(g, p, b)], [`tirar sanção ${b}`, (g) => D.liftSanction(g, p, b)], [`integrar ${b}`, (g) => D.integrate(g, p, b)], [`pedir voto ${b}`, (g) => K.askVote(g, b)]);
    for (const k of SPIES) l.push([`espião ${k} ${b}`, (g) => sendSpy(g, p, b, k)]); for (const k of ['money', 'vassal', 'free'] as const) l.push([`ultimato ${k} ${b}`, (g) => U.canWant(g, p, b, k) ?? U.giveUlt(g, p, b, k)]);
  }
  for (const f of FOCI) l.push([`foco ${f.id}`, (g) => setFocus(g, f)]); l.push(['largar foco', dropFocus], ['procurar jazidas', (g) => prospect(g, p)]);
  for (const v of [1, -1, 0] as const) l.push([`votar ${v}`, (g) => K.setVote(g, v)]); for (const k of ['sancao', 'paz', 'livre', 'armas', 'fundo', 'apoio'] as const) { const m = pick(K.items(g, k), r); if (m) l.push([`pauta ${k} ${m.a ?? ''}`, (g) => K.move(g, p, m)]); }
  if (K.myOrders(g).length) l.push(['obedecer', (g) => (K.myOrders(g)[0] ? K.obey(g, K.myOrders(g)[0]) : 'sem ordem')], ['desafiar', (g) => (K.myOrders(g)[0] ? K.defy(g, K.myOrders(g)[0]) : 'sem ordem')]);
  for (const k of ['mil', 'emp', 'povo'] as const) l.push([`agrado ${k}`, (g) => court(g, k)]); for (const o of g.s.offers) if (o.t === 'ask') l.push(['prometer', (g) => { const q = g.s.offers.find((x) => x.id === o.id); return q ? answerAsk(g, q, true) : 'sumiu'; }]);
  for (const x of rebelsOf(g, p)) for (const h of ['negociar', 'reprimir', 'autonomia'] as const) l.push([`rebelião ${h}`, (g) => calm(g, x.t, h)]);
  for (const x of N.candidates(g)) l.push([`contratar ${x.tr}`, (g) => { const c = N.candidates(g).find((y) => y.n === x.n); return c ? N.hire(g, c.n) : 'saiu'; }]); for (const h of [true, false]) l.push([`demitir ${h ? 'com' : 'sem'} honras`, (g) => { const x = N.roster(g)[0]; return x ? N.retire(g, x.id, h) : 'ninguém'; }]);
  for (const d of DOCTRINES) l.push([`doutrina ${d.id}`, (g) => adopt(g, p, d.id)]); for (const w of warsOf(g, p)) for (const t of ['white', 'reparation'] as const) l.push([`paz ${t}`, (g) => { const y = g.s.wars.find((z) => z.id === w.id); return y ? W.proposePeace(g, y, p, t) : 'acabou'; }]);
  for (const v of [0, 1, 2] as const) l.push([`gasto militar ${v}`, (g) => { g.s.c[p].budget.mil = v; }]); if (process.env.CONTROLE) l.push(['controle', (g) => { g.s.c[p].pi++; }]); // o detector tem de acusar este
  return l;
}
// ---------- 1) laços ----------
function vec(g: Game): Record<string, number> {
  const s = g.s, p = s.player, P = s.c[p], sum = (l: number[]) => l.reduce((a, b) => a + b, 0), L = g.d.alive.filter((x) => x !== p);
  return { tesouro: P.treasury, influência: P.pi, estabilidade: P.stab, confiança: P.trust, 'menos ameaça': -P.threat, mandato: P.mandate, exército: P.army.arm + P.army.air + P.army.nav, 'influência fora': sum(L.map((x) => D.infl(g, p, x))), relações: sum(L.map((x) => rel(g, p, x))), 'relação mínima': Math.min(...L.map((x) => rel(g, p, x))), humor: s.grp ? sum(Object.values(s.grp.mood)) : 0, economia: g.d.gdp[p], tratados: s.treaties.filter((x) => x.a === p || x.b === p).length, generais: N.roster(g).length };
}
const loops = new Map<string, { n: number; ex: string }>();
const fork = (s: GameState): Game => { const c = structuredClone(s); return { s: c, d: derive(c) }; };
function hunt(g: Game, r: () => number, tag: string) {
  const l = acts(g, r), run = (h: Game, a: Act) => { const e = a[1](h); h.d = derive(h.s); return !e; };
  const test = (seq: Act[]) => {
    const h = fork(g.s); let prev = vec(h), good = 0;
    for (let i = 0; i < 3; i++) { for (const a of seq) if (!run(h, a)) return; const v = vec(h), up = Object.keys(v).filter((k) => v[k] > prev[k] + 1e-6), down = Object.keys(v).some((k) => v[k] < prev[k] - 1e-6); if (down) return; if (up.length) good++; prev = v; }
    if (good >= 2) { const k = seq.map((a) => a[0].replace(/ [A-Z]{3}$/, '')).join(' + '), e = loops.get(k); if (e) e.n++; else loops.set(k, { n: 1, ex: tag }); }
  };
  const can = l.filter((a) => { const h = fork(g.s); return run(h, a); });
  for (const a of can) test([a]);
  for (let i = 0; i < 40; i++) { const a = pick(can, r), h = fork(g.s); run(h, a); const next = l.filter(([n]) => n !== a[0]); for (let j = 0; j < 3; j++) { const b = pick(next, r); test([a, b]); } }
  // pares naturais de fazer e desfazer
  for (const [x, y] of [['propor', 'romper'], ['romper', 'propor'], ['foco', 'largar'], ['contratar', 'demitir'], ['votar', 'votar'], ['sancionar', 'tirar']]) for (const a of can.filter((z) => z[0].startsWith(x))) { const tail = a[0].split(' ').slice(1).join(' '); for (const b of l.filter((z) => z[0].startsWith(y) && (x === 'propor' || x === 'romper' || x === 'sancionar' ? z[0].endsWith(tail) : true)).slice(0, 4)) test([a, b]); }
}
// ---------- 2) prêmio instantâneo ----------
function prizes(g: Game, tag: string) {
  const p = g.s.player, mark = (k: string) => { const e = loops.get(k); if (e) e.n++; else loops.set(k, { n: 1, ex: tag }); }, go = (h: Game, f: () => unknown) => { f(); h.d = derive(h.s); };
  const base = structuredClone(g.s); delete base.focus; delete base.focusWait; delete base.focusDone;
  for (const f of FOCI) {
    const win = (h: Game) => !!h.s.focus && done(h) >= f.need; let h = fork(base); go(h, () => { h.s.c[p].budget.mil = 0; }); if (!setFocus(h, f)) { go(h, () => { h.s.c[p].budget.mil = 2; }); if (win(h)) mark(`prêmio: ${f.id} mexendo no gasto militar`); }
    for (const t of ['trade', 'ally'] as const) { h = fork(base); const l = t === 'trade' ? [...h.d.trade[p]] : alliesOf(h, p); for (const b of l) go(h, () => D.breakTreaty(h, t, p, b)); if (setFocus(h, f)) continue; h.s.c[p].pi = 40; for (const b of l) { motive(h, p, b, 60, 'Robô'); go(h, () => D.propose(h, t, p, b)); } if (win(h)) mark(`prêmio: ${f.id} rompendo e refazendo ${t}`); }
  }
}
// ---------- 3) contradições ----------
function contra(g: Game, tag: string, late = false) {
  const s = g.s, hit = (k: string, x: string) => { const e = bad.get(k); if (e) e.n++; else bad.set(k, { n: 1, ex: `${tag} m${s.month}: ${x}` }); };
  for (const x of s.spies ?? []) { if (treaty(g, 'ally', x.a, x.b)) hit('espião em país aliado', `${x.a}>${x.b} ${x.k}`); if (s.c[x.b].patron === x.a) hit('espião em país que segue quem espiona', `${x.a}>${x.b} ${x.k}`); if (W.comrades(g, x.a, x.b)) hit('espião em companheiro de guerra', `${x.a}>${x.b} ${x.k}`); }
  for (const k in s.proof ?? {}) { const a = k.slice(0, 3), b = k.slice(4); if (treaty(g, 'ally', a, b)) hit('prova de guerra contra aliado', k); }
  for (const k in s.sanctions) { const a = k.slice(0, 3), b = k.slice(4); if (s.c[b].patron === a) hit('sanção contra quem segue você', k); if (g.s.wars.some((w) => w.start < s.sanctions[k] && sideOf(w, a) && sideOf(w, a) === sideOf(w, b))) hit('sanção nova contra companheiro de guerra', k); }
  const m = s.council?.motion; if (m?.k === 'sancao' || m?.k === 'livre') { if (treaty(g, 'ally', m.by, m.a!)) hit(`pauta ${m.k} contra o próprio aliado`, m.by + m.a); if (treaty(g, 'nap', m.by, m.a!)) hit(`pauta ${m.k} contra parceiro de não agressão`, m.by + m.a); if (s.c[m.a!].patron === m.by) hit(`pauta ${m.k} contra quem segue`, m.by + m.a); }
  if (m?.k === 'paz') { const w = s.wars.find((y) => y.id === m.war); if (w && sideOf(w, m.by) === 'a') hit('atacante pede ao conselho a paz da própria guerra', m.by); }
  for (const o of s.council?.orders ?? []) if (o.k === 'paz') { const w = s.wars.find((y) => y.id === o.war); if (w && w.bar < -15) hit('conselho salva o atacante que está perdendo', `${o.who} ${w.bar.toFixed(0)}`); }
  for (const x of s.ults ?? []) if (treaty(g, 'ally', x.a, x.b) || s.c[x.b].patron === x.a) hit('ultimato a aliado ou associado', x.a + x.b);
  if (late) for (const k in s.invest) if (s.invest[k] && atWar(g, k.slice(0, 3), k.slice(4))) hit('investimento em país inimigo', k);
}
const [from, to, months = 96] = process.argv.slice(2).map(Number), IDS = ['BRA', 'FRA', 'IND', 'NGA', 'TUR', 'VAT', 'USA', 'ARG', 'CHN', 'EGY'], t0 = Date.now(); let games = 0, hunts = 0;
for (let sd = from; sd < to && Date.now() - t0 < 50000; sd++, games++) {
  const id = IDS[sd % IDS.length], g = newGame(id, sd * 104729 + 1), r = mul(sd + 1); g.s.endless = true;
  for (let m = 0; m < months && g.s.c[g.s.player].alive && Date.now() - t0 < 55000; m++) {
    const p = g.s.player, C = g.s.c[p]; // dinheiro e simpatia de quem joga bem: sem isso, quase toda ação é recusada
    C.pi = Math.max(C.pi, 30); C.treasury = Math.max(C.treasury, 60); C.stab = Math.max(C.stab, 50); C.trust = Math.max(C.trust, 45); for (const x of targets(g, r)) if (r() < 0.08) motive(g, p, x, r() < 0.7 ? 45 : -45, 'Robô');
    if (r() < 0.5) player(g, r, 0.2); const l = acts(g, r);
    for (let i = 0; i < 25; i++) { pick(l, r)[1](g); g.d = derive(g.s); if (!g.s.c[p].alive) break; }
    const mine = (g.s.spies ?? []).filter((x) => x.a === p); for (const x of mine) if (r() < 0.6) { C.pi = Math.max(C.pi, 12); motive(g, p, x.b, 70, 'Robô'); D.propose(g, 'ally', p, x.b); g.d = derive(g.s); } // o golpe relatado pelo jogador
    check(g, `${id}/${sd}`); contra(g, `${id}/${sd}`); if (m % 24 === 13) { hunt(g, r, `${id}/${sd} m${g.s.month}`); prizes(g, `${id}/${sd} m${g.s.month}`); hunts++; }
    advance(g); contra(g, `${id}/${sd}`, true);
  }
}
console.log('CONTRADIÇÕES'); for (const [k, v] of [...bad].sort((a, b) => b[1].n - a[1].n)) console.log(String(v.n).padStart(6), k, '|', v.ex.slice(0, 160));
console.log('LAÇOS'); for (const [k, v] of [...loops].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(String(v.n).padStart(6), k, '|', v.ex);
console.log('partidas', games, 'varreduras', hunts, Math.round((Date.now() - t0) / 1000) + 's');
