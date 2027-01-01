# Arquitetura
Onde fica cada coisa, como as partes conversam e como construir algo novo sem quebrar o resto. Falhas e plano em [RELATORIO_COMPLETO_DESENVOLVIMENTO.md](RELATORIO_COMPLETO_DESENVOLVIMENTO.md); cada sistema, em [SISTEMAS.md](SISTEMAS.md); cada função, em [INDICE_DE_FUNCOES.md](INDICE_DE_FUNCOES.md).

## Visão geral
```mermaid
flowchart TB
  subgraph Tela
    UI["ui: React, loja, som, movimento"]
    MAP["map: câmera, desenho, globo"]
  end
  subgraph Regras["Regras (TypeScript puro)"]
    AI["ai"]
    POL["politics"]
    MIL["military"]
    ECO["economy"]
    CORE["core: tipos, estado, dados"]
  end
  SAVE["save: LocalStorage"]
  UI -->|ordem| AI & POL & MIL & ECO
  UI -->|MapModel pronto| MAP
  MAP -->|toque: país, província| UI
  UI --> SAVE
  SAVE --> CORE
  AI --> POL & MIL & ECO
  POL & MIL & ECO --> CORE
```
As regras não conhecem tela, navegador nem relógio: por isso rodam iguais no jogo, nos testes e nos robôs. O mapa não conhece regras: recebe cores e posições prontas. A única ponte é `src/ui/bridge.ts`.

**Diferença entre o desenho e o código de hoje:** `turn.ts`, `newgame.ts`, `victory.ts`, `chronicle.ts` e `feats.ts` moram em `core`, mas comandam ou leem as camadas de cima (30 importações de baixo para cima). Há dois ciclos de importação: `victory ↔ economy ↔ resources ↔ politics ↔ world` e `book ↔ feats ↔ store`. Funciona, porque tudo é chamado depois de carregado, mas atrapalha mover e testar. Correção na fase 4 de [ROADMAP.md](ROADMAP.md).

## Pastas
```
src/core      tipos, estado, criação de partida, ciclo do mês, vitória, sorteio, textos
src/economy   receitas, despesas, comércio, investimento, indústria, compras
src/politics  relações, estabilidade, influência, tratados, sanções, revoltas, dilemas, nações
src/military  força, ultimatos, guerras, frentes, termos de paz, desfecho (`ending.ts`: decisão, previsão e resultado)
src/ai        decisões dos países, pressão sobre o jogador e catálogo de dilemas
src/save      LocalStorage, versão, migração, importação
src/map       câmera, geometria, desenho (não conhece regras)
src/ui        React, store e bridge.ts (simulação -> modelo do mapa)
src/data      países, territórios, vizinhanças, projeção (gerados por tools/)
public/data   topologia mundial e detalhada, relevo, bandeiras
```
## Como uma ordem percorre o jogo
```mermaid
sequenceDiagram
  participant P as Jogador
  participant T as Tela (React)
  participant L as Loja
  participant R as Regra
  participant M as Mapa
  P->>T: toca em "Declarar guerra"
  T->>L: act(g => declareWar(g, eu, alvo))
  L->>L: finish(): conclui o mês em andamento
  L->>R: executa
  R-->>L: null, ou motivo da recusa
  L->>L: recalcula d e compara guerras antes e depois
  L-->>T: nova versão, aviso e anel no botão
  L-->>M: modelo novo (bridge)
```
A tela já mostrou o motivo da recusa antes do toque, porque chamou `canDeclare` com os mesmos dados.

## Abertura do jogo
1. `index.html` carrega `ui/main.tsx`: liga movimento, botão voltar e som, e monta o React dentro de `Guard`.
2. A loja cria uma partida de exposição para a tela inicial. `App` monta `MapHost`, que baixa `MapView` à parte.
3. `MapView.load`: contornos do mundo, relevo e bandeiras em paralelo; depois Phaser, sem entrada e sem laço próprios.
4. Mapa na tela. Em segundo plano chegam o contorno detalhado e as províncias. O globo é baixado e cobre o mapa, que dorme.
5. "Governar": o globo mergulha, o mapa acorda e enquadra o país.

