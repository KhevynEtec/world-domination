// Trilha e efeitos. Só começa depois do primeiro toque (regra dos navegadores) e só baixa o que vai tocar.
// Ouve a loja: nenhuma outra parte da interface precisa saber que existe som.
import ix from '../data/efeitos.json';
import { warsOf } from '../core/game';
import { prefs } from './prefs';
import { store } from './store';

type Fx = keyof typeof ix;
const SPOT = ix as unknown as Record<Fx, [number, number]>, url = (n: string) => `${import.meta.env.BASE_URL}data/audio/${n}.mp3`;
let ctx: AudioContext | null = null, music: GainNode, sfx: GainNode, bank: AudioBuffer | null = null, asked = false;
let cur: { name: string; src: AudioBufferSourceNode; vol: GainNode } | null = null, loading = '', timer = 0, bad = 0;
const vol = (v: number) => (prefs.mute ? 0 : (v / 10) ** 1.6); // ouvido percebe volume em curva, não em linha
const get = async (n: string) => { const r = await fetch(url(n)); if (!r.ok) throw new Error(n); return ctx!.decodeAudioData(await r.arrayBuffer()); };

export function levels() { if (!ctx) return; const t = ctx.currentTime; music.gain.setTargetAtTime(vol(prefs.music) * 0.8, t, 0.15); sfx.gain.setTargetAtTime(vol(prefs.sfx), t, 0.05); if (vol(prefs.music) > 0) score(); else stop(0.4); if (vol(prefs.sfx) > 0) fetchFx(); }
const fetchFx = () => { if (asked || !ctx) return; asked = true; get('efeitos').then((b) => { bank = b; }, () => { asked = bad++ > 2; }); };
/** Toca um efeito, um pouco atrasado se pedido. */
export function play(k: Fx, delay = 0) {
  if (!ctx || !bank || ctx.state !== 'running' || !vol(prefs.sfx)) return;
  const s = ctx.createBufferSource(), [at, len] = SPOT[k]; s.buffer = bank; s.connect(sfx); s.start(ctx.currentTime + delay, at, len);
  if (cur && (LOUD as readonly string[]).includes(k)) { const g = cur.vol.gain, t = ctx.currentTime + delay; g.cancelScheduledValues(t); g.setTargetAtTime(0.35, t, 0.1); g.setTargetAtTime(1, t + len * 0.8, 0.8); } // a música abre espaço
}
const LOUD: Fx[] = ['guerra', 'conquista', 'vitoria', 'perda'];
const stop = (fade: number) => { clearTimeout(timer); if (!cur || !ctx) return; const c = cur; cur = null; c.src.onended = null; c.vol.gain.cancelScheduledValues(ctx.currentTime); c.vol.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); c.src.stop(ctx.currentTime + fade + 0.1); };
const war = () => store.ui.phase === 'play' && warsOf(store.g, store.g.s.player).length > 0;
/** Escolhe a música do momento: abertura, paz ou guerra. As faixas têm fim, e há um respiro entre elas. */
function score(next = false) {
  if (!ctx || ctx.state !== 'running' || !vol(prefs.music) || bad > 4) return;
  const w = war(), was = cur?.name ?? last, want = w ? 'guerra' : store.ui.phase === 'start' ? 'mapas' : was === 'guerra' ? 'mapas' : next && was === 'mapas' ? 'comercio' : next ? 'mapas' : was || 'mapas';
  if (cur?.name === want || loading === want) return;
  clearTimeout(timer); loading = want; stop(2.5);
  get(want).then((b) => {
    if (loading !== want || !ctx) return; loading = ''; last = want; if (!vol(prefs.music)) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 0.6); src.connect(g).connect(music); src.start();
    cur = { name: want, src, vol: g }; src.onended = () => { cur = null; timer = window.setTimeout(() => score(true), war() ? 1500 : 7000); };
  }, () => { loading = ''; bad++; });
}
let last = '';
/** Liga o som no primeiro toque ou tecla. */
function wake() {
  if (!ctx) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return;
    try { ctx = new A(); } catch { return; }
    music = ctx.createGain(); sfx = ctx.createGain(); music.gain.value = 0; sfx.gain.value = 0; music.connect(ctx.destination); sfx.connect(ctx.destination);
  }
  if (ctx.state !== 'running' && !document.hidden) void ctx.resume().then(levels, () => {}); else levels();
}
/** Compara o que mudou na partida e escolhe no máximo um efeito, o mais importante. */
interface Seen { g: unknown; m: number; wars: number; over: boolean; own: number; offers: number; toast: number; after: number; tr: number }
const look = (): Seen => { const { g, ui } = store, p = g.s.player; return { g, m: g.s.month, wars: warsOf(g, p).length, over: !!g.s.result, own: (g.d.own[p] ?? []).length, offers: g.s.offers.length + (g.s.ults ?? []).filter((u) => u.b === p || (u.a === p && u.ready)).length, toast: ui.toast?.n ?? 0, after: ui.after.length, tr: g.s.treaties.filter((t) => t.a === p || t.b === p).length }; };
function changed(a: Seen, b: Seen): Fx | null {
  const t = store.ui.toast, g = store.g;
  if (store.ui.phase !== 'play' || a.g !== b.g) return null;
  if (b.over && !a.over) return g.s.result!.win ? 'vitoria' : 'perda';
  if (b.wars > a.wars) return 'guerra';
  if (b.own > a.own) return 'conquista'; if (b.own < a.own) return 'perda';
  if (b.after > a.after) return store.ui.after[0]?.kind.startsWith('lost') ? 'perda' : 'acordo';
  if (b.tr > a.tr) return 'acordo';
  if (b.offers > a.offers) return 'aviso';
  if (b.m > a.m) return b.wars ? 'avanco' : 'mes';
  if (b.toast !== a.toast && t) return t.bad ? 'toque' : /ompra|nvesti|bra|xplora|ndústria|nidade/.test(t.txt) ? 'obra' : 'moeda';
  return null;
}
export function startSound() {
  let was = look(), hush = 0;
  store.sub(() => { if (!ctx) { was = look(); return; } const now = look(), k = changed(was, now); was = now; const t = performance.now(); if (k && (t > hush || LOUD.includes(k))) { play(k); hush = t + (LOUD.includes(k) ? 1800 : 180); } if (cur?.name !== 'guerra' ? war() : !war()) score(); });
  for (const e of ['pointerup', 'keydown'] as const) addEventListener(e, () => { if (!ctx || ctx.state !== 'running') wake(); }, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else void ctx.resume().then(levels, () => {}); });
}
/** Para os testes. */
export const soundState = () => ({ on: ctx?.state ?? 'off', track: cur?.name ?? '', loading, fx: !!bank });
