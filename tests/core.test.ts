import { describe, expect, it } from 'vitest';
import { PROV, PROVINCES, PROVS_OF, moveProvince } from '../src/core/provinces';
import { badSplit, claimable, cost, fairSplit, modestSplit, worth } from '../src/military/cession';
import { occupation, occupy, setAim } from '../src/military/occupation';
import { derive, type Game, atWar, key, motive, rel, treaty } from '../src/core/game';
import { HOST } from '../src/core/hosts';
import { type Dep, RICH0 } from '../src/core/deposits';
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { C, IDS, TERRITORIES } from '../src/core/world';
import { buy, canInvest, invest, ledger, maxBuy, quote } from '../src/economy/economy';
import { answerOffer } from '../src/ai/ai';
import { canExploit, exploit, exploitMonths, level, sites } from '../src/economy/resources';
import { applyTerm, callAlly, canCall, canTerm, declareWith, readyAllies, sideForces, canDeclare, declareWar, forecast, joinWar, justification, proposePeace, surrender, termVerdict } from '../src/military/war';
import { mark, outcomes, pace, preview, refusal, stand, surrenderPreview, won } from '../src/military/ending';
import { NATION, NATIONS } from '../src/core/nations';
import { flagOf, name } from '../src/core/world';
import flagIx from '../src/data/flags.json';
import { de } from '../src/core/text';
import { canForm, form } from '../src/politics/nations';
import { answerBid, answerDemand, exposed } from '../src/ai/pressure';
import { progress } from '../src/core/victory';
import { STEPS, advice, firstIncome, goalHint, incomes, settle, startTeach, teachMonth } from '../src/ui/guide';
import { FOCI, FOCUS, canFocus, done, dropFocus, setFocus } from '../src/politics/focus';
import { focusGo } from '../src/ui/guide';
import { attacked, opens, risk } from '../src/ai/coalition';
import { peaceGame } from '../src/military/ending';
import * as D from '../src/politics/politics';
import { armyCap, armyValue, power } from '../src/military/power';
import { parse, serialize } from '../src/save/save';
const run = (g: Game, n: number) => { for (let i = 0; i < n; i++) advance(g); return g; };
const allFinite = (x: unknown, path = ''): string[] => typeof x === 'number' ? (Number.isFinite(x) ? [] : [path]) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => allFinite(v, path + '.' + k)) : [];

