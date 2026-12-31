import { command, fatigue, generalStep, lead, likelyBoost, losses, victory } from './generals';
import { ao, de, list, o } from '../core/text';
import { B, PROFILE } from '../core/balance';
import { type Game, alliesOf, atWar, clientsOf, coastal, comrades, event, key, motive, rel, sideOf, stir, tally, treaty, warsOf } from '../core/game';
import { clamp, rand } from '../core/rng';
import { EQS, type CountryId, type Factor, type Verdict, type War } from '../core/types';
import { C } from '../core/world';
import { absorb, drop, infl, setPatron, sign, breakTreaty, dropOffers } from '../politics/politics';
import { claims } from '../politics/nations';
import { PROV, PROVS_OF, tidyProvinces } from '../core/provinces';
import { occupy, siegeStep } from './occupation';
import { type Split, allMine, badSplit, cede, claimable, cost, partners } from './cession';
import { ledger } from '../economy/economy';
import { attackPower, defensePower, power } from './power';
import { dread } from '../politics/doctrines';

// ---------- alcance ----------
/** Vizinhança por terra, por mar próximo ou (com navios) mundial. Inclui territórios de associados e vassalos. */
export function reach(g: Game, a: CountryId, b: CountryId): { kind: 'land' | 'sea'; proj: number } | null {
  let k = g.d.adj[a].get(b);
  if (k !== 'land') for (const c of clientsOf(g, a)) { const x = g.d.adj[c].get(b); if (x === 'land') { k = 'land'; break; } if (x) k = x; }
  if (k === 'land') return { kind: 'land', proj: 1 };
  if (!coastal(g, a) || !coastal(g, b)) return null;
  const lift = g.s.c[a].army.nav * B.NAV_LIFT * 10, need = attackPower(g, a, b);
  const cap = need > 0 ? Math.min(1, lift / (need * 0.5)) : 0;
  if (cap < 0.15) return null;
  return { kind: 'sea', proj: (k ? B.SEA : B.FAR) * Math.max(0.3, cap) };
}

