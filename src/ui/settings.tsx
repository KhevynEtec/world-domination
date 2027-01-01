// Ajustes do aparelho: ritmo, pausas automáticas, som e o que cada dificuldade muda.
import type { Diff } from '../core/types';
import { DIFF } from '../core/balance';
import { type Prefs, prefs } from './prefs';
import { relearn } from './lessons';
import { levels, play } from './sound';
import { store, useStore } from './store';

const Pick = <T extends string>({ legend, v, opts, set }: { legend: string; v: T; opts: [T, string, string][]; set: (x: T) => void }) => <fieldset className="pick"><legend>{legend}</legend><div className="seg">{opts.map(([k, t]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(k)}>{t}</button>)}</div><p className="fine">{opts.find((o) => o[0] === v)![2]}</p></fieldset>;
export const ClockPick = () => { useStore(); return <Pick legend="Ritmo da partida" v={prefs.clock} set={(clock) => store.pref({ clock })} opts={[['turno', 'Por turnos', 'O mundo só anda quando você passa o mês.'], ['corrido', 'Tempo corrido', 'Os dias passam sozinhos. Pause quando quiser e acelere até 8×.']]} />; };
export const DiffPick = () => { useStore(); return <Pick<Diff> legend="Dificuldade" v={prefs.diff} set={(diff) => store.pref({ diff })} opts={(['facil', 'normal', 'dificil'] as const).map((d) => [d, DIFF[d].name, DIFF[d].desc])} />; };
/** Escolhas de antes da partida. */
export const GameOptions = () => <div className="gopt"><ClockPick /><DiffPick /></div>;

const Check = ({ k, t, d }: { k: 'pPanel' | 'pOffer' | 'pWar' | 'keys' | 'mute' | 'tips'; t: string; d?: string }) => { useStore(); return <label className="check"><input type="checkbox" checked={prefs[k]} onChange={(e) => { store.pref({ [k]: e.target.checked } as Partial<Prefs>); if (k === 'mute') levels(); }} /><span>{t}{d && <small>{d}</small>}</span></label>; };
const Range = ({ k, t }: { k: 'music' | 'sfx'; t: string }) => { useStore(); return <label className="range"><span>{t}</span><input type="range" min={0} max={10} step={1} value={prefs[k]} disabled={prefs.mute} aria-valuetext={`${prefs[k] * 10}%`} onChange={(e) => { store.pref({ [k]: +e.target.value } as Partial<Prefs>); levels(); if (k === 'sfx') play('aviso', 0.1); }} /><output>{prefs[k] * 10}%</output></label>; };
export function SettingsPanel() {
  const { g, ui } = useStore();
  return <><ClockPick />
    <Pick legend="Gráficos" v={prefs.gfx} set={(gfx) => store.pref({ gfx })} opts={[['auto', 'Automático', 'O jogo mede o aparelho e escolhe. Se ficar lento, ele alivia sozinho.'], ['alta', 'Bonito', 'Máxima nitidez. Gasta mais bateria.'], ['leve', 'Leve', 'Para celular, PC ou notebook fraco: menos nitidez e menos animação, mesmas regras.']]} />
    {prefs.clock === 'corrido' && <><h3>O tempo para sozinho quando</h3><p className="fine">Decisões com prazo sempre param o tempo. Ele volta a andar quando você fecha a tela.</p><Check k="pWar" t="Uma guerra sua começa ou termina" /><Check k="pPanel" t="Um painel está aberto" /><Check k="pOffer" t="Chega qualquer proposta" d="Comércio, aliança e não agressão" />
      <h3>Teclado</h3><Check k="keys" t="Atalhos de uma tecla" d="Espaço pausa; 1 a 4 mudam a velocidade" /></>}
    <h3>Ajuda</h3><Check k="tips" t="Dicas na primeira vez" d="Explica cada tela quando você a abre pela primeira vez" /><button className="ghost" onClick={() => { relearn(); store.pref({ tips: true }); store.toast('As dicas vão aparecer de novo'); }}>Rever todas as dicas</button>
    <h3>Som</h3><Range k="music" t="Música" /><Range k="sfx" t="Efeitos" /><Check k="mute" t="Silenciar tudo" /><p className="fine">Trilha original, composta para o jogo.</p>
    {ui.phase === 'play' ? <><h3>Dificuldade desta partida: {DIFF[g.s.diff ?? 'normal'].name}</h3><p className="fine">{DIFF[g.s.diff ?? 'normal'].desc} Para mudar, comece outra partida.</p></> : <DiffPick />}</>;
}
