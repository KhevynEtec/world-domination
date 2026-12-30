// Províncias na ficha do país: a que foi tocada no mapa e a lista completa.
import { PROV, PROVS_OF } from '../core/provinces';
import type { CountryId } from '../core/types';
import { name } from '../core/world';
import { Icon, nf } from './bits';
import { store, useStore } from './store';

const size = (km2: number) => (km2 >= 1e6 ? `${nf(km2 / 1e6, 1)} mi km²` : km2 >= 1e4 ? `${nf(km2 / 1e3)} mil km²` : `${nf(km2)} km²`);
export function ProvinceNote({ id }: { id: CountryId }) {
  const { g, ui } = useStore(), q = ui.prov ? PROV[ui.prov] : undefined; if (!q || (g.s.t[q.of]?.owner ?? null) !== id) return null;
  const all = PROVS_OF[q.of].reduce((a, x) => a + x.km2, 0), pct = (q.km2 / all) * 100;
  return <div className="provnote"><p role="status"><b>{q.name}</b><small>Capital: {q.cap}. {size(q.km2)}, {pct < 0.1 ? 'menos de 0,1' : nf(pct, pct < 10 ? 1 : 0)}% do território</small></p><button className="icon" aria-label={`Desmarcar ${q.name}`} onClick={() => store.set({ prov: null })}><Icon n="x" s={18} /></button></div>;
}
export function ProvinceList({ id }: { id: CountryId }) {
  const { g, ui } = useStore();
  return <>{(g.d.own[id] ?? []).filter((t) => PROVS_OF[t]).map((t) => <details key={t} className="provs"><summary>{PROVS_OF[t].length} províncias{t === id ? '' : ` em ${name(t)}`}</summary><ul className="rows">{PROVS_OF[t].map((q) => <li key={q.id}><button className="rowbtn" aria-pressed={ui.prov === q.id} onClick={() => store.province(q.id)}><span>{q.name}<small>{q.cap}</small></span><b>{size(q.km2)}</b></button></li>)}</ul></details>)}</>;
}
