// Conselho mundial: uma pauta por vez, campanha de votos, votação e o que ela muda. O peso do voto é o mesmo do apoio mundial.
// Instituição e regras inventadas para o jogo; não retratam a ONU nem votos reais.
import { B } from '../core/balance';
import { type Game, clientsOf, dateOf, event, law, motive, rel, sideOf, stir, tally, treaty, warsOf } from '../core/game';
import { clamp, rand } from '../core/rng';
import { ao, de, o, plural } from '../core/text';
import type { Council, CountryId, Factor, Motion, MotionKind, Order_, War } from '../core/types';
import { C } from '../core/world';
import { dependence } from '../economy/economy';
import { power } from '../military/power';
import { applyTerm, captives, revive } from '../military/war';
import { infl, setPatron, votes } from './politics';
import { crisisOf } from './world';

export type Item = Pick<Motion, 'k' | 'a' | 'b' | 'war'>;
export const KINDS: MotionKind[] = ['sancao', 'paz', 'livre', 'armas', 'fundo', 'apoio'];
export const KIND_NAME: Record<MotionKind, string> = { sancao: 'Sanções', paz: 'Paz', livre: 'Independência', armas: 'Armas', fundo: 'Fundo', apoio: 'Liderança' };
export const council = (g: Game): Council => (g.s.council ??= { again: Math.max(B.CON_FROM, g.s.month + 1), orders: [], laws: [], log: [] });
export const motion = (g: Game) => g.s.council?.motion;
const warOf = (g: Game, m: Item) => g.s.wars.find((w) => w.id === m.war);
const owned = (g: Game, x: CountryId) => [...captives(g, x), ...clientsOf(g, x).filter((c) => g.s.c[c].bond === 'vassal')];

export function title(m: Item): string {
  return m.k === 'sancao' ? `Sanções mundiais contra ${o(m.a!)}` : m.k === 'paz' ? `Fim da guerra ${de(m.a!)} contra ${o(m.b!)}` : m.k === 'livre' ? `Independência ${de(m.b!)}` : m.k === 'armas' ? 'Limite mundial de armas' : m.k === 'fundo' ? 'Fundo para países pobres' : `Apoio à liderança ${de(m.a!)}`;
}
/** O que acontece se passar, em uma frase. */
export function effect(m: Item): string {
  const y = B.CON_LAW;
  return m.k === 'sancao' ? `Por ${B.CON_BAN} meses, ${o(m.a!)} ${plural(m.a!) ? 'perdem' : 'perde'} renda, crescimento e estabilidade.`
    : m.k === 'paz' ? `O conselho manda ${o(m.a!)} parar, sem ganhos para nenhum lado. Quem desobedece sofre sanções mundiais.`
    : m.k === 'livre' ? `O conselho manda ${o(m.a!)} devolver a independência ${ao(m.b!)}. Quem desobedece sofre sanções mundiais.`
    : m.k === 'armas' ? `Por ${y} meses, todo equipamento militar custa ${Math.round(B.CON_ARMS * 100)}% a mais, para todos.`
    : m.k === 'fundo' ? `Por ${y} meses, países de renda baixa e média baixa crescem ${B.CON_FUND.toLocaleString('pt-BR')} ponto a mais por ano, e os de renda alta, ${B.CON_FUND_RICH.toLocaleString('pt-BR')} a menos.`
    : `O apoio mundial ${de(m.a!)} sobe de uma vez. É um passo na vitória diplomática.`;
}
/** Impedimento que vale para qualquer um propor, e que faz uma pauta aberta perder o sentido. */
export function badItem(g: Game, m: Item): string | null {
  if ((m.a && m.k !== 'paz' && !g.s.c[m.a]?.alive) || (m.k !== 'paz' && ['sancao', 'livre', 'apoio'].includes(m.k) && !m.a)) return 'O país não existe mais';
  if (m.k === 'sancao' && law(g, 'sancao', m.a)) return 'Já há sanções mundiais contra este país';
  if (m.k === 'paz') { const w = warOf(g, m); if (!w) return 'A guerra já acabou'; if (w.capit) return 'Um dos lados já se rendeu'; if (w.bar < -B.CON_LOSING) return 'Quem atacou já está perdendo'; }
  if (m.k === 'livre' && !(m.b && owned(g, m.a!).includes(m.b))) return 'O país já é independente';
  if ((m.k === 'armas' || m.k === 'fundo') && law(g, m.k)) return 'Esta regra já está em vigor';
  return null;
}

