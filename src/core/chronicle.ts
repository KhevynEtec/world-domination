// O livro da partida: lê o que ficou registrado (acontecimentos, fronteiras e números) e conta como história. Só leitura: nada aqui muda o jogo.
import { type Game, MONTHS, START_YEAR, dateOf } from './game';
import { mapAt } from './dominion';
import { rank0 } from './feats';
import { oGen } from '../military/generals';
import { PROV } from './provinces';
import { ao, de, o, plural } from './text';
import type { CountryId, GameEvent, GameState, Path } from './types';
import { C, name } from './world';

/** O que o mapinha pinta: seus lugares, os que entraram no capítulo, quem segue você e províncias suas que ficaram com outros. */
export interface Scene { mine: string[]; fresh: string[]; follow: string[]; off: string[] }
export interface Chapter { n: number; title: string; from: number; to: number; text: string[]; econ: [number, number]; stab: number; lands: number; scene: Scene }
export interface Turn { m: number; txt: string }
export interface Book { key: string; who: CountryId; name: string; title: string; end: string; months: number; win: boolean; chapters: Chapter[]; turns: Turn[]; last: string[] }
export const BOOK_FROM = 6;

const FULL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const when = (m: number) => `${FULL[m % 12]} de ${START_YEAR + Math.floor(m / 12)}`, up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const span = (n: number) => (n < 1 ? 'menos de um mês' : n === 1 ? 'um mês' : n < 24 ? `${n} meses` : `${Math.floor(n / 12)} anos`);
const and = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
const some = (l: string[], n = 4) => (l.length > n ? and([...l.slice(0, n - 1), `mais ${l.length - n + 1}`]) : and(l));
const NUM = ['nenhum', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'], num = (n: number) => NUM[n] ?? String(n);
const v = (id: CountryId, one: string, many: string) => (plural(id) ? many : one);

// ---------- guerras ----------
type Out = 'anexou' | 'vassalo' | 'dinheiro' | 'ganho' | 'livre' | 'empate' | 'perdeu' | 'fim' | 'aberta';
export interface Saga { foe: CountryId; friend?: CountryId; role: 'ataque' | 'defesa' | 'aliado'; start: number; end: number; out: Out; seat?: number; home?: number; why: string }
/** Cada guerra do jogador, do começo ao desfecho. */
export function sagas(s: GameState): Saga[] {
  const p = s.player, out: Saga[] = [], E = s.events;
  E.forEach((e, i) => {
    const war = /^Guerra /.test(e.txt) && e.k === 'guerra', join = /^Entrada /.test(e.txt) && e.ids[0] === p && e.ids.length > 2; if (!(war && e.ids.includes(p)) && !join) return;
    const [a, d] = e.ids, help = war ? (e.txt.split('. Em defesa')[0].includes(` com `) && !((e.txt.split('. Em defesa: ')[1] ?? '').includes(name(p))) ? 'a' : 'd') : 'a';
    const role = join ? 'aliado' : a === p ? 'ataque' : d === p ? 'defesa' : 'aliado', friend = join ? e.ids[1] : role === 'aliado' ? (help === 'a' ? a : d) : undefined, foe = join ? e.ids[2] : a === p ? d : d === p ? a : help === 'a' ? d : a;
    const us = friend ?? p, x: Saga = { foe, friend, role, start: e.m, end: s.month, out: 'aberta', why: /\(([^)]*)\)/.exec(e.txt)?.[1] ?? '' };
    for (let j = i + 1; j < E.length; j++) {
      const y = E[j], pair = y.ids.includes(foe) && (y.ids.includes(us) || y.ids.includes(p)); if (!pair) continue;
      if (/^Queda de .*capital/.test(y.txt)) { if (y.ids[1] === foe) x.seat ??= y.m; else if (y.ids[1] === p) x.home ??= y.m; continue; }
      const lost = y.ids[0] === foe; let r: Out | null = null;
      if (/^Anexação /.test(y.txt)) r = lost ? 'perdeu' : 'anexou'; else if (/^Rendição .*vassalo/.test(y.txt)) r = lost ? 'perdeu' : 'vassalo'; else if (/^Rendição .*indeniza/.test(y.txt)) r = lost ? 'perdeu' : 'dinheiro';
      else if (/^Ganho .* na paz com/.test(y.txt)) r = lost ? 'perdeu' : 'ganho'; else if (/^Independência .* restaurada pela vitória/.test(y.txt)) r = lost ? 'perdeu' : 'livre'; else if (/^Paz sem vencedores/.test(y.txt)) r = 'empate';
      if (r) { x.out = r; x.end = y.m; break; }
      if (/^Guerra /.test(y.txt) && y.k === 'guerra') { x.out = 'fim'; x.end = y.m; break; } // recomeçou sem registro do fim
    }
    if (x.out === 'aberta' && !s.wars.some((w) => [w.att, ...w.attAllies, w.def, ...w.defAllies].includes(p) && [w.att, w.def].includes(foe))) { x.out = 'fim'; x.end = Math.min(s.month, x.start + 12); }
    if (!out.some((y) => y.foe === foe && y.start === x.start)) out.push(x);
  });
  return out;
}
const RESULT: Record<Out, (f: CountryId, p: CountryId) => string> = {
  anexou: (f, p) => `${o(f)} ${v(f, 'passou', 'passaram')} a fazer parte ${de(p)}`, vassalo: (f, p) => `${o(f)} ${v(f, /^a /.test(o(f)) ? 'virou vassala' : 'virou vassalo', /^as /.test(o(f)) ? 'viraram vassalas' : 'viraram vassalos')} ${de(p)}`, dinheiro: (f) => `${o(f)} ${v(f, 'aceitou', 'aceitaram')} pagar indenização`,
  ganho: (f) => `${o(f)} ${v(f, 'cedeu', 'cederam')} terras na paz`, livre: (f) => `${o(f)} ${v(f, 'libertou', 'libertaram')} quem ocupava`, empate: () => 'a paz veio sem vencedores', perdeu: (f) => `a vitória ficou com ${o(f)}`, fim: () => 'os combates cessaram sem um grande desfecho', aberta: () => 'a luta ainda não terminou',
};
function tell(E: GameEvent[], x: Saga, p: CountryId, i: number, from: number, to: number): string {
  const P = up(o(p)), begun = x.start >= from, over = x.end <= to && x.out !== 'aberta', t = when(x.start);
  let a = '';
  if (begun) {
    const cause = x.why && x.why !== 'sem motivo' ? `, alegando ${x.why.toLowerCase()}` : '';
    a = x.role === 'ataque' ? [`${x.start ? `Em ${t}` : 'Logo no primeiro mês'}, ${o(p)} atacou ${o(x.foe)}${cause}`, `A guerra contra ${o(x.foe)} começou em ${t}${cause}`, `${P} cruzou a fronteira ${de(x.foe)} em ${t}${cause}`][C[p] && x.why !== undefined ? i % (PAIR(p, x.foe) ? 3 : 2) : 0]
      : x.role === 'defesa' ? [`Em ${t}, ${o(x.foe)} ${v(x.foe, 'atacou', 'atacaram')} ${o(p)}`, `As tropas ${de(x.foe)} vieram em ${t}`][i % 2] : `Em ${t}, ${o(p)} entrou na guerra ao lado ${de(x.friend!)} contra ${o(x.foe)}`;
  } else a = `A guerra contra ${o(x.foe)} seguia`;
  const led = E.filter((e) => /^Comando: /.test(e.txt) && e.ids[1] === x.foe && e.m >= Math.max(from, x.start) && e.m <= Math.min(to, x.end)).map((e) => /^Comando: ([ao] general .*?) assume/.exec(e.txt)?.[1]).filter((n, k, l) => n && l.indexOf(n) === k) as string[];
  const back = led.length === 1 && E.some((e) => e.m < x.start && e.txt.startsWith(`Comando: ${led[0]} assume`)); // já comandou antes
  const mid = [back ? (i % 2 ? `${up(led[0])} voltou ao comando` : `O comando ficou de novo com ${led[0]}`) : led.length ? `${led.length > 1 ? `O comando passou ${led.length > 2 ? 'por vários nomes, até' : `de ${led[0].replace(/^[ao] /, '')} para`} ${led[led.length - 1]}` : `${up(led[0])} assumiu o comando`}` : '', x.seat !== undefined && x.seat >= from && x.seat <= to ? `${C[x.foe]?.capital ?? 'A capital'} caiu em ${when(x.seat)}` : '', x.home !== undefined && x.home >= from && x.home <= to ? `${C[p].capital}, a própria capital, foi tomada` : ''].filter(Boolean);
  const long = Math.max(0, x.end - x.start), fim = over ? `${long > 1 ? `Depois de ${span(long)}, ` : ''}${RESULT[x.out](x.foe, p)}` : x.out === 'aberta' && to >= x.end ? 'A luta ainda não terminou' : 'O fim ainda estava longe';
  return [a, ...mid, up(fim)].join('. ') + '.';
}
const PAIR = (a: CountryId, b: CountryId) => !!C[a] && !!C[b] && C[a].cont === C[b].cont && C[a].sub === C[b].sub;

