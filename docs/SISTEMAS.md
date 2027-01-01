# Inventário de sistemas
Os 87 sistemas do jogo na versão 1.9.0, com os mesmos dez campos para cada um. Parte do [relatório completo](RELATORIO_COMPLETO_DESENVOLVIMENTO.md).

**Como ler.** Caminhos partem de `src/`, salvo `tests/`, `tools/`, `public/` e `.github/`. `F-01` a `F-17` são as falhas listadas no relatório. "Implementado" quer dizer: existe no código, está ligado à tela e foi exercitado por teste ou robô. Os números das regras vivem em `src/core/balance.ts` e as ideias em [GAME_DESIGN.md](GAME_DESIGN.md); aqui aparece só o bastante para entender o sistema. Funções uma a uma: [INDICE_DE_FUNCOES.md](INDICE_DE_FUNCOES.md).

**Prioridade do que falta.** P0 protege a partida ou a entrega; P1 é necessário para a próxima versão; P2 melhora; P3 pode esperar. É a prioridade do trabalho restante, não da importância do sistema.

## Lista
| Nº | Sistema | Estado | Prioridade do que falta |
|---|---|---|---|
| | **A. Fundação** | | |
| [S01](#s01) | Estado da partida | Implementado | P0 |
| [S02](#s02) | Sorteio com semente | Implementado | P1 |
| [S03](#s03) | Ciclo do mês | Implementado | P0 |
| [S04](#s04) | Tempo: turnos ou corrido | Implementado | P1 |
| [S05](#s05) | Loja (estado da tela) | Implementado | P0 |
| [S06](#s06) | Salvamento | Implementado com falha | P0 |
| [S07](#s07) | Levar a partida para outro aparelho | Parcial | P0 |
| [S08](#s08) | Dados do mundo | Implementado | P1 |
| [S09](#s09) | Preferências do aparelho | Implementado | P2 |
| [S10](#s10) | Tratamento de erros | Parcial | P0 |
| | **B. Partida** | | |
| [S11](#s11) | Nova partida | Implementado | P1 |
| [S12](#s12) | Dificuldade da partida | Implementado | P2 |
| [S13](#s13) | Vitória e corrida | Implementado | P1 |
| [S14](#s14) | Fim da partida | Implementado | P2 |
| | **C. Economia** | | |
| [S15](#s15) | Receitas, despesas e caixa | Implementado | P1 |
| [S16](#s16) | Orçamento | Implementado | P2 |
| [S17](#s17) | Comércio | Implementado | P1 |
| [S18](#s18) | Investimento e dependência | Implementado | P1 |
| [S19](#s19) | Freios e dívida | Implementado | P1 |
| [S20](#s20) | Recursos naturais | Implementado | P2 |
| [S21](#s21) | Compras e indústria militar | Implementado | P2 |
| | **D. Guerra** | | |
| [S22](#s22) | Força militar | Implementado | P1 |
| [S23](#s23) | Guerra e frente | Implementado | P1 |
| [S24](#s24) | Ocupação por província | Implementado | P1 |
| [S25](#s25) | Cerco | Implementado | P2 |
| [S26](#s26) | Aliados na guerra | Implementado | P2 |
| [S27](#s27) | Paz e destino do vencido | Implementado | P1 |
| [S28](#s28) | Divisão de províncias | Implementado | P2 |
| [S29](#s29) | Ultimato | Implementado | P1 |
| [S30](#s30) | Generais | Implementado | P2 |
| | **E. Política e sociedade** | | |
| [S31](#s31) | Relações e motivos | Implementado | P1 |
| [S32](#s32) | Tratados e propostas | Implementado | P1 |
| [S33](#s33) | Influência e países associados | Implementado | P1 |
| [S34](#s34) | Sanções e ajuda | Implementado | P2 |
| [S35](#s35) | Estabilidade | Implementado | P1 |
| [S36](#s36) | Grupos internos | Implementado | P2 |
| [S37](#s37) | Rebeliões | Implementado | P2 |
| [S38](#s38) | Conselho mundial | Implementado | P2 |
| [S39](#s39) | Espionagem | Implementado com falha leve | P2 |
| [S40](#s40) | Doutrinas | Implementado | P2 |
| [S41](#s41) | Decisões internas | Implementado | P2 |
| [S42](#s42) | Governo, crises e golpes | Implementado | P2 |
| [S43](#s43) | Foco nacional | Implementado | P2 |
| [S44](#s44) | Objetivos do país | Implementado | P2 |
| [S45](#s45) | Nações formáveis | Implementado | P3 |
| | **F. Inteligência dos países** | | |
| [S46](#s46) | Decisões da IA | Implementado | P1 |
| [S47](#s47) | Coalizões | Implementado | P1 |
| [S48](#s48) | Pressão sobre quem para | Implementado | P2 |
| | **G. Memória e recompensa** | | |
| [S49](#s49) | Acontecimentos | Implementado | P1 |
| [S50](#s50) | Conquistas e desafios | Implementado | P2 |
| [S51](#s51) | Livro da partida | Implementado | P2 |
| [S52](#s52) | Escala de domínio e reprise | Implementado | P3 |
| | **H. Mapa e mundo** | | |
| [S53](#s53) | Geometria e coordenadas | Implementado | P1 |
| [S54](#s54) | Câmera e controles do mapa | Implementado | P1 |
| [S55](#s55) | Mundo contínuo | Implementado | P1 |
| [S56](#s56) | Camada política | Implementado | P1 |
| [S57](#s57) | Modelo do mapa (ponte) | Implementado | P1 |
| [S58](#s58) | Modos do mapa | Implementado | P2 |
| [S59](#s59) | Seleção e toque | Implementado | P1 |
| [S60](#s60) | Nomes no mapa | Implementado | P2 |
| [S61](#s61) | Guerra no mapa | Implementado | P1 |
| [S62](#s62) | Ondas de conquista | Implementado | P2 |
| [S63](#s63) | Globo da tela inicial | Implementado | P2 |
| [S64](#s64) | Mapinha do livro | Implementado | P3 |
| [S65](#s65) | Qualidade gráfica | Implementado | P1 |
| | **I. Interface** | | |
| [S66](#s66) | Barra do alto e navegação | Implementado | P1 |
| [S67](#s67) | Sugestão do próximo passo | Implementado | P1 |
| [S68](#s68) | Painel em três alturas | Implementado | P2 |
| [S69](#s69) | Caminho entre telas | Implementado | P1 |
| [S70](#s70) | Ficha do país | Implementado | P1 |
| [S71](#s71) | Painéis Economia, Militar, Diplomacia, Recursos, Histórico, Vitória | Implementado | P1 |
| [S72](#s72) | Resumo e relatório do mês | Implementado | P1 |
| [S73](#s73) | Avisos curtos | Implementado | P2 |
| [S74](#s74) | Tela inicial | Implementado | P1 |
| [S75](#s75) | Tutorial guiado | Implementado | P1 |
| [S76](#s76) | Dicas de primeira vez | Implementado | P2 |
| [S77](#s77) | Movimento da interface | Implementado | P2 |
| [S78](#s78) | Bandeiras, ícones e retratos | Implementado | P2 |
| [S79](#s79) | Ajustes | Implementado | P2 |
| [S80](#s80) | Textos em português | Implementado | P2 |
| [S81](#s81) | Acessibilidade | Implementado, sem prova humana | P1 |
| [S82](#s82) | Música | Implementado | P2 |
| [S83](#s83) | Efeitos sonoros | Parcial | P2 |
| | **J. Produção** | | |
| [S84](#s84) | Ferramentas de dados | Implementado | P2 |
| [S85](#s85) | Robôs de equilíbrio e de brechas | Implementado | P1 |
| [S86](#s86) | Testes | Implementado | P0 |
| [S87](#s87) | Publicação | Implementado | P1 |

## A. Fundação

<a id="s01"></a>
### S01. Estado da partida

1. **Nome:** Estado da partida. Prioridade do que falta: P0.
2. **Objetivo:** Guardar tudo o que define uma partida num lugar só, sem repetir o que dá para calcular.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** `Game = { s, d }`. `s` é salvo; `d` (economias, parceiros, ranking, vizinhos) é refeito por `derive` depois de cada ação e várias vezes no mês.
5. **Arquivos envolvidos:** `core/types.ts`, `core/game.ts`, `core/world.ts`.
6. **Dependências:** Dados do mundo (S08).
7. **Lógica necessária:** Ações alteram só `s`. `refresh(g)` recalcula `d`. Índices de líderes e investimentos são invalidados por `stir()`.
8. **Interface relacionada:** Nenhuma própria; toda tela lê `store.g`.
9. **Possíveis problemas:** F-03: `derive` também troca os nomes dos países num registro global, então derivar uma cópia (previsão) contamina a tela. Esquecer `stir()` deixa índice velho.
10. **Critérios para considerar concluído:** `derive` não altera nada fora do valor que devolve; derivar uma cópia não muda o que a tela mostra; teste cobre isso.

<a id="s02"></a>
### S02. Sorteio com semente

1. **Nome:** Sorteio com semente. Prioridade do que falta: P1.
2. **Objetivo:** Fazer a mesma semente, com as mesmas ordens, gerar o mesmo mundo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** `rand(s)` avança o estado `s.rng` (mulberry32) e devolve de 0 a 1.
5. **Arquivos envolvidos:** `core/rng.ts`; `core/names.ts` usa `hash`, à parte.
6. **Dependências:** Estado da partida (S01).
7. **Lógica necessária:** Só o mês e as ações sorteiam. Previsão, tela e mapa nunca chamam `rand`. Nomes de pessoas usam `hash` para não mexer na sequência.
8. **Interface relacionada:** Nenhuma.
9. **Possíveis problemas:** Um `rand` a mais numa regra muda toda partida gravada dali em diante. `Math.random` só existe em `MapView` (fumaça), o que é correto.
10. **Critérios para considerar concluído:** Teste "mesma semente gera o mesmo mundo" passa e nenhuma pasta de regras usa `Math.random`.

<a id="s03"></a>
### S03. Ciclo do mês

1. **Nome:** Ciclo do mês. Prioridade do que falta: P0.
2. **Objetivo:** Avançar o mundo um mês, sempre na mesma ordem e sem travar a tela.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Uma sequência fixa de etapas, detalhada em ARCHITECTURE.md. `monthParts` é um gerador: entrega o controle entre passos e países.
5. **Arquivos envolvidos:** `core/turn.ts`, `ui/store.ts` (`slice`, `finish`, `next`).
6. **Dependências:** Todos os sistemas de regra.
7. **Lógica necessária:** `advance` roda tudo de uma vez (testes e robôs); a loja roda em fatias de até 9 ms. Ninguém lê nem altera a partida no meio.
8. **Interface relacionada:** Botão Avançar, relógio, resumo do mês.
9. **Possíveis problemas:** F-01: erro no meio deixa a partida pela metade. F-05: última fatia ainda trava. F-06: agir no meio conclui o mês de uma vez. Uma fatia isolada chegou a 25,7 ms.
10. **Critérios para considerar concluído:** Erro devolve ao mês anterior intacto; nenhuma tarefa acima de 100 ms no aparelho fraco; fatias e mês inteiro dão o mesmo resultado (já testado).

<a id="s04"></a>
### S04. Tempo: turnos ou corrido

1. **Nome:** Tempo: turnos ou corrido. Prioridade do que falta: P1.
2. **Objetivo:** Deixar cada pessoa escolher entre pensar sem pressa e ver o mundo andar.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Por turnos, o mês passa no botão. Corrido, um mês dura 8 s em 1×, e há 2×, 4× e 8×. O relógio espera sozinho quando há decisão.
5. **Arquivos envolvidos:** `ui/clock.tsx`, `ui/store.ts` (`tick`, `hold`, `play`), `ui/prefs.ts`.
6. **Dependências:** Ciclo do mês, preferências.
7. **Lógica necessária:** `tick` soma tempo por quadro e chama o mesmo `next()`. `hold()` devolve o motivo da espera em português, ou `null`.
8. **Interface relacionada:** Barra do relógio, data com o dia, botão Seguir/Pausar, teclas Espaço e 1 a 4.
9. **Possíveis problemas:** Mesmo pausado, um `requestAnimationFrame` e um intervalo de 120 ms continuam rodando (gasto pequeno).
10. **Critérios para considerar concluído:** Relógio nunca passa por cima de decisão com prazo; parado, não mantém laço por quadro.

<a id="s05"></a>
### S05. Loja (estado da tela)

1. **Nome:** Loja (estado da tela). Prioridade do que falta: P0.
2. **Objetivo:** Ligar regras, telas, mapa e som sem que um conheça o outro.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Uma classe com a partida `g` e o estado de tela `ui`. React assina por versão; o mapa recebe um modelo pronto.
5. **Arquivos envolvidos:** `ui/store.ts`.
6. **Dependências:** Estado, ciclo do mês, salvamento.
7. **Lógica necessária:** `act(f)` conclui o mês pendente, executa a ordem, recalcula `d`, mostra confirmação ou recusa e avisa quem assina.
8. **Interface relacionada:** Todas.
9. **Possíveis problemas:** Concentra navegação, tempo, avisos e salvamento em 195 linhas densas (20 KB): difícil de ler e de testar sem navegador.
10. **Critérios para considerar concluído:** Cada assunto em arquivo próprio (navegação, tempo, avisos), com a mesma interface pública e teste de unidade para navegação.

<a id="s06"></a>
### S06. Salvamento

1. **Nome:** Salvamento. Prioridade do que falta: P0.
2. **Objetivo:** Nunca perder a partida de ninguém.
3. **Estado atual:** Implementado com falha.
4. **Funcionamento esperado:** Salva sozinho todo mês em duas posições alternadas; três posições manuais; uma cópia da partida anterior.
5. **Arquivos envolvidos:** `save/save.ts`.
6. **Dependências:** Estado, catálogos (focos, doutrinas, espiões…).
7. **Lógica necessária:** Cabeçalho curto numa linha, estado em JSON na outra, números com 9 algarismos. Migração por versão (`SAVE_VERSION` 3).
8. **Interface relacionada:** Menu, Continuar na tela inicial.
9. **Possíveis problemas:** F-01: a aba escondida depois de um erro grava o estado quebrado por cima do bom. Carregar e continuar não divergiu em 60 meses de teste, mas pode divergir depois disso. Apagar dados do navegador apaga tudo.
10. **Critérios para considerar concluído:** Estado inválido nunca é gravado; há sempre uma cópia anterior íntegra; sem espaço, a pessoa é avisada.

<a id="s07"></a>
### S07. Levar a partida para outro aparelho

1. **Nome:** Levar a partida para outro aparelho. Prioridade do que falta: P0.
2. **Objetivo:** Trocar de aparelho sem conta nem servidor.
3. **Estado atual:** Parcial.
4. **Funcionamento esperado:** Copiar um texto no aparelho antigo e colar no novo.
5. **Arquivos envolvidos:** `save/save.ts` (`serialize`, `parse`, `validate`), `ui/panels.tsx` (`MenuPanel`).
6. **Dependências:** Salvamento.
7. **Lógica necessária:** `validate` confere versão, países, números principais e limpa campos opcionais estragados.
8. **Interface relacionada:** Menu, "Levar para outro aparelho".
9. **Possíveis problemas:** F-02: de 20 estragos testados, 6 foram aceitos e quebraram o mês e 4 espalharam números inválidos. O texto tem de 137 a 432 KB, desconfortável em aplicativo de mensagem.
10. **Critérios para considerar concluído:** Todo arquivo estragado é recusado com motivo ou consertado; existe opção de arquivo para baixar e abrir.

<a id="s08"></a>
### S08. Dados do mundo

1. **Nome:** Dados do mundo. Prioridade do que falta: P1.
2. **Objetivo:** Dar a cada país ponto de partida real, com fonte e ano.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** 199 países, territórios, vizinhanças, 635 províncias em 28 países, 10 jazidas, 32 nações e províncias formáveis.
5. **Arquivos envolvidos:** `data/*.json`, `core/world.ts`, `provinces.ts`, `deposits.ts`, `hosts.ts`, `nations.ts`, `start.ts`.
6. **Dependências:** Ferramentas de dados (S84).
7. **Lógica necessária:** JSON importado no pacote e indexado uma vez. Cada número traz ano e tipo: oficial, estimativa ou valor de jogo.
8. **Interface relacionada:** Fichas marcam a origem de cada dado.
9. **Possíveis problemas:** Refazer depende de sites externos, `mapshaper`, Python e Chromium. Nenhum teste compara os JSON gerados com a fonte.
10. **Critérios para considerar concluído:** `npm run data` refaz os mesmos arquivos numa máquina limpa; teste confere ano e fonte em todo dado real.

<a id="s09"></a>
### S09. Preferências do aparelho

1. **Nome:** Preferências do aparelho. Prioridade do que falta: P2.
2. **Objetivo:** Guardar escolhas de quem joga, não da partida.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Ritmo, velocidade, dificuldade padrão, pausas, atalhos, dicas, volumes, gráficos.
5. **Arquivos envolvidos:** `ui/prefs.ts`, `ui/settings.tsx`.
6. **Dependências:** Salvamento (`flag`), qualidade gráfica.
7. **Lógica necessária:** Lê campo a campo, aceita só o tipo esperado e volta ao padrão no resto.
8. **Interface relacionada:** Ajustes.
9. **Possíveis problemas:** Volume `NaN` passaria pelo tipo `number` (só com dado editado à mão).
10. **Critérios para considerar concluído:** Preferência estragada nunca impede de abrir o jogo (já verdade para os casos testados).

<a id="s10"></a>
### S10. Tratamento de erros

1. **Nome:** Tratamento de erros. Prioridade do que falta: P0.
2. **Objetivo:** Falhar sem perder a partida e dizendo o que fazer.
3. **Estado atual:** Parcial.
4. **Funcionamento esperado:** Erro de tela mostra "Algo quebrou" e um botão; erro no mês mostra aviso; mapa que não carrega mostra texto.
5. **Arquivos envolvidos:** `ui/main.tsx` (`Guard`), `ui/store.ts` (`done`), `ui/App.tsx` (carregamento).
6. **Dependências:** Loja, salvamento.
7. **Lógica necessária:** React captura erro de desenho; `try` no mês; leituras de armazenamento sempre protegidas.
8. **Interface relacionada:** Tela de erro, aviso, tela de carregar.
9. **Possíveis problemas:** F-01, F-11 (sem botão de tentar de novo) e F-17 (erro fora do React e promessa rejeitada não avisam ninguém).
10. **Critérios para considerar concluído:** Cada falha da tabela em TESTES.md tem tela, saída e teste.


## B. Partida

<a id="s11"></a>
### S11. Nova partida

1. **Nome:** Nova partida. Prioridade do que falta: P1.
2. **Objetivo:** Começar num mundo plausível e jogável com qualquer país.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Jan/2026, ninguém em guerra, relações iniciais por blocos e disputas, comércio de abertura, arsenal por porte.
5. **Arquivos envolvidos:** `core/newgame.ts`, `core/start.ts`.
6. **Dependências:** Dados do mundo, economia, perfis.
7. **Lógica necessária:** Cria o estado, distribui perfis por percentis, assina acordos de abertura e calcula a dificuldade do país (1 a 5).
8. **Interface relacionada:** Tela inicial, ficha "Governar".
9. **Possíveis problemas:** A nota de dificuldade é uma estimativa por dados iniciais; não foi comparada com resultado real de pessoas.
10. **Critérios para considerar concluído:** Os 199 países começam sem quebrar (testado) e a nota acompanha a taxa de vitória dos robôs.

<a id="s12"></a>
### S12. Dificuldade da partida

1. **Nome:** Dificuldade da partida. Prioridade do que falta: P2.
2. **Objetivo:** Ajustar o desafio sem vantagem escondida.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Fácil, Normal e Difícil mudam impostos e metas do jogador, limite de coalizão, disputas e pressa dos rivais.
5. **Arquivos envolvidos:** `core/balance.ts` (`DIFF`), `ui/settings.tsx`.
6. **Dependências:** Economia, vitória, coalizão.
7. **Lógica necessária:** Tabela única; quem usa lê o nível salvo em `s.diff`.
8. **Interface relacionada:** Escolha antes da partida, com o efeito escrito.
9. **Possíveis problemas:** Não há medição de taxa de vitória por nível.
10. **Critérios para considerar concluído:** Robô vence mais no Fácil e menos no Difícil em ao menos 6 sementes por nível.

<a id="s13"></a>
### S13. Vitória e corrida

1. **Nome:** Vitória e corrida. Prioridade do que falta: P1.
2. **Objetivo:** Dar três caminhos reais e mostrar quem está na frente.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Militar (fatia do mundo por 6 meses), econômica (meta e dependentes por 24 meses, desde o mês 84), diplomática (80 de apoio).
5. **Arquivos envolvidos:** `core/victory.ts`, `core/turn.ts` (`raceNews`).
6. **Dependências:** Economia, política, domínio.
7. **Lógica necessária:** Metas pelo tamanho inicial. Rivais correm com desvantagem que cai do mês 160 ao 310.
8. **Interface relacionada:** Painel Vitória, número no alto, avisos de 50% e 80%.
9. **Possíveis problemas:** F-14: países médios raramente vencem pela força. `27000` aparece duas vezes sem nome em `victory.ts` (F-15).
10. **Critérios para considerar concluído:** Todo país tem ao menos um caminho vencido por robô em 6 sementes.

<a id="s14"></a>
### S14. Fim da partida

1. **Nome:** Fim da partida. Prioridade do que falta: P2.
2. **Objetivo:** Encerrar com clareza e deixar lembrança.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Mostra resultado, caminho, conquistas da partida e livro. Dá para continuar jogando sem meta.
5. **Arquivos envolvidos:** `ui/App.tsx`, `ui/book.tsx`, `ui/feats.tsx`.
6. **Dependências:** Vitória, livro, conquistas.
7. **Lógica necessária:** `s.result` trava a contagem; `endless` libera a continuação.
8. **Interface relacionada:** Janela final.
9. **Possíveis problemas:** A entrada da tela final é discreta diante do peso do momento (ver ANIMACOES.md).
10. **Critérios para considerar concluído:** Resultado entendido sem ler texto longo, com som, mapa do que se conquistou e três saídas claras.


## C. Economia

<a id="s15"></a>
### S15. Receitas, despesas e caixa

1. **Nome:** Receitas, despesas e caixa. Prioridade do que falta: P1.
2. **Objetivo:** Fazer do dinheiro a base de toda escolha.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Saldo mensal = impostos, comércio, retornos, jazidas e tributos menos administração, forças, orçamento, ocupação e juros.
5. **Arquivos envolvidos:** `economy/economy.ts` (`ledger`, `economyStep`).
6. **Dependências:** Estado, estabilidade, recursos.
7. **Lógica necessária:** Economia E = 10·√PIB. Imposto de 14% de E, corrigido pela estabilidade. `ledger` é a mesma conta na tela e no mês.
8. **Interface relacionada:** Painel Economia, número de dinheiro no alto.
9. **Possíveis problemas:** `economy.ts` depende de `politics`, e vice-versa (F-08).
10. **Critérios para considerar concluído:** Soma das linhas da tela é igual à mudança do caixa no mês, sempre.

<a id="s16"></a>
### S16. Orçamento

1. **Nome:** Orçamento. Prioridade do que falta: P2.
2. **Objetivo:** Dar quatro botões simples com consequência visível.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Investimento, social e diplomacia de 0 a 4; preparo das tropas de 0 a 2.
5. **Arquivos envolvidos:** `economy/economy.ts`, `ui/panels.tsx`.
6. **Dependências:** Receitas.
7. **Lógica necessária:** Cada nível custa 1% de E (diplomacia, 0,4%) e altera crescimento, estabilidade, influência ou força.
8. **Interface relacionada:** Controles − e + em Economia.
9. **Possíveis problemas:** F-02: nível fora da faixa em arquivo importado espalhou número inválido em 197 países.
10. **Critérios para considerar concluído:** Valor fora da faixa é recusado ou limitado ao carregar.

<a id="s17"></a>
### S17. Comércio

1. **Nome:** Comércio. Prioridade do que falta: P1.
2. **Objetivo:** Criar laços que rendem e que podem ser perdidos.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Acordo rende 0,01·√(Ea·Eb) por mês; cada acordo a mais rende 88% do anterior; de 3 a 8 vagas.
5. **Arquivos envolvidos:** `economy/economy.ts`, `politics/politics.ts`.
6. **Dependências:** Relações, tratados.
7. **Lógica necessária:** Vagas = 3 + E/150, até 8. Recurso que falta a um e sobra ao outro também se resolve por acordo.
8. **Interface relacionada:** Ficha do país, Diplomacia.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** Renda prevista antes de assinar é a renda que entra no mês seguinte.

<a id="s18"></a>
### S18. Investimento e dependência

1. **Nome:** Investimento e dependência. Prioridade do que falta: P1.
2. **Objetivo:** Abrir o caminho econômico: países que precisam de você.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Três níveis por país, 6 meses entre eles. Com 25% de dependência, o país conta para a vitória.
5. **Arquivos envolvidos:** `economy/economy.ts` (`invest`, `dependence`, `portfolioCap`).
6. **Dependências:** Comércio, influência.
7. **Lógica necessária:** Teto total ligado à sua economia e à de associados. Influência acima de 50 ajuda a dependência.
8. **Interface relacionada:** Ficha do país; Vitória lista quem falta.
9. **Possíveis problemas:** Índice por chave "A>B" em texto: chave estranha em arquivo importado quebra o mês (F-02).
10. **Critérios para considerar concluído:** Chaves validadas ao carregar; dependência mostrada com parcelas.

<a id="s19"></a>
### S19. Freios e dívida

1. **Nome:** Freios e dívida. Prioridade do que falta: P1.
2. **Objetivo:** Impedir que acumular seja a melhor estratégia.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Caixa acima de 12 meses de receita perde 4% por mês; dívida acima de 3 meses proíbe guerra; 9 meses leva a contas em crise.
5. **Arquivos envolvidos:** `economy/economy.ts`, `core/balance.ts`.
6. **Dependências:** Receitas, estabilidade.
7. **Lógica necessária:** Lista completa em GAME_DESIGN.md, "Freios contra acúmulo".
8. **Interface relacionada:** Avisos no alto, extrato.
9. **Possíveis problemas:** Regra nova pode reabrir exploração.
10. **Critérios para considerar concluído:** `tools/farm.ts` e `tools/brechas.ts` sem laço lucrativo.

<a id="s20"></a>
### S20. Recursos naturais

1. **Nome:** Recursos naturais. Prioridade do que falta: P2.
2. **Objetivo:** Dar valor à terra e motivo para disputá-la.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Dez jazidas, exploração de 0 a 3, procura de novas, preço mundial de 0,5 a 2,2.
5. **Arquivos envolvidos:** `economy/resources.ts`, `core/deposits.ts`, `core/hosts.ts`, `ui/ResourcesPanel.tsx`.
6. **Dependências:** Receitas, províncias.
7. **Lógica necessária:** De 1 a 3 equipes. A jazida é do território: quem conquista leva. Província cedida leva a sua parte.
8. **Interface relacionada:** Painel Recursos, modo Recursos no mapa.
9. **Possíveis problemas:** `resources.ts` e `economy.ts` importam um ao outro (F-08). `richCountry` não é usada (F-15).
10. **Critérios para considerar concluído:** Soma das jazidas do mundo não muda com guerra ou paz (testado).

<a id="s21"></a>
### S21. Compras e indústria militar

1. **Nome:** Compras e indústria militar. Prioridade do que falta: P2.
2. **Objetivo:** Força vem de dinheiro e tempo, não de recrutar gente.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Blindados, aviação, baterias e navios, entregues em 1 a 6 meses; acima da capacidade própria, importa-se mais caro.
5. **Arquivos envolvidos:** `economy/economy.ts` (`quote`, `buy`), `core/balance.ts` (`EQ`).
6. **Dependências:** Receitas, recursos, doutrinas.
7. **Lógica necessária:** `quote` mostra parte própria e importada; `buy` debita e agenda a entrega.
8. **Interface relacionada:** Loja em cartões, painel Militar.
9. **Possíveis problemas:** F-02: equipamento desconhecido na fila importada quebra o mês.
10. **Critérios para considerar concluído:** Preço mostrado é o preço cobrado; fila inválida é limpa ao carregar.


## D. Guerra

<a id="s22"></a>
### S22. Força militar

1. **Nome:** Força militar. Prioridade do que falta: P1.
2. **Objetivo:** Comparar países numa conta só, que a pessoa entende.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Soma ataque ou defesa dos equipamentos, com preparo, cansaço, generais, doutrinas, distância e mar.
5. **Arquivos envolvidos:** `military/power.ts`, `military/war.ts`.
6. **Dependências:** Compras, generais, doutrinas.
7. **Lógica necessária:** Acima do teto de arsenal, a peça vale 35%. Baterias reduzem a aviação inimiga. Defesa em casa vale 1,18.
8. **Interface relacionada:** Aba Forças, previsão antes da guerra.
9. **Possíveis problemas:** A previsão aparece em faixa, não em porcentagem exata, porque o preparo real é segredo.
10. **Critérios para considerar concluído:** Previsão acerta a faixa em partidas simuladas.

<a id="s23"></a>
### S23. Guerra e frente

1. **Nome:** Guerra e frente. Prioridade do que falta: P1.
2. **Objetivo:** Mostrar quem avança e fazer a guerra custar.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Um avanço de −100 a 100 por guerra. Tropa em porcentagem e postura: atacar, conter ou cercar.
5. **Arquivos envolvidos:** `military/war.ts`, `ui/war.tsx`, `ui/bridge.ts`.
6. **Dependências:** Força, ocupação, aliados.
7. **Lógica necessária:** Avanço do mês = 22·ln(força relativa), limitado a 25. Cansaço, perdas e receita parada crescem junto. Até 3 aliados.
8. **Interface relacionada:** Ficha da guerra, frente no mapa, faixa no alto.
9. **Possíveis problemas:** F-02: ordem de tropa ausente no arquivo importado quebra o mês. Arquivo de 25 KB com 318 linhas densas.
10. **Critérios para considerar concluído:** A pessoa diz por que está ganhando ou perdendo só olhando a ficha.

<a id="s24"></a>
### S24. Ocupação por província

1. **Nome:** Ocupação por província. Prioridade do que falta: P1.
2. **Objetivo:** Dar nome ao avanço.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Nos 28 países divididos, o avanço vira províncias tomadas, com alvo e queda da capital.
5. **Arquivos envolvidos:** `military/occupation.ts`, `core/provinces.ts`.
6. **Dependências:** Guerra, dados.
7. **Lógica necessária:** Cada província pesa a raiz da área; cai encostada nas já tomadas; recuo devolve a última.
8. **Interface relacionada:** Mapa, ficha da guerra.
9. **Possíveis problemas:** País sem divisão mostra só cor avançando.
10. **Critérios para considerar concluído:** Nenhum estado impossível em 200 meses de `invariants`.

<a id="s25"></a>
### S25. Cerco

1. **Nome:** Cerco. Prioridade do que falta: P2.
2. **Objetivo:** Premiar quem isola em vez de empurrar.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Bolsão sem caminho até a capital cai em 2 meses; capital cercada cansa o país.
5. **Arquivos envolvidos:** `military/occupation.ts` (`siegeStep`).
6. **Dependências:** Ocupação, marinha.
7. **Lógica necessária:** Procura grupos sem ligação por terra; litoral só fecha com 1,5 vez a marinha do defensor.
8. **Interface relacionada:** Marca no mapa e na ficha.
9. **Possíveis problemas:** Conceito difícil para iniciante; só há texto, sem dica própria.
10. **Critérios para considerar concluído:** Uma dica de primeira vez explica o primeiro cerco.

<a id="s26"></a>
### S26. Aliados na guerra

1. **Nome:** Aliados na guerra. Prioridade do que falta: P2.
2. **Objetivo:** Fazer a aliança valer.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Com 80 de influência, o aliado entra com 35% da força; custa 10 de influência.
5. **Arquivos envolvidos:** `military/war.ts` (`canCall`, `declareWith`, `callAlly`), `ui/allies.tsx`.
6. **Dependências:** Tratados, influência.
7. **Lógica necessária:** A mesma função decide e explica a recusa.
8. **Interface relacionada:** Escolha ao declarar, ficha da guerra.
9. **Possíveis problemas:** A IA só ataca em grupo em coalizões (decisão de projeto).
10. **Critérios para considerar concluído:** Toda recusa de aliado mostra o motivo.

<a id="s27"></a>
### S27. Paz e destino do vencido

1. **Nome:** Paz e destino do vencido. Prioridade do que falta: P1.
2. **Objetivo:** Terminar a guerra com escolha e consequência visível.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Seis saídas: paz sem ganhos, indenização, ceder províncias, vassalagem, anexação e libertação.
5. **Arquivos envolvidos:** `military/ending.ts`, `military/war.ts` (`applyTerm`), `ui/war.tsx`.
6. **Dependências:** Guerra, relações, coalizões.
7. **Lógica necessária:** A previsão roda a paz numa cópia da partida e compara antes e depois.
8. **Interface relacionada:** Janela de destino, quadro do resultado.
9. **Possíveis problemas:** F-03: depois da previsão, um país que virou nação volta a aparecer com o nome antigo até o próximo cálculo.
10. **Critérios para considerar concluído:** Prever não altera nada, nem nomes; o resultado é igual ao previsto (números já testados).

<a id="s28"></a>
### S28. Divisão de províncias

1. **Nome:** Divisão de províncias. Prioridade do que falta: P2.
2. **Objetivo:** Repartir o ganho com quem lutou.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Cada província ocupada vai ao líder, a um aliado ou volta.
5. **Arquivos envolvidos:** `military/cession.ts`, `ui/split.tsx`.
6. **Dependências:** Paz, ocupação.
7. **Lógica necessária:** "Dividir" dá metade da economia ao líder e o resto a quem está mais atrás.
8. **Interface relacionada:** Lista na paz.
9. **Possíveis problemas:** Lista longa em país com muitas províncias tomadas, no celular.
10. **Critérios para considerar concluído:** Dividir 20 províncias leva até 3 toques no caso comum.

<a id="s29"></a>
### S29. Ultimato

1. **Nome:** Ultimato. Prioridade do que falta: P1.
2. **Objetivo:** Criar tensão antes do tiro.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Exigir província, dinheiro, vassalagem ou libertação; 3 meses para o mundo escolher lados; ceder, recuar ou lutar.
5. **Arquivos envolvidos:** `military/ultimatum.ts`, `ui/ultimatum.tsx`.
6. **Dependências:** Guerra, relações, espionagem.
7. **Lógica necessária:** Até 14 pontos da decisão do alvo são segredo (`grit`): é o blefe.
8. **Interface relacionada:** Cartão no alto, ficha, traço no mapa.
9. **Possíveis problemas:** A limpeza das listas reconhece o texto "Ultimato aceito" (F-07). `ultWith` não é usada (F-15).
10. **Critérios para considerar concluído:** Nenhuma guerra por ultimato sem aviso anterior ao jogador.

<a id="s30"></a>
### S30. Generais

1. **Nome:** Generais. Prioridade do que falta: P2.
2. **Objetivo:** Dar rosto à guerra.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Até três, um por guerra, com característica, fama e ambição.
5. **Arquivos envolvidos:** `military/generals.ts`, `core/names.ts`, `ui/generals.tsx`.
6. **Dependências:** Guerra, grupos internos.
7. **Lógica necessária:** Fama por combate e vitória; três estrelas; famoso com governo fraco ameaça o poder, com aviso.
8. **Interface relacionada:** Aba Generais, cartão da guerra.
9. **Possíveis problemas:** O retrato é desenho simples; rivais não têm história própria.
10. **Critérios para considerar concluído:** Rosto único por nome em 200 nomes; levante nunca sem aviso.


## E. Política e sociedade

<a id="s31"></a>
### S31. Relações e motivos

1. **Nome:** Relações e motivos. Prioridade do que falta: P1.
2. **Objetivo:** Explicar por que um país gosta ou não de outro.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** De −100 a 100 por par, com parcelas: blocos, comércio, guerras, ameaça e motivos que somem com o tempo.
5. **Arquivos envolvidos:** `politics/politics.ts` (`relationFactors`, `relationStep`), `core/game.ts` (`motive`).
6. **Dependências:** Dados, tratados.
7. **Lógica necessária:** Vetor compacto por par (`pairIx`) que caminha até o alvo das parcelas.
8. **Interface relacionada:** Ficha do país, modo Relações.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** A soma das parcelas na tela é o alvo usado pela regra.

<a id="s32"></a>
### S32. Tratados e propostas

1. **Nome:** Tratados e propostas. Prioridade do que falta: P1.
2. **Objetivo:** Negociar sabendo a resposta.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Comércio, não agressão, aliança; trégua e indenização nascem da guerra.
5. **Arquivos envolvidos:** `politics/politics.ts` (`canPropose`, `propose`, `sign`, `breakTreaty`).
6. **Dependências:** Relações, influência.
7. **Lógica necessária:** O veredito aparece antes de enviar. Romper impede refazer por 12 meses.
8. **Interface relacionada:** Ficha do país, Propostas.
9. **Possíveis problemas:** F-02: proposta de país inexistente no arquivo importado quebra o mês.
10. **Critérios para considerar concluído:** Proposta que a tela dá como aceita é sempre aceita no mesmo mês.

<a id="s33"></a>
### S33. Influência e países associados

1. **Nome:** Influência e países associados. Prioridade do que falta: P1.
2. **Objetivo:** Crescer sem guerra.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Influência sobre cada país (0 a 100) e reserva própria (até 40). Com 50, associar; com 80 e 36 meses, integrar.
5. **Arquivos envolvidos:** `politics/politics.ts` (`influenceStep`, `setPatron`, `absorb`).
6. **Dependências:** Relações, tratados.
7. **Lógica necessária:** Integração limitada a alvo de 5% do PIB, com 18 meses entre uma e outra.
8. **Interface relacionada:** Ficha, modo Influência.
9. **Possíveis problemas:** O limite 40 está repetido em três lugares do código (`PI_MAX`, `40` e `39`, F-15).
10. **Critérios para considerar concluído:** Um só lugar define o limite; mudar o valor muda regra e tela.

<a id="s34"></a>
### S34. Sanções e ajuda

1. **Nome:** Sanções e ajuda. Prioridade do que falta: P2.
2. **Objetivo:** Pressionar e socorrer sem lutar.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Sanção pesa no crescimento do alvo e custa aos dois; ajuda melhora a relação uma vez por mês.
5. **Arquivos envolvidos:** `politics/politics.ts`, `economy/economy.ts` (`sanctionWeight`).
6. **Dependências:** Relações, conselho.
7. **Lógica necessária:** O peso depende da economia de quem sanciona; conselho soma sanção mundial.
8. **Interface relacionada:** Ficha do país.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** Efeito mostrado antes é o que entra na conta do mês.

<a id="s35"></a>
### S35. Estabilidade

1. **Nome:** Estabilidade. Prioridade do que falta: P1.
2. **Objetivo:** Fazer do país uma coisa viva que reage.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** De 0 a 100, com parcelas; baixa derruba receita e abre rebelião e golpe.
5. **Arquivos envolvidos:** `politics/politics.ts` (`stabilityFactors`, `stabilityStep`), `politics/internal.ts`.
6. **Dependências:** Economia, guerra, grupos.
7. **Lógica necessária:** Caminha um pouco por mês até o alvo.
8. **Interface relacionada:** Número no alto, parcelas em Economia.
9. **Possíveis problemas:** O caso de queda total quebrou o mês antes da 1.2.0; há teste.
10. **Critérios para considerar concluído:** Toda queda acima de 5 pontos num mês aparece no relatório com a causa.

<a id="s36"></a>
### S36. Grupos internos

1. **Nome:** Grupos internos. Prioridade do que falta: P2.
2. **Objetivo:** Obrigar a equilibrar interesses.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Militares, empresários e povo, com humor, cobranças, promessas e crises.
5. **Arquivos envolvidos:** `politics/groups.ts`, `politics/demands.ts`, `ui/groups.tsx`.
6. **Dependências:** Estabilidade, economia, força.
7. **Lógica necessária:** Humor anda até 3 por mês. Uma cobrança por vez; `ASKS` só cresce no fim porque a posição fica salva.
8. **Interface relacionada:** Seção em Economia, cartão de cobrança.
9. **Possíveis problemas:** Guardar posição numérica de catálogo é frágil a reordenação.
10. **Critérios para considerar concluído:** Catálogo usa identificador em texto, com migração.

<a id="s37"></a>
### S37. Rebeliões

1. **Nome:** Rebeliões. Prioridade do que falta: P2.
2. **Objetivo:** Dar preço à conquista.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Força de 0 a 100 em terra pouco integrada; negociar, reprimir ou dar autonomia.
5. **Arquivos envolvidos:** `politics/rebels.ts`, `ui/groups.tsx`.
6. **Dependências:** Estabilidade, ocupação.
7. **Lógica necessária:** Crescimento explicado por parcelas; com 100, o lugar se liberta.
8. **Interface relacionada:** Marca no mapa, cartão.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** Nenhuma libertação sem ao menos um mês de aviso.

<a id="s38"></a>
### S38. Conselho mundial

1. **Nome:** Conselho mundial. Prioridade do que falta: P2.
2. **Objetivo:** Dar palco à diplomacia.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Uma pauta por vez, 3 meses de campanha, voto com parcelas à vista, ordens com prazo.
5. **Arquivos envolvidos:** `politics/council.ts`, `ui/council.tsx`.
6. **Dependências:** Relações, guerra, sanções.
7. **Lógica necessária:** `poll` é a mesma conta na tela, no mapa e no voto; sem sorteio.
8. **Interface relacionada:** Painel Conselho, modo Conselho no mapa.
9. **Possíveis problemas:** Com o robô, a Turquia pela força caiu de 5 para 1 vitória em 6 (F-14).
10. **Critérios para considerar concluído:** Caminho militar de potência média volta a ao menos 3 em 6 sem enfraquecer o conselho.

<a id="s39"></a>
### S39. Espionagem

1. **Nome:** Espionagem. Prioridade do que falta: P2.
2. **Objetivo:** Comprar informação e risco.
3. **Estado atual:** Implementado com falha leve.
4. **Funcionamento esperado:** Cinco operações com custo, chance de 10 a 90% e consequência se pego.
5. **Arquivos envolvidos:** `politics/spies.ts`, `ui/spies.tsx`.
6. **Dependências:** Relações, estabilidade, ultimato.
7. **Lógica necessária:** A operação termina meses depois e confere de novo se ainda faz sentido.
8. **Interface relacionada:** Mesa de espiões em Diplomacia.
9. **Possíveis problemas:** F-04: se o alvo deixa de existir no mesmo mês, a missão fica ativa até o mês seguinte e some sem aviso.
10. **Critérios para considerar concluído:** Robô de brechas sem contradição; toda missão do jogador termina com notícia.

<a id="s40"></a>
### S40. Doutrinas

1. **Nome:** Doutrinas. Prioridade do que falta: P2.
2. **Objetivo:** Dar identidade à partida.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Oito em quatro pares opostos, nos meses 6, 36 e 84, para sempre.
5. **Arquivos envolvidos:** `politics/doctrines.ts`, `ui/doctrines.tsx`.
6. **Dependências:** Influência.
7. **Lógica necessária:** Só importa `core`; o efeito entra como função onde a conta é feita.
8. **Interface relacionada:** Painel Doutrinas, ficha do país.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** Vantagem e preço aparecem somados nas contas que a tela já mostra.

<a id="s41"></a>
### S41. Decisões internas

1. **Nome:** Decisões internas. Prioridade do que falta: P2.
2. **Objetivo:** Criar pequenas histórias com escolha.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** 32 decisões com 2 a 4 saídas e efeito exato; algumas com consequência depois.
5. **Arquivos envolvidos:** `ai/dilemmas.ts`, `politics/internal.ts`, `politics/world.ts` (`follow`).
6. **Dependências:** Economia, estabilidade.
7. **Lógica necessária:** Situações atuais têm prioridade; evita repetir lendo o título no histórico.
8. **Interface relacionada:** Cartão em Propostas.
9. **Possíveis problemas:** Reconhece repetição pelo texto (F-07). Catálogo de regra mora em `ai/`, mas não é IA.
10. **Critérios para considerar concluído:** Identificador por decisão; nenhuma repete em menos de 24 meses.

<a id="s42"></a>
### S42. Governo, crises e golpes

1. **Nome:** Governo, crises e golpes. Prioridade do que falta: P2.
2. **Objetivo:** Dar ritmo de época ao mundo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Rumo de governo a cada 4 anos; recessão, petróleo, seca, inovação; golpes em países instáveis.
5. **Arquivos envolvidos:** `politics/world.ts`.
6. **Dependências:** Estabilidade, economia.
7. **Lógica necessária:** `worldStep` sorteia com semente; recessão pesa mais em quem lidera.
8. **Interface relacionada:** Faixa de época em Foco, notícias.
9. **Possíveis problemas:** São só quatro crises: numa partida de 200 meses, repetem.
10. **Critérios para considerar concluído:** Ao menos oito crises, sem a mesma duas vezes seguidas.

<a id="s43"></a>
### S43. Foco nacional

1. **Nome:** Foco nacional. Prioridade do que falta: P2.
2. **Objetivo:** Dar objetivo de curto prazo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Oito metas de 12 a 36 meses, prêmio único, sem castigo.
5. **Arquivos envolvidos:** `politics/focus.ts`, `ui/focus.tsx`.
6. **Dependências:** Quase todos.
7. **Lógica necessária:** Conta só o que foi feito depois da escolha; refazer o que se rompeu não vale.
8. **Interface relacionada:** Painel Foco, atalho no alto.
9. **Possíveis problemas:** Com robô, focos não aceleram a vitória: orientam.
10. **Critérios para considerar concluído:** Todo foco disponível tem caminho possível (testado).

<a id="s44"></a>
### S44. Objetivos do país

1. **Nome:** Objetivos do país. Prioridade do que falta: P2.
2. **Objetivo:** Fazer cada país ser diferente.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Cinco por país, tirados dos dados; 25 países com um escrito à mão.
5. **Arquivos envolvidos:** `politics/missions.ts`, `ui/focus.tsx`.
6. **Dependências:** Dados do mundo.
7. **Lógica necessária:** Prêmio único: dois meses de receita, 10 de influência e 5 de estabilidade.
8. **Interface relacionada:** Painel Foco.
9. **Possíveis problemas:** Países muito pequenos da mesma região têm objetivos iguais (F-14).
10. **Critérios para considerar concluído:** Nenhum par de países com os cinco objetivos idênticos.

<a id="s45"></a>
### S45. Nações formáveis

1. **Nome:** Nações formáveis. Prioridade do que falta: P3.
2. **Objetivo:** Recompensar conquista com identidade.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** 30 nações e 2 províncias com nome e bandeira próprios.
5. **Arquivos envolvidos:** `core/nations.ts`, `politics/nations.ts`, `ui/nations.tsx`.
6. **Dependências:** Ocupação, associados.
7. **Lógica necessária:** Controlar o mínimo da lista; custa dinheiro, influência e ameaça.
8. **Interface relacionada:** Painel Nações, dica na ficha.
9. **Possíveis problemas:** F-03 afeta justamente esses nomes.
10. **Critérios para considerar concluído:** Nome e bandeira trocam ao mesmo tempo em mapa, telas e livro.


## F. Inteligência dos países

<a id="s46"></a>
### S46. Decisões da IA

1. **Nome:** Decisões da IA. Prioridade do que falta: P1.
2. **Objetivo:** Mundo ativo, coerente e explicável.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Cada país pontua ações pelo perfil e faz a melhor; em guerra, reparte tropas, escolhe postura e alvo.
5. **Arquivos envolvidos:** `ai/ai.ts`.
6. **Dependências:** Todas as regras, pelas mesmas funções do jogador.
7. **Lógica necessária:** Cinco perfis; sorteio só desempata ou atrasa. Cada ação registra o motivo.
8. **Interface relacionada:** Notícias, ficha "Sobre o país".
9. **Possíveis problemas:** É metade do tempo do mês. Potências médias raramente disparam (F-14).
10. **Critérios para considerar concluído:** Mundo com ao menos uma guerra a cada 24 meses e sem país dominando antes do mês 200 na média de 6 sementes.

<a id="s47"></a>
### S47. Coalizões

1. **Nome:** Coalizões. Prioridade do que falta: P1.
2. **Objetivo:** Impedir conquista sem freio.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Ameaça de 55 (35 perto da vitória) reúne 3 a 7 potências, com 3 meses de aviso.
5. **Arquivos envolvidos:** `ai/coalition.ts`, `ui/coalition.tsx`.
6. **Dependências:** Ameaça, relações, força.
7. **Lógica necessária:** Tela e IA usam a mesma função.
8. **Interface relacionada:** Aviso no mapa, antes da guerra e da anexação.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** Nenhum ataque de coalizão sem aviso ao jogador.

<a id="s48"></a>
### S48. Pressão sobre quem para

1. **Nome:** Pressão sobre quem para. Prioridade do que falta: P2.
2. **Objetivo:** Evitar que esperar seja bom.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Exigências a quem acumula e disputa por parceiros de quem cresce.
5. **Arquivos envolvidos:** `ai/pressure.ts`.
6. **Dependências:** Economia, influência.
7. **Lógica necessária:** Desde o mês 24 (exigência) e 30 (disputa), com intervalo por dificuldade.
8. **Interface relacionada:** Propostas.
9. **Possíveis problemas:** Cobrança repetida pode irritar; só pessoas dirão (F-13).
10. **Critérios para considerar concluído:** Em teste com pessoas, ninguém relata "cobrança injusta" sem saber como evitar.


## G. Memória e recompensa

<a id="s49"></a>
### S49. Acontecimentos

1. **Nome:** Acontecimentos. Prioridade do que falta: P1.
2. **Objetivo:** Guardar o que houve e contar só o que importa.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Até 2.500 registros com mês, tipo, países, texto e peso; o que é do jogador fica por mais tempo.
5. **Arquivos envolvidos:** `core/game.ts` (`event`), `core/turn.ts`, `ui/store.ts` (`score`).
6. **Dependências:** Todos.
7. **Lógica necessária:** Peso e proximidade decidem o que aparece; o resto fica no histórico.
8. **Interface relacionada:** Resumo, relatório, Histórico.
9. **Possíveis problemas:** F-07: outras partes reconhecem o acontecimento pelo começo da frase; mudar a redação quebra livro, som e limpeza.
10. **Critérios para considerar concluído:** Cada registro tem um código; texto pode mudar sem quebrar nada.

<a id="s50"></a>
### S50. Conquistas e desafios

1. **Nome:** Conquistas e desafios. Prioridade do que falta: P2.
2. **Objetivo:** Dar motivo para jogar de novo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** 33 entre primeiras marcas, proezas e desafios por país, guardadas no aparelho.
5. **Arquivos envolvidos:** `core/feats.ts`, `ui/feats.tsx`.
6. **Dependências:** Contagem `did`, domínio.
7. **Lógica necessária:** Condição pura sobre a partida; a loja confere após cada ação e mês.
8. **Interface relacionada:** Painel Conquistas, medalha no alto.
9. **Possíveis problemas:** Ficam presas ao aparelho; limpar o navegador apaga.
10. **Critérios para considerar concluído:** Exportar e importar junto com as partidas.

<a id="s51"></a>
### S51. Livro da partida

1. **Nome:** Livro da partida. Prioridade do que falta: P2.
2. **Objetivo:** Transformar a partida em história.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Capítulos de 14 a 36 meses, mapas, viradas e epílogo; estante com 12 livros.
5. **Arquivos envolvidos:** `core/chronicle.ts`, `ui/book.tsx`, `map/mini.ts`.
6. **Dependências:** Acontecimentos, domínio.
7. **Lógica necessária:** Só lê registros; não inventa causa.
8. **Interface relacionada:** Livro no fim e no menu, Estante.
9. **Possíveis problemas:** Depende do texto dos acontecimentos (F-07). Só copia texto; não gera imagem para compartilhar.
10. **Critérios para considerar concluído:** Livro certo mesmo depois de reescrever qualquer frase de acontecimento.

<a id="s52"></a>
### S52. Escala de domínio e reprise

1. **Nome:** Escala de domínio e reprise. Prioridade do que falta: P3.
2. **Objetivo:** Ver o quanto se cresceu.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Cinco degraus por fronteira e filme das mudanças mês a mês.
5. **Arquivos envolvidos:** `core/dominion.ts`, `ui/dominion.tsx`.
6. **Dependências:** Ocupação, patronos.
7. **Lógica necessária:** `moves` guarda só as mudanças; `mapAt(mês)` refaz o mapa.
8. **Interface relacionada:** Painel Domínio, modo Domínio.
9. **Possíveis problemas:** `logMoves` refaz o mapa desde o começo todo mês: cresce com a partida (485 registros no mês 240, custo ainda pequeno).
10. **Critérios para considerar concluído:** Registro incremental, sem reler o passado.


## H. Mapa e mundo

<a id="s53"></a>
### S53. Geometria e coordenadas

1. **Nome:** Geometria e coordenadas. Prioridade do que falta: P1.
2. **Objetivo:** Saber onde está cada país em qualquer zoom.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Mundo de 4096 × 2052 em projeção Miller; contornos em dois níveis e divisas de províncias.
5. **Arquivos envolvidos:** `map/geometry.ts`, `data/projection.json`, `public/data/*.json`.
6. **Dependências:** Dados do mundo.
7. **Lógica necessária:** TopoJSON vira `Path2D`; caixas e contornos simplificados aceleram toque e recorte. O corte do meridiano 180 é removido (`uncut`).
8. **Interface relacionada:** Nenhuma.
9. **Possíveis problemas:** Províncias e detalhe chegam depois do mapa mundial; se falharem, o jogo segue sem eles, em silêncio.
10. **Critérios para considerar concluído:** Toque e desenho iguais nos dois níveis para os 199 países.

<a id="s54"></a>
### S54. Câmera e controles do mapa

1. **Nome:** Câmera e controles do mapa. Prioridade do que falta: P1.
2. **Objetivo:** Explorar com um dedo, mouse ou teclado.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Arrastar com inércia, pinça, dois toques, roda, setas, + e −, Enter.
5. **Arquivos envolvidos:** `map/camera.ts`.
6. **Dependências:** Geometria.
7. **Lógica necessária:** Zoom entre o mundo inteiro e 90×, ancorado no ponto tocado. `frame` leva a câmera a uma caixa em 650 ms, contando os painéis abertos.
8. **Interface relacionada:** O próprio mapa; botões + − e casa.
9. **Possíveis problemas:** Um toque simples é reconhecido só ao soltar; não há teste em tela de 120 Hz real.
10. **Critérios para considerar concluído:** 60 quadros por segundo ao arrastar em aparelho real intermediário.

<a id="s55"></a>
### S55. Mundo contínuo

1. **Nome:** Mundo contínuo. Prioridade do que falta: P1.
2. **Objetivo:** Girar para sempre, sem borda nem salto.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** O mapa repete a cada 4096 × 2352, com faixa de oceano entre o sul e o Ártico.
5. **Arquivos envolvidos:** `map/geometry.ts` (`TILE`, `copies`, `nearby`, `hitAround`), `map/MapView.ts` (`spread`), `map/camera.ts` (`copy`).
6. **Dependências:** Câmera, camada política.
7. **Lógica necessária:** A mesma textura aparece em vários lugares; só muda a posição. A câmera não tem limite; quem desenha escolhe as cópias.
8. **Interface relacionada:** Mapa.
9. **Possíveis problemas:** De muito longe aparecem cópias do mesmo país na vertical: é repetição, não um planeta. Coordenada cresce sem volta; erro numérico só depois de milhões de voltas.
10. **Critérios para considerar concluído:** Arrastar 3 voltas em cada direção sem buraco, salto ou nova textura (testado no navegador).

<a id="s56"></a>
### S56. Camada política

1. **Nome:** Camada política. Prioridade do que falta: P1.
2. **Objetivo:** Mostrar de quem é cada pedaço de terra.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Cores, divisas, contornos, listras de ocupação, jazidas e rótulos numa textura pouco maior que a tela.
5. **Arquivos envolvidos:** `map/political.ts`, `map/MapView.ts`.
6. **Dependências:** Geometria, modelo do mapa.
7. **Lógica necessária:** Durante o gesto a textura só se move; é redesenhada quando a câmera para ou antes de faltar.
8. **Interface relacionada:** Mapa.
9. **Possíveis problemas:** F-05: reenviar a textura é a maior parte da travada no fim do mês. Arquivo de 41 KB com traço, rótulo e guerra juntos.
10. **Critérios para considerar concluído:** Redesenho abaixo de 50 ms no aparelho fraco, por pedaços.

<a id="s57"></a>
### S57. Modelo do mapa (ponte)

1. **Nome:** Modelo do mapa (ponte). Prioridade do que falta: P1.
2. **Objetivo:** Impedir que o mapa conheça regras.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Um objeto pronto: dono, cor, bandeira, guerras, tensões, rebeliões.
5. **Arquivos envolvidos:** `ui/bridge.ts`, `map/model.ts`.
6. **Dependências:** Regras, loja.
7. **Lógica necessária:** Resolve cor por modo e vizinhos nunca com a mesma cor.
8. **Interface relacionada:** Mapa.
9. **Possíveis problemas:** Lê `store` diretamente em vez de receber por parâmetro: difícil de testar.
10. **Critérios para considerar concluído:** `buildModel` é função pura com teste por modo.

<a id="s58"></a>
### S58. Modos do mapa

1. **Nome:** Modos do mapa. Prioridade do que falta: P2.
2. **Objetivo:** Responder a uma pergunta por vez.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Político, Estratégia, Relações, Influência, Economia, Recursos, Domínio; Conselho só com o painel aberto.
5. **Arquivos envolvidos:** `ui/bridge.ts`, `ui/App.tsx`.
6. **Dependências:** Ponte.
7. **Lógica necessária:** Cada modo define cor e intensidade por país.
8. **Interface relacionada:** Botão de camadas, lista e legenda.
9. **Possíveis problemas:** Modos por cor dependem de tom verde e vermelho; há texto na ficha, mas não padrão visual.
10. **Critérios para considerar concluído:** Relações legível em simulação de daltonismo.

<a id="s59"></a>
### S59. Seleção e toque

1. **Nome:** Seleção e toque. Prioridade do que falta: P1.
2. **Objetivo:** Acertar o país certo, mesmo minúsculo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Toque em terra escolhe; perto de vários pequenos, pergunta qual; de perto, escolhe província.
5. **Arquivos envolvidos:** `map/geometry.ts` (`hit`, `hitProvince`), `map/political.ts` (`tapped`), `ui/App.tsx`.
6. **Dependências:** Câmera, geometria.
7. **Lógica necessária:** Raio de 20 px de tela; país pequeno entra por proximidade do contorno.
8. **Interface relacionada:** Ficha, janela "Qual país?".
9. **Possíveis problemas:** Mapa não é navegável por leitor de tela; a busca por nome é a saída.
10. **Critérios para considerar concluído:** Os 199 países selecionáveis por toque no celular de 360 px.

<a id="s60"></a>
### S60. Nomes no mapa

1. **Nome:** Nomes no mapa. Prioridade do que falta: P2.
2. **Objetivo:** Ler o mapa como atlas.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Nome estica e curva sobre tudo o que o país tem.
5. **Arquivos envolvidos:** `map/names.ts`, `map/political.ts` (`labels`).
6. **Dependências:** Geometria, posse.
7. **Lógica necessária:** Eixo principal dos pontos do território; refeito só quando a posse muda.
8. **Interface relacionada:** Mapa.
9. **Possíveis problemas:** Em disputa por espaço, nomes pequenos somem até aproximar.
10. **Critérios para considerar concluído:** Nenhum nome sobreposto nos 4 tamanhos de tela testados.

<a id="s61"></a>
### S61. Guerra no mapa

1. **Nome:** Guerra no mapa. Prioridade do que falta: P1.
2. **Objetivo:** Ver a guerra sem abrir painel.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Linha de frente com bandeiras, rotas, aviões, fumaça; de perto, trincheiras e crateras.
5. **Arquivos envolvidos:** `map/political.ts` (`fronts`, `trenches`), `map/MapView.ts` (`around`).
6. **Dependências:** Modelo, ocupação.
7. **Lógica necessária:** Frente parada vai na textura; só rota, avião e fumaça são desenhados por quadro, a 15 a 30 quadros por segundo.
8. **Interface relacionada:** Mapa.
9. **Possíveis problemas:** Todos os combates têm a mesma cara: cerco, mar e ar diferem pouco.
10. **Critérios para considerar concluído:** Pessoa distingue avanço, recuo e cerco só pelo mapa.

<a id="s62"></a>
### S62. Ondas de conquista

1. **Nome:** Ondas de conquista. Prioridade do que falta: P2.
2. **Objetivo:** Dar peso à mudança de mãos.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** A cor nova entra pela divisa: 1,5 s na guerra, 2,4 s na anexação, até 4 ao mesmo tempo.
5. **Arquivos envolvidos:** `map/political.ts` (`wave`, `flood`, `drawWave`), `map/MapView.ts`.
6. **Dependências:** Camada política.
7. **Lógica necessária:** Desenha numa tela pequena, de até 560 px; o mapa só é refeito no fim.
8. **Interface relacionada:** Mapa.
9. **Possíveis problemas:** Em 4× e 8×, conquistas saem encurtadas (0,56 s).
10. **Critérios para considerar concluído:** Nenhum quadro perdido acima de 33 ms durante a onda no nível Bonito.

<a id="s63"></a>
### S63. Globo da tela inicial

1. **Nome:** Globo da tela inicial. Prioridade do que falta: P2.
2. **Objetivo:** Abrir com impacto de jogo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Câmera em órbita baixa; escolher um país voa até ele; governar mergulha no mapa.
5. **Arquivos envolvidos:** `map/globe.ts`, `ui/globe.tsx`.
6. **Dependências:** WebGL 2.
7. **Lógica necessária:** Um shader desenha Terra, atmosfera e noite; nomes em tela 2D. Carregado sob demanda.
8. **Interface relacionada:** Tela inicial.
9. **Possíveis problemas:** Sem WebGL 2 fica o mapa; com movimento reduzido, o globo não gira nem voa.
10. **Critérios para considerar concluído:** Abre abaixo de 2 s depois do mapa em rede boa; sem erro ao perder a placa.

<a id="s64"></a>
### S64. Mapinha do livro

1. **Nome:** Mapinha do livro. Prioridade do que falta: P3.
2. **Objetivo:** Ilustrar cada capítulo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Canvas pequeno com o que era seu, o novo e quem seguia você.
5. **Arquivos envolvidos:** `map/mini.ts`, `ui/book.tsx`.
6. **Dependências:** Geometria.
7. **Lógica necessária:** Usa contornos já carregados; só desenha quando entra na tela.
8. **Interface relacionada:** Livro.
9. **Possíveis problemas:** Se o livro abre antes do mapa, não há desenho.
10. **Critérios para considerar concluído:** Mapinha sempre presente nos capítulos.

<a id="s65"></a>
### S65. Qualidade gráfica

1. **Nome:** Qualidade gráfica. Prioridade do que falta: P1.
2. **Objetivo:** Rodar em aparelho fraco sem mudar regra.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Três níveis: nitidez, sobra desenhada e ritmo dos efeitos. Desce sozinho.
5. **Arquivos envolvidos:** `map/quality.ts`, `ui/settings.tsx`.
6. **Dependências:** Nenhuma.
7. **Lógica necessária:** Palpite por memória, núcleos e placa; 24 quadros lentos ou 4 redesenhos acima de 130 ms baixam um nível.
8. **Interface relacionada:** Ajustes, Gráficos.
9. **Possíveis problemas:** Só desce: um engasgo passageiro deixa o aparelho num nível pior para sempre, no automático.
10. **Critérios para considerar concluído:** Sobe um nível depois de sessões sem atraso, ou oferece voltar.


## I. Interface

<a id="s66"></a>
### S66. Barra do alto e navegação

1. **Nome:** Barra do alto e navegação. Prioridade do que falta: P1.
2. **Objetivo:** Situação num olhar, tudo a um toque.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** País, data, dinheiro, estabilidade, influência, vitória; embaixo, quatro painéis e Avançar.
5. **Arquivos envolvidos:** `ui/App.tsx` (`Top`, navegação), `ui/style.css`.
6. **Dependências:** Loja, economia, vitória.
7. **Lógica necessária:** Números deslizam até o valor novo; influência cheia chama atenção.
8. **Interface relacionada:** HUD.
9. **Possíveis problemas:** Em 360 px, rótulos usam o menor tamanho de letra.
10. **Critérios para considerar concluído:** Os quatro números explicados por quem nunca jogou, sem ajuda, em teste com pessoas.

<a id="s67"></a>
### S67. Sugestão do próximo passo

1. **Nome:** Sugestão do próximo passo. Prioridade do que falta: P1.
2. **Objetivo:** Nunca deixar a pessoa perdida.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Uma dica no alto que leva à ação pronta.
5. **Arquivos envolvidos:** `ui/guide.ts` (`advice`), `ui/App.tsx` (`Strip`).
6. **Dependências:** Todas as regras, só leitura.
7. **Lógica necessária:** Ordem fixa de urgência, depois o caminho escolhido. Recusada não volta por 24 meses.
8. **Interface relacionada:** Faixa no alto.
9. **Possíveis problemas:** Quem segue só a dica joga no automático: ainda não se sabe se aprende.
10. **Critérios para considerar concluído:** No teste com pessoas, 4 de 5 tomam uma decisão própria até o 10º mês.

<a id="s68"></a>
### S68. Painel em três alturas

1. **Nome:** Painel em três alturas. Prioridade do que falta: P2.
2. **Objetivo:** Ler sem perder o mapa.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Espiada, média e cheia; no computador, coluna lateral.
5. **Arquivos envolvidos:** `ui/App.tsx` (`Sheet`), `ui/style.css`.
6. **Dependências:** Loja.
7. **Lógica necessária:** Arrastar pelo título ou tocar no botão; rolagem própria.
8. **Interface relacionada:** Todos os painéis.
9. **Possíveis problemas:** Ao arrastar, o painel acompanha o dedo só para baixo; para cima, a altura muda só ao soltar.
10. **Critérios para considerar concluído:** Painel segue o dedo e decide a altura pela velocidade.

<a id="s69"></a>
### S69. Caminho entre telas

1. **Nome:** Caminho entre telas. Prioridade do que falta: P1.
2. **Objetivo:** Voltar sempre funciona.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Pilha de até 12 telas com rolagem e aba; o botão voltar do aparelho desfaz um passo.
5. **Arquivos envolvidos:** `ui/store.ts` (`step`, `undo`), `ui/back.ts`, `ui/bits.tsx` (`useKept`).
6. **Dependências:** Loja.
7. **Lógica necessária:** `open` e `select` empilham; `nav` e `tap` recomeçam.
8. **Interface relacionada:** Seta de voltar.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** De qualquer tela, voltar repetido chega ao mapa sem sair do jogo.

<a id="s70"></a>
### S70. Ficha do país

1. **Nome:** Ficha do país. Prioridade do que falta: P1.
2. **Objetivo:** Entender e agir sobre qualquer país.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Relação, influência, dependência, ações com resposta de hoje, dados com fonte, províncias.
5. **Arquivos envolvidos:** `ui/CountryPanel.tsx`, `ui/provinces.tsx`.
6. **Dependências:** Quase todas as regras.
7. **Lógica necessária:** Cada ação mostra custo, efeito e motivo da recusa antes do toque.
8. **Interface relacionada:** Ficha.
9. **Possíveis problemas:** Linhas de até 1.131 caracteres (F-09). É a tela mais densa do jogo.
10. **Critérios para considerar concluído:** Cada ação num componente próprio; nenhuma recusa sem motivo.

<a id="s71"></a>
### S71. Painéis Economia, Militar, Diplomacia, Recursos, Histórico, Vitória

1. **Nome:** Painéis Economia, Militar, Diplomacia, Recursos, Histórico, Vitória. Prioridade do que falta: P1.
2. **Objetivo:** Gerir o país por assunto.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Cada painel junta números, controles e listas do assunto.
5. **Arquivos envolvidos:** `ui/panels.tsx`, `ui/ResourcesPanel.tsx` e arquivos do tema.
6. **Dependências:** Regras do assunto.
7. **Lógica necessária:** Leem `store.g`; ordens passam por `store.act`.
8. **Interface relacionada:** Quatro botões de baixo, menu.
9. **Possíveis problemas:** `panels.tsx` tem 33 KB e nove telas juntas (F-09).
10. **Critérios para considerar concluído:** Um arquivo por painel, sem mudança visual.

<a id="s72"></a>
### S72. Resumo e relatório do mês

1. **Nome:** Resumo e relatório do mês. Prioridade do que falta: P1.
2. **Objetivo:** Dizer o que mudou sem interromper.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Uma linha com saldo e principal notícia; o relatório só abre sozinho quando há decisão ou guerra.
5. **Arquivos envolvidos:** `ui/App.tsx` (`RecapBar`), `ui/panels.tsx` (`ReportPanel`), `ui/store.ts` (`score`).
6. **Dependências:** Acontecimentos.
7. **Lógica necessária:** Notícias ordenadas por peso e proximidade.
8. **Interface relacionada:** Faixa de baixo, relatório.
9. **Possíveis problemas:** Nenhum conhecido.
10. **Critérios para considerar concluído:** A notícia principal é a que a pessoa aponta como principal em teste.

<a id="s73"></a>
### S73. Avisos curtos

1. **Nome:** Avisos curtos. Prioridade do que falta: P2.
2. **Objetivo:** Confirmar ou recusar na hora.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Aviso de 3,6 s, faixa grande de 2,2 s para guerra e conquista, quadro do fim de guerra.
5. **Arquivos envolvidos:** `ui/store.ts` (`toast`, `flash`, `ended`), `ui/motion.ts`.
6. **Dependências:** Loja.
7. **Lógica necessária:** Um aviso por vez; o novo substitui o anterior.
8. **Interface relacionada:** Alto da tela.
9. **Possíveis problemas:** Dois avisos seguidos: o primeiro some sem ser lido.
10. **Critérios para considerar concluído:** Fila curta, com o mais importante primeiro.

<a id="s74"></a>
### S74. Tela inicial

1. **Nome:** Tela inicial. Prioridade do que falta: P1.
2. **Objetivo:** Começar a jogar em menos de um minuto.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Continuar, sugestões de país, lista com busca, ajustes, conquistas, estante.
5. **Arquivos envolvidos:** `ui/App.tsx` (`Start`, `StartCard`, `CountryList`).
6. **Dependências:** Globo, salvamento.
7. **Lógica necessária:** Abre com o globo; escolher um país mostra ficha e botão Governar.
8. **Interface relacionada:** Início.
9. **Possíveis problemas:** F-12: aba do navegador sem ícone e link compartilhado sem imagem nem descrição.
10. **Critérios para considerar concluído:** Primeira partida iniciada em até 60 s por quem nunca viu o jogo.

<a id="s75"></a>
### S75. Tutorial guiado

1. **Nome:** Tutorial guiado. Prioridade do que falta: P1.
2. **Objetivo:** Ensinar jogando.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Da escolha do país a nove passos na própria partida.
5. **Arquivos envolvidos:** `ui/Tutor.tsx`, `ui/guide.ts` (`settle`), `ui/Spotlight.tsx`.
6. **Dependências:** Loja, regras.
7. **Lógica necessária:** O passo sai do que está na tela; passo de ação só avança com a ação.
8. **Interface relacionada:** Foco de luz e caixa.
9. **Possíveis problemas:** Nunca visto por um iniciante de verdade (F-13).
10. **Critérios para considerar concluído:** 4 de 5 iniciantes terminam sem ajuda e sabem dizer o que fazer depois.

<a id="s76"></a>
### S76. Dicas de primeira vez

1. **Nome:** Dicas de primeira vez. Prioridade do que falta: P2.
2. **Objetivo:** Explicar cada assunto quando aparece.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** 13 lições; no mapa, uma por mês; tocar fora fecha.
5. **Arquivos envolvidos:** `ui/lessons.ts`, `ui/Tutor.tsx` (`FirstTime`).
6. **Dependências:** Spotlight.
7. **Lógica necessária:** Lista em ordem de importância com condição e alvo.
8. **Interface relacionada:** Foco de luz suave.
9. **Possíveis problemas:** Faltam lições para ultimato, cerco, generais, doutrinas e espiões.
10. **Critérios para considerar concluído:** Todo sistema da seção D e E tem lição ou é autoexplicativo em teste.

<a id="s77"></a>
### S77. Movimento da interface

1. **Nome:** Movimento da interface. Prioridade do que falta: P2.
2. **Objetivo:** Parecer jogo, não página.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Entradas, saídas por cópia inerte, respostas de botão, números que deslizam.
5. **Arquivos envolvidos:** `ui/motion.ts`, `ui/motion.css`.
6. **Dependências:** Loja.
7. **Lógica necessária:** Catálogo em ANIMACOES.md. Desliga com movimento reduzido ou nível Leve.
8. **Interface relacionada:** Todas as telas.
9. **Possíveis problemas:** Faltam momentos fortes: passagem do mês, vitória, derrota, subida de degrau.
10. **Critérios para considerar concluído:** Itens marcados "falta" em ANIMACOES.md prontos e dentro do orçamento.

<a id="s78"></a>
### S78. Bandeiras, ícones e retratos

1. **Nome:** Bandeiras, ícones e retratos. Prioridade do que falta: P2.
2. **Objetivo:** Identidade visual leve e coerente.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Atlas único de bandeiras, ícones em traço, silhuetas de jazida e equipamento, bustos de generais.
5. **Arquivos envolvidos:** `ui/bits.tsx`, `ui/icons.ts`, `ui/generals.tsx` (`Bust`), `public/data/flags.webp`.
6. **Dependências:** Dados.
7. **Lógica necessária:** Regras de tamanho e traço em DIRECAO_DE_ARTE.md.
8. **Interface relacionada:** Todas.
9. **Possíveis problemas:** Bustos simples; duas bandeiras de nação quase iguais às atuais.
10. **Critérios para considerar concluído:** Nenhum ícone fora da grade; todo país com bandeira (testado).

<a id="s79"></a>
### S79. Ajustes

1. **Nome:** Ajustes. Prioridade do que falta: P2.
2. **Objetivo:** Adaptar o jogo à pessoa.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Ritmo, gráficos, pausas, teclado, dicas, volumes, silêncio.
5. **Arquivos envolvidos:** `ui/settings.tsx`.
6. **Dependências:** Preferências.
7. **Lógica necessária:** Cada opção escreve o que faz.
8. **Interface relacionada:** Início e menu.
9. **Possíveis problemas:** Não há tamanho de texto nem escolha de movimento reduzido dentro do jogo; seguem o aparelho.
10. **Critérios para considerar concluído:** Opção de texto maior sem quebrar nenhuma tela.

<a id="s80"></a>
### S80. Textos em português

1. **Nome:** Textos em português. Prioridade do que falta: P2.
2. **Objetivo:** Falar simples e certo.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Artigos e contrações por país; vocabulário único.
5. **Arquivos envolvidos:** `core/text.ts`, `ui/format.ts`; termos em GAME_DESIGN.md.
6. **Dependências:** Dados.
7. **Lógica necessária:** Funções `o`, `de`, `em`, `ao`, `por`, `plural`.
8. **Interface relacionada:** Todas.
9. **Possíveis problemas:** Frases espalhadas pelas regras: traduzir exigiria tocar em todos os arquivos (F-07).
10. **Critérios para considerar concluído:** Nenhum erro de artigo nos 199 países; regra não depende da frase.

<a id="s81"></a>
### S81. Acessibilidade

1. **Nome:** Acessibilidade. Prioridade do que falta: P1.
2. **Objetivo:** Jogar com toque, teclado, leitor de tela e pouca visão.
3. **Estado atual:** Implementado, sem prova humana.
4. **Funcionamento esperado:** Alvo de 44 px, foco visível, contraste AA, avisos anunciados, movimento reduzido.
5. **Arquivos envolvidos:** `ui/style.css`, todos os `.tsx`, `tests/e2e.cjs` (axe).
6. **Dependências:** Nenhuma.
7. **Lógica necessária:** axe roda em todas as telas do teste; o mapa é escondido do leitor e substituído por busca e listas.
8. **Interface relacionada:** Todas.
9. **Possíveis problemas:** Nunca testado com NVDA, VoiceOver ou TalkBack.
10. **Critérios para considerar concluído:** Uma partida de 12 meses jogada só com leitor de tela.

<a id="s82"></a>
### S82. Música

1. **Nome:** Música. Prioridade do que falta: P2.
2. **Objetivo:** Dar clima sem cansar.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Três faixas originais; guerra troca a trilha; silêncio de 7 s entre faixas.
5. **Arquivos envolvidos:** `ui/sound.ts`, `public/data/audio`, `tools/build-audio.py`.
6. **Dependências:** Loja, preferências.
7. **Lógica necessária:** Detalhes em AUDIO.md.
8. **Interface relacionada:** Ajustes.
9. **Possíveis problemas:** Só três faixas; partida longa repete. Ninguém avaliou de ouvido além do dono.
10. **Critérios para considerar concluído:** Cinco faixas ou mais; nenhuma reclamação de repetição em 60 minutos.

<a id="s83"></a>
### S83. Efeitos sonoros

1. **Nome:** Efeitos sonoros. Prioridade do que falta: P2.
2. **Objetivo:** Confirmar com o ouvido.
3. **Estado atual:** Parcial.
4. **Funcionamento esperado:** 11 efeitos num arquivo só; no máximo um por mudança.
5. **Arquivos envolvidos:** `ui/sound.ts`, `data/efeitos.json`.
6. **Dependências:** Loja.
7. **Lógica necessária:** Compara o antes e o depois e toca o mais importante.
8. **Interface relacionada:** Nenhuma.
9. **Possíveis problemas:** F-07: "obra" ou "moeda" sai por pedaço de palavra no aviso. Sem som para abrir painel, ajustar orçamento, fundar nação, subir degrau.
10. **Critérios para considerar concluído:** Cada ação informa o próprio som; lista de AUDIO.md completa.


## J. Produção

<a id="s84"></a>
### S84. Ferramentas de dados

1. **Nome:** Ferramentas de dados. Prioridade do que falta: P2.
2. **Objetivo:** Refazer mapa, países, bandeiras, relevo e áudio a partir da fonte.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Scripts separados por assunto, rodados por `npm run data`.
5. **Arquivos envolvidos:** `tools/build-*.mjs`, `build-*.py`, `curated.mjs`, `fit-provinces.mjs`, `projection.mjs`, `download.sh`.
6. **Dependências:** Node, Python, fluidsynth, ffmpeg.
7. **Lógica necessária:** Entrada em `raw/` (fora do git), saída versionada.
8. **Interface relacionada:** Nenhuma.
9. **Possíveis problemas:** Exige cinco programas externos sem versão anotada.
10. **Critérios para considerar concluído:** Um arquivo lista versões; rodar duas vezes dá o mesmo resultado.

<a id="s85"></a>
### S85. Robôs de equilíbrio e de brechas

1. **Nome:** Robôs de equilíbrio e de brechas. Prioridade do que falta: P1.
2. **Objetivo:** Achar regra quebrada antes das pessoas.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** `balance` joga para vencer, `invariants` ao acaso, `brechas` trapaceia, `farm` acumula.
5. **Arquivos envolvidos:** `tools/*.ts`.
6. **Dependências:** Regras puras.
7. **Lógica necessária:** Usam as mesmas ações do jogador.
8. **Interface relacionada:** Saída em texto.
9. **Possíveis problemas:** Não rodam sozinhos. Foram eles que acharam F-04.
10. **Critérios para considerar concluído:** Rodada curta a cada envio e longa por semana.

<a id="s86"></a>
### S86. Testes

1. **Nome:** Testes. Prioridade do que falta: P0.
2. **Objetivo:** Impedir que o que funciona quebre.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** 168 testes de regra e mais de 690 conferências no navegador, em 4 tamanhos de tela.
5. **Arquivos envolvidos:** `tests/*.test.ts`, `tests/e2e.cjs`.
6. **Dependências:** vitest, Playwright, axe.
7. **Lógica necessária:** Estratégia em TESTES.md.
8. **Interface relacionada:** Nenhuma.
9. **Possíveis problemas:** F-10: teste de navegador não roda na publicação e depende de Playwright instalado fora do projeto.
10. **Critérios para considerar concluído:** Publicação só acontece com regra e navegador verdes.

<a id="s87"></a>
### S87. Publicação

1. **Nome:** Publicação. Prioridade do que falta: P1.
2. **Objetivo:** Pôr a versão nova no ar com um envio.
3. **Estado atual:** Implementado.
4. **Funcionamento esperado:** Envio a `main` testa regras, compila e publica no GitHub Pages.
5. **Arquivos envolvidos:** `.github/workflows/pages.yml`.
6. **Dependências:** Testes.
7. **Lógica necessária:** Instala, testa, compila, publica.
8. **Interface relacionada:** Nenhuma.
9. **Possíveis problemas:** Sem conferência depois de publicar e sem forma escrita de voltar à versão anterior.
10. **Critérios para considerar concluído:** Conferência automática do site publicado e volta em um comando.


## O que não existe
Conferido no código. Nada aqui deve ser descrito como pronto.

| Sistema | Situação | Decisão |
|---|---|---|
| Personagem andando, corrida, pulo, sprites animados, inventário | Não existe | Não se aplica: é estratégia em mapa. O equivalente é a câmera (S54 e S55) |
| Colisão física | Não existe | Não se aplica. O equivalente é descobrir o país sob o toque (S59) |
| Fases ou salas para trocar | Não existe | Não se aplica: há um mundo só. O equivalente é a troca de tela |
| Instalar no celular e jogar sem internet | Não existe | Planejado, P1, fase 6 |
| Arquivo de partida para baixar | Não existe (só texto) | Planejado, P1, fase 1 |
| Conferência automática de estilo de código | Não existe | Planejado, P1, fase 2 |
| Teste de navegador na publicação | Não existe | Planejado, P0, fase 2 |
| Registro de erros de quem joga | Não existe | P2: só no aparelho, sem enviar nada |
| Vibração do celular | Não existe | P3 |
| Outro idioma | Não existe | P3; a fase 4 prepara |
| Salvar na nuvem, conta, ranking | Não existe | P3; exige servidor e decisão do dono |
| Mais de um jogador | Não existe | Fora do plano |
| Cenários de época | Não existe | Fora do plano, a pedido do dono |