// ---------- posição de cada país ----------
type Side = 1 | 0 | -1;
export interface Stand { v: number; s: Side; f: Factor[] }
const sideOfV = (v: number): Side => (v >= B.CON_SURE ? 1 : v <= -B.CON_SURE ? -1 : 0);
/** Parcelas da posição de c, sem o líder dele. Tudo aparece na tela: não há sorteio no voto. */
function own(g: Game, m: Motion, c: CountryId): Factor[] {
  const s = g.s, f: Factor[] = [], put = (n: string, v: number) => { v = Math.round(v); if (v) f.push({ n, v }); }, P = s.c[c].profile, a = m.a, b = m.b;
  if (m.k !== 'apoio' && c === m.by) put('Propôs a pauta', 60); else if (m.by !== a) put('Relação com quem propôs', rel(g, c, m.by) * 0.12);
  if (m.k === 'sancao') {
    put('Cautela', -12); if (c === a) { put('Contra si mesmo', -120); return f; }
    put('Relação com o alvo', -rel(g, c, a!) * 0.4); put('Ameaça do alvo', (s.c[a!].threat - 15) * 0.4);
    if (treaty(g, 'ally', c, a!)) put('Aliado do alvo', -40); if (g.d.trade[c].includes(a!)) put('Comércio com o alvo', -12); put('Depende do alvo', -dependence(g, c, a!) * 60);
    if (warsOf(g, a!).length && warsOf(g, c).some((w) => sideOf(w, a!) && sideOf(w, a!) !== sideOf(w, c))) put('Em guerra com o alvo', 60);
  } else if (m.k === 'paz') {
    const w = warOf(g, m); if (!w) return f; const x = sideOf(w, c), lead = x === 'a' ? w.bar : -w.bar; put('Cansaço de guerras', 8); put('Perfil', P === 'dip' ? 10 : P === 'def' ? 6 : P === 'eco' ? 6 : P === 'exp' ? -10 : 0);
    if (x) put(lead > 0 ? 'Está ganhando a guerra' : 'Está perdendo a guerra', lead > 0 ? -30 - lead : 30 - lead);
    else { put('Simpatia por quem se defende', (rel(g, c, w.def) - rel(g, c, w.att)) * 0.2); put('Ameaça de quem atacou', s.c[w.att].threat * 0.2); if (treaty(g, 'ally', c, w.att)) put('Aliado de quem atacou', -20); }
  } else if (m.k === 'livre') {
    put('Cautela', -6); if (c === a) { put('Perderia o país', -120); return f; }
    put('Relação com quem ocupa', -rel(g, c, a!) * 0.35); put('Ameaça de quem ocupa', s.c[a!].threat * 0.4); put('Perfil', P === 'dip' ? 10 : P === 'def' ? 8 : P === 'exp' ? -8 : 0);
    if (treaty(g, 'ally', c, a!)) put('Aliado de quem ocupa', -40); if (C[c].cont === C[b!].cont) put('Mesma região', 6); if (owned(g, c).length) put('Também domina outros países', -16);
  } else if (m.k === 'armas') {
    put('Perfil', P === 'dip' ? 14 : P === 'def' ? 4 : P === 'eco' ? 12 : P === 'exp' ? -20 : 2); if (warsOf(g, c).length) put('Está em guerra', -30); if (g.d.rank.indexOf(c) < 15) put('Exército de potência', -12);
    let top = 0; for (const x of g.d.adj[c].keys()) top = Math.max(top, power(g, x)); put('Vizinho mais forte', clamp(Math.log2((top + 1) / (power(g, c) + 1)) * 3, -6, 10)); put('Guerras no mundo', Math.min(12, s.wars.length * 2) - 4);
  } else if (m.k === 'fundo') put('Nível de renda', [0, -16, -6, 6, 26, 32][C[c].inc] ?? 0), put('Perfil', P === 'dip' ? 10 : P === 'exp' ? -4 : 0);
  else {
    if (c === a) { put('Em causa própria', 120); return f; }
    put('Cautela', -16); put('Relação', rel(g, c, a!) * 0.4); put('Influência', infl(g, a!, c) * 0.4); if (treaty(g, 'ally', c, a!)) put('Aliado', 25); put('Ameaça', -s.c[a!].threat * 0.6); put('Confiança', (s.c[a!].trust - 60) * 0.2); if (g.d.rank.indexOf(c) < 12 && s.c[c].patron !== a) put('Potência rival', -12);
  }
  return f;
}
export function stance(g: Game, m: Motion, c: CountryId): Stand {
  if (c === g.s.player) { const s = m.mine ?? 0; return { v: s * 100, s, f: [{ n: 'Seu voto', v: s * 100 }] }; }
  const f = own(g, m, c), x = g.s.c[c], q = x.patron;
  if (q && q !== c) { const s = q === g.s.player ? m.mine ?? 0 : sideOfV(own(g, m, q).reduce((a, y) => a + y.v, 0) + (m.sway[q]?.[1] ?? 0)); if (s) f.push({ n: `Segue ${o(q)}`, v: s * (x.bond === 'vassal' ? 70 : 18) }); }
  const w = m.sway[c]; if (w) f.push({ n: `Campanha ${de(w[0])}`, v: w[1] });
  const v = f.reduce((a, y) => a + y.v, 0); return { v, s: sideOfV(v), f };
}
export interface Poll { of: Record<CountryId, Stand>; yes: number; no: number; abs: number; ok: boolean }
/** Como o mundo votaria hoje. */
export function poll(g: Game, m: Motion): Poll {
  const of: Poll['of'] = {}; let yes = 0, no = 0, abs = 0;
  for (const c of g.d.alive) { const x = (of[c] = stance(g, m, c)), v = votes(g, c); if (x.s > 0) yes += v; else if (x.s < 0) no += v; else abs += v; }
  return { of, yes, no, abs, ok: yes > no };
}

