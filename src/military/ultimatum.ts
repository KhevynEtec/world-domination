// Ultimato: a crise antes da guerra. Um país exige algo, o mundo escolhe lados por alguns meses, e alguém cede, recua ou luta.
import { B, PROFILE } from '../core/balance';
import { type Game, atWar, event, key, motive, refresh, rel, tally, treaty, warsOf } from '../core/game';
import { PROV, provOwner } from '../core/provinces';
import { clamp, rand } from '../core/rng';
import { dread } from '../politics/doctrines';
import { ao, de, o } from '../core/text';
import type { CountryId, Factor, Offer, Ult, UltWant, Verdict } from '../core/types';
import { C } from '../core/world';
import { infl, setPatron, sign, votes } from '../politics/politics';
import { cede, cost, worth } from './cession';
import { canDeclare, captives, declareWar, forecast, justification, reach, revive } from './war';

type Side = 'a' | 'b';
export const ultsOf = (g: Game) => (g.s.ults ?? []).filter((u) => g.s.c[u.a].alive && g.s.c[u.b].alive);
/** Ultimato em que o país é uma das partes ou tomou lado. */
export const ultWith = (g: Game, c: CountryId) => ultsOf(g).find((u) => u.a === c || u.b === c) ?? ultsOf(g).find((u) => u.sa.includes(c) || u.sb.includes(c));
export const ultBetween = (g: Game, x: CountryId, y: CountryId) => ultsOf(g).find((u) => (u.a === x && u.b === y) || (u.a === y && u.b === x));

// ---------- exigências ----------
export const WANT_NAME: Record<UltWant, string> = { prov: 'Província', money: 'Indenização', free: 'Libertar', vassal: 'Vassalo' };
/** Províncias que dá para exigir: as que eram suas e as da divisa ou do litoral, menos a capital e as grandes demais. */
export function wantedProvs(g: Game, a: CountryId, b: CountryId): string[] {
  const all = g.d.own[b].filter((t) => PROV[t]?.of === a), r = reach(g, a, b);
  if (r) for (const t of g.d.own[b]) for (const p of Object.values(PROV_BY[t] ?? {})) if (!p.seat && provOwner(g.s, p.id) === b && (p.out.some((x) => g.s.t[x]?.owner === a) || p.nb.some((x) => provOwner(g.s, x) === a) || (r.kind === 'sea' && !!p.sea)) && cost(g, b, [p.id]) <= B.ULT_PROV) all.push(p.id);
  return [...new Set(all)].sort((x, y) => +(PROV[y].of === a) - +(PROV[x].of === a) || worth(g, y) - worth(g, x) || (x < y ? -1 : 1));
}
const PROV_BY: Record<string, (typeof PROV)[string][]> = {}; for (const p of Object.values(PROV)) (PROV_BY[p.of] ??= []).push(p);
/** Por que `a` não pode dar um ultimato a `b` agora, seja qual for a exigência. */
export function canUlt(g: Game, a: CountryId, b: CountryId): string | null {
  const s = g.s, no = canDeclare(g, a, b); if (no) return no;
  if (warsOf(g, a).length) return 'Termine a guerra atual antes';
  if (ultsOf(g).some((u) => u.a === a || u.b === a)) return 'Já há um ultimato seu em curso';
  if (ultsOf(g).some((u) => u.a === b || u.b === b)) return 'O país já responde a um ultimato';
  const wait = (s.c[a].ultAt ?? -99) + B.ULT_GAP - s.month; if (wait > 0) return `Novo ultimato em ${wait} ${wait > 1 ? 'meses' : 'mês'}`;
  if (s.c[a].pi < B.ULT_PI) return `Exige ${B.ULT_PI} pontos de influência`;
  return null;
}
export function canWant(g: Game, a: CountryId, b: CountryId, want: UltWant, prov?: string): string | null {
  const s = g.s, p = s.c[b].patron;
  if (want === 'prov') { const l = wantedProvs(g, a, b); return !l.length ? 'Nenhuma província ao seu alcance' : prov && !l.includes(prov) ? 'Essa província não pode ser exigida' : null; }
  if (want === 'money') return treaty(g, 'reparation', a, b) ? 'Já há indenização em curso' : null;
  if (want === 'free') return captives(g, b).length ? null : 'Não há territórios conquistados';
  return p ? 'O país já segue uma potência' : g.d.e[b] > g.d.e[a] * B.ULT_VASSAL ? 'País grande demais para aceitar isso sem guerra' : null;
}
/** Texto da exigência, para vir depois de "exige": "Pará". */
export const wantText = (u: Pick<Ult, 'want' | 'prov'>) => (u.want === 'prov' ? PROV[u.prov!].name : u.want === 'money' ? '15% da receita por 24 meses' : u.want === 'vassal' ? 'que o país vire vassalo' : 'a libertação dos países conquistados');

