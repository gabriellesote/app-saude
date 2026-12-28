// /home/user/app-saude/tools/test_food.mjs
// Testa a busca de alimentos (nomes populares, extras, internet), favoritos e refeições salvas.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const url = 'file:///home/user/app-saude/assets/www/index.html';
const browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox','--disable-gpu','--single-process','--no-zygote'] });
const ctx = await browser.newContext({ viewport: { width: 392, height: 850 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => {
  window.__urls = [];
  const off = { products: [
    { code: '7891000100103', product_name: 'Miojo Nissin sabor galinha', brands: 'Nissin', serving_quantity: 85, nutriments: { 'energy-kcal_100g': 440, proteins_100g: 9, carbohydrates_100g: 62, fat_100g: 17 } },
    { code: '7891000000001', product_name: 'Sem caloria informada', nutriments: {} }
  ] };
  window.Android = {
    schedule() {}, cancel() {}, cancelAll() {}, notificationsAllowed: () => true, askNotifications() {}, testNotification() {}, share() {}, setBarColor() {}, openUrl() {},
    versionCode: () => 8, versionName: () => '1.7', canInstall: () => true, openInstallPermission() {},
    checkUpdate() { setTimeout(() => window.onUpdateInfo(JSON.stringify({ versionCode: 8, versionName: '1.7' })), 50); }, installUpdate() {},
    httpGet(id, u) {
      window.__urls.push(u);
      const body = u.indexOf('/api/v2/product/') > 0
        ? JSON.stringify({ status: 1, product: { product_name: 'Iogurte Teste', brands: 'Marca X', nutriments: { 'energy-kcal_100g': 70 } } })
        : JSON.stringify(off);
      setTimeout(() => window.onHttp(id, body), 30);
    }
  };
  localStorage.setItem('jabu.v1', JSON.stringify({ profile: { name: 'Gabi', sex: 'f', birth: '1998-05-20', height: 163, activity: 1.375, pace: 0.5, palette: 'pessego' }, weights: [{ id: 'w1', date: '2026-12-01', kg: 71 }], meta: { onboarded: true, lastUpdateCheck: Date.now() } }));
});
await page.goto(url);
await page.waitForTimeout(1200);
const log = (...a) => console.log(...a);
await page.click('[data-tab="comida"]');
await page.click('[data-act="food-add"][data-meal="cafe"]');
await page.waitForSelector('#f-q');
const q = async (t) => { await page.fill('#f-q', t); await page.waitForTimeout(80); return page.$$eval('#f-res .food-res .n', (a) => a.slice(0, 3).map((x) => x.textContent)); };
log('miojo:', await q('miojo'));
log('pao de sal:', await q('pão de sal'));
log('ovos (plural):', await q('ovos cozidos'));
log('pizza:', await q('pizza'));
log('brigadeiro:', await q('brigadeiro'));
log('coca:', await q('coca'));
// busca na internet automática
await q('miojo');
await page.waitForTimeout(900);
log('internet:', await page.$$eval('#f-web .food-res .n', (a) => a.map((x) => x.textContent)), 'urls', (await page.evaluate(() => window.__urls)).length);
await page.screenshot({ path: '/tmp/shots/f1-busca.png' });
// favoritar o primeiro resultado da internet e o miojo da TACO
await page.click('#f-web [data-fav]');
await page.click('#f-res .food-row:first-child [data-fav]');
await q('');
log('favoritos:', await page.$$eval('#f-res .food-res .n', (a) => a.map((x) => x.textContent)));
await page.screenshot({ path: '/tmp/shots/f2-favoritos.png' });
// código de barras
await page.fill('#f-q', '7891234567890'); await page.waitForTimeout(900);
log('codigo de barras:', await page.$$eval('#f-web .food-res .n', (a) => a.map((x) => x.textContent)), (await page.evaluate(() => window.__urls)).slice(-1)[0]);
// adicionar o miojo com a porção do rótulo
await page.fill('#f-q', ''); await page.waitForTimeout(80);
await page.click('#f-res .food-row:first-child .food-res');
log('chips da porção:', await page.$$eval('#sheet .chips .chip', (a) => a.map((x) => x.textContent).join(' | ')));
await page.click('#sheet .chips .chip'); await page.click('#p-add');
await page.waitForTimeout(200);
// adicionar mais um item no café
await page.click('[data-act="food-add"][data-meal="cafe"]');
await q('pão de sal');
await page.click('#f-res .food-row:first-child .food-res');
await page.click('#sheet .chips .chip'); await page.click('#p-add');
await page.waitForTimeout(200);
log('café:', await page.$$eval('.card .list-item .t', (a) => a.map((x) => x.textContent)));
// salvar o café como refeição
await page.click('[data-act="meal-save"][data-meal="cafe"]'); await page.waitForTimeout(600);
await page.screenshot({ path: '/tmp/shots/f3-editor.png' });
await page.fill('#cb-name', 'Café de sempre');
await page.click('#cb-save');
await page.waitForTimeout(150);
log('aba refeições:', await page.$$eval('#f-res .food-res .n', (a) => a.map((x) => x.textContent)));
await page.screenshot({ path: '/tmp/shots/f4-refeicoes.png' });
// fechar, ir ao almoço e usar a refeição salva
await page.click('#sheet-bg', { position: { x: 20, y: 20 } }); await page.waitForTimeout(300);
await page.click('[data-act="food-add"][data-meal="almoco"]');
log('aba aberta:', await page.$eval('.ftabs .chip.on', (x) => x.textContent));
await page.click('[data-combo-use]');
await page.waitForTimeout(200);
const st = await page.evaluate(() => JSON.parse(localStorage.getItem('jabu.v1')));
const d = Object.keys(st.food)[0];
log('itens do dia:', st.food[d].map((x) => x.meal + ':' + x.name).join(' / '));
log('favs:', st.favs, 'combos:', st.combos.map((c) => c.name + ' ' + c.items.length));
// montar refeição nova pela aba e apagar
await page.click('[data-act="food-add"][data-meal="jantar"]');
await page.click('[data-act="combo-new"]');
await page.fill('#cb-name', 'Jantar leve');
await page.click('[data-act="cb-add"]');
await q('tilapia');
await page.click('#f-res .food-row:first-child .food-res');
log('botao na porção:', await page.$eval('#p-add', (x) => x.textContent), 'tem escolha de refeição:', !!(await page.$('#sheet [data-group="meal"]')));
await page.click('#p-add');
log('editor itens:', await page.$$eval('#sheet .list-item .t', (a) => a.map((x) => x.textContent)), 'nome mantido:', await page.$eval('#cb-name', (x) => x.value));
await page.click('#cb-save'); await page.waitForTimeout(100);
await page.click('[data-combo-edit]:last-of-type');
const edits = await page.$$('[data-combo-edit]');
await page.click('#cb-delete'); await page.click('#cb-delete'); await page.waitForTimeout(100);
log('depois de apagar:', (await page.evaluate(() => JSON.parse(localStorage.getItem('jabu.v1')).combos.map((c) => c.name))));
await page.click('#sheet-bg', { position: { x: 20, y: 20 } }); await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/f5-diario.png', fullPage: true });
log('erros', errors);
await browser.close();