// ---------- campanha ----------
export const voteCost = (g: Game, c: CountryId) => 1 + Math.ceil(votes(g, c) / 2);
export const push = (g: Game, a: CountryId, c: CountryId) => Math.round(16 + infl(g, a, c) * 0.2);
/** Pedir o voto de c só é possível quando muda alguma coisa, e o jogador sabe disso antes de pagar. */
export function canAsk(g: Game, c: CountryId): string | null {
  const m = motion(g), p = g.s.player; if (!m) return 'Não há votação aberta';
  if (!m.mine) return 'Defina seu voto antes'; if (c === p) return 'É o seu país'; if (!g.s.c[c].alive) return 'O país não existe mais'; if (m.sway[c]) return 'Este país já recebeu um pedido';
  const v = stance(g, m, c).v, after = v + m.mine * push(g, p, c); if (sideOfV(v) === m.mine) return 'Já vota com você'; if (sideOfV(after) === sideOfV(v)) return 'O pedido não mudaria este voto';
  if (g.s.c[p].pi < voteCost(g, c)) return 'Pontos de influência insuficientes'; return null;
}
export function askVote(g: Game, c: CountryId): string | null {
  const e = canAsk(g, c); if (e) return e; const m = motion(g)!, p = g.s.player; g.s.c[p].pi -= voteCost(g, c); m.sway[c] = [p, m.mine! * push(g, p, c)]; return null;
}
/** Votos que mudariam com um pedido, os de melhor rendimento primeiro. */
export function swing(g: Game, P: Poll): { c: CountryId; to: Side; gain: number; cost: number }[] {
  const m = motion(g), p = g.s.player; if (!m?.mine) return [];
  return g.d.alive.filter((c) => c !== p && !m.sway[c] && P.of[c].s !== m.mine).map((c) => { const to = sideOfV(P.of[c].v + m.mine! * push(g, p, c)); return { c, to, gain: votes(g, c) * Math.abs(to - P.of[c].s), cost: voteCost(g, c) }; }).filter((x) => x.gain).sort((a, b) => b.gain / b.cost - a.gain / a.cost || b.gain - a.gain);
}
export function setVote(g: Game, v: Side): string | null {
  const m = motion(g); if (!m) return 'Não há votação aberta'; if (m.by === g.s.player && v !== 1) return 'Você propôs a pauta';
  if (Object.values(m.sway).some(([w, n]) => w === g.s.player && Math.sign(n) !== v)) return 'Você já pediu votos pelo outro lado'; m.mine = v; return null;
}

