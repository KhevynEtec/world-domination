// Números em português, sem depender de React.
export const nf = (v: number, d = 0) => v.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });
export const sgn = (v: number, d = 0) => (Math.abs(v) < 0.5 / 10 ** d ? nf(0, d) : (v > 0 ? '+' : '−') + nf(Math.abs(v), d));
