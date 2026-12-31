// Ponte simulação -> mapa. Resolve cores por modo; o mapa não conhece regras.
import { type Game, alliesOf, enemiesOf, rel, sideOf } from '../core/game';
import { IDS, T, TERRITORIES, C, alias, name } from '../core/world';
import { mapAt } from '../core/dominion';
import { forecast } from '../military/war';
import { ultsOf } from '../military/ultimatum';
import { infl } from '../politics/politics';
import { motion, poll } from '../politics/council';
import { rebels } from '../politics/rebels';
import { DEP, DEPS } from '../core/deposits';
import { PROV, PROVS_OF } from '../core/provinces';
import { occupation } from '../military/occupation';
import { depsAt, rich, sites, wealth } from '../economy/resources';
import { DEP_ICON } from './icons';
import { prefs } from './prefs';
import { store } from './store';
import { COLORS, type MapModel, type Mode, type Rel } from '../map/model';

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const RED = [226, 74, 51], GREY = [120, 130, 142], TEAL = [31, 178, 168], AMB = [224, 162, 27];
const PALETTE = ['#C4593F', '#3E8E7E', '#C99A2E', '#5B7DB1', '#8C5A8C', '#6E9A44', '#B5703A', '#3F87A6', '#A8486B', '#7C8B3A', '#4F6FA8', '#B08A5B', '#5E9E8F', '#9A6BB0'];
const POLCOL: Record<string, string> = {};
export function politicalColors(g: Game) { // vizinhos nunca com a mesma cor
  if (Object.keys(POLCOL).length) return POLCOL;
  for (const id of g.d.rank) { const used = new Set([...g.d.adj[id].keys()].map((x) => POLCOL[x])); let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; for (let i = 0; i < PALETTE.length; i++) { const c = PALETTE[(h + i) % PALETTE.length]; if (!used.has(c) || i === PALETTE.length - 1) { POLCOL[id] = c; break; } } }
  return POLCOL;
}
const LABEL = Object.fromEntries(TERRITORIES.map((t) => [t.id, t.label])), CAP = Object.fromEntries(TERRITORIES.map((t) => [t.id, t.cap]));
export function buildModel(g: Game, mode: Mode, sel: string | null, playing: boolean, replay: number | null = null): MapModel {
  const shot = replay === null ? null : mapAt(g.s, replay), patron = (c: string) => (shot ? shot.patron[c] ?? null : g.s.c[c].patron), grown = new Set<string>();
  if (mode === 'dominio' || shot) { for (const t of TERRITORIES) { const o = shot ? shot.owner[t.id] : g.s.t[t.id].owner; if (o && o !== t.owner) grown.add(o); } for (const c of IDS) { const o = patron(c); if (o) grown.add(o); } for (const o of shot ? Object.values(shot.ceded) : Object.keys(g.s.t).filter((x) => PROV[x]).map((x) => g.s.t[x].owner!)) grown.add(o); }
  const p = g.s.player, r: Record<string, Rel> = {}, fill: MapModel['fill'] = {}, al = new Set(alliesOf(g, p)), en = enemiesOf(g, p), pal = politicalColors(g);
  const mot = mode === 'conselho' && playing && !shot ? motion(g) : undefined, V = mot && poll(g, mot).of;
  const eMax = g.d.e[g.d.rank[0]];
  for (const id of IDS) {
    const k: Rel = !playing ? 'neutral' : id === p ? 'self' : !shot && en.has(id) ? 'enemy' : patron(id) === p ? 'client' : !shot && (al.has(id) || g.s.c[p].patron === id) ? 'ally' : 'neutral'; r[id] = k;
    if (playing && (shot || mode === 'dominio')) { const o = patron(id); fill[id] = k === 'self' ? [COLORS.self, 0.66] : k === 'client' ? [COLORS.client, 0.48] : o ? [pal[o], 0.36] : grown.has(id) ? [pal[id], 0.5] : [COLORS.neutral, 0.04]; if (!shot && k !== 'self' && k !== 'client' && g.d.adj[p].has(id) && g.s.c[id].alive) { const v = Math.max(-1, Math.min(1, Math.log2(Math.max(0.1, forecast(g, p, id).ratio) / 1.2))); fill[id] = [mix(GREY, v < 0 ? RED : TEAL, Math.abs(v)), 0.42]; } }
    else if (V) { const x = V[id]; fill[id] = !x || !x.s ? [mix(GREY, GREY, 0), 0.3] : [mix(GREY, x.s > 0 ? TEAL : RED, 0.55 + 0.45 * Math.min(1, Math.abs(x.v) / 50)), 0.6]; }
    else if (mode === 'politico' || mode === 'conselho' || !playing) fill[id] = k === 'self' ? [COLORS.self, 0.62] : k === 'client' ? [COLORS.client, 0.44] : [pal[id], playing ? 0.52 : 0.4];
    else if (mode === 'estrategia') fill[id] = k === 'neutral' ? [COLORS.neutral, 0] : [COLORS[k], k === 'self' ? 0.46 : k === 'client' ? 0.32 : 0.42];
    else if (mode === 'relacoes') { const v = id === p ? 0 : rel(g, p, id); fill[id] = id === p ? [COLORS.self, 0.6] : [mix(GREY, v < 0 ? RED : TEAL, Math.min(1, Math.abs(v) / 70)), 0.28 + 0.36 * Math.min(1, Math.abs(v) / 70)]; }
    else if (mode === 'influencia') { const v = infl(g, p, id), o = g.s.c[id].patron; fill[id] = id === p ? [COLORS.self, 0.7] : v > 0 ? [mix(GREY, AMB, Math.min(1, v / 60)), 0.2 + (0.5 * Math.min(100, v)) / 100] : o ? [pal[o], 0.4] : [COLORS.neutral, 0.08]; }
    else if (mode === 'recursos') { const d = store.ui.dep, v = d ? g.d.own[id].reduce((a, t) => Math.max(a, rich(g, t, d)), 0) / 3 : Math.min(1, wealth(g, id) / 11); fill[id] = v ? [d ? DEP[d].color : mix([58, 74, 60], [214, 190, 90], v), 0.18 + 0.45 * v] : [COLORS.neutral, 0.04]; }
    else { const v = Math.min(1, Math.sqrt(g.d.e[id] / eMax)); fill[id] = [mix([38, 60, 82], [96, 226, 190], v), 0.35 + 0.35 * v]; }
  }
  const owner = Object.fromEntries(TERRITORIES.map((t) => [t.id, shot ? shot.owner[t.id] : g.s.t[t.id].owner]));
  const marks: MapModel['marks'] = {};
  const spots: MapModel['spots'] = {};
  if (mode === 'recursos') for (const c in PROVS_OF) for (const q of PROVS_OF[c]) { const l = depsAt(g, q.id).filter((d) => !store.ui.dep || d === store.ui.dep); if (l.length) spots[q.id] = l.map((d) => ({ p: DEP_ICON[d], c: DEP[d].color })); }
  if (mode === 'recursos') for (const c of g.d.alive) { const by: Record<string, { d: (typeof DEPS)[number]; r: number }[]> = {}; for (const x of sites(g, c)) if (!store.ui.dep || x.d === store.ui.dep) (by[x.t] ??= []).push({ d: x.d, r: x.rich * DEP[x.d].value + x.rich }); for (const t in by) marks[t] = by[t].sort((a, b) => b.r - a.r).slice(0, 3).map(({ d }) => ({ p: DEP_ICON[d], c: DEP[d].color })); }
  return {
    fast: !!shot || (store.live && prefs.speed >= 4), ceded: shot ? shot.ceded : Object.fromEntries(Object.keys(g.s.t).filter((t) => PROV[t]).map((t) => [t, g.s.t[t].owner!])), prov: PROV, provSel: store.ui.prov, spots, marks, owner, rel: r, fill, flag: Object.fromEntries(TERRITORIES.flatMap((t) => { const q = alias(t.id); return q ? [[t.id, q.id]] : []; })), name: Object.fromEntries(TERRITORIES.map((t) => [t.id, name(t.id)])), label: LABEL, cap: CAP, selected: sel, weight: Object.fromEntries(TERRITORIES.map((t) => [t.id, C[t.id] ? g.d.e[t.id] || t.km2 / 1e5 : T[t.id].km2 / 1e6])),
    tense: shot ? [] : ultsOf(g).map((u) => ({ a: u.a, b: u.b, sa: u.sa, sb: u.sb, mine: [u.a, u.b, ...u.sa, ...u.sb].includes(p) })),
    rebels: shot ? [] : rebels(g).map((x) => ({ at: PROV[x.t]?.at ?? CAP[x.t], v: x.v / 100, mine: x.c === p })),
    wars: shot ? [] : g.s.wars.map((w) => ({ id: w.id, a: w.att, d: w.def, land: g.d.adj[w.att].get(w.def) === 'land', bar: w.bar, fa: w.fa || 60, fd: w.fd || 60, active: g.s.month >= w.start, intensity: Math.min(1, 0.3 + Math.abs(w.delta) / 20), mine: !!sideOf(w, p), helpers: [...w.attAllies, ...w.defAllies], ring: !!w.ring, occ: occupation(g, w), with: { [w.att]: w.attAllies, [w.def]: w.defAllies } })),
  };
}
