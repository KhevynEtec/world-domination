// Encaixa as divisões 1:10 mi no contorno 1:50 mi usado no mapa: recorta o que sobra e dá cada fresta à província mais próxima.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Delaunay } from 'd3-delaunay';
import { FINE, FINE_NAMES } from './curated.mjs';

const read = (f) => JSON.parse(fs.readFileSync(f)), polys = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.geometries.flatMap(polys)), D = 'raw/tmp/';
const fc = (features) => JSON.stringify({ type: 'FeatureCollection', features }), feat = (id, ps) => ({ type: 'Feature', properties: { id }, geometry: { type: 'MultiPolygon', coordinates: ps } });
const ms = (...a) => execFileSync('node_modules/.bin/mapshaper', a, { stdio: ['ignore', 'ignore', 'pipe'] }), load = (f) => { const j = read(D + f); return j.features ?? (j.geometries ?? []).map((geometry) => ({ properties: {}, geometry })); };
export function fineProvinces() {
  fs.mkdirSync(D, { recursive: true }); const src = read('raw/adm1/uso.geojson').features, world = read('raw/ne_50m_admin_0_countries.geojson').features, out = [];
  for (const c in FINE) {
    const full = polys(world.find((f) => f.properties.ADM0_A3 === c).geometry).filter((q) => c !== 'FRA' || !(q[0][0][0] < -50 && q[0][0][0] > -56 && q[0][0][1] > 0 && q[0][0][1] < 7)), at = {};
    const parts = src.filter((f) => f.properties.adm0_a3 === c && FINE[c](f.properties)).map((f) => { const id = FINE[c](f.properties); at[id] ??= f.properties.name_pt; if (id === f.properties.iso_3166_2) at[id] = f.properties.name_pt; return feat(id, polys(f.geometry)); });
    fs.writeFileSync(D + 'pais.json', fc([feat(c, full)])); fs.writeFileSync(D + 'partes.json', fc(parts));
    ms(D + 'partes.json', '-dissolve2', 'id', '-simplify', 'interval=1200', 'keep-shapes', '-clean', '-clip', D + 'pais.json', '-o', 'format=geojson', 'geojson-type=FeatureCollection', D + 'a.json');
    ms(D + 'pais.json', '-erase', D + 'a.json', '-o', 'format=geojson', 'geojson-type=FeatureCollection', D + 'fresta.json');
    const pts = [], own = [];
    for (const f of load('a.json')) for (const q of polys(f.geometry)) for (const r of q) for (let i = 1; i < r.length; i++) { const [a, b] = [r[i - 1], r[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)); for (let k = 0; k < n; k++) { pts.push([a[0] + ((b[0] - a[0]) * k) / n + (pts.length % 7) * 1e-7, a[1] + ((b[1] - a[1]) * k) / n]); own.push(f.properties.id); } }
    const xs = full.flatMap((q) => q[0]), box = [Math.min(...xs.map((p) => p[0])) - 1, Math.min(...xs.map((p) => p[1])) - 1, Math.max(...xs.map((p) => p[0])) + 1, Math.max(...xs.map((p) => p[1])) + 1], v = Delaunay.from(pts).voronoi(box);
    fs.writeFileSync(D + 'celas.json', fc(own.flatMap((id, i) => { const p = v.cellPolygon(i); return p ? [feat(id, [[p]])] : []; })));
    ms(D + 'celas.json', '-dissolve2', 'id', '-clip', D + 'fresta.json', '-filter', '!!this.geometry || true', '-o', 'format=geojson', 'geojson-type=FeatureCollection', D + 'b.json');
    ms('-i', D + 'a.json', D + 'b.json', 'combine-files', '-merge-layers', 'force', '-dissolve2', 'id', '-clean', 'gap-fill-area=5km2', '-o', 'format=geojson', 'geojson-type=FeatureCollection', 'gj2008', D + 'c.json');
    const got = load('c.json').filter((f) => f.geometry); const miss = Object.keys(at).filter((k) => !got.some((f) => f.properties.id === k)); if (miss.length) console.log(c, 'sem forma no mapa:', miss.join());
    for (const f of got) { const id = f.properties.id, ps = polys(f.geometry), big = ps.reduce((a, b) => (span(b) > span(a) ? b : a)); out.push({ id, of: c, name: FINE_NAMES[id] ?? at[id], ps, at: mid(big) }); }
  }
  return out;
}
const area = (r) => { let s = 0; for (let i = 1; i < r.length; i++) s += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(s / 2); }, span = (q) => area(q[0]);
/** Ponto do rótulo: o mais afastado da borda numa grade grossa. */
function mid(q) {
  const r = q[0], xs = r.map((p) => p[0]), ys = r.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; let best = [r[0][0], r[0][1]], bd = -1;
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const x = x0 + ((x1 - x0) * i) / 16, y = y0 + ((y1 - y0) * j) / 16; let on = false, d = 1e9; for (let k = 1; k < r.length; k++) { const [a, b] = [r[k - 1], r[k]]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) on = !on; d = Math.min(d, Math.hypot(a[0] - x, a[1] - y)); } if (on && d > bd) { bd = d; best = [x, y]; } }
  return best.map((v) => +v.toFixed(3));
}
