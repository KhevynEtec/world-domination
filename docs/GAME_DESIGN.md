# Regras do jogo
Os números vivem em `src/core/balance.ts`; aqui ficam as ideias.

## Conceito
Você governa um país de verdade e tenta levá-lo ao topo do mundo, com as notícias, os números e os vizinhos que ele tem. **Cada decisão mostra antes o que custa e depois o que causou.** O mapa é o jogo; painel é só ferramenta.

- **Gênero:** grande estratégia em mapa, em português, feita para o celular em pé.
- **O que o separa dos outros:** 199 países jogáveis, recusa sempre explicada, guerra sem recrutar gente, sessão que cabe em cinco minutos.
- **Sensação procurada:** um líder diante de um atlas, tomando decisões difíceis com informação boa.
- **Objetivo principal:** uma das três vitórias. **Secundários:** objetivos do país, foco, doutrinas, nações formáveis, domínio, conquistas e um livro que valha a pena ler.

### O ciclo
```mermaid
flowchart LR
  V[Ver o mapa e a sugestão] --> D[Decidir: comércio, obra, força, acordo]
  D --> T[O mês passa]
  T --> R[Resumo: o que entrou e o que aconteceu]
  R --> V
  R -->|decisão com prazo| X[Proposta, ultimato, guerra, votação]
  X --> T
```
| Escala | O que prende |
|---|---|
| Um mês (segundos) | saldo, entrega, resposta de um país |
| Um ano | foco, doutrina, obra, guerra |
| Uma partida (100 a 200 meses) | vitória, objetivos, nação, livro |
| Várias partidas | 33 conquistas, estante, países e caminhos novos |

### Progressão
Meses 0 a 6: aprender e assinar os primeiros acordos. Do 6 ao 24: primeira doutrina, conselho, cobranças dos grupos; o mundo ainda poupa o jogador. Do 24 ao 84: exigências, espiões, ultimatos, disputa por parceiros. A partir do 84: reta final, com coalizões, e do 160 em diante os rivais aceleram.

### Recompensas
Dinheiro, influência e estabilidade por objetivos e foco; território e bandeira por conquista; nome novo por fundar nação; medalhas que ficam no aparelho; o livro no fim. Nenhuma recompensa aleatória, paga ou por entrar todo dia.

## Controles
| Ação | Toque | Mouse | Teclado |
|---|---|---|---|
| Mover o mapa | arrastar | arrastar | setas, com o mapa em foco |
| Aproximar | pinça, dois toques, botões | roda, dois cliques | `+` e `-` |
| Escolher país | tocar | clicar | Enter no centro, ou busca por nome |
| Passar o mês | botão Avançar | idem | Tab e Enter |
| Pausar e acelerar (tempo corrido) | botões | idem | Espaço, 1 a 4 |
| Voltar | seta ou gesto do aparelho | seta, voltar do navegador | idem |

## O que aparece na tela
| Lugar | Conteúdo |
|---|---|
| Alto | país e data, dinheiro, estabilidade, influência, quanto falta para vencer |
| Logo abaixo | guerras, propostas com prazo e a sugestão do momento |
| Direita | camadas do mapa, aproximar, voltar para casa |
| Embaixo | Militar, Economia, Recursos, Diplomacia e Avançar |
| Acima dos botões | resumo do mês |
| Painel | ficha do país ou do assunto, em três alturas |
| Menu | vitória, domínio, nações, foco nacional, governo e povo, doutrinas, conquistas, livro, histórico, primeiros passos, ajustes, partidas salvas |

## Retorno ao jogador
Toda ordem tem três respostas: o botão reage, um aviso curto diz o que houve e o mapa ou o número muda. Recusa mostra o motivo antes do toque. Guerra, conquista e capital tomada ganham faixa grande. Movimento em [ANIMACOES.md](ANIMACOES.md); som em [AUDIO.md](AUDIO.md).

## Partida
Mundo de janeiro de 2026, 199 países jogáveis, um mês por turno ou em tempo corrido. Ninguém começa em guerra: conflitos reais viram relações muito baixas. Há carência de 18 meses antes de um vizinho atacar o jogador.

