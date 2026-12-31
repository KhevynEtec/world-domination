// Grupos internos do jogador: militares, empresários e povo. Aqui só o humor e o que ele muda; as cobranças ficam em demands.ts.
// Só importa core: economia, força e estabilidade consultam `tier` o tempo todo.
import { B } from '../core/balance';
import type { Game } from '../core/game';
import type { CountryId, Grp } from '../core/types';

export interface GroupDef { id: Grp; name: string; likes: string; good: string; bad: string; crisis: string }
export const GROUPS: GroupDef[] = [
  { id: 'mil', name: 'Militares', likes: 'Tropas preparadas, equipamento novo e guerras curtas.', good: 'força das tropas +5%', bad: 'força das tropas −8%', crisis: 'motim nos quartéis' },
  { id: 'emp', name: 'Empresários', likes: 'Paz, acordos comerciais, investimento público e contas em dia.', good: 'impostos +4%', bad: 'impostos −6%', crisis: 'fuga de capitais' },
  { id: 'povo', name: 'Povo', likes: 'Gasto social, comida na mesa, crescimento e nada de guerra longa.', good: 'estabilidade +4', bad: 'estabilidade −6', crisis: 'greve geral ou rebelião' },
];
export const GROUP = Object.fromEntries(GROUPS.map((x) => [x.id, x])) as Record<Grp, GroupDef>;
export const mood = (g: Game, k: Grp) => g.s.grp?.mood[k] ?? 50;
/** 1: apoia o governo; −1: irritado; 0: nem um nem outro. Só o jogador tem grupos. */
export const tier = (g: Game, c: CountryId, k: Grp): 1 | 0 | -1 => { if (c !== g.s.player || !g.s.grp) return 0; const v = g.s.grp.mood[k]; return v >= B.GRP_GLAD ? 1 : v < B.GRP_MAD ? -1 : 0; };
export function please(g: Game, k: Grp, v: number) { const x = g.s.grp; if (x) x.mood[k] = Math.max(0, Math.min(100, x.mood[k] + v)); }
export const morale = (g: Game, c: CountryId) => [0.92, 1, 1.05][tier(g, c, 'mil') + 1];
export const trust = (g: Game, c: CountryId) => [0.94, 1, 1.04][tier(g, c, 'emp') + 1];
