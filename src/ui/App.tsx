import { GlobeHost } from './globe';
import { DominionPanel } from './dominion';
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DEP } from '../core/deposits';
import { DepIcon, ResourcesPanel } from './ResourcesPanel';
import { C, IDS, SUGGESTED, name } from '../core/world';
import { dateOf, warsOf } from '../core/game';
import { difficulty } from '../core/newgame';
import { de } from '../core/text';
import { ledger } from '../economy/economy';
import { progress, race } from '../core/victory';
import { autosave, latestAuto } from '../save/save';
import type { MapView } from '../map/MapView';
import { Flag, Icon, Num, cr, nf, sgn } from './bits';
import { calm, leaving } from './motion';
import { buildModel } from './bridge';
import { CountryPanel, Stars, StartCard } from './CountryPanel';
import { CountryList, DiplomacyPanel, EconomyPanel, HistoryPanel, LensPanel, MODES, MenuPanel, MilitaryPanel, ReportPanel, VictoryPanel } from './panels';
import { EndCard, FatePanel } from './war';
import { NationsPanel } from './nations';
import { attacked, risk } from '../ai/coalition';
import { ready } from '../politics/nations';
import { foeOf, wonWars } from '../military/ending';
import { type Go, advice, teachHint } from './guide';
import { PROV, PROVINCES } from '../core/provinces';
import { Clock, LiveDate, PlayButton } from './clock';
import { prefs } from './prefs';
import { SettingsPanel } from './settings';
import { UltChips } from './ultimatum';
import { FocusChip, FocusPanel } from './focus';
import { CouncilChip, CouncilPanel } from './council';
import { BookPanel, ShelfPanel, atlas, shelf } from './book';
import { GeneralChip } from './generals';
import { GroupChip, GroupsPanel } from './groups';
import { DoctrineChip, DoctrinePanel } from './doctrines';
import { EndFeats, FeatsPanel, earned } from './feats';
import { Tutor } from './Tutor';
import { type Panel, fronts, monthEvents, score, store, taught, useStore } from './store';

const wide = () => matchMedia('(min-width: 900px), (orientation: landscape) and (max-height: 520px)').matches;
let map: MapView | null = null;
/** Área coberta por painéis, para enquadrar países no espaço livre. */
function pad() {
  const q = document.querySelector<HTMLElement>('.app .sheet, .app .after'), r = q && { left: q.offsetLeft, top: q.offsetTop }, t = document.querySelector('.top')?.getBoundingClientRect(), b = document.querySelector('.nav')?.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (wide()) return { top: t?.bottom ?? 0, right: r ? W - r.left : 0, bottom: 0, left: b?.width && b.width < W / 2 ? b.width : 0 };
  return { top: t?.bottom ?? 0, right: 0, bottom: r ? H - r.top : b ? H - b.top : 0, left: 0 };
}
export const focus = (id: string) => setTimeout(() => (PROV[id] ? map?.focusProvince(id, pad()) : map?.focus(id, pad())), 40);

