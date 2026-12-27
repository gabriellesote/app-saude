// /home/user/app-saude/assets/www/app.js
// Jabu Saúde: remédios, ciclo, perfil/meta de calorias e diário de alimentos.
// Os dados ficam só no celular (localStorage do app).
(function () {
'use strict';

/* ---------- utilidades ---------- */
const $ = (s, el) => (el || document).querySelector(s);
const NATIVE = typeof window.Android !== 'undefined';
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fmtDate = (d) => pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
const fmtShort = (d) => pad(d.getDate()) + ' de ' + MESES[d.getMonth()].slice(0, 3);
const fmtTime = (d) => pad(d.getHours()) + ':' + pad(d.getMinutes());
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const round = (n) => Math.round(n);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const localInputValue = (d) => ymd(d) + 'T' + fmtTime(d);

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- dados ---------- */
const KEY = 'jabu.v1';
const blank = () => ({
  profile: { name: '', sex: 'f', birth: '', height: '', activity: '1.375', pace: '500', manualGoal: '' },
  weights: [], meds: [], periodDays: {}, symptoms: {}, food: {}, custom: [], recent: [],
  meta: { lastUpdateCheck: 0 }
});
let S = blank();
try {
  const raw = localStorage.getItem(KEY);
  if (raw) S = Object.assign(blank(), JSON.parse(raw));
} catch (e) { /* começa em branco */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Não consegui salvar no celular.'); }
}

/* ---------- mascote original: Jabu, gatinha preta ---------- */
function jabu(opts) {
  const o = Object.assign({ mood: 'feliz', prop: '' }, opts || {});
  const ink = '#262122';
  let eyes;
  if (o.mood === 'feliz') {
    eyes = '<path d="M70 92q8-9 16 0M114 92q8-9 16 0" fill="none" stroke="#FFF8F4" stroke-width="4.5" stroke-linecap="round"/>';
  } else if (o.mood === 'sono') {
    eyes = '<path d="M70 94q8 6 16 0M114 94q8 6 16 0" fill="none" stroke="#FFF8F4" stroke-width="4.5" stroke-linecap="round"/>';
  } else {
    eyes = '<ellipse cx="78" cy="92" rx="7" ry="8" fill="#FFF8F4"/><ellipse cx="122" cy="92" rx="7" ry="8" fill="#FFF8F4"/><circle cx="79.5" cy="93" r="3.6" fill="' + ink + '"/><circle cx="123.5" cy="93" r="3.6" fill="' + ink + '"/>';
  }
  const props = {
    pilula: '<g transform="rotate(-30 160 150)"><rect x="140" y="140" width="44" height="20" rx="10" fill="#fff" stroke="#F1E4DE" stroke-width="2"/><path d="M162 140h12a10 10 0 0 1 0 20h-12z" fill="#F9876F"/></g>',
    tigela: '<path d="M128 150h64a32 22 0 0 1-64 0z" fill="#F9876F"/><ellipse cx="160" cy="150" rx="32" ry="6" fill="#FDE0D8"/><circle cx="150" cy="146" r="5" fill="#7FBF8E"/><circle cx="163" cy="144" r="6" fill="#FFD27A"/><circle cx="174" cy="147" r="4.5" fill="#E38C92"/>',
    flor: '<g transform="translate(164 140)"><circle r="7" cx="0" cy="-10" fill="#E38C92"/><circle r="7" cx="10" cy="-2" fill="#E38C92"/><circle r="7" cx="6" cy="10" fill="#E38C92"/><circle r="7" cx="-6" cy="10" fill="#E38C92"/><circle r="7" cx="-10" cy="-2" fill="#E38C92"/><circle r="5" fill="#FFD27A"/><path d="M0 16v20" stroke="#7FBF8E" stroke-width="3"/></g>',
    coracao: '<path d="M160 168c-14-10-22-18-22-27a10 10 0 0 1 22-4 10 10 0 0 1 22 4c0 9-8 17-22 27z" fill="#F9876F"/>'
  };
  return '<svg viewBox="0 0 200 200" role="img" aria-label="Jabu, a gatinha">' +
    '<path d="M150 170q34-4 30-36q-2-12 8-14" fill="none" stroke="' + ink + '" stroke-width="11" stroke-linecap="round"/>' +
    '<ellipse cx="100" cy="160" rx="52" ry="34" fill="' + ink + '"/>' +
    '<path d="M46 74L56 24Q60 18 66 23L94 50z" fill="' + ink + '" stroke="' + ink + '" stroke-width="8" stroke-linejoin="round"/>' +
    '<path d="M154 74L144 24Q140 18 134 23L106 50z" fill="' + ink + '" stroke="' + ink + '" stroke-width="8" stroke-linejoin="round"/>' +
    '<path d="M57 56L62 33L80 50z" fill="#F9876F"/><path d="M143 56L138 33L120 50z" fill="#F9876F"/>' +
    '<ellipse cx="100" cy="98" rx="62" ry="54" fill="' + ink + '"/>' +
    eyes +
    '<ellipse cx="64" cy="112" rx="9" ry="5" fill="#F0A0A8"/><ellipse cx="136" cy="112" rx="9" ry="5" fill="#F0A0A8"/>' +
    '<path d="M100 110c-5-3-8-6-8-9a4 4 0 0 1 8-1.5a4 4 0 0 1 8 1.5c0 3-3 6-8 9z" fill="#F9876F"/>' +
    '<path d="M92 116q4 5 8 0q4 5 8 0" fill="none" stroke="#FFF8F4" stroke-width="2.6" stroke-linecap="round"/>' +
    '<rect x="70" y="146" width="60" height="11" rx="5.5" fill="#F9876F"/><rect x="94" y="154" width="12" height="14" rx="6" fill="#FFF8F4"/>' +
    (props[o.prop] || '') + '</svg>';
}

/* ---------- ícones ---------- */
const I = {
  home: '<path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2h-3v-6h-6v6H6a2 2 0 0 1-2-2z"/>',
  pill: '<path d="M4.6 12.4l7.8-7.8a4.6 4.6 0 0 1 6.5 6.5l-7.8 7.8a4.6 4.6 0 0 1-6.5-6.5z"/><path d="M8.5 8.5l7 7"/><path d="M4.6 12.4l3.9-3.9 7 7-3.9 3.9a4.6 4.6 0 0 1-6.5 0 4.6 4.6 0 0 1-.5-7z" fill="currentColor" stroke="none" opacity=".35"/>',
  flower: '<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4c-1.6-3-1-5.4 0-6.4 1 1 1.6 3.4 0 6.4zM12 14.6c1.6 3 1 5.4 0 6.4-1-1-1.6-3.4 0-6.4zM9.4 12c-3 1.6-5.4 1-6.4 0 1-1 3.4-1.6 6.4 0zM14.6 12c3-1.6 5.4-1 6.4 0-1 1-3.4 1.6-6.4 0z"/>',
  bowl: '<path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  trash: '<path d="M5 7h14M10 11v6M14 11v6M7 7l1 12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8.5 10a5 5 0 0 1 7 0l-2.5 2.5"/>'
};
const ico = (n, size) => '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>';

/* ---------- navegação ---------- */
const TABS = [
  ['inicio', 'Início', 'home'], ['remedios', 'Remédios', 'pill'], ['ciclo', 'Ciclo', 'flower'],
  ['comida', 'Comida', 'bowl'], ['perfil', 'Perfil', 'user']
];
let tab = 'inicio';
const view = { foodDay: today(), calMonth: null };

function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([id, label, ic]) =>
    '<button data-tab="' + id + '" class="' + (tab === id ? 'on' : '') + '" aria-current="' + (tab === id) + '">' + ico(ic, 24) + label + '</button>').join('');
}
function go(t) { tab = t; render(); window.scrollTo(0, 0); }
function render() {
  renderTabs();
  $('#screen').innerHTML = ({ inicio: renderHome, remedios: renderMeds, ciclo: renderCycle, comida: renderFood, perfil: renderProfile })[tab]();
}

/* ---------- janela inferior (sheet) ---------- */
let sheetOnClose = null;
function openSheet(html, onClose) {
  $('#sheet').onclick = null;
  $('#sheet').innerHTML = '<div class="grab"></div>' + html;
  $('#sheet-wrap').hidden = false;
  sheetOnClose = onClose || null;
  $('#sheet').scrollTop = 0;
}
function closeSheet() {
  if ($('#sheet-wrap').hidden) return false;
  $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = '';
  const f = sheetOnClose; sheetOnClose = null; if (f) f();
  return true;
}
window.appBack = function () {
  if (closeSheet()) return true;
  if (tab !== 'inicio') { go('inicio'); return true; }
  return false;
};

