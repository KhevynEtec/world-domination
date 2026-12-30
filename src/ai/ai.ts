// IA única: todos os módulos competem na mesma lista de ações, com pesos por perfil. Cada ação registra o motivo.
import { canExploit, exploit, exploitCost, freeCrews, perLevel, prospect, prospectCost, sites } from '../economy/resources';
import { B, PROFILE } from '../core/balance';
import { type Game, alliesOf, atWar, clientsOf, event, key, motive, refresh, rel, sideOf, treaty, warsOf } from '../core/game';
import { rand } from '../core/rng';
import { alarms, attacked, fit, opens, plan, relMax } from './coalition';
import { best } from '../core/victory';
import { EQS, type CountryId, type Offer, type OfferType, type Profile } from '../core/types';
import { C, IX, name } from '../core/world';
import { canInvest, buy, deficit, invest, investCost, ledger, quote, slots, tradeValue, unitCost } from '../economy/economy';
import { PROV } from '../core/provinces';
import { claimable, modestSplit } from '../military/cession';
import { applyTerm, canDeclare, canTerm, declareWar, forecast, justification, leaveWar, termVerdict, type Term } from '../military/war';
import { power } from '../military/power';
import { canInfluence, canIntegrate, canPropose, canSanction, blocked, infl, inflCost, influence, integrate, liftSanction, propose, breakTreaty, sanction, sign, verdict, votes, TREATY_COST } from '../politics/politics';

const W: Record<Profile, { eco: number; seg: number; inf: number }> = {
  exp: { eco: 0.8, seg: 1.3, inf: 0.7 }, eco: { eco: 1.5, seg: 0.8, inf: 0.8 }, dip: { eco: 0.9, seg: 0.8, inf: 1.6 }, def: { eco: 0.9, seg: 1.5, inf: 0.8 }, equ: { eco: 1, seg: 1, inf: 1 },
};
function offer(g: Game, t: OfferType, from: CountryId, war?: number) {
  const s = g.s;
  if ((t === 'trade' || t === 'nap' || t === 'ally') && blocked(g, t, s.player, from)) return; // não propõe o que não poderia valer
  if ((s.quiet?.[`${t}>${from}`] ?? 0) > s.month && t !== 'white' && t !== 'reparation') return; // já ouviu não: não insiste
  if (s.offers.some((o) => o.from === from && o.t === t) || (t !== 'white' && t !== 'reparation' && s.offers.filter((o) => o.t === 'trade' || o.t === 'nap' || o.t === 'ally').length >= 3)) return; // pedido de paz nunca espera na fila
  const o: Offer = { id: s.nextId++, t, from, until: s.month + 3 }; if (war !== undefined) o.war = war;
  s.offers.push(o);
}

export function aiStep(g: Game) {
  LEAD = {}; for (const c of new Set([g.s.player, ...g.d.rank.slice(0, 6)])) if (g.s.c[c].alive) { const v = g.s.month > 24 ? best(g, c) : 0; if (v >= B.LEAD) LEAD[c] = v; }
  if (g.s.month % 6 === 0) fear(g);
  alarms(g, (o) => hunted(g, o));
  const s = g.s, top = new Set(g.d.rank.slice(0, 20)), near = new Set(s.c[s.player].alive ? g.d.adj[s.player].keys() : []);
  const offensive = s.wars.length;
  for (const c of [...g.d.alive]) {
    if (c === s.player || !s.c[c].alive) continue;
    budget(g, c); if ((s.month + IX[c]) % 4 === 0) develop(g, c); arms(g, c);
    if (warsOf(g, c).length) manageWars(g, c);
    if (!s.c[c].alive || !(top.has(c) || near.has(c) || (s.month + IX[c]) % 3 === 0)) continue;
    diplomacy(g, c, top.has(c));
    if (top.has(c) && s.month >= 18 && (s.month + IX[c]) % 3 === 0) coalition(g, c);
    if (offensive < 8 && s.month >= 6 && (s.month + IX[c]) % 4 === 0) considerWar(g, c);
  }
}