function MapHost({ onState }: { onState: (s: { p: number; err?: string }) => void }) {
  const el = useRef<HTMLDivElement>(null), { g, ui, mapV } = useStore(), [ready, setReady] = useState(false);
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { MapView: M } = await import('../map/MapView'); if (dead || !el.current) return;
        const m = new M(el.current, { parents: Object.fromEntries(PROVINCES.map((q) => [q.id, q.of])), onSelect: (ids, prov) => {
          const t = ids.filter((i) => store.g.s.t[i]?.owner), owners = [...new Set(t.map((i) => store.g.s.t[i].owner!))], got = prov ? store.g.s.t[prov]?.owner : null; if (got) { store.tap(got, prov); return; }
          if (owners.length > 1) store.set({ ambiguous: owners }); else store.tap(owners[0] ?? null, prov);
        } }, import.meta.env.BASE_URL);
        await m.load((p) => onState({ p })); if (dead) { m.destroy(); return; } map = m; atlas.geo = () => m.geo ?? null; setReady(true); const w = wide() ? { top: 0, bottom: 0, right: 0, left: document.querySelector('section.start')?.getBoundingClientRect().width ?? 0 } : { top: 0, left: 0, right: 0, bottom: innerHeight * 0.62 }; m.cam.frame([1500, 520, 2900, 1500], w, true);
        if (import.meta.env.DEV || location.hash === '#teste') Object.assign(window, { __map: m, __store: store });
      } catch (e) { onState({ p: 0, err: (e as Error).message }); }
    })();
    return () => { dead = true; map?.destroy(); map = null; };
  }, []);
  useEffect(() => { map?.jump(); }, [ready, g, ui.phase]);
  useEffect(() => { if (ready) map?.setModel(buildModel(g, ui.mode, ui.sel, ui.phase === 'play', ui.replay)); }, [ready, mapV, g]);
  useEffect(() => {
    if (!ready || !map) return; map.select(ui.sel, ui.prov); if (!ui.sel) return;
    const id = ui.sel, pr = ui.prov, t = setTimeout(() => { if (!map) return; const q = pad(), [x, y] = map.screenOf(id, pr); if (x < q.left + 20 || x > innerWidth - q.right - 20 || y < q.top + 20 || y > innerHeight - q.bottom - 20) { if (pr) map.focusProvince(pr, q); else map.focus(id, q); } }, 60); // não deixar o país atrás do painel
    return () => clearTimeout(t);
  }, [ready, ui.sel, ui.prov]);
  useEffect(() => { if (ready && ui.phase === 'play') map?.focus(g.s.player, pad()); }, [ready, ui.phase, g.s.seed]);
  return <div className="map" ref={el} tabIndex={0} role="application" aria-label="Mapa do mundo. Setas movem, mais e menos aproximam, Enter seleciona o país no centro. A lista de países oferece as mesmas ações." />;
}

const TITLE: Record<Exclude<Panel, null>, string> = { dom: 'Domínio', res: 'Recursos naturais', eco: 'Economia', mil: 'Forças armadas', dip: 'Diplomacia', hist: 'Histórico', win: 'Caminhos para a vitória', menu: 'Menu', country: '', list: 'Países', report: 'Relatório do mês', lens: 'Ver o mapa por', fate: 'Vitória', nations: 'Formar nações', focus: 'Foco nacional', set: 'Ajustes', doct: 'Doutrinas', grp: 'Governo e povo', book: 'Livro da partida', shelf: 'Estante', feats: 'Conquistas', council: 'Conselho mundial' };
const SIZE = ['peek', '', 'tall'];
function Sheet({ title, flag, children, onClose, k, peek }: { title: string; flag?: string; children: ReactNode; onClose: () => void; k: string; peek?: boolean }) {
  const { ui } = useStore(), ref = useRef<HTMLElement>(null), y0 = useRef<number | null>(null), low = peek ? 0 : 1;
  const hold = useCallback((el: HTMLElement | null) => { ref.current = el; const off = leaving(el); return () => { off?.(); ref.current = null; }; }, []), tall = useRef(0);
  useLayoutEffect(() => { const b = ref.current?.querySelector('.sheetb'), t = store.takeTop(); if (b && t) b.scrollTop = t; }, [k]); // voltou: a rolagem também volta
  useLayoutEffect(() => { const el = ref.current!, h = el.offsetHeight, d = h - tall.current; if (tall.current && d > 24 && !calm()) el.animate([{ transform: `translateY(${d}px)` }, {}], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); tall.current = h; }, [ui.size]); // cresce deslizando, sem refazer o layout a cada quadro
  const drag = (d: number) => { const el = ref.current; if (el && !wide()) el.style.transform = d > 0 ? `translateY(${d}px)` : ''; };
  const drop = (d: number) => { const el = ref.current; if (!el) return; el.style.transform = ''; if (d > 0 && !calm()) el.animate([{ transform: `translateY(${d}px)` }, {}], { duration: 180, easing: 'ease-out' }); };
  useEffect(() => { const prev = document.activeElement as HTMLElement | null; ref.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); return () => { if (prev?.isConnected) prev.focus({ preventScroll: true }); }; }, [k]);
  const size = (n: number) => { if (n < low) onClose(); else store.set({ size: Math.min(2, n) as 0 | 1 | 2 }); };
  return <section className={'sheet ' + SIZE[Math.max(low, ui.size)]} ref={hold} aria-label={title} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
    <header className="sheeth" onPointerDown={(e) => { y0.current = e.clientY; }} onPointerMove={(e) => { if (y0.current !== null) drag(e.clientY - y0.current); }} onPointerUp={(e) => { const d = y0.current === null ? 0 : e.clientY - y0.current; y0.current = null; const n = ui.size + (d < 0 ? 1 : -1); if (Math.abs(d) <= 28 || n >= low) drop(d); if (Math.abs(d) > 28) size(n); }} onPointerCancel={() => { y0.current = null; drop(0); }} onPointerLeave={(e) => { if (y0.current !== null && e.pointerType === 'mouse') { y0.current = null; drop(0); } }}>{store.canBack && <button className="icon goback" onClick={() => store.back()} aria-label="Voltar à tela anterior"><Icon n="back" /></button>}{flag && <Flag id={flag} w={36} />}<h2 tabIndex={-1}>{title}</h2><button className="icon grow" onClick={() => store.set({ size: ui.size === 2 ? (low as 0 | 1) : ((ui.size + 1) as 1 | 2) })} aria-label={ui.size === 2 ? 'Reduzir painel' : 'Ampliar painel'}><Icon n={ui.size === 2 ? 'down' : 'up'} /></button><button className="icon" onClick={onClose} aria-label="Fechar painel"><Icon n="x" /></button></header>
    <div className={'sheetb' + (ui.dir > 0 ? ' fwd' : ui.dir < 0 ? ' bwd' : '')} key={k} ref={leaving} tabIndex={0} role="region" aria-label={`Conteúdo: ${title}`}>{children}</div>
  </section>;
}

