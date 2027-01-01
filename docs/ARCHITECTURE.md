# Arquitetura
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
## Estado
`Game = { s, d }`. `s` (`GameState`) é tudo o que se salva; `d` (`Derived`) é calculado de `s` por `derive` e nunca é salvo. Ações alteram `s`; a store recalcula `d` e avisa React e mapa.

## Ciclo do mês (`core/turn.ts`)
Recursos, economia, relações, influência, guerras, estabilidade, política interna, IA, vitória. As decisões da IA valem no mês seguinte. O estado do sorteio fica no salvamento: mesma semente e mesmas ordens dão o mesmo mundo. O salvamento guarda 9 algarismos: carregar pode divergir de continuar direto depois de muitas dezenas de meses.

## Mapa
Phaser compõe três camadas: relevo (imagem), política (Canvas 2D em textura) e efeitos (rotas, aviões, fumaça). A camada política cobre 1,3 vez a tela e só é redesenhada quando a câmera para ou o estado muda; durante o gesto, a textura é apenas movida e escalada. Acima de 1,6x usa a topologia detalhada, carregada depois da mundial. Câmera e gestos são próprios; a entrada do Phaser fica desligada.

O mapa não tem borda: repete a cada `TILE` (4096 por 2352, com 300 de oceano entre o sul e o Ártico). A câmera anda sem limite e `copies()` diz quais cópias do mundo aparecem; elas usam as mesmas texturas. De longe, a camada política guarda o mundo inteiro e arrastar não redesenha; de perto, é redesenhada pouco antes de faltar, com a sobra virada para o lado do movimento. Distância entre dois pontos passa por `nearby()`, que escolhe o lado mais curto; foco e toque já tratam das cópias (`cam.copy`, `hitAround`).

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

## Desempenho medido (contêiner, sem GPU)
Mês: mediana 81 ms, máximo 139 ms no navegador (versão 0.1); 35 a 38 ms de simulação na 0.2. Redesenho político: 20 a 40 ms. Salvamento: 200 a 370 KB por posição. Ainda não medido em celular real.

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
