# Testes e qualidade
O que já protege o jogo, o que falta e quando uma funcionalidade está aprovada. Parte do [relatório completo](RELATORIO_COMPLETO_DESENVOLVIMENTO.md). Como usar os robôs está em [ARCHITECTURE.md](ARCHITECTURE.md), "Verificação".

## Situação na 1.9.0
Rodado para este relatório, sem mudar o código:

| Verificação | Resultado |
|---|---|
| Tipos (`tsc --noEmit`) | sem erro |
| Regras (`npm test`) | 168 de 168 |
| Navegador, parte 4 | tudo certo. As partes 1, 2 e 3 (243, 145 e 305 conferências) passaram na entrega da 1.9.0, com o mesmo código |
| `invariants` (200 meses, três modos, uma semente) | nenhum estado impossível |
| `brechas` (40 meses, uma semente) | nenhum laço lucrativo; **1 contradição** (F-04) |
| Vulnerabilidades em pacotes (`npm audit`) | nenhuma |
| 20 partidas estragadas de propósito | 10 mal tratadas (F-02) |
| Erro forçado no meio do mês | partida boa sobrescrita (F-01) |

## Camadas
| Camada | Ferramenta | O que prova | Situação |
|---|---|---|---|
| Unidade | vitest | uma regra faz a conta certa | boa em regras; **nenhuma** em loja, guia, ponte e som |
| Integração | vitest | o mês inteiro, salvar e carregar, 199 países | boa |
| Funcional | Playwright | jogar de verdade: tocar, comprar, guerrear | boa, só Chromium |
| Visual | Playwright | nada cortado, sobreposto ou fora do tamanho de letra | confere medidas; **não compara imagens** |
| Acessibilidade | axe no navegador | contraste, nomes, papéis | boa no automático; sem leitor de tela real |
| Desempenho | Playwright e `desempenho.test.ts` | mapa parado não desenha, mês em fatias dá o mesmo resultado | parcial: sem limite de tempo que reprove |
| Compatibilidade | | Safari, Firefox, aparelho real | **não existe** |
| Regressão de regra | robôs | brecha antiga não volta | boa, mas manual |
| Equilíbrio | `balance` | cada caminho é possível | manual, poucas sementes |
| Experiência | pessoas | entende, gosta, volta | **não existe** |

## Estratégia
**A cada mudança (até 2 min):** tipos, regras em duas partes paralelas e o fluxo de navegador do assunto (`ONLY=<fluxo>`).
**A cada envio (automático, até 12 min):** tipos, estilo, regras, compilação, navegador completo em Chromium e um fluxo curto em WebKit e Firefox. Se algo falha, não publica.
**Toda semana (automático):** `invariants` com 6 sementes por modo, `brechas` com 3 sementes de 60 meses, `balance` com 6 sementes nos países da tabela de ROADMAP.md.
**A cada versão:** roteiro com pessoas, aparelhos reais e leitor de tela.

Partes do teste de navegador não rodam ao mesmo tempo na mesma máquina: já causou falsa reprovação por lentidão. Na automação, cada parte vai para uma máquina.

## Falhas que precisam de tela e teste
| Falha | Hoje | Deve ser |
|---|---|---|
| Erro no meio do mês | aviso; estado quebrado continua valendo | volta sozinho ao mês anterior e avisa; em repetição, oferece salvar cópia e recarregar |
| Erro de desenho | tela "Algo quebrou" com botão | igual, mais "copiar detalhes" |
| Erro fora do React | nada | mesma tela, uma vez |
| Mapa mundial não carrega | texto "recarregue" | botão "Tentar de novo" e três tentativas |
| Detalhe ou províncias não carregam | silêncio | tenta de novo ao voltar a internet |
| Sem espaço para salvar | aviso | aviso com atalho para apagar partidas |
| Armazenamento bloqueado | aviso a cada mês | um aviso só, no começo |
| Partida importada estragada | 10 de 20 casos passam | recusa com motivo ou conserta |
| Placa de vídeo perdida | redesenha ao voltar | igual, com teste |
| Duas abas com a mesma partida | uma grava por cima da outra | segunda aba avisa |

O último caso saiu da leitura do código (as duas usam as mesmas posições) e não foi reproduzido.

## Aprovação por tipo de funcionalidade
**Regra nova:** função pura; par `canX` e `X`; recusa em português; constante em `balance.ts`; teste do caso comum, do limite e de salvar no meio; `invariants` e `brechas` limpos; balanço com 2 sementes ou mais.
**Tela nova:** critérios de [DIRECAO_DE_ARTE.md](DIRECAO_DE_ARTE.md); fluxo no navegador; voltar funciona; axe limpo.
**Mapa:** três voltas em cada direção sem buraco; toque certo nas bordas; orçamento de [PERFORMANCE.md](PERFORMANCE.md).
**Animação e som:** seções "Como aprovar" de [ANIMACOES.md](ANIMACOES.md) e [AUDIO.md](AUDIO.md).
**Mudança de formato de partida:** `SAVE_VERSION`, migração e teste com uma partida real da versão anterior guardada em `tests/partidas/`.
**Dado novo:** fonte, ano e tipo; teste de quantidade e de valor fora da faixa.

Os critérios de cada sistema estão no campo 10 de [SISTEMAS.md](SISTEMAS.md).

## Roteiro com pessoas
**Quem:** 5 pessoas; ao menos 3 que nunca jogaram estratégia, 2 com celular simples, 1 com iPhone.
**Como:** 30 minutos, celular da própria pessoa, sem ajuda. Pedir que fale o que pensa. Anotar onde para por mais de 10 segundos.

| Tarefa | Aprovado quando |
|---|---|
| Abrir e começar uma partida | 5 de 5, em até 60 s |
| Terminar o tutorial | 4 de 5, sem perguntar nada |
| Dizer o que são os quatro números do alto | 4 de 5 |
| Fechar um acordo sem a dica | 4 de 5 |
| Ver um país longe e voltar para casa | 5 de 5 |
| Explicar por que a estabilidade caiu | 3 de 5 |
| Começar e terminar uma guerra | 3 de 5 |
| Dizer o que faria no próximo mês | 4 de 5 |
| Querer jogar de novo | 3 de 5 |

**Perguntas no fim:** O que foi mais chato? O que você não entendeu? O que esperava que acontecesse e não aconteceu? O som ajudou ou atrapalhou?

## Aparelhos e navegadores
| Alvo | Mínimo | Prioridade |
|---|---|---|
| Android simples (2 a 3 GB de memória), Chrome | nível Leve, metas de desempenho | P0 |
| Android intermediário, Chrome e Samsung Internet | nível médio | P0 |
| iPhone, Safari, duas versões mais recentes | tudo, inclusive som | P0 |
| PC e notebook sem placa de vídeo, Chrome ou Edge | 1366×768 | P0 |
| Firefox e Safari no computador | tudo | P1 |
| Tablet | sem sobra de espaço | P2 |

Conferir em cada um: abrir, girar a tela, atender uma ligação e voltar, economia de bateria, sem internet no meio, 30 minutos seguidos (calor e memória), teclado do sistema aberto na busca, gesto de voltar.
