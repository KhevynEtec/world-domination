// Fotografia inicial: junta Natural Earth, espelhos do Banco Mundial e valores de jogo.
import fs from 'node:fs';
import * as C from './curated.mjs';
const T = JSON.parse(fs.readFileSync('raw/tmp/territories.json'));
const csv = (f) => {
  const m = {};
  for (const line of fs.readFileSync(f, 'utf8').trim().split('\n').slice(1)) {
    const c = line.match(/("([^"]*)"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, '').replace(/"/g, ''));
    const [, code, y, v] = c;
    if (v !== '' && +v > 0 && (!m[code] || +y > m[code].y)) m[code] = { y: +y, v: +v };
  }
  return m;
};
const gdp = csv('raw/gdp.csv'), pop = csv('raw/population.csv');
const WB = { KOS: 'XKX', PSX: 'PSE', SDS: 'SSD', CYN: '-', SOL: '-', SAH: '-' };
const code = (t) => WB[t.id] ?? (/^[A-Z]{3}$/.test(t.ne.iso3) ? t.ne.iso3 : t.id);

const terr = T.map((t) => {
  const g = t.id === 'GUF' ? null : gdp[code(t)], p = t.id === 'GUF' ? null : pop[code(t)];
  const gd = g ? [g.v / 1e9, g.y, 'o'] : [Math.max(t.ne.gdp / 1e3, t.id === 'GUF' ? 5 : 0.02), t.ne.gdpY || 2019, 'e'];
  const po = p ? [p.v / 1e6, p.y, 'o'] : [Math.max(t.ne.pop / 1e6, t.id === 'GUF' ? 0.29 : 0.0005), t.ne.popY || 2019, 'e'];
  if (C.GDP_EST[t.id]) [gd[0], gd[1]] = C.GDP_EST[t.id];
  if (t.id === 'VAT') { gd[0] = 0.05; gd[2] = 'j'; }
  return { ...t, name: C.NAMES[t.id] ?? t.name, gdp: [+gd[0].toFixed(3), gd[1], gd[2]], pop: [+po[0].toFixed(4), po[1], po[2]] };
});
const countries = terr.filter((t) => t.owner === t.id).map((t) => {
  const mine = terr.filter((x) => x.owner === t.id);
  const blocs = Object.entries(C.BLOCS).filter(([n, l]) => l.includes(t.id) || (n === 'União Africana' && t.ne.cont === 'Africa' && t.id !== 'SOL')).map(([n]) => n);
  return {
    id: t.id, name: t.name, capital: C.CAPITALS[t.id] ?? t.capName, cont: t.ne.cont === 'Seven seas (open ocean)' ? 'Africa' : t.ne.cont, sub: t.ne.sub,
    pop: t.pop, gdp: t.gdp, km2: t.km2, terr: mine.length, inc: t.ne.inc, coastal: mine.some((x) => x.coastal),
    res: C.resourceFor(t.id, t.ne.inc, t.km2), blocs, mil: C.MIL_MULT[t.id] ?? 1,
  };
}).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
const territories = terr.map((t) => ({ id: t.id, owner: t.owner, name: t.name, label: t.label, cap: t.cap ?? t.label, km2: t.km2, coastal: t.coastal, gdp: t.gdp[0], pop: t.pop[0] }));
const ids = new Set(countries.map((c) => c.id));
for (const l of [...C.PAIRS, ...C.START_ALLIES]) for (const i of l.slice(0, 2)) if (!ids.has(i)) throw new Error('id inválido ' + i);
for (const i of [...Object.values(C.BLOCS).flat(), ...Object.keys(C.MIL_MULT), ...Object.keys(C.NAMES), ...Object.keys(C.RESOURCES)]) if (!ids.has(i) && !terr.some((t) => t.id === i)) console.log('aviso: id desconhecido', i);
if (countries.length !== 199) throw new Error('esperados 199, veio ' + countries.length);
const w = (f, d) => fs.writeFileSync('src/data/' + f, '[\n' + d.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
w('countries.json', countries); w('territories.json', territories);
fs.writeFileSync('src/data/diplomacy.json', JSON.stringify({ blocRel: C.BLOC_REL, pairs: C.PAIRS, allies: C.START_ALLIES, suggested: C.SUGGESTED }));
fs.writeFileSync('raw/tmp/flags.json', JSON.stringify(terr.map((t) => [t.id, t.ne.iso2])));
const off = countries.filter((c) => c.gdp[2] === 'o').length;
console.log('países', countries.length, 'PIB oficial', off, 'estimado', countries.filter((c) => c.gdp[2] !== 'o').map((c) => c.id + c.gdp).join(' '));
console.log('anos', [...new Set(countries.map((c) => c.gdp[1]))].sort().join(), 'sem capital', countries.filter((c) => !c.capital).map((c) => c.id).join());
console.log(countries.map((c) => c.name + '/' + c.capital).join('; '));
