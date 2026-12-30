import { type ReactNode, useEffect, useRef, useState } from 'react';
import { C, IDS, SUGGESTED, name } from '../core/world';
import { dateOf, warsOf } from '../core/game';
import { difficulty } from '../core/newgame';
import { de } from '../core/text';
import { ledger } from '../economy/economy';
import { progress } from '../core/victory';
import { autosave, latestAuto } from '../save/save';
import type { MapView } from '../map/MapView';
import { Flag, Icon, cr, nf, sgn } from './bits';
import { buildModel } from './bridge';
import { CountryPanel, Stars, StartCard } from './CountryPanel';
import { CountryList, DiplomacyPanel, EconomyPanel, HistoryPanel, LensPanel, MODES, MenuPanel, MilitaryPanel, ReportPanel, VictoryPanel } from './panels';
import { type Panel, store, useStore } from './store';

const wide = () => matchMedia('(min-width: 900px), (orientation: landscape) and (max-height: 520px)').matches;
let map: MapView | null = null;
/** Área coberta por painéis, para enquadrar países no espaço livre. */
function pad() {
  const r = document.querySelector('.sheet')?.getBoundingClientRect(), t = document.querySelector('.top')?.getBoundingClientRect(), b = document.querySelector('.nav')?.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (wide()) return { top: t?.bottom ?? 0, right: r ? W - r.left : 0, bottom: 0, left: b?.width && b.width < W / 2 ? b.width : 0 };
  return { top: t?.bottom ?? 0, right: 0, bottom: r ? H - r.top : b ? H - b.top : 0, left: 0 };
}
export const focus = (id: string) => setTimeout(() => map?.focus(id, pad()), 40);

function MapHost({ onState }: { onState: (s: { p: number; err?: string }) => void }) {
  const el = useRef<HTMLDivElement>(null), { g, ui, mapV } = useStore(), [ready, setReady] = useState(false);
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { MapView: M } = await import('../map/MapView'); if (dead || !el.current) return;
        const m = new M(el.current, { onSelect: (ids) => {
          const t = ids.filter((i) => store.g.s.t[i]?.owner), owners = [...new Set(t.map((i) => store.g.s.t[i].owner!))];
          if (owners.length > 1) store.set({ ambiguous: owners }); else store.select(owners[0] ?? null);
        } }, import.meta.env.BASE_URL);
        await m.load((p) => onState({ p })); if (dead) { m.destroy(); return; } map = m; setReady(true); const w = wide() ? { top: 0, bottom: 0, right: 0, left: document.querySelector('section.start')?.getBoundingClientRect().width ?? 0 } : { top: 0, left: 0, right: 0, bottom: innerHeight * 0.62 }; m.cam.frame([1500, 520, 2900, 1500], w, true);
        if (import.meta.env.DEV || location.hash === '#teste') Object.assign(window, { __map: m, __store: store });
      } catch (e) { onState({ p: 0, err: (e as Error).message }); }
    })();
    return () => { dead = true; map?.destroy(); map = null; };
  }, []);
  useEffect(() => { if (ready) map?.setModel(buildModel(g, ui.mode, ui.sel, ui.phase === 'play')); }, [ready, mapV, g]);
  useEffect(() => {
    if (!ready || !map) return; map.select(ui.sel); if (!ui.sel) return;
    const id = ui.sel, t = setTimeout(() => { if (!map) return; const q = pad(), [x, y] = map.screenOf(id); if (x < q.left + 20 || x > innerWidth - q.right - 20 || y < q.top + 20 || y > innerHeight - q.bottom - 20) map.focus(id, q); }, 60); // não deixar o país atrás do painel
    return () => clearTimeout(t);
  }, [ready, ui.sel]);
  useEffect(() => { if (ready && ui.phase === 'play') map?.focus(g.s.player, pad()); }, [ready, ui.phase, g.s.seed]);
  return <div className="map" ref={el} tabIndex={0} role="application" aria-label="Mapa do mundo. Setas movem, mais e menos aproximam, Enter seleciona o país no centro. A lista de países oferece as mesmas ações." />;
}

