// Objetivos de cada país: saem dos dados do próprio país (vizinhos, região, riquezas, posição no mundo) e, para alguns, de uma lista escrita à mão.
// Não têm prazo nem ordem. Metas e prêmios são valores de jogo.
import { B } from '../core/balance';
import { DEP, type Dep, LEVEL0, RICH0 } from '../core/deposits';
import { type Game, event, treaty } from '../core/game';
import { clamp } from '../core/rng';
import { de, o } from '../core/text';
import { BASE_REL, C, IDS, name, pairIx } from '../core/world';
import type { CountryId } from '../core/types';
import { ledger } from '../economy/economy';
import { level } from '../economy/resources';
import { power } from '../military/power';

export interface Mission { id: string; title: string; goal: string; need: number; now: (g: Game) => number; at?: CountryId; panel?: 'res' | 'mil' | 'eco' } // at: país para abrir em "ver"
const REGION: Record<string, string> = {
  'Western Asia': 'o Oriente Médio e o Cáucaso', 'Eastern Africa': 'a África Oriental', 'Southern Europe': 'o sul da Europa', 'Western Africa': 'a África Ocidental', Caribbean: 'o Caribe', 'South America': 'a América do Sul', 'South-Eastern Asia': 'o Sudeste Asiático',
  'Eastern Europe': 'o leste da Europa', 'Northern Europe': 'o norte da Europa', 'Western Europe': 'a Europa Ocidental', 'Middle Africa': 'a África Central', 'Southern Asia': 'o sul da Ásia', 'Central America': 'a América Central', 'Northern Africa': 'o norte da África', 'Eastern Asia': 'o Extremo Oriente',
  'Southern Africa': 'a África Austral', 'Central Asia': 'a Ásia Central', Africa: 'a África', Asia: 'a Ásia', Europe: 'a Europa', 'North America': 'a América do Norte', Oceania: 'a Oceania',
};
/** Escritos à mão: parceiros que combinam com o país. t: tipo de laço pedido com cada um. */
const HAND: Record<CountryId, { title: string; t: 'trade' | 'ally'; with: CountryId[]; need?: number }> = {
  BRA: { title: 'Ponte entre continentes', t: 'trade', with: ['CHN', 'IND', 'ZAF', 'DEU', 'NGA'], need: 3 }, USA: { title: 'Aliados nos dois oceanos', t: 'ally', with: ['GBR', 'JPN', 'KOR', 'AUS', 'CAN', 'DEU'], need: 5 }, CHN: { title: 'Nova Rota da Seda', t: 'trade', with: ['KAZ', 'PAK', 'IRN', 'TUR', 'KEN', 'ITA', 'EGY'], need: 4 },
  RUS: { title: 'Mercados do Oriente', t: 'trade', with: ['CHN', 'IND', 'VNM', 'IRN', 'TUR'], need: 3 }, IND: { title: 'Portas do Índico', t: 'trade', with: ['ARE', 'IDN', 'ZAF', 'AUS', 'KEN'], need: 3 }, FRA: { title: 'Motor da Europa', t: 'trade', with: ['DEU', 'ITA', 'ESP', 'BEL', 'NLD'], need: 4 },
  DEU: { title: 'Oficina do mundo', t: 'trade', with: ['USA', 'CHN', 'FRA', 'POL', 'JPN', 'TUR'], need: 4 }, GBR: { title: 'Rotas do Atlântico', t: 'trade', with: ['USA', 'CAN', 'NGA', 'IRL', 'AUS'], need: 3 }, JPN: { title: 'Arco do Pacífico', t: 'trade', with: ['USA', 'AUS', 'VNM', 'IDN', 'KOR', 'CHL'], need: 4 },
  ARG: { title: 'Do Prata ao Pacífico', t: 'trade', with: ['CHL', 'URY', 'BRA', 'PRY', 'BOL'], need: 4 }, MEX: { title: 'Encruzilhada das Américas', t: 'trade', with: ['USA', 'CAN', 'GTM', 'COL', 'JPN'], need: 3 }, TUR: { title: 'Entre dois mundos', t: 'trade', with: ['DEU', 'ITA', 'AZE', 'KAZ', 'SAU'], need: 3 },
  EGY: { title: 'Senhor do canal', t: 'trade', with: ['SAU', 'ITA', 'IND', 'CHN', 'GRC'], need: 3 }, ZAF: { title: 'Voz da África Austral', t: 'trade', with: ['BWA', 'NAM', 'MOZ', 'ZMB', 'AGO'], need: 3 }, NGA: { title: 'Gigante da África Ocidental', t: 'trade', with: ['GHA', 'CIV', 'SEN', 'BEN', 'CMR'], need: 3 },
  SAU: { title: 'Além do petróleo', t: 'trade', with: ['JPN', 'KOR', 'IND', 'DEU', 'CHN'], need: 3 }, AUS: { title: 'Vizinho do Pacífico', t: 'trade', with: ['IDN', 'NZL', 'PNG', 'JPN', 'FJI'], need: 4 }, PRT: { title: 'Laços da língua', t: 'trade', with: ['BRA', 'AGO', 'MOZ', 'CPV', 'TLS'], need: 3 },
  ESP: { title: 'Pontes ibero-americanas', t: 'trade', with: ['MEX', 'ARG', 'COL', 'CHL', 'PER'], need: 3 }, IDN: { title: 'Mil ilhas, mil rotas', t: 'trade', with: ['MYS', 'SGP', 'AUS', 'IND', 'JPN'], need: 4 }, AGO: { title: 'Laços da língua', t: 'trade', with: ['BRA', 'PRT', 'MOZ', 'ZAF'], need: 3 }, MOZ: { title: 'Laços da língua', t: 'trade', with: ['BRA', 'PRT', 'AGO', 'ZAF'], need: 3 },
  VAT: { title: 'Paz entre os povos', t: 'trade', with: ['ITA', 'POL', 'BRA', 'PHL', 'ESP'], need: 2 }, SGP: { title: 'Porto do mundo', t: 'trade', with: ['CHN', 'USA', 'IDN', 'MYS', 'IND', 'JPN'], need: 4 }, CHE: { title: 'Banco de todos', t: 'trade', with: ['DEU', 'FRA', 'ITA', 'USA', 'JPN'], need: 4 },
};
const br = (a: CountryId, b: CountryId) => BASE_REL[pairIx(a, b)];
const cache: Record<CountryId, Mission[]> = {};
export function missionsOf(p: CountryId): Mission[] {
  if (cache[p]) return cache[p];
  const me = C[p], out: Mission[] = [], rank = [...IDS].sort((a, b) => C[b].gdp[0] - C[a].gdp[0]), r = rank.indexOf(p);
  // 1. passar um país maior; quem já é o maior abre distância do segundo
  const up = r > 0 ? ([...rank.slice(0, r)].reverse().find((x) => C[x].gdp[0] >= me.gdp[0] * 1.35) ?? rank[0]) : rank[1];
  out.push({ id: 'passar', title: r > 0 ? `Passar ${o(up)}` : `Abrir distância ${de(up)}`, goal: r > 0 ? `Tenha um poder econômico maior que o ${de(up)}` : `Tenha uma economia 50% maior que a ${de(up)}`, need: 100, at: up, now: (g) => (g.s.c[up].alive ? (100 * g.d.e[p]) / Math.max(1, g.d.e[up] * (r > 0 ? 1 : 1.5)) : 100) });
  // 2. liderar a região: aliados, associados, vassalos ou territórios
  let area = IDS.filter((x) => x !== p && C[x].sub === me.sub), key = me.sub; if (area.length < 3) { area = IDS.filter((x) => x !== p && C[x].cont === me.cont); key = me.cont; }
  const k = Math.min(4, Math.max(2, Math.round(area.length * 0.3)));
  out.push({ id: 'regiao', title: `Liderar ${REGION[key] ?? 'a região'}`, goal: `Tenha ${k} países da região como aliados, associados, vassalos ou parte do seu território`, need: k, now: (g) => area.filter((x) => g.s.t[x].owner === p || g.s.c[x].patron === p || (g.s.c[x].alive && treaty(g, 'ally', p, x))).length });
  // 3. a maior riqueza do próprio solo; sem jazida, fornecedores
  const dep = (Object.keys(RICH0[p] ?? {}) as Dep[]).filter((d) => (LEVEL0[p][d] ?? 0) < 3).sort((a, b) => RICH0[p][b]! * DEP[b].value - RICH0[p][a]! * DEP[a].value)[0];
  if (dep) out.push({ id: 'riqueza', title: `${DEP[dep].name} em plena força`, goal: `Leve a exploração de ${DEP[dep].name.toLowerCase()} do seu país ao nível 3`, need: 3, now: (g) => (g.s.t[p].owner === p ? level(g, p, dep) : 0), panel: 'res' });
  else out.push({ id: 'riqueza', title: 'Vender ao mundo', goal: 'Tenha a renda de comércio como metade da sua receita', need: 50, now: (g) => { const L = ledger(g, p); return (100 * L.trade) / Math.max(1, L.revenue); }, panel: 'eco' });
  // 4. o vizinho que preocupa: superar em força, ou garantir a paz
  const near = [...new Set(IDS.filter((x) => x !== p && C[x].cont === me.cont))].sort((a, b) => br(p, a) - br(p, b))[0], foe = near && br(p, near) <= -20 ? near : null;
  if (foe) out.push({ id: 'rival', title: `Não temer ${o(foe)}`, goal: `Tenha força militar igual ou maior que a ${de(foe)}, ou relação de 30 com o país`, need: 100, at: foe, now: (g) => (!g.s.c[foe].alive || g.s.rel[pairIx(p, foe)] >= 30 ? 100 : Math.min(100, (100 * power(g, p)) / Math.max(1, power(g, foe)))) });
  else out.push({ id: 'rival', title: 'Amigos por perto', goal: 'Tenha 3 alianças defensivas', need: 3, now: (g) => g.d.alive.filter((x) => treaty(g, 'ally', p, x)).length });
  // 5. escrito à mão, ou um parceiro distante
  const h = HAND[p];
  if (h) { const n = h.need ?? h.with.length; out.push({ id: 'proprio', title: h.title, goal: `${h.t === 'trade' ? 'Tenha acordo comercial' : 'Seja aliado'} ${h.t === 'trade' ? 'com' : 'de'} ${n} destes: ${h.with.map(name).join(', ')}`, need: n, now: (g) => h.with.filter((x) => g.s.c[x].alive && treaty(g, h.t, p, x)).length }); }
  else { const far = rank.slice(0, 40).filter((x) => C[x].cont !== me.cont).sort((a, b) => br(p, b) - br(p, a) || C[b].gdp[0] - C[a].gdp[0]).slice(0, 5); out.push({ id: 'proprio', title: 'Do outro lado do mapa', goal: `Tenha acordo comercial com 2 destes: ${far.map(name).join(', ')}`, need: 2, now: (g) => far.filter((x) => g.s.c[x].alive && treaty(g, 'trade', p, x)).length }); }
  return (cache[p] = out);
}
export const missionPrize = (g: Game) => ({ cr: Math.round(2 * ledger(g, g.s.player).revenue), pi: 10, stab: 5 });
export const missionPct = (g: Game, m: Mission) => (g.s.missions?.[m.id] !== undefined ? 1 : clamp(m.now(g) / m.need, 0, 1));
/** Já nascer com a meta cumprida não vale prêmio: vira objetivo já concluído, sem recompensa. */
export function missionStep(g: Game) {
  const s = g.s, p = s.player, x = s.c[p]; if (!x.alive) return;
  const done = (s.missions ??= {});
  for (const m of missionsOf(p)) {
    if (done[m.id] !== undefined || m.now(g) < m.need) continue;
    done[m.id] = s.month; if (s.month <= 1) continue;
    const z = missionPrize(g); x.treasury += z.cr; x.pi = Math.min(B.PI_MAX, x.pi + z.pi); x.stab = Math.min(100, x.stab + z.stab);
    event(g, 'politica', [p], `Objetivo cumprido, ${m.title}: +${z.cr} Cr, +${z.pi} de influência, +${z.stab} de estabilidade`, 75);
    if (missionsOf(p).every((y) => done[y.id] !== undefined)) { x.nationAt = s.month; event(g, 'politica', [p], `Todos os objetivos ${de(p)} cumpridos: orgulho nacional por alguns anos`, 90); }
  }
}
