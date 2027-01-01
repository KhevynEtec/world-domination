# Direção de arte
Como o jogo deve parecer e as medidas que mantêm essa aparência. Parte do [relatório completo](RELATORIO_COMPLETO_DESENVOLVIMENTO.md). Movimento fica em [ANIMACOES.md](ANIMACOES.md); som, em [AUDIO.md](AUDIO.md).

## A ideia
**Um gabinete de 1910 com o mundo aberto sobre a mesa.** O mapa é um atlas impresso. Os painéis são papel. O que fica por cima do mapa é nogueira e latão, como a borda de um instrumento. Dados são de 2026; só a aparência é antiga.

Três testes para qualquer peça nova:
1. Ela existiria impressa, gravada, costurada ou fundida em metal? Se só existiria num painel de empresa, está errada.
2. Dá para ler no sol, num celular de 360 px, sem aproximar?
3. Ela diz algo da partida? Enfeite sem informação fica fora.

## Cores
Todas vivem em variáveis no começo de `src/ui/style.css`. Os mesmos nomes mudam de valor conforme o material; componente novo usa o nome, nunca a cor.

| Variável | Uso | Papel (painéis) | Nogueira e latão (sobre o mapa) |
|---|---|---|---|
| `--pan` | fundo | `#ecdfc2` | `#241811` |
| `--el` | caixa em destaque | `#dfcfa9` | `#38271a` |
| `--fld` | campo de texto | `#f7eed8` | |
| `--tx` | texto | `#2a1c10` | `#f6e9cc` |
| `--t2` | texto de apoio | `#5a4630` | `#cdb68c` |
| `--bd` | borda de botão | `#8d7347` | `#a58548` |
| `--ln` | linha fina | `#c8b485` | `#5d452b` |
| `--trk` | trilho de barra | `#c4ae7c` | `#4a3524` |
| `--amb` | escolhido, atenção | `#7d500b` | `#e6b450` |
| `--teal` | bom, a favor | `#17594e` | `#86cdb6` |
| `--red` | ruim, contra | `#98230f` | `#f59a82` |
| `--btn` / `--btx` | botão principal e seu texto | `#6f1d16` / `#fbeecd` | `#e6b450` / `#1f1206` |
| `--sea` | mar e fundo da página | `#1a2629` | |

**Contraste medido** (texto sobre fundo; o mínimo AA é 4,5):

| Par | Papel | Nogueira |
|---|---|---|
| Texto | 12,5 | 14,4 |
| Apoio | 6,8 | 8,8 |
| Atenção | 5,3 | 9,1 |
| Bom | 6,2 | 9,4 |
| Ruim | 6,2 | 8,1 |
| Botão principal | 9,8 | 9,6 |

Atenção sobre caixa em destaque (`--amb` em `--el`) fica em cerca de 4,5, no limite: não use ali em letra menor que `--f3`.

### Cores do mapa
| Papel | Cor | Onde |
|---|---|---|
| Jogador | `#E0A21B` dourado | `COLORS` em `map/model.ts` |
| Quem segue o jogador | `#C98F2C` | idem |
| Aliado | `#1FA6A0` | idem |
| Inimigo | `#F2553D`, com listras | idem |
| Neutro | `#8A95A0` | idem |
| Selecionado | `#F4EFE4` | idem |
| Demais países | 14 tons terrosos, vizinhos nunca iguais | `PALETTE` em `ui/bridge.ts` |
| Jazidas | 10 cores próprias | `DEP` em `core/deposits.ts` |

**Regra:** cor nunca informa sozinha. Inimigo tem listra, guerra tem bandeira, número tem sinal, botão tem texto. Falta cumprir no modo Relações, que só usa tons entre vermelho e verde (tarefa 8.9 do roteiro).

## Letras
- **Old Standard TT** (700 e itálico 400): títulos, nomes no mapa, momentos fortes. É a voz de atlas.
- **Source Sans 3** (200 a 900, variável): todo o resto.
- As duas vão dentro do CSS, sem pedido à rede.

| Variável | Tamanho | Uso |
|---|---|---|
| `--f1` | 0,8 rem | rótulo de navegação, detalhe |
| `--f2` | 0,9 rem | apoio |
| `--f3` | 1 rem | texto |
| `--f4` | 1,15 rem | destaque, título de seção |
| `--f5` | 1,4 rem | título de painel |
| `--f6` | 1,9 a 2,8 rem | abertura |

