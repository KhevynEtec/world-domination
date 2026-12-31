// O mês em fatias tem de ser o mesmo mês, e os índices guardados não podem envelhecer.
import { describe, expect, it } from 'vitest';
import { clientsOf, investedBy } from '../src/core/game';
import { newGame } from '../src/core/newgame';
import { advance, monthParts } from '../src/core/turn';
import { invest } from '../src/economy/economy';
import { setPatron } from '../src/politics/politics';
import { serialize } from '../src/save/save';

describe('desempenho', () => {
  it('o mês em fatias dá o mesmo mundo que o mês inteiro', () => {
    const a = newGame('BRA', 4), b = newGame('BRA', 4); let parts = 0;
    for (let i = 0; i < 24; i++) { advance(a); for (const _ of monthParts(b)) parts++; }
    expect(serialize(b.s).length).toBe(serialize(a.s).length); expect(b.s).toEqual(a.s); expect(parts / 24).toBeGreaterThan(100);
  }, 15000);
  it('líderes e investimentos aparecem na hora, sem esperar o próximo mês', () => {
    const g = newGame('USA', 2), n = clientsOf(g, 'USA').length; setPatron(g, 'JAM', 'USA', 'vassal'); expect(clientsOf(g, 'USA')).toContain('JAM'); expect(clientsOf(g, 'USA').length).toBe(n + 1);
    setPatron(g, 'JAM', null, null); expect(clientsOf(g, 'USA')).not.toContain('JAM');
    g.s.c.USA.treasury = 1e5; expect(investedBy(g, 'USA')).not.toContain('CAN'); expect(invest(g, 'USA', 'CAN')).toBeNull(); expect(investedBy(g, 'USA')).toContain('CAN');
    const other = newGame('USA', 2); expect(investedBy(other, 'USA')).not.toContain('CAN'); expect(investedBy(g, 'USA')).toContain('CAN');
  });
  it('obra em província que voltou ao dono é encerrada sem travar o mês', () => {
    const g = newGame('CHN', 2), q = 'IND-1'; g.s.projects.push({ c: 'CHN', t: q, d: 'fer', end: 9, k: 'x' } as unknown as (typeof g.s.projects)[number]); expect(() => advance(g)).not.toThrow(); expect(g.s.projects.some((x) => x.t === q)).toBe(false);
  });
});
