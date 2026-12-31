// Compositor em Phaser 3: relevo, camada política (textura), rotas, aviões, fumaça e pulso.
import { AUTO, Engine, NONE, type Phaser } from './phaser';
import { Camera, type Insets } from './camera';
import { type Geo, WORLD, hit, loadDetail, loadGeo, loadProvinces } from './geometry';
import { COLORS, type MapModel, type MapWar } from './model';
import { type Flags, PoliticalLayer, type Wave } from './political';
import { quality } from './quality';
import flagIx from '../data/flags.json';

const hex = (c: string) => parseInt(c.slice(1), 16);
const still = matchMedia('(prefers-reduced-motion: reduce)');
async function image(url: string): Promise<HTMLCanvasElement> {
  const r = await fetch(url); if (!r.ok) throw new Error('Falha ao carregar ' + url);
  const blob = await r.blob(), im = await createImageBitmap(blob).catch(async () => { const i = new Image(); i.src = url; await i.decode(); return i; }); // bitmap: não contamina o canvas em iframe isolado
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d')!.drawImage(im, 0, 0); if ('close' in im) im.close(); return c;
}
export interface MapHandlers { onSelect(ids: string[], prov: string | null): void; parents: Record<string, string> } // parents: província -> território

const WAVES = 4, SIDE = 560, TIME = 1500; // guerras animadas ao mesmo tempo, lado máximo da tela da onda (px) e duração (ms)
/** O fim do mês de uma guerra: `real` é o que o mapa mostra quando a onda termina. */
interface Job { w: MapWar | null; land?: { to: string; terr: string[]; provs: string[] }; time: number; real: { bar: number; occ: MapWar['occ'] }; base: { bar: number; held: string[] }; t0: number; wave: Wave; wasOwner?: Record<string, string>; wasCeded?: Record<string, string | null> }
const sameHeld = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
export class MapView {
  private sheets: Phaser.Textures.CanvasTexture[] = []; private films: Phaser.GameObjects.Image[] = []; private jobs: Job[] = []; private frameAt = 0;
  cam: Camera; private game!: Phaser.Game; geo!: Geo; private pol!: PoliticalLayer;
  private relief!: Phaser.GameObjects.Image; private tex!: Phaser.Textures.CanvasTexture; private img!: Phaser.GameObjects.Image; private fx!: Phaser.GameObjects.Graphics;
  private dpr = 1; private view = { x0: 0, y0: 0, scale: 1, w: 1, h: 1, css: 1 }; private dirty = true; private settle = 0; private model: MapModel | null = null;
  private ro: ResizeObserver; private puffs: { x: number; y: number; t: number; r: number }[] = []; private pulse = 0; stats = { redraw: 0, count: 0 };
  constructor(private el: HTMLElement, private h: MapHandlers, private base: string) {
    this.cam = new Camera(el); this.cam.onChange = () => this.moved(); this.cam.onTap = (x, y) => { const ids = hit(this.geo, x, y, 20 / this.cam.z), t = ids[0]; this.h.onSelect(ids, t ? this.pol.tapped(t, x, y, this.cam.z) : null); };
    this.ro = new ResizeObserver(() => this.resize()); this.unq = quality.on(() => this.resize()); document.addEventListener('visibilitychange', this.kick);
  }
  async load(progress: (p: number) => void) {
    progress(0.1);
    const fonts = document.fonts?.load('700 20px "Old Standard TT"').catch(() => []);
    let done = 0; const step = <T>(p: Promise<T>) => p.then((v) => { progress(0.1 + 0.25 * ++done); return v; });
    const [geo, relief, flags] = await Promise.all([step(loadGeo(this.base)), step(image(this.base + (quality.thrifty ? 'data/relief-s.webp' : 'data/relief.webp'))), step(image(this.base + 'data/flags.webp')), fonts]);
    this.geo = geo; this.pol = new PoliticalLayer(geo, { img: flags, ix: flagIx as Record<string, number> } satisfies Flags);
    const r = this.el.getBoundingClientRect(); this.dpr = this.sharp(r.width, r.height);
    await new Promise<void>((ok) => {
      const self = this;
      this.game = new Engine({
        type: AUTO, parent: this.el, width: Math.max(2, Math.round(r.width * this.dpr)), height: Math.max(2, Math.round(r.height * this.dpr)), backgroundColor: '#1a2629', banner: false, audio: { noAudio: true },
        scale: { mode: NONE }, input: { keyboard: false, mouse: false, touch: false, gamepad: false }, render: { antialias: true, powerPreference: 'low-power' }, fps: { target: 60 },
        scene: { create(this: Phaser.Scene) { self.create(this, relief); ok(); }, update: (_t: number, dt: number) => self.update(dt) },
      });
    });
    this.game.canvas.setAttribute('aria-hidden', 'true'); this.game.loop.sleep(); this.game.canvas.addEventListener('webglcontextrestored', () => { this.dirty = true; this.kick(); }); // daqui em diante, quem marca o compasso é tick()
    this.ro.observe(this.el); this.resize(); progress(1);
    loadDetail(this.geo, this.base).then(() => { this.dirty = true; this.kick(); }).catch(() => { /* segue com o nível mundial */ })
      .then(() => loadProvinces(this.geo, this.base, this.h.parents)).then(() => { if (this.model) this.pol.setModel(this.model); this.dirty = true; this.kick(); }).catch(() => { /* segue sem províncias */ });
  }
  private create(s: Phaser.Scene, relief: HTMLCanvasElement) {
    s.textures.addCanvas('relief', relief);
    this.relief = s.add.image(0, 0, 'relief').setOrigin(0); this.tex = s.textures.createCanvas('pol', 8, 8)!; this.img = s.add.image(0, 0, 'pol').setOrigin(0); for (let i = 0; i < WAVES; i++) { this.sheets.push(s.textures.createCanvas('onda' + i, 8, 8)!); this.films.push(s.add.image(0, 0, 'onda' + i).setOrigin(0).setVisible(false)); } this.fx = s.add.graphics();
  }
  /** Nitidez da tela: a do aparelho, até o teto do nível de qualidade. */
  private sharp(w: number, h: number) { const q = quality.tier; return Math.max(0.75, Math.min(q.dpr, window.devicePixelRatio || 1, Math.sqrt(q.pixels / Math.max(1, w * h)))); }
  private unq: () => void;
  private resize() {
    const r = this.el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || !this.game) return; this.dpr = this.sharp(r.width, r.height);
    const w = Math.round(r.width * this.dpr), h = Math.round(r.height * this.dpr);
    this.game.scale.resize(w, h); Object.assign(this.game.canvas.style, { width: r.width + 'px', height: r.height + 'px' });
    this.cam.resize(r.width, r.height); this.dirty = true;
  }
  /** Com o globo por cima, o mapa não precisa desenhar. */
  sleep(on: boolean) { this.asleep = on; if (!on) { this.dirty = true; this.kick(); } }
  private asleep = false;
  private moved() { this.settle = performance.now(); this.kick(); }
  private raf = 0; private drawn = 0; private slow = 0; frames = 0;
  private kick = () => { if (!this.raf && !this.asleep && this.game && !document.hidden) this.raf = requestAnimationFrame(this.tick); };
  /** Um quadro só quando há motivo: movimento e animação andam a toda, efeitos de guerra andam devagar, e mapa parado não gasta nada. */
  private tick = (t: number) => {
    this.raf = 0; if (this.asleep || !this.game || document.hidden) return;
    const now = performance.now(), m = this.model, lively = now - this.settle < 400, full = this.dirty || lively || this.jobs.length > 0 || (!!m?.selected && this.pulse < 1 && !still.matches), idle = !still.matches && (!!m?.wars.length || !!m?.tense.length || !!m?.rebels.some((r) => r.mine) || this.puffs.length > 0), dt = t - this.drawn;
    if (!full && !idle && this.calm) return; // o último quadro já mostra tudo
    if (full || !idle || dt >= 1000 / quality.tier.fx - 4) {
      const c = this.stats.count; this.drawn = t; this.game.step(t, Math.min(dt, 100)); this.frames++; this.calm = !full;
      if (lively && this.stats.count === c && dt < 400) { this.slow = dt > 30 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow > 24) { this.slow = 0; quality.drop(); } } else if (this.stats.count !== c && this.stats.redraw > 130 && ++this.heavy > 3) { this.heavy = 0; quality.drop(); }
    }
    this.kick();
  };
  private calm = false; private heavy = 0;
  setModel(m: MapModel) {
    const r = this.geo.main.RUS; if (r) m.label = { ...m.label, RUS: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2] }; // rótulo no centro, não em Moscou
    const old = new Map(this.model?.wars.map((w) => { const j = this.jobs.find((x) => x.w === w); return [w.id, { bar: j ? j.real.bar : w.bar, held: (j ? j.real.occ : w.occ)?.held ?? [], job: j }] as const; }));
    const gone = this.jobs.filter((j) => j.land), truth = this.truth; this.model = m; this.jobs = []; const todo: Job[] = [], fast = !!m.fast;
    this.truth = { owner: { ...m.owner }, ceded: { ...m.ceded } }; // o mapa pode mostrar o dono antigo enquanto a cor avança; a verdade fica aqui
    if (!still.matches && truth && this.live) {
      const G: Record<string, { to: string; terr: string[]; provs: string[] }> = {}, at = (to: string) => (G[to] ??= { to, terr: [], provs: [] });
      for (const t in m.owner) { const o = m.owner[t], w = truth.owner[t]; if (o && w && o !== w) at(o).terr.push(t); }
      if (this.geo.prov) for (const q of new Set([...Object.keys(m.ceded), ...Object.keys(truth.ceded)])) { const of = m.prov[q].of, o = m.ceded[q] ?? m.owner[of], w = truth.ceded[q] ?? truth.owner[of]; if (o && w && o !== w && m.owner[of] === truth.owner[of]) at(o).provs.push(q); }
      const L = Object.values(G).sort((a, b) => +(m.rel[b.to] === 'self') - +(m.rel[a.to] === 'self') || b.terr.length - a.terr.length).slice(0, WAVES); this.pol.setModel(m);
      for (const l of L) { const wave = this.pol.flood(m, l.to, l.terr, l.provs); if (wave) todo.push({ w: null, land: l, time: fast ? 560 : 2400, real: { bar: 0, occ: null }, base: { bar: 0, held: [] }, t0: performance.now(), wave }); }
      if (!todo.length) for (const j of gone) if (performance.now() - j.t0 < j.time) todo.push(j); // outra ordem no meio da onda não a interrompe
      for (const j of todo) { for (const t of j.land!.terr) if (truth.owner[t] !== m.owner[t]) j.wasOwner = { ...j.wasOwner, [t]: truth.owner[t]! }; for (const t in j.wasOwner) m.owner[t] = j.wasOwner[t]; for (const q of j.land!.provs) { if (truth.ceded[q] !== m.ceded[q]) j.wasCeded = { ...j.wasCeded, [q]: truth.ceded[q] ?? null }; } for (const q in j.wasCeded) { const o = j.wasCeded[q]; if (o) m.ceded[q] = o; else delete m.ceded[q]; } }
    }
    this.pol.setModel(m);
    if (!still.matches) for (const w of [...m.wars].sort((a, b) => +b.mine - +a.mine)) {
      const o = old.get(w.id); if (!o || !w.active || todo.length >= WAVES) continue;
      const again = o.job && o.job.real.bar === w.bar ? o.job : null, base = again ? again.base : { bar: o.bar, held: o.held }, t0 = again ? again.t0 : performance.now(), real = { bar: w.bar, occ: w.occ }; let wave: Wave | null = null;
      if (base.bar * w.bar < 0) continue; // a guerra virou de lado: sem onda
      if (w.occ && this.geo.prov) {
        const held = w.occ.held; if (sameHeld(held, base.held)) continue; const won = held.filter((x) => !base.held.includes(x)), lost = base.held.filter((x) => !held.includes(x)); if (lost.some((x) => m.prov[x]?.of !== w.occ!.loser)) continue;
        wave = won.length ? this.pol.wave(m, w, won, base.held, 0, 1) : this.pol.wave(m, w, lost, held, 1, 0); if (wave && won.length) w.occ = { ...w.occ, held: base.held, next: null };
      } else if (!w.occ && Math.abs(base.bar - w.bar) > 0.5) { wave = this.pol.wave(m, w, null, [], base.bar, w.bar); if (wave && Math.abs(w.bar) > Math.abs(base.bar)) w.bar = base.bar; }
      if (wave) todo.push({ w, time: TIME, real, base, t0, wave });
    }
    if (todo.length) this.pol.setModel(m); this.jobs = todo; this.frameAt = 0; this.puffs = []; const k = this.look(m); if (k !== this.shown || todo.length || gone.length || old.size !== m.wars.length) this.dirty = true; this.shown = k; this.kick();
  }
  private shown = '';
  /** Resumo do que está pintado na tela. Mês em que nada disso muda não redesenha o mapa. */
  private look(m: MapModel): string {
    const v = this.view, x1 = v.x0 + v.w / v.scale, y1 = v.y0 + v.h / v.scale, seen = new Set<string>(); for (const t of this.geo.ids) { const b = this.geo.bbox[t], o = m.owner[t]; if (o && b[2] > v.x0 && b[0] < x1 && b[3] > v.y0 && b[1] < y1) seen.add(o); }
    const w: Record<string, number> = {}; for (const t in m.weight) w[t] = Math.round(Math.log2(m.weight[t] + 1e-6) * 4); // peso decide só a ordem dos nomes: basta aproximado
    return JSON.stringify([m.owner, m.ceded, m.rel, m.fill, m.flag, m.name, m.marks, m.spots, m.selected, m.provSel, w, m.wars.map((x) => (seen.has(x.a) || seen.has(x.d) ? x : [x.id, x.active]))]);
  }
  private truth: { owner: Record<string, string | null>; ceded: Record<string, string> } | null = null; private live = false;
  /** Partida nova ou carregada: o mapa troca de uma vez, sem animar conquistas. */
  jump() { this.truth = null; this.jobs = []; this.live = true; }
  private settleLand(j: Job) { const m = this.model!, T = this.truth!; for (const t in j.wasOwner) m.owner[t] = T.owner[t]; for (const q in j.wasCeded) { if (T.ceded[q]) m.ceded[q] = T.ceded[q]; else delete m.ceded[q]; } }
  /** Avanço do mês: só uma tela pequena por guerra é redesenhada; o mapa fica parado embaixo. */
  private animate(now: number, k: number, ox: number, oy: number) {
    const over = this.jobs.filter((j) => now - j.t0 >= j.time);
    if (over.length) { for (const j of over) { if (!j.w) { this.settleLand(j); continue; } j.w.bar = j.real.bar; j.w.occ = j.real.occ; } this.jobs = this.jobs.filter((j) => !over.includes(j)); this.pol.setModel(this.model!); this.redraw(); this.frameAt = 0; }
    const draw = now - this.frameAt > 30; if (draw) this.frameAt = now;
    for (let i = 0; i < WAVES; i++) {
      const j = this.jobs[i], im = this.films[i]; if (!j) { if (im.visible) im.setVisible(false); continue; }
      if (draw) {
        const c = this.cam, b = j.wave.box, x0 = Math.max(b[0], c.x - c.w / 2 / c.z), y0 = Math.max(b[1], c.y - c.h / 2 / c.z), x1 = Math.min(b[2], c.x + c.w / 2 / c.z), y1 = Math.min(b[3], c.y + c.h / 2 / c.z); if (x1 <= x0 || y1 <= y0) { im.setVisible(false); continue; }
        const s = Math.min(k, SIDE / Math.max(x1 - x0, y1 - y0)), t = this.sheets[i], w = Math.max(2, Math.ceil((x1 - x0) * s)), h = Math.max(2, Math.ceil((y1 - y0) * s)); if (t.width !== w || t.height !== h) { t.setSize(w, h); im.setTexture('onda' + i); im.setSizeToFrame(t.get()); }
        const u = (now - j.t0) / j.time, e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; this.pol.drawWave(t.getContext(), j.wave, e, x0, y0, s); t.refresh(); im.setData({ x: x0, y: y0, s }).setVisible(true);
      }
      if (im.visible) im.setPosition(ox + im.getData('x') * k, oy + im.getData('y') * k).setScale(k / im.getData('s'));
    }
  }
  select(id: string | null, prov: string | null = null) { if (this.model) { this.model.selected = id; this.model.provSel = prov; this.dirty = true; this.pulse = 0; this.kick(); } }
  focus(id: string, pad: Insets, instant = false) { const b = this.geo?.main[id]; if (b) this.cam.frame(b, pad, instant, 9); }
  focusProvince(id: string, pad: Insets) { const b = this.geo?.prov?.geo.main[id]; if (b) this.cam.frame(b, pad, false, 7); }
  focusOwner(ids: string[], pad: Insets) { const bs = ids.map((i) => this.geo?.main[i]).filter(Boolean); if (bs.length) this.cam.frame([Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))], pad); }
  screenOf(id: string, prov?: string | null): [number, number] { const b = (prov && this.geo.prov?.geo.main[prov]) || this.geo.main[id]; return [((b[0] + b[2]) / 2 - this.cam.x) * this.cam.z + this.cam.w / 2, ((b[1] + b[3]) / 2 - this.cam.y) * this.cam.z + this.cam.h / 2]; }
  private redraw() {
    const t0 = performance.now(), c = this.cam, M = quality.tier.margin, w = Math.min(4096, Math.round(c.w * this.dpr * M)), h = Math.min(4096, Math.round(c.h * this.dpr * M)), scale = c.z * this.dpr;
    if (this.tex.width !== w || this.tex.height !== h) { this.tex.setSize(w, h); this.img.setTexture('pol'); this.img.setSizeToFrame(this.tex.get()); }
    this.view = { x0: c.x - w / 2 / scale, y0: c.y - h / 2 / scale, scale, w, h, css: c.z };
    this.pol.draw(this.tex.getContext(), this.view); this.tex.refresh(); this.dirty = false; this.stats = { redraw: performance.now() - t0, count: this.stats.count + 1 };
  }
  private update(dt: number) {
    if (!this.model) return;
    const c = this.cam, k = c.z * this.dpr, ox = (c.w / 2) * this.dpr - c.x * k, oy = (c.h / 2) * this.dpr - c.y * k, now = performance.now();
    this.relief.setPosition(ox, oy).setScale((WORLD.w / this.relief.width) * k);
    const v = this.view, out = (c.x - c.w / 2 / c.z < v.x0 && v.x0 > 0) || (c.x + c.w / 2 / c.z > v.x0 + v.w / v.scale && v.x0 + v.w / v.scale < WORLD.w) || c.y - c.h / 2 / c.z < v.y0 - 1 || c.y + c.h / 2 / c.z > v.y0 + v.h / v.scale + 1;
    const changed = Math.abs(v.css / c.z - 1) > 0.002 || out, quiet = now - this.settle > 110;
    if (this.dirty || (changed && quiet) || (out && now - this.settle < 60 && this.lastOut + 260 < now)) { this.lastOut = now; this.redraw(); }
    const s = k / this.view.scale; this.img.setPosition(ox + this.view.x0 * k, oy + this.view.y0 * k).setScale(s);
    this.animate(now, k, ox, oy); this.effects(dt, k, ox, oy);
  }
  private lastOut = 0;
  private effects(dt: number, k: number, ox: number, oy: number) {
    const g = this.fx, m = this.model!, d = this.dpr, anim = !still.matches, t = anim ? performance.now() / 1000 : 0; g.clear();
    const P = (p: number[]) => [ox + p[0] * k, oy + p[1] * k];
    for (const w of m.wars) {
      const an = this.pol.anchors[w.id]; if (!an) continue;
      this.route(g, m, w.a, an, w, P, t, d); this.route(g, m, w.d, an, w, P, t, d); for (const h of w.helpers) this.route(g, m, h, an.slice(0, 1), w, P, t, d);
      if (w.active && anim && w.intensity > 0) for (const p of an) if (Math.random() < dt * 0.0016) this.puffs.push({ x: p[0] + (Math.random() - 0.5) * (26 * d / k), y: p[1] + (Math.random() - 0.5) * (18 * d / k), t: 0, r: (3 + Math.random() * 5) * Math.min(1, 0.35 + this.cam.z * 0.6) });
    }
    for (const u of m.tense) this.tension(g, m, u, P, t, d);
    for (const r of m.rebels) this.revolt(g, r, P(r.at), t, d);
    this.puffs = this.puffs.filter((p) => (p.t += dt / 1700) < 1).slice(-70);
    for (const p of this.puffs) { const q = P([p.x, p.y]), a = 1 - p.t; if (p.t < 0.14) { g.fillStyle(0xffd9a0, 0.85 * (1 - p.t / 0.14)); g.fillCircle(q[0], q[1], p.r * d * 0.9); } g.fillStyle(0x20242b, 0.42 * a); g.fillCircle(q[0], q[1] - p.t * 12 * d, p.r * d * (0.7 + p.t * 1.7)); g.fillStyle(0x8b8f96, 0.22 * a); g.fillCircle(q[0] - p.r * d * 0.3, q[1] - p.t * 14 * d - p.r * d * 0.3, p.r * d * (0.4 + p.t * 1.2)); }
    if (m.selected && this.pulse < 1 && anim && this.geo.main[m.selected]) { this.pulse += dt / 700; const b = this.geo.main[m.selected], q = P([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); g.lineStyle(2 * d, 0xffffff, 0.7 * (1 - this.pulse)); g.strokeCircle(q[0], q[1], (10 + 46 * this.pulse) * d); }
  }
  /** Ultimato: dois traços saem das capitais e se encontram num anel que pulsa. Quem apoia liga-se a seu lado. */
  private tension(g: Phaser.GameObjects.Graphics, m: MapModel, u: MapModel['tense'][number], P: (p: number[]) => number[], t: number, d: number) {
    const A = m.cap[u.a], B = m.cap[u.b]; if (!A || !B) return; const a = P(A), b = P(B), al = u.mine ? 0.95 : 0.55, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], W = this.game.canvas.width, H = this.game.canvas.height;
    const dash = (p: number[], q: number[], col: number, w: number) => { const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.min(60, Math.floor(len / (11 * d))), f = (t * 0.7) % 1; if (n < 1) return; g.lineStyle(w * d, col, al); for (let i = 0; i < n; i++) { const e = (i + f) / n, h = Math.min(1, e + 0.55 / n), x = p[0] + (q[0] - p[0]) * e, y = p[1] + (q[1] - p[1]) * e; if (x < 0 || y < 0 || x > W || y > H) continue; g.lineBetween(x, y, p[0] + (q[0] - p[0]) * h, p[1] + (q[1] - p[1]) * h); } };
    dash(a, mid, 0xd8432a, 2.6); dash(b, mid, 0xcfe3ea, 2.4);
    for (const x of u.sa) if (m.cap[x]) dash(P(m.cap[x]), a, 0xd8432a, 1.6); for (const x of u.sb) if (m.cap[x]) dash(P(m.cap[x]), b, 0xcfe3ea, 1.4);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 20 * d) return; const z = (t * 0.6) % 1; g.fillStyle(0x3a1a12, al); g.fillCircle(mid[0], mid[1], 7 * d); g.lineStyle(1.8 * d, 0xffb347, al); g.strokeCircle(mid[0], mid[1], 7 * d); if (t) { g.lineStyle(1.6 * d, 0xffb347, al * (1 - z)); g.strokeCircle(mid[0], mid[1], (7 + 13 * z) * d); }
    g.fillStyle(0xffe9c2, al); g.fillRect(mid[0] - 1.1 * d, mid[1] - 4.2 * d, 2.2 * d, 5 * d); g.fillRect(mid[0] - 1.1 * d, mid[1] + 2 * d, 2.2 * d, 2.2 * d);
  }
  /** Rebelião: bandeira vermelha num disco, com o arco que se fecha conforme a força. A do jogador pulsa. */
  private revolt(g: Phaser.GameObjects.Graphics, r: MapModel['rebels'][number], q: number[], t: number, d: number) {
    const R = (r.mine ? 11 : 7.5) * d, al = r.mine ? 1 : 0.8, [x, y] = q; if (x < -R || y < -R || x > this.game.canvas.width + R || y > this.game.canvas.height + R) return;
    if (r.mine && t) { const z = (t * 0.7) % 1; g.lineStyle(1.8 * d, 0xe0452c, 1 - z); g.strokeCircle(x, y, R + 13 * z * d); }
    g.fillStyle(0x2a1410, 0.92 * al); g.fillCircle(x, y, R); g.lineStyle(2.4 * d, 0x6b3a30, al); g.strokeCircle(x, y, R); g.lineStyle(2.6 * d, 0xff7a4d, al); g.beginPath(); g.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.03, r.v)); g.strokePath();
    const u = R / 11, w = t && r.mine ? Math.sin(t * 5) * 0.8 : 0; g.fillStyle(0xffe9c2, al); g.fillRect(x - 4.4 * u, y - 6 * u, 1.5 * u, 12 * u); g.fillStyle(0xff5a36, al); g.fillPoints([{ x: x - 2.9 * u, y: y - 6 * u }, { x: x + 5.4 * u, y: y + (w - 3.4) * u }, { x: x - 2.9 * u, y: y - 0.4 * u }], true);
  }
  /** Rota pontilhada da capital até a frente, com avião percorrendo o arco. */
  private route(g: Phaser.GameObjects.Graphics, m: MapModel, from: string, an: [number, number][], w: MapWar, P: (p: number[]) => number[], t: number, d: number) {
    const cap = m.cap[from]; if (!cap) return; const a = P(cap), r = m.rel[from], att = from === w.a, col = r === 'neutral' ? (att ? 0xf0a79c : 0xb7c6d4) : hex({ self: '#FFD98A', client: '#FFD98A', ally: '#8FEDE6', enemy: '#FF9C8C' }[r]);
    const alpha = w.mine ? 0.95 : 0.5; let drew = false;
    an.forEach((q0, j) => {
      const b = P(q0), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 26 * d) return; drew = true;
      const bend = (j === 0 ? 0.13 : j === 1 ? 0.28 : -0.22) * (att ? 1 : -1), cx = (a[0] + b[0]) / 2 - dy * bend, cy = (a[1] + b[1]) / 2 + dx * bend, gap = 7.5 * d, n = Math.min(110, Math.floor(len / gap)), off = (t * 1.4) % 1;
      g.fillStyle(col, alpha);
      for (let i = 0; i < n; i++) { const u = (i + off) / n, v = 1 - u, x = v * v * a[0] + 2 * v * u * cx + u * u * b[0], y = v * v * a[1] + 2 * v * u * cy + u * u * b[1]; if (x < -9 || y < -9 || x > this.game.canvas.width + 9 || y > this.game.canvas.height + 9) continue; g.fillCircle(x, y, (w.mine ? 1.7 : 1.25) * d); }
      if (j < 2 && w.active && t > 0 && len > 60 * d) { // avião
        const u = (t * 0.11 + j * 0.45 + (att ? 0 : 0.3)) % 1, v = 1 - u, x = v * v * a[0] + 2 * v * u * cx + u * u * b[0], y = v * v * a[1] + 2 * v * u * cy + u * u * b[1], an2 = Math.atan2(2 * v * (cy - a[1]) + 2 * u * (b[1] - cy), 2 * v * (cx - a[0]) + 2 * u * (b[0] - cx)), z = 5.2 * d;
        const R = (px: number, py: number) => ({ x: x + (px * Math.cos(an2) - py * Math.sin(an2)) * z, y: y + (px * Math.sin(an2) + py * Math.cos(an2)) * z });
        g.fillStyle(0xffffff, 0.95); g.fillPoints([R(1.2, 0), R(0.25, 0.16), R(-0.25, 1.05), R(-0.45, 1.05), R(-0.2, 0.16), R(-0.75, 0.12), R(-1.05, 0.42), R(-1.05, -0.42), R(-0.75, -0.12), R(-0.2, -0.16), R(-0.45, -1.05), R(-0.25, -1.05), R(0.25, -0.16)], true);
      }
    });
    if (drew) { g.lineStyle(1.6 * d, col, alpha); g.strokeCircle(a[0], a[1], 5 * d); g.fillStyle(0xffffff, 0.95); g.fillCircle(a[0], a[1], 2.3 * d); }
  }
  destroy() { this.ro.disconnect(); this.unq(); document.removeEventListener('visibilitychange', this.kick); cancelAnimationFrame(this.raf); this.asleep = true; this.cam.destroy(); this.game?.destroy(true); }
}
export { COLORS };
