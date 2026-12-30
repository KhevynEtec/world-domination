import { describe, expect, it } from 'vitest';
import { B } from '../src/core/balance';
import { LEVELS, changes, dominion, logMoves, mapAt } from '../src/core/dominion';
import { derive } from '../src/core/game';
import { newGame } from '../src/core/newgame';
import { PROV, PROVS_OF, moveProvince, pockets } from '../src/core/provinces';
import { advance } from '../src/core/turn';
import { TERRITORIES } from '../src/core/world';
import { nextProvince, occupation, occupy, siegeStep } from '../src/military/occupation';
import { declareWar } from '../src/military/war';
import { parse, serialize } from '../src/save/save';

const war = (att: string, def: string) => { const g = newGame(att, 1); g.s.treaties = g.s.treaties.filter((x) => x.t === 'trade'); expect(declareWar(g, att, def)).toBeNull(); g.d = derive(g.s); return { g, w: g.s.wars.find((x) => x.att === att)! }; };
const free = (held: string[]) => PROVS_OF.BRA.map((p) => p.id).filter((x) => !held.includes(x));
const area = (l: string[]) => l.reduce((a, x) => a + Math.sqrt(PROV[x].km2), 0) / PROVS_OF.BRA.reduce((a, p) => a + Math.sqrt(p.km2), 0) * 100;

