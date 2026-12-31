// Conquistas e desafios: metas que ficam guardadas no aparelho, de uma partida para outra. Aqui só as condições; quem guarda é a interface.
import { doctsOf } from '../politics/doctrines';
import { tier } from '../politics/groups';
import { roster, stars } from '../military/generals';
import { slots } from '../economy/economy';
import { dominion, realm } from './dominion';
import type { Game } from './game';
import type { CountryId } from './types';
import { COUNTRIES, IDS } from './world';

export interface Feat { id: string; name: string; desc: string; kind: 'passo' | 'proeza' | 'desafio'; who?: CountryId; pct?: (g: Game) => number; ok: (g: Game) => boolean }
export const KIND: Record<Feat['kind'], string> = { passo: 'Primeiras marcas', proeza: 'Proezas', desafio: 'Desafios' };
/** Posição do país na economia do mundo no primeiro dia. */
export const rank0 = (g: Game, c: CountryId) => 1 + IDS.filter((x) => g.s.c[x].e0 > g.s.c[c].e0).length;
const did = (g: Game, k: string) => g.s.did?.[k] ?? 0, won = (g: Game) => !!g.s.result?.win && g.s.result.who === g.s.player, peace = (g: Game) => !!g.s.did && !did(g, 'war');
const ratio = (v: number, n: number) => Math.min(1, v / n), many = (f: (g: Game) => number, n: number) => ({ pct: (g: Game) => ratio(f(g), n), ok: (g: Game) => f(g) >= n });
const abroad = (g: Game) => realm(g, g.s.player).length - 1, me = (g: Game) => g.s.c[g.s.player];
const AMERICAS = COUNTRIES.filter((c) => c.cont.includes('America')), AFRICA = COUNTRIES.filter((c) => c.cont === 'Africa'), SOUTH = COUNTRIES.filter((c) => c.cont === 'South America');
const sway = (g: Game, l: typeof COUNTRIES) => { const r = new Set(realm(g, g.s.player)); return l.filter((c) => r.has(c.id)).length; };
const as = (id: CountryId, f: (g: Game) => number, n: number) => ({ who: id, pct: (g: Game) => (g.s.player === id ? ratio(f(g), n) : 0), ok: (g: Game) => g.s.player === id && f(g) >= n });
const half = (l: unknown[]) => Math.ceil(l.length / 2);

