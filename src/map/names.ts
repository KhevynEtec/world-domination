// Nome do país esticado sobre tudo o que ele tem, como nos mapas de grande estratégia: eixo principal da mancha, com uma curva suave.
import { type Geo, hitProvince, inside } from './geometry';
import type { MapModel } from './model';
type Pt = [number, number];
export interface Arc { x: number; y: number; cos: number; sin: number; a: number; b: number; len: number; tall: number } // curva v = a·u² + b, em volta de (x,y)
const grid = new Map<string, Pt[]>(), provAt = new Map<string, (string | null)[]>();
/** Amostra de pontos dentro da maior parte de cada território. A geometria não muda, então é feita uma vez só. */
function sample(geo: Geo, id: string): Pt[] {
  let g = grid.get(id); if (g) return g; g = []; const b = geo.main[id], w = b[2] - b[0], h = b[3] - b[1], st = Math.max(0.6, Math.sqrt((w * h) / 130)), p = geo.lod[0].paths[id];
  for (let y = b[1] + st / 2; y < b[3]; y += st) for (let x = b[0] + st / 2; x < b[2]; x += st) if (inside(p, x, y)) g.push([x, y]);
  if (g.length < 4) g = []; grid.set(id, g); return g;
}
const cell = (geo: Geo, id: string) => { const b = geo.main[id]; return Math.max(0.36, ((b[2] - b[0]) * (b[3] - b[1])) / 130); };
export function arcs(geo: Geo, m: MapModel): Record<string, Arc> {
  const by: Record<string, { p: Pt; w: number }[][]> = {}, cut = new Set(geo.prov ? Object.keys(m.ceded).map((q) => m.prov[q].of) : []);
  for (const id of geo.ids) {
    const o = m.owner[id], pts = o ? sample(geo, id) : []; if (!o || !pts.length) continue; const w = cell(geo, id), parts: Record<string, { p: Pt; w: number }[]> = {};
    if (cut.has(id)) { let at = provAt.get(id); if (!at) provAt.set(id, (at = pts.map((p) => hitProvince(geo, id, p[0], p[1])))); pts.forEach((p, i) => (parts[m.ceded[at![i]!] ?? o] ??= []).push({ p, w })); } else parts[o] = pts.map((p) => ({ p, w }));
    for (const k in parts) (by[k] ??= []).push(parts[k]);
  }
  const out: Record<string, Arc> = {}, box = (l: { p: Pt }[]) => l.reduce((b, { p }) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  for (const o in by) {
    const sum = (l: { w: number }[]) => l.reduce((a, q) => a + q.w, 0), L = by[o].sort((a, b) => sum(b) - sum(a)), take = [L[0]], left = L.slice(1).map((l) => ({ l, b: box(l) })); let B = box(L[0]);
    for (let grew = true; grew; ) { grew = false; for (let i = 0; i < left.length; i++) { const b = left[i].b, gap = Math.max(b[0] - B[2], B[0] - b[2], b[1] - B[3], B[1] - b[3]); if (gap < 14) { take.push(left[i].l); B = [Math.min(B[0], b[0]), Math.min(B[1], b[1]), Math.max(B[2], b[2]), Math.max(B[3], b[3])]; left.splice(i--, 1); grew = true; } } } // terras longe do bloco principal não puxam o nome
    const pts = take.flat(), W = sum(pts); let x = 0, y = 0; for (const { p, w } of pts) { x += p[0] * w; y += p[1] * w; } x /= W; y /= W;
    let xx = 0, yy = 0, xy = 0; for (const { p, w } of pts) { const dx = p[0] - x, dy = p[1] - y; xx += dx * dx * w; yy += dy * dy * w; xy += dx * dy * w; }
    let t = 0.5 * Math.atan2(2 * xy, xx - yy); const lam = Math.sqrt((xx - yy) ** 2 + 4 * xy * xy) / (xx + yy || 1); t = Math.max(-1.45, Math.min(1.45, t)) * (lam > 0.8 ? 1 : Math.min(1, lam * 1.5)); // manchas redondas ficam na horizontal
    const cos = Math.cos(t), sin = Math.sin(t), uv = pts.map(({ p, w }) => { const dx = p[0] - x, dy = p[1] - y; return { u: dx * cos + dy * sin, v: dy * cos - dx * sin, w }; }), su = [...uv].sort((a, b) => a.u - b.u), u0 = su[Math.floor(su.length * 0.03)].u, u1 = su[Math.min(su.length - 1, Math.floor(su.length * 0.97))].u, mid = (u0 + u1) / 2, half = (u1 - u0) / 2 || 1;
    let s0 = 0, s2 = 0, s4 = 0, v0 = 0, v2 = 0; for (const q of uv) { const k = q.u - mid, k2 = k * k; s0 += q.w; s2 += k2 * q.w; s4 += k2 * k2 * q.w; v0 += q.v * q.w; v2 += q.v * k2 * q.w; }
    const det = s0 * s4 - s2 * s2; let a = det > 1e-6 ? (s0 * v2 - s2 * v0) / det : 0; const lim = 0.22 / half; a = Math.max(-lim, Math.min(lim, a)); const b = (v0 - a * s2) / s0; let r = 0; for (const q of uv) r += Math.abs(q.v - a * (q.u - mid) ** 2 - b) * q.w;
    // as pontas do nome precisam cair em terra própria; senão, encolhe em volta do meio
    let h = half * 0.92; const own = (u: number) => { const v = a * u * u + b, near = uv.reduce((m, q) => { const d = Math.hypot(q.u - mid - u, q.v - v) / Math.sqrt(q.w); return d < m ? d : m; }, 1e9); return near < 1.1; }; for (let i = 0; i < 9 && h > half * 0.4 && !(own(-h) && own(h) && own(-h * 0.6) && own(h * 0.6)); i++) h *= 0.9;
    out[o] = { x: x + mid * cos, y: y + mid * sin, cos, sin, a, b, len: h * 2, tall: (r / s0) * 4 };
  }
  return out;
}