/** Abre a melhor jazida disponível quando há folga no caixa; sem nada a abrir, procura. */
function develop(g: Game, c: CountryId) {
  if (warsOf(g, c).length || freeCrews(g, c) < 1) return;
  const free = g.s.c[c].treasury - 3 * ledger(g, c).revenue; if (free <= 0) return;
  const x = sites(g, c).filter((y) => y.lvl < 3 && exploitCost(y) < free && !canExploit(g, c, y.t, y.d)).sort((a, b) => perLevel(g, b) / exploitCost(b) - perLevel(g, a) / exploitCost(a))[0];
  if (x) exploit(g, c, x.t, x.d); else if (rand(g.s) < 0.2 && prospectCost(g, c) < free) prospect(g, c);
}

function budget(g: Game, c: CountryId) {
  const x = g.s.c[c], P = PROFILE[x.profile], b = x.budget;
  if ((g.s.month + IX[c]) % 3 && !warsOf(g, c).length) return;
  [b.inv, b.soc, b.dip, b.mil] = P.budget;
  if (warsOf(g, c).length) { b.mil = 2; b.inv = Math.min(b.inv, 1); }
  if (x.stab < 45) b.soc = 4;
  if (x.insolv) { b.inv = 0; b.dip = 0; b.mil = 0; b.soc = Math.min(2, b.soc); }
  for (let i = 0; i < 6 && ledger(g, c).net < 0 && x.treasury < 4 * ledger(g, c).revenue; i++) {
    if (b.inv > 0) b.inv--; else if (b.dip > 0) b.dip--; else if (b.mil > 0 && !warsOf(g, c).length) b.mil--; else if (b.soc > 1) b.soc--; else break;
  }
}
function arms(g: Game, c: CountryId) {
  const x = g.s.c[c]; if (x.insolv) return;
  const P = PROFILE[x.profile], L = ledger(g, c), war = warsOf(g, c).length > 0;
  const threat = Math.max(0, ...[...g.d.adj[c].keys()].filter((n) => rel(g, c, n) < 0).map((n) => power(g, n))) / (power(g, c) + 1);
  const keep = war ? 1 : 3 + (threat > 1.5 ? -1 : 1), free = x.treasury - keep * L.revenue;
  if (free <= 0 || (!war && L.net < 0)) return;
  const want = free * (war ? 0.9 : P.mil) * (threat > 1.5 ? 1.3 : 1), mix = P.mix;
  if (!war && L.upkeep > L.revenue * 0.3) return; // não infla um exército que não sustenta
  let q = EQS[0], best = -9;
  for (const e of EQS) { if (e === 'nav' && !C[c].coastal) continue; const tot = EQS.reduce((a, k) => a + x.army[k] * unitCost(g, c, k), 0) + 1; const gap = mix[e] - (x.army[e] * unitCost(g, c, e)) / tot; if (gap > best) { best = gap; q = e; } }
  let n = Math.floor(want / unitCost(g, c, q)); const homeMax = Math.max(1, Math.floor(x.ind / unitCost(g, c, q)));
  if (!war) n = Math.min(n, homeMax);
  if (n >= 1 && !quote(g, c, q, n).error) buy(g, c, q, n);
}

