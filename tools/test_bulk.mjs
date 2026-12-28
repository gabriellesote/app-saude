// /home/user/app-saude/tools/test_bulk.mjs
// Testa o objetivo "Ganhar massa": passo a passo, meta com sobra de calorias, proteína e Perfil.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox','--disable-gpu','--single-process','--no-zygote'] });
const page = await (await browser.newContext({ viewport: { width: 392, height: 850 }, deviceScaleFactor: 2 })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('file:///home/user/app-saude/assets/www/index.html');
await page.waitForTimeout(1000);
const next = () => page.click('[data-onb="next"]');
await next();
await page.fill('#o-name', 'Rafa'); await next();
await page.type('#o-birth', '10031995'); await next();
await page.fill('#o-h', '178'); await page.fill('#o-w', '70'); await page.fill('#o-t', '76'); await next();
await page.click('[data-group="sex"] [data-val="m"]'); await next();
await page.click('[data-group="activity"] [data-val="1.55"]'); await next();
await page.click('[data-group="objective"] [data-val="ganhar"]');
await page.screenshot({ path: '/tmp/shots/b1-objetivo.png' });
await next();
console.log('passo ritmo:', await page.$eval('.onb h1', (x) => x.textContent));
await page.click('[data-group="gainPace"] [data-val="250"]');
await page.screenshot({ path: '/tmp/shots/b2-ritmo.png' });
await next();
console.log('resultado:', await page.$eval('.onb-goal', (x) => x.textContent), (await page.$$eval('.stats b', (a) => a.map((x) => x.textContent))).join(' | '));
await page.screenshot({ path: '/tmp/shots/b3-resultado.png' });
// voltar duas vezes e trocar para manter: o passo do ritmo some
await page.click('[data-onb="back"]'); await page.click('[data-onb="back"]');
await page.click('[data-group="objective"] [data-val="manter"]'); await next();
console.log('manter pula ritmo:', await page.$eval('.onb', (x) => !!x.querySelector('.onb-goal')), await page.$eval('.onb-goal', (x) => x.textContent));
await page.click('[data-onb="back"]');
console.log('voltar de manter cai no objetivo:', await page.$eval('.onb h1', (x) => x.textContent));
await page.click('[data-group="objective"] [data-val="ganhar"]'); await next(); await next(); await next();
await page.click('[data-onb="finish"]'); await page.waitForTimeout(400);
const st = await page.evaluate(() => JSON.parse(localStorage.getItem('jabu.v1')).profile);
console.log('perfil salvo:', st.objective, st.gainPace);
// comida: proteína com meta e cor de quem quer ganhar
await page.click('#tabs [data-tab="comida"]');
await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('jabu.v1')); });
await page.click('[data-act="food-add"][data-meal="almoco"]');
await page.click('[data-fcat="aves"]'); await page.click('#f-res .food-row .food-res');
await page.fill('#p-g', '1500'); await page.click('#p-add'); await page.waitForTimeout(300);
console.log('status:', await page.$eval('.card p.small', (x) => x.textContent), 'proteína:', await page.$eval('.macros .prot b', (x) => x.textContent));
await page.screenshot({ path: '/tmp/shots/b4-comida.png' });
await page.click('#tabs [data-tab="perfil"]'); await page.waitForTimeout(200);
console.log('tiles:', (await page.$$eval('.tile', (a) => a.map((x) => x.querySelector('span').textContent + '=' + x.querySelector('b').textContent))).join(' | '));
console.log('objetivo:', await page.$eval('.objective-card b', (x) => x.textContent), '/', await page.$eval('.objective-card .small', (x) => x.textContent));
console.log('meta de peso:', await page.$eval('.goal-card', (x) => x.textContent.replace(/\s+/g, ' ')));
await page.screenshot({ path: '/tmp/shots/b5-perfil.png', fullPage: true });
// editar: trocar para emagrecer mostra o ritmo de emagrecer
await page.click('[data-act="profile-edit"]'); await page.waitForTimeout(400);
console.log('form ganhar: pace oculto', await page.$eval('#pf-pace', (x) => x.hidden), 'gpace visível', !(await page.$eval('#pf-gpace', (x) => x.hidden)));
await page.click('[data-group="objective"] [data-val="perder"]');
console.log('form perder: pace visível', !(await page.$eval('#pf-pace', (x) => x.hidden)), 'gpace oculto', await page.$eval('#pf-gpace', (x) => x.hidden));
await page.click('#pf-save'); await page.waitForTimeout(300);
console.log('depois de salvar:', await page.$eval('.objective-card b', (x) => x.textContent));
console.log('erros', errors);
await browser.close();
