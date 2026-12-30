# Regras do jogo
Os números vivem em `src/core/balance.ts`; aqui ficam as ideias.

## Partida
Mundo de janeiro de 2026, 199 países jogáveis, um mês por turno. Ninguém começa em guerra: conflitos reais viram relações muito baixas. Há carência de 18 meses antes de um vizinho atacar o jogador.

## Vitória (basta uma)
- **Militar:** controlar uma fatia do poder econômico mundial por 6 meses. Vassalos contam 75%.
- **Econômica:** sua economia somada à dos dependentes atinge a meta, com 14 países dependentes, por 12 meses. Dependência vem de comércio e investimento.
- **Diplomática:** chegar a 80 de mandato. O mandato cresce com votos de associados e aliados.

As metas militar e econômica crescem com o tamanho inicial do país, para que Luxemburgo e Estados Unidos tenham desafio próprio. Rivais avançam mais devagar, e o jogador vê a corrida.

## Economia
Impostos, comércio, retorno de investimentos e tributos pagam administração, forças, investimento público, gasto social, diplomacia, ocupação e juros. Quatro recursos: energia, alimentos, minerais, tecnologia. Déficit prejudica indústria, estabilidade ou preço de equipamentos, e se cobre com acordos comerciais. Dívida longa leva à austeridade.

## Militar
Não há recrutamento. Compram-se blindados, aviação, baterias e marinha, com prazo de entrega. Além da capacidade industrial, o que falta é importado com acréscimo. A guerra tem um avanço de -100 a 100, força alocada, postura, exaustão e aliados chamados. Termina por acordo (paz branca, reparações, vassalagem, anexação) ou rendição. Conquistar gera ameaça; ameaça alta forma coalizões.

## Diplomacia
Relação de -100 a 100 com fatores visíveis. Tratados: comércio, não agressão, aliança. Com 50 de influência e boa relação, um país vira Estado associado, que depois pode ser integrado sem guerra. Sanções, ajuda e quebra de tratado têm custo. Toda proposta mostra antes se seria aceita e por quê.

## Estabilidade
Depende de gasto social, crescimento, guerras, ocupação e escassez. Baixa, reduz receita e abre caminho a revoltas. Dilemas internos aparecem de tempos em tempos.

## IA
Cinco perfis: expansionista, equilibrado, econômico, diplomático, defensivo. Eles avaliam força relativa, relação, justificativa e risco; o sorteio só desempata ou atrasa.