/* ======================================================
   REMÉDIOS
   ====================================================== */
const UNITS = { horas: ['hora', 'horas'], dias: ['dia', 'dias'], semanas: ['semana', 'semanas'], meses: ['mês', 'meses'] };
const MED_COLORS = ['#F9876F', '#E38C92', '#8FB8DE', '#7FBF8E', '#F2B66D', '#B39DDB'];

function addInterval(date, every, unit) {
  const d = new Date(date.getTime());
  if (unit === 'horas') d.setTime(d.getTime() + every * 3600000);
  else if (unit === 'dias') d.setDate(d.getDate() + every);
  else if (unit === 'semanas') d.setDate(d.getDate() + every * 7);
  else { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + every); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); }
  return d;
}
const lastDose = (m) => m.history.length ? new Date(Math.max.apply(null, m.history.map((h) => new Date(h).getTime()))) : null;
const nextDose = (m) => { const l = lastDose(m); return l ? addInterval(l, m.every, m.unit) : null; };
const intervalHours = (m) => ({ horas: 1, dias: 24, semanas: 168, meses: 720 })[m.unit] * m.every;

function whenText(d) {
  const now = new Date();
  const dd = daysBetween(ymd(now), ymd(d));
  if (d < now) {
    const late = daysBetween(ymd(d), ymd(now));
    return { text: late === 0 ? 'era para hoje às ' + fmtTime(d) : 'atrasada há ' + late + (late === 1 ? ' dia' : ' dias'), cls: 'late', label: 'Atrasado' };
  }
  if (dd === 0) return { text: 'hoje às ' + fmtTime(d), cls: 'warn', label: 'Hoje' };
  if (dd === 1) return { text: 'amanhã às ' + fmtTime(d), cls: 'warn', label: 'Amanhã' };
  return { text: 'em ' + dd + ' dias, ' + fmtShort(d), cls: dd <= 7 ? 'warn' : 'ok', label: dd <= 7 ? 'Esta semana' : 'Em dia' };
}

function medsSorted() {
  return S.meds.slice().sort((a, b) => {
    const na = nextDose(a), nb = nextDose(b);
    if (!na) return 1; if (!nb) return -1; return na - nb;
  });
}

function medCard(m, compact) {
  const n = nextDose(m), l = lastDose(m);
  const w = n ? whenText(n) : null;
  return '<div class="card"><div class="row">' +
    '<div class="med-ico" style="background:' + esc(m.color) + '22;color:' + esc(m.color) + '">' + ico('pill', 24) + '</div>' +
    '<div class="grow"><div class="row between"><h3>' + esc(m.name) + '</h3>' + (w ? '<span class="tag ' + w.cls + '">' + w.label + '</span>' : '<span class="tag info">Sem dose</span>') + '</div>' +
    '<div class="small muted">' + (m.dose ? esc(m.dose) + ' · ' : '') + 'a cada ' + m.every + ' ' + UNITS[m.unit][m.every === 1 ? 0 : 1] + '</div></div></div>' +
    '<div class="row between" style="margin-top:12px"><div class="small">' +
    (n ? '<b>Próxima:</b> ' + esc(w.text) + '<br><span class="muted">Última: ' + fmtDate(l) + ' às ' + fmtTime(l) + '</span>' : '<span class="muted">Registre a última dose para eu calcular a próxima.</span>') +
    '</div><button class="btn sm" style="flex:none" data-act="dose" data-id="' + esc(m.id) + '">' + ico('check', 18) + 'Tomei</button></div>' +
    (compact ? '' : '<div class="row" style="margin-top:10px;gap:8px"><button class="btn sm ghost" data-act="med-hist" data-id="' + esc(m.id) + '">Histórico</button><button class="btn sm ghost" data-act="med-edit" data-id="' + esc(m.id) + '">' + ico('edit', 16) + 'Editar</button></div>') +
    '</div>';
}

function renderMeds() {
  const list = medsSorted();
  return '<div class="top"><div><h1>Remédios</h1><div class="sub">Doses e próximos lembretes</div></div>' +
    '<button class="btn fab" data-act="med-new" aria-label="Adicionar remédio">' + ico('plus', 26) + '</button></div>' +
    (list.length ? list.map((m) => medCard(m)).join('') :
      '<div class="card hero peach"><div class="bubble"><b>Nenhum remédio ainda</b><p class="small">Adicione, por exemplo, a sua injeção que é a cada 3 meses. Eu aviso quando a próxima estiver chegando.</p><button class="btn sm" style="margin-top:12px" data-act="med-new">Adicionar remédio</button></div>' + jabu({ prop: 'pilula' }) + '</div>') +
    notifHint();
}

function notifHint() {
  if (!NATIVE || !S.meds.length) return '';
  let ok = true; try { ok = window.Android.notificationsAllowed(); } catch (e) { }
  if (ok) return '';
  return '<div class="card soft row">' + ico('bell') + '<div class="grow small">Permita as notificações para receber os lembretes das doses.</div><button class="btn sm" data-act="notif-ask">Permitir</button></div>';
}

function medForm(m) {
  const isNew = !m;
  m = m || { name: '', dose: '', every: 1, unit: 'dias', remindBefore: true, color: MED_COLORS[S.meds.length % MED_COLORS.length] };
  openSheet('<h2>' + (isNew ? 'Novo remédio' : 'Editar remédio') + '</h2>' +
    '<label class="field"><span>Nome</span><input class="input" id="m-name" value="' + esc(m.name) + '" placeholder="Ex.: Anticoncepcional injetável"></label>' +
    '<label class="field"><span>Dose (opcional)</span><input class="input" id="m-dose" value="' + esc(m.dose) + '" placeholder="Ex.: 1 injeção, 1 comprimido"></label>' +
    '<div class="field"><span>Tomar a cada</span><div class="two"><input class="input" id="m-every" type="number" inputmode="numeric" min="1" value="' + esc(m.every) + '">' +
    '<select class="input" id="m-unit">' + Object.keys(UNITS).map((u) => '<option value="' + u + '"' + (m.unit === u ? ' selected' : '') + '>' + UNITS[u][1] + '</option>').join('') + '</select></div></div>' +
    '<div class="chips" style="margin:-4px 0 14px"><button class="chip" data-preset="3,meses">3 meses</button><button class="chip" data-preset="1,meses">1 mês</button><button class="chip" data-preset="1,dias">todo dia</button><button class="chip" data-preset="8,horas">8 em 8 h</button><button class="chip" data-preset="12,horas">12 em 12 h</button></div>' +
    (isNew ? '<label class="field"><span>Quando tomou a última dose? (opcional)</span><input class="input" id="m-last" type="datetime-local" value=""></label>' : '') +
    '<label class="row" style="margin-bottom:16px"><input type="checkbox" id="m-before"' + (m.remindBefore ? ' checked' : '') + ' style="width:22px;height:22px;accent-color:#F9876F"><span class="small">Para remédios de intervalo longo, avisar também 1 dia antes</span></label>' +
    '<div class="field"><span>Cor</span><div class="chips" id="m-colors">' + MED_COLORS.map((c) => '<button class="chip' + (c === m.color ? ' on' : '') + '" data-color="' + c + '" style="' + (c === m.color ? 'background:' + c + ';border-color:' + c : '') + '"><span class="dot" style="background:' + c + '"></span></button>').join('') + '</div></div>' +
    '<button class="btn block" id="m-save">Salvar</button>' +
    (isNew ? '' : '<button class="btn block danger" style="margin-top:10px" id="m-del">Apagar remédio</button>'));
  let color = m.color;
  $('#sheet').onclick = (e) => {
    const p = e.target.closest('[data-preset]');
    if (p) { const [ev, u] = p.dataset.preset.split(','); $('#m-every').value = ev; $('#m-unit').value = u; return; }
    const c = e.target.closest('[data-color]');
    if (c) { color = c.dataset.color; document.querySelectorAll('#m-colors .chip').forEach((b) => { const on = b.dataset.color === color; b.classList.toggle('on', on); b.style.background = on ? color : ''; b.style.borderColor = on ? color : ''; }); return; }
    if (e.target.closest('#m-save')) {
      const name = $('#m-name').value.trim(), every = parseInt($('#m-every').value, 10);
      if (!name) { toast('Escreva o nome do remédio.'); return; }
      if (!(every > 0)) { toast('O intervalo precisa ser 1 ou mais.'); return; }
      const data = { name: name, dose: $('#m-dose').value.trim(), every: every, unit: $('#m-unit').value, remindBefore: $('#m-before').checked, color: color };
      if (isNew) {
        const rec = Object.assign({ id: uid(), history: [] }, data);
        const last = $('#m-last') && $('#m-last').value;
        if (last) rec.history.push(new Date(last).toISOString());
        S.meds.push(rec);
      } else Object.assign(m, data);
      save(); syncReminders(); closeSheet(); render(); askNotifOnce();
      toast('Remédio salvo.');
    }
    if (e.target.closest('#m-del')) {
      if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Toque de novo para apagar'; return; }
      S.meds = S.meds.filter((x) => x.id !== m.id); save(); syncReminders(); closeSheet(); render(); toast('Remédio apagado.');
    }
  };
}

