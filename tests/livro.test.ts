import { describe, expect, it } from 'vitest';
import { bookText, chronicle, cuts, sagas } from '../src/core/chronicle';
import { type Game, event } from '../src/core/game';
import { canDeclare, joinWar } from '../src/military/war';
import { newGame } from '../src/core/newgame';
import { advance } from '../src/core/turn';
import { parse, serialize } from '../src/save/save';

const blank = (T: number, id = 'BRA') => { const g = newGame(id, 5); g.s.events = []; g.s.wars = []; g.s.moves = []; g.s.month = T; g.s.hist = Array.from({ length: T }, (_, i) => [2000 + i * 20, 60, 100]); return g; };
const at = (g: Game, m: number, k: 'guerra' | 'paz' | 'politica' | 'economia', ids: string[], txt: string) => { event(g, k, ids, txt, 60); g.s.events[g.s.events.length - 1].m = m; };
const all = (g: Game) => bookText(chronicle(g)!);
const BAD = /undefined|NaN|null|\bde o\b|\bde a\b|\bem o\b|\bpor (o|a|os|as) |\.\.|, ,| {2}/;

describe('livro da partida', () => {
  it('só começa depois de alguns meses, e não mexe no jogo', () => {
    const g = newGame('BRA', 3); expect(chronicle(g)).toBeNull(); for (let i = 0; i < 8; i++) advance(g);
    const was = serialize(g.s), b = chronicle(g)!; expect(b.chapters.length).toBeGreaterThan(0); expect(serialize(g.s)).toBe(was); expect(chronicle(g)).toEqual(b);
  });
  it('capítulos cobrem a partida inteira, sem buraco', () => {
    for (const T of [6, 14, 30, 61, 130, 400]) { const c = cuts(T, []); expect(c[c.length - 1]).toBe(T); expect(c.every((x, i) => x > (c[i - 1] ?? 0))).toBe(true); expect(c.length).toBeLessThan(14); }
  });
  it('não corta uma guerra curta ao meio', () => { const w = { foe: 'ARG', role: 'ataque', start: 18, end: 24, out: 'anexou', why: '' } as const; expect(cuts(120, [w])[0]).toBe(24); });
  it('conta a guerra do começo ao desfecho', () => {
    const g = blank(40); at(g, 2, 'guerra', ['BRA', 'ARG'], 'Guerra do Brasil contra a Argentina (provas de espionagem)'); at(g, 9, 'guerra', ['BRA', 'ARG'], 'Queda de Buenos Aires, capital da Argentina: estabilidade −8, cansaço +10'); at(g, 11, 'guerra', ['BRA', 'ARG'], 'Anexação da Argentina ao Brasil');
    g.s.moves = [[11, 'ARG', 'BRA']]; const [w] = sagas(g.s); expect(w).toMatchObject({ foe: 'ARG', role: 'ataque', start: 2, end: 11, out: 'anexou', seat: 9 });
    const t = all(g); expect(t).toMatch(/alegando provas de espionagem/); expect(t).toMatch(/Buenos Aires caiu em outubro de 2026/); expect(t).toMatch(/a Argentina passou a fazer parte do Brasil/); expect(t).toMatch(/A conquista da Argentina/); expect(t).not.toMatch(/sem que o Brasil precisasse/); expect(chronicle(g)!.chapters[0].scene.fresh).toEqual(['ARG']);
  });
  it('defesa, aliado e derrota são contados de outro jeito', () => {
    const g = blank(40); at(g, 3, 'guerra', ['ARG', 'BRA'], 'Guerra da Argentina contra o Brasil (sem motivo)'); at(g, 8, 'paz', ['ARG', 'BRA'], 'Rendição do Brasil: indenização à Argentina por 24 meses');
    at(g, 20, 'guerra', ['PRY', 'BOL', 'BRA'], 'Guerra do Paraguai contra a Bolívia (sem motivo). Em defesa: Brasil'); at(g, 24, 'paz', ['PRY', 'BOL'], 'Paz sem vencedores entre o Paraguai e a Bolívia');
    expect(sagas(g.s).map((x) => [x.foe, x.role, x.out])).toEqual([['ARG', 'defesa', 'perdeu'], ['PRY', 'aliado', 'empate']]); const t = all(g); expect(t).toMatch(/a vitória ficou com a Argentina/i); expect(t).toMatch(/ao lado da Bolívia contra o Paraguai/); expect(t).toMatch(/Dias de derrota/); expect(t).not.toMatch(BAD);
  });
  it('partida sem guerra também rende história', () => {
    const g = blank(60, 'LUX'); at(g, 30, 'economia', ['LUX', 'SEN'], 'Investimento de Luxemburgo no Senegal chega ao nível 1'); g.s.moves = [[20, '@MNE', 'LUX']]; const b = chronicle(g)!, t = bookText(b);
    expect(b.chapters.every((c) => c.text.length > 0)).toBe(true); expect(t).toMatch(/O Montenegro passou a seguir Luxemburgo/); expect(t).toMatch(/Nenhuma guerra começou por ordem/); expect(new Set(b.chapters.map((c) => c.title)).size).toBe(b.chapters.length);
  });
  it('o fim muda a capa', () => {
    const g = blank(50); g.s.result = { win: true, path: 'militar', who: 'BRA', m: 50 }; expect(chronicle(g)!.title).toBe('O império do Brasil'); expect(all(g)).toMatch(/veio a vitória pela força/); g.s.result = { win: false, path: 'economica', who: 'USA', m: 50 }; expect(all(g)).toMatch(/os Estados Unidos chegaram primeiro/);
    g.s.result = null; g.s.c.BRA.alive = false; expect(chronicle(g)!.title).toBe('A queda do Brasil');
  });
  it('save antigo, sem registro de fronteiras nem feitos, ainda vira livro', () => { const g = blank(40); delete g.s.moves; delete g.s.did; g.s.hist = []; expect(all(g)).not.toMatch(BAD); });
  it.each(['BRA', 'USA', 'MDV', 'NGA'])('partida de verdade sai em bom português: %s', (id) => {
    const g = newGame(id, 21); for (let i = 0; i < 30; i++) advance(g); const h = { ...g, s: parse(serialize(g.s)) }; expect(all(g)).not.toMatch(BAD); expect(bookText(chronicle(h)!)).toBe(all(g));
  });
  it('registro cheio joga fora primeiro o que não é do jogador', () => {
    const g = newGame('BRA', 3); g.s.events = [{ m: 0, k: 'guerra', ids: ['BRA', 'ARG'], txt: 'minha', w: 70 }, ...Array.from({ length: 2600 }, () => ({ m: 0, k: 'economia' as const, ids: ['FRA'], txt: 'outros', w: 10 }))]; advance(g); expect(g.s.events.length).toBeLessThanOrEqual(2500); expect(g.s.events[0].txt).toBe('minha');
  });
});

describe('companheiros de guerra', () => {
  it('não se ataca quem luta ao seu lado, nem se entra ao lado de um inimigo', () => {
    const g = newGame('BRA', 3), s = g.s; s.wars = []; s.treaties = []; const w = (id: number, att: string, def: string, defAllies: string[] = []) => ({ id, att, def, attAllies: [], defAllies, why: '', start: 0, kind: 'land' as const, q: 1, bar: 0, delta: 0, orders: {}, fa: 0, fd: 0, lossA: 0, lossD: 0, mark: 0, capit: 0 as const });
    s.wars.push(w(1, 'ARG', 'PRY', ['BRA'])); expect(canDeclare(g, 'BRA', 'PRY')).toMatch(/ao seu lado/); s.wars = [w(1, 'ARG', 'PRY'), w(2, 'BRA', 'PRY')]; joinWar(g, 'BRA', 1, true); expect(s.wars[0].defAllies).toEqual([]);
  });
});
