// Recursos naturais: as suas jazidas, a obra escolhida e o mercado mundial.
import { useState } from 'react';
import { DEP, DEPS, type Dep } from '../core/deposits';
import type { CountryId } from '../core/types';
import { de } from '../core/text';
import { name } from '../core/world';
import * as R from '../economy/resources';
import { ledger } from '../economy/economy';
import { cr, nf, sgn } from './bits';
import { HOST } from '../core/hosts';
import { PROV } from '../core/provinces';
import { DEP_ICON } from './icons';
import { store, useStore } from './store';

export const DepIcon = ({ d, s = 24 }: { d: Dep; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill={DEP[d].color} fillRule="evenodd" aria-hidden="true"><path d={DEP_ICON[d]} /></svg>;
const RICH = ['', 'pequena', 'grande', 'gigante'];
const Gems = ({ n }: { n: number }) => <span className="gems" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;
/** Riquezas de um país numa linha: serve à ficha e à decisão de guerra. */
export function DepRow({ id }: { id: CountryId }) {
  const { g } = useStore(), l = R.sites(g, id).sort((a, b) => b.rich * DEP[b.d].value - a.rich * DEP[a.d].value).slice(0, 6);
  return l.length ? <ul className="deprow" aria-label={`Riquezas naturais ${de(id)}`}>{l.map((x) => <li key={x.t + x.d}><DepIcon d={x.d} s={18} /><span>{DEP[x.d].name}</span><Gems n={x.rich} /><span className="vh"> jazida {RICH[x.rich]}</span></li>)}</ul> : <p className="fine">Sem riquezas naturais relevantes.</p>;
}
export function ResourcesPanel() {
  const { g, ui } = useStore(), p = g.s.player, list = R.sites(g, p).sort((a, b) => b.rich * DEP[b.d].value - a.rich * DEP[a.d].value), [pick, setPick] = useState<string | null>(null), id = (x: R.Site) => x.t + x.d;
  const cur = list.find((x) => id(x) === pick), L = ledger(g, p), jobs = g.s.projects.filter((x) => x.c === p), pro = jobs.find((x) => !x.d), err = cur && R.canExploit(g, p, cur.t, cur.d), pe = R.canProspect(g, p), left = (m: number) => `${m} ${m > 1 ? 'meses' : 'mês'}`;
  const none = DEPS.filter((d) => !list.some((x) => x.d === d));
  return <>
    <div className="reshead"><div><b className="good">{sgn(L.extraction, 1)} Cr/mês</b><small>{nf((L.extraction / Math.max(0.01, L.revenue)) * 100)}% da sua receita</small></div><div><b>{R.freeCrews(g, p)} de {R.crews(g, p)}</b><small>{R.crews(g, p) > 1 ? 'equipes livres' : 'equipe livre'}</small></div></div>
    {list.length ? <ul className="deps">{list.map((x) => { const job = jobs.find((j) => j.t === x.t && j.d === x.d), on = id(x) === pick; return <li key={id(x)}><button aria-pressed={on} onClick={() => setPick(on ? null : id(x))}>
      <DepIcon d={x.d} s={30} /><span className="dn"><b>{DEP[x.d].name}</b>{x.t !== p && <small>{name(x.t)}</small>}</span><Gems n={x.rich} />
      <span className="lv" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} className={i <= x.lvl ? 'on' : job && i === x.lvl + 1 ? 'job' : ''} />)}</span><em>{job ? left(job.end - g.s.month) : x.lvl ? sgn(R.perLevel(g, x) * x.lvl, 1) : 'parada'}</em>
      <span className="vh"> jazida {RICH[x.rich]}, exploração nível {x.lvl} de 3{job ? ', em obra' : ''}</span></button></li>; })}</ul> : <p>Seu território não tem jazidas relevantes. Quem não tem compra: comércio, influência ou conquista.</p>}
    {none.length > 0 && list.length > 0 && <p className="fine">Não tem: {none.map((d) => DEP[d].name.toLowerCase()).join(', ')}.</p>}
    <div className="prospect"><div><b>Procurar jazidas</b><small>{pro ? `Resultado em ${left(pro.end - g.s.month)}` : `${nf(R.prospectChance(g, p) * 100)}% de chance de achar uma jazida, em 6 meses`}</small></div><button className="ghost" disabled={!!pe} onClick={() => store.act((x) => R.prospect(x, p), 'Equipe enviada a campo')}>{cr(R.prospectCost(g, p))} Cr</button></div>{pe && !pro && <p className="why">{pe}</p>}
    <h3>Mercado mundial</h3><p className="fine">Toque para ver no mapa quem tem. O preço sobe quando grandes produtores entram em guerra.</p>
    <ul className="market">{DEPS.map((d) => { const v = (R.price(g, d) - 1) * 100; return <li key={d}><button aria-pressed={ui.dep === d && ui.mode === 'recursos'} onClick={() => { store.set({ mode: 'recursos', dep: d, panel: null }); }}><DepIcon d={d} s={20} /><span>{DEP[d].name}</span><b className={v > 5 ? 'good' : v < -5 ? 'bad' : ''}>{Math.abs(v) < 0.5 ? 'normal' : `${sgn(v)}%`}</b></button></li>; })}</ul>
    <p className="fine">Jazidas são valores de jogo, baseados em quem são os grandes produtores reais. Não são medidas oficiais.</p>
    {cur && <div className="dock"><div>{!!HOST[cur.t]?.[cur.d] && <small>Fica em: {HOST[cur.t]![cur.d]!.filter((q) => !g.s.t[q]).map((q) => PROV[q].name).join(', ')}</small>}<b>{DEP[cur.d].name}: {cur.lvl >= 3 ? 'nível máximo' : `nível ${cur.lvl} → ${cur.lvl + 1}`}</b><small>{cur.lvl >= 3 ? `Rende ${sgn(R.perLevel(g, cur) * 3, 1)} Cr por mês` : `${sgn(R.perLevel(g, cur), 1)} Cr/mês, pronta em ${left(R.exploitMonths(cur))}${DEP[cur.d].dirty && cur.lvl === 2 ? '. No máximo, polui: estabilidade −2' : ''}`}</small></div>{cur.lvl < 3 && (err ? <p className="why">{err}{err === 'Tesouro insuficiente' ? `: custa ${cr(R.exploitCost(cur))} Cr` : ''}</p> : <button className="primary" onClick={() => store.act((x) => R.exploit(x, p, cur.t, cur.d), `Obra iniciada: ${DEP[cur.d].name.toLowerCase()}`)}>Explorar por {cr(R.exploitCost(cur))} Cr</button>)}</div>}
  </>;
}
