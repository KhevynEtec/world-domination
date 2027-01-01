# Relatório completo de desenvolvimento
**World Domination 1.9.0.** Diagnóstico do que existe, do que falha e do caminho até a 2.0. Feito em 1º de janeiro de 2027 sobre o commit `31cf545`, sem alterar código. Este é o documento principal; os outros aprofundam cada assunto.

## Como usar este conjunto
| Quero saber | Documento |
|---|---|
| Estado, falhas, prioridades e regras de trabalho | este |
| O que é o jogo e como ele funciona | [GAME_DESIGN.md](GAME_DESIGN.md) |
| Como o código se organiza, conversa e cresce; mapa e coordenadas | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Cada sistema, com dez campos | [SISTEMAS.md](SISTEMAS.md) |
| Cada função, com arquivo e linha | [INDICE_DE_FUNCOES.md](INDICE_DE_FUNCOES.md) |
| Cores, letras, ícones, telas | [DIRECAO_DE_ARTE.md](DIRECAO_DE_ARTE.md) |
| Movimento, transições, sensação de jogo | [ANIMACOES.md](ANIMACOES.md) |
| Música, efeitos, volume, silêncio | [AUDIO.md](AUDIO.md) |
| Medidas, orçamento, memória, navegadores | [PERFORMANCE.md](PERFORMANCE.md) |
| Como testar e quando aprovar | [TESTES.md](TESTES.md) |
| Dez fases com tarefas pequenas | [ROADMAP.md](ROADMAP.md) |
| Fontes dos dados | [DATA_SOURCES.md](DATA_SOURCES.md) |

`ARCHITECTURE`, `GAME_DESIGN` e `PERFORMANCE` já existiam e foram ampliados em vez de ganhar um segundo arquivo em português: o projeto tem um documento por assunto.

**Primeiro dia de quem chega:** ler este arquivo até "Falhas"; "Conceito" em GAME_DESIGN; "Visão geral" e "Como uma ordem percorre o jogo" em ARCHITECTURE. Rodar `npm ci`, `npm run dev`, `npm test`. Jogar 20 minutos. Pegar a primeira tarefa aberta de ROADMAP.

---

## Resumo executivo
**1. Estado atual.** O jogo está pronto para jogar do começo ao fim e no ar. São 87 sistemas: 84 implementados e 3 parciais; destes 84, dois têm falha conhecida no próprio funcionamento. Os testes de regra passam todos (168). O que não existe está em lista própria, sem confusão com o que existe.

**2. Principais problemas.** O mais sério: um erro no meio do mês pode gravar uma partida estragada por cima da boa. Depois: partida importada com defeito é aceita e quebra o jogo; os testes de navegador não protegem a publicação; o código é difícil de ler; e ninguém além do dono testou num aparelho de verdade, até onde está registrado.

**3. O que falta construir.** Jogar sem internet, ícone e imagem do site, partida em arquivo, momentos fortes (vitória, derrota, virar o mês), dicas de cinco sistemas, mais sons e trilha, mais variedade de crises e objetivos.

**4. O que precisa ser corrigido.** As 17 falhas abaixo; quatro são P0.

**5. Ordem recomendada.** Partida a salvo → rede de proteção → pessoas e aparelhos → arquitetura → desempenho e primeira impressão → equilíbrio → arte e som → (expansões) → 2.0.

**6. Complexidade.** Pequena: 3. Média: 1, 2, 6, 7 e 10. Grande: 4, 5, 8 e 9. A fase 3 é pequena de fazer, mas depende de pessoas.

**7. Resultado esperado.** Um jogo que abre em segundos num celular simples, ensina sozinho, nunca perde uma partida, dá a cada país um caminho próprio e termina com uma história que dá vontade de contar.

---

## O que foi examinado
Leitura das regras, da loja, do mapa, do som e do movimento; leitura das demais telas pela estrutura, comentários e assinaturas; análise automática de todas as 606 importações; execução dos testes e dos robôs; medições no navegador; e experimentos que forçaram falhas numa cópia em memória.

**Limites deste diagnóstico:** não houve aparelho real, pessoa jogando, leitor de tela, Safari nem Firefox. Som foi conferido por medida, não por ouvido. Os painéis `panels.tsx`, `CountryPanel.tsx`, `war.tsx`, `council.tsx` e `ultimatum.tsx` não foram lidos linha por linha.

### Números
| Item | Valor |
|---|---|
| Código do jogo | 91 arquivos TypeScript, mais de 7.200 linhas |
| Linhas com mais de 200 caracteres | 933; a maior tem 2.022 |
| Histórico | 43 envios, da 0.1 à 1.9.0 |
| Conteúdo | 199 países, 635 províncias em 28 países, 32 nações e províncias formáveis, 32 decisões, 33 conquistas |
| Testes | 168 de regra; 4 partes de navegador em 4 tamanhos de tela |
| Pacotes com falha de segurança conhecida | 0 |
| Código baixado (gzip) | cerca de 510 KB, fora mapa, imagens e som |

