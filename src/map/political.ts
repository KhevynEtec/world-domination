// Camada estática em Canvas 2D: cores, fronteiras com halo, ocupação, frentes com bandeiras e rótulos.
// É desenhada quando a câmera assenta ou o estado muda; entre isso, o Phaser só move a textura.
import { type Geo, type Line, hitProvince, inside, lines, toPath } from './geometry';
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

const area = (b: number[]) => (b[2] - b[0]) * (b[3] - b[1]);
export class PoliticalLayer {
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
        const c = m.cap[foe] ?? m.label[foe]; let best = this.geo.outline[home][0], bd = 1e9;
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
  draw(ctx: CanvasRenderingContext2D, v: View) {
    const m = this.cache.model; if (!m) return;
    const L = v.css > 1.6 && this.geo.lod[1] ? 1 : 0, lod = this.geo.lod[L], S = v.scale, px = S / v.css; // px: pixels físicos por px CSS
    const world = () => ctx.setTransform(S, 0, 0, S, -v.x0 * S, -v.y0 * S), screen = () => ctx.setTransform(1, 0, 0, 1, 0, 0);
    const vx1 = v.x0 + v.w / S, vy1 = v.y0 + v.h / S, u = px / S; // u: 1 px CSS em unidades de mundo
    const vis = (id: string) => { const b = this.geo.bbox[id]; return b[2] > v.x0 && b[0] < vx1 && b[3] > v.y0 && b[1] < vy1; };
    screen(); ctx.clearRect(0, 0, v.w, v.h); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; world();
    const ids = this.geo.ids.filter(vis);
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
    ctx.strokeStyle = 'rgba(5,10,16,.55)'; ctx.lineWidth = 2.2 * u; ctx.stroke(bd);
    ctx.strokeStyle = 'rgba(226,232,238,.42)'; ctx.lineWidth = 0.8 * u; ctx.stroke(bd);
    ctx.strokeStyle = 'rgba(190,206,220,.30)'; ctx.lineWidth = 0.7 * u; ctx.stroke(co);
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
      for (const [w, a] of [[17, 0.10], [11, 0.17], [6, 0.32]] as const) { ctx.globalAlpha = a * g; ctx.lineWidth = w * u * z; ctx.stroke(p); }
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
    for (const id of ids.filter((i) => m.marks[i]?.length).sort((a, b) => (m.weight[b] ?? 0) - (m.weight[a] ?? 0))) {
      const l = m.marks[id], b = this.geo.main[id], x = (m.label[id][0] - v.x0) * S, y = (m.label[id][1] - v.y0) * S + ((b[3] - b[1]) * v.css > 26 ? 19 * px : 0), hw = l.length * R * 1.1;
      if (m.selected !== id && ((b[2] - b[0]) * v.css < 13 || done.some((q) => Math.abs(q[0] - x) < q[2] + hw && Math.abs(q[1] - y) < R * 2.1))) continue; done.push([x, y, hw]);
      l.forEach((k, i) => { const cx = x + (i - (l.length - 1) / 2) * R * 2.15; ctx.fillStyle = 'rgba(8,16,26,.92)'; ctx.strokeStyle = k.c; ctx.lineWidth = 1.3 * px; ctx.beginPath(); ctx.arc(cx, y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.save(); ctx.translate(cx - R * 0.66, y - R * 0.66); ctx.scale((R * 1.32) / 24, (R * 1.32) / 24); ctx.fillStyle = k.c; ctx.fill((this.icons[k.p] ??= new Path2D(k.p)), 'evenodd'); ctx.restore(); });
    }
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
    for (const w of [...m.wars].sort((a, b) => +a.mine - +b.mine)) {
      const fw = (w.mine ? Math.min(18, 12 + v.css * 0.5) : Math.min(13, 8.5 + v.css * 0.5)) * px, gap = fw * 1.12;
      if (!w.mine && v.css < 3) { const a = sx(this.anchors[w.id][0]); if (a[0] > -40 && a[1] > -40 && a[0] < v.w + 40 && a[1] < v.h + 40) { this.flag(ctx, w.a, a[0] - 6.5 * px, a[1], 11 * px); this.flag(ctx, w.d, a[0] + 6.5 * px, a[1], 11 * px); } continue; } // guerra alheia de longe: um par basta
      const depth = (this.depth[w.id] ?? 0) * Math.min(1, Math.abs(w.bar) / 96) * S * (w.active ? 1 : 0), cut = this.cutOf(m), owns = (id: string, x: number, y: number) => this.geo.ids.some((i) => (m.owner[i] === id || cut.has(i)) && x > this.geo.bbox[i][0] - 1 && x < this.geo.bbox[i][2] + 1 && inside(this.geo.lod[L].paths[i], x, y) && (!cut.has(i) || ((m.ceded[hitProvince(this.geo, i, x, y) ?? ''] ?? m.owner[i]) === id)));
      const P = this.geo.prov, occ = P && w.occ?.held.length ? w.occ : null, held = occ ? occ.held.map((i) => P!.lod.paths[i]) : [];
      const dSide = (x: number, y: number) => { if (!occ) return owns(w.d, x, y); const free = owns(occ.loser, x, y) && !held.some((h) => inside(h, x, y)); return occ.loser === w.d ? free : !free; }; // de que lado da frente está o defensor
      const placed: number[][] = [], seen: Record<string, number> = {}, put = (id: string, x: number, y: number, sz: number) => { if (x < -fw || y < -fw || x > v.w + fw || y > v.h + fw) return; for (const q of placed) if (Math.abs(q[0] - x) < gap * 0.92 && Math.abs(q[1] - y) < gap * 0.7) return; placed.push([x, y]); const n = (seen[id] = (seen[id] ?? 0) + 1), h = w.with[id] ?? []; this.flag(ctx, h.length && n % 2 === 0 ? h[(n / 2 - 1) % h.length] : id, x, y, sz); }; // aliados dividem a frente com o líder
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
              for (let r = 0; r < ra; r++) put(w.a, bx - nx * (fw * 0.62 + r * fw * 0.86), by - ny * (fw * 0.62 + r * fw * 0.86), fw * 0.94);
              for (let r = 0; r < rd; r++) { const qx = bx + nx * (fw * 0.62 + r * fw * 0.86), qy = by + ny * (fw * 0.62 + r * fw * 0.86); put(w.d, qx, qy, fw * 0.94); }
              n++;
            }
            acc = pos - d; p0 = p1;
          }
        }
      }
      if (!placed.length) { const a = sx(this.anchors[w.id][0]), inv = w.bar >= 0 ? w.a : w.d, def = w.bar >= 0 ? w.d : w.a; put(inv, a[0] - fw * 0.6, a[1], fw); put(def, a[0] + fw * 0.6, a[1], fw); }
    }
  }
  private labels(ctx: CanvasRenderingContext2D, v: View, m: MapModel, px: number, ids: string[]) {
    const boxes: number[][] = [], S = v.scale; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const war = new Set(m.wars.flatMap((w) => [w.a, w.d]));
    const pri = (id: string) => (m.selected === id ? 1e7 : 0) + (m.rel[id] === 'self' ? 2e6 : 0) + (war.has(id) && v.css > 0.6 ? 1e5 : 0) + (m.weight[id] ?? 0);
    const list = ids.filter((id) => m.owner[id]).sort((a, b) => pri(b) - pri(a));
    for (const id of list) {
      const b = this.geo.main[id], w = (b[2] - b[0]) * v.css, h = (b[3] - b[1]) * v.css, home = m.owner[id] === id, sel = m.selected === id, imp = sel || m.rel[id] === 'self';
      const txt = (m.name[id] ?? id).toUpperCase(), tiny = Math.max(w, h) < 16;
      const strong = imp || m.rel[id] === 'enemy' || m.rel[id] === 'client' || m.rel[id] === 'ally';
      let fs = Math.min(strong ? 28 : 15, Math.max(0, Math.min((w * 0.9) / (txt.length * 0.62), h * 0.34)));
      if (imp || m.rel[id] === 'enemy') fs = Math.max(fs, 14); else if (tiny && v.css > 4.5) fs = 10.5; else if (fs < 9.5 && v.css > 3.2 && w > 20) fs = 9.5;
      if (!home) fs *= 0.72;
      if (fs < 9.2) { if (home && tiny && v.css > 3) { const x = (m.label[id][0] - v.x0) * S, y = (m.label[id][1] - v.y0) * S; if (!boxes.some((q) => Math.abs(q[0] - x) < 11 * px && Math.abs(q[1] - y) < 9 * px)) { this.flag(ctx, id, x, y, 13 * px); boxes.push([x, y, 8 * px, 6 * px]); } } continue; }
      const mark = home ? { self: '★ ', enemy: '◆ ', ally: '▲ ', client: '☆ ', neutral: '' }[m.rel[id]] : '';
      ctx.font = `700 ${fs * px}px "Zilla Slab", Rockwell, Georgia, serif`;
      const s = mark + txt, tw = ctx.measureText(s).width, x = (m.label[id][0] - v.x0) * S, y0 = (m.label[id][1] - v.y0) * S, y = tiny ? y0 + 13 * px : y0;
      const hw = tw / 2 + 3 * px, hh = fs * px * 0.62;
      if (!sel && boxes.some((q) => Math.abs(q[0] - x) < q[2] + hw && Math.abs(q[1] - y) < q[3] + hh)) continue;
      boxes.push([x, y, hw, hh]); if (tiny && home) this.flag(ctx, id, x, y0, 14 * px);
      ctx.lineWidth = Math.max(2.4, fs * 0.15) * px; ctx.strokeStyle = 'rgba(5,9,15,.92)'; ctx.strokeText(s, x, y);
      ctx.fillStyle = !home ? 'rgba(255,255,255,.72)' : strong ? '#fff' : '#D5DBE0'; ctx.fillText(s, x, y);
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
