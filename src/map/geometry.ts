// Geometria em pixels de mundo (4096 x 2052). Nada aqui conhece regras do jogo.
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import P from '../data/projection.json';
export const WORLD = { w: P.width, h: P.height };
/** De quanto em quanto o mapa se repete. Na vertical, uma faixa de oceano separa o Ártico do Cabo Horn. */
export const TILE = { w: WORLD.w, h: WORLD.h + 300 };
/** Ponto equivalente a `p` mais perto de `ref`, dando a volta no mundo se for mais curto. */
export const nearby = (p: readonly number[], ref: readonly number[]): Pt => [p[0] + TILE.w * Math.round((ref[0] - p[0]) / TILE.w), p[1]];
/** Cópias do mundo que tocam a janela [x0, y0, x1, y1], com `more` de sobra para os lados. */
export function copies(x0: number, y0: number, x1: number, y1: number, more = 0): Pt[] {
  const o: Pt[] = []; for (let j = Math.floor(y0 / TILE.h); j * TILE.h < y1; j++) for (let i = Math.floor((x0 - more) / TILE.w); i * TILE.w < x1 + more; i++) o.push([i * TILE.w, j * TILE.h]); return o;
}
type Obj = GeometryCollection;
type Pt = [number, number];
export interface Lod { topo: Topology; obj: Obj; paths: Record<string, Path2D> }
export interface Geo { ids: string[]; lod: Lod[]; bbox: Record<string, [number, number, number, number]>; main: Record<string, [number, number, number, number]>; outline: Record<string, Pt[]>; prov?: ProvGeo }
export interface ProvGeo { lod: Lod; geo: Geo; of: Record<string, string[]>; inner: Record<string, Path2D> } // inner: divisas internas de cada território

function build(topo: Topology, geo?: Geo): Lod {
  const obj = (topo.objects as Record<string, Obj>).t, paths: Record<string, Path2D> = {};
  for (const g of obj.geometries) {
    const f = feature(topo, g as never) as unknown as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const p = new Path2D(), id = String(g.id);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, best = -1; const pts: Pt[] = [];
    for (const poly of polys) {
      let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9;
      for (const r of poly) { r.forEach((c, i) => { if (i) p.lineTo(c[0], c[1]); else p.moveTo(c[0], c[1]); a0 = Math.min(a0, c[0]); b0 = Math.min(b0, c[1]); a1 = Math.max(a1, c[0]); b1 = Math.max(b1, c[1]); pts.push(c as Pt); }); p.closePath(); }
      x0 = Math.min(x0, a0); y0 = Math.min(y0, b0); x1 = Math.max(x1, a1); y1 = Math.max(y1, b1);
      const area = (a1 - a0) * (b1 - b0); if (area > best) { best = area; if (geo) geo.main[id] = [a0, b0, a1, b1]; }
    }
    paths[id] = p;
    if (geo) { geo.ids.push(id); geo.bbox[id] = [x0, y0, x1, y1]; const st = Math.max(1, Math.floor(pts.length / 160)); geo.outline[id] = pts.filter((_, i) => i % st === 0); }
  }
  return { topo, obj, paths };
}
const json = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(`Falha ao carregar ${u}`); return r.json(); };
export async function loadGeo(base: string): Promise<Geo> {
  const geo: Geo = { ids: [], lod: [], bbox: {}, main: {}, outline: {} };
  geo.lod.push(build(await json(base + 'data/world.json'), geo));
  return geo;
}
export async function loadDetail(geo: Geo, base: string) { geo.lod[1] = build(await json(base + 'data/detail.json')); }
/** Divisas dos países grandes. `parent` diz a que território cada província pertence. */
export async function loadProvinces(geo: Geo, base: string, parent: Record<string, string>) {
  const g: Geo = { ids: [], lod: [], bbox: {}, main: {}, outline: {} }, lod = build(await json(base + 'data/provinces.json'), g), of: Record<string, string[]> = {}, inner: Record<string, Path2D> = {};
  for (const id of g.ids) (of[parent[id]] ??= []).push(id);
  for (const t in of) inner[t] = toPath(lines(lod, (a, b, c) => !c && parent[a] === t && parent[b] === t));
  geo.prov = { lod, geo: g, of, inner };
}
/** Província do território t sob o ponto; perto da borda, a mais próxima. */
export function hitProvince(geo: Geo, t: string, x: number, y: number): string | null {
  const P = geo.prov, ids = P?.of[t]; if (!P || !ids) return null;
  const inn = ids.find((id) => { const b = P.geo.bbox[id]; return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inside(P.lod.paths[id], x, y); }); if (inn) return inn;
  let best: string | null = null, bd = 1e9; for (const id of ids) for (const p of P.geo.outline[id]) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = id; } }
  return best;
}

