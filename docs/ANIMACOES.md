# Animações e sensação de jogo
Todo movimento que existe, as regras de quem cria um novo e o que falta. Parte do [relatório completo](RELATORIO_COMPLETO_DESENVOLVIMENTO.md).

## Princípios
1. **A resposta vem antes do espetáculo.** O botão afunda na hora; a tela nova já responde enquanto a antiga sai.
2. **Movimento explica.** Painel que entra da direita volta pela direita. Número que subiu sobe.
3. **Curto no que se repete, longo no que é raro.** Passar o mês acontece 200 vezes; vencer, uma.
4. **Nada bloqueia.** Nenhuma animação impede o próximo toque, salvo a proteção contra toque duplo (350 ms).
5. **Tudo desliga.** Movimento reduzido no aparelho ou gráficos Leve.

## Medidas
| Nome | Valor | Uso |
|---|---|---|
| `--t1` | 0,12 s | reservado para resposta mínima |
| `--t2s` | 0,2 s | cor, borda, troca de conteúdo |
| `--t3` | 0,3 s | painel, resumo |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | entrada: rápida e pousa |
| saída | 0,09 a 0,18 s, `ease-in` | sempre mais curta que a entrada |

Só se anima **opacidade e transformação** (posição, escala). Nunca largura, altura, margem ou sombra. Exceções conhecidas: o foco do tutorial anima a própria caixa (largura e altura) por 0,32 s, e algumas barras aceitam transição de largura.

## Catálogo do que existe
### Interface (`ui/motion.css`, `ui/motion.ts`)
| Momento | O que acontece | Tempo |
|---|---|---|
| Painel entra | sobe 28 px (celular) ou vem do lado (computador) | 0,3 s |
| Painel sai | cópia parada desce e some | 0,17 s |
| Ir a outra tela / voltar | conteúdo entra 18 px da direita / da esquerda | 0,24 s |
| Painel muda de altura | desliza até o novo tamanho | 0,26 s |
| Início e barras da partida | sobem ou descem da borda | 0,42 s |
| Listas curtas | itens em sequência, 40 ms entre eles | 0,26 s cada |
| Botão apertado | encolhe a 96% na hora, solta devagar | 0 / 0,22 s |
| Ordem aceita | anel de latão sai do botão | 0,5 s |
| Ordem recusada | botão balança 5 px; aviso treme | 0,26 s |
| Aviso curto | desce 14 px; o visto é desenhado | 0,26 s; fica 3,6 s |
| Faixa grande | cruza a tela | 2,2 s |
| Número muda | desliza até o valor; diferença sobe e some | 0,48 s; 1,25 s |
| Barra cresce | da esquerda ao valor | 0,5 s |
| Aba ou botão escolhido | traço de latão cresce do meio | 0,26 s |
| Conquista | selo entra maior e recebe um reflexo | 0,5 s |
| Foco do tutorial | janela desliza até o alvo, borda pulsa | 0,32 s; 1,4 s |

### Mapa (`map/camera.ts`, `map/MapView.ts`, `map/political.ts`)
| Momento | O que acontece | Tempo |
|---|---|---|
| Ir a um país | câmera desliza e aproxima, contando os painéis | 0,65 s |
| Dois toques, botões + e − | aproxima ou afasta no ponto | 0,22 s |
| Soltar o arrasto | desliza e freia (cai a 37% a cada 0,26 s) | até parar |
| País escolhido | anel se abre | 0,7 s |
| Avanço na guerra | cor entra pela divisa | 1,5 s, até 4 juntas |
| Conquista | cor cobre o território | 2,4 s (0,56 em 4× e 8×) |
| Guerra em curso | rota corre, avião passa, fumaça sobe | contínuo, 15 a 30 quadros por segundo |

### Globo (`map/globe.ts`)
Órbita contínua; voo até o país escolhido, subindo antes de descer quando é longe; mergulho de 0,62 s que entrega o mapa.

## Como funciona por dentro
- **Saída sem atraso.** O React tira o elemento na hora. `leaving` faz uma cópia parada em `.ghosts`, que termina a animação e é apagada (em até 420 ms, mesmo se o navegador não avisar o fim). No máximo seis cópias ao mesmo tempo.
- **Interrupção.** Animação de câmera é cancelada por qualquer toque (`stop()`). Uma ordem no meio da onda de conquista não a interrompe; um novo mês a refaz a partir do estado real (`truth`). Número que muda durante o deslize recomeça de onde está.
- **Sincronia.** O estado muda primeiro, a animação conta depois. O mapa sabe o dono verdadeiro enquanto mostra o antigo; toque e ficha usam o verdadeiro.
- **Um laço só no mapa.** `tick` pede quadro apenas com movimento, onda ou guerra; parado, não desenha nada.

## Regras para criar
1. Tempo e curva novos entram em `motion.css`, com as variáveis. Nada de duração solta num componente.
2. Precisa de JavaScript? Use `el.animate` e pergunte `calm()` antes.
3. No mapa, nada novo por quadro sem medir: o orçamento de efeitos é 4 ms.
4. Toda animação com mais de 0,5 s pode ser interrompida ou ignorada.
5. Teste de navegador espera pelo estado (`__store.ui.busy`), nunca por tempo fixo.

## O que falta
Em ordem de valor. As tarefas estão na fase 8 de [ROADMAP.md](ROADMAP.md).

| Falta | Como deve ser | Onde | Custo máximo |
|---|---|---|---|
| **Passagem do mês** | a data vira como folha de calendário (0,35 s) e o saldo entra logo depois; em tempo corrido, só a data | `App.tsx` (`Top`), `motion.css` | 0 ms de regra; só opacidade e posição |
| **Vitória** | câmera afasta até o mundo (1,2 s), território do jogador acende, faixa, e só então a janela; toque pula | `App.tsx`, `MapView` | 60 quadros por segundo |
| **Derrota** | mapa perde cor em 0,8 s, silêncio curto, janela | idem | idem |
| **Subir de degrau de domínio** | selo com o nome do degrau e contorno do império por 1 s | `store.flash`, `dominion.tsx` | uma onda |
| **Fundar nação** | bandeira antiga dá lugar à nova, nome reescrito no mapa | `nations.tsx`, `political.ts` | um redesenho |
| **Sessão do conselho** | votos entram em blocos, barra cresce até o resultado (1,5 s, pode pular) | `council.tsx` | só interface |
| **Cerco, mar e ar** | anel que fecha; esteira de navio; passada de avião | `MapView.around`, `political.ts` | 4 ms por quadro |
| **Carregamento** | barra com o que está chegando e frase de ajuda; sem giro infinito | `App.tsx` | nenhum |
| **Arrastar o painel** | segue o dedo nos dois sentidos e decide pela velocidade | `App.tsx` (`Sheet`) | só transformação |

## Como aprovar
- Gravar a tela em 4× mais lento: nenhum quadro acima de 33 ms durante a animação.
- Ligar movimento reduzido: o mesmo resultado aparece sem movimento.
- Tocar no meio: a interface responde e nada fica preso na tela (`.ghosts` vazio depois de 0,5 s).
