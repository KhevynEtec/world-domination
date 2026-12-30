// Acontecimentos, governo, crises mundiais, golpes e objetivos de cada país.
import { describe, expect, it } from 'vitest';
import { DILEMMAS, dilemma } from '../src/ai/dilemmas';
import { derive } from '../src/core/game';
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { IDS } from '../src/core/world';
import { ledger } from '../src/economy/economy';
import { answerDilemma } from '../src/politics/internal';
import { missionPct, missionStep, missionsOf } from '../src/politics/missions';
import { stabilityTarget } from '../src/politics/politics';
import { CRISES, crisisDrag, crisisOf, fits, govOf, worldStep } from '../src/politics/world';
import { parse, serialize } from '../src/save/save';

describe('acontecimentos', () => {
  it('toda decisão tem saída sem dinheiro ou neutra, e as consequências existem', () => {
    expect(DILEMMAS.length).toBeGreaterThan(30); expect(DILEMMAS[0].title).toBe('Greve nos portos'); expect(DILEMMAS[11].title).toBe('Caixa cheio'); // ordem salva nas partidas
    const keys = DILEMMAS.flatMap((d) => (d.key ? [d.key] : [])); expect(new Set(keys).size).toBe(keys.length); expect(new Set(DILEMMAS.map((d) => d.title)).size).toBe(DILEMMAS.length);
    for (const d of DILEMMAS) { expect(d.opts.length, d.title).toBeGreaterThan(1); expect(d.opts.some((o) => (o.eff.cr ?? 0) >= 0 || o.eff.stab || o.eff.pi), d.title).toBe(true); for (const o of d.opts) if (o.next) { expect(dilemma(o.next), o.next).toBeGreaterThan(-1); expect(DILEMMAS[dilemma(o.next)].when).toBe('chain'); } }
    for (const c of CRISES) expect(dilemma(c.key), c.key).toBeGreaterThan(-1);
  });
  it('a consequência chega no prazo e só uma vez', () => {
    const g = newGame('BRA', 5), i = DILEMMAS.findIndex((d) => d.title === 'Escândalo de corrupção'); g.s.month = 5; answerDilemma(g, i, 1); expect(g.s.later).toEqual([{ k: 'vazamento', m: 13 }]);
    g.s.offers = []; g.s.month = 12; worldStep(g); expect(g.s.later).toHaveLength(1); g.s.offers = []; g.s.month = 13; worldStep(g); expect(g.s.offers.some((o) => o.d === dilemma('vazamento'))).toBe(true); expect(g.s.later).toHaveLength(0);
  });
  it('o governo escolhido vale quatro anos', () => {
    const g = newGame('BRA', 5), tax = ledger(g, 'BRA').tax, st = stabilityTarget(g, 'BRA'), d = dilemma('governo'); g.s.month = 12;
    answerDilemma(g, d, 0); expect(govOf(g, 'BRA')).toBe('eco'); expect(ledger(g, 'BRA').tax).toBeCloseTo(tax * 1.05); expect(govOf(g, 'ARG')).toBeNull();
    answerDilemma(g, d, 1); expect(stabilityTarget(g, 'BRA')).toBeCloseTo(Math.min(100, st + 5), 0); g.s.month = 60; expect(govOf(g, 'BRA')).toBeNull();
  });
  it('crise mundial freia mais quem está na frente e passa', () => {
    const g = newGame('BRA', 5); g.s.world = { id: 'recessao', until: 10 }; expect(crisisOf(g)?.name).toBe('Recessão mundial'); expect(crisisDrag(g, 'USA')).toBeGreaterThan(crisisDrag(g, 'URY')); g.s.month = 10; expect(crisisOf(g)).toBeUndefined(); expect(crisisDrag(g, 'USA')).toBe(0);
  });
  it('situações liberam decisões próprias', () => { const g = newGame('BRA', 5); g.s.c.BRA.stab = 30; expect(fits(g, 'unstable', 10)).toBe(true); g.s.c.BRA.stab = 70; expect(fits(g, 'unstable', 10)).toBe(false); expect(fits(g, 'chain', 10)).toBe(false); expect(fits(newGame('BOL', 1), 'coast', 10)).toBe(false); });
  it('estabilidade muito baixa por muito tempo derruba o governo', () => {
    const g = newGame('BRA', 5); let n = 0; for (let i = 0; i < 60 && !n; i++) { g.s.month = 5 + i; g.s.c.BRA.stab = 8; g.s.c.BRA.treasury = 100; worldStep(g); if (g.s.c.BRA.treasury < 100) n = i + 1; } expect(n).toBeGreaterThan(0); expect(g.s.c.BRA.treasury).toBeCloseTo(75); expect(g.s.c.BRA.stab).toBe(30);
  });
});
describe('objetivos de cada país', () => {
  it('todos os países têm cinco, diferentes entre si e possíveis de medir', () => {
    const seen = new Set<string>(); for (const c of IDS) { const l = missionsOf(c); expect(l, c).toHaveLength(5); seen.add(l.map((m) => m.goal).join()); for (const m of l) expect(m.goal, c).not.toMatch(/undefined|null|NaN/); } expect(seen.size).toBeGreaterThan(IDS.length * 0.95);
    for (const c of ['BRA', 'VAT', 'NRU', 'CHN', 'KIR']) { const g = newGame(c, 2); for (const m of missionsOf(c)) { const v = missionPct(g, m); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } }
  });
  it('cumprir rende uma vez só, e o salvamento guarda', () => {
    const g = newGame('BRA', 2); g.s.month = 5; missionStep(g); const m = missionsOf('BRA').find((x) => x.id === 'riqueza')!, t0 = g.s.c.BRA.treasury; expect(g.s.missions?.riqueza).toBeUndefined();
    g.s.t.BRA.ex = { pet: 3, gas: 3, car: 3, fer: 3, cob: 3, lit: 3, rar: 3, our: 3, ter: 3, mad: 3 }; g.d = derive(g.s); expect(m.now(g)).toBeGreaterThanOrEqual(3); missionStep(g); const t1 = g.s.c.BRA.treasury; expect(t1).toBeGreaterThan(t0); missionStep(g); expect(g.s.c.BRA.treasury).toBe(t1); expect(parse(serialize(g.s)).missions?.riqueza).toBe(5);
  });
  it('dado estranho no salvamento não quebra a partida', () => { const g = newGame('BRA', 2), x = JSON.parse(serialize(g.s)); const s = x.s ?? x.state ?? x; Object.assign(s, { gov: { k: 'x', until: 3 }, later: 'oi', world: { id: 3 }, missions: 4 }); const o = parse(JSON.stringify(x)); expect(o.gov).toBeUndefined(); expect(o.later).toBeUndefined(); const h = { s: o, d: derive(o) }; advance(h); expect(h.s.month).toBe(1); });
});
