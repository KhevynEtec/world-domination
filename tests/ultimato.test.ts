// Ultimato: quem pode exigir, quem apoia, quem cede, e o que acontece no fim do prazo.
import { describe, expect, it } from 'vitest';
import { derive, treaty } from '../src/core/game';
import { newGame } from '../src/core/newgame';
import { PROV } from '../src/core/provinces';
import { advance } from '../src/core/turn';
import type { Ult } from '../src/core/types';
import { answerSide, askBack, backVerdict, balance, canBack, canUlt, canWant, dropUlt, giveUlt, strike, ultStep, wantedProvs, yieldUlt, yieldVerdict } from '../src/military/ultimatum';
import { parse, serialize } from '../src/save/save';

const start = (id = 'BRA') => { const g = newGame(id, 7); g.s.month = 10; g.s.c[id].pi = 40; return g; };
const only = (g: ReturnType<typeof start>) => g.s.ults![0] as Ult;

describe('ultimato', () => {
  it('só exige província da divisa, nunca a capital, e custa influência', () => {
    const g = start(), l = wantedProvs(g, 'BRA', 'ARG'); expect(l.length).toBeGreaterThan(1); expect(l.every((x) => PROV[x].of === 'ARG' && !PROV[x].seat)).toBe(true);
    expect(wantedProvs(g, 'COL', 'BRA').map((x) => PROV[x].name)).toEqual(['Amazonas']); // sem divisa com o Rio, não pede o Rio
    expect(canWant(g, 'BRA', 'ARG', 'vassal')).toMatch(/grande demais/); expect(giveUlt(g, 'BRA', 'ARG', 'prov', l[0])).toBeNull(); expect(g.s.c.BRA.pi).toBe(34);
    expect(canUlt(g, 'BRA', 'URY')).toMatch(/em curso/); dropUlt(g, only(g)); expect(canUlt(g, 'BRA', 'URY')).toMatch(/Novo ultimato em/);
  });
  it('ceder entrega a província sem destruir nada e abre trégua', () => {
    const g = start(), q = wantedProvs(g, 'BRA', 'ARG')[0], total = g.d.total; giveUlt(g, 'BRA', 'ARG', 'prov', q); yieldUlt(g, only(g)); g.d = derive(g.s);
    expect(g.s.t[q].owner).toBe('BRA'); expect(Math.abs(g.d.gdp.BRA + g.d.gdp.ARG - derive(newGame('BRA', 7).s).gdp.BRA - derive(newGame('BRA', 7).s).gdp.ARG)).toBeLessThan(1); expect(g.d.total).toBeLessThanOrEqual(total + 1e-6);
    expect(treaty(g, 'truce', 'BRA', 'ARG')).toBeTruthy(); expect(g.s.ults).toHaveLength(0); expect(canUlt(g, 'BRA', 'ARG')).toMatch(/Trégua/);
  });
  it('apoio pesa na balança e na decisão do alvo', () => {
    const g = start(); g.s.rel.fill(20); g.s.treaties.push({ t: 'ally', a: 'BRA', b: 'CHL', start: 0 }); g.s.infl['BRA>CHL'] = 90; giveUlt(g, 'BRA', 'ARG', 'money'); const u = only(g), r = balance(g, u).ratio, y = yieldVerdict(g, u).score;
    expect(backVerdict(g, u, 'a', 'CHL').score).toBeGreaterThan(0); expect(askBack(g, u.id, 'BRA', 'CHL')).toBeNull(); expect(balance(g, u).ratio).toBeGreaterThan(r); expect(yieldVerdict(g, u).score).toBeGreaterThanOrEqual(y); expect(canBack(g, u, 'b', 'CHL')).toMatch(/Já escolheu/);
  });
  it('recusado ao jogador: ele decide, e calar é recuar', () => {
    const g = start(); giveUlt(g, 'BRA', 'ARG', 'money'); const u = only(g); u.grit = -200; g.s.month = u.end; ultStep(g); expect(u.ready).toBe(u.end + 2); const st = g.s.c.BRA.stab; g.s.month = u.ready! + 1; ultStep(g); expect(g.s.ults).toHaveLength(0); expect(g.s.c.BRA.stab).toBe(st - 6); expect(g.s.wars).toHaveLength(0);
  });
  it('ir à guerra leva os apoios dos dois lados, sem a punição de atacar sem motivo', () => {
    const g = start(); g.s.rel.fill(0); g.s.treaties = g.s.treaties.filter((t) => t.t === 'trade'); giveUlt(g, 'BRA', 'ARG', 'money'); const u = only(g); u.sa = ['PRY']; u.sb = ['CHL']; u.ready = 15; const st = g.s.c.BRA.stab; expect(strike(g, u)).toBeNull();
    const w = g.s.wars[0]; expect(w.why).toBe('Ultimato recusado'); expect(w.attAllies).toEqual(['PRY']); expect(w.defAllies).toContain('CHL'); expect(g.s.c.BRA.stab).toBe(st); expect(g.s.ults).toHaveLength(0);
  });
  it('o jogador que recebe um ultimato nunca cede sozinho, e quem está fraco recua', () => {
    const g = start(); g.s.ults = [{ id: 1, a: 'URY', b: 'BRA', want: 'money', start: 10, end: 13, sa: [], sb: [], grit: 99 }]; g.s.month = 13; ultStep(g); expect(g.s.ults).toHaveLength(0); expect(g.s.wars).toHaveLength(0); expect(treaty(g, 'reparation', 'URY', 'BRA')).toBeFalsy(); expect(g.s.events.some((e) => e.txt.startsWith('Ultimato abandonado'))).toBe(true);
  });
  it('tomar partido: apoiar entra na lista, e deixar um aliado na mão custa relação', () => {
    const g = start(); g.s.rel.fill(0); g.s.treaties = [{ t: 'ally', a: 'BRA', b: 'URY', start: 0 }]; g.s.ults = [{ id: 1, a: 'ARG', b: 'URY', want: 'money', start: 9, end: 12, sa: [], sb: [], grit: -99 }]; g.s.c.ARG.army.arm *= 30; g.s.c.ARG.army.air *= 30; ultStep(g); const x = g.s.offers.find((y) => y.t === 'side')!; expect(x.from).toBe('URY');
    const h = { s: structuredClone(g.s), d: g.d }; expect(answerSide(g, x, 'b')).toBeNull(); expect(g.s.ults![0].sb).toContain('BRA'); answerSide(h, h.s.offers.find((y) => y.t === 'side')!, null); expect(h.s.motives.some((m) => m.why === 'Ficou de fora')).toBe(true);
  });
  it('salva, carrega e descarta ultimato estragado', () => {
    const g = start(); giveUlt(g, 'BRA', 'ARG', 'money'); expect(parse(serialize(g.s)).ults).toHaveLength(1); const s = JSON.parse(serialize(g.s)); s.ults[0].a = 'XXX'; expect(parse(JSON.stringify(s)).ults).toHaveLength(0); s.ults = 5; expect(parse(JSON.stringify(s)).ults).toHaveLength(0);
  });
  it('a máquina também dá ultimatos, e alguns terminam sem guerra', () => {
    const g = newGame('NZL', 3); while (g.s.month < 60) advance(g); const n = (r: RegExp) => g.s.events.filter((e) => r.test(e.txt)).length; expect(n(/^Ultimato d/)).toBeGreaterThan(2); expect(n(/^Ultimato aceito/)).toBeGreaterThan(0);
  }, 15000);
});