## Vitória (basta uma)
- **Militar:** controlar uma fatia do poder econômico mundial por 6 meses. Vassalos contam 75%.
- **Econômica:** sua economia somada à dos dependentes atinge a meta, com 7 a 14 países dependentes conforme o seu tamanho, por 24 meses, a partir do 7º ano. Dependência vem de comércio e investimento.
- **Diplomática:** chegar a 80 de apoio mundial. O apoio cresce com votos de associados e aliados.

As metas militar e econômica crescem com o tamanho inicial do país (`ecoGoal`, `depGoal`, `milGoal`), para que Vaticano e Estados Unidos tenham desafio próprio. Território anexado conta inteiro na meta militar mesmo antes de integrado. Rivais avançam mais devagar, e o jogador vê a corrida.

## Ritmo
**Por turnos:** o mundo anda quando o jogador passa o mês. **Tempo corrido:** um mês dura 8 segundos em 1× (2×, 4×, 8×). O tempo espera sozinho em fim de guerra, rendição, relatório e decisão com prazo, e volta quando a tela fecha. O jogador escolhe se guerra, painel aberto ou qualquer proposta também param. A regra do mês é a mesma nos dois ritmos.

## Dificuldade
`DIFF` em `balance.ts`: muda só os impostos e as metas do jogador, o limite de coalizão, a frequência das disputas e a pressa dos rivais. O que cada nível faz aparece na escolha; nada é escondido. Fica fixa na partida.

## Acontecimentos
`src/ai/dilemmas.ts` (catálogo) e `src/politics/world.ts` (quando surgem).
- **Decisões:** 32, com 2 a 4 saídas e efeito exato à vista. As que combinam com o momento (guerra, dívida, instabilidade, liderança) vêm primeiro. Algumas trazem consequência meses depois, e a tela avisa.
- **Governo:** a cada 4 anos o jogador escolhe um rumo: receita +5%, estabilidade +5, manutenção das forças −20% ou +1 de influência por mês.
- **Crise mundial:** recessão, choque do petróleo, seca ou onda de inovação, com anos de intervalo. A recessão pesa mais sobre quem está perto de dominar.
- **Golpe:** com estabilidade abaixo de 30, um país da máquina pode trocar de governo e de perfil; o jogador, abaixo de 15.
Todos são valores de jogo e nenhum retrata um país ou governo real.

## Objetivos de cada país
`src/politics/missions.ts`: cinco por país, tirados dos dados dele (próxima economia a passar, região, maior jazida, vizinho hostil) e um escrito à mão para 25 países. Sem prazo; cada um rende dinheiro, influência e estabilidade uma vez. O que já nasce cumprido não rende.

## Som
Música de abertura e paz alterna duas faixas; guerra do jogador troca para a terceira. No máximo um efeito por mudança, o mais importante. Começa no primeiro toque e para com a aba escondida.

## Economia
Impostos, comércio, retorno de investimentos e tributos pagam administração, forças, investimento público, gasto social, diplomacia, ocupação e juros. Quatro recursos: energia, alimentos, minerais, tecnologia. Déficit prejudica indústria, estabilidade ou preço de equipamentos, e se cobre com acordos comerciais. Dívida longa leva à austeridade.

## Militar
Não há recrutamento. Compram-se blindados, aviação, baterias e marinha, com prazo de entrega. Além da capacidade industrial, o que falta é importado com acréscimo. A guerra tem um avanço de -100 a 100, força alocada, postura, cansaço e aliados chamados. Termina por acordo (paz branca, indenização, vassalagem, anexação) ou rendição. O inimigo se rende com 100% de ocupação, ou com 60% se sua exaustão passar de 75; então o vencedor escolhe o destino do país vendo saldo, estabilidade e ameaça de antes e depois. Adiar mantém a guerra. Conquistar gera ameaça; ameaça alta forma coalizões.