function doseForm(m) {
  openSheet('<h2>Registrar dose</h2><p class="muted" style="margin:-6px 0 14px">' + esc(m.name) + '</p>' +
    '<label class="field"><span>Quando você tomou?</span><input class="input" id="d-when" type="datetime-local" value="' + localInputValue(new Date()) + '"></label>' +
    '<button class="btn block" id="d-save">' + ico('check', 18) + 'Registrar</button>');
  $('#d-save').onclick = () => {
    const v = $('#d-when').value; if (!v) return;
    const d = new Date(v);
    if (d > new Date(Date.now() + 5 * 60000)) { toast('Essa data ainda não chegou.'); return; }
    m.history.push(d.toISOString()); save(); syncReminders(); closeSheet(); render();
    const n = nextDose(m);
    toast('Dose registrada. Próxima: ' + fmtDate(n) + ' às ' + fmtTime(n) + '.');
    askNotifOnce();
  };
}

function medHistory(m) {
  const h = m.history.slice().sort().reverse();
  openSheet('<h2>Histórico</h2><p class="muted" style="margin:-6px 0 10px">' + esc(m.name) + '</p>' +
    (h.length ? '<div class="card">' + h.slice(0, 40).map((iso) => { const d = new Date(iso); return '<div class="list-item"><div class="grow"><div class="t">' + fmtDate(d) + '</div><div class="s">' + DIAS[d.getDay()] + ' às ' + fmtTime(d) + '</div></div><button class="icon-btn" data-del="' + esc(iso) + '" aria-label="Apagar">' + ico('trash', 18) + '</button></div>'; }).join('') + '</div>' : '<p class="empty">Nenhuma dose registrada.</p>'));
  $('#sheet').onclick = (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const i = m.history.indexOf(b.dataset.del); if (i >= 0) m.history.splice(i, 1);
    save(); syncReminders(); medHistory(m); render();
  };
}

/* lembretes nativos */
function hashId(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) % 400000; }
function syncReminders() {
  if (!NATIVE) return;
  try {
    window.Android.cancelAll();
    const now = Date.now();
    S.meds.forEach((m) => {
      const n = nextDose(m); if (!n) return;
      const base = hashId(m.id) * 2 + 1000;
      if (n.getTime() > now) window.Android.schedule(base, n.getTime(), 'Hora do remédio: ' + m.name, (m.dose ? m.dose + '. ' : '') + 'Toque para abrir e registrar a dose.');
      if (m.remindBefore && intervalHours(m) >= 24 * 6) {
        const before = n.getTime() - 86400000;
        if (before > now) window.Android.schedule(base + 1, before, 'Amanhã: ' + m.name, 'A próxima dose é amanhã às ' + fmtTime(n) + '.');
      }
    });
  } catch (e) { /* sem lembretes */ }
}
function askNotifOnce() {
  if (!NATIVE || S.meta.notifAsked) return;
  S.meta.notifAsked = true; save();
  try { if (!window.Android.notificationsAllowed()) window.Android.askNotifications(); } catch (e) { }
}

/* ======================================================
   CICLO
   ====================================================== */
const SYMPTOMS = [['colica', 'Cólica'], ['cabeca', 'Dor de cabeça'], ['inchaco', 'Inchaço'], ['seios', 'Seios sensíveis'], ['acne', 'Acne'], ['cansaco', 'Cansaço'], ['nausea', 'Enjoo'], ['costas', 'Dor nas costas'], ['fome', 'Mais fome'], ['insonia', 'Insônia']];
const MOODS = [['feliz', 'Feliz'], ['calma', 'Calma'], ['sensivel', 'Sensível'], ['irritada', 'Irritada'], ['triste', 'Triste'], ['ansiosa', 'Ansiosa']];
const FLOWS = [['leve', 'Leve'], ['medio', 'Médio'], ['intenso', 'Intenso']];

function periodStarts() {
  const days = Object.keys(S.periodDays).sort();
  const starts = [];
  days.forEach((d, i) => { if (i === 0 || daysBetween(days[i - 1], d) > 2) starts.push(d); });
  return { days: days, starts: starts };
}
function cycleStats() {
  const { days, starts } = periodStarts();
  const lens = [];
  for (let i = 1; i < starts.length; i++) { const l = daysBetween(starts[i - 1], starts[i]); if (l >= 18 && l <= 60) lens.push(l); }
  const recent = lens.slice(-6);
  const avg = recent.length ? round(recent.reduce((a, b) => a + b, 0) / recent.length) : 28;
  const plens = starts.map((s) => { let n = 1; while (S.periodDays[addDays(s, n)]) n++; return n; }).slice(-6);
  const pavg = plens.length ? Math.max(2, round(plens.reduce((a, b) => a + b, 0) / plens.length)) : 5;
  const last = starts[starts.length - 1] || null;
  let next = last ? addDays(last, avg) : null;
  if (next) while (daysBetween(today(), next) < 0) next = addDays(next, avg); // passou sem registro
  return { days: days, starts: starts, avg: avg, pavg: pavg, last: last, next: next, measured: recent.length > 0, inPeriod: !!S.periodDays[today()] };
}

function renderCycle() {
  const st = cycleStats();
  if (!view.calMonth) { const d = new Date(); view.calMonth = [d.getFullYear(), d.getMonth()]; }
  const [y, mo] = view.calMonth;
  const first = new Date(y, mo, 1), startW = first.getDay(), nDays = new Date(y, mo + 1, 0).getDate();
  const predicted = {};
  if (st.next) for (let k = 0; k < 3; k++) { const s = addDays(st.next, st.avg * k); for (let i = 0; i < st.pavg; i++) predicted[addDays(s, i)] = 1; }
  let cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((w) => '<div class="wd">' + w + '</div>').join('');
  for (let i = 0; i < startW; i++) cells += '<div></div>';
  for (let d = 1; d <= nDays; d++) {
    const key = y + '-' + pad(mo + 1) + '-' + pad(d);
    const cls = [S.periodDays[key] ? 'per' : (predicted[key] && key >= today() ? 'pred' : ''), key === today() ? 'today' : ''].join(' ');
    const sym = S.symptoms[key] && ((S.symptoms[key].s || []).length || S.symptoms[key].humor || S.symptoms[key].nota);
    cells += '<button class="' + cls + '" data-day="' + key + '" aria-label="' + d + ' de ' + MESES[mo] + '">' + d + (sym ? '<i></i>' : '') + '</button>';
  }
  let headline, sub;
  if (st.inPeriod) {
    const s = st.starts[st.starts.length - 1];
    headline = 'Dia ' + (daysBetween(s, today()) + 1) + ' da menstruação'; sub = 'Cuide-se e beba bastante água.';
  } else if (st.last) {
    const cd = daysBetween(st.last, today()) + 1, left = daysBetween(today(), st.next);
    headline = 'Dia ' + cd + ' do ciclo';
    sub = left === 0 ? 'A menstruação pode chegar hoje.' : 'Próxima menstruação prevista em ~' + left + (left === 1 ? ' dia' : ' dias') + ' (' + fmtShort(parseYmd(st.next)) + ').';
  } else { headline = 'Vamos começar'; sub = 'Toque nos dias em que você menstruou para eu aprender o seu ciclo.'; }
  return '<div class="top"><div><h1>Ciclo</h1><div class="sub">Menstruação e sintomas</div></div></div>' +
    '<div class="card hero rose"><div class="bubble"><b>' + esc(headline) + '</b><p class="small">' + esc(sub) + '</p>' +
    '<button class="btn sm" style="margin-top:12px;background:var(--secondary)" data-act="period-today">' + (st.inPeriod ? 'Registrar sintomas de hoje' : 'Menstruei hoje') + '</button></div>' + jabu({ prop: 'flor', mood: st.inPeriod ? 'sono' : 'feliz' }) + '</div>' +
    '<div class="card"><div class="row between" style="margin-bottom:10px"><button class="icon-btn" data-act="cal-prev" aria-label="Mês anterior">' + ico('left') + '</button><h3>' + MESES[mo].replace(/^./, (c) => c.toUpperCase()) + ' ' + y + '</h3><button class="icon-btn" data-act="cal-next" aria-label="Próximo mês">' + ico('right') + '</button></div>' +
    '<div class="cal">' + cells + '</div>' +
    '<div class="legend"><span><span class="dot" style="background:var(--secondary)"></span>Menstruação</span><span><span class="dot" style="border:2px dashed var(--secondary)"></span>Previsão</span><span><span class="dot" style="background:var(--primary);width:6px;height:6px"></span>Sintomas</span></div></div>' +
    '<div class="card"><div class="two"><div><div class="tiny muted">Ciclo médio</div><div class="big">' + st.avg + '<span class="small muted"> dias</span></div></div><div><div class="tiny muted">Menstruação média</div><div class="big">' + st.pavg + '<span class="small muted"> dias</span></div></div></div>' +
    (st.measured ? '' : '<p class="note" style="margin-top:8px">Uso 28 e 5 dias como padrão até ter pelo menos dois ciclos registrados.</p>') + '</div>' +
    recentSymptoms() +
    '<p class="note" style="margin:6px 4px">A previsão é só uma estimativa. Com a injeção trimestral é comum o ciclo ficar irregular ou a menstruação diminuir ou parar. Converse com sua médica se algo mudar.</p>';
}

