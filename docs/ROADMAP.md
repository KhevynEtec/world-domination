# Estado e próximos passos
## Pronto (0.1)
Seleção de país, mapa com 5 modos, economia, compras, guerras com frentes e paz, diplomacia, influência, sanções, política interna, IA para todos, três vitórias, histórico, salvamento, exportação por texto, celular em pé e deitado, computador, teclado.

## Pronto (0.3)
Recursos naturais (exploração, prospecção, preços, camada no mapa), painel em três alturas, resumo do mês, sugestão do próximo passo, loja em cartões, correções da revisão independente: integração pacífica limitada, coalizões contra agressores, reserva defensiva, pactos limitados, omissão com custo, independência negociada.

## Em andamento (0.4, para iniciantes)
- Feito: fim claro da guerra. A rendição abre a decisão, com o efeito exato de cada destino; o resultado fica no mapa até fechar; derrota e vassalagem têm aviso fixo; rendição pede confirmação.
- Feito: porcentagem de vitória honesta, exigências, disputa por parceiros, rivais que vencem, nações e províncias formáveis (32) com bandeiras; ensino em três passos com "Por quê?" e caminho de vitória que guia as sugestões.
- Feito: foco nacional (8 objetivos com prazo e recompensa).
- Feito: aviso de coalizão (no mapa, em Forças, antes da guerra e antes da anexação).
- Feito: vocabulário simples e único, seis tamanhos de letra.
- Feito: coalizões atacam quem conquista sem parar; confirmação antes de apagar ou substituir partida salva.
- Feito: partida simulada de novato (15 meses seguindo só as dicas). Propostas recusadas não insistem, dicas sem ordem alfabética, aviso de dinheiro e influência parados, mapa volta para casa ao fechar.
- Feito (0.4.8): aliados de defesa lutam nas suas guerras, com bandeira na frente e rota no mapa.
- Províncias, em etapas: (1) feito na 0.5.0: divisas, nomes, capital e área de 9 países grandes, no mapa e na ficha, sem mudar regras; (2) feito na 0.6.0: a guerra conquista província por província, com alvo e queda da capital; (3) feito na 0.7.0: na paz, províncias divididas entre você, aliados e o país derrotado.
- Feito (0.8.0): cerco, comando de tropas da IA, onda do avanço, trincheiras de perto e escala de domínio com reprise.
- Feito (1.6.0): generais com nome, retrato, característica, fama e ambição, para o jogador e os rivais.
- Feito (1.9.0): mapa contínuo, sem borda, na horizontal e na vertical; rotas de guerra pelo lado mais curto do mundo.
- Feito (1.8.1): o tutorial começa na tela inicial, na escolha do país.
- Feito (1.8.0): sistema de movimento, volta entre telas (também pelo botão do aparelho), Spotlight, tutorial guiado de nove passos e dicas de primeira vez.
- Feito (1.7.1): brechas fechadas (espião em aliado, romper e refazer, foco cumprido na hora, fuga pelo conselho) e robô que as procura.
- Feito (1.7.0): conselho mundial com seis pautas, campanha por votos, mapa de votos, ordens e sanções.
- Feito (1.5.0): livro da partida, com capítulos, mapas, viradas e epílogo, e estante no aparelho; não se ataca mais quem luta ao seu lado em outra guerra.
- Feito (1.4.0): grupos internos com cobranças e promessas; rebeliões que crescem no mapa, no lugar das revoltas instantâneas; espiões armam rebeldes.
- Feito (1.3.0): doutrinas nacionais, espionagem (com a verdade por trás do blefe) e 26 conquistas guardadas no aparelho.
- Feito (1.2.0): otimização para aparelhos fracos; plano, metas e medições em `PERFORMANCE.md`.
- Feito (1.1.0): ultimato antes da guerra, com apoios, blefe, recuo e tomada de partido, para o jogador e a máquina.
- Feito (1.0.0): tempo corrido com pausa e velocidades, três dificuldades, metas possíveis para países minúsculos, disputa por parceiros, trilha e efeitos, decisões com consequência, crises mundiais, governo, golpes, cinco objetivos por país, 28 países em províncias e jazidas por província.
- Feito (0.9.1): câmera em órbita da Terra na tela inicial, com nomes dos países, também no celular.
- Feito (0.9.0): globo na tela inicial, visual de atlas antigo, conquista que pinta o mapa e nomes esticados sobre o território.
- Falta: teste com pessoas, em celular de verdade. Detalhe conhecido: emenda visível por menos de 1/3 de segundo em deslizes longos do mapa.

