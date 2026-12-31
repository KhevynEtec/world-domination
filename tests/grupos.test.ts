import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { refresh } from '../src/core/game';
import { PROVS_OF, moveProvince } from '../src/core/provinces';
import { ledger } from '../src/economy/economy';
import { power } from '../src/military/power';
import { ASKS, answerAsk, canCourt, court, groupStep, moodTarget, pledge } from '../src/politics/demands';
import { mood } from '../src/politics/groups';
import { calm, canCalm, growth, rebelStep, rebelsOf, startHome } from '../src/politics/rebels';
import { stabilityTarget } from '../src/politics/politics';
import { canSpy } from '../src/politics/spies';
import { parse, serialize } from '../src/save/save';

const start = (id = 'BRA') => { const g = newGame(id, 11); groupStep(g); g.s.offers = []; return g; };
/** O Brasil ocupa a Bolívia. */
const occupied = () => { const g = start(), s = g.s; s.t.BOL.owner = 'BRA'; s.t.BOL.integ = 5; s.c.BOL.alive = false; s.treaties = s.treaties.filter((t) => t.a !== 'BOL' && t.b !== 'BOL'); refresh(g); s.rebels = [{ t: 'BOL', c: 'BRA', v: 60, start: 0 }]; s.month = 5; return g; };
const ask = (g: ReturnType<typeof start>, d: number) => { const o = { id: 900, t: 'ask' as const, from: 'BRA', until: 99, d }; g.s.offers.push(o); return o; };

describe('grupos internos', () => {
  it('humor segue as escolhas do governo', () => {
    const g = start(), a = moodTarget(g, 'povo'); g.s.c.BRA.budget.soc = 4; const b = moodTarget(g, 'povo'); g.s.c.BRA.budget.soc = 0; expect(b).toBeGreaterThan(a - 1); expect(moodTarget(g, 'povo')).toBeLessThan(b - 20);
    g.s.c.BRA.budget.mil = 0; const m = moodTarget(g, 'mil'); g.s.c.BRA.budget.mil = 2; expect(moodTarget(g, 'mil')).toBe(m + 26);
  });
  it('apoio e irritação mudam força, impostos e estabilidade; países da IA não têm grupos', () => {
    const g = start(), set = (v: number) => { g.s.grp!.mood = { mil: v, emp: v, povo: v }; return [power(g, 'BRA'), ledger(g, 'BRA').tax, stabilityTarget(g, 'BRA'), power(g, 'ARG')]; }, mid = set(50), hi = set(80), lo = set(10);
    expect(hi[0] / mid[0]).toBeCloseTo(1.05); expect(lo[0] / mid[0]).toBeCloseTo(0.92); expect(hi[1] / mid[1]).toBeCloseTo(1.04); expect(lo[1] / mid[1]).toBeCloseTo(0.94); expect(hi[2] - mid[2]).toBe(4); expect(lo[2] - mid[2]).toBe(-6); expect(hi[3]).toBe(lo[3]);
  });
  it('promessa cumprida soma meses e recompensa; quebrada custa; recusa irrita', () => {
    const g = start(), i = ASKS.findIndex((a) => a.goal(0).startsWith('Gasto social')); answerAsk(g, ask(g, i), true); g.s.c.BRA.budget.soc = 3; const m = mood(g, 'povo'), pi = g.s.c.BRA.pi = 10;
    for (let k = 0; k < 6; k++) { expect(pledge(g)).toBeTruthy(); g.s.month++; groupStep(g); } expect(pledge(g)).toBeNull(); expect(mood(g, 'povo')).toBeGreaterThan(m + 12); expect(g.s.c.BRA.pi).toBe(pi + 3); expect(g.s.did!.kept).toBe(1);
    answerAsk(g, ask(g, i), true); g.s.c.BRA.budget.soc = 0; const n = mood(g, 'povo'); for (let k = 0; k < 9 && pledge(g); k++) { g.s.month++; groupStep(g); } expect(pledge(g)).toBeNull(); expect(mood(g, 'povo')).toBeLessThan(n - 28);
    const h = mood(g, 'mil'); answerAsk(g, ask(g, 0), false); expect(mood(g, 'mil')).toBeCloseTo(h - 12);
  });
  it('agrado custa e tem espera de um ano', () => { const g = start(); g.s.c.BRA.pi = 20; const m = mood(g, 'emp'), t = g.s.c.BRA.treasury; expect(court(g, 'emp')).toBeNull(); expect(mood(g, 'emp')).toBe(m + 14); expect(g.s.c.BRA.treasury).toBeLessThan(t); expect(canCourt(g, 'emp')).toMatch(/12 meses/); });
  it('cobrança sem resposta vale como recusa', () => { const g = start(); g.s.month = 3; g.s.grp!.next = 99; const o = ask(g, 0); o.until = 3; const m = mood(g, 'mil'); advance(g); expect(g.s.offers.includes(o)).toBe(false); expect(mood(g, 'mil')).toBeLessThan(m - 8); });
});