// ---------- fronteiras ----------
interface Gain { m: number; id: string; kind: 'pais' | 'prov' | 'segue'; lost?: boolean }
function gains(s: GameState): Gain[] {
  const p = s.player, has = new Set<string>(), out: Gain[] = [];
  for (const [m, w, who] of s.moves ?? []) {
    const f = w[0] === '@', id = f ? w.slice(1) : w, kind = f ? 'segue' : PROV[w] ? 'prov' : 'pais'; if (id === p && !f) continue;
    if (who === p && !has.has(w)) { has.add(w); out.push({ m, id, kind }); } else if (who !== p && has.delete(w)) out.push({ m, id, kind, lost: true });
  }
  return out;
}
function scene(s: GameState, from: number, to: number): Scene {
  const p = s.player, at = mapAt(s, to), was = mapAt(s, from), mine = Object.keys(at.owner).filter((t) => at.owner[t] === p), prov = Object.keys(at.ceded).filter((t) => at.ceded[t] === p), all = [...mine, ...prov];
  return { mine: all, fresh: all.filter((t) => (PROV[t] ? was.ceded[t] : was.owner[t]) !== p), follow: Object.keys(at.patron).filter((c) => at.patron[c] === p), off: Object.keys(at.ceded).filter((t) => at.ceded[t] !== p && mine.includes(PROV[t].of)) };
}

