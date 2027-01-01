// Tutorial dentro da partida: a abertura guiada e as dicas de primeira vez. O passo sai do que está na tela (guide.ts), não de um roteiro cego.
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { O, o as art, plural } from '../core/text';
import type { Path } from '../core/types';
import { Icon, sgn } from './bits';
import { STEPS, type Step, firstIncome, settle, stepAt } from './guide';
import { type Lesson, learned, lessonFor } from './lessons';
import { prefs } from './prefs';
import { type Side, Spotlight } from './Spotlight';
import { store, taught, useStore } from './store';

export const GOALS: [Path, string, string, string][] = [
  ['economica', 'eco', 'Comércio', 'Faça países dependerem de você. O mais simples.'],
  ['diplomatica', 'dip', 'Diplomacia', 'Ganhe influência e o voto do mundo.'],
  ['militar', 'mil', 'Força', 'Vença guerras e tome territórios. O mais arriscado.'],
];
interface Scene { t: string; p: ReactNode; at: string[]; do?: string; why?: string; free?: boolean; prefer?: Side[]; body?: ReactNode }
function scene(k: Step): Scene {
  const { g, ui } = store, p = g.s.player, first = k === 'dica' || k === 'acordo' ? firstIncome(g) : null, live = prefs.clock === 'corrido';
  switch (k) {
    case 'pais': return { t: `Você governa ${art(p)}`, p: 'Aqui ficam o seu país e a data. Toque neles, durante a partida, para ver como o seu país está.', at: ['.top .me'] };
    case 'numeros': return { t: 'Os quatro números que importam', p: 'Dinheiro, estabilidade do país, influência para negociar e o quanto falta para vencer. Tocar em um deles abre os detalhes.', at: ['.top .kpi'] };
    case 'dica': return { t: 'Siga a sugestão', p: first?.kind === 'site' ? 'O jogo sempre mostra um bom próximo passo aqui. Comece por uma jazida sua.' : 'O jogo sempre mostra um bom próximo passo aqui. Comece por um país que aceita comércio hoje.', at: ['[data-g=dica]'], do: 'Toque na sugestão', why: 'O dinheiro paga tudo: forças, investimentos e ajuda. Por isso a primeira decisão é criar uma renda.' };
    case 'acordo': return first?.kind === 'trade' && ui.panel === 'country'
      ? { t: 'Feche o primeiro acordo', p: <>{O(first.c)} {plural(first.c) ? 'aceitam' : 'aceita'} hoje: <b className="good">{sgn(first.v, 1)} Cr</b> todo mês.</>, at: ['.sheetb .actbody .primary', '.sheetb .quick button'], do: 'Envie a proposta', why: 'Um acordo não custa dinheiro, só influência, e rende para os dois lados. Com o tempo, também deixa o outro país dependente de você.' }
      : { t: 'Abra uma jazida', p: 'Escolha uma jazida parada e mande uma equipe. Ela passa a render todo mês.', at: ['.sheetb .dock .primary', '.sheetb .deps button'], do: 'Escolha e confirme', why: 'Obra custa dinheiro agora e devolve um pouco por mês.' };
    case 'mes': return { t: live ? 'Faça o tempo andar' : 'Passe o mês', p: live ? 'Os dias passam sozinhos até você pausar. Dá para acelerar ao lado.' : 'O mundo só anda quando você manda. Cada toque é um mês: sua renda entra e os outros países agem.', at: ['.nav .next'], do: live ? 'Toque em Seguir' : 'Toque em Mês', why: 'Obras, entregas e guerras levam meses. Decida o que quer antes de avançar.' };
    case 'resumo': return { t: 'O que aconteceu', p: 'Todo mês aparece este resumo: quanto entrou e a notícia principal. O relatório tem o resto.', at: ['.recap'], do: 'Abra o relatório' };
    case 'fechar': return { t: 'Seu relatório do mês', p: 'Propostas, guerras e notícias ficam aqui. Leia com calma e feche para voltar ao mapa.', at: ['.sheeth [aria-label="Fechar painel"]'], do: 'Feche no X', free: true, prefer: ['esquerda', 'acima', 'abaixo', 'direita'] };
    case 'paineis': return { t: 'Seus quatro painéis', p: 'Forças, dinheiro, jazidas e relações. Cada um se explica na primeira vez que você abrir.', at: ['.nav button:not(.next)'], prefer: ['acima', 'direita'] };
    case 'caminho': return { t: 'Como você quer vencer?', p: 'As sugestões seguem a sua escolha. Dá para trocar depois, em Vitória.', at: ['[data-g=vitoria]'], prefer: ['abaixo', 'esquerda'], body: <ul className="goals">{GOALS.map(([id, ic, t, d]) => <li key={id}><button onClick={() => store.setGoal(id)}><Icon n={ic} s={24} /><span><b>{t}</b><small>{d}</small></span></button></li>)}</ul> };
  }
}
function Opening() {
  const { g, ui, v } = useStore(), far = g.s.teach!, [back, setBack] = useState(0), [why, setWhy] = useState(false), n = Math.max(1, far - back), S = scene(stepAt(n)), past = back > 0, last = n === STEPS.length;
  useLayoutEffect(() => { const m = settle(g, { panel: ui.panel, recap: !!ui.recap }); if (m !== g.s.teach) store.teachTo(m); }, [v]);
  useEffect(() => setBack(0), [far]); useEffect(() => setWhy(false), [n]);
  const next = () => { if (past) setBack(back - 1); else store.teachTo(far + 1); }, prev = () => { if (far === 4 && !past) store.close(); else setBack(back + 1); };
  return <Spotlight id={String(n)} at={S.at} mode={S.free && !past ? 'livre' : S.do && !past ? 'fazer' : 'ver'} soft={S.free} clear={S.free ? '.sheet' : undefined} prefer={S.prefer} label={`Primeiros passos, ${n} de ${STEPS.length}`}>
    <div className="gprog" role="img" aria-label={`Passo ${n} de ${STEPS.length}`}>{STEPS.map((k, i) => <i key={k} className={i < n - 1 ? 'on' : i === n - 1 ? 'on now' : ''} />)}</div>
    <div role="status"><h2>{S.t}</h2><p>{S.p}</p>{S.do && <p className="gdo">{past ? <><Icon n="ok" s={18} /> Feito</> : S.do}</p>}</div>
    {S.body}
    {why && <p className="whyb">{S.why}</p>}
    <footer>{n > 1 && <button className="link" onClick={prev}>Voltar</button>}<button className="link" onClick={() => { store.endTeach(); store.toast('Para rever: Menu, Primeiros passos'); }}>Pular tutorial</button>{S.why && <button className="link" aria-expanded={why} onClick={() => setWhy(!why)}>Por quê?</button>}
      {(past || (!S.do && !last)) && <button className="primary" onClick={next}>Avançar</button>}</footer>
  </Spotlight>;
}
/** Dica de primeira vez. Não prende: tocar em qualquer lugar fecha a dica e o toque vale. */
function FirstTime() {
  const { g, ui, v } = useStore(), [l, setL] = useState<Lesson | null>(null), [i, setI] = useState(0), cur = useRef<Lesson | null>(null); cur.current = l;
  const end = () => { const x = cur.current; if (!x) return; learned(x, store.g, store.ui); setL(null); setI(0); if (store.ui.tip) store.set({ tip: false }); };
  useEffect(() => { // espera a tela assentar antes de falar
    if (l) { if (!l.when(g, ui)) end(); return; }
    const t = setTimeout(() => { const x = prefs.tips ? lessonFor(store.g, store.ui) : null; if (x) { setI(0); setL(x); if (store.live) store.set({ tip: true }); } }, 380); return () => clearTimeout(t);
  }, [v, l]);
  useEffect(() => { if (!l) return; const f = (e: Event) => { if (!(e.target as Element).closest('.guide') && !(e instanceof KeyboardEvent && e.key !== 'Escape')) end(); }; const t = setTimeout(() => addEventListener('click', f, true), 0); addEventListener('keydown', f); return () => { clearTimeout(t); removeEventListener('click', f, true); removeEventListener('keydown', f); }; }, [l]);
  useEffect(() => () => { if (store.ui.tip) store.set({ tip: false }); }, []);
  const S = l?.parts[i]; if (!l || !S) return null; const more = i < l.parts.length - 1;
  return <Spotlight id={l.id + i} at={[S.at]} mode="livre" soft label={`Dica: ${S.t}`}>
    <div role="status"><h2>{S.t}</h2><p>{S.p}</p></div>
    <footer>{i > 0 && <button className="link" onClick={() => setI(i - 1)}>Voltar</button>}<button className="link" onClick={() => { store.pref({ tips: false }); end(); store.toast('Dicas desligadas. Para religar: Ajustes'); }}>Desligar dicas</button><button className="primary" onClick={() => (more ? setI(i + 1) : end())}>{more ? 'Avançar' : 'Entendi'}</button></footer>
  </Spotlight>;
}
/** Antes da partida: escolher um país e começar. Não prende: a tela inteira continua respondendo. */
function Arrival() {
  const { ui } = useStore(); if (taught() || (ui.panel && ui.panel !== 'country')) return null; const c = ui.sel;
  return <Spotlight id={c ? 'governar' : 'escolher'} at={[c ? '.startbar .primary' : '.sugg']} mode="livre" soft clear={c ? '.sheet' : 'section.start'} prefer={['acima', 'direita', 'esquerda']} label="Tutorial: antes de começar">
    <div role="status"><h2>{c ? 'Comece a partida' : 'Primeiro, escolha um país'}</h2><p>{c ? 'Gostou? Toque em Governar. Lá dentro eu mostro cada passo. Para trocar, feche no X.' : 'Toque em uma sugestão. Quanto menos bolinhas cheias, mais fácil.'}</p></div>
    <footer><button className="link" onClick={() => store.endTeach()}>Pular tutorial</button></footer>
  </Spotlight>;
}
export function Tutor() {
  const { g, ui } = useStore(); if (ui.phase === 'start') return <Arrival />;
  const wait = ui.after.length > 0 || ui.busy || !!ui.ambiguous || (!!g.s.result && !ui.seenResult) || !g.s.c[g.s.player].alive;
  if (wait) return null;
  if (g.s.teach) return (g.s.teach === 5 && ui.run) || ui.panel === 'fate' ? null : <Opening />;
  return ui.flash ? null : <FirstTime />;
}
/** Troca do caminho, na tela de vitória. */
export function GoalPick() {
  const { g } = useStore();
  return <fieldset className="seg3"><legend>Sugestões no alto da tela seguem:</legend>{GOALS.map(([id, , t]) => <button key={id} aria-pressed={g.s.goal === id} onClick={() => store.setGoal(id)}>{t}</button>)}</fieldset>;
}