function Start() {
  const { g, ui } = useStore(), auto = latestAuto(), sel = ui.sel;
  useEffect(() => { dispatchEvent(new Event('wd-place')); }, [sel, ui.panel]); // o globo se centra no espaço livre
  const pick = (id: string) => { store.select(id); focus(id); };
  if (ui.panel === 'set') return <Sheet k="set" title="Ajustes" onClose={() => store.open(null)}><SettingsPanel /></Sheet>;
  if (ui.panel === 'shelf') return <Sheet k="shelf" title="Estante" onClose={() => store.open(null)}><ShelfPanel /></Sheet>;
  if (ui.panel === 'feats') return <Sheet k="feats" title="Conquistas" onClose={() => store.open(null)}><FeatsPanel /></Sheet>;
  if (ui.panel === 'menu') return <Sheet k="menu" title="Partidas e dados" onClose={() => store.open(null)}><MenuPanel /></Sheet>;
  if (sel) return <><Sheet k={sel} title={name(sel)} flag={sel} onClose={() => store.close()}><StartCard id={sel} /></Sheet><div className="startbar" ref={leaving}><button className="primary big" onClick={() => store.start(sel)}>Governar {name(sel)}</button></div></>;
  if (ui.panel === 'list') return <Sheet k="list" title="Escolha seu país" onClose={() => store.open(null)}><CountryList onPick={pick} /></Sheet>;
  return <section className="start" aria-label="Início" ref={leaving}><h1>World Domination</h1><p>Escolha um dos {IDS.length} países e leve-o ao topo do mundo pela força, pelo comércio ou pela diplomacia.</p>
    {auto && <button className="primary big" onClick={() => store.load(auto.slot)}><Flag id={auto.player} w={28} /> Continuar: {name(auto.player)}, {dateOf(auto.month)}</button>}
    <h2>Sugestões para começar</h2><ul className="sugg">{SUGGESTED.map((id) => <li key={id}><button onClick={() => pick(id)}><Flag id={id} w={40} /><span>{C[id].name}</span><Stars n={difficulty(g, id).lvl} /></button></li>)}</ul>
    <div className="row">{taught() && <button className="ghost" onClick={() => store.learn()}><Icon n="next" s={18} /> Jogar com tutorial</button>}<button className="ghost" onClick={() => store.open('list')}><Icon n="list" s={18} /> Todos os países</button><button className="ghost" onClick={() => store.open('feats')}><Icon n="medal" s={18} /> Conquistas ({earned()})</button><button className="ghost" onClick={() => store.open('shelf')}><Icon n="book" s={18} /> Estante ({shelf().length})</button><button className="ghost" onClick={() => store.open('menu')}>Partidas e dados</button><button className="ghost" onClick={() => store.open('set')}>Ajustes</button></div>
  </section>;
}