// ---------- declaração ----------
/** Relação perdida por culpa do próprio país: trair ou espionar não dá motivo de guerra a quem fez. */
const guilt = (g: Game, a: CountryId, b: CountryId) => g.s.motives.reduce((n, m) => n + (m.a === a && m.b === b && m.v < 0 && (m.why === 'Tratado rompido' || m.why === 'Espionagem') ? m.v : 0), 0);
export function justification(g: Game, a: CountryId, b: CountryId): string | null {
  if (g.s.c[a].patron === b) return 'Independência';
  if (key(b, a) in g.s.sanctions) return 'Sanções sofridas';
  if (g.s.c[b].threat >= 40) return 'Parar um agressor';
  if (alliesOf(g, a).some((x) => atWar(g, x, b))) return 'Defesa de aliado';
  if (claims(g, a, b)) return 'Reunificação';
  if (g.d.own[b].some((t) => PROV[t]?.of === a)) return 'Recuperar províncias';
  if ((g.s.proof?.[key(a, b)] ?? 0) > g.s.month) return 'Provas de espionagem';
  if (rel(g, a, b) - guilt(g, a, b) <= -45) return 'Inimizade aberta';
  return null;
}
export { comrades };
/** x é inimigo de alguém que já está neste lado da guerra. */
const feud = (g: Game, x: CountryId, side: CountryId[]) => side.some((y) => y !== x && atWar(g, x, y));
export function canDeclare(g: Game, a: CountryId, b: CountryId): string | null {
  if (a === b) return 'É o seu país';
  if (atWar(g, a, b)) return 'Já em guerra';
  if (comrades(g, a, b)) return 'Luta ao seu lado em outra guerra';
  if (treaty(g, 'truce', a, b)) return `Trégua até o fim do prazo`;
  if (treaty(g, 'nap', a, b)) return 'Há pacto de não agressão: rompa antes';
  if (treaty(g, 'ally', a, b)) return 'É seu aliado: rompa a aliança antes';
  if (g.s.c[b].patron === a) return 'É seu país associado ou vassalo';
  if (g.s.c[a].bond === 'vassal' && g.s.c[a].patron !== b) return 'Vassalos só podem lutar por independência';
  if (g.s.c[a].stab < 40) return 'Estabilidade mínima: 40';
  if (g.s.c[a].treasury < 0 && g.s.c[a].treasury < -B.DEBT_WAR * ledger(g, a).revenue) return `Dívida alta demais: acima de ${B.DEBT_WAR} meses de receita`;
  if (warsOf(g, a).length >= 3) return 'Limite de 3 guerras simultâneas';
  if (g.s.c[a].army.arm < 0.5) return 'Sem blindados para ocupar território';
  if (!reach(g, a, b)) return 'Fora de alcance: compre navios ou faça fronteira';
  return null;
}
/** Quem entraria ao lado do defensor. */
export function likelyDefenders(g: Game, a: CountryId, b: CountryId): CountryId[] {
  const s = g.s, threat = s.c[a].threat, out: [CountryId, number][] = [];
  const pool = new Set<CountryId>(alliesOf(g, b)); const p = s.c[b].patron; if (p && p !== a) pool.add(p);
  for (const x of pool) {
    if (x === a || atWar(g, x, b) || s.c[x].bond === 'vassal' || treaty(g, 'ally', x, a) || treaty(g, 'truce', x, a) || (x !== s.player && treaty(g, 'nap', x, a))) continue;
    if (warsOf(g, x).length >= 2 || s.c[x].exh > 60) continue;
    const v = 30 + rel(g, x, b) * 0.4 - rel(g, x, a) * 0.3 + (x === p ? 25 : 0) - clamp(Math.log2((power(g, a) + 1) / (power(g, x) + 1)) * 4, -10, 20);
    if (x === s.player || v >= 0) out.push([x, v]);
  }
  out.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
  const list = out.slice(0, B.MAX_ALLIES).map((x) => x[0]);
  if (threat >= 42) { // coalizão: ameaça alta traz potências que não são aliadas
    const extra = g.d.rank.slice(0, 30).filter((x) => x !== a && x !== b && !list.includes(x) && x !== s.player && !s.c[x].patron && rel(g, x, a) < -10 && !treaty(g, 'nap', x, a) && !treaty(g, 'truce', x, a) && !warsOf(g, x).length && reach(g, x, a));
    list.push(...extra.slice(0, 1 + Math.floor((threat - 42) / 25)));
  }
  return list;
}
export function declareWar(g: Game, a: CountryId, b: CountryId, cause?: string, partners: CountryId[] = [], help: CountryId[] = []): string | null { // help: quem já prometeu defender o alvo
  const err = canDeclare(g, a, b); if (err) return err;
  const s = g.s, why = cause ?? justification(g, a, b), r = reach(g, a, b)!;
  const tied = (x: CountryId) => partners.some((y) => y === x || s.c[x].patron === y || s.c[y].patron === x), defs = [...new Set([...help, ...likelyDefenders(g, a, b)])].filter((x) => !tied(x)).reduce<CountryId[]>((l, x) => (feud(g, x, [b, ...l]) ? l : [...l, x]), []);
  const w: War = {
    id: s.nextId++, att: a, def: b, attAllies: partners, defAllies: defs.filter((x) => x !== s.player || help.includes(x)), why: why ?? 'Sem motivo', start: s.month + B.WAR_WARNING, kind: r.kind,
    q: Math.exp((rand(s) - 0.5) * 0.7), bar: 0, delta: 0, orders: {}, fa: 0, fd: 0, lossA: 0, lossD: 0, mark: 0, capit: 0,
  };
  const busy = (c: CountryId) => warsOf(g, c).length;
  w.orders[a] = { pct: busy(a) ? 40 : 70, stance: 'atacar' }; w.orders[b] = { pct: busy(b) ? 50 : 80, stance: 'conter' };
  for (const x of w.defAllies) w.orders[x] = { pct: 35, stance: 'conter' };
  for (const x of partners) w.orders[x] = { pct: B.CALL_PCT, stance: 'atacar' };
  if (s.c[a].patron === b) setPatron(g, a, null, null);
  s.wars.push(w); if (a === s.player) tally(g, 'war'); if (s.ults) s.ults = s.ults.filter((u) => !((u.a === a && u.b === b) || (u.a === b && u.b === a)));
  for (const x of [b, ...w.defAllies]) for (const y of [a, ...partners]) sever(g, y === a ? x : y, y === a ? a : x);
  motive(g, a, b, -40, 'Guerra declarada');
  if (!why) {
    s.c[a].stab = Math.max(0, s.c[a].stab - 10); s.c[a].threat = Math.min(100, s.c[a].threat + 9); s.c[a].trust = Math.max(0, s.c[a].trust - 10);
  } else if (why === 'Inimizade aberta' || why === 'Provas de espionagem') s.c[a].threat = Math.min(100, s.c[a].threat + 5);
  event(g, 'guerra', [a, b, ...w.defAllies, ...partners], `Guerra ${de(a)}${partners.length ? ` com ${list(partners)}` : ''} contra ${o(b)} (${(why ?? 'sem motivo').toLowerCase()})${w.defAllies.length ? '. Em defesa: ' + list(w.defAllies) : ''}`, 60 + Math.min(30, g.d.e[b] / 20));
  if (defs.includes(s.player) && !help.includes(s.player)) s.offers.push({ id: s.nextId++, t: 'call', from: b, until: s.month + 2, war: w.id });
  return null;
}
/** Por que o aliado x não lutaria com a contra foe. Exige aliança e muita influência; defender pede só alcance de aliado. */
export function canCall(g: Game, a: CountryId, x: CountryId, foe: CountryId, attack = true): string | null {
  const s = g.s, i = infl(g, a, x);
  if (!treaty(g, 'ally', a, x)) return 'Não é seu aliado de defesa';
  if (i < B.CALL_INFL) return `Influência ${Math.floor(i)} de ${B.CALL_INFL}`;
  if (atWar(g, x, foe)) return 'Já luta contra o inimigo';
  if (treaty(g, 'ally', x, foe)) return 'É aliado do inimigo';
  if (treaty(g, 'nap', x, foe)) return 'Tem pacto de não agressão com o inimigo';
  if (treaty(g, 'truce', x, foe)) return 'Está em trégua com o inimigo';
  if (s.c[foe].patron === x || s.c[x].patron === foe) return 'Tem laços com o inimigo';
  if (warsOf(g, x).length >= 2) return 'Já luta em duas guerras';
  if (s.c[x].exh > 60) return 'Cansado demais de guerra';
  const pass = g.d.adj[a].get(x) === 'land' && g.d.adj[a].get(foe) === 'land'; // passa pelo território do líder
  if (attack && !pass && !reach(g, x, foe)) return 'Fora de alcance do inimigo';
  return null;
}
export const readyAllies = (g: Game, a: CountryId, foe: CountryId) => alliesOf(g, a).filter((x) => x !== g.s.player && !canCall(g, a, x, foe));
const spend = (g: Game, a: CountryId, x: CountryId) => { g.s.infl[key(a, x)] = Math.max(0, infl(g, a, x) - B.CALL_COST); };
/** Declara guerra levando aliados. Cada um chamado gasta influência. */
export function declareWith(g: Game, a: CountryId, b: CountryId, pals: CountryId[]): string | null {
  const go = pals.filter((x) => !canCall(g, a, x, b)), err = declareWar(g, a, b, undefined, go);
  if (!err) for (const x of go) spend(g, a, x);
  return err;
}
/** Chama um aliado para uma guerra que já existe, no ataque ou na defesa. */
export function callAlly(g: Game, warId: number, a: CountryId, x: CountryId): string | null {
  const w = g.s.wars.find((y) => y.id === warId); if (!w || (w.att !== a && w.def !== a)) return 'Só o líder da guerra chama aliados';
  const att = w.att === a, foe = att ? w.def : w.att, err = sideOf(w, x) ? 'Já está nesta guerra' : feud(g, x, att ? [w.att, ...w.attAllies] : [w.def, ...w.defAllies]) ? 'É inimigo de quem luta ao seu lado' : canCall(g, a, x, foe, att); if (err) return err;
  for (const y of att ? [w.def, ...w.defAllies] : [w.att, ...w.attAllies]) sever(g, x, y);
  (att ? w.attAllies : w.defAllies).push(x); w.orders[x] = { pct: B.CALL_PCT, stance: att ? 'atacar' : 'conter' };
  spend(g, a, x); motive(g, x, foe, -30, 'Guerra declarada');
  event(g, 'guerra', [x, a, foe], `Entrada ${de(x)} na guerra ao lado ${de(a)}`, 60);
  return null;
}
/** Entrar em guerra encerra tudo o que ligava os dois lados. Quem rompe pacto ou aliança paga em confiança. */
function sever(g: Game, joins: CountryId, foe: CountryId) {
  for (const t of ['nap', 'ally'] as const) if (treaty(g, t, joins, foe)) breakTreaty(g, t, joins, foe);
  drop(g, 'trade', joins, foe); drop(g, 'truce', joins, foe); dropOffers(g, joins, foe);
  if (g.s.ults) g.s.ults = g.s.ults.filter((u) => !((u.a === joins && u.b === foe) || (u.a === foe && u.b === joins)));
}
export function joinWar(g: Game, c: CountryId, warId: number, accept: boolean) {
  const w = g.s.wars.find((x) => x.id === warId); if (!w) return;
  if (accept && !sideOf(w, c) && feud(g, c, [w.def, ...w.defAllies])) return; // já luta contra alguém deste lado
  if (accept && !sideOf(w, c)) {
    for (const x of [w.att, ...w.attAllies]) sever(g, c, x);
    w.defAllies.push(c); w.orders[c] = { pct: 35, stance: 'conter' };
    motive(g, c, w.def, 20, 'Honrou a aliança'); motive(g, c, w.att, -30, 'Guerra declarada');
    event(g, 'guerra', [c, w.def, w.att], `Entrada ${de(c)} na guerra em defesa ${de(w.def)}`, 60);
  } else if (!accept) {
    motive(g, c, w.def, -25, 'Recusou ajuda na guerra'); g.s.c[c].trust = Math.max(0, g.s.c[c].trust - 12);
    event(g, 'politica', [c, w.def], `Sem apoio ${de(c)} ao chamado ${de(w.def)}`, 30);
  }
}

