// Globo em órbita da tela inicial, no computador e no celular. Sem WebGL 2, o mapa de sempre continua ali.
import { useEffect, useRef, useState } from 'react';
import { C, name } from '../core/world';
import type { MapView } from '../map/MapView';
import type { Globe } from '../map/globe';
import { Flag } from './bits';
import { store, useStore } from './store';

const roomy = () => matchMedia('(min-width: 900px) and (min-height: 521px)').matches; // cabe a placa com o nome
export function GlobeHost({ map }: { map: MapView | null }) {
  const { g, ui } = useStore(), el = useRef<HTMLCanvasElement>(null), names = useRef<HTMLCanvasElement>(null), globe = useRef<Globe | null>(null), [on, setOn] = useState(false), [gone, setGone] = useState(false), start = ui.phase === 'start';
  const [live, setLive] = useState(false); // montado: do início até o fim do mergulho
  useEffect(() => { if (start && map) { setGone(false); setLive(true); } }, [start, map]);
  useEffect(() => {
    if (!live || !map || !el.current) return; let dead = false, x: Globe | null = null;
    import('../map/globe').then(async ({ Globe: G }) => {
      if (dead || !el.current || !names.current) return; const geo = map.geo;
      x = new G({ canvas: el.current, names: names.current, small: matchMedia('(pointer: coarse)').matches || innerWidth < 900, tagSel: !roomy(), geo, tags: geo.ids.filter((i) => C[i]).map((i) => { const b = geo.main[i]; return { id: i, text: name(i).toUpperCase(), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, w: b[2] - b[0] }; }), base: import.meta.env.BASE_URL, still: matchMedia('(prefers-reduced-motion: reduce)').matches, onPick: (ids) => { const o = [...new Set(ids.map((i) => store.g.s.t[i]?.owner).filter((i): i is string => !!i))]; if (o.length) store.select(o[0]); } });
      place(x); await x.load(); if (dead) return; globe.current = x; place(x); x.select(store.ui.sel, store.ui.sel ? store.g.d.own[store.ui.sel] : []); if (import.meta.env.DEV || location.hash === '#teste') Object.assign(window, { __globe: x }); setOn(true); map.sleep(true);
    }).catch((e) => { console.info('Globo indisponível, segue o mapa.', (e as Error).message); x?.destroy(); if (!dead) setLive(false); });
    return () => { dead = true; globe.current = null; x?.destroy(); map.sleep(false); setOn(false); };
  }, [live, map]);
  const place = (x: Globe) => { // o que sobra da tela entre o menu e a ficha
    let l = 0, r = innerWidth, b = innerHeight; for (const q of document.querySelectorAll<HTMLElement>('.app section.start, .app .sheet')) { const k = new DOMRect(q.offsetLeft, q.offsetTop, q.offsetWidth, q.offsetHeight); if (k.width > innerWidth * 0.8) b = Math.min(b, k.top); else if (k.left < 10) l = Math.max(l, k.right); else r = Math.min(r, k.left); }
    x.place({ x: l, y: 0, w: Math.max(120, r - l), h: Math.max(120, b) }, roomy() && store.ui.sel ? -54 : 0);
  };
  useEffect(() => { const x = globe.current; if (!x || !start) return; place(x); x.select(ui.sel, ui.sel ? g.d.own[ui.sel] : []); }, [on, ui.sel, start]);
  useEffect(() => { const f = () => { if (globe.current) place(globe.current); }; addEventListener('resize', f); addEventListener('wd-place', f); return () => { removeEventListener('resize', f); removeEventListener('wd-place', f); }; }, []);
  useEffect(() => { if (start || !live) return; map?.sleep(false); const end = () => { setGone(true); setTimeout(() => setLive(false), 650); }, x = globe.current; if (x) { x.land(end); const t = setTimeout(end, 1400); return () => clearTimeout(t); } setLive(false); }, [start]);
  if (!live) return null; const s = start ? ui.sel : null;
  return <div className={'globe' + (on ? ' on' : '') + (gone ? ' gone' : '')}><canvas ref={el} role="img" aria-label={s ? `Globo com ${name(s)} em destaque` : 'Globo terrestre girando. A lista de países oferece as mesmas escolhas.'} /><canvas ref={names} className="names" aria-hidden="true" />
    {on && s && <div className="plaque" key={s} aria-hidden="true"><Flag id={s} w={56} /><div><b>{name(s)}</b><small>{C[s]?.capital}</small></div></div>}</div>;
}
