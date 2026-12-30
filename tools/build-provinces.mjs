// Províncias: Natural Earth admin-1 50m (9 países grandes) e 10m (outros 19, encaixados por fit-provinces.mjs) -> public/data/provinces.json (formas) e src/data/provinces.json (ficha).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { topology } from 'topojson-server';
import { neighbors } from 'topojson-client';
import { geoArea, geoContains, geoBounds } from 'd3-geo';
import { fineProvinces } from './fit-provinces.mjs';
import { fixLon, project, wrap } from './projection.mjs';
import { PROV_NAMES, PROV_MERGE, PROV_CAPS } from './curated.mjs';

const read = (f) => JSON.parse(fs.readFileSync(f)), polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const by = {};
for (const f of read('raw/ne_50m_admin_1_states_provinces.geojson').features) {
  const p = f.properties, id = PROV_MERGE[p.iso_3166_2] ?? p.iso_3166_2, own = id === p.iso_3166_2;
  const e = (by[id] ??= { id, ps: [] }); e.ps.push(...polys(f.geometry));
  if (own) Object.assign(e, { of: p.adm0_a3, name: PROV_NAMES[id] ?? p.name_pt, at: [p.longitude, p.latitude] });
}
// Erro da fonte: a Carélia veio dentro de Murmansk. O contorno 1:10 mi de Murmansk separa as duas; restos ao norte de 66,9° ficam com Murmansk
{ const file = (f, ps) => fs.writeFileSync(f, JSON.stringify({ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: ps } })); fs.mkdirSync('raw/tmp', { recursive: true });
  const M = by['RU-MUR'], KR = by['RU-KR'], ms = (op, out) => { execFileSync('node_modules/.bin/mapshaper', ['raw/tmp/mur.json', op, 'raw/ne_10m_murmansk.geojson', '-explode', '-o', 'format=geojson', 'geojson-type=FeatureCollection', out], { stdio: ['ignore', 'ignore', 'inherit'] }); return read(out).features.flatMap((f) => polys(f.geometry)).map((p) => p.map((r) => [...r].reverse())); }; // d3 espera o sentido oposto
  file('raw/tmp/mur.json', M.ps); const lat = (p) => p[0].reduce((s, c) => s + c[1], 0) / p[0].length, rest = ms('-erase', 'raw/tmp/k.json');
  M.ps = [...ms('-clip', 'raw/tmp/m.json'), ...rest.filter((p) => lat(p) > 66.9)]; KR.ps = [...KR.ps, ...rest.filter((p) => lat(p) <= 66.9)]; }
for (const e of fineProvinces()) by[e.id] = e;
const list = Object.values(by).sort((a, b) => (a.of < b.of ? -1 : a.of > b.of ? 1 : a.name.localeCompare(b.name, 'pt')));
const same = list.filter((a) => list.some((b) => a !== b && a.of === b.of && a.name === b.name)); if (same.length) throw new Error('nomes repetidos: ' + same.map((x) => x.id));