export type Line = Pt[];
/** Linhas entre territórios que satisfazem o filtro. No litoral, a === b. */
export function lines(l: Lod, filter: (a: string, b: string, coast: boolean) => boolean): Line[] {
  return uncut(mesh(l.topo, l.obj as never, (a, b) => filter(String((a as { id: string }).id), String((b as { id: string }).id), a === b)).coordinates as Line[]);
}
const CUT = ((180 - P.lon0) / 360) * P.width, onCut = (c: Pt) => Math.abs(c[0] - CUT) < 0.3;
/** Os dados de origem partem a Rússia e Fiji no meridiano 180. Esse corte não é litoral: some do traço. */
function uncut(ls: Line[]): Line[] {
  const out: Line[] = []; for (const l of ls) { let run: Line = []; if (!l.some((c, i) => i && onCut(c) && onCut(l[i - 1]))) { out.push(l); continue; } l.forEach((c, i) => { if (i && onCut(c) && onCut(l[i - 1])) { if (run.length > 1) out.push(run); run = []; } run.push(c); }); if (run.length > 1) out.push(run); } return out;
}
export const toPath = (ls: Line[]) => { const p = new Path2D(); for (const l of ls) l.forEach((c, i) => (i ? p.lineTo(c[0], c[1]) : p.moveTo(c[0], c[1]))); return p; };

const probe = document.createElement('canvas').getContext('2d')!;
export const inside = (p: Path2D, x: number, y: number) => probe.isPointInPath(p, x, y);
/** Toque em qualquer cópia do mundo: devolve também o ponto já no mapa original. */
export function hitAround(geo: Geo, x: number, y: number, radius: number): { ids: string[]; x: number; y: number } {
  const mod = (v: number, m: number) => v - m * Math.floor(v / m), X = mod(x, TILE.w), Y = mod(y, TILE.h);
  for (const dx of [0, TILE.w, -TILE.w]) { if ((dx > 0 && X > radius) || (dx < 0 && X < TILE.w - radius)) continue; const ids = hit(geo, X + dx, Y, radius); if (ids.length) return { ids, x: X + dx, y: Y }; }
  return { ids: [], x: X, y: Y };
}
/** Território sob o ponto; se nenhum, os mais próximos dentro do raio (para países pequenos). */
export function hit(geo: Geo, x: number, y: number, radius: number): string[] {
  const l = geo.lod[1] ?? geo.lod[0], exact: string[] = [], near: [string, number][] = [];
  for (const id of geo.ids) {
    const b = geo.bbox[id];
    if (x < b[0] - radius || x > b[2] + radius || y < b[1] - radius || y > b[3] + radius) continue;
    const inn = inside(l.paths[id], x, y);
    if (inn) exact.push(id);
    const small = Math.max(b[2] - b[0], b[3] - b[1]) < radius * 1.4 || Math.max(geo.main[id][2] - geo.main[id][0], geo.main[id][3] - geo.main[id][1]) < radius;
    if (small && !inn) { let d = 1e9; for (const p of geo.outline[id]) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); if (d < radius) near.push([id, d]); }
  }
  near.sort((a, b) => a[1] - b[1]);
  return [...exact, ...near.slice(0, 4).map((n) => n[0])];
}