const TITLE: Record<Exclude<Panel, null>, string> = { eco: 'Economia', mil: 'Forças armadas', dip: 'Diplomacia', hist: 'Histórico', win: 'Caminhos para a vitória', menu: 'Menu', country: '', list: 'Países', report: 'Relatório do mês', lens: 'Ver o mapa por' };
function Sheet({ title, flag, children, onClose, k }: { title: string; flag?: string; children: ReactNode; onClose: () => void; k: string }) {
  const { ui } = useStore(), ref = useRef<HTMLElement>(null);
  useEffect(() => { const prev = document.activeElement as HTMLElement | null; ref.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); return () => { if (prev?.isConnected) prev.focus({ preventScroll: true }); }; }, [k]);
  return <section className={'sheet' + (ui.tall ? ' tall' : '')} ref={ref} aria-label={title} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
    <header className="sheeth">{flag && <Flag id={flag} w={36} />}<h2 tabIndex={-1}>{title}</h2><button className="icon grow" onClick={() => store.set({ tall: !ui.tall })} aria-label={ui.tall ? 'Reduzir painel' : 'Ampliar painel'}><Icon n={ui.tall ? 'down' : 'up'} /></button><button className="icon" onClick={onClose} aria-label="Fechar painel"><Icon n="x" /></button></header>
    <div className="sheetb" key={k} tabIndex={0} role="region" aria-label={`Conteúdo: ${title}`}>{children}</div>
  </section>;
}

function Start() {
  const { g, ui } = useStore(), [list, setList] = useState(false), auto = latestAuto(), sel = ui.sel;
  const pick = (id: string) => { setList(false); store.select(id); focus(id); };
  if (ui.panel === 'menu') return <Sheet k="menu" title="Partidas e dados" onClose={() => store.open(null)}><MenuPanel /></Sheet>;
  if (sel) return <><Sheet k={sel} title={name(sel)} flag={sel} onClose={() => store.select(null)}><StartCard id={sel} /></Sheet><div className="startbar"><button className="primary big" onClick={() => store.start(sel)}>Governar {name(sel)}</button></div></>;
  if (list) return <Sheet k="list" title="Escolha seu país" onClose={() => setList(false)}><CountryList onPick={pick} /></Sheet>;
  return <section className="start" aria-label="Início"><h1>World Domination</h1><p>Escolha um dos {IDS.length} países e leve-o ao topo do mundo pela força, pelo comércio ou pela diplomacia.</p>
    {auto && <button className="primary big" onClick={() => store.load(auto.slot)}><Flag id={auto.player} w={28} /> Continuar: {name(auto.player)}, {dateOf(auto.month)}</button>}
    <h2>Sugestões para começar</h2><ul className="sugg">{SUGGESTED.map((id) => <li key={id}><button onClick={() => pick(id)}><Flag id={id} w={40} /><span>{C[id].name}</span><Stars n={difficulty(g, id).lvl} /></button></li>)}</ul>
    <div className="row"><button className="ghost" onClick={() => setList(true)}><Icon n="list" s={18} /> Todos os países</button><button className="ghost" onClick={() => store.open('menu')}>Partidas e dados</button></div>
  </section>;
}

