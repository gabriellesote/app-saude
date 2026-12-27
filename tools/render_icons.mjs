// /home/user/app-saude/tools/render_icons.mjs
// Gera os ícones do app: coração pêssego com cruz branca.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const ROOT = '/home/user/app-saude';
// logotipo: coração pêssego com uma cruz branca (saúde)
const LOGO = '<svg viewBox="0 0 100 100" width="100%" height="100%"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA58F"/><stop offset="1" stop-color="#F27C77"/></linearGradient></defs>' +
  '<path d="M50 86C30 72 14 58 14 40a18 18 0 0 1 36-8a18 18 0 0 1 36 8c0 18-16 32-36 46z" fill="url(#g)"/>' +
  '<rect x="44" y="34" width="12" height="32" rx="4" fill="#fff"/><rect x="34" y="44" width="32" height="12" rx="4" fill="#fff"/></svg>';
const jabuSrc = 'function jabu(){return ' + JSON.stringify(LOGO) + ';}';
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
  await shot('<div style="width:' + L + 'px;height:' + L + 'px;border-radius:50%;background:#FFE3D8;overflow:hidden;position:relative"><div data-cat style="position:absolute;left:14%;top:16%;width:72%;height:72%"></div></div>', `${ROOT}/res/mipmap-${d}/ic_launcher.png`, L);
  // frente do ícone adaptativo: gatinha dentro da área segura (66 de 108)
  await shot('<div style="width:' + F + 'px;height:' + F + 'px;position:relative"><div data-cat style="position:absolute;left:29%;top:30%;width:42%;height:42%"></div></div>', `${ROOT}/res/mipmap-${d}/ic_launcher_fg.png`, F);
}
await shot('<div style="width:512px;height:512px;border-radius:50%;background:#FFE3D8;overflow:hidden;position:relative"><div data-cat style="position:absolute;left:14%;top:16%;width:72%;height:72%"></div></div>', '/tmp/icon_preview.png', 512);
// ícone pequeno da notificação: coração branco
await shot('<div style="width:72px;height:72px"><svg viewBox="0 0 100 100" width="72" height="72"><path d="M50 88C29 73 10 58 10 38a20 20 0 0 1 40-9a20 20 0 0 1 40 9c0 20-19 35-40 50z" fill="#fff"/></svg></div>', `${ROOT}/res/drawable-xxhdpi/ic_notif.png`, 72);
await browser.close();
console.log('ícones ok');
