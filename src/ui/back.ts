// Botão voltar do celular e do navegador: desfaz o último passo na tela em vez de sair do jogo.
import { store } from './store';

export function startBack() {
  let armed = !!(history.state as { wd?: boolean } | null)?.wd;
  const arm = () => { if (!armed) try { history.pushState({ wd: true }, ''); armed = true; } catch { /* página embutida que não deixa */ } };
  // o navegador ignora entradas criadas sem toque do jogador: por isso arma no toque
  for (const e of ['click', 'keyup'] as const) addEventListener(e, () => { if (store.ui.phase === 'play' || store.ui.panel) arm(); });
  addEventListener('popstate', (e) => {
    if ((e.state as { wd?: boolean } | null)?.wd) { armed = true; return; } // avançou de novo
    armed = false; if (store.undo()) arm(); else if (store.ui.phase === 'play') store.toast('Toque em voltar de novo para sair');
  });
}