// ---------- lados ----------
const sides = (u: Ult, k: Side) => (k === 'a' ? { c: u.a, foe: u.b, mine: u.sa, other: u.sb } : { c: u.b, foe: u.a, mine: u.sb, other: u.sa });
/** Por que `x` não pode apoiar um lado. `joined`: confere de novo quem já apoia. */
export function canBack(g: Game, u: Ult, k: Side, x: CountryId, joined = false): string | null {
  const s = g.s, X = s.c[x], { c, foe, mine, other } = sides(u, k); if (!X.alive || x === c || x === foe) return 'É parte do ultimato';
  if (!joined && (mine.includes(x) || other.includes(x))) return 'Já escolheu um lado';
  if (!joined && mine.length >= B.MAX_ALLIES) return `Limite de ${B.MAX_ALLIES} apoios por lado`;
  for (const f of [foe, ...other]) if (X.patron === f || s.c[f].patron === x || treaty(g, 'ally', x, f)) return 'Tem laços com o outro lado';
  if (treaty(g, 'nap', x, foe) || treaty(g, 'truce', x, foe)) return 'Tem pacto ou trégua com o outro lado';
  if (X.bond === 'vassal' && X.patron !== c) return 'É vassalo de outro país';
  if (atWar(g, x, foe) || [c, ...mine].some((y) => y !== x && atWar(g, x, y))) return 'Está em guerra com um dos envolvidos';
  if (warsOf(g, x).length >= 2 || X.exh > 60 || X.insolv) return 'Sem condições de lutar';
  if (k === 'a' && !(g.d.adj[c].get(x) === 'land' && g.d.adj[c].get(foe) === 'land') && !reach(g, x, foe)) return 'Fora de alcance';
  return null;
}
/** O que leva `x` a apoiar um lado contra o outro. */
export function backVerdict(g: Game, u: Ult, k: Side, x: CountryId): Verdict {
  const { c, foe } = sides(u, k), s = g.s, f: Factor[] = [
    { n: 'Cautela', v: -25 }, { n: `Relação com ${o(c)}`, v: Math.round(rel(g, x, c) * 0.5) }, { n: `Relação com ${o(foe)}`, v: -Math.round(rel(g, x, foe) * 0.4) },
    { n: 'Aliança', v: treaty(g, 'ally', x, c) ? 30 : 0 }, { n: 'Liderança', v: s.c[x].patron === c || s.c[c].patron === x ? 30 : 0 }, { n: `Influência ${de(c)}`, v: Math.round(infl(g, c, x) * 0.35) },
    { n: `Medo ${de(foe)}`, v: Math.round(s.c[foe].threat * 0.4) }, { n: `Medo ${de(c)}`, v: -Math.round(s.c[c].threat * 0.4) },
    { n: 'Distância', v: g.d.adj[x].has(c) || g.d.adj[x].has(foe) || C[x].cont === C[foe].cont ? 0 : -15 }, { n: 'Cansaço de guerra', v: -Math.round(s.c[x].exh * 0.3) - (warsOf(g, x).length ? 20 : 0) },
  ].filter((y) => y.v);
  return { score: f.reduce((a, y) => a + y.v, 0), factors: f };
}
export const askCost = (g: Game, x: CountryId) => 3 + Math.ceil(votes(g, x) / 2);
/** Quem poderia apoiar este lado, do mais disposto ao menos. */
export function backers(g: Game, u: Ult, k: Side): { x: CountryId; v: Verdict }[] {
  const { c, foe } = sides(u, k), pool = new Set<CountryId>([...g.d.adj[c].keys(), ...g.d.adj[foe].keys(), ...g.d.rank.slice(0, 15)]);
  for (const t of g.s.treaties) if (t.t === 'ally') { if (t.a === c) pool.add(t.b); if (t.b === c) pool.add(t.a); }
  for (const y of g.d.alive) if (g.s.c[y].patron === c) pool.add(y); if (g.s.c[c].patron) pool.add(g.s.c[c].patron!);
  return [...pool].filter((x) => x !== g.s.player && !canBack(g, u, k, x)).map((x) => ({ x, v: backVerdict(g, u, k, x) })).sort((p, q) => q.v.score - p.v.score || (p.x < q.x ? -1 : 1));
}
function back(g: Game, u: Ult, k: Side, x: CountryId) {
  const { c, foe, mine } = sides(u, k); mine.push(x); motive(g, x, c, 8, 'Apoio em ultimato'); motive(g, x, foe, -15, 'Apoiou o outro lado');
  event(g, 'politica', [x, c, foe], `Apoio ${de(x)} ${ao(c)} no ultimato ${k === 'a' ? `contra ${o(foe)}` : `${de(foe)}`}`, 35);
}
/** O jogador ou uma IA pede apoio a alguém. */
export function askBack(g: Game, id: number, by: CountryId, x: CountryId): string | null {
  const u = ultsOf(g).find((y) => y.id === id); if (!u || (u.a !== by && u.b !== by)) return 'O ultimato já terminou';
  const k: Side = u.a === by ? 'a' : 'b', no = canBack(g, u, k, x), n = askCost(g, x); if (no) return no;
  if (g.s.c[by].pi < n) return `Exige ${n} pontos de influência`;
  const v = backVerdict(g, u, k, x).score; if (v < 0) return `Recusaria: faltam ${-v} pontos`;
  g.s.c[by].pi -= n; back(g, u, k, x); return null;
}
/** Resposta do jogador quando dois outros países disputam e pedem que ele escolha. */
export function answerSide(g: Game, x: Offer, k: Side | null): string | null {
  const p = g.s.player, u = ultsOf(g).find((y) => y.id === x.ult); g.s.offers = g.s.offers.filter((y) => y.id !== x.id); if (!u) return null;
  if (!k) { for (const c of [u.a, u.b]) if (treaty(g, 'ally', p, c) || g.s.c[c].patron === p) motive(g, p, c, -12, 'Ficou de fora'); return null; }
  const no = canBack(g, u, k, p); if (no) return no; back(g, u, k, p); return null;
}