## Laços e relógios
| Laço | Onde | Roda quando |
|---|---|---|
| Quadro do mapa | `MapView.tick` | câmera mexendo, onda, guerra visível. Parado: nenhum |
| Quadro do globo | `Globe.frame` | tela inicial visível |
| Fatias do mês | `Store.slice` | mês em andamento: 9 ms de conta, 4 ms de folga |
| Relógio | `Clock` e `LiveDate` | tempo corrido, mesmo pausado |
| Foco do tutorial | `Spotlight` | enquanto a caixa está na tela |
Não existe laço fixo de atualização do mundo: a simulação só anda de mês em mês.

## Comunicação entre partes
| Canal | De → para | Uso |
|---|---|---|
| `store.sub` e versão | loja → React, som | algo mudou |
| `MapView.setModel` | tela → mapa | mundo mudou |
| `onSelect` | mapa → tela | país ou província tocados |
| `wd-focus` | loja → `App` | levar a câmera a um país |
| `wd-place` | tela → globo | espaço livre mudou |
| `quality.on` | qualidade → mapa | nível gráfico mudou |
| `event(g, ...)` | regra → registro | aconteceu algo para contar |
| `tally`, `motive`, `stir` | regra → estado | contagem, motivo de relação, índice vencido |
Canal novo só se nenhum desses servir.

## Erros
Regra devolve texto de recusa; nunca lança erro por jogada inválida. Erro de verdade: `Guard` cobre o desenho do React e `Store.done` cobre o mês. Leitura e escrita no armazenamento são sempre protegidas. O que falha hoje e o que deve acontecer está em [TESTES.md](TESTES.md), "Falhas que precisam de tela e teste".

## Onde as coisas ficam guardadas
| Chave no navegador | Conteúdo |
|---|---|
| `worlddom:auto0`, `auto1` | salvamento automático alternado |
| `worlddom:anterior` | última partida trocada por outra |
| `worlddom:1`, `2`, `3` | posições manuais |
| `worlddom:prefs`, `licoes`, `conquistas`, `livros` | preferências, dicas vistas, conquistas, estante |
| `wd-ensino2`, `wd-nivel` | tutorial visto; nível gráfico automático |

## Estado
`Game = { s, d }`. `s` (`GameState`) é tudo o que se salva; `d` (`Derived`) é calculado de `s` por `derive` e nunca é salvo. Ações alteram `s`; a store recalcula `d` e avisa React e mapa.

## Ciclo do mês (`core/turn.ts`)
```mermaid
flowchart LR
  A[mês + 1] --> B[recursos] --> C[economia] --> D[relações e influência] --> E[guerras e estabilidade]
  E --> F[rebeliões, grupos, decisões, crises] --> G[IA, um país por vez] --> H[nações, doutrinas, espiões, pressão]
  H --> I[ultimatos] --> J[conselho] --> K[vitória, foco, objetivos] --> L[propostas vencidas] --> M[registro]
```
`d` é refeito cinco vezes no caminho: no começo, depois da economia, antes dos ultimatos, antes e depois do conselho. As decisões da IA valem no mês seguinte. O estado do sorteio fica no salvamento: mesma semente e mesmas ordens dão o mesmo mundo. O salvamento guarda 9 algarismos: carregar pode divergir de continuar direto depois de muitas dezenas de meses.

## Mapa
### Coordenadas
| Espaço | Medida | Conversão |
|---|---|---|
| Geografia | longitude e latitude | só em `tools/projection.mjs` (Miller, corte em 168,3° O) e no globo (`lonOf`, `xOf`) |
| Mundo | 4096 × 2052; repete a cada `TILE`, 4096 × 2352 | `Camera.toWorld` |
| Tela | pontos do navegador | posição da câmera (`x`, `y`) no centro, zoom `z` |
| Textura | tela × nitidez (`dpr`) | `view.scale` em `MapView` |

### Camadas desenhadas
Phaser compõe três: relevo (imagem), política (Canvas 2D em textura) e efeitos (rotas, aviões, fumaça). A camada política cobre 1,3 vez a tela e só é redesenhada quando a câmera para ou o estado muda; durante o gesto, a textura é apenas movida e escalada. Acima de 1,6× usa a topologia detalhada, carregada depois da mundial. Câmera e gestos são próprios; a entrada do Phaser fica desligada.

### Mundo sem borda
O mapa repete a cada `TILE`, com 300 de oceano entre o sul e o Ártico. A câmera anda sem limite e `copies()` diz quais cópias do mundo aparecem; elas usam as mesmas texturas. De longe, a camada política guarda o mundo inteiro e arrastar não redesenha; de perto, é redesenhada pouco antes de faltar, com a sobra virada para o lado do movimento. Distância entre dois pontos passa por `nearby()`, que escolhe o lado mais curto; foco e toque já tratam das cópias (`cam.copy`, `hitAround`).