## Equilíbrio medido (robôs, `npm run balance`)
| Caminho | Resultado |
|---|---|
| Econômico (1.0) | Vaticano e Nauru no mês 107; Brasil perto do 107; Bolívia no 105 a 120; Luxemburgo no 114 a 149; Uruguai em nenhuma até o mês 200 |
| Parado (só avança o mês) | Perde para um rival entre os meses 204 e 263 (Brasil e Ucrânia, 0.4) |
| Diplomático (1.0) | Brasil e Luxemburgo no mês 120 |
| Militar (1.0) | Estados Unidos no mês 95; Nigéria e Turquia no 138; Brasil no 107 a 125 ou em nenhuma, conforme a partida; Paraguai, Egito, Peru, Vietnã e Argentina em nenhuma até o mês 200 |
| Com grupos e rebeliões (1.4, 1 ou 2 sementes, 130 meses) | Militar: Brasil no mês 93 e Turquia no 99, cada um em 1 de 2; Nigéria em nenhuma. Econômica: Brasil e EUA no 107; Luxemburgo sem fim até o 130. Diplomática: Brasil no 112. O mundo tem de 1 a 6 rebeliões; quem conquista, cerca de 1 |
| Com doutrinas e espiões (1.3, 2 sementes, 150 meses) | Militar: Brasil vence nos meses 91 e 99; Turquia no 106 em 1 de 2; Nigéria em nenhuma. Ultimato: Brasil no 112 em 1 de 2. Em 180 meses a máquina age contra o jogador de 0 a 6 vezes |
| Ultimato e guerra (1.1) | Brasil vence nos meses 78, 92 e 129 (3 de 3 sementes); só com guerra direta, 1 de 3. Nigéria e Turquia sem vitória até o mês 170 |

Poucas sementes por caso, e robôs não jogam como pessoas. País pequeno depende da diplomacia; a vitória militar ou econômica com ele ainda não foi demonstrada.

## Limites conhecidos
- País minúsculo vence pelo comércio; por guerra ou diplomacia, não nos testes. País médio só às vezes vence por guerra.
- Som conferido por medida (volume e troca de faixa), não por ouvido humano.
- Alguns países muito pequenos da mesma região têm objetivos iguais.

## A seguir: dez fases
Da 1.9.0 até a 2.0. O porquê de cada item está no [relatório completo](RELATORIO_COMPLETO_DESENVOLVIMENTO.md).

**Tamanho:** P, cabe numa sessão de trabalho. M, algumas sessões. G, muitas, com risco. Não é prazo. **Ordem:** a numeração já é a ordem dentro da fase, salvo quando a dependência diz outra coisa. **F-xx** são as falhas do relatório.

```mermaid
flowchart LR
  F1[1 Partida a salvo] --> F2[2 Rede de proteção]
  F2 --> F3[3 Pessoas e aparelhos]
  F2 --> F4[4 Arquitetura]
  F3 --> F5[5 Desempenho]
  F3 --> F6[6 Primeira impressão]
  F4 --> F5
  F4 --> F7[7 Regras e equilíbrio]
  F3 --> F7
  F4 --> F8[8 Arte, movimento e som]
  F6 --> F8
  F7 --> F9[9 Expansões]
  F5 & F6 & F7 & F8 --> F10[10 Polimento e 2.0]
```
A fase 9 é opcional e não segura a 10.