### Tecnologias
| Peça | Versão | Por que está aqui | Cuidado |
|---|---|---|---|
| TypeScript | 7 | erro aparece antes de rodar | modo estrito ligado |
| Vite | 8 | abre rápido e compila | endereço relativo (`base: './'`) |
| React | 19 | telas e painéis | data e relógio escrevem fora dele |
| Phaser | **3.90.0, fixo** | junta as camadas do mapa na placa de vídeo | a 4 muda a forma de uso; só metade dele é usada. Trocar exige refazer `MapView` |
| topojson-client | 3 | contornos pequenos | |
| WebGL 2 próprio | | globo da abertura | sem ele, fica o mapa |
| Web Audio | | música e efeitos | começa só depois de um toque |
| vitest, Playwright, axe | | testes | Playwright ainda fica fora do projeto (F-10) |
| GitHub Pages | | site grátis | só arquivos, sem servidor |

### Pastas
```
.github/workflows  publicação automática
docs/              documentos
public/data/       contornos, imagens e som baixados pelo jogo
src/core           estado, dados, sorteio, mês, vitória, livro
src/economy        dinheiro, comércio, jazidas
src/politics       relações, conselho, espiões, grupos, rebeliões
src/military       força, guerra, ocupação, paz, ultimato, generais
src/ai             decisões dos países, coalizões, pressão
src/save           gravar, conferir, migrar
src/map            câmera, desenho, globo
src/ui             telas, loja, tutorial, som, movimento
src/data           dados gerados
tests/             regras e navegador
tools/             gerar dados, arte e som; robôs
AGENTS.md CLAUDE.md PRODUCT.md   como trabalhar, comandos, produto
```

## O que está bom e deve ser preservado
1. **Regras puras.** Nenhuma pasta de regra usa React, Phaser, navegador ou `Math.random`. Robôs e testes jogam o jogo verdadeiro.
2. **Recusa explicada.** Toda ação tem `canX`, e a tela usa a mesma função que a regra.
3. **Previsão honesta.** O resultado da paz é calculado numa cópia da partida, com a própria regra.
4. **Mapa que descansa.** Parado, não desenha quadro nenhum.
5. **Nada some da memória errada.** 60 painéis abertos e fechados não deixaram resto.
6. **Dado com origem.** Real, estimativa e valor de jogo aparecem diferentes.
7. **Salvar e carregar sem desvio** em 60 meses de teste, a partir de três momentos.

---

## Falhas
**Comprovada** quer dizer reproduzida; **medida**, com número; **lida**, vista no código e não provocada.

| Nº | Falha | Prova | Gravidade | Correção |
|---|---|---|---|---|
| F-01 | Erro no mês deixa a partida pela metade e ela é gravada | comprovada | **P0** | 1.1, 1.2 |
| F-02 | Partida importada com defeito é aceita | comprovada | **P0** | 1.3 |
| F-03 | Prever a paz troca o nome de país que virou nação | comprovada | P1 | 1.4 |
| F-04 | Espião fica em missão num país que acabou | comprovada por robô | P2 | 1.5 |
| F-05 | Fim do mês trava até 217 ms | medida | P1 | 5.1 a 5.3 |
| F-06 | Agir durante o mês obriga a concluí-lo de uma vez | lida | P2 | 5.5 |
| F-07 | Regras, livro e som reconhecem acontecimentos pelo texto | lida | P1 | 4.1, 4.2 |
| F-08 | Base depende do topo: 30 importações ao contrário e 2 ciclos | medida | P1 | 4.3, 4.4 |
| F-09 | Código denso, sem conferência de estilo | medida | P1 | 2.4, 4.5 |
| F-10 | Teste de navegador não roda ao publicar | lida | **P0** | 2.2, 2.3 |
| F-11 | Mapa que não carrega não tem botão de tentar de novo | lida | P1 | 6.1 |
| F-12 | Site sem ícone, descrição, imagem de compartilhamento nem uso sem internet | lida | P1 | 6.3, 6.4 |
| F-13 | Nunca testado com pessoas nem em aparelho real, segundo os registros | lida | **P0** | fase 3 |
| F-14 | Equilíbrio desigual: potência média não vence pela força; microestados com objetivos iguais | medida por robô | P1 | fase 7 |
| F-15 | 5 funções sem uso e números repetidos sem nome | medida | P2 | 4.8 |
| F-16 | Sem README, lista de mudanças nem licença | lida | P1 | 2.1 |
| F-17 | Erro fora das telas não avisa ninguém | lida | P1 | 1.8 |

