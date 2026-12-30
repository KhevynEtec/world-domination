// Globo do menu no computador: um retângulo e um shader. Terra, atmosfera, noite e o anel com o nome do jogo saem de uma única passada.
import P from '../data/projection.json';
import { type Geo, WORLD, hit, lines, toPath } from './geometry';

const RAD = Math.PI / 180, K = WORLD.w / (2 * Math.PI), merc = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat)), TOP = merc(P.top * RAD), F = 2.1;
const lonOf = (x: number) => x / K + P.lon0 * RAD, latOf = (y: number) => 2.5 * Math.atan(Math.exp(0.8 * (TOP - y / K))) - 0.625 * Math.PI;
const xOf = (lon: number) => { const v = lon - P.lon0 * RAD; return (v - Math.floor(v / (2 * Math.PI)) * 2 * Math.PI) * K; }, yOf = (lat: number) => (TOP - merc(lat)) * K;
type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3) => mul(a, 1 / Math.hypot(...a));

const VERT = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `#version 300 es
precision highp float;
uniform vec2 res,off;uniform float unit,time,ring,ringLon,glow,hasSel;uniform vec3 eye,ax,ay,az,sun;uniform vec4 win;
uniform sampler2D earth,lights,borders,sel,word;out vec4 o;
const float PI=3.14159265,K=${K.toFixed(4)},TOP=${TOP.toFixed(6)},LON0=${(P.lon0 * RAD).toFixed(6)},W=${WORLD.w}.,H=${WORLD.h}.;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 band(vec3 rd,float R,bool far){
  float a=dot(rd.xz,rd.xz),b=dot(eye.xz,rd.xz),c=dot(eye.xz,eye.xz)-R*R,d=b*b-a*c;if(d<0.||a<1e-6)return vec4(0.,0.,0.,-1.);
  float t=(-b+(far?1.:-1.)*sqrt(d))/a;if(t<0.)return vec4(0.,0.,0.,-1.);
  vec3 q=eye+rd*t;return vec4(q,t);
}
float ink(vec3 q){float v=.5-q.y/.30;if(v<0.||v>1.)return 0.;float u=fract((atan(q.x,q.z)-ringLon)/(2.*PI));return textureLod(word,vec2(u,v),0.).a;}
vec4 letters(vec3 rd,bool far){ // letras com espessura: cascas da face para dentro
  for(int i=0;i<6;i++){float R=1.46-float(far?5-i:i)*.012;vec4 q=band(rd,R,far);if(q.w<0.)continue;float a=ink(q.xyz);if(a>.35){
    vec3 n=normalize(vec3(q.x,0.,q.z));float face=(far?5-i:i)==0?1.:0.;float l=.35+.75*max(0.,dot(n,sun));float sh=pow(max(0.,1.-abs(q.y/.15-.25)),3.);
    vec3 g=mix(vec3(.30,.17,.05),mix(vec3(.80,.56,.20),vec3(1.,.90,.62),sh),face)*l;if(far)g*=.42;return vec4(g,q.w);}}
  return vec4(0.,0.,0.,-1.);
}
void main(){
  vec2 s=(gl_FragCoord.xy-res*.5-off)/unit;vec3 rd=normalize(ax*s.x+ay*s.y-az*${F.toFixed(2)});
  vec2 cell=floor(gl_FragCoord.xy/2.);float st=h21(cell);vec3 col=mix(vec3(.020,.024,.036),vec3(.060,.042,.030),smoothstep(-1.,1.2,s.x-s.y*.6));if(st>.9984)col+=vec3(.75,.7,.6)*(st-.9984)*300.*(.7+.3*sin(time*1.5+st*9000.));
  float b=dot(eye,rd),c=dot(eye,eye)-1.,d=b*b-c,near=sqrt(max(0.,dot(eye,eye)-b*b)),lim=1e9;
  float hal=exp(-max(0.,near-1.)*9.)*step(b,0.);vec3 side=normalize(eye+rd*max(0.,-b));float lit=smoothstep(-.35,.6,dot(side,sun));
  col+=vec3(.95,.62,.28)*hal*.16*lit+vec3(.30,.55,.85)*exp(-max(0.,near-1.)*26.)*step(b,0.)*.75*lit;
  if(d>0.&&b<0.){
    float t=-b-sqrt(d);lim=t;vec3 n=eye+rd*t;float mu=max(.12,-dot(n,rd));
    float lat=asin(clamp(n.y,-1.,1.)),lon=atan(n.x,n.z);float lod=log2(max(1.,(t/(unit*${F.toFixed(2)}*mu))*4096./(2.*PI)));
    vec3 e=textureLod(earth,vec2(lon/(2.*PI)+.5,.5-lat/PI),lod).rgb;e*=e;
    float my=1.25*log(tan(PI/4.+.4*lat)),x=mod(lon-LON0,2.*PI)*K,y=(TOP-my)*K;
    float day=smoothstep(-.18,.32,dot(n,sun)),water=smoothstep(.02,.10,e.b-e.r);
    vec3 surf=e*(.16+1.25*max(0.,dot(n,sun)));
    vec3 hv=normalize(sun-rd);surf+=vec3(1.,.82,.52)*pow(max(0.,dot(n,hv)),90.)*water*.34;
    float li=textureLod(lights,vec2(lon/(2.*PI)+.5,.5-lat/PI),max(0.,lod-1.)).r;surf=mix(e*.045+vec3(1.,.66,.28)*li*li*1.5,surf,day);
    surf*=1.-hasSel*.38;
    if(y>0.&&y<H){vec4 bo=textureLod(borders,vec2(x/W,y/H),max(0.,lod-1.));surf=mix(surf,vec3(1.,.90,.68)*(.25+.75*day),bo.a*.42*(1.-hasSel*.6));
      vec2 q=(vec2(x,y)-win.xy)/win.z;if(hasSel>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float ed=smoothstep(0.,.12,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));vec4 z=textureLod(sel,q,max(0.,log2(t/(unit*${F.toFixed(2)}*mu)*K*1536./win.z)));if(z.a>0.)surf=mix(surf,(z.rgb/z.a)*(.94+glow*.12),z.a*hasSel*ed);}}
    float rim=pow(1.-mu,2.6);surf+=vec3(.32,.56,.88)*rim*.95*(.12+.88*day);
    col=mix(col,sqrt(surf),smoothstep(0.,.006*max(1.,3.4/length(eye)),1.-near));
  }
  if(ring>.01){vec4 f=letters(rd,false),r=letters(rd,true);if(r.w>0.&&r.w<lim)col=mix(col,r.rgb,ring);if(f.w>0.&&f.w<lim)col=mix(col,f.rgb,ring);}
  col+=(h21(gl_FragCoord.xy+fract(time))-.5)*.012;o=vec4(col,1.);
}`;

