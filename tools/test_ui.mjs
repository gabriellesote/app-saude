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
    versionCode: () => 2, versionName: () => '1.1', canInstall: () => true, openInstallPermission() {},
    checkUpdate(u) { setTimeout(() => window.onUpdateInfo(JSON.stringify({ versionCode: 2, versionName: '1.1', apk: 'https://github.com/gabriellesote/app-saude/releases/download/v1.1/jabu-saude.apk', notes: 'Teste de atualização.' })), 50); },
    installUpdate() { window.onUpdateStatus('baixando', '40'); }, httpGet() {}
  };
});
await page.goto(url);
await page.waitForTimeout(1500);
// passo a passo da primeira vez
await page.screenshot({ path: '/tmp/shots/o1-boasvindas.png' });
await page.click('[data-onb="next"]');
await page.fill('#o-name', 'Gabi'); await page.click('[data-onb="next"]');
await page.type('#o-birth', '20051998');
await page.screenshot({ path: '/tmp/shots/o2-nascimento.png' });
await page.click('[data-onb="next"]');
await page.fill('#o-h', '163'); await page.fill('#o-w', '71,2'); await page.fill('#o-t', '63'); await page.click('[data-onb="next"]');
await page.click('[data-onb="next"]');
await page.click('[data-group="activity"] [data-val="1.375"]');
await page.screenshot({ path: '/tmp/shots/o3-atividade.png' });
await page.click('[data-onb="next"]');
await page.screenshot({ path: '/tmp/shots/o3b-objetivo.png' });
await page.click('[data-onb="next"]');
await page.click('[data-onb="next"]');
await page.screenshot({ path: '/tmp/shots/o4-resultado.png' });
await page.click('[data-onb="next"]');
await page.screenshot({ path: '/tmp/shots/o5-pronto.png' });
await page.click('[data-onb="med"]');
// remédio a partir do passo a passo
await page.fill('#m-name', 'Injeção trimestral');
await page.fill('#m-dose', '1 injeção');
await page.click('[data-preset="3,meses"]');
await page.type('#m-lastd', '10102026'); await page.type('#m-lastt', '1430');
await page.screenshot({ path: '/tmp/shots/2-remedio-form.png' });
await page.click('#m-save');
await page.click('[data-act="med-new"]');
await page.fill('#m-name', 'Vitamina D');
await page.click('[data-preset="1,dias"]');
await page.click('#m-save');
await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/3-remedios.png', fullPage: true });
console.log('lembretes', JSON.stringify(await page.evaluate(() => window.__sched)));
await page.click('[data-act="dose"]');
await page.click('[data-when="outro"]');
await page.screenshot({ path: '/tmp/shots/3b-dose.png' });
await page.click('#sheet-bg');

// perfil
await page.click('[data-tab="perfil"]');
await page.click('[data-act="weight-add"]');
await page.fill('#w-kg', '72,4'); await page.fill('#w-d', '01/12/2026'); await page.click('#w-save');
await page.click('.edit-btn');
await page.fill('#pf-height', '164'); await page.click('#sheet [data-group="pace"] [data-val="250"]');
await page.screenshot({ path: '/tmp/shots/4a-editar.png' });
await page.click('#pf-save');
await page.click('[data-act="goal-add"]'); await page.click('[data-idea]'); await page.click('#g-save');
await page.click('[data-goal]');
await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/4-perfil.png', fullPage: true });

// comida: 200 g de ovo cozido e arroz
await page.click('[data-tab="comida"]');
await page.click('[data-act="food-add"][data-meal="cafe"]');
await page.fill('#f-q', 'ovo cozido');
await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/5-busca.png' });
await page.click('.food-res');
await page.fill('#p-g', '200'); await page.dispatchEvent('#p-g', 'input'); await page.click('[data-group="meal"] [data-val="cafe"]');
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
// gráficos e paletas
await page.evaluate(() => {
  const S = JSON.parse(localStorage.getItem('jabu.v1'));
  const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  S.weights = [[60, 73.4], [45, 72.9], [30, 72.4], [21, 72.0], [14, 71.6], [7, 71.5], [0, 70.8]].map(([n, kg], i) => ({ id: 'w' + i, d: d(n), kg }));
  [1, 2, 3, 4, 5, 6].forEach((n) => { S.food[d(n)] = [{ id: 'x' + n, meal: 'almoco', fid: 't3', name: 'Arroz, tipo 1, cozido', grams: 100, qty: '', kcal: [1450, 1890, 1320, 1610, 0, 1750][n - 1], p: 10, c: 50, g: 5 }]; });
  localStorage.setItem('jabu.v1', JSON.stringify(S));
});
await page.reload(); await page.waitForTimeout(1200);
await page.click('[data-tab="comida"]'); await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/c1-calorias.png', fullPage: true });
await page.click('[data-cday]:nth-of-type(3)'); await page.waitForTimeout(200);
console.log('dia escolhido no grafico:', await page.textContent('#screen h3'));
await page.click('[data-tab="perfil"]'); await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/c2-peso.png', fullPage: true });
await page.click('[data-group="wrange"] [data-val="30"]'); await page.waitForTimeout(200);
await page.click('[data-wpt="0"]'); await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/c3-perfil-ficha.png', fullPage: true });
await page.click('[data-act="settings"]'); await page.click('[data-pal="lavanda"]'); await page.waitForTimeout(300);
await page.screenshot({ path: '/tmp/shots/c3b-config.png', fullPage: true });
console.log('voltar pelo botao do celular fecha config:', await page.evaluate(() => window.appBack()), await page.evaluate(() => !!document.querySelector('.hero-card')));
await page.click('[data-tab="inicio"]'); await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/c4-lavanda-inicio.png' });
await page.click('[data-tab="perfil"]'); await page.click('[data-act="settings"]'); await page.click('[data-pal="menta"]'); await page.click('[data-tab="comida"]'); await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/c5-menta-comida.png' });
console.log('menu:', (await page.textContent('#tabs')).replace(/\s+/g, ' '));
await page.reload(); await page.waitForTimeout(800);
console.log('paleta depois de reabrir:', await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary')));
console.log('erros', JSON.stringify(errors));
await browser.close();
