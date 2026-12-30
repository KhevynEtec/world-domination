// Três passos do começo, feitos na própria partida. Cada um cabe em duas linhas; o motivo fica atrás de "Por quê?".
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import type { Path } from '../core/types';
import { O, plural } from '../core/text';
import { Icon, cr, sgn } from './bits';
import { STEPS, firstIncome } from './guide';
import { prefs } from './prefs';
import { store, useStore } from './store';

export const GOALS: [Path, string, string, string][] = [
  ['economica', 'eco', 'Comércio', 'Faça países dependerem de você. O mais simples.'],
  ['diplomatica', 'dip', 'Diplomacia', 'Ganhe influência e o voto do mundo.'],
  ['militar', 'mil', 'Força', 'Vença guerras e tome territórios. O mais arriscado.'],
];
export function Teach({ go }: { go: (x: { panel: 'res' } | { country: string; act: string }) => void }) {
  const { g, ui, mapV } = useStore(), n = g.s.teach ?? 0, [why, setWhy] = useState(false), first = useMemo(() => (n === 1 ? firstIncome(g) : null), [g, mapV, n, g.s.month]);
  useEffect(() => setWhy(false), [n]);
  if (!n || ui.panel || ui.after.length || ui.busy) return null;
  const S: Record<number, { t: string; p: ReactNode; w: string; b?: ReactNode }> = {
    1: { t: 'Ganhe dinheiro', p: first?.kind === 'trade' ? <>{O(first.c)} {plural(first.c) ? 'aceitam' : 'aceita'} comércio hoje: <b className="good">{sgn(first.v, 1)} Cr</b> por mês.</> : first ? <>Explore {first.n} no seu território: <b className="good">{sgn(first.v, 1)} Cr</b> por mês.</> : 'Toque em um país no mapa para ver o que ele aceita.',
      w: 'O tesouro paga tudo: forças, investimentos e ajuda. Um acordo não custa dinheiro, só influência, e rende todo mês para os dois lados.', b: first && <button className="primary" onClick={() => go(first.kind === 'trade' ? { country: first.c, act: 'trade' } : { panel: 'res' })}>{first.kind === 'trade' ? 'Ver acordo' : 'Ver jazidas'}</button> },
    2: { t: prefs.clock === 'corrido' ? 'Solte o tempo' : 'Passe o mês', p: prefs.clock === 'corrido' ? <>Dê quantas ordens quiser. Depois toque em <b>Seguir</b> e os dias correm.</> : <>Dê quantas ordens quiser. Depois toque em <b>Mês</b>.</>, w: prefs.clock === 'corrido' ? 'Pause quando quiser: com o tempo parado, as ordens continuam valendo. Quando um mês termina, o dinheiro entra e os outros países agem.' : 'Nada acontece enquanto você pensa. Ao passar o mês, os outros países também agem, o dinheiro entra e as ordens avançam.', b: <button className="primary" onClick={() => (prefs.clock === 'corrido' ? store.play(true) : store.next())}>{prefs.clock === 'corrido' ? 'Seguir' : 'Passar o mês'}</button> },
    3: { t: 'Escolha como vencer', p: ui.recap ? <>Seu tesouro mudou <b className={ui.recap.cash < 0 ? 'bad' : 'good'}>{sgn(ui.recap.cash)} Cr</b> e está em {cr(g.s.c[g.s.player].treasury)}. E agora?</> : 'Há três caminhos, e basta completar um.', w: 'A escolha não proíbe nada: só muda a sugestão no alto da tela. Você troca quando quiser em Vitória. Os rivais também correm para vencer.' },
  };
  const s = S[n];
  return <aside className={'tip teach s' + n} aria-label={`Primeiros passos, ${n} de ${STEPS}`}>
    <header><h2>{s.t}</h2><span className="dots" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span><small>{n} de {STEPS}</small></header>
    <p>{s.p}</p>
    {n === 3 && <ul className="goals">{GOALS.map(([id, ic, t, d]) => <li key={id}><button onClick={() => store.setGoal(id)}><Icon n={ic} s={24} /><span><b>{t}</b><small>{d}</small></span></button></li>)}</ul>}
    {why && <p className="whyb" id="porque">{s.w}</p>}
    <footer><button className="link" aria-expanded={why} onClick={() => setWhy(!why)}>Por quê?</button><button className="link" onClick={() => store.endTeach()}>Pular</button>{s.b}</footer>
  </aside>;
}
/** Troca do caminho, na tela de vitória. */
export function GoalPick() {
  const { g } = useStore();
  return <fieldset className="seg3"><legend>Sugestões no alto da tela seguem:</legend>{GOALS.map(([id, , t]) => <button key={id} aria-pressed={g.s.goal === id} onClick={() => store.setGoal(id)}>{t}</button>)}</fieldset>;
}
