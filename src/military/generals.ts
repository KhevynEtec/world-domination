// Generais: até três por jogador, um por guerra. Cada um tem um jeito, com vantagem e preço, e a fama cresce em combate.
// Os outros países têm o deles, tirado da semente da partida: mesmas regras, sem ocupar o save.
import { B } from '../core/balance';
import { type Game, coastal, event, warsOf } from '../core/game';
import { hash, person } from '../core/names';
import { rand } from '../core/rng';
import { o } from '../core/text';
import type { CountryId, General, GenTrait, War } from '../core/types';
import { IX } from '../core/world';
import { ledger } from '../economy/economy';
import { please, tier } from '../politics/groups';

export interface TraitDef { id: GenTrait; name: string; good: string; bad: string; atk?: number; def?: number; sea?: number; siege?: number; loss?: number; exh?: number }
export const TRAITS: TraitDef[] = [
  { id: 'audaz', name: 'Audaz', good: 'ataque +12%', bad: 'perde 15% mais equipamento', atk: 1.12, loss: 1.15 },
  { id: 'muralha', name: 'Muralha', good: 'defesa +15%', bad: 'ataque −5%', atk: 0.95, def: 1.15 },
  { id: 'cerco', name: 'Paciente', good: 'ataque +20% com a postura Cercar', bad: 'ataque −4% nas outras posturas', atk: 0.96, siege: 1.2 },
  { id: 'mar', name: 'Do mar', good: 'ataque por mar +20%', bad: 'ataque por terra −5%', atk: 0.95, sea: 1.2 },
  { id: 'ordem', name: 'Metódico', good: 'perde 25% menos equipamento', bad: 'a fama cresce pela metade', loss: 0.75 },
  { id: 'tropa', name: 'Querido pela tropa', good: 'o cansaço cresce 30% menos', bad: 'risco de levante dobrado', exh: 0.7 },
];
export const TRAIT = Object.fromEntries(TRAITS.map((t) => [t.id, t])) as Record<GenTrait, TraitDef>;
export type Chief = Pick<General, 'n' | 'f' | 'tr'> & { stars: number };

const who = (g: Game, c: CountryId, h: number) => { const p = person(c, h), l = TRAITS.filter((t) => t.id !== 'mar' || coastal(g, c)); return { n: p.n, ...(p.f ? { f: 1 as const } : {}), tr: l[(h >>> 20) % l.length].id }; };
export const roster = (g: Game) => (g.s.gens ?? []).filter((x) => !x.gone);
export const stars = (x: General) => B.GEN_XP.filter((v) => x.xp >= v).length;
export const chief = (x: General): Chief => ({ n: x.n, f: x.f, tr: x.tr, stars: stars(x) });
export const fit = (g: Game, x: General) => !x.gone && !((x.hurt ?? 0) > g.s.month);
/** 'o general Raul Paiva', 'a general Irene Paiva'. */
export const oGen = (x: Pick<General, 'n' | 'f'>) => `${x.f ? 'a' : 'o'} general ${x.n}`;
export const doGen = (x: Pick<General, 'n' | 'f'>) => 'd' + oGen(x);