### Fase 1: partida a salvo (P0, tamanho M)
**Objetivo:** nenhuma falha estraga ou perde uma partida. **Depende de:** nada.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 1.1 Voltar o mês | Em `next()`, guardar `JSON.stringify(g.s)` antes de começar. Em `done(e)`, restaurar, recalcular `d`, parar o relógio e avisar "O mês falhou e foi desfeito" (F-01) | `ui/store.ts` | P |
| 1.2 Não gravar estado ruim | Marca `broken` ligada no erro e apagada na volta; `autosave` e o aviso de aba escondida respeitam. Segundo erro no mesmo mês abre janela com "Copiar partida" e "Recarregar" | `ui/store.ts`, `ui/App.tsx` | P |
| 1.3 Conferência por tabela | `schema.ts` descreve campo, tipo, faixa e o que fazer (recusar, limitar, tirar). `validate` percorre a tabela. Cobrir `profile`, `queue`, `budget`, `prices`, `integ`, `e0`, chaves de `infl`, `invest` e `sanctions`, `offers.from`, `wars.orders` (F-02) | criar `save/schema.ts`; `save/save.ts` | M |
| 1.4 Nomes não vazam | Tirar `setAliases` de `derive`; chamar numa função `names(s)` só em `refresh` e na loja (F-03) | `core/game.ts`, `ui/store.ts` | P |
| 1.5 Espião sem alvo | No fim do mês, tirar missões de países extintos e avisar o jogador; igual depois de uma paz (F-04) | `politics/spies.ts`, `core/turn.ts` | P |
| 1.6 Partida em arquivo | Baixar `world-domination-BRA-2031.json` e abrir pelo seletor; manter o texto | `ui/panels.tsx` | P |
| 1.7 Duas abas | Ouvir `storage`; se outra aba gravou a mesma partida, avisar e parar de gravar nesta | `ui/store.ts`, `save/save.ts` | P |
| 1.8 Erro fora do React | `error` e `unhandledrejection` mostram a mesma tela, uma vez, com "Copiar detalhes" (F-17) | `ui/main.tsx` | P |

**Riscos:** guardar a cópia soma até 13 ms no aparelho fraco; medir. Conferência rígida demais recusa partida antiga boa: testar com partidas guardadas das versões 1, 2 e 3.
**Resultado:** um defeito de regra vira incômodo, não perda. **Pronto quando:** os 20 estragos do relatório são recusados ou consertados; erro forçado no mês deixa memória e armazenamento iguais aos de antes; `brechas` sem contradição.

### Fase 2: rede de proteção (P0, tamanho M)
**Objetivo:** nada quebrado chega ao site, e outra pessoa consegue trabalhar aqui. **Depende de:** 1.3, para as partidas de teste.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 2.1 Porta de entrada | `README.md` curto com imagem, link, como rodar e por onde ler. Dono escolhe a licença. `CHANGELOG.md` com o que hoje é "Feito" neste arquivo | criar na raiz; `CLAUDE.md` aponta o relatório | P |
| 2.2 Navegador no projeto | Playwright em `devDependencies`, na versão do ambiente; `e2e.cjs` deixa de procurar fora | `package.json`, `tests/e2e.cjs` | P |
| 2.3 Teste antes de publicar | Trabalho com 4 máquinas, uma por `PART`; publicar depende dele. Rodar também em pedido de mudança (F-10) | `.github/workflows/pages.yml`, criar `testes.yml` | M |
| 2.4 Estilo automático | Escolher uma ferramenta só, com linha de até 140; um envio só de formatação, anotado em `.git-blame-ignore-revs` (F-09) | raiz, `src`, `tests`, `tools` | M |
| 2.5 Setas de importação | Teste lê os `import` e compara com a tabela de ARCHITECTURE.md; começa com a lista de exceções de hoje, que só pode diminuir | criar `tests/camadas.test.ts` | P |
| 2.6 Loja e guia testados | Navegação, `hold`, `finish`, `advice`, `settle`, `buildModel` sem navegador | criar `tests/loja.test.ts`, `guia.test.ts`, `ponte.test.ts` | M |
| 2.7 Partidas guardadas | Uma por versão de formato, mais uma do mês 200 | criar `tests/partidas/` | P |
| 2.8 Robôs semanais | `invariants`, `brechas` e `balance` agendados, com resumo | criar `.github/workflows/robos.yml` | P |
| 2.9 Conferir e voltar | Depois de publicar, abrir o site e começar uma partida; escrever como republicar a versão anterior | `pages.yml`, `ARCHITECTURE.md` | P |