describe('cerco', () => {
  it('bolsão é o grupo sem caminho até a capital', () => { expect(pockets(free([]))).toEqual([]); expect(pockets(free(['BR-SC']))).toEqual([['BR-RS']]); });
  it('bolsão cai em dois meses e leva a barra junto; porto só segura com marinha', () => {
    const { g, w } = war('ARG', 'BRA'); w.held = ['BR-SC']; w.bar = area(w.held); g.s.c.ARG.army.nav = 0; g.s.c.BRA.army.nav = 50; siegeStep(g, w); expect(w.siege).toBeUndefined();
    g.s.c.ARG.army.nav = 500; siegeStep(g, w); expect(w.siege).toEqual({ 'BR-RS': g.s.month }); expect(occupation(g, w)!.siege).toEqual(['BR-RS']); expect(parse(serialize(g.s)).wars.at(-1)!.siege).toEqual(w.siege);
    const bar = w.bar, arm = g.s.c.BRA.army.arm; g.s.month += B.SIEGE_MONTHS; siegeStep(g, w); expect(w.held).toContain('BR-RS'); expect(w.siege).toBeUndefined(); expect(w.bar).toBeGreaterThan(bar); expect(g.s.c.BRA.army.arm).toBeLessThan(arm);
    occupy(g, w); expect(w.held).toContain('BR-RS'); // o mês seguinte não devolve o que o cerco tomou
  });
  it('reabrir a ligação desfaz o cerco', () => { const { g, w } = war('ARG', 'BRA'); g.s.c.ARG.army.nav = 500; g.s.c.BRA.army.nav = 0; w.held = ['BR-SC']; w.bar = 10; siegeStep(g, w); expect(w.siege).toBeDefined(); w.held = []; siegeStep(g, w); expect(w.siege).toBeUndefined(); });
  it('capital cercada cansa o país todo mês, com ou sem províncias', () => {
    const a = war('ARG', 'BRA'); a.w.held = ['BR-GO', 'BR-MG'].filter((x) => PROV['BR-DF'].nb.includes(x)); a.w.bar = 20; const e = a.g.s.c.BRA.exh; siegeStep(a.g, a.w); expect(a.w.ring).toBe(true); expect(a.g.s.c.BRA.exh).toBe(e + B.RING_EXH);
    const u = war('BRA', 'URY'); u.w.bar = 80; siegeStep(u.g, u.w); expect(u.w.ring).toBe(true); u.w.bar = 40; siegeStep(u.g, u.w); expect(u.w.ring).toBeUndefined();
  });
  it('ordem de cercar escolhe a província que isola outra', () => { const { g, w } = war('ARG', 'BRA'); w.held = ['BR-MS']; w.bar = area(w.held); w.orders.ARG.stance = 'cercar'; expect(nextProvince(g, w)!.id).toBe('BR-SP'); }); // corta Paraná, Santa Catarina e Rio Grande do Sul de uma vez
  it('a IA reparte as tropas, usa as três posturas e escolhe alvo', () => {
    const seen = new Set<string>(); let aims = 0, over = 0; for (const seed of [1, 2]) { const g = newGame('CHE', seed); g.s.c.CHN.army.arm *= 3; g.s.month = 6; g.s.treaties = g.s.treaties.filter((x) => x.t === 'trade'); declareWar(g, 'CHN', 'IND'); declareWar(g, 'BRA', 'ARG'); for (let i = 0; i < 20; i++) { advance(g); const sum: Record<string, number> = {}; for (const w of g.s.wars) for (const c of [w.att, w.def]) { seen.add(w.orders[c].stance); if (w.aim?.[c]) aims++; sum[c] = (sum[c] ?? 0) + w.orders[c].pct; } for (const c in sum) if (sum[c] > 101 && !g.s.wars.some((w) => (w.att === c || w.def === c) && g.s.month - w.start < 1)) over++; } }
    expect(seen.has('atacar') && seen.has('conter')).toBe(true); expect(aims).toBeGreaterThan(0); expect(over).toBe(0);
  });
});
describe('domínio', () => {
  it('sobe de nível conforme controla mais países e nunca pula degrau', () => {
    const g = newGame('BRA', 1); expect(dominion(g, 'BRA').level).toBe(0);
    const take = (ids: string[]) => { for (const c of ids) g.s.c[c].patron = 'BRA'; g.d = derive(g.s); return dominion(g, 'BRA'); };
    expect(LEVELS[take(['URY']).level]).toBe('Fronteira'); expect(LEVELS[take(['PRY', 'ARG']).level]).toBe('Regional'); expect(take(['BOL', 'PER', 'CHL', 'ECU', 'COL', 'VEN', 'GUY', 'SUR']).level).toBe(3);
    const d = dominion(g, 'BRA'); expect(d.land).toBeGreaterThan(0.1); expect(d.land).toBeLessThan(0.2);
  });
  it('degraus sempre crescem para todo país', () => { const g = newGame('BRA', 1); for (const c of g.d.alive) { const s = dominion(g, c).steps; expect(s[2].need, c).toBeGreaterThan(s[1].need); expect(s[3].need, c).toBeGreaterThan(s[2].need); } });
  it('registro refaz o mapa de qualquer mês e sobrevive ao salvamento', () => {
    const g = newGame('ARG', 1), shot = () => ({ owner: Object.fromEntries(TERRITORIES.map((t) => [t.id, g.s.t[t.id].owner])) }), first = shot(); logMoves(g.s); expect(g.s.moves).toBeUndefined();
    g.s.month = 4; moveProvince(g.s, 'BR-RS', 'ARG'); g.s.c.URY.patron = 'ARG'; logMoves(g.s); g.s.month = 9; g.s.c.URY.patron = null; moveProvince(g.s, 'BR-RS', 'BRA'); logMoves(g.s);
    expect(mapAt(g.s, 3)).toEqual({ ...first, ceded: {}, patron: {} }); expect(mapAt(g.s, 4).ceded).toEqual({ 'BR-RS': 'ARG' }); expect(mapAt(g.s, 8).patron).toEqual({ URY: 'ARG' }); expect(mapAt(g.s, 9)).toEqual({ ...first, ceded: {}, patron: {} }); expect(changes(g.s)).toEqual([0, 4, 9]);
    expect(parse(serialize(g.s)).moves).toEqual(g.s.moves);
  });
  it('depois de anos, o registro bate com o jogo', () => { const g = newGame('NGA', 5); for (let i = 0; i < 45; i++) advance(g); const x = mapAt(g.s, g.s.month); for (const t of TERRITORIES) expect(x.owner[t.id]).toBe(g.s.t[t.id].owner); for (const c in g.s.c) expect(x.patron[c] ?? null, c).toBe(g.s.c[c].patron); });
});