## Primeiros passos
Começa na tela inicial, na primeira vez que o jogo abre: escolher um país e governar, sem prender. Dali segue para a partida. "Jogar com tutorial", no início, liga tudo de novo.

Nove passos na própria partida: seu país, os quatro números, a sugestão, o primeiro acordo (ou jazida, se ninguém aceita comércio), passar o mês, o resumo, fechar o relatório, os quatro painéis e o caminho de vitória. A tela escurece e só o que se pede responde. Passo de ação só avança com a ação; "Voltar" revê, "Pular tutorial" encerra. Se o jogador fecha a tela no meio, o passo volta junto. O motivo fica atrás de "Por quê?". Quem conclui ou pula não vê de novo; volta pelo menu.

Depois, cada assunto se explica na primeira vez que aparece (painéis, guerra, proposta, votação, foco, estabilidade baixa). Essas dicas não prendem: tocar em qualquer lugar fecha a dica e o toque vale. No mapa, uma por mês. Desligar e rever ficam em Ajustes.

 O caminho (`goal`) não muda regra nenhuma: orienta a sugestão no alto da tela e se troca em Vitória.

## Coalizões
`src/ai/coalition.ts` guarda as condições do ataque, usadas tanto pela IA quanto pela tela.

- **Limite:** 55 de ameaça, ou 35 para quem está a 90% da vitória. A ameaça cai 0,9 por mês.
- **Aviso:** ao passar do limite, o mundo discute por 3 meses antes de poder atacar. O jogador recebe a notícia e o botão no mapa.
- **Quem ataca:** potências com relação até −30, força e estabilidade. Acima do limite, a exigência de inimizade cai (até −10) e a coalizão cresce, de 3 até 7 países.
- **Fôlego:** 24 meses depois do fim de uma guerra em que o país foi atacado. Guerras que ele mesmo começou não protegem: antes, atacar sem parar dava imunidade.
- **Na tela:** no mapa, em Forças, ao declarar guerra sem motivo, ao integrar um associado e no destino do vencido, já calculado para cada escolha.

Medido com robôs (0.4.6, uma partida por linha): conquistador cuidadoso com o Brasil igual à 0.4.5 (vence nos meses 125 e 173, perde nos meses 205 e 220); Estados Unidos anexando sem freio passavam 130 meses acima do limite sem reação e agora sofrem coalizão no mês 145 e viram vassalos. Com ameaça forçada em 65, 8 coalizões contra o jogador, todas avisadas antes, 7 com o atacante certo.

## Ultimato
`src/military/ultimatum.ts`; números em `B.ULT_*`, todos valores de jogo.
- **Exigir:** província da divisa ou do litoral ao alcance (até 20% da economia do alvo, nunca a capital), indenização, vassalagem (alvo de até 30% da sua economia) ou libertação de conquistados. Custa 6 de influência, uma vez a cada 14 meses.
- **Lados:** a resposta sai em 3 meses. Até 3 países apoiam cada lado, por relação, aliança, influência e medo; pedir apoio gasta influência. Quem apoia luta se houver guerra. Vizinhos e aliados do jogador pedem que ele escolha.
- **Resposta:** o alvo pesa força, perda, jeito do governo e cansaço. A tela mostra os fatores, mas até 14 pontos são segredo: é o espaço do blefe.
- **Fim:** ceder cumpre a exigência e abre trégua. Recusado, quem exigiu luta (conta como motivo) ou recua (estabilidade −6, confiança −8).
- **Máquina:** quase todo ataque a um vizinho, jogador incluído, começa por ultimato. Coalizões e revides seguem diretos.

## Doutrinas nacionais
`src/politics/doctrines.ts`; números em `B.DOCT_*`, todos valores de jogo. Oito doutrinas em quatro pares opostos: terrestre ou naval, expansionista ou fortaleza, industrial ou mercante, Voz do mundo ou Serviço secreto.
- **Escolha:** uma no mês 6, outra no 36 e a última no 84, por 10 de influência cada. É para sempre e fecha a oposta. Naval pede litoral.
- **Toda doutrina tem vantagem e preço**, escritos lado a lado antes de escolher e somados nas contas que a tela já mostra (estabilidade, extrato, força).
- **Máquina:** escolhe pelo perfil do governo, com as mesmas regras. Aparece em Sobre o país.

