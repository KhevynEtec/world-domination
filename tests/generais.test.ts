import { describe, expect, it } from 'vitest';
import { B } from '../src/core/balance';
import type { Game } from '../src/core/game';
import { person } from '../src/core/names';
import { newGame } from '../src/core/newgame';
import type { General, War } from '../src/core/types';
import { IDS } from '../src/core/world';
import { TRAITS, assign, boost, candidates, canHire, chief, command, commander, generalStep, hire, restless, retire, roster, stars, victory } from '../src/military/generals';
import { sideForces } from '../src/military/war';
import { parse, serialize } from '../src/save/save';

const war = (id: number, att: string, def: string, x: Partial<War> = {}): War => ({ id, att, def, attAllies: [], defAllies: [], why: '', start: 0, kind: 'land', q: 1, bar: 0, delta: 1, orders: { [att]: { pct: 70, stance: 'atacar' }, [def]: { pct: 80, stance: 'conter' } }, fa: 0, fd: 0, lossA: 0, lossD: 0, mark: 0, capit: 0, ...x });
const start = () => { const g = newGame('BRA', 9); g.s.wars = []; g.s.c.BRA.pi = 40; g.s.c.BRA.stab = 70; return g; };
const only = (g: Game, x: Partial<General> = {}) => { g.s.gens = [{ id: 1, n: 'Teste Um', tr: 'audaz', xp: 0, win: 0, at: 0, ...x }]; return g.s.gens[0]; };
const last = (g: Game) => g.s.events[g.s.events.length - 1].txt;

describe('generais', () => {
  it('todo país tem nomes, e a mesma partida dá as mesmas pessoas', () => {
    for (const c of IDS) for (let h = 1; h < 400; h += 37) expect(person(c, h * 7919).n).toMatch(/^\S+ \S/);
    const a = start(), b = start(); expect(roster(a)).toEqual(roster(b)); expect(candidates(a)).toEqual(candidates(b)); expect(new Set(candidates(a).map((x) => x.tr)).size).toBe(3);
  });
  it('nomear custa influência e respeita o limite', () => {
    const g = start(); expect(roster(g)).toHaveLength(1); while (!canHire(g)) hire(g, candidates(g)[0].n); expect(roster(g)).toHaveLength(B.GEN_MAX); expect(g.s.c.BRA.pi).toBe(40 - B.GEN_PI * (B.GEN_MAX - 1)); expect(canHire(g)).toMatch(/Limite/);
    g.s.gens = []; g.s.c.BRA.pi = 1; expect(hire(g, candidates(g)[0].n)).toMatch(/influência/); g.s.c.BRA.pi = 9; expect(hire(g, 'Ninguém')).toMatch(/disponível/);
  });
  it('cobre a frente sozinho, um general por guerra, e troca quando pedido', () => {
    const g = start(); only(g); g.s.gens!.push({ id: 2, n: 'Teste Dois', tr: 'muralha', xp: 0, win: 0, at: 0 }); g.s.wars = [war(1, 'BRA', 'ARG'), war(2, 'PER', 'BRA')]; command(g);
    expect(commander(g, g.s.wars[0])!.id).toBe(1); expect(commander(g, g.s.wars[1])!.id).toBe(2); assign(g, 2, 1); expect(g.s.gens!.map((x) => x.war)).toEqual([2, 1]);
    g.s.wars = [g.s.wars[0]]; command(g); expect(g.s.gens!.map((x) => x.war)).toEqual([undefined, 1]); expect(assign(g, 1, 2)).toMatch(/acabou/);
  });
  it('a característica vale na força, e a fama soma', () => {
    const g = start(), x = only(g), w = war(1, 'BRA', 'ARG'); g.s.wars = [w]; const none = sideForces(g, w).fa; x.war = 1; expect(sideForces(g, w).fa / none).toBeCloseTo(1.12, 2); x.xp = B.GEN_XP[2]; expect(stars(x)).toBe(3); expect(sideForces(g, w).fa / none).toBeCloseTo(1.12 * 1.09, 2);
    for (const t of TRAITS) for (const a of [true, false]) for (const sea of [true, false]) { const v = boost({ ...chief(x), tr: t.id, stars: 0 }, a, sea); expect(v).toBeGreaterThanOrEqual(0.95); expect(v).toBeLessThanOrEqual(1.2); }
  });
  it('combate e vitória dão fama; ferido larga o comando e volta', () => {
    const g = start(), x = only(g, { war: 1 }), w = war(1, 'BRA', 'ARG'); g.s.wars = [w]; g.s.month = 2; generalStep(g); expect(x.xp).toBe(1); victory(g, w); expect([x.xp, x.win, stars(x)]).toEqual([1 + B.GEN_WIN, 1, 1]); expect(last(g)).toMatch(/primeira estrela/);
    w.delta = -5; for (let i = 0; i < 400 && !x.hurt && !x.gone; i++) generalStep(g); expect(x.war).toBeUndefined(); if (x.hurt) { command(g); expect(x.war).toBeUndefined(); g.s.month = x.hurt; command(g); expect(x.war).toBe(1); }
  });
  it('famoso com governo fraco avisa antes de tentar tomar o poder', () => {
    const g = start(), x = only(g, { xp: B.GEN_XP[2] }); g.s.month = 40; generalStep(g); expect(x.warn).toBeUndefined(); g.s.c.BRA.stab = 25; expect(restless(g, x)).toBe(true); generalStep(g); expect(last(g)).toMatch(/^Ambição/); generalStep(g); expect(x.gone).toBeUndefined();
    g.s.month = 44; for (let i = 0; i < 300 && !x.gone; i++) generalStep(g); expect(x.gone).toBe('golpe'); expect(last(g)).toMatch(/^Levante/); expect(g.s.c.BRA.stab).toBe(17); expect(g.s.c.BRA.alive).toBe(true);
  });
  it('aposentar com honras acalma; demitir irrita os quartéis conforme a fama', () => {
    const g = start(); g.s.grp = { mood: { mil: 50, emp: 50, povo: 50 }, next: 99 }; let x = only(g, { xp: B.GEN_XP[1] }); retire(g, x.id, true); expect([x.gone, g.s.grp.mood.mil, g.s.c.BRA.pi, g.s.c.BRA.stab]).toEqual(['honra', 54, 36, 72]);
    x = only(g, { xp: B.GEN_XP[1] }); retire(g, x.id, false); expect([x.gone, g.s.grp.mood.mil]).toEqual(['fora', 43]);
  });
  it('partida antiga ganha um general, e registro estragado é limpo', () => {
    const g = start(); delete g.s.gens; const h = { ...g, s: parse(serialize(g.s)) }; command(h); expect(roster(h)).toHaveLength(1);
    const s = JSON.parse(serialize(start().s)); s.gens.push({ id: 5, n: 'Falso', tr: 'x', xp: 0, win: 0, at: 0 }, null); expect(parse(JSON.stringify(s)).gens).toHaveLength(1);
  });
});