**Riscos:** formatar tudo atrapalha trabalho em andamento; fazer com a árvore limpa e nada mais no envio. Teste lento na automação dá falsa falha: esperar por estado, nunca por tempo.
**Resultado:** site só recebe versão verde. **Pronto quando:** um erro posto de propósito em tela e em regra impede a publicação.

### Fase 3: pessoas e aparelhos de verdade (P0, tamanho P, depende do dono)
**Objetivo:** trocar suposição por observação (F-13). **Depende de:** fases 1 e 2 no ar.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 3.1 Preparar | Folha de anotação pelo roteiro de TESTES.md | criar `docs/pesquisas/` | P |
| 3.2 Aparelhos | Android simples, Android médio, iPhone, PC e notebook fracos; anotar nível gráfico, mês 4, 60 e 200 | `PERFORMANCE.md` | P |
| 3.3 Cinco pessoas | 30 minutos cada, sem ajuda | `docs/pesquisas/` | M |
| 3.4 Leitor de tela | 12 meses de jogo com VoiceOver e TalkBack | idem | P |
| 3.5 Decidir | Cinco maiores problemas viram tarefas nas fases 5 a 8 e podem mudar a ordem | este arquivo | P |

**Riscos:** só o dono consegue as pessoas e os aparelhos; amigos elogiam, então observar mais do que perguntar. **Resultado:** lista de problemas reais. **Pronto quando:** a tabela do roteiro está preenchida e as metas não atingidas têm tarefa.

### Fase 4: arquitetura (P1, tamanho G)
**Objetivo:** mudar uma coisa sem medo de outra. **Depende de:** fase 2 inteira.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 4.1 Código do acontecimento | `event()` recebe um código (`ult.aceito`, `prov.tomada`); livro, limpeza, corrida e decisões usam o código. Partida antiga: campo ausente cai no texto, como hoje (F-07) | `core/types.ts`, `core/game.ts` e quem lê texto | M |
| 4.2 Som por intenção | `act(f, ok, som)` | `ui/store.ts`, `ui/sound.ts`, telas | P |
| 4.3 Pasta `match` | Mover `turn`, `newgame`, `victory`, `feats`, `chronicle`; só caminhos mudam (F-08) | `src/match` | P |
| 4.4 Desfazer ciclos | `price` e `share` saem de `resources`; estante e medalhas recebem a partida por parâmetro | `economy`, `politics`, `ui/book.tsx`, `ui/feats.tsx` | M |
| 4.5 Arquivos grandes | `panels.tsx` em nove; `political.ts` em quatro; `war.ts` em dois. Um por envio, sem mudar comportamento | `ui/panels`, `map`, `military` | M |
| 4.6 Loja em partes | navegação, tempo e avisos com a mesma interface pública | `ui/store/` | M |
| 4.7 Ponte pura | `buildModel` recebe jazida, província e velocidade por parâmetro | `ui/bridge.ts` | P |
| 4.8 Limpeza | Tirar 5 funções sem uso; nomear `27000`, `39`, `40`; conferir 87 exportações usadas só no próprio arquivo (F-15) | vários | P |
| 4.9 Catálogos por nome | `DILEMMAS` e `ASKS` guardam identificador; formato 4 com migração | `save.ts`, `ai/dilemmas.ts`, `politics/demands.ts` | M |

**Riscos:** mudança grande que altera regra sem querer. Guarda: a mesma semente precisa dar o mesmo mundo, byte a byte, antes e depois, em 3 sementes de 120 meses. **Resultado:** nenhuma seta errada, nenhum ciclo. **Pronto quando:** lista de exceções de 2.5 vazia, nenhum arquivo de código acima de 400 linhas já formatado, mundo idêntico.

