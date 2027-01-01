# Desempenho
Meta: jogar bem em celular, PC e notebook fracos, com as mesmas regras e o mesmo resultado de partida.

## Metas
| O quê | Meta no aparelho fraco |
|---|---|
| Arrastar e dar zoom | 50 quadros por segundo ou mais |
| Mapa parado, sem guerra | nenhum quadro desenhado |
| Maior travada ao passar o mês | até 150 ms |
| Abrir até o mapa aparecer, a 1,6 Mbps | até 6 s |

## Plano
1. **Feito: mês mais leve.** Índices de líderes e investimentos (`clientsOf`, `investedBy`; quem altera chama `stir()`).
2. **Feito: mês em fatias.** `monthParts` cede a vez entre passos e países; `store.finish()` conclui o mês antes de qualquer ação do jogador, de salvar ou de esconder a aba.
3. **Feito: desenhar só com motivo.** `MapView.tick` marca o compasso no lugar do Phaser; `look()` evita redesenhar o mês em que nada visível mudou.
4. **Feito: qualidade que se ajusta.** `src/map/quality.ts`: três níveis, palpite inicial pelo aparelho, descida automática se atrasar, escolha manual em Ajustes.
5. **Feito: baixar menos.** Só as peças usadas do Phaser (`src/map/phaser.ts`); relevo e globo menores no nível Leve ou em conexão lenta.
6. A fazer, se a medição em aparelho real pedir: mês em outra linha de execução (Web Worker), mapa em pedaços e cache para jogar sem internet.

## Medições (1.2.0)
Navegador sem placa de vídeo, com o processador reduzido e rede de 1,6 Mbps. Servem para comparar versões; não são números de um aparelho específico.
| Medida | Celular fraco (6× mais lento), antes → depois | Notebook fraco (4× mais lento), antes → depois |
|---|---|---|
| Arrastar o mapa, quadros por segundo | 26 → 60 | 26 → 60 |
| Travada no fim do mês | ~650 ms → até 149 ms | até 299 ms → até 188 ms |
| Redesenhar o mapa | 183 → 83 ms | 112 → 101 ms |
| Mapa na tela | 8,8 → 5,9 s | 8,3 → 5,8 s |
| Baixado até o mapa | 1.219 → 840 KB | 1.219 → 840 KB |

Simulação sozinha, 3 partidas: média de 75 → 43 ms por mês, com o mesmo estado final.

Ainda fora da meta: a travada no notebook sem placa de vídeo, quase toda no reenvio do mapa à tela.

## Medições (1.9.0)
Contêiner sem placa de vídeo, processador 4× mais lento, rede local, Brasil, 4 primeiros meses. O método é mais curto que o da 1.2.0; não compare linha a linha.
| Medida | Celular 390×844 | Notebook 1366×768 |
|---|---|---|
| Maior travada por mês (4 meses) | 127, 107, 80, 120 ms | 186, 64, 93, **217 ms** |
| Memória de JavaScript, antes → na partida | 7 → 16 MB | 7 → 16 MB |
| Depois de abrir e fechar 60 painéis | 16 MB, mesmos 163 elementos e 221 ouvintes | igual |
| Gravar a partida | 13 ms | 10 ms |

Sem sinal de vazamento em 60 aberturas de painel. Não foi medida sessão longa.

**Mês sem tela** (Brasil, 240 meses, processador normal): média de 62 ms, pior de 104 ms, cerca de 200 fatias. A maior fatia levou 25,7 ms, quase o triplo do orçamento de 9.

**Tamanho da partida salva:** 137 KB no começo, 219 no mês 60, 281 no 120 e 432 no 240. O que cresce é o registro de acontecimentos (237 KB no fim), limitado a 2.500. Seis posições cheias somam uns 2,6 MB; os navegadores costumam dar cerca de 5.

**Pacote (gzip):**
| Arquivo | Comprimido | Conteúdo |
|---|---|---|
| `index.js` | 271 KB | regras, telas e dados dos países e das províncias |
| `MapView.js` | 143 KB | mapa e Phaser |
| `index.css` | 96 KB | estilo, com as fontes dentro |
| `globe.js` | 7 KB | globo |
| `public/data` | 3,3 MB de música, 1,2 MB de contornos e 1,3 MB de imagens, em parte sob demanda | |

## Orçamento
Limites para reprovar uma mudança. Aparelho fraco: processador 4× mais lento no teste; celular de 2 a 3 GB na mão.
| Item | Limite |
|---|---|
| Quadro ao arrastar | 20 ms em 95% dos quadros |
| Tarefa longa no fim do mês | 100 ms no celular, 150 no notebook |
| Fatia do mês | 12 ms |
| Efeitos de guerra | 4 ms por quadro |
| Redesenho do mapa | 50 ms |
| Resposta a um toque | 100 ms até algo mudar na tela |
| Memória de JavaScript, mês 240 | 60 MB |
| `index.js` + CSS + mapa, comprimidos | 550 KB (hoje 510) |
| Mapa parado | zero quadro |

## Como medir
1. `npm run build` e `npm run preview`.
2. Abrir com `#teste`: expõe `__store` e `__map` (`stats`, `frames`).
3. Processador 4× mais lento pelo protocolo do Chromium, três repetições, ficar com a mediana.
4. Medir nos meses 4, 60 e 200: a partida velha pesa mais. **Ainda não foi feito além do começo.**
5. Repetir num aparelho real; só esse número conta para dizer "está rápido".

## Cuidados por assunto
- **Memória:** quem liga ouvinte, intervalo ou quadro desliga no retorno do `useEffect` ou em `destroy()`. Conferido: câmera, mapa, globo, relógio, tutorial e foco fazem isso. Som, movimento e botão voltar ligam uma vez e valem pela vida da página.
- **Eventos:** gesto só guarda posição; o desenho acontece no quadro seguinte. Nenhum ouvinte de rolagem global.
- **Imagens:** WebP; versão menor no nível Leve e em rede lenta. Bandeiras num atlas só.
- **React:** data e barra do relógio escrevem direto no elemento, fora do React.
- **Navegadores:** pelo que o CSS e o JavaScript usam (`:has`, `inert`, `overflow: clip`), o mínimo estimado é Chrome 105, Safari 16 e Firefox 121. Só Chromium foi testado.

## Próximos passos
Na fase 5 de [ROADMAP.md](ROADMAP.md): medir meses tardios, mapa em pedaços, registro incremental e, só se ainda faltar, mês em outra linha de execução.
