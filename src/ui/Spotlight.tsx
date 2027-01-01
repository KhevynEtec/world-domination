// Spotlight: escurece a tela, abre uma janela no elemento indicado e põe uma caixa ao lado. Não conhece o tutorial.
// Segue o alvo quadro a quadro: serve para o que rola, entra com animação, muda de lugar ou ainda vai aparecer.
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { byKeys, calm, denied } from './motion';

export type Side = 'acima' | 'abaixo' | 'esquerda' | 'direita';
interface Props {
  /** Muda a cada passo: refaz a entrada da caixa. */
  id: string;
  /** Alvo, por seletor dentro do jogo. O primeiro que existir vale; se ele casar com vários, a janela envolve todos. */
  at: string[];
  /** fazer: só o alvo responde · ver: nada responde · livre: tudo responde */
  mode: 'fazer' | 'ver' | 'livre';
  label: string; prefer?: Side[]; soft?: boolean;
  /** O que a caixa não deve cobrir, quando é mais do que o alvo (um painel que o jogador precisa ler). */
  clear?: string; children: ReactNode;
}
const PAD = 6, GAP = 14, EDGE = 10, MOVE = 320;
const shown = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
const find = (at: string[]) => { for (const q of at) { const l = [...document.querySelectorAll(`.app ${q}`)].filter(shown); if (l.length) return l; } return []; };
/** Traz o alvo para a parte visível do painel dele, sem rolar a página. */
function reveal(el: Element) {
  const s = el.closest('.sheetb,.strip,section.start'); if (!s) return; const a = el.getBoundingClientRect(), b = s.getBoundingClientRect(), behavior = calm() ? 'auto' : 'smooth';
  const dy = a.top < b.top + 8 || a.height > b.height ? a.top - b.top - 12 : Math.max(0, a.bottom - b.bottom + 12), dx = a.left < b.left ? a.left - b.left - 12 : Math.max(0, a.right - b.right + 12);
  if (Math.abs(dy) > 1 || Math.abs(dx) > 1) s.scrollBy({ top: dy, left: dx, behavior });
}
export function Spotlight({ id, at, mode, label, prefer = ['acima', 'abaixo', 'esquerda', 'direita'], soft, clear, children }: Props) {
  const root = useRef<HTMLDivElement>(null), hole = useRef<HTMLDivElement>(null), card = useRef<HTMLElement>(null), now = useRef({ at, prefer, mode, clear }); now.current = { at, prefer, mode, clear };
  useLayoutEffect(() => {
    const R = root.current!, H = hole.current!, B = card.current!, W4 = [...R.querySelectorAll<HTMLElement>('.wall')]; let raf = 0, was = '', who: Element | undefined, still = 0, placed = false;
    const px = (e: HTMLElement, x: number, y: number, w: number, h: number) => { e.style.transform = `translate(${x}px,${y}px)`; e.style.width = `${Math.max(0, w)}px`; e.style.height = `${Math.max(0, h)}px`; };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop); const { at, prefer, mode, clear } = now.current, els = find(at), W = innerWidth, V = innerHeight;
      if (els[0] !== who) { who = els[0]; still = t + MOVE; if (who) { reveal(who); if (mode === 'fazer' && byKeys()) (who as HTMLElement).focus?.({ preventScroll: true }); } }
      let l = W, u = V, r = 0, b = 0; for (const e of els) { const q = e.getBoundingClientRect(); l = Math.min(l, q.left); u = Math.min(u, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
      const clip = who?.closest('.sheetb')?.getBoundingClientRect(); if (clip) { u = Math.max(u, clip.top); b = Math.min(b, clip.bottom); }
      const on = els.length > 0 && r > l && b > u; if (on) { l = Math.max(2, l - PAD); u = Math.max(2, u - PAD); r = Math.min(W - 2, r + PAD); b = Math.min(V - 2, b + PAD); } else { l = r = W / 2; u = b = V / 2; }
      const bw = B.offsetWidth, bh = B.offsetHeight, key = [l, u, r, b, bw, bh, W, V, on].map(Math.round as (x: unknown) => number).join(); if (key === was) return; was = key;
      R.classList.toggle('glide', placed && t < still); R.classList.toggle('none', !on); // desliza só ao trocar de alvo; depois acompanha sem atraso
      px(H, l, u, r - l, b - u);
      px(W4[0], 0, 0, W, u); px(W4[1], 0, b, W, V - b); px(W4[2], 0, u, l, b - u); px(W4[3], r, u, W - r, b - u); px(W4[4], l, u, r - l, b - u);
      const q = on && clear ? document.querySelector(`.app ${clear}`)?.getBoundingClientRect() : null; if (q) { l = Math.min(l, q.left); u = Math.min(u, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
      // caixa: o primeiro lado onde cabe inteira; se nenhum serve, o que menos cobre o alvo
      const cx = Math.min(W - EDGE - bw, Math.max(EDGE, (l + r - bw) / 2)), cy = Math.min(V - EDGE - bh, Math.max(EDGE, (u + b - bh) / 2));
      const spot: Record<Side, [number, number]> = { acima: [cx, u - GAP - bh], abaixo: [cx, b + GAP], esquerda: [l - GAP - bw, cy], direita: [r + GAP, cy] };
      const fits = ([x, y]: [number, number]) => x >= EDGE && y >= EDGE && x + bw <= W - EDGE && y + bh <= V - EDGE; let side: Side | undefined = on ? prefer.find((s) => fits(spot[s])) : undefined, [x, y] = side ? spot[side] : [cx, cy];
      if (on && !side) { let best = Infinity; for (const s of prefer) { const X = Math.min(W - EDGE - bw, Math.max(EDGE, spot[s][0])), Y = Math.min(V - EDGE - bh, Math.max(EDGE, spot[s][1])), o = Math.max(0, Math.min(r, X + bw) - Math.max(l, X)) * Math.max(0, Math.min(b, Y + bh) - Math.max(u, Y)); if (o < best) { best = o; x = X; y = Y; } } }
      B.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; B.dataset.side = side ?? '';
      placed = true;
    };
    loop(performance.now()); return () => cancelAnimationFrame(raf);
  }, []);
  const nudge = () => { denied(card.current); const r = hole.current?.querySelector('i'); if (r && !calm()) r.getAnimations().forEach((a) => { a.currentTime = 0; a.play(); }); };
  return <div className={`spot ${mode}${soft ? ' soft' : ''}`} ref={root}>
    <div className="hole" ref={hole} aria-hidden="true"><i key={id} /></div>
    {[0, 1, 2, 3, 4].map((i) => <div key={i} className="wall" aria-hidden="true" onPointerDown={nudge} />)}
    <aside className="guide" ref={card} aria-label={label}><div className="gin" key={id}>{children}</div></aside>
  </div>;
}