## Espionagem
`src/politics/spies.ts`; números em `SPY` e `B.SPY_*`. Um espião por vez, dois com Serviço secreto. Não vale contra aliados, contra quem segue você nem contra quem luta ao seu lado. Se o país vira uma dessas coisas no meio da missão, o espião volta sem resultado e as provas perdem o valor (`reconcile` em `core/game.ts`); a tela da aliança avisa antes.
- **Descobrir intenções** (1 mês): por 12 meses mostra a verdade de um ultimato (`grit` ou blefe) e se o país tem motivo e força contra você.
- **Sabotar obras** (2 meses): obras e entregas atrasam 5 meses, metade das peças em estoque some, estabilidade −3.
- **Achar um motivo** (2 meses): por 18 meses, guerra sem perder estabilidade nem confiança; a ameaça sobe 5.
- **Apoiar um golpe** (3 meses): só com estabilidade abaixo de 55; tira 14 e, abaixo de 35, o governo cai e o novo é amigo.
- **Chance** de 10% a 90%, com as parcelas na tela: influência, estabilidade e tamanho do alvo, fronteira, doutrinas. **Pego:** 60% das falhas e 12% dos acertos. Relação −30, confiança −8, 12 meses de alerta e motivo de guerra para o alvo.
- **Máquina:** as 30 maiores economias, poucas vezes, contra quem já não gostam. Contra o jogador só a partir do mês 24; golpe contra ele vira protesto (estabilidade −8), nunca derruba o governo na hora.

- **Armar rebeldes** (2 meses): só onde já há rebelião; soma 30 à força dela.

## Grupos internos
`src/politics/groups.ts` (humor e efeitos) e `demands.ts` (parcelas, cobranças, crises); números em `B.GRP_*`, todos valores de jogo. Só o jogador tem grupos.
- **Militares, empresários e povo**, com humor de 0 a 100 que caminha até 3 pontos por mês para um alvo com parcelas à vista.
- **Acima de 70 / abaixo de 30:** militares, força +5% / −8%; empresários, impostos +4% / −6%; povo, estabilidade +4 / −6.
- **Abaixo de 20:** risco mensal de crise (motim, fuga de capitais ou greve geral), no máximo uma por ano.
- **Cobranças** (`ASKS`): a primeira no mês 9, depois a cada 10 a 15 meses, sempre algo que ainda falta. Prometer dá +5; cumprir, +22 e 3 de influência; quebrar, −28 e estabilidade −3; recusar ou calar, −12.
- **Agrado:** +14 por influência e dinheiro, uma vez por ano para cada grupo.

## Rebeliões
`src/politics/rebels.ts`; números em `B.REB_*`. Substituem as revoltas instantâneas e valem para qualquer país que ocupe terra com integração abaixo de 60%.
- **Força de 0 a 100**, com crescimento explicado: instabilidade e cansaço aumentam; tropas e integração reduzem. Em 100, o lugar se liberta; em 0, acaba.
- **Respostas**, com 3 meses entre elas: negociar (−35, custa influência e dinheiro), reprimir (−50, custa estabilidade, ameaça e o humor do povo) ou dar autonomia (o país vira associado; a província volta à origem).
- **Em casa:** só para o jogador, depois de uma greve geral com estabilidade abaixo de 45. Se vencer, o governo cai, mas a partida continua.

## Conquistas e desafios
`src/core/feats.ts` (condições) e `src/ui/feats.tsx` (guardadas no aparelho, valem para todas as partidas). São 33: primeiras marcas, proezas e desafios, alguns de um país só, mostrados na ficha dele antes de começar. "Sem declarar guerra" só vale em partidas criadas da 1.3.0 em diante, porque depende da contagem `did`.

