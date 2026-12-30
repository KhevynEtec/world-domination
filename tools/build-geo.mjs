// Geografia: Natural Earth 50m -> TopoJSON projetado (2 níveis) + territórios + grafo de adjacência.
// Saídas: public/data/{world,detail}.json e src/data/{territories,edges}.json
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { topology } from 'topojson-server';
import { neighbors } from 'topojson-client';
import { geoArea, geoContains, geoInterpolate } from 'd3-geo';

const read = (f) => JSON.parse(fs.readFileSync(f));
const src = read('raw/ne_50m_admin_0_countries.geojson');
const DROP = new Set(['ATA', 'ATC', 'HMD', 'IOA']); // Antártida decorativa; ilhotas desabitadas
const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);

// ---------- posse inicial ----------
const isState = (p) =>
  p.TYPE === 'Sovereign country' || p.TYPE === 'Sovereignty' ||
  (p.TYPE === 'Country' && p.ADM0_A3 !== 'ALD' && p.NAME_LONG === p.SOVEREIGNT) ||
  ['USA', 'KOS', 'ISR', 'PSX'].includes(p.ADM0_A3);
const states = src.features.filter((f) => isState(f.properties));
const stateIds = new Set(states.map((f) => f.properties.ADM0_A3));
const bySov = Object.fromEntries(states.map((f) => [f.properties.SOVEREIGNT, f.properties.ADM0_A3]));

// Meridiano de corte no Estreito de Bering: Rússia e Fiji ficam inteiros.
export const LON0 = -168.3;
const feats = [];
for (const f of src.features) {
  const id = f.properties.ADM0_A3;
  if (DROP.has(id)) continue;
  let ps = polys(f.geometry);
  if (id === 'FRA') {
    // O Natural Earth embute a Guiana Francesa na França.
    const isGuf = (p) => p[0][0][0] < -50 && p[0][0][0] > -56 && p[0][0][1] > 0 && p[0][0][1] < 7;
    feats.push({ id: 'GUF', p: { ...f.properties, NAME_PT: 'Guiana Francesa', LABEL_X: -53, LABEL_Y: 4, POP_EST: 0 }, ps: ps.filter(isGuf), owner: 'FRA' });
    ps = ps.filter((p) => !isGuf(p));
  }
  const owner = stateIds.has(id) ? id : ['SAH', 'KAS'].includes(id) ? null : bySov[f.properties.SOVEREIGNT] ?? null;
  feats.push({ id, p: f.properties, ps, owner });
}

// ---------- projeção Miller em pixels de mundo (largura 4096) ----------
const W = 4096;
const merc = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * (lat * Math.PI) / 180));
const TOP = merc(84), K = W / (2 * Math.PI);
export const H = Math.round((TOP - merc(-58)) * K);
const project = ([lon, lat]) => [((lon - LON0) * Math.PI / 180) * K, (TOP - merc(Math.max(-58, Math.min(84, lat)))) * K];
const fixLon = (p) => {
  const mean = p[0].reduce((s, c) => s + c[0], 0) / p[0].length;
  return mean < LON0 ? p.map((r) => r.map(([x, y]) => [x + 360, y])) : p;
};
const projected = {
  type: 'FeatureCollection',
  features: feats.map((f) => ({
    type: 'Feature', id: f.id, properties: { id: f.id },
    geometry: { type: 'MultiPolygon', coordinates: f.ps.map((p) => fixLon(p).map((r) => r.map(project))) },
  })),
};
fs.mkdirSync('raw/tmp', { recursive: true });
fs.writeFileSync('raw/tmp/p.json', JSON.stringify(projected));
for (const [name, pct, q] of [['world', '22%', 40000], ['detail', '65%', 100000]]) {
  execFileSync('node_modules/.bin/mapshaper', ['raw/tmp/p.json', 'name=t', '-dissolve', 'id', '-simplify', pct, 'weighted', 'planar', 'keep-shapes',
    '-o', 'id-field=id', 'format=topojson', `quantization=${q}`, `public/data/${name}.json`], { stdio: ['ignore', 'ignore', 'inherit'] });
}
for (const name of ['world', 'detail']) {
  const t = read(`public/data/${name}.json`);
  const key = Object.keys(t.objects)[0];
  t.objects = { t: t.objects[key] };
  const g = t.objects.t.geometries;
  const bad = feats.filter((f) => !g.some((x) => x.id === f.id && x.type));
  if (g.length !== feats.length || bad.length) throw new Error(`${name}: ${g.length}/${feats.length}, nulas: ${bad.map((b) => b.id)}`);
  fs.writeFileSync(`public/data/${name}.json`, JSON.stringify(t));
}