/** Apoio de terceiros ao defensor é limitado: aliado formal até 80% da força do agressor; coalizão, até 25%. */
function helpForce(g: Game, c: CountryId, att: CountryId, def: CountryId, share: number) {
  const near = g.d.adj[c].has(def) || g.d.adj[c].has(att) ? 0.8 : 0.5;
  const cap = treaty(g, 'ally', c, def) || g.s.c[def].patron === c ? 0.7 : 0.15;
  return Math.min(((defensePower(g, c) + attackPower(g, c)) / 2) * near * share, attackPower(g, att) * cap * (share / 0.35));
}
const allyForce = (g: Game, c: CountryId, foe: CountryId, sea: boolean) => attackPower(g, c, foe, sea) * 0.6;
// ---------- combate ----------
export function sideForces(g: Game, w: War) {
  const s = g.s; let fa = 0, fd = 0;
  const share = (c: CountryId) => {
    const mine = warsOf(g, c), tot = mine.reduce((x, y) => x + (y.orders[c]?.pct ?? 0), 0), p = w.orders[c]?.pct ?? 50;
    const home = (c === w.att && w.bar < 0) || (c === w.def && w.bar >= 0); // em casa, parte da reserva também luta
    return (p / 100) * Math.min(1, 100 / Math.max(1, tot)) + (home ? (Math.max(0, 100 - tot) / 100 / mine.length) * B.RESERVE_DEF : 0);
  };
  for (const c of [w.att, ...w.attAllies]) {
    const f = c === w.att ? attackPower(g, c, w.def, w.kind === 'sea') * (reach(g, c, w.def)?.proj ?? 0.3) : allyForce(g, c, w.def, w.kind === 'sea');
    fa += f * lead(g, c, w) * share(c) * (1 - (0.4 * s.c[c].exh) / 100);
  }
  for (const c of [w.def, ...w.defAllies]) {
    fd += (c === w.def ? defensePower(g, c) * share(c) : helpForce(g, c, w.att, w.def, share(c))) * lead(g, c, w) * (1 - (0.4 * s.c[c].exh) / 100);
  }
  return { fa: fa + 0.01, fd: fd + 0.5 };
}
/** Faixa mostrada ao jogador: nunca uma % exata, porque a prontidão real é desconhecida. */
export function outlook(r: number): { label: string; lvl: number } {
  return r >= 2 ? { label: 'Vantagem esmagadora', lvl: 5 } : r >= 1.45 ? { label: 'Vantagem provável', lvl: 4 } : r >= 1.1 ? { label: 'Resultado incerto', lvl: 3 } : r >= 0.75 ? { label: 'Desvantagem', lvl: 2 } : { label: 'Derrota provável', lvl: 1 };
}
export function forecast(g: Game, a: CountryId, b: CountryId, pals: CountryId[] = [], help: CountryId[] = []) {
  const r = reach(g, a, b), defs = [...new Set([...help, ...likelyDefenders(g, a, b)])].filter((x) => !pals.includes(x));
  let fa = attackPower(g, a, b, r?.kind === 'sea') * 0.7 * (r?.proj ?? 0) * likelyBoost(g, a, true, r?.kind === 'sea') * (1 - (0.4 * g.s.c[a].exh) / 100);
  let fd = defensePower(g, b) * likelyBoost(g, b, false, false) * 0.9 / (1 + warsOf(g, b).length * 0.5) * (1 - (0.4 * g.s.c[b].exh) / 100);
  for (const c of defs) fd += helpForce(g, c, a, b, 0.35);
  for (const c of pals) fa += allyForce(g, c, b, r?.kind === 'sea') * (B.CALL_PCT / 100) * (1 - (0.4 * g.s.c[c].exh) / 100);
  return { ratio: fa / (fd + 0.5) / threatShield(g, a), fa, fd, defs, reach: r };
}
/** Ajuda internacional ao defensor cresce com a ameaça do agressor. */
export const threatShield = (g: Game, a: CountryId) => 1 + Math.min(0.5, g.s.c[a].threat / 200);

