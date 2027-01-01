// Camada estática em Canvas 2D: cores, fronteiras com halo, ocupação, frentes com bandeiras e rótulos.
// É desenhada quando a câmera assenta ou o estado muda; entre isso, o Phaser só move a textura.
import { type Geo, type Line, hitProvince, inside, lines, nearby, toPath } from './geometry';
import { arcs, type Arc } from './names';
import { quality } from './quality';
import { COLORS, type MapModel, type MapWar } from './model';
export interface View { x0: number; y0: number; scale: number; w: number; h: number; css: number } // scale: px de tela física por px de mundo; css: zoom em px CSS
export interface Flags { img: CanvasImageSource; ix: Record<string, number> }
interface Cache { model: MapModel | null; borders: Path2D[]; coast: Path2D[]; halo: Record<string, Path2D>[]; fronts: Record<number, Line[]>[] }

/** Linha de frente reamostrada e suavizada: as bandeiras seguem uma faixa, não cada recorte da fronteira. */
function smooth(p: number[][], gap: number): number[][] {
  const q: number[][] = [p[0]]; let need = gap / 2;
  for (let i = 1; i < p.length && q.length < 2000; i++) { let [x, y] = p[i - 1]; let d = Math.hypot(p[i][0] - x, p[i][1] - y); while (d >= need && q.length < 2000) { x += ((p[i][0] - x) * need) / d; y += ((p[i][1] - y) * need) / d; q.push([x, y]); d = Math.hypot(p[i][0] - x, p[i][1] - y); need = gap / 2; } need -= d; }
  q.push(p[p.length - 1]);
  return q.map((_, i) => { const r = Math.min(4, i, q.length - 1 - i); let x = 0, y = 0; for (let k = i - r; k <= i + r; k++) { x += q[k][0]; y += q[k][1]; } return [x / (2 * r + 1), y / (2 * r + 1)]; });
}

