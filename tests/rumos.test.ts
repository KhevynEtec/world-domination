// Doutrinas, espionagem e conquistas.
import { describe, expect, it } from 'vitest';
import { B } from '../src/core/balance';
import { FEATS, rank0, reached } from '../src/core/feats';
import { derive, rel, treaty } from '../src/core/game';
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { ledger, slots, tradeIncome } from '../src/economy/economy';
import { attackPower, defensePower } from '../src/military/power';
import { declareWar, justification, leaveWar } from '../src/military/war';
import { giveUlt, yieldUlt, yieldVerdict } from '../src/military/ultimatum';
import { DOCTRINES, adopt, canAdopt, doctrineStep } from '../src/politics/doctrines';
import { integrateFear, piIncome, stabilityTarget } from '../src/politics/politics';
import { SPIES, brief, canSend, canSpy, knows, sendSpy, spyOdds, spyStep, truth } from '../src/politics/spies';
import { parse, serialize } from '../src/save/save';

const start = (id = 'BRA', month = 40) => { const g = newGame(id, 7); g.s.month = month; g.s.c[id].pi = 40; g.s.c[id].treasury = 5000; return g; };
/** Repete a operação com sementes diferentes até sair o resultado pedido. */
function until(k: (typeof SPIES)[number], ok: (g: ReturnType<typeof start>) => boolean, prep = (_: ReturnType<typeof start>) => {}) {
  for (let i = 1; i < 60; i++) { const g = start(); prep(g); g.s.rng = i * 7919; expect(sendSpy(g, 'BRA', 'ARG', k)).toBeNull(); g.s.month = g.s.spies![0].end; spyStep(g); if (ok(g)) return g; }
  throw new Error('nunca saiu');
}

describe('doutrinas', () => {
  it('abrem com o tempo, custam influência e fecham a porta oposta para sempre', () => {
    const g = start('BRA', 2); expect(canAdopt(g, 'BRA', 'terra')).toBe('Próxima escolha em 4 meses'); g.s.month = 6;
    expect(adopt(g, 'BRA', 'terra')).toBeNull(); expect(g.s.c.BRA.pi).toBe(40 - B.DOCT_PI); expect(canAdopt(g, 'BRA', 'mar')).toMatch(/Porta fechada por: Potência terrestre/); expect(canAdopt(g, 'BRA', 'industria')).toMatch(/Próxima escolha em 30/);
    g.s.month = 90; expect(adopt(g, 'BRA', 'industria')).toBeNull(); g.s.c.BRA.pi = 40; expect(adopt(g, 'BRA', 'dialogo')).toBeNull(); expect(canAdopt(g, 'BRA', 'fortaleza')).toBe('Você já escolheu todas');
    expect(canAdopt(start('BOL'), 'BOL', 'mar')).toBe('País sem litoral'); const q = start(); q.s.c.BRA.pi = 3; expect(canAdopt(q, 'BRA', 'terra')).toMatch(/Exige 10/);
  });
  it('cada uma tem vantagem e preço que aparecem na conta', () => {
    const base = start(), w = (d: (typeof DOCTRINES)[number]['id']) => { const g = start(); g.s.c.BRA.doct = [d]; return g; }, A = (g: typeof base, sea = false) => attackPower(g, 'BRA', undefined, sea) / attackPower(base, 'BRA', undefined, sea);
    expect(A(w('terra'))).toBeCloseTo(1.12); expect(A(w('terra'), true)).toBeCloseTo(0.85); expect(A(w('mar'), true)).toBeCloseTo(1.25); expect(A(w('mar'))).toBeCloseTo(0.94); expect(A(w('fortaleza'))).toBeCloseTo(0.9);
    expect(defensePower(w('fortaleza'), 'BRA') / defensePower(base, 'BRA')).toBeCloseTo(1.2); expect(integrateFear(w('expansao'), 'BRA', 'ARG') / integrateFear(base, 'BRA', 'ARG')).toBeCloseTo(0.75);
    expect(stabilityTarget(w('expansao'), 'BRA')).toBe(stabilityTarget(base, 'BRA') - 4); expect(stabilityTarget(w('fortaleza'), 'BRA')).toBe(stabilityTarget(base, 'BRA') + 4);
    expect(slots(w('comercio'), 'BRA')).toBe(slots(base, 'BRA') + 2); expect(tradeIncome(w('comercio'), 'BRA') / tradeIncome(base, 'BRA')).toBeCloseTo(1.12); expect(ledger(w('comercio'), 'BRA').upkeep).toBeGreaterThan(ledger(base, 'BRA').upkeep);
    expect(ledger(w('industria'), 'BRA').tax).toBeGreaterThan(ledger(base, 'BRA').tax); expect(piIncome(w('dialogo'), 'BRA')).toBeCloseTo(piIncome(base, 'BRA') + 1.2); expect(spyOdds(w('sombra'), 'BRA', 'ARG', 'sabotar').p - spyOdds(base, 'BRA', 'ARG', 'sabotar').p).toBe(15);
  });
  it('a IA escolhe pelo jeito do governo, sem opostas', () => {
    const g = start('BRA', 84); for (let i = 0; i < 18; i++) { for (const c of g.d.alive) g.s.c[c].pi = 40; doctrineStep(g); g.s.month++; }
    expect(g.s.c.BRA.doct).toBeUndefined(); expect(g.d.alive.filter((c) => c !== 'BRA').every((c) => g.s.c[c].doct?.length === 3)).toBe(true);
    for (const c of g.d.alive) for (const d of DOCTRINES) if (g.s.c[c].doct?.includes(d.id)) expect(g.s.c[c].doct).not.toContain(d.vs);
  });
});