## Foco nacional
Um objetivo por vez, só do jogador (`src/politics/focus.ts`): oito metas, de 12 a 36 meses, contadas desde a escolha. Cumprir paga uma vez (receita, influência ou estabilidade); falhar ou abandonar não custa. Há 3 meses entre focos e 24 para repetir o mesmo. Medido com robôs: Estados Unidos pela economia vencem em média no mês 86 com focos e 85 sem (3 sementes); o foco orienta, não acelera a vitória.

## Nações formáveis
Lista em `src/core/nations.ts`, regras em `src/politics/nations.ts`. **Província:** um território próprio muda de nome (Cisplatina, com o Uruguai) e sobe para 50% de integração. **Nação:** controlar o mínimo da lista, contando vassalos e associados; o país muda de nome, ganha estabilidade, integra melhor e passa a ter justificativa contra quem tem o que falta. Custa tesouro, influência e ameaça. A IA também funda. Inspiração histórica ou hipotética, sem posição política. Cada uma tem bandeira própria no mapa e nas telas; a do Império Otomano é quase igual à turca atual e a da Tchecoslováquia é a tcheca.

## Pressão sobre quem fica parado
A partir do mês 24 (`src/ai/pressure.ts`): potências próximas exigem dinheiro de quem acumula e tem defesa fraca (pagar, recusar; calar é recusar; a guerra só pode vir ao menos dois meses depois), e parceiros comerciais sem influência, aliança ou investimento aceitam ofertas de rivais. Vassalos e quem acabou de sair de guerra são poupados. Rivais aceleram rumo à vitória a partir do mês 160, com avisos em 50% e 80%.
A porcentagem militar mostrada conta só o crescimento desde o primeiro dia; a regra de vitória usa a parcela total.

## Recursos naturais
Dez jazidas: petróleo, gás, carvão, ferro, cobre, lítio, terras raras, ouro, terras férteis e madeira. Riqueza de 1 a 3 por território (`src/core/deposits.ts`), valor de jogo inspirado em quem são os grandes produtores.
- **Exploração:** nível 0 a 3. Cada nível custa, demora e rende por mês. O país tem de 1 a 3 equipes, conforme a economia.
- **Abastecimento:** cada 2 níveis abertos de energia, alimentos ou minerais somam +1 ao índice correspondente.
- **Poluição:** petróleo, carvão, terras raras e madeira no nível máximo aberto pelo jogador tiram 2 de estabilidade cada, até 6.
- **Procurar jazidas:** 6 meses, chance pelo tamanho do território, até 3 descobertas. Territórios abaixo de 2.000 km² não podem procurar.
- **Preço mundial:** oscila de 0,5 a 2,2 e sobe quando grandes produtores entram em guerra.
- Nos 28 países divididos, cada jazida fica em províncias (`src/core/hosts.ts`). Província cedida leva a sua parte e as minas abertas; o total do mundo não muda.
- A jazida pertence ao território: quem conquista leva, e só pode abrir obras com 50% de integração.

## Disputa por parceiros
Quem chega a 30% da vitória econômica vê rivais oferecerem mais aos seus parceiros (`bidStep` em `src/ai/pressure.ts`). O jogador paga para cobrir ou perde um nível de investimento. Influência de 40, aliança ou associação protegem.