Só esses seis; o teste de navegador recusa outro. Texto corrido tem até 62 caracteres por linha e altura 1,45. Número que muda usa algarismos de mesma largura (`tabular-nums`).

## Espaço, forma e camadas
- Alvo de toque: 44 px no mínimo; botão principal grande, 52; barra de baixo, 64; barra do alto, 56.
- Cantos: 2 a 4 px em metal e bandeira, 8 em botão, 14 no alto do painel. Peça nova não usa canto maior que 14, salvo a pílula de aviso no alto (22).
- Separação por linha fina e espaço. Sombra só onde o material pede; degradê, só no brilho da medalha.
- Ordem das camadas: mapa 1, globo 2, avisos sobre o mapa 3, painel 4, alto 5, navegação 6, janela de escolha 15, foco do tutorial 16, faixa grande 18, aviso curto 20, janela 30, cópias de saída 40. Peça nova entra numa dessas.

## Telas e larguras
| Situação | Comportamento |
|---|---|
| Celular em pé, 360 a 480 px | painel sobe de baixo; navegação embaixo |
| Celular deitado, até 520 px de altura | painel e navegação nas laterais |
| Computador, 900 px ou mais | painel lateral fixo; mapa sempre visível |
| Recortes do aparelho | `env(safe-area-inset-*)` em todas as barras |

O teste automático cobre quatro tamanhos. Aparelho dobrável e tela acima de 2560 px não foram vistos.

## Ícones e imagens
| Peça | Formato | Regra |
|---|---|---|
| Ícone de interface | SVG em código, 24×24 | traço 1,9, pontas redondas, sem preenchimento (`Icon` em `ui/bits.tsx`) |
| Jazida | silhueta 24×24 | preenchida, sem contorno; a mesma forma vai no mapa (`ui/icons.ts`) |
| Equipamento | silhueta 64×32 | preenchida, de perfil, virada para a direita |
| Bandeira | atlas WebP, célula 96×72, 16 por linha | posição em `data/flags.json`; 202 KB para todas |
| General | busto desenhado por código a partir do nome | tinta sobre papel, sem foto |
| Relevo | 4096 px (Leve e rede lenta: versão menor) | tom de papel, sem texto |
| Terra do globo | 4096 px, com versão menor | mesma fonte do relevo |

**Nome de arquivo:** minúsculas, sem acento, hífen entre palavras; versão menor termina em `-s`. Imagem final é WebP.

## Personagens, cenário e sprites
O jogo **não tem** personagem animado, cenário de fase nem folha de sprites, e isso é correto para o gênero. As peças que fazem esse papel são: bandeiras na frente (exércitos), aviões e navios em rota, generais (bustos) e o relevo.

Se um dia entrarem sprites de unidade, o padrão já fica definido, para não nascerem dois:
- Célula de 64×64, desenho em até 48×48, pé na linha 56, contorno de 2 px em `#2a1c10`.
- 4 direções desenhadas (baixo, lado, cima, lado espelhado pelo código).
- Parado, 2 quadros a 2 por segundo; andando, 6 a 10 por segundo; combate, 5 a 12 por segundo.
- Folha única `unidades.webp`, uma linha por ação, no máximo 2048 px de lado, com posições em `src/data/unidades.json`.
- Nome da ação: `blindado-andar-lado`.
- Só aparecem acima do zoom `NEAR` (4), onde hoje surgem as trincheiras.

## Padrão de qualidade
Uma tela está pronta quando:
1. Usa só variáveis de cor, os seis tamanhos e as camadas da lista.
2. Foi vista em 360×640, 390×844, 844×390 e 1366×768, com texto a 200%.
3. Tem os estados: vazio, normal, cheio, recusado com motivo, carregando (se houver).
4. Passa no axe e é usável só com teclado.
5. Alguém, sem explicação, diz o que ela mostra em 5 segundos.

## O que falta na arte
| Falta | Por quê | Tarefa |
|---|---|---|
| Ícone do site e imagem de compartilhamento | a aba aparece sem ícone e o link chega sem imagem | 6.3 |
| Cerco, mar e ar com desenho próprio | todo combate parece igual | 8.4 |
| Tela de vitória e de derrota com peso | fim de partida é só uma janela | 8.2 |
| Padrão visual no modo Relações | depende de cor | 8.9 |
| Retratos com mais variação | rostos parecidos em partida longa | 8.8 |