describe('simulação', () => {
  it('mesma semente gera o mesmo mundo', () => { expect(serialize(run(newGame('BRA', 7), 24).s)).toBe(serialize(run(newGame('BRA', 7), 24).s)); }, 15000);
  it('sementes diferentes divergem', () => { expect(serialize(run(newGame('BRA', 7), 24).s)).not.toBe(serialize(run(newGame('BRA', 8), 24).s)); }, 15000);
  it('60 meses sem valores inválidos e com todo território sob dono coerente', () => {
    const g = run(newGame('NGA', 3), 60); expect(allFinite(g.s)).toEqual([]);
    for (const t of TERRITORIES) { const o = g.s.t[t.id].owner; if (o) expect(g.s.c[o].alive, `${t.id} de ${o}`).toBe(true); }
    for (const id of IDS) if (g.s.c[id].alive) expect(g.d.own[id].length, id).toBeGreaterThan(0);
    for (const w of g.s.wars) { expect(g.s.c[w.att].alive && g.s.c[w.def].alive).toBe(true); expect(Math.abs(w.bar)).toBeLessThanOrEqual(100); }
  });
  it('todos os 199 países começam jogáveis e sem quebrar no primeiro mês', () => { const g = newGame('BRA', 1); expect(IDS.length).toBe(199); for (const id of IDS) expect(ledger(g, id).net, id).toBeGreaterThan(-g.s.c[id].treasury); for (const id of ['VAT', 'NRU', 'TWN', 'SOL', 'PRK']) expect(newGame(id, 1).s.player).toBe(id); });
});
describe('salvamento', () => {
  it('ida e volta preserva a partida e o futuro', () => {
    const a = run(newGame('PRT', 5), 14), s = parse(serialize(a.s)), b: Game = { s, d: derive(s) };
    expect(b.s.month).toBe(a.s.month); expect(serialize(b.s)).toBe(serialize(a.s)); run(b, 3); expect(allFinite(b.s)).toEqual([]);
  });
  it('recusa lixo, versão futura e dados danificados', () => {
    expect(() => parse('{}')).toThrow(); expect(() => parse('oi')).toThrow(); const s = JSON.parse(serialize(newGame('BRA', 1).s));
    expect(() => parse(JSON.stringify({ ...s, v: 99 }))).toThrow(/mais nova/); s.c.ARG.treasury = 'x'; expect(() => parse(JSON.stringify(s))).toThrow(/danificada/);
  });
});
describe('regras', () => {
  it('compra debita o tesouro e entrega depois', () => { const g = newGame('BRA', 1), c = g.s.c.BRA, t0 = c.treasury, a0 = c.army.arm, q = quote(g, 'BRA', 'arm', 1); expect(maxBuy(g, 'BRA', 'arm')).toBeGreaterThan(0); expect(buy(g, 'BRA', 'arm', 1)).toBeNull(); expect(c.treasury).toBeCloseTo(t0 - q.cost); expect(c.army.arm).toBe(a0); run(g, q.months + 1); expect(c.army.arm).toBeGreaterThan(a0 * 0.95); });
  it('não compra sem dinheiro', () => { const g = newGame('BRA', 1); g.s.c.BRA.treasury = 0; expect(buy(g, 'BRA', 'arm', 1)).toBeTypeOf('string'); });
  it('tratado aceito vale, e rompê-lo custa relação e confiança', () => {
    const g = newGame('BRA', 1); g.s.c.BRA.pi = 40; const x = IDS.find((i) => i !== 'BRA' && !D.canPropose(g, 'trade', 'BRA', i) && D.verdict(g, 'trade', 'BRA', i).score >= 0)!;
    expect(D.propose(g, 'trade', 'BRA', x)).toBeNull(); g.d = derive(g.s); expect(treaty(g, 'trade', 'BRA', x)).toBeTruthy(); const r = rel(g, 'BRA', x), t = g.s.c.BRA.trust;
    expect(D.breakTreaty(g, 'trade', 'BRA', x)).toBeNull(); g.d = derive(g.s); expect(rel(g, 'BRA', x)).toBeLessThan(r); expect(g.s.c.BRA.trust).toBeLessThan(t);
  });
  it('pacto de não agressão impede guerra', () => { const g = newGame('BRA', 1); g.s.c.BRA.pi = 40; g.s.treaties.push({ t: 'nap', a: 'BRA', b: 'VEN', start: 0, end: 36 }); g.d = derive(g.s); expect(canDeclare(g, 'BRA', 'VEN')).toBeTypeOf('string'); });
  it('guerra custa estabilidade, começa depois do aviso e termina em trégua', () => {
    const g = newGame('BRA', 1), s0 = g.s.c.BRA.stab; expect(declareWar(g, 'BRA', 'VEN')).toBeNull(); g.d = derive(g.s); expect(atWar(g, 'BRA', 'VEN')).toBe(true); expect(g.s.c.BRA.stab).toBeLessThan(s0); expect(g.s.wars[0].bar).toBe(0);
    let done = false; for (let i = 0; i < 60 && !done; i++) { advance(g); const w = g.s.wars.find((x) => x.att === 'BRA' && x.def === 'VEN'); if (!w) break; for (const t of ['vassal', 'annex', 'reparation', 'white'] as const) if (termVerdict(g, w, 'BRA', t).score >= 0 && !proposePeace(g, w, 'BRA', t)) { done = true; break; } }
    g.d = derive(g.s); expect(atWar(g, 'BRA', 'VEN')).toBe(false); if (g.s.c.VEN.alive) expect(canDeclare(g, 'BRA', 'VEN')).toBeTypeOf('string');
  });
  it('investimento cria dependência só com regra atendida', () => { const g = newGame('BRA', 1); g.s.c.BRA.treasury = 9999; const x = IDS.find((i) => i !== 'BRA' && !canInvest(g, 'BRA', i))!; expect(invest(g, 'BRA', x)).toBeNull(); expect(g.s.invest['BRA>' + x]).toBe(1); });
});
describe('brechas fechadas (relato de jogador)', () => {
  it('Vaticano rico não compra exército de potência nem o mundo inteiro', () => {
    const g = newGame('VAT', 1), x = g.s.c.VAT; x.treasury = 1e6;
    for (let i = 0; i < 24; i++) { for (const q of ['arm', 'air', 'bat'] as const) { const n = maxBuy(g, 'VAT', q); if (n) buy(g, 'VAT', q, n); } for (const o of IDS) if (o !== 'VAT') while (!canInvest(g, 'VAT', o)) invest(g, 'VAT', o); advance(g); }
    expect(armyValue(g, 'VAT', true)).toBeLessThanOrEqual(armyCap(g, 'VAT') + 1); expect(power(g, 'VAT')).toBeLessThan(power(g, 'ITA') / 20); expect(ledger(g, 'VAT').returns).toBeLessThan(3);
  });
  it('partida antiga com exército acima do teto perde a vantagem', () => { const g = newGame('VAT', 1); g.s.c.VAT.army.arm = 50000; expect(power(g, 'VAT')).toBeLessThan(power(g, 'USA')); });
  it('caixa parado perde valor', () => { const g = newGame('VAT', 1); g.s.c.VAT.treasury = 1e6; for (let i = 0; i < 60; i++) advance(g); expect(g.s.c.VAT.treasury).toBeLessThan(1.2e5); });
  it('dívida alta proíbe guerra, derruba a estabilidade e desfaz a tropa', () => {
    const g = newGame('BRA', 1), x = g.s.c.BRA, calm = D.stabilityTarget(g, 'BRA'); expect(canDeclare(g, 'BRA', 'BOL')).toBeNull(); x.treasury = -6 * ledger(g, 'BRA').revenue;
    expect(canDeclare(g, 'BRA', 'BOL')).toMatch(/Dívida/); expect(D.stabilityTarget(g, 'BRA')).toBeLessThan(calm - 10); const a = x.army.arm; advance(g); expect(x.army.arm).toBeLessThan(a * 0.985);
  });
});

