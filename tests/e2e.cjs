// Fluxos no navegador: node tests/e2e.cjs [url]. Exige `npm run build && npm run preview`.
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const fs = require('fs'), path = require('path'), URL = process.argv[2] || 'http://localhost:4173/', AXE = fs.readFileSync(path.join(__dirname, '../node_modules/axe-core/axe.min.js'), 'utf8');
let fails = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok    ' : 'FALHA ') + n + (c ? '' : ' ' + x)); if (!c) fails++; };
const axe = async (p, n) => { await p.evaluate(AXE); const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }).then((r) => r.violations.map((x) => x.id + ': ' + x.nodes.slice(0, 2).map((y) => y.target + ' ' + (y.any[0]?.message || '')).join(' | ')))); ok(`${n}: axe sem violações`, !v.length, v.join('\n        ')); };
const layout = async (p, n) => { const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth, small: [...document.querySelectorAll('button,select,input')].filter((b) => { const q = b.getBoundingClientRect(); return q.width && (q.height < 24 || q.width < 24); }).length, clip: [...document.querySelectorAll('.sheetb,section.start')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className) })); ok(`${n}: sem rolagem lateral e alvos >= 24px`, !r.over && !r.small && !r.clip.length, JSON.stringify(r)); };
(async () => {
  const b = await pw.chromium.launch();
  const open = async (w, h, touch, extra = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, ...extra }), p = await c.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); await p.goto(URL + '#teste'); await p.waitForFunction(() => window.__map, null, { timeout: 20000 }); return p; };
  const month = async (p) => { const m = await p.evaluate(() => __store.g.s.month); await p.locator('.next').click(); await p.waitForFunction((m) => __store.g.s.month === m + 1 && !__store.ui.busy, m); };
  const flow = async (n, w, h, touch) => {
    const p = await open(w, h, touch); await layout(p, n + ' início'); await axe(p, n + ' início');
    await p.getByRole('button', { name: 'Todos os países' }).click(); await p.locator('#busca-pais').fill('portu'); await p.locator('.clist button').first().click(); ok(n + ': busca encontra Portugal', await p.getByRole('button', { name: 'Governar Portugal' }).isVisible());
    await layout(p, n + ' ficha'); await p.getByRole('button', { name: 'Governar Portugal' }).click(); await p.waitForSelector('.top');
    await p.getByRole('button', { name: 'Pular' }).click();
    for (const k of ['Militar', 'Economia', 'Diplomacia', 'Histórico']) { await p.locator('.nav button', { hasText: k }).click(); await layout(p, `${n} ${k}`); await axe(p, `${n} ${k}`); }
    await p.locator('.nav button', { hasText: 'Militar' }).click(); const t0 = await p.evaluate(() => __store.g.s.c.PRT.treasury); await p.locator('.buy .primary:enabled').first().click(); ok(n + ': comprar equipamento debita o tesouro', (await p.evaluate(() => __store.g.s.c.PRT.treasury)) < t0);
    await p.locator('.nav button', { hasText: 'Diplomacia' }).click(); await p.locator('.sheetb .rowbtn').first().click(); await p.locator('.acthead', { hasText: 'Acordo comercial' }).click(); await axe(p, n + ' país'); await layout(p, n + ' país'); const n0 = await p.evaluate(() => __store.g.d.trade.PRT.length); await p.getByRole('button', { name: 'Enviar proposta' }).click(); ok(n + ': acordo comercial fechado pela interface', (await p.evaluate(() => __store.g.d.trade.PRT.length)) === n0 + 1);
    for (let i = 0; i < 4; i++) await month(p); const s = await p.evaluate(() => ({ m: __store.g.s.month, t: __store.g.s.c.PRT.treasury })); ok(n + ': quatro meses avançados', s.m === 4);
    await p.evaluate(() => __store.open('report')); await axe(p, n + ' relatório'); await layout(p, n + ' relatório');
    await p.getByRole('button', { name: 'Menu' }).click(); await axe(p, n + ' menu'); await layout(p, n + ' menu'); await p.getByRole('button', { name: 'Salvar' }).first().click();
    await p.reload(); await p.waitForFunction(() => window.__map); await p.getByRole('button', { name: /Continuar: Portugal/ }).click(); const r = await p.evaluate(() => ({ m: __store.g.s.month, t: __store.g.s.c.PRT.treasury })); ok(n + ': recarregar e continuar', r.m === 4 && Math.abs(r.t - s.t) < 0.01, JSON.stringify([r, s]));
    await p.getByRole('button', { name: 'Menu' }).click(); await p.getByRole('button', { name: /Receber 100/ }).click(); await p.reload(); await p.waitForFunction(() => window.__map); await p.getByRole('button', { name: /Continuar: Portugal/ }).click(); const rich = await p.evaluate(() => __store.g.s.c.PRT.treasury); ok(n + ': crédito de teste soma 100 mil e fica salvo', Math.abs(rich - r.t - 100000) < 1, String(rich));
    await month(p);
    ok(n + ': sem erros no console', !p.errs.length, p.errs.join('|')); await p.context().close();
  };
  const touch = async () => { // toque real no mapa, pinça e arrasto via CDP
    const p = await open(390, 844, true); await p.evaluate(() => { __store.start('BRA'); __store.set({ tip: 0 }); }); await p.waitForTimeout(1100); const c = await p.context().newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const z0 = await p.evaluate(() => __map.cam.z); await T('touchStart', [[150, 400], [240, 400]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[150 - i * 8, 400], [240 + i * 8, 400]]); await T('touchEnd', []); const z1 = await p.evaluate(() => __map.cam.z); ok('pinça aproxima', z1 > z0 * 1.8, `${z0} ${z1}`);
    const x0 = await p.evaluate(() => __map.cam.x); await T('touchStart', [[300, 400]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[300 - i * 15, 400]]); await T('touchEnd', []); ok('arrasto move', (await p.evaluate(() => __map.cam.x)) > x0); ok('arrasto não seleciona país', (await p.evaluate(() => __store.ui.sel)) === null);
    await p.evaluate(() => __map.focus('URY', { top: 56, bottom: 64, left: 0, right: 0 }, true)); await p.waitForTimeout(300); const q = await p.evaluate(() => __map.screenOf('URY')); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(200); ok('toque seleciona o país certo', (await p.evaluate(() => __store.ui.sel)) === 'URY');
    ok('mapa toque: sem erros', !p.errs.length, p.errs.join('|')); await p.context().close();
  };
  const keys = async () => { // só teclado, com movimento reduzido
    const p = await open(1440, 900, false, { reducedMotion: 'reduce' }); const press = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); }, to = async (re, max = 60) => { for (let i = 0; i < max; i++) { await press('Tab'); const t = await p.evaluate(() => (document.activeElement?.getAttribute('aria-label') || '') + ' ' + (document.activeElement?.textContent || '')); if (re.test(t)) return true; } return false; };
    ok('teclado: chega ao Japão', await to(/^ ?Japão/)); await press('Enter'); ok('teclado: governar', await to(/Governar Japão/)); await press('Enter'); await p.waitForSelector('.top');
    ok('teclado: encerra o mês', await to(/Encerrar o mês/)); await press('Enter'); await p.waitForFunction(() => __store.g.s.month === 1); ok('teclado: abre a lista', await to(/Buscar país na lista/)); await press('Enter'); await p.locator('#busca-pais').waitFor(); ok('teclado: escolhe país na lista', await to(/^ ?Afeganistão/)); await press('Enter'); ok('teclado: ficha aberta', (await p.evaluate(() => __store.ui.sel)) === 'AFG'); await press('Escape'); ok('teclado: Esc fecha', (await p.evaluate(() => __store.ui.panel)) === null);
    ok('teclado: sem erros', !p.errs.length, p.errs.join('|')); await p.context().close();
  };
  const T = [flow('390x664', 390, 664, true), flow('320x568', 320, 568, true), flow('750x340', 750, 340, true), flow('1440x900', 1440, 900, false), touch(), keys()];
  for (const r of await Promise.allSettled(T)) if (r.status === 'rejected') ok('fluxo', false, String(r.reason).slice(0, 400));
  await b.close(); console.log(fails ? `${fails} falhas` : 'tudo certo'); process.exit(fails ? 1 : 0);
})();