function manageWars(g: Game, c: CountryId) {
  const s = g.s, x = s.c[c], P = PROFILE[x.profile];
  for (const w of warsOf(g, c)) {
    if (!s.wars.includes(w)) continue;
    const side = sideOf(w, c)!, mine = side === 'a' ? w.bar : -w.bar, lead = c === w.att || c === w.def, months = s.month - w.start;
    if (!lead) { if (x.exh > 70 || (rel(g, c, w.def) < 0 && side === 'd')) leaveWar(g, w, c); continue; }
    const foe = side === 'a' ? w.def : w.att, n = warsOf(g, c).length;
    w.orders[c] = { pct: Math.floor((side === 'a' ? 75 : 85) / n), stance: side === 'a' ? (w.delta < -3 && months > 4 ? 'conter' : 'atacar') : w.delta < -4 ? 'atacar' : 'conter' };
    const surrendered = side === 'a' ? w.capit === 1 : w.capit === -1;
    if (surrendered || mine >= 85) { // vencedor escolhe os termos conforme o perfil
      const small = g.d.e[foe] < g.d.e[c] * 0.6, danger = x.threat > 45;
      const mineBack = claimable(g, w, c).some((x) => PROV[x].of === c), sp = modestSplit(g, w, c), wants = Object.keys(sp).length > 0 && (mineBack || (x.profile === 'exp' && !danger && (foe === s.player || !small)));
      const order: Term[] = wants ? ['cede', 'vassal', 'reparation'] : foe === s.player ? ['vassal', 'reparation'] : x.profile === 'exp' && small && !danger ? ['annex', 'vassal', 'reparation'] : ['vassal', 'reparation'];
      for (const t of order) if (!canTerm(g, w, c, t) && (surrendered || termVerdict(g, w, c, t, sp).score >= 0)) { applyTerm(g, w, c, t, sp); break; }
      if (s.wars.includes(w) && surrendered) applyTerm(g, w, c, 'reparation');
      continue;
    }
    const tired = x.exh >= P.tired || months > 36 || (Math.abs(w.delta) < 3 && months > 9) || (side === 'a' && mine <= -40);
    if (!tired) continue;
    const t: Term = mine >= 25 ? 'reparation' : 'white';
    if (canTerm(g, w, c, t)) continue;
    if (foe === s.player) offer(g, t === 'reparation' ? 'reparation' : 'white', c, w.id); // ao jogador, a IA cansada oferece trégua
    else if (termVerdict(g, w, c, t).score >= 0 || (PROFILE[s.c[foe].profile].tired <= s.c[foe].exh) || months > 40) applyTerm(g, w, c, t);
  }
}