function recentSymptoms() {
  const keys = Object.keys(S.symptoms).filter((k) => { const s = S.symptoms[k]; return (s.s || []).length || s.humor || s.nota; }).sort().reverse().slice(0, 5);
  if (!keys.length) return '';
  const lab = (arr, k) => (arr.find((x) => x[0] === k) || [k, k])[1];
  return '<div class="section-title"><h3>Registros recentes</h3></div><div class="card">' + keys.map((k) => {
    const s = S.symptoms[k];
    const parts = (s.s || []).map((x) => lab(SYMPTOMS, x));
    if (s.humor) parts.push('humor: ' + lab(MOODS, s.humor).toLowerCase());
    return '<button class="list-item" style="width:100%;text-align:left" data-day="' + k + '"><div class="grow"><div class="t">' + fmtShort(parseYmd(k)) + (S.periodDays[k] ? ' · <span style="color:var(--secondary)">menstruação</span>' : '') + '</div><div class="s">' + esc(parts.join(', ') || 'anotação') + (s.nota ? ' · "' + esc(s.nota.slice(0, 50)) + '"' : '') + '</div></div>' + ico('right', 18) + '</button>';
  }).join('') + '</div>';
}

function dayForm(key) {
  const sym = Object.assign({ s: [], humor: '', nota: '' }, S.symptoms[key] || {});
  sym.s = (sym.s || []).slice();
  let flow = S.periodDays[key] || '';
  const draw = () => {
    openSheet('<h2>' + DIAS[parseYmd(key).getDay()].replace(/^./, (c) => c.toUpperCase()) + ', ' + fmtShort(parseYmd(key)) + '</h2>' +
      '<div class="field"><span>Menstruação</span><div class="chips"><button class="chip rose' + (!flow ? ' on' : '') + '" data-flow="">Não</button>' + FLOWS.map(([k, l]) => '<button class="chip rose' + (flow === k ? ' on' : '') + '" data-flow="' + k + '">' + l + '</button>').join('') + '</div></div>' +
      '<div class="field"><span>Sintomas</span><div class="chips">' + SYMPTOMS.map(([k, l]) => '<button class="chip' + (sym.s.indexOf(k) >= 0 ? ' on' : '') + '" data-sym="' + k + '">' + l + '</button>').join('') + '</div></div>' +
      '<div class="field"><span>Humor</span><div class="chips">' + MOODS.map(([k, l]) => '<button class="chip' + (sym.humor === k ? ' on' : '') + '" data-mood="' + k + '">' + l + '</button>').join('') + '</div></div>' +
      '<label class="field"><span>Anotação</span><textarea class="input" id="c-note" placeholder="Como você está se sentindo?">' + esc(sym.nota) + '</textarea></label>' +
      '<button class="btn block" id="c-save">Salvar</button>');
    $('#sheet').onclick = (e) => {
      const keep = () => { sym.nota = $('#c-note').value; };
      const f = e.target.closest('[data-flow]'); if (f) { keep(); flow = f.dataset.flow; draw(); return; }
      const s = e.target.closest('[data-sym]'); if (s) { keep(); const i = sym.s.indexOf(s.dataset.sym); if (i >= 0) sym.s.splice(i, 1); else sym.s.push(s.dataset.sym); draw(); return; }
      const m = e.target.closest('[data-mood]'); if (m) { keep(); sym.humor = sym.humor === m.dataset.mood ? '' : m.dataset.mood; draw(); return; }
      if (e.target.closest('#c-save')) {
        keep();
        if (flow) S.periodDays[key] = flow; else delete S.periodDays[key];
        if (sym.s.length || sym.humor || sym.nota.trim()) S.symptoms[key] = { s: sym.s, humor: sym.humor, nota: sym.nota.trim() }; else delete S.symptoms[key];
        save(); closeSheet(); render(); toast('Dia salvo.');
      }
    };
  };
  draw();
}

/* ======================================================
   PERFIL E META DE CALORIAS
   ====================================================== */
const ACTIVITY = [['1.2', 'Sedentária', 'pouco exercício'], ['1.375', 'Leve', '1 a 3x/semana'], ['1.55', 'Moderada', '3 a 5x/semana'], ['1.725', 'Intensa', '6 ou 7x/semana']];
const PACE = [['250', 'Devagar', '~0,25 kg/semana'], ['500', 'Moderado', '~0,5 kg/semana'], ['750', 'Mais rápido', '~0,75 kg/semana']];
function currentWeight() { const w = S.weights.slice().sort((a, b) => a.d < b.d ? -1 : 1); return w.length ? w[w.length - 1].kg : null; }
function ageFrom(birth) {
  if (!birth) return null;
  const b = parseYmd(birth), n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a >= 0 && a < 120 ? a : null;
}
function calc() {
  const p = S.profile, kg = currentWeight(), cm = num(p.height), age = ageFrom(p.birth);
  const manual = num(p.manualGoal);
  if (!(kg && cm && age !== null)) return { ready: false, goal: manual || null, manual: !!manual };
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (p.sex === 'm' ? 5 : -161);
  const tdee = bmr * (num(p.activity) || 1.375);
  const bmi = kg / Math.pow(cm / 100, 2);
  const floor = p.sex === 'm' ? 1500 : 1200;
  let goal, note = '';
  if (bmi < 18.5) { goal = tdee; note = 'Seu IMC já está abaixo de 18,5, então a meta fica para manter o peso. Para emagrecer, vale conversar com uma médica ou nutricionista.'; }
  else if (age < 18) { goal = tdee; note = 'Antes dos 18 anos, a meta fica para manter o peso. Um médico ou nutricionista pode orientar melhor.'; }
  else {
    goal = tdee - (num(p.pace) || 500);
    if (goal < floor) { goal = floor; note = 'A meta ficou no mínimo seguro de ' + floor + ' kcal por dia. Não recomendo comer menos que isso sem acompanhamento.'; }
  }
  goal = Math.round(goal / 10) * 10;
  return { ready: true, bmr: round(bmr), tdee: round(tdee), bmi: bmi, age: age, kg: kg, auto: goal, goal: manual || goal, manual: !!manual, note: note };
}