function Top() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], L = ledger(g, p), P = progress(g, p), best = Math.max(P.eco.pct, P.dip.pct, P.mil.pct);
  return <header className="top">
    <button className="me" onClick={() => { store.select(p); focus(p); }}><Flag id={p} w={36} /><span><b>{name(p)}</b><small>{dateOf(g.s.month)}<span className="vh">. Ver meu país</span></small></span></button>
    <button className="kpi" onClick={() => store.open('eco')}><small>Tesouro</small><b className={s.treasury < 0 ? 'bad' : ''}>{cr(s.treasury)}<em className={L.net < 0 ? 'bad' : 'good'}>{sgn(L.net, Math.abs(L.net) < 10 ? 1 : 0)}<span className="vh"> por mês</span></em></b></button>
    <button className="kpi opt" onClick={() => store.select(p)}><small>Estabilidade</small><b className={s.stab < 40 ? 'bad' : ''}>{nf(s.stab)}</b></button>
    <button className="kpi" onClick={() => store.open('dip')}><small>Influência</small><b>{nf(s.pi)}</b></button>
    <button className="kpi opt2" onClick={() => store.open('win')}><small>Vitória</small><b>{nf(best * 100)}%</b></button>
    <button className="icon" onClick={() => store.open('menu')} aria-label="Menu"><Icon n="menu" /></button>
  </header>;
}
function Nav() {
  const { g, ui } = useStore(), p = g.s.player, w = warsOf(g, p).length, it: [Panel, string, string][] = [['mil', 'Militar', 'mil'], ['eco', 'Economia', 'eco'], ['dip', 'Diplomacia', 'dip'], ['hist', 'Histórico', 'hist']];
  return <nav className="nav" aria-label="Painéis">{it.map(([k, n, i]) => <button key={k} aria-pressed={ui.panel === k} onClick={() => store.open(ui.panel === k ? null : k)}><Icon n={i} /><span>{n}</span>{k === 'mil' && w > 0 && <i className="badge" aria-label={`${w} guerras`}>{w}</i>}</button>)}
    <button className="next" disabled={ui.busy} onClick={() => store.next()} aria-label="Encerrar o mês"><Icon n="next" /><span>{ui.busy ? 'Aguarde' : 'Mês'}</span></button></nav>;
}
const TIPS = ['', 'Toque em qualquer país para ver relações, propor acordos, investir ou declarar guerra.', 'Em Diplomacia estão países que já aceitariam comércio com você. É a renda mais fácil do começo.', 'Quando terminar suas ordens, toque em Mês. O mundo inteiro age ao mesmo tempo.', 'Toque em Vitória, no menu, para ver os três caminhos e quanto falta em cada um.'];
function Tip() {
  const { ui } = useStore(); if (!ui.tip || ui.panel) return null; const last = ui.tip >= TIPS.length - 1;
  return <aside className="tip" aria-label="Dica"><p>{TIPS[ui.tip]}</p><div>{!last && <button onClick={() => store.set({ tip: 0 })}>Pular</button>}<button className="primary" onClick={() => store.set({ tip: last ? 0 : ui.tip + 1 })}>{last ? 'Entendi' : 'Próxima'}</button></div></aside>;
}
function End() {
  const { g, ui } = useStore(), r = g.s.result, p = g.s.player, dead = !g.s.c[p].alive; if ((!r && !dead) || ui.seenResult) return null;
  const WAY = { economica: 'econômica', diplomatica: 'diplomática', militar: 'militar' }, by = dead ? g.s.t[p]?.owner ?? p : r!.who;
  return <div className="modal" role="dialog" aria-modal="true" aria-labelledby="fim"><div><Flag id={by} w={96} /><h2 id="fim">{dead ? 'Seu país caiu' : r!.win ? 'O mundo é seu' : 'Outro chegou primeiro'}</h2><p>{dead ? `${name(p)} perdeu a soberania em ${dateOf(g.s.month)}. O território está sob controle ${de(by)}.` : `${name(r!.who)} alcançou a vitória ${WAY[r!.path]} em ${dateOf(r!.m)}.`}</p><button className="primary big" autoFocus onClick={() => store.quit()}>Nova partida</button>{!dead && <button className="ghost" onClick={() => { g.s.endless = true; store.set({ seenResult: true }); }}>Continuar jogando</button>}</div></div>;
}