### Fase 5: desempenho (P1, tamanho G)
**Objetivo:** cumprir o orçamento de PERFORMANCE.md em aparelho real, também no mês 200. **Depende de:** 3.2, 4.5.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 5.1 Medir tarde | Medição automática nos meses 4, 60 e 200, reprovando acima do limite | `tests/e2e.cjs` | P |
| 5.2 Mapa em pedaços | Camada política em blocos de 512 px; redesenhar só os que mudaram e enviar até dois por quadro (F-05) | `map/political`, `map/MapView.ts` | G |
| 5.3 Fatias menores | Ceder a vez dentro de `warStep`, `economyStep` e por ação da IA cara | `core/turn.ts` e regras | M |
| 5.4 Registro incremental | `logMoves` guarda o último mapa em `d`, sem reler tudo | `core/dominion.ts` | P |
| 5.5 Ordem no meio do mês | Enfileirar a ordem e mostrar "Concluindo o mês" se passar de 100 ms (F-06) | `ui/store.ts` | M |
| 5.6 Qualidade que sobe | Depois de 3 aberturas sem atraso, oferecer o nível acima | `map/quality.ts` | P |
| 5.7 Relógio parado | Sem quadro nem intervalo quando pausado | `ui/clock.tsx` | P |
| 5.8 Outra linha de execução | **Só se** 5.2 e 5.3 não bastarem no aparelho real. Exige enviar 430 KB de estado por mês; medir antes | criar `src/worker` | G |

**Riscos:** blocos deixam emenda visível; comparar imagem com a versão inteira. **Resultado:** fim de mês que não se sente. **Pronto quando:** orçamento cumprido em dois aparelhos reais fracos.

### Fase 6: primeira impressão (P1, tamanho M)
**Objetivo:** quem recebe o link entende, entra e volta. **Depende de:** 3.5.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 6.1 Mapa que tenta de novo | Três tentativas e botão (F-11) | `ui/App.tsx`, `map/MapView.ts` | P |
| 6.2 Carregamento de jogo | Barra por etapa, frase de ajuda, fundo de atlas | `ui/App.tsx`, `style.css` | P |
| 6.3 Cara do site | Ícones, descrição, imagem de compartilhamento 1200×630 (F-12) | `index.html`, `public` | P |
| 6.4 Instalar e jogar sem internet | Manifesto e guarda de arquivos por versão; avisar quando houver versão nova; músicas só depois de tocadas | criar `public/manifest.webmanifest` e o arquivo de cache | M |
| 6.5 Fila de avisos | Até três, o mais importante primeiro | `ui/store.ts` | P |
| 6.6 Painel que segue o dedo | Nos dois sentidos, decide pela velocidade | `ui/App.tsx` (`Sheet`) | M |
| 6.7 Dicas que faltam | Ultimato, cerco, generais, doutrinas, espiões | `ui/lessons.ts` | P |
| 6.8 Texto maior | Opção em Ajustes; testar os quatro tamanhos | `settings.tsx`, `style.css` | M |

**Riscos:** cache preso em versão velha; testar atualização com duas versões. **Resultado:** ícone na tela do celular e jogo sem internet. **Pronto quando:** abre no modo avião depois da primeira visita e o tutorial passa no roteiro.

### Fase 7: regras e equilíbrio (P1, tamanho M)
**Objetivo:** todo país tem um caminho, e nenhuma partida é igual (F-14). **Depende de:** 3.5, 4.1.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 7.1 Linha de base | 12 países × 3 caminhos × 6 sementes; tabela aqui | `tools/balance.ts` | P |
| 7.2 Potência média pela força | Testar uma mudança por vez: peso da ordem de paz, ameaça por conquista pequena, meta militar | `core/balance.ts`, `politics/council.ts` | M |
| 7.3 País minúsculo | Objetivos próprios por ilha, porto, turismo, vizinho; nenhum par igual | `politics/missions.ts` | M |
| 7.4 Mais mundo | 4 crises e 10 decisões novas | `politics/world.ts`, `ai/dilemmas.ts` | M |
| 7.5 Dificuldade medida | 6 sementes por nível | `tools/balance.ts` | P |
| 7.6 Rivais com memória | Promessa cumprida ou quebrada muda o próximo acordo, com parcela à vista | `politics/politics.ts`, `ai/ai.ts` | M |