function renderProfile() {
  const p = S.profile, c = calc();
  const ws = S.weights.slice().sort((a, b) => a.d < b.d ? -1 : 1);
  return '<div class="top"><div><h1>Perfil</h1><div class="sub">Seus dados e a meta do dia</div></div></div>' +
    '<div class="card hero peach"><div class="bubble"><b>' + (c.goal ? c.goal + ' kcal por dia' : 'Sua meta aparece aqui') + '</b><p class="small">' +
    (c.ready ? (c.manual ? 'Meta personalizada por você. A calculada seria ' + c.auto + ' kcal.' : 'Estimativa para emagrecer com segurança.') : 'Preencha nascimento, altura e peso para eu calcular.') + '</p></div>' + jabu({ prop: 'coracao' }) + '</div>' +
    (c.ready ? '<div class="card"><div class="two" style="row-gap:14px">' +
      '<div><div class="tiny muted">Idade</div><div class="big">' + c.age + '</div></div>' +
      '<div><div class="tiny muted">IMC</div><div class="big">' + c.bmi.toFixed(1).replace('.', ',') + '</div></div>' +
      '<div><div class="tiny muted">Gasto em repouso</div><div class="big">' + c.bmr + '<span class="small muted"> kcal</span></div></div>' +
      '<div><div class="tiny muted">Gasto no dia</div><div class="big">' + c.tdee + '<span class="small muted"> kcal</span></div></div></div>' +
      (c.note ? '<p class="small" style="margin-top:12px;background:var(--warn-soft);padding:10px 12px;border-radius:12px">' + esc(c.note) + '</p>' : '') +
      '<p class="note" style="margin-top:10px">Cálculo pela fórmula de Mifflin-St Jeor. É uma estimativa, não substitui orientação médica ou de nutricionista.</p></div>' : '') +
    '<div class="section-title"><h3>Seus dados</h3></div><div class="card">' +
    '<label class="field"><span>Como posso te chamar?</span><input class="input" data-p="name" value="' + esc(p.name) + '" placeholder="Seu nome"></label>' +
    '<div class="two"><label class="field"><span>Nascimento</span><input class="input" type="date" data-p="birth" value="' + esc(p.birth) + '"></label>' +
    '<label class="field"><span>Altura (cm)</span><input class="input" type="number" inputmode="numeric" data-p="height" value="' + esc(p.height) + '" placeholder="165"></label></div>' +
    '<div class="field"><span>Sexo (usado na fórmula)</span><div class="chips"><button class="chip' + (p.sex === 'f' ? ' on' : '') + '" data-sex="f">Feminino</button><button class="chip' + (p.sex === 'm' ? ' on' : '') + '" data-sex="m">Masculino</button></div></div>' +
    '<label class="field"><span>Atividade física</span><select class="input" data-p="activity">' + ACTIVITY.map(([v, l, d]) => '<option value="' + v + '"' + (p.activity === v ? ' selected' : '') + '>' + l + ' (' + d + ')</option>').join('') + '</select></label>' +
    '<label class="field"><span>Ritmo para emagrecer</span><select class="input" data-p="pace">' + PACE.map(([v, l, d]) => '<option value="' + v + '"' + (p.pace === v ? ' selected' : '') + '>' + l + ' (' + d + ')</option>').join('') + '</select></label>' +
    '<label class="field" style="margin-bottom:0"><span>Meta personalizada (opcional, kcal)</span><input class="input" type="number" inputmode="numeric" data-p="manualGoal" value="' + esc(p.manualGoal) + '" placeholder="Deixe vazio para usar a calculada"></label></div>' +
    '<div class="section-title"><h3>Peso</h3><button class="link" data-act="weight-add">+ Registrar peso</button></div><div class="card">' +
    (ws.length ? weightChart(ws) + ws.slice(-5).reverse().map((w) => '<div class="list-item"><div class="grow"><div class="t">' + String(w.kg).replace('.', ',') + ' kg</div><div class="s">' + fmtDate(parseYmd(w.d)) + '</div></div><button class="icon-btn" data-wdel="' + esc(w.id) + '" aria-label="Apagar">' + ico('trash', 18) + '</button></div>').join('')
      : '<div class="empty">Nenhum peso registrado.<br><button class="btn sm" style="margin-top:10px" data-act="weight-add">Registrar peso</button></div>') + '</div>' +
    '<div class="section-title"><h3>Lembretes</h3></div><div class="card">' + notifBlock() + '</div>' +
    '<div class="section-title"><h3>Atualizações</h3></div><div class="card" id="upd-card">' + updateBlock() + '</div>' +
    '<div class="section-title"><h3>Cópia de segurança</h3></div><div class="card"><p class="small muted" style="margin-bottom:12px">Seus registros ficam só neste celular. Guarde uma cópia de vez em quando (no WhatsApp, e-mail ou Drive).</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm soft" data-act="backup">Fazer cópia</button><button class="btn sm ghost" data-act="restore">Restaurar cópia</button></div></div>' +
    '<p class="note" style="margin:14px 4px">Calorias dos alimentos: TACO, Tabela Brasileira de Composição de Alimentos, 4ª ed. (NEPA/UNICAMP, 2011). Medidas caseiras: IBGE, POF 2008-2009. Jabu é a mascote deste app.</p>';
}

function weightChart(ws) {
  if (ws.length < 2) return '';
  const pts = ws.slice(-12), W = 300, H = 90;
  const vals = pts.map((w) => w.kg), mn = Math.min.apply(null, vals) - 0.5, mx = Math.max.apply(null, vals) + 0.5;
  const xy = pts.map((w, i) => [round(10 + i * (W - 20) / (pts.length - 1)), round(H - 12 - (w.kg - mn) / (mx - mn) * (H - 24))]);
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;margin-bottom:6px"><polyline points="' + xy.map((p) => p.join(',')).join(' ') + '" fill="none" stroke="#F9876F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    xy.map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#fff" stroke="#F9876F" stroke-width="2.5"/>').join('') + '</svg>';
}

function notifBlock() {
  if (!NATIVE) return '<p class="small muted">Os lembretes funcionam no app instalado no celular.</p>';
  let ok = true; try { ok = window.Android.notificationsAllowed(); } catch (e) { }
  return '<div class="row between"><div class="small">' + (ok ? 'Notificações permitidas. Aviso na hora de cada dose.' : 'As notificações estão desligadas para este app.') + '</div>' +
    (ok ? '<button class="btn sm soft" data-act="notif-test">Testar</button>' : '<button class="btn sm" data-act="notif-ask">Permitir</button>') + '</div>';
}

function weightForm() {
  openSheet('<h2>Registrar peso</h2><div class="two"><label class="field"><span>Peso (kg)</span><input class="input" id="w-kg" type="number" inputmode="decimal" step="0.1" placeholder="68,5" value="' + esc(currentWeight() || '') + '"></label>' +
    '<label class="field"><span>Data</span><input class="input" id="w-d" type="date" value="' + today() + '"></label></div><button class="btn block" id="w-save">Salvar</button>');
  $('#w-save').onclick = () => {
    const kg = num($('#w-kg').value), d = $('#w-d').value || today();
    if (!(kg > 20 && kg < 400)) { toast('Confira o peso.'); return; }
    S.weights = S.weights.filter((w) => w.d !== d);
    S.weights.push({ id: uid(), d: d, kg: Math.round(kg * 10) / 10 });
    save(); closeSheet(); render(); toast('Peso salvo.');
  };
}

function backup() {
  const data = JSON.stringify({ app: 'jabu-saude', v: 1, em: new Date().toISOString(), dados: S });
  if (NATIVE) { window.Android.share('Cópia do Jabu Saúde ' + fmtDate(new Date()), data); return; }
  openSheet('<h2>Cópia de segurança</h2><textarea class="input" readonly style="min-height:200px">' + esc(data) + '</textarea>');
}
function restore() {
  openSheet('<h2>Restaurar cópia</h2><p class="small muted" style="margin-bottom:12px">Cole aqui o texto da cópia. Isso substitui os dados atuais deste celular.</p><textarea class="input" id="r-txt" style="min-height:180px"></textarea><button class="btn block" style="margin-top:12px" id="r-go">Restaurar</button>');
  $('#r-go').onclick = (e) => {
    let obj; try { obj = JSON.parse($('#r-txt').value); } catch (err) { toast('Esse texto não parece uma cópia do app.'); return; }
    if (!obj || obj.app !== 'jabu-saude' || !obj.dados) { toast('Esse texto não parece uma cópia do app.'); return; }
    if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Toque de novo para substituir'; return; }
    S = Object.assign(blank(), obj.dados); save(); syncReminders(); closeSheet(); render(); toast('Cópia restaurada.');
  };
}

/* ======================================================
   COMIDA
   ====================================================== */