## Freios contra acúmulo
Esperar anos, juntar dinheiro e comprar o mundo não pode ser estratégia. Por isso:
- **Reservas:** caixa acima de 12 meses de receita perde 4% do excedente por mês.
- **Investimento externo:** tem teto ligado à economia própria e à dos associados.
- **Obras no exterior:** 6 meses entre níveis de investimento no mesmo país.
- **Integração sem guerra:** alvo de até 5% do seu PIB, 36 meses de vínculo, 18 meses entre uma e outra, ameaça proporcional ao tamanho. Não conta para a vitória militar.
- **Coalizão:** quem chega a 55 de ameaça, ou está perto de vencer e também assusta, pode sofrer ataque conjunto de potências, com 24 meses de fôlego. Líder pacífico sofre desgaste e sanções.
- **Reserva:** em solo próprio, metade da força não alocada também defende.
- **Romper e refazer:** romper um pacto dá 6 meses de trégua; uma aliança, 12. O mesmo tratado só volta depois de 12 meses. O que você rompeu e refez não conta em focos nem promessas, e trair ou espionar não dá motivo de guerra a quem fez.
- **Sem jogo duplo:** não se sanciona quem segue você nem quem luta ao seu lado; ultimato ou votação aberta de um contra o outro impede pacto e aliança; quem atacou não pede ao conselho a paz da própria guerra, e o conselho não salva quem ataca e já perde.
- **Pactos e omissão:** até 4 pactos de não agressão. Dilema sem resposta custa estabilidade e influência.
- **Vassalo:** não vence pela economia; após 24 meses pode negociar a independência.
- **Arsenal:** tem teto ligado à base inicial do país, ao seu crescimento e a territórios integrados. O que passar do teto quase não soma força.
- **Dívida:** derruba a estabilidade de 4 a 20 pontos. Acima de 3 meses de receita, proíbe declarar guerra e faz a tropa debandar; aos 9, leva à insolvência.
- **Ocupação:** país pequeno demora até 5 vezes mais para integrar um grande e sofre mais instabilidade.
- **Tempo:** a partir do 15º ano, os rivais aceleram rumo à vitória.

`npx vite-node tools/farm.ts VAT 480` joga essa exploração e mostra se ela voltou a funcionar.

## Diplomacia
Relação de -100 a 100 com fatores visíveis. Tratados: comércio, não agressão, aliança. Com 50 de influência e boa relação, um país vira país associado, que depois pode ser integrado sem guerra. Sanções, ajuda e quebra de tratado têm custo. Toda proposta mostra antes se seria aceita e por quê.

## Estabilidade
Depende de gasto social, crescimento, guerras, ocupação e escassez. Baixa, reduz receita e abre caminho a rebeliões. Dilemas internos aparecem de tempos em tempos.

## IA
Cinco perfis: expansionista, equilibrado, econômico, diplomático, defensivo. Eles avaliam força relativa, relação, motivo e risco; o sorteio só desempata ou atrasa.

## Guerra por província
Vale para invasões aos 28 países divididos (`src/military/occupation.ts`). O avanço da guerra, de 0 a 100, continua decidindo tudo (paz, rendição, perda de receita); as províncias dizem onde ele está. Cada uma pesa a raiz da sua área. A primeira cai na fronteira ou, por mar, no litoral; as outras, encostadas nas ocupadas, das mais próximas de quem invade para as mais distantes. O líder pode mirar uma província, e a frente anda na direção dela. Recuo devolve primeiro a última tomada, com folga de 30% do peso dela. A queda da capital tira 8 de estabilidade e soma 10 de cansaço, uma vez por guerra. Tomar província vira faixa no mapa, sem abrir o relatório.

## Cerco
Regras em `siegeStep` (`src/military/occupation.ts`); números em `B.SIEGE_*` e `B.RING_EXH`, todos valores de jogo.
- **Bolsão:** grupo de províncias sem caminho por terra até a capital, de até 35% do país. Cai em 2 meses, com até 12% das tropas do defensor. Se tem litoral, só fica cercado quando a marinha do invasor domina (1,5 vez a do defensor). Reabrir o caminho desfaz o cerco.
- **Capital cercada:** todas as vizinhas dela ocupadas ou, em país sem divisão, 75% de avanço. O cansaço do país sobe mais 2 por mês.
- **Ordem "Cercar":** 8% menos força no ataque e um quarto a menos de perdas; o avanço procura a província que isola mais território e depois fecha o anel da capital.

## Comando de tropas da IA
`command` (`src/ai/ai.ts`) usa só o que o jogador também vê. Reparte a tropa entre as frentes pela força do inimigo e pela invasão sofrida; guarda reserva se há vizinho hostil forte; ataca, segura ou cerca conforme o último combate e o cansaço; mira a capital quando é bem mais forte e, senão, regiões ricas ao alcance. Em guerra, compra contra o arsenal do inimigo. Em 54 guerras equilibradas simuladas, o atacante com este comando avançou cerca de 20 pontos, contra 12 com o anterior; na defesa, a diferença ficou dentro do erro da medição.

