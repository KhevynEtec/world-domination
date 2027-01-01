import { GameOptions } from './settings';
import { type ReactNode, useState } from 'react';
import { B, PROFILE, RES_NAMES } from '../core/balance';
import { type Game, alliesOf, atWar, clientsOf, key, rel, sideOf, sizeOf, treaty } from '../core/game';
import { difficulty } from '../core/newgame';
import { ao, o as art } from '../core/text';
import type { CountryId, Factor } from '../core/types';
import { C, name } from '../core/world';
import { canInvest, dependence, invest, investCost, resource } from '../economy/economy';
import { power } from '../military/power';
import { canDeclare, declareWith, forecast, justification, outlook, readyAllies } from '../military/war';
import * as D from '../politics/politics';
import { DepRow } from './ResourcesPanel';
import { CanForm, NationHint } from './nations';
import { nationsBy } from '../core/nations';
import { limitOf, risk } from '../ai/coalition';
import { CoalitionNote } from './coalition';
import { AllyPick } from './allies';
import { ProvinceList, ProvinceNote } from './provinces';
import { WarCard } from './war';
import { Bar, Factors, Icon, Stat, cr, nf, people, sgn, usd, useKept } from './bits';
import { DoctrineNote } from './doctrines';
import { RivalNote } from './generals';
import { RebelNote } from './groups';
import { Dare } from './feats';
import { SpyPick } from './spies';
import { canSend, opsOf } from '../politics/spies';
import { UltCard, UltPick } from './ultimatum';
import { ultBetween } from '../military/ultimatum';
import { store, useStore } from './store';
const SRC = { o: 'Banco Mundial', e: 'estimativa', j: 'valor de jogo' };