function applyLoss(g: Game, c: CountryId, frac: number) { for (const q of EQS) g.s.c[c].army[q] *= 1 - frac; }

export function warStep(g: Game) {
  const s = g.s; command(g);
  for (const w of [...s.wars].sort((a, b) => a.id - b.id)) {
    if (s.month < w.start || !s.wars.includes(w)) continue;
    const { fa, fd } = sideForces(g, w), A = s.c[w.att], D = s.c[w.def];
    w.fa = fa; w.fd = fd;
    const oa = w.orders[w.att].stance, od = w.orders[w.def].stance, inv = w.bar < 0; // inv: luta no solo do atacante
    const a = fa * (oa === 'atacar' ? 1 : oa === 'cercar' ? B.SIEGE_ATK : 0.85) * (inv ? B.CASA : 1);
    const d = fd * (inv ? 0.8 : B.CASA) * (od === 'atacar' ? 1.1 : od === 'cercar' ? 1.05 : 1) * threatShield(g, w.att);
    const r = clamp((a / d) * w.q * (0.85 + 0.3 * rand(s)), 0.2, 5);
    let db = clamp(B.BAR_K * Math.log(r), -B.BAR_MAX, B.BAR_MAX);
    if (oa === 'conter') db = Math.min(db, 2);
    if (od === 'conter' && db < 0) db *= 0.6;
    w.delta = db; w.bar = clamp(w.bar + db, -100, 100);
    // perdas em fração da força engajada
    const m = 0.06 * Math.min(a, d);
    const la = clamp((m * r ** -0.5) / fa, 0, 0.12) * (oa === 'conter' ? 0.6 : oa === 'cercar' ? 0.75 : 1), ld = clamp((m * r ** 0.5) / fd, 0, 0.12) * (od === 'atacar' ? 1.25 : 1);
    w.lossA += la * fa; w.lossD += ld * fd;
    for (const c of [w.att, ...w.attAllies]) { applyLoss(g, c, Math.max(0, la - 0.015) * losses(g, c, w) * (w.orders[c].pct / 100)); s.c[c].exh = clamp(s.c[c].exh + (c === w.att ? 2 + (w.kind === 'sea' ? 0.5 : 0) + (db <= 0 ? 1 : 0) + 30 * la : 1) * fatigue(g, c, w), 0, 100); }
    for (const c of [w.def, ...w.defAllies]) { applyLoss(g, c, Math.max(0, ld - 0.02) * losses(g, c, w) * (w.orders[c].pct / 100)); s.c[c].exh = clamp(s.c[c].exh + (c === w.def ? 1 + 0.03 * Math.max(0, w.bar) + 25 * ld : 1) * fatigue(g, c, w), 0, 100); }
    const named = occupy(g, w); siegeStep(g, w); const lvl = Math.sign(w.bar) * Math.floor(Math.abs(w.bar) / 25);
    if (Math.abs(lvl) > Math.abs(w.mark)) {
      const inA = w.bar > 0 ? w.att : w.def, inB = w.bar > 0 ? w.def : w.att, n = Math.abs(lvl);
      if (n < 4 && !named) event(g, 'guerra', [inA, inB], n === 1 ? `Avanço ${de(inA)}: 25% ${de(inB)} ocupado` : n === 2 ? `Tropas ${de(inA)} ameaçam ${C[inB].capital}, capital ${de(inB)}` : `Defesa ${de(inB)} à beira do colapso`, 45);
      w.mark = lvl;
    }
    if (w.bar >= 100 || (w.bar >= 60 && D.exh >= 75)) w.capit = 1;
    else if (w.bar <= -100 || (w.bar <= -60 && A.exh >= 75)) w.capit = -1;
    else w.capit = 0;
  }
  generalStep(g);
}