## Escala de domínio
`src/core/dominion.ts`: Local, Fronteira, Regional, Continental, Mundial. Conta o próprio país, os anexados e os que lhe obedecem. Mede alcance e não dá vitória. `s.moves` guarda só as trocas de dono e de patrono, e refaz o mapa de qualquer mês; numa partida salva antes da 0.8, tudo o que já tinha mudado aparece no primeiro mês jogado depois.

## Paz com divisão de províncias
Com 20% de avanço ou rendição, o líder pode ficar com as províncias ocupadas (`src/military/cession.ts`): cada uma vai para ele, para um aliado que lutou ou volta ao país derrotado. A da capital sempre volta. "Dividir" dá metade da economia ao líder e o resto aos aliados. Quem recebe ganha ameaça conforme a economia tomada; aliado contemplado melhora a relação em 25, o esquecido piora em 12.
A economia da província é uma **estimativa**: 90% pela população das cidades (Natural Earth), 10% pela área. Ela sai da economia do país de origem, então o total do mundo não aumenta; a guerra destrói 15%. Começa com 0% de integração. Jazidas, indústria militar e nível de recursos ficam com o país de origem. Uma revolta devolve a província; retomar a sua, em guerra com 20% de avanço, a reintegra na hora e serve de motivo de guerra. A IA pede até 35% da economia do vencido.
Província só tem registro próprio (`s.t['BR-PR']`) enquanto o dono dela difere do dono do país de origem.

## Aliados na guerra
Aliado de defesa com 80 ou mais de influência sua luta nas guerras que você declara (`canCall`, `declareWith` e `callAlly` em `src/military/war.ts`). Dá para escolher ao declarar ou chamar depois, no ataque e na defesa. Cada chamado gasta 10 de influência; o aliado entra com 35% da força, perde equipamento e cansa. Não vai quem tem aliança, pacto, trégua ou laço com o inimigo, já luta em 2 guerras, tem cansaço acima de 60 ou não alcança o alvo (vizinho seu por terra passa pelo seu território). Regra só do jogador: a IA ataca em grupo apenas em coalizões.

## Dicas no alto da tela
`advice()` em `src/ui/guide.ts`, nesta ordem: contas no vermelho, estabilidade baixa, comércio disponível, escolher um caminho, dinheiro parado (mais de 5 meses de receita), influência cheia, próximo passo do caminho, jazida. No caminho econômico, vem primeiro quem está mais perto de 25% de dependência e, no empate, a maior economia; se faltar até 3 meses de saldo, a dica manda juntar. Proposta recusada só volta depois de 24 meses; ignorada, 12.

## Palavras e letras
O jogador lê sempre a mesma palavra para a mesma coisa. Nomes internos do código não mudam.

| Na tela | No código | Evitar |
|---|---|---|
| Cansaço | `exh` | exaustão |
| Preparo das tropas | `budget.mil` | prontidão |
| Contas em crise | `insolv` | insolvência, austeridade |
| Ultimato | `Ult`, `ults` | crise (já é a crise mundial) |
| Rebelião | `rebels` | insurgência, insurreição |
| Humor, Cobrança, Promessa | `mood`, `ASKS`, `vow` | lealdade, demanda, facção |
| Doutrina | `doct` | ideia nacional, árvore |
| Descobrir intenções | `intel` | inteligência, reconhecimento |
| Conquista | `feats` | troféu (e território tomado é "ganho" ou "anexação") |
| Indenização | `reparation` | reparações |
| Apoio mundial | `mandate` | mandato |
| País associado | `assoc` | Estado associado, esfera, órbita |
| Motivo (de guerra) | `why` | justificativa |
| Procurar jazidas | `prospect` | prospecção |

