// Preferências do aparelho: valem para todas as partidas e nunca entram no salvamento.
import { flag } from '../save/save';
import { quality } from '../map/quality';
export const SPEEDS = [1, 2, 4, 8] as const;
export type Speed = (typeof SPEEDS)[number];
export interface Prefs {
  gfx: 'auto' | 'alta' | 'leve';
  clock: 'turno' | 'corrido'; speed: Speed; diff: 'facil' | 'normal' | 'dificil';
  pPanel: boolean; pOffer: boolean; pWar: boolean; keys: boolean; tips: boolean; // o que pausa o tempo corrido, e os atalhos de uma tecla; dicas na primeira vez
  music: number; sfx: number; mute: boolean; // volumes de 0 a 10
}
const DEF: Prefs = { gfx: 'auto', clock: 'turno', speed: 1, diff: 'normal', pPanel: true, pOffer: false, pWar: true, keys: true, tips: true, music: 5, sfx: 7, mute: false };
const read = (): Prefs => {
  try {
    const x = JSON.parse(flag('prefs') ?? '{}') as Partial<Prefs>, o = { ...DEF } as Record<string, unknown>;
    for (const k in DEF) if (typeof x[k as keyof Prefs] === typeof DEF[k as keyof Prefs]) o[k] = x[k as keyof Prefs];
    const p = o as unknown as Prefs; if (!SPEEDS.includes(p.speed)) p.speed = 1; if (p.clock !== 'corrido') p.clock = 'turno'; if (!['auto', 'alta', 'leve'].includes(p.gfx)) p.gfx = 'auto'; if (!['facil', 'normal', 'dificil'].includes(p.diff)) p.diff = 'normal';
    p.music = Math.min(10, Math.max(0, p.music)); p.sfx = Math.min(10, Math.max(0, p.sfx)); return p;
  } catch { return { ...DEF }; }
};
export const prefs: Prefs = read(); quality.set(prefs.gfx);
export const savePrefs = () => { flag('prefs', JSON.stringify(prefs)); };
