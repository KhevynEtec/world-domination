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

## A seguir
1. Testar com pessoas em celular real (Safari e Chrome): desempenho, gestos, leitura, som.
2. Ajustar ritmo e dificuldade com o que elas contarem.
3. Conferir com mais sementes a guerra de potências médias depois do conselho (Turquia pela força: 1 de 6 na 1.7.0). A Nigéria pela força ainda não vence com robô.
4. Cenários de época (adiado a pedido).
