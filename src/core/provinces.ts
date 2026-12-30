// Províncias dos países grandes: ficha real (nome, capital, área). A ocupação na guerra usa a vizinhança (src/military/occupation.ts).
import data from '../data/provinces.json';
import type { Dep } from './deposits';
import { HOST } from './hosts';
import type { CountryId, GameState } from './types';
export interface Province { id: string; of: string; name: string; cap: string; km2: number; eco: number; at: [number, number]; nb: string[]; out: string[]; sea?: 1; seat?: 1 } // nb: províncias vizinhas; out: territórios estrangeiros na divisa; seat: abriga a capital do país; eco: peso na economia do país, em milésimos (estimativa pela população das cidades)
export const PROVINCES = data as unknown as Province[];
export const PROV: Record<string, Province> = Object.fromEntries(PROVINCES.map((p) => [p.id, p]));
/** Províncias por território, em ordem alfabética. */
export const PROVS_OF: Record<string, Province[]> = {};
for (const p of PROVINCES) (PROVS_OF[p.of] ??= []).push(p);

// ---------- províncias cedidas ----------
// Só existe registro em s.t[id] enquanto o dono da província difere do dono do território de origem.
type Terr = Pick<GameState, 't'>;
export const provOwner = (s: Terr, id: string): CountryId | null => (s.t[id] ?? s.t[PROV[id].of]).owner;
export const cededOf = (s: Terr, home: string): Province[] => (PROVS_OF[home] ?? []).filter((p) => s.t[p.id]);
/** Parte da economia atual do território de origem que está na província (0..1). */
export const provShare = (s: Terr, id: string) => PROV[id].eco / PROVS_OF[PROV[id].of].reduce((a, p) => a + (s.t[p.id] ? 0 : p.eco), 0);
function merge(s: Terr, id: string) { // volta a ser parte do território de origem
  const st = s.t[id], h = s.t[PROV[id].of]; h.integ = Math.min(100, (h.integ * h.gdp + st.integ * st.gdp) / (h.gdp + st.gdp)); h.gdp += st.gdp; delete s.t[id];
}
/** Passa a província a outro dono. A que volta ao país de origem se reintegra na hora. */
export function moveProvince(s: Terr, id: string, to: CountryId, loss = 0.85) {
  const st = s.t[id], h = s.t[PROV[id].of]; if (provOwner(s, id) === to) return;
  if (st) { st.owner = to; st.integ = 0; delete st.peace; if (h.owner === to) { if (to === PROV[id].of) st.integ = 100; merge(s, id); } return; }
  const gdp = h.gdp * provShare(s, id); h.gdp -= gdp; s.t[id] = { owner: to, gdp: gdp * loss, integ: 0 };
  const ex: NonNullable<GameState['t'][string]['ex']> = {}; for (const d in h.ex) if (HOST[PROV[id].of]?.[d as Dep]?.includes(id)) ex[d as Dep] = h.ex[d as Dep]; if (Object.keys(ex).length) s.t[id].ex = ex; // as minas abertas vão junto
}
/** Une de novo o que ficou com o mesmo dono, depois de anexações e independências. */
export function tidyProvinces(s: Terr) { for (const id in s.t) if (PROV[id] && s.t[id].owner === s.t[PROV[id].of].owner) { if (s.t[id].owner === PROV[id].of) s.t[id].integ = 100; merge(s, id); } }

// ---------- cerco ----------
/** Bolsões: grupos de províncias livres sem caminho por terra até a capital (ou até o maior grupo, se ela caiu). */
export function pockets(free: string[]): string[][] {
  const left = new Set(free), out: string[][] = [];
  for (const id of free) if (left.delete(id)) { const q = [id]; for (let i = 0; i < q.length; i++) for (const n of PROV[q[i]].nb) if (left.delete(n)) q.push(n); out.push(q); }
  const main = out.find((c) => c.some((x) => PROV[x].seat)) ?? out.reduce<string[]>((a, b) => (b.length > a.length ? b : a), []);
  return out.filter((c) => c !== main);
}