const MEALS = [['cafe', 'Café da manhã'], ['almoco', 'Almoço'], ['lanche', 'Lanches'], ['jantar', 'Jantar']];
const FOODS = (window.TACO || []).filter((f) => f[3] != null).map((f) => ({ id: 't' + f[0], name: f[1], group: f[2], kcal: f[3], p: f[4], c: f[5], g: f[6], ms: f[7] || [], key: norm(f[1] + ' ' + f[2]) }));
const allFoods = () => S.custom.map((c) => Object.assign({ ms: [], group: 'Meus alimentos', key: norm(c.name) }, c)).concat(FOODS);
const findFood = (id) => allFoods().find((f) => f.id === id);
const dayItems = (d) => S.food[d] || [];
function totals(d) {
  return dayItems(d).reduce((t, x) => { t.kcal += x.kcal; t.p += x.p || 0; t.c += x.c || 0; t.g += x.g || 0; return t; }, { kcal: 0, p: 0, c: 0, g: 0 });
}
function ring(value, goal, size) {
  const r = (size - 14) / 2, C = 2 * Math.PI * r, pct = goal ? Math.min(value / goal, 1) : 0, over = goal && value > goal;
  return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#F6E6DF" stroke-width="12"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (over ? '#E2674E' : '#F9876F') + '" stroke-width="12" stroke-linecap="round" opacity="' + (pct > 0 ? 1 : 0) + '" stroke-dasharray="' + (C * pct).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>' +
    '<div class="center"><div><div class="big" style="font-size:' + (size > 120 ? 30 : 22) + 'px">' + round(value) + '</div><div class="tiny muted">' + (goal && size > 110 ? 'de ' + goal + ' kcal' : 'kcal') + '</div></div></div></div>';
}
function dayLabel(d) {
  const diff = daysBetween(today(), d);
  if (diff === 0) return 'Hoje'; if (diff === -1) return 'Ontem'; if (diff === 1) return 'Amanhã';
  const dt = parseYmd(d); return DIAS[dt.getDay()].replace(/^./, (c) => c.toUpperCase()) + ', ' + fmtShort(dt);
}
function statusLine(t, goal) {
  if (!goal) return '<span class="muted">Complete o perfil para ter uma meta.</span>';
  const diff = round(goal - t.kcal);
  if (diff >= 0) return 'Faltam <b>' + diff + ' kcal</b> para a meta.';
  return '<span style="color:#C2504A">Você passou <b>' + (-diff) + ' kcal</b> da meta.</span>';
}

function renderFood() {
  const d = view.foodDay, t = totals(d), goal = calc().goal;
  return '<div class="top"><div><h1>Comida</h1><div class="sub">Diário de alimentos</div></div></div>' +
    '<div class="row between" style="margin-bottom:12px"><button class="icon-btn" data-act="day-prev" aria-label="Dia anterior">' + ico('left') + '</button><h3>' + dayLabel(d) + '</h3><button class="icon-btn" data-act="day-next" aria-label="Próximo dia"' + (d >= today() ? ' disabled style="opacity:.35"' : '') + '>' + ico('right') + '</button></div>' +
    '<div class="card"><div class="row" style="gap:16px">' + ring(t.kcal, goal, 128) + '<div class="grow"><p class="small">' + statusLine(t, goal) + '</p>' +
    (goal ? '<div class="bar" style="margin-top:10px"><i style="width:' + Math.min(100, t.kcal / goal * 100).toFixed(0) + '%;' + (t.kcal > goal ? 'background:#E2674E' : '') + '"></i></div>' : '') + '</div></div>' +
    '<div class="macros"><div><span class="tiny muted">Proteína</span><b>' + round(t.p) + ' g</b></div><div><span class="tiny muted">Carboidrato</span><b>' + round(t.c) + ' g</b></div><div><span class="tiny muted">Gordura</span><b>' + round(t.g) + ' g</b></div></div></div>' +
    MEALS.map(([k, l]) => {
      const items = dayItems(d).filter((x) => x.meal === k), sum = items.reduce((a, x) => a + x.kcal, 0);
      return '<div class="card"><div class="meal-head"><h3>' + l + '</h3><span class="small muted">' + round(sum) + ' kcal</span></div>' +
        items.map((x) => '<div class="list-item"><div class="grow"><div class="t">' + esc(x.name) + '</div><div class="s">' + esc(x.qty || (x.grams + ' g')) + ' · ' + round(x.kcal) + ' kcal</div></div><button class="icon-btn" data-fdel="' + esc(x.id) + '" aria-label="Remover">' + ico('trash', 18) + '</button></div>').join('') +
        '<button class="btn sm soft" style="margin-top:10px" data-act="food-add" data-meal="' + k + '">' + ico('plus', 18) + 'Adicionar</button></div>';
    }).join('');
}

function foodSearch(meal) {
  const draw = (q) => {
    const res = searchFoods(q);
    $('#f-res').innerHTML = (q ? '' : '<div class="tiny muted" style="margin:10px 4px 0">' + (S.recent.length ? 'Usados recentemente' : 'Sugestões') + '</div>') +
      res.map((f) => '<button class="food-res" data-fid="' + esc(f.id) + '"><span><span class="n">' + esc(f.name) + '</span><br><span class="tiny muted">' + esc(f.group) + '</span></span><span class="k">' + round(f.kcal) + ' kcal<br><span class="tiny muted" style="font-weight:400">por 100 g</span></span></button>').join('') +
      (q && !res.length ? '<p class="empty">Não achei "' + esc(q) + '" na tabela TACO.</p>' : '') +
      (q ? '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">' + (NATIVE ? '<button class="btn sm soft" data-act="off">' + ico('search', 16) + 'Buscar na internet</button>' : '') + '<button class="btn sm ghost" data-act="custom">Criar alimento</button></div>' : '');
  };
  openSheet('<h2>Adicionar em ' + MEALS.find((m) => m[0] === meal)[1].toLowerCase() + '</h2>' +
    '<div class="search">' + ico('search', 20) + '<input class="input" id="f-q" placeholder="Buscar alimento: ovo, arroz, banana..." autocomplete="off"></div><div id="f-res"></div>');
  draw('');
  $('#f-q').oninput = (e) => draw(e.target.value.trim());
  $('#sheet').onclick = (e) => {
    const b = e.target.closest('[data-fid]'); if (b) { const f = findFood(b.dataset.fid) || (foodSearch.web || {})[b.dataset.fid]; if (f) portionForm(f, meal); return; }
    if (e.target.closest('[data-act="custom"]')) { customFoodForm(meal, $('#f-q').value.trim()); return; }
    if (e.target.closest('[data-act="off"]')) { webSearch($('#f-q').value.trim(), meal); }
  };
}

function searchFoods(q) {
  if (!q) {
    const rec = S.recent.map(findFood).filter(Boolean);
    if (rec.length) return rec.slice(0, 12);
    return ['Ovo, de galinha, inteiro, cozido/10minutos', 'Arroz, tipo 1, cozido', 'Feijão, carioca, cozido', 'Banana, prata, crua', 'Pão, trigo, francês', 'Frango, peito, sem pele, grelhado', 'Café, infusão 10%', 'Leite, de vaca, integral']
      .map((n) => FOODS.find((f) => f.name === n)).filter(Boolean);
  }
  const words = norm(q).split(/\s+/).filter(Boolean);
  const scored = [];
  allFoods().forEach((f) => {
    if (!words.every((w) => f.key.indexOf(w) >= 0)) return;
    const nn = norm(f.name);
    let s = 0;
    if (nn.startsWith(words[0])) s -= 10;
    if (f.group === 'Meus alimentos') s -= 20;
    if (/\bcru(a)?\b/.test(nn)) s += 2;
    s += nn.length / 40;
    scored.push([s, f]);
  });
  return scored.sort((a, b) => a[0] - b[0]).slice(0, 40).map((x) => x[1]);
}