describe('espionagem', () => {
  it('recusa com motivo, cobra na saída e um espião por vez', () => {
    const g = start(); expect(canSpy(g, 'BRA', 'ARG', 'golpe') ?? '').toMatch(g.s.c.ARG.stab >= 55 ? /firme demais/ : /^$/); g.s.treaties.push({ t: 'ally', a: 'BRA', b: 'CHL', start: 0 }); expect(canSend(g, 'BRA', 'CHL')).toBe('É seu aliado');
    const m = g.s.c.BRA.treasury; expect(sendSpy(g, 'BRA', 'ARG', 'sabotar')).toBeNull(); expect(g.s.c.BRA.pi).toBe(33); expect(g.s.c.BRA.treasury).toBeLessThan(m); expect(canSend(g, 'BRA', 'COL')).toBe('Seu espião já está em missão'); g.s.c.BRA.doct = ['sombra']; expect(canSend(g, 'BRA', 'COL')).toBeNull();
  });
  it('a chance fica entre 10 e 90 e soma as parcelas', () => { const g = start('VAT'); for (const b of ['USA', 'CHN', 'ITA', 'SOM']) for (const k of SPIES) { const o = spyOdds(g, 'VAT', b, k); expect(o.p).toBeGreaterThanOrEqual(10); expect(o.p).toBeLessThanOrEqual(90); expect(o.risk).toBeLessThanOrEqual(60); } });
  it('verdade revela se o alvo do ultimato cede mesmo', () => {
    const g = until('verdade', (x) => knows(x, 'BRA', 'ARG')); g.s.c.BRA.pi = 40; g.s.rel.fill(0); g.s.proof = {}; expect(brief(g, 'ARG')).toMatch(/motivo de guerra contra você/); expect(giveUlt(g, 'BRA', 'ARG', 'money')).toBeNull(); const u = g.s.ults![0], v = yieldVerdict(g, u).score;
    u.grit = -v - 5; expect(truth(g, u)!.t).toBe('vai recusar por 5 pontos'); u.grit = -v + 1; expect(truth(g, u)!.good).toBe(true); g.s.month += 20; expect(truth(g, u)).toBeNull();
  });
  it('sabotagem atrasa obras e entregas do alvo', () => {
    const at = 41, g = until('sabotar', (x) => x.s.projects[0].end === at + 5, (x) => { x.s.projects = [{ c: 'ARG', t: 'ARG', d: 'pet', end: at }]; x.s.c.ARG.queue = [{ eq: 'arm', n: 2, month: 44 }]; x.s.c.ARG.ind = 10; });
    expect(g.s.c.ARG.queue[0].month).toBe(49); expect(g.s.c.ARG.ind).toBe(5); expect(g.s.did!.spy).toBe(1);
  });
  it('motivo vale para declarar guerra; golpe troca o governo', () => {
    const g = until('motivo', (x) => justification(x, 'BRA', 'ARG') === 'Provas de espionagem', (x) => { x.s.rel.fill(0); }), st = g.s.c.BRA.stab; expect(declareWar(g, 'BRA', 'ARG')).toBeNull(); expect(g.s.c.BRA.stab).toBe(st); expect(g.s.did!.war).toBe(1);
    const h = until('golpe', (x) => (x.s.did!.coup ?? 0) > 0, (x) => { x.s.c.ARG.stab = 40; }); expect(h.s.infl['BRA>ARG']).toBeGreaterThanOrEqual(25);
  });
  it('espião pego piora a relação, dá motivo ao alvo e fecha a porta', () => {
    const g = until('sabotar', (x) => !!x.s.proof?.['ARG>BRA'], (x) => { x.s.rel.fill(0); }); g.s.c.BRA.pi = 40; expect(g.s.motives.some((m) => m.why === 'Espionagem' && m.v === -30)).toBe(true); expect(justification(g, 'ARG', 'BRA')).toBe('Provas de espionagem'); expect(canSend(g, 'BRA', 'ARG')).toMatch(/alerta por 12 meses/); expect(rel(g, 'BRA', 'ARG')).toBe(-30);
  });
  it('salva, valida e limpa o que veio estragado', () => {
    const g = start(); adopt(g, 'BRA', 'terra'); sendSpy(g, 'BRA', 'ARG', 'sabotar'); const s = parse(serialize(g.s)); expect(s.c.BRA.doct).toEqual(['terra']); expect(s.spies).toHaveLength(1); expect(s.did).toEqual({});
    const x = structuredClone(g.s) as never as Record<string, never>; Object.assign(x, { spies: [{ a: 'BRA', b: 'XXX', k: 'sabotar', end: 3 }], intel: 'oi' }); (x as never as typeof g.s).c.BRA.doct = ['terra', 'mar', 'bug' as never]; const y = parse(JSON.stringify(x)); expect(y.spies).toEqual([]); expect(y.intel).toBeUndefined(); expect(y.c.BRA.doct).toEqual(['terra']);
  });
});

