// Contratos entre os módulos. Só o Diretor altera este arquivo.
import type { Dep, Rich } from './deposits';
export type CountryId = string; // 'BRA'
export type TerritoryId = string; // hoje 'BRA'; no futuro também 'BRA-SP'

export type SourceKind = 'o' | 'e' | 'j'; // oficial | estimativa | valor de jogo
export type Datum = [value: number, year: number, source: SourceKind];

/** Identidade fixa do país. Nunca muda na partida. */
export interface CountryDef {
  id: CountryId; name: string; capital: string; cont: string; sub: string;
  pop: Datum; // milhões
  gdp: Datum; // US$ bilhões
  km2: number; terr: number; inc: number; coastal: boolean;
  res: [energia: number, alimentos: number, minerais: number, tecnologia: number];
  blocs: string[]; mil: number;
}
/** Identidade geográfica. `owner` aqui é só a posse na fotografia inicial. */
export interface TerritoryDef {
  id: TerritoryId; owner: CountryId | null; name: string; label: [number, number]; cap: [number, number];
  km2: number; coastal: boolean; gdp: number; pop: number;
}
export type EdgeKind = 'land' | 'sea' | 'bridge';

export type Eq = 'arm' | 'air' | 'bat' | 'nav';
export const EQS: Eq[] = ['arm', 'air', 'bat', 'nav'];
export type Arsenal = Record<Eq, number>;
export type Profile = 'exp' | 'eco' | 'dip' | 'def' | 'equ';

/** ex: níveis de exploração abertos na partida; found: jazidas descobertas. Omitidos quando vazios. */
export interface TerritoryState { owner: CountryId | null; gdp: number; integ: number; ex?: Rich; found?: Rich; peace?: boolean; prov?: string } // peace: integrado sem guerra
export interface Project { c: CountryId; t: TerritoryId; d: Dep | null; end: number } // d null: prospecção
export interface Budget { inv: number; soc: number; dip: number; mil: number } // níveis 0..4 (mil: 0..2)
export interface Delivery { eq: Eq; n: number; month: number }
export interface CountryState {
  alive: boolean; profile: Profile; treasury: number; stab: number;
  army: Arsenal; queue: Delivery[]; ind: number; budget: Budget;
  exh: number; threat: number; trust: number; pi: number;
  patron: CountryId | null; bond: 'assoc' | 'vassal' | null; bondSince: number;
  doct?: Doct[]; // doutrinas, na ordem em que foram escolhidas
  growth: number; insolv: number; mandate: number; ecoMonths: number; milMonths: number; e0: number; finds?: number; integAt?: number; pressAt?: number; bidAt?: number; ultAt?: number; sideAt?: number; /* mês do último ultimato dado; da última vez em que pediram ao jogador que escolhesse um lado */ alarm?: number; hitAt?: number; /* mês em que passou a assustar o mundo; fim da última guerra em que foi atacado */ nation?: string; nationAt?: number;
}
export type TreatyType = 'trade' | 'nap' | 'ally' | 'truce' | 'reparation';
export interface Treaty { t: TreatyType; a: CountryId; b: CountryId; start: number; end?: number }
export interface Motive { a: CountryId; b: CountryId; v: number; why: string }
export type Stance = 'atacar' | 'conter' | 'cercar';
export interface Order { pct: number; stance: Stance }
export interface War {
  id: number; att: CountryId; def: CountryId; attAllies: CountryId[]; defAllies: CountryId[];
  why: string; start: number; kind: 'land' | 'sea'; q: number; bar: number; delta: number;
  orders: Record<CountryId, Order>; fa: number; fd: number; lossA: number; lossD: number; mark: number; capit: 0 | 1 | -1;
  held?: string[]; seat?: boolean; aim?: Record<CountryId, string>; siege?: Record<string, number>; ring?: boolean; // províncias ocupadas, em ordem; capital já caiu; província que cada líder mira; bolsões cercados e desde quando; capital cercada
}
export type EventKind = 'guerra' | 'paz' | 'tratado' | 'economia' | 'politica' | 'influencia' | 'militar' | 'sistema';
export interface GameEvent { m: number; k: EventKind; ids: CountryId[]; txt: string; w: number }
export type OfferType = 'trade' | 'nap' | 'ally' | 'white' | 'reparation' | 'vassal' | 'call' | 'dilemma' | 'demand' | 'bid' | 'side' | 'ask'; // side: dois países disputam e pedem que o jogador escolha. demand: potência exige dinheiro; n é o valor. bid: rival oferece mais a um parceiro seu (on)
export interface Offer { id: number; t: OfferType; from: CountryId; until: number; war?: number; d?: number; n?: number; on?: CountryId; ult?: number }
export type UltWant = 'prov' | 'money' | 'free' | 'vassal';
/** Ultimato de a para b. sa e sb: quem apoia cada lado. grit: parte escondida da decisão do alvo. ready: recusado, prazo para o jogador decidir. */
export interface Ult { id: number; a: CountryId; b: CountryId; want: UltWant; prov?: string; start: number; end: number; sa: CountryId[]; sb: CountryId[]; grit: number; ready?: number; asked?: 1 }
export type Path = 'militar' | 'economica' | 'diplomatica';
export interface Result { win: boolean; path: Path; who: CountryId; m: number }

