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
- Feito (0.9.1): câmera em órbita da Terra na tela inicial, com nomes dos países, também no celular.
- Feito (0.9.0): globo na tela inicial, visual de atlas antigo, conquista que pinta o mapa e nomes esticados sobre o território.
- Falta: teste em celular de verdade. Detalhe conhecido: emenda visível por menos de 1/3 de segundo em deslizes longos do mapa.

## Equilíbrio medido (robôs, `npm run balance`)
| Caminho | Resultado |
|---|---|
| Econômico | Brasil vence no mês 75 a 88; Estados Unidos no mês 73. Um robô mais agressivo fecha entre 67 e 72 |
| Parado (só avança o mês) | Perde para um rival entre os meses 204 e 263 (Brasil e Ucrânia, 0.4) |
| Diplomático | Brasil no mês 148 a 169 (0.4); Luxemburgo no mês 121 a 137 |
| Militar | Estados Unidos no mês 86 a 106; Brasil no mês 119 a 153 (0.8, 3 sementes); Nigéria em nenhuma até o mês 200 |

Poucas sementes por caso, e robôs não jogam como pessoas. País pequeno depende da diplomacia; a vitória militar ou econômica com ele ainda não foi demonstrada.

## Limites conhecidos
- Vitória econômica ainda é a mais rápida e quase sem oposição militar: rivais reagem com relação pior e sanções.
- Vaticano e Nauru não vencem por nenhum caminho nos testes; a escolha de país avisa.
- Anexar segue menos vantajoso que associar e integrar.

## A seguir
1. Testar em celular real (Safari e Chrome): desempenho, gestos, leitura.
2. Ajustar ritmo e dificuldade com partidas de verdade; opção de dificuldade.
3. Som e música, com controle de volume.
4. Regiões internas (estados e províncias) e conquista parcial.
5. Cenários e objetivos por país.
