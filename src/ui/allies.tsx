// Aliados na guerra: quem vai junto ao declarar e quem ainda pode ser chamado.
import { B } from '../core/balance';
import { alliesOf } from '../core/game';
import type { CountryId, War } from '../core/types';
import { name } from '../core/world';
import { power } from '../military/power';
import { callAlly, canCall } from '../military/war';
import { infl } from '../politics/politics';
import { Flag, Who, nf } from './bits';
import { store, useStore } from './store';

/** Escolha de quem luta junto, antes de declarar guerra. */
export function AllyPick({ ready, on, toggle }: { ready: CountryId[]; on: CountryId[]; toggle: (x: CountryId) => void }) {
  const { g } = useStore();
  return <fieldset className="pals"><legend>Aliados que vão com você</legend>{ready.map((x) => <label key={x}><input type="checkbox" checked={on.includes(x)} onChange={() => toggle(x)} /><Who id={x} /><small>força {nf(power(g, x))}</small></label>)}
    <small>Cada aliado chamado gasta {B.CALL_COST} da sua influência sobre ele.</small></fieldset>;
}
/** Na ficha da guerra: quem está do seu lado e quem falta chamar. */
export function AllyRows({ w }: { w: War }) {
  const { g } = useStore(), p = g.s.player, att = w.att === p || w.attAllies.includes(p), lead = w.att === p || w.def === p, foe = att ? w.def : w.att;
  const side = (att ? [w.att, ...w.attAllies] : [w.def, ...w.defAllies]).filter((x) => x !== p), rest = lead ? alliesOf(g, p).filter((x) => !side.includes(x) && x !== foe) : [];
  if (!side.length && !rest.length) return null;
  return <><h4>Aliados na guerra</h4><ul className="rows pal">
    {side.map((x) => <li key={x}><span className="who"><Flag id={x} w={24} /><span>{name(x)}<small>cansaço {nf(g.s.c[x].exh)}</small></span></span><b className="good">Luta com você</b></li>)}
    {rest.map((x) => { const no = canCall(g, p, x, foe, att); return <li key={x}><span className="who"><Flag id={x} w={24} /><span>{name(x)}<small>{no ?? `influência ${nf(infl(g, p, x))}, gasta ${B.CALL_COST}`}</small></span></span>{!no && <button className="ghost" onClick={() => store.act((y) => callAlly(y, w.id, p, x), `${name(x)} entrou na guerra`)}>Chamar<span className="vh"> {name(x)}</span></button>}</li>; })}
  </ul></>;
}
