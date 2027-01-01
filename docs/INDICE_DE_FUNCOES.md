# Índice de funções

Gerado do código no commit `31cf545` (versão 1.9.0): 943 funções, classes e métodos. Não edite à mão: os números de linha mudam a cada alteração. Explicação de cada sistema em [SISTEMAS.md](SISTEMAS.md). "Público" quer dizer usado (ou liberado) fora do próprio arquivo. A coluna final copia o comentário que já existe no código; em branco, o nome e a assinatura são tudo o que há.

## src/ai/ai.ts
IA única: todos os módulos competem na mesma lista de ações, com pesos por perfil. Cada ação registra o motivo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`offer`](../src/ai/ai.ts#L22) | `function offer(g: Game, t: OfferType, from: CountryId, war?: number)` |  |  |
| [`aiStep`](../src/ai/ai.ts#L32) | `function* aiStep(g: Game): Generator<void, void>` | sim | Um país por fatia: a tela pode respirar entre eles. |
| [`develop`](../src/ai/ai.ts#L50) | `function develop(g: Game, c: CountryId)` |  | Abre a melhor jazida disponível quando há folga no caixa; sem nada a abrir, procura. |
| [`budget`](../src/ai/ai.ts#L57) | `function budget(g: Game, c: CountryId)` |  |  |
| [`counter`](../src/ai/ai.ts#L69) | `function counter(g: Game, c: CountryId, mix: Record<Eq, number>)` |  | Compra contra o inimigo de agora: baterias contra aviação, blindados para avançar, navios se a guerra é por mar. |
| [`arms`](../src/ai/ai.ts#L77) | `function arms(g: Game, c: CountryId)` |  |  |
| [`command`](../src/ai/ai.ts#L94) | `function command(g: Game, w: War, c: CountryId)` |  | Comando de uma frente: quanto de força, que postura e que alvo. Usa só o que o jogador também vê. |
| [`manageWars`](../src/ai/ai.ts#L113) | `function manageWars(g: Game, c: CountryId)` |  |  |
| [`diplomacy`](../src/ai/ai.ts#L140) | `function diplomacy(g: Game, c: CountryId, major: boolean)` |  |  |
| [`feared`](../src/ai/ai.ts#L193) | `const feared = (g: Game, o: CountryId)` |  |  |
| [`hunted`](../src/ai/ai.ts#L195) | `const hunted = (g: Game, o: CountryId)` |  | Líder pacífico sofre pressão e sanções; só quem também agride provoca coalizão militar. |
| [`fear`](../src/ai/ai.ts#L197) | `function fear(g: Game)` |  | Potências se afastam de quem assusta ou está perto de dominar o mundo. |
| [`coalition`](../src/ai/ai.ts#L202) | `function coalition(g: Game, c: CountryId)` |  | Coalizão ofensiva: potências sem laço com o alvo se juntam contra quem assusta. |
| [`considerWar`](../src/ai/ai.ts#L213) | `function considerWar(g: Game, c: CountryId)` |  |  |
| [`hush`](../src/ai/ai.ts#L234) | `function hush(g: Game, o: Offer, months: number)` | sim | O país para de repetir a proposta por um tempo. |
| [`answerOffer`](../src/ai/ai.ts#L236) | `function answerOffer(g: Game, o: Offer, yes: boolean): string \| null` | sim | Jogador responde a uma proposta. |

## src/ai/coalition.ts
Coalizão contra quem assusta o mundo. A IA decide e a tela avisa com as mesmas funções: o aviso nunca promete outra regra.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`free`](../src/ai/coalition.ts#L10) | `const free = (g: Game, y: CountryId, o: CountryId)` |  |  |
| [`fit`](../src/ai/coalition.ts#L12) | `const fit = (g: Game, c: CountryId)` | sim | Em condições de liderar um ataque. |
| [`attacked`](../src/ai/coalition.ts#L14) | `const attacked = (g: Game, o: CountryId)` | sim | Já está se defendendo: ninguém mais entra. Quem só ataca não ganha essa proteção. |
| [`opens`](../src/ai/coalition.ts#L16) | `const opens = (g: Game, o: CountryId)` | sim | Primeiro mês em que um ataque é possível: o mundo avisa antes, e quem acabou de ser atacado tem fôlego. |
| [`relMax`](../src/ai/coalition.ts#L18) | `const relMax = (g: Game, o: CountryId)` | sim | Quanto mais assusta, menos inimizade é preciso e mais países se juntam. |
| [`seats`](../src/ai/coalition.ts#L19) | `const seats = (g: Game, o: CountryId)` |  |  |
| [`plan`](../src/ai/coalition.ts#L21) | `function plan(g: Game, c: CountryId, o: CountryId):` | sim | Quem acompanharia c contra o, e se juntos teriam força. |
| [`alarms`](../src/ai/coalition.ts#L27) | `function alarms(g: Game, hunted: (o: CountryId) => boolean)` | sim | Marca quem passou do limite e avisa o jogador; some quando a ameaça cai com folga. |
| [`baseLimit`](../src/ai/coalition.ts#L40) | `const baseLimit = (g: Game, p: CountryId)` | sim | Limite de ameaça que provoca coalizão: menor para quem está quase vencendo, e muda com a dificuldade só para o jogador. |
| [`limitOf`](../src/ai/coalition.ts#L41) | `const limitOf = (g: Game, p: CountryId)` | sim |  |
| [`risk`](../src/ai/coalition.ts#L42) | `function risk(g: Game, p: CountryId): Risk` | sim |  |
| [`calmIn`](../src/ai/coalition.ts#L49) | `const calmIn = (r: Risk)` | sim |  |

## src/ai/dilemmas.ts
Decisões internas do jogador. Dados puros: acrescentar um item no fim da lista basta. A ordem não muda: partidas salvas guardam a posição.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`dilemma`](../src/ai/dilemmas.ts#L43) | `const dilemma = (key: string)` | sim |  |

## src/ai/pressure.ts
O mundo reage a quem fica parado: potências exigem dinheiro de quem acumula, e rivais disputam parceiros esquecidos.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`exposed`](../src/ai/pressure.ts#L16) | `const exposed = (g: Game): CountryId[]` | sim | Parceiros que um rival consegue tentar: dependem de você, mas sem associação, aliança nem influência que os segure. |
| [`bidCost`](../src/ai/pressure.ts#L17) | `const bidCost = (g: Game, b: CountryId)` | sim |  |
| [`bidStep`](../src/ai/pressure.ts#L19) | `function bidStep(g: Game)` |  | Quem avança rápido no caminho econômico vê rivais cobrirem suas ofertas. Avisa antes e tem duas saídas: pagar ou ter influência. |
| [`answerBid`](../src/ai/pressure.ts#L28) | `function answerBid(g: Game, x: Offer, pay: boolean): string \| null` | sim | Cobrir garante o parceiro por alguns anos; ceder (ou calar) faz perder um nível de investimento ou o acordo. |
| [`refusedBy`](../src/ai/pressure.ts#L39) | `const refusedBy = (g: Game, c: CountryId)` |  |  |
| [`bully`](../src/ai/pressure.ts#L41) | `function bully(g: Game): CountryId \| null` |  | Quem tem força e motivo para exigir algo do jogador. |
| [`demandCost`](../src/ai/pressure.ts#L51) | `const demandCost = (g: Game)` | sim |  |
| [`pressureStep`](../src/ai/pressure.ts#L52) | `function pressureStep(g: Game)` | sim |  |
| [`answerDemand`](../src/ai/pressure.ts#L71) | `function answerDemand(g: Game, x: Offer, pay: boolean): string \| null` | sim | Pagar compra tempo; recusar (ou calar) azeda a relação e pode virar guerra em poucos meses. |

## src/core/chronicle.ts
O livro da partida: lê o que ficou registrado (acontecimentos, fronteiras e números) e conta como história. Só leitura: nada aqui muda o jogo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`when`](../src/core/chronicle.ts#L19) | `const when = (m: number)` |  |  |
| [`span`](../src/core/chronicle.ts#L20) | `const span = (n: number)` |  |  |
| [`and`](../src/core/chronicle.ts#L21) | `const and = (l: string[])` |  |  |
| [`some`](../src/core/chronicle.ts#L22) | `const some = (l: string[], n = 4)` |  |  |
| [`v`](../src/core/chronicle.ts#L24) | `const v = (id: CountryId, one: string, many: string)` |  |  |
| [`sagas`](../src/core/chronicle.ts#L30) | `function sagas(s: GameState): Saga[]` | sim | Cada guerra do jogador, do começo ao desfecho. |
| [`tell`](../src/core/chronicle.ts#L55) | `function tell(E: GameEvent[], x: Saga, p: CountryId, i: number, from: number, to: number): string` |  |  |
| [`PAIR`](../src/core/chronicle.ts#L69) | `const PAIR = (a: CountryId, b: CountryId)` |  |  |
| [`gains`](../src/core/chronicle.ts#L73) | `function gains(s: GameState): Gain[]` |  |  |
| [`scene`](../src/core/chronicle.ts#L81) | `function scene(s: GameState, from: number, to: number): Scene` |  |  |
| [`cuts`](../src/core/chronicle.ts#L88) | `function cuts(T: number, wars: Saga[]): number[]` | sim | Onde cada capítulo acaba: em ritmo parecido, e de preferência sem cortar uma guerra ao meio. |
| [`chronicle`](../src/core/chronicle.ts#L96) | `function chronicle(g: Game): Book \| null` | sim |  |
| [`cover`](../src/core/chronicle.ts#L156) | `function cover(g: Game, dead: boolean):` |  |  |
| [`turns`](../src/core/chronicle.ts#L163) | `function turns(s: GameState, wars: Saga[], G: Gain[], mine: GameEvent[]): Turn[]` |  | Os quatro momentos que mais mudaram a partida. |
| [`epilogue`](../src/core/chronicle.ts#L173) | `function epilogue(g: Game, wars: Saga[], G: Gain[], mine: GameEvent[], dead: boolean): string[]` |  |  |
| [`bookText`](../src/core/chronicle.ts#L186) | `const bookText = (b: Book)` | sim | O livro em texto puro, para copiar e mandar. |

## src/core/dominion.ts
Escala de domínio: até onde o país chegou, por fronteiras, e o registro que permite rever a expansão. Só leitura das regras.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`count`](../src/core/dominion.ts#L10) | `const count = (k: 'sub' \| 'cont', v: string)` |  |  |
| [`realm`](../src/core/dominion.ts#L13) | `function realm(g: Game, c: CountryId): CountryId[]` | sim | Países sob controle: o próprio, os que ocupou inteiros e os que lhe obedecem. Província solta conta só como fronteira. |
| [`dominion`](../src/core/dominion.ts#L16) | `function dominion(g: Game, c: CountryId): Dominion` | sim |  |
| [`mapAt`](../src/core/dominion.ts#L36) | `function mapAt(s: GameState, month: number): Shot` | sim | O mapa como estava num mês. |
| [`logMoves`](../src/core/dominion.ts#L42) | `function logMoves(s: GameState)` | sim | Anota o que mudou de mãos desde a última vez. Roda no fim do mês; guarda só as mudanças. |
| [`changes`](../src/core/dominion.ts#L50) | `const changes = (s: GameState)` | sim | Meses em que o mapa mudou, começando pela fotografia inicial. |

## src/core/feats.ts
Conquistas e desafios: metas que ficam guardadas no aparelho, de uma partida para outra. Aqui só as condições; quem guarda é a interface.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`rank0`](../src/core/feats.ts#L14) | `const rank0 = (g: Game, c: CountryId)` | sim | Posição do país na economia do mundo no primeiro dia. |
| [`did`](../src/core/feats.ts#L15) | `const did = (g: Game, k: string)` |  |  |
| [`ratio`](../src/core/feats.ts#L16) | `const ratio = (v: number, n: number)` |  |  |
| [`abroad`](../src/core/feats.ts#L17) | `const abroad = (g: Game)` |  |  |
| [`sway`](../src/core/feats.ts#L19) | `const sway = (g: Game, l: typeof COUNTRIES)` |  |  |
| [`as`](../src/core/feats.ts#L20) | `const as = (id: CountryId, f: (g: Game) => number, n: number)` |  |  |
| [`half`](../src/core/feats.ts#L21) | `const half = (l: unknown[])` |  |  |
| [`reached`](../src/core/feats.ts#L62) | `const reached = (g: Game)` | sim | Conquistas que esta partida já cumpre. |

## src/core/game.ts
Game = estado salvo (s) + derivados recalculáveis (d). Utilitários de leitura usados por todos os módulos.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`originTerritories`](../src/core/game.ts#L18) | `const originTerritories = (c: CountryId)` | sim |  |
| [`derive`](../src/core/game.ts#L20) | `function derive(s: GameState): Derived` | sim |  |
| [`refresh`](../src/core/game.ts#L58) | `const refresh = (g: Game)` | sim |  |
| [`rel`](../src/core/game.ts#L60) | `const rel = (g: Game, a: CountryId, b: CountryId)` | sim |  |
| [`key`](../src/core/game.ts#L61) | `const key = (a: CountryId, b: CountryId)` | sim |  |
| [`treaty`](../src/core/game.ts#L64) | `function treaty(g: Game, t: TreatyType, a: CountryId, b: CountryId): Treaty \| undefined` | sim |  |
| [`alliesOf`](../src/core/game.ts#L69) | `const alliesOf = (g: Game, c: CountryId)` | sim |  |
| [`sideOf`](../src/core/game.ts#L70) | `const sideOf = (w: War, c: CountryId): 'a' \| 'd' \| null` | sim |  |
| [`warsOf`](../src/core/game.ts#L72) | `const warsOf = (g: Game, c: CountryId)` | sim |  |
| [`atWar`](../src/core/game.ts#L73) | `function atWar(g: Game, a: CountryId, b: CountryId)` | sim |  |
| [`enemiesOf`](../src/core/game.ts#L77) | `const enemiesOf = (g: Game, c: CountryId)` | sim |  |
| [`sanctioned`](../src/core/game.ts#L78) | `const sanctioned = (g: Game, a: CountryId, b: CountryId)` | sim |  |
| [`stir`](../src/core/game.ts#L81) | `const stir = ()` | sim |  |
| [`clientsOf`](../src/core/game.ts#L83) | `function clientsOf(g: Game, c: CountryId): readonly CountryId[]` | sim |  |
| [`investedBy`](../src/core/game.ts#L88) | `function investedBy(g: Game, c: CountryId): readonly CountryId[]` | sim | Países onde c tem investimento, na ordem em que foram feitos. |
| [`coastal`](../src/core/game.ts#L92) | `const coastal = (g: Game, c: CountryId)` | sim |  |
| [`popOf`](../src/core/game.ts#L93) | `const popOf = (g: Game, c: CountryId)` | sim |  |
| [`sizeOf`](../src/core/game.ts#L95) | `const sizeOf = (g: Game, t: TerritoryId, k: 'km2' \| 'pop')` | sim | Área ou população de um território, sem as províncias que ele perdeu. |
| [`event`](../src/core/game.ts#L97) | `function event(g: Game, k: EventKind, ids: CountryId[], txt: string, w = 10)` | sim |  |
| [`law`](../src/core/game.ts#L101) | `const law = (g: Game, k: Law['k'], a?: CountryId)` | sim | Regra do conselho mundial em vigor. |
| [`tally`](../src/core/game.ts#L103) | `function tally(g: Game, k: string)` | sim | Conta um feito do jogador, para as conquistas. |
| [`motive`](../src/core/game.ts#L105) | `function motive(g: Game, a: CountryId, b: CountryId, v: number, why: string)` | sim | Motivo temporário que pesa na relação e some 1 ponto por mês. |
| [`dateOf`](../src/core/game.ts#L115) | `const dateOf = (m: number)` | sim |  |
| [`comrades`](../src/core/game.ts#L117) | `const comrades = (g: Game, a: CountryId, b: CountryId)` | sim | Os dois lutam do mesmo lado em alguma guerra. |
| [`close`](../src/core/game.ts#L119) | `const close = (g: Game, a: CountryId, b: CountryId)` | sim | Espionar, sancionar ou acusar não combina com aliança, liderança ou luta lado a lado. |
| [`reconcile`](../src/core/game.ts#L121) | `function reconcile(g: Game, a: CountryId, b: CountryId)` | sim | Dois países passam a andar juntos: espiões voltam sem resultado, provas e sanções entre eles caem. |
| [`grudge`](../src/core/game.ts#L127) | `const grudge = (g: Game, t: TreatyType, a: CountryId, b: CountryId)` | sim | Meses até `a` e `b` voltarem a assinar um tratado que um deles rompeu. |
| [`dropped`](../src/core/game.ts#L129) | `const dropped = (g: Game, t: TreatyType, a: CountryId)` | sim | Tratados que `a` rompeu há pouco: não contam como novos em focos e promessas. |

## src/core/names.ts
Nomes inventados para os personagens do jogo, no jeito de cada região. Combinações sorteadas: nenhuma representa pessoa real.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`hash`](../src/core/names.ts#L37) | `function hash(...n: number[])` | sim | Embaralha números inteiros num só, sem tocar no sorteio da partida. |
| [`person`](../src/core/names.ts#L38) | `function person(c: CountryId, h: number):` | sim |  |

## src/core/nations.ts
Nações e províncias que se podem formar. Inspiração histórica ou hipotética; condições e efeitos são valores de jogo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`w`](../src/core/nations.ts#L10) | `const w = (s: string)` |  |  |
| [`n`](../src/core/nations.ts#L11) | `const n = (id: string, name: string, art: Art, by: string, need: string, note: string, min = w(need).length): Nation` |  |  |
| [`p`](../src/core/nations.ts#L12) | `const p = (id: string, name: string, art: Art, by: string, need: string, note: string): Nation` |  |  |
| [`nationsBy`](../src/core/nations.ts#L53) | `const nationsBy = (c: CountryId)` | sim |  |

## src/core/newgame.ts


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`assignProfiles`](../src/core/newgame.ts#L15) | `function assignProfiles(g: Game)` |  | Perfil por indicadores (percentis), nunca por juízo sobre o país real. |
| [`openingTrade`](../src/core/newgame.ts#L28) | `function openingTrade(g: Game)` |  |  |
| [`newGame`](../src/core/newgame.ts#L40) | `function newGame(player: CountryId, seed: number, diff: Diff = 'normal'): Game` | sim |  |
| [`difficulty`](../src/core/newgame.ts#L66) | `function difficulty(g: Game, id: CountryId):` | sim | Dificuldade 1 a 5 com motivo, a partir das condições iniciais. |

## src/core/provinces.ts
Províncias dos países grandes: ficha real (nome, capital, área). A ocupação na guerra usa a vizinhança (src/military/occupation.ts).

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`provOwner`](../src/core/provinces.ts#L16) | `const provOwner = (s: Terr, id: string): CountryId \| null` | sim |  |
| [`cededOf`](../src/core/provinces.ts#L17) | `const cededOf = (s: Terr, home: string): Province[]` | sim |  |
| [`provShare`](../src/core/provinces.ts#L19) | `const provShare = (s: Terr, id: string)` | sim | Parte da economia atual do território de origem que está na província (0..1). |
| [`merge`](../src/core/provinces.ts#L20) | `function merge(s: Terr, id: string)` |  |  |
| [`moveProvince`](../src/core/provinces.ts#L24) | `function moveProvince(s: Terr, id: string, to: CountryId, loss = 0.85)` | sim | Passa a província a outro dono. A que volta ao país de origem se reintegra na hora. |
| [`tidyProvinces`](../src/core/provinces.ts#L31) | `function tidyProvinces(s: Terr)` | sim | Une de novo o que ficou com o mesmo dono, depois de anexações e independências. |
| [`pockets`](../src/core/provinces.ts#L35) | `function pockets(free: string[]): string[][]` | sim | Bolsões: grupos de províncias livres sem caminho por terra até a capital (ou até o maior grupo, se ela caiu). |

## src/core/rng.ts


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`rand`](../src/core/rng.ts#L3) | `function rand(s: GameState): number` | sim | mulberry32 com o estado dentro do save: mesma semente + mesmas ordens = mesma partida. |
| [`clamp`](../src/core/rng.ts#L10) | `const clamp = (v: number, a: number, b: number)` | sim |  |

## src/core/start.ts
Arsenal inicial: VALOR DE JOGO derivado de PIB, população e ajuste curado; não representa forças reais.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`ARSENAL_MIX`](../src/core/start.ts#L4) | `const ARSENAL_MIX = (coast: boolean): Arsenal` | sim |  |
| [`startLots`](../src/core/start.ts#L5) | `function startLots(d: CountryDef): Arsenal` | sim |  |

## src/core/text.ts
Artigos e contrações em português para nomes de países.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`set`](../src/core/text.ts#L4) | `const set = (s: string)` |  |  |
| [`kind`](../src/core/text.ts#L8) | `const kind = (id: CountryId): string` |  |  |
| [`cap`](../src/core/text.ts#L9) | `const cap = (s: string)` |  |  |
| [`o`](../src/core/text.ts#L10) | `const o = (id: CountryId)` | sim |  |
| [`O`](../src/core/text.ts#L11) | `const O = (id: CountryId)` | sim |  |
| [`de`](../src/core/text.ts#L12) | `const de = (id: CountryId)` | sim |  |
| [`por`](../src/core/text.ts#L14) | `const por = (id: CountryId)` | sim | 'pelo Brasil', 'por Portugal'. |
| [`em`](../src/core/text.ts#L15) | `const em = (id: CountryId)` | sim |  |
| [`ao`](../src/core/text.ts#L16) | `const ao = (id: CountryId)` | sim |  |
| [`plural`](../src/core/text.ts#L17) | `const plural = (id: CountryId)` | sim |  |
| [`list`](../src/core/text.ts#L18) | `const list = (ids: CountryId[])` | sim |  |

## src/core/turn.ts
O mês, na ordem do brief. As decisões da IA (passo 7) valem no mês seguinte.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`raceNews`](../src/core/turn.ts#L28) | `function raceNews(g: Game)` |  | Avisa uma vez quando um rival passa de metade e de 80% do caminho. |
| [`advance`](../src/core/turn.ts#L34) | `function advance(g: Game): Game` | sim | O mês inteiro, de uma vez. |
| [`monthParts`](../src/core/turn.ts#L36) | `function* monthParts(g: Game): Generator<void, void>` | sim | O mesmo mês em fatias curtas. Entre elas o estado está no meio do caminho: ninguém lê nem altera a partida até a última. |

## src/core/victory.ts


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`size0`](../src/core/victory.ts#L10) | `const size0 = (g: Game, c: CountryId)` |  | Metas proporcionais ao ponto de partida: país pequeno precisa de menos, mas sempre de muito mais do que tinha. |
| [`diffOf`](../src/core/victory.ts#L11) | `const diffOf = (g: Game, c: CountryId)` |  |  |
| [`ecoGoal`](../src/core/victory.ts#L12) | `const ecoGoal = (g: Game, c: CountryId)` | sim |  |
| [`depGoal`](../src/core/victory.ts#L13) | `const depGoal = (g: Game, c: CountryId)` | sim |  |
| [`milGoal`](../src/core/victory.ts#L14) | `const milGoal = (g: Game, c: CountryId)` | sim |  |
| [`progress`](../src/core/victory.ts#L15) | `function progress(g: Game, c: CountryId)` | sim |  |
| [`rush`](../src/core/victory.ts#L30) | `const rush = (m: number, k = 1)` |  | Rivais avançam devagar no começo e aceleram: esperar para sempre não é estratégia. |
| [`handicapOf`](../src/core/victory.ts#L32) | `const handicapOf = (m: number, k = 1)` | sim | Meta dos rivais em relação à do jogador: começa maior e cai com os anos. |
| [`race`](../src/core/victory.ts#L34) | `function race(g: Game):` | sim | Rivais mais perto de vencer, já com a meta deles. |
| [`victoryStep`](../src/core/victory.ts#L38) | `function victoryStep(g: Game)` | sim |  |
| [`best`](../src/core/victory.ts#L56) | `const best = (g: Game, c: CountryId)` | sim | Quanto falta para o país mais adiantado: serve à reação dos rivais. |

## src/core/world.ts
Dados estáticos indexados. Não conhece geometria: só territórios e arestas.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`setAliases`](../src/core/world.ts#L21) | `const setAliases = (a: typeof ALIAS)` | sim |  |
| [`alias`](../src/core/world.ts#L22) | `const alias = (id: string)` | sim |  |
| [`flagOf`](../src/core/world.ts#L24) | `const flagOf = (id: string)` | sim | Qual bandeira mostrar: a da nação fundada ou a de origem. |
| [`name`](../src/core/world.ts#L25) | `const name = (id: CountryId)` | sim |  |
| [`pairIx`](../src/core/world.ts#L29) | `const pairIx = (a: CountryId, b: CountryId)` | sim |  |
| [`baseFactors`](../src/core/world.ts#L36) | `function baseFactors(a: CountryId, b: CountryId):` | sim |  |

## src/economy/economy.ts


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`resource`](../src/economy/economy.ts#L16) | `function resource(g: Game, c: CountryId, i: number): number` | sim | Nível final de um recurso: o próprio + territórios conquistados + parceiros comerciais com excedente. |
| [`deficit`](../src/economy/economy.ts#L23) | `const deficit = (g: Game, c: CountryId, i: number)` | sim |  |
| [`slots`](../src/economy/economy.ts#L26) | `const slots = (g: Game, c: CountryId)` | sim |  |
| [`tradeValue`](../src/economy/economy.ts#L27) | `const tradeValue = (g: Game, a: CountryId, b: CountryId)` | sim |  |
| [`tradeIncome`](../src/economy/economy.ts#L28) | `function tradeIncome(g: Game, c: CountryId): number` | sim |  |
| [`investCost`](../src/economy/economy.ts#L33) | `const investCost = (g: Game, _a: CountryId, b: CountryId, lvl: number)` | sim |  |
| [`investReturn`](../src/economy/economy.ts#L34) | `function investReturn(g: Game, c: CountryId): number` | sim |  |
| [`portfolio`](../src/economy/economy.ts#L40) | `function portfolio(g: Game, a: CountryId): number` | sim | Valor investido no exterior e quanto a economia do país sustenta. Associados e vassalos ampliam o teto. |
| [`portfolioCap`](../src/economy/economy.ts#L45) | `const portfolioCap = (g: Game, a: CountryId)` | sim |  |
| [`dependence`](../src/economy/economy.ts#L47) | `function dependence(g: Game, b: CountryId, a: CountryId): number` | sim | Quanto a economia de b depende de a (0..1). |
| [`dependents`](../src/economy/economy.ts#L54) | `function dependents(g: Game, a: CountryId): CountryId[]` | sim |  |
| [`upkeep`](../src/economy/economy.ts#L62) | `const upkeep = (g: Game, c: CountryId)` | sim |  |
| [`sanctionCount`](../src/economy/economy.ts#L66) | `const sanctionCount = (g: Game, c: CountryId)` | sim |  |
| [`sanctionWeight`](../src/economy/economy.ts#L67) | `function sanctionWeight(g: Game, c: CountryId): number` | sim |  |
| [`taxOf`](../src/economy/economy.ts#L70) | `const taxOf = (g: Game, c: CountryId)` |  |  |
| [`warDamage`](../src/economy/economy.ts#L76) | `function warDamage(g: Game, c: CountryId)` | sim | Parte da economia parada por ocupação inimiga em andamento. |
| [`ledger`](../src/economy/economy.ts#L81) | `function ledger(g: Game, c: CountryId): Ledger` | sim |  |
| [`industry`](../src/economy/economy.ts#L101) | `const industry = (g: Game, c: CountryId)` | sim |  |
| [`industryCap`](../src/economy/economy.ts#L102) | `const industryCap = (g: Game, c: CountryId)` | sim |  |
| [`unitCost`](../src/economy/economy.ts#L103) | `const unitCost = (g: Game, c: CountryId, q: Eq)` | sim |  |
| [`quote`](../src/economy/economy.ts#L105) | `function quote(g: Game, c: CountryId, q: Eq, n: number): Quote` | sim |  |
| [`maxBuy`](../src/economy/economy.ts#L119) | `function maxBuy(g: Game, c: CountryId, q: Eq): number` | sim |  |
| [`buy`](../src/economy/economy.ts#L125) | `function buy(g: Game, c: CountryId, q: Eq, n: number): string \| null` | sim |  |
| [`canInvest`](../src/economy/economy.ts#L137) | `function canInvest(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`invest`](../src/economy/economy.ts#L149) | `function invest(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`growthRate`](../src/economy/economy.ts#L160) | `function growthRate(g: Game, c: CountryId): number` | sim |  |
| [`economyStep`](../src/economy/economy.ts#L171) | `function economyStep(g: Game)` | sim | Passos 1 a 3: caixa, produção, crescimento e comércio. |

## src/economy/resources.ts
Recursos naturais: exploração por níveis, prospecção e preços mundiais. As jazidas pertencem ao território, não ao dono.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`share`](../src/economy/resources.ts#L13) | `function share(g: Game, t: TerritoryId, d: Dep): number` | sim | Parte da jazida que está em `t`: províncias cedidas levam a sua; o país de origem fica com o resto (0 a 1). |
| [`src`](../src/economy/resources.ts#L17) | `const src = (t: TerritoryId)` |  |  |
| [`rich`](../src/economy/resources.ts#L18) | `const rich = (g: Game, t: TerritoryId, d: Dep)` | sim |  |
| [`level`](../src/economy/resources.ts#L19) | `const level = (g: Game, t: TerritoryId, d: Dep)` | sim |  |
| [`price`](../src/economy/resources.ts#L20) | `const price = (g: Game, d: Dep)` | sim |  |
| [`part`](../src/economy/resources.ts#L21) | `const part = (g: Game, t: TerritoryId, d: Dep)` |  |  |
| [`depsAt`](../src/economy/resources.ts#L23) | `const depsAt = (g: Game, id: string): Dep[]` | sim | Jazidas de uma província, das mais valiosas às menos, esteja ela cedida ou não. |
| [`sites`](../src/economy/resources.ts#L25) | `function sites(g: Game, c: CountryId): Site[]` | sim |  |
| [`perLevel`](../src/economy/resources.ts#L31) | `const perLevel = (g: Game, x: Site)` | sim | Renda mensal por nível de uma jazida, ao preço de hoje. |
| [`extraction`](../src/economy/resources.ts#L32) | `function extraction(g: Game, c: CountryId): number` | sim |  |
| [`depBonus`](../src/economy/resources.ts#L34) | `function depBonus(g: Game, c: CountryId, group: number): number` | sim | Melhoria no recurso estratégico: +1 a cada 2 níveis abertos na partida. |
| [`pollution`](../src/economy/resources.ts#L39) | `const pollution = (g: Game, c: CountryId)` | sim | Explorações sujas no nível máximo desgastam o apoio interno. |
| [`projects`](../src/economy/resources.ts#L41) | `const projects = (g: Game, c: CountryId)` |  |  |
| [`crews`](../src/economy/resources.ts#L42) | `const crews = (g: Game, c: CountryId)` | sim |  |
| [`freeCrews`](../src/economy/resources.ts#L43) | `const freeCrews = (g: Game, c: CountryId)` | sim |  |
| [`exploitCost`](../src/economy/resources.ts#L44) | `const exploitCost = (x: Site)` | sim |  |
| [`exploitMonths`](../src/economy/resources.ts#L45) | `const exploitMonths = (x: Site)` | sim |  |
| [`site`](../src/economy/resources.ts#L46) | `const site = (g: Game, t: TerritoryId, d: Dep): Site` |  |  |
| [`canExploit`](../src/economy/resources.ts#L47) | `function canExploit(g: Game, c: CountryId, t: TerritoryId, d: Dep): string \| null` | sim |  |
| [`exploit`](../src/economy/resources.ts#L59) | `function exploit(g: Game, c: CountryId, t: TerritoryId, d: Dep): string \| null` | sim |  |
| [`prospectCost`](../src/economy/resources.ts#L63) | `const prospectCost = (g: Game, c: CountryId)` | sim |  |
| [`prospectChance`](../src/economy/resources.ts#L64) | `const prospectChance = (g: Game, c: CountryId)` | sim |  |
| [`canProspect`](../src/economy/resources.ts#L65) | `function canProspect(g: Game, c: CountryId): string \| null` | sim |  |
| [`prospect`](../src/economy/resources.ts#L75) | `function prospect(g: Game, c: CountryId): string \| null` | sim |  |
| [`startPrices`](../src/economy/resources.ts#L79) | `const startPrices = ()` | sim |  |
| [`resourceStep`](../src/economy/resources.ts#L80) | `function resourceStep(g: Game)` | sim |  |
| [`topOf`](../src/economy/resources.ts#L103) | `const topOf = (d: Dep): CountryId` |  |  |
| [`richCountry`](../src/economy/resources.ts#L105) | `const richCountry = (g: Game, c: CountryId, d: Dep)` | sim | Principais donos de uma jazida, para comparação e mapa. |
| [`wealth`](../src/economy/resources.ts#L106) | `const wealth = (g: Game, c: CountryId)` | sim |  |

## src/map/MapView.ts
Compositor em Phaser 3: relevo, camada política (textura), rotas, aviões, fumaça e pulso.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`hex`](../src/map/MapView.ts#L10) | `const hex = (c: string)` |  |  |
| [`image`](../src/map/MapView.ts#L12) | `async function image(url: string): Promise<HTMLCanvasElement>` |  |  |
| [`loop`](../src/map/MapView.ts#L18) | `function loop(im: HTMLCanvasElement): HTMLCanvasElement` |  | Estica o relevo com a faixa de oceano que liga o sul ao norte: a última linha vira a primeira aos poucos. |
| [`sameHeld`](../src/map/MapView.ts#L28) | `const sameHeld = (a: string[], b: string[])` |  |  |
| [`MapView`](../src/map/MapView.ts#L29) | `class MapView` | sim |  |
| [`MapView.constructor`](../src/map/MapView.ts#L35) | `constructor(private el: HTMLElement, private h: MapHandlers, private base: string)` | sim |  |
| [`MapView.load`](../src/map/MapView.ts#L39) | `async load(progress: (p: number) => void)` | sim |  |
| [`MapView.create`](../src/map/MapView.ts#L59) | `private create(s: Phaser.Scene, relief: HTMLCanvasElement)` |  |  |
| [`MapView.spread`](../src/map/MapView.ts#L63) | `private spread(pool: Phaser.GameObjects.Image[], key: string, depth: number, at: number[][], scale: number)` |  | Mostra a mesma textura em cada cópia do mundo. Não gasta memória: são só mais retângulos na placa. |
| [`MapView.refit`](../src/map/MapView.ts#L67) | `private refit(pool: Phaser.GameObjects.Image[], key: string, t: Phaser.Textures.CanvasTexture)` |  | Textura que mudou de tamanho: as imagens que a usam precisam saber. |
| [`MapView.win`](../src/map/MapView.ts#L69) | `private get win(): [number, number, number, number]` |  | Janela da câmera, em unidades do mapa. |
| [`MapView.sharp`](../src/map/MapView.ts#L71) | `private sharp(w: number, h: number)` |  | Nitidez da tela: a do aparelho, até o teto do nível de qualidade. |
| [`MapView.resize`](../src/map/MapView.ts#L73) | `private resize()` |  |  |
| [`MapView.sleep`](../src/map/MapView.ts#L80) | `sleep(on: boolean)` | sim | Com o globo por cima, o mapa não precisa desenhar. |
| [`MapView.moved`](../src/map/MapView.ts#L82) | `private moved()` |  |  |
| [`MapView.kick`](../src/map/MapView.ts#L84) | `private kick = ()` |  |  |
| [`MapView.tick`](../src/map/MapView.ts#L86) | `private tick = (t: number)` |  | Um quadro só quando há motivo: movimento e animação andam a toda, efeitos de guerra andam devagar, e mapa parado não gasta nada. |
| [`MapView.setModel`](../src/map/MapView.ts#L97) | `setModel(m: MapModel)` | sim |  |
| [`MapView.look`](../src/map/MapView.ts#L126) | `private look(m: MapModel): string` |  | Resumo do que está pintado na tela. Mês em que nada disso muda não redesenha o mapa. |
| [`MapView.jump`](../src/map/MapView.ts#L133) | `jump()` | sim | Partida nova ou carregada: o mapa troca de uma vez, sem animar conquistas. |
| [`MapView.settleLand`](../src/map/MapView.ts#L134) | `private settleLand(j: Job)` |  |  |
| [`MapView.animate`](../src/map/MapView.ts#L136) | `private animate(now: number, k: number, ox: number, oy: number)` |  | Avanço do mês: só uma tela pequena por guerra é redesenhada; o mapa fica parado embaixo. |
| [`MapView.select`](../src/map/MapView.ts#L150) | `select(id: string \| null, prov: string \| null = null)` | sim |  |
| [`MapView.focus`](../src/map/MapView.ts#L151) | `focus(id: string, pad: Insets, instant = false)` | sim |  |
| [`MapView.focusProvince`](../src/map/MapView.ts#L152) | `focusProvince(id: string, pad: Insets)` | sim |  |
| [`MapView.focusOwner`](../src/map/MapView.ts#L153) | `focusOwner(ids: string[], pad: Insets)` | sim |  |
| [`MapView.screenOf`](../src/map/MapView.ts#L154) | `screenOf(id: string, prov?: string \| null): [number, number]` | sim |  |
| [`MapView.redraw`](../src/map/MapView.ts#L155) | `private redraw()` |  |  |
| [`MapView.update`](../src/map/MapView.ts#L167) | `private update(dt: number)` |  |  |
| [`MapView.effects`](../src/map/MapView.ts#L179) | `private effects(dt: number, k: number, ox: number, oy: number)` |  |  |
| [`MapView.around`](../src/map/MapView.ts#L187) | `private around(g: Phaser.GameObjects.Graphics, m: MapModel, k: number, ox: number, oy: number, t: number, d: number, ring: boolean)` |  | Efeitos de uma cópia do mundo. |
| [`MapView.tension`](../src/map/MapView.ts#L199) | `private tension(g: Phaser.GameObjects.Graphics, m: MapModel, u: MapModel['tense'][number], P: (p: readonly number[]) => number[], t: number, d: numbe…` |  | Ultimato: dois traços saem das capitais e se encontram num anel que pulsa. Quem apoia liga-se a seu lado. |
| [`MapView.revolt`](../src/map/MapView.ts#L208) | `private revolt(g: Phaser.GameObjects.Graphics, r: MapModel['rebels'][number], q: number[], t: number, d: number)` |  | Rebelião: bandeira vermelha num disco, com o arco que se fecha conforme a força. A do jogador pulsa. |
| [`MapView.route`](../src/map/MapView.ts#L215) | `private route(g: Phaser.GameObjects.Graphics, m: MapModel, from: string, an: [number, number][], w: MapWar, P: (p: readonly number[]) => number[], t:…` |  | Rota pontilhada da capital até a frente, com avião percorrendo o arco. |
| [`MapView.destroy`](../src/map/MapView.ts#L232) | `destroy()` | sim |  |

## src/map/camera.ts
Câmera própria: gestos de toque, mouse, roda e teclado. Emite apenas "mudou" e "toque".

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`reduced`](../src/map/camera.ts#L5) | `const reduced = ()` |  |  |
| [`Camera`](../src/map/camera.ts#L6) | `class Camera` | sim |  |
| [`Camera.constructor`](../src/map/camera.ts#L11) | `constructor(private el: HTMLElement)` | sim |  |
| [`Camera.at`](../src/map/camera.ts#L50) | `private at(e: MouseEvent)` |  |  |
| [`Camera.center`](../src/map/camera.ts#L51) | `private center()` |  |  |
| [`Camera.dist`](../src/map/camera.ts#L52) | `private dist()` |  |  |
| [`Camera.minZ`](../src/map/camera.ts#L54) | `get minZ()` | sim | Afastado ao máximo cabe no máximo uma volta ao mundo na largura e uma e meia na altura. |
| [`Camera.copy`](../src/map/camera.ts#L56) | `copy(x: number, y: number): [number, number]` | sim | Quanto somar a um ponto do mapa para cair na cópia que interessa: a mais próxima na horizontal; na vertical, a que está na tela ou a da câmera. |
| [`Camera.toWorld`](../src/map/camera.ts#L60) | `toWorld(sx: number, sy: number): [number, number]` | sim |  |
| [`Camera.zoomAt`](../src/map/camera.ts#L61) | `zoomAt(f: number, sx = this.w / 2, sy = this.h / 2)` | sim |  |
| [`Camera.glideZoom`](../src/map/camera.ts#L65) | `glideZoom(f: number, sx = this.w / 2, sy = this.h / 2)` | sim |  |
| [`Camera.resize`](../src/map/camera.ts#L66) | `resize(w: number, h: number)` | sim |  |
| [`Camera.changed`](../src/map/camera.ts#L67) | `private changed()` |  |  |
| [`Camera.stop`](../src/map/camera.ts#L71) | `stop()` | sim |  |
| [`Camera.run`](../src/map/camera.ts#L72) | `private run(ms: number, f: (k: number, prev: number) => void)` |  |  |
| [`Camera.inertia`](../src/map/camera.ts#L78) | `private inertia()` |  |  |
| [`Camera.frame`](../src/map/camera.ts#L83) | `frame(b: [number, number, number, number], pad: Insets, instant = false, maxZ = 14)` | sim | Enquadra uma caixa do mundo na área livre de painéis. |
| [`Camera.destroy`](../src/map/camera.ts#L90) | `destroy()` | sim |  |

## src/map/geometry.ts
Geometria em pixels de mundo (4096 x 2052). Nada aqui conhece regras do jogo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`nearby`](../src/map/geometry.ts#L9) | `const nearby = (p: readonly number[], ref: readonly number[]): Pt` | sim | Ponto equivalente a `p` mais perto de `ref`, dando a volta no mundo se for mais curto. |
| [`copies`](../src/map/geometry.ts#L11) | `function copies(x0: number, y0: number, x1: number, y1: number, more = 0): Pt[]` | sim | Cópias do mundo que tocam a janela [x0, y0, x1, y1], com `more` de sobra para os lados. |
| [`build`](../src/map/geometry.ts#L20) | `function build(topo: Topology, geo?: Geo): Lod` |  |  |
| [`json`](../src/map/geometry.ts#L38) | `const json = async (u: string)` |  |  |
| [`loadGeo`](../src/map/geometry.ts#L39) | `async function loadGeo(base: string): Promise<Geo>` | sim |  |
| [`loadDetail`](../src/map/geometry.ts#L44) | `async function loadDetail(geo: Geo, base: string)` | sim |  |
| [`loadProvinces`](../src/map/geometry.ts#L46) | `async function loadProvinces(geo: Geo, base: string, parent: Record<string, string>)` | sim | Divisas dos países grandes. `parent` diz a que território cada província pertence. |
| [`hitProvince`](../src/map/geometry.ts#L53) | `function hitProvince(geo: Geo, t: string, x: number, y: number): string \| null` | sim | Província do território t sob o ponto; perto da borda, a mais próxima. |
| [`lines`](../src/map/geometry.ts#L62) | `function lines(l: Lod, filter: (a: string, b: string, coast: boolean) => boolean): Line[]` | sim | Linhas entre territórios que satisfazem o filtro. No litoral, a === b. |
| [`CUT`](../src/map/geometry.ts#L65) | `const CUT = ((180 - P.lon0) / 360) * P.width, onCut = (c: Pt)` |  |  |
| [`uncut`](../src/map/geometry.ts#L67) | `function uncut(ls: Line[]): Line[]` |  | Os dados de origem partem a Rússia e Fiji no meridiano 180. Esse corte não é litoral: some do traço. |
| [`toPath`](../src/map/geometry.ts#L70) | `const toPath = (ls: Line[])` | sim |  |
| [`inside`](../src/map/geometry.ts#L73) | `const inside = (p: Path2D, x: number, y: number)` | sim |  |
| [`hitAround`](../src/map/geometry.ts#L75) | `function hitAround(geo: Geo, x: number, y: number, radius: number):` | sim | Toque em qualquer cópia do mundo: devolve também o ponto já no mapa original. |
| [`hit`](../src/map/geometry.ts#L81) | `function hit(geo: Geo, x: number, y: number, radius: number): string[]` | sim | Território sob o ponto; se nenhum, os mais próximos dentro do raio (para países pequenos). |

## src/map/globe.ts
Globo do menu: a câmera orbita baixo, com o horizonte à vista e os países passando. Um retângulo e um shader; os nomes vão numa tela 2D por cima.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`lonOf`](../src/map/globe.ts#L7) | `const lonOf = (x: number)` |  |  |
| [`xOf`](../src/map/globe.ts#L8) | `const xOf = (lon: number)` |  |  |
| [`dot`](../src/map/globe.ts#L10) | `const dot = (a: V3, b: V3)` |  |  |
| [`cross`](../src/map/globe.ts#L11) | `const cross = (a: V3, b: V3): V3` |  |  |
| [`track`](../src/map/globe.ts#L50) | `const track = (lon: number)` |  |  |
| [`pace`](../src/map/globe.ts#L51) | `const pace = (lon: number)` |  |  |
| [`orbit`](../src/map/globe.ts#L52) | `const orbit = (lon: number): Pose` |  |  |
| [`Globe`](../src/map/globe.ts#L53) | `class Globe` | sim |  |
| [`Globe.constructor`](../src/map/globe.ts#L59) | `constructor(private o: GlobeOpts)` | sim | Lança erro se o aparelho não tem WebGL 2: quem chama fica com o mapa. |
| [`Globe.size`](../src/map/globe.ts#L73) | `private size()` |  |  |
| [`Globe.tex`](../src/map/globe.ts#L74) | `private tex(i: number, src: TexImageSource)` |  |  |
| [`Globe.swap`](../src/map/globe.ts#L78) | `private swap(i: number, src: TexImageSource)` |  |  |
| [`Globe.load`](../src/map/globe.ts#L79) | `async load()` | sim |  |
| [`Globe.place`](../src/map/globe.ts#L88) | `place(b: Rect, dy = 0)` | sim | Área da tela livre de painéis, em px: o planeta se centra nela e nada é desenhado atrás dos painéis. |
| [`Globe.select`](../src/map/globe.ts#L93) | `select(id: string \| null, ids: string[] = id ? [id] : [])` | sim | País em foco: a câmera voa até ele e o contorna; sem país, volta a girar. |
| [`Globe.paint`](../src/map/globe.ts#L102) | `private paint(id: string, ids: string[], cx: number, cy: number, ext: number)` |  |  |
| [`Globe.land`](../src/map/globe.ts#L109) | `land(done: () => void)` | sim | Mergulho até o país ao começar a partida; chama `done` quando o mapa já pode aparecer. |
| [`Globe.basis`](../src/map/globe.ts#L110) | `private basis(p: Pose)` |  |  |
| [`Globe.under`](../src/map/globe.ts#L115) | `private under(px: number, py: number): [number, number] \| null` |  |  |
| [`Globe.screen`](../src/map/globe.ts#L120) | `screen(id: string): [number, number]` | sim | Posição do país na tela, para testes e para a placa com o nome. |
| [`Globe.wake`](../src/map/globe.ts#L121) | `private wake()` |  |  |
| [`Globe.frame`](../src/map/globe.ts#L122) | `private frame(t: number)` |  |  |
| [`Globe.draw`](../src/map/globe.ts#L136) | `private draw(time: number)` |  |  |
| [`Globe.write`](../src/map/globe.ts#L143) | `private write(B: ReturnType<Globe['basis']>)` |  | Nomes dos países, sempre de pé; somem perto do horizonte e não se sobrepõem. |
| [`Globe.sprite`](../src/map/globe.ts#L154) | `private sprite(t: Tag, fs: number, gold: boolean, d: number)` |  |  |
| [`Globe.stop`](../src/map/globe.ts#L158) | `private stop()` |  |  |
| [`Globe.destroy`](../src/map/globe.ts#L159) | `destroy()` | sim |  |

## src/map/mini.ts
Mapinha parado, para o livro da partida: usa os contornos já carregados pelo mapa.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`frameOf`](../src/map/mini.ts#L7) | `function frameOf(geo: Geo, ids: string[], ratio: number): Box` | sim | Enquadramento que cabe tudo o que o país teve no livro inteiro, para os capítulos serem comparáveis. |
| [`paintMini`](../src/map/mini.ts#L12) | `function paintMini(el: HTMLCanvasElement, geo: Geo, s: MiniScene, [X, Y, w, h]: Box)` | sim |  |

## src/map/names.ts
Nome do país esticado sobre tudo o que ele tem, como nos mapas de grande estratégia: eixo principal da mancha, com uma curva suave.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`sample`](../src/map/names.ts#L8) | `function sample(geo: Geo, id: string): Pt[]` |  | Amostra de pontos dentro da maior parte de cada território. A geometria não muda, então é feita uma vez só. |
| [`cell`](../src/map/names.ts#L13) | `const cell = (geo: Geo, id: string)` |  |  |
| [`arcs`](../src/map/names.ts#L14) | `function arcs(geo: Geo, m: MapModel): Record<string, Arc>` | sim |  |

## src/map/political.ts
Camada estática em Canvas 2D: cores, fronteiras com halo, ocupação, frentes com bandeiras e rótulos.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`smooth`](../src/map/political.ts#L12) | `function smooth(p: number[][], gap: number): number[][]` |  | Linha de frente reamostrada e suavizada: as bandeiras seguem uma faixa, não cada recorte da fronteira. |
| [`area`](../src/map/political.ts#L21) | `const area = (b: number[])` |  |  |
| [`PoliticalLayer`](../src/map/political.ts#L26) | `class PoliticalLayer` | sim |  |
| [`PoliticalLayer.constructor`](../src/map/political.ts#L30) | `constructor(private geo: Geo, private flags: Flags)` | sim |  |
| [`PoliticalLayer.cutOf`](../src/map/political.ts#L34) | `private cutOf(m: MapModel): Set<string>` |  | Países com alguma província cedida, e o dono de cada pedaço. |
| [`PoliticalLayer.tapped`](../src/map/political.ts#L37) | `tapped(t: string, x: number, y: number, css: number): string \| null` | sim | Província tocada: sempre que as divisas aparecem, ou quando ela mudou de dono. |
| [`PoliticalLayer.edges`](../src/map/political.ts#L42) | `private edges(m: MapModel, l: number, test: (a: string \| null, b: string \| null, coast: boolean, ta: string, tb: string) => boolean): Line[]` |  | Linhas entre donos. Em países divididos, cada trecho da fronteira pertence à província que está ali. |
| [`PoliticalLayer.clipHome`](../src/map/political.ts#L56) | `private clipHome(ctx: CanvasRenderingContext2D, m: MapModel, t: string, L: number)` |  | Recorta o desenho à parte do território t que ainda é do dono dele. |
| [`PoliticalLayer.front`](../src/map/political.ts#L60) | `front(m: MapModel, w: MapWar, l: number): Line[]` | sim |  |
| [`PoliticalLayer.setModel`](../src/map/political.ts#L66) | `setModel(m: MapModel)` | sim |  |
| [`PoliticalLayer.paintOf`](../src/map/political.ts#L91) | `private paintOf(m: MapModel, winner: string, loser: string)` |  |  |
| [`PoliticalLayer.wave`](../src/map/political.ts#L93) | `wave(m: MapModel, w: MapWar, ids: string[] \| null, base: string[], from: number, to: number): Wave \| null` | sim | Prepara a onda de uma guerra: por províncias (as que mudaram, a partir das que ficaram) ou por avanço, nos países sem divisão. |
| [`PoliticalLayer.flood`](../src/map/political.ts#L109) | `flood(m: MapModel, to: string, terr: string[], provs: string[]): Wave \| null` | sim | Conquista: a cor do novo dono entra pela divisa com o que ele já tinha e cobre o território. |
| [`PoliticalLayer.drawWave`](../src/map/political.ts#L119) | `drawWave(ctx: CanvasRenderingContext2D, q: Wave, u: number, x0: number, y0: number, s: number)` | sim | Um quadro da onda, numa tela pequena: um traço grosso recortado, sem redesenhar o mapa. |
| [`PoliticalLayer.pattern`](../src/map/political.ts#L127) | `private pattern(ctx: CanvasRenderingContext2D)` |  |  |
| [`PoliticalLayer.flag`](../src/map/political.ts#L132) | `flag(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number)` | sim |  |
| [`PoliticalLayer.draw`](../src/map/political.ts#L138) | `draw(ctx: CanvasRenderingContext2D, v: View)` | sim | Desenha uma cópia do mundo por cima do que já está na tela: quem chama limpa antes. |
| [`PoliticalLayer.deposits`](../src/map/political.ts#L188) | `private deposits(ctx: CanvasRenderingContext2D, v: View, m: MapModel, px: number, ids: string[])` |  | Jazidas sob o nome do país: até três ícones, só onde cabem. |
| [`PoliticalLayer.gems`](../src/map/political.ts#L198) | `private gems(ctx: CanvasRenderingContext2D, l: { p: string; c: string }[], x: number, y: number, R: number, px: number)` |  |  |
| [`PoliticalLayer.showsProvinces`](../src/map/political.ts#L202) | `showsProvinces(id: string, css: number)` | sim | Divisas aparecem quando o país ocupa boa parte da tela; recortadas pelo contorno dele. |
| [`PoliticalLayer.provinces`](../src/map/political.ts#L203) | `private provinces(ctx: CanvasRenderingContext2D, v: View, m: MapModel, L: number, ids: string[], u: number)` |  |  |
| [`PoliticalLayer.taken`](../src/map/political.ts#L214) | `private taken(ctx: CanvasRenderingContext2D, v: View, m: MapModel, w: MapWar, L: number)` |  | Províncias ocupadas com a cor de quem tomou; a próxima, em disputa, com listras. |
| [`PoliticalLayer.occupation`](../src/map/political.ts#L225) | `private occupation(ctx: CanvasRenderingContext2D, v: View, m: MapModel, L: number, world: () => void)` |  |  |
| [`PoliticalLayer.fronts`](../src/map/political.ts#L242) | `private fronts(ctx: CanvasRenderingContext2D, v: View, m: MapModel, px: number)` |  |  |
| [`PoliticalLayer.trenches`](../src/map/political.ts#L299) | `private trenches(ctx: CanvasRenderingContext2D, digs: number[][], gap: number, px: number, units: [string, number, number, number, number][], m: MapM…` |  | Vista de perto: crateras, trincheiras em ziguezague dos dois lados, arame no meio e as tropas atrás. Tudo na camada parada. |
| [`PoliticalLayer.labels`](../src/map/political.ts#L314) | `private labels(ctx: CanvasRenderingContext2D, v: View, m: MapModel, px: number, ids: string[])` |  |  |

## src/map/quality.ts
Qualidade gráfica do aparelho. Três níveis; no automático, começa pelo que o aparelho informa e desce se os quadros atrasarem.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`software`](../src/map/quality.ts#L14) | `function software(): boolean` |  | Sem placa de vídeo, o navegador desenha tudo no processador. |
| [`guess`](../src/map/quality.ts#L17) | `function guess(): Level` |  |  |
| [`apply`](../src/map/quality.ts#L23) | `const apply = (l: Level)` |  |  |

## src/military/cession.ts
Paz com divisão de províncias: o que pode ser cedido, quem recebe e o que isso causa.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`side`](../src/military/cession.ts#L13) | `const side = (w: War, by: CountryId)` |  |  |
| [`partners`](../src/military/cession.ts#L15) | `const partners = (g: Game, w: War, by: CountryId)` | sim | Aliados que lutaram até o fim e podem receber parte. |
| [`claimable`](../src/military/cession.ts#L17) | `function claimable(g: Game, w: War, by: CountryId): string[]` | sim | Províncias em jogo: as ocupadas (menos a da capital, que sempre volta) e as do meu país que o inimigo tomou antes. |
| [`cost`](../src/military/cession.ts#L22) | `const cost = (g: Game, foe: CountryId, ids: string[])` | sim | Parte da economia do inimigo que ele perderia (0..1). |
| [`worth`](../src/military/cession.ts#L23) | `const worth = (g: Game, id: string)` | sim |  |
| [`allMine`](../src/military/cession.ts#L24) | `const allMine = (g: Game, w: War, by: CountryId): Split` | sim |  |
| [`fairSplit`](../src/military/cession.ts#L26) | `function fairSplit(g: Game, w: War, by: CountryId): Split` | sim | Divisão pronta: metade da economia para o líder e o resto entre os aliados, sempre a quem está mais atrás na sua parte. |
| [`modestSplit`](../src/military/cession.ts#L33) | `function modestSplit(g: Game, w: War, by: CountryId): Split` | sim | O que uma IA pede: o que era dela e até 35% da economia do vencido, na ordem em que tomou. |
| [`badSplit`](../src/military/cession.ts#L38) | `function badSplit(g: Game, w: War, by: CountryId, sp: Split): string \| null` | sim |  |
| [`cede`](../src/military/cession.ts#L44) | `function cede(g: Game, by: CountryId, foe: CountryId, pals: CountryId[], sp: Split, calm = false)` | sim | Assina a cessão. A guerra já foi encerrada por quem chama; `pals` são os aliados que lutaram. |

## src/military/ending.ts
O fim de uma guerra para quem joga: quando chegou, o que cada destino custa e o que mudou depois.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`stand`](../src/military/ending.ts#L12) | `const stand = (g: Game, p: CountryId): Stand` | sim |  |
| [`foeOf`](../src/military/ending.ts#L13) | `const foeOf = (w: War, p: CountryId)` | sim |  |
| [`leads`](../src/military/ending.ts#L14) | `const leads = (w: War, p: CountryId)` | sim |  |
| [`won`](../src/military/ending.ts#L16) | `const won = (w: War, p: CountryId)` | sim | O inimigo se rendeu e o líder precisa decidir o destino dele. |
| [`wonWars`](../src/military/ending.ts#L17) | `const wonWars = (g: Game, p: CountryId)` | sim |  |
| [`refusal`](../src/military/ending.ts#L19) | `function refusal(g: Game, w: War, by: CountryId, t: Term, sp?: Split): string \| null` | sim | Por que o inimigo não aceita esse fim hoje, ou null. |
| [`preview`](../src/military/ending.ts#L24) | `const preview = (g: Game, w: War, winner: CountryId, t: Term, who = winner, sp?: Split): Stand` | sim | Efeito exato da paz, calculado numa cópia da partida. |
| [`peaceGame`](../src/military/ending.ts#L26) | `function peaceGame(g: Game, w: War, winner: CountryId, t: Term, sp?: Split): Game` | sim | A partida como ficaria logo depois da paz. |
| [`surrenderPreview`](../src/military/ending.ts#L30) | `const surrenderPreview = (g: Game, w: War, p: CountryId)` | sim |  |
| [`pace`](../src/military/ending.ts#L32) | `function pace(w: War, p: CountryId): number \| null` | sim | Meses até a rendição no ritmo do último mês; negativo quando quem cede é você; null com a frente parada. |
| [`reps`](../src/military/ending.ts#L41) | `const reps = (g: Game)` |  |  |
| [`mark`](../src/military/ending.ts#L43) | `function mark(g: Game): Mark \| null` | sim | Guarda as guerras que o jogador lidera; null se não há nenhuma. |
| [`outcomes`](../src/military/ending.ts#L48) | `function outcomes(g: Game, m: Mark \| null): Outcome[]` | sim | Compara com o retrato e diz como terminou cada guerra que sumiu, seja por ordem do jogador, da IA ou do mês. |

## src/military/generals.ts
Generais: até três por jogador, um por guerra. Cada um tem um jeito, com vantagem e preço, e a fama cresce em combate.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`who`](../src/military/generals.ts#L25) | `const who = (g: Game, c: CountryId, h: number)` |  |  |
| [`roster`](../src/military/generals.ts#L26) | `const roster = (g: Game)` | sim |  |
| [`stars`](../src/military/generals.ts#L27) | `const stars = (x: General)` | sim |  |
| [`chief`](../src/military/generals.ts#L28) | `const chief = (x: General): Chief` | sim |  |
| [`fit`](../src/military/generals.ts#L29) | `const fit = (g: Game, x: General)` | sim |  |
| [`oGen`](../src/military/generals.ts#L31) | `const oGen = (x: Pick<General, 'n' \| 'f'>)` | sim | 'o general Raul Paiva', 'a general Irene Paiva'. |
| [`doGen`](../src/military/generals.ts#L32) | `const doGen = (x: Pick<General, 'n' \| 'f'>)` | sim |  |
| [`candidates`](../src/military/generals.ts#L35) | `function candidates(g: Game): Pick<General, 'n' \| 'f' \| 'tr'>[]` | sim | Três nomes à disposição. A lista muda a cada ano e a cada nomeação. |
| [`enlist`](../src/military/generals.ts#L40) | `const enlist = (g: Game, x: Pick<General, 'n' \| 'f' \| 'tr'>, xp = 0)` |  |  |
| [`firstGeneral`](../src/military/generals.ts#L42) | `function firstGeneral(g: Game)` | sim | O país começa com um general, também em partidas antigas. |
| [`canHire`](../src/military/generals.ts#L43) | `function canHire(g: Game): string \| null` | sim |  |
| [`hire`](../src/military/generals.ts#L47) | `function hire(g: Game, name: string): string \| null` | sim |  |
| [`canRetire`](../src/military/generals.ts#L51) | `function canRetire(g: Game, honors: boolean): string \| null` | sim |  |
| [`retire`](../src/military/generals.ts#L53) | `function retire(g: Game, id: number, honors: boolean): string \| null` | sim | Com honras custa influência e agrada; sem honras é de graça, e os quartéis se irritam conforme a fama. |
| [`scorn`](../src/military/generals.ts#L59) | `const scorn = (x: General)` | sim |  |
| [`leave`](../src/military/generals.ts#L60) | `const leave = (g: Game, x: General, why: NonNullable<General['gone']>)` |  |  |
| [`commander`](../src/military/generals.ts#L63) | `const commander = (g: Game, w: War)` | sim |  |
| [`rival`](../src/military/generals.ts#L64) | `const rival = (g: Game, c: CountryId): Chief` | sim |  |
| [`chiefOf`](../src/military/generals.ts#L66) | `function chiefOf(g: Game, c: CountryId, w: War): Chief \| null` | sim | Quem comanda c nesta guerra. Fora o jogador, só o líder de cada lado leva general. |
| [`assign`](../src/military/generals.ts#L67) | `function assign(g: Game, id: number, warId: number): string \| null` | sim |  |
| [`boost`](../src/military/generals.ts#L74) | `function boost(x: Chief \| null, attack: boolean, sea: boolean, siege = false): number` | sim | Multiplicador da força de quem é comandado por x. |
| [`lead`](../src/military/generals.ts#L78) | `const lead = (g: Game, c: CountryId, w: War)` | sim |  |
| [`losses`](../src/military/generals.ts#L79) | `const losses = (g: Game, c: CountryId, w: War)` | sim |  |
| [`fatigue`](../src/military/generals.ts#L80) | `const fatigue = (g: Game, c: CountryId, w: War)` | sim |  |
| [`likelyBoost`](../src/military/generals.ts#L82) | `function likelyBoost(g: Game, c: CountryId, attack: boolean, sea: boolean)` | sim | Estimativa antes da guerra: o melhor general livre do jogador, ou o do outro país. |
| [`command`](../src/military/generals.ts#L85) | `function command(g: Game)` | sim | Antes dos combates: solta quem comandava guerra encerrada e cobre as frentes sem general. |
| [`gain`](../src/military/generals.ts#L93) | `function gain(g: Game, x: General, v: number)` | sim |  |
| [`victory`](../src/military/generals.ts#L98) | `function victory(g: Game, w: War)` | sim | O jogador venceu a guerra: a fama fica com quem comandava. |
| [`restless`](../src/military/generals.ts#L101) | `const restless = (g: Game, x: General)` | sim | Famoso, com governo fraco ou quartéis irritados: pode tentar tomar o poder. |
| [`generalStep`](../src/military/generals.ts#L103) | `function generalStep(g: Game)` | sim | Depois dos combates: experiência, ferimentos e ambição. |

## src/military/occupation.ts
Ocupação por província nos países grandes. O avanço (w.bar) continua mandando; aqui ele vira território com nome.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`size`](../src/military/occupation.ts#L13) | `const size = (p: Province)` |  | Peso no caminho até a rendição: a raiz da área, para a Sibéria não valer dez Moscous. |
| [`far`](../src/military/occupation.ts#L14) | `const far = (a: number[], b: number[])` |  |  |
| [`invaded`](../src/military/occupation.ts#L15) | `const invaded = (w: War): CountryId` | sim |  |
| [`invader`](../src/military/occupation.ts#L16) | `const invader = (w: War): CountryId` | sim |  |
| [`arena`](../src/military/occupation.ts#L18) | `const arena = (g: Game, w: War): Province[] \| null` | sim | Províncias em disputa, ou null se o país invadido não tem divisão. |
| [`heldOf`](../src/military/occupation.ts#L19) | `const heldOf = (g: Game, w: War): string[]` | sim |  |
| [`steps`](../src/military/occupation.ts#L22) | `function steps(goal: string): Map<string, number>` |  | Passos por terra de cada província até o alvo. |
| [`nextProvince`](../src/military/occupation.ts#L28) | `function nextProvince(g: Game, w: War, held = heldOf(g, w)): Province \| null` | sim | Próxima província a cair: encostada nas ocupadas, na fronteira ou no litoral; rumo ao alvo, se houver. |
| [`tighten`](../src/military/occupation.ts#L44) | `function tighten(open: Province[], rest: Province[], has: Set<string>): Province \| null` |  | Ordem de cercar: corta a província que isola mais território; sem corte possível, fecha o anel da capital e só então entra nela. |
| [`occupation`](../src/military/occupation.ts#L53) | `function occupation(g: Game, w: War): Front \| null` | sim |  |
| [`canAim`](../src/military/occupation.ts#L58) | `function canAim(g: Game, w: War, by: CountryId, id: string): string \| null` | sim |  |
| [`setAim`](../src/military/occupation.ts#L65) | `function setAim(g: Game, warId: number, by: CountryId, id: string \| null): string \| null` | sim |  |
| [`names`](../src/military/occupation.ts#L70) | `const names = (ids: string[])` | sim |  |
| [`occupy`](../src/military/occupation.ts#L73) | `function occupy(g: Game, w: War): boolean` | sim | Fecha o mês da frente: toma ou devolve províncias conforme o avanço. Devolve false se o país não tem divisão. |
| [`siegeStep`](../src/military/occupation.ts#L88) | `function siegeStep(g: Game, w: War)` | sim | Cerco: bolsão sem saída cai em dois meses, com as tropas dentro; capital cercada desgasta o país todo mês. |

## src/military/power.ts


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`armyCap`](../src/military/power.ts#L10) | `function armyCap(g: Game, c: CountryId)` | sim |  |
| [`armyValue`](../src/military/power.ts#L15) | `const armyValue = (g: Game, c: CountryId, queued = false)` | sim |  |
| [`crewed`](../src/military/power.ts#L17) | `const crewed = (g: Game, c: CountryId)` | sim | Acima da capacidade, o equipamento extra fica quase todo sem tripulação. |
| [`ready`](../src/military/power.ts#L18) | `const ready = (g: Game, c: CountryId)` |  |  |
| [`airShield`](../src/military/power.ts#L20) | `const airShield = (g: Game, a: CountryId, d: CountryId)` | sim | Baterias do defensor reduzem o valor da aviação atacante. |
| [`attackPower`](../src/military/power.ts#L24) | `function attackPower(g: Game, c: CountryId, foe?: CountryId, sea = false)` | sim |  |
| [`defensePower`](../src/military/power.ts#L29) | `function defensePower(g: Game, c: CountryId)` | sim |  |
| [`power`](../src/military/power.ts#L33) | `const power = (g: Game, c: CountryId)` | sim |  |

## src/military/ultimatum.ts
Ultimato: a crise antes da guerra. Um país exige algo, o mundo escolhe lados por alguns meses, e alguém cede, recua ou luta.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`ultsOf`](../src/military/ultimatum.ts#L15) | `const ultsOf = (g: Game)` | sim |  |
| [`ultWith`](../src/military/ultimatum.ts#L17) | `const ultWith = (g: Game, c: CountryId)` | sim | Ultimato em que o país é uma das partes ou tomou lado. |
| [`ultBetween`](../src/military/ultimatum.ts#L18) | `const ultBetween = (g: Game, x: CountryId, y: CountryId)` | sim |  |
| [`wantedProvs`](../src/military/ultimatum.ts#L23) | `function wantedProvs(g: Game, a: CountryId, b: CountryId): string[]` | sim | Províncias que dá para exigir: as que eram suas e as da divisa ou do litoral, menos a capital e as grandes demais. |
| [`canUlt`](../src/military/ultimatum.ts#L30) | `function canUlt(g: Game, a: CountryId, b: CountryId): string \| null` | sim | Por que `a` não pode dar um ultimato a `b` agora, seja qual for a exigência. |
| [`canWant`](../src/military/ultimatum.ts#L39) | `function canWant(g: Game, a: CountryId, b: CountryId, want: UltWant, prov?: string): string \| null` | sim |  |
| [`wantText`](../src/military/ultimatum.ts#L47) | `const wantText = (u: Pick<Ult, 'want' \| 'prov'>)` | sim | Texto da exigência, para vir depois de "exige": "Pará". |
| [`sides`](../src/military/ultimatum.ts#L50) | `const sides = (u: Ult, k: Side)` |  |  |
| [`canBack`](../src/military/ultimatum.ts#L52) | `function canBack(g: Game, u: Ult, k: Side, x: CountryId, joined = false): string \| null` | sim | Por que `x` não pode apoiar um lado. `joined`: confere de novo quem já apoia. |
| [`backVerdict`](../src/military/ultimatum.ts#L65) | `function backVerdict(g: Game, u: Ult, k: Side, x: CountryId): Verdict` | sim | O que leva `x` a apoiar um lado contra o outro. |
| [`askCost`](../src/military/ultimatum.ts#L74) | `const askCost = (g: Game, x: CountryId)` | sim |  |
| [`backers`](../src/military/ultimatum.ts#L76) | `function backers(g: Game, u: Ult, k: Side):` | sim | Quem poderia apoiar este lado, do mais disposto ao menos. |
| [`back`](../src/military/ultimatum.ts#L82) | `function back(g: Game, u: Ult, k: Side, x: CountryId)` |  |  |
| [`askBack`](../src/military/ultimatum.ts#L87) | `function askBack(g: Game, id: number, by: CountryId, x: CountryId): string \| null` | sim | O jogador ou uma IA pede apoio a alguém. |
| [`answerSide`](../src/military/ultimatum.ts#L95) | `function answerSide(g: Game, x: Offer, k: Side \| null): string \| null` | sim | Resposta do jogador quando dois outros países disputam e pedem que ele escolha. |
| [`balance`](../src/military/ultimatum.ts#L103) | `const balance = (g: Game, u: Pick<Ult, 'a' \| 'b' \| 'sa' \| 'sb'>)` | sim | Força de `a` sobre `b`, contando os apoios. |
| [`yieldVerdict`](../src/military/ultimatum.ts#L105) | `function yieldVerdict(g: Game, u: Pick<Ult, 'a' \| 'b' \| 'sa' \| 'sb' \| 'want' \| 'prov'>): Verdict` | sim |  |
| [`yieldText`](../src/military/ultimatum.ts#L114) | `const yieldText = (score: number)` | sim | Faixa mostrada: parte da decisão (`grit`) fica escondida, e é aí que mora o blefe. |
| [`giveUlt`](../src/military/ultimatum.ts#L117) | `function giveUlt(g: Game, a: CountryId, b: CountryId, want: UltWant, prov?: string): string \| null` | sim |  |
| [`close`](../src/military/ultimatum.ts#L125) | `const close = (g: Game, u: Ult)` |  |  |
| [`yieldUlt`](../src/military/ultimatum.ts#L127) | `function yieldUlt(g: Game, u: Ult)` | sim | O alvo aceita: a exigência vale na hora e abre trégua. |
| [`pela`](../src/military/ultimatum.ts#L137) | `const pela = (c: CountryId)` |  |  |
| [`dropUlt`](../src/military/ultimatum.ts#L139) | `function dropUlt(g: Game, u: Ult)` | sim | Quem exigiu desiste: perde a face, e o alvo sai mais forte. |
| [`strike`](../src/military/ultimatum.ts#L144) | `function strike(g: Game, u: Ult): string \| null` | sim | Recusado: quem exigiu vai à guerra com quem o apoia. |
| [`ultStep`](../src/military/ultimatum.ts#L150) | `function ultStep(g: Game)` | sim |  |
| [`side`](../src/military/ultimatum.ts#L169) | `function side(g: Game, u: Ult)` |  | Chama o jogador a escolher um lado quando a disputa é de um aliado, protegido ou vizinho. |
| [`aiWant`](../src/military/ultimatum.ts#L176) | `function aiWant(g: Game, a: CountryId, b: CountryId):` | sim | O que uma IA exigiria deste vizinho. |

## src/military/war.ts


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`reach`](../src/military/war.ts#L19) | `function reach(g: Game, a: CountryId, b: CountryId):` | sim | Vizinhança por terra, por mar próximo ou (com navios) mundial. Inclui territórios de associados e vassalos. |
| [`guilt`](../src/military/war.ts#L32) | `const guilt = (g: Game, a: CountryId, b: CountryId)` |  | Relação perdida por culpa do próprio país: trair ou espionar não dá motivo de guerra a quem fez. |
| [`justification`](../src/military/war.ts#L33) | `function justification(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`feud`](../src/military/war.ts#L46) | `const feud = (g: Game, x: CountryId, side: CountryId[])` |  | x é inimigo de alguém que já está neste lado da guerra. |
| [`canDeclare`](../src/military/war.ts#L47) | `function canDeclare(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`likelyDefenders`](../src/military/war.ts#L64) | `function likelyDefenders(g: Game, a: CountryId, b: CountryId): CountryId[]` | sim | Quem entraria ao lado do defensor. |
| [`declareWar`](../src/military/war.ts#L81) | `function declareWar(g: Game, a: CountryId, b: CountryId, cause?: string, partners: CountryId[] = [], help: CountryId[] = []): string \| null` | sim |  |
| [`canCall`](../src/military/war.ts#L105) | `function canCall(g: Game, a: CountryId, x: CountryId, foe: CountryId, attack = true): string \| null` | sim | Por que o aliado x não lutaria com a contra foe. Exige aliança e muita influência; defender pede só alcance de aliado. |
| [`readyAllies`](../src/military/war.ts#L120) | `const readyAllies = (g: Game, a: CountryId, foe: CountryId)` | sim |  |
| [`spend`](../src/military/war.ts#L121) | `const spend = (g: Game, a: CountryId, x: CountryId)` |  |  |
| [`declareWith`](../src/military/war.ts#L123) | `function declareWith(g: Game, a: CountryId, b: CountryId, pals: CountryId[]): string \| null` | sim | Declara guerra levando aliados. Cada um chamado gasta influência. |
| [`callAlly`](../src/military/war.ts#L129) | `function callAlly(g: Game, warId: number, a: CountryId, x: CountryId): string \| null` | sim | Chama um aliado para uma guerra que já existe, no ataque ou na defesa. |
| [`sever`](../src/military/war.ts#L139) | `function sever(g: Game, joins: CountryId, foe: CountryId)` |  | Entrar em guerra encerra tudo o que ligava os dois lados. Quem rompe pacto ou aliança paga em confiança. |
| [`joinWar`](../src/military/war.ts#L144) | `function joinWar(g: Game, c: CountryId, warId: number, accept: boolean)` | sim |  |
| [`helpForce`](../src/military/war.ts#L159) | `function helpForce(g: Game, c: CountryId, att: CountryId, def: CountryId, share: number)` |  | Apoio de terceiros ao defensor é limitado: aliado formal até 80% da força do agressor; coalizão, até 25%. |
| [`allyForce`](../src/military/war.ts#L164) | `const allyForce = (g: Game, c: CountryId, foe: CountryId, sea: boolean)` |  |  |
| [`sideForces`](../src/military/war.ts#L166) | `function sideForces(g: Game, w: War)` | sim |  |
| [`outlook`](../src/military/war.ts#L183) | `function outlook(r: number):` | sim | Faixa mostrada ao jogador: nunca uma % exata, porque a prontidão real é desconhecida. |
| [`forecast`](../src/military/war.ts#L186) | `function forecast(g: Game, a: CountryId, b: CountryId, pals: CountryId[] = [], help: CountryId[] = [])` | sim |  |
| [`threatShield`](../src/military/war.ts#L195) | `const threatShield = (g: Game, a: CountryId)` | sim | Ajuda internacional ao defensor cresce com a ameaça do agressor. |
| [`applyLoss`](../src/military/war.ts#L197) | `function applyLoss(g: Game, c: CountryId, frac: number)` |  |  |
| [`warStep`](../src/military/war.ts#L199) | `function warStep(g: Game)` | sim |  |
| [`captives`](../src/military/war.ts#L241) | `const captives = (g: Game, c: CountryId)` | sim | Países extintos cujos territórios natais estão com c. |
| [`termVerdict`](../src/military/war.ts#L242) | `function termVerdict(g: Game, w: War, by: CountryId, term: Term, sp?: Split): Verdict` | sim |  |
| [`s0`](../src/military/war.ts#L253) | `const s0 = (g: Game, w: War)` |  |  |
| [`canTerm`](../src/military/war.ts#L254) | `function canTerm(g: Game, w: War, by: CountryId, term: Term): string \| null` | sim |  |
| [`endWar`](../src/military/war.ts#L265) | `function endWar(g: Game, w: War)` | sim |  |
| [`revive`](../src/military/war.ts#L271) | `function revive(g: Game, c: CountryId, from: CountryId)` | sim |  |
| [`applyTerm`](../src/military/war.ts#L281) | `function applyTerm(g: Game, w: War, by: CountryId, term: Term, sp?: Split)` | sim |  |
| [`proposePeace`](../src/military/war.ts#L295) | `function proposePeace(g: Game, w: War, by: CountryId, term: Term, sp?: Split): string \| null` | sim |  |
| [`surrenderTerm`](../src/military/war.ts#L302) | `function surrenderTerm(g: Game, w: War, by: CountryId): 'vassal' \| 'reparation'` | sim | O que o inimigo impõe se o líder se render agora. |
| [`surrender`](../src/military/war.ts#L307) | `function surrender(g: Game, w: War, by: CountryId): string \| null` | sim | Rendição do próprio lado, para encerrar uma guerra perdida. |
| [`leaveWar`](../src/military/war.ts#L311) | `function leaveWar(g: Game, w: War, by: CountryId)` | sim |  |
| [`profileOf`](../src/military/war.ts#L317) | `const profileOf = (g: Game, c: CountryId)` | sim |  |
| [`isBusy`](../src/military/war.ts#L318) | `const isBusy = (g: Game, c: CountryId)` | sim |  |

## src/politics/council.ts
Conselho mundial: uma pauta por vez, campanha de votos, votação e o que ela muda. O peso do voto é o mesmo do apoio mundial.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`council`](../src/politics/council.ts#L18) | `const council = (g: Game): Council` | sim |  |
| [`motion`](../src/politics/council.ts#L19) | `const motion = (g: Game)` | sim |  |
| [`warOf`](../src/politics/council.ts#L20) | `const warOf = (g: Game, m: Item)` |  |  |
| [`owned`](../src/politics/council.ts#L21) | `const owned = (g: Game, x: CountryId)` |  |  |
| [`title`](../src/politics/council.ts#L23) | `function title(m: Item): string` | sim |  |
| [`effect`](../src/politics/council.ts#L27) | `function effect(m: Item): string` | sim | O que acontece se passar, em uma frase. |
| [`badItem`](../src/politics/council.ts#L37) | `function badItem(g: Game, m: Item): string \| null` | sim | Impedimento que vale para qualquer um propor, e que faz uma pauta aberta perder o sentido. |
| [`sideOfV`](../src/politics/council.ts#L49) | `const sideOfV = (v: number): Side` |  |  |
| [`own`](../src/politics/council.ts#L51) | `function own(g: Game, m: Motion, c: CountryId): Factor[]` |  | Parcelas da posição de c, sem o líder dele. Tudo aparece na tela: não há sorteio no voto. |
| [`stance`](../src/politics/council.ts#L77) | `function stance(g: Game, m: Motion, c: CountryId): Stand` | sim |  |
| [`poll`](../src/politics/council.ts#L86) | `function poll(g: Game, m: Motion): Poll` | sim | Como o mundo votaria hoje. |
| [`voteCost`](../src/politics/council.ts#L93) | `const voteCost = (g: Game, c: CountryId)` | sim |  |
| [`push`](../src/politics/council.ts#L94) | `const push = (g: Game, a: CountryId, c: CountryId)` | sim |  |
| [`canAsk`](../src/politics/council.ts#L96) | `function canAsk(g: Game, c: CountryId): string \| null` | sim | Pedir o voto de c só é possível quando muda alguma coisa, e o jogador sabe disso antes de pagar. |
| [`askVote`](../src/politics/council.ts#L102) | `function askVote(g: Game, c: CountryId): string \| null` | sim |  |
| [`swing`](../src/politics/council.ts#L106) | `function swing(g: Game, P: Poll):` | sim | Votos que mudariam com um pedido, os de melhor rendimento primeiro. |
| [`setVote`](../src/politics/council.ts#L110) | `function setVote(g: Game, v: Side): string \| null` | sim |  |
| [`canMove`](../src/politics/council.ts#L116) | `function canMove(g: Game, c: CountryId, m?: Item): string \| null` | sim |  |
| [`fits`](../src/politics/council.ts#L124) | `function fits(g: Game, c: CountryId, m: Item): string \| null` |  | O que impede c de levar esta pauta, sem olhar custo nem prazo. |
| [`items`](../src/politics/council.ts#L134) | `function items(g: Game, k: MotionKind): Item[]` | sim | Alvos possíveis de cada tipo de pauta para o jogador. |
| [`trial`](../src/politics/council.ts#L139) | `const trial = (g: Game, m: Item, by: CountryId): Motion` | sim |  |
| [`open`](../src/politics/council.ts#L140) | `function open(g: Game, m: Item, by: CountryId)` |  |  |
| [`move`](../src/politics/council.ts#L145) | `function move(g: Game, c: CountryId, m: Item): string \| null` | sim |  |
| [`agenda`](../src/politics/council.ts#L149) | `function agenda(g: Game):` |  | A pauta que o mundo levanta sozinho: olha o que está acontecendo e evita repetir assunto. |
| [`lobby`](../src/politics/council.ts#L162) | `function lobby(g: Game, m: Motion)` |  | No meio da campanha, quem propôs e quem é alvo correm atrás de votos. |
| [`RAISE`](../src/politics/council.ts#L174) | `const RAISE = (g: Game, c: CountryId, v: number)` |  |  |
| [`ban`](../src/politics/council.ts#L175) | `function ban(g: Game, a: CountryId)` |  |  |
| [`decide`](../src/politics/council.ts#L176) | `function decide(g: Game, m: Motion)` |  |  |
| [`orderText`](../src/politics/council.ts#L189) | `const orderText = (r: Order_)` | sim |  |
| [`liveOrder`](../src/politics/council.ts#L190) | `const liveOrder = (g: Game, r: Order_)` | sim |  |
| [`drop`](../src/politics/council.ts#L191) | `const drop = (g: Game, r: Order_)` |  |  |
| [`obey`](../src/politics/council.ts#L192) | `function obey(g: Game, r: Order_): string \| null` | sim |  |
| [`defy`](../src/politics/council.ts#L199) | `function defy(g: Game, r: Order_): string \| null` | sim |  |
| [`proud`](../src/politics/council.ts#L205) | `function proud(g: Game, r: Order_)` |  | Potência que está ganhando paga para ver; os outros obedecem. |
| [`myOrders`](../src/politics/council.ts#L206) | `const myOrders = (g: Game)` | sim |  |
| [`councilStep`](../src/politics/council.ts#L208) | `function councilStep(g: Game)` | sim |  |

## src/politics/demands.ts
O que os grupos internos sentem e cobram. Uma cobrança por vez: prometer, cumprir no prazo ou pagar o preço.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`moodFactors`](../src/politics/demands.ts#L17) | `function moodFactors(g: Game, k: Grp): Factor[]` | sim | Para onde o humor caminha, com as parcelas. |
| [`moodTarget`](../src/politics/demands.ts#L33) | `const moodTarget = (g: Game, k: Grp)` | sim |  |
| [`me`](../src/politics/demands.ts#L38) | `const me = (g: Game)` |  |  |
| [`arms`](../src/politics/demands.ts#L39) | `const arms = (g: Game)` |  |  |
| [`pledge`](../src/politics/demands.ts#L53) | `function pledge(g: Game)` | sim | Promessa em curso, com o que já foi feito. |
| [`goalOf`](../src/politics/demands.ts#L54) | `const goalOf = (g: Game, d: number)` | sim |  |
| [`answerAsk`](../src/politics/demands.ts#L55) | `function answerAsk(g: Game, o: Offer, yes: boolean, late = false): string \| null` | sim |  |
| [`courtCost`](../src/politics/demands.ts#L61) | `const courtCost = (g: Game)` | sim | Agrado direto: caro, e só uma vez por ano para cada grupo. |
| [`canCourt`](../src/politics/demands.ts#L62) | `function canCourt(g: Game, k: Grp): string \| null` | sim |  |
| [`court`](../src/politics/demands.ts#L67) | `function court(g: Game, k: Grp): string \| null` | sim |  |
| [`groupStep`](../src/politics/demands.ts#L72) | `function groupStep(g: Game)` | sim |  |

## src/politics/doctrines.ts
Doutrinas nacionais: escolhas para sempre. Cada uma dá uma vantagem, cobra um preço e fecha a porta da oposta.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`doctsOf`](../src/politics/doctrines.ts#L20) | `const doctsOf = (g: Game, c: CountryId)` | sim |  |
| [`has`](../src/politics/doctrines.ts#L21) | `const has = (g: Game, c: CountryId, d: Doct)` | sim |  |
| [`openSlots`](../src/politics/doctrines.ts#L23) | `const openSlots = (month: number)` | sim | Quantas doutrinas o tempo já liberou, e em que mês vem a próxima. |
| [`nextSlot`](../src/politics/doctrines.ts#L24) | `const nextSlot = (g: Game, c: CountryId)` | sim |  |
| [`canAdopt`](../src/politics/doctrines.ts#L25) | `function canAdopt(g: Game, c: CountryId, d: Doct): string \| null` | sim |  |
| [`adopt`](../src/politics/doctrines.ts#L35) | `function adopt(g: Game, c: CountryId, d: Doct): string \| null` | sim |  |
| [`dread`](../src/politics/doctrines.ts#L42) | `const dread = (g: Game, c: CountryId)` | sim | Multiplicador do medo que uma conquista de `c` causa. |
| [`assault`](../src/politics/doctrines.ts#L44) | `const assault = (g: Game, c: CountryId, sea: boolean)` | sim | Efeito no ataque. Defesa e ataque entram onde a força é calculada. |
| [`commerce`](../src/politics/doctrines.ts#L45) | `const commerce = (g: Game, c: CountryId)` | sim |  |
| [`doctrineStep`](../src/politics/doctrines.ts#L51) | `function doctrineStep(g: Game)` | sim |  |

## src/politics/focus.ts
Foco nacional: um objetivo de alguns meses, com recompensa única. Só o jogador tem. Metas, prazos e prêmios são valores de jogo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`P`](../src/politics/focus.ts#L16) | `const P = (g: Game)` |  |  |
| [`levels`](../src/politics/focus.ts#L17) | `const levels = (g: Game)` |  |  |
| [`allies`](../src/politics/focus.ts#L18) | `const allies = (g: Game)` |  |  |
| [`opened`](../src/politics/focus.ts#L19) | `const opened = (g: Game)` |  |  |
| [`done`](../src/politics/focus.ts#L32) | `function done(g: Game): number` | sim | Quanto já foi feito, na unidade da meta. |
| [`left`](../src/politics/focus.ts#L36) | `const left = (g: Game)` | sim |  |
| [`prizeOf`](../src/politics/focus.ts#L37) | `const prizeOf = (g: Game, f: Focus)` | sim |  |
| [`prizeText`](../src/politics/focus.ts#L38) | `const prizeText = (g: Game, f: Focus)` | sim |  |
| [`waiting`](../src/politics/focus.ts#L39) | `const waiting = (g: Game)` | sim |  |
| [`canFocus`](../src/politics/focus.ts#L40) | `function canFocus(g: Game, f: Focus): string \| null` | sim |  |
| [`setFocus`](../src/politics/focus.ts#L47) | `function setFocus(g: Game, f: Focus): string \| null` | sim |  |
| [`dropFocus`](../src/politics/focus.ts#L48) | `function dropFocus(g: Game): string \| null` | sim |  |
| [`focusStep`](../src/politics/focus.ts#L49) | `function focusStep(g: Game)` | sim |  |

## src/politics/groups.ts
Grupos internos do jogador: militares, empresários e povo. Aqui só o humor e o que ele muda; as cobranças ficam em demands.ts.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`mood`](../src/politics/groups.ts#L14) | `const mood = (g: Game, k: Grp)` | sim |  |
| [`tier`](../src/politics/groups.ts#L16) | `const tier = (g: Game, c: CountryId, k: Grp): 1 \| 0 \| -1` | sim | 1: apoia o governo; −1: irritado; 0: nem um nem outro. Só o jogador tem grupos. |
| [`please`](../src/politics/groups.ts#L17) | `function please(g: Game, k: Grp, v: number)` | sim |  |
| [`morale`](../src/politics/groups.ts#L18) | `const morale = (g: Game, c: CountryId)` | sim |  |
| [`trust`](../src/politics/groups.ts#L19) | `const trust = (g: Game, c: CountryId)` | sim |  |

## src/politics/internal.ts
Política interna: rebeliões, grupos, dilemas do jogador e avisos.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`internalStep`](../src/politics/internal.ts#L11) | `function internalStep(g: Game)` | sim |  |
| [`answerDilemma`](../src/politics/internal.ts#L26) | `function answerDilemma(g: Game, d: number, opt: number)` | sim |  |

## src/politics/missions.ts
Objetivos de cada país: saem dos dados do próprio país (vizinhos, região, riquezas, posição no mundo) e, para alguns, de uma lista escrita à mão.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`br`](../src/politics/missions.ts#L31) | `const br = (a: CountryId, b: CountryId)` |  |  |
| [`missionsOf`](../src/politics/missions.ts#L33) | `function missionsOf(p: CountryId): Mission[]` | sim |  |
| [`missionPrize`](../src/politics/missions.ts#L57) | `const missionPrize = (g: Game)` | sim |  |
| [`missionPct`](../src/politics/missions.ts#L58) | `const missionPct = (g: Game, m: Mission)` | sim |  |
| [`missionStep`](../src/politics/missions.ts#L60) | `function missionStep(g: Game)` | sim | Já nascer com a meta cumprida não vale prêmio: vira objetivo já concluído, sem recompensa. |

## src/politics/nations.ts
Formar nações: reunir as terras certas e fundar um novo Estado, ou dar nome novo a um território tomado.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`holds`](../src/politics/nations.ts#L11) | `const holds = (g: Game, c: CountryId, t: TerritoryId, q: Nation)` | sim | Vale território próprio e, para nações, também o de vassalo ou país associado. |
| [`have`](../src/politics/nations.ts#L12) | `const have = (g: Game, c: CountryId, q: Nation)` | sim |  |
| [`formCost`](../src/politics/nations.ts#L13) | `const formCost = (g: Game, c: CountryId, q: Nation)` | sim |  |
| [`formed`](../src/politics/nations.ts#L14) | `const formed = (g: Game, c: CountryId, q: Nation)` | sim |  |
| [`canForm`](../src/politics/nations.ts#L15) | `function canForm(g: Game, c: CountryId, q: Nation): string \| null` | sim |  |
| [`form`](../src/politics/nations.ts#L27) | `function form(g: Game, c: CountryId, q: Nation): string \| null` | sim |  |
| [`rest`](../src/politics/nations.ts#L39) | `const rest = (g: Game, c: CountryId): CountryId[]` | sim | Donos do que ainda falta à nação já fundada: atacá-los tem justificativa. |
| [`claims`](../src/politics/nations.ts#L40) | `const claims = (g: Game, c: CountryId, b: CountryId)` | sim |  |
| [`ready`](../src/politics/nations.ts#L41) | `const ready = (g: Game, c: CountryId)` | sim |  |
| [`nationStep`](../src/politics/nations.ts#L43) | `function nationStep(g: Game)` | sim | A IA também funda nações quando reúne as terras. |

## src/politics/politics.ts


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`relationFactors`](../src/politics/politics.ts#L19) | `function relationFactors(g: Game, a: CountryId, b: CountryId): Factor[]` | sim | Parcelas que explicam a relação ao jogador. |
| [`relationStep`](../src/politics/politics.ts#L30) | `function relationStep(g: Game)` | sim |  |
| [`stabilityFactors`](../src/politics/politics.ts#L56) | `function stabilityFactors(g: Game, c: CountryId): Factor[]` | sim |  |
| [`stabilityTarget`](../src/politics/politics.ts#L76) | `const stabilityTarget = (g: Game, c: CountryId)` | sim |  |
| [`stabilityStep`](../src/politics/politics.ts#L77) | `function stabilityStep(g: Game)` | sim |  |
| [`infl`](../src/politics/politics.ts#L86) | `const infl = (g: Game, a: CountryId, b: CountryId)` | sim |  |
| [`votes`](../src/politics/politics.ts#L87) | `const votes = (g: Game, c: CountryId)` | sim |  |
| [`piIncome`](../src/politics/politics.ts#L88) | `function piIncome(g: Game, c: CountryId)` | sim |  |
| [`inflCost`](../src/politics/politics.ts#L92) | `const inflCost = (g: Game, b: CountryId)` | sim |  |
| [`canInfluence`](../src/politics/politics.ts#L93) | `function canInfluence(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`inflGain`](../src/politics/politics.ts#L101) | `const inflGain = (g: Game, a: CountryId, b: CountryId)` | sim |  |
| [`influence`](../src/politics/politics.ts#L102) | `function influence(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`setPatron`](../src/politics/politics.ts#L115) | `function setPatron(g: Game, c: CountryId, p: CountryId \| null, bond: 'assoc' \| 'vassal' \| null)` | sim |  |
| [`influenceStep`](../src/politics/politics.ts#L121) | `function influenceStep(g: Game)` | sim |  |
| [`freedomCost`](../src/politics/politics.ts#L155) | `const freedomCost = (g: Game, c: CountryId)` | sim | Saída política da vassalagem, sem guerra. |
| [`canFree`](../src/politics/politics.ts#L156) | `function canFree(g: Game, c: CountryId): string \| null` | sim |  |
| [`buyFreedom`](../src/politics/politics.ts#L162) | `function buyFreedom(g: Game, c: CountryId): string \| null` | sim |  |
| [`integrateCost`](../src/politics/politics.ts#L168) | `const integrateCost = (g: Game, b: CountryId)` | sim |  |
| [`canIntegrate`](../src/politics/politics.ts#L169) | `function canIntegrate(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`integrateFear`](../src/politics/politics.ts#L181) | `const integrateFear = (g: Game, a: CountryId, b: CountryId)` | sim |  |
| [`integrate`](../src/politics/politics.ts#L182) | `function integrate(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`absorb`](../src/politics/politics.ts#L191) | `function absorb(g: Game, a: CountryId, b: CountryId, integ: number)` | sim | Transfere todos os territórios de b para a (guerra ou integração). A identidade geográfica fica intacta. |
| [`verdict`](../src/politics/politics.ts#L215) | `function verdict(g: Game, t: 'trade' \| 'nap' \| 'ally', from: CountryId, to: CountryId): Verdict` | sim |  |
| [`canPropose`](../src/politics/politics.ts#L246) | `function canPropose(g: Game, t: 'trade' \| 'nap' \| 'ally', a: CountryId, b: CountryId): string \| null` | sim |  |
| [`blocked`](../src/politics/politics.ts#L250) | `function blocked(g: Game, t: 'trade' \| 'nap' \| 'ally', a: CountryId, b: CountryId): string \| null` | sim | Impedimentos que valem tanto para propor quanto para aceitar. |
| [`sign`](../src/politics/politics.ts#L265) | `function sign(g: Game, t: TreatyType, a: CountryId, b: CountryId, months?: number)` | sim |  |
| [`propose`](../src/politics/politics.ts#L274) | `function propose(g: Game, t: 'trade' \| 'nap' \| 'ally', a: CountryId, b: CountryId): string \| null` | sim | Proposta direta. O jogador vê o veredito antes de enviar, então a resposta nunca é sorteio. |
| [`dropOffers`](../src/politics/politics.ts#L288) | `function dropOffers(g: Game, a: CountryId, b: CountryId)` | sim | Propostas entre dois países que deixaram de fazer sentido. |
| [`drop`](../src/politics/politics.ts#L289) | `function drop(g: Game, t: TreatyType, a: CountryId, b: CountryId)` | sim |  |
| [`resent`](../src/politics/politics.ts#L296) | `const resent = (g: Game, t: TreatyType, a: CountryId, b: CountryId)` |  |  |
| [`breakTreaty`](../src/politics/politics.ts#L297) | `function breakTreaty(g: Game, t: 'trade' \| 'nap' \| 'ally', a: CountryId, b: CountryId): string \| null` | sim |  |
| [`canSanction`](../src/politics/politics.ts#L309) | `function canSanction(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`sanction`](../src/politics/politics.ts#L319) | `function sanction(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`liftSanction`](../src/politics/politics.ts#L328) | `function liftSanction(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`giftCost`](../src/politics/politics.ts#L334) | `const giftCost = (g: Game, b: CountryId)` | sim |  |
| [`canGift`](../src/politics/politics.ts#L335) | `function canGift(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`gift`](../src/politics/politics.ts#L342) | `function gift(g: Game, a: CountryId, b: CountryId): string \| null` | sim |  |
| [`mandate`](../src/politics/politics.ts#L351) | `function mandate(g: Game, c: CountryId)` | sim |  |

## src/politics/rebels.ts
Rebeliões: crescem mês a mês à vista de todos, em território ocupado de qualquer país. A do próprio povo só ameaça o jogador.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`place`](../src/politics/rebels.ts#L15) | `const place = (t: TerritoryId)` | sim |  |
| [`inPlace`](../src/politics/rebels.ts#L16) | `const inPlace = (t: TerritoryId)` |  |  |
| [`home`](../src/politics/rebels.ts#L18) | `const home = (x: Rebel)` | sim | Rebelião em casa: o próprio povo contra o governo. |
| [`valid`](../src/politics/rebels.ts#L19) | `const valid = (g: Game, x: Rebel)` |  |  |
| [`rebels`](../src/politics/rebels.ts#L20) | `const rebels = (g: Game): Rebel[]` | sim |  |
| [`rebelsOf`](../src/politics/rebels.ts#L21) | `const rebelsOf = (g: Game, c: CountryId)` | sim |  |
| [`guard`](../src/politics/rebels.ts#L23) | `const guard = (g: Game, x: { t: TerritoryId; c: CountryId })` |  | Tropas do dono diante do tamanho do lugar. |
| [`rebelFactors`](../src/politics/rebels.ts#L25) | `function rebelFactors(g: Game, x: Rebel)` | sim | Quanto cresce (ou encolhe) por mês, com as parcelas. |
| [`growth`](../src/politics/rebels.ts#L30) | `const growth = (g: Game, x: Rebel)` | sim |  |
| [`calmCost`](../src/politics/rebels.ts#L34) | `const calmCost = (g: Game, x: Rebel)` | sim |  |
| [`canCalm`](../src/politics/rebels.ts#L35) | `function canCalm(g: Game, x: Rebel, how: Calm): string \| null` | sim |  |
| [`calm`](../src/politics/rebels.ts#L42) | `function calm(g: Game, t: TerritoryId, how: Calm): string \| null` | sim |  |
| [`over`](../src/politics/rebels.ts#L50) | `function over(g: Game, x: Rebel, talk = false)` |  |  |
| [`free`](../src/politics/rebels.ts#L54) | `function free(g: Game, x: Rebel, deal = false)` |  | O lugar sai das mãos de quem ocupa. Por acordo, o país libertado passa a segui-lo como associado. |
| [`rise`](../src/politics/rebels.ts#L61) | `const rise = (g: Game, t: TerritoryId, c: CountryId, v = 15)` |  |  |
| [`startHome`](../src/politics/rebels.ts#L63) | `function startHome(g: Game)` | sim | O povo se levanta contra o governo do jogador, se a estabilidade já está baixa. |
| [`tidyRebels`](../src/politics/rebels.ts#L65) | `function tidyRebels(g: Game)` | sim | Tira da lista o que perdeu o sentido (território trocou de mãos, país caiu). |
| [`rebelStep`](../src/politics/rebels.ts#L67) | `function rebelStep(g: Game)` | sim |  |

## src/politics/spies.ts
Espionagem: operações secretas com custo, chance e preço de ser pego. O resultado chega meses depois.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`spyCost`](../src/politics/spies.ts#L25) | `const spyCost = (g: Game, a: CountryId, k: SpyKind)` | sim |  |
| [`agents`](../src/politics/spies.ts#L26) | `const agents = (g: Game, a: CountryId)` | sim |  |
| [`opsOf`](../src/politics/spies.ts#L27) | `const opsOf = (g: Game, a: CountryId)` | sim |  |
| [`knows`](../src/politics/spies.ts#L29) | `const knows = (g: Game, a: CountryId, b: CountryId)` | sim | `a` conhece as intenções de `b`. |
| [`canSend`](../src/politics/spies.ts#L31) | `function canSend(g: Game, a: CountryId, b: CountryId): string \| null` | sim | Por que `a` não pode espionar `b`, seja qual for a operação. |
| [`canSpy`](../src/politics/spies.ts#L40) | `function canSpy(g: Game, a: CountryId, b: CountryId, k: SpyKind): string \| null` | sim |  |
| [`spyOdds`](../src/politics/spies.ts#L50) | `function spyOdds(g: Game, a: CountryId, b: CountryId, k: SpyKind)` | sim | Chance de dar certo (10 a 90) com as parcelas. |
| [`sendSpy`](../src/politics/spies.ts#L60) | `function sendSpy(g: Game, a: CountryId, b: CountryId, k: SpyKind): string \| null` | sim |  |
| [`hit`](../src/politics/spies.ts#L65) | `function hit(g: Game, x: Spy)` |  |  |
| [`caught`](../src/politics/spies.ts#L86) | `function caught(g: Game, x: Spy)` |  |  |
| [`spyStep`](../src/politics/spies.ts#L90) | `function spyStep(g: Game)` | sim |  |
| [`recruit`](../src/politics/spies.ts#L102) | `function recruit(g: Game)` |  | A IA usa as mesmas regras: poucas operações, contra quem ela já não gosta. |
| [`truth`](../src/politics/spies.ts#L113) | `function truth(g: Game, u: Ult):` | sim | A verdade por trás de um ultimato do jogador, se ele a conhece. Vale para hoje: apoios e forças ainda podem mudar. |
| [`brief`](../src/politics/spies.ts#L119) | `function brief(g: Game, b: CountryId): string` | sim | O que se sabe de um país fora de ultimato. |

## src/politics/world.ts
O mundo tem vida própria: crises mundiais, golpes e trocas de governo. Valores de jogo; nenhum acontecimento retrata um país real.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`crisisOf`](../src/politics/world.ts#L18) | `const crisisOf = (g: Game)` | sim |  |
| [`crisisDrag`](../src/politics/world.ts#L20) | `function crisisDrag(g: Game, c: CountryId): number` | sim | Quanto a crise tira do crescimento anual de um país. |
| [`govOf`](../src/politics/world.ts#L28) | `const govOf = (g: Game, c: CountryId): Gov \| null` | sim | Rumo do governo atual do jogador, ou null. |
| [`ask`](../src/politics/world.ts#L30) | `const ask = (g: Game, key: string)` |  |  |
| [`follow`](../src/politics/world.ts#L32) | `const follow = (g: Game, key: string, wait: number)` | sim | Agenda a consequência de uma escolha. |
| [`worldStep`](../src/politics/world.ts#L34) | `function worldStep(g: Game)` | sim |  |
| [`topple`](../src/politics/world.ts#L58) | `function topple(g: Game, txt: string)` | sim | O governo do jogador cai: perde recursos e recomeça mais calmo. |
| [`fits`](../src/politics/world.ts#L60) | `function fits(g: Game, when: (typeof DILEMMAS)[number]['when'], rev: number): boolean` | sim | Situações que liberam uma decisão. |

## src/save/save.ts
Salvamento em LocalStorage: 2 posições automáticas alternadas + 3 manuais, com versão e migração.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`validate`](../src/save/save.ts#L21) | `function validate(x: unknown): GameState` | sim |  |
| [`round`](../src/save/save.ts#L64) | `const round = (_k: string, v: unknown)` |  |  |
| [`serialize`](../src/save/save.ts#L65) | `const serialize = (s: GameState)` | sim |  |
| [`parse`](../src/save/save.ts#L66) | `const parse = (txt: string)` | sim |  |
| [`put`](../src/save/save.ts#L67) | `function put(slot: string, s: GameState): string \| null` |  |  |
| [`saveSlot`](../src/save/save.ts#L71) | `const saveSlot = (slot: string, s: GameState)` | sim |  |
| [`autosave`](../src/save/save.ts#L74) | `function autosave(s: GameState, hiding = false): string \| null` | sim | Alterna entre duas posições da mesma partida. A partida que estava ali antes é guardada em 'anterior'. |
| [`metas`](../src/save/save.ts#L80) | `function metas(): Meta[]` | sim |  |
| [`latestAuto`](../src/save/save.ts#L85) | `const latestAuto = ()` | sim |  |
| [`loadSlot`](../src/save/save.ts#L86) | `function loadSlot(slot: string): GameState` | sim |  |
| [`removeSlot`](../src/save/save.ts#L87) | `function removeSlot(slot: string)` | sim |  |
| [`keep`](../src/save/save.ts#L89) | `const keep = (k: string, v: string)` | sim | Guarda um texto que pode não caber: devolve se deu certo. |
| [`flag`](../src/save/save.ts#L90) | `const flag = (k: string, v?: string)` | sim |  |

## src/ui/App.tsx


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`wide`](../src/ui/App.tsx#L40) | `const wide = ()` |  |  |
| [`pad`](../src/ui/App.tsx#L43) | `function pad()` |  | Área coberta por painéis, para enquadrar países no espaço livre. |
| [`focus`](../src/ui/App.tsx#L48) | `const focus = (id: string)` | sim |  |
| [`MapHost`](../src/ui/App.tsx#L50) | `function MapHost({ onState }: { onState: (s: { p: number; err?: string }) => void })` |  |  |
| [`Sheet`](../src/ui/App.tsx#L80) | `function Sheet({ title, flag, children, onClose, k, peek }: { title: string; flag?: string; children: ReactNode; onClose: () => void; k: string; peek…` |  |  |
| [`Start`](../src/ui/App.tsx#L95) | `function Start()` |  |  |
| [`Top`](../src/ui/App.tsx#L112) | `function Top()` |  |  |
| [`Nav`](../src/ui/App.tsx#L123) | `function Nav()` |  |  |
| [`Strip`](../src/ui/App.tsx#L129) | `function Strip()` |  | Uma linha sob o topo: guerras, decisões e o próximo passo mais útil. |
| [`goTo`](../src/ui/App.tsx#L149) | `const goTo = (x: Go)` |  |  |
| [`RecapBar`](../src/ui/App.tsx#L151) | `function RecapBar()` |  | Resumo curto do mês: não interrompe, e o toque leva ao relatório. |
| [`Flash`](../src/ui/App.tsx#L155) | `function Flash()` |  |  |
| [`End`](../src/ui/App.tsx#L156) | `function End()` |  |  |
| [`App`](../src/ui/App.tsx#L162) | `function App()` | sim |  |

## src/ui/CountryPanel.tsx


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`traits`](../src/ui/CountryPanel.tsx#L33) | `function traits(id: CountryId, g: Game):` | sim |  |
| [`Stars`](../src/ui/CountryPanel.tsx#L44) | `const Stars = ({ n }: { n: number })` | sim |  |
| [`Profile`](../src/ui/CountryPanel.tsx#L46) | `function Profile({ id, g }: { id: CountryId; g: Game })` | sim |  |
| [`ActionRow`](../src/ui/CountryPanel.tsx#L65) | `function ActionRow({ a, open, toggle }: { a: Action; open: boolean; toggle: () => void })` |  |  |
| [`ActionBody`](../src/ui/CountryPanel.tsx#L71) | `const ActionBody = ({ a }: { a: Action })` |  |  |
| [`QSHORT`](../src/ui/CountryPanel.tsx#L73) | `const QSHORT = (t: string)` |  |  |
| [`CountryPanel`](../src/ui/CountryPanel.tsx#L74) | `function CountryPanel({ id }: { id: CountryId })` | sim |  |
| [`StartCard`](../src/ui/CountryPanel.tsx#L118) | `function StartCard({ id }: { id: CountryId })` | sim |  |

## src/ui/ResourcesPanel.tsx
Recursos naturais: as suas jazidas, a obra escolhida e o mercado mundial.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`DepIcon`](../src/ui/ResourcesPanel.tsx#L15) | `const DepIcon = ({ d, s = 24 }: { d: Dep; s?: number })` | sim |  |
| [`Gems`](../src/ui/ResourcesPanel.tsx#L17) | `const Gems = ({ n }: { n: number })` |  |  |
| [`DepRow`](../src/ui/ResourcesPanel.tsx#L19) | `function DepRow({ id }: { id: CountryId })` | sim | Riquezas de um país numa linha: serve à ficha e à decisão de guerra. |
| [`ResourcesPanel`](../src/ui/ResourcesPanel.tsx#L23) | `function ResourcesPanel()` | sim |  |

## src/ui/Spotlight.tsx
Spotlight: escurece a tela, abre uma janela no elemento indicado e põe uma caixa ao lado. Não conhece o tutorial.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`shown`](../src/ui/Spotlight.tsx#L19) | `const shown = (e: Element)` |  |  |
| [`find`](../src/ui/Spotlight.tsx#L20) | `const find = (at: string[])` |  |  |
| [`reveal`](../src/ui/Spotlight.tsx#L22) | `function reveal(el: Element)` |  | Traz o alvo para a parte visível do painel dele, sem rolar a página. |
| [`Spotlight`](../src/ui/Spotlight.tsx#L27) | `function Spotlight({ id, at, mode, label, prefer = ['acima', 'abaixo', 'esquerda', 'direita'], soft, clear, children }: Props)` | sim |  |

## src/ui/Tutor.tsx
Tutorial dentro da partida: a abertura guiada e as dicas de primeira vez. O passo sai do que está na tela (guide.ts), não de um roteiro cego.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`scene`](../src/ui/Tutor.tsx#L18) | `function scene(k: Step): Scene` |  |  |
| [`Opening`](../src/ui/Tutor.tsx#L34) | `function Opening()` |  |  |
| [`FirstTime`](../src/ui/Tutor.tsx#L49) | `function FirstTime()` |  | Dica de primeira vez. Não prende: tocar em qualquer lugar fecha a dica e o toque vale. |
| [`Arrival`](../src/ui/Tutor.tsx#L65) | `function Arrival()` |  | Antes da partida: escolher um país e começar. Não prende: a tela inteira continua respondendo. |
| [`Tutor`](../src/ui/Tutor.tsx#L72) | `function Tutor()` | sim |  |
| [`GoalPick`](../src/ui/Tutor.tsx#L80) | `function GoalPick()` | sim | Troca do caminho, na tela de vitória. |

## src/ui/allies.tsx
Aliados na guerra: quem vai junto ao declarar e quem ainda pode ser chamado.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`AllyPick`](../src/ui/allies.tsx#L13) | `function AllyPick({ ready, on, toggle }: { ready: CountryId[]; on: CountryId[]; toggle: (x: CountryId) => void })` | sim | Escolha de quem luta junto, antes de declarar guerra. |
| [`AllyRows`](../src/ui/allies.tsx#L19) | `function AllyRows({ w }: { w: War })` | sim | Na ficha da guerra: quem está do seu lado e quem falta chamar. |

## src/ui/back.ts
Botão voltar do celular e do navegador: desfaz o último passo na tela em vez de sair do jogo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`startBack`](../src/ui/back.ts#L4) | `function startBack()` | sim |  |

## src/ui/bits.tsx


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`Flag`](../src/ui/bits.tsx#L9) | `function Flag({ id, w = 32 }: { id: string; w?: number })` | sim |  |
| [`Icon`](../src/ui/bits.tsx#L22) | `const Icon = ({ n, s = 22 }: { n: string; s?: number })` | sim |  |
| [`cr`](../src/ui/bits.tsx#L23) | `const cr = (v: number)` | sim |  |
| [`usd`](../src/ui/bits.tsx#L24) | `const usd = (bi: number)` | sim |  |
| [`people`](../src/ui/bits.tsx#L25) | `const people = (mi: number)` | sim |  |
| [`Stat`](../src/ui/bits.tsx#L26) | `const Stat = ({ k, v, sub, tone }: { k: string; v: ReactNode; sub?: ReactNode; tone?: 'good' \| 'bad' })` | sim |  |
| [`Bar`](../src/ui/bits.tsx#L27) | `const Bar = ({ v, label, tone = 'amb' }: { v: number; label: string; tone?: string })` | sim |  |
| [`Num`](../src/ui/bits.tsx#L29) | `function Num({ v, f, rise }: { v: number; f: (n: number) => string; rise?: boolean })` | sim | Número que desliza até o valor novo. `rise` mostra a diferença subindo; fora isso, só uma piscada de cor. |
| [`useKept`](../src/ui/bits.tsx#L41) | `function useKept<T>(k: string, init: T, back: boolean)` | sim |  |
| [`Factors`](../src/ui/bits.tsx#L45) | `const Factors = ({ f, total }: { f: Factor[]; total?: number })` | sim |  |
| [`Steps`](../src/ui/bits.tsx#L46) | `function Steps({ label, v, max, set, desc, names }: { label: string; v: number; max: number; set: (n: number) => void; desc: ReactNode; names?: strin…` | sim |  |
| [`Who`](../src/ui/bits.tsx#L49) | `const Who = ({ id, w = 24 }: { id: string; w?: number })` | sim |  |

## src/ui/book.tsx
O livro da partida na tela, e a estante com os livros guardados neste aparelho.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`good`](../src/ui/book.tsx#L13) | `const good = (b: Partial<Kept>)` |  |  |
| [`shelf`](../src/ui/book.tsx#L15) | `const shelf = (): Kept[]` | sim |  |
| [`write`](../src/ui/book.tsx#L16) | `const write = (l: Kept[])` |  |  |
| [`bind`](../src/ui/book.tsx#L18) | `function bind(g: Game, least = 24)` | sim | Guarda (ou atualiza) o livro da partida. Partidas curtas não viram livro. |
| [`Mini`](../src/ui/book.tsx#L22) | `function Mini({ b, i, box }: { b: Book; i: number; box: RefObject<HTMLElement \| null> })` |  |  |
| [`BookView`](../src/ui/book.tsx#L31) | `function BookView({ b }: { b: Book })` | sim |  |
| [`BookPanel`](../src/ui/book.tsx#L45) | `function BookPanel()` | sim |  |
| [`ShelfPanel`](../src/ui/book.tsx#L49) | `function ShelfPanel()` | sim |  |

## src/ui/bridge.ts
Ponte simulação -> mapa. Resolve cores por modo; o mapa não conhece regras.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`mix`](../src/ui/bridge.ts#L19) | `const mix = (a: number[], b: number[], t: number)` |  |  |
| [`politicalColors`](../src/ui/bridge.ts#L23) | `function politicalColors(g: Game)` | sim |  |
| [`buildModel`](../src/ui/bridge.ts#L29) | `function buildModel(g: Game, mode: Mode, sel: string \| null, playing: boolean, replay: number \| null = null): MapModel` | sim |  |

## src/ui/clock.tsx
Tempo corrido na tela: data que anda, pausa e velocidades. O motor fica em store.tick; aqui só desenho e controles.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`dayOf`](../src/ui/clock.tsx#L9) | `const dayOf = (m: number, part: number)` | sim |  |
| [`LiveDate`](../src/ui/clock.tsx#L11) | `function LiveDate()` | sim | Data com o dia, escrita direto no elemento para não redesenhar a tela a cada quadro. |
| [`typing`](../src/ui/clock.tsx#L16) | `const typing = (e: KeyboardEvent)` |  |  |
| [`Clock`](../src/ui/clock.tsx#L18) | `function Clock()` | sim | Barra do tempo corrido: progresso do mês, situação e velocidades. |
| [`PlayButton`](../src/ui/clock.tsx#L39) | `function PlayButton({ note }: { note: string })` | sim |  |

## src/ui/coalition.tsx
Aviso de coalizão: quanto falta, quem atacaria e quando.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`Flags`](../src/ui/coalition.tsx#L9) | `const Flags = ({ ids }: { ids: CountryId[] })` |  |  |
| [`months`](../src/ui/coalition.tsx#L10) | `const months = (n: number)` |  |  |
| [`CoalitionNote`](../src/ui/coalition.tsx#L12) | `function CoalitionNote({ r, alt }: { r: Risk; alt?: string })` | sim | r: risco previsto ou atual. alt: escolha que assusta menos, se houver. |

## src/ui/council.tsx
Conselho mundial na tela: a votação em curso, a busca por votos, as ordens recebidas e as pautas do jogador.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`months`](../src/ui/council.tsx#L13) | `const months = (n: number)` |  |  |
| [`vt`](../src/ui/council.tsx#L14) | `const vt = (n: number)` |  |  |
| [`why`](../src/ui/council.tsx#L16) | `const why = (f: Factor[], s: number)` |  | O que mais pesa na posição de um país, na direção em que ele vota. |
| [`Tally`](../src/ui/council.tsx#L17) | `function Tally({ P, v }: { P: Pick<Poll, 'yes' \| 'no'> & { abs?: number }; v?: string })` |  |  |
| [`OrderCard`](../src/ui/council.tsx#L23) | `function OrderCard({ r }: { r: Order_ })` | sim | Ordem do conselho contra o jogador: obedecer ou desafiar. |
| [`Orders`](../src/ui/council.tsx#L30) | `const Orders = ()` | sim |  |
| [`Campaign`](../src/ui/council.tsx#L33) | `function Campaign({ P }: { P: Poll })` |  | Quem ainda pode mudar de lado com um pedido. |
| [`Voters`](../src/ui/council.tsx#L40) | `function Voters({ P }: { P: Poll })` |  |  |
| [`Current`](../src/ui/council.tsx#L46) | `function Current()` |  |  |
| [`label`](../src/ui/council.tsx#L57) | `const label = (m: Item)` |  |  |
| [`Propose`](../src/ui/council.tsx#L58) | `function Propose()` |  |  |
| [`Past`](../src/ui/council.tsx#L66) | `const Past = ({ l }: { l: Voted[] })` |  |  |
| [`CouncilPanel`](../src/ui/council.tsx#L68) | `function CouncilPanel()` | sim |  |
| [`CouncilLink`](../src/ui/council.tsx#L77) | `function CouncilLink()` | sim | Atalho no painel de diplomacia. |
| [`CouncilChip`](../src/ui/council.tsx#L81) | `function CouncilChip()` | sim |  |
| [`CouncilNote`](../src/ui/council.tsx#L88) | `function CouncilNote()` | sim | No relatório, só quando a votação envolve o jogador. |

## src/ui/doctrines.tsx
Doutrinas na tela: pares opostos, com a vantagem e o preço de cada lado antes de escolher.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`spare`](../src/ui/doctrines.tsx#L13) | `const spare = ()` | sim | Escolhas que o tempo já abriu e o jogador ainda não fez. |
| [`DoctrinePanel`](../src/ui/doctrines.tsx#L14) | `function DoctrinePanel()` | sim |  |
| [`up`](../src/ui/doctrines.tsx#L26) | `const up = (s: string)` |  |  |
| [`DoctrineNote`](../src/ui/doctrines.tsx#L28) | `function DoctrineNote({ id }: { id: CountryId })` | sim | Doutrinas de um país, para a ficha dele. |
| [`DoctrineChip`](../src/ui/doctrines.tsx#L32) | `function DoctrineChip()` | sim |  |

## src/ui/dominion.tsx
Domínio: a escala por fronteiras, os vizinhos que faltam e a expansão mês a mês no mapa.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`pct`](../src/ui/dominion.tsx#L10) | `const pct = (v: number)` |  |  |
| [`Ladder`](../src/ui/dominion.tsx#L11) | `const Ladder = ({ d }: { d: Dominion })` |  |  |
| [`Replay`](../src/ui/dominion.tsx#L12) | `function Replay()` |  |  |
| [`Borders`](../src/ui/dominion.tsx#L22) | `function Borders()` |  |  |
| [`DominionPanel`](../src/ui/dominion.tsx#L30) | `function DominionPanel()` | sim |  |

## src/ui/feats.tsx
Conquistas na tela. Ficam guardadas neste aparelho e valem para todas as partidas.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`all`](../src/ui/feats.tsx#L12) | `const all = ()` |  |  |
| [`earn`](../src/ui/feats.tsx#L14) | `function earn(g: Game): string[]` | sim | Guarda as conquistas novas e devolve os nomes delas. |
| [`earned`](../src/ui/feats.tsx#L18) | `const earned = ()` | sim |  |
| [`Row`](../src/ui/feats.tsx#L19) | `const Row = ({ f, g }: { f: Feat; g: Game \| null })` |  |  |
| [`FeatsPanel`](../src/ui/feats.tsx#L23) | `function FeatsPanel()` | sim |  |
| [`Dare`](../src/ui/feats.tsx#L28) | `function Dare({ id }: { id: CountryId })` | sim | Desafio próprio de um país, na tela de escolha. |
| [`EndFeats`](../src/ui/feats.tsx#L32) | `function EndFeats()` | sim | As que saíram nesta partida, para a tela final. |

## src/ui/focus.tsx
Foco nacional: escolher, acompanhar e ir direto ao que falta fazer.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`months`](../src/ui/focus.tsx#L12) | `const months = (n: number)` |  |  |
| [`count`](../src/ui/focus.tsx#L14) | `const count = (f: Focus, v: number)` |  |  |
| [`Missions`](../src/ui/focus.tsx#L16) | `function Missions()` |  | Objetivos do país: sem prazo, sempre à vista. |
| [`Times`](../src/ui/focus.tsx#L22) | `function Times()` | sim | O que marca a época: crise mundial e rumo do governo. |
| [`FocusPanel`](../src/ui/focus.tsx#L27) | `function FocusPanel({ go }: { go: (x: Go) => void })` | sim |  |
| [`FocusChip`](../src/ui/focus.tsx#L37) | `function FocusChip()` | sim |  |

## src/ui/format.ts
Números em português, sem depender de React.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`nf`](../src/ui/format.ts#L2) | `const nf = (v: number, d = 0)` | sim |  |
| [`sgn`](../src/ui/format.ts#L3) | `const sgn = (v: number, d = 0)` | sim |  |

## src/ui/generals.tsx
Generais na tela: retrato gravado, quadro de comando e quem comanda cada guerra.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`up`](../src/ui/generals.tsx#L13) | `const up = (s: string)` |  |  |
| [`Bust`](../src/ui/generals.tsx#L15) | `function Bust({ x, s = 56 }: { x: Pick<General, 'n' \| 'f'>; s?: number })` | sim | Retrato inventado, tirado do nome: o mesmo general tem sempre o mesmo rosto. |
| [`Fame`](../src/ui/generals.tsx#L25) | `const Fame = ({ n }: { n: number })` | sim |  |
| [`Trait`](../src/ui/generals.tsx#L26) | `const Trait = ({ x }: { x: Pick<Chief, 'tr'> })` |  |  |
| [`Card`](../src/ui/generals.tsx#L28) | `function Card({ x }: { x: General })` |  |  |
| [`GeneralsTab`](../src/ui/generals.tsx#L37) | `function GeneralsTab()` | sim |  |
| [`toGenerals`](../src/ui/generals.tsx#L45) | `const toGenerals = ()` |  |  |
| [`RivalNote`](../src/ui/generals.tsx#L47) | `function RivalNote({ id }: { id: string })` | sim | Quem comandaria o outro país, na ficha dele. |
| [`CommandRow`](../src/ui/generals.tsx#L49) | `function CommandRow({ w }: { w: War })` | sim | No cartão da guerra: quem comanda cada lado, e a troca. |
| [`GeneralChip`](../src/ui/generals.tsx#L57) | `function GeneralChip()` | sim | Aviso no alto quando alguém ameaça o governo. |

## src/ui/globe.tsx
Globo em órbita da tela inicial, no computador e no celular. Sem WebGL 2, o mapa de sempre continua ali.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`roomy`](../src/ui/globe.tsx#L9) | `const roomy = ()` |  |  |
| [`GlobeHost`](../src/ui/globe.tsx#L10) | `function GlobeHost({ map }: { map: MapView \| null })` | sim |  |

## src/ui/groups.tsx
Grupos internos e rebeliões na tela: humor com os motivos, a cobrança em curso e o que fazer com cada revolta.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`months`](../src/ui/groups.tsx#L14) | `const months = (n: number)` |  |  |
| [`feel`](../src/ui/groups.tsx#L15) | `const feel = (k: Grp, v: number)` |  |  |
| [`GroupsPanel`](../src/ui/groups.tsx#L16) | `function GroupsPanel()` | sim |  |
| [`GroupCard`](../src/ui/groups.tsx#L25) | `function GroupCard({ k }: { k: Grp })` |  |  |
| [`AskCard`](../src/ui/groups.tsx#L34) | `function AskCard({ o }: { o: Offer })` | sim | A cobrança de um grupo, no relatório e no painel. |
| [`RebelCard`](../src/ui/groups.tsx#L41) | `function RebelCard({ x }: { x: Rebel })` | sim |  |
| [`RebelNote`](../src/ui/groups.tsx#L53) | `function RebelNote({ id }: { id: CountryId })` | sim | Rebeliões na ficha de outro país. |
| [`GroupChip`](../src/ui/groups.tsx#L58) | `function GroupChip()` | sim | No alto do mapa: a rebelião mais forte, ou o grupo à beira da crise. |

## src/ui/guide.ts
Orientação do jogador: qual o próximo passo mais útil e o passo do tutorial. Só lê as regras; quem abre telas é a interface.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`top`](../src/ui/guide.ts#L16) | `const top = (l: CountryId[], v: (c: CountryId) => number)` |  |  |
| [`others`](../src/ui/guide.ts#L17) | `const others = (g: Game)` |  |  |
| [`bestTrade`](../src/ui/guide.ts#L20) | `function bestTrade(g: Game)` | sim | Melhor parceiro que aceita comércio hoje. |
| [`bestSite`](../src/ui/guide.ts#L21) | `function bestSite(g: Game)` | sim |  |
| [`goalHint`](../src/ui/guide.ts#L24) | `function goalHint(g: Game, goal: Path): Hint \| null` | sim | O que fazer agora pelo caminho de vitória escolhido. |
| [`focusGo`](../src/ui/guide.ts#L39) | `function focusGo(g: Game): Go` | sim | Leva direto ao que falta no foco em curso. |
| [`advice`](../src/ui/guide.ts#L49) | `function advice(g: Game): Hint` | sim |  |
| [`firstIncome`](../src/ui/guide.ts#L71) | `function firstIncome(g: Game):` | sim | Primeira renda possível: comércio e, se ninguém aceitar, uma jazida. |
| [`incomes`](../src/ui/guide.ts#L76) | `const incomes = (g: Game)` | sim | Cresce quando o jogador cria uma fonte de renda. |
| [`teachHint`](../src/ui/guide.ts#L78) | `const teachHint = (g: Game): Hint \| null` | sim | A dica do alto da tela durante o tutorial: a primeira renda. |
| [`stepAt`](../src/ui/guide.ts#L84) | `const stepAt = (n: number): Step` | sim |  |
| [`startTeach`](../src/ui/guide.ts#L85) | `function startTeach(g: Game)` | sim |  |
| [`teachMonth`](../src/ui/guide.ts#L87) | `function teachMonth(g: Game)` | sim | Passar o mês cumpre o passo do mês, mesmo para quem se adiantou. |
| [`settle`](../src/ui/guide.ts#L89) | `function settle(g: Game, v: { panel: string \| null; recap: boolean }): number` | sim | O passo certo para o que está na tela. Fechou a ficha no meio? Volta à dica. O que pedir já foi feito? Segue. |

## src/ui/lessons.ts
Dicas de primeira vez: cada assunto é explicado quando aparece, nunca antes. O que já foi visto fica no aparelho.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`panel`](../src/ui/lessons.ts#L8) | `const panel = (k: string)` |  |  |
| [`save`](../src/ui/lessons.ts#L34) | `const save = ()` |  |  |
| [`relearn`](../src/ui/lessons.ts#L35) | `const relearn = ()` | sim |  |
| [`lessonFor`](../src/ui/lessons.ts#L37) | `function lessonFor(g: Game, u: UI): Lesson \| null` | sim | A lição que cabe agora, se o que ela explica está mesmo na tela. No mapa, uma por mês. |
| [`learned`](../src/ui/lessons.ts#L41) | `function learned(l: { id: string }, g: Game, u: UI)` | sim |  |

## src/ui/main.tsx


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`Guard`](../src/ui/main.tsx#L10) | `class Guard extends Component<{ children: ReactNode }, { e: boolean }>` |  |  |
| [`Guard.render`](../src/ui/main.tsx#L12) | `render()` | sim |  |

## src/ui/motion.ts
Movimento da interface num lugar só: saídas, respostas ao toque e proteção contra toque duplo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`calm`](../src/ui/motion.ts#L6) | `const calm = ()` | sim | Sem movimento: pedido do aparelho ou gráficos no nível Leve. |
| [`layer`](../src/ui/motion.ts#L10) | `const layer = ()` |  | Camada das cópias e dos efeitos, fora do React e invisível para leitores de tela. |
| [`gone`](../src/ui/motion.ts#L11) | `const gone = (el: HTMLElement, ms: number)` |  |  |
| [`ghost`](../src/ui/motion.ts#L14) | `function ghost(el: HTMLElement)` |  |  |
| [`leaving`](../src/ui/motion.ts#L26) | `const leaving = (el: HTMLElement \| null)` | sim | Use como `ref`: quando o React tirar o elemento, ele sai com animação em vez de sumir. |
| [`byKeys`](../src/ui/motion.ts#L31) | `const byKeys = ()` | sim | O jogador está usando o teclado? |
| [`shifted`](../src/ui/motion.ts#L33) | `const shifted = ()` | sim | Avisa que a tela trocou: o segundo toque de um toque duplo não pode acertar o que apareceu embaixo. |
| [`startMotion`](../src/ui/motion.ts#L34) | `function startMotion()` | sim |  |
| [`confirmed`](../src/ui/motion.ts#L42) | `function confirmed()` | sim | Ordem aceita: um anel de latão parte do botão tocado. |
| [`denied`](../src/ui/motion.ts#L47) | `const denied = (el: HTMLElement \| null = last)` | sim | Ordem recusada: o botão balança de leve. O motivo vai no aviso. |
| [`floated`](../src/ui/motion.ts#L49) | `function floated(el: HTMLElement, txt: string, good: boolean)` | sim | Quanto mudou, subindo do número e sumindo. |

## src/ui/nations.tsx
Nações e províncias que o jogador pode formar.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`found`](../src/ui/nations.tsx#L10) | `function found(q: Nation)` |  |  |
| [`NationsPanel`](../src/ui/nations.tsx#L14) | `function NationsPanel()` | sim |  |
| [`NationHint`](../src/ui/nations.tsx#L26) | `function NationHint({ id }: { id: CountryId })` | sim | Mostra para que serve tomar este país. |
| [`CanForm`](../src/ui/nations.tsx#L30) | `function CanForm({ id }: { id: CountryId })` | sim |  |

## src/ui/panels.tsx


| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`EconomyPanel`](../src/ui/panels.tsx#L35) | `function EconomyPanel()` | sim |  |
| [`MilitaryPanel`](../src/ui/panels.tsx#L53) | `function MilitaryPanel()` | sim |  |
| [`Meter`](../src/ui/panels.tsx#L65) | `const Meter = ({ n, v, max, sub }: { n: string; v: number; max: number; sub: string })` |  |  |
| [`Shop`](../src/ui/panels.tsx#L66) | `function Shop()` |  |  |
| [`DiplomacyPanel`](../src/ui/panels.tsx#L76) | `function DiplomacyPanel()` | sim |  |
| [`VictoryPanel`](../src/ui/panels.tsx#L99) | `function VictoryPanel()` | sim |  |
| [`EventRow`](../src/ui/panels.tsx#L113) | `const EventRow = ({ e }: { e: { k: EventKind; ids: string[]; txt: string; m: number } })` |  |  |
| [`HistoryPanel`](../src/ui/panels.tsx#L114) | `function HistoryPanel()` | sim |  |
| [`effText`](../src/ui/panels.tsx#L125) | `const effText = (e: Effect, rev: number)` |  |  |
| [`OfferCard`](../src/ui/panels.tsx#L126) | `function OfferCard({ o }: { o: Offer })` |  |  |
| [`ReportPanel`](../src/ui/panels.tsx#L139) | `function ReportPanel()` | sim |  |
| [`LensPanel`](../src/ui/panels.tsx#L152) | `function LensPanel()` | sim |  |
| [`norm`](../src/ui/panels.tsx#L154) | `const norm = (s: string)` |  |  |
| [`CountryList`](../src/ui/panels.tsx#L156) | `function CountryList({ onPick }: { onPick: (id: string) => void })` | sim |  |
| [`MenuPanel`](../src/ui/panels.tsx#L164) | `function MenuPanel()` | sim |  |

## src/ui/prefs.ts
Preferências do aparelho: valem para todas as partidas e nunca entram no salvamento.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`read`](../src/ui/prefs.ts#L13) | `const read = (): Prefs` |  |  |
| [`savePrefs`](../src/ui/prefs.ts#L22) | `const savePrefs = ()` | sim |  |

## src/ui/provinces.tsx
Províncias na ficha do país: a que foi tocada no mapa e a lista completa.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`size`](../src/ui/provinces.tsx#L15) | `const size = (km2: number)` |  |  |
| [`ProvinceNote`](../src/ui/provinces.tsx#L16) | `function ProvinceNote({ id }: { id: CountryId })` | sim |  |
| [`FrontNote`](../src/ui/provinces.tsx#L25) | `function FrontNote({ w }: { w: War })` | sim | Na ficha da guerra: o que já caiu, onde se luta e para onde ir. |
| [`ProvinceList`](../src/ui/provinces.tsx#L36) | `function ProvinceList({ id }: { id: CountryId })` | sim |  |

## src/ui/settings.tsx
Ajustes do aparelho: ritmo, pausas automáticas, som e o que cada dificuldade muda.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`Pick`](../src/ui/settings.tsx#L9) | `const Pick = <T extends string>({ legend, v, opts, set }: { legend: string; v: T; opts: [T, string, string][]; set: (x: T) => void })` |  |  |
| [`ClockPick`](../src/ui/settings.tsx#L10) | `const ClockPick = ()` | sim |  |
| [`DiffPick`](../src/ui/settings.tsx#L11) | `const DiffPick = ()` | sim |  |
| [`GameOptions`](../src/ui/settings.tsx#L13) | `const GameOptions = ()` | sim | Escolhas de antes da partida. |
| [`Check`](../src/ui/settings.tsx#L15) | `const Check = ({ k, t, d }: { k: 'pPanel' \| 'pOffer' \| 'pWar' \| 'keys' \| 'mute' \| 'tips'; t: string; d?: string })` |  |  |
| [`Range`](../src/ui/settings.tsx#L16) | `const Range = ({ k, t }: { k: 'music' \| 'sfx'; t: string })` |  |  |
| [`SettingsPanel`](../src/ui/settings.tsx#L17) | `function SettingsPanel()` | sim |  |

## src/ui/sound.ts
Trilha e efeitos. Só começa depois do primeiro toque (regra dos navegadores) e só baixa o que vai tocar.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`vol`](../src/ui/sound.ts#L12) | `const vol = (v: number)` |  |  |
| [`get`](../src/ui/sound.ts#L13) | `const get = async (n: string)` |  |  |
| [`levels`](../src/ui/sound.ts#L15) | `function levels()` | sim |  |
| [`fetchFx`](../src/ui/sound.ts#L16) | `const fetchFx = ()` |  |  |
| [`play`](../src/ui/sound.ts#L18) | `function play(k: Fx, delay = 0)` | sim | Toca um efeito, um pouco atrasado se pedido. |
| [`stop`](../src/ui/sound.ts#L24) | `const stop = (fade: number)` |  |  |
| [`war`](../src/ui/sound.ts#L25) | `const war = ()` |  |  |
| [`score`](../src/ui/sound.ts#L27) | `function score(next = false)` |  | Escolhe a música do momento: abertura, paz ou guerra. As faixas têm fim, e há um respiro entre elas. |
| [`wake`](../src/ui/sound.ts#L40) | `function wake()` |  | Liga o som no primeiro toque ou tecla. |
| [`look`](../src/ui/sound.ts#L50) | `const look = (): Seen` |  |  |
| [`changed`](../src/ui/sound.ts#L51) | `function changed(a: Seen, b: Seen): Fx \| null` |  |  |
| [`startSound`](../src/ui/sound.ts#L64) | `function startSound()` | sim |  |
| [`soundState`](../src/ui/sound.ts#L71) | `const soundState = ()` | sim | Para os testes. |

## src/ui/spies.tsx
Espionagem na tela: escolher a operação, ver a chance e o risco, e acompanhar os espiões.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`months`](../src/ui/spies.tsx#L11) | `const months = (n: number)` |  |  |
| [`price`](../src/ui/spies.tsx#L12) | `const price = (id: SpyKind)` |  |  |
| [`SpyPick`](../src/ui/spies.tsx#L13) | `function SpyPick({ id }: { id: CountryId })` | sim |  |
| [`Known`](../src/ui/spies.tsx#L22) | `function Known({ id }: { id: CountryId })` |  | O que os espiões já descobriram. |
| [`UltTruth`](../src/ui/spies.tsx#L27) | `function UltTruth({ u }: { u: Ult })` | sim | Dentro do ultimato: a verdade, se já se sabe, ou o atalho para descobri-la. |
| [`SpyDesk`](../src/ui/spies.tsx#L35) | `function SpyDesk()` | sim | Quadro dos espiões, em Diplomacia. |

## src/ui/split.tsx
Divisão das províncias na paz: para cada uma, quem fica. O padrão é tudo para você.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`useSplit`](../src/ui/split.tsx#L14) | `function useSplit(w: War \| undefined): [Split, (s: Split) => void]` | sim | Escolha guardada por guerra enquanto o painel está aberto; some o que deixou de estar ocupado. |
| [`SplitPick`](../src/ui/split.tsx#L19) | `function SplitPick({ w, split, set }: { w: War; split: Split; set: (s: Split) => void })` | sim |  |

## src/ui/store.ts
Estado da interface + partida. React lê por versão; o mapa recebe um modelo pronto.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`Store`](../src/ui/store.ts#L31) | `class Store` |  |  |
| [`Store.sub`](../src/ui/store.ts#L35) | `sub = (f: () => void)` | sim |  |
| [`Store.snap`](../src/ui/store.ts#L36) | `snap = ()` | sim |  |
| [`Store.emit`](../src/ui/store.ts#L37) | `emit(map = false)` | sim |  |
| [`Store.set`](../src/ui/store.ts#L42) | `set(p: Partial<UI>)` | sim |  |
| [`Store.toast`](../src/ui/store.ts#L43) | `toast(txt: string, bad = false)` | sim |  |
| [`Store.flash`](../src/ui/store.ts#L45) | `flash(a: CountryId, b: CountryId, txt: string)` | sim | Faixa grande para os momentos fortes: guerra declarada, país conquistado. |
| [`Store.act`](../src/ui/store.ts#L47) | `act(f: (g: Game) => string \| null \| void, ok?: string)` | sim | Executa uma ordem do jogador. A regra devolve null ou o motivo da recusa. |
| [`Store.medals`](../src/ui/store.ts#L49) | `private medals()` |  | Avisa e guarda conquistas novas. |
| [`Store.teach`](../src/ui/store.ts#L51) | `teach()` | sim | Recomeça o tutorial, a pedido. |
| [`Store.learn`](../src/ui/store.ts#L53) | `learn()` | sim | Na tela inicial: liga o tutorial outra vez, desde a escolha do país. |
| [`Store.teachTo`](../src/ui/store.ts#L54) | `teachTo(n: number)` | sim |  |
| [`Store.endTeach`](../src/ui/store.ts#L55) | `endTeach()` | sim |  |
| [`Store.setGoal`](../src/ui/store.ts#L56) | `setGoal(p: Path)` | sim |  |
| [`Store.marched`](../src/ui/store.ts#L58) | `private marched(was: Map<number, string[]>)` |  | Faixa com as províncias que mudaram de mãos nas guerras do jogador. |
| [`Store.ended`](../src/ui/store.ts#L69) | `private ended(end: Outcome[])` |  | Mostra como a guerra acabou: mapa no país, painel fechado, quadro com o antes e o depois. |
| [`Store.closeAfter`](../src/ui/store.ts#L70) | `closeAfter(panel: Panel = null)` | sim |  |
| [`Store.show`](../src/ui/store.ts#L71) | `show(id: CountryId)` | sim |  |
| [`Store.fate`](../src/ui/store.ts#L73) | `fate()` | sim | Abre a decisão sobre o país vencido, com ele à vista no mapa. |
| [`Store.visit`](../src/ui/store.ts#L75) | `visit(id: CountryId, act: string \| null)` | sim | Leva a um país por sugestão; ao fechar, o mapa volta para casa. |
| [`Store.close`](../src/ui/store.ts#L76) | `close()` | sim |  |
| [`Store.province`](../src/ui/store.ts#L78) | `province(id: string)` | sim | Destaca uma província do país aberto e leva o mapa até ela. |
| [`Store.live`](../src/ui/store.ts#L82) | `get live()` | sim |  |
| [`Store.hold`](../src/ui/store.ts#L84) | `hold(): string \| null` | sim | Por que o relógio espera, ou null se pode andar. Pausa automática acaba sozinha quando o motivo some. |
| [`Store.play`](../src/ui/store.ts#L95) | `play(on = !this.ui.run)` | sim |  |
| [`Store.pref`](../src/ui/store.ts#L96) | `pref(p: Partial<Prefs>)` | sim |  |
| [`Store.keep`](../src/ui/store.ts#L97) | `private keep()` |  |  |
| [`Store.tick`](../src/ui/store.ts#L99) | `tick(now: number)` | sim | Chamado a cada quadro da tela pelo relógio. |
| [`Store.canBack`](../src/ui/store.ts#L107) | `get canBack()` | sim |  |
| [`Store.step`](../src/ui/store.ts#L109) | `private step(panel: Panel, sel: CountryId \| null)` |  | Guarda a tela atual antes de ir a outra. Voltar por um atalho à tela anterior desfaz o passo em vez de empilhar. |
| [`Store.nav`](../src/ui/store.ts#L116) | `nav(panel: Panel)` | sim | Barra principal: troca de assunto, sem volta. O movimento segue a ordem dos botões. |
| [`Store.back`](../src/ui/store.ts#L117) | `back()` | sim |  |
| [`Store.takeTop`](../src/ui/store.ts#L119) | `takeTop()` | sim | Rolagem da tela para a qual se voltou. |
| [`Store.undo`](../src/ui/store.ts#L121) | `undo()` | sim | Um passo para trás, pelo botão do aparelho. Falso quando não há nada a fechar. |
| [`Store.tap`](../src/ui/store.ts#L127) | `tap(id: CountryId \| null, prov: string \| null = null)` | sim | País tocado no mapa: começa um caminho novo. |
| [`Store.home`](../src/ui/store.ts#L129) | `private home()` |  |  |
| [`Store.open`](../src/ui/store.ts#L130) | `open(panel: Panel, sel?: CountryId \| null)` | sim |  |
| [`Store.select`](../src/ui/store.ts#L131) | `select(id: CountryId \| null, act: string \| null = null, prov: string \| null = null)` | sim |  |
| [`Store.start`](../src/ui/store.ts#L132) | `start(id: CountryId)` | sim |  |
| [`Store.adopt`](../src/ui/store.ts#L133) | `private adopt(s: Game['s'])` |  |  |
| [`Store.load`](../src/ui/store.ts#L134) | `load(slot: string)` | sim |  |
| [`Store.importText`](../src/ui/store.ts#L135) | `importText(txt: string)` | sim |  |
| [`Store.quit`](../src/ui/store.ts#L136) | `quit()` | sim |  |
| [`Store.finish`](../src/ui/store.ts#L140) | `finish(until = Infinity)` | sim | Conclui agora o mês em andamento. Toda ação do jogador passa por aqui, para nunca mexer num mês pela metade. |
| [`Store.slice`](../src/ui/store.ts#L145) | `private slice = ()` |  |  |
| [`Store.next`](../src/ui/store.ts#L146) | `next()` | sim |  |
| [`taught`](../src/ui/store.ts#L179) | `const taught = ()` | sim | Já concluiu ou pulou o tutorial neste aparelho? |
| [`focusMap`](../src/ui/store.ts#L181) | `const focusMap = (id: CountryId)` |  | Pede ao mapa que enquadre um país; quem tem o mapa é a tela. |
| [`few`](../src/ui/store.ts#L184) | `const few = (ids: string[])` |  | Avanço do jogador em cada guerra: positivo quando ele ocupa. |
| [`ground`](../src/ui/store.ts#L185) | `const ground = (g: Game)` |  |  |
| [`fronts`](../src/ui/store.ts#L186) | `const fronts = (g: Game)` | sim |  |
| [`monthEvents`](../src/ui/store.ts#L187) | `const monthEvents = (g: Game)` | sim |  |
| [`score`](../src/ui/store.ts#L189) | `function score(g: Game, e: { ids: string[]; w: number })` | sim | Relevância para o jogador: ele próprio > aliados, associados e vizinhos > magnitude. |
| [`useStore`](../src/ui/store.ts#L195) | `const useStore = ()` | sim |  |

## src/ui/ultimatum.tsx
Ultimato na tela: escolher a exigência, acompanhar os lados e decidir no fim do prazo.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`months`](../src/ui/ultimatum.tsx#L16) | `const months = (n: number)` |  |  |
| [`UltPick`](../src/ui/ultimatum.tsx#L21) | `function UltPick({ id }: { id: CountryId })` | sim | Antes da guerra: o que exigir e a chance de o país ceder. |
| [`Lean`](../src/ui/ultimatum.tsx#L38) | `const Lean = ({ t, l }: { t: string; l: CountryId[] })` |  |  |
| [`UltCard`](../src/ui/ultimatum.tsx#L41) | `function UltCard({ u }: { u: Ult })` | sim | Um ultimato que envolve o jogador, com o que ele pode fazer agora. |
| [`worst`](../src/ui/ultimatum.tsx#L59) | `const worst = (f: { n: string; v: number }[])` |  |  |
| [`SideCard`](../src/ui/ultimatum.tsx#L62) | `function SideCard({ o }: { o: Offer })` | sim | Dois países disputam e pedem que o jogador escolha. |
| [`myUlts`](../src/ui/ultimatum.tsx#L67) | `const myUlts = ()` | sim |  |
| [`UltChips`](../src/ui/ultimatum.tsx#L69) | `function UltChips({ go }: { go: (id: CountryId) => void })` | sim | Atalho no alto da tela enquanto dura. |
| [`WorldUlts`](../src/ui/ultimatum.tsx#L74) | `function WorldUlts()` | sim | Disputas entre os outros, em Diplomacia. |

## src/ui/war.tsx
Guerra: a ficha da frente, a decisão sobre o vencido e o resultado final.

| Nome | Assinatura | Público | O que faz |
|---|---|---|---|
| [`signPeace`](../src/ui/war.tsx#L23) | `const signPeace = (id: number, t: Term, sp?: Split)` |  |  |
| [`num`](../src/ui/war.tsx#L25) | `const num = (v: number, d: number)` |  |  |
| [`Shift`](../src/ui/war.tsx#L27) | `function Shift({ a, b }: { a: Stand; b: Stand })` |  | Antes e depois, lado a lado: o mesmo quadro vale para prever e para contar o que houve. |
| [`FateButton`](../src/ui/war.tsx#L33) | `const FateButton = ({ w }: { w: War })` | sim | Atalho para a decisão, onde quer que a guerra apareça. |
| [`FatePanel`](../src/ui/war.tsx#L42) | `function FatePanel()` | sim |  |
| [`Moved`](../src/ui/war.tsx#L71) | `function Moved({ x }: { x: Outcome })` |  | Quem ficou com quais províncias. |
| [`EndCard`](../src/ui/war.tsx#L76) | `function EndCard()` | sim | Resultado da guerra, com o mapa à vista. Fica até o jogador fechar. |
| [`Surrender`](../src/ui/war.tsx#L84) | `function Surrender({ w }: { w: War })` |  |  |
| [`PACE`](../src/ui/war.tsx#L89) | `const PACE = (m: number \| null)` |  |  |
| [`WarCard`](../src/ui/war.tsx#L90) | `function WarCard({ w }: { w: War })` | sim |  |
