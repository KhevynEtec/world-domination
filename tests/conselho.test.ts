import { describe, expect, it } from 'vitest';
import { B } from '../src/core/balance';
import { type Game, law, rel } from '../src/core/game';
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { growthRate, sanctionWeight, unitCost } from '../src/economy/economy';
import { declareWar } from '../src/military/war';
import { askVote, canAsk, canMove, council, councilStep, defy, items, move, myOrders, obey, poll, setVote, swing, trial } from '../src/politics/council';
import { setPatron } from '../src/politics/politics';
import { parse, serialize } from '../src/save/save';

const game = (id = 'BRA') => { const g = newGame(id, 7); g.s.month = 20; g.s.c[id].pi = 40; council(g).again = 999; return g; };
/** Leva a pauta aberta até a votação, com o resultado forçado. */
const vote = (g: Game, ok: boolean) => { const m = council(g).motion!; for (const c of g.d.alive) if (c !== g.s.player) m.sway[c] = [m.by, ok ? 500 : -500]; g.s.month = m.end; councilStep(g); };

describe('conselho mundial', () => {
  it('propor cobra influência, exige espera e não aceita duas pautas', () => {
    const g = game(), p = 'BRA', m = items(g, 'fundo')[0]; expect(move(g, p, m)).toBeNull(); expect(g.s.c.BRA.pi).toBe(40 - B.CON_PI);
    expect(canMove(g, p)).toMatch(/em curso/); vote(g, true); g.s.c.BRA.pi = 40; expect(canMove(g, p)).toMatch(/propor de novo/); g.s.month += B.CON_WAIT; expect(canMove(g, p)).toBeNull();
  });
  it('a previsão é o resultado: sem sorteio no voto', () => {
    const g = game(); move(g, 'BRA', { k: 'armas' }); const P = poll(g, council(g).motion!); g.s.month = council(g).motion!.end; councilStep(g);
    expect([council(g).log[0].yes, council(g).log[0].no]).toEqual([P.yes, P.no]);
  });
  it('pedir voto só vale quando muda alguma coisa', () => {
    const g = game(); move(g, 'BRA', { k: 'fundo' }); const m = council(g).motion!, P = poll(g, m), t = swing(g, P)[0], before = P.of[t.c].s, pi = g.s.c.BRA.pi; expect(askVote(g, t.c)).toBeNull();
    expect(poll(g, m).of[t.c].s).toBe(t.to); expect(t.to).not.toBe(before); expect(g.s.c.BRA.pi).toBe(pi - t.cost); expect(canAsk(g, t.c)).toMatch(/já recebeu/);
    const yes = g.d.alive.find((c) => c !== 'BRA' && P.of[c].s === 1)!; expect(canAsk(g, yes)).toMatch(/Já vota/);
  });
  it('sanção mundial pesa na economia do alvo e acaba no prazo', () => {
    const g = game(); g.s.c.ARG.threat = 60; const w = sanctionWeight(g, 'ARG'), r = growthRate(g, 'ARG'); expect(move(g, 'BRA', { k: 'sancao', a: 'ARG' })).toBeNull(); vote(g, true);
    expect(sanctionWeight(g, 'ARG')).toBeCloseTo(w + B.CON_WEIGHT); expect(growthRate(g, 'ARG')).toBeLessThan(r); g.s.month += B.CON_BAN; councilStep(g); expect(law(g, 'sancao', 'ARG')).toBeUndefined();
  });
  it('regras de armas e de fundo mudam os números de todos', () => {
    const g = game(), u = unitCost(g, 'USA', 'arm'), r = growthRate(g, 'IND'); council(g).laws.push({ k: 'armas', until: 99 }, { k: 'fundo', until: 99 });
    expect(unitCost(g, 'USA', 'arm')).toBeCloseTo(u * 1.2); expect(growthRate(g, 'IND')).toBeCloseTo(r + B.CON_FUND);
  });
  it('ordem de paz: obedecer encerra a guerra, desafiar traz sanções', () => {
    for (const ok of [true, false]) {
      const g = game(); g.s.treaties = []; expect(declareWar(g, 'BRA', 'URY')).toBeNull(); const w = g.s.wars[0]; council(g).motion = { ...trial(g, { k: 'paz', a: 'BRA', b: 'URY', war: w.id }, 'USA') }; vote(g, true); const r = myOrders(g)[0]; expect(r).toBeTruthy();
      expect((ok ? obey : defy)(g, r)).toBeNull(); expect(g.s.wars.length).toBe(ok ? 0 : 1); expect(!!law(g, 'sancao', 'BRA')).toBe(!ok); expect(myOrders(g)).toHaveLength(0);
    }
  });
  it('calar diante da ordem é desafiar', () => {
    const g = game(); setPatron(g, 'URY', 'BRA', 'vassal'); council(g).motion = trial(g, { k: 'livre', a: 'BRA', b: 'URY' }, 'USA'); vote(g, true); expect(myOrders(g)).toHaveLength(1);
    g.s.month += 2; councilStep(g); expect(g.s.c.URY.patron).toBe('BRA'); expect(law(g, 'sancao', 'BRA')).toBeTruthy();
  });
  it('apoio aprovado soma apoio mundial; pauta sem sentido cai sozinha', () => {
    const g = game(); g.s.c.BRA.mandate = 10; move(g, 'BRA', { k: 'apoio', a: 'BRA' }); vote(g, true); expect(g.s.c.BRA.mandate).toBe(10 + B.CON_LEAD);
    council(g).motion = trial(g, { k: 'paz', a: 'BRA', b: 'URY', war: 12345 }, 'USA'); councilStep(g); expect(council(g).motion).toBeUndefined();
  });
  it('o voto do jogador fica na memória do alvo, e vassalo segue o líder', () => {
    const g = game(); setPatron(g, 'URY', 'BRA', 'vassal'); council(g).motion = trial(g, { k: 'sancao', a: 'ARG' }, 'USA'); expect(setVote(g, 1)).toBeNull(); expect(poll(g, council(g).motion!).of.URY.s).toBe(1); setVote(g, -1); expect(poll(g, council(g).motion!).of.URY.s).toBe(-1);
    const r = rel(g, 'BRA', 'ARG'); vote(g, false); expect(rel(g, 'BRA', 'ARG')).toBeGreaterThan(r);
  });
  it('salva, carrega, limpa dado inválido e aceita partida antiga', () => {
    const g = game(); move(g, 'BRA', { k: 'fundo' }); expect(parse(serialize(g.s)).council).toEqual(g.s.council);
    g.s.council!.motion!.sway.XXX = ['BRA', 5]; g.s.council!.laws.push({ k: 'sancao', a: 'ZZZ', until: 50 }); const s = parse(serialize(g.s)); expect(s.council!.motion).toBeUndefined(); expect(s.council!.laws).toHaveLength(0);
    const h = newGame('BRA', 3); delete h.s.council; h.s.month = 40; advance(h); expect(h.s.council).toBeTruthy();
  });
});
