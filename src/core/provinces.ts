// Províncias dos países grandes: ficha real (nome, capital, área). Ainda não mudam as regras do jogo.
import data from '../data/provinces.json';
export interface Province { id: string; of: string; name: string; cap: string; km2: number; at: [number, number] }
export const PROVINCES = data as unknown as Province[];
export const PROV: Record<string, Province> = Object.fromEntries(PROVINCES.map((p) => [p.id, p]));
/** Províncias por território, em ordem alfabética. */
export const PROVS_OF: Record<string, Province[]> = {};
for (const p of PROVINCES) (PROVS_OF[p.of] ??= []).push(p);