// ---------- propor ----------
export function canMove(g: Game, c: CountryId, m?: Item): string | null {
  const s = g.s, x = council(g);
  if (x.motion) return 'Já há uma votação em curso'; if (s.month < B.CON_FROM) return `O conselho se reúne a partir de ${dateOf(B.CON_FROM)}`; if (s.c[c].bond === 'vassal') return 'Vassalos não propõem pautas';
  const next = (x.movedAt ?? -99) + B.CON_WAIT; if (c === s.player && next > s.month) return `Você pode propor de novo em ${dateOf(next)}`;
  if (s.c[c].pi < B.CON_PI) return `Propor custa ${B.CON_PI} de influência`;
  return m ? fits(g, c, m) : null;
}
/** O que impede c de levar esta pauta, sem olhar custo nem prazo. */
function fits(g: Game, c: CountryId, m: Item): string | null {
  const s = g.s; if (m.a === c && (m.k === 'sancao' || m.k === 'livre')) return 'É o seu país'; if (m.k === 'apoio' && m.a !== c) return 'Só dá para propor a sua liderança';
  if (m.k === 'sancao' || m.k === 'livre') {
    if (treaty(g, 'ally', c, m.a!)) return 'Rompa a aliança antes'; if (treaty(g, 'nap', c, m.a!)) return 'Rompa o pacto de não agressão antes';
    if (s.c[c].patron === m.a) return 'Você segue este país'; if (s.c[m.a!]?.patron === c) return 'O país segue você';
  }
  if (m.k === 'paz') { const w = warOf(g, m); if (w && sideOf(w, c) === 'a') return 'Você está do lado que atacou: negocie a paz'; }
  return badItem(g, m);
}
/** Alvos possíveis de cada tipo de pauta para o jogador. */
export function items(g: Game, k: MotionKind): Item[] {
  const p = g.s.player, l: Item[] = k === 'sancao' ? g.d.rank.filter((c) => c !== p && (rel(g, p, c) < 0 || g.s.c[c].threat >= 20)).sort((a, b) => g.s.c[b].threat - g.s.c[a].threat || rel(g, p, a) - rel(g, p, b)).slice(0, 40).map((a) => ({ k, a }))
    : k === 'paz' ? g.s.wars.map((w) => ({ k, a: w.att, b: w.def, war: w.id })) : k === 'livre' ? g.d.rank.filter((c) => c !== p).flatMap((a) => owned(g, a).map((b) => ({ k, a, b }))).slice(0, 40) : k === 'apoio' ? [{ k, a: p }] : [{ k }];
  return l.filter((m) => !fits(g, p, m));
}
export const trial = (g: Game, m: Item, by: CountryId): Motion => ({ ...m, by, start: g.s.month, end: g.s.month + B.CON_TIME, sway: {}, ...(by === g.s.player ? { mine: 1 as const } : {}) });
function open(g: Game, m: Item, by: CountryId) {
  const x = council(g), p = g.s.player, q = (x.motion = trial(g, m, by)), hot = m.a === p || m.b === p; g.s.c[by].pi = Math.max(0, g.s.c[by].pi - B.CON_PI);
  if (m.k === 'sancao' || m.k === 'livre') motive(g, by, m.a!, -10, 'Pauta no conselho');
  event(g, 'politica', [...new Set([by, m.a ?? by, m.b ?? by])], `Conselho mundial: ${by === p ? 'você abre' : `proposta ${de(by)} abre`} a votação “${title(m)}”`, hot ? 70 : by === p ? 45 : 28); return q;
}
export function move(g: Game, c: CountryId, m: Item): string | null {
  const e = canMove(g, c, m); if (e) return e; open(g, m, c); if (c === g.s.player) { council(g).movedAt = g.s.month; tally(g, 'moved'); } return null;
}
/** A pauta que o mundo levanta sozinho: olha o que está acontecendo e evita repetir assunto. */
function agenda(g: Game): { m: Item; by: CountryId } | null {
  const s = g.s, log = council(g).log, top = g.d.rank.slice(0, 40).filter((c) => c !== s.player && s.c[c].bond !== 'vassal'), all: { m: Item; by: CountryId; u: number }[] = [];
  const add = (u: number, m: Item, by: CountryId | undefined) => { if (!by || fits(g, by, m)) return; for (const [i, l] of log.entries()) { if (l.k === m.k && i < 2) u -= 22; if (l.k === m.k && l.a === m.a && l.b === m.b && s.month - l.m < 36) u -= 45; } all.push({ m, by, u: u + rand(s) * 12 }); };
  for (const a of g.d.alive) {
    const t = s.c[a].threat; if (t >= B.CON_FEAR) add(20 + t * 0.6, { k: 'sancao', a }, top.find((c) => c !== a && rel(g, c, a) < -15 && !treaty(g, 'ally', c, a) && s.c[c].patron !== a));
    const l = owned(g, a); if (l.length) add(15 + t * 0.4 + Math.min(10, l.length * 3), { k: 'livre', a, b: [...l].sort((x, y) => C[y].gdp[0] - C[x].gdp[0])[0] }, top.find((c) => c !== a && rel(g, c, a) < 0 && !treaty(g, 'ally', c, a)));
  }
  for (const w of s.wars) { const age = s.month - w.start; if (age >= B.CON_WAR) add(22 + Math.min(18, age) + Math.min(14, ((g.d.e[w.att] + g.d.e[w.def]) / g.d.total) * 120), { k: 'paz', a: w.att, b: w.def, war: w.id }, top.find((c) => !sideOf(w, c) && s.c[c].profile !== 'exp' && rel(g, c, w.def) > rel(g, c, w.att))); }
  add(16 + s.wars.length * 4, { k: 'armas' }, top.find((c) => s.c[c].profile === 'dip' && !warsOf(g, c).length)); add(crisisOf(g) ? 34 : 22, { k: 'fundo' }, top.find((c) => C[c].inc >= 3));
  const lead = top.slice(0, 12).filter((c) => s.c[c].mandate >= 20).sort((a, b) => s.c[b].mandate - s.c[a].mandate)[0]; if (lead) add(14 + s.c[lead].mandate * 0.4, { k: 'apoio', a: lead }, lead);
  return all.sort((a, b) => b.u - a.u)[0] ?? null;
}
/** No meio da campanha, quem propôs e quem é alvo correm atrás de votos. */
function lobby(g: Game, m: Motion) {
  const p = g.s.player, foe = m.k === 'sancao' || m.k === 'livre' || m.k === 'paz' ? m.a : undefined;
  for (const [who, side] of [[m.by, 1], [foe, -1]] as [CountryId | undefined, 1 | -1][]) {
    if (!who || who === p || !g.s.c[who].alive) continue; const P = poll(g, m); if ((side > 0) === P.ok && Math.abs(P.yes - P.no) > 12) continue;
    let n = 0; for (const c of [...g.d.alive].sort((a, b) => votes(g, b) - votes(g, a))) {
      if (n >= 5 || g.s.c[who].pi < voteCost(g, c)) break; if (c === p || c === who || m.sway[c] || c === m.by || c === foe || P.of[c].s === side) continue;
      const w = push(g, who, c); if (sideOfV(P.of[c].v + side * w) === P.of[c].s) continue; g.s.c[who].pi -= voteCost(g, c); m.sway[c] = [who, side * w]; n++;
    }
  }
}

