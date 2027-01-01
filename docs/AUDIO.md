# Áudio e imersão
O que toca, quando, e como acrescentar. Parte do [relatório completo](RELATORIO_COMPLETO_DESENVOLVIMENTO.md).

## Como funciona hoje
`src/ui/sound.ts` ouve a loja e não é chamado por nenhuma tela. A cada mudança, compara o antes e o depois e escolhe **no máximo um efeito**, o mais importante.

```mermaid
flowchart LR
  L[Loja mudou] --> C{Compara antes e depois}
  C --> E[Um efeito]
  C --> M[Faixa do momento]
  E --> VE[Volume de efeitos]
  M --> VM[Volume de música]
  VE --> S[Saída]
  VM --> S
  E -. guerra, conquista, vitória e perda abaixam a música .-> VM
```

- **Começo:** só depois do primeiro toque ou tecla (regra dos navegadores).
- **Volume:** música e efeitos de 0 a 10, em curva (`(v/10)^1,6`), e silenciar tudo. Padrão: 5 e 7.
- **Silêncio:** 7 s entre faixas em paz, 1,5 s em guerra. Aba escondida suspende tudo.
- **Rede:** cada faixa só é baixada quando vai tocar. Música em zero não baixa nada.
- **Falha:** depois de algumas tentativas, desiste sem avisar; o jogo segue mudo.

## Músicas
Compostas para o jogo e geradas por `tools/build-audio.py`. Todas a cerca de 96 kbit/s.

| Faixa | Quando | Duração | Tamanho |
|---|---|---|---|
| `mapas` | abertura e paz | 1 min 35 s | 1,14 MB |
| `comercio` | paz, alternando | 1 min 40 s | 1,21 MB |
| `guerra` | guerra do jogador | 1 min 18 s | 0,94 MB |

## Efeitos
Um arquivo só (31 s, 313 KB), com posições em `src/data/efeitos.json`, para não haver atraso no primeiro uso.

| Efeito | Quando | Abaixa a música |
|---|---|---|
| `guerra` | entrou numa guerra | sim |
| `conquista` | ganhou território | sim |
| `perda` | perdeu território, guerra ou partida | sim |
| `vitoria` | venceu a partida | sim |
| `acordo` | tratado ou fim de guerra | |
| `aviso` | proposta ou ultimato novo | |
| `avanco` / `mes` | mês passou, em guerra / em paz | |
| `obra` / `moeda` | ordem aceita | |
| `toque` | ordem recusada | |

**Ordem de importância:** fim de partida, guerra, conquista, perda, fim de guerra, acordo, proposta, mês, ordem.

## Problemas
1. **`obra` ou `moeda` sai por pedaço de palavra** no texto do aviso (`/ompra|nvesti|bra|xplora|ndústria|nidade/`). Mudar uma frase muda o som; "bra" também casa com "lembrar" e "quebrado". É a falha F-07.
2. Três faixas cansam numa sessão de uma hora.
3. Ações importantes em silêncio próprio: fundar nação, subir de degrau, votação, rebelião, conquista de medalha.
4. Ninguém conferiu em fone, caixa pequena de celular e iPhone no modo silencioso.

## Plano
| Passo | Como | Arquivos |
|---|---|---|
| Som por intenção | `store.act(f, ok, som)` recebe o nome do efeito; sem nome, `moeda`. Some o teste por texto | `store.ts`, `sound.ts` e quem chama `act` |
| Sons de interface | 4 novos, com até 0,15 s: abrir, fechar, ajustar, virar página. Volume a 40% dos outros e opção própria em Ajustes | `build-audio.py`, `efeitos.json`, `sound.ts`, `settings.tsx` |
| Sons de momento | nação fundada, degrau, medalha, votação, rebelião | idem |
| Mais trilha | duas faixas de paz e uma de tensão, para ultimato e coalizão | `build-audio.py`, `sound.ts` (`score`) |
| Ambiente | mar e vento bem baixos conforme o zoom; **só depois de testar com pessoas** se agrada | `sound.ts` |

**Som de movimento:** arrastar o mapa não faz som, de propósito. É o gesto mais repetido do jogo; som nele cansa em minutos.

## Regras
- Um efeito por mudança. Dois sons juntos viram ruído.
- Nada dura mais que a animação que acompanha, salvo `guerra`, `conquista`, `perda` e `vitoria`.
- Todo som tem sinal visual igual: ninguém perde informação com o volume em zero.
- Som novo é composto para o jogo ou tem licença livre anotada em [DATA_SOURCES.md](DATA_SOURCES.md).

## Como aprovar
Teste de navegador confere faixa certa por momento, um efeito por mudança e silêncio com a aba escondida. Uma pessoa confere: 30 minutos de jogo em fone e em caixa de celular, nenhum pico incômodo, nenhum efeito atrasado mais de 0,1 s do que se vê.