/** Dificuldade escolhida no começo; ausente = normal. */
export type Diff = 'facil' | 'normal' | 'dificil';
/** Rumo do governo do jogador, renovado a cada quatro anos. */
export type Gov = 'eco' | 'soc' | 'def' | 'dip';
/** Doutrinas nacionais, em pares opostos: terra/mar, expansao/fortaleza, industria/comercio, dialogo/sombra. */
export type Doct = 'terra' | 'mar' | 'expansao' | 'fortaleza' | 'industria' | 'comercio' | 'dialogo' | 'sombra';
/** Operações de espionagem: saber a verdade, sabotar obras e fábricas, apoiar um golpe, achar um motivo de guerra. */
export type SpyKind = 'verdade' | 'sabotar' | 'golpe' | 'motivo' | 'armar';
/** Grupos internos do jogador. */
export type Grp = 'mil' | 'emp' | 'povo';
/** mood: humor 0..100. vow: promessa em curso (d: posição em ASKS; n: valor pedido; got: meses cumpridos). next: mês da próxima cobrança. calm: até quando não há outra crise. court: mês em que cada grupo aceita novo agrado. */
export interface Groups { mood: Record<Grp, number>; vow?: { d: number; until: number; n: number; got: number }; next: number; last?: number; calm?: number; court?: Partial<Record<Grp, number>> }
/** Rebelião no território ou província t, contra c, que manda ali. v: força 0..100; wait: mês em que o governo pode agir de novo. */
export interface Rebel { t: TerritoryId; c: CountryId; v: number; start: number; wait?: number }
/** Jeito de comandar. */
export type GenTrait = 'audaz' | 'muralha' | 'cerco' | 'mar' | 'ordem' | 'tropa';
/** General do jogador. f: mulher. war: guerra que comanda. foe: último inimigo. hurt: volta neste mês. warn: mês do aviso de ambição. gone: como saiu, e end, quando. */
export interface General { id: number; n: string; f?: 1; tr: GenTrait; xp: number; win: number; at: number; war?: number; foe?: CountryId; hurt?: number; warn?: number; gone?: 'honra' | 'fora' | 'morto' | 'golpe'; end?: number }
export interface Spy { id: number; a: CountryId; b: CountryId; k: SpyKind; end: number }
export type MotionKind = 'sancao' | 'paz' | 'livre' | 'armas' | 'fundo' | 'apoio';
/** Pauta do conselho mundial. a: alvo; b: outro país envolvido; by: quem propôs; mine: voto do jogador; sway: país -> quem pediu o voto e quanto pesou. */
export interface Motion { k: MotionKind; a?: CountryId; b?: CountryId; war?: number; by: CountryId; start: number; end: number; mine?: 1 | 0 | -1; sway: Record<CountryId, [CountryId, number]> }
export interface Order_ { k: 'paz' | 'livre'; who: CountryId; b: CountryId; war?: number; until: number }
export interface Law { k: 'sancao' | 'armas' | 'fundo'; a?: CountryId; until: number }
export interface Voted { k: MotionKind; a?: CountryId; b?: CountryId; by: CountryId; m: number; yes: number; no: number; mine: 1 | 0 | -1 }
export interface Council { motion?: Motion; again: number; movedAt?: number; orders: Order_[]; laws: Law[]; log: Voted[] } // again: mês em que o mundo levanta a próxima pauta
export interface GameState {
  council?: Council;
  gens?: General[];
  grp?: Groups; rebels?: Rebel[];
  spies?: Spy[]; intel?: Record<string, number>; proof?: Record<string, number>; // operações em curso; 'A>B' -> mês até o qual A conhece as intenções de B; até quando A tem motivo de guerra contra B
  did?: Record<string, number>; // feitos do jogador contados desde o começo: guerras declaradas, ultimatos ganhos, espiões... Ausente em partidas antigas
  broke?: Record<string, number>; // 'tipo>A>B' -> mês até o qual A, que rompeu o tratado, e B não assinam outro igual
  ults?: Ult[];
  world?: { id: string; until: number }; gov?: { k: Gov; until: number }; later?: { k: string; m: number }[]; missions?: Record<string, number>; // crise mundial; governo; consequências marcadas; objetivos do país cumpridos
  diff?: Diff;
  v: number; seed: number; rng: number; month: number; player: CountryId;
  c: Record<CountryId, CountryState>; t: Record<TerritoryId, TerritoryState>;
  rel: number[]; motives: Motive[]; treaties: Treaty[];
  sanctions: Record<string, number>; // 'A>B' -> mês de início
  infl: Record<string, number>; // 'A>B' -> 0..100
  inflCd: Record<string, number>; // espera por alvo: "AAA>BBB" missão, "AAA>BBB#" obras de investimento
  invest: Record<string, number>; // 'A>B' -> nível 1..3
  projects: Project[]; prices: number[]; // preço mundial por jazida, 1 = normal
  wars: War[]; events: GameEvent[]; offers: Offer[]; nextId: number;
  hist: [e: number, stab: number, treasury: number][]; result: Result | null; endless: boolean;
  focus?: { id: string; at: number; base: number }; focusWait?: number; focusDone?: Record<string, number>; // foco nacional: em curso, mês do próximo, último cumprimento
  quiet?: Record<string, number>; // 'tipo>AAA' -> mês até o qual AAA não repete a proposta
  moves?: [month: number, what: string, who: CountryId | null][]; // cada mudança de dono (território ou província) ou de patrono ('@AAA')
  goal?: Path; teach?: number; // caminho que orienta as sugestões; passo do tutorial em curso (1 a 9)
}
export interface Factor { n: string; v: number }
export interface Verdict { score: number; factors: Factor[] }
