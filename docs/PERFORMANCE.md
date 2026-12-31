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

Ainda fora da meta: a travada no notebook sem placa de vídeo (188 ms), quase toda no reenvio do mapa à tela.
