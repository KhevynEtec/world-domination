// Câmera própria: gestos de toque, mouse, roda e teclado. Emite apenas "mudou" e "toque".
// x e y não têm limite: o mundo se repete, e quem desenha escolhe as cópias visíveis.
import { TILE, WORLD } from './geometry';
export interface Insets { top: number; right: number; bottom: number; left: number }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Camera {
  x = WORLD.w / 2; y = WORLD.h / 2; z = 0.4; w = 1; h = 1;
  onChange: () => void = () => {}; onTap: (wx: number, wy: number, sx: number, sy: number) => void = () => {};
  private ptr = new Map<number, { x: number; y: number }>(); private moved = 0; private vx = 0; private vy = 0; private last = 0;
  private anim = 0; private pinch = 0; private tapAt = 0; private down = { x: 0, y: 0 }; private off: (() => void)[] = [];
  constructor(private el: HTMLElement) {
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => { el.addEventListener(k, f, { passive: false }); this.off.push(() => el.removeEventListener(k, f)); };
    on('pointerdown', (e) => {
      if (e.button > 0) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ }
      this.stop(); this.ptr.set(e.pointerId, this.at(e));
      if (this.ptr.size === 1) { this.moved = 0; this.down = this.at(e); this.vx = this.vy = 0; } else { this.moved = 99; this.pinch = this.dist(); }
    });
    on('pointermove', (e) => {
      const p = this.ptr.get(e.pointerId); if (!p) return;
      const q = this.at(e), dx = q.x - p.x, dy = q.y - p.y;
      if (this.ptr.size === 1) {
        this.moved = Math.max(this.moved, Math.hypot(q.x - this.down.x, q.y - this.down.y));
        if (this.moved > 7) { const t = performance.now(), dt = Math.max(1, t - this.last); this.last = t; this.vx = 0.7 * this.vx + 0.3 * (dx / dt); this.vy = 0.7 * this.vy + 0.3 * (dy / dt); this.x -= dx / this.z; this.y -= dy / this.z; this.changed(); }
        this.ptr.set(e.pointerId, q);
      } else {
        const c0 = this.center(); this.ptr.set(e.pointerId, q); const c1 = this.center(), d = this.dist();
        this.x -= (c1.x - c0.x) / this.z; this.y -= (c1.y - c0.y) / this.z;
        if (this.pinch > 0 && d > 0) this.zoomAt(d / this.pinch, c1.x, c1.y); this.pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      if (!this.ptr.delete(e.pointerId)) return;
      if (this.ptr.size) { this.pinch = this.dist(); return; }
      if (e.type === 'pointercancel') return;
      if (this.moved <= 7) {
        const p = this.at(e), t = performance.now();
        if (t - this.tapAt < 280 && e.pointerType !== 'mouse') { this.tapAt = 0; this.glideZoom(2, p.x, p.y); return; }
        this.tapAt = t; const w = this.toWorld(p.x, p.y); this.onTap(w[0], w[1], p.x, p.y);
      } else if (performance.now() - this.last < 60 && !reduced()) this.inertia();
    };
    on('pointerup', up); on('pointercancel', up);
    on('wheel', (e) => { e.preventDefault(); this.stop(); const p = this.at(e); this.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y); });
    on('dblclick', (e) => { const p = this.at(e); this.glideZoom(2, p.x, p.y); });
    on('keydown', (e) => {
      const s = 70 / this.z, m: Record<string, () => void> = { ArrowLeft: () => (this.x -= s), ArrowRight: () => (this.x += s), ArrowUp: () => (this.y -= s), ArrowDown: () => (this.y += s), '+': () => this.zoomAt(1.4), '=': () => this.zoomAt(1.4), '-': () => this.zoomAt(1 / 1.4) };
      if (m[e.key]) { e.preventDefault(); this.stop(); m[e.key](); this.changed(); } else if (e.key === 'Enter') { const w = this.toWorld(this.w / 2, this.h / 2); this.onTap(w[0], w[1], this.w / 2, this.h / 2); }
    });
  }
  private at(e: MouseEvent) { const r = this.el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  private center() { let x = 0, y = 0; for (const p of this.ptr.values()) { x += p.x; y += p.y; } return { x: x / this.ptr.size, y: y / this.ptr.size }; }
  private dist() { const [a, b] = [...this.ptr.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }
  /** Afastado ao máximo cabe no máximo uma volta ao mundo na largura e uma e meia na altura. */
  get minZ() { return Math.max(this.w / TILE.w, this.h / (TILE.h * 1.5)); }
  /** Quanto somar a um ponto do mapa para cair na cópia que interessa: a mais próxima na horizontal; na vertical, a que está na tela ou a da câmera. */
  copy(x: number, y: number): [number, number] {
    const j = Math.round((this.y - y) / TILE.h), seen = Math.abs(y + j * TILE.h - this.y) < this.h / 2 / this.z;
    return [TILE.w * Math.round((this.x - x) / TILE.w), TILE.h * (seen ? j : Math.round((this.y - WORLD.h / 2) / TILE.h))];
  }
  toWorld(sx: number, sy: number): [number, number] { return [this.x + (sx - this.w / 2) / this.z, this.y + (sy - this.h / 2) / this.z]; }
  zoomAt(f: number, sx = this.w / 2, sy = this.h / 2) {
    const [wx, wy] = this.toWorld(sx, sy); this.z = Math.min(90, Math.max(this.minZ, this.z * f));
    this.x = wx - (sx - this.w / 2) / this.z; this.y = wy - (sy - this.h / 2) / this.z; this.changed();
  }
  glideZoom(f: number, sx = this.w / 2, sy = this.h / 2) { this.run(220, (k, pk) => this.zoomAt(Math.pow(f, k - pk), sx, sy)); }
  resize(w: number, h: number) { this.w = Math.max(1, w); this.h = Math.max(1, h); this.changed(); }
  private changed() {
    this.z = Math.min(90, Math.max(this.minZ, this.z));
    this.onChange();
  }
  stop() { cancelAnimationFrame(this.anim); this.anim = 0; }
  private run(ms: number, f: (k: number, prev: number) => void) {
    this.stop(); if (reduced()) { f(1, 0); return; }
    const t0 = performance.now(); let pk = 0;
    const step = (t: number) => { const u = Math.min(1, Math.max(0, (t - t0) / ms)), k = 1 - (1 - u) ** 3; f(k, pk); pk = k; this.anim = u < 1 ? requestAnimationFrame(step) : 0; };
    this.anim = requestAnimationFrame(step);
  }
  private inertia() {
    let t0 = performance.now(); const step = (t: number) => { const dt = Math.min(40, t - t0); t0 = t; this.x -= (this.vx * dt) / this.z; this.y -= (this.vy * dt) / this.z; const d = Math.exp(-dt / 260); this.vx *= d; this.vy *= d; this.changed(); this.anim = Math.hypot(this.vx, this.vy) > 0.02 ? requestAnimationFrame(step) : 0; };
    this.anim = requestAnimationFrame(step);
  }
  /** Enquadra uma caixa do mundo na área livre de painéis. */
  frame(b: [number, number, number, number], pad: Insets, instant = false, maxZ = 14) {
    const fw = Math.max(60, this.w - pad.left - pad.right), fh = Math.max(60, this.h - pad.top - pad.bottom);
    const z = Math.min(maxZ, Math.max(this.minZ, Math.min(fw / Math.max(4, b[2] - b[0]), fh / Math.max(4, b[3] - b[1])) * 0.72));
    const bx = (b[0] + b[2]) / 2, by = (b[1] + b[3]) / 2, go = this.copy(bx, by), x = bx + go[0] - (pad.left - pad.right) / 2 / z, y = by + go[1] - (pad.top - pad.bottom) / 2 / z;
    const a = { x: this.x, y: this.y, z: this.z }, set = (k: number) => { this.z = a.z * (z / a.z) ** k; const e = z === a.z ? k : (1 / a.z - 1 / this.z) / (1 / a.z - 1 / z || 1); const kk = Number.isFinite(e) ? e : k; this.x = a.x + (x - a.x) * kk; this.y = a.y + (y - a.y) * kk; this.changed(); };
    if (instant) { this.stop(); set(1); } else this.run(650, set);
  }
  destroy() { this.stop(); this.off.forEach((f) => f()); }
}