it('sair de uma guerra não assina trégua com quem ainda se luta em outra', () => {
  const g = start(), base = { q: 1, bar: 0, delta: 0, fa: 0, fd: 0, lossA: 0, lossD: 0, mark: 0, capit: 0 as const, start: 1, why: 'x', kind: 'land' as const }, od = { pct: 50, stance: 'conter' as const };
  g.s.wars = [{ ...base, id: 1, att: 'ARG', def: 'COL', attAllies: ['BRA'], defAllies: [], orders: { ARG: od, COL: od, BRA: od } }, { ...base, id: 2, att: 'COL', def: 'BRA', attAllies: [], defAllies: [], orders: { COL: od, BRA: od } }];
  leaveWar(g, g.s.wars[0], 'BRA'); expect(treaty(g, 'truce', 'BRA', 'COL')).toBeUndefined(); g.s.wars.pop(); g.s.wars[0].attAllies = ['BRA']; leaveWar(g, g.s.wars[0], 'BRA'); expect(treaty(g, 'truce', 'BRA', 'COL')).toBeTruthy();
});

describe('conquistas', () => {
  it('ids únicos, nada vem de graça no começo', () => {
    expect(new Set(FEATS.map((f) => f.id)).size).toBe(FEATS.length); expect(FEATS.length).toBeGreaterThan(20);
    for (const id of ['BRA', 'USA', 'VAT', 'URY', 'PRT', 'NGA', 'JPN']) { const g = newGame(id, 3); expect(reached(g)).toEqual([]); advance(g); expect(reached(g).filter((x) => x !== 'rota')).toEqual([]); }
  }, 15000);
  it('vencer sem declarar guerra só conta se nenhuma foi declarada', () => {
    const g = start('JPN'); g.s.result = { win: true, path: 'economica', who: 'JPN', m: 90 }; expect(reached(g)).toEqual(expect.arrayContaining(['pacifico', 'japao', 'v-eco', 'relampago'])); g.s.did!.war = 1; expect(reached(g)).not.toContain('pacifico'); delete g.s.did; expect(reached(g)).not.toContain('pacifico');
    expect(rank0(g, 'USA')).toBe(1); expect(rank0(g, 'VAT')).toBeGreaterThan(150);
  });
  it('desafio de país só vale com ele', () => {
    const g = start('URY'); for (const c of ['BRA', 'ARG', 'PRY', 'CHL', 'BOL', 'PER', 'COL', 'VEN', 'ECU', 'GUY', 'SUR', 'PAN', 'CRI', 'NIC', 'HND', 'SLV', 'GTM', 'BLZ', 'MEX']) g.s.t[c].owner = 'URY'; g.d = derive(g.s); expect(reached(g)).toContain('uruguai'); g.s.player = 'PRY'; expect(reached(g)).not.toContain('uruguai'); expect(treaty(g, 'ally', 'URY', 'PRY')).toBeUndefined();
  });
  it('país que cede conta como vitória sem tiro', () => { const g = start(); giveUlt(g, 'BRA', 'ARG', 'money'); yieldUlt(g, g.s.ults![0]); expect(reached(g)).toContain('palavra'); });
});