// ---------- quem cede ----------
/** Força de `a` sobre `b`, contando os apoios. */
export const balance = (g: Game, u: Pick<Ult, 'a' | 'b' | 'sa' | 'sb'>) => forecast(g, u.a, u.b, u.sa, u.sb);
const PRIDE: Record<string, number> = { exp: -14, def: -6, equ: 0, eco: 8, dip: 8 };
export function yieldVerdict(g: Game, u: Pick<Ult, 'a' | 'b' | 'sa' | 'sb' | 'want' | 'prov'>): Verdict {
  const s = g.s, t = s.c[u.b], loss = u.want === 'prov' ? 16 + (PROV[u.prov!].of === u.a ? 0 : 180 * cost(g, u.b, [u.prov!])) : u.want === 'money' ? 16 : u.want === 'free' ? 30 : 72;
  const f: Factor[] = [
    { n: 'Força contra ele', v: Math.round(clamp(Math.log2(Math.max(0.05, balance(g, u).ratio)) * 28, -60, 75)) }, { n: 'O que perderia', v: -Math.round(loss) },
    { n: 'Jeito do governo', v: PRIDE[t.profile] }, { n: 'Cansaço de guerra', v: Math.round(t.exh * 0.3) + (warsOf(g, u.b).length ? 15 : 0) }, { n: 'País instável', v: Math.round(Math.max(0, 50 - t.stab) * 0.4) }, { n: 'Relação', v: Math.round(rel(g, u.a, u.b) * 0.1) },
  ].filter((y) => y.v);
  return { score: f.reduce((a, y) => a + y.v, 0), factors: f };
}
/** Faixa mostrada: parte da decisão (`grit`) fica escondida, e é aí que mora o blefe. */
export const yieldText = (score: number) => (score >= B.ULT_GRIT ? { t: 'Deve ceder', lvl: 3 } : score > -B.ULT_GRIT ? { t: 'Pode ceder ou não', lvl: 2 } : { t: 'Deve recusar', lvl: 1 });