function Top() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], L = ledger(g, p), P = progress(g, p), best = Math.max(P.eco.pct, P.dip.pct, P.mil.up), full = s.pi >= 39;
  return <header className="top" ref={leaving}>
    <button className="me" onClick={() => { store.select(p); focus(p); }}><Flag id={p} w={34} /><span><b>{name(p)}</b><small>{prefs.clock === 'corrido' ? <><LiveDate /><span className="vh">{dateOf(g.s.month)}</span></> : dateOf(g.s.month)}<span className="vh">. Ver meu país</span></small></span></button>
    <button className="kpi" onClick={() => store.open('eco')}><small>Tesouro</small><b className={s.treasury < 0 ? 'bad' : ''}><Num v={s.treasury} f={cr} rise /><em className={L.net < 0 ? 'bad' : 'good'}><Num v={L.net} f={(x) => sgn(x, Math.abs(x) < 10 ? 1 : 0)} /><span className="vh"> por mês</span></em></b></button>
    <button className="kpi" data-g="estab" onClick={() => store.select(p)}><small><span aria-hidden="true">Estab.</span><span className="vh">Estabilidade</span></small><b className={s.stab < 40 ? 'bad' : ''}><Num v={s.stab} f={nf} /></b></button>
    <button className="kpi" onClick={() => store.open('dip')}><small><span aria-hidden="true">Influ.</span><span className="vh">Influência{full ? ', cheia' : ''}</span></small><b className={full ? 'why' : ''}><Num v={s.pi} f={nf} /></b></button>
    <button className="kpi" data-g="vitoria" onClick={() => store.open('win')}><small>Vitória</small><b><Num v={best * 100} f={nf} />%</b></button>
    <button className="icon" onClick={() => store.open('menu')} aria-label="Menu"><Icon n="menu" /></button>
  </header>;
}
function Nav() {
  const { g, ui } = useStore(), p = g.s.player, w = warsOf(g, p).length, o = g.s.offers.length, it: [Panel, string, string][] = [['mil', 'Militar', 'mil'], ['eco', 'Economia', 'eco'], ['res', 'Recursos', 'res'], ['dip', 'Diplomacia', 'dip']];
  return <nav className="nav" aria-label="Painéis" ref={leaving}>{it.map(([k, n, i]) => <button key={k} aria-pressed={ui.panel === k} onClick={() => store.nav(ui.panel === k ? null : k)}><Icon n={i} /><span>{n}</span>{k === 'mil' && w > 0 && <i className="badge" aria-label={`${w} guerras`}>{w}</i>}</button>)}
    {prefs.clock === 'corrido' ? <PlayButton note={o ? `, ${o} propostas pendentes` : ''} /> : <button className="next" disabled={ui.busy} onClick={() => store.next()} aria-label={'Encerrar o mês' + (o ? `, ${o} propostas pendentes` : '')}><Icon n="next" /><span>{ui.busy ? 'Aguarde' : 'Mês'}</span></button>}</nav>;
}
/** Uma linha sob o topo: guerras, decisões e o próximo passo mais útil. */
function Strip() {
  const { g, ui, mapV } = useStore(), won = wonWars(g, g.s.player), fr = fronts(g).filter((f) => !won.some((w) => w.id === f.id)), me = g.s.c[g.s.player], o = g.s.offers.length, teach = (g.s.teach ?? 9) < 5, tip = useMemo(() => (teach && teachHint(g)) || advice(g), [g, mapV, g.s.month, teach]), rival = useMemo(() => race(g)[0], [g, mapV, g.s.month]), can = ready(g, g.s.player)[0], coal = useMemo(() => risk(g, g.s.player), [g, mapV, g.s.month]);
  if (ui.panel && !wide()) return null;
  return <div className="strip" role="group" aria-label="Situação">
    {ui.mode === 'recursos' && <button className="chipb" onClick={() => store.set({ mode: 'politico', dep: null })}>{ui.dep ? <DepIcon d={ui.dep} s={18} /> : null}{ui.dep ? DEP[ui.dep].name : 'Recursos'} no mapa <Icon n="x" s={16} /><span className="vh">Voltar ao mapa normal</span></button>}
    <span role="status" className="medal">{ui.medal && <button className="chipb" onClick={() => store.open('feats')}><Icon n="medal" s={18} />{ui.medal}</button>}</span>
    {won.map((w) => { const f = foeOf(w, g.s.player); return <button key={w.id} className="chipb hot" onClick={() => store.fate()}><Flag id={f} w={22} />Rendição {de(f)}: decida</button>; })}
    {o > 0 && <button data-g="oferta" className="chipb hot" onClick={() => store.open('report')}>{o === 1 ? '1 proposta' : `${o} propostas`}</button>}
    <UltChips go={focus} />
    {!g.s.teach && <GroupChip />}{!g.s.teach && <GeneralChip />}{!g.s.teach && <CouncilChip />}
    {fr.map((f) => <button key={f.id} data-g="guerra" className="chipb foe" onClick={() => { store.open('mil'); focus(f.foe); }}><Flag id={f.foe} w={22} />{f.to >= 0 ? `Você ocupa ${nf(f.to)}%` : `Perdeu ${nf(-f.to)}%`}<span className="vh"> na guerra contra {name(f.foe)}</span></button>)}
    {me.bond === 'vassal' && me.patron && <button className="chipb foe" onClick={() => store.open('dip')}><Flag id={me.patron} w={22} />Você é vassalo {de(me.patron)}</button>}
    {coal.level === 'high' && coal.heads.length > 0 && !attacked(g, g.s.player) && <button className="chipb foe" onClick={() => { store.open('mil'); store.set({ act: 'force' }); }}>Coalizão possível<span className="vh">: veja quem pode atacar</span></button>}
    {can && <button className="chipb" onClick={() => store.open('nations')}><Icon n="win" s={18} />{can.kind === 'province' ? 'Crie a província' : 'Funde'}: {can.name}</button>}
    {rival && rival.v >= 0.7 && !g.s.result && <button className="chipb foe" onClick={() => store.open('win')}><Flag id={rival.c} w={22} />{name(rival.c)}: {nf(rival.v * 100)}% da vitória</button>}
    {!g.s.teach && <DoctrineChip />}
    {(teach || (!fr.length && !won.length && !g.s.teach)) && <button data-g="dica" className={'chipb' + (ui.fresh ? ' glow' : '')} onClick={() => goTo(tip.go)}><Icon n={tip.icon} s={18} />{tip.txt}</button>}
    {!g.s.teach && <FocusChip />}
  </div>;
}
const goTo = (x: Go) => { if ('panel' in x) store.open(x.panel); else { store.visit(x.country, x.act ?? null); } };
/** Resumo curto do mês: não interrompe, e o toque leva ao relatório. */
function RecapBar() {
  const { g, ui } = useStore(), r = ui.recap; if (!r || ui.panel || ui.busy || ui.after.length) return null; const e = monthEvents(g).sort((a, b) => score(g, b) - score(g, a))[0];
  return <button className="recap" ref={leaving} key={g.s.month} onClick={() => store.open('report')}><span className="rl"><b className={r.cash < 0 ? 'bad' : 'good'}>{sgn(r.cash)} Cr</b>{r.fronts.slice(0, 2).map((f) => <span key={f.id}><Flag id={f.foe} w={20} /> <b className={f.to < f.from ? 'bad' : 'good'}>{sgn(f.to - f.from)}%</b></span>)}<span className="more">Relatório</span></span>{e && <small>{e.txt}</small>}</button>;
}
function Flash() { const { ui } = useStore(), f = ui.flash; return f ? <div className="flash" key={f.n} role="status"><Flag id={f.a} w={44} /><b>{f.txt}</b><Flag id={f.b} w={44} /></div> : null; }
function End() {
  const { g, ui } = useStore(), r = g.s.result, p = g.s.player, dead = !g.s.c[p].alive; if ((!r && !dead) || ui.seenResult || ui.panel === 'book') return null;
  const WAY = { economica: 'econômica', diplomatica: 'diplomática', militar: 'militar' }, by = dead ? g.s.t[p]?.owner ?? p : r!.who;
  return <div className="modal" ref={leaving} role="dialog" aria-modal="true" aria-labelledby="fim"><div><Flag id={by} w={96} /><h2 id="fim">{dead ? 'Seu país caiu' : r!.win ? 'O mundo é seu' : 'Outro chegou primeiro'}</h2><p>{dead ? `${name(p)} perdeu a independência em ${dateOf(g.s.month)}. O território está sob controle ${de(by)}.` : `${name(r!.who)} alcançou a vitória ${WAY[r!.path]} em ${dateOf(r!.m)}.`}</p><EndFeats /><button className="primary big" autoFocus onClick={() => store.open('book')}>Ler o livro desta partida</button><button className="ghost" onClick={() => store.quit()}>Nova partida</button>{!dead && <button className="ghost" onClick={() => { g.s.endless = true; store.set({ seenResult: true }); }}>Continuar jogando</button>}</div></div>;
}