export const FEATS: Feat[] = [
  { id: 'rota', kind: 'passo', name: 'Rota aberta', desc: 'Preencha todas as suas vagas de acordo comercial', pct: (g) => ratio(g.d.trade[g.s.player].length, slots(g, g.s.player)), ok: (g) => g.d.trade[g.s.player].length >= slots(g, g.s.player) },
  { id: 'caminho', kind: 'passo', name: 'Caminho sem volta', desc: 'Adote a primeira doutrina nacional', ...many((g) => doctsOf(g, g.s.player).length, 1) },
  { id: 'sombra', kind: 'passo', name: 'Olhos no escuro', desc: 'Complete uma operação de espionagem', ...many((g) => did(g, 'spy'), 1) },
  { id: 'palavra', kind: 'passo', name: 'Sem dar um tiro', desc: 'Faça um país ceder a um ultimato seu', ...many((g) => did(g, 'ult'), 1) },
  { id: 'bandeira', kind: 'passo', name: 'Bandeira mais longe', desc: 'Tenha 3 países sob seu controle ou seguindo você', ...many(abroad, 3) },
  { id: 'medalha', kind: 'passo', name: 'Primeira vitória', desc: 'Vença uma guerra', ...many((g) => did(g, 'won'), 1) },

  { id: 'tribuna', kind: 'passo', name: 'Voz na tribuna', desc: 'Aprove uma pauta sua no conselho mundial', ...many((g) => did(g, 'motion'), 1) },
  { id: 'comando', kind: 'passo', name: 'Nome no jornal', desc: 'Tenha um general com uma estrela', ...many((g) => Math.max(0, ...roster(g).map(stars)), 1) },

  { id: 'maioria', kind: 'proeza', name: 'Dono da maioria', desc: 'Aprove 4 pautas suas no conselho mundial na mesma partida', ...many((g) => did(g, 'motion'), 4) },
  { id: 'lenda', kind: 'proeza', name: 'Lenda viva', desc: 'Tenha um general com três estrelas', ...many((g) => Math.max(0, ...roster(g).map(stars)), 3) },
  { id: 'davi', kind: 'proeza', name: 'Davi e Golias', desc: 'Vença uma guerra contra um país com o triplo da sua economia', ...many((g) => did(g, 'david'), 1) },
  { id: 'rede', kind: 'proeza', name: 'Rede de espiões', desc: 'Complete 8 operações de espionagem na mesma partida', ...many((g) => did(g, 'spy'), 8) },
  { id: 'fantoche', kind: 'proeza', name: 'Mão invisível', desc: 'Derrube um governo com um golpe apoiado por você', ...many((g) => did(g, 'coup'), 1) },
  { id: 'promessa', kind: 'proeza', name: 'Palavra de governo', desc: 'Cumpra 4 promessas aos grupos internos na mesma partida', ...many((g) => did(g, 'kept'), 4) },
  { id: 'unidos', kind: 'proeza', name: 'País unido', desc: 'Tenha o apoio dos três grupos internos ao mesmo tempo', ...many((g) => (['mil', 'emp', 'povo'] as const).filter((k) => tier(g, g.s.player, k) > 0).length, 3) },
  { id: 'dialogo', kind: 'proeza', name: 'Sem levantar a voz', desc: 'Acabe com uma rebelião negociando', ...many((g) => did(g, 'talk'), 1) },
  { id: 'doutrina', kind: 'proeza', name: 'País com rumo', desc: 'Complete as três doutrinas', ...many((g) => doctsOf(g, g.s.player).length, 3) },
  { id: 'nacao', kind: 'proeza', name: 'Nasce uma nação', desc: 'Funde uma nação reunindo territórios', ok: (g) => !!me(g).nation },
  { id: 'dez', kind: 'proeza', name: 'Entrou no clube', desc: 'Chegue às 10 maiores economias começando abaixo da 25ª', ok: (g) => g.s.month > 0 && rank0(g, g.s.player) > 25 && g.d.rank.indexOf(g.s.player) < 10 && me(g).alive },
  { id: 'continente', kind: 'proeza', name: 'Dono do continente', desc: 'Alcance o domínio continental', ok: (g) => dominion(g, g.s.player).level >= 3 },
  { id: 'v-mil', kind: 'proeza', name: 'Pela força', desc: 'Alcance a vitória militar', ok: (g) => won(g) && g.s.result!.path === 'militar' },
  { id: 'v-eco', kind: 'proeza', name: 'Pelo comércio', desc: 'Alcance a vitória econômica', ok: (g) => won(g) && g.s.result!.path === 'economica' },
  { id: 'v-dip', kind: 'proeza', name: 'Pela palavra', desc: 'Alcance a vitória diplomática', ok: (g) => won(g) && g.s.result!.path === 'diplomatica' },

  { id: 'pacifico', kind: 'desafio', name: 'Mãos limpas', desc: 'Vença a partida sem nunca declarar guerra', ok: (g) => won(g) && peace(g) },
  { id: 'dificil', kind: 'desafio', name: 'Do jeito difícil', desc: 'Vença na dificuldade Difícil', ok: (g) => won(g) && g.s.diff === 'dificil' },
  { id: 'azarao', kind: 'desafio', name: 'O azarão', desc: 'Vença com um país que começa abaixo da 60ª economia', ok: (g) => won(g) && rank0(g, g.s.player) > 60 },
  { id: 'relampago', kind: 'desafio', name: 'Relâmpago', desc: 'Vença em até 8 anos de jogo', ok: (g) => won(g) && g.s.result!.m <= 96 },
  { id: 'uruguai', kind: 'desafio', name: 'A Celeste manda', desc: `Com o Uruguai, controle ${half(AMERICAS)} dos ${AMERICAS.length} países das Américas`, ...as('URY', (g) => sway(g, AMERICAS), half(AMERICAS)) },
  { id: 'brasil', kind: 'desafio', name: 'Do Oiapoque à Patagônia', desc: `Com o Brasil, controle os ${SOUTH.length} países da América do Sul`, ...as('BRA', (g) => sway(g, SOUTH), SOUTH.length) },
  { id: 'nigeria', kind: 'desafio', name: 'O gigante da África', desc: `Com a Nigéria, controle ${half(AFRICA)} dos ${AFRICA.length} países da África`, ...as('NGA', (g) => sway(g, AFRICA), half(AFRICA)) },
  { id: 'portugal', kind: 'desafio', name: 'Mar português', desc: 'Com Portugal, controle Brasil, Angola e Moçambique', ...as('PRT', (g) => { const r = realm(g, 'PRT'); return ['BRA', 'AGO', 'MOZ'].filter((x) => r.includes(x)).length; }, 3) },
  { id: 'vaticano', kind: 'desafio', name: 'Milagre', desc: 'Com o Vaticano, tenha 5 países sob seu controle ou seguindo você', ...as('VAT', abroad, 5) },
  { id: 'japao', kind: 'desafio', name: 'Sol da paz', desc: 'Com o Japão, vença sem declarar guerra', who: 'JPN', ok: (g) => g.s.player === 'JPN' && won(g) && peace(g) },
];
/** Conquistas que esta partida já cumpre. */
export const reached = (g: Game) => (g.s.month > 0 && me(g).alive ? FEATS.filter((f) => f.ok(g)).map((f) => f.id) : []);
