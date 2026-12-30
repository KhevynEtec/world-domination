# World Domination
Jogo de estratégia geopolítica por turnos mensais ou em tempo corrido com pausa, em português, celular primeiro. TypeScript, Vite, React 19, Phaser 3.90.0 (fixo: a 4 muda a API).

Leia antes de mexer: [AGENTS.md](AGENTS.md) (como trabalhar), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (onde fica cada coisa), [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) (regras), [docs/ROADMAP.md](docs/ROADMAP.md) (estado e próximos passos), [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

## Comandos
- `npm run dev` · `npm run build` · `npm run preview` (porta 4173)
- `npm test`: regras (vitest)
- `npm run e2e`: navegador, com build e preview no ar (`PART=1` e `PART=2` dividem a bateria; 4 tamanhos de tela, toque, teclado, axe)
- `npm run balance -- <sementes> <meses> <filtro>`: partidas automáticas, ex.: `2 220 BRAmil`
- `python3 tools/build-audio.py`: regrava trilha e efeitos (precisa de fluidsynth e ffmpeg)
- `sh tools/download.sh && npm run data`: refaz mapa, países e bandeiras (só ao mudar dados)

## Regras que não se quebram
- `src/core`, `economy`, `politics`, `military`, `ai` não importam React, Phaser nem DOM. Nada de `Math.random` ali: use `rand(s)`.
- `src/map` não importa regras. Recebe um `MapModel` pronto de `src/ui/bridge.ts`.
- Toda ação tem par `canX` (motivo da recusa em português ou `null`) e `X`. A interface mostra o motivo, nunca esconde.
- Dono atual (`state.t[id].owner`) é separado da identidade original do território.
- Mudou o formato de `GameState`? Suba `SAVE_VERSION` e escreva a migração em `src/save/save.ts`.
- Dado real leva fonte e ano; estimativa e valor de jogo aparecem marcados na tela.