Nada é "gerado": não há conteúdo além do mundo real. Infinito, aqui, é poder girar sem parar.

### Toque
`Camera.onTap` → `hitAround` traz o ponto para o mundo original → `hit` testa caixas, depois o contorno exato, depois países pequenos a até 20 px → `tapped` decide se foi província → `onSelect`. Não há colisão física.

### Carregar e aliviar o que está longe
| Distância | O que é desenhado |
|---|---|
| Mundo inteiro | contorno simples, nomes grandes, textura única |
| Acima de 1,6× | contorno detalhado |
| País com 210 px ou mais | divisas das províncias |
| Zoom 4 ou mais (`NEAR`) | trincheiras, crateras |
País fora da janela não é desenhado (teste de caixa). Peso e limite por nível em `map/quality.ts`.

### Como acrescentar
- **Camada parada** (ex.: estradas): desenhe em `PoliticalLayer.draw`, com dados vindos do `MapModel`. Nunca importe regra.
- **Efeito que se mexe:** em `MapView`, dentro de `around()`, que repete por cópia do mundo. Meça: o orçamento é 4 ms por quadro.
- **Modo de mapa:** nome em `Mode` (`map/model.ts`), cor em `buildModel` (`ui/bridge.ts`), item na lista de camadas.
- **País novo dividido em províncias:** `tools/build-provinces.mjs`, depois `core/hosts.ts` para as jazidas.
- **Mapa maior ou outro mundo:** troque os arquivos de `public/data` e `src/data`; câmera e repetição só dependem de `projection.json`. Acima de uns 1.000 territórios, a camada política precisa virar pedaços (tarefa 5.2).

As barras sobre o mapa usam `--glass` (opacidade 0,996). Com barra totalmente opaca, o Chromium cortava a borda errada do canvas.

## Tempo corrido
`store.tick` (chamado por quadro em `src/ui/clock.tsx`) soma o tempo e chama o mesmo `next()` dos turnos. `hold()` diz por que o relógio espera. Preferências do aparelho ficam em `src/ui/prefs.ts`, fora do salvamento. Em 4× ou mais o mapa pula as animações.

## Desempenho
Ver `PERFORMANCE.md`. Regra de ouro: quem muda `patron` ou cria e apaga `invest` chama `stir()`, e nenhuma tela lê a partida no meio de `monthParts`.

## Ultimatos
`s.ults` é opcional no salvamento. `ultStep` roda depois da pressão, fecha o que perdeu o sentido e é o único que transforma ultimato em guerra ou acordo sem o jogador. O mapa recebe `tense` e desenha o traço em `MapView.tension`.

## Doutrinas, espiões e conquistas
Campos opcionais: `c[id].doct`, `spies`, `intel` e `proof` ('A>B' até o mês N), `did` (contagem do jogador, por `tally()`). `politics/doctrines.ts` só importa `core`, porque economia e força o consultam o tempo todo: efeito novo entra ali como função (`assault`, `commerce`, `dread`) ou com `has()`. `doctrineStep` e `spyStep` rodam depois da IA. Conquistas não ficam na partida: a loja chama `earn()` após cada ação e cada mês, e grava em `worlddom:conquistas`.

## Grupos e rebeliões
`politics/council.ts` guarda a pauta, as ordens, as regras em vigor e as últimas votações em `s.council` (opcional no save). `poll` calcula o voto de todos e é a mesma conta na tela, no mapa (modo `conselho`, só com o painel aberto) e na votação. As regras chegam aos outros módulos por `law(g, tipo, alvo)`, em `core/game.ts`; `councilStep` roda depois dos ultimatos.

`military/generals.ts` guarda em `s.gens` só os generais do jogador; o de cada rival sai da semente por `rival(g, c)`, sem ocupar o save. `command` roda antes dos combates (cobre frentes sem general) e `generalStep` depois (fama, ferimento, ambição), os dois dentro de `warStep`. A força passa por `lead`, as perdas por `losses` e o cansaço por `fatigue`. `core/names.ts` monta nomes inventados com `hash`, sem mexer no sorteio da partida. O livro lê os textos `Comando:`, `Fama`, `Luto:`, `Ambição`, `Levante` e `Homenagem`.

