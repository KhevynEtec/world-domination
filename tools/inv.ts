import { derive, type Game, atWar, treaty, warsOf, clientsOf, sideOf, key } from '../src/core/game';
import { PROV } from '../src/core/provinces';
import { IDS, TERRITORIES } from '../src/core/world';
import { invest, buy, maxBuy } from '../src/economy/economy';
import * as W from '../src/military/war';
import * as U from '../src/military/ultimatum';
import * as D from '../src/politics/politics';
import { answerBid } from '../src/ai/pressure';
import { answerOffer } from '../src/ai/ai';
import { answerDilemma } from '../src/politics/internal';
import { DOCTRINE, DOCTRINES, adopt } from '../src/politics/doctrines';
import { SPIES, sendSpy } from '../src/politics/spies';
import { ASKS, answerAsk, court } from '../src/politics/demands';
import { calm, rebels, rebelsOf } from '../src/politics/rebels';
import { FEATS, reached } from '../src/core/feats';
export const bad = new Map<string, { n: number; ex: string }>();
export function check(g: Game, tag: string) {
  const s = g.s, hit = (k: string, x: string) => { const e = bad.get(k); if (e) e.n++; else bad.set(k, { n: 1, ex: `${tag} m${s.month}: ${x}` }); };
  const fin = (x: any, p: string) => { if (typeof x === 'number') { if (!Number.isFinite(x)) hit('NaN/Inf', p); } else if (x && typeof x === 'object') for (const k in x) fin(x[k], p + '.' + k); };
  fin({ ...s, events: 0, rel: 0 }, 's'); for (const v of s.rel) if (!Number.isFinite(v)) hit('NaN rel', '');
  for (const t of TERRITORIES) { const o = s.t[t.id].owner; if (o && !s.c[o].alive) hit('território de país morto', t.id); if (s.t[t.id].integ < 0 || s.t[t.id].integ > 100) hit('integ', t.id); }
  for (const t in s.t) if (PROV[t]) { const x = s.t[t], h = s.t[PROV[t].of]; if (!x.owner || !s.c[x.owner].alive) hit('província de país morto', t); if (x.owner === h.owner) hit('província não reunida', t); if (PROV[t].seat) hit('capital cedida', t); if (!(x.gdp > 0) || !(h.gdp > 0) || x.integ < 0 || x.integ > 100) hit('província inválida', t); if (!g.d.own[x.owner!].includes(t)) hit('província fora da lista', t); }
  const own: any = {}; for (const t of TERRITORIES) { const o = s.t[t.id].owner; if (o) own[o] = 1; }
  for (const id of IDS) { const c = s.c[id];
    if (c.alive && !own[id]) hit('vivo sem território', id); if (c.alive && s.t[id].owner !== id) hit('vivo sem território natal', id);
    if (!c.alive && (c.patron || c.queue.length || c.army.arm)) hit('morto com resto', id);
    if (c.patron) { if (!s.c[c.patron].alive) hit('patrono morto', id); if (s.c[c.patron].patron) hit('cadeia de patronos', `${id}->${c.patron}(${c.bond})->${s.c[c.patron].patron}(${s.c[c.patron].bond})`); if (atWar(g, id, c.patron)) hit('cliente em guerra com patrono', `${id}/${c.patron} ${c.bond}`); }
    if (!!c.patron !== !!c.bond) hit('patron/bond', id);
    for (const k of ['arm', 'air', 'bat', 'nav'] as const) if (c.army[k] < 0) hit('exército negativo', id);
    if (c.stab < 0 || c.stab > 100) hit('stab fora de 0..100', id + ' ' + c.stab); if (c.threat > 100) hit('threat>100', id + c.threat); if (c.pi < 0) hit('pi<0', id);
  }
  const seen = new Map<string, any>();
  for (const t of s.treaties) { const k = t.t + [t.a, t.b].sort().join(''); if (seen.has(k)) hit('tratado duplicado ' + t.t, `${t.a}-${t.b} ` + JSON.stringify([seen.get(k), t])); seen.set(k, t);
    if (!s.c[t.a].alive || !s.c[t.b].alive) hit('tratado com morto', t.t + t.a + t.b);
    if (atWar(g, t.a, t.b)) hit('em guerra com tratado ' + t.t, t.a + '-' + t.b);
    if ((t.t === 'trade' || t.t === 'ally' || t.t === 'nap') && (key(t.a, t.b) in s.sanctions || key(t.b, t.a) in s.sanctions)) hit('sanção com tratado ' + t.t, t.a + '-' + t.b); }
  for (const id of IDS) { const l = s.c[id].doct ?? []; if (l.length > 3 || new Set(l).size !== l.length || l.some((x) => l.includes(DOCTRINE[x].vs))) hit('doutrinas opostas ou demais', id + l); }
  for (const x of s.spies ?? []) if (x.end <= s.month || !s.c[x.a].alive || !s.c[x.b].alive) hit('espião esquecido', x.a + x.b);
  if (reached(g).some((x) => !FEATS.some((f) => f.id === x))) hit('conquista desconhecida', ''); for (const f of FEATS) if (f.pct && !(f.pct(g) >= 0 && f.pct(g) <= 1)) hit('conquista fora de 0..1', f.id);
  if ((s.rebels ?? []).length !== rebels(g).length) hit('rebelião sem sentido', JSON.stringify(s.rebels)); for (const x of s.rebels ?? []) if (x.v < 0 || x.v > 100) hit('rebelião fora de 0..100', x.t + x.v);
  if (new Set((s.rebels ?? []).map((x) => x.t)).size !== (s.rebels ?? []).length) hit('rebelião repetida', ''); if (s.grp) { for (const v of Object.values(s.grp.mood)) if (v < 0 || v > 100) hit('humor fora de 0..100', '' + v); if (s.grp.vow && !ASKS[s.grp.vow.d]) hit('promessa desconhecida', ''); }
  const lead = new Set<string>();
  for (const w of s.wars) { const A = [w.att, ...w.attAllies], B = [w.def, ...w.defAllies]; for (const x of [...A, ...B]) { if (!s.c[x].alive) hit('morto em guerra', x); if (!w.orders[x]) hit('guerra sem ordem', x); }
    if (new Set([...A, ...B]).size !== A.length + B.length) hit('país repetido na guerra', [...A, '|', ...B].join()); const k = [w.att, w.def].sort().join(); if (lead.has(k)) hit('guerra duplicada', k); lead.add(k);
    for (const x of B) for (const y of B) if (x < y && atWar(g, x, y)) hit('codefensores inimigos entre si', `${x}-${y} def ${w.def}`); }
  for (const m of ['sanctions', 'infl', 'inflCd', 'invest'] as const) for (const k in s[m]) if (!s.c[k.slice(0, 3)].alive || !s.c[k.slice(4, 7)].alive) hit(m + ' com morto', k);
  for (const u of s.ults ?? []) { if (!s.c[u.a].alive || !s.c[u.b].alive) hit('ultimato com morto', u.a + u.b); if (atWar(g, u.a, u.b)) hit('ultimato já em guerra', u.a + u.b); const L = [u.a, u.b, ...u.sa, ...u.sb]; if (new Set(L).size !== L.length) hit('país dos dois lados do ultimato', L.join()); if (s.month > (u.ready ?? u.end)) hit('ultimato vencido', u.a + u.b); }
  for (const o of s.offers) { if (o.t === 'side' && !s.ults?.some((u) => u.id === o.ult)) hit('escolha de lado sem ultimato', ''); if (o.war !== undefined && !s.wars.some((w) => w.id === o.war)) hit('oferta de guerra extinta', o.t); if (!s.c[o.from].alive) hit('oferta de morto', o.t); if (['trade','nap','ally'].includes(o.t)) { if (atWar(g, o.from, s.player)) hit('oferta válida em guerra', o.t + o.from); if (treaty(g, o.t as any, o.from, s.player)) hit('oferta de tratado já em vigor', o.t); if (o.t !== 'white' && (key(o.from, s.player) in s.sanctions || key(s.player, o.from) in s.sanctions)) hit('oferta com sanção', o.t + o.from); } }
  const d = derive(s); for (const id of IDS) if (Math.abs(d.e[id] - g.d.e[id]) > 1e-6 || d.own[id].length !== g.d.own[id].length || [...d.trade[id]].sort().join() !== [...g.d.trade[id]].sort().join()) hit('d velho ao fim do mês', id);
  if (!s.c[s.player].alive) hit('jogador morto', s.player);
}
/** jogador aleatório, só com ações que a interface permite. nível de ousadia 0..1 */
export function player(g: Game, r: () => number, war: number) {
  const p = g.s.player, S = g.s, act = (f: () => any) => { const e = f(); g.d = derive(g.s); return e; }; if (!S.c[p].alive) return;
  const pick = () => g.d.alive[Math.floor(r() * g.d.alive.length)];
  for (const o of [...S.offers]) if (r() < 0.6) act(() => { if (o.t === 'dilemma') { answerDilemma(g, o.d!, r() < 0.5 ? 0 : 1); S.offers = S.offers.filter((z) => z.id !== o.id); } else if (o.t === 'call') { W.joinWar(g, p, o.war!, r() < 0.7); S.offers = S.offers.filter((z) => z.id !== o.id); } else if (o.t === 'ask') answerAsk(g, o, r() < 0.6); else if (o.t === 'side') U.answerSide(g, o, r() < 0.4 ? 'a' : r() < 0.7 ? 'b' : null); else if (o.t === 'bid') answerBid(g, o, r() < 0.5); else answerOffer(g, o, r() < 0.8); });
  for (const q of ['arm', 'air', 'bat', 'nav'] as const) { const n = maxBuy(g, p, q); if (n && r() < 0.7) act(() => buy(g, p, q, Math.ceil(n / 3))); }
  for (let i = 0; i < 12; i++) { const x = pick(); if (x === p || atWar(g, p, x)) continue; const k = r();
    act(() => k < .2 ? D.propose(g, 'trade', p, x) : k < .3 ? D.propose(g, 'nap', p, x) : k < .45 ? D.propose(g, 'ally', p, x) : k < .7 ? D.influence(g, p, x) : k < .8 ? invest(g, p, x) : k < .85 ? D.sanction(g, p, x) : k < .9 ? D.liftSanction(g, p, x) : D.gift(g, p, x)); }
  for (const x of clientsOf(g, p)) act(() => D.integrate(g, p, x));
  for (const w of warsOf(g, p)) { if (!S.wars.includes(w)) continue; if (w.att === p || w.def === p) { for (const t of (['annex', 'cede', 'liberate', 'vassal', 'reparation', 'white'] as const)) if (r() < 0.5 && !act(() => W.proposePeace(g, w, p, t))) break; if (S.wars.includes(w) && r() < 0.02 && (sideOf(w, p) === 'a' ? w.bar : -w.bar) < -15) act(() => W.surrender(g, w, p)); } else if (r() < 0.05) act(() => W.leaveWar(g, w, p)); }
  for (const u of U.ultsOf(g)) if (u.a === p) { for (const { x } of U.backers(g, u, 'a').slice(0, 2)) act(() => U.askBack(g, u.id, p, x)); if (u.ready) act(() => (r() < 0.6 ? U.strike(g, u) : U.dropUlt(g, u))); } else if (u.b === p) { for (const { x } of U.backers(g, u, 'b').slice(0, 2)) act(() => U.askBack(g, u.id, p, x)); if (r() < 0.15) act(() => U.yieldUlt(g, u)); }
  if (r() < 0.3) for (const x of g.d.adj[p].keys()) if (!U.canUlt(g, p, x)) { const w = (['prov', 'money', 'free', 'vassal'] as const).filter((k) => !U.canWant(g, p, x, k)), k = w[Math.floor(r() * w.length)]; if (k) act(() => U.giveUlt(g, p, x, k, k === 'prov' ? U.wantedProvs(g, p, x)[0] : undefined)); break; }
  if (r() < 0.2) act(() => court(g, (['mil', 'emp', 'povo'] as const)[Math.floor(r() * 3)])); for (const x of rebelsOf(g, p)) if (r() < 0.4) act(() => calm(g, x.t, (['negociar', 'reprimir', 'autonomia'] as const)[Math.floor(r() * 3)]));
  if (r() < 0.3) act(() => adopt(g, p, DOCTRINES[Math.floor(r() * 8)].id)); if (r() < 0.4) { const b = r() < 0.5 ? pick() : [...g.d.adj[p].keys()][0]; if (b) act(() => sendSpy(g, p, b, SPIES[Math.floor(r() * SPIES.length)])); }
  if (r() < war) for (const x of g.d.adj[p].keys()) if (!W.canDeclare(g, p, x) && W.forecast(g, p, x).ratio > 1) { act(() => W.declareWith(g, p, x, W.readyAllies(g, p, x))); break; }
}
export const mul = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
