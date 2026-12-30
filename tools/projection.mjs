// Projeção Miller em pixels de mundo (largura 4096), com corte no Estreito de Bering: Rússia e Fiji ficam inteiros.
export const LON0 = -168.3, W = 4096;
const merc = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * (lat * Math.PI) / 180));
const TOP = merc(84), K = W / (2 * Math.PI);
export const H = Math.round((TOP - merc(-58)) * K);
export const project = ([lon, lat]) => [((lon - LON0) * Math.PI / 180) * K, (TOP - merc(Math.max(-58, Math.min(84, lat)))) * K];
export const fixLon = (p) => {
  const mean = p[0].reduce((s, c) => s + c[0], 0) / p[0].length;
  return mean < LON0 ? p.map((r) => r.map(([x, y]) => [x + 360, y])) : p;
};
export const wrap = ([x, y]) => project([x < LON0 ? x + 360 : x, y]).map((v) => +v.toFixed(1));