// capital: 'Admin-1 capital' do Natural Earth dentro da província; sem ela, a maior cidade
const places = read('raw/ne_10m_populated_places.geojson').features.filter((c) => list.some((p) => p.of === c.properties.ADM0_A3));
for (const p of list) {
  p.geo = { type: 'MultiPolygon', coordinates: p.ps }; const [[x0, y0], [x1, y1]] = geoBounds(p.geo);
  const inn = places.filter((c) => { const [x, y] = c.geometry.coordinates; return c.properties.ADM0_A3 === p.of && y >= y0 && y <= y1 && (x0 > x1 || (x >= x0 && x <= x1)) && geoContains(p.geo, [x, y]); }).sort((a, b) => b.properties.POP_MAX - a.properties.POP_MAX);
  const cap = inn.find((c) => /^Admin-[01] (region )?capital/.test(c.properties.FEATURECLA)) ?? inn[0]; p.cap = PROV_CAPS[p.id] ?? cap?.properties.NAME_PT ?? cap?.properties.NAME ?? null; p.capOk = !!cap && cap !== inn[0] || /capital/.test(cap?.properties.FEATURECLA ?? '');
  p.urb = inn.reduce((s, c) => s + Math.max(0, c.properties.POP_MAX), 0);
  p.km2 = Math.round(geoArea(p.geo) * 6371.0088 ** 2);
}
// peso econômico (estimativa): 90% pela população das cidades do Natural Earth, 10% pela área; em milésimos, soma 1000 por país
for (const of of new Set(list.map((p) => p.of))) { const l = list.filter((p) => p.of === of), U = l.reduce((s, p) => s + p.urb, 0), K = l.reduce((s, p) => s + p.km2, 0); for (const p of l) p.eco = Math.max(0.5, +((900 * p.urb) / U + (100 * p.km2) / K).toFixed(1)); }
// a soma das províncias tem de bater com a área do país no mapa
const land = Object.fromEntries(read('src/data/territories.json').map((t) => [t.id, t.km2]));
for (const of of new Set(list.map((p) => p.of))) { const k = list.filter((p) => p.of === of).reduce((s, p) => s + p.km2, 0) / land[of]; if (Math.abs(k - 1) > 0.02) throw new Error(`área de ${of}: ${(k * 100).toFixed(1)}%`); }
fs.writeFileSync('raw/tmp/prov.json', JSON.stringify({ type: 'FeatureCollection', features: list.map((p) => ({ type: 'Feature', id: p.id, properties: { id: p.id }, geometry: { type: 'MultiPolygon', coordinates: p.ps.map((q) => fixLon(q).map((r) => r.map(project))) } })) }));
execFileSync('node_modules/.bin/mapshaper', ['raw/tmp/prov.json', 'name=t', '-simplify', '40%', 'weighted', 'planar', 'keep-shapes', '-o', 'id-field=id', 'format=topojson', 'quantization=60000', 'public/data/provinces.json'], { stdio: ['ignore', 'ignore', 'inherit'] });
const t = read('public/data/provinces.json'); t.objects = { t: Object.values(t.objects)[0] }; const n = t.objects.t.geometries.filter((g) => g.type).length;
if (n !== list.length) throw new Error(`formas: ${n}/${list.length}`);
for (const g of t.objects.t.geometries) delete g.properties;
fs.writeFileSync('public/data/provinces.json', JSON.stringify(t));
// vizinhança: entre províncias (divisa comum), com outros territórios (até 30 km da fronteira) e com o mar
const T = topology({ c: { type: 'FeatureCollection', features: list.map((p) => ({ type: 'Feature', id: p.id, properties: {}, geometry: p.geo })) } }), G = T.objects.c.geometries, nb = neighbors(G), use = T.arcs.map(() => []);
const walk = (a, fn) => (Array.isArray(a) ? a.forEach((x) => walk(x, fn)) : fn(a < 0 ? ~a : a)); G.forEach((g, j) => walk(g.arcs, (i) => use[i].push(list[j].of))); const inner = (a) => use[a].length === 2 && use[a][0] === use[a][1]; // divisa entre duas províncias do mesmo país
const rad = Math.PI / 180, vec = ([x, y]) => [Math.cos(y * rad) * Math.cos(x * rad), Math.cos(y * rad) * Math.sin(x * rad), Math.sin(y * rad)];
const dense = (l) => { const o = []; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15)); for (let k = 0; k < n; k++) o.push(vec([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])); } return o; };
const near = (A, B) => { const g = new Map(), k = (p, d) => `${Math.floor(p[0] * 60) + d[0]},${Math.floor(p[1] * 60) + d[1]},${Math.floor(p[2] * 60) + d[2]}`; for (const q of B) { const c = k(q, [0, 0, 0]); (g.get(c) ?? g.set(c, []).get(c)).push(q); } // células de ~106 km
  return A.map((p) => { let m = -1; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const q of g.get(k(p, [x, y, z])) ?? []) m = Math.max(m, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]); return m < 0 ? 1e4 : Math.acos(Math.min(1, m)) * 6371; }); };