function measureLabel(l) { return /^(metade|porção|meia)/.test(l) ? l : '1 ' + l; }
function portionForm(f, meal) {
  const measures = (f.ms || []).slice(0, 6);
  openSheet('<h2 style="margin-bottom:4px">' + esc(f.name) + '</h2><p class="small muted" style="margin-bottom:14px">' + round(f.kcal) + ' kcal em 100 g' + (f.src ? ' · ' + esc(f.src) : '') + '</p>' +
    '<label class="field"><span>Quantidade em gramas</span><input class="input" id="p-g" type="number" inputmode="decimal" value="100"></label>' +
    '<div class="chips" style="margin:-4px 0 14px">' + measures.map(([l, g]) => '<button class="chip" data-g="' + g + '" data-l="' + esc(l) + '">' + esc(measureLabel(l)) + ' (' + String(g).replace('.', ',') + ' g)</button>').join('') + [50, 100, 150, 200].map((g) => '<button class="chip" data-g="' + g + '">' + g + ' g</button>').join('') + '</div>' +
    '<label class="field"><span>Refeição</span><select class="input" id="p-meal">' + MEALS.map(([k, l]) => '<option value="' + k + '"' + (k === meal ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
    '<div class="card peach row between" style="box-shadow:none"><span class="small">Total</span><span class="big" id="p-k">' + round(f.kcal) + ' kcal</span></div>' +
    '<button class="btn block" id="p-add">Adicionar</button>');
  let label = '';
  const upd = () => { const g = num($('#p-g').value) || 0; $('#p-k').textContent = round(f.kcal * g / 100) + ' kcal'; };
  $('#p-g').oninput = () => { label = ''; upd(); };
  $('#sheet').onclick = (e) => {
    const c = e.target.closest('[data-g]');
    if (c) { $('#p-g').value = c.dataset.g; label = c.dataset.l ? measureLabel(c.dataset.l) : ''; upd(); return; }
    if (e.target.closest('#p-add')) {
      const g = num($('#p-g').value);
      if (!(g > 0)) { toast('Informe a quantidade.'); return; }
      const k = g / 100, d = view.foodDay;
      (S.food[d] = S.food[d] || []).push({ id: uid(), meal: $('#p-meal').value, fid: f.id, name: f.name, grams: g, qty: label ? label + ' (' + g + ' g)' : '', kcal: f.kcal * k, p: (f.p || 0) * k, c: (f.c || 0) * k, g: (f.g || 0) * k });
      if (f.id.charAt(0) === 'w' && !S.custom.some((x) => x.id === f.id)) S.custom.push({ id: f.id, name: f.name, kcal: f.kcal, p: f.p, c: f.c, g: f.g });
      S.recent = [f.id].concat(S.recent.filter((x) => x !== f.id)).slice(0, 15);
      save(); closeSheet(); render(); toast(round(f.kcal * k) + ' kcal adicionadas.');
    }
  };
}

function customFoodForm(meal, name) {
  openSheet('<h2>Criar alimento</h2><p class="small muted" style="margin:-6px 0 14px">Use os valores da embalagem, sempre por 100 g.</p>' +
    '<label class="field"><span>Nome</span><input class="input" id="cf-n" value="' + esc(name || '') + '"></label>' +
    '<label class="field"><span>Calorias em 100 g</span><input class="input" id="cf-k" type="number" inputmode="decimal"></label>' +
    '<div class="two"><label class="field"><span>Proteína (g)</span><input class="input" id="cf-p" type="number" inputmode="decimal"></label><label class="field"><span>Carboidrato (g)</span><input class="input" id="cf-c" type="number" inputmode="decimal"></label></div>' +
    '<label class="field"><span>Gordura (g)</span><input class="input" id="cf-g" type="number" inputmode="decimal"></label>' +
    '<button class="btn block" id="cf-save">Salvar e escolher quantidade</button>');
  $('#cf-save').onclick = () => {
    const n = $('#cf-n').value.trim(), k = num($('#cf-k').value);
    if (!n || !(k >= 0)) { toast('Preencha nome e calorias.'); return; }
    const f = { id: 'c' + uid(), name: n, kcal: k, p: num($('#cf-p').value) || 0, c: num($('#cf-c').value) || 0, g: num($('#cf-g').value) || 0 };
    S.custom.push(f); save();
    portionForm(Object.assign({ ms: [], group: 'Meus alimentos' }, f), meal);
  };
}

/* busca online (Open Food Facts), só no app instalado */
const pending = {};
window.onHttp = function (id, text) { const cb = pending[id]; delete pending[id]; if (cb) cb(text); };
function httpGet(url, cb) { const id = uid(); pending[id] = cb; window.Android.httpGet(id, url); }
function webSearch(q, meal) {
  if (!q) return;
  $('#f-res').innerHTML = '<p class="empty">Buscando "' + esc(q) + '" na internet...</p>';
  const url = 'https://br.openfoodfacts.org/cgi/search.pl?search_simple=1&json=1&page_size=25&fields=code,product_name,brands,nutriments&search_terms=' + encodeURIComponent(q);
  httpGet(url, (text) => {
    if (!$('#f-res')) return;
    let items = [];
    try {
      if (text.indexOf('ERRO:') === 0) throw new Error();
      items = (JSON.parse(text).products || []).map((p) => {
        const n = p.nutriments || {};
        let k = n['energy-kcal_100g']; if (k == null && n.energy_100g != null) k = n.energy_100g / 4.184;
        if (k == null || !p.product_name) return null;
        return { id: 'w' + p.code, name: (p.product_name + (p.brands ? ' (' + String(p.brands).split(',')[0] + ')' : '')).slice(0, 90), group: 'Open Food Facts', src: 'Open Food Facts', kcal: Number(k) || 0, p: Number(n.proteins_100g) || 0, c: Number(n.carbohydrates_100g) || 0, g: Number(n.fat_100g) || 0, ms: [] };
      }).filter(Boolean);
    } catch (e) { $('#f-res').innerHTML = '<p class="empty">Não consegui buscar agora. Confira a internet ou crie o alimento com os dados da embalagem.</p><button class="btn sm ghost" data-act="custom">Criar alimento</button>'; return; }
    foodSearch.web = {}; items.forEach((f) => { foodSearch.web[f.id] = f; });
    $('#f-res').innerHTML = '<div class="tiny muted" style="margin:10px 4px 0">Resultados da internet (Open Food Facts). Confira com a embalagem.</div>' +
      (items.length ? items.map((f) => '<button class="food-res" data-fid="' + esc(f.id) + '"><span class="n">' + esc(f.name) + '</span><span class="k">' + round(f.kcal) + ' kcal<br><span class="tiny muted" style="font-weight:400">por 100 g</span></span></button>').join('') : '<p class="empty">Nada encontrado.</p>') +
      '<button class="btn sm ghost" style="margin-top:12px" data-act="custom">Criar alimento</button>';
  });
}

/* ======================================================
   INÍCIO
   ====================================================== */
function greeting() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
function renderHome() {
  const name = S.profile.name.trim();
  const med = medsSorted().find((m) => nextDose(m));
  const st = cycleStats(), c = calc(), t = totals(today());
  let msg = 'Que bom te ver por aqui. Vamos cuidar de você hoje?', mood = 'feliz', prop = 'coracao';
  if (med) {
    const n = nextDose(med), w = whenText(n);
    if (w.cls === 'late') { msg = 'Miau! A dose de ' + med.name + (w.text.indexOf('era') === 0 ? ' ' : ' está ') + w.text + '. Já tomou?'; mood = 'alerta'; prop = 'pilula'; }
    else if (w.label === 'Hoje' || w.label === 'Amanhã') { msg = med.name + ': a próxima dose é ' + w.text + '.'; prop = 'pilula'; }
  }
  if (!S.meds.length && !c.ready) msg = 'Oi! Eu sou a Jabu. Comece pelo seu perfil e pelos seus remédios.';
  const n = med && nextDose(med), w = n && whenText(n);
  return '<div class="top"><div><span class="pill-title">Jabu Saúde</span><h1>' + greeting() + (name ? ', ' + esc(name) : '') + '</h1><div class="sub">' + DIAS[new Date().getDay()].replace(/^./, (x) => x.toUpperCase()) + ', ' + new Date().getDate() + ' de ' + MESES[new Date().getMonth()] + '</div></div></div>' +
    '<div id="home-update"></div>' +
    '<div class="card hero peach"><div class="bubble"><b>' + (w && w.cls === 'late' ? 'Atenção' : 'Oi!') + '</b><p class="small">' + esc(msg) + '</p></div>' + jabu({ mood: mood, prop: prop }) + '</div>' +
    '<div class="section-title"><h3>Próximo remédio</h3><button class="link" data-tab="remedios">ver todos</button></div>' +
    (med ? medCard(med, true) : '<div class="card row"><div class="med-ico" style="background:var(--primary-soft);color:var(--primary)">' + ico('pill', 24) + '</div><div class="grow small">' + (S.meds.length ? 'Registre a última dose dos seus remédios.' : 'Nenhum remédio cadastrado.') + '</div><button class="btn sm" data-tab="remedios">Abrir</button></div>') +
    '<div class="section-title"><h3>Calorias hoje</h3><button class="link" data-tab="comida">diário</button></div>' +
    '<button class="card row" style="width:100%;text-align:left" data-tab="comida">' + ring(t.kcal, c.goal, 92) + '<div class="grow"><p class="small">' + statusLine(t, c.goal) + '</p><p class="tiny muted" style="margin-top:6px">Toque para registrar o que comeu.</p></div></button>' +
    '<div class="section-title"><h3>Ciclo</h3><button class="link" data-tab="ciclo">calendário</button></div>' +
    '<button class="card row" style="width:100%;text-align:left" data-tab="ciclo"><div class="med-ico" style="background:var(--secondary-soft);color:var(--secondary)">' + ico('drop', 24) + '</div><div class="grow"><div class="t" style="font-weight:600">' +
    (st.inPeriod ? 'Você está menstruada' : st.last ? 'Dia ' + (daysBetween(st.last, today()) + 1) + ' do ciclo' : 'Registre sua menstruação') + '</div><div class="small muted">' +
    (st.next && !st.inPeriod ? 'Previsão: ' + fmtShort(parseYmd(st.next)) : 'Toque para abrir o calendário') + '</div></div>' + ico('right', 18) + '</button>' +
    (!c.ready ? '<div class="card soft row" style="margin-top:4px">' + ico('scale') + '<div class="grow small">Complete seu perfil para eu calcular sua meta de calorias.</div><button class="btn sm" data-tab="perfil">Completar</button></div>' : '');
}

/* ======================================================
   ATUALIZAÇÃO DENTRO DO APP
   ====================================================== */
const CFG = window.APP_CONFIG || {};
let upd = { state: 'idle', info: null, pct: 0, msg: '' };
function myVersion() { try { return NATIVE ? window.Android.versionCode() : 0; } catch (e) { return 0; } }
function myVersionName() { try { return NATIVE ? window.Android.versionName() : 'prévia'; } catch (e) { return ''; } }
function apkAllowed(u) { return typeof u === 'string' && (CFG.allowedApkPrefixes || []).some((p) => u.indexOf(p) === 0); }
function checkUpdate(manual) {
  if (!NATIVE || !CFG.updateUrl) { if (manual) toast('A busca por atualizações funciona no app instalado.'); return; }
  upd.state = 'checking'; upd.manual = !!manual; refreshUpdateUi();
  window.Android.checkUpdate(CFG.updateUrl + '?t=' + Date.now());
}
window.onUpdateInfo = function (text) {
  S.meta.lastUpdateCheck = Date.now(); save();
  let info = null;
  try { if (text.indexOf('ERRO:') !== 0) info = JSON.parse(text); } catch (e) { }
  if (!info || !info.versionCode) { upd.state = 'error'; upd.msg = 'Não consegui verificar agora.'; refreshUpdateUi(); return; }
  if (info.versionCode > myVersion() && apkAllowed(info.apk)) { upd.state = 'available'; upd.info = info; }
  else { upd.state = 'latest'; if (upd.manual) toast('Você já está na versão mais nova.'); }
  refreshUpdateUi();
};
window.onUpdateStatus = function (status, detail) {
  if (status === 'baixando') { upd.state = 'downloading'; upd.pct = parseInt(detail, 10); }
  else if (status === 'instalando') { upd.state = 'installing'; }
  else if (status === 'cancelado') { upd.state = 'available'; toast('Atualização cancelada. Você pode tentar de novo quando quiser.'); }
  else if (status === 'erro') { upd.state = 'available'; upd.msg = detail; toast('A atualização não deu certo. Tente de novo.'); }
  else if (status === 'ok') { upd.state = 'latest'; }
  refreshUpdateUi();
};
function startUpdate() {
  if (!upd.info) return;
  if (!window.Android.canInstall()) {
    upd.state = 'needperm'; refreshUpdateUi();
    window.Android.openInstallPermission();
    return;
  }
  upd.state = 'downloading'; upd.pct = 0; refreshUpdateUi();
  window.Android.installUpdate(upd.info.apk);
}
function updateBlock() {
  const v = 'Versão ' + esc(myVersionName());
  const i = upd.info;
  switch (upd.state) {
    case 'checking': return '<p class="small">' + v + '</p><p class="small muted" style="margin-top:6px">Procurando atualização...</p>';
    case 'available': return '<p class="small"><b>Versão ' + esc(i.versionName) + ' disponível</b></p>' + (i.notes ? '<p class="small muted" style="margin:6px 0 0">' + esc(i.notes) + '</p>' : '') + '<button class="btn sm" style="margin-top:12px" data-act="upd-go">Atualizar agora</button>';
    case 'needperm': return '<p class="small">Para atualizar, permita que o Jabu Saúde instale apps. Na tela que abriu, ative a opção e volte aqui.</p><button class="btn sm" style="margin-top:12px" data-act="upd-go">Já permiti, continuar</button>';
    case 'downloading': return '<p class="small">Baixando a versão ' + esc(i.versionName) + '...</p><div class="bar" style="margin-top:10px"><i style="width:' + Math.max(3, upd.pct || 0) + '%"></i></div>';
    case 'installing': return '<p class="small">Quase lá. Confirme em <b>Atualizar</b> na tela do Android.</p>';
    default: return '<div class="row between"><p class="small">' + v + (upd.state === 'error' ? '<br><span class="muted">' + esc(upd.msg) + '</span>' : '') + '</p><button class="btn sm soft" data-act="upd-check">Procurar</button></div>';
  }
}
function refreshUpdateUi() {
  const c = $('#upd-card'); if (c) c.innerHTML = updateBlock();
  const h = $('#home-update');
  if (h) h.innerHTML = (['available', 'downloading', 'installing', 'needperm'].indexOf(upd.state) >= 0) ? '<div class="card update">' + updateBlock() + '</div>' : '';
}

/* ---------- eventos ---------- */
document.addEventListener('click', (e) => {
  if (e.target.closest('#sheet-bg')) { closeSheet(); return; }
  if (e.target.closest('#sheet')) return; // cada janela trata os próprios cliques
  const t = e.target.closest('[data-tab]'); if (t) { go(t.dataset.tab); return; }
  const day = e.target.closest('[data-day]'); if (day) { dayForm(day.dataset.day); return; }
  const fdel = e.target.closest('[data-fdel]');
  if (fdel) { const d = view.foodDay; S.food[d] = dayItems(d).filter((x) => x.id !== fdel.dataset.fdel); save(); render(); return; }
  const wdel = e.target.closest('[data-wdel]');
  if (wdel) { S.weights = S.weights.filter((w) => w.id !== wdel.dataset.wdel); save(); render(); return; }
  const sx = e.target.closest('[data-sex]'); if (sx) { S.profile.sex = sx.dataset.sex; save(); render(); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const med = () => S.meds.find((m) => m.id === a.dataset.id);
  switch (a.dataset.act) {
    case 'med-new': medForm(null); break;
    case 'med-edit': medForm(med()); break;
    case 'med-hist': medHistory(med()); break;
    case 'dose': doseForm(med()); break;
    case 'notif-ask': window.Android.askNotifications(); break;
    case 'notif-test': window.Android.testNotification(); toast('Enviei uma notificação de teste.'); break;
    case 'period-today': if (!S.periodDays[today()]) { S.periodDays[today()] = 'medio'; save(); render(); } dayForm(today()); break;
    case 'cal-prev': view.calMonth = view.calMonth[1] === 0 ? [view.calMonth[0] - 1, 11] : [view.calMonth[0], view.calMonth[1] - 1]; render(); break;
    case 'cal-next': view.calMonth = view.calMonth[1] === 11 ? [view.calMonth[0] + 1, 0] : [view.calMonth[0], view.calMonth[1] + 1]; render(); break;
    case 'day-prev': view.foodDay = addDays(view.foodDay, -1); render(); break;
    case 'day-next': if (view.foodDay < today()) { view.foodDay = addDays(view.foodDay, 1); render(); } break;
    case 'food-add': foodSearch(a.dataset.meal); break;
    case 'weight-add': weightForm(); break;
    case 'backup': backup(); break;
    case 'restore': restore(); break;
    case 'upd-check': checkUpdate(true); break;
    case 'upd-go': startUpdate(); break;
  }
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.p;
  if (!k) return;
  S.profile[k] = e.target.value.trim(); save();
  if (k !== 'name') render();
});
window.appResume = function () {
  if (upd.state === 'needperm' && NATIVE && window.Android.canInstall()) startUpdate();
  if (!$('#sheet-wrap').hidden) return;
  const ae = document.activeElement;
  if (ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
  render(); refreshUpdateUi();
};

/* ---------- início ---------- */
render();
syncReminders();
if (NATIVE && Date.now() - (S.meta.lastUpdateCheck || 0) > 6 * 3600000) setTimeout(() => checkUpdate(false), 1500);
})();