/** Onda de avanço ou recuo: a mancha cresce a partir da frente, dentro de `clip`, do raio r0 ao r1. */
export interface Wave { country: Path2D; clip: Path2D | null; line: Path2D | null; pt: number[]; r0: number; r1: number; col: string; hatch: boolean; box: [number, number, number, number] }
const area = (b: number[]) => (b[2] - b[0]) * (b[3] - b[1]);
/** Zoom, em px por unidade de mapa, a partir do qual a frente mostra trincheiras. */
export const NEAR = 4;
const UNIT = ['M-6 5V0a2 2 0 1 1 3 0v5zM-1 6V1a2 2 0 1 1 3 0v5zM4 5V0a2 2 0 1 1 3 0v5z', 'M-8 5V1h4v-4h6v1.4h7v1.6h-7V1h5v4z', 'M-6 5V0a2 2 0 1 1 3 0v5zM-1 6V1a2 2 0 1 1 3 0v5zM4 5V0a2 2 0 1 1 3 0v5z', 'M-7 5l3-4 9-5 1 2-7 4a3 3 0 1 1-3 3z'].map((d) => new Path2D(d));
const HALO = [[17, 0.10], [11, 0.17], [6, 0.32]] as const;
export class PoliticalLayer {
  private names: Record<string, Arc> | null = null; private held = '';
  private cache: Cache = { model: null, borders: [], coast: [], halo: [], fronts: [] };
  private hatch: CanvasPattern | null = null; private depth: Record<number, number> = {}; private tmp = document.createElement('canvas');
  constructor(private geo: Geo, private flags: Flags) {}
  /** Ponto médio da frente (ou desembarque) de cada guerra, para rotas e fumaça. */
  anchors: Record<number, [number, number][]> = {};
  /** Países com alguma província cedida, e o dono de cada pedaço. */
  private cutOf(m: MapModel): Set<string> { return this.geo.prov ? new Set(Object.keys(m.ceded).map((q) => m.prov[q].of)) : new Set(); }
  private near = new Map<string, string | null>(); // vértice -> província mais próxima: a geometria não muda
  /** Província tocada: sempre que as divisas aparecem, ou quando ela mudou de dono. */
  tapped(t: string, x: number, y: number, css: number): string | null {
    const show = this.showsProvinces(t, css), m = this.cache.model; if (!show && !(m && this.cutOf(m).has(t))) return null;
    const q = hitProvince(this.geo, t, x, y); return q && (show || m!.ceded[q]) ? q : null;
  }
  /** Linhas entre donos. Em países divididos, cada trecho da fronteira pertence à província que está ali. */
  private edges(m: MapModel, l: number, test: (a: string | null, b: string | null, coast: boolean, ta: string, tb: string) => boolean): Line[] {
    const lod = this.geo.lod[l], o = m.owner, cut = this.cutOf(m), out = lines(lod, (a, b, c) => !cut.has(a) && !cut.has(b) && test(o[a], o[b], c, a, b)); if (!cut.size) return out;
    const pairs = new Map<string, [string, string]>(); lines(lod, (a, b) => { if (cut.has(a) || cut.has(b)) pairs.set(a + b, [a, b]); return false; });
    const at = (t: string, p: number[]) => { if (!cut.has(t)) return o[t]; const k = `${l}${t}${p[0]},${p[1]}`; let q = this.near.get(k); if (q === undefined) this.near.set(k, (q = hitProvince(this.geo, t, p[0], p[1]))); return (q && m.ceded[q]) || o[t]; };
    for (const [a, b] of pairs.values()) for (const ln of lines(lod, (x, y) => (x === a && y === b) || (x === b && y === a))) {
      let run: Line = [];
      for (let i = 1; i < ln.length; i++) { const mid = [(ln[i - 1][0] + ln[i][0]) / 2, (ln[i - 1][1] + ln[i][1]) / 2]; if (test(at(a, mid), at(b, mid), a === b, a, b)) { if (!run.length) run.push(ln[i - 1]); run.push(ln[i]); } else if (run.length) { out.push(run); run = []; } }
      if (run.length) out.push(run);
    }
    const P = this.geo.prov!, own = (q: string) => m.ceded[q] ?? o[m.prov[q].of];
    out.push(...lines(P.lod, (a, b, c) => !c && m.prov[a].of === m.prov[b].of && cut.has(m.prov[a].of) && own(a) !== own(b) && test(own(a), own(b), false, m.prov[a].of, m.prov[b].of)));
    return out;
  }
  /** Recorta o desenho à parte do território t que ainda é do dono dele. */
  private clipHome(ctx: CanvasRenderingContext2D, m: MapModel, t: string, L: number) {
    ctx.clip(this.geo.lod[L].paths[t], 'evenodd'); const b = this.geo.bbox[t];
    const out = new Path2D(); out.rect(b[0] - 9, b[1] - 9, b[2] - b[0] + 18, b[3] - b[1] + 18); for (const q in m.ceded) if (m.prov[q].of === t) out.addPath(this.geo.prov!.lod.paths[q]); ctx.clip(out, 'evenodd');
  }
  front(m: MapModel, w: MapWar, l: number): Line[] {
    const c = (this.cache.fronts[l] ??= {}); if (c[w.id]) return c[w.id];
    const P = this.geo.prov;
    if (P && w.occ?.held.length) { const has = new Set(w.occ.held), t = w.occ.loser; return (c[w.id] = lines(P.lod, (a, b, coast) => !coast && m.prov[a].of === t && m.prov[b].of === t && !m.ceded[a] && !m.ceded[b] && has.has(a) !== has.has(b))); }
    return (c[w.id] = w.land ? this.edges(m, l, (a, b, coast) => !coast && ((a === w.a && b === w.d) || (a === w.d && b === w.a))) : []);
  }
  setModel(m: MapModel) {
    const held = JSON.stringify([m.owner, m.ceded, !!this.geo.prov]); if (held !== this.held) { this.held = held; this.names = null; } // o nome só é recalculado quando a posse muda
    this.cache = { model: m, borders: this.cache.borders, coast: this.cache.coast, halo: [], fronts: [] }; this.anchors = {}; this.depth = {};
    for (const w of m.wars) {
      const ls = this.front(m, w, 0), pts = ls.flat(), target = w.bar >= 0 ? w.d : w.a, foe = w.bar >= 0 ? w.a : w.d;
      const terr = this.geo.ids.filter((i) => m.owner[i] === target), home = this.geo.main[target] ? target : terr[0];
      const occ = this.geo.prov && w.occ;
      if (occ && occ.held.length && pts.length < 2) { this.anchors[w.id] = [m.prov[occ.held[occ.held.length - 1]].at]; this.depth[w.id] = 0; continue; } // ilha ou país inteiro ocupado
      if (!home) { this.anchors[w.id] = [m.cap[target] ?? [0, 0]]; continue; }
      if (pts.length > 1) {
        const long = [...ls].sort((a, b) => b.length - a.length), an: [number, number][] = [];
        const all = long[0]; for (const k of [0.5, 0.18, 0.82]) an.push(all[Math.floor((all.length - 1) * k)]);
        this.anchors[w.id] = an;
      } else { // desembarque: ponto do litoral mais próximo da capital inimiga
        const c = nearby(m.cap[foe] ?? m.label[foe], this.geo.main[home]); let best = this.geo.outline[home][0], bd = 1e9;
        const mb = this.geo.main[home];
        for (const p of this.geo.outline[home]) { if (p[0] < mb[0] - 1 || p[0] > mb[2] + 1) continue; const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < bd) { bd = d; best = p; } }
        this.anchors[w.id] = [best];
      }
      let far = 4; const an = pts.length > 1 ? pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 24)) === 0) : this.anchors[w.id];
      const mb = this.geo.main[home];
      for (const p of this.geo.outline[home]) { if (p[0] < mb[0] - 1 || p[0] > mb[2] + 1 || p[1] < mb[1] - 1 || p[1] > mb[3] + 1) continue; let d = 1e9; for (const q of an) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); far = Math.max(far, d); }
      this.depth[w.id] = occ ? 0 : far;
    }
  }
  private paintOf(m: MapModel, winner: string, loser: string) { const rel = m.rel[winner] ?? 'neutral'; return { hatch: rel === 'enemy', col: rel === 'neutral' ? (m.rel[loser] === 'neutral' ? '#C9574A' : COLORS.enemy) : COLORS[rel] }; }
  /** Prepara a onda de uma guerra: por províncias (as que mudaram, a partir das que ficaram) ou por avanço, nos países sem divisão. */
  wave(m: MapModel, w: MapWar, ids: string[] | null, base: string[], from: number, to: number): Wave | null {
    const loser = to + from >= 0 ? w.d : w.a, winner = loser === w.d ? w.a : w.d, P = this.geo.prov, L = 0, lod = this.geo.lod[this.geo.lod[1] ? 1 : 0], look = this.paintOf(m, winner, loser), foe = nearby(m.cap[winner] ?? m.label[winner], m.cap[loser] ?? m.label[loser]);
    const natl = () => this.edges(m, L, (a, b, c) => !c && ((a === w.a && b === w.d) || (a === w.d && b === w.a)));
    if (ids && P) {
      const I = new Set(ids), B = new Set(base); let ls = lines(P.lod, (a, b, c) => !c && ((I.has(a) && B.has(b)) || (I.has(b) && B.has(a)))); if (!ls.length && !base.length && w.land) ls = natl();
      const out = ids.flatMap((i) => P.geo.outline[i]), pt = out.reduce((a, b) => (Math.hypot(b[0] - foe[0], b[1] - foe[1]) < Math.hypot(a[0] - foe[0], a[1] - foe[1]) ? b : a)), all = ls.length ? ls.flat() : [pt], src = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 40)) === 0);
      let R = 2; for (const p of out) { let d = 1e9; for (const q of src) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); R = Math.max(R, d); }
      const clip = new Path2D(), box: Wave['box'] = [1e9, 1e9, -1e9, -1e9]; for (const i of ids) { clip.addPath(P.lod.paths[i]); const b = P.geo.bbox[i]; box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]); }
      return { country: lod.paths[loser], clip, line: ls.length ? toPath(ls) : null, pt, r0: from, r1: to ? R * 1.04 : 0, col: look.col, hatch: look.hatch, box, ...(from ? { r0: R * 1.04 } : {}) };
    }
    const depth = this.depth[w.id], an = this.anchors[w.id]; if (!depth || !an) return null;
    const ls = w.land ? natl() : [], k = (b: number) => depth * Math.min(1, Math.abs(b) / 96), country = new Path2D(), box: Wave['box'] = [1e9, 1e9, -1e9, -1e9];
    for (const i of this.geo.ids) if (m.owner[i] === loser) { country.addPath(lod.paths[i]); const b = this.geo.main[i]; box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]); }
    return { country, clip: null, line: ls.length ? toPath(ls) : null, pt: an[0], r0: k(from), r1: k(to), col: look.col, hatch: look.hatch, box };
  }
  /** Conquista: a cor do novo dono entra pela divisa com o que ele já tinha e cobre o território. */
  flood(m: MapModel, to: string, terr: string[], provs: string[]): Wave | null {
    const lod = this.geo.lod[this.geo.lod[1] ? 1 : 0], P = this.geo.prov, L0 = this.geo.lod[0], country = new Path2D(), box: Wave['box'] = [1e9, 1e9, -1e9, -1e9], out: number[][] = [], grow = (b: number[], o: number[][]) => { box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]); out.push(...o); };
    for (const t of terr) { country.addPath(lod.paths[t]); grow(this.geo.main[t], this.geo.outline[t]); } for (const q of P ? provs : []) { country.addPath(P!.lod.paths[q]); grow(P!.geo.bbox[q], P!.geo.outline[q]); } if (!out.length) return null;
    const T = new Set(terr), Q = new Set(provs), mine = (t: string) => m.owner[t] === to && !T.has(t);
    let ls = lines(L0, (a, b, c) => !c && ((T.has(a) && mine(b)) || (T.has(b) && mine(a)))); if (P && Q.size) { ls = ls.concat(lines(P.lod, (a, b, c) => !c && Q.has(a) !== Q.has(b) && (m.ceded[Q.has(a) ? b : a] ?? m.owner[m.prov[Q.has(a) ? b : a].of]) === to)); if (!ls.length) { const of = new Set(provs.map((q) => m.prov[q].of)); ls = lines(L0, (a, b, c) => !c && ((of.has(a) && mine(b)) || (of.has(b) && mine(a)))); } }
    const from = nearby(m.cap[to] ?? m.label[to] ?? out[0], out[0]), pt = out.reduce((a, b) => (Math.hypot(b[0] - from[0], b[1] - from[1]) < Math.hypot(a[0] - from[0], a[1] - from[1]) ? b : a)), all = ls.length ? ls.flat() : [pt], src = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 40)) === 0);
    let R = 3; for (const p of out) { if (p[0] < box[0] || p[0] > box[2] || p[1] < box[1] || p[1] > box[3]) continue; let d = 1e9; for (const q of src) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); R = Math.max(R, d); }
    const f = m.fill[to]; return { country, clip: null, line: ls.length ? toPath(ls) : null, pt, r0: 0, r1: R * 1.05, col: f && f[1] > 0.1 ? f[0] : COLORS[m.rel[to] ?? 'neutral'], hatch: m.rel[to] === 'enemy', box };
  }
  /** Um quadro da onda, numa tela pequena: um traço grosso recortado, sem redesenhar o mapa. */
  drawWave(ctx: CanvasRenderingContext2D, q: Wave, u: number, x0: number, y0: number, s: number) {
    const W = ctx.canvas.width, H = ctx.canvas.height, r = q.r0 + (q.r1 - q.r0) * u, px = 1 / s; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); if (r <= 0) return;
    ctx.save(); ctx.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); ctx.clip(q.country, 'evenodd'); if (q.clip) ctx.clip(q.clip); ctx.lineCap = ctx.lineJoin = 'round';
    const blot = (R: number, c: string) => { ctx.strokeStyle = ctx.fillStyle = c; if (q.line) { ctx.lineWidth = R * 2; ctx.stroke(q.line); } else { ctx.beginPath(); ctx.arc(q.pt[0], q.pt[1], R, 0, 7); ctx.fill(); } };
    blot(r + 5 * px, 'rgba(255,220,150,.45)'); blot(r + 2 * px, '#fff'); ctx.globalCompositeOperation = 'destination-out'; blot(r, '#000'); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.66; blot(r, q.col); ctx.globalAlpha = 1;
    const pat = q.hatch && this.pattern(ctx); if (pat) { ctx.globalCompositeOperation = 'source-atop'; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
  private pattern(ctx: CanvasRenderingContext2D) {
    if (this.hatch) return this.hatch;
    const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d')!; x.strokeStyle = 'rgba(255,235,225,.33)'; x.lineWidth = 2.2;
    x.beginPath(); for (const o of [-12, 0, 12]) { x.moveTo(o, 12); x.lineTo(o + 12, 0); } x.stroke(); return (this.hatch = ctx.createPattern(c, 'repeat'));
  }
  flag(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number) {
    const i = this.flags.ix[this.cache.model?.flag[id] ?? id] ?? this.flags.ix[id]; if (i === undefined) return; const h = w * 0.75;
    ctx.fillStyle = 'rgba(4,8,14,.85)'; ctx.fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
    ctx.drawImage(this.flags.img, (i % 16) * 96, Math.floor(i / 16) * 72, 96, 72, x - w / 2, y - h / 2, w, h);
  }
  /** Desenha uma cópia do mundo por cima do que já está na tela: quem chama limpa antes. */
  draw(ctx: CanvasRenderingContext2D, v: View) {
    const m = this.cache.model; if (!m) return;
    const L = v.css > 1.6 && this.geo.lod[1] ? 1 : 0, lod = this.geo.lod[L], S = v.scale, px = S / v.css; // px: pixels físicos por px CSS
    const world = () => ctx.setTransform(S, 0, 0, S, -v.x0 * S, -v.y0 * S), screen = () => ctx.setTransform(1, 0, 0, 1, 0, 0);
    const vx1 = v.x0 + v.w / S, vy1 = v.y0 + v.h / S, u = px / S; // u: 1 px CSS em unidades de mundo
    const vis = (id: string) => { const b = this.geo.bbox[id]; return b[2] > v.x0 && b[0] < vx1 && b[3] > v.y0 && b[1] < vy1; };
    const ids = this.geo.ids.filter(vis); if (!ids.length) return;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; world();
    const cut = this.cutOf(m), P = this.geo.prov, gone = P ? Object.keys(m.ceded).filter((q) => ids.includes(m.prov[q].of)) : [];
    /** Pinta territórios e províncias cedidas, cada um com a regra do seu dono. */
    const paint = (f: (owner: string, path: Path2D) => void) => {
      for (const id of ids) { const o = m.owner[id]; if (!o) continue; if (!cut.has(id)) { f(o, lod.paths[id]); continue; } ctx.save(); this.clipHome(ctx, m, id, L); f(o, lod.paths[id]); ctx.restore(); }
      for (const q of gone) { ctx.save(); ctx.clip(lod.paths[m.prov[q].of], 'evenodd'); f(m.ceded[q], P!.lod.paths[q]); ctx.restore(); }
    };
    paint((o, path) => { const f = m.fill[o]; if (!f || f[1] <= 0) return; ctx.globalAlpha = f[1]; ctx.fillStyle = f[0]; ctx.fill(path, 'evenodd'); });
    ctx.globalAlpha = 1;
    // hachura dos adversários (não depender só de cor)
    const pat = this.pattern(ctx);
    if (pat) paint((o, path) => { if (m.rel[o] !== 'enemy') return; ctx.save(); ctx.clip(path, 'evenodd'); screen(); ctx.fillStyle = pat; ctx.fillRect(0, 0, v.w, v.h); ctx.restore(); });
    // fronteiras comuns
    if (gone.length) { const p = toPath(lines(P!.lod, (a, b, c) => !c && m.prov[a].of === m.prov[b].of && (m.ceded[a] ?? 0) !== (m.ceded[b] ?? 0))); ctx.strokeStyle = 'rgba(5,10,16,.7)'; ctx.lineWidth = 3 * u; ctx.stroke(p); ctx.strokeStyle = 'rgba(240,244,248,.8)'; ctx.lineWidth = 1.1 * u; ctx.stroke(p); }
    const bd = (this.cache.borders[L] ??= toPath(lines(lod, (_a, _b, c) => !c))), co = (this.cache.coast[L] ??= toPath(lines(lod, (_a, _b, c) => c)));
    ctx.strokeStyle = 'rgba(40,24,10,.62)'; ctx.lineWidth = 2.2 * u; ctx.stroke(bd);
    ctx.strokeStyle = 'rgba(255,240,208,.30)'; ctx.lineWidth = 0.8 * u; ctx.stroke(bd);
    ctx.strokeStyle = 'rgba(30,18,8,.75)'; ctx.lineWidth = 0.7 * u; ctx.stroke(co);
    this.provinces(ctx, v, m, L, ids, u);
    this.occupation(ctx, v, m, L, world);
    // halo dos blocos
    const cls = (o: string | null) => (o ? m.rel[o] : 'neutral');
    const halo = (this.cache.halo[L] ??= {});
    for (const k of ['ally', 'client', 'self', 'enemy'] as const) {
      const grp = (o: string | null) => (k === 'enemy' || k === 'ally' ? (cls(o) === k ? o : null) : cls(o) === k);
      const p = (halo[k] ??= toPath(this.edges(m, L, (a, b, c) => (c ? cls(a) === k : (cls(a) === k || cls(b) === k) && grp(a) !== grp(b)))));
      const col = COLORS[k], g = k === 'self' || k === 'enemy' ? 1 : 0.62, z = Math.min(1.25, 0.6 + v.css / 4);
      ctx.strokeStyle = col;
      for (const [w, a] of quality.level === 2 ? HALO.slice(1) : HALO) { ctx.globalAlpha = a * g; ctx.lineWidth = w * u * z; ctx.stroke(p); }
      ctx.globalAlpha = 1;
      if (k === 'enemy') ctx.setLineDash([6 * u, 3.5 * u]);
      ctx.strokeStyle = k === 'ally' ? '#DDF6F3' : k === 'client' ? '#F7E3B5' : '#FFFFFF'; ctx.lineWidth = (k === 'self' ? 2 : 1.4) * u; ctx.stroke(p); ctx.setLineDash([]);
    }
    if (m.selected) {
      const sel = m.selected, p = toPath(this.edges(m, L, (a, b, c, t) => (c ? a === sel || (t === sel && m.owner[t] !== t) : (a === sel) !== (b === sel))));
      ctx.strokeStyle = 'rgba(244,239,228,.28)'; ctx.lineWidth = 9 * u; ctx.stroke(p); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6 * u; ctx.stroke(p); ctx.strokeStyle = '#081420'; ctx.lineWidth = 0.9 * u; ctx.stroke(p);
    }
    screen();
    this.fronts(ctx, v, m, px);
    this.labels(ctx, v, m, px, ids); this.deposits(ctx, v, m, px, ids);
  }
  private icons: Record<string, Path2D> = {};
  /** Jazidas sob o nome do país: até três ícones, só onde cabem. */
  private deposits(ctx: CanvasRenderingContext2D, v: View, m: MapModel, px: number, ids: string[]) {
    const S = v.scale, done: number[][] = [], R = 9 * px;
    const near = new Set(ids.filter((i) => this.showsProvinces(i, v.css) && this.geo.prov!.of[i].some((q) => m.spots[q]?.length)));
    for (const t of near) for (const q of this.geo.prov!.of[t]) { const l = m.spots[q], b = this.geo.prov!.geo.main[q]; if (!l?.length || !b) continue; this.gems(ctx, l.slice(0, (b[2] - b[0]) * v.css > 46 ? 3 : 1), ((b[0] + b[2]) / 2 - v.x0) * S, ((b[1] + b[3]) / 2 - v.y0) * S + 13 * px, R * 0.9, px); }
    for (const id of ids.filter((i) => m.marks[i]?.length && !near.has(i)).sort((a, b) => (m.weight[b] ?? 0) - (m.weight[a] ?? 0))) {
      const l = m.marks[id], b = this.geo.main[id], x = (m.label[id][0] - v.x0) * S, y = (m.label[id][1] - v.y0) * S + ((b[3] - b[1]) * v.css > 26 ? 19 * px : 0), hw = l.length * R * 1.1;
      if (m.selected !== id && ((b[2] - b[0]) * v.css < 13 || done.some((q) => Math.abs(q[0] - x) < q[2] + hw && Math.abs(q[1] - y) < R * 2.1))) continue; done.push([x, y, hw]);
      this.gems(ctx, l, x, y, R, px);
    }
  }
  private gems(ctx: CanvasRenderingContext2D, l: { p: string; c: string }[], x: number, y: number, R: number, px: number) {
      l.forEach((k, i) => { const cx = x + (i - (l.length - 1) / 2) * R * 2.15; ctx.fillStyle = 'rgba(8,16,26,.92)'; ctx.strokeStyle = k.c; ctx.lineWidth = 1.3 * px; ctx.beginPath(); ctx.arc(cx, y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.save(); ctx.translate(cx - R * 0.66, y - R * 0.66); ctx.scale((R * 1.32) / 24, (R * 1.32) / 24); ctx.fillStyle = k.c; ctx.fill((this.icons[k.p] ??= new Path2D(k.p)), 'evenodd'); ctx.restore(); });
  }
  /** Divisas aparecem quando o país ocupa boa parte da tela; recortadas pelo contorno dele. */
  showsProvinces(id: string, css: number) { const b = this.geo.main[id]; return !!this.geo.prov?.of[id] && (b[2] - b[0]) * css > 210; }
  private provinces(ctx: CanvasRenderingContext2D, v: View, m: MapModel, L: number, ids: string[], u: number) {
    const P = this.geo.prov; if (!P) return;
    for (const id of ids) {
      const sel = m.provSel && m.prov[m.provSel]?.of === id ? m.provSel : null; if (!sel && !this.showsProvinces(id, v.css)) continue;
      ctx.save(); ctx.clip(this.geo.lod[L].paths[id], 'evenodd');
      if (this.showsProvinces(id, v.css)) { ctx.strokeStyle = 'rgba(5,10,16,.42)'; ctx.lineWidth = 2 * u; ctx.stroke(P.inner[id]); ctx.strokeStyle = 'rgba(240,244,248,.5)'; ctx.lineWidth = 0.7 * u; ctx.stroke(P.inner[id]); }
      if (sel) { const p = P.lod.paths[sel]; ctx.fillStyle = 'rgba(255,255,255,.26)'; ctx.fill(p, 'evenodd'); ctx.strokeStyle = '#081420'; ctx.lineWidth = 4.4 * u; ctx.stroke(p); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2 * u; ctx.stroke(p); }
      ctx.restore();
    }
  }
  /** Províncias ocupadas com a cor de quem tomou; a próxima, em disputa, com listras. */
  private taken(ctx: CanvasRenderingContext2D, v: View, m: MapModel, w: MapWar, L: number) {
    const P = this.geo.prov!, { loser, held, next, p } = w.occ!, winner = loser === w.d ? w.a : w.d, rel = m.rel[winner] ?? 'neutral', col = rel === 'neutral' ? (m.rel[loser] === 'neutral' ? '#C9574A' : COLORS.enemy) : COLORS[rel], u = 1 / v.css;
    const all = new Path2D(); for (const id of held) all.addPath(P.lod.paths[id]);
    const stripes = (path: Path2D) => { const pat = this.pattern(ctx); if (!pat) return; ctx.save(); ctx.clip(path, 'evenodd'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = pat; ctx.fillRect(0, 0, v.w, v.h); ctx.restore(); };
    ctx.save(); if (this.cutOf(m).has(loser)) this.clipHome(ctx, m, loser, L); else ctx.clip(this.geo.lod[L].paths[loser], 'evenodd');
    // o país invadido pode estar hachurado como inimigo: a cor de quem tomou cobre a hachura
    if (held.length) { ctx.globalAlpha = 0.88; ctx.fillStyle = col; for (const id of held) ctx.fill(P.lod.paths[id], 'evenodd'); ctx.globalAlpha = 1; if (rel === 'enemy') stripes(all); ctx.strokeStyle = 'rgba(5,10,16,.5)'; ctx.lineWidth = 1.1 * u; for (const id of held) ctx.stroke(P.lod.paths[id]); }
    for (const id of w.occ!.siege) { const q = P.lod.paths[id]; ctx.save(); ctx.clip(q, 'evenodd'); ctx.fillStyle = 'rgba(8,12,18,.5)'; ctx.fill(q, 'evenodd'); ctx.strokeStyle = col; ctx.lineWidth = 9 * u; ctx.stroke(q); ctx.setLineDash([4 * u, 4 * u]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * u; ctx.stroke(q); ctx.restore(); } // cercadas: escuras, com o anel por dentro
    if (next && p > 0.02) { const q = P.lod.paths[next]; ctx.globalAlpha = 0.2 + 0.35 * p; ctx.fillStyle = col; ctx.fill(q, 'evenodd'); ctx.globalAlpha = 1; stripes(q); ctx.setLineDash([5 * u, 3 * u]); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5 * u; ctx.stroke(q); }
    ctx.restore();
  }
  private occupation(ctx: CanvasRenderingContext2D, v: View, m: MapModel, L: number, world: () => void) {
    for (const w of m.wars) {
      if (!w.active || Math.abs(w.bar) < 2) continue;
      if (w.occ && this.geo.prov) { this.taken(ctx, v, m, w, L); continue; }
      const loser = w.bar >= 0 ? w.d : w.a, winner = w.bar >= 0 ? w.a : w.d, depth = (this.depth[w.id] ?? 10) * Math.min(1, Math.abs(w.bar) / 96), ls = this.front(m, w, L);
      const t = this.tmp; if (t.width !== v.w || t.height !== v.h) { t.width = v.w; t.height = v.h; }
      const x = t.getContext('2d')!, S = v.scale, u = 1 / v.css; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, t.width, t.height); x.setTransform(S, 0, 0, S, -v.x0 * S, -v.y0 * S);
      x.lineCap = 'round'; x.lineJoin = 'round';
      const shape = (r: number, c: string) => { x.strokeStyle = c; x.fillStyle = c; if (ls.length) { x.lineWidth = r * 2; x.stroke(toPath(ls)); } else { const a = this.anchors[w.id][0]; x.beginPath(); x.arc(a[0], a[1], r, 0, 7); x.fill(); } };
      const rel = m.rel[winner] ?? 'neutral', col = rel === 'neutral' ? (m.rel[loser] === 'neutral' ? '#C9574A' : COLORS.enemy) : COLORS[rel];
      shape(depth + 1.6 * u, 'rgba(255,255,255,.95)'); x.globalCompositeOperation = 'destination-out'; shape(depth, '#000'); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.8; shape(depth, col); x.globalAlpha = 1;
      const pat = this.pattern(x); if (pat && rel === 'enemy') { x.globalCompositeOperation = 'source-atop'; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = pat; x.fillRect(0, 0, t.width, t.height); }
      x.globalCompositeOperation = 'source-over';
      ctx.save(); const clip = new Path2D(); for (const id of this.geo.ids) if (m.owner[id] === loser) clip.addPath(this.geo.lod[L].paths[id]);
      ctx.clip(clip, 'evenodd'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(t, 0, 0); ctx.restore(); world();
    }
  }
  private fronts(ctx: CanvasRenderingContext2D, v: View, m: MapModel, px: number) {
    const S = v.scale, sx = (p: number[]) => [(p[0] - v.x0) * S, (p[1] - v.y0) * S];
    const L = v.css > 1.6 && this.geo.lod[1] ? 1 : 0;
    for (const w of m.wars) if (w.ring && (w.mine || v.css > 1.5)) { // capital cercada: anel de setas para dentro
      const c = m.cap[w.bar >= 0 ? w.d : w.a]; if (!c) continue; const [x, y] = sx(c), R = Math.max(15, Math.min(34, v.css * 5)) * px; ctx.strokeStyle = 'rgba(5,9,15,.9)'; ctx.lineWidth = 5 * px; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke(); ctx.strokeStyle = '#FFD98A'; ctx.lineWidth = 2.4 * px; ctx.setLineDash([6 * px, 4 * px]); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#FFD98A';
      for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283 + 0.5, k = Math.cos(t), n = Math.sin(t), q = (a: number, b: number) => [x + k * a - n * b, y + n * a + k * b] as const; ctx.beginPath(); ctx.moveTo(...q(R - 7 * px, 0)); ctx.lineTo(...q(R + 3 * px, 4.5 * px)); ctx.lineTo(...q(R + 3 * px, -4.5 * px)); ctx.fill(); }
    }
    for (const w of [...m.wars].sort((a, b) => +a.mine - +b.mine)) {
      const fw = (w.mine ? Math.min(18, 12 + v.css * 0.5) : Math.min(13, 8.5 + v.css * 0.5)) * px, gap = fw * 1.12;
      if (!w.mine && v.css < 3) { const a = sx(this.anchors[w.id][0]); if (a[0] > -40 && a[1] > -40 && a[0] < v.w + 40 && a[1] < v.h + 40) { this.flag(ctx, w.a, a[0] - 6.5 * px, a[1], 11 * px); this.flag(ctx, w.d, a[0] + 6.5 * px, a[1], 11 * px); } continue; } // guerra alheia de longe: um par basta
      const depth = (this.depth[w.id] ?? 0) * Math.min(1, Math.abs(w.bar) / 96) * S * (w.active ? 1 : 0), cut = this.cutOf(m), owns = (id: string, x: number, y: number) => this.geo.ids.some((i) => (m.owner[i] === id || cut.has(i)) && x > this.geo.bbox[i][0] - 1 && x < this.geo.bbox[i][2] + 1 && inside(this.geo.lod[L].paths[i], x, y) && (!cut.has(i) || ((m.ceded[hitProvince(this.geo, i, x, y) ?? ''] ?? m.owner[i]) === id)));
      const near = v.css >= NEAR && w.active, digs: number[][] = [];
      const P = this.geo.prov, occ = P && w.occ?.held.length ? w.occ : null, held = occ ? occ.held.map((i) => P!.lod.paths[i]) : [];
      const dSide = (x: number, y: number) => { if (!occ) return owns(w.d, x, y); const free = owns(occ.loser, x, y) && !held.some((h) => inside(h, x, y)); return occ.loser === w.d ? free : !free; }; // de que lado da frente está o defensor
      const placed: number[][] = [], seen: Record<string, number> = {}, put = (id: string, x: number, y: number, sz: number) => { if (x < -fw || y < -fw || x > v.w + fw || y > v.h + fw) return; for (const q of placed) if (Math.abs(q[0] - x) < gap * 0.92 && Math.abs(q[1] - y) < gap * 0.7) return; placed.push([x, y]); const n = (seen[id] = (seen[id] ?? 0) + 1), h = w.with[id] ?? []; const who = h.length && n % 2 === 0 ? h[(n / 2 - 1) % h.length] : id; if (near && n % 5 !== 1) { units.push([who, x, y, sz, n]); return; } this.flag(ctx, who, x, y, sz); }, units: [string, number, number, number, number][] = []; // aliados dividem a frente com o líder
      const rows = (f: number) => Math.max(1, Math.min(2, Math.round(0.6 + Math.log10(1 + f) * 0.85)));
      const ra = rows(w.fa), rd = rows(w.fd), ls = this.front(m, w, L);
      if (w.mine && depth <= gap) for (const [lw, st] of [[9, 'rgba(255,255,255,.28)'], [3, '#fff']] as const) { ctx.strokeStyle = st; ctx.lineWidth = lw * px; for (const l of ls) { ctx.beginPath(); l.forEach((p, i) => { const q = sx(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); } }
      if (depth > gap || !ls.length) { // contorno da área ocupada: pontos a 'depth' da fronteira, dentro do país invadido
        const inv = w.bar >= 0 ? w.a : w.d, def = w.bar >= 0 ? w.d : w.a, ri = w.bar >= 0 ? ra : rd, ro = w.bar >= 0 ? rd : ra, R = Math.max(depth, fw * 1.6);
        const all = ls.length ? ls.flat() : [this.anchors[w.id][0]], src = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 60)) === 0).map(sx), steps = Math.min(72, Math.max(16, Math.ceil((R * 6.283) / gap)));
        for (const q of src) for (let i = 0; i < steps; i++) {
          const t = (i / steps) * 6.283, c = Math.cos(t), n = Math.sin(t), x = q[0] + c * R, y = q[1] + n * R;
          if (x < -40 || y < -40 || x > v.w + 40 || y > v.h + 40 || placed.length > 500) continue;
          if (src.some((z) => Math.hypot(z[0] - x, z[1] - y) < R * 0.985) || !owns(def, x / S + v.x0, y / S + v.y0)) continue;
          if (near) digs.push([x, y, c, n]);
          for (let r = 0; r < ri; r++) put(inv, x - c * fw * (0.6 + r * 0.86), y - n * fw * (0.6 + r * 0.86), fw * 0.94);
          for (let r = 0; r < ro; r++) put(def, x + c * fw * (0.6 + r * 0.86), y + n * fw * (0.6 + r * 0.86), fw * 0.94);
        }
      } else {
        let n = 0; const adv = w.bar >= 0 ? 1 : -1; // direção do avanço: 1 = para dentro de d
        for (const raw of ls) {
          const line = smooth(raw.map(sx), gap); if (line.length < 2) continue;
          let acc = gap * 0.5, p0 = line[0];
          for (let i = 1; i < line.length && n < 260; i++) {
            const p1 = line[i], d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (d < 1e-6) continue;
            let pos = acc;
            while (pos < d && n < 260) {
              const x = p0[0] + ((p1[0] - p0[0]) * pos) / d, y = p0[1] + ((p1[1] - p0[1]) * pos) / d; pos += gap;
              if (x < -80 || y < -80 || x > v.w + 80 || y > v.h + 80) continue;
              let nx = -(p1[1] - p0[1]) / d, ny = (p1[0] - p0[0]) / d; const e = 3 * px;
              if (!dSide((x + nx * e) / S + v.x0, (y + ny * e) / S + v.y0)) { nx = -nx; ny = -ny; }
              const bx = x + nx * depth * adv, by = y + ny * depth * adv;
              if (near) digs.push([bx, by, nx, ny]);
              for (let r = 0; r < ra; r++) put(w.a, bx - nx * (fw * 0.62 + r * fw * 0.86), by - ny * (fw * 0.62 + r * fw * 0.86), fw * 0.94);
              for (let r = 0; r < rd; r++) { const qx = bx + nx * (fw * 0.62 + r * fw * 0.86), qy = by + ny * (fw * 0.62 + r * fw * 0.86); put(w.d, qx, qy, fw * 0.94); }
              n++;
            }
            acc = pos - d; p0 = p1;
          }
        }
      }
      if (near) this.trenches(ctx, digs, gap, px, units, m, w);
      if (!placed.length) { const a = sx(this.anchors[w.id][0]), inv = w.bar >= 0 ? w.a : w.d, def = w.bar >= 0 ? w.d : w.a; put(inv, a[0] - fw * 0.6, a[1], fw); put(def, a[0] + fw * 0.6, a[1], fw); }
    }
  }
  /** Vista de perto: crateras, trincheiras em ziguezague dos dois lados, arame no meio e as tropas atrás. Tudo na camada parada. */
  private trenches(ctx: CanvasRenderingContext2D, digs: number[][], gap: number, px: number, units: [string, number, number, number, number][], m: MapModel, w: MapWar) {
    const h = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }, at = (d: number[], a: number, b: number) => [d[0] - d[3] * a + d[2] * b, d[1] + d[2] * a + d[3] * b] as const; // a: ao longo da frente; b: rumo ao inimigo
    digs.forEach((d, i) => { for (let k = 0; k < 2; k++) { const [x, y] = at(d, (h(i, k) - 0.5) * gap, (h(i, k + 5) - 0.5) * gap * 2.6), r = (1.6 + h(i, k + 9) * 2.6) * px; ctx.fillStyle = 'rgba(28,20,14,.55)'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(196,168,128,.4)'; ctx.lineWidth = 0.7 * px; ctx.stroke(); } });
    const dig = new Path2D(), wire = new Path2D(), g = gap / 2 + 0.5 * px, t = 2.6 * px;
    for (const d of digs) {
      for (const s of [-1, 1]) { const y = s * 6.5 * px; [[-g, y], [-g / 2, y], [-g / 2, y + s * t], [g / 2, y + s * t], [g / 2, y], [g, y]].forEach(([a, b], i) => { const q = at(d, a, b); if (i) dig.lineTo(...q); else dig.moveTo(...q); }); }
      for (const a of [-g / 2, g / 2]) for (const s of [-1, 1]) { wire.moveTo(...at(d, a - 2 * px, -2 * s * px)); wire.lineTo(...at(d, a + 2 * px, 2 * s * px)); }
    }
    ctx.lineJoin = 'miter'; for (const [c, l] of [['rgba(214,184,138,.95)', 5.2], ['#2b1d12', 3.2]] as const) { ctx.strokeStyle = c; ctx.lineWidth = l * px; ctx.stroke(dig); } ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(236,240,244,.8)'; ctx.lineWidth = 0.8 * px; ctx.stroke(wire);
    const lead = [w.a, w.d].find((c) => m.rel[c] === 'self' || w.with[c]?.some((x) => m.rel[x] === 'self')), pal = (id: string) => !!lead && (id === lead || !!w.with[lead]?.includes(id)); // quem luta ao lado do jogador tem cor de aliado
    for (const [id, x, y, z, n] of units) { // silhuetas: infantaria, blindado e canhão, na cor do lado
      const r = m.rel[id] === 'neutral' && lead ? (pal(id) ? 'ally' : 'enemy') : m.rel[id], s = z / 18; ctx.save(); ctx.translate(x, y); ctx.scale(s * (m.cap[id] && m.cap[w.a === id ? w.d : w.a] && m.cap[id][0] > m.cap[w.a === id ? w.d : w.a][0] ? -1 : 1), s); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,9,15,.85)'; ctx.fillStyle = r === 'neutral' ? (id === w.a || w.with[w.a]?.includes(id) ? '#F0A79C' : '#C4D2DF') : { self: '#FFD98A', client: '#FFD98A', ally: '#8FEDE6', enemy: '#FF9C8C' }[r] ?? '#C4D2DF';
      const k = UNIT[n % UNIT.length]; ctx.stroke(k); ctx.fill(k); ctx.restore();
    }
  }
  private labels(ctx: CanvasRenderingContext2D, v: View, m: MapModel, px: number, ids: string[]) {
    const boxes: number[][] = [], S = v.scale; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const war = new Set(m.wars.flatMap((w) => [w.a, w.d])), A = (this.names ??= arcs(this.geo, m)), F = '"Old Standard TT", "Century Schoolbook", Georgia, serif', wide = new Set<string>();
    const pri = (id: string) => (m.selected === id ? 1e7 : 0) + (m.rel[id] === 'self' ? 2e6 : 0) + (war.has(id) && v.css > 0.6 ? 1e5 : 0) + (m.weight[id] ?? 0), hits = (x: number, y: number, hw: number, hh: number) => boxes.some((q) => Math.abs(q[0] - x) < q[2] + hw && Math.abs(q[1] - y) < q[3] + hh);
    const mark = (id: string) => ({ self: '★ ', enemy: '◆ ', ally: '▲ ', client: '☆ ', neutral: '' })[m.rel[id]], look = (strong: boolean, fs: number) => { ctx.lineWidth = Math.max(2.4, fs * 0.11) * px; ctx.strokeStyle = 'rgba(28,17,8,.86)'; ctx.fillStyle = strong ? '#fff8e6' : '#f1e4c6'; };
    for (const id of Object.keys(A).sort((a, b) => pri(b) - pri(a))) { // o nome cobre tudo o que o país tem
      const q = A[id], txt = mark(id).trim() + (m.name[id] ?? id).toUpperCase(), n = [...txt], strong = m.selected === id || m.rel[id] !== 'neutral', len = q.len * v.css * 0.96; let fs = Math.min(64, q.tall * v.css * 0.8, len / (n.length * 0.74)); if (fs < (strong ? 11.5 : 9.5)) continue;
      ctx.font = `700 ${fs * px}px ${F}`; const big = ctx.font, small = `700 ${fs * 0.55 * px}px ${F}`, mk = '★◆▲☆', set = (c: string) => { ctx.font = mk.includes(c) ? small : big; }, ws = n.map((c) => { set(c); return ctx.measureText(c).width; }), sum = ws.reduce((a, b) => a + b, 0), gap = Math.min(fs * 1.5 * px, Math.max(0, (len * px - sum) / Math.max(1, n.length - 1))), all = sum + gap * (n.length - 1); let u = -all / 2; const put: [string, number, number, number, number][] = [];
      n.forEach((c, i) => { const k = (u + ws[i] / 2) / S, w = q.a * k * k + q.b; put.push([c, (q.x + k * q.cos - w * q.sin - v.x0) * S, (q.y + k * q.sin + w * q.cos - v.y0) * S, Math.atan2(q.sin + 2 * q.a * k * q.cos, q.cos - 2 * q.a * k * q.sin), ws[i]]); u += ws[i] + gap; });
      if (put.every(([, x, y]) => x < 0 || y < 0 || x > v.w || y > v.h)) { wide.add(id); continue; } if (put.some(([c, x, y, , w]) => c !== ' ' && hits(x, y, w * 0.5, fs * 0.4 * px))) continue;
      wide.add(id); look(strong, fs); for (const back of [true, false]) for (const [c, x, y, r] of put) { ctx.save(); set(c); ctx.translate(x, y); ctx.rotate(r); if (back) ctx.strokeText(c, 0, 0); else ctx.fillText(c, 0, 0); ctx.restore(); }
      for (const [c, x, y, , w] of put) if (c !== ' ') boxes.push([x, y, w / 2 + 2 * px, fs * 0.5 * px]);
    }
    for (const id of ids.filter((i) => m.owner[i]).sort((a, b) => pri(b) - pri(a))) { // sem espaço para esticar: nome reto, ou só a bandeira
      const b = this.geo.main[id], w = (b[2] - b[0]) * v.css, h = (b[3] - b[1]) * v.css, home = m.owner[id] === id, sel = m.selected === id, imp = sel || m.rel[id] === 'self'; if ((home && wide.has(id)) || (!home && v.css < 2.2)) continue;
      const txt = (m.name[id] ?? id).toUpperCase(), tiny = Math.max(w, h) < 16, strong = imp || m.rel[id] !== 'neutral';
      let fs = Math.min(strong ? 28 : 15, Math.max(0, Math.min((w * 0.9) / (txt.length * 0.66), h * 0.34)));
      if (imp || m.rel[id] === 'enemy') fs = Math.max(fs, 14); else if (tiny && v.css > 4.5) fs = 10.5; else if (fs < 9.5 && v.css > 3.2 && w > 20) fs = 9.5;
      if (!home) fs *= 0.72;
      if (fs < 9.2) { if (home && tiny && v.css > 3) { const x = (m.label[id][0] - v.x0) * S, y = (m.label[id][1] - v.y0) * S; if (!hits(x, y, 3 * px, 3 * px)) { this.flag(ctx, id, x, y, 13 * px); boxes.push([x, y, 8 * px, 6 * px]); } } continue; }
      ctx.font = `700 ${fs * px}px ${F}`; const s = (home ? mark(id) : '') + txt, tw = ctx.measureText(s).width, x = (m.label[id][0] - v.x0) * S, y0 = (m.label[id][1] - v.y0) * S, y = tiny ? y0 + 13 * px : y0, hw = tw / 2 + 3 * px, hh = fs * px * 0.62;
      if (!sel && hits(x, y, hw, hh)) continue;
      boxes.push([x, y, hw, hh]); if (tiny && home) this.flag(ctx, id, x, y0, 14 * px);
      look(strong, fs); if (!home) ctx.fillStyle = 'rgba(255,248,230,.74)'; ctx.strokeText(s, x, y); ctx.fillText(s, x, y);
    }
    // províncias: só onde o nome cabe, sem cobrir o do país; as cedidas mostram a bandeira de quem ficou com elas
    const P = this.geo.prov; if (!P) return;
    for (const q in m.ceded) { const b = P.geo.main[q], n = m.prov[q], x = (n.at[0] - v.x0) * S, y = (n.at[1] - v.y0) * S; if (!ids.includes(n.of) || (b[2] - b[0]) * v.css < 15 || boxes.some((k) => Math.abs(k[0] - x) < k[2] + 9 * px && Math.abs(k[1] - y + 8 * px) < k[3] + 7 * px)) continue; const lab = this.showsProvinces(n.of, v.css), fy = lab ? y - 13 * px : y; this.flag(ctx, m.ceded[q], x, fy, 15 * px); boxes.push([x, fy, 9 * px, 7 * px]); }
    for (const id of ids) if (this.showsProvinces(id, v.css)) for (const q of [...P.of[id]].sort((a, b) => +(b === m.provSel) - +(a === m.provSel) || area(P.geo.main[b]) - area(P.geo.main[a]))) {
      const b = P.geo.main[q], n = m.prov[q], sel = q === m.provSel, x = (n.at[0] - v.x0) * S, y = (n.at[1] - v.y0) * S; if (x < 0 || y < 0 || x > v.w || y > v.h) continue;
      const fs = sel ? 13 : Math.min(13, ((b[2] - b[0]) * v.css) / (n.name.length * 0.5), (b[3] - b[1]) * v.css * 0.5); if (fs < 10) continue;
      ctx.font = `600 ${fs * px}px "Source Sans 3 Variable", system-ui, sans-serif`; const hw = ctx.measureText(n.name).width / 2 + 2 * px, hh = fs * px * 0.6;
      if (!sel && boxes.some((k) => Math.abs(k[0] - x) < k[2] + hw && Math.abs(k[1] - y) < k[3] + hh)) continue; boxes.push([x, y, hw, hh]);
      ctx.lineWidth = 2.6 * px; ctx.strokeStyle = 'rgba(5,9,15,.85)'; ctx.strokeText(n.name, x, y); ctx.fillStyle = sel ? '#fff' : '#E6EAEE'; ctx.fillText(n.name, x, y);
    }
  }
}