// ---------- votação e ordens ----------
const RAISE = (g: Game, c: CountryId, v: number) => { g.s.c[c].mandate = clamp(g.s.c[c].mandate + v, 0, B.V_MANDATE); };
function ban(g: Game, a: CountryId) { const x = council(g); x.laws = x.laws.filter((l) => !(l.k === 'sancao' && l.a === a)); x.laws.push({ k: 'sancao', a, until: g.s.month + B.CON_BAN }); }
function decide(g: Game, m: Motion) {
  const s = g.s, x = council(g), p = s.player, P = poll(g, m), touch = [m.by, m.a, m.b].includes(p), ids = [...new Set([m.by, m.a ?? m.by, m.b ?? m.by])];
  x.log.unshift({ k: m.k, a: m.a, b: m.b, by: m.by, m: s.month, yes: P.yes, no: P.no, mine: m.mine ?? 0 }); x.log.length = Math.min(x.log.length, 12);
  event(g, 'politica', ids, `Conselho mundial ${P.ok ? 'aprova' : 'rejeita'} “${title(m)}”, ${P.yes} a ${P.no}`, touch ? 65 : 32);
  if (m.mine && m.by !== p) { // o voto do jogador fica na memória de quem se envolveu
    const y = m.mine, W = 'Voto no conselho'; motive(g, p, m.by, y * (m.k === 'apoio' ? 8 : 4), W);
    if (m.a && m.a !== m.by && m.a !== p) motive(g, p, m.a, y * (m.k === 'paz' ? -5 : -8), W); if (m.b && m.k === 'paz' && m.b !== m.by && m.b !== p) motive(g, p, m.b, y * 5, W);
  }
  if (!P.ok) { if (m.k === 'apoio') RAISE(g, m.by, -2); return; }
  RAISE(g, m.by, m.k === 'apoio' ? (m.by === p ? B.CON_LEAD : B.CON_LEAD / 2) : 2); if (m.by === p) tally(g, 'motion');
  if (m.k === 'sancao') ban(g, m.a!); else if (m.k === 'armas' || m.k === 'fundo') x.laws.push({ k: m.k, until: s.month + B.CON_LAW });
  else if (m.k === 'paz' || m.k === 'livre') x.orders.push({ k: m.k, who: m.a!, b: m.b!, war: m.war, until: s.month + (m.a === p ? 2 : 1) });
}
export const orderText = (r: Order_) => (r.k === 'paz' ? `parar a guerra contra ${o(r.b)}` : `devolver a independência ${ao(r.b)}`);
export const liveOrder = (g: Game, r: Order_) => g.s.c[r.who].alive && !badItem(g, { k: r.k, a: r.who, b: r.b, war: r.war });
const drop = (g: Game, r: Order_) => { const x = council(g); x.orders = x.orders.filter((y) => y !== r); };
export function obey(g: Game, r: Order_): string | null {
  const s = g.s, x = s.c[r.who]; if (!council(g).orders.includes(r) || !liveOrder(g, r)) { drop(g, r); return 'A ordem perdeu o sentido'; } drop(g, r);
  if (r.k === 'paz') applyTerm(g, warOf(g, r)!, r.who, 'white');
  else if (s.c[r.b].alive) { setPatron(g, r.b, null, null); delete s.infl[r.who + '>' + r.b]; stir(); event(g, 'politica', [r.b, r.who], `Independência ${de(r.b)} por ordem do conselho mundial`, 50); }
  else { revive(g, r.b, r.who); event(g, 'politica', [r.b, r.who], `Independência ${de(r.b)} por ordem do conselho mundial`, 60); }
  x.trust = Math.min(100, x.trust + 6); x.threat = Math.max(0, x.threat - 8); return null;
}
export function defy(g: Game, r: Order_): string | null {
  const x = g.s.c[r.who]; if (!council(g).orders.includes(r)) return 'A ordem perdeu o sentido'; drop(g, r); if (!liveOrder(g, r)) return 'A ordem perdeu o sentido';
  ban(g, r.who); x.trust = Math.max(0, x.trust - 10); x.threat = Math.min(100, x.threat + 6);
  event(g, 'politica', [r.who, r.b], `Desafio ${de(r.who)} ao conselho mundial: sanções por ${B.CON_BAN} meses`, r.who === g.s.player ? 60 : 40); return null;
}
/** Potência que está ganhando paga para ver; os outros obedecem. */
function proud(g: Game, r: Order_) { const w: War | undefined = r.k === 'paz' ? warOf(g, r) : undefined, share = g.d.e[r.who] / g.d.total, v = council(g).log.find((l) => l.k === r.k && l.a === r.who && l.b === r.b); return w ? w.bar > 12 && (share > 0.02 || w.bar > 55) : share > 0.02 || (g.s.c[r.who].profile === 'exp' && !!v && v.yes < v.no * 1.35); }
export const myOrders = (g: Game) => (g.s.council?.orders ?? []).filter((r) => r.who === g.s.player && liveOrder(g, r));

export function councilStep(g: Game) {
  const s = g.s, x = council(g), p = s.player;
  for (const r of [...x.orders]) { if (!liveOrder(g, r)) { drop(g, r); continue; } if (r.who === p) { if (r.until <= s.month) defy(g, r); } else if (r.until <= s.month) (proud(g, r) ? defy : obey)(g, r); }
  for (const l of x.laws) if (l.until <= s.month) event(g, 'politica', l.a ? [l.a] : [], l.k === 'sancao' ? `Fim das sanções mundiais contra ${o(l.a!)}` : `Fim da regra do conselho: ${title(l).toLowerCase()}`, l.a === p ? 45 : 15);
  x.laws = x.laws.filter((l) => l.until > s.month && (!l.a || s.c[l.a].alive));
  const m = x.motion;
  if (m) {
    if (!s.c[m.by].alive || badItem(g, m)) { delete x.motion; x.again = s.month + 2; return; }
    if (s.month >= m.end) { delete x.motion; x.again = s.month + B.CON_REST; decide(g, m); } else if (s.month === m.start + 1) lobby(g, m);
  } else if (s.month >= x.again) { const q = agenda(g); if (q) open(g, q.m, q.by); else x.again = s.month + 2; }
}
