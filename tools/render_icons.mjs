// /home/user/app-saude/tools/render_icons.mjs
// Gera os ícones do app a partir do desenho da Jabu que está no app.js (mesmo desenho do app).
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const ROOT = '/home/user/app-saude';
const app = fs.readFileSync(ROOT + '/assets/www/app.js', 'utf8');
const a = app.indexOf('function jabu(opts)'), b = app.indexOf('/* ---------- ícones ---------- */');
const jabuSrc = app.slice(a, b);
const browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox', '--single-process', '--no-zygote'] });
const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
async function shot(html, out, px) {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent('<html><body style="margin:0;background:transparent">' + html + '</body></html>');
  await page.addScriptTag({ content: jabuSrc + ';document.querySelectorAll("[data-cat]").forEach(function(el){el.innerHTML=jabu({})});' });
  fs.mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true });
  await page.screenshot({ path: out, omitBackground: true });
}
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(dens)) {
  const L = Math.round(48 * k), F = Math.round(108 * k);
  // ícone clássico: círculo pêssego com a gatinha
  await shot('<div style="width:' + L + 'px;height:' + L + 'px;border-radius:50%;background:#FFE3D8;overflow:hidden;position:relative"><div data-cat style="position:absolute;left:8%;top:10%;width:84%;height:84%"></div></div>', `${ROOT}/res/mipmap-${d}/ic_launcher.png`, L);
  // frente do ícone adaptativo: gatinha dentro da área segura (66 de 108)
  await shot('<div style="width:' + F + 'px;height:' + F + 'px;position:relative"><div data-cat style="position:absolute;left:20%;top:19%;width:60%;height:60%"></div></div>', `${ROOT}/res/mipmap-${d}/ic_launcher_fg.png`, F);
}
await shot('<div style="width:512px;height:512px;border-radius:50%;background:#FFE3D8;overflow:hidden;position:relative"><div data-cat style="position:absolute;left:8%;top:10%;width:84%;height:84%"></div></div>', '/tmp/icon_preview.png', 512);
await browser.close();
console.log('ícones ok');
