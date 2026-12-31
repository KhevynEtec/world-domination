// Mapinha parado, para o livro da partida: usa os contornos já carregados pelo mapa.
import { type Geo, WORLD } from './geometry';
export interface MiniScene { mine: string[]; fresh: string[]; follow: string[]; off: string[] }
export const MINI = { sea: '#c9d2c4', land: '#e6d9b8', line: '#8d7a56', mine: '#a8741a', fresh: '#8f2417', follow: '#4f8a80' };
type Box = [number, number, number, number];
/** Enquadramento que cabe tudo o que o país teve no livro inteiro, para os capítulos serem comparáveis. */
export function frameOf(geo: Geo, ids: string[], ratio: number): Box {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const id of ids) { const b = geo.main[id] ?? geo.prov?.geo.main[id]; if (b) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); } }
  if (x0 > x1) return [0, 0, WORLD.w, WORLD.h]; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let w = Math.max(320, (x1 - x0) * 1.3), h = Math.max(320 / ratio, (y1 - y0) * 1.25); if (w / h < ratio) w = h * ratio; else h = w / ratio;
  const k = Math.min(1, WORLD.w / w); w *= k; h *= k; const X = Math.max(0, Math.min(WORLD.w - w, cx - w / 2)), Y = h >= WORLD.h ? (WORLD.h - h) / 2 : Math.max(0, Math.min(WORLD.h - h, cy - h / 2)); return [X, Y, w, h];
}
export function paintMini(el: HTMLCanvasElement, geo: Geo, s: MiniScene, [X, Y, w, h]: Box) {
  const c = el.getContext('2d'); if (!c) return; const k = el.width / w, L = geo.lod[0], P = geo.prov; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = MINI.sea; c.fillRect(0, 0, el.width, el.height); c.setTransform(k, 0, 0, k, -X * k, -Y * k); c.lineJoin = 'round';
  const seen = (id: string) => { const b = geo.bbox[id]; return b && b[2] > X && b[0] < X + w && b[3] > Y && b[1] < Y + h; }, path = (id: string) => L.paths[id] ?? P?.lod.paths[id];
  const fresh = new Set(s.fresh), px = (el.width / 340) / k; c.strokeStyle = MINI.line; c.lineWidth = 0.6 * px;
  for (const id of geo.ids) if (seen(id)) { c.fillStyle = MINI.land; c.fill(L.paths[id]); c.stroke(L.paths[id]); }
  const put = (id: string, col: string) => { const p = path(id); if (!p) return; c.fillStyle = col; c.fill(p); c.strokeStyle = '#3a2413'; c.lineWidth = 0.9 * px; c.stroke(p); const b = geo.main[id]; if (b && Math.max(b[2] - b[0], b[3] - b[1]) < 9 * px) { c.beginPath(); c.arc((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 4 * px, 0, 7); c.fill(); c.stroke(); } }; // país minúsculo vira um ponto
  for (const id of s.follow) put(id, MINI.follow); for (const id of s.mine) if (!fresh.has(id)) put(id, MINI.mine); for (const id of s.off) put(id, MINI.land); for (const id of s.fresh) put(id, MINI.fresh);
}