// ---------- adjacência ----------
const geo = feats.map((f) => ({ type: 'Feature', id: f.id, properties: {}, geometry: { type: 'MultiPolygon', coordinates: f.ps } }));
const T = topology({ c: { type: 'FeatureCollection', features: geo } });
const G = T.objects.c.geometries;
const nb = neighbors(G);
const edges = [], landKey = new Set();
nb.forEach((v, i) => v.forEach((j) => { if (i < j) { landKey.add(i + '-' + j); edges.push([geo[i].id, geo[j].id, 'land', 0]); } }));
const use = Array(T.arcs.length).fill(0);
const walk = (a, fn) => (Array.isArray(a) ? a.forEach((x) => walk(x, fn)) : fn(a < 0 ? ~a : a));
G.forEach((g) => walk(g.arcs, (i) => use[i]++));
const rad = Math.PI / 180;
const coast = G.map((g) => {
  const pts = [];
  walk(g.arcs, (i) => { if (use[i] === 1) pts.push(...T.arcs[i]); });
  const st = Math.max(1, Math.floor(pts.length / 500));
  return pts.filter((_, i) => i % st === 0).map(([x, y]) => [Math.cos(y * rad) * Math.cos(x * rad), Math.cos(y * rad) * Math.sin(x * rad), Math.sin(y * rad), x, y]);
});
const LAKE = new Set(['AZE', 'KAZ', 'TKM']); // Cáspio não é mar aberto
const all = [];
for (let i = 0; i < geo.length; i++) for (let j = i + 1; j < geo.length; j++) {
  if (!coast[i].length || !coast[j].length || landKey.has(i + '-' + j)) continue;
  if (LAKE.has(geo[i].id) || LAKE.has(geo[j].id)) continue;
  let m = -2, b;
  for (const p of coast[i]) for (const q of coast[j]) { const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; if (d > m) { m = d; b = [p, q]; } }
  all.push({ i, j, km: Math.acos(Math.min(1, m)) * 6371, a: b[0].slice(3), b: b[1].slice(3) });
}
const clear = (e) => { const I = geoInterpolate(e.a, e.b); return ![0.2, 0.35, 0.5, 0.65, 0.8].some((t) => geo.some((f, k) => k !== e.i && k !== e.j && geoContains(f, I(t)))); };
const par = geo.map((_, i) => i);
const find = (x) => (par[x] === x ? x : (par[x] = find(par[x])));
nb.forEach((v, i) => v.forEach((j) => (par[find(i)] = find(j))));
all.sort((a, b) => a.km - b.km);
for (const e of all) if (e.km <= 400 && clear(e)) { e.ok = 1; edges.push([geo[e.i].id, geo[e.j].id, 'sea', Math.round(e.km)]); par[find(e.i)] = find(e.j); }
let bridges = 0;
for (const e of all) if (find(e.i) !== find(e.j)) { par[find(e.i)] = find(e.j); edges.push([geo[e.i].id, geo[e.j].id, 'bridge', Math.round(e.km)]); bridges++; }

// ---------- capitais ----------
const places = read('raw/ne_10m_populated_places.geojson').features;
const rank = { 'Admin-0 capital': 0, 'Admin-0 capital alt': 1, 'Admin-0 region capital': 2 };
const cap = {};
for (const f of places) { const r = rank[f.properties.FEATURECLA]; if (r === undefined) continue; const k = f.properties.ADM0_A3; if (!cap[k] || r < cap[k].r) cap[k] = { r, name: f.properties.NAME_PT || f.properties.NAME, pos: f.geometry.coordinates }; }
const wrap = ([x, y]) => project([x < LON0 ? x + 360 : x, y]).map((v) => +v.toFixed(1));

const territories = feats.map((f, i) => ({
  id: f.id, owner: f.owner, name: f.p.NAME_PT,
  label: wrap([f.p.LABEL_X, f.p.LABEL_Y]),
  cap: cap[f.id] ? wrap(cap[f.id].pos) : null, capName: cap[f.id]?.name ?? null,
  km2: Math.round(geoArea(geo[i]) > 6 ? 0 : geoArea(geo[i]) * 6371.0088 ** 2),
  coastal: coast[i].length > 0 && !(LAKE.has(f.id)),
  ne: { pop: f.p.POP_EST, popY: +f.p.POP_YEAR, gdp: f.p.GDP_MD, gdpY: +f.p.GDP_YEAR, iso2: f.p.ISO_A2_EH, iso3: f.p.ISO_A3_EH, cont: f.p.CONTINENT, sub: f.p.SUBREGION, inc: +f.p.INCOME_GRP[0] },
}));
fs.writeFileSync('raw/tmp/territories.json', JSON.stringify(territories));
fs.writeFileSync('src/data/edges.json', JSON.stringify(edges));
fs.writeFileSync('src/data/projection.json', JSON.stringify({ width: W, height: H, lon0: LON0, top: 84, bottom: -58 }));
console.log('territórios', feats.length, 'estados', states.length, 'terra', landKey.size, 'mar', edges.length - landKey.size - bridges, 'pontes', bridges, 'H', H);
console.log('sem dono', feats.filter((f) => !f.owner).map((f) => f.id).join(), '| km2 zero', territories.filter((t) => !t.km2).map((t) => t.id).join(), '| BRA', territories.find((t) => t.id === 'BRA').km2);
console.log('estados sem capital', territories.filter((t) => t.owner === t.id && !t.capName).map((t) => t.id).join());
