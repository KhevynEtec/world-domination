# Fontes de dados
| Dado | Fonte | Data | Licença |
|---|---|---|---|
| Fronteiras, territórios, cidades | Natural Earth (1:50 mi e 1:10 mi) | versão do repositório `nvkelso/natural-earth-vector` ao baixar | domínio público |
| Províncias (635, em 28 países) | Natural Earth admin-1 1:50 mi (9 países) e 1:10 mi (19); França, Reino Unido, Itália e Espanha por região; Turquia, Japão e Nigéria agrupados em regiões; capitais da lista de cidades 1:10 mi, com parte corrigida à mão; vizinhança, litoral e fronteiras calculados da geometria; peso econômico **estimado** pela população das cidades | idem | domínio público |
| Música e efeitos | Composição própria em `tools/build-audio.py`, tocada com o banco de sons FluidR3 GM (Frank Wen) | 2026 | música do projeto; banco de sons MIT |
| Relevo | Natural Earth II, 1:50 mi, recolorido | idem | domínio público |
| Globo do início | Natural Earth II em projeção equirretangular (`earth.webp`); luzes a partir da população das cidades do Natural Earth (`lights.webp`), brilho ilustrativo | idem | domínio público |
| PIB e população | Banco Mundial, via `datasets/gdp` e `datasets/population` | ano mais recente de cada país (2025 em 186 PIBs e 195 populações) | CC BY 4.0 |
| Bandeiras | flag-icons, reduzidas; Somalilândia e Chipre do Norte são versões simplificadas próprias | pacote npm | MIT |
| Bandeiras das nações formáveis | 11 do Wikimedia Commons, em domínio público (lista, página e SHA-1 em `tools/nation-flags/SOURCES.json`); Tchecoslováquia igual à tcheca (flag-icons); 20 desenhos próprios em `tools/nation-flags.mjs`. Destes, os históricos são simplificados (a Cisplatina segue a descrição verde, branco e verde com cruz e esfera armilar, de fonte secundária); Mali, África Oriental, União Sul-Americana, União Norte-Americana, Estados Unidos da Europa, Arábia, Indochina e Maphilindo são invenções do jogo | consulta em 30/12/2026 | domínio público / próprio |

O ano aparece ao lado de cada PIB e população na ficha do país. Dados mais antigos que 2024: 6 países com PIB oficial de 2011 a 2023.

**Estimativas de PIB:** Taiwan (2024), Coreia do Norte (2023), Somalilândia e Chipre do Norte (2013). **Valor de jogo:** Vaticano.
**Calculado:** área, a partir da geometria simplificada; difere da oficial.
**Valores de jogo, não medidas:** recursos, jazidas naturais (tipo e riqueza em `src/core/deposits.ts`, províncias em `src/core/hosts.ts`, tudo escolhido à mão), preços, forças militares, estabilidade, relações, votos, perfis e dificuldade.

## Fronteiras
Simplificadas da base Natural Earth, que retrata o controle de fato. Não expressam posição política nem reconhecimento de soberania. Taiwan, Kosovo, Palestina, Somalilândia e Chipre do Norte são jogáveis por esse critério.

Províncias seguem o mesmo critério (Crimeia e Sebastopol aparecem na Rússia, como o país no mapa). A Indonésia tem as 33 divisões da fonte; hoje são 38. A fonte trazia a Carélia dentro de Murmansk; `tools/build-provinces.mjs` separa as duas pelo contorno 1:10 mi e confere se a soma das áreas bate com a do país (tolerância de 2%).

Refazer: `sh tools/download.sh && npm run data`. Nomes, capitais, blocos e ajustes manuais ficam em `tools/curated.mjs`.