/** Três nomes à disposição. A lista muda a cada ano e a cada nomeação. */
export function candidates(g: Game): Pick<General, 'n' | 'f' | 'tr'>[] {
  const s = g.s, used = new Set((s.gens ?? []).map((x) => x.n)), out: ReturnType<typeof who>[] = [];
  for (let i = 0; out.length < 3 && i < 40; i++) { const x = who(g, s.player, hash(s.seed, IX[s.player], Math.floor(s.month / 12), used.size, i)); if (!used.has(x.n) && !out.some((y) => y.n === x.n || y.tr === x.tr)) out.push(x); }
  return out;
}
const enlist = (g: Game, x: Pick<General, 'n' | 'f' | 'tr'>, xp = 0) => { const l = (g.s.gens ??= []); l.push({ id: (l[l.length - 1]?.id ?? 0) + 1, ...x, xp, win: 0, at: g.s.month }); };
/** O país começa com um general, também em partidas antigas. */
export function firstGeneral(g: Game) { if (!g.s.gens && g.s.c[g.s.player].alive) { g.s.gens = []; enlist(g, candidates(g)[0]); } }
export function canHire(g: Game): string | null {
  if (roster(g).length >= B.GEN_MAX) return `Limite de ${B.GEN_MAX} generais`;
  return g.s.c[g.s.player].pi < B.GEN_PI ? `Exige ${B.GEN_PI} pontos de influência` : null;
}
export function hire(g: Game, name: string): string | null {
  const no = canHire(g); if (no) return no; const x = candidates(g).find((y) => y.n === name); if (!x) return 'Essa pessoa não está mais disponível';
  g.s.c[g.s.player].pi -= B.GEN_PI; enlist(g, x); return null;
}
export function canRetire(g: Game, honors: boolean): string | null { return honors && g.s.c[g.s.player].pi < B.GEN_HONOR ? `Exige ${B.GEN_HONOR} pontos de influência` : null; }
/** Com honras custa influência e agrada; sem honras é de graça, e os quartéis se irritam conforme a fama. */
export function retire(g: Game, id: number, honors: boolean): string | null {
  const s = g.s, x = roster(g).find((y) => y.id === id); if (!x) return 'Esse general já saiu'; const no = canRetire(g, honors); if (no) return no;
  if (honors) { s.c[s.player].pi -= B.GEN_HONOR; s.c[s.player].stab = Math.min(100, s.c[s.player].stab + stars(x)); please(g, 'mil', 4); } else please(g, 'mil', -scorn(x));
  leave(g, x, honors ? 'honra' : 'fora'); if (stars(x)) event(g, 'politica', [s.player], honors ? `Homenagem: ${oGen(x)} deixa o comando com honras` : `Demissão ${doGen(x)}: os quartéis não gostaram`, 40);
  return null;
}
export const scorn = (x: General) => 3 + 4 * stars(x);
const leave = (g: Game, x: General, why: NonNullable<General['gone']>) => { x.gone = why; x.end = g.s.month; delete x.war; delete x.hurt; const past = g.s.gens!.filter((y) => y.gone); if (past.length > 30) g.s.gens = g.s.gens!.filter((y) => y !== past[0]); };

// ---------- comando ----------
export const commander = (g: Game, w: War) => roster(g).find((x) => x.war === w.id && fit(g, x));
export const rival = (g: Game, c: CountryId): Chief => { const h = hash(g.s.seed, IX[c], 77); return { ...who(g, c, h), stars: 1 + ((h >>> 8) % 3) }; };
/** Quem comanda c nesta guerra. Fora o jogador, só o líder de cada lado leva general. */
export function chiefOf(g: Game, c: CountryId, w: War): Chief | null { if (c === g.s.player) { const x = commander(g, w); return x ? chief(x) : null; } return c === w.att || c === w.def ? rival(g, c) : null; }
export function assign(g: Game, id: number, warId: number): string | null {
  const s = g.s, x = roster(g).find((y) => y.id === id), w = s.wars.find((y) => y.id === warId); if (!x || !w || !warsOf(g, s.player).includes(w)) return 'Esta guerra já acabou';
  if (!fit(g, x)) return 'Está se recuperando de um ferimento'; const old = roster(g).find((y) => y.war === warId); if (old === x) return null;
  if (old) { if (x.war !== undefined) old.war = x.war; else delete old.war; } // quem já comandava outra frente troca de lugar
  x.war = warId; const foe = [w.att, ...w.attAllies].includes(s.player) ? w.def : w.att; x.foe = foe; event(g, 'guerra', [s.player, foe], `Comando: ${oGen(x)} assume a guerra contra ${o(foe)}`, 35); return null;
}
/** Multiplicador da força de quem é comandado por x. */
export function boost(x: Chief | null, attack: boolean, sea: boolean, siege = false): number {
  if (!x) return 1; const t = TRAIT[x.tr], base = 1 + B.GEN_STAR * x.stars;
  return base * (!attack ? t.def ?? 1 : sea && t.sea ? t.sea : siege && t.siege ? t.siege : t.atk ?? 1);
}
export const lead = (g: Game, c: CountryId, w: War) => boost(chiefOf(g, c, w), c === w.att || w.attAllies.includes(c), w.kind === 'sea', w.orders[c]?.stance === 'cercar');
export const losses = (g: Game, c: CountryId, w: War) => { const x = chiefOf(g, c, w); return (x && TRAIT[x.tr].loss) ?? 1; };
export const fatigue = (g: Game, c: CountryId, w: War) => { const x = chiefOf(g, c, w); return (x && TRAIT[x.tr].exh) ?? 1; };
/** Estimativa antes da guerra: o melhor general livre do jogador, ou o do outro país. */
export function likelyBoost(g: Game, c: CountryId, attack: boolean, sea: boolean) { return c === g.s.player ? Math.max(1, ...roster(g).filter((x) => fit(g, x) && x.war === undefined).map((x) => boost(chief(x), attack, sea))) : boost(rival(g, c), attack, sea); }

