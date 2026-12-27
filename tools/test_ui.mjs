// /home/user/app-saude/tools/test_ui.mjs
// Testa a interface no Chromium (sem celular): preenche dados e tira fotos de cada tela.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const url = 'file:///home/user/app-saude/assets/www/index.html';
const browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox','--disable-gpu','--single-process','--no-zygote'] });
const ctx = await browser.newContext({ viewport: { width: 392, height: 850 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
// simula a ponte nativa do Android
await page.addInitScript(() => {
  window.__sched = [];
  window.Android = {
    schedule: (id, at, t, b) => window.__sched.push({ id, at: new Date(at).toISOString(), t }), cancel() {}, cancelAll() { window.__sched = []; },
    notificationsAllowed: () => true, askNotifications() {}, testNotification() {}, share() {},
    versionCode: () => 1, versionName: () => '1.0', canInstall: () => true, openInstallPermission() {},
    checkUpdate(u) { setTimeout(() => window.onUpdateInfo(JSON.stringify({ versionCode: 2, versionName: '1.1', apk: 'https://github.com/gabriellesote/app-saude/releases/download/v1.1/jabu-saude.apk', notes: 'Teste de atualização.' })), 50); },
    installUpdate() { window.onUpdateStatus('baixando', '40'); }, httpGet() {}
  };
});
await page.goto(url);
await page.waitForTimeout(2000);
await page.screenshot({ path: '/tmp/shots/1-inicio-vazio.png' });

// remédio: injeção a cada 3 meses, última dose em 10/10/2026 14:30
await page.click('[data-tab="remedios"]');
await page.click('[data-act="med-new"]');
await page.fill('#m-name', 'Anticoncepcional injetável');
await page.fill('#m-dose', '1 injeção');
await page.click('[data-preset="3,meses"]');
await page.fill('#m-last', '2026-10-10T14:30');
await page.screenshot({ path: '/tmp/shots/2-remedio-form.png' });
await page.click('#m-save');
await page.click('[data-act="med-new"]');
await page.fill('#m-name', 'Vitamina D');
await page.click('[data-preset="1,dias"]');
await page.click('#m-save');
await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/3-remedios.png', fullPage: true });
console.log('lembretes', JSON.stringify(await page.evaluate(() => window.__sched)));

// perfil
await page.click('[data-tab="perfil"]');
await page.fill('[data-p="name"]', 'Gabi'); await page.dispatchEvent('[data-p="name"]', 'change');
await page.fill('[data-p="birth"]', '1998-05-20'); await page.dispatchEvent('[data-p="birth"]', 'change');
await page.fill('[data-p="height"]', '163'); await page.dispatchEvent('[data-p="height"]', 'change');
await page.click('[data-act="weight-add"]');
await page.fill('#w-kg', '72.4'); await page.fill('#w-d', '2026-12-01'); await page.click('#w-save');
await page.click('[data-act="weight-add"]');
await page.fill('#w-kg', '71.2'); await page.click('#w-save');
await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/4-perfil.png', fullPage: true });

// comida: 200 g de ovo cozido e arroz
await page.click('[data-tab="comida"]');
await page.click('[data-act="food-add"][data-meal="cafe"]');
await page.fill('#f-q', 'ovo cozido');
await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/5-busca.png' });
await page.click('.food-res');
await page.fill('#p-g', '200'); await page.dispatchEvent('#p-g', 'input');
await page.screenshot({ path: '/tmp/shots/6-porcao.png' });
await page.click('#p-add');
await page.click('[data-act="food-add"][data-meal="almoco"]');
await page.fill('#f-q', 'arroz tipo 1 cozido'); await page.waitForTimeout(200);
await page.click('.food-res'); await page.fill('#p-g', '1800'); await page.dispatchEvent('#p-g', 'input'); await page.click('#p-add');
await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/7-comida.png', fullPage: true });

// ciclo
await page.click('[data-tab="ciclo"]');
await page.evaluate(() => {
  const S = JSON.parse(localStorage.getItem('jabu.v1'));
  ['2026-10-20','2026-10-21','2026-10-22','2026-10-23','2026-11-18','2026-11-19','2026-11-20','2026-11-21','2026-11-22','2026-12-16','2026-12-17','2026-12-18','2026-12-19'].forEach((d) => S.periodDays[d] = 'medio');
  S.symptoms['2026-12-17'] = { s: ['colica', 'cansaco'], humor: 'sensivel', nota: 'Dia chato' };
  localStorage.setItem('jabu.v1', JSON.stringify(S));
});
await page.reload(); await page.waitForTimeout(1500);
await page.click('[data-tab="ciclo"]');
await page.screenshot({ path: '/tmp/shots/8-ciclo.png', fullPage: true });
await page.click('[data-day="2026-12-27"]');
await page.click('[data-sym="cabeca"]');
await page.screenshot({ path: '/tmp/shots/9-dia.png' });
await page.click('#c-save');
await page.click('[data-tab="inicio"]');
await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/10-inicio.png', fullPage: true });
console.log('estado', await page.evaluate(() => { const S = JSON.parse(localStorage.getItem('jabu.v1')); return JSON.stringify({ meds: S.meds.length, food: S.food, sym: S.symptoms['2026-12-27'] }).slice(0, 600); }));
console.log('erros', JSON.stringify(errors));
await browser.close();
