// Qualidade gráfica do aparelho. Três níveis; no automático, começa pelo que o aparelho informa e desce se os quadros atrasarem.
export type Level = 0 | 1 | 2;
export interface Tier { dpr: number; pixels: number; margin: number; fx: number }
/** dpr e pixels: teto de nitidez da tela · margin: sobra desenhada em volta · fx: quadros por segundo dos efeitos com o mapa parado */
export const TIERS: Record<Level, Tier> = {
  0: { dpr: 2, pixels: 4.2e6, margin: 1.3, fx: 30 },
  1: { dpr: 1.5, pixels: 2.1e6, margin: 1.3, fx: 24 },
  2: { dpr: 1.25, pixels: 1.05e6, margin: 1.2, fx: 15 },
};
const KEY = 'wd-nivel';
interface Hints { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } }
const nav = navigator as Navigator & Hints;
/** Sem placa de vídeo, o navegador desenha tudo no processador. */
function software(): boolean {
  try { const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return true; const x = gl.getExtension('WEBGL_debug_renderer_info'), n = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; gl.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n); } catch { return false; }
}
function guess(): Level {
  try { const s = localStorage.getItem(KEY); if (s === '1' || s === '2') return +s as Level; } catch { /* sem armazenamento */ }
  const mem = nav.deviceMemory ?? 8, cpu = nav.hardwareConcurrency || 8;
  return mem <= 2 || cpu <= 2 || software() ? 2 : mem <= 4 || cpu <= 4 ? 1 : 0;
}
let auto = true, level: Level = 0; const subs = new Set<() => void>();
const apply = (l: Level) => { document.documentElement.classList.toggle('leve', l === 2); if (l !== level) { level = l; subs.forEach((f) => f()); } };
export const quality = {
  get level() { return level; }, get tier() { return TIERS[level]; },
  /** Conexão lenta ou economia de dados: baixa a versão menor das imagens. */
  get thrifty() { const c = nav.connection; return level === 2 || !!c?.saveData || /(^|-)[23]g$/.test(c?.effectiveType ?? ''); },
  set(mode: 'auto' | 'alta' | 'leve') { auto = mode === 'auto'; apply(mode === 'alta' ? 0 : mode === 'leve' ? 2 : guess()); },
  /** Chamado por quem mede atraso. Só desce, e o aparelho lembra na próxima visita. */
  drop() { if (!auto || level === 2) return; const l = (level + 1) as Level; try { localStorage.setItem(KEY, String(l)); } catch { /* sem armazenamento */ } apply(l); },
  on(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