describe('achados da revisão', () => {
  it('proposta antiga não vale depois que a guerra começa', () => { const g = newGame('BRA', 1); const o = { id: 9001, t: 'ally' as const, from: 'VEN', until: 9 }; g.s.offers.push(o); g.s.c.BRA.treasury = 500; expect(declareWar(g, 'BRA', 'VEN')).toBeNull(); expect(g.s.offers.some((x) => x.id === 9001)).toBe(false); expect(answerOffer(g, o, true)).toMatch(/guerra/); });
  it('entrar em guerra encerra pacto e comércio com o inimigo', () => { const g = newGame('BRA', 1); D.sign(g, 'nap', 'ARG', 'BRA'); expect(declareWar(g, 'BRA', 'URY')).toBeNull(); joinWar(g, 'ARG', g.s.wars.at(-1)!.id, true); expect(g.s.treaties.some((t) => t.t !== 'reparation' && [t.a, t.b].includes('ARG') && [t.a, t.b].includes('BRA'))).toBe(false); });
  it('ninguém lidera sendo liderado, por 60 meses', () => { const g = newGame('NRU', 3); for (let i = 0; i < 60; i++) { advance(g); for (const c of g.d.alive) { const p = g.s.c[c].patron; if (p) expect(g.s.c[p].patron, `${c}→${p}`).toBeNull(); } } });
  it('partida incompleta é recusada', () => { for (const k of ['offers', 'hist', 'invest', 'projects'] as const) { const s = JSON.parse(serialize(newGame('BRA', 1).s)); delete s[k]; expect(() => parse(JSON.stringify(s)), k).toThrow(/danificada/); } });
  it('partida da versão 1 ganha recursos e continua', () => { const s = JSON.parse(serialize(newGame('BRA', 1).s)); s.v = 1; delete s.projects; delete s.prices; const n = parse(JSON.stringify(s)), g = { s: n, d: derive(n) }; advance(g); expect(g.s.prices.length).toBe(10); });
});
describe('recursos naturais', () => {
  it('explorar custa, demora e passa a render', () => { const g = newGame('BRA', 1); g.s.c.BRA.treasury = 500; const x = sites(g, 'BRA').find((y) => y.lvl < 3)!, m = exploitMonths(x); expect(exploit(g, 'BRA', x.t, x.d)).toBeNull(); expect(g.s.c.BRA.treasury).toBeLessThan(500); expect(canExploit(g, 'BRA', x.t, x.d)).toMatch(/andamento/); for (let i = 0; i < m; i++) advance(g); expect(level(g, x.t, x.d)).toBe(x.lvl + 1); });
  it('a jazida muda de dono com o território', () => { const g = newGame('BRA', 1), n = sites(g, 'BRA').length; D.absorb(g, 'BRA', 'BOL', 60); expect(sites(g, 'BRA').length).toBeGreaterThan(n); expect(sites(g, 'BOL').length).toBe(0); });
});
describe('brechas achadas pelo revisor independente', () => {
  const tie = (g: Game, b: string, m = 60) => { const x = g.s.c[b]; D.setPatron(g, b, 'USA', 'assoc'); g.s.infl[`USA>${b}`] = 100; g.s.month = m; x.bondSince = 0; g.s.c.USA.treasury = 1e5; g.s.c.USA.pi = 40; };
  it('integração sem guerra não engole potência e tem intervalo', () => {
    const g = newGame('USA', 1); tie(g, 'JPN'); expect(D.canIntegrate(g, 'USA', 'JPN')).toMatch(/grande demais/);
    tie(g, 'PAN'); tie(g, 'CRI'); expect(D.integrate(g, 'USA', 'PAN')).toBeNull(); expect(g.s.t.PAN.peace).toBe(true); expect(D.canIntegrate(g, 'USA', 'CRI')).toMatch(/em curso/);
  });
  it('ajuda não se repete no mesmo mês', () => { const g = newGame('BRA', 1); g.s.c.BRA.treasury = 1e4; expect(D.gift(g, 'BRA', 'BOL')).toBeNull(); expect(D.canGift(g, 'BRA', 'BOL')).toMatch(/recente/); });
  it('investir de novo no mesmo país exige esperar as obras', () => { const g = newGame('USA', 1); g.s.c.USA.treasury = 1e5; expect(invest(g, 'USA', 'MEX')).toBeNull(); expect(canInvest(g, 'USA', 'MEX')).toMatch(/Obras/); g.s.month += 6; expect(canInvest(g, 'USA', 'MEX')).toBeNull(); });
  it('pactos têm limite e romper dá aviso antes da guerra', () => {
    const g = newGame('BRA', 1); g.s.c.BRA.pi = 40; for (const c of ['ARG', 'URY', 'PRY', 'BOL']) D.sign(g, 'nap', c, 'BRA'); expect(D.canPropose(g, 'nap', 'BRA', 'PER')).toMatch(/Limite/);
    expect(D.breakTreaty(g, 'nap', 'BRA', 'BOL')).toBeNull(); expect(canDeclare(g, 'BRA', 'BOL')).not.toBeNull();
  });
  it('rival disputa parceiro de quem cresce no comércio, e influência ou pagamento seguram', () => {
    const mk = () => { const g = newGame('BRA', 1); g.s.invest['BRA>ARG'] = 3; g.d = derive(g.s); return g; }, o = { id: 9100, t: 'bid' as const, from: 'USA', on: 'ARG', until: 2, n: 20 };
    const a = mk(); a.s.offers.push(o); a.s.c.BRA.treasury = 100; expect(answerBid(a, o, true)).toBeNull(); expect(a.s.invest['BRA>ARG']).toBe(3); expect(a.s.c.BRA.treasury).toBe(80); expect(exposed(a)).not.toContain('ARG');
    const b = mk(); b.s.offers.push(o); expect(answerBid(b, o, false)).toBeNull(); expect(b.s.invest['BRA>ARG']).toBe(2); expect(b.s.invest['USA>ARG']).toBe(1);
    const c = mk(); expect(exposed(c)).toContain('ARG'); c.s.infl['BRA>ARG'] = 40; expect(exposed(c)).not.toContain('ARG');
  });
  it('dificuldade muda receita e metas do jogador, e só dele', () => {
    const f = newGame('BRA', 1, 'facil'), n = newGame('BRA', 1), d = newGame('BRA', 1, 'dificil');
    expect(ledger(f, 'BRA').tax).toBeGreaterThan(ledger(n, 'BRA').tax); expect(ledger(d, 'BRA').tax).toBeLessThan(ledger(n, 'BRA').tax); expect(ledger(f, 'ARG').tax).toBe(ledger(n, 'ARG').tax);
    expect(progress(f, 'BRA').mil.goal).toBeLessThan(progress(n, 'BRA').mil.goal); expect(progress(d, 'USA').mil.goal).toBe(progress(n, 'USA').mil.goal); expect(parse(serialize(d.s)).diff).toBe('dificil');
  });
  it('metas acompanham o tamanho do país', () => { const v = progress(newGame('VAT', 1), 'VAT'), b = progress(newGame('BRA', 1), 'BRA'); expect(v.eco.depGoal).toBeLessThan(b.eco.depGoal); expect(v.eco.goal).toBeLessThan(b.eco.goal); });
  it('dilema ignorado tem custo', () => { const g = newGame('BRA', 1), run1 = (d: boolean) => { const h = newGame('BRA', 1); if (d) h.s.offers.push({ id: 9001, t: 'dilemma', from: 'BRA', until: h.s.month, d: 0 }); advance(h); advance(h); return h.s.c.BRA.stab; }; expect(g.s.month).toBe(0); expect(run1(true)).toBeLessThan(run1(false) - 2); });
  it('agressor temido enfrenta guerra ou sanções', () => { const g = newGame('BRA', 1); let hits = 0; const seen = new Set<number>(); for (let i = 0; i < 90; i++) { g.s.c.BRA.threat = 100; advance(g); for (const w of g.s.wars) if (w.def === 'BRA' && !seen.has(w.id)) { seen.add(w.id); hits++; } } expect(hits + Object.keys(g.s.sanctions).filter((k) => k.endsWith('>BRA')).length).toBeGreaterThan(0); }, 15000);
  it('vassalo pode negociar a independência', () => { const g = newGame('BRA', 1), x = g.s.c.BRA; D.setPatron(g, 'BRA', 'USA', 'vassal'); expect(D.canFree(g, 'BRA')).toMatch(/24 meses/); g.s.month += 30; x.stab = 70; x.pi = 30; x.treasury = 1e4; expect(D.buyFreedom(g, 'BRA')).toBeNull(); expect(x.patron).toBeNull(); });
});