/** Antes dos combates: solta quem comandava guerra encerrada e cobre as frentes sem general. */
export function command(g: Game) {
  const s = g.s; if (!s.c[s.player].alive) return; firstGeneral(g); const mine = warsOf(g, s.player);
  for (const x of roster(g)) { if (x.war !== undefined && !mine.some((w) => w.id === x.war)) delete x.war; if (x.hurt && x.hurt <= s.month) delete x.hurt; }
  for (const w of mine) if (!roster(g).some((x) => x.war === w.id)) {
    const att = [w.att, ...w.attAllies].includes(s.player), sg = w.orders[s.player]?.stance === 'cercar', v = (x: General) => boost(chief(x), att, w.kind === 'sea', sg);
    const x = roster(g).filter((y) => fit(g, y) && y.war === undefined).sort((a, b) => v(b) - v(a) || a.id - b.id)[0]; if (x) assign(g, x.id, w.id);
  }
}
export function gain(g: Game, x: General, v: number) {
  const was = stars(x); x.xp += TRAIT[x.tr].id === 'ordem' ? v / 2 : v; const now = stars(x);
  if (now > was) event(g, 'guerra', [g.s.player], `Fama ${doGen(x)}: ${now === 1 ? 'primeira estrela' : now === 2 ? 'segunda estrela, e o nome já corre o país' : 'terceira estrela, e virou lenda viva'}`, 45 + now * 8);
}
/** O jogador venceu a guerra: a fama fica com quem comandava. */
export function victory(g: Game, w: War) { const x = commander(g, w); if (x) { x.win++; gain(g, x, B.GEN_WIN); } }

/** Famoso, com governo fraco ou quartéis irritados: pode tentar tomar o poder. */
export const restless = (g: Game, x: General) => stars(x) >= 2 && (g.s.c[g.s.player].stab < B.GEN_WEAK || tier(g, g.s.player, 'mil') < 0);
/** Depois dos combates: experiência, ferimentos e ambição. */
export function generalStep(g: Game) {
  const s = g.s, p = s.player, P = s.c[p]; if (!P.alive) return;
  for (const w of warsOf(g, p)) {
    const x = commander(g, w); if (!x || s.month < w.start) continue; gain(g, x, 1);
    const push = [w.att, ...w.attAllies].includes(p) ? w.delta : -w.delta; if (push >= 0 || rand(s) >= B.GEN_HIT) continue;
    if (rand(s) < 0.25) { leave(g, x, 'morto'); please(g, 'mil', -4); event(g, 'guerra', [p, x.foe ?? p], `Luto: ${oGen(x)} morre em combate`, 78); }
    else { x.hurt = s.month + 3 + Math.floor(rand(s) * 4); delete x.war; event(g, 'guerra', [p, x.foe ?? p], `Ferimento em combate: ${oGen(x)} fica fora por ${x.hurt - s.month} meses`, 62); }
  }
  for (const x of roster(g)) {
    if (!restless(g, x)) { if (P.stab >= B.GEN_WEAK + 8 && tier(g, p, 'mil') >= 0) delete x.warn; continue; } // folga, para o aviso não piscar
    if (!x.warn) { x.warn = s.month; event(g, 'politica', [p], `Ambição ${doGen(x)}: aliados falam em tomar o poder enquanto o governo está fraco`, 84); continue; } // sempre avisa antes
    if (s.month - x.warn < 3 || rand(s) >= 0.05 * (stars(x) - 1) * (x.tr === 'tropa' ? 2 : 1)) continue;
    leave(g, x, 'golpe'); P.stab = Math.max(0, P.stab - 8); P.treasury -= ledger(g, p).revenue; P.army.arm *= 0.93; please(g, 'mil', 12);
    event(g, 'politica', [p], `Levante ${doGen(x)}: o governo resistiu, e perdeu 8 de estabilidade, um mês de receita e parte dos blindados`, 92); break;
  }
}
