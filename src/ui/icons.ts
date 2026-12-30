// Silhuetas próprias. Jazidas em 24×24 (também desenhadas no mapa) e equipamentos em 64×32. Preenchimento, sem contorno.
import type { Dep } from '../core/deposits';
import type { Eq } from '../core/types';
export const DEP_ICON: Record<Dep, string> = {
  pet: 'M12 2c4 5.2 6.5 8.7 6.5 12.4A6.5 6.5 0 0112 21a6.5 6.5 0 01-6.5-6.6C5.5 10.7 8 7.2 12 2z',
  gas: 'M12.5 1.5c.6 4 5.5 6 5.5 12a6 6 0 01-12 0c0-2.5 1.2-4 2.3-5.5.3 1.5 1 2.3 2 2.7C10 7.5 10.5 4 12.5 1.5zM12 13c-1.3 1.3-2 2.2-2 3.5a2 2 0 004 0c0-1.3-.7-2.2-2-3.5z',
  car: 'M3 15l4-8 6-3 6 4 2 7-4 5H7z M9 9l-2 5 5 3 5-3-2-5-3-1.5z',
  fer: 'M3 4h18v5h-6.5v6H21v5H3v-5h6.5V9H3z',
  cob: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 3.5a5.5 5.5 0 110 11 5.5 5.5 0 010-11zm0 3a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  lit: 'M9.5 2h5v2.5H18V22H6V4.5h3.5zM13 8l-4 6h2.5v4.5l4-6.5H13z',
  rar: 'M4 3h5v9a3 3 0 006 0V3h5v9a8 8 0 01-16 0zM4 3h5v3H4zM15 3h5v3h-5z',
  our: 'M8 5h8l2 6H6zM3.5 13h7l1.5 6H1.5zM13.5 13h7l2 6H12.5z',
  ter: 'M11 22V13C6.5 13 4 10.5 4 6c4.5 0 7 2 8 5 1-4 3.5-6.5 8-7 0 5-2.5 8.5-7 9v9z',
  mad: 'M12 2l5.5 7H15l4.5 6h-6v7h-3v-7h-6L9 9H6.5z',
};
export const EQ_ICON: Record<Eq, string> = {
  arm: 'M20 6h15l3 4h22v3H39v3h13l5 4-5 6H11l-6-6 3-4h9V9zM14 22a2 2 0 100 .1M22 22a2 2 0 100 .1M30 22a2 2 0 100 .1M38 22a2 2 0 100 .1M46 22a2 2 0 100 .1',
  air: 'M61 16l-9-2.5H40L26 3h-6l7 10.5H15L9 8H5l3 8-3 8h4l6-5.5h12L20 29h6l14-10.5h12z',
  bat: 'M6 21h50v4H6zM12 25h7a3.5 3.5 0 01-7 0zM27 25h7a3.5 3.5 0 01-7 0zM42 25h7a3.5 3.5 0 01-7 0zM44 13h9l3 6H44zM10 17L34 3l2.5 4L16 19h24v-4h2v5H9z',
  nav: 'M3 19h58l-6 9H10zM18 12h20v6H18zM25 6h7v5h-7zM28 1h1.5v5H28zM42 14h7v4h-7zM48 12h9v2h-9z',
};