export function App() {
  const { g, ui } = useStore(), [st, setSt] = useState<{ p: number; err?: string }>({ p: 0 }), [live, setLive] = useState(''), p = ui.panel;
  useEffect(() => { const f = () => { if (document.visibilityState === 'hidden' && store.ui.phase === 'play') autosave(store.g.s); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useEffect(() => { if (ui.phase === 'play') setLive(`${dateOf(g.s.month)}. Tesouro ${cr(g.s.c[g.s.player].treasury)} créditos.${g.s.offers.length ? ` ${g.s.offers.length} decisões pendentes.` : ''}`); }, [g.s.month, ui.phase]);
  const close = () => store.set({ panel: null, sel: null, ambiguous: null });
  const body = p === 'eco' ? <EconomyPanel /> : p === 'mil' ? <MilitaryPanel /> : p === 'dip' ? <DiplomacyPanel /> : p === 'hist' ? <HistoryPanel /> : p === 'win' ? <VictoryPanel /> : p === 'menu' ? <><button className="ghost" onClick={() => store.open('win')}><Icon n="win" s={18} /> Caminhos para a vitória</button><MenuPanel /></> : p === 'report' ? <ReportPanel /> : p === 'lens' ? <LensPanel /> : p === 'list' ? <CountryList onPick={(id) => { store.select(id); focus(id); }} /> : p === 'country' && ui.sel ? <CountryPanel id={ui.sel} /> : null;
  return <div className={'app ' + ui.phase + (p || (ui.phase === 'start' && ui.sel) ? ' haspanel' : '')}>
    <MapHost onState={setSt} />
    {st.p < 1 && <div className="load" role="status">{st.err ? <p>Não foi possível abrir o mapa. {st.err}. Recarregue a página.</p> : <><p>Abrindo o mapa</p><div className="bar amb"><i style={{ width: st.p * 100 + '%' }} /></div></>}</div>}
    {ui.phase === 'start' ? <Start /> : <>
      <Top />
      <div className="tools" role="group" aria-label="Controles do mapa"><button className="icon" aria-label="Aproximar" onClick={() => map?.cam.glideZoom(1.7)}><Icon n="plus" /></button><button className="icon" aria-label="Afastar" onClick={() => map?.cam.glideZoom(1 / 1.7)}><Icon n="minus" /></button><button className="icon" aria-label="Centralizar no meu país" onClick={() => map?.focusOwner([g.s.player], pad())}><Icon n="home" /></button><button className="icon" aria-label="Buscar país na lista" onClick={() => store.open('list')}><Icon n="list" /></button><button className="icon" aria-label={`Modo do mapa: ${MODES.find((m) => m[0] === ui.mode)![1]}`} onClick={() => store.open(p === 'lens' ? null : 'lens')}><Icon n="layers" /></button></div>
      {g.s.offers.length > 0 && p !== 'report' && <button className="pending" onClick={() => store.open('report')}>{g.s.offers.length === 1 ? '1 decisão pendente' : `${g.s.offers.length} decisões pendentes`}</button>}
      <Tip />
      {body && <Sheet k={p + (ui.sel ?? '')} title={p === 'country' ? name(ui.sel!) : TITLE[p!]} flag={p === 'country' ? ui.sel! : undefined} onClose={close}>{body}</Sheet>}
      <Nav /><End />
    </>}
    {ui.ambiguous && <div className="which" role="dialog" aria-label="Qual país?"><h2>Qual país?</h2><ul>{ui.ambiguous.map((id, i) => <li key={id}><button autoFocus={i === 0} onClick={() => store.select(id)}><Flag id={id} w={32} />{name(id)}</button></li>)}</ul><button className="ghost" onClick={() => store.set({ ambiguous: null })}>Cancelar</button></div>}
    {ui.toast && <div className={'toast' + (ui.toast.bad ? ' badt' : '')} key={ui.toast.n} role={ui.toast.bad ? 'alert' : undefined}>{ui.toast.txt}</div>}
    <div className="vh" role="status">{live}</div>
  </div>;
}
