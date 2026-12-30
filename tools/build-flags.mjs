// Atlas único de bandeiras (flag-icons, MIT) -> public/data/flags.webp. 16 colunas de 96x72.
// Usa o Chromium do Playwright apenas como rasterizador.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { nationFlags } from './nation-flags.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const list = JSON.parse(fs.readFileSync('raw/tmp/flags.json'));
// Sem arte no pacote: versões simplificadas próprias
const OWN = {
  SOL: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72"><path fill="#00843d" d="M0 0h96v24H0z"/><path fill="#fff" d="M0 24h96v24H0z"/><path fill="#d01c2e" d="M0 48h96v24H0z"/><path d="M48 27l2.4 6.6h7l-5.6 4.2 2 6.8-5.8-4-5.8 4 2-6.8-5.6-4.2h7z"/></svg>',
  CYN: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72"><path fill="#fff" d="M0 0h96v72H0z"/><path fill="#e30a17" d="M0 8h96v7H0zM0 57h96v7H0z"/><circle cx="40" cy="36" r="14" fill="#e30a17"/><circle cx="44" cy="36" r="11" fill="#fff"/><path fill="#e30a17" d="M60 28l2 5.600h6l-4.800 3.600 1.800 5.800-5-3.500-5 3.500 1.800-5.800-4.800-3.600h6z"/></svg>',
};
const COLS = 16, w = 96, h = 72, idx = {}, imgs = [];
for (const [id, iso] of list) {
  const f = `node_modules/flag-icons/flags/4x3/${String(iso).toLowerCase()}.svg`;
  const svg = OWN[id] ?? (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null);
  if (!svg) { console.log('sem bandeira', id, iso); continue; }
  idx[id] = imgs.length; imgs.push('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'));
}
const fits = {}; for (const n of nationFlags()) { idx[n.id] = imgs.length; fits[imgs.length] = n.fit; imgs.push('data:image/svg+xml;base64,' + Buffer.from(n.svg).toString('base64')); }
const b = await pw.chromium.launch(); const p = await b.newPage({ offline: true }); // sem rede: nenhum arquivo consegue buscar nada
const out = await p.evaluate(async ({ imgs, fits, COLS, w, h }) => {
  const c = document.createElement('canvas'); c.width = COLS * w; c.height = Math.ceil(imgs.length / COLS) * h;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  await Promise.all(imgs.map(async (s, i) => { const im = new Image(); im.src = s; await im.decode(); const X = (i % COLS) * w, Y = Math.floor(i / COLS) * h, r = (im.naturalWidth || 4) / (im.naturalHeight || 3), f = fits[i]; if (!f) { im.width = w * 2; im.height = h * 2; } let dw = w, dh = h; if (f && f !== 'fill' && !Array.isArray(f)) { if (r > w / h) dw = h * r; else dh = w / r; } x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); if (Array.isArray(f)) x.drawImage(im, ...f, X, Y, w, h); else x.drawImage(im, f === 'min' ? X : X + (w - dw) / 2, Y + (h - dh) / 2, dw, dh); x.restore(); }));
  return c.toDataURL('image/webp', 0.86);
}, { imgs, fits, COLS, w, h });
await b.close();
fs.writeFileSync('public/data/flags.webp', Buffer.from(out.split(',')[1], 'base64'));
fs.writeFileSync('src/data/flags.json', JSON.stringify(idx));
console.log('bandeiras', imgs.length, Math.round(fs.statSync('public/data/flags.webp').size / 1024) + ' KB');