export function traits(id: CountryId, g: Game): { good: string[]; bad: string[] } {
  const c = C[id], good: string[] = [], bad: string[] = [], pc = (c.gdp[0] / c.pop[0]) * 1000, rk = g.d.rank.indexOf(id);
  if (rk < 12) good.push('Uma das maiores economias do mundo'); if (c.km2 > 2.5e6) good.push('Território continental'); if (c.pop[0] > 100) good.push('Grande mercado interno');
  c.res.forEach((v, i) => { if (v >= 2) good.push(['Exportador de energia', 'Potência agrícola', 'Riqueza mineral', 'Liderança tecnológica'][i]); if (v <= -2) bad.push(['Depende de energia importada', 'Depende de alimentos importados', 'Sem minerais estratégicos', 'Atraso tecnológico'][i]); });
  if (pc > 40000) good.push('População de alta renda'); if (pc < 3000) bad.push('Renda por habitante muito baixa');
  if (c.blocs.length >= 2) good.push('Bem conectado: ' + c.blocs.slice(0, 2).join(' e '));
  if (alliesOf(g, id).length) good.push('Começa com aliados'); if (!c.coastal) bad.push('Sem saída para o mar'); if (c.km2 < 3000) bad.push('Território minúsculo'); if (rk > 110) bad.push('Economia pequena');
  const strong = [...g.d.adj[id].keys()].filter((x) => power(g, x) > power(g, id) * 1.8).length; if (strong) bad.push(strong > 1 ? `${strong} vizinhos bem mais fortes` : 'Um vizinho bem mais forte');
  if (g.s.c[id].stab < 50) bad.push('Estabilidade frágil'); if (c.res[0] === -1 && !bad.length) bad.push('Importa parte da energia'); if (!bad.length) bad.push('Rivais atentos a cada passo'); if (!good.length) good.push('Longe dos holofotes');
  return { good: good.slice(0, 4), bad: bad.slice(0, 4) };
}
export const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`Dificuldade ${n} de 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;

export function Profile({ id, g }: { id: CountryId; g: Game }) {
  const c = C[id], s = g.s.c[id], rk = g.d.rank.indexOf(id) + 1, started = store.ui.phase === 'play', T = traits(id, g);
  const pw = [...g.d.alive].sort((a, b) => power(g, b) - power(g, a)).indexOf(id) + 1;
  return <>
    <dl className="stats">
      <Stat k={started ? 'PIB (simulado)' : 'PIB'} v={usd(g.d.gdp[id] && started ? g.d.gdp[id] : c.gdp[0])} sub={started ? `início: ${usd(c.gdp[0])}` : `${SRC[c.gdp[2]]}, ${c.gdp[1]}`} />
      <Stat k="População" v={people(c.pop[0])} sub={`${SRC[c.pop[2]]}, ${c.pop[1]}`} />
      <Stat k="Território" v={`${nf(sizeOf(g, id, 'km2'))} km²`} sub={`área calculada${g.d.own[id].length > 1 ? `, mais ${g.d.own[id].length - 1} ${g.d.own[id].length === 2 ? 'território' : 'territórios'}` : ''}`} />
      <Stat k="Capital" v={c.capital} sub={c.cont === 'North America' || c.cont === 'South America' ? 'Américas' : { Europe: 'Europa', Asia: 'Ásia', Africa: 'África', Oceania: 'Oceania' }[c.cont]} />
      <Stat k="Poder econômico" v={nf(g.d.e[id])} sub={`${rk}º do mundo`} /><Stat k="Força militar" v={nf(power(g, id))} sub={`${pw}º do mundo`} />
      <Stat k="Estabilidade" v={`${nf(s.stab)}/100`} tone={s.stab < 40 ? 'bad' : undefined} /><Stat k="Votos mundiais" v={D.votes(g, id)} sub={`perfil ${PROFILE[s.profile].name.toLowerCase()}`} />
    </dl>
    <div className="reslist" role="list" aria-label="Recursos">{RES_NAMES.map((n, i) => { const v = started ? resource(g, id, i) : c.res[i]; return <span role="listitem" key={n} className={v < 0 ? 'bad' : v > 0 ? 'good' : ''}>{n} <b>{v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'}</b></span>; })}</div>
    {!started && <div className="traits"><ul className="good">{T.good.map((x) => <li key={x}>{x}</li>)}</ul><ul className="bad">{T.bad.map((x) => <li key={x}>{x}</li>)}</ul></div>}
    <ProvinceList id={id} />
  </>;
}

interface Action { id: string; title: string; cost?: string; err: string | null; chip?: { t: string; ok: boolean }; info?: string; factors?: Factor[]; total?: number; go: () => void; danger?: boolean; cta: string; extra?: ReactNode; body?: ReactNode }
function ActionRow({ a, open, toggle }: { a: Action; open: boolean; toggle: () => void }) {
  return <li className={'act' + (open ? ' open' : '')}>
    <button className="acthead" aria-expanded={open} onClick={toggle}><span className="t">{a.title}{a.cost && <small>{a.cost}</small>}</span>{a.chip && <span className={'chip ' + (a.chip.ok ? 'good' : 'bad')}>{a.chip.t}</span>}</button>
    {open && <div className="actbody">{a.body ?? <ActionBody a={a} />}</div>}
  </li>;
}
const ActionBody = ({ a }: { a: Action }) => <>{!a.err && a.extra}{a.info && <p>{a.info}</p>}{a.err ? <p className="why">{a.err}</p> : <button className={'primary' + (a.danger ? ' danger' : '')} onClick={a.go}>{a.cta}{a.cost ? ` (${a.cost.replace(' pontos de influência', ' de influência')})` : ''}</button>}{a.factors && <Factors f={a.factors} total={a.total} />}</>;
const QUICK = [['trade', 'Comércio', 'eco'], ['inf', 'Influência', 'dip'], ['inv', 'Investir', 'plus'], ['war', 'Guerra', 'mil']] as const;
const QSHORT = (t: string) => t.replace(/ \(.*/, '').replace('Vantagem esmagadora', 'Esmagadora');
export function CountryPanel({ id }: { id: CountryId }) {
  const { g, ui } = useStore(), p = g.s.player, open = ui.act, setOpen = (k: string | null) => store.set({ act: k, size: k ? Math.max(1, store.ui.size) as 1 | 2 : store.ui.size }), [tab, setTab] = useKept<'act' | 'info'>('ficha' + id, 'act', ui.dir < 0), [solo, setSolo] = useState<CountryId[]>([]), [hard, setHard] = useState(false);
  const c = g.s.c[id];
  if (!c.alive) { const own = g.s.t[id]?.owner; return <p>{name(id)} perdeu a independência{own ? `. O território é controlado por ${name(own)}.` : '.'}</p>; }
  if (id === p) return <><ProvinceNote id={id} /><p className="lead">{PROFILE[c.profile].desc}</p>{nationsBy(p).length > 0 && <button className="hint" onClick={() => store.open('nations')}><Icon n="win" s={18} /><span>Formar nações: {nationsBy(p).map((q) => q.name).join(', ')}</span></button>}<DoctrineNote id={id} /><button className="hint" onClick={() => store.open('doct')}><Icon n="fork" s={18} /><span>Doutrinas do seu país</span></button><button className="hint" onClick={() => store.open('grp')}><Icon n="people" s={18} /><span>Governo e povo: o que cada grupo pensa</span></button><Profile id={id} g={g} /><h3>Por que a estabilidade caminha para {nf(D.stabilityTarget(g, id))}</h3><Factors f={D.stabilityFactors(g, id)} />{c.threat > 1 && <><h3>Ameaça {nf(c.threat)}</h3><p>Conquistas assustam o mundo. A ameaça cai sozinha com a paz.</p><CoalitionNote r={risk(g, p)} /></>}</>;
  const r = Math.round(rel(g, p, id)), i = D.infl(g, p, id), dep = dependence(g, id, p), war = atWar(g, p, id), acts: Action[] = [], toggle = (k: string) => setOpen(open === k ? null : k);
  const rivals = Object.keys(g.s.infl).filter((k) => k.endsWith('>' + id) && !k.startsWith(p)).map((k) => [k.slice(0, 3), g.s.infl[k]] as const).sort((a, b) => b[1] - a[1]).slice(0, 2);
  const treatyAct = (t: 'trade' | 'nap' | 'ally', title: string, info: string) => {
    if (treaty(g, t, p, id)) { acts.push({ id: t, title: `Romper: ${title.toLowerCase()}`, info: `Relação ${D.BREAK[t][0]}, confiança −${D.BREAK[t][1]}.${t === 'trade' ? '' : ` Trégua de ${D.NOTICE[t]} meses antes de qualquer guerra.`} Outro igual, só daqui a ${B.GRUDGE} meses.`, err: null, cta: 'Romper tratado', danger: true, go: () => store.act((x) => D.breakTreaty(x, t, p, id), 'Tratado rompido') }); return; }
    const v = D.verdict(g, t, p, id), err = D.canPropose(g, t, p, id); if (t === 'ally') { const spy = opsOf(g, p).some((x) => x.b === id), proof = (g.s.proof?.[key(p, id)] ?? 0) > g.s.month; if (spy || proof) info += ` Ao assinar, ${[spy && 'seu espião volta sem resultado', proof && 'as provas contra o país perdem o valor'].filter(Boolean).join(' e ')}.`; }
    acts.push({ id: t, title, cost: `${D.TREATY_COST[t]} pontos de influência`, info, factors: v.factors, total: v.score, chip: { t: v.score >= 0 ? 'Aceitaria' : `Recusaria (${sgn(v.score)})`, ok: v.score >= 0 }, err: err ?? (v.score < 0 ? 'Recusaria hoje. Melhore os fatores abaixo.' : null), cta: 'Enviar proposta', go: () => { if (store.act((x) => D.propose(x, t, p, id), `${name(id)} aceitou`)) setOpen(null); } });
  };
  if (!war) {
    treatyAct('trade', 'Acordo comercial', `Renda mensal para os dois. ${g.d.trade[p].length} acordos em vigor.`);
    acts.push({ id: 'inf', title: 'Missão de influência', cost: `${D.inflCost(g, id)} pontos de influência`, chip: { t: '+' + nf(D.inflGain(g, p, id)), ok: true }, info: `Sua influência: ${nf(i)}. Com 50 e boa relação, vira país associado e soma ${D.votes(g, id)} votos ao seu apoio mundial.`, err: D.canInfluence(g, p, id), cta: 'Enviar missão', go: () => store.act((x) => D.influence(x, p, id), 'Influência ampliada') });
    const lvl = g.s.invest[key(p, id)] ?? 0;
    acts.push({ id: 'inv', title: lvl ? `Investir mais (nível ${lvl} de 3)` : 'Investir no país', cost: `${cr(investCost(g, p, id, Math.min(lvl, 2)))} Cr`, info: `Rende todo mês. Hoje ${nf(dep * 100)}% da economia depende de você; com 25%, conta para a vitória.`, err: canInvest(g, p, id), cta: 'Investir', go: () => store.act((x) => invest(x, p, id), 'Investimento feito') });
    acts.push({ id: 'gift', title: 'Enviar ajuda', cost: `${cr(D.giftCost(g, id))} Cr e ${D.GIFT_PI} ponto`, info: 'Relação +14, que se desfaz com o tempo. Uma ajuda por vez.', err: D.canGift(g, p, id), cta: 'Enviar ajuda', go: () => store.act((x) => D.gift(x, p, id), 'Ajuda enviada') });
    treatyAct('nap', 'Pacto de não agressão', 'Impede guerra entre os dois por 36 meses.');
    treatyAct('ally', 'Aliança defensiva', `Se um for atacado, o outro é chamado a defender. Com ${B.CALL_INFL} de influência, o aliado também luta nas guerras que você declarar.`);
    if (c.patron === p) acts.push({ id: 'int', title: 'Integrar pacificamente', cost: `${cr(D.integrateCost(g, id))} Cr`, info: `O país passa a fazer parte do seu, sem guerra. Ameaça +${nf(D.integrateFear(g, p, id))}${g.s.c[p].threat + D.integrateFear(g, p, id) >= limitOf(g, p) ? ': uma coalizão pode se formar' : ''}.`, err: D.canIntegrate(g, p, id), cta: 'Integrar', go: () => { if (store.act((x) => D.integrate(x, p, id), 'Integração concluída')) store.select(null); } });
    if (key(p, id) in g.s.sanctions) acts.push({ id: 'san', title: 'Suspender sanções', err: g.s.month - g.s.sanctions[key(p, id)] < 6 ? 'Sanções duram no mínimo 6 meses' : null, cta: 'Suspender', go: () => store.act((x) => D.liftSanction(x, p, id), 'Sanções suspensas') });
    else acts.push({ id: 'san', title: 'Impor sanções', cost: `${D.SANCTION_PI} pontos de influência`, info: 'Encerra o comércio, reduz a receita e a estabilidade do alvo. Relação −35.', err: D.canSanction(g, p, id), cta: 'Sancionar', danger: true, go: () => store.act((x) => D.sanction(x, p, id), 'Sanções em vigor') });
    const ready = readyAllies(g, p, id), pals = ready.filter((x) => !solo.includes(x)), f = forecast(g, p, id, pals), out = outlook(f.ratio), why = justification(g, p, id), err = canDeclare(g, p, id);
    acts.push({ id: 'war', title: 'Declarar guerra', danger: true, err, chip: err ? undefined : { t: ['', 'Derrota', 'Desvantagem', 'Incerto', 'Vantagem', 'Vantagem'][out.lvl], ok: out.lvl >= 4 }, info: `${why ? `Motivo: ${why.toLowerCase()}${/^(Inimizade|Provas)/.test(why) ? ', com ameaça +5' : ''}.` : 'Sem motivo: estabilidade −10 e ameaça +9.'}${!why && g.s.c[p].threat + 9 >= limitOf(g, p) ? ' Isso basta para uma coalizão contra você.' : ''} ${f.defs.length ? `Defenderiam o alvo: ${f.defs.map(name).join(', ')}.` : 'Ninguém deve defender o alvo.'} ${f.reach?.kind === 'sea' ? 'Ataque por mar: só parte da força chega.' : ''} Combates começam no mês seguinte. O preparo real do inimigo é desconhecido.`, extra: ready.length ? <AllyPick ready={ready} on={pals} toggle={(x) => setSolo(solo.includes(x) ? solo.filter((y) => y !== x) : [...solo, x])} /> : undefined, cta: `Declarar guerra ${ao(id)}`, go: () => { if (store.act((x) => declareWith(x, p, id, pals))) { store.open(null); setTimeout(() => window.dispatchEvent(new CustomEvent('wd-focus', { detail: id })), 60); store.flash(p, id, `Guerra contra ${art(id)}`); } } });
  }
  { const no = canSend(g, p, id), op = opsOf(g, p).some((x) => x.b === id); acts.unshift({ id: 'spy', title: 'Espionagem', cost: op ? 'espião em missão' : no ? undefined : 'saber a verdade, sabotar, achar motivo ou apoiar golpe', err: null, cta: '', go: () => {}, body: <SpyPick id={id} /> }); }
  const ult = ultBetween(g, p, id);
  const fight = war ? g.s.wars.find((w) => [w.att, w.def].includes(p) && [w.att, w.def].includes(id)) ?? g.s.wars.find((w) => sideOf(w, p) && sideOf(w, id)) : undefined, cur = QUICK.some((q) => q[0] === open) ? acts.find((a) => a.id === open) : undefined;
  return <>
    <ProvinceNote id={id} />
    <div className="relrow"><div><span>Relação</span><b className={r < 0 ? 'bad' : r > 0 ? 'good' : ''}>{sgn(r)}</b><Bar v={(r + 100) / 200} label="Relação" tone={r < 0 ? 'red' : 'teal'} /></div><div><span>Sua influência</span><b>{nf(i)}</b><Bar v={i / 100} label="Influência" /></div><div><span>Depende de você</span><b>{nf(dep * 100)}%</b><Bar v={dep} label="Dependência" /></div></div>
    {ult && !fight && <UltCard u={ult} />}
    {fight ? <WarCard w={fight} /> : <div className="quick">{QUICK.map(([k, t, ic]) => { const a = acts.find((x) => x.id === k); return a && <button key={k} aria-expanded={open === k} className={k === 'war' ? 'danger' : ''} onClick={() => toggle(k)}><Icon n={ic} /><b>{treaty(g, 'trade', p, id) && k === 'trade' ? 'Romper' : t}</b><small className={a.chip ? (a.chip.ok ? 'good' : 'bad') : ''}>{k === 'inv' ? a.cost : a.err && k !== 'trade' ? 'indisponível' : a.chip ? QSHORT(a.chip.t) : 'em vigor'}</small></button>; })}</div>}
    {cur && !fight && <div className="actbody pick">{cur.id === 'war' && !ult && !cur.err && <div className="seg" role="group" aria-label="Como agir"><button aria-pressed={!hard} onClick={() => setHard(false)}>Ultimato</button><button aria-pressed={hard} onClick={() => setHard(true)}>Guerra direta</button></div>}{cur.id === 'war' && !ult && !cur.err && !hard ? <UltPick id={id} /> : <ActionBody a={cur} />}{cur.id === 'war' && <><b>O que há para ganhar</b><DepRow id={id} /></>}</div>}
    {c.patron && c.patron !== p && <p className="note">{c.bond === 'vassal' ? 'Vassalo' : 'País associado'} de {name(c.patron)}. Supere a influência dele em 10 para trazê-lo ao seu lado.</p>}
    {c.patron === p && <p className="note">{c.bond === 'vassal' ? 'Seu vassalo: paga 12% da receita.' : 'Seu país associado: soma votos e receita.'}</p>}
    <RebelNote id={id} /><NationHint id={id} />
    <div className="tabs" role="tablist"><button role="tab" aria-selected={tab === 'act'} onClick={() => setTab('act')}>Mais ações</button><button role="tab" aria-selected={tab === 'info'} onClick={() => setTab('info')}>Sobre o país</button></div>
    {tab === 'act' ? <ul className="acts">{fight && <li><p>Em guerra, só espiões agem. A paz abre as outras ações.</p></li>}{acts.filter((a) => !QUICK.some((q) => q[0] === a.id)).map((a) => <ActionRow key={a.id} a={a} open={open === a.id} toggle={() => toggle(a.id)} />)}</ul> : <>
      <Profile id={id} g={g} /><DoctrineNote id={id} /><RivalNote id={id} /><h3>Riquezas naturais</h3><DepRow id={id} /><h3>Por que a relação é {sgn(r)}</h3><Factors f={D.relationFactors(g, p, id)} />
      <h3>Laços</h3><p>{alliesOf(g, id).length ? `Aliados: ${alliesOf(g, id).map(name).join(', ')}.` : 'Sem alianças.'} {clientsOf(g, id).length ? `Lidera: ${clientsOf(g, id).slice(0, 6).map(name).join(', ')}.` : ''} {rivals.length ? `Disputam influência: ${rivals.map(([k, v]) => `${name(k)} (${nf(v)})`).join(', ')}.` : ''}</p></>}
  </>;
}
export function StartCard({ id }: { id: CountryId }) {
  const { g } = useStore(), d = difficulty(g, id);
  return <><GameOptions /><Dare id={id} /><ProvinceNote id={id} />{g.d.e[id] < 6 && <p className="note"><b>País minúsculo.</b> As metas são menores para você, e o caminho viável é o comércio: poucos parceiros, muita influência em cada um. Pela força, é sobreviver.</p>}<div className="diff"><Stars n={d.lvl} /><span>{['', 'Muito fácil', 'Fácil', 'Média', 'Difícil', 'Muito difícil'][d.lvl]}: {d.why}</span></div><Profile id={id} g={g} /><CanForm id={id} /><h3>Riquezas naturais</h3><DepRow id={id} /><p className="fine">Recursos, força, votos e estabilidade são valores de jogo, não medidas oficiais.</p></>;
}