`core/chronicle.ts` escreve o livro da partida lendo `s.events`, `s.moves` e `s.hist`; não guarda nada no jogo e não usa sorteio. Ele reconhece os acontecimentos pelo começo do texto: quem mudar a redação de um `event(...)` confere `tests/livro.test.ts`. Quando `s.events` passa de 2.500, sai primeiro o que não é do jogador. Os livros prontos ficam em `livros` no armazenamento do aparelho (até 12) e são desenhados por `map/mini.ts` com os contornos já carregados.

`s.grp` (humor, promessa, esperas) nasce no primeiro mês, inclusive em partidas antigas; `s.rebels` some quando fica vazio. `groups.ts` só importa `core`, pelo mesmo motivo das doutrinas. `ASKS` só cresce no fim: a posição fica salva. Leia rebeliões por `rebels(g)`, que ignora as que perderam o sentido no meio do mês; `tidyRebels` limpa no fim. O mapa recebe `rebels` já com posição.

## Som
`src/ui/sound.ts` ouve a store, compara o antes e o depois e toca. Web Audio com ganho próprio, porque o iPhone ignora o volume de `<audio>`. Faixas em `public/data/audio`, baixadas só quando vão tocar; os efeitos são um arquivo só, com posições em `src/data/efeitos.json`.

## Salvamento
Duas posições automáticas alternam na mesma partida. Começar outra guarda a antiga em `anterior`. Fechar a aba regrava a mais recente, sem gastar a cópia de segurança.

## Interface
Painel em três alturas (`ui.size`: espiada, média, cheia). `next()` só abre o relatório quando há guerra, paz, dilema ou chamado; o resto fica no resumo (`ui.recap`).

- **Movimento** (`ui/motion.ts`, `ui/motion.css`): toda duração, curva e animação mora ali. A tela nova entra e responde na hora; quem sai vira uma cópia inerte em `.ghosts` (`ref={leaving}` no elemento). Só opacidade e deslocamento. Nada se move com movimento reduzido ou gráficos Leve (`calm()`).
- **Respostas:** `store.act` já chama `confirmed()` (anel no botão) ou `denied()` (balanço). `Num` desliza números; `Bar` desliza barras.
- **Caminho entre telas** (`store.ts`): `open` e `select` empilham, `nav` e `tap` começam de novo, `back` devolve painel, aba e rolagem. `useKept` guarda o estado de uma tela para a volta. `ui/back.ts` liga o botão voltar do aparelho.
- **Spotlight** (`ui/Spotlight.tsx`): recebe seletores e modo (`fazer`, `ver`, `livre`), segue o alvo quadro a quadro e posiciona a caixa. Não conhece o tutorial.
- **Tutorial:** `settle()` em `ui/guide.ts` decide o passo pelo que está na tela; `ui/Tutor.tsx` tem os textos da abertura; `ui/lessons.ts`, as dicas de primeira vez. Para ensinar algo novo, acrescente uma lição com um `data-g` no alvo.

## Verificação
`npx vite-node tools/invariants.ts 0 2 p` joga ao acaso por 200 meses e acusa estado impossível (modos: `n` só IA, `p` aleatório, `b` conquistador).

`npx vite-node tools/brechas.ts 0 3 60` tenta trapacear com todas as ações do jogador: laços que rendem de graça, focos cumpridos na hora e situações que se negam (espião em aliado, sanção contra associado). Toda regra que começa num mês e termina em outro precisa conferir de novo no fim se os dois países ainda estão na mesma situação. `CONTROLE=1` põe uma trapaça de propósito, que ele tem de acusar. Cada brecha achada vira um caso em `tests/brechas.test.ts`.

## Províncias
`src/core/provinces.ts` (ficha, por território) e `public/data/provinces.json` (formas, carregadas depois do mapa detalhado; sem elas o jogo segue). O mapa mostra as divisas quando o país passa de 210 px de largura e as recorta pelo contorno do país. A província tocada fica em `ui.prov`, fora da partida salva. 9 países usam a base 1:50 mi; os outros 19 vêm da 1:10 mi e são encaixados no contorno do mapa por `tools/fit-provinces.mjs`, que dá cada fresta à província mais próxima.