Letras: só `--f1` a `--f6` em `style.css` (detalhe, apoio, texto, destaque, título, abertura). O teste de navegador recusa tamanho avulso.

## Generais
O jogador começa com um general e pode ter três; nomear custa 6 de influência, entre três nomes que mudam todo ano. Cada um comanda uma guerra, e frente sem general é coberta sozinha. Cada característica tem vantagem e preço: Audaz, Muralha, Paciente, Do mar, Metódico e Querido pela tropa. A fama vem de meses de combate (1) e de vitórias (8); as estrelas saem com 8, 24 e 48, e cada uma dá +3% de força. Recuando, há 5% ao mês de sair ferido por 3 a 6 meses, ou morrer (um em quatro).
Com duas estrelas ou mais, e estabilidade abaixo de 45 ou militares irritados, o general pode tentar tomar o poder. O jogo avisa pelo menos três meses antes. O levante custa 8 de estabilidade, um mês de receita e 7% dos blindados, mas não encerra a partida. Saídas: subir a estabilidade, acalmar os militares ou aposentar com honras (4 de influência). Demitir é de graça e irrita os quartéis conforme a fama.
Os outros países têm um general cada, com as mesmas características e de uma a três estrelas, visível na ficha do país e no cartão da guerra. Só o líder de cada lado leva general, fora o jogador. Nomes e rostos são inventados; os números são valores de jogo.

## Conselho mundial
Uma pauta por vez, a partir do 9º mês: três meses de campanha, votação, quatro de descanso. O peso do voto é o do apoio mundial (1 a 10, pelo tamanho da economia). Vence quem tem mais votos; empate rejeita; ninguém tem veto. A posição de cada país é uma soma aberta na tela (relação, ameaça, alianças, comércio, perfil, renda), sem sorteio: acima de 5 vota sim, abaixo de −5 vota não, no meio fica de fora.
- **Pautas:** sanções (14 meses, 35% do peso máximo), paz (a guerra acaba sem ganhos), independência (devolver país dominado), limite de armas (+20% no custo, 24 meses), fundo para países pobres (+0,5 ponto de crescimento, −0,2 para os ricos, 24 meses) e liderança (+6 de apoio mundial; +3 para a IA; rejeitada, −2).
- **Jogador:** propõe por 8 de influência, uma vez por ano, com previsão antes de pagar. Pede votos por 2 a 6 de influência, e só de quem mudaria de posição. Quem propôs e quem é alvo também pedem. O voto mexe na relação com os envolvidos; vassalos seguem o líder, associados tendem a seguir.
- **Ordens:** paz e independência viram ordem. Obedecer dá confiança +6 e ameaça −8; desafiar traz as sanções, confiança −10 e ameaça +6. O jogador tem dois meses, e calar é desafiar, para nunca perder território por distração. Na IA, potências que estão ganhando desafiam.
- **Medido com robô** (130 meses, 6 sementes, pela força): Brasil 5 de 6 e Turquia 1 de 6, contra 3 e 5 sem o conselho. O robô desafia toda ordem e luta sem pedir votos. A vitória diplomática sai na mesma época. A instituição e as regras são invenção do jogo.

## Livro da partida
A partir do 6º mês, o jogo conta a história do jogador em capítulos de 14 a 36 meses, de preferência sem cortar uma guerra ao meio. Cada capítulo tem título pelo fato mais marcante, texto, mapa (seu, novo no capítulo, quem segue você) e três números. No fim: até quatro viradas e um epílogo com a colocação, o maior rival e o companheiro mais antigo. Abre pela tela final e pelo menu, e pode ser copiado em texto. O livro vai para a Estante quando a partida acaba, ou ao sair dela depois de 2 anos; a Estante guarda os 12 mais recentes. O livro só conta o que foi registrado: não inventa causa nem personagem.

## Mapa e aparência
O mapa abre em Político: cada país com sua cor, o jogador em dourado e o inimigo listrado. Território que muda de dono é coberto pela cor nova a partir da divisa. O nome se estica sobre tudo o que o país tem. O visual imita um atlas do começo do século XX.