// ---------- começo e fim ----------
export function giveUlt(g: Game, a: CountryId, b: CountryId, want: UltWant, prov?: string): string | null {
  const no = canUlt(g, a, b) ?? canWant(g, a, b, want, prov); if (no) return no;
  if (want === 'prov' && !prov) return 'Escolha a província';
  const s = g.s, fair = justification(g, a, b) || (want === 'prov' && PROV[prov!].of === a), u: Ult = { id: s.nextId++, a, b, want, start: s.month, end: s.month + B.ULT_MONTHS, sa: [], sb: [], grit: Math.round((rand(s) * 2 - 1) * B.ULT_GRIT) }; if (want === 'prov') u.prov = prov;
  s.c[a].pi -= B.ULT_PI; s.c[a].ultAt = s.month; if (!fair) s.c[a].threat = Math.min(100, s.c[a].threat + 3);
  (s.ults ??= []).push(u); motive(g, a, b, -20, 'Ultimato');
  event(g, 'politica', [a, b], `Ultimato ${de(a)} ${ao(b)}: exige ${wantText(u)}`, 58); return null;
}
const close = (g: Game, u: Ult) => { g.s.ults = (g.s.ults ?? []).filter((x) => x !== u); g.s.offers = g.s.offers.filter((x) => x.ult !== u.id); };
/** O alvo aceita: a exigência vale na hora e abre trégua. */
export function yieldUlt(g: Game, u: Ult) {
  const s = g.s, { a, b } = u, A = s.c[a], T = s.c[b], fear = (v: number) => { A.threat = clamp(A.threat + v * (v > 0 ? dread(g, a) : 1), 0, 100); }; if (a === s.player) tally(g, 'ult'); close(g, u); refresh(g);
  event(g, 'paz', [b, a, ...u.sa, ...u.sb], `Ultimato aceito ${pela(b)}: ${u.want === 'prov' ? `${PROV[u.prov!].name} passa ${ao(a)}` : u.want === 'money' ? `indenização ${ao(a)}` : u.want === 'vassal' ? `país vira vassalo ${de(a)}` : 'países conquistados voltam a ser livres'}`, 62);
  if (u.want === 'prov' && provOwner(s, u.prov!) === b) cede(g, a, b, [], { [u.prov!]: a }, true);
  if (u.want === 'money') { if (!treaty(g, 'reparation', a, b)) sign(g, 'reparation', a, b, 24); fear(3); }
  if (u.want === 'vassal') { setPatron(g, b, a, 'vassal'); s.infl[key(a, b)] = Math.max(60, infl(g, a, b)); fear(12); }
  if (u.want === 'free') { for (const c of captives(g, b)) { revive(g, c, b); motive(g, a, c, 50, 'Libertador'); } fear(-15); }
  if (!treaty(g, 'truce', a, b)) sign(g, 'truce', a, b, B.TRUCE);
  A.stab = Math.min(100, A.stab + 3); T.stab = Math.max(0, T.stab - (u.want === 'vassal' ? 4 : 7)); refresh(g);
}
const pela = (c: CountryId) => { const x = de(c); return x.startsWith('de ') ? 'por ' + x.slice(3) : 'pel' + x.slice(1); };
/** Quem exigiu desiste: perde a face, e o alvo sai mais forte. */
export function dropUlt(g: Game, u: Ult) {
  const s = g.s, A = s.c[u.a], T = s.c[u.b]; close(g, u); A.stab = Math.max(0, A.stab - 6); A.trust = Math.max(0, A.trust - 8); T.stab = Math.min(100, T.stab + 4); T.pi = Math.min(40, T.pi + 3);
  for (const x of u.sa) motive(g, u.a, x, -8, 'Recuou de um ultimato'); event(g, 'paz', [u.a, u.b, ...u.sa, ...u.sb], `Ultimato abandonado: recuo ${de(u.a)} diante ${de(u.b)}`, 50);
}
/** Recusado: quem exigiu vai à guerra com quem o apoia. */
export function strike(g: Game, u: Ult): string | null {
  const no = canDeclare(g, u.a, u.b); if (no) return no; refresh(g);
  const sa = u.sa.filter((x) => !canBack(g, u, 'a', x, true)), sb = u.sb.filter((x) => !canBack(g, u, 'b', x, true)), e = declareWar(g, u.a, u.b, 'Ultimato recusado', sa, sb); if (!e) { close(g, u); g.s.c[u.a].threat = Math.min(100, g.s.c[u.a].threat + 4); } return e;
}