interface Pose { lat: number; lon: number; q: number; r: number; tilt: number; ring: number }
export interface GlobeOpts { canvas: HTMLCanvasElement; geo: Geo; base: string; still: boolean; onPick: (ids: string[]) => void }
export class Globe {
  private gl: WebGL2RenderingContext; private u: Record<string, WebGLUniformLocation | null> = {}; private raf = 0; private last = 0; private t0 = performance.now();
  private pose: Pose = { lat: 0.3, lon: -0.9, q: 0, r: 4.6, tilt: 0, ring: 0 }; private goal: Pose = { lat: 0.26, lon: -0.9, q: 0, r: 3, tilt: 0, ring: 1 }; private sel: string | null = null; private shown = 0;
  private off = [0, 0]; private offGoal = [0, 0]; private win = [0, 0, 1, 0]; private spin = -0.9; private drag: { x: number; y: number; m: number } | null = null; private rest = 0; private q = 1; private slow = 0; private dead = false; private dive = 0;
  private fly: (() => void) | null = null; private undo: (() => void)[] = []; frames = 0; ready = false;
  /** Lança erro se o aparelho não tem WebGL 2: quem chama fica com o mapa. */
  constructor(private o: GlobeOpts) {
    const gl = o.canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) throw new Error('sem WebGL 2'); this.gl = gl;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
    const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'programa'); gl.useProgram(p);
    for (const n of ['res', 'off', 'unit', 'time', 'ring', 'ringLon', 'glow', 'hasSel', 'eye', 'ax', 'ay', 'az', 'sun', 'win', 'earth', 'lights', 'borders', 'sel', 'word']) this.u[n] = gl.getUniformLocation(p, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['earth', 'lights', 'borders', 'sel', 'word'].forEach((n, i) => gl.uniform1i(this.u[n], i));
    const on = <E extends Event>(el: EventTarget, k: string, f: (e: E) => void, x?: AddEventListenerOptions) => { el.addEventListener(k, f as EventListener, x); this.undo.push(() => el.removeEventListener(k, f as EventListener)); }, c = o.canvas;
    on<PointerEvent>(c, 'pointerdown', (e) => { if (e.button > 0) return; try { c.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ } this.drag = { x: e.clientX, y: e.clientY, m: 0 }; });
    on<PointerEvent>(c, 'pointermove', (e) => { const g = this.drag; if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.m += Math.abs(dx) + Math.abs(dy); g.x = e.clientX; g.y = e.clientY; if (g.m < 6) return; const k = Math.max(0.25, this.pose.r - (1 - this.pose.q)) / (this.size() * F); this.goal.lon -= (dx * k) / Math.max(0.3, Math.cos(this.goal.lat)); this.goal.lat = Math.max(-1.15, Math.min(1.25, this.goal.lat + dy * k)); this.spin = this.goal.lon; this.rest = performance.now() + 2500; this.wake(); });
    on<PointerEvent>(c, 'pointerup', (e) => { const g = this.drag; this.drag = null; if (!g || g.m >= 6) return; const at = this.under(e.clientX, e.clientY); if (at) { const ids = hit(o.geo, xOf(at[1]), yOf(at[0]), 12); if (ids.length) o.onPick(ids); } });
    on(c, 'pointercancel', () => { this.drag = null; }); on<WheelEvent>(c, 'wheel', (e) => { e.preventDefault(); const k = Math.exp(e.deltaY * 0.0012); this.goal.r = this.sel ? Math.max(0.3, Math.min(2.4, this.goal.r * k)) : Math.max(2.2, Math.min(4.2, this.goal.r * k)); this.wake(); }, { passive: false });
    on(document, 'visibilitychange', () => { this.last = 0; if (!document.hidden) this.wake(); }); on(window, 'resize', () => this.wake()); on(c, 'webglcontextlost', () => this.stop());
  }
  private size() { const c = this.o.canvas; return Math.min(c.clientHeight, c.clientWidth * 0.9) / 2; }
  private tex(i: number, src: TexImageSource, mip = true) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i < 3 || i === 4 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  private swap(i: number, src: TexImageSource) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); const old = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null; this.tex(i, src); if (old) gl.deleteTexture(old); }
  async load() {
    const get = async (n: string) => { const r = await fetch(this.o.base + 'data/' + n); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob()); };
    const [e, l] = await Promise.all([get('earth.webp'), get('lights.webp'), document.fonts?.load('700 40px "Old Standard TT"').catch(() => [])]); if (this.dead) return;
    this.tex(0, e as ImageBitmap); this.tex(1, l as ImageBitmap);
    const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 2048; c.height = 1026; x.scale(0.5, 0.5); x.strokeStyle = '#fff'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.stroke(toPath(lines(this.o.geo.lod[0], (_a, _b, s) => !s))); this.tex(2, c);
    const d = document.createElement('canvas'); d.width = d.height = 1; this.tex(3, d);
    const w = document.createElement('canvas'), y = w.getContext('2d')!; w.width = 4096; w.height = 136; y.font = '700 132px "Old Standard TT", Georgia, serif'; y.textBaseline = 'middle'; y.textAlign = 'center'; y.fillStyle = '#fff'; (y as unknown as { letterSpacing: string }).letterSpacing = '14px';
    for (const k of [1024, 3072]) y.fillText('WORLD DOMINATION', k, 74, 1780); for (const k of [0, 2048, 4096]) { y.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 13 : 40, a = (i * Math.PI) / 4; y.lineTo(k + Math.cos(a) * r, 68 + Math.sin(a) * r); } y.fill(); } this.tex(4, w, false);
    this.ready = true; if (this.o.still) this.pose = { ...this.goal }; this.wake();
  }
  /** Centro livre da tela, em px a partir do meio: o painel empurra o planeta. */
  shift(x: number, y: number) { this.offGoal = [x, y]; if (this.o.still || !this.frames) this.off = [x, y]; this.wake(); }
  /** País em foco: a câmera voa até ele e o contorna; sem país, volta a girar. */
  select(id: string | null, ids: string[] = id ? [id] : []) {
    if (id === this.sel) return; this.sel = id; const g = this.goal;
    if (!id) { this.goal = { lat: 0.26, lon: this.pose.lon, q: 0, r: 3, tilt: 0, ring: 1 }; this.spin = this.pose.lon; }
    else {
      const b = this.o.geo.main[id], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, lat = latOf(cy), a = Math.max(((b[2] - b[0]) / K) * Math.cos(lat), latOf(b[1]) - latOf(b[3]));
      let lon = lonOf(cx); lon += Math.round((this.pose.lon - lon) / (2 * Math.PI)) * 2 * Math.PI; Object.assign(g, { lat, lon, q: 1, r: Math.max(0.34, Math.min(2.3, a * F * 1.05)), tilt: a > 0.8 ? 0.25 : 0.62, ring: 0 }); this.paint(id, ids, cx, cy, Math.max(b[2] - b[0], b[3] - b[1]));
    }
    if (this.o.still) { this.pose = { ...this.goal }; this.shown = id ? 1 : 0; } this.wake();
  }
  private paint(id: string, ids: string[], cx: number, cy: number, ext: number) {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, N = (c.width = c.height = 1536), size = Math.min(WORLD.w, Math.max(ext * 1.7, 300)), s = N / size, l = this.o.geo.lod[1] ?? this.o.geo.lod[0]; this.win = [cx - size / 2, cy - size / 2, size, 0];
    x.setTransform(s, 0, 0, s, -this.win[0] * s, -this.win[1] * s); x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,236,196,.55)'; x.lineWidth = 2 / s; x.stroke(toPath(lines(l, (_a, _b, k) => !k)));
    for (const i of ids) { const p = l.paths[i]; if (!p) continue; x.fillStyle = 'rgba(246,176,44,.62)'; x.fill(p, 'evenodd'); x.strokeStyle = 'rgba(255,190,70,.55)'; x.lineWidth = 16 / s; x.stroke(p); x.strokeStyle = '#fff3d2'; x.lineWidth = (i === id ? 6 : 4) / s; x.stroke(p); }
    this.swap(3, c); this.shown = 0;
  }
  /** Mergulho até o país ao começar a partida; chama `done` quando o mapa já pode aparecer. */
  land(done: () => void) { if (this.o.still || !this.sel) { done(); return; } this.goal.r *= 0.45; this.goal.tilt = 0; this.dive = performance.now(); this.fly = done; this.wake(); }
  private basis(p: Pose) {
    const up: V3 = [Math.cos(p.lat) * Math.sin(p.lon), Math.sin(p.lat), Math.cos(p.lat) * Math.cos(p.lon)], north: V3 = [-Math.sin(p.lat) * Math.sin(p.lon), Math.cos(p.lat), -Math.sin(p.lat) * Math.cos(p.lon)];
    const back = add(mul(up, Math.cos(p.tilt)), north, -Math.sin(p.tilt)), eye = add(mul(up, p.q), back, p.r), az = back, ax = unit(cross(north, up)), ay = cross(az, ax);
    return { eye, ax, ay, az, up, north };
  }
  private under(px: number, py: number): [number, number] | null {
    const r = this.o.canvas.getBoundingClientRect(), k = this.size(), sx = (px - r.left - r.width / 2 - this.off[0]) / k, sy = -(py - r.top - r.height / 2 - this.off[1]) / k, B = this.basis(this.pose), rd = unit(add(add(mul(B.ax, sx), B.ay, sy), B.az, -F)), b = dot(B.eye, rd), d = b * b - dot(B.eye, B.eye) + 1; if (d < 0 || b > 0) return null;
    const n = add(B.eye, rd, -b - Math.sqrt(d)); return [Math.asin(Math.max(-1, Math.min(1, n[1]))), Math.atan2(n[0], n[2])];
  }
  /** Posição do país na tela, para testes e para a placa com o nome. */
  screen(id: string): [number, number] { const b = this.o.geo.main[id], lat = latOf((b[1] + b[3]) / 2), lon = lonOf((b[0] + b[2]) / 2), B = this.basis(this.pose), v = add([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)], B.eye, -1), z = -dot(v, B.az), k = (this.size() * F) / z, c = this.o.canvas; return [c.clientWidth / 2 + this.off[0] + dot(v, B.ax) * k, c.clientHeight / 2 + this.off[1] - dot(v, B.ay) * k]; }
  private wake() { if (!this.raf && !this.dead && this.ready && !document.hidden) this.raf = requestAnimationFrame((t) => this.frame(t)); }
  private frame(t: number) {
    this.raf = 0; if (this.dead) return; const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0.016, raw = t - this.last; this.last = t; const p = this.pose, g = this.goal, still = this.o.still;
    if (!still) {
      if (!this.sel && !this.drag && t > this.rest) { this.spin += dt * 0.17; g.lon = this.spin; g.lat += (0.26 - g.lat) * Math.min(1, dt * 0.6); }
      const k = 1 - Math.exp(-dt * (this.drag ? 14 : this.dive ? 4.5 : 2.6)), away = Math.min(2.2, Math.hypot(g.lon - p.lon, g.lat - p.lat)); // longe, a câmera sobe antes de descer
      p.lon += (g.lon - p.lon) * k; p.lat += (g.lat - p.lat) * k; p.q += (g.q - p.q) * k; p.tilt += (g.tilt - p.tilt) * k; p.r += (g.r + (this.sel ? away * 0.9 : 0) - p.r) * k; p.ring += (g.ring - p.ring) * Math.min(1, dt * 4);
      for (const i of [0, 1]) this.off[i] += (this.offGoal[i] - this.off[i]) * k; this.shown += ((this.sel ? 1 : 0) - this.shown) * Math.min(1, dt * 3);
      if (raw > 26 && raw < 200) this.slow++; else this.slow = Math.max(0, this.slow - 2); if (this.slow > 40 && this.q > 0.5) { this.q -= 0.17; this.slow = 0; } // aparelho lento: menos pixels, mesma imagem
    } else { p.lat = g.lat; p.lon = g.lon; p.r = g.r; }
    this.draw((t - this.t0) / 1000); this.frames++;
    if (this.fly && t - this.dive > 620) { const f = this.fly; this.fly = null; f(); }
    if (!still) this.wake();
  }
  private draw(time: number) {
    const gl = this.gl, c = this.o.canvas, d = Math.min(1.5, devicePixelRatio || 1) * this.q, w = Math.max(2, Math.round(c.clientWidth * d)), h = Math.max(2, Math.round(c.clientHeight * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } gl.viewport(0, 0, w, h);
    const p = this.pose, B = this.basis(p), sun = unit(add(add(mul(B.up, 0.5 + 0.35 * p.q), B.ax, -0.72 + 0.3 * p.q), B.north, 0.42)), v = (n: string, a: V3) => gl.uniform3f(this.u[n], ...a);
    gl.uniform2f(this.u.res, w, h); gl.uniform2f(this.u.off, this.off[0] * d, -this.off[1] * d); gl.uniform1f(this.u.unit, this.size() * d); gl.uniform1f(this.u.time, this.o.still ? 0 : time % 1000); gl.uniform1f(this.u.ring, p.ring); gl.uniform1f(this.u.ringLon, p.lon - (this.o.still ? 0 : time * 0.22) - Math.PI / 2); gl.uniform1f(this.u.glow, this.o.still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2.4)); gl.uniform1f(this.u.hasSel, this.shown); gl.uniform4f(this.u.win, this.win[0], this.win[1], this.win[2], 0);
    v('eye', B.eye); v('ax', B.ax); v('ay', B.ay); v('az', B.az); v('sun', sun); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.dead = true; }
  destroy() { this.stop(); this.undo.forEach((f) => f()); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