describe('fim da guerra', () => {
  const fight = (bar: number) => { const g = newGame('BRA', 1); expect(declareWar(g, 'BRA', 'PRY')).toBeNull(); const w = g.s.wars.find((x) => x.att === 'BRA')!; g.s.month = w.start + 3; w.bar = bar; w.capit = bar >= 100 ? 1 : bar <= -100 ? -1 : 0; g.d = derive(g.s); return { g, w }; };
  it('a previsão não altera a partida e acerta o resultado', () => {
    for (const t of ['annex', 'vassal', 'reparation'] as const) { const { g, w } = fight(100), s0 = serialize(g.s); expect(won(w, 'BRA')).toBe(true); expect(refusal(g, w, 'BRA', t)).toBeNull(); const p = preview(g, w, 'BRA', t); expect(serialize(g.s)).toBe(s0); const m = mark(g); expect(proposePeace(g, w, 'BRA', t)).toBeNull(); g.d = derive(g.s); expect(stand(g, 'BRA')).toEqual(p); expect(outcomes(g, m).map((x) => [x.foe, x.kind])).toEqual([['PRY', t]]); }
  });
  it('derrota é reconhecida e a rendição cumpre a previsão', () => {
    for (const [bar, kind] of [[-30, 'lostReparation'], [-60, 'lostVassal']] as const) { const { g, w } = fight(bar); g.s.t.PRY.gdp = 1e5; g.d = derive(g.s); const p = surrenderPreview(g, w, 'BRA'), m = mark(g); expect(surrender(g, w, 'BRA')).toBeNull(); g.d = derive(g.s); expect(outcomes(g, m)[0].kind).toBe(kind); expect(stand(g, 'BRA')).toEqual(p); }
  });
  it('guerra em curso não gera resultado e o ritmo tem sinal', () => { const { g, w } = fight(40); expect(outcomes(g, mark(g))).toEqual([]); w.delta = 10; expect(pace(w, 'BRA')).toBe(6); expect(pace(w, 'PRY')).toBe(-6); w.delta = 0; expect(pace(w, 'BRA')).toBeNull(); });
});

describe('nações e pressão', () => {
  it('toda nação usa territórios que existem, uma vez cada, e pode ser alcançada', () => { for (const q of NATIONS) { expect(new Set(q.need).size).toBe(q.need.length); expect(q.min).toBeLessThanOrEqual(q.need.length); for (const t of [...q.need, ...q.by]) expect(IDS.includes(t), `${q.id} ${t}`).toBe(true); if (q.kind === 'nation') for (const c of q.by) expect(q.need).toContain(c); } expect(Object.keys(NATION).length).toBe(NATIONS.length); });
  it('toda nação tem bandeira própria no atlas', () => { const v = NATIONS.map((q) => (flagIx as Record<string, number>)[q.id]); expect(v.every((x) => x !== undefined)).toBe(true); expect(new Set(v).size).toBe(NATIONS.length); });
  it('Brasil com o Uruguai cria a Cisplatina', () => { const g = newGame('BRA', 1), q = NATION.cisplatina, x = g.s.c.BRA; x.treasury = 500; x.pi = 40; expect(canForm(g, 'BRA', q)).toMatch(/Uruguai/); D.absorb(g, 'BRA', 'URY', 0); expect(form(g, 'BRA', q)).toBeNull(); expect(name('URY')).toBe('Cisplatina'); expect(flagOf('URY')).toBe('cisplatina'); expect(flagOf('BRA')).toBe('BRA'); expect(g.s.t.URY.integ).toBe(50); expect(form(g, 'BRA', q)).toBe('Já formada'); });
  it('Rússia com oito repúblicas funda a União Soviética, salva e continua', () => {
    const g = newGame('RUS', 1), q = NATION.urss, x = g.s.c.RUS; x.treasury = 1e4; x.pi = 40; x.stab = 80; for (const t of ['BLR', 'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK', 'GEO']) D.absorb(g, 'RUS', t, 0); expect(canForm(g, 'RUS', q)).toMatch(/mais 1/);
    D.setPatron(g, 'ARM', 'RUS', 'vassal'); x.treasury = 1e4; expect(form(g, 'RUS', q)).toBeNull(); expect(de('RUS')).toBe('da União Soviética'); if (!canDeclare(g, 'RUS', 'LTU')) { declareWar(g, 'RUS', 'LTU'); expect(g.s.wars[0].why).not.toBe('Sem motivo'); }
    const s = parse(serialize(g.s)), h = { s, d: derive(s) }; expect(name('RUS')).toBe('União Soviética'); run(h, 6); expect(allFinite(h.s)).toEqual([]); newGame('BRA', 1); expect(name('RUS')).toBe('Rússia');
  });
  it('exigência: pagar custa, recusar marca a relação, calar é recusar', () => {
    const mk = () => { const g = newGame('PRY', 1); g.s.c.PRY.treasury = 200; const o = { id: 9000, t: 'demand' as const, from: 'BRA', until: 1, n: 60 }; g.s.offers.push(o); return { g, o }; };
    const a = mk(); expect(answerDemand(a.g, a.o, true)).toBeNull(); expect(a.g.s.c.PRY.treasury).toBe(140); expect(a.g.s.offers.length).toBe(0);
    const b = mk(), r = rel(b.g, 'PRY', 'BRA'); answerDemand(b.g, b.o, false); expect(rel(b.g, 'PRY', 'BRA')).toBe(r - 30); expect(b.g.s.c.PRY.treasury).toBe(200);
    const c = mk(); run(c.g, 2); expect(c.g.s.motives.some((m) => m.why === 'Exigência recusada')).toBe(true);
  });
  it('avanço militar começa em zero para todos', () => { for (const c of ['USA', 'BRA', 'VAT', 'RUS']) expect(progress(newGame(c, 1), c).mil.up).toBeLessThan(0.02); });
});