## Guerra animada
A onda do avanço (`wave`, `drawWave`) é desenhada numa tela à parte, de até 560 px, por 1,5 s e em até 3 guerras; o mapa parado só é refeito no fim. Com movimento reduzido, não há onda. As trincheiras entram na camada parada a partir do zoom `NEAR`, então não custam nada por quadro.

## Globo, nomes e conquista
- `src/map/globe.ts`: um shader WebGL 2 desenha Terra, atmosfera e noite; os nomes vão numa tela 2D por cima. A câmera orbita baixo seguindo a rota `WAY`. Carregado sob demanda por `src/ui/globe.tsx`, só na tela inicial, no computador e no celular; o mapa dorme por baixo (`MapView.sleep`). Nada é desenhado atrás dos painéis (`place`), e no celular a órbita roda a 30 quadros por segundo. Sem WebGL 2, fica o mapa. Com movimento reduzido, não gira nem voa. Aparelho lento recebe menos pixels.
- `src/map/names.ts`: eixo e curva do nome de cada país, a partir de pontos dentro do território; recalculado só quando a posse muda.
- Conquista: `MapView.setModel` compara a posse nova com a anterior e abre uma onda por novo dono (`PoliticalLayer.flood`). Durante a onda o mapa mostra o dono antigo; `truth` guarda o real. `jump()` troca de partida sem animar.
- Cores: `:root` é o papel; `.top, .nav, .strip…` redefinem os mesmos nomes para madeira e latão. Componente novo usa os nomes, nunca a cor direta.

## Publicação
`.github/workflows/pages.yml` testa, compila e publica no GitHub Pages a cada envio para `main`. Enquanto o Pages estiver desligado no repositório, ele não faz nada.

## Padrões do projeto
| Padrão | Onde | Como usar |
|---|---|---|
| Par `canX` e `X` | todas as regras | `canX` devolve o motivo ou `null`; `X` chama `canX` primeiro. Os dois na mesma função de regra |
| Conta com parcelas | `...Factors` | devolve a lista que a tela mostra; a soma é a regra |
| Previsão em cópia | `ending.peaceGame` | clonar `s`, aplicar, comparar |
| Campo opcional | `GameState` | partida antiga não tem; leia por função com valor padrão (`rebels(g)`, `roster(g)`) |
| Catálogo de dados | `FEATS`, `DILEMMAS`, `SPY`, `DOCTRINE` | novo item é só uma linha |
| Peça de tela pequena | `ui/bits.tsx` | `Flag`, `Icon`, `Stat`, `Bar`, `Num`, `Factors`, `Steps` antes de criar outra |

**Evitar código repetido:** procure no [índice de funções](INDICE_DE_FUNCOES.md) antes de escrever. Conta de regra repetida na tela é defeito: a tela chama a regra.

### Acrescentar uma regra, passo a passo
1. Constantes em `core/balance.ts`. Campo novo em `core/types.ts`, opcional se der.
2. Arquivo no assunto certo, com `canX`, `X` e, se agir todo mês, `xStep`.
3. `xStep` entra em `monthParts`, depois de tudo o que ele lê.
4. `event()` para contar; `tally()` se vale conquista.
5. `save.ts` confere o campo novo.
6. Tela com motivo da recusa; dica em `lessons.ts`.
7. Testes, `invariants`, `brechas`, e a ideia em GAME_DESIGN.md.

## Estrutura desejada
Mesmas pastas, com o que comanda o jogo separado do que é base. Mudança por etapas na fase 4, sempre movendo, nunca reescrevendo.
```
src/core       tipos, estado, sorteio, dados, textos: não importa mais ninguém
src/economy    + industry.ts e invest.ts saídos de economy.ts
src/politics   + trade.ts e relations.ts saídos de politics.ts; dilemmas.ts vem de ai
src/military   + battle.ts e peace.ts saídos de war.ts
src/ai
src/match      turn.ts, newgame.ts, victory.ts, feats.ts, chronicle.ts
src/save       save.ts (gravar) e schema.ts (conferir)
src/map        political.ts vira cores, divisas, rótulos e guerra
src/ui/store   index.ts, navegação, tempo, avisos
src/ui/panels  um arquivo por painel
src/ui/kit     bits, icons, motion, Spotlight, Sheet
```
Quem pode importar quem: `core` ← `economy`, `politics`, `military` ← `ai` ← `match` ← `save` ← `ui`. `map` só recebe da `ui`. Um teste lê as importações e reprova a seta errada (tarefa 2.5).