describe('rebeliões', () => {
  it('crescem com instabilidade e encolhem com tropas e calma', () => { const g = occupied(), x = rebelsOf(g, 'BRA')[0]; g.s.c.BRA.stab = 15; const bad = growth(g, x); g.s.c.BRA.stab = 80; expect(bad).toBeGreaterThan(8); expect(growth(g, x)).toBeLessThan(0); });
  it('negociar e reprimir reduzem a força, com preços diferentes e espera', () => {
    const g = occupied(), c = g.s.c.BRA; c.pi = 20; c.treasury = 5000; const st = c.stab; expect(calm(g, 'BOL', 'negociar')).toBeNull(); expect(rebelsOf(g, 'BRA')[0].v).toBe(25); expect(c.stab).toBe(st); expect(calm(g, 'BOL', 'reprimir')).toMatch(/Nova ação/);
    const h = occupied(), p = mood(h, 'povo'); h.s.c.BRA.army.arm = 900; expect(calm(h, 'BOL', 'reprimir')).toBeNull(); expect(rebelsOf(h, 'BRA')[0].v).toBe(10); expect(mood(h, 'povo')).toBe(p - 8); expect(h.s.c.BRA.threat).toBeGreaterThan(3);
  });
  it('autonomia cria um associado; com força 100 o lugar se liberta sozinho', () => {
    const g = occupied(); expect(calm(g, 'BOL', 'autonomia')).toBeNull(); expect(g.s.c.BOL.alive && g.s.c.BOL.patron === 'BRA' && g.s.c.BOL.bond === 'assoc').toBe(true); expect(rebelsOf(g, 'BRA')).toEqual([]); advance(g); expect(g.s.c.BOL.patron).toBe('BRA');
    const h = occupied(); h.s.rebels![0].v = 99; h.s.c.BRA.stab = 10; h.s.c.BRA.army = { arm: 0, air: 0, bat: 0, nav: 0 }; rebelStep(h); expect(h.s.c.BOL.alive).toBe(true); expect(h.s.c.BOL.patron).toBeNull();
  });
  it('província devolvida por acordo volta ao país de origem', () => { const g = start(), q = PROVS_OF.ARG.find((x) => !x.seat)!.id; moveProvince(g.s, q, 'BRA'); refresh(g); g.s.rebels = [{ t: q, c: 'BRA', v: 50, start: 0 }]; expect(calm(g, q, 'autonomia')).toBeNull(); expect(g.s.t[q]).toBeUndefined(); });
  it('rebelião em casa derruba o governo, sem acabar a partida', () => { const g = start(), c = g.s.c.BRA; c.stab = 20; startHome(g); const x = rebelsOf(g, 'BRA')[0]; expect(x.t).toBe('BRA'); expect(canCalm(g, x, 'autonomia')).toBeTruthy(); x.v = 99; x.start = -1; c.army = { arm: 1, air: 0, bat: 0, nav: 0 }; rebelStep(g); expect(c.alive).toBe(true); expect(c.stab).toBeGreaterThan(35); expect(rebelsOf(g, 'BRA')).toEqual([]); });
  it('armar rebeldes exige rebelião', () => { const g = start(); g.s.c.BRA.pi = 30; g.s.c.BRA.treasury = 9999; expect(canSpy(g, 'BRA', 'ARG', 'armar')).toMatch(/Não há rebelião/); });
  it('salva, recupera e limpa o que veio estragado', () => { const g = occupied(); g.s.grp!.vow = { d: 0, until: 9, n: 0, got: 1 }; const s = parse(serialize(g.s)); expect(s.rebels).toEqual(g.s.rebels); expect(s.grp).toEqual(g.s.grp); const raw = JSON.parse(serialize(g.s)); raw.rebels.push({ t: 'XXX', c: 'BRA', v: 1, start: 0 }); raw.grp.vow.d = 99; const z = parse(JSON.stringify(raw)); expect(z.rebels!.length).toBe(1); expect(z.grp!.vow).toBeUndefined(); });
});
