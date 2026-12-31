// O livro da partida na tela, e a estante com os livros guardados neste aparelho.
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { BOOK_FROM, type Book, bookText, chronicle } from '../core/chronicle';
import { type Game, dateOf } from '../core/game';
import { C } from '../core/world';
import type { Geo } from '../map/geometry';
import { MINI, frameOf, paintMini } from '../map/mini';
import { flag, keep } from '../save/save';
import { Flag, Icon, nf, sgn } from './bits';
import { store, useStore } from './store';

const MAX = 12; type Kept = Book & { at: number };
const good = (b: Partial<Kept>) => !!b && typeof b.key === 'string' && !!C[b.who!] && typeof b.title === 'string' && Array.isArray(b.chapters) && Array.isArray(b.turns) && Array.isArray(b.last) && b.chapters.every((c) => Array.isArray(c?.text) && Array.isArray(c.econ) && !!c.scene && (['mine', 'fresh', 'follow', 'off'] as const).every((k) => Array.isArray(c.scene[k])));
let mem: Kept[] | null = null;
export const shelf = (): Kept[] => { if (!mem) { try { const l = JSON.parse(flag('livros') ?? '[]'); mem = Array.isArray(l) ? l.filter(good) : []; } catch { mem = []; } } return mem!; };
const write = (l: Kept[]) => { while (l.length && !keep('livros', JSON.stringify(l))) l.pop(); mem = l; if (!l.length) keep('livros', '[]'); }; // sem espaço: sai o mais antigo
/** Guarda (ou atualiza) o livro da partida. Partidas curtas não viram livro. */
export function bind(g: Game, least = 24) { if (g.s.month < least) return; const b = chronicle(g); if (b) write([{ ...b, at: Date.now() }, ...shelf().filter((x) => x.key !== b.key)].slice(0, MAX)); }

/** Contornos do mapa, quando ele terminar de abrir. */
export const atlas: { geo: () => Geo | null } = { geo: () => null };
function Mini({ b, i, box }: { b: Book; i: number; box: RefObject<HTMLElement | null> }) {
  const el = useRef<HTMLCanvasElement>(null), c = b.chapters[i], [n, retry] = useState(0);
  useEffect(() => {
    const geo = atlas.geo(), x = el.current; if (!x) return; if (!geo || (!geo.prov && n < 6)) { const t = setTimeout(() => retry(n + 1), 700); if (!geo) return () => clearTimeout(t); }
    const draw = () => { const w = Math.round(x.clientWidth * Math.min(2, devicePixelRatio)); if (!w || !geo) return; x.width = w; x.height = Math.round(w * 0.56); paintMini(x, geo, c.scene, frameOf(geo, [b.who, ...b.chapters.flatMap((y) => [...y.scene.mine, ...y.scene.follow])], 1 / 0.56)); };
    const io = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { io.disconnect(); draw(); } }, { rootMargin: '300px' }); io.observe(x); return () => io.disconnect(); // só desenha o que vai aparecer
  }, [b, c, n, box]);
  const s = c.scene; return <canvas ref={el} className="mini" role="img" aria-label={`Mapa em ${dateOf(c.to)}: ${s.mine.length} territórios seus, ${s.fresh.length} novos no capítulo, ${s.follow.length} países seguindo você`} />;
}
export function BookView({ b }: { b: Book }) {
  const box = useRef<HTMLElement>(null), [raw, setRaw] = useState(''), txt = () => bookText(b);
  const share = async () => { try { await navigator.clipboard.writeText(txt()); store.toast('História copiada'); } catch { setRaw(txt()); store.toast('Selecione e copie o texto no fim do livro', true); } };
  return <article className="book" ref={box}>
    <header><Flag id={b.who} w={72} /><h2>{b.title}</h2><p>{b.end}</p></header>
    <p className="key"><span><i style={{ background: MINI.mine }} />Seu</span><span><i style={{ background: MINI.fresh }} />Novo no capítulo</span><span><i style={{ background: MINI.follow }} />Segue você</span></p>
    {b.chapters.map((c, i) => <section key={c.n}><p className="num">Capítulo {c.n}</p><h3>{c.title}</h3><p className="span">{dateOf(c.from)} a {dateOf(c.to)}</p><Mini b={b} i={i} box={box} />
      {c.text.map((t, k) => <p key={k} className={k ? '' : 'first'}>{t}</p>)}
      <dl><div><dt>Economia</dt><dd>{nf(c.econ[1])} <small className={c.econ[1] < c.econ[0] ? 'bad' : 'good'}>{sgn((c.econ[1] / Math.max(1, c.econ[0]) - 1) * 100)}%</small></dd></div><div><dt>Estabilidade</dt><dd>{nf(c.stab)}</dd></div><div><dt>Países com você</dt><dd>{c.lands}</dd></div></dl></section>)}
    {b.turns.length > 0 && <section><h3>As viradas</h3><ol className="turns">{b.turns.map((t, i) => <li key={i}><b>{dateOf(t.m)}</b><span>{t.txt}</span></li>)}</ol></section>}
    <section><h3>Epílogo</h3>{b.last.map((t, i) => <p key={i}>{t}</p>)}</section>
    <button className="ghost" onClick={share}><Icon n="copy" s={18} /> Copiar a história em texto</button>{raw && <label className="field">Texto da história<textarea readOnly rows={5} value={raw} onFocus={(e) => e.target.select()} /></label>}
  </article>;
}
export function BookPanel() {
  const { g } = useStore(), b = useMemo(() => chronicle(g), [g, g.s.month]);
  return b ? <>{!g.s.result && g.s.c[g.s.player].alive && <p className="lead">A partida ainda não acabou, e o livro cresce com ela.</p>}<BookView b={b} /></> : <p className="lead">O livro começa a ser escrito no mês {BOOK_FROM}. Governe um pouco e volte aqui.</p>;
}
export function ShelfPanel() {
  const { g } = useStore(), [at, setAt] = useState<string | null>(null), [ask, setAsk] = useState<string | null>(null), l = shelf(), b = l.find((x) => x.key === at); void g;
  if (b) return <><button className="ghost" onClick={() => setAt(null)}>Voltar à estante</button><BookView b={b} /></>;
  return <><p className="lead">{l.length ? 'Cada partida vira um livro. Eles ficam neste aparelho, até os 12 mais recentes.' : 'Nenhum livro ainda. Governe por 2 anos ou mais, e a sua partida vira um livro aqui.'}</p>
    <ul className="shelf">{l.map((x) => <li key={x.key}><button className="tome" onClick={() => setAt(x.key)}><Flag id={x.who} w={40} /><span><b>{x.title}</b><small>{x.end}</small><small>{x.chapters.length} capítulos</small></span></button>
      {ask === x.key ? <div className="row"><button className="ghost danger" autoFocus onClick={() => { write(shelf().filter((y) => y.key !== x.key)); setAsk(null); }}>Apagar este livro</button><button className="ghost" onClick={() => setAsk(null)}>Manter</button></div> : <button className="icon" aria-label={`Apagar ${x.title}`} onClick={() => setAsk(x.key)}><Icon n="x" s={18} /></button>}</li>)}</ul></>;
}