describe('ensino e caminho', () => {
  it('países variados recebem um primeiro passo que pode mesmo ser feito', () => { const none: string[] = []; for (const c of ['BRA', 'USA', 'VAT', 'PRK', 'TUV', 'UKR', 'NRU', 'LUX', 'AFG']) { const g = newGame(c, 1), f = firstIncome(g); if (!f) { none.push(c); continue; } expect(f.v, c).toBeGreaterThan(0); if (f.kind === 'trade') { const n = incomes(g); expect(D.propose(g, 'trade', c, f.c), c).toBeNull(); g.d = derive(g.s); expect(incomes(g), c).toBe(n + 1); } } expect(none).toEqual([]); });
  it('o passo do tutorial segue o que está na tela e sobrevive ao salvamento', () => {
    const g = newGame('BRA', 1), at = (n: number, panel: string | null, recap = false) => { g.s.teach = n; return settle(g, { panel, recap }); };
    startTeach(g); expect(g.s.teach).toBe(1); expect(parse(serialize(g.s)).teach).toBe(1); g.s.teach = 99; expect(parse(serialize(g.s)).teach).toBeUndefined();
    expect(at(1, null)).toBe(1); expect(at(3, null)).toBe(3); expect(at(3, 'country')).toBe(4); expect(at(4, null)).toBe(3); // fechou a ficha: volta à sugestão
    expect(at(6, null, true)).toBe(6); expect(at(6, 'report', true)).toBe(7); expect(at(7, 'report')).toBe(7); expect(at(7, null)).toBe(8); expect(at(6, null)).toBe(8); // recarregou sem resumo: não trava
    for (const [a, b] of [[2, 6], [5, 6], [8, 8]]) { g.s.teach = a; teachMonth(g); expect(g.s.teach).toBe(b); } expect(STEPS.length).toBe(9);
  });
  it('cada caminho gera uma sugestão executável e não muda a simulação', () => {
    for (const c of ['BRA', 'LUX', 'NGA']) { const g = newGame(c, 1); g.s.c[c].treasury = 5000; for (const p of ['economica', 'diplomatica', 'militar'] as const) expect(goalHint(g, p), c + p).not.toBeNull(); }
    const a = newGame('BRA', 3), b = newGame('BRA', 3); b.s.goal = 'militar'; b.s.teach = 1; run(a, 5); run(b, 5); delete b.s.goal; delete b.s.teach; expect(serialize(b.s)).toBe(serialize(a.s)); expect(advice(a).txt.length).toBeGreaterThan(5);
  });
});

describe('foco nacional', () => {
  const inv = (g: Game, n: number) => { g.s.invest['BRA>URY'] = (g.s.invest['BRA>URY'] ?? 0) + n; };
  it('conta só o que foi feito depois da escolha, paga uma vez e espera', () => {
    const g = newGame('BRA', 1); inv(g, 1); g.d = derive(g.s); expect(setFocus(g, FOCUS.capital)).toBeNull(); expect(done(g)).toBe(0); expect(canFocus(g, FOCUS.mercados)).toMatch(/atual/);
    inv(g, 2); expect(done(g)).toBe(2); run(g, 1); expect(g.s.focus).toBeDefined(); g.s.invest['BRA>PRY'] = 1; g.d = derive(g.s);
    const h = parse(serialize(g.s)); run(g, 1); expect(g.s.focus).toBeUndefined(); expect(g.s.events.filter((e) => e.txt.startsWith('Foco cumprido')).length).toBe(1);
    const k = { s: h, d: derive(h) }; delete h.focus; run(k, 1); expect(g.s.c.BRA.pi).toBeCloseTo(Math.min(40, k.s.c.BRA.pi + 8), 4); expect(g.s.c.BRA.stab).toBeGreaterThan(k.s.c.BRA.stab);
    expect(canFocus(g, FOCUS.capital)).toMatch(/Já cumprido/); expect(canFocus(g, FOCUS.alianca)).toMatch(/3 meses/); g.s.month += 24; expect(canFocus(g, FOCUS.capital)).toBeNull();
  });
  it('prazo vencido e desistência não pagam nem punem', () => { const g = newGame('BRA', 1); setFocus(g, FOCUS.alianca); g.s.focus!.at = -17; const st = g.s.c.BRA.treasury; run(g, 1); expect(g.s.focus).toBeUndefined(); expect(g.s.focusDone).toBeUndefined(); expect(g.s.c.BRA.treasury).toBeLessThan(st + 100); g.s.month += 3; expect(setFocus(g, FOCUS.alianca)).toBeNull(); expect(dropFocus(g)).toBeNull(); expect(canFocus(g, FOCUS.alianca)).toMatch(/Novo foco/); });
  it('todo foco disponível começa abaixo da meta e tem para onde ir', () => { for (const c of ['BRA', 'VAT', 'USA', 'UKR', 'NRU']) { const g = newGame(c, 1); let n = 0; for (const f of FOCI) if (!canFocus(g, f)) { n++; setFocus(g, f); expect(done(g), c + f.id).toBeLessThan(f.need); expect(focusGo(g)).toBeTruthy(); delete g.s.focus; } expect(n, c).toBeGreaterThan(2); } });
});

