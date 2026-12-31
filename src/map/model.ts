// O que o mapa precisa saber do jogo. Montado pela ponte; o mapa nunca importa regras.
export type Mode = 'dominio' | 'estrategia' | 'politico' | 'relacoes' | 'influencia' | 'economia' | 'recursos' | 'conselho';
export type Rel = 'self' | 'client' | 'ally' | 'enemy' | 'neutral';
export interface MapWar { id: number; a: string; d: string; land: boolean; bar: number; fa: number; fd: number; active: boolean; intensity: number; mine: boolean; helpers: string[]; with: Record<string, string[]>; occ: { loser: string; held: string[]; next: string | null; p: number; siege: string[] } | null; ring: boolean } // with: ajudantes de cada líder; occ: ocupação por província, se o país é dividido; ring: capital cercada
export interface MapModel {
  owner: Record<string, string | null>; rel: Record<string, Rel>; name: Record<string, string>; cap: Record<string, [number, number]>; label: Record<string, [number, number]>;
  fill: Record<string, [color: string, alpha: number]>; // por dono, já resolvido para o modo
  flag: Record<string, string>; // bandeira trocada: país ou território -> nação
  spots: Record<string, { p: string; c: string }[]>; // ícones de jazida por província, para ver de perto
  marks: Record<string, { p: string; c: string }[]>; // ícones de jazida por território
  ceded: Record<string, string>; // província -> novo dono, só as que mudaram
  prov: Record<string, { of: string; name: string; at: [number, number] }>; provSel: string | null; // províncias dos países grandes
  fast?: boolean; // reprise: conquistas animadas em ritmo curto
  tense: { a: string; b: string; sa: string[]; sb: string[]; mine: boolean }[]; // ultimatos em curso
  rebels: { at: [number, number]; v: number; mine: boolean }[]; // rebeliões: força de 0 a 1
  wars: MapWar[]; selected: string | null; weight: Record<string, number>;
}
export const COLORS = { self: '#E0A21B', client: '#C98F2C', ally: '#1FA6A0', enemy: '#F2553D', neutral: '#8A95A0', sel: '#F4EFE4' };
