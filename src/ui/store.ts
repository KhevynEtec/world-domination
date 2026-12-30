// Estado da interface + partida. React lê por versão; o mapa recebe um modelo pronto.
import { useSyncExternalStore } from 'react';
import { derive, type Game } from '../core/game';
import { newGame } from '../core/newgame';
import { advance } from '../core/turn';
import type { CountryId } from '../core/types';
import { autosave, loadSlot, parse } from '../save/save';
import type { Mode } from '../map/model';

export type Panel = 'eco' | 'mil' | 'dip' | 'hist' | 'win' | 'menu' | 'country' | 'list' | 'report' | 'lens' | null;
export interface UI { phase: 'start' | 'play'; panel: Panel; tall: boolean; sel: CountryId | null; mode: Mode; toast: { txt: string; bad: boolean; n: number } | null; tip: number; ambiguous: string[] | null; busy: boolean; seenResult: boolean }
class Store {
  g: Game = newGame('BRA', 1); // antes de começar: a fotografia inicial, só para consulta
  ui: UI = { phase: 'start', panel: null, tall: false, sel: null, mode: 'estrategia', toast: null, tip: 0, ambiguous: null, busy: false, seenResult: false };
  v = 0; mapV = 0; private subs = new Set<() => void>(); private timer = 0;
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snap = () => this.v;
  emit(map = false) { this.v++; if (map) this.mapV++; this.subs.forEach((f) => f()); }
  set(p: Partial<UI>) { Object.assign(this.ui, p); this.emit('mode' in p || 'phase' in p); }
  toast(txt: string, bad = false) { this.ui.toast = { txt, bad, n: (this.ui.toast?.n ?? 0) + 1 }; clearTimeout(this.timer); this.timer = window.setTimeout(() => { this.ui.toast = null; this.emit(); }, 3600); this.emit(); }
  /** Executa uma ordem do jogador. A regra devolve null ou o motivo da recusa. */
  act(f: (g: Game) => string | null | void, ok?: string) { const e = f(this.g); if (e) this.toast(e, true); else if (ok) this.toast(ok); this.g.d = derive(this.g.s); this.emit(true); return !e; }
  open(panel: Panel, sel?: CountryId | null) { Object.assign(this.ui, { panel, tall: false, ambiguous: null, ...(sel !== undefined ? { sel } : {}) }); this.emit(); }
  select(id: CountryId | null) { this.ui.sel = id; this.ui.ambiguous = null; this.ui.panel = id ? 'country' : null; this.ui.tall = false; this.emit(); }
  start(id: CountryId) { this.g = newGame(id, (Date.now() % 1e9) | 0); Object.assign(this.ui, { phase: 'play', panel: null, sel: null, tip: 1, seenResult: false, mode: 'estrategia' }); this.emit(true); }
  private adopt(s: Game['s']) { this.g = { s, d: derive(s) }; Object.assign(this.ui, { phase: 'play', panel: null, sel: null, tip: 0, seenResult: false }); this.emit(true); }
  load(slot: string) { try { this.adopt(loadSlot(slot)); this.toast('Partida carregada'); } catch (e) { this.toast((e as Error).message, true); } }
  importText(txt: string) { try { this.adopt(parse(txt)); this.toast('Partida importada'); return true; } catch (e) { this.toast(e instanceof SyntaxError ? 'Texto inválido' : (e as Error).message, true); return false; } }
  quit() { Object.assign(this.ui, { phase: 'start', panel: null, sel: null, tip: 0 }); this.g = newGame('BRA', 1); this.emit(true); }
  next() {
    if (this.ui.busy) return; const g = this.g, p = g.s.player, cash = g.s.c[p].treasury;
    this.ui.busy = true; this.emit();
    setTimeout(() => {
      advance(g); this.ui.busy = false; const err = autosave(g.s);
      if (this.ui.tip) this.ui.tip = this.ui.tip >= 4 ? 0 : 4;
      const big = g.s.offers.length > 0 || monthEvents(g).some((e) => score(g, e) >= 95), d = g.s.c[p].treasury - cash;
      this.ui.ambiguous = null;
      if (this.ui.sel && !g.s.c[this.ui.sel]?.alive) this.ui.sel = null;
      if (big) { this.ui.panel = 'report'; this.ui.tall = false; } else if (this.ui.panel === 'report' || (this.ui.panel === 'country' && !this.ui.sel)) this.ui.panel = null;
      if (err) this.toast(err, true); else if (!big) this.toast(`Mês encerrado: ${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(0)} Cr no tesouro`);
      this.emit(true);
    }, 30);
  }
}
export const monthEvents = (g: Game) => { const out = []; for (let i = g.s.events.length - 1; i >= 0 && g.s.events[i].m >= g.s.month - 1; i--) if (g.s.events[i].m === g.s.month) out.push(g.s.events[i]); return out; };
/** Relevância para o jogador: ele próprio > aliados, associados e vizinhos > magnitude. */
export function score(g: Game, e: { ids: string[]; w: number }) {
  const p = g.s.player; if (e.ids.includes(p)) return 100 + e.w;
  const near = e.ids.some((i) => g.d.adj[p]?.has(i) || g.s.c[i]?.patron === p || g.s.treaties.some((t) => t.t === 'ally' && ((t.a === p && t.b === i) || (t.b === p && t.a === i))));
  return (near ? 40 : 0) + e.w * 0.7;
}
export const store = new Store();
export const useStore = () => { useSyncExternalStore(store.sub, store.snap); return store; };
