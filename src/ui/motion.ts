// Movimento da interface num lugar só: saídas, respostas ao toque e proteção contra toque duplo.
// Regra: a tela nova responde na hora. Quem sai vira uma cópia inerte que termina a animação por cima, sem atrasar nada.
// Durações, curvas e animações ficam em motion.css.

/** Sem movimento: pedido do aparelho ou gráficos no nível Leve. */
export const calm = () => document.documentElement.classList.contains('leve') || matchMedia('(prefers-reduced-motion: reduce)').matches;

let box: HTMLElement | null = null;
/** Camada das cópias e dos efeitos, fora do React e invisível para leitores de tela. */
const layer = () => { if (!box?.isConnected) { box = document.createElement('div'); box.className = 'ghosts'; box.inert = true; box.setAttribute('aria-hidden', 'true'); document.body.append(box); } return box; };
const gone = (el: HTMLElement, ms: number) => { const off = () => el.remove(); el.addEventListener('animationend', (e) => { if (e.target === el) off(); }); setTimeout(off, ms); };

let whole: Element | null = null; // a peça que sai por inteiro neste instante: o miolo dela não sai de novo
function ghost(el: HTMLElement) {
  if (calm() || document.hidden || whole?.contains(el)) return;
  whole = el; queueMicrotask(() => { whole = null; });
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
  const c = el.cloneNode(true) as HTMLElement, tops = [el, ...el.querySelectorAll('*')], copy = [c, ...c.querySelectorAll<HTMLElement>('*')], L = layer();
  while (L.childElementCount > 5) L.firstElementChild!.remove();
  c.classList.add('gh'); c.style.cssText += `;inset:auto;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;max-height:none;margin:0;translate:none;transform:none`;
  L.append(c);
  tops.forEach((a, i) => { const b = copy[i]; b.removeAttribute('id'); if (a.scrollTop) b.scrollTop = a.scrollTop; if (a instanceof HTMLCanvasElement && a.width) try { (b as HTMLCanvasElement).getContext('2d')?.drawImage(a, 0, 0); } catch { /* tela 3D não se copia */ } });
  gone(c, 420);
}
/** Use como `ref`: quando o React tirar o elemento, ele sai com animação em vez de sumir. */
export const leaving = (el: HTMLElement | null) => (el ? () => ghost(el) : undefined);

// ---------- resposta ao que o jogador fez ----------
let last: HTMLElement | null = null, keys = false, moved = -1e9;
/** O jogador está usando o teclado? */
export const byKeys = () => keys;
/** Avisa que a tela trocou: o segundo toque de um toque duplo não pode acertar o que apareceu embaixo. */
export const shifted = () => { moved = performance.now(); };
export function startMotion() {
  addEventListener('pointerdown', () => { keys = false; }, true); addEventListener('keydown', () => { keys = true; }, true);
  addEventListener('click', (e) => {
    if (e.detail > 1 && performance.now() - moved < 350) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    last = (e.target as Element | null)?.closest?.<HTMLElement>('button') ?? null;
  }, true);
}
/** Ordem aceita: um anel de latão parte do botão tocado. */
export function confirmed() {
  const r = last?.isConnected ? last.getBoundingClientRect() : null; if (!r?.width || calm()) return;
  const d = document.createElement('div'); d.className = 'stamp'; d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; layer().append(d); gone(d, 700);
}
/** Ordem recusada: o botão balança de leve. O motivo vai no aviso. */
export const denied = (el: HTMLElement | null = last) => { if (el?.isConnected && !calm()) el.animate([{ translate: '0' }, { translate: '-5px' }, { translate: '4px' }, { translate: '-2px' }, { translate: '0' }], { duration: 260, easing: 'ease-out' }); };
/** Quanto mudou, subindo do número e sumindo. */
export function floated(el: HTMLElement, txt: string, good: boolean) {
  const r = el.getBoundingClientRect(); if (!r.width || calm()) return;
  const d = document.createElement('b'); d.className = 'delta ' + (good ? 'up' : 'down'); d.textContent = txt; d.style.cssText = `left:${r.right}px;top:${r.bottom}px`; layer().append(d); gone(d, 1400);
}
