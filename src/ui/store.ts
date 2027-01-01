// Estado da interface + partida. React lê por versão; o mapa recebe um modelo pronto.
import { LEVELS, dominion } from '../core/dominion';
import { useSyncExternalStore } from 'react';
import { type Outcome, mark, outcomes, wonWars } from '../military/ending';
import { derive, enemiesOf, sideOf, warsOf, type Game } from '../core/game';
import type { Dep } from '../core/deposits';
import { PROV } from '../core/provinces';
import { C } from '../core/world';
import { arena, heldOf, invaded } from '../military/occupation';
import { ultsOf } from '../military/ultimatum';
import { newGame } from '../core/newgame';
import { monthParts } from '../core/turn';
import type { CountryId } from '../core/types';
import { autosave, loadSlot, parse } from '../save/save';
import type { Path } from '../core/types';
import { incomes, startTeach, teachMonth } from './guide';
import { confirmed, denied, shifted } from './motion';
import type { Mode } from '../map/model';
import { bind } from './book';
import { earn } from './feats';
import { quality } from '../map/quality';
import { type Prefs, prefs, savePrefs } from './prefs';

/** O que mudou no mês, para o resumo e o relatório. */
export interface Recap { cash: number; fronts: { id: number; foe: CountryId; from: number; to: number }[] }
export type Panel = 'dom' | 'res' | 'eco' | 'mil' | 'dip' | 'hist' | 'win' | 'menu' | 'country' | 'list' | 'report' | 'lens' | 'fate' | 'nations' | 'focus' | 'set' | 'doct' | 'grp' | 'feats' | 'book' | 'shelf' | 'council' | null;
export interface UI { medal: string | null; phase: 'start' | 'play'; panel: Panel; size: 0 | 1 | 2; dep: Dep | null; act: string | null; recap: Recap | null; after: Outcome[]; warned: number; flash: { a: CountryId; b: CountryId; txt: string; n: number } | null; sel: CountryId | null; prov: string | null; mode: Mode; toast: { txt: string; bad: boolean; n: number } | null; ambiguous: string[] | null; busy: boolean; seenResult: boolean; fresh?: boolean; replay: number | null; run: boolean; dir: -1 | 0 | 1; tip: boolean }
/** Parada no caminho até a tela atual: dá para voltar a ela como estava. */
interface Stop { panel: Panel; sel: CountryId | null; act: string | null; prov: string | null; size: 0 | 1 | 2; top: number }
const NAV: Panel[] = ['mil', 'eco', 'res', 'dip'];
class Store {
  g: Game = newGame('BRA', 1); // antes de começar: a fotografia inicial, só para consulta
  ui: UI = { medal: null, phase: 'start', panel: null, size: 1, dep: null, act: null, recap: null, after: [], warned: -1, flash: null, sel: null, prov: null, mode: 'politico', toast: null, ambiguous: null, busy: false, seenResult: false, replay: null, run: false, dir: 0, tip: false };
  v = 0; mapV = 0; private subs = new Set<() => void>(); private timer = 0;
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snap = () => this.v;
  emit(map = false) {
    if (this.job) { this.late = true; this.lateMap ||= map; return; }
    const at = `${this.ui.phase} ${this.ui.panel} ${this.ui.sel}`; if (at !== this.at) { this.at = at; shifted(); if (!this.ui.panel) this.trail = []; } this.v++; if (map) this.mapV++; this.subs.forEach((f) => f());
  }
  private at = '';
  set(p: Partial<UI>) { this.finish(); Object.assign(this.ui, p); this.emit('mode' in p || 'phase' in p || 'dep' in p || 'replay' in p); }
  toast(txt: string, bad = false) { this.ui.toast = { txt, bad, n: (this.ui.toast?.n ?? 0) + 1 }; clearTimeout(this.timer); this.timer = window.setTimeout(() => { this.ui.toast = null; this.emit(); }, 3600); this.emit(); }
  /** Faixa grande para os momentos fortes: guerra declarada, país conquistado. */
  flash(a: CountryId, b: CountryId, txt: string) { const n = (this.ui.flash?.n ?? 0) + 1; this.ui.flash = { a, b, txt, n }; this.ui.toast = null; setTimeout(() => { if (this.ui.flash?.n === n) { this.ui.flash = null; this.emit(); } }, 2200); this.emit(); }
  /** Executa uma ordem do jogador. A regra devolve null ou o motivo da recusa. */
  act(f: (g: Game) => string | null | void, ok?: string) { this.finish(); const m = mark(this.g), deal = this.g.s.teach === 3 || this.g.s.teach === 4, n = deal ? incomes(this.g) : 0, e = f(this.g); this.g.d = derive(this.g.s); const end = outcomes(this.g, m); if (e) this.toast(e, true); else if (end.length) this.ended(end); else if (ok) this.toast(ok); if (deal && incomes(this.g) > n) { this.g.s.teach = 5; Object.assign(this.ui, { panel: null, sel: null, act: null }); focusMap(this.g.s.player); } if (e) denied(); else { confirmed(); this.medals(); } this.emit(true); return !e; }
  /** Avisa e guarda conquistas novas. */
  private medals() { if (this.g.s.result?.m === this.g.s.month || !this.g.s.c[this.g.s.player].alive) bind(this.g, 6); const l = earn(this.g); if (l.length) this.ui.medal = `${l.length > 1 ? 'Conquistas' : 'Conquista'}: ${l.join(', ')}`; }
  /** Recomeça o tutorial, a pedido. */
  teach() { startTeach(this.g); this.open(null, null); }
  /** Na tela inicial: liga o tutorial outra vez, desde a escolha do país. */
  learn() { try { localStorage.removeItem(TAUGHT); } catch { /* sem armazenamento */ } this.open(null, null); }
  teachTo(n: number) { this.g.s.teach = n; this.emit(); }
  endTeach() { delete this.g.s.teach; try { localStorage.setItem(TAUGHT, '1'); } catch { /* sem armazenamento */ } this.emit(); }
  setGoal(p: Path) { this.finish(); this.g.s.goal = p; if (this.g.s.teach) { this.endTeach(); this.ui.fresh = true; this.flash(this.g.s.player, this.g.s.player, 'Primeiros passos concluídos!'); } this.emit(true); }
  /** Faixa com as províncias que mudaram de mãos nas guerras do jogador. */
  private marched(was: Map<number, string[]>) {
    const p = this.g.s.player;
    for (const w of warsOf(this.g, p)) {
      const old = was.get(w.id); if (!old || !arena(this.g, w)) continue;
      const now = heldOf(this.g, w), win = now.filter((x) => !old.includes(x)), back = old.filter((x) => !now.includes(x)), foe = invaded(w), ours = sideOf(w, p) !== sideOf(w, foe), rival = sideOf(w, p) === 'a' ? w.def : w.att;
      const cap = win.find((x) => PROV[x].seat);
      if (win.length) return this.flash(p, rival, cap ? `${ours ? 'Capital tomada' : 'Capital perdida'}: ${C[foe].capital}` : `${ours ? 'Tomada' : 'Perdida'}: ${few(win)}`);
      if (back.length) return this.flash(p, rival, `${ours ? 'Perdida' : 'Retomada'}: ${few(back)}`);
    }
  }
  /** Mostra como a guerra acabou: mapa no país, painel fechado, quadro com o antes e o depois. */
  private ended(end: Outcome[]) { Object.assign(this.ui, { after: [...this.ui.after, ...end], panel: null, sel: null, act: null, toast: null }); focusMap(end[0].foe); }
  closeAfter(panel: Panel = null) { const rest = this.ui.after.slice(1), g = this.g; this.ui.after = rest; if (rest.length) { focusMap(rest[0].foe); this.emit(); } else if (panel) this.open(panel); else if (wonWars(g, g.s.player).length) this.fate(); else if (g.s.offers.some((o) => URGENT.has(o.t))) this.open('report'); else this.emit(); }
  show(id: CountryId) { focusMap(id); }
  /** Abre a decisão sobre o país vencido, com ele à vista no mapa. */
  fate() { const g = this.g, w = wonWars(g, g.s.player)[0]; if (!w) return; this.open('fate', null); focusMap(w.att === g.s.player ? w.def : w.att); }
  /** Leva a um país por sugestão; ao fechar, o mapa volta para casa. */
  visit(id: CountryId, act: string | null) { this.select(id, act); this.away = true; focusMap(id); }
  close() { this.home(); this.set({ panel: null, sel: null, prov: null, ambiguous: null }); }
  /** Destaca uma província do país aberto e leva o mapa até ela. */
  province(id: string) { this.set({ prov: id, size: Math.min(1, this.ui.size) as 0 | 1 }); focusMap(id); }
  // ---------- tempo corrido ----------
  /** Parte do mês já passada (0 a 1). Fora do React: só o relógio na tela lê, várias vezes por segundo. */
  part = 0; private last = 0; private saved = 0;
  get live() { return prefs.clock === 'corrido' && this.ui.phase === 'play'; }
  /** Por que o relógio espera, ou null se pode andar. Pausa automática acaba sozinha quando o motivo some. */
  hold(): string | null {
    const g = this.g, u = this.ui, p = g.s.player;
    if (!g.s.c[p].alive || (g.s.result && !u.seenResult)) return 'Fim de jogo';
    if (g.s.teach && g.s.teach !== 5) return 'Primeiros passos';
    if (u.tip) return 'Dica na tela';
    if (u.after.length) return 'Fim de guerra';
    if (u.panel === 'fate') return 'Decida a rendição';
    if (u.panel === 'report') return 'Relatório aberto';
    if (u.panel && prefs.pPanel) return 'Painel aberto';
    return null;
  }
  play(on = !this.ui.run) { this.finish(); this.ui.run = on; this.last = 0; if (!on && this.g.s.month > this.saved) this.keep(); this.emit(); }
  pref(p: Partial<Prefs>) { Object.assign(prefs, p); savePrefs(); if (p.gfx) quality.set(p.gfx); if (p.clock) { this.part = 0; this.ui.run = p.clock === 'corrido' && !!this.g.s.month && this.ui.run; } this.emit(); }
  private keep() { this.finish(); this.saved = this.g.s.month; const e = autosave(this.g.s); if (e) this.toast(e, true); }
  /** Chamado a cada quadro da tela pelo relógio. */
  tick(now: number) {
    const dt = this.last ? Math.min(250, now - this.last) : 0; this.last = now; // aba escondida ou travada não acumula meses
    if (!this.live || !this.ui.run || this.ui.busy || document.hidden || this.hold()) return;
    this.part = Math.min(1, this.part + (dt * prefs.speed) / MONTH_MS);
    if (this.part >= 1 && !this.job) { this.part = 0; this.next(); }
  }
  // ---------- caminho entre telas ----------
  private trail: Stop[] = []; private top = 0; private turn: -1 | 0 | 1 = 0;
  get canBack() { return this.trail.length > 0; }
  /** Guarda a tela atual antes de ir a outra. Voltar por um atalho à tela anterior desfaz o passo em vez de empilhar. */
  private step(panel: Panel, sel: CountryId | null) {
    const u = this.ui; if (!u.panel || !panel || (u.panel === panel && (panel !== 'country' || u.sel === sel))) return;
    const t = this.trail.at(-1); this.top = 0;
    if (t && t.panel === panel && (panel !== 'country' || t.sel === sel)) { this.trail.pop(); u.dir = -1; return; }
    this.trail.push({ panel: u.panel, sel: u.sel, act: u.act, prov: u.prov, size: u.size, top: document.querySelector('.app .sheetb')?.scrollTop ?? 0 }); if (this.trail.length > 12) this.trail.shift(); u.dir = 1;
  }
  /** Barra principal: troca de assunto, sem volta. O movimento segue a ordem dos botões. */
  nav(panel: Panel) { this.finish(); const a = NAV.indexOf(this.ui.panel), b = NAV.indexOf(panel); this.ui.panel = null; this.trail = []; this.turn = a < 0 || b < 0 ? 0 : b > a ? 1 : -1; this.open(panel); }
  back() { const t = this.trail.pop(); if (!t) return; this.finish(); const { top, ...x } = t; this.top = top; Object.assign(this.ui, x, { dir: -1, ambiguous: null }); this.emit(); }
  /** Rolagem da tela para a qual se voltou. */
  takeTop() { const t = this.top; this.top = 0; return t; }
  /** Um passo para trás, pelo botão do aparelho. Falso quando não há nada a fechar. */
  undo() {
    const u = this.ui;
    if (u.ambiguous) this.set({ ambiguous: null }); else if (this.trail.length) this.back(); else if (u.panel) this.close(); else if (u.after.length) this.closeAfter(); else return false;
    return true;
  }
  /** País tocado no mapa: começa um caminho novo. */
  tap(id: CountryId | null, prov: string | null = null) { this.trail = []; this.ui.panel = null; this.ui.dir = 0; this.select(id, null, prov); }
  private away = false;
  private home() { if (this.away) { this.away = false; focusMap(this.g.s.player); } }
  open(panel: Panel, sel?: CountryId | null) { this.finish(); this.step(panel, this.ui.sel); if (!this.ui.panel) this.ui.dir = this.turn; this.turn = 0; if (!panel) this.home(); else this.away = false; if (panel === 'feats') this.ui.medal = null; Object.assign(this.ui, { panel, size: panel === 'book' ? 2 : 1, act: null, prov: null, ambiguous: null, ...(sel !== undefined ? { sel } : {}) }); this.emit(); }
  select(id: CountryId | null, act: string | null = null, prov: string | null = null) { this.finish(); this.step(id ? 'country' : null, id); if (!id) this.home(); else this.away = false; this.ui.sel = id; this.ui.prov = prov; this.ui.ambiguous = null; this.ui.panel = id ? 'country' : null; this.ui.act = act; this.ui.size = act || (id && id === this.g.s.player) || (id && enemiesOf(this.g, this.g.s.player).has(id)) ? 1 : 0; this.emit(); }
  start(id: CountryId) { this.job = null; this.ui.medal = null; this.g = newGame(id, (Date.now() % 1e9) | 0, prefs.diff); if (!taught()) startTeach(this.g); Object.assign(this.ui, { phase: 'play', panel: null, sel: null, recap: null, after: [], warned: -1, busy: false, seenResult: false, mode: 'politico', run: false }); this.part = 0; this.saved = 0; this.emit(true); }
  private adopt(s: Game['s']) { this.job = null; this.g = { s, d: derive(s) }; Object.assign(this.ui, { phase: 'play', panel: null, sel: null, recap: null, after: [], warned: -1, busy: false, seenResult: s.endless, run: false }); this.part = 0; this.saved = s.month; this.emit(true); }
  load(slot: string) { try { this.adopt(loadSlot(slot)); this.toast('Partida carregada'); } catch (e) { this.toast((e as Error).message, true); } }
  importText(txt: string) { try { this.adopt(parse(txt)); this.toast('Partida importada'); return true; } catch (e) { this.toast(e instanceof SyntaxError ? 'Texto inválido' : (e as Error).message, true); return false; } }
  quit() { this.finish(); if (this.ui.phase === 'play') bind(this.g); this.job = null; Object.assign(this.ui, { medal: null, phase: 'start', run: false, panel: null, sel: null, prov: null, busy: false, recap: null, after: [], warned: -1, flash: null, toast: null, mode: 'politico', dep: null }); this.g = newGame('BRA', 1); this.emit(true); }
  // ---------- o mês em fatias ----------
  private job: Generator<void, void> | null = null; private done: (e?: unknown) => void = () => {}; private late = false; private lateMap = false;
  /** Conclui agora o mês em andamento. Toda ação do jogador passa por aqui, para nunca mexer num mês pela metade. */
  finish(until = Infinity) {
    const j = this.job; if (!j) return; let e: unknown;
    try { while (performance.now() < until) if (j.next().done) { this.job = null; break; } } catch (x) { e = x ?? new Error('mês'); this.job = null; }
    if (!this.job) { const l = this.late, m = this.lateMap; this.late = this.lateMap = false; this.done(e); if (l) this.emit(m); }
  }
  private slice = () => { if (!this.job) return; this.finish(performance.now() + SLICE); if (this.job) setTimeout(this.slice, 4); };
  next() {
    if (this.ui.busy || this.job) return; const live = this.live, g = this.g, p = g.s.player, had = new Set(wonWars(g, p).map((w) => w.id));
    if (!live && had.size && this.ui.warned !== g.s.month) { this.ui.warned = g.s.month; this.fate(); this.toast('Decida antes, ou toque em Mês de novo para adiar'); return; }
    const seen = new Set(g.s.offers.map((o) => o.id)), foc = g.s.focus?.id, before = mark(g), cash = g.s.c[p].treasury, was = new Map(fronts(g).map((f) => [f.id, f.to])), took = ground(g), lvl = dominion(g, p).level;
    if (!live) { this.ui.busy = true; this.ui.toast = null; this.ui.flash = null; } this.ui.after = []; if (!live) this.emit();
    this.done = (e) => {
      if (this.g !== g || this.ui.phase !== 'play') return; // trocou de partida no meio
      if (e) { console.error(e); this.ui.busy = false; this.toast('Erro ao encerrar o mês. Recarregue: o último mês está salvo', true); return; }
      this.ui.busy = false; this.ui.seenResult = g.s.endless; teachMonth(g); this.ui.fresh = false; this.ui.ambiguous = null; let err: string | null = null;
      if (!live || (g.s.month - this.saved) * MONTH_MS >= 8000 * prefs.speed) { this.saved = g.s.month; err = autosave(g.s); } // no tempo corrido, grava a cada 8 segundos
      const now = fronts(g).map((f) => ({ ...f, from: was.get(f.id) ?? 0 })), shown = this.ui.panel;
      this.ui.recap = { cash: g.s.c[p].treasury - cash, fronts: now };
      if (this.ui.sel && !g.s.c[this.ui.sel]?.alive) this.ui.sel = null;
      // só interrompe por decisão que não pode esperar; o resto vira contador no resumo
      const end = outcomes(g, before), fresh = wonWars(g, p).some((w) => !had.has(w.id));
      const ult = ultsOf(g).some((u) => (u.b === p && u.start === g.s.month) || (u.a === p && u.ready === g.s.month + 2)), said = monthEvents(g).find((e) => /^Ultimato (aceito|abandonado)/.test(e.txt) && (e.ids[0] === p || e.ids[1] === p));
      const con = !!g.s.council?.orders.some((x) => x.who === p && x.until === g.s.month + 2) || (g.s.council?.motion?.start === g.s.month && [g.s.council.motion.a, g.s.council.motion.b].includes(p));
      const urgent = ult || con || g.s.offers.some((o) => URGENT.has(o.t) && (!live || !seen.has(o.id))) || monthEvents(g).some((e) => (e.k === 'guerra' || e.k === 'paz') && e.w >= 45 && !/^Avanço [^:]+ em /.test(e.txt) && e.ids.includes(p) && (!live || prefs.pWar)) || (live && prefs.pOffer && g.s.offers.some((o) => !seen.has(o.id))); // avanço de província vira faixa, não interrompe
      if (end.length) this.ended(end); else if (fresh) { const w = wonWars(g, p).find((x) => !had.has(x.id))!; this.fate(); this.flash(p, w.att === p ? w.def : w.att, 'Vitória!'); } else if (urgent) { this.ui.panel = 'report'; this.ui.size = 1; } else if (this.ui.panel === 'report' || this.ui.panel === 'fate' || (this.ui.panel === 'country' && !this.ui.sel)) this.ui.panel = null;
      if (this.ui.panel !== shown) this.trail = [];
      if (said && !end.length && !this.ui.flash) this.flash(said.ids[0], said.ids[1], said.txt.startsWith('Ultimato aceito') ? 'Ultimato aceito' : 'Ultimato abandonado');
      if (!end.length && !this.ui.flash) this.marched(took);
      const up = g.s.c[p].alive ? dominion(g, p).level : 0; if (up > lvl && !end.length && !this.ui.flash) this.flash(p, p, `Domínio ${LEVELS[up].toLowerCase()}`);
      if (foc && g.s.focusDone?.[foc] === g.s.month && !end.length && !this.ui.flash) this.flash(p, p, 'Foco cumprido!');
      this.ui.medal = null; this.medals(); if (err) this.toast(err, true); this.emit(true);
    };
    this.job = monthParts(g); setTimeout(this.slice, live ? 0 : 30);
  }
}
const SLICE = 9; // ms de conta por quadro: sobra tempo para o mapa e os toques
export const MONTH_MS = 8000; // um mês em velocidade 1x
const TAUGHT = 'wd-ensino2'; // trocar o nome mostra o tutorial de novo a todos
/** Já concluiu ou pulou o tutorial neste aparelho? */
export const taught = () => { try { return !!localStorage.getItem(TAUGHT); } catch { return false; } };
/** Pede ao mapa que enquadre um país; quem tem o mapa é a tela. */
const focusMap = (id: CountryId) => setTimeout(() => window.dispatchEvent(new CustomEvent('wd-focus', { detail: id })), 60);
export const URGENT = new Set(['demand', 'call', 'white', 'reparation', 'vassal', 'dilemma', 'bid', 'side', 'ask']);
/** Avanço do jogador em cada guerra: positivo quando ele ocupa. */
const few = (ids: string[]) => PROV[ids[0]].name + (ids.length > 1 ? ` e mais ${ids.length - 1}` : '');
const ground = (g: Game) => new Map(warsOf(g, g.s.player).map((w) => [w.id, heldOf(g, w)]));
export const fronts = (g: Game) => warsOf(g, g.s.player).map((w) => { const a = sideOf(w, g.s.player) === 'a'; return { id: w.id, foe: a ? w.def : w.att, from: 0, to: a ? w.bar : -w.bar }; });
export const monthEvents = (g: Game) => { const out = []; for (let i = g.s.events.length - 1; i >= 0 && g.s.events[i].m >= g.s.month - 1; i--) if (g.s.events[i].m === g.s.month) out.push(g.s.events[i]); return out; };
/** Relevância para o jogador: ele próprio > aliados, associados e vizinhos > magnitude. */
export function score(g: Game, e: { ids: string[]; w: number }) {
  const p = g.s.player; if (e.ids.includes(p)) return 100 + e.w;
  const near = e.ids.some((i) => g.d.adj[p]?.has(i) || g.s.c[i]?.patron === p || g.s.treaties.some((t) => t.t === 'ally' && ((t.a === p && t.b === i) || (t.b === p && t.a === i))));
  return (near ? 40 : 0) + e.w * 0.7;
}
export const store = new Store();
export const useStore = () => { useSyncExternalStore(store.sub, store.snap); return store; };