interface Act { u: number; run: () => void }
function diplomacy(g: Game, c: CountryId, major: boolean) {
  const s = g.s, x = s.c[c], w = W[x.profile], P = s.player, acts: Act[] = [];
  const adj = [...g.d.adj[c].keys()], others = major ? g.d.alive : [...new Set([...adj, ...g.d.rank.slice(0, 15)])];
  // comércio
  if (g.d.trade[c].length < slots(g, c) && x.pi >= TREATY_COST.trade!) {
    let best: CountryId | null = null, bv = 0;
    for (const o of others) {
      if (o === c || g.d.trade[c].includes(o) || rel(g, c, o) < 0) continue;
      let v = tradeValue(g, c, o); if (g.d.trade[o].length >= slots(g, o)) continue;
      for (let k = 0; k < 4; k++) if (C[c].res[k] < 0 && deficit(g, c, k) > 0 && C[o].res[k] > 0) v *= 1.6;
      if (v > bv) { bv = v; best = o; }
    }
    if (best) { const o = best; acts.push({ u: w.eco * 20, run: () => (o === P ? offer(g, 'trade', c) : void (!canPropose(g, 'trade', c, o) && verdict(g, 'trade', c, o).score >= 0 && propose(g, 'trade', c, o))) }); }
  }
  // segurança: vizinho hostil mais forte
  const menace = adj.filter((o) => rel(g, c, o) < 10 && power(g, o) > power(g, c) * 1.3 && !treaty(g, 'nap', c, o) && !treaty(g, 'ally', c, o) && !atWar(g, c, o)).sort((a, b) => power(g, b) - power(g, a))[0];
  if (menace && x.pi >= 2 && x.profile !== 'exp') acts.push({ u: w.seg * 22, run: () => (menace === P ? offer(g, 'nap', c) : void (verdict(g, 'nap', c, menace).score >= 0 && propose(g, 'nap', c, menace))) });
  if (x.pi >= 10 && alliesOf(g, c).length < 3 && !x.patron) {
    const f = others.filter((o) => o !== c && rel(g, c, o) >= 35 && !treaty(g, 'ally', c, o) && !atWar(g, c, o)).sort((a, b) => rel(g, c, b) + power(g, b) / 100 - rel(g, c, a) - power(g, a) / 100)[0];
    if (f && !canPropose(g, 'ally', c, f)) acts.push({ u: w.seg * (menace ? 26 : 9), run: () => (f === P ? offer(g, 'ally', c) : void (verdict(g, 'ally', c, f).score >= 0 && propose(g, 'ally', c, f))) });
  }
  if (major) {
    // influência: melhor relação votos/custo, reforçando o que já existe; reage a quem ameaça vencer
    if (x.pi > 10) {
      let best: CountryId | null = null, bv = 0; const focus = x.profile === 'dip' ? 1.3 : 1;
      for (const o of g.d.alive) {
        if (o === c || s.c[o].bond === 'vassal' || (o === P) || g.d.e[o] > g.d.e[c] * 0.7 || canInfluence(g, c, o)) continue;
        const i = infl(g, c, o), p = s.c[o].patron;
        if (p === c && i > 62) continue;
        let v = ((votes(g, o) + 1) / inflCost(g, o)) * (1 + rel(g, c, o) / 70) * (0.6 + i / 45) * (C[c].cont === C[o].cont ? 1.5 : 1) * focus;
        if (p && p !== c) v *= s.c[p].mandate > 30 && rel(g, c, p) < 50 ? 2.4 : 0.6;
        if (v > bv) { bv = v; best = o; }
      }
      if (best) { const o = best; acts.push({ u: w.inf * 18, run: () => void influence(g, c, o) }); }
    }
    // sanções a rivais ou agressores
    if (x.pi > 12) {
      const foe = g.d.alive.find((o) => o !== c && !canSanction(g, c, o) && (rel(g, c, o) <= -75 || (feared(g, o) && rel(g, c, o) < -25) || (s.c[o].threat > 50 && rel(g, c, o) < -35 && C[o].cont === C[c].cont)) && Object.keys(s.sanctions).filter((k) => k.startsWith(c)).length < 4 && s.c[c].patron !== o);
      if (foe) acts.push({ u: w.seg * 14, run: () => void sanction(g, c, foe) });
    }
    for (const k of Object.keys(s.sanctions)) if (k.startsWith(c + '>') && rel(g, c, k.slice(4)) > -45 && s.c[k.slice(4)].threat < 25 && !feared(g, k.slice(4))) acts.push({ u: 12, run: () => void liftSanction(g, c, k.slice(4)) });
    // investimento externo
    const L = ledger(g, c), free = x.treasury - 5 * L.revenue;
    if (free > 0) {
      const o = g.d.alive.filter((t) => t !== c && t !== P && g.d.e[t] < g.d.e[c] * 0.5 && investCost(g, c, t, s.invest[key(c, t)] ?? 0) < free && !canInvest(g, c, t) && C[t].cont === C[c].cont).sort((a, b) => rel(g, c, b) - rel(g, c, a) || (a < b ? -1 : 1))[0];
      if (o) acts.push({ u: w.eco * 15, run: () => void invest(g, c, o) });
    }
    const it = clientsOf(g, c).find((o) => !canIntegrate(g, c, o)); if (it && x.profile !== 'eco' && rand(s) < 0.04) acts.push({ u: 16, run: () => void integrate(g, c, it) });
  }
  acts.sort((a, b) => b.u - a.u).slice(0, major ? 2 : 1).forEach((a) => a.run());
}