**Riscos:** consertar um caminho e estragar outro; rodar a tabela inteira a cada mudança. Robô não é pessoa. **Resultado:** escolha de país vira escolha de estilo. **Pronto quando:** todo país da tabela vence por ao menos um caminho em 3 de 6, e Turquia e Nigéria pela força em 2 de 6.

### Fase 8: arte, movimento e som (P2, tamanho G)
**Objetivo:** momentos que se lembram. **Depende de:** 4.2, 4.5, 6.2. Detalhes em DIRECAO_DE_ARTE.md, ANIMACOES.md e AUDIO.md.
| Tarefa | O que fazer | Onde | Tam. |
|---|---|---|---|
| 8.1 Virar o mês | Data como folha de calendário, saldo em seguida | `App.tsx`, `motion.css` | P |
| 8.2 Vitória e derrota | Câmera, cor do mapa, faixa, janela; toque pula | `App.tsx`, `MapView.ts` | M |
| 8.3 Degrau e nação | Selo, contorno do império, troca de bandeira | `dominion.tsx`, `nations.tsx`, mapa | M |
| 8.4 Cerco, mar e ar | Desenho próprio para cada combate | `map` | M |
| 8.5 Sessão do conselho | Votos em blocos até o resultado | `council.tsx` | P |
| 8.6 Sons que faltam | Interface e momentos | `build-audio.py`, `sound.ts` | M |
| 8.7 Mais trilha | Duas de paz, uma de tensão | `build-audio.py`, `sound.ts` | M |
| 8.8 Retratos | Mais traços, idade, farda por região | `generals.tsx` | P |
| 8.9 Relações sem depender de cor | Textura para hostil e amigo | `bridge.ts`, `map` | P |

**Riscos:** enfeite que atrasa quem joga rápido; tudo pula com um toque. **Resultado:** ninguém confunde com página. **Pronto quando:** tabela "O que falta" de ANIMACOES.md vazia e orçamento mantido.

### Fase 9: expansões (P3, tamanho G, opcional)
**Objetivo:** mais motivo para voltar. **Depende de:** fase 7 e decisão do dono, item por item.
| Tarefa | O que fazer | Tam. |
|---|---|---|
| 9.1 Mais países em províncias | Próximos dez por tamanho, com jazidas | M |
| 9.2 Livro que se compartilha | Imagem de um capítulo, feita no aparelho | M |
| 9.3 Desafio da semana | País e semente pela data, igual para todos, sem servidor | P |
| 9.4 Outro idioma | Textos por código; depende de 4.1 | G |
| 9.5 Partida na nuvem | Exige conta, servidor, custo e privacidade | G |

**Risco:** crescer antes de estar bom. **Pronto quando:** cada item cumpre TESTES.md sozinho. Cenários de época continuam fora, a pedido.

### Fase 10: polimento e 2.0 (P1, tamanho M)
**Objetivo:** lançar com confiança. **Depende de:** 5, 6, 7 e 8.
| Tarefa | O que fazer | Tam. |
|---|---|---|
| 10.1 Segunda rodada com pessoas | Cinco novas, mesmo roteiro; comparar com a fase 3 | M |
| 10.2 Textos | Ler o jogo inteiro em voz alta; cortar e corrigir | P |
| 10.3 Compatibilidade | Lista de aparelhos de TESTES.md completa | M |
| 10.4 Sessão longa | Duas horas seguidas: memória, calor, som | P |
| 10.5 Dados | Conferir fontes e anos; atualizar o que mudou | P |
| 10.6 Documentos | Reconferir este conjunto; refazer o índice de funções | P |
| 10.7 Publicar | Versão, mudanças, página com imagens, conferência no ar, volta ensaiada | P |

**Riscos:** mudança de última hora; nada novo entra nesta fase. **Resultado:** 2.0 no ar. **Pronto quando:** P0 e P1 fechados, nenhum defeito conhecido que perca partida, metas do roteiro atingidas.
