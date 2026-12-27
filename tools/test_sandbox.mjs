// /home/user/app-saude/tools/test_sandbox.mjs
// Confere a prévia: carrega exemplo e tira fotos no tamanho de celular e de computador.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox', '--disable-gpu', '--single-process', '--no-zygote'] });
const errors = [];
for (const [w, h, name] of [[392, 850, 'cel'], [1200, 800, 'pc']]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 })).newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('file:///home/user/app-saude/build/sandbox/index.html');
  await page.waitForTimeout(800);
  await page.click('#sb-demo'); await page.waitForTimeout(1200);
  await page.screenshot({ path: `/tmp/shots/sb-${name}.png` });
  await page.click('[data-tab="comida"]'); await page.click('[data-act="food-add"][data-meal="lanche"]'); await page.waitForTimeout(300);
  await page.screenshot({ path: `/tmp/shots/sb-${name}-sheet.png` });
}
console.log('erros', JSON.stringify(errors));
await browser.close();
