// Espionagem: operações secretas com custo, chance e preço de ser pego. O resultado chega meses depois.
import { B } from '../core/balance';
import { type Game, alliesOf, atWar, close, comrades, event, key, motive, reconcile, rel, stir, tally, treaty, warsOf } from '../core/game';
import { clamp, rand } from '../core/rng';
import { de, em, o } from '../core/text';
import type { CountryId, Factor, Profile, Spy, SpyKind, Ult } from '../core/types';
import { ledger } from '../economy/economy';
import { PROFILE } from '../core/balance';
import { balance, yieldVerdict } from '../military/ultimatum';
import { justification } from '../military/war';
import { has } from './doctrines';
import { infl } from './politics';
import { place, rebelsOf } from './rebels';

export interface SpyDef { name: string; desc: string; pi: number; cr: number; base: number; months: number } // cr em meses de receita
export const SPY: Record<SpyKind, SpyDef> = {
  verdade: { name: 'Descobrir intenções', desc: 'Por 12 meses você sabe se o país blefa em ultimatos e se tem motivo e força contra você.', pi: 5, cr: 0.2, base: 72, months: 1 },
  sabotar: { name: 'Sabotar obras', desc: 'Atrasa as obras e as entregas militares em 5 meses, queima metade das peças em estoque e abala a estabilidade.', pi: 7, cr: 0.5, base: 58, months: B.SPY_MONTHS },
  motivo: { name: 'Achar um motivo', desc: 'Provas contra o país: por 18 meses, você pode declarar guerra a ele sem perder estabilidade nem confiança.', pi: 9, cr: 0.5, base: 52, months: B.SPY_MONTHS },
  golpe: { name: 'Apoiar um golpe', desc: 'Tira 14 de estabilidade. Se ela ficar abaixo de 35, o governo cai e o novo é amigo seu.', pi: 14, cr: 1.2, base: 40, months: B.SPY_MONTHS + 1 },
  armar: { name: 'Armar rebeldes', desc: 'Onde já existe uma rebelião, ela ganha 30 pontos de força. Com 100, o lugar se liberta.', pi: 8, cr: 0.7, base: 56, months: B.SPY_MONTHS },
};
export const SPIES = Object.keys(SPY) as SpyKind[];
export const COUP_MAX = 55, COUP_FALL = 35;
export const spyCost = (g: Game, a: CountryId, k: SpyKind) => Math.max(1, Math.round(ledger(g, a).revenue * SPY[k].cr));
export const agents = (g: Game, a: CountryId) => (has(g, a, 'sombra') ? 2 : 1);
export const opsOf = (g: Game, a: CountryId) => (g.s.spies ?? []).filter((x) => x.a === a);
/** `a` conhece as intenções de `b`. */
export const knows = (g: Game, a: CountryId, b: CountryId) => (g.s.intel?.[key(a, b)] ?? 0) > g.s.month;
/** Por que `a` não pode espionar `b`, seja qual for a operação. */
export function canSend(g: Game, a: CountryId, b: CountryId): string | null {
  const s = g.s, n = opsOf(g, a).length, alert = (s.proof?.[key(b, a)] ?? 0) - B.PROOF + B.SPY_WAIT - s.month;
  if (a === b) return 'É o seu país'; if (!s.c[b].alive) return 'País conquistado';
  if (treaty(g, 'ally', a, b)) return 'É seu aliado'; if (s.c[b].patron === a) return 'O país já segue você'; if (comrades(g, a, b)) return 'Luta ao seu lado em uma guerra';
  if (alert > 0) return `Um espião seu foi pego: o país está em alerta por ${alert} ${alert > 1 ? 'meses' : 'mês'}`;
  if (opsOf(g, a).some((x) => x.b === b)) return 'Já há um espião neste país';
  if (n >= agents(g, a)) return n > 1 ? 'Seus dois espiões estão em missão' : 'Seu espião já está em missão';
  return null;
}
export function canSpy(g: Game, a: CountryId, b: CountryId, k: SpyKind): string | null {
  const s = g.s, no = canSend(g, a, b); if (no) return no;
  if (k === 'verdade' && knows(g, a, b)) return 'Você já conhece as intenções deste país';
  if (k === 'motivo') { if (atWar(g, a, b)) return 'Vocês já estão em guerra'; const j = justification(g, a, b); if (j) return `Você já tem motivo: ${j.toLowerCase()}`; }
  if (k === 'golpe' && s.c[b].stab >= COUP_MAX) return `País firme demais: só com estabilidade abaixo de ${COUP_MAX}`;
  if (k === 'armar' && !rebelsOf(g, b).length) return 'Não há rebelião neste país';
  if (s.c[a].pi < SPY[k].pi) return `Exige ${SPY[k].pi} pontos de influência`;
  return s.c[a].treasury < spyCost(g, a, k) ? 'Tesouro insuficiente' : null;
}
/** Chance de dar certo (10 a 90) com as parcelas. */
export function spyOdds(g: Game, a: CountryId, b: CountryId, k: SpyKind) {
  const f: Factor[] = [
    { n: 'Tipo de operação', v: SPY[k].base }, { n: 'Sua influência no país', v: Math.round(infl(g, a, b) * 0.2) }, { n: g.s.c[b].stab < 55 ? 'País instável' : 'País estável', v: Math.round((55 - g.s.c[b].stab) * 0.35) },
    { n: 'Tamanho do país', v: -Math.round(clamp(Math.log2((g.d.e[b] + 1) / (g.d.e[a] + 1)) * 3, -10, 14)) }, { n: 'Fronteira comum', v: g.d.adj[a].has(b) ? 5 : 0 },
    { n: 'Seu serviço secreto', v: has(g, a, 'sombra') ? 15 : 0 }, { n: 'Sua Voz do mundo', v: has(g, a, 'dialogo') ? -15 : 0 }, { n: 'Serviço secreto deles', v: has(g, b, 'sombra') ? -12 : 0 },
  ].filter((x) => x.v);
  const p = clamp(f.reduce((s, x) => s + x.v, 0), 10, 90);
  return { p, risk: Math.round((100 - p) * FAIL + p * CLEAN), factors: f };
}
const FAIL = 0.6, CLEAN = 0.12; // ser pego quando falha e quando dá certo
export function sendSpy(g: Game, a: CountryId, b: CountryId, k: SpyKind): string | null {
  const no = canSpy(g, a, b, k); if (no) return no; const s = g.s;
  s.c[a].pi -= SPY[k].pi; s.c[a].treasury -= spyCost(g, a, k); (s.spies ??= []).push({ id: s.nextId++, a, b, k, end: s.month + SPY[k].months }); return null;
}
const MOODS: Profile[] = ['exp', 'equ', 'eco', 'dip', 'def'];
function hit(g: Game, x: Spy) {
  const s = g.s, { a, b, k } = x, T = s.c[b], p = s.player, news = (txt: string, w = 55) => { if (a === p || b === p) event(g, 'politica', b === p ? [b] : [a, b], txt, w); };
  if (k === 'verdade') { (s.intel ??= {})[key(a, b)] = s.month + B.INTEL; if (a === p) news(`Espião ${em(b)}: você conhece as intenções do governo`); }
  if (k === 'motivo') { (s.proof ??= {})[key(a, b)] = s.month + B.PROOF; if (a === p) news(`Espião ${em(b)}: provas em mãos, o mundo aceitaria uma guerra`); }
  if (k === 'sabotar') {
    for (const y of s.projects) if (y.c === b) y.end += 5; for (const y of T.queue) y.month += 5; T.ind *= 0.5; T.stab = Math.max(0, T.stab - 3);
    news(b === p ? 'Sabotagem: obras e entregas militares atrasam 5 meses, e ninguém assume a culpa' : `Sabotagem ${em(b)}: obras e entregas militares atrasam 5 meses`, b === p ? 75 : 55);
  }
  if (k === 'armar') { const r = rebelsOf(g, b).sort((y, z) => z.v - y.v)[0]; if (r) { r.v = Math.min(99, r.v + 30); news(b === p ? `Armas estrangeiras chegam aos rebeldes: rebelião em ${place(r.t)} ganha força` : `Rebeldes armados em ${place(r.t)}: a rebelião ganha força`, b === p ? 80 : 55); } }
  if (k === 'golpe') {
    T.stab = Math.max(0, T.stab - (b === p ? 8 : 14));
    if (b === p) news('Protestos pagos por estrangeiros: estabilidade −8, e ninguém assume a culpa', 75);
    else if (T.stab >= COUP_FALL) news(`Protestos ${em(b)}: o governo treme, mas não cai`);
    else {
      T.profile = MOODS[Math.floor(rand(s) * MOODS.length)]; T.stab = Math.min(100, T.stab + 14); T.trust = Math.max(0, T.trust - 15); s.infl[key(a, b)] = Math.min(100, infl(g, a, b) + 25); motive(g, a, b, 35, 'Governo amigo');
      if (T.bond === 'assoc' && T.patron !== a) { delete s.infl[`${T.patron}>${b}`]; T.patron = null; T.bond = null; stir(); }
      event(g, 'politica', a === p ? [a, b] : [b], `Golpe ${em(b)}: novo governo${a === p ? ', amigo seu' : ' assume o poder'}`, a === p ? 70 : 45); if (a === p) tally(g, 'coup');
    }
  }
  if (a === p) tally(g, 'spy');
}
function caught(g: Game, x: Spy) {
  const s = g.s, { a, b } = x; motive(g, a, b, -30, 'Espionagem'); s.c[a].trust = Math.max(0, s.c[a].trust - 8); (s.proof ??= {})[key(b, a)] = s.month + B.PROOF;
  if (a === s.player || b === s.player || g.d.rank.indexOf(b) < 10) event(g, 'politica', [b, a], `Espião ${de(a)} pego ${em(b)}: relação −30, e ${o(b)} ${b === s.player ? '(você) ' : ''}ganha motivo de guerra`, a === s.player || b === s.player ? 78 : 40);
}
export function spyStep(g: Game) {
  const s = g.s; for (const m of [s.intel, s.proof, s.broke]) if (m) for (const k in m) if (m[k] <= s.month) delete m[k];
  recruit(g); if (!s.spies?.length) return;
  for (const x of [...s.spies]) if (s.c[x.a].alive && s.c[x.b].alive && close(g, x.a, x.b)) reconcile(g, x.a, x.b); // o mundo mudou no meio da missão
  for (const x of s.spies.filter((y) => y.end <= s.month)) {
    if (!s.c[x.a].alive || !s.c[x.b].alive) continue;
    const ok = rand(s) * 100 < spyOdds(g, x.a, x.b, x.k).p; if (ok) hit(g, x);
    if (rand(s) < (ok ? CLEAN : FAIL)) caught(g, x); else if (!ok && x.a === s.player) event(g, 'politica', [x.a, x.b], `Espião ${em(x.b)}: a operação falhou, mas ninguém descobriu`, 45);
  }
  s.spies = s.spies.filter((x) => x.end > s.month && s.c[x.a].alive && s.c[x.b].alive);
}
/** A IA usa as mesmas regras: poucas operações, contra quem ela já não gosta. */
function recruit(g: Game) {
  const s = g.s; if (s.month < 12) return;
  for (const a of g.d.rank.slice(0, 30)) {
    const A = s.c[a]; if (a === s.player || !A.alive || rand(s) > (has(g, a, 'sombra') ? 0.05 : 0.022) || A.pi < 16 || A.patron) continue;
    const foes = [...new Set([...g.d.adj[a].keys(), ...g.d.rank.slice(0, 15)])].filter((b) => b !== a && rel(g, a, b) <= -25 && !canSend(g, a, b) && (b !== s.player || s.month >= B.SPY_FROM)).sort((x, y) => rel(g, a, x) - rel(g, a, y) || (x < y ? -1 : 1));
    const b = foes[Math.floor(rand(s) * Math.min(3, foes.length))]; if (!b) continue;
    const near = g.d.adj[a].has(b) && !warsOf(g, a).length && (A.profile === 'exp' || A.profile === 'equ'), l: SpyKind[] = [...(rebelsOf(g, b).length ? ['armar' as const] : []), s.c[b].stab < 42 ? 'golpe' : 'sabotar', ...(near ? ['motivo' as const] : []), 'sabotar'];
    const k = l.find((y) => !canSpy(g, a, b, y)); if (k) sendSpy(g, a, b, k);
  }
}
/** A verdade por trás de um ultimato do jogador, se ele a conhece. Vale para hoje: apoios e forças ainda podem mudar. */
export function truth(g: Game, u: Ult): { t: string; good: boolean } | null {
  const p = g.s.player, foe = u.a === p ? u.b : u.b === p ? u.a : null; if (!foe || u.ready || !knows(g, p, foe)) return null;
  if (u.a === p) { const v = yieldVerdict(g, u).score + u.grit; return v >= 0 ? { t: 'vai ceder', good: true } : { t: `vai recusar por ${Math.max(1, Math.round(-v))} pontos`, good: false }; }
  const r = balance(g, u).ratio; return r < Math.max(0.85, PROFILE[g.s.c[foe].profile].minR * 0.85) ? { t: 'é blefe, hoje recuaria', good: true } : { t: 'não é blefe, hoje atacaria', good: false };
}
/** O que se sabe de um país fora de ultimato. */
export function brief(g: Game, b: CountryId): string {
  const p = g.s.player, j = justification(g, b, p), r = balance(g, { a: b, b: p, sa: [], sb: alliesOf(g, p).slice(0, B.MAX_ALLIES) }).ratio, bold = r >= PROFILE[g.s.c[b].profile].minR;
  return `${j ? `Tem motivo de guerra contra você: ${j.toLowerCase()}.` : 'Não tem motivo de guerra contra você.'} ${bold ? 'O governo se acha forte o bastante para atacar.' : 'O governo não se acha forte o bastante para atacar.'}`;
}
