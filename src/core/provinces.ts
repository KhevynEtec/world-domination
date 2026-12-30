// Províncias dos países grandes: ficha real (nome, capital, área). A ocupação na guerra usa a vizinhança (src/military/occupation.ts).
import data from '../data/provinces.json';
export interface Province { id: string; of: string; name: string; cap: string; km2: number; at: [number, number]; nb: string[]; out: string[]; sea?: 1; seat?: 1 } // nb: províncias vizinhas; out: territórios estrangeiros na divisa; seat: abriga a capital do país
export const PROVINCES = data as unknown as Province[];
export const PROV: Record<string, Province> = Object.fromEntries(PROVINCES.map((p) => [p.id, p]));
/** Províncias por território, em ordem alfabética. */
export const PROVS_OF: Record<string, Province[]> = {};
for (const p of PROVINCES) (PROVS_OF[p.of] ??= []).push(p);
