// /home/user/app-saude/tools/test_update.mjs
// Testa o aviso de versão nova e o fluxo de atualização com uma ponte Android simulada.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox', '--disable-gpu', '--single-process', '--no-zygote'] });
const page = await (await browser.newContext({ viewport: { width: 392, height: 850 }, deviceScaleFactor: 2 })).newPage();
const errors = [], calls = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.exposeFunction('__log', (x) => calls.push(x));
await page.addInitScript(() => {
  localStorage.setItem('jabu.v1', JSON.stringify({ profile: { name: 'Gabi', sex: 'f', birth: '1998-05-20', height: '163', activity: '1.375', pace: '500', manualGoal: '' }, weights: [{ id: 'a', d: '2026-12-20', kg: 71 }], meds: [], periodDays: {}, symptoms: {}, food: {}, custom: [], recent: [], meta: { onboarded: true, notifAsked: true } }));
  let perm = false;
  window.__grant = () => { perm = true; };
  window.Android = {
    schedule() {}, cancel() {}, cancelAll() {}, notificationsAllowed: () => true, askNotifications() {}, testNotification() {}, share() {},
    versionCode: () => 3, versionName: () => '1.2', canInstall: () => perm, openInstallPermission() { window.__log('perm-screen'); },
    checkUpdate(u) { window.__log('check ' + u.split('?')[0]); setTimeout(() => window.onUpdateInfo(JSON.stringify({ versionCode: 4, versionName: '1.3', apk: 'https://raw.githubusercontent.com/gabriellesote/app-saude/main/atualizacao/jabu-saude.apk', notes: 'Atualização mais confiável.' })), 50); },
    installUpdate(u) { window.__log('install ' + u); window.onUpdateStatus('baixando', '45'); },
    openUrl(u) { window.__log('open ' + u); }, httpGet() {}
  };
});
await page.goto('file:///home/user/app-saude/assets/www/index.html');
await page.waitForTimeout(1800);
await page.screenshot({ path: '/tmp/shots/u1-aviso.png' });
await page.click('#upd-sheet [data-act="upd-go"]');
await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/u2-permissao.png' });
await page.evaluate(() => { window.__grant(); window.appResume(); });
await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/u3-baixando.png' });
await page.evaluate(() => window.onUpdateStatus('erro', 'o servidor respondeu 404'));
await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/u4-erro.png' });
await page.click('#upd-sheet [data-act="upd-browser"]');
await page.click('#sheet-bg');
await page.click('[data-tab="perfil"]'); await page.click('[data-act="settings"]');
await page.waitForTimeout(200);
const card = await page.textContent('#upd-card');
console.log('cartao perfil:', card.replace(/\s+/g, ' ').trim());
console.log('chamadas', JSON.stringify(calls));
console.log('erros', JSON.stringify(errors));
await browser.close();
