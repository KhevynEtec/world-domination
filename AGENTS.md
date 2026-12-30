# Como trabalhar neste projeto
Os papéis abaixo dividem responsabilidade, não arquivos trancados. Quem muda uma regra confere o efeito nos outros.

| Papel | Cuida de | Confere antes de entregar |
|---|---|---|
| Geografia e mapa | `tools/`, `src/map`, `src/data` | 199 países, nenhuma geometria nula, vizinhanças, leitura em zoom baixo e alto |
| Economia | `src/economy` | nenhum país começa quebrado; `npm run balance` no caminho `eco` |
| Militar | `src/military` | guerra tem custo econômico e político; caminho `mil` |
| Diplomacia e IA | `src/politics`, `src/ai` | decisões explicáveis por fatores; caminho `dip`; mundo ativo sem um rival disparar |
| Interface e qualidade | `src/ui`, `tests` | `npm test` e `npm run e2e` limpos; telas vistas de fato, não só testadas |

## Regras
1. Etapas pequenas; o jogo fica executável ao fim de cada uma.
2. Uma função só está pronta quando está integrada, testada e utilizável no celular.
3. Não trocar sistema que funciona por protótipo mais simples sem autorização.
4. Constantes de equilíbrio ficam em `src/core/balance.ts`. Mudou uma, rode o balanço com ao menos 2 sementes.
5. Cada assunto tem um documento só. Atualize-o na mesma mudança, sem copiar conteúdo entre documentos.
6. Textos de tela: português direto, artigos dos países por `src/core/text.ts`.