describe('aviso de coalizão', () => {
  const hated = (threat: number) => { const g = newGame('ARG', 4); g.s.month = 60; g.s.c.ARG.threat = threat; for (const c of g.d.rank.slice(0, 20)) if (c !== 'ARG') motive(g, 'ARG', c, -80, 'teste'); g.d = derive(g.s); return g; };
  it('níveis seguem a ameaça e só o alto aponta atacantes', () => { expect(risk(newGame('ARG', 1), 'ARG').level).toBe('low'); expect(risk(hated(45), 'ARG')).toMatchObject({ level: 'mid', heads: [] }); const r = risk(hated(90), 'ARG'); expect(r.level).toBe('high'); expect(r.heads.length).toBeGreaterThan(0); });
  it('quem foi atacado tem fôlego, e a queda da ameaça nesse prazo conta', () => { const g = hated(60); g.s.c.ARG.hitAt = 60; expect(opens(g, 'ARG')).toBe(84); expect(risk(g, 'ARG').level).toBe('mid'); g.s.c.ARG.threat = 90; expect(risk(g, 'ARG')).toMatchObject({ level: 'high', from: 84 }); });
  it('atacar sem parar não protege, e o mundo avisa 3 meses antes', () => { const g = hated(95); declareWar(g, 'ARG', 'URY'); expect(attacked(g, 'ARG')).toBe(false); expect(risk(g, 'ARG').heads.length).toBeGreaterThan(0); advance(g); expect(g.s.c.ARG.alarm).toBeDefined(); expect(g.s.events.some((e) => e.txt.startsWith('Potências discutem'))).toBe(true); const a = g.s.c.ARG.alarm!; while (g.s.month < a + 40 && !attacked(g, 'ARG')) { g.s.c.ARG.threat = 95; advance(g); } expect(attacked(g, 'ARG')).toBe(true); expect(g.s.month).toBeGreaterThanOrEqual(a + 3); });
  it('prever o destino não altera a partida, e anexar assusta mais que vassalagem', () => { const g = newGame('BRA', 1); declareWar(g, 'BRA', 'PRY'); const w = g.s.wars[0]; w.bar = 100; w.capit = 1; g.d = derive(g.s); const a0 = serialize(g.s), a = risk(peaceGame(g, w, 'BRA', 'annex'), 'BRA'), v = risk(peaceGame(g, w, 'BRA', 'vassal'), 'BRA'); expect(a.threat).toBeGreaterThan(v.threat); expect(serialize(g.s)).toBe(a0); });
});

describe('novato', () => {
  it('proposta recusada ou ignorada não volta logo', () => {
    const g = newGame('BRA', 7919), seen: Record<string, number[]> = {}, ids = new Set<number>();
    while (g.s.month < 23) { advance(g); for (const o of g.s.offers) if (['trade', 'nap', 'ally'].includes(o.t) && !ids.has(o.id)) { ids.add(o.id); (seen[o.t + o.from] ??= []).push(g.s.month); } for (const o of [...g.s.offers]) if (o.t === 'ally') answerOffer(g, o, false); }
    expect(ids.size).toBeGreaterThan(0); for (const k in seen) { expect(seen[k].filter((_, i) => i && seen[k][i] - seen[k][i - 1] < 12)).toEqual([]); if (k.startsWith('ally')) expect(seen[k].length).toBe(1); }
  });
  it('sem caminho escolhido a dica pede a escolha; com caixa parado, manda usar', () => { const g = newGame('USA', 1); g.s.month = 3; g.s.treaties = g.s.treaties.filter((x) => x.t !== 'trade'); g.d = derive(g.s); g.s.c.USA.pi = 0; expect(advice(g).txt).toBe('Escolha como vencer'); g.s.goal = 'economica'; g.s.c.USA.treasury = 9e4; expect(advice(g).txt).toMatch(/parados: invista/); });
});

describe('aliados na guerra', () => {
  const setup = (v: number) => { const g = newGame('BRA', 1); g.s.treaties = g.s.treaties.filter((t) => t.t === 'trade'); D.sign(g, 'ally', 'BRA', 'ARG'); g.s.infl[key('BRA', 'ARG')] = v; g.d = derive(g.s); return g; };
  it('só vai quem é aliado e tem 80 de influência', () => {
    expect(readyAllies(setup(79), 'BRA', 'URY')).toEqual([]); const g = setup(80); expect(readyAllies(g, 'BRA', 'URY')).toEqual(['ARG']);
    D.sign(g, 'nap', 'ARG', 'URY'); expect(canCall(g, 'BRA', 'ARG', 'URY')).toMatch(/pacto/); g.s.treaties = []; expect(canCall(g, 'BRA', 'ARG', 'URY')).toMatch(/aliado de defesa/);
  });
  it('declarar com aliado soma força, gasta influência e ele cansa', () => {
    const g = setup(90); expect(forecast(g, 'BRA', 'URY', ['ARG']).fa).toBeGreaterThan(forecast(g, 'BRA', 'URY').fa);
    expect(declareWith(g, 'BRA', 'URY', ['ARG'])).toBeNull(); const w = g.s.wars.find((x) => x.att === 'BRA')!; expect(w.attAllies).toEqual(['ARG']); expect(g.s.infl[key('BRA', 'ARG')]).toBe(80); g.d = derive(g.s); expect(atWar(g, 'ARG', 'URY')).toBe(true);
    const a = sideForces(g, w).fa; w.attAllies = []; expect(a).toBeGreaterThan(sideForces(g, w).fa); w.attAllies = ['ARG'];
    const e = g.s.c.ARG.exh; advance(g); advance(g); if (g.s.wars.includes(w)) expect(g.s.c.ARG.exh).toBeGreaterThan(e);
  });
  it('chamar depois vale no ataque e na defesa, uma vez só', () => {
    const g = setup(95); declareWar(g, 'BRA', 'URY'); g.d = derive(g.s); const w = g.s.wars.find((x) => x.att === 'BRA')!; expect(callAlly(g, w.id, 'BRA', 'ARG')).toBeNull(); g.d = derive(g.s); expect(callAlly(g, w.id, 'BRA', 'ARG')).toMatch(/Já está/);
    const h = setup(95); expect(declareWar(h, 'PRY', 'BRA')).toBeNull(); h.d = derive(h.s); const d = h.s.wars.find((x) => x.def === 'BRA')!; if (!d.defAllies.includes('ARG')) expect(callAlly(h, d.id, 'BRA', 'ARG')).toBeNull(); expect(d.defAllies).toContain('ARG'); expect(d.orders.ARG).toBeTruthy();
  });
});