// ---------- paz ----------
export type Term = 'white' | 'reparation' | 'cede' | 'vassal' | 'annex' | 'liberate';
export const TERM_NAME: Record<Term, string> = { white: 'Paz sem vencedores', reparation: 'Exigir indenização', cede: 'Ficar com províncias', vassal: 'Tornar vassalo', annex: 'Anexar', liberate: 'Libertar territórios' };
export const TERM_DESC: Record<Term, string> = {
  white: 'Encerra a guerra; nada muda.', reparation: '15% da receita por 24 meses.', cede: 'Você escolhe quais ocupadas ficam com você ou com aliados. O resto volta.', vassal: 'O país continua existindo, paga 12% da receita e obedece.',
  annex: 'Tudo passa a você: terras, jazidas, metade do tesouro e parte das armas. Conta por inteiro para a vitória militar. Ocupar custa caro, gera revoltas e assusta o mundo.', liberate: 'Os países que ele conquistou voltam a ser independentes.',
};
const TERM_COST: Record<Term, number> = { white: 14, reparation: 38, cede: 32, vassal: 78, annex: 118, liberate: 45 };
/** Países extintos cujos territórios natais estão com c. */
export const captives = (g: Game, c: CountryId) => g.d.own[c].filter((t) => t !== c && C[t] && !g.s.c[t].alive);
export function termVerdict(g: Game, w: War, by: CountryId, term: Term, sp?: Split): Verdict {
  const side = sideOf(w, by)!, foe = side === 'a' ? w.def : w.att, bar = side === 'a' ? w.bar : -w.bar;
  const f: Factor[] = [
    { n: 'Avanço militar', v: Math.round(bar * 0.8) }, { n: 'Cansaço do inimigo', v: Math.round(g.s.c[foe].exh * 0.5) }, { n: 'Seu cansaço', v: -Math.round(g.s.c[by].exh * 0.2) },
    { n: 'Força restante', v: Math.round(clamp(Math.log2((power(g, by) + 1) / (power(g, foe) + 1)) * 6, -15, 15)) }, { n: `Exigência: ${TERM_NAME[term].toLowerCase()}`, v: -TERM_COST[term] },
  ];
  if (term === 'cede') f.push({ n: 'Economia que perderia', v: -Math.round(60 * cost(g, foe, Object.keys(sp ?? allMine(g, w, by)))) });
  if ((side === 'a' && w.capit === 1) || (side === 'd' && w.capit === -1)) f.push({ n: 'Rendição', v: 200 });
  if (s0(g, w) < 2 && term === 'white') f.push({ n: 'Guerra recém-iniciada', v: -10 });
  return { score: f.reduce((a, x) => a + x.v, 0), factors: f };
}
const s0 = (g: Game, w: War) => g.s.month - w.start;
export function canTerm(g: Game, w: War, by: CountryId, term: Term): string | null {
  const side = sideOf(w, by), foe = side === 'a' ? w.def : w.att, bar = side === 'a' ? w.bar : -w.bar;
  if (by !== w.att && by !== w.def) return 'Só o líder da guerra negocia';
  if (term === 'annex' && bar < 85 && !(side === 'a' ? w.capit === 1 : w.capit === -1)) return 'Exige 85% de avanço ou rendição';
  if (term === 'vassal' && bar < 50) return 'Exige 50% de avanço';
  if (term === 'vassal' && g.d.e[foe] > g.d.e[by] * 1.5) return 'País grande demais para virar vassalo';
  if (term === 'reparation' && bar < 20) return 'Exige 20% de avanço';
  if (term === 'cede') { if (bar < B.CEDE_BAR) return `Exige ${B.CEDE_BAR}% de avanço`; if (!claimable(g, w, by).length) return PROVS_OF[foe] ? 'Nenhuma província ocupada além da capital' : 'O país não tem províncias para dividir'; }
  if (term === 'liberate' && (bar < 30 || !captives(g, foe).length)) return captives(g, foe).length ? 'Exige 30% de avanço' : 'Não há territórios conquistados';
  return null;
}
export function endWar(g: Game, w: War) {
  g.s.c[w.def].hitAt = g.s.month;
  g.s.wars = g.s.wars.filter((x) => x !== w);
  g.s.offers = g.s.offers.filter((o) => o.war !== w.id);
  for (const a of [w.att, ...w.attAllies]) for (const d of [w.def, ...w.defAllies]) if (g.s.c[a].alive && g.s.c[d].alive && !treaty(g, 'truce', a, d) && !atWar(g, a, d)) sign(g, 'truce', a, d, B.TRUCE);
}
export function revive(g: Game, c: CountryId, from: CountryId) {
  const s = g.s, x = s.c[c]; x.alive = true; x.stab = 45; x.exh = 20; x.threat = 0; x.treasury = 20; x.patron = null; x.bond = null; stir(); x.insolv = 0; x.pi = 10;
  s.t[c].owner = c; s.t[c].integ = 100;
  x.army = { arm: 0, air: 0, bat: 0, nav: 0 };
  const base = Math.sqrt(s.t[c].gdp) * 1.2; x.army.arm = base * 0.6; x.army.bat = base;
  for (const w of s.wars) { if (w.att === c || w.def === c) s.wars = s.wars.filter((y) => y !== w); }
  delete s.t[c].peace; delete s.t[c].prov; tidyProvinces(s);
  g.d.own[from] = g.d.own[from].filter((t) => t !== c); g.d.own[c] = [c]; g.d.alive.push(c); g.d.alive.sort();
  sign(g, 'truce', c, from, B.TRUCE);
}
export function applyTerm(g: Game, w: War, by: CountryId, term: Term, sp?: Split) {
  const s = g.s, side = sideOf(w, by)!, foe = side === 'a' ? w.def : w.att, X = s.c[by];
  const pals = partners(g, w, by), parts = term === 'cede' ? sp ?? allMine(g, w, by) : {};
  endWar(g, w);
  const fear = (v: number) => { X.threat = Math.min(100, X.threat + v * dread(g, by)); };
  if (by === s.player && term !== 'white') { tally(g, 'won'); victory(g, w); if (g.d.e[foe] >= 3 * g.d.e[by]) tally(g, 'david'); }
  if (term === 'white') event(g, 'paz', [by, foe], `Paz sem vencedores entre ${o(by)} e ${o(foe)}`, 45);
  if (term === 'reparation') { sign(g, 'reparation', by, foe, 24); X.stab = Math.min(100, X.stab + 4); fear(4); event(g, 'paz', [by, foe], `Rendição ${de(foe)}: indenização ${ao(by)} por 24 meses`, 50); }
  if (term === 'cede') { cede(g, by, foe, pals, parts); X.stab = Math.min(100, X.stab + 4); }
  if (term === 'vassal') { setPatron(g, foe, by, 'vassal'); X.stab = Math.min(100, X.stab + 6); s.infl[key(by, foe)] = 60; s.c[foe].exh *= 0.5; fear(10); event(g, 'paz', [by, foe], `Rendição ${de(foe)}: país vira vassalo ${de(by)}`, 65); }
  if (term === 'liberate') { for (const c of captives(g, foe)) { revive(g, c, foe); motive(g, by, c, 50, 'Libertador'); event(g, 'paz', [by, c, foe], `Independência ${de(c)} restaurada pela vitória ${de(by)}`, 60); } X.threat = Math.max(0, X.threat - 20); }
  if (term === 'annex') { const e = g.d.e[foe]; absorb(g, by, foe, 0); fear(11 + clamp((e / g.d.total) * 350, 0, 20)); event(g, 'guerra', [by, foe], `Anexação ${de(foe)} ${ao(by)}`, 85); }
  X.exh *= 0.75;
}
export function proposePeace(g: Game, w: War, by: CountryId, term: Term, sp?: Split): string | null {
  const e = canTerm(g, w, by, term) ?? (sp && term === 'cede' ? badSplit(g, w, by, sp) : null); if (e) return e;
  const v = termVerdict(g, w, by, term, sp);
  if (v.score < 0) return `Recusado: faltam ${-v.score} pontos`;
  applyTerm(g, w, by, term, sp); return null;
}
/** O que o inimigo impõe se o líder se render agora. */
export function surrenderTerm(g: Game, w: War, by: CountryId): 'vassal' | 'reparation' {
  const side = sideOf(w, by), bar = side === 'a' ? -w.bar : w.bar, foe = side === 'a' ? w.def : w.att;
  return bar >= 50 && g.d.e[by] <= g.d.e[foe] * 1.5 ? 'vassal' : 'reparation';
}
/** Rendição do próprio lado, para encerrar uma guerra perdida. */
export function surrender(g: Game, w: War, by: CountryId): string | null {
  if (by !== w.att && by !== w.def) return 'Só o líder da guerra negocia';
  applyTerm(g, w, w.att === by ? w.def : w.att, surrenderTerm(g, w, by)); return null;
}
export function leaveWar(g: Game, w: War, by: CountryId) {
  if (w.att === by || w.def === by) return; const other = w.attAllies.includes(by) ? w.def : w.att; // antes de sair da lista
  w.attAllies = w.attAllies.filter((x) => x !== by); w.defAllies = w.defAllies.filter((x) => x !== by); delete w.orders[by];
  if (!atWar(g, by, other) && !treaty(g, 'truce', by, other)) sign(g, 'truce', by, other, 12); // ainda podem lutar em outra guerra
  motive(g, by, w.def, -15, 'Abandonou a guerra');
}
export const profileOf = (g: Game, c: CountryId) => PROFILE[g.s.c[c].profile];
export const isBusy = (g: Game, c: CountryId) => warsOf(g, c).length > 0;