export function App() {
  const { g, ui } = useStore(), [st, setSt] = useState<{ p: number; err?: string }>({ p: 0 }), [live, setLive] = useState(''), p = ui.panel, fallen = p === 'fate' ? wonWars(g, g.s.player)[0] : undefined;
  useEffect(() => { const f = () => { if (document.visibilityState === 'hidden' && store.ui.phase === 'play') store.finish(); if (document.visibilityState === 'hidden' && store.ui.phase === 'play') autosave(store.g.s, true); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useEffect(() => { if (ui.phase === 'play' && (!store.live || !ui.run || g.s.month % 12 === 0)) setLive(`${dateOf(g.s.month)}. Tesouro ${cr(g.s.c[g.s.player].treasury)} créditos.${g.s.offers.length ? ` ${g.s.offers.length} decisões pendentes.` : ''}`); }, [g.s.month, ui.phase]);
  useEffect(() => { const f = (e: Event) => focus((e as CustomEvent<string>).detail); addEventListener('wd-focus', f); return () => removeEventListener('wd-focus', f); }, []);
  const close = () => store.close();
  const body = p === 'eco' ? <EconomyPanel /> : p === 'res' ? <ResourcesPanel /> : p === 'mil' ? <MilitaryPanel key={ui.act ?? 'mil'} /> : p === 'dip' ? <DiplomacyPanel /> : p === 'hist' ? <HistoryPanel /> : p === 'win' ? <VictoryPanel /> : p === 'council' ? <CouncilPanel /> : p === 'dom' ? <DominionPanel /> : p === 'menu' ? <><div className="row"><button className="ghost" onClick={() => store.open('win')}><Icon n="win" s={18} /> Vitória</button><button className="ghost" onClick={() => store.open('dom')}><Icon n="home" s={18} /> Domínio</button><button className="ghost" onClick={() => store.open('nations')}><Icon n="layers" s={18} /> Nações</button><button className="ghost" onClick={() => store.open('focus')}><Icon n="next" s={18} /> Foco nacional</button><button className="ghost" onClick={() => store.open('grp')}><Icon n="people" s={18} /> Governo e povo</button><button className="ghost" onClick={() => store.open('doct')}><Icon n="fork" s={18} /> Doutrinas</button><button className="ghost" onClick={() => store.open('feats')}><Icon n="medal" s={18} /> Conquistas</button><button className="ghost" onClick={() => store.open('book')}><Icon n="book" s={18} /> Livro da partida</button><button className="ghost" onClick={() => store.open('hist')}><Icon n="hist" s={18} /> Histórico</button><button className="ghost" onClick={() => store.teach()}><Icon n="next" s={18} /> Primeiros passos</button><button className="ghost" onClick={() => store.open('set')}><Icon n="set" s={18} /> Ajustes</button></div><MenuPanel /></> : p === 'fate' ? <FatePanel /> : p === 'nations' ? <NationsPanel /> : p === 'set' ? <SettingsPanel /> : p === 'book' ? <BookPanel /> : p === 'grp' ? <GroupsPanel /> : p === 'doct' ? <DoctrinePanel /> : p === 'feats' ? <FeatsPanel /> : p === 'focus' ? <FocusPanel go={goTo} /> : p === 'report' ? <ReportPanel /> : p === 'lens' ? <LensPanel /> : p === 'list' ? <CountryList onPick={(id) => { store.select(id); focus(id); }} /> : p === 'country' && ui.sel ? <CountryPanel id={ui.sel} /> : null;
  return <div className={'app ' + ui.phase + (p || (ui.phase === 'start' && ui.sel) ? ' haspanel' : '') + (ui.phase === 'play' && prefs.clock === 'corrido' ? ' live' : '')}>
    <MapHost onState={setSt} /><GlobeHost map={st.p >= 1 ? map : null} />
    {st.p < 1 && <div className="load" role="status">{st.err ? <p>Não foi possível abrir o mapa. {st.err}. Recarregue a página.</p> : <><p>Abrindo o mapa</p><div className="bar amb"><i style={{ transform: `scaleX(${st.p})` }} /></div></>}</div>}
    {ui.phase === 'start' ? <><Start />{st.p >= 1 && <Tutor />}</> : <>
      <Top />
      <div className="tools" role="group" aria-label="Controles do mapa"><button className="icon" aria-label="Aproximar" onClick={() => map?.cam.glideZoom(1.7)}><Icon n="plus" /></button><button className="icon" aria-label="Afastar" onClick={() => map?.cam.glideZoom(1 / 1.7)}><Icon n="minus" /></button><button className="icon" aria-label="Centralizar no meu país" onClick={() => map?.focusOwner([g.s.player], pad())}><Icon n="home" /></button><button className="icon" aria-label="Buscar país na lista" onClick={() => store.open('list')}><Icon n="list" /></button><button className="icon" aria-label={`Modo do mapa: ${MODES.find((m) => m[0] === ui.mode)?.[1] ?? 'Votos'}`} onClick={() => store.open(p === 'lens' ? null : 'lens')}><Icon n="layers" /></button></div>
      <Strip />
      <RecapBar /><Tutor /><EndCard /><Flash />
      {body && <Sheet peek={p === 'country'} k={p + (ui.sel ?? '')} title={p === 'country' ? name(ui.sel!) : p === 'fate' && fallen ? `Rendição ${de(foeOf(fallen, g.s.player))}` : TITLE[p!]} flag={p === 'country' ? ui.sel! : undefined} onClose={close}>{body}</Sheet>}
      {prefs.clock === 'corrido' && <Clock />}<Nav /><End />
    </>}
    {ui.ambiguous && <div className="which" ref={leaving} role="dialog" aria-label="Qual país?"><h2>Qual país?</h2><ul>{ui.ambiguous.map((id, i) => <li key={id}><button autoFocus={i === 0} onClick={() => store.select(id)}><Flag id={id} w={32} />{name(id)}</button></li>)}</ul><button className="ghost" onClick={() => store.set({ ambiguous: null })}>Cancelar</button></div>}
    {ui.toast && <div className={'toast' + (ui.toast.bad ? ' badt' : '')} key={ui.toast.n} ref={leaving} role={ui.toast.bad ? 'alert' : undefined}><Icon n={ui.toast.bad ? 'x' : 'ok'} s={20} /><span>{ui.toast.txt}</span></div>}
    <div className="vh" role="status">{live}</div>
  </div>;
}