describe('províncias', () => {
  it('28 países divididos, sem nome ou código repetido, e a área fecha com a do país', () => {
    expect(Object.keys(PROVS_OF)).toHaveLength(28); expect(PROVS_OF.FRA).toHaveLength(14); expect(PROVS_OF.BRA).toHaveLength(27); expect(new Set(PROVINCES.map((p) => p.id)).size).toBe(PROVINCES.length);
    for (const t in PROVS_OF) { const l = PROVS_OF[t]; expect(new Set(l.map((p) => p.name)).size).toBe(l.length); expect(l.every((p) => p.cap && p.km2 > 0)).toBe(true); expect(Math.abs(l.reduce((a, p) => a + p.km2, 0) / C[t].km2 - 1)).toBeLessThan(0.02); }
    expect(PROV['BR-BA'].cap).toBe('Salvador'); expect(PROV['RU-KR'].km2).toBeGreaterThan(1.5e5);
  });
});

describe('guerra por província', () => {
  const war = (att: string, def: string) => { const g = newGame(att, 1); g.s.treaties = g.s.treaties.filter((x) => x.t === 'trade'); expect(declareWar(g, att, def)).toBeNull(); g.d = derive(g.s); const w = g.s.wars.find((x) => x.att === att)!; return { g, w, to: (b: number) => { w.bar = b; occupy(g, w); return w.held!; } }; };
  it('começa na fronteira, cresce encostado e cai inteiro com 100', () => {
    const { w, to, g } = war('ARG', 'BRA'); const a = [...to(12)]; expect(a.length).toBeGreaterThan(0); expect(PROV[a[0]].out).toContain('ARG');
    const b = [...to(60)]; expect(b.slice(0, a.length)).toEqual(a); b.forEach((x, i) => { if (i) expect(b.slice(0, i).some((y) => PROV[x].nb.includes(y))).toBe(true); });
    expect(to(100)).toHaveLength(27); expect(to(30).length).toBeLessThan(b.length); expect(to(0)).toEqual([]); expect(occupation(g, w)!.held).toEqual([]);
  });
  it('o alvo muda o caminho, e a queda da capital abala uma vez só', () => {
    const x = war('ARG', 'BRA'), y = war('ARG', 'BRA'); expect(setAim(y.g, y.w.id, 'ARG', 'BR-DF')).toBeNull(); expect(setAim(y.g, y.w.id, 'ARG', 'US-TX')).toMatch(/Não é/); expect(setAim(y.g, y.w.id, 'BRA', 'BR-SP')).toMatch(/Não é/);
    let bx = 0, by = 0; while (!x.to(bx).includes('BR-DF')) bx++; const st = y.g.s.c.BRA.stab, ex = y.g.s.c.BRA.exh; while (!y.to(by).includes('BR-DF')) by++; expect(by).toBeLessThan(bx); expect(y.w.aim?.ARG).toBeUndefined();
    expect(y.g.s.c.BRA.stab).toBe(st - 8); expect(y.g.s.c.BRA.exh).toBe(ex + 10); y.to(0); y.to(100); expect(y.g.s.c.BRA.stab).toBe(st - 8);
  });
  it('defensor também invade, país sem divisão segue igual, e a partida salva guarda a frente', () => {
    const { g, w, to } = war('BRA', 'URY'); to(40); expect(w.held).toBeUndefined(); expect(occupation(g, w)).toBeNull(); const h = to(-15); expect(h.length).toBeGreaterThan(0); expect(h.every((x) => PROV[x].of === 'BRA')).toBe(true); expect(PROV[h[0]].out).toContain('URY');
    expect(parse(serialize(g.s)).wars.at(-1)!.held).toEqual(h);
  });
  it('desembarque começa pelo litoral', () => { const { w, to } = war('USA', 'BRA'); expect(w.kind).toBe('sea'); expect(PROV[to(10)[0]].sea).toBe(1); });
});

