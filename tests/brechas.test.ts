// Cada caso é uma brecha que já existiu. O robô que as procura é tools/brechas.ts.
import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/newgame'; import { derive, key, motive, rel, treaty, type Game } from '../src/core/game'; import { advance } from '../src/core/turn'; import { B } from '../src/core/balance';
import * as D from '../src/politics/politics'; import * as K from '../src/politics/council'; import { canDeclare, declareWar, justification } from '../src/military/war'; import { giveUlt } from '../src/military/ultimatum'; import { canSend, sendSpy } from '../src/politics/spies';
import { FOCUS, done, setFocus } from '../src/politics/focus';
const start = (id = 'BRA') => { const g = newGame(id, 7); g.s.endless = true; const c = g.s.c[id]; c.pi = 40; c.treasury = 500; c.stab = 70; return g; };
const friend = (g: Game, b: string) => { motive(g, g.s.player, b, 60, 'Amizade'); motive(g, g.s.player, b, 40, 'Amizade 2'); g.s.infl[key(g.s.player, b)] = 90; g.s.c[g.s.player].pi = 40; g.d = derive(g.s); };
describe('espião e aliança', () => {
  it('virar aliado traz o espião de volta e derruba as provas', () => {
    const g = start(); expect(sendSpy(g, 'BRA', 'ARG', 'sabotar')).toBeNull(); (g.s.proof ??= {})['BRA>ARG'] = 30; const ind = g.s.c.ARG.stab;
    friend(g, 'ARG'); expect(D.propose(g, 'ally', 'BRA', 'ARG')).toBeNull();
    expect(g.s.spies).toHaveLength(0); expect(g.s.proof!['BRA>ARG']).toBeUndefined(); expect(g.s.c.ARG.stab).toBe(ind); expect(g.s.events.some((e) => e.txt?.startsWith('Missão cancelada'))).toBe(true);
    expect(canSend(g, 'BRA', 'ARG')).toMatch(/aliado/);
  });
  it('o mesmo vale quando o país passa a seguir você, e as sanções caem', () => {
    const g = start(); expect(sendSpy(g, 'BRA', 'URY', 'sabotar')).toBeNull(); g.s.sanctions['BRA>URY'] = 0; D.setPatron(g, 'URY', 'BRA', 'assoc'); expect(g.s.spies).toHaveLength(0); expect(g.s.sanctions['BRA>URY']).toBeUndefined();
    motive(g, 'BRA', 'URY', -80, 'Briga'); expect(D.canSanction(g, 'BRA', 'URY')).toBe('O país segue você');
  });
  it('quem luta ao seu lado não é alvo, e a missão em curso é cancelada', () => {
    const g = start(); expect(sendSpy(g, 'BRA', 'URY', 'sabotar')).toBeNull(); expect(declareWar(g, 'BRA', 'ARG')).toBeNull(); g.s.wars[0].defAllies = g.s.wars[0].defAllies.filter((x) => x !== 'URY'); g.s.wars[0].attAllies.push('URY'); g.s.wars[0].orders.URY = { pct: 35, stance: 'atacar' };
    expect(canSend(g, 'BRA', 'URY')).toMatch(/ao seu lado/); advance(g); expect(g.s.spies).toHaveLength(0);
  });
});
describe('romper e refazer', () => {
  it('tratado rompido só volta depois de um ano, e a aliança rompida deixa trégua de um ano', () => {
    const g = start(); friend(g, 'ARG'); expect(D.propose(g, 'ally', 'BRA', 'ARG')).toBeNull(); D.breakTreaty(g, 'ally', 'BRA', 'ARG'); friend(g, 'ARG');
    expect(D.canPropose(g, 'ally', 'BRA', 'ARG')).toMatch(/12 meses/); expect(D.canPropose(g, 'nap', 'BRA', 'ARG')).toMatch(/12 meses/); expect(canDeclare(g, 'BRA', 'ARG')).toMatch(/Trégua/); expect(treaty(g, 'truce', 'BRA', 'ARG')!.end).toBe(g.s.month + B.NOTICE_ALLY);
    g.s.month += B.GRUDGE; expect(D.canPropose(g, 'ally', 'BRA', 'ARG')).toBeNull();
  });
  it('refazer acordos que você rompeu não cumpre o foco', () => {
    const g = start(), l = [...g.d.trade.BRA].slice(0, 2); for (const x of l) D.breakTreaty(g, 'trade', 'BRA', x); const base = g.d.trade.BRA.length; expect(setFocus(g, FOCUS.mercados)).toBeNull(); expect(g.s.focus!.base).toBe(base + l.length);
  });
  it('subir o gasto militar não cumpre o foco de armas', () => { const g = start(); g.s.c.BRA.budget.mil = 0; expect(setFocus(g, FOCUS.rearmar)).toBeNull(); g.s.c.BRA.budget.mil = 2; expect(done(g)).toBe(0); });
  it('trair não dá motivo de guerra a quem traiu, só a quem foi traído', () => {
    const g = start(); motive(g, 'BRA', 'BOL', -rel(g, 'BRA', 'BOL') - 10, 'Ajuste'); motive(g, 'BRA', 'BOL', -40, 'Tratado rompido');
    expect(rel(g, 'BRA', 'BOL')).toBeLessThanOrEqual(-45); expect(justification(g, 'BRA', 'BOL')).toBeNull(); expect(justification(g, 'BOL', 'BRA')).toBe('Inimizade aberta');
  });
});
describe('conselho e ultimato', () => {
  it('quem atacou não usa o conselho para fugir da guerra', () => {
    const g = start(); g.s.month = 20; expect(declareWar(g, 'BRA', 'BOL')).toBeNull(); const w = g.s.wars[0], m = { k: 'paz' as const, a: 'BRA', b: 'BOL', war: w.id };
    expect(K.canMove(g, 'BRA', m)).toMatch(/lado que atacou/); expect(K.canMove(g, 'USA', m)).toBeNull(); w.bar = -30; expect(K.badItem(g, m)).toBe('Quem atacou já está perdendo');
  });
  it('não se pede sanção mundial contra parceiro de pacto nem contra quem segue você', () => {
    const g = start(); g.s.month = 20; D.sign(g, 'nap', 'BRA', 'ARG'); expect(K.canMove(g, 'BRA', { k: 'sancao', a: 'ARG' })).toMatch(/pacto/); D.setPatron(g, 'URY', 'BRA', 'assoc'); expect(K.canMove(g, 'BRA', { k: 'sancao', a: 'URY' })).toBe('O país segue você');
  });
  it('ultimato aberto impede pacto e aliança', () => { const g = start(); expect(giveUlt(g, 'BRA', 'BOL', 'money')).toBeNull(); expect(D.canPropose(g, 'nap', 'BRA', 'BOL')).toBe('Há um ultimato entre vocês'); });
});