### F-01: erro no meio do mês
**Como acontece.** O mês altera a partida no lugar, em fatias. Se uma regra falha, `Store.done` (`src/ui/store.ts`) avisa "Recarregue: o último mês está salvo" e para. A partida fica com o mês contado e metade das contas feitas. Quando a pessoa recarrega, a página é escondida e `App` chama `autosave(store.g.s, true)`, que grava **por cima da posição mais recente**.
**Experimento.** Mês 3 salvo, erro provocado. Antes de recarregar, a posição `auto0` estava no mês 3, boa. Depois de recarregar, estava no mês 4, estragada, e volta a falhar. Sobrou `auto1`, no mês 2, que a tela inicial não oferece como "Continuar".
**Quando pega alguém.** Só se houver um erro de regra. Já houve um (obra presa, corrigido na 1.2.0). É raro e caro: perde a partida.

### F-02: partida importada
Vinte estragos, um por vez, numa partida do mês 40:
| Resultado | Casos |
|---|---|
| Aceita e **quebra o mês** (6) | perfil desconhecido; equipamento desconhecido na fila; país inexistente em influência, em investimento e em proposta; guerra sem ordem de tropa |
| Aceita e **espalha número inválido** (4) | nível militar 9 (197 países); lista de preços curta (170); integração ausente (1); economia inicial ausente (2) |
| Aceita e segue (10) | cansaço vazio, influência em texto, tipo de tratado desconhecido, entre outros |
Alcance: quem edita o texto, copia pela metade sem quebrar o formato, ou importa de uma versão com defeito. Somado à F-01, uma partida assim contamina o salvamento.

### F-03: nome que volta atrás
`derive` (`src/core/game.ts`) preenche um registro global de nomes. A previsão da paz chama `derive` numa cópia em que o país já foi anexado, e o nome da nação some da tela. Experimento: "Províncias Unidas do Prata" virou "Argentina" depois da previsão e só voltou no cálculo seguinte.

### F-04: espião esquecido
Os espiões são conferidos antes de ultimatos e pazes. Se o alvo deixa de existir depois, no mesmo mês, a missão continua na lista até o mês seguinte e some sem aviso. Visto com o Suriname no mês 36.

### F-05 e F-06: travadas
Com o processador 4× mais lento, a maior tarefa do mês foi de 127 ms no celular e 217 no notebook; a meta é 150. A medição cobriu só o começo da partida. Uma ordem dada no meio das fatias chama `finish()` e faz todo o resto de uma vez, o que piora com a partida velha.

### F-07: texto como identidade
Exemplos: a faixa de ultimato procura `Ultimato (aceito|abandonado)`; o resumo procura `Avanço … em`; o livro lê o começo das frases; a corrida evita repetir comparando a frase inteira; o som de obra casa com "bra". Trocar uma palavra quebra algo longe, sem erro. Também impede traduzir.

### F-08 e F-09: custo de mexer
`core` deveria ser a base e importa `politics` (15 vezes), `economy` (6), `military` (6) e `ai` (3). Linhas enormes escondem várias ideias e tornam cada diferença entre versões ilegível. O jogo não sofre; quem mantém, sim.

### F-15: limpeza
Sem uso: `originTerritories` (`core/game.ts`), `richCountry` (`economy/resources.ts`), `ultWith` (`military/ultimatum.ts`), `profileOf` e `isBusy` (`military/war.ts`). Sem nome: `27000` (três vezes em `victory.ts`), `40` em `internal.ts` e `39` em `App.tsx`, que repetem `B.PI_MAX`. Outras 87 funções estão liberadas para fora sem precisar.

Os documentos tinham dois números vencidos (31 decisões e 29 conquistas; são 32 e 33), já corrigidos.

---

## Jogo: implementado, parcial, inexistente
| Área | Implementado | Parcial | Não existe |
|---|---|---|---|
| Base | estado, mês, tempo, salvamento, dados | importar e exportar; erros | arquivo de partida, nuvem |
| Economia | tudo o que as regras descrevem | | |
| Guerra | frente, províncias, cerco, paz, ultimato, generais | | combate com unidades animadas |
| Política | tratados, conselho, espiões, doutrinas, grupos, rebeliões | | |
| Mapa | contínuo, sete modos, nomes, globo | | pedaços carregados por distância |
| Interface | painéis, voltar, tutorial, dicas, ajustes | | instalar, avisos em fila |
| Som | três faixas, 11 efeitos | efeitos por ação | sons de interface, ambiente |
| Movimento | catálogo de ANIMACOES.md | | virar o mês, vitória, derrota |
| Produção | testes, robôs, publicação | | estilo automático, teste de navegador ao publicar |