// ---------- capítulos ----------
/** Onde cada capítulo acaba: em ritmo parecido, e de preferência sem cortar uma guerra ao meio. */
export function cuts(T: number, wars: Saga[]): number[] {
  const len = Math.max(14, Math.min(36, Math.round(T / 6))), out: number[] = []; let a = 0;
  while (T - a > len * 1.5) { let b = a + len; const max = a + Math.round(len * 1.5); while (b < max && wars.some((w) => w.start <= b && w.end > b)) b++; out.push(b); a = b; }
  return [...out, T];
}
const WORLD: [RegExp, string, string][] = [[/^Recessão mundial/, 'Anos de recessão', 'uma recessão mundial freou todas as economias'], [/^Choque do petróleo/, 'O choque do petróleo', 'o preço do petróleo e do gás disparou no mundo todo'], [/^Seca mundial/, 'Os anos da seca', 'uma seca encareceu os alimentos no mundo todo'], [/^Onda de inovação/, 'A onda de inovação', 'uma onda de inovação acelerou as economias']];
const QUIET = ['Dias de paz', 'O trabalho silencioso', 'O mundo observa', 'À espera do momento', 'Anos de paciência', 'Entre um plano e outro', 'O tempo a favor'];

export function chronicle(g: Game): Book | null {
  const s = g.s, p = s.player, T = s.month; if (T < BOOK_FROM) return null;
  const wars = sagas(s), G = gains(s), mine = s.events.filter((e) => e.ids.includes(p)), H = (m: number) => (m <= 0 ? [Math.round(s.c[p].e0), s.hist[0]?.[1] ?? 50, 0] : s.hist[Math.max(0, s.hist.length - 1 - (T - m))] ?? [Math.round(g.d.e[p] ?? 0), 0, 0]);
  const used = new Set<string>(), chapters: Chapter[] = [], dead = !s.c[p].alive, first = rank0(g, p); let from = 0;
  cuts(T, wars).forEach((to, n) => {
    const a = n ? from + 1 : 0, inn = (m: number) => m >= a && m <= to, ev = mine.filter((e) => inn(e.m)), find = (r: RegExp) => ev.filter((e) => r.test(e.txt)), W = wars.filter((w) => w.start <= to && w.end >= a), new_ = W.filter((w) => inn(w.start));
    const got = G.filter((x) => inn(x.m) && !x.lost && !G.some((y) => y.id === x.id && y.kind === x.kind && y.lost && y.m >= x.m && y.m <= to)), lost = G.filter((x) => inn(x.m) && x.lost && !G.some((y) => y.id === x.id && !y.lost && y.m >= x.m && y.m <= to));
    const land = got.filter((x) => x.kind === 'pais'), fans = got.filter((x) => x.kind === 'segue'), won = W.filter((w) => inn(w.end) && w.out === 'anexou' && w.role !== 'aliado'), text: string[] = [], T1: [number, string][] = [];
    const E0 = H(from)[0], E1 = H(to)[0], grow = E1 / Math.max(1, E0) - 1;
    // abertura
    if (!n) text.push(`Em janeiro de ${START_YEAR}, ${o(p)} era a ${first}ª economia do mundo. ${first <= 5 ? 'Poucos podiam olhar de cima.' : first <= 30 ? 'Tinha peso na região, mas o topo ainda estava longe.' : first <= 90 ? 'Ninguém apostaria nele para liderar o mundo.'.replace('nele', 'nesse nome') : 'Quase ninguém prestava atenção nesse canto do mapa.'}`);
    // guerras
    const big = W.length > 5 ? W.filter((w) => w.role !== 'aliado').slice(0, 5) : W, tale = big.map((w) => tell(mine, w, p, wars.indexOf(w), a, to)); for (let i = 0; i < tale.length; i += 2) text.push(tale.slice(i, i + 2).join(' '));
    if (W.length > big.length) text.push(`Outras ${num(W.length - big.length).replace(/^um$/, 'uma').replace(/^dois$/, 'duas')} frentes pediram tropas no mesmo período.`);
    // fronteiras e influência
    const gave = find(/^Ultimato aceito/), theirs = gave.filter((e) => e.ids[1] === p), ours = gave.filter((e) => e.ids[0] === p), byWar = (x: Gain) => wars.some((w) => w.foe === x.id && w.out !== 'aberta' && Math.abs(w.end - x.m) <= 1); // o mapa anota no fim do mês
    const bits: string[] = [], calm = land.filter((x) => !byWar(x)), pv = got.filter((x) => x.kind === 'prov');
    if (calm.length) bits.push(`${up(some(calm.map((x) => o(x.id))))} ${calm.length > 1 || plural(calm[0].id) ? 'entraram' : 'entrou'} no país sem que ${o(p)} precisasse vencer uma guerra direta`);
    if (pv.length) bits.push(`${pv.length > 1 ? 'Mudaram' : 'Mudou'} de bandeira ${some(pv.map((x) => PROV[x.id].name))}`);
    const led = fans.filter((x) => !byWar(x) && !theirs.some((e) => e.ids[0] === x.id)); if (led.length) bits.push(`${up(some(led.map((x) => o(x.id))))} ${led.length > 1 || plural(led[0].id) ? 'passaram' : 'passou'} a seguir ${o(p)}`);
    const gone = lost.filter((x) => x.kind !== 'segue' || !land.some((y) => y.id === x.id)); if (gone.length) bits.push(`Mas nem tudo durou: ${some(gone.map((x) => (x.kind === 'prov' ? PROV[x.id].name : o(x.id))))} ${gone.length > 1 || (gone[0].kind !== 'prov' && plural(gone[0].id)) ? 'saíram' : 'saiu'} do controle`);
    if (theirs.length) bits.push(`${up(some(theirs.map((e) => o(e.ids[0]))))} ${theirs.length > 1 || plural(theirs[0].ids[0]) ? 'cederam' : 'cedeu'} a um ultimato, sem um tiro`); if (ours.length) bits.push(`Diante de um ultimato ${de(ours[0].ids[1])}, ${o(p)} preferiu ceder`);
    if (bits.length) text.push(bits.join('. ') + '.');
    // dentro de casa
    const home: string[] = [], fell = find(/o governo caiu/), born = find(/^Fundação /), doc = find(/^Nova doutrina /).map((e) => e.txt.split(': ')[1]), reb = find(/^Rebelião (?!vence)/), end = find(/^Fim da rebelião/), rev = find(/^Revolta/), hard = find(/^(Greve geral|Motim nos quartéis|Fuga de capitais|Crise nas contas)/), goal = find(/^Objetivo cumprido, /).map((e) => /^Objetivo cumprido, (.*?): \+/.exec(e.txt)?.[1] ?? '').filter(Boolean);
    if (born.length) home.push(`Em ${when(born[0].m)}, nasceu uma nova nação: ${name(p)}`); if (doc.length) home.push([`O governo assumiu um rumo sem volta: ${and(doc)}`, `Uma nova doutrina passou a guiar o país: ${and(doc)}`, `Nos gabinetes, a palavra de ordem virou outra: ${and(doc)}`][n % 3]);
    if (goal.length) home.push(`O país cumpriu ${goal.length > 1 ? 'objetivos antigos' : 'um objetivo antigo'}: ${some(goal.map((x) => `“${x}”`), 3)}`);
    if (reb.length) home.push(`${reb.length > 1 ? `${up(num(reb.length))} rebeliões`.replace(/^Dois/, 'Duas') : 'Uma rebelião'} ${reb.length > 1 ? 'testaram' : 'testou'} o governo${end.length >= reb.length ? ', e a calma voltou' : rev.length ? ', e nem todas foram contidas' : ''}`);
    if (hard.length) home.push(`Vieram dias difíceis: ${some([...new Set(hard.map((e) => e.txt.split(':')[0].replace(/ d[eoa]s? [A-ZÁÉÍÓÚ].*$/, '').replace(/^./, (c) => c.toLowerCase())))], 3)}`); if (fell.length) home.push(`Em ${when(fell[0].m)}, o governo caiu, e outro precisou recomeçar`);
    for (const e of find(/^(Luto|Levante d|Ambição d|Fama d[oa] .*(lenda|segunda)|Homenagem)/)) { const n = /([ao]) general (.*?)(?: morre|:| deixa|$)/.exec(e.txt); if (n) home.push(/^Luto/.test(e.txt) ? `Em ${when(e.m)}, o país enterrou ${n[1]} general ${n[2]}, em luto` : /^Levante/.test(e.txt) ? `${up(n[1])} general ${n[2]} tentou tomar o poder, e o governo resistiu` : /^Ambição/.test(e.txt) ? `O nome d${n[1]} general ${n[2]} começou a assustar o próprio governo` : /^Homenagem/.test(e.txt) ? `${up(n[1])} general ${n[2]} se despediu com honras` : `${up(n[1])} general ${n[2]} virou ${/lenda/.test(e.txt) ? 'lenda viva' : 'nome conhecido em todo o país'}`); }
    if (home.length) text.push([...new Set(home)].join('. ') + '.');
    // negócios
    const biz: string[] = [], deal = [...new Set(find(/^Acordo comercial: /).map((e) => e.ids.find((x) => x !== p)!))].filter(Boolean), inv = [...new Set(find(/^Investimento /).filter((e) => e.ids[0] === p).map((e) => e.ids[1]))], kept = find(/^Oferta coberta: /).filter((e) => e.ids[0] === p), took = find(/^Parceiro (disputado|perdido): /), mineral = find(/^Descoberta .*nova jazida/);
    if (deal.length) biz.push(`${['Abriram-se rotas de comércio com', 'Navios passaram a ligar o país', 'Novos acordos vieram com'][n % 3]} ${some(deal.map(n % 3 === 1 ? ao : o))}`); if (inv.length) biz.push(`${['O dinheiro do país foi para fora', 'Empresas do país cresceram no exterior', 'O capital atravessou fronteiras'][n % 3]}: ${some(inv.map(name), 5)}`);
    if (kept.length) biz.push(`Rivais tentaram levar ${some([...new Set(kept.map((e) => e.ids[1]))].map(o), 3)}, e a oferta foi coberta`); if (took.length) biz.push(took.length > 1 ? `${up(num(took.length))} parceiros foram embora com outras potências` : `${up(o(took[0].ids[1]))} ${v(took[0].ids[1], 'preferiu', 'preferiram')} a proposta ${de(took[0].ids[0])}`);
    if (mineral.length) biz.push(`O subsolo trouxe sorte: ${some(mineral.map((e) => e.txt.split(': ')[1]), 3)}`); if (biz.length) text.push(biz.slice(0, 4).join('. ') + '.');
    // o mundo em volta
    const out: string[] = [], cw = WORLD.filter(([r]) => find(r).length), pact = find(/^Aliança defensiva: /).map((e) => e.ids.find((x) => x !== p)!).filter(Boolean), ban = [...new Set(find(/^Sanções /).filter((e) => e.ids[1] === p).map((e) => e.ids[0]))], coal = find(/coalizão contra/), sab = find(/^(Sabotagem: |Protestos pagos|Armas estrangeiras)/), spy = find(/^Espião .* pego /).filter((e) => e.ids[1] === p);
    for (const [, , t] of cw) out.push(up(t)); if (pact.length) out.push(`${up(o(p))} firmou aliança com ${some([...new Set(pact)].map(o))}`); if (ban.length) out.push(ban.length > 3 ? `${up(num(ban.length))} países impuseram sanções` : `${up(and(ban.map(o)))} ${ban.length > 1 || plural(ban[0]) ? 'impuseram' : 'impôs'} sanções`);
    const mot = find(/^Conselho mundial (aprova|rejeita)/).filter((e) => /aprova/.test(e.txt) || e.ids[0] === p)[0], ord = find(/^Desafio d.* ao conselho/).filter((e) => e.ids[0] === p)[0], q = mot && /“(.*?)”/.exec(mot.txt)?.[1];
    if (q) out.push(`Em ${when(mot.m)}, o conselho mundial ${/aprova/.test(mot.txt) ? 'aprovou' : 'rejeitou'} ${mot.ids[0] === p ? 'a proposta do país' : 'uma pauta que mexia com o país'}: “${q}”`); if (ord) out.push(`${up(o(p))} ${v(p, 'desafiou', 'desafiaram')} o conselho mundial e pagou em sanções`);
    if (coal.length) out.push('As potências chegaram a discutir uma coalizão contra o país'); if (sab.length) out.push(sab.length > 1 ? 'Mãos estrangeiras agiram nas sombras, e ninguém assumiu a culpa' : 'Uma sabotagem atrasou obras, e ninguém assumiu a culpa'); if (spy.length > 1) out.push(`Espiões do país foram pegos ${num(spy.length).replace(/^dois$/, 'duas')} vezes`);
    if (out.length) text.push(out.slice(0, 4).join('. ') + '.');
    if (Math.abs(grow) >= 0.2 || text.length < 2) text.push(grow >= 0.2 ? [`A economia cresceu ${Math.round(grow * 100)}% nesse tempo.`, `No fim do período, a economia era ${Math.round(grow * 100)}% maior.`, `As fábricas acompanharam: ${Math.round(grow * 100)}% a mais de economia.`][n % 3] : grow <= -0.1 ? `A economia encolheu ${Math.round(-grow * 100)}%, e as contas apertaram.` : ['Foram meses de contas, acordos e paciência.', 'Pouco virou manchete, e isso também foi uma escolha.', 'O país juntou forças sem fazer barulho.'][n % 3]);
    if (s.result && inn(s.result.m)) text.push(s.result.win ? `Em ${when(s.result.m)}, veio a vitória ${WAY[s.result.path]}. O mundo passou a girar em torno ${de(p)}.` : `Em ${when(s.result.m)}, ${o(s.result.who)} ${v(s.result.who, 'chegou', 'chegaram')} primeiro, ${WAY[s.result.path]}.`);
    if (dead && to === T) text.push(`Em ${when(T)}, ${o(p)} deixou de existir como país independente.`);
    // título: o que mais marcou
    const add = (w: number, t: string) => T1.push([w, t]);
    if (born.length) add(100, `Nasce ${o(p)}`); if (dead && to === T) add(120, 'O último capítulo'); if (fell.length) add(92, 'O governo cai'); if (find(/^Levante d/).length) add(91, 'Traição nos quartéis'); { const d = find(/^Luto: /)[0], q = d && /general (.*) morre/.exec(d.txt); if (q) add(82, `Adeus, general ${q[1].split(' ').pop()}`); }
    if (land.length >= 3) add(90, ['Anos de conquista', 'As fronteiras se movem', 'O mapa muda de cor'][n % 3]); if (won.length) add(88, won.length === 2 ? `${name(won[0].foe)} e ${name(won[1].foe)}` : `A conquista ${de(won.reduce((x, y) => (C[y.foe].gdp[0] > C[x.foe].gdp[0] ? y : x)).foe)}`);
    const def = new_.filter((w) => w.role === 'defesa')[0], atk = new_.filter((w) => w.role === 'ataque')[0], ally = new_.filter((w) => w.role === 'aliado')[0];
    if (def) add(86, def.out === 'perdeu' ? 'Dias de derrota' : 'O país resiste'); if (atk) add(80, `A guerra contra ${o(atk.foe)}`); if (theirs.length) add(74, 'Sem dar um tiro'); if (led.length >= 3) add(72, ['Uma rede de amigos', 'A teia da influência', 'O mundo escuta'][n % 3]);
    if (rev.length) add(70, 'Terras que não aceitam dono'); else if (reb.length) add(62, 'Fogo dentro de casa'); { const beat = W.filter((w) => inn(w.end) && w.out === 'vassalo')[0]; if (beat) add(84, `${['A rendição', 'A bandeira branca', 'A capitulação'][n % 3]} ${de(beat.foe)}`); } if (led.length && led.length < 3) add(58, [`${name(led[0].id)} ${v(led[0].id, 'muda', 'mudam')} de lado`, `Um lugar para ${o(led[0].id)}`, `${name(led[0].id)} ${v(led[0].id, 'bate', 'batem')} à porta`][n % 3]); if (ally) add(56, `Ao lado ${de(ally.friend!)}`);
    if (grow >= 0.35) add(54, 'Anos de ouro'); if (cw.length) add(50, cw[0][1]); if (grow <= -0.12) add(66, 'Anos magros'); if (hard.length) add(48, 'Pão e protesto'); if (!n) add(46, 'Os primeiros passos'); QUIET.forEach((q, i) => add(10 - ((i + n) % 7), q));
    const title = T1.sort((x, y) => y[0] - x[0]).map((x) => x[1]).find((t) => !used.has(t)) ?? `Capítulo ${n + 1}`; used.add(title);
    const sc = scene(s, from, to); chapters.push({ n: n + 1, title, from, to, text, econ: [E0, E1], stab: H(to)[1], lands: sc.mine.filter((t) => C[t] && t !== p).length + sc.follow.length, scene: sc }); from = to;
  });
  return { key: `${s.seed}-${p}`, who: p, name: name(p), ...cover(g, dead), months: T, win: !!s.result?.win, chapters, turns: turns(s, wars, G, mine), last: epilogue(g, wars, G, mine, dead) };
}
const WAY: Record<Path, string> = { militar: 'pela força', economica: 'pelo comércio', diplomatica: 'pela palavra' };
function cover(g: Game, dead: boolean): { title: string; end: string } {
  const s = g.s, p = s.player, r = s.result;
  if (dead) return { title: `A queda ${de(p)}`, end: `Independência perdida em ${dateOf(s.month)}` };
  if (r?.win) return { title: { militar: `O império ${de(p)}`, economica: `A fortuna ${de(p)}`, diplomatica: `A voz ${de(p)}` }[r.path], end: `Vitória ${WAY[r.path]} em ${dateOf(r.m)}` };
  return r ? { title: `A longa disputa ${de(p)}`, end: `${name(r.who)} venceu ${WAY[r.path]} em ${dateOf(r.m)}` } : { title: `A história ${de(p)}`, end: `Até ${dateOf(s.month)}, sem ponto final` };
}
/** Os quatro momentos que mais mudaram a partida. */
function turns(s: GameState, wars: Saga[], G: Gain[], mine: GameEvent[]): Turn[] {
  const p = s.player, me = C[p].gdp[0], l: [number, number, string][] = [], big = (id: CountryId) => Math.min(30, (C[id]?.gdp[0] ?? 0) / Math.max(1, me) * 25);
  for (const w of wars) { if (w.role === 'aliado') continue; if (w.out === 'anexou' || w.out === 'vassalo') l.push([50 + big(w.foe), w.end, `Vitória sobre ${o(w.foe)}`]); if (w.out === 'perdeu') l.push([72, w.end, `Derrota para ${o(w.foe)}`]); if (w.role === 'defesa' && w.out !== 'perdeu' && w.out !== 'aberta') l.push([48 + big(w.foe), w.start, `${up(o(w.foe))} ${v(w.foe, 'ataca', 'atacam')}, e o país resiste`]); }
  for (const e of mine) { if (/o governo caiu/.test(e.txt)) l.push([85, e.m, 'O governo cai e recomeça']); if (/^Fundação /.test(e.txt)) l.push([90, e.m, `Nasce ${o(p)}`]); if (/^Ultimato aceito/.test(e.txt) && e.ids[1] === p) l.push([40 + big(e.ids[0]), e.m, `${up(o(e.ids[0]))} ${v(e.ids[0], 'cede', 'cedem')} sem guerra`]); if (/^Revolta/.test(e.txt)) l.push([44, e.m, `Independência ${PROV[e.ids[0]] ? 'de uma província' : de(e.ids[0])}`]); }
  const fan = G.find((x) => x.kind === 'segue' && !x.lost && !wars.some((w) => w.foe === x.id)); if (fan) l.push([42, fan.m, `${up(o(fan.id))} ${v(fan.id, 'é o primeiro país', 'são o primeiro país')} a seguir você`]);
  const H = s.hist; let b = 0, bi = -1; for (let i = 12; i < H.length; i++) { const k = H[i][0] / Math.max(1, H[i - 12][0]) - 1; if (k > b) { b = k; bi = i; } } if (b > 0.12) { const m = s.month - (H.length - 1 - bi); l.push([38 + Math.min(20, b * 40), m, `O melhor ano da economia: +${Math.round(b * 100)}%`]); }
  for (const e of mine) { if (/^Nova doutrina /.test(e.txt)) l.push([12, e.m, `O país escolhe seu rumo: ${e.txt.split(': ')[1]}`]); const c = WORLD.find(([r]) => r.test(e.txt)); if (c) l.push([18, e.m, c[1]]); }
  if (s.result) l.push([200, s.result.m, s.result.win ? `Vitória ${WAY[s.result.path]}` : `${name(s.result.who)} chega primeiro`]);
  const seen = new Set<string>(); return l.sort((x, y) => y[0] - x[0]).filter((x) => !seen.has(x[2]) && seen.add(x[2])).slice(0, 4).sort((x, y) => x[1] - y[1]).map(([, m, txt]) => ({ m, txt }));
}
function epilogue(g: Game, wars: Saga[], G: Gain[], mine: GameEvent[], dead: boolean): string[] {
  const s = g.s, p = s.player, T = s.month, out: string[] = [], r0 = rank0(g, p), r1 = g.d.rank.indexOf(p) + 1, held = mapAt(s, T), n = Object.keys(held.owner).filter((t) => held.owner[t] === p && t !== p && C[t]).length, f = Object.values(held.patron).filter((x) => x === p).length;
  if (dead) out.push(`A história ${de(p)} parou em ${when(T)}, depois de ${span(T)}. O território passou a outro governo, mas os mapas antigos ainda guardam o nome.`);
  else out.push(`${T >= 24 ? `Em ${span(T)}` : `Em ${T} meses`}, ${o(p)} ${r1 < r0 ? `foi da ${r0}ª à ${r1}ª economia do mundo` : r1 === r0 ? `se manteve como a ${r0}ª economia do mundo` : `desceu da ${r0}ª à ${r1}ª economia do mundo`}. ${n || f ? `Terminou com ${[n ? `${n} ${n > 1 ? 'países incorporados' : 'país incorporado'}` : '', f ? `${f} ${f > 1 ? 'países que o seguem' : 'país que o segue'}`.replace('que o seguem', 'seguindo suas decisões').replace('que o segue', 'seguindo suas decisões') : ''].filter(Boolean).join(' e ')}.` : 'Terminou dentro das próprias fronteiras.'}`);
  const foe: Record<CountryId, number> = {}, hit = (c: CountryId, k: number) => { if (c && c !== p) foe[c] = (foe[c] ?? 0) + k; }; for (const w of wars) hit(w.foe, 5); for (const e of mine) { if (/^(Sanções|Disputa|Exigência) /.test(e.txt) && e.ids[0] !== p) hit(e.ids[0], /^Exig/.test(e.txt) ? 3 : 1); if (/^Ultimato d/.test(e.txt) && e.ids[1] === p) hit(e.ids[0], 3); }
  const top = Object.entries(foe).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]; if (top && top[1] >= 3) { const k = wars.filter((w) => w.foe === top[0]).length; out.push(`O maior rival ${v(top[0], 'foi', 'foram')} ${o(top[0])}${k ? `, com ${k > 1 ? `${k} guerras` : 'uma guerra'} no caminho` : ', sempre no meio dos seus negócios'}.`); }
  const old = G.filter((x) => x.kind === 'segue' && !x.lost && held.patron[x.id] === p && s.c[x.id].alive).sort((a, b) => a.m - b.m)[0]; if (old) out.push(`Quem ficou ao lado por mais tempo ${v(old.id, 'foi', 'foram')} ${o(old.id)}, desde ${when(old.m)}.`);
  const star = [...(s.gens ?? [])].sort((a, b) => b.win - a.win || b.xp - a.xp || a.id - b.id)[0]; if (star?.win) out.push(`Nos quartéis, o nome que ficou foi o d${oGen(star)}: ${star.win > 1 ? `${num(star.win).replace(/^dois$/, 'duas')} guerras vencidas` : 'uma guerra vencida'}${star.gone === 'morto' ? ', e uma despedida cedo demais' : star.gone === 'golpe' ? ', e uma traição no fim' : ''}.`);
  const best = mine.filter((e) => /^Investimento /.test(e.txt) && e.ids[0] === p).length; if (best >= 10) out.push(`Foram ${best} investimentos no exterior ao longo da partida.`);
  if (!wars.some((w) => w.role === 'ataque') && T >= 24) out.push('Nenhuma guerra começou por ordem deste governo.');
  return out;
}
/** O livro em texto puro, para copiar e mandar. */
export const bookText = (b: Book) => [`${b.title.toUpperCase()}`, b.end, '', ...b.chapters.flatMap((c) => [`${c.n}. ${c.title} (${MONTHS[c.from % 12]}/${START_YEAR + Math.floor(c.from / 12)} a ${dateOf(c.to)})`, ...c.text, '']), 'AS VIRADAS', ...b.turns.map((t) => `${dateOf(t.m)}: ${t.txt}`), '', 'EPÍLOGO', ...b.last, '', 'World Domination'].join('\n');