// ---------- o mês ----------
export function ultStep(g: Game) {
  const s = g.s, p = s.player;
  for (const u of [...(s.ults ?? [])]) {
    const { a, b } = u, A = s.c[a], T = s.c[b];
    if (!A.alive || !T.alive || atWar(g, a, b) || A.patron === b || T.patron === a || treaty(g, 'nap', a, b) || treaty(g, 'ally', a, b) || treaty(g, 'truce', a, b) || (u.want === 'prov' && provOwner(s, u.prov!) !== b) || (u.want === 'free' && !captives(g, b).length)) { close(g, u); continue; } // o mundo mudou: a exigência perdeu o sentido
    u.sa = u.sa.filter((x) => !canBack(g, u, 'a', x, true)); u.sb = u.sb.filter((x) => !canBack(g, u, 'b', x, true));
    if (u.ready) { if (s.month > u.ready) dropUlt(g, u); continue; } // recusado: espera o jogador, e calar é recuar
    if (s.month === u.start) continue;
    for (const k of ['b', 'a'] as const) for (const { x, v } of backers(g, u, k).slice(0, 2)) if (v.score >= (k === 'b' ? 10 : 16) && v.score > backVerdict(g, u, k === 'a' ? 'b' : 'a', x).score && rand(s) < 0.6 && !canBack(g, u, k, x)) back(g, u, k, x);
    side(g, u);
    const r = balance(g, u).ratio, score = b === p ? -99 : yieldVerdict(g, u).score + u.grit;
    if (score >= (s.month >= u.end ? 0 : 40)) { yieldUlt(g, u); continue; }
    if (a !== p && r < 0.85) { dropUlt(g, u); continue; } // o blefe não colou
    if (s.month < u.end) continue;
    if (a === p) { u.ready = s.month + 2; event(g, 'politica', [b, a], `Ultimato recusado ${pela(b)}`, 60); continue; }
    if (r < PROFILE[A.profile].minR * 0.85 || strike(g, u)) dropUlt(g, u);
  }
}
/** Chama o jogador a escolher um lado quando a disputa é de um aliado, protegido ou vizinho. */
function side(g: Game, u: Ult) {
  const s = g.s, p = s.player, P = s.c[p]; if (u.asked || [u.a, u.b, ...u.sa, ...u.sb].includes(p) || !P.alive) return; u.asked = 1;
  const bond = [u.b, u.a].find((c) => treaty(g, 'ally', p, c) || s.c[c].patron === p || P.patron === c), near = g.d.adj[p].has(u.b) || g.d.adj[p].has(u.a);
  if (!bond && (!near || s.month - (P.sideAt ?? -99) < B.ULT_SIDE)) return; if (canBack(g, u, 'a', p) && canBack(g, u, 'b', p)) return;
  P.sideAt = s.month; s.offers.push({ id: s.nextId++, t: 'side', from: bond ?? u.b, on: bond === u.a ? u.b : u.a, until: u.end - 1, ult: u.id });
}
/** O que uma IA exigiria deste vizinho. */
export function aiWant(g: Game, a: CountryId, b: CountryId): { want: UltWant; prov?: string } {
  const l = wantedProvs(g, a, b); if (l.length && (PROV[l[0]].of === a || g.s.c[a].profile === 'exp')) return { want: 'prov', prov: l[0] };
  return g.s.c[a].profile === 'exp' && !canWant(g, a, b, 'vassal') ? { want: 'vassal' } : { want: 'money' };
}
