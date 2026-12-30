// Aviso de coalizão: quanto falta, quem atacaria e quando.
import { type Risk, calmIn } from '../ai/coalition';
import { B } from '../core/balance';
import { dateOf } from '../core/game';
import type { CountryId } from '../core/types';
import { name } from '../core/world';
import { Bar, Flag, nf } from './bits';
import { store } from './store';

const Flags = ({ ids }: { ids: CountryId[] }) => <span className="whos">{ids.map((c) => <span key={c}><Flag id={c} w={22} />{name(c)}</span>)}</span>;
const months = (n: number) => `${n} ${n === 1 ? 'mês' : 'meses'}`;
/** r: risco previsto ou atual. alt: escolha que assusta menos, se houver. */
export function CoalitionNote({ r, alt }: { r: Risk; alt?: string }) {
  const now = r.from <= store.g.s.month + 1, gap = Math.max(1, Math.ceil(r.limit - r.threat)), after = !now && r.threat >= r.limit;
  return <section className={'coal ' + r.level} aria-label="Risco de coalizão"><header><b>{r.level === 'high' ? 'Coalizão possível' : r.level === 'mid' ? 'Coalizão se aproxima' : 'Sem risco de coalizão'}</b><span>ameaça {nf(r.threat)} de {r.limit}</span></header>
    <Bar v={r.threat / r.limit} label="Ameaça até o limite da coalizão" tone={r.level === 'low' ? 'teal' : r.level === 'mid' ? 'amb' : 'red'} />
    {r.level === 'low' && <p>Faltam {gap} de ameaça para as potências se unirem contra você.</p>}
    {r.level === 'mid' && (after ? <p>Um ataque só pode vir a partir de {dateOf(r.from)}, e até lá a ameaça deve cair abaixo do limite.</p> : <p>Faltam {gap}. Potências já se afastam e podem ajudar quem você atacar.</p>)}
    {r.level === 'high' && (r.heads.length ? <><p>{now ? 'Já no próximo mês' : `A partir de ${dateOf(r.from)}`}, {r.heads.length > 1 ? 'qualquer uma destas potências pode' : 'esta potência pode'} liderar um ataque (estimativa):</p><Flags ids={r.heads.slice(0, 5)} />{r.pals.length > 0 && <><p>Com apoio de:</p><Flags ids={r.pals.slice(0, 4)} /></>}</> : <p>A ameaça passou do limite, mas hoje nenhuma potência tem força e raiva suficientes para atacar. Isso pode mudar.</p>)}
    {r.level !== 'high' && r.level !== 'low' && r.wary.length > 0 && <><p>Mais desconfiados:</p><Flags ids={r.wary} /></>}
    {r.near && <p>Seu limite caiu de {B.COALITION} para {r.limit} porque você está perto de vencer.</p>}
    {r.level === 'high' && <p>Em paz, a ameaça cai cerca de 1 por mês: abaixo do limite em {months(calmIn(r))}. Pactos de não agressão e boa relação também atrasam ou afastam potências.</p>}
    {alt && <p className="good">{alt}</p>}</section>;
}
