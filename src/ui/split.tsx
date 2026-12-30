// Divisão das províncias na paz: para cada uma, quem fica. O padrão é tudo para você.
import { useState } from 'react';
import { PROV } from '../core/provinces';
import type { CountryId, War } from '../core/types';
import { name } from '../core/world';
import { type Split, allMine, claimable, cost, fairSplit, partners, worth } from '../military/cession';
import { foeOf } from '../military/ending';
import { DEP } from '../core/deposits';
import { depsAt } from '../economy/resources';
import { nf } from './bits';
import { useStore } from './store';

/** Escolha guardada por guerra enquanto o painel está aberto; some o que deixou de estar ocupado. */
export function useSplit(w: War | undefined): [Split, (s: Split) => void] {
  const { g } = useStore(), p = g.s.player, [mine, set] = useState<Split | null>(null);
  if (!w) return [{}, set]; const ids = claimable(g, w, p), ok = new Set(ids), who = new Set([p, ...partners(g, w, p)]);
  return [mine ? Object.fromEntries(Object.entries(mine).filter(([x, c]) => ok.has(x) && who.has(c))) : allMine(g, w, p), set];
}
export function SplitPick({ w, split, set }: { w: War; split: Split; set: (s: Split) => void }) {
  const { g } = useStore(), [more, setMore] = useState(false), p = g.s.player, foe = foeOf(w, p), pals = partners(g, w, p), ids = claimable(g, w, p), all = Math.max(1, g.d.e[foe]);
  const sorted = [...ids].sort((a, b) => worth(g, b) - worth(g, a)), fair = fairSplit(g, w, p), same = (x: Split) => ids.every((i) => x[i] === split[i]);
  const give = (id: string, c: CountryId | '') => { const n = { ...split }; if (c) n[id] = c; else delete n[id]; set(n); };
  const of = (c: CountryId) => ids.filter((x) => split[x] === c), pct = (l: string[]) => nf(cost(g, foe, l) * 100);
  const lone = pals.filter((x) => !of(x).length);
  return <div className="split">
    <div className="seg" role="group" aria-label="Divisão pronta"><button aria-pressed={same(allMine(g, w, p))} onClick={() => set(allMine(g, w, p))}>Tudo meu</button>{pals.length > 0 && <button aria-pressed={same(fair)} onClick={() => set(fair)}>Dividir</button>}<button aria-pressed={!Object.keys(split).length} onClick={() => set({})}>Nenhuma</button></div>
    <p role="status">Você: {of(p).length} {of(p).length === 1 ? 'província' : 'províncias'}, {pct(of(p))}% da economia do país.{pals.map((x) => ` ${name(x)}: ${of(x).length}, ${pct(of(x))}%.`).join('')}</p>
    {lone.length > 0 && of(p).length > 0 && <p className="fine">Aliado que lutou e não recebe nada fica com a relação pior: {lone.map(name).join(', ')}.</p>}
    <ul className="rows">{(more ? sorted : sorted.slice(0, 6)).map((id) => { const q = PROV[id], v = (worth(g, id) / all) * 100, txt = <span>{q.name}<small>{v < 1 ? 'menos de 1' : nf(v)}% da economia{q.of === p ? '. Era sua' : ''}{depsAt(g, id).length ? `. ${depsAt(g, id).map((d) => DEP[d].name).join(', ')}` : ''}</small></span>;
      return <li key={id}>{pals.length ? <label className="rowbtn">{txt}<select value={split[id] ?? ''} onChange={(e) => give(id, e.target.value)}><option value={p}>Você</option>{pals.map((x) => <option key={x} value={x}>{name(x)}</option>)}<option value="">Devolver</option></select></label>
        : <button className="rowbtn" aria-pressed={!!split[id]} onClick={() => give(id, split[id] ? '' : p)}>{txt}<b>{split[id] ? 'Fica com você' : 'Devolver'}</b></button>}</li>; })}</ul>
    {sorted.length > 6 && <button className="ghost" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Mostrar só as 6 maiores' : `Ver todas as ${sorted.length}`}</button>}
    <small>Peso na economia: estimativa pela população das cidades. A província da capital sempre volta ao país.</small></div>;
}