O pedido deste relatório citou itens de outro gênero: personagem, pulo, colisão, sprites, fases. **Não existem aqui e não devem ser criados**: o jogo é de estratégia em mapa. Cada documento diz qual é o equivalente, e DIRECAO_DE_ARTE.md já fixa o padrão caso entrem unidades animadas.

---

## Prioridades
- **P0, obrigatório:** sem isso alguém perde a partida, ou publicamos no escuro.
- **P1, próxima versão.**
- **P2, melhora a experiência.**
- **P3, pode esperar.**

| P0 | P1 | P2 | P3 |
|---|---|---|---|
| Voltar o mês em caso de erro (1.1, 1.2) | Nomes, erros, arquivo de partida (1.4, 1.6 a 1.8) | Espião sem alvo (1.5) | Mais províncias (9.1) |
| Conferir partida importada (1.3) | README e estilo (2.1, 2.4 a 2.9) | Ordem no meio do mês (5.5) | Livro em imagem (9.2) |
| Teste antes de publicar (2.2, 2.3) | Arquitetura (4.1 a 4.7) | Limpeza e catálogos (4.8, 4.9) | Desafio da semana (9.3) |
| Pessoas e aparelhos (fase 3) | Mapa em pedaços e fatias (5.1 a 5.3) | Qualidade que sobe, relógio (5.6, 5.7) | Outro idioma (9.4) |
| | Mapa que tenta de novo, cara do site, sem internet (6.1 a 6.4, 6.7) | Fila de avisos, painel, texto maior (6.5, 6.6, 6.8) | Nuvem (9.5) |
| | Equilíbrio e objetivos (7.1 a 7.3) | Crises, dificuldade, memória dos rivais (7.4 a 7.6) | Outra linha de execução (5.8) |
| | Segunda rodada e 2.0 (fase 10) | Arte, movimento e som (fase 8) | |

A prioridade por sistema está na lista de [SISTEMAS.md](SISTEMAS.md).

### O que depende de quê
```mermaid
flowchart TD
  A[1.3 Conferência por tabela] --> B[2.7 Partidas guardadas]
  B --> C[4.9 Catálogos por nome, formato 4]
  D[2.3 Teste antes de publicar] --> E[2.4 Formatação geral]
  E --> F[4.5 Dividir arquivos]
  G[2.5 Setas de importação] --> H[4.3 Pasta match]
  F --> I[5.2 Mapa em pedaços]
  J[4.1 Código do acontecimento] --> K[9.4 Outro idioma]
  J --> L[7.6 Rivais com memória]
  M[4.2 Som por intenção] --> N[8.6 Sons que faltam]
  O[3.2 Aparelhos reais] --> I
  O --> P[5.8 Outra linha de execução, se preciso]
  Q[3.3 Pessoas] --> R[7 Equilíbrio]
  Q --> S[6.7 Dicas que faltam]
```

---

## Regras obrigatórias de implementação
As de [AGENTS.md](../AGENTS.md) e `CLAUDE.md` continuam valendo. Para executar este plano, somam-se:

1. **Não quebrar o que funciona.** Antes de mexer, rode os testes do assunto; depois, todos.
2. **Não tirar sistema sem motivo escrito** e sem o dono concordar.
3. **Não criar o segundo de nada.** Procure no índice de funções. Uma loja, uma câmera, um modo de animar, um lugar para números de equilíbrio.
4. **Uma arquitetura só.** Mudou a estrutura? Mova o antigo na mesma tarefa. Nunca "novo" ao lado de "velho".
5. **Mover e mudar em envios separados.** Envio que move não altera comportamento.
6. **Regra igual, mundo igual.** Mudança que não é de regra precisa dar o mesmo mundo com a mesma semente.
7. **Nada provisório.** Solução temporária só com tarefa aberta e data de saída no roteiro.
8. **Visual pelas variáveis** de DIRECAO_DE_ARTE.md.
9. **Cada sistema com teste** e com o critério do campo 10 de SISTEMAS.md cumprido.
10. **Documento na mesma entrega.** O de um assunto só, sem copiar para outro.
11. **Formato da partida muda com migração** e com uma partida antiga de prova.
12. **Uma tarefa por vez, jogo sempre executável**, publicada quando verde.

## Erros a evitar
- Reescrever `political.ts` ou `war.ts` do zero. Dividir, mover, comparar.
- Pôr a simulação em outra linha de execução antes de resolver o envio do mapa: a travada medida está principalmente lá.
- Ajustar equilíbrio com uma semente só.
- Acrescentar sistema novo enquanto houver P0 aberto.
- Confiar no robô para dizer se é divertido.

## Próximo passo
Tarefa 1.1 de [ROADMAP.md](ROADMAP.md), com o experimento da F-01 transformado em teste. É pequena, não depende de nada e protege todas as pessoas que já jogam.
