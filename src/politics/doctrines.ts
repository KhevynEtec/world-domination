// Doutrinas nacionais: escolhas para sempre. Cada uma dá uma vantagem, cobra um preço e fecha a porta da oposta.
import { B } from '../core/balance';
import { type Game, coastal, event } from '../core/game';
import { ao } from '../core/text';
import { IX } from '../core/world';
import type { CountryId, Doct, Path, Profile } from '../core/types';

export interface Doctrine { id: Doct; name: string; vs: Doct; line: string; good: string; bad: string; path: Path }
export const DOCTRINES: Doctrine[] = [
  { id: 'terra', vs: 'mar', name: 'Potência terrestre', line: 'Suas colunas decidem as guerras de fronteira.', good: 'ataque por terra +12%', bad: 'ataque por mar −15%', path: 'militar' },
  { id: 'mar', vs: 'terra', name: 'Potência naval', line: 'O oceano vira estrada, não muralha.', good: 'ataque por mar +25% e renda de comércio +8%', bad: 'ataque por terra −6%', path: 'militar' },
  { id: 'expansao', vs: 'fortaleza', name: 'Destino expansionista', line: 'O mundo se acostuma com o seu crescimento.', good: 'conquistas assustam 25% menos e se integram 30% mais rápido', bad: 'estabilidade −4', path: 'militar' },
  { id: 'fortaleza', vs: 'expansao', name: 'País fortaleza', line: 'Quem entra, não sai.', good: 'defesa +20% e estabilidade +4', bad: 'todo ataque −10%', path: 'diplomatica' },
  { id: 'industria', vs: 'comercio', name: 'Gigante industrial', line: 'Fábrica própria, arma própria, crescimento próprio.', good: 'impostos +4% e produção militar +25%', bad: 'renda de comércio −10%', path: 'economica' },
  { id: 'comercio', vs: 'industria', name: 'Nação mercante', line: 'Todo porto tem um navio seu.', good: 'mais 2 acordos comerciais e renda de comércio +12%', bad: 'manutenção das forças +12%', path: 'economica' },
  { id: 'dialogo', vs: 'sombra', name: 'Voz do mundo', line: 'Sua palavra vale antes de qualquer arma.', good: 'influência +1,2 por mês e propostas mais bem aceitas (+6)', bad: 'seus espiões falham mais: chance −15', path: 'diplomatica' },
  { id: 'sombra', vs: 'dialogo', name: 'Serviço secreto', line: 'Você sabe antes, e ninguém sabe que você sabe.', good: 'espiões acertam mais: chance +15, e os dos outros falham mais aqui', bad: 'propostas mais mal aceitas (−4)', path: 'militar' },
];
export const DOCTRINE = Object.fromEntries(DOCTRINES.map((d) => [d.id, d])) as Record<Doct, Doctrine>;
export const doctsOf = (g: Game, c: CountryId) => g.s.c[c].doct ?? [];
export const has = (g: Game, c: CountryId, d: Doct) => !!g.s.c[c].doct?.includes(d);
/** Quantas doutrinas o tempo já liberou, e em que mês vem a próxima. */
export const openSlots = (month: number) => B.DOCT_AT.filter((m) => month >= m).length;
export const nextSlot = (g: Game, c: CountryId) => B.DOCT_AT[doctsOf(g, c).length];
export function canAdopt(g: Game, c: CountryId, d: Doct): string | null {
  const s = g.s.c[c], l = doctsOf(g, c), at = B.DOCT_AT[l.length];
  if (l.includes(d)) return 'Já é sua doutrina';
  if (l.includes(DOCTRINE[d].vs)) return `Porta fechada por: ${DOCTRINE[DOCTRINE[d].vs].name}`;
  if (at === undefined) return 'Você já escolheu todas';
  if (g.s.month < at) return `Próxima escolha em ${at - g.s.month} ${at - g.s.month > 1 ? 'meses' : 'mês'}`;
  if (d === 'mar' && !coastal(g, c)) return 'País sem litoral';
  if (s.pi < B.DOCT_PI) return `Exige ${B.DOCT_PI} pontos de influência`;
  return null;
}
export function adopt(g: Game, c: CountryId, d: Doct): string | null {
  const no = canAdopt(g, c, d); if (no) return no;
  const s = g.s.c[c]; s.pi -= B.DOCT_PI; (s.doct ??= []).push(d);
  if (c === g.s.player || g.d.rank.indexOf(c) < 12) event(g, 'politica', [c], `Nova doutrina ${ao(c)}: ${DOCTRINE[d].name}`, c === g.s.player ? 50 : 28);
  return null;
}
/** Multiplicador do medo que uma conquista de `c` causa. */
export const dread = (g: Game, c: CountryId) => (has(g, c, 'expansao') ? 0.75 : 1);
/** Efeito no ataque. Defesa e ataque entram onde a força é calculada. */
export const assault = (g: Game, c: CountryId, sea: boolean) => { const l = g.s.c[c].doct; if (!l) return 1; return (l.includes('terra') ? (sea ? 0.85 : 1.12) : l.includes('mar') ? (sea ? 1.25 : 0.94) : 1) * (l.includes('fortaleza') ? 0.9 : 1); };
export const commerce = (g: Game, c: CountryId) => { const l = g.s.c[c].doct; return !l ? 1 : (l.includes('mar') ? 1.08 : 1) * (l.includes('comercio') ? 1.12 : l.includes('industria') ? 0.9 : 1); };

/** O que cada jeito de governo escolhe, na ordem. */
const TASTE: Record<Profile, Doct[]> = {
  exp: ['expansao', 'terra', 'industria'], equ: ['industria', 'terra', 'dialogo'], eco: ['comercio', 'mar', 'dialogo'], dip: ['dialogo', 'fortaleza', 'comercio'], def: ['fortaleza', 'terra', 'sombra'],
};
export function doctrineStep(g: Game) {
  const s = g.s, n = openSlots(s.month); if (!n) return;
  for (const c of g.d.alive) {
    const x = s.c[c]; if (c === s.player || (s.month + IX[c]) % 6 || (x.doct?.length ?? 0) >= n) continue;
    const like = TASTE[x.profile].map((d) => (d === 'terra' && g.d.adj[c].size && ![...g.d.adj[c].values()].includes('land') ? 'mar' : d) as Doct);
    const d = [...like, ...DOCTRINES.map((y) => y.id)].find((y) => !canAdopt(g, c, y)); if (d) adopt(g, c, d);
  }
}