const world = Object.fromEntries(read('raw/ne_50m_admin_0_countries.geojson').features.map((f) => [f.properties.ADM0_A3, f])), edges = read('src/data/edges.json').filter((e) => e[2] === 'land'), seats = Object.fromEntries(places.filter((c) => c.properties.FEATURECLA === 'Admin-0 capital').reverse().map((c) => [c.properties.ADM0_A3, c.geometry.coordinates]));
const lands = {}; const landOf = (t) => (lands[t] ??= polys(world[t].geometry).flatMap((q) => q.flatMap(dense)));
world.GUF = { geometry: { type: 'MultiPolygon', coordinates: polys(world.FRA.geometry).filter((q) => q[0][0][0] < -50 && q[0][0][0] > -56 && q[0][0][1] > 0 && q[0][0][1] < 7) } }; // embutida na França, como em build-geo
const rim = list.map((p) => polys(p.geo).flatMap((q) => q.flatMap(dense)));
list.forEach((p, i) => {
  p.nb = nb[i].filter((j) => list[j].of === p.of).map((j) => list[j].id);
  const edge = []; walk(G[i].arcs, (a) => { if (!inner(a)) edge.push(...dense(T.arcs[a])); });
  const by = edges.filter((e) => e[0] === p.of || e[1] === p.of).map((e) => (e[0] === p.of ? e[1] : e[0])).map((t) => [t, world[t] ? near(edge, landOf(t)) : edge.map(() => 1e4)]);
  p.gap = Object.fromEntries(by.map(([t, d]) => [t, d.reduce((a, b) => Math.min(a, b), 1e4)])); p.out = by.filter(([t]) => p.gap[t] < 30).map(([t]) => t);
  p.sea = edge.some((_, k) => by.every(([, d]) => d[k] > 60)); p.seat = p.of === 'ZAF' ? p.id === 'ZA-GT' : geoContains(p.geo, seats[p.of]); // África do Sul: Pretória, a capital usada no jogo
});
// ilhas e encaixes imperfeitos: liga ao que estiver a até 25 km
list.forEach((p, i) => { if (!p.nb.length) list.forEach((q, j) => { if (i !== j && q.of === p.of && near(rim[i], rim[j]).reduce((a, b) => Math.min(a, b), 1e4) < 25) { p.nb.push(q.id); q.nb.push(p.id); } }); });
for (const e of edges) for (const [a, b] of [[e[0], e[1]], [e[1], e[0]]]) { const l = list.filter((p) => p.of === a); if (l.length && !l.some((p) => p.out.includes(b))) console.log('fronteira sem província', a, b, Math.min(...l.map((p) => p.gap[b]))); }
for (const of of new Set(list.map((p) => p.of))) if (list.filter((p) => p.of === of && p.seat).length !== 1) throw new Error('capital nacional: ' + of);
fs.writeFileSync('src/data/provinces.json', '[\n' + list.map((p) => JSON.stringify({ id: p.id, of: p.of, name: p.name, cap: p.cap, km2: p.km2, eco: p.eco, at: wrap(p.at), nb: p.nb, out: p.out, ...(p.sea ? { sea: 1 } : {}), ...(p.seat ? { seat: 1 } : {}) })).join(',\n') + '\n]\n');
if (process.argv.includes('-v')) for (const of of new Set(list.map((p) => p.of))) console.log(`\n${of}: ` + list.filter((p) => p.of === of).map((p) => `${p.name} (${p.cap}${p.capOk ? '' : '?'}, ${p.km2})`).join('; '));
console.log('províncias', list.length, 'sem cidade', list.filter((p) => !p.cap).map((p) => p.id).join());