describe('paz com divisão de províncias', () => {
  const won = (me: string, foe: string, bar: number, pals: string[] = []) => { const g = newGame(me, 1); g.s.treaties = g.s.treaties.filter((x) => x.t === 'trade'); expect(declareWar(g, me, foe)).toBeNull(); const w = g.s.wars.find((x) => x.att === me)!; w.defAllies = []; w.attAllies = pals; for (const p of pals) w.orders[p] = { pct: 35, stance: 'atacar' }; g.d = derive(g.s); w.bar = bar; if (bar >= 100) w.capit = 1; occupy(g, w); return { g, w }; };
  it('divide com o aliado, a capital volta e a economia do mundo não infla', () => {
    const { g, w } = won('ARG', 'BRA', 100, ['PRY']), ids = claimable(g, w, 'ARG'); expect(ids).toHaveLength(26); expect(ids).not.toContain('BR-DF');
    const e = g.d.et.BRA, gdp = g.s.t.BRA.gdp, sp = { 'BR-PR': 'ARG', 'BR-RS': 'ARG', 'BR-MS': 'PRY' }; expect(badSplit(g, w, 'ARG', { 'BR-DF': 'ARG' })).toBeTruthy(); expect(badSplit(g, w, 'ARG', { 'BR-PR': 'USA' })).toBeTruthy(); expect(badSplit(g, w, 'ARG', {})).toBeTruthy();
    const tw = g.s.c.ARG.threat, tp = g.s.c.PRY.threat; expect(proposePeace(g, w, 'ARG', 'cede', sp)).toBeNull(); g.d = derive(g.s);
    expect(g.d.own.ARG).toEqual(expect.arrayContaining(['ARG', 'BR-PR', 'BR-RS'])); expect(g.d.own.PRY).toContain('BR-MS'); expect(g.s.c.BRA.alive).toBe(true); expect(g.s.wars).toHaveLength(0);
    const parts = ['BRA', 'BR-PR', 'BR-RS', 'BR-MS']; expect(parts.reduce((a, x) => a + g.s.t[x].gdp, 0)).toBeLessThan(gdp); expect(parts.reduce((a, x) => a + g.d.et[x], 0)).toBeLessThanOrEqual(e); expect(g.d.et.BRA).toBeGreaterThan(e * 0.8);
    expect(g.s.c.ARG.threat).toBeGreaterThan(tw); expect(g.s.c.PRY.threat).toBeGreaterThan(tp); expect(g.d.adj.PRY.get('BRA')).toBe('land'); expect(g.d.adj.ARG.get('PRY')).toBe('land'); expect(g.d.adj.BRA.has('URY')).toBe(g.s.t['BR-RS'].owner === 'BRA' || g.d.adj.BRA.get('URY') === 'sea');
    const h = parse(serialize(g.s)); expect(h.t['BR-PR'].owner).toBe('ARG'); for (let i = 0; i < 12; i++) advance(g); expect(g.s.t['BR-PR']?.integ ?? 100).toBeGreaterThan(0);
  });
  it('cada jazida tem província, e a província cedida leva a sua parte', () => {
    for (const c in PROVS_OF) for (const d in RICH0[c]) { const h = HOST[c]?.[d as Dep]; expect(h?.length, c + d).toBeGreaterThan(0); expect(h!.every((p) => PROV[p]?.of === c), c + d).toBe(true); }
    const g = newGame('ARG', 1), sum = () => sites(g, 'ARG').concat(sites(g, 'BRA')).filter((x) => x.d === 'pet').reduce((n, x) => n + x.rich * x.part, 0), all = sum(); g.s.t.BRA.ex = { pet: 1 }; expect(level(g, 'BRA', 'pet')).toBe(2);
    moveProvince(g.s, 'BR-RJ', 'ARG'); g.d = derive(g.s); const got = sites(g, 'ARG').find((x) => x.t === 'BR-RJ' && x.d === 'pet')!; expect(got.lvl).toBe(2); expect(got.part).toBeCloseTo(1 / 3); expect(sum()).toBeCloseTo(all); expect(sites(g, 'ARG').some((x) => x.t === 'BR-RJ' && x.d === 'fer')).toBe(false);
    moveProvince(g.s, 'BR-ES', 'ARG'); moveProvince(g.s, 'BR-SP', 'ARG'); g.d = derive(g.s); expect(sites(g, 'BRA').some((x) => x.d === 'pet')).toBe(false);
  });
  it('recupera o que era seu, e anexar o país reúne tudo', () => {
    const { g, w } = won('BRA', 'ARG', 30); moveProvince(g.s, 'BR-PR', 'ARG'); g.d = derive(g.s); expect(claimable(g, w, 'BRA')).toContain('BR-PR'); const gdp = g.s.t.BRA.gdp; applyTerm(g, w, 'BRA', 'cede'); expect(g.s.t['BR-PR']).toBeUndefined(); expect(g.s.t.BRA.gdp).toBeGreaterThan(gdp); expect(g.s.t.BRA.integ).toBe(100);
    const x = won('ARG', 'BRA', 100); moveProvince(x.g.s, 'BR-SC', 'ARG'); moveProvince(x.g.s, 'BR-SP', 'PRY'); x.g.d = derive(x.g.s); applyTerm(x.g, x.w, 'ARG', 'annex'); expect(x.g.s.t['BR-SC']).toBeUndefined(); expect(x.g.s.t['BR-SP'].owner).toBe('PRY'); expect(x.g.d.own.ARG).toContain('BRA');
  });
  it('divisão pronta reparte por economia; prever não altera; o desfecho conta quem ficou com o quê', () => {
    const { g, w } = won('ARG', 'BRA', 100, ['PRY', 'URY']), sp = fairSplit(g, w, 'ARG'); expect(new Set(Object.values(sp)).size).toBe(3); const mine = Object.keys(sp).filter((x) => sp[x] === 'ARG').reduce((a, x) => a + worth(g, x), 0), all = Object.keys(sp).reduce((a, x) => a + worth(g, x), 0); expect(mine / all).toBeGreaterThan(0.4); expect(mine / all).toBeLessThan(0.6);
    const s0 = serialize(g.s), m = mark(g); preview(g, w, 'ARG', 'cede', 'ARG', sp); expect(serialize(g.s)).toBe(s0); applyTerm(g, w, 'ARG', 'cede', { 'BR-PR': 'ARG', 'BR-SC': 'URY' }); g.d = derive(g.s); const o = outcomes(g, m)[0]; expect(o.kind).toBe('cede'); expect(o.moved.map((x) => x.id + x.to).sort()).toEqual(['BR-PRARG', 'BR-SCURY']);
    expect(rel(g, 'ARG', 'URY')).toBeGreaterThan(rel(g, 'ARG', 'PRY'));
  });
  it('perder províncias tem desfecho próprio, e a IA pede no máximo parte da economia', () => {
    const { g, w } = won('ARG', 'BRA', 100); g.s.player = 'BRA'; const sp = modestSplit(g, w, 'ARG'); expect(Object.keys(sp).length).toBeGreaterThan(0); expect(cost(g, 'BRA', Object.keys(sp))).toBeLessThanOrEqual(0.35);
    const m = mark(g); applyTerm(g, w, 'ARG', 'cede', sp); g.d = derive(g.s); const o = outcomes(g, m)[0]; expect(o.kind).toBe('lostCede'); expect(o.moved).toHaveLength(Object.keys(sp).length); expect(justification(g, 'BRA', 'ARG')).toBeTruthy();
  });
  it('país sem divisão ou frente rasa não oferece a opção', () => { const a = won('BRA', 'URY', 100); expect(canTerm(a.g, a.w, 'BRA', 'cede')).toMatch(/não tem províncias/); const b = won('ARG', 'BRA', 10); expect(canTerm(b.g, b.w, 'ARG', 'cede')).toMatch(/20%/); });
});