let LEAD: Record<CountryId, number> = {}; // quem está perto de vencer, recalculado a cada mês
const feared = (g: Game, o: CountryId) => g.s.c[o].threat >= B.COALITION || (LEAD[o] ?? 0) >= 0.9;
/** Líder pacífico sofre pressão e sanções; só quem também agride provoca coalizão militar. */
const hunted = (g: Game, o: CountryId) => g.s.c[o].threat >= B.COALITION || ((LEAD[o] ?? 0) >= 0.9 && g.s.c[o].threat >= B.COALITION_NEAR);
/** Potências se afastam de quem assusta ou está perto de dominar o mundo. */
function fear(g: Game) {
  for (const o of g.d.alive) { const v = Math.max(g.s.c[o].threat >= 40 ? g.s.c[o].threat / 100 : 0, LEAD[o] ?? 0); if (!v) continue;
    for (const c of g.d.rank.slice(0, 14)) if (c !== o && g.s.c[c].patron !== o && !treaty(g, 'ally', c, o)) motive(g, c, o, -Math.round(9 * v), 'Teme seu poder'); }
}
/** Coalizão ofensiva: potências sem laço com o alvo se juntam contra quem assusta. */
function coalition(g: Game, c: CountryId) {
  const s = g.s; if (!fit(g, c)) return;
  for (const o of Object.keys(s.c)) {
    if (o === c || !s.c[o].alive || !hunted(g, o) || rel(g, c, o) > relMax(g, o)) continue;
    if (attacked(g, o) || opens(g, o) > s.month) continue; // um golpe por vez, com aviso antes e fôlego depois
    if (treaty(g, 'nap', c, o)) { breakTreaty(g, 'nap', c, o); return; } // aviso: a guerra só pode vir depois da trégua
    if (canDeclare(g, c, o)) continue;
    const x = plan(g, c, o); if (!x.strong || rand(s) > 0.3) continue;
    refresh(g); declareWar(g, c, o, 'Frear quem domina', x.pals); return;
  }
}
function considerWar(g: Game, c: CountryId) {
  const s = g.s, x = s.c[c], P = PROFILE[x.profile];
  if (warsOf(g, c).length || x.exh > 25 || x.stab < 42 || x.insolv || x.patron || P.minR > 5) return;
  if (x.treasury < 1.2 * ledger(g, c).revenue) return;
  let best: CountryId | null = null, bu = 0;
  for (const o of g.d.adj[c].keys()) {
    if (x.profile === 'exp' && rel(g, c, o) < -25 && treaty(g, 'nap', c, o) && rand(s) < 0.15 && power(g, c) > power(g, o) * 1.5) { breakTreaty(g, 'nap', c, o); continue; }
    if (canDeclare(g, c, o)) continue;
    const why = justification(g, c, o), r = rel(g, c, o);
    if (!why && (x.profile !== 'exp' || r > 25 || x.threat > 20)) continue;
    if (o === s.player && s.month < 18) continue; // carência para quem está começando
    const f = forecast(g, c, o); if (f.ratio < P.minR) continue;
    const u = 10 + (g.d.e[o] / g.d.e[c]) * 40 - r * 0.3 - x.threat * 0.8 - f.defs.length * 8 + (why ? 10 : -4) + C[o].res.filter((v) => v > 1).length * 4;
    if (u > bu) { bu = u; best = o; }
  }
  if (best && bu > 16 && rand(s) < 0.5) { refresh(g); declareWar(g, c, best); }
}

/** O país para de repetir a proposta por um tempo. */
export function hush(g: Game, o: Offer, months: number) { if (o.t === 'trade' || o.t === 'nap' || o.t === 'ally') (g.s.quiet ??= {})[`${o.t}>${o.from}`] = g.s.month + months; }
/** Jogador responde a uma proposta. */
export function answerOffer(g: Game, o: Offer, yes: boolean): string | null {
  const s = g.s, p = s.player; s.offers = s.offers.filter((x) => x.id !== o.id);
  if (!yes) { hush(g, o, B.QUIET_NO); return null; }
  if (o.t === 'trade' && g.d.trade[p].length >= slots(g, p)) return `Limite de ${slots(g, p)} acordos comerciais: encerre um antes`;
  if (o.t === 'trade' || o.t === 'nap' || o.t === 'ally') {
    const no = blocked(g, o.t, p, o.from); if (no) return no; // o mundo pode ter mudado desde a proposta
    if (o.t === 'ally' && alliesOf(g, o.from).length >= 5) return `${name(o.from)} já tem aliados demais`;
    if (o.t === 'trade' && g.d.trade[o.from].length >= slots(g, o.from)) return `${name(o.from)} já fechou outros acordos`;
    sign(g, o.t, o.from, p); event(g, 'tratado', [o.from, p], `${{ trade: 'Acordo comercial', nap: 'Não agressão', ally: 'Aliança defensiva' }[o.t]}: ${name(o.from)} e ${name(p)}`, 30);
  } else if (o.t === 'white' || o.t === 'reparation') { const w = s.wars.find((x) => x.id === o.war); if (w) applyTerm(g, w, o.from, o.t); }
  return null;
}
