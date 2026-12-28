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

/* datas digitadas no formato brasileiro DD/MM/AAAA */
const toBR = (s) => s ? s.split('-').reverse().join('/') : '';
function fromBR(v) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(v || '').trim());
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  if (d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1] || +m[3] < 1900) return null;
  return ymd(d);
}
function fromTime(v) { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim()); if (!m || +m[1] > 23 || +m[2] > 59) return null; return [+m[1], +m[2]]; }
const dateInput = (id, val, extra) => '<input class="input" id="' + id + '" data-mask="date" inputmode="numeric" autocomplete="off" placeholder="DD/MM/AAAA" maxlength="10" value="' + esc(toBR(val)) + '"' + (extra || '') + '>';
const timeInput = (id, val) => '<input class="input" id="' + id + '" data-mask="time" inputmode="numeric" autocomplete="off" placeholder="HH:MM" maxlength="5" value="' + esc(val || '') + '">';
const numInput = (id, val, ph, dec, extra) => '<input class="input" id="' + id + '" type="text" inputmode="' + (dec ? 'decimal' : 'numeric') + '" autocomplete="off" placeholder="' + esc(ph || '') + '" value="' + esc(val == null ? '' : String(val).replace('.', ',')) + '"' + (extra || '') + '>';
document.addEventListener('input', (e) => {
  const el = e.target, mk = el.dataset && el.dataset.mask;
  if (!mk) return;
  const dg = el.value.replace(/\D/g, '');
  if (mk === 'date') { const d = dg.slice(0, 8); el.value = d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; }
  if (mk === 'time') { const d = dg.slice(0, 4); el.value = d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d; }
}, true);
/* escolhas em "botões" no lugar de listas de seleção */
const choice = (group, opts, val, cls) => '<div class="chips' + (cls ? ' ' + cls : '') + '" data-group="' + group + '">' + opts.map(([v, l, d]) =>
  '<button type="button" class="' + (cls === 'opts' ? 'opt' : 'chip') + (String(v) === String(val) ? ' on' : '') + '" data-val="' + esc(v) + '">' + (d ? '<b>' + esc(l) + '</b><span>' + esc(d) + '</span>' : esc(l)) + '</button>').join('') + '</div>';
function pickChoice(e) {
  const b = e.target.closest('[data-group] [data-val]'); if (!b) return null;
  const g = b.parentElement;
  g.querySelectorAll('[data-val]').forEach((x) => x.classList.toggle('on', x === b));
  return { group: g.dataset.group, val: b.dataset.val };
}
const groupVal = (root, g) => { const b = root.querySelector('[data-group="' + g + '"] .on'); return b ? b.dataset.val : null; };

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- dados ---------- */
const KEY = 'jabu.v1';
const blank = () => ({
  profile: { name: '', sex: 'f', birth: '', height: '', activity: '1.375', pace: '500', objective: 'perder', gainPace: '350', manualGoal: '', palette: 'pessego', targetWeight: '' },
  weights: [], goals: [], favs: [], combos: [], meds: [], periodDays: {}, symptoms: {}, food: {}, custom: [], recent: [],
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


/* ---------- paletas de cores (escolhidas no Perfil) ---------- */
const PALETTES = {
  pessego: { name: 'Pêssego', primary: '#F9876F', dark: '#E2674E', soft: '#FDE0D8', secondary: '#E38C92', secondarySoft: '#F8DDE0', bg: '#FFF8F4', line: '#F1E4DE', tint: '#FFF1EC', tint2: '#FFF4F0', grad1: '#FFB59F', grad2: '#F27C77', late1: '#F79E8C', cyc1: '#FCE4E7', cyc2: '#F8D2D8', track: '#F6E4DD', knob: '#E7CFC6', glow: '249,135,111', shade: '214,140,120', over: '#D9534F' },
  lavanda: { name: 'Lavanda', primary: '#8E7CF0', dark: '#6C57D9', soft: '#E7E2FF', secondary: '#EC8FB7', secondarySoft: '#FCE3EE', bg: '#F8F6FF', line: '#E6E1F6', tint: '#EFEBFF', tint2: '#F3F0FF', grad1: '#B9AEFF', grad2: '#8470EC', late1: '#C79BEA', cyc1: '#FCE6F0', cyc2: '#F8D3E3', track: '#ECE7FA', knob: '#D3CCEE', glow: '142,124,240', shade: '140,124,210', over: '#D9534F' },
  menta: { name: 'Menta', primary: '#3FAE95', dark: '#2A8F78', soft: '#D5F1E9', secondary: '#F0907E', secondarySoft: '#FCE4DF', bg: '#F4FBF8', line: '#DCEEE7', tint: '#E6F5F0', tint2: '#EDF8F4', grad1: '#7FD3BE', grad2: '#36A48B', late1: '#F0A08E', cyc1: '#FDE8E3', cyc2: '#F9D5CD', track: '#E2F1EC', knob: '#C5E2D8', glow: '63,174,149', shade: '90,160,140', over: '#D9534F' }
};
let PAL = PALETTES.pessego;
function applyPalette(key) {
  PAL = PALETTES[key] || PALETTES.pessego;
  const r = document.documentElement.style, P = PAL;
  [['--primary', P.primary], ['--primary-dark', P.dark], ['--primary-soft', P.soft], ['--secondary', P.secondary], ['--secondary-soft', P.secondarySoft],
    ['--bg', P.bg], ['--line', P.line], ['--tint', P.tint], ['--tint2', P.tint2], ['--grad1', P.grad1], ['--grad2', P.grad2], ['--late1', P.late1],
    ['--cyc1', P.cyc1], ['--cyc2', P.cyc2], ['--track', P.track], ['--knob', P.knob], ['--glow', P.glow], ['--shade', P.shade]].forEach(([k, v]) => r.setProperty(k, v));
  if (NATIVE && window.Android.setBarColor) { try { window.Android.setBarColor(P.bg); } catch (e) { } }
}
applyPalette(S.profile.palette);

/* ---------- ícones ---------- */
const I = {
  home: '<path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2h-3v-6h-6v6H6a2 2 0 0 1-2-2z"/>',
  pill: '<path d="M4.6 12.4l7.8-7.8a4.6 4.6 0 0 1 6.5 6.5l-7.8 7.8a4.6 4.6 0 0 1-6.5-6.5z"/><path d="M8.5 8.5l7 7"/><path d="M4.6 12.4l3.9-3.9 7 7-3.9 3.9a4.6 4.6 0 0 1-6.5 0 4.6 4.6 0 0 1-.5-7z" fill="currentColor" stroke="none" opacity=".35"/>',
  flower: '<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4c-1.6-3-1-5.4 0-6.4 1 1 1.6 3.4 0 6.4zM12 14.6c1.6 3 1 5.4 0 6.4-1-1-1.6-3.4 0-6.4zM9.4 12c-3 1.6-5.4 1-6.4 0 1-1 3.4-1.6 6.4 0zM14.6 12c3-1.6 5.4-1 6.4 0-1 1-3.4 1.6-6.4 0z"/>',
  bowl: '<path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  dumbbell: '<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  trash: '<path d="M5 7h14M10 11v6M14 11v6M7 7l1 12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  sparkle: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
  ruler: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3M19 8v2"/>',
  scale: '<rect x="3.5" y="4" width="17" height="16" rx="4.5"/><path d="M8 10a4 4 0 0 1 8 0z"/><path d="M12 10l1.6-2.2"/>',
};
const badge = (n, tone) => '<div class="badge' + (tone ? ' ' + tone : '') + '">' + ico(n, 30) + '</div>';
const ico = (n, size) => '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>';

/* ---------- navegação ---------- */
const TABS = [
  ['inicio', 'Início', 'home'], ['comida', 'Comida', 'bowl'], ['ciclo', 'Ciclo', 'flower'],
  ['remedios', 'Remédios', 'pill'], ['perfil', 'Perfil', 'user']
];
let tab = 'inicio';
const view = { foodDay: today(), calMonth: null };

function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([id, label, ic]) =>
    '<button data-tab="' + id + '" class="' + (tab === id ? 'on' : '') + '" aria-current="' + (tab === id) + '">' + ico(ic, 24) + label + '</button>').join('');
}
function go(t) { tab = t; view.settings = false; render(); window.scrollTo(0, 0); }
function render() {
  if (onb !== null) { $('#tabs').hidden = true; $('#screen').innerHTML = renderOnb(); return; }
  $('#tabs').hidden = false;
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
  if (onb !== null) { if (onb > 0) { onb--; if (ONB[onb] === 'pace' && objective() === 'manter') onb--; render(); return true; } return false; }
  if (view.settings) { view.settings = false; render(); return true; }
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

function countdown(n) {
  const now = new Date(), dd = daysBetween(ymd(now), ymd(n));
  if (n < now) return { big: 'Atrasado', small: 'era ' + fmtShort(n) + ' às ' + fmtTime(n) };
  if (dd === 0) return { big: 'Hoje', small: 'às ' + fmtTime(n) };
  if (dd === 1) return { big: 'Amanhã', small: 'às ' + fmtTime(n) };
  return { big: dd + ' dias', small: fmtShort(n) + ' às ' + fmtTime(n) };
}
function medCard(m) {
  const n = nextDose(m), l = lastDose(m);
  const w = n ? whenText(n) : null, cd = n ? countdown(n) : null;
  return '<div class="card med-card"><div class="row">' +
    '<div class="med-ico" style="background:' + esc(m.color) + '22;color:' + esc(m.color) + '">' + ico('pill', 24) + '</div>' +
    '<div class="grow"><h3>' + esc(m.name) + '</h3><div class="small muted">' + (m.dose ? esc(m.dose) + ' · ' : '') + 'a cada ' + m.every + ' ' + UNITS[m.unit][m.every === 1 ? 0 : 1] + '</div></div>' +
    (w ? '<span class="tag ' + w.cls + '">' + w.label + '</span>' : '<span class="tag info">Sem dose</span>') + '</div>' +
    (n ? '<div class="next-box ' + w.cls + '"><div><span>Próxima dose</span><b>' + esc(cd.big) + '</b></div><div class="r"><span>' + esc(cd.small) + '</span><span>Última: ' + fmtShort(l) + '</span></div></div>'
      : '<div class="next-box none"><span>Registre a última dose para eu calcular a próxima.</span></div>') +
    '<div class="row" style="gap:8px;margin-top:12px"><button class="btn sm grow" data-act="dose" data-id="' + esc(m.id) + '">' + ico('check', 18) + 'Tomei</button>' +
    '<button class="icon-btn" data-act="med-hist" data-id="' + esc(m.id) + '" aria-label="Histórico">' + ico('list', 20) + '</button>' +
    '<button class="icon-btn" data-act="med-edit" data-id="' + esc(m.id) + '" aria-label="Editar">' + ico('edit', 20) + '</button></div></div>';
}

function renderMeds() {
  const list = medsSorted();
  return '<div class="top"><div><h1>Remédios</h1><div class="sub">Doses e próximos lembretes</div></div>' +
    '<button class="btn fab" data-act="med-new" aria-label="Adicionar remédio">' + ico('plus', 26) + '</button></div>' +
    (list.length ? list.map((m) => medCard(m)).join('') :
      '<div class="card hero peach"><div class="bubble"><b>Nenhum remédio ainda</b><p class="small">Cadastre seus remédios e o app avisa quando a próxima dose estiver chegando.</p><button class="btn sm" style="margin-top:12px" data-act="med-new">Adicionar remédio</button></div>' + badge('pill') + '</div>') +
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
    '<label class="field"><span>Nome</span><input class="input" id="m-name" value="' + esc(m.name) + '" placeholder="Ex.: Vitamina D" autocomplete="off"></label>' +
    '<label class="field"><span>Dose (opcional)</span><input class="input" id="m-dose" value="' + esc(m.dose) + '" placeholder="Ex.: 1 comprimido" autocomplete="off"></label>' +
    '<div class="field"><span>Tomar a cada</span><div class="every">' + numInput('m-every', m.every, '1') + choice('unit', Object.keys(UNITS).map((u) => [u, UNITS[u][1]]), m.unit, 'seg') + '</div></div>' +
    '<div class="field"><span>Atalhos</span><div class="chips"><button class="chip" data-preset="3,meses">a cada 3 meses</button><button class="chip" data-preset="1,meses">todo mês</button><button class="chip" data-preset="1,semanas">toda semana</button><button class="chip" data-preset="1,dias">todo dia</button><button class="chip" data-preset="12,horas">de 12 em 12 h</button><button class="chip" data-preset="8,horas">de 8 em 8 h</button></div></div>' +
    (isNew ? '<div class="field"><span>Última dose (opcional)</span><div class="two">' + dateInput('m-lastd', '') + timeInput('m-lastt', '') + '</div><p class="hint">Se já tomou alguma vez, preencha para eu calcular a próxima.</p></div>' : '') +
    '<button type="button" class="toggle' + (m.remindBefore ? ' on' : '') + '" id="m-before"><span class="sw"></span><span>Avisar também 1 dia antes <small>para remédios de intervalo longo</small></span></button>' +
    '<div class="field"><span>Cor</span><div class="chips" id="m-colors">' + MED_COLORS.map((c) => '<button type="button" class="swatch' + (c === m.color ? ' on' : '') + '" data-color="' + c + '" style="background:' + c + '" aria-label="Cor"></button>').join('') + '</div></div>' +
    '<button class="btn block" id="m-save">Salvar</button>' +
    (isNew ? '' : '<button class="btn block danger" style="margin-top:10px" id="m-del">Apagar remédio</button>'));
  let color = m.color;
  $('#sheet').onclick = (e) => {
    if (pickChoice(e)) return;
    const p = e.target.closest('[data-preset]');
    if (p) {
      const [ev, u] = p.dataset.preset.split(',');
      $('#m-every').value = ev;
      $('#sheet').querySelectorAll('[data-group="unit"] [data-val]').forEach((x) => x.classList.toggle('on', x.dataset.val === u));
      return;
    }
    if (e.target.closest('#m-before')) { $('#m-before').classList.toggle('on'); return; }
    const c = e.target.closest('[data-color]');
    if (c) { color = c.dataset.color; document.querySelectorAll('#m-colors .swatch').forEach((b) => b.classList.toggle('on', b.dataset.color === color)); return; }
    if (e.target.closest('#m-save')) {
      const name = $('#m-name').value.trim(), every = parseInt($('#m-every').value, 10);
      if (!name) { toast('Escreva o nome do remédio.'); return; }
      if (!(every > 0 && every < 1000)) { toast('O intervalo precisa ser 1 ou mais.'); return; }
      const data = { name: name, dose: $('#m-dose').value.trim(), every: every, unit: groupVal($('#sheet'), 'unit') || 'dias', remindBefore: $('#m-before').classList.contains('on'), color: color };
      let first = null;
      if (isNew && ($('#m-lastd').value || $('#m-lastt').value)) {
        const d = fromBR($('#m-lastd').value), t = $('#m-lastt').value ? fromTime($('#m-lastt').value) : [8, 0];
        if (!d) { toast('Confira a data da última dose (DD/MM/AAAA).'); return; }
        if (!t) { toast('Confira o horário (HH:MM).'); return; }
        first = parseYmd(d); first.setHours(t[0], t[1], 0, 0);
        if (first > new Date(Date.now() + 5 * 60000)) { toast('A última dose não pode ser no futuro.'); return; }
      }
      if (isNew) {
        const rec = Object.assign({ id: uid(), history: [] }, data);
        if (first) rec.history.push(first.toISOString());
        S.meds.push(rec);
      } else Object.assign(m, data);
      save(); syncReminders(); closeSheet(); render(); askNotifOnce();
      toast('Remédio salvo.');
    }
    if (e.target.closest('#m-del')) {
      const b = e.target.closest('#m-del');
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Toque de novo para apagar'; return; }
      S.meds = S.meds.filter((x) => x.id !== m.id); save(); syncReminders(); closeSheet(); render(); toast('Remédio apagado.');
    }
  };
}

function doseForm(m) {
  const now = new Date();
  openSheet('<h2>Registrar dose</h2><p class="muted" style="margin:-6px 0 14px">' + esc(m.name) + '</p>' +
    '<div class="field"><span>Quando você tomou?</span><div class="chips" style="margin-bottom:10px"><button type="button" class="chip on" data-when="agora">Agora</button><button type="button" class="chip" data-when="outro">Outro dia ou horário</button></div>' +
    '<div id="d-other" hidden><div class="two">' + dateInput('d-date', ymd(now)) + timeInput('d-time', fmtTime(now)) + '</div></div></div>' +
    '<button class="btn block" id="d-save">' + ico('check', 18) + 'Registrar</button>');
  $('#sheet').onclick = (e) => {
    const w = e.target.closest('[data-when]');
    if (w) { $('#sheet').querySelectorAll('[data-when]').forEach((x) => x.classList.toggle('on', x === w)); $('#d-other').hidden = w.dataset.when !== 'outro'; return; }
    if (!e.target.closest('#d-save')) return;
    let d = new Date();
    if (!$('#d-other').hidden) {
      const dd = fromBR($('#d-date').value), tt = fromTime($('#d-time').value);
      if (!dd) { toast('Confira a data (DD/MM/AAAA).'); return; }
      if (!tt) { toast('Confira o horário (HH:MM).'); return; }
      d = parseYmd(dd); d.setHours(tt[0], tt[1], 0, 0);
    }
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
    '<button class="btn sm" style="margin-top:12px;background:var(--secondary)" data-act="period-today">' + (st.inPeriod ? 'Registrar sintomas de hoje' : 'Menstruei hoje') + '</button></div>' + badge('drop', 'rose') + '</div>' +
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
  if (key > today()) { toast('Esse dia ainda não chegou.'); return; }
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
const ACTIVITY = [['1.2', 'Sedentária', 'Quase não faço exercício'], ['1.375', 'Leve', 'Exercício 1 a 3 vezes por semana'], ['1.55', 'Moderada', 'Exercício 3 a 5 vezes por semana'], ['1.725', 'Intensa', 'Exercício quase todo dia']];
const PACE = [['250', 'Devagar', 'Cerca de 0,25 kg por semana'], ['500', 'Moderado', 'Cerca de 0,5 kg por semana'], ['750', 'Mais rápido', 'Cerca de 0,75 kg por semana']];
const OBJECTIVES = [['perder', 'Emagrecer', 'Perder gordura comendo um pouco menos do que o corpo gasta'], ['manter', 'Manter o peso', 'Comer o mesmo que o corpo gasta'], ['ganhar', 'Ganhar massa', 'Comer um pouco a mais para ganhar músculo (bulking)']];
const GAIN_PACE = [['250', 'Devagar', 'Cerca de 250 kcal a mais por dia, ganho mais limpo'], ['350', 'Moderado', 'Cerca de 350 kcal a mais por dia'], ['500', 'Mais rápido', 'Cerca de 500 kcal a mais por dia']];
const PROT_PER_KG = { perder: 1.6, manter: 1.2, ganhar: 1.8 }; // referências comuns para quem treina
const objective = () => (S.profile.objective === 'ganhar' || S.profile.objective === 'manter') ? S.profile.objective : 'perder';
const objLabel = () => ({ perder: 'Emagrecer com saúde', manter: 'Manter o peso', ganhar: 'Ganhar massa muscular' })[objective()];
const overIsBad = () => objective() !== 'ganhar';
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
  const obj = objective();
  if (obj === 'ganhar' && age >= 18) { goal = tdee + (num(p.gainPace) || 350); }
  else if (obj === 'manter') { goal = tdee; }
  else if (obj === 'ganhar') { goal = tdee; note = 'Antes dos 18 anos, a meta fica para manter o peso. Um médico ou nutricionista pode orientar melhor o ganho de massa.'; }
  else if (bmi < 18.5) { goal = tdee; note = 'Seu IMC já está abaixo de 18,5, então a meta fica para manter o peso. Para emagrecer, vale conversar com uma médica ou nutricionista.'; }
  else if (age < 18) { goal = tdee; note = 'Antes dos 18 anos, a meta fica para manter o peso. Um médico ou nutricionista pode orientar melhor.'; }
  else {
    goal = tdee - (num(p.pace) || 500);
    if (goal < floor) { goal = floor; note = 'A meta ficou no mínimo seguro de ' + floor + ' kcal por dia. Não recomendo comer menos que isso sem acompanhamento.'; }
  }
  goal = Math.round(goal / 10) * 10;
  return { ready: true, bmr: round(bmr), tdee: round(tdee), bmi: bmi, age: age, kg: kg, auto: goal, goal: manual || goal, manual: !!manual, note: note, protein: Math.round(kg * PROT_PER_KG[obj]) };
}

/* ---------- Perfil: ficha de personagem ---------- */
const waterLiters = (kg) => kg ? Math.round(kg * 0.035 * 10) / 10 : null; // estimativa comum: 35 ml por kg
function firstWeight() { const w = S.weights.slice().sort((a, b) => a.d < b.d ? -1 : 1); return w.length ? w[0] : null; }
function initials(name) {
  const p = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '';
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
function foodStreak() {
  let d = S.food[today()] && S.food[today()].length ? today() : addDays(today(), -1), n = 0;
  while (S.food[d] && S.food[d].length) { n++; d = addDays(d, -1); }
  return n;
}
function tile(icon, tone, label, value, unit, sub) {
  return '<div class="tile ' + tone + '"><div class="tile-ico">' + ico(icon, 20) + '</div><span>' + esc(label) + '</span><b>' + (value == null || value === '' ? '–' : esc(value) + (unit ? '<small> ' + esc(unit) + '</small>' : '')) + '</b>' + (sub ? '<em>' + esc(sub) + '</em>' : '') + '</div>';
}
function ringSmall(pct, size, label, sub) {
  const r = (size - 12) / 2, C = 2 * Math.PI * r;
  return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + PAL.track + '" stroke-width="10"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + PAL.primary + '" stroke-width="10" stroke-linecap="round" opacity="' + (pct > 0 ? 1 : 0) + '" stroke-dasharray="' + (C * pct).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>' +
    '<div class="center"><div><div class="big" style="font-size:' + Math.round(size * 0.24) + 'px">' + esc(label) + '</div>' + (sub ? '<div class="tiny muted">' + esc(sub) + '</div>' : '') + '</div></div></div>';
}
const HERO_DECO = '<svg class="deco" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
  '<circle cx="320" cy="20" r="70" fill="#fff" opacity=".13"/><circle cx="30" cy="190" r="60" fill="#fff" opacity=".1"/><circle cx="250" cy="185" r="26" fill="#fff" opacity=".12"/>' +
  '<path d="M60 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff" opacity=".55"/><path d="M318 84l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff" opacity=".6"/>' +
  '<path d="M44 100c-5-3.5-8-6.4-8-9.4a4.2 4.2 0 0 1 8-1.6a4.2 4.2 0 0 1 8 1.6c0 3-3 5.9-8 9.4z" fill="#fff" opacity=".4"/>' +
  '<path d="M276 52c-4-2.8-6.4-5.1-6.4-7.5a3.4 3.4 0 0 1 6.4-1.3a3.4 3.4 0 0 1 6.4 1.3c0 2.4-2.4 4.7-6.4 7.5z" fill="#fff" opacity=".45"/>' +
  '<circle cx="150" cy="26" r="3" fill="#fff" opacity=".5"/><circle cx="210" cy="160" r="2.5" fill="#fff" opacity=".5"/></svg>';

function renderProfile() {
  if (view.settings) return renderSettings();
  const p = S.profile, c = calc(), kg = currentWeight(), age = ageFrom(p.birth), cm = num(p.height);
  const ws = S.weights.slice().sort((a, b) => a.d < b.d ? -1 : 1);
  const act = (ACTIVITY.find((a) => a[0] === p.activity) || ACTIVITY[1])[1];
  const pace = (PACE.find((a) => a[0] === p.pace) || PACE[1]);
  const water = waterLiters(kg), cups = water ? Math.round(water * 1000 / 250) : null;
  const goals = S.goals || [], doneN = goals.filter((g) => g.done).length, streak = foodStreak();
  const keep = objective() === 'perder' && c.ready && c.bmi < 18.5;
  const objTxt = keep ? 'Manter o peso' : objLabel();
  const gpace = (GAIN_PACE.find((a) => a[0] === p.gainPace) || GAIN_PACE[1]);
  const paceTxt = objective() === 'manter' ? 'Comer o mesmo que o corpo gasta' : objective() === 'ganhar' ? 'Ritmo ' + gpace[1].toLowerCase() + ', ' + gpace[2].replace(/, ganho mais limpo$/, '').toLowerCase() : 'Ritmo ' + pace[1].toLowerCase() + ', ' + pace[2].toLowerCase();
  // peso meta
  const target = num(p.targetWeight), start = firstWeight();
  let goalBlock;
  if (target && kg) {
    const from = start ? start.kg : kg, up = target > from, total = Math.abs(target - from), done = up ? kg - from : from - kg;
    const pct = total > 0 ? Math.max(0, Math.min(1, done / total)) : 1;
    const left = Math.round((up ? target - kg : kg - target) * 10) / 10;
    goalBlock = '<div class="goal-card">' + ringSmall(pct, 92, Math.round(pct * 100) + '%', 'da meta') +
      '<div class="grow"><span class="tiny muted">Peso meta</span><b class="gc-big">' + fmtKg(target) + ' kg</b>' +
      '<p class="small" style="margin-top:2px">' + (left > 0 ? 'Faltam <b>' + fmtKg(left) + ' kg</b>' : '<b>Meta alcançada!</b>') + '</p>' +
      '<div class="gc-pills"><span>início ' + fmtKg(from) + '</span><span>agora ' + fmtKg(kg) + '</span></div></div></div>';
  } else {
    goalBlock = '<button class="goal-card add" data-act="profile-edit"><div class="tile-ico">' + ico('plus', 20) + '</div><div class="grow"><b>Definir um peso meta</b><span class="small muted">Acompanhe quanto falta para chegar lá.</span></div>' + ico('right', 18) + '</button>';
  }
  return '<div class="top"><div><h1>Perfil</h1><div class="sub">Sua ficha</div></div><button class="icon-btn" data-act="settings" aria-label="Configurações">' + ico('gear', 22) + '</button></div>' +
    '<div class="hero-card">' + HERO_DECO +
    '<button class="edit-btn" data-act="profile-edit" aria-label="Editar dados">' + ico('edit', 18) + '</button>' +
    '<div class="avatar-ring"><div class="avatar">' + (initials(p.name) ? esc(initials(p.name)) : ico('user', 38)) + '</div></div>' +
    '<h2>' + esc(p.name || 'Seu nome') + '</h2>' +
    '<div class="tags"><span>' + ico(objective() === 'ganhar' ? 'dumbbell' : 'heart', 13) + objTxt + '</span><span>' + ico('sparkle', 13) + 'Atividade ' + esc(act.toLowerCase()) + '</span></div>' +
    '<div class="hero-mini"><div><b>' + streak + '</b><span>' + (streak === 1 ? 'dia seguido' : 'dias seguidos') + '<br>registrando comida</span></div><i></i><div><b>' + doneN + '<small>/' + goals.length + '</small></b><span>metas<br>cumpridas</span></div><i></i><div><b>' + (c.goal ? fmtInt(c.goal) : '–') + '</b><span>kcal<br>por dia</span></div></div>' +
    '</div>' +
    '<div class="section-title"><h3>Atributos</h3></div>' +
    '<div class="tile-grid">' +
    tile('user', 't-peach', 'Idade', age, age === 1 ? 'ano' : 'anos') +
    tile('ruler', 't-rose', 'Altura', cm ? (cm / 100).toFixed(2).replace('.', ',') : null, 'm') +
    tile('scale', 't-sun', 'Peso', kg ? fmtKg(kg) : null, 'kg') +
    tile('drop', 't-sky', 'Água por dia', water ? String(water).replace('.', ',') : null, 'L', cups ? '≈ ' + cups + ' copos' : '') +
    tile('bowl', 't-mint', 'Calorias por dia', c.goal ? fmtInt(c.goal) : null, 'kcal', c.manual ? 'meta sua' : c.ready ? ({ perder: keep ? 'para manter' : 'para emagrecer', manter: 'para manter', ganhar: 'para ganhar massa' })[objective()] : '') +
    tile('dumbbell', 't-peach', 'Proteína', c.protein || null, 'g', c.protein ? String(PROT_PER_KG[objective()]).replace('.', ',') + ' g por kg' : '') +
    tile('heart', 't-lilac', 'IMC', c.ready ? c.bmi.toFixed(1).replace('.', ',') : null, '') +
    tile('sparkle', 't-sun', 'Gasto por dia', c.ready ? fmtInt(c.tdee) : null, 'kcal', c.ready ? 'com atividade' : '') +
    tile('heart', 't-rose', 'Em repouso', c.ready ? fmtInt(c.bmr) : null, 'kcal', c.ready ? 'metabolismo basal' : '') +
    '</div>' +
    (!c.ready ? '<button class="widget w-tip" data-act="profile-edit">' + ico('edit') + '<span class="grow">Complete nascimento, altura e peso para ver sua ficha completa.</span>' + ico('right', 18) + '</button>' : '') +
    (c.note ? '<p class="alert">' + esc(c.note) + '</p>' : '') +
    '<div class="section-title"><h3>Metas e objetivos</h3><button class="link" data-act="goal-add">+ Nova meta</button></div>' +
    '<div class="objective-card"><div class="tile-ico">' + ico(objective() === 'ganhar' ? 'dumbbell' : 'sparkle', 20) + '</div><div><span class="tiny">Objetivo principal</span><b>' + esc(objTxt) + '</b><span class="small">' + esc(paceTxt) + '</span></div></div>' +
    goalBlock +
    '<div class="card goals-card">' + (goals.length ? '<div class="row between" style="margin-bottom:6px"><b class="small">Minhas metas</b><span class="tiny muted">' + doneN + ' de ' + goals.length + ' cumpridas</span></div><div class="bar thin" style="margin-bottom:8px"><i style="width:' + Math.round(goals.length ? doneN / goals.length * 100 : 0) + '%"></i></div>' +
      goals.map((g) => '<div class="goal' + (g.done ? ' done' : '') + '"><button class="check" data-goal="' + esc(g.id) + '" aria-label="Marcar meta">' + (g.done ? ico('check', 16) : '') + '</button><span class="grow">' + esc(g.text) + '</span><button class="icon-btn sm" data-goal-del="' + esc(g.id) + '" aria-label="Apagar meta">' + ico('trash', 16) + '</button></div>').join('')
      : '<div class="goals-empty"><b>Nenhuma meta ainda</b><span class="small muted">Que tal "' + (objective() === 'ganhar' ? 'Treinar musculação 4 vezes por semana' : 'Beber ' + (water ? String(water).replace('.', ',') + ' L' : '2 L') + ' de água por dia') + '"?</span><button class="btn sm" data-act="goal-add">' + ico('plus', 16) + 'Adicionar meta</button></div>') +
    '</div>' +
    '<div class="section-title"><h3>Evolução do peso</h3><button class="link" data-act="weight-add">+ Registrar peso</button></div><div class="card" id="w-card">' +
    (ws.length ? weightSection(ws) + '<div style="margin-top:10px">' + ws.slice(-5).reverse().map((w) => '<div class="list-item"><div class="grow"><div class="t">' + fmtKg(w.kg) + ' kg</div><div class="s">' + fmtDate(parseYmd(w.d)) + '</div></div><button class="icon-btn" data-wdel="' + esc(w.id) + '" aria-label="Apagar">' + ico('trash', 18) + '</button></div>').join('') + '</div>'
      : '<div class="empty">Nenhum peso registrado.<br><button class="btn sm" style="margin-top:10px" data-act="weight-add">Registrar peso</button></div>') + '</div>' +
    '<p class="note" style="margin:14px 4px">Água, calorias e proteína são estimativas (água: 35 ml por kg; calorias: fórmula de Mifflin-St Jeor; proteína: referência comum para quem treina) e não substituem orientação médica ou de nutricionista.</p>';
}

function renderSettings() {
  return '<div class="top"><div class="row" style="gap:10px"><button class="icon-btn" data-act="settings-back" aria-label="Voltar">' + ico('left') + '</button><div><h1>Configurações</h1></div></div></div>' +
    '<div class="section-title"><h3>Cores do app</h3></div><div class="card"><div class="palettes">' +
    Object.keys(PALETTES).map((k) => { const P = PALETTES[k]; return '<button type="button" class="pal' + (PAL === P ? ' on' : '') + '" data-pal="' + k + '"><span class="sw3"><i style="background:' + P.primary + '"></i><i style="background:' + P.secondary + '"></i><i style="background:' + P.soft + '"></i></span><b>' + esc(P.name) + '</b></button>'; }).join('') + '</div></div>' +
    '<div class="section-title"><h3>Lembretes</h3></div><div class="card">' + notifBlock() + '</div>' +
    '<div class="section-title"><h3>Atualizações</h3></div><div class="card" id="upd-card">' + updateBlock() + '</div>' +
    '<div class="section-title"><h3>Cópia de segurança</h3></div><div class="card"><p class="small muted" style="margin-bottom:12px">Seus registros ficam só neste celular. Guarde uma cópia de vez em quando (no WhatsApp, e-mail ou Drive).</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm soft" data-act="backup">Fazer cópia</button><button class="btn sm ghost" data-act="restore">Restaurar cópia</button></div></div>' +
    '<div class="section-title"><h3>Sobre</h3></div><div class="card"><p class="small muted">Calorias dos alimentos: TACO, Tabela Brasileira de Composição de Alimentos, 4ª ed. (NEPA/UNICAMP, 2011). Medidas caseiras: IBGE, POF 2008-2009. Busca online: Open Food Facts.</p></div>';
}

function profileForm() {
  const p = S.profile;
  openSheet('<h2>Seus dados</h2>' +
    '<label class="field"><span>Como podemos te chamar?</span><input class="input" id="pf-name" value="' + esc(p.name) + '" placeholder="Seu nome" autocomplete="off"></label>' +
    '<div class="two"><label class="field"><span>Nascimento</span>' + dateInput('pf-birth', p.birth) + '</label>' +
    '<label class="field"><span>Altura (cm)</span>' + numInput('pf-height', p.height, '163') + '</label></div>' +
    '<label class="field"><span>Peso meta (kg, opcional)</span>' + numInput('pf-target', p.targetWeight, 'Ex.: 62', true) + '</label>' +
    '<div class="field"><span>Para a conta das calorias, usar a fórmula</span>' + choice('sex', [['f', 'Feminina'], ['m', 'Masculina']], p.sex, 'seg') + '</div>' +
    '<div class="field"><span>Atividade física</span>' + choice('activity', ACTIVITY, p.activity, 'opts') + '</div>' +
    '<div class="field"><span>Objetivo</span>' + choice('objective', OBJECTIVES, objective(), 'opts') + '</div>' +
    '<div class="field" id="pf-pace"' + (objective() !== 'perder' ? ' hidden' : '') + '><span>Ritmo para emagrecer</span>' + choice('pace', PACE, p.pace, 'opts') + '</div>' +
    '<div class="field" id="pf-gpace"' + (objective() !== 'ganhar' ? ' hidden' : '') + '><span>Quanto comer a mais para ganhar massa</span>' + choice('gainPace', GAIN_PACE, p.gainPace || '350', 'opts') + '</div>' +
    '<label class="field"><span>Meta de calorias escolhida por você (opcional)</span>' + numInput('pf-goal', p.manualGoal, 'Vazio usa a meta calculada') + '</label>' +
    '<p class="hint" style="margin:-6px 6px 16px">Para mudar o peso atual, use "Registrar peso" no Perfil.</p>' +
    '<button class="btn block" id="pf-save">Salvar</button>');
  $('#sheet').onclick = (e) => {
    if (pickChoice(e)) { const o = groupVal($('#sheet'), 'objective'); $('#pf-pace').hidden = o !== 'perder'; $('#pf-gpace').hidden = o !== 'ganhar'; return; }
    if (!e.target.closest('#pf-save')) return;
    const sh = $('#sheet');
    const birthTxt = $('#pf-birth').value.trim(), h = $('#pf-height').value.trim(), tg = $('#pf-target').value.trim(), mg = $('#pf-goal').value.trim();
    const birth = birthTxt ? fromBR(birthTxt) : '';
    if (birthTxt && (!birth || ageFrom(birth) === null)) { toast('Confira a data de nascimento (DD/MM/AAAA).'); return; }
    if (h && !(num(h) > 80 && num(h) < 250)) { toast('Confira a altura em centímetros, por exemplo 163.'); return; }
    if (tg && !(num(tg) > 30 && num(tg) < 300)) { toast('Confira o peso meta em quilos.'); return; }
    if (mg && !(num(mg) >= 800 && num(mg) <= 6000)) { toast('A meta de calorias precisa ficar entre 800 e 6000.'); return; }
    Object.assign(S.profile, {
      name: $('#pf-name').value.trim(), birth: birth, height: h ? String(Math.round(num(h))) : '',
      targetWeight: tg ? String(Math.round(num(tg) * 10) / 10) : '', manualGoal: mg ? String(Math.round(num(mg))) : '',
      sex: groupVal(sh, 'sex') || p.sex, activity: groupVal(sh, 'activity') || p.activity, pace: groupVal(sh, 'pace') || p.pace,
      objective: groupVal(sh, 'objective') || objective(), gainPace: groupVal(sh, 'gainPace') || p.gainPace || '350'
    });
    save(); closeSheet(); render(); toast('Dados salvos.');
  };
}

function goalForm() {
  const w = waterLiters(currentWeight());
  const pg = calc().protein;
  const ideas = objective() === 'ganhar'
    ? ['Treinar musculação 4 vezes por semana', 'Comer ' + (pg ? pg + ' g' : 'bastante') + ' de proteína por dia', 'Beber ' + (w ? String(w).replace('.', ',') + ' L' : '2 L') + ' de água por dia', 'Dormir 8 horas por noite']
    : ['Beber ' + (w ? String(w).replace('.', ',') + ' L' : '2 L') + ' de água por dia', 'Caminhar 3 vezes por semana', 'Comer uma fruta por dia', 'Dormir 8 horas por noite'];
  openSheet('<h2>Nova meta</h2><label class="field"><span>Qual é a meta?</span><input class="input" id="g-text" placeholder="Ex.: Caminhar 3 vezes por semana" autocomplete="off" maxlength="80"></label>' +
    '<div class="field"><span>Ideias</span><div class="chips">' + ideas.map((t) => '<button type="button" class="chip" data-idea="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div></div>' +
    '<button class="btn block" id="g-save">Adicionar meta</button>');
  $('#sheet').onclick = (e) => {
    const i = e.target.closest('[data-idea]'); if (i) { $('#g-text').value = i.dataset.idea; return; }
    if (!e.target.closest('#g-save')) return;
    const t = $('#g-text').value.trim(); if (!t) { toast('Escreva a meta.'); return; }
    S.goals = (S.goals || []).concat([{ id: uid(), text: t, done: false }]); save(); closeSheet(); render(); toast('Meta adicionada.');
  };
}

function notifBlock() {
  if (!NATIVE) return '<p class="small muted">Os lembretes funcionam no app instalado no celular.</p>';
  let ok = true; try { ok = window.Android.notificationsAllowed(); } catch (e) { }
  return '<div class="row between"><div class="small">' + (ok ? 'Notificações permitidas. Aviso na hora de cada dose.' : 'As notificações estão desligadas para este app.') + '</div>' +
    (ok ? '<button class="btn sm soft" data-act="notif-test">Testar</button>' : '<button class="btn sm" data-act="notif-ask">Permitir</button>') + '</div>';
}

function weightForm() {
  openSheet('<h2>Registrar peso</h2><div class="two"><label class="field"><span>Peso (kg)</span>' + numInput('w-kg', currentWeight() || '', '68,5', true) + '</label>' +
    '<label class="field"><span>Data</span>' + dateInput('w-d', today()) + '</label></div><button class="btn block" id="w-save">Salvar</button>');
  $('#w-save').onclick = () => {
    const kg = num($('#w-kg').value), d = fromBR($('#w-d').value);
    if (!(kg > 20 && kg < 400)) { toast('Confira o peso.'); return; }
    if (!d || d > today()) { toast('Confira a data (DD/MM/AAAA).'); return; }
    S.weights = S.weights.filter((w) => w.d !== d);
    S.weights.push({ id: uid(), d: d, kg: Math.round(kg * 10) / 10 });
    view.wSel = null; save(); closeSheet(); render(); toast('Peso salvo.');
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
    S = Object.assign(blank(), obj.dados); S.profile = Object.assign(blank().profile, S.profile); S.meta = Object.assign(blank().meta, S.meta, { onboarded: true }); save(); applyPalette(S.profile.palette); syncReminders(); closeSheet(); render(); toast('Cópia restaurada.');
  };
}

/* ======================================================
   COMIDA
   ====================================================== */
const MEALS = [['cafe', 'Café da manhã'], ['almoco', 'Almoço'], ['lanche', 'Lanches'], ['jantar', 'Jantar']];
const prettyName = (n) => String(n).replace(/\/(\d+)\s*minutos/i, ' ($1 min)').replace(/\s*,\s*/g, ' ').replace(/\s+/g, ' ').trim();
const withCat = (o, raw) => { o.cat = window.foodCat ? window.foodCat(raw || o.name, o.group) : 'outros'; o.ico = window.foodIcon ? window.foodIcon(raw || o.name, o.cat) : '🍽️'; o.nat = window.foodIsNatural ? window.foodIsNatural(raw || o.name, o.cat) : false; return o; };
const toFood = (f, pre, src) => withCat({ id: pre + f[0], name: prettyName(f[1]), taco: f[1], group: f[2], kcal: f[3], p: f[4], c: f[5], g: f[6], ms: f[7] || [], src: src, key: norm(f[1] + ' ' + f[2]).replace(/,/g, ' ') }, f[1]);
const CATS = (window.FOOD_CATS || []).map(([k, l, e, bg]) => ({ k: k, l: l, e: e, bg: bg }));
const catInfo = (k) => CATS.find((c) => c.k === k) || { k: 'outros', l: 'Outros', e: '🍽️', bg: '#EEEDEC' };
function fIco(f, big) {
  const e = (f && f.ico) || '🍽️', c = catInfo(f && f.cat);
  return '<span class="fico' + (big ? ' big' : '') + ([...e].filter((ch) => ch.codePointAt(0) > 0x2000).length > 1 ? ' two' : '') + '" style="background:' + c.bg + '" aria-hidden="true">' + e + '</span>';
}
const itemFood = (x) => findFood(x.fid) || withCat({ name: x.name, group: '' });
const FOODS = (window.TACO || []).filter((f) => f[3] != null).map((f) => toFood(f, 't', 'TACO'))
  .concat((window.FOOD_EXTRAS || []).map((f) => toFood(f, 'e', 'média aproximada')));
(function addAliases() {
  const byTaco = {}; FOODS.forEach((f) => { byTaco[f.taco] = f; });
  (window.FOOD_ALIASES || []).forEach(([alias, taco]) => { const f = byTaco[taco]; if (f) { f.key += ' ' + norm(alias); (f.aka = f.aka || []).push(alias); } });
})();
const customFoods = () => S.custom.map((c) => withCat(Object.assign({ ms: c.ms || [], group: c.id.charAt(0) === 'w' ? 'Da internet' : 'Meus alimentos', key: norm(c.name) }, c)));
const allFoods = () => customFoods().concat(FOODS);
const findFood = (id) => allFoods().find((f) => f.id === id) || (foodSearch.web || {})[id];
const isFav = (id) => (S.favs || []).indexOf(id) >= 0;
function toggleFav(id) {
  S.favs = S.favs || [];
  const i = S.favs.indexOf(id);
  if (i >= 0) S.favs.splice(i, 1); else S.favs.unshift(id);
  // um alimento da internet favoritado fica guardado no celular
  const f = (foodSearch.web || {})[id];
  if (f && !S.custom.some((x) => x.id === id)) S.custom.push({ id: f.id, name: f.name, kcal: f.kcal, p: f.p, c: f.c, g: f.g, ms: f.ms || [], src: f.src });
  save();
  return i < 0;
}
const dayItems = (d) => S.food[d] || [];
function totals(d) {
  return dayItems(d).reduce((t, x) => { t.kcal += x.kcal; t.p += x.p || 0; t.c += x.c || 0; t.g += x.g || 0; return t; }, { kcal: 0, p: 0, c: 0, g: 0 });
}
function ring(value, goal, size) {
  const r = (size - 14) / 2, C = 2 * Math.PI * r, pct = goal ? Math.min(value / goal, 1) : 0, over = goal && value > goal && overIsBad();
  return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + PAL.track + '" stroke-width="12"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (over ? PAL.over : PAL.primary) + '" stroke-width="12" stroke-linecap="round" opacity="' + (pct > 0 ? 1 : 0) + '" stroke-dasharray="' + (C * pct).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>' +
    '<div class="center"><div><div class="big" style="font-size:' + Math.round(size * (String(round(value)).length <= 3 ? 0.25 : String(round(value)).length === 4 ? 0.21 : 0.17)) + 'px">' + round(value) + '</div><div class="tiny muted">' + (goal && size > 110 ? 'de ' + goal + ' kcal' : 'kcal') + '</div></div></div></div>';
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
  if (!overIsBad()) return 'Meta batida! Você passou <b>' + (-diff) + ' kcal</b>.';
  return '<span style="color:#C2504A">Você passou <b>' + (-diff) + ' kcal</b> da meta.</span>';
}

function renderFood() {
  const d = view.foodDay, t = totals(d), cc = calc(), goal = cc.goal, protGoal = cc.protein || 0;
  return '<div class="top"><div><h1>Comida</h1><div class="sub">Diário de alimentos</div></div></div>' +
    '<div class="row between" style="margin-bottom:12px"><button class="icon-btn" data-act="day-prev" aria-label="Dia anterior">' + ico('left') + '</button><h3>' + dayLabel(d) + '</h3><button class="icon-btn" data-act="day-next" aria-label="Próximo dia"' + (d >= today() ? ' disabled style="opacity:.35"' : '') + '>' + ico('right') + '</button></div>' +
    '<div class="card"><div class="row" style="gap:16px">' + ring(t.kcal, goal, 128) + '<div class="grow"><p class="small">' + statusLine(t, goal) + '</p>' +
    (goal ? '<div class="bar" style="margin-top:10px"><i style="width:' + Math.min(100, t.kcal / goal * 100).toFixed(0) + '%;' + (t.kcal > goal && overIsBad() ? 'background:' + PAL.over : '') + '"></i></div>' : '') + '</div></div>' +
    '<div class="macros"><div' + (protGoal ? ' class="prot"' : '') + '><span class="tiny muted">Proteína</span><b>' + round(t.p) + (protGoal ? '<small> / ' + protGoal + '</small>' : '') + ' g</b>' + (protGoal ? '<div class="bar thin"><i style="width:' + Math.min(100, t.p / protGoal * 100).toFixed(0) + '%"></i></div>' : '') + '</div><div><span class="tiny muted">Carboidrato</span><b>' + round(t.c) + ' g</b></div><div><span class="tiny muted">Gordura</span><b>' + round(t.g) + ' g</b></div></div></div>' +
    calChart() +
    MEALS.map(([k, l]) => {
      const items = dayItems(d).filter((x) => x.meal === k), sum = items.reduce((a, x) => a + x.kcal, 0);
      return '<div class="card"><div class="meal-head"><h3>' + l + '</h3><span class="small muted">' + round(sum) + ' kcal</span></div>' +
        items.map((x) => '<div class="list-item">' + fIco(itemFood(x)) + '<div class="grow"><div class="t">' + esc(prettyName(x.name)) + '</div><div class="s">' + esc(x.qty || (x.grams + ' g')) + ' · ' + round(x.kcal) + ' kcal</div></div><button class="icon-btn" data-fdel="' + esc(x.id) + '" aria-label="Remover">' + ico('trash', 18) + '</button></div>').join('') +
        '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sm soft" data-act="food-add" data-meal="' + k + '">' + ico('plus', 18) + 'Adicionar</button>' +
        (items.length ? '<button class="btn sm ghost" data-act="meal-save" data-meal="' + k + '">' + ico('star', 16) + 'Salvar refeição</button>' : '') + '</div></div>';
    }).join('');
}

/* ---------- buscar e adicionar alimentos ---------- */
// ctx = { meal, combo }: combo é a refeição salva que está sendo montada (ou null)
function foodRow(f, extra) {
  return '<div class="food-row">' + fIco(f) + '<button class="food-res" data-fid="' + esc(f.id) + '"><span><span class="n">' + esc(f.name) + '</span><br><span class="tiny muted">' + esc(extra || (catInfo(f.cat).l + (f.src === 'média aproximada' ? ' · valor médio' : ''))) + '</span></span>' +
    '<span class="k">' + round(f.kcal) + ' kcal<br><span class="tiny muted" style="font-weight:400">por 100 g</span></span></button>' +
    '<button class="fav' + (isFav(f.id) ? ' on' : '') + '" data-fav="' + esc(f.id) + '" aria-label="Favoritar">' + ico('star', 20) + '</button></div>';
}
function comboKcal(c) { return c.items.reduce((a, x) => a + x.kcal, 0); }
function foodSearch(meal, ctx) {
  ctx = ctx || { meal: meal, combo: null };
  const title = ctx.combo ? 'Adicionar à refeição "' + (ctx.combo.name || 'nova') + '"' : 'Adicionar em ' + MEALS.find((m) => m[0] === meal)[1].toLowerCase();
  let timer = null, lastQ = '';
  const drawEmpty = () => {
    const tabs = [['fav', 'Favoritos'], ['rec', 'Recentes']].concat(ctx.combo ? [] : [['combo', 'Refeições']]);
    let tab = view.ftab || ((S.favs || []).length ? 'fav' : 'rec');
    if (tab === 'combo' && ctx.combo) tab = 'rec';
    let body = '';
    if (tab === 'fav') {
      const list = (S.favs || []).map(findFood).filter(Boolean);
      body = list.length ? list.map((f) => foodRow(f)).join('') : '<p class="empty">Toque na estrela de um alimento para guardar aqui.</p>';
    } else if (tab === 'rec') {
      let list = S.recent.map(findFood).filter(Boolean);
      if (!list.length) list = ['Ovo, de galinha, inteiro, cozido/10minutos', 'Arroz, tipo 1, cozido', 'Feijão, carioca, cozido', 'Banana, prata, crua', 'Pão, trigo, francês', 'Frango, peito, sem pele, grelhado', 'Café, infusão 10%'].map((n) => FOODS.find((f) => f.taco === n)).filter(Boolean);
      body = list.slice(0, 15).map((f) => foodRow(f)).join('');
    } else {
      const cs = S.combos || [];
      body = (cs.length ? cs.map((c) => '<div class="food-row"><button class="food-res" data-combo-use="' + esc(c.id) + '"><span><span class="n">' + esc(c.name) + '</span><br><span class="tiny muted">' + c.items.length + (c.items.length === 1 ? ' alimento' : ' alimentos') + '</span></span><span class="k">' + round(comboKcal(c)) + ' kcal</span></button>' +
        '<button class="fav" data-combo-edit="' + esc(c.id) + '" aria-label="Editar refeição">' + ico('edit', 18) + '</button></div>').join('') : '<p class="empty">Monte refeições que você repete, como "Café da manhã de sempre", e registre tudo com um toque.</p>') +
        '<button class="btn sm soft" style="margin-top:12px" data-act="combo-new">' + ico('plus', 16) + 'Nova refeição salva</button>';
    }
    return '<div class="seg ftabs" style="margin-top:12px">' + tabs.map(([k, l]) => '<button type="button" class="chip' + (k === tab ? ' on' : '') + '" data-ftab="' + k + '">' + l + '</button>').join('') + '</div><div style="margin-top:6px">' + body + '</div>';
  };
  const catBar = () => '<div class="cat-row" id="f-cats">' + CATS.map((c) => '<button type="button" class="cat-chip' + (view.fcat === c.k ? ' on' : '') + '" data-fcat="' + c.k + '"><span>' + c.e + '</span>' + esc(c.l) + '</button>').join('') + '</div>';
  const draw = (q) => {
    lastQ = q;
    $('#f-catbox').innerHTML = catBar();
    if (view.fcat) {
      const c = catInfo(view.fcat), res = searchFoods(q, view.fcat);
      $('#f-res').innerHTML = '<div class="cat-head"><span class="fico big" style="background:' + c.bg + '">' + c.e + '</span><div class="grow"><b>' + esc(c.l) + '</b><span class="tiny muted">' + res.length + (res.length === 1 ? ' alimento' : ' alimentos') + (q ? ' com "' + esc(q) + '"' : '') + '</span></div><button class="icon-btn sm" data-fcat="' + c.k + '" aria-label="Tirar categoria">' + ico('close', 16) + '</button></div>' +
        (res.length ? res.map((f) => foodRow(f)).join('') : '<p class="empty">Nada nessa categoria com "' + esc(q) + '".</p>') +
        '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm ghost" data-act="custom">' + ico('plus', 16) + 'Criar alimento</button></div>';
      return;
    }
    if (!q) { $('#f-res').innerHTML = drawEmpty(); return; }
    const res = searchFoods(q);
    const digits = /^\d{8,14}$/.test(q);
    $('#f-res').innerHTML = (digits ? '' : res.map((f) => foodRow(f, f.aka && f.aka.some((a) => norm(a).indexOf(norm(q)) >= 0) ? 'também chamado de ' + f.aka.find((a) => norm(a).indexOf(norm(q)) >= 0) : null)).join('')) +
      (!digits && !res.length ? '<p class="empty">Nada com "' + esc(q) + '" na tabela do app.</p>' : '') +
      '<div id="f-web"></div>' +
      '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm ghost" data-act="custom">' + ico('plus', 16) + 'Criar alimento</button></div>';
    clearTimeout(timer);
    if (q.length >= 3) timer = setTimeout(() => { if (lastQ === q) webSearch(q, digits); }, 600);
  };
  openSheet('<h2>' + esc(title) + '</h2>' +
    '<div class="search">' + ico('search', 20) + '<input class="input" id="f-q" placeholder="Nome ou código de barras" autocomplete="off"></div><div id="f-catbox"></div><div id="f-res"></div>',
    null);
  foodSearch.ctx = ctx;
  draw('');
  $('#f-q').oninput = (e) => draw(e.target.value.trim());
  $('#sheet').onclick = (e) => {
    const fv = e.target.closest('[data-fav]');
    if (fv) { const on = toggleFav(fv.dataset.fav); fv.classList.toggle('on', on); toast(on ? 'Guardado nos favoritos.' : 'Tirado dos favoritos.'); return; }
    const ft = e.target.closest('[data-ftab]'); if (ft) { view.ftab = ft.dataset.ftab; draw(''); return; }
    const fc = e.target.closest('[data-fcat]');
    if (fc) {
      view.fcat = view.fcat === fc.dataset.fcat ? null : fc.dataset.fcat;
      const sc = $('#f-cats') ? $('#f-cats').scrollLeft : 0;
      draw($('#f-q').value.trim());
      const row = $('#f-cats'); if (row) { row.scrollLeft = sc; const on = row.querySelector('.on'); if (on && (on.offsetLeft < row.scrollLeft || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollLeft = on.offsetLeft - 12; }
      return;
    }
    const b = e.target.closest('[data-fid]'); if (b) { const f = findFood(b.dataset.fid); if (f) portionForm(f, meal, ctx); return; }
    const cu = e.target.closest('[data-combo-use]'); if (cu) { useCombo(cu.dataset.comboUse, meal); return; }
    const ce = e.target.closest('[data-combo-edit]'); if (ce) { const c = (S.combos || []).find((x) => x.id === ce.dataset.comboEdit); if (c) comboEditor(JSON.parse(JSON.stringify(c)), meal); return; }
    if (e.target.closest('[data-act="combo-new"]')) { comboEditor({ id: '', name: '', items: [] }, meal); return; }
    if (e.target.closest('[data-act="custom"]')) { customFoodForm(meal, $('#f-q').value.trim(), ctx); return; }
  };
}

const POPULAR = {};
['Frango, peito, sem pele, grelhado', 'Arroz, tipo 1, cozido', 'Pão, trigo, francês', 'Leite de vaca integral', 'Leite, de vaca, integral', 'Ovo, de galinha, inteiro, cozido/10minutos',
  'Batata, inglesa, cozida', 'Banana, prata, crua', 'Queijo, mozarela', 'Café, infusão 10%', 'Feijão, carioca, cozido', 'Carne, bovina, patinho, sem gordura, grelhado',
  'Maçã, Fuji, com casca, crua', 'Laranja, pêra, crua', 'Tomate, com semente, cru', 'Pão, trigo, forma, integral', 'Iogurte, natural', 'Macarrão cozido', 'Batata, doce, cozida',
  'Alface, crespa, crua', 'Cenoura, crua', 'Laranja, pêra, suco', 'Tilápia grelhada', 'Aveia, flocos, crua', 'Uva, Itália, crua', 'Mamão, Papaia, cru', 'Morango, cru'].forEach((n) => { POPULAR[n] = 1; });
function searchFoods(q, cat) {
  const sing = (w) => (w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w);
  const words = norm(q).split(/\s+/).filter(Boolean).map(sing);
  const pool = allFoods().filter((f) => !cat || f.cat === cat);
  const rank = (f) => (POPULAR[f.taco] ? 0 : 2) + (f.nat ? 0 : 1) + (/\bcrua?\b/.test(norm(f.name)) && !f.nat ? 2 : 0);
  if (!words.length) return cat ? pool.slice().sort((a, b) => (rank(a) - rank(b)) || a.name.localeCompare(b.name, 'pt')) : [];
  const nq = norm(q).trim(), scored = [];
  pool.forEach((f) => {
    if (!words.every((w) => f.key.indexOf(w) >= 0)) return;
    const nn = norm(f.name), toks = nn.split(/[\s,()-]+/).map(sing);
    let s = 0;
    if (f.aka && f.aka.some((a) => norm(a) === nq)) s -= 40;
    if (toks[0] === words[0]) s -= 30;               // "manga" acha "Manga ..." antes de "Cajá-Manga"
    else if (nn.startsWith(words[0])) s -= 12;
    else if (words.every((w) => toks.indexOf(w) >= 0)) s -= 6; // palavra inteira em qualquer posição
    if (f.nat) s -= 8;                                // fruta e verdura in natura primeiro
    else if (/\bcrua?\b/.test(nn)) s += 3;           // carne crua depois da pronta
    if (isFav(f.id)) s -= 8;
    if (POPULAR[f.taco]) s -= 14;                       // os do dia a dia primeiro
    if (f.group === 'Meus alimentos') s -= 6;
    if (/polpa|suco|doce|calda|enlatad|desidrat|mistura|\bpo\b/.test(nn) && !words.some((w) => /polpa|suco|doce|calda|enlatad|mistura/.test(w))) s += 6;
    s += nn.length / 40;
    scored.push([s, f]);
  });
  return scored.sort((a, b) => a[0] - b[0]).slice(0, 60).map((x) => x[1]);
}

function measureLabel(l) { return /^(metade|porção|meia)/.test(l) ? l : '1 ' + l; }
function portionForm(f, meal, ctx) {
  ctx = ctx || { meal: meal, combo: null };
  const measures = (f.ms || []).slice(0, 6);
  openSheet('<div class="row" style="align-items:flex-start;gap:12px">' + fIco(f, true) + '<h2 class="grow" style="margin-bottom:4px">' + esc(f.name) + '</h2><button class="fav big' + (isFav(f.id) ? ' on' : '') + '" data-fav="' + esc(f.id) + '" aria-label="Favoritar">' + ico('star', 22) + '</button></div>' +
    '<p class="small muted" style="margin-bottom:14px">' + round(f.kcal) + ' kcal em 100 g' + (f.src ? ' · fonte: ' + esc(f.src) : '') + '</p>' +
    '<label class="field"><span>Quantidade em gramas</span>' + numInput('p-g', 100, '100', true) + '</label>' +
    '<div class="chips" style="margin:-4px 0 14px">' + measures.map(([l, g]) => '<button class="chip" data-g="' + g + '" data-l="' + esc(l) + '">' + esc(measureLabel(l)) + ' (' + String(g).replace('.', ',') + ' g)</button>').join('') + [50, 100, 150, 200].map((g) => '<button class="chip" data-g="' + g + '">' + g + ' g</button>').join('') + '</div>' +
    (ctx.combo ? '' : '<div class="field"><span>Refeição</span>' + choice('meal', MEALS, meal) + '</div>') +
    '<div class="card peach row between" style="box-shadow:none"><span class="small">Total</span><span class="big" id="p-k">' + round(f.kcal) + ' kcal</span></div>' +
    '<button class="btn block" id="p-add">' + (ctx.combo ? 'Adicionar à refeição salva' : 'Adicionar') + '</button>');
  let label = '';
  const upd = () => { const g = num($('#p-g').value) || 0; $('#p-k').textContent = round(f.kcal * g / 100) + ' kcal'; };
  $('#p-g').oninput = () => { label = ''; upd(); };
  $('#sheet').onclick = (e) => {
    if (pickChoice(e)) return;
    const fv = e.target.closest('[data-fav]');
    if (fv) { const on = toggleFav(f.id); fv.classList.toggle('on', on); toast(on ? 'Guardado nos favoritos.' : 'Tirado dos favoritos.'); return; }
    const c = e.target.closest('[data-g]');
    if (c) { $('#p-g').value = c.dataset.g; label = c.dataset.l ? measureLabel(c.dataset.l) : ''; upd(); return; }
    if (!e.target.closest('#p-add')) return;
    const g = num($('#p-g').value);
    if (!(g > 0 && g < 5000)) { toast('Informe a quantidade em gramas.'); return; }
    const k = g / 100;
    const item = { fid: f.id, name: f.name, grams: g, qty: label ? label + ' (' + g + ' g)' : '', kcal: f.kcal * k, p: (f.p || 0) * k, c: (f.c || 0) * k, g: (f.g || 0) * k };
    if (f.id.charAt(0) === 'w' && !S.custom.some((x) => x.id === f.id)) S.custom.push({ id: f.id, name: f.name, kcal: f.kcal, p: f.p, c: f.c, g: f.g, ms: f.ms || [], src: f.src });
    S.recent = [f.id].concat(S.recent.filter((x) => x !== f.id)).slice(0, 15);
    if (ctx.combo) { ctx.combo.items.push(item); save(); comboEditor(ctx.combo, meal); return; }
    const d = view.foodDay;
    (S.food[d] = S.food[d] || []).push(Object.assign({ id: uid(), meal: groupVal($('#sheet'), 'meal') || meal }, item));
    save(); closeSheet(); render(); toast(round(item.kcal) + ' kcal adicionadas.');
  };
}

function customFoodForm(meal, name, ctx) {
  openSheet('<h2>Criar alimento</h2><p class="small muted" style="margin:-6px 0 14px">Use os valores da embalagem, sempre por 100 g.</p>' +
    '<label class="field"><span>Nome</span><input class="input" id="cf-n" value="' + esc(/^\d+$/.test(name || '') ? '' : name || '') + '"></label>' +
    '<label class="field"><span>Calorias em 100 g</span>' + numInput('cf-k', '', '0', true) + '</label>' +
    '<div class="two"><label class="field"><span>Proteína (g)</span>' + numInput('cf-p', '', '0', true) + '</label><label class="field"><span>Carboidrato (g)</span>' + numInput('cf-c', '', '0', true) + '</label></div>' +
    '<label class="field"><span>Gordura (g)</span>' + numInput('cf-g', '', '0', true) + '</label>' +
    '<button class="btn block" id="cf-save">Salvar e escolher quantidade</button>');
  $('#cf-save').onclick = () => {
    const n = $('#cf-n').value.trim(), k = num($('#cf-k').value);
    if (!n || !(k >= 0)) { toast('Preencha nome e calorias.'); return; }
    const f = { id: 'c' + uid(), name: n, kcal: k, p: num($('#cf-p').value) || 0, c: num($('#cf-c').value) || 0, g: num($('#cf-g').value) || 0 };
    S.custom.push(f); save();
    portionForm(Object.assign({ ms: [], group: 'Meus alimentos' }, f), meal, ctx);
  };
}

/* ---------- refeições salvas ---------- */
function comboEditor(combo, meal) {
  const total = comboKcal(combo);
  openSheet('<h2>' + (combo.id ? 'Editar refeição salva' : 'Nova refeição salva') + '</h2>' +
    '<label class="field"><span>Nome</span><input class="input" id="cb-name" value="' + esc(combo.name) + '" placeholder="Ex.: Café da manhã de sempre" autocomplete="off" maxlength="50"></label>' +
    '<div class="field"><span>Alimentos</span>' + (combo.items.length ? '<div class="card" style="padding:6px 14px">' + combo.items.map((x, i) => '<div class="list-item">' + fIco(itemFood(x)) + '<div class="grow"><div class="t">' + esc(prettyName(x.name)) + '</div><div class="s">' + esc(x.qty || (x.grams + ' g')) + ' · ' + round(x.kcal) + ' kcal</div></div><button class="icon-btn sm" data-cb-del="' + i + '" aria-label="Tirar">' + ico('trash', 16) + '</button></div>').join('') + '</div>' : '<p class="small muted" style="margin:0 6px">Nenhum alimento ainda.</p>') + '</div>' +
    '<button class="btn sm soft" data-act="cb-add">' + ico('plus', 16) + 'Adicionar alimento</button>' +
    '<div class="card peach row between" style="box-shadow:none;margin-top:14px"><span class="small">Total</span><span class="big">' + round(total) + ' kcal</span></div>' +
    '<button class="btn block" id="cb-save">Salvar refeição</button>' +
    (combo.id ? '<button class="btn block danger" style="margin-top:10px" id="cb-delete">Apagar refeição salva</button>' : ''));
  $('#sheet').onclick = (e) => {
    combo.name = $('#cb-name').value.trim();
    const d = e.target.closest('[data-cb-del]'); if (d) { combo.items.splice(+d.dataset.cbDel, 1); comboEditor(combo, meal); return; }
    if (e.target.closest('[data-act="cb-add"]')) { foodSearch(meal, { meal: meal, combo: combo }); return; }
    if (e.target.closest('#cb-save')) {
      if (!combo.name) { toast('Dê um nome para a refeição.'); return; }
      if (!combo.items.length) { toast('Adicione pelo menos um alimento.'); return; }
      S.combos = S.combos || [];
      if (!combo.id) { combo.id = uid(); S.combos.push(combo); }
      else S.combos = S.combos.map((x) => x.id === combo.id ? combo : x);
      save(); view.ftab = 'combo'; toast('Refeição salva.'); foodSearch(meal); return;
    }
    const del = e.target.closest('#cb-delete');
    if (del) {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Toque de novo para apagar'; return; }
      S.combos = (S.combos || []).filter((x) => x.id !== combo.id); save(); toast('Refeição apagada.'); foodSearch(meal);
    }
  };
}
function useCombo(id, meal) {
  const c = (S.combos || []).find((x) => x.id === id); if (!c) return;
  const d = view.foodDay;
  S.food[d] = (S.food[d] || []).concat(c.items.map((x) => Object.assign({}, x, { id: uid(), meal: meal })));
  save(); closeSheet(); render(); toast('"' + c.name + '" registrada: ' + round(comboKcal(c)) + ' kcal.');
}
function saveMealAsCombo(meal) {
  const items = dayItems(view.foodDay).filter((x) => x.meal === meal);
  if (!items.length) return;
  comboEditor({ id: '', name: MEALS.find((m) => m[0] === meal)[1] + ' de sempre', items: items.map((x) => ({ fid: x.fid, name: x.name, grams: x.grams, qty: x.qty, kcal: x.kcal, p: x.p, c: x.c, g: x.g })) }, meal);
}

/* busca online (Open Food Facts), só no app instalado */
const pending = {};
window.onHttp = function (id, text) { const cb = pending[id]; delete pending[id]; if (cb) cb(text); };
function httpGet(url, cb) { const id = uid(); pending[id] = cb; window.Android.httpGet(id, url); }
function offFood(p) {
  const n = p.nutriments || {};
  let k = n['energy-kcal_100g']; if (k == null && n.energy_100g != null) k = n.energy_100g / 4.184;
  const name = p.product_name_pt || p.product_name;
  if (k == null || !name) return null;
  const ms = []; const sq = Number(p.serving_quantity); if (sq > 0 && sq < 2000) ms.push(['porção do rótulo', Math.round(sq)]);
  return withCat({ id: 'w' + p.code, name: (name + (p.brands ? ' (' + String(p.brands).split(',')[0].trim() + ')' : '')).slice(0, 90), group: 'Open Food Facts', src: 'Open Food Facts', kcal: Number(k) || 0, p: Number(n.proteins_100g) || 0, c: Number(n.carbohydrates_100g) || 0, g: Number(n.fat_100g) || 0, ms: ms }, name);
}
function webSearch(q, barcode) {
  const box = $('#f-web'); if (!box) return;
  if (!NATIVE) { box.innerHTML = '<p class="tiny muted" style="margin:12px 4px 0">A busca na internet (produtos de marca e código de barras) funciona no app do celular.</p>'; return; }
  box.innerHTML = '<p class="tiny muted" style="margin:12px 4px 0">Procurando na internet...</p>';
  const fields = 'code,product_name,product_name_pt,brands,nutriments,serving_quantity';
  const show = (items, err) => {
    if (!$('#f-web') || ($('#f-q') && $('#f-q').value.trim() !== q)) return;
    foodSearch.web = foodSearch.web || {}; items.forEach((f) => { foodSearch.web[f.id] = f; });
    $('#f-web').innerHTML = '<div class="web-head">' + ico('search', 14) + 'Da internet: Open Food Facts</div>' +
      (err ? '<p class="empty">Não consegui buscar agora. Confira a internet ou crie o alimento com os dados da embalagem.</p>'
        : items.length ? items.map((f) => foodRow(f, 'Open Food Facts · confira com a embalagem')).join('') : '<p class="empty">Nada encontrado na internet.</p>');
  };
  const phoneOnly = () => { const b = $('#f-web'); if (b) b.innerHTML = '<p class="tiny muted" style="margin:12px 4px 0">A busca na internet (produtos de marca e código de barras) funciona no app do celular.</p>'; };
  if (barcode) {
    httpGet('https://world.openfoodfacts.org/api/v2/product/' + q + '.json?fields=' + fields, (t) => {
      if (t === 'ERRO:prévia') { phoneOnly(); return; }
      try { const j = JSON.parse(t); const f = j.product ? offFood(Object.assign({ code: q }, j.product)) : null; show(f ? [f] : []); } catch (e) { show([], true); }
    });
    return;
  }
  const parse = (t) => { if (t.indexOf('ERRO:') === 0) throw new Error(t); return (JSON.parse(t).products || []).map(offFood).filter(Boolean); };
  const url = (host) => 'https://' + host + '.openfoodfacts.org/cgi/search.pl?search_simple=1&json=1&page_size=20&fields=' + fields + '&search_terms=' + encodeURIComponent(q);
  httpGet(url('br'), (t) => {
    if (t === 'ERRO:prévia') { phoneOnly(); return; }
    let br = []; let err = false;
    try { br = parse(t); } catch (e) { err = true; }
    if (br.length >= 6) { show(br); return; }
    httpGet(url('world'), (t2) => {
      let w = []; try { w = parse(t2); } catch (e) { if (err) { show([], true); return; } }
      const seen = {}; show(br.concat(w).filter((f) => !seen[f.id] && (seen[f.id] = 1)).slice(0, 25));
    });
  });
}

/* ======================================================
   INÍCIO
   ====================================================== */
function greeting() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
function medWidget(med) {
  if (!med) {
    return '<div class="widget w-med"><div class="w-head"><span>' + ico('pill', 18) + 'Próximo remédio</span></div>' +
      '<div class="row" style="margin-top:6px"><div class="grow"><div class="w-big" style="font-size:22px">' + (S.meds.length ? 'Sem dose registrada' : 'Nenhum remédio') + '</div>' +
      '<div class="w-sub">' + (S.meds.length ? 'Registre a última dose para eu calcular a próxima.' : 'Cadastre um remédio e eu aviso a próxima dose.') + '</div></div>' +
      '<button class="round" data-tab="remedios" aria-label="Abrir remédios">' + ico(S.meds.length ? 'right' : 'plus', 24) + '</button></div></div>';
  }
  const n = nextDose(med), now = new Date(), dd = daysBetween(ymd(now), ymd(n));
  let big, unit = '';
  if (n < now) big = 'Atrasado';
  else if (dd === 0) { big = 'Hoje'; unit = 'às ' + fmtTime(n); }
  else if (dd === 1) { big = 'Amanhã'; unit = 'às ' + fmtTime(n); }
  else { big = String(dd); unit = 'dias'; }
  return '<div class="widget w-med' + (n < now ? ' late' : '') + '"><div class="w-head"><span>' + ico('pill', 18) + 'Próximo remédio</span><button class="w-link" data-tab="remedios">ver todos</button></div>' +
    '<div class="row" style="margin-top:4px"><div class="grow"><div class="w-big">' + esc(big) + (unit ? ' <small>' + esc(unit) + '</small>' : '') + '</div>' +
    '<div class="w-sub"><b>' + esc(med.name) + '</b> · ' + (n < now ? 'era ' + fmtShort(n) + ' às ' + fmtTime(n) : fmtShort(n)) + '</div></div>' +
    '<button class="round" data-act="dose" data-id="' + esc(med.id) + '" aria-label="Registrar dose">' + ico('check', 26) + '</button></div></div>';
}
function renderHome() {
  const name = S.profile.name.trim();
  const med = medsSorted().find((m) => nextDose(m));
  const st = cycleStats(), c = calc(), t = totals(today());
  let notice = '', tone = '';
  if (med) {
    const n = nextDose(med), w = whenText(n);
    if (w.cls === 'late') { notice = 'A dose de ' + med.name + (w.text.indexOf('era') === 0 ? ' ' : ' está ') + w.text + '. Já tomou?'; tone = 'late'; }
    else if (w.label === 'Hoje' || w.label === 'Amanhã') notice = med.name + ': a próxima dose é ' + w.text + '.';
  }
  if (!S.meds.length && !c.ready) notice = 'Comece pelo seu perfil e pelos seus remédios. O app cuida dos lembretes.';
  // ciclo
  let cycBig = '–', cycSub = 'Toque para registrar', cycPct = 0;
  if (st.inPeriod) { const s = st.starts[st.starts.length - 1]; cycBig = 'Dia ' + (daysBetween(s, today()) + 1); cycSub = 'da menstruação'; cycPct = 0.05; }
  else if (st.last) {
    const cd = daysBetween(st.last, today()) + 1, left = daysBetween(today(), st.next);
    cycBig = 'Dia ' + cd; cycSub = left === 0 ? 'pode vir hoje' : 'próxima em ~' + left + (left === 1 ? ' dia' : ' dias');
    cycPct = Math.min(1, cd / st.avg);
  }
  const left = c.goal ? round(c.goal - t.kcal) : null;
  return '<div class="top"><div><span class="pill-title">Jabu Saúde</span><h1>' + greeting() + (name ? ', ' + esc(name) : '') + '</h1><div class="sub">' + DIAS[new Date().getDay()].replace(/^./, (x) => x.toUpperCase()) + ', ' + new Date().getDate() + ' de ' + MESES[new Date().getMonth()] + '</div></div></div>' +
    '<div id="home-update"></div>' +
    (notice ? '<div class="notice ' + tone + '">' + ico(tone ? 'bell' : 'pill', 20) + '<span>' + esc(notice) + '</span></div>' : '') +
    medWidget(med) +
    '<div class="w-grid">' +
    '<button class="widget w-cal" data-tab="comida"><div class="w-head"><span>' + ico('bowl', 18) + 'Calorias</span></div>' + ring(t.kcal, c.goal, 104) +
    '<div class="w-foot">' + (left == null ? 'Complete o perfil' : left >= 0 ? 'Faltam <b>' + left + '</b> kcal' : overIsBad() ? '<span class="over">Passou <b>' + (-left) + '</b> kcal</span>' : 'Meta batida!') + '</div></button>' +
    '<button class="widget w-cyc" data-tab="ciclo"><div class="w-head"><span>' + ico('drop', 18) + 'Ciclo</span></div>' +
    '<div class="w-big" style="margin-top:14px">' + esc(cycBig) + '</div><div class="w-sub">' + esc(cycSub) + '</div>' +
    '<div class="cyc-bar"><i style="left:' + (cycPct * 100).toFixed(0) + '%"></i></div>' +
    '<div class="w-foot">' + (st.next && !st.inPeriod ? 'Previsão: ' + fmtShort(parseYmd(st.next)) : st.inPeriod ? 'Cuide-se hoje' : 'Abrir calendário') + '</div></button>' +
    '</div>' +
    (!c.ready ? '<button class="widget w-tip" data-tab="perfil">' + ico('scale') + '<span class="grow">Complete seu perfil para eu calcular sua meta de calorias.</span>' + ico('right', 18) + '</button>' : '');
}

/* ---------- gráficos ---------- */
const fmtKg = (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
const fmtInt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function weightSection(all) {
  const range = view.wRange || '90';
  const cut = range === 'all' ? '' : addDays(today(), -parseInt(range, 10));
  const ws = all.filter((w) => w.d >= cut);
  const chips = choice('wrange', [['30', '1 mês'], ['90', '3 meses'], ['all', 'Tudo']], range, 'seg');
  if (ws.length < 2) {
    return chips + '<p class="empty" style="padding:18px 0 6px">' + (all.length < 2 ? 'Registre o peso pelo menos duas vezes para ver o gráfico.' : 'Só há um registro nesse período. Escolha um período maior.') + '</p>';
  }
  const first = ws[0], last = ws[ws.length - 1], delta = Math.round((last.kg - first.kg) * 10) / 10;
  const word = delta < 0 ? 'perdidos' : delta > 0 ? 'ganhos' : 'sem mudança';
  const sum = '<div class="w-sum"><div><b>' + (delta > 0 ? '+' : delta < 0 ? '−' : '') + fmtKg(Math.abs(delta)) + ' kg</b><span>' + word + ' desde ' + fmtShort(parseYmd(first.d)) + '</span></div>' +
    '<div class="r"><b>' + fmtKg(last.kg) + ' kg</b><span>peso atual</span></div></div>';
  // desenho
  const W = 340, H = 190, L = 40, R = 16, T = 26, B = 28;
  let mn = Math.min.apply(null, ws.map((w) => w.kg)), mx = Math.max.apply(null, ws.map((w) => w.kg));
  if (mx - mn < 2) { const mid = (mx + mn) / 2; mn = mid - 1; mx = mid + 1; }
  mn = Math.floor(mn * 2) / 2 - 0.5; mx = Math.ceil(mx * 2) / 2 + 0.5;
  const t0 = parseYmd(first.d).getTime(), t1 = parseYmd(last.d).getTime();
  const X = (w) => L + (t1 === t0 ? 0.5 : (parseYmd(w.d).getTime() - t0) / (t1 - t0)) * (W - L - R);
  const Y = (kg) => T + (1 - (kg - mn) / (mx - mn)) * (H - T - B);
  const ticks = [mn, (mn + mx) / 2, mx];
  const pts = ws.map((w) => [X(w), Y(w.kg)]);
  const sel = Math.min(view.wSel == null ? ws.length - 1 : view.wSel, ws.length - 1);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (H - B) + ' L' + pts[0][0].toFixed(1) + ' ' + (H - B) + ' Z';
  const sp = pts[sel], sw = ws[sel];
  const tipX = Math.max(L + 30, Math.min(W - R - 30, sp[0]));
  const svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Gráfico do peso">' +
    '<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + PAL.primary + '" stop-opacity=".28"/><stop offset="1" stop-color="' + PAL.primary + '" stop-opacity="0"/></linearGradient></defs>' +
    ticks.map((t) => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" stroke="' + PAL.line + '" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (Y(t) + 4).toFixed(1) + '" text-anchor="end" class="ax">' + fmtKg(t) + '</text>').join('') +
    '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(first.kg).toFixed(1) + '" y2="' + Y(first.kg).toFixed(1) + '" stroke="#B9A6A0" stroke-width="1.2" stroke-dasharray="4 4"/>' +
    '<path d="' + area + '" fill="url(#wg)"/><path d="' + line + '" fill="none" stroke="' + PAL.primary + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
    pts.map((p, i) => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === sel ? 6 : 4) + '" fill="' + (i === sel ? '' + PAL.primary + '' : '#fff') + '" stroke="' + (i === sel ? '#fff' : '' + PAL.primary + '') + '" stroke-width="2.5"/>').join('') +
    '<rect x="' + (tipX - 30).toFixed(1) + '" y="' + Math.max(2, sp[1] - 30).toFixed(1) + '" width="60" height="20" rx="10" fill="#1E1E1E"/><text x="' + tipX.toFixed(1) + '" y="' + (Math.max(2, sp[1] - 30) + 14).toFixed(1) + '" text-anchor="middle" class="tip">' + fmtKg(sw.kg) + ' kg</text>' +
    '<text x="' + L + '" y="' + (H - 8) + '" class="ax">' + fmtShort(parseYmd(first.d)) + '</text><text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end" class="ax">' + fmtShort(parseYmd(last.d)) + '</text>' +
    pts.map((p, i) => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="16" fill="transparent" data-wpt="' + i + '"/>').join('') +
    '</svg>';
  return chips + sum + svg + '<p class="tiny muted" style="margin:2px 2px 0">A linha tracejada é o peso no começo do período. Toque num ponto para ver o valor.</p>';
}

function calChart() {
  const end = view.foodDay, goal = calc().goal;
  const days = []; for (let i = 6; i >= 0; i--) days.push(addDays(end, -i));
  const vals = days.map((d) => totals(d).kcal);
  const W = 340, H = 200, L = 10, R = 10, T = 30, B = 34;
  const top = Math.max(goal || 0, Math.max.apply(null, vals), 500) * 1.12;
  const Y = (v) => T + (1 - v / top) * (H - T - B);
  const slot = (W - L - R) / 7, bw = Math.min(30, slot * 0.58);
  let bars = '', labels = '', hits = '';
  days.forEach((d, i) => {
    const v = vals[i], cx = L + slot * i + slot / 2, x = cx - bw / 2, y = Y(v), h = H - B - y;
    const over = goal && v > goal && overIsBad(), sel = d === end;
    const fill = over ? PAL.over : PAL.primary;
    if (v > 0) {
      const r = Math.min(4, h);
      bars += '<path d="M' + x.toFixed(1) + ' ' + (H - B) + 'V' + (y + r).toFixed(1) + 'Q' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + r).toFixed(1) + ' ' + y.toFixed(1) + 'H' + (x + bw - r).toFixed(1) + 'Q' + (x + bw).toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + bw).toFixed(1) + ' ' + (y + r).toFixed(1) + 'V' + (H - B) + 'Z" fill="' + fill + '" opacity="' + (sel ? 1 : 0.5) + '"/>';
    } else {
      bars += '<rect x="' + x.toFixed(1) + '" y="' + (H - B - 2) + '" width="' + bw.toFixed(1) + '" height="2" rx="1" fill="' + PAL.knob + '"/>';
    }
    if (sel) bars += '<text x="' + cx.toFixed(1) + '" y="' + (Math.min(y, H - B - 2) - 8).toFixed(1) + '" text-anchor="middle" class="val">' + fmtInt(v) + '</text>';
    const dt = parseYmd(d);
    labels += '<text x="' + cx.toFixed(1) + '" y="' + (H - 18) + '" text-anchor="middle" class="ax' + (sel ? ' on' : '') + '">' + 'DSTQQSS'[dt.getDay()] + '</text>' +
      '<text x="' + cx.toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" class="ax small' + (sel ? ' on' : '') + '">' + dt.getDate() + '</text>';
    hits += '<rect x="' + (L + slot * i).toFixed(1) + '" y="0" width="' + slot.toFixed(1) + '" height="' + H + '" fill="transparent" data-cday="' + d + '"/>';
  });
  const goalLine = goal ? '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(goal).toFixed(1) + '" y2="' + Y(goal).toFixed(1) + '" stroke="#1E1E1E" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="5 4"/>' +
    '<rect x="' + L + '" y="' + (Y(goal) - 9).toFixed(1) + '" width="74" height="18" rx="9" fill="' + PAL.bg + '" stroke="' + PAL.line + '"/><text x="' + (L + 37) + '" y="' + (Y(goal) + 4).toFixed(1) + '" text-anchor="middle" class="ax goal">meta ' + fmtInt(goal) + '</text>' : '';
  const logged = vals.filter((v) => v > 0);
  const avg = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
  const overDays = goal ? vals.filter((v) => v > goal).length : 0;
  return '<div class="card"><div class="meal-head"><h3>Últimos 7 dias</h3><span class="small muted">' + (logged.length ? 'média ' + fmtInt(avg) + ' kcal' : 'sem registros') + '</span></div>' +
    '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Calorias por dia">' + '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="' + PAL.knob + '"/>' + bars + goalLine + labels + hits + '</svg>' +
    (goal && overIsBad() ? '<div class="legend" style="margin-top:6px"><span><span class="dot" style="background:' + PAL.primary + '"></span>Dentro da meta</span><span><span class="dot" style="background:' + PAL.over + '"></span>Acima da meta' + (overDays ? ' (' + overDays + (overDays === 1 ? ' dia' : ' dias') + ')' : '') + '</span></div>' : '') +
    '<p class="tiny muted" style="margin:6px 2px 0">Toque numa barra para ver aquele dia.</p></div>';
}

/* ======================================================
   ATUALIZAÇÃO DENTRO DO APP
   ====================================================== */
const CFG = window.APP_CONFIG || {};
let upd = { state: 'idle', info: null, pct: 0, msg: '', popupShown: false };
function myVersion() { try { return NATIVE ? window.Android.versionCode() : 0; } catch (e) { return 0; } }
function myVersionName() { try { return NATIVE ? window.Android.versionName() : 'prévia'; } catch (e) { return ''; } }
function apkAllowed(u) { return typeof u === 'string' && (CFG.allowedApkPrefixes || []).some((p) => u.indexOf(p) === 0); }
function checkUpdate(manual) {
  if (!NATIVE || !CFG.updateUrl) { if (manual) toast('A busca por atualizações funciona no app instalado.'); return; }
  if (['downloading', 'installing'].indexOf(upd.state) >= 0) return;
  upd.state = 'checking'; upd.manual = !!manual; refreshUpdateUi();
  window.Android.checkUpdate(CFG.updateUrl + '?t=' + Date.now());
}
window.onUpdateInfo = function (text) {
  S.meta.lastUpdateCheck = Date.now(); save();
  let info = null;
  try { if (text.indexOf('ERRO:') !== 0) info = JSON.parse(text); } catch (e) { }
  if (!info || !info.versionCode) {
    upd.state = 'idle'; upd.msg = 'Não consegui verificar agora. Confira a internet.';
    if (upd.manual) toast(upd.msg);
    refreshUpdateUi(); return;
  }
  upd.msg = '';
  if (info.versionCode > myVersion() && apkAllowed(info.apk)) {
    upd.state = 'available'; upd.info = info;
    if (upd.manual || !upd.popupShown) showUpdatePopup();
  } else { upd.state = 'latest'; if (upd.manual) toast('Você já está na versão mais nova.'); }
  refreshUpdateUi();
};
window.onUpdateStatus = function (status, detail) {
  if (status === 'baixando') { upd.state = 'downloading'; upd.pct = parseInt(detail, 10); }
  else if (status === 'abrindo') { upd.state = 'installing'; }
  else if (status === 'erro') { upd.state = 'failed'; upd.msg = detail || 'erro desconhecido'; }
  refreshUpdateUi();
};
function startUpdate() {
  if (!upd.info) return;
  if (!window.Android.canInstall()) {
    upd.state = 'needperm'; refreshUpdateUi();
    window.Android.openInstallPermission();
    return;
  }
  upd.state = 'downloading'; upd.pct = 0; upd.msg = ''; refreshUpdateUi();
  window.Android.installUpdate(upd.info.apk);
}
function showUpdatePopup() {
  upd.popupShown = true;
  if (onb !== null) return; // não interrompe o passo a passo
  if (!$('#sheet-wrap').hidden && !$('#upd-sheet')) return; // outra janela aberta
  openSheet('<div id="upd-sheet">' + updateSheetHtml() + '</div>');
}
function updateSheetHtml() {
  const i = upd.info || {};
  const head = '<div class="upd-hero">' + badge(upd.state === 'failed' ? 'bell' : 'refresh', 'big') + '</div>';
  switch (upd.state) {
    case 'needperm':
      return head + '<h2>Falta uma permissão</h2><p class="small muted" style="margin-bottom:16px">Na tela que abriu, ative <b>Permitir desta fonte</b> para o Jabu Saúde e volte para cá. A atualização continua sozinha.</p>' +
        '<button class="btn block" data-act="upd-go">Já permiti, continuar</button><button class="btn block ghost" style="margin-top:10px" data-act="upd-close">Agora não</button>';
    case 'downloading':
      return head + '<h2>Baixando a versão ' + esc(i.versionName) + '</h2><div class="bar" style="margin:16px 0 8px"><i style="width:' + Math.max(3, upd.pct || 0) + '%"></i></div><p class="small muted">' + (upd.pct >= 0 ? upd.pct + '%' : 'Aguarde um pouquinho...') + '</p>';
    case 'installing':
      return head + '<h2>Quase lá</h2><p class="small muted" style="margin-bottom:16px">Toque em <b>Atualizar</b> na tela do Android. Seus registros continuam guardados.</p>' +
        '<button class="btn block ghost" data-act="upd-go">Abrir a instalação de novo</button>';
    case 'failed':
      return head + '<h2>A atualização não deu certo</h2><p class="small muted" style="margin-bottom:6px">Motivo: ' + esc(upd.msg) + '</p><p class="small muted" style="margin-bottom:16px">Você pode tentar de novo ou baixar pelo navegador e instalar por cima. Seus registros continuam guardados.</p>' +
        '<button class="btn block" data-act="upd-go">Tentar de novo</button><button class="btn block ghost" style="margin-top:10px" data-act="upd-browser">Baixar pelo navegador</button>';
    default:
      return head + '<h2>Tem versão nova do app</h2><p class="small muted" style="margin:-4px 0 10px">Versão ' + esc(i.versionName) + '</p>' +
        (i.notes ? '<p class="small" style="margin-bottom:16px">' + esc(i.notes) + '</p>' : '') +
        '<button class="btn block" data-act="upd-go">Atualizar</button><button class="btn block ghost" style="margin-top:10px" data-act="upd-close">Agora não</button>';
  }
}
function updateBlock() {
  const v = 'Versão ' + esc(myVersionName());
  const i = upd.info;
  switch (upd.state) {
    case 'checking': return '<p class="small">' + v + '</p><p class="small muted" style="margin-top:6px">Procurando atualização...</p>';
    case 'available': return '<p class="small"><b>Versão ' + esc(i.versionName) + ' disponível</b></p>' + (i.notes ? '<p class="small muted" style="margin:6px 0 0">' + esc(i.notes) + '</p>' : '') + '<button class="btn sm" style="margin-top:12px" data-act="upd-go">Atualizar agora</button>';
    case 'needperm': return '<p class="small">Permita que o Jabu Saúde instale apps e volte aqui.</p><button class="btn sm" style="margin-top:12px" data-act="upd-go">Já permiti, continuar</button>';
    case 'downloading': return '<p class="small">Baixando a versão ' + esc(i.versionName) + '...</p><div class="bar" style="margin-top:10px"><i style="width:' + Math.max(3, upd.pct || 0) + '%"></i></div>';
    case 'installing': return '<p class="small">Toque em <b>Atualizar</b> na tela do Android.</p><button class="btn sm ghost" style="margin-top:12px" data-act="upd-go">Abrir de novo</button>';
    case 'failed': return '<p class="small"><b>A atualização não deu certo.</b></p><p class="small muted" style="margin-top:4px">Motivo: ' + esc(upd.msg) + '</p><div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm" data-act="upd-go">Tentar de novo</button><button class="btn sm ghost" data-act="upd-browser">Baixar pelo navegador</button></div>';
    default: return '<div class="row between"><p class="small">' + v + (upd.msg ? '<br><span class="muted">' + esc(upd.msg) + '</span>' : '') + '</p><button class="btn sm soft" data-act="upd-check">Procurar</button></div>';
  }
}
function refreshUpdateUi() {
  const c = $('#upd-card'); if (c) c.innerHTML = updateBlock();
  const s = $('#upd-sheet'); if (s) s.innerHTML = updateSheetHtml();
  const h = $('#home-update');
  if (h) h.innerHTML = (['available', 'downloading', 'installing', 'needperm', 'failed'].indexOf(upd.state) >= 0) ? '<div class="card update">' + updateBlock() + '</div>' : '';
}
function updateAction(act) {
  if (act === 'upd-check') checkUpdate(true);
  else if (act === 'upd-go') { if (upd.state === 'installing') { window.Android.installUpdate(upd.info.apk); upd.state = 'downloading'; refreshUpdateUi(); } else startUpdate(); }
  else if (act === 'upd-close') closeSheet();
  else if (act === 'upd-browser') { const u = upd.info && upd.info.apk; if (apkAllowed(u)) window.Android.openUrl(u); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('#upd-sheet [data-act]'); if (b) updateAction(b.dataset.act);
});

/* ======================================================
   PRIMEIRA VEZ: passo a passo
   ====================================================== */
const ONB = ['welcome', 'name', 'birth', 'body', 'sex', 'activity', 'objective', 'pace', 'result', 'done'];
let onb = null;
if (!S.meta.onboarded) {
  if (S.profile.birth && S.profile.height && S.weights.length) { S.meta.onboarded = true; save(); }
  else onb = 0;
}
function renderOnb() {
  const step = ONB[onb], p = S.profile, total = ONB.length - 1;
  const head = onb > 0 ? '<div class="onb-top"><button class="icon-btn" data-onb="back" aria-label="Voltar">' + ico('left') + '</button><div class="onb-prog"><i style="width:' + Math.round(onb / total * 100) + '%"></i></div>' +
    (onb < ONB.length - 2 ? '<button class="link" data-onb="skip">Pular</button>' : '<span style="width:40px"></span>') + '</div>' : '';
  const next = (label) => '<button class="btn block" data-onb="next">' + (label || 'Continuar') + '</button>';
  let body = '';
  switch (step) {
    case 'welcome':
      body = '<div class="onb-hero">' + badge('heart', 'big') + '</div><h1>Boas-vindas ao Jabu Saúde</h1>' +
        '<p class="onb-p">O app ajuda você a lembrar dos remédios, acompanhar seu ciclo e cuidar da alimentação. Vamos configurar tudo em um minutinho?</p>' + next('Começar');
      break;
    case 'name':
      body = '<h1>Como podemos te chamar?</h1><p class="onb-p">É assim que o app vai te cumprimentar.</p>' +
        '<input class="input big-input" id="o-name" value="' + esc(p.name) + '" placeholder="Seu nome" autocomplete="off">' + next();
      break;
    case 'birth':
      body = '<h1>Quando é seu aniversário?</h1><p class="onb-p">Uso sua idade para calcular a meta de calorias. É só digitar os números.</p>' +
        dateInput('o-birth', p.birth, ' style="font-size:22px;text-align:center;letter-spacing:2px"') + next();
      break;
    case 'body':
      body = '<h1>Sua altura e seu peso</h1><p class="onb-p">Com isso eu calculo quanto seu corpo gasta por dia.</p>' +
        '<div class="two"><label class="field"><span>Altura (cm)</span>' + numInput('o-h', p.height, '163') + '</label>' +
        '<label class="field"><span>Peso (kg)</span>' + numInput('o-w', currentWeight() || '', '68,5', true) + '</label></div>' +
        '<label class="field"><span>Peso que você quer alcançar (opcional)</span>' + numInput('o-t', p.targetWeight, 'Ex.: 62', true) + '</label>' + next();
      break;
    case 'sex':
      body = '<h1>Qual fórmula usar na conta?</h1><p class="onb-p">O gasto de energia é calculado de um jeito um pouco diferente para corpos femininos e masculinos.</p>' +
        choice('sex', [['f', 'Feminina', 'Para corpo feminino'], ['m', 'Masculina', 'Para corpo masculino']], p.sex, 'opts') + next();
      break;
    case 'activity':
      body = '<h1>Quanto você se exercita?</h1><p class="onb-p">Pense numa semana comum.</p>' + choice('activity', ACTIVITY, p.activity, 'opts') + next();
      break;
    case 'objective':
      body = '<h1>Qual é o seu objetivo?</h1><p class="onb-p">A meta de calorias e de proteína muda conforme o objetivo.</p>' + choice('objective', OBJECTIVES, objective(), 'opts') + next();
      break;
    case 'pace':
      body = objective() === 'ganhar'
        ? '<h1>Quanto comer a mais?</h1><p class="onb-p">Para ganhar músculo com pouca gordura, um pouco a mais por dia já basta, junto com treino de força.</p>' + choice('gainPace', GAIN_PACE, p.gainPace || '350', 'opts') + next()
        : '<h1>Em que ritmo quer emagrecer?</h1><p class="onb-p">Ritmos mais calmos costumam ser mais fáceis de manter.</p>' + choice('pace', PACE, p.pace, 'opts') + next();
      break;
    case 'result': {
      const c = calc();
      body = c.ready
        ? '<div class="onb-hero small">' + badge('bowl', 'big') + '</div><p class="onb-p" style="margin:0">Sua meta diária</p><div class="onb-goal">' + c.goal + ' <small>kcal</small></div>' +
          '<div class="stats" style="margin-top:14px"><div><span>Gasto no dia</span><b>' + c.tdee + '<small> kcal</small></b></div><div><span>Proteína</span><b>' + c.protein + '<small> g por dia</small></b></div></div>' +
          (c.note ? '<p class="alert">' + esc(c.note) + '</p>' : '') +
          '<p class="note" style="margin:0 0 18px">É uma estimativa pela fórmula de Mifflin-St Jeor e não substitui orientação médica ou de nutricionista. Você pode mudar tudo depois no Perfil.</p>' + next()
        : '<div class="onb-hero small">' + badge('scale', 'big') + '</div><h1>Sem pressa</h1><p class="onb-p">Faltaram alguns dados para calcular a meta. Você pode completar quando quiser, na aba Perfil.</p>' + next();
      break;
    }
    case 'done':
      body = '<div class="onb-hero">' + badge('check', 'big') + '</div><h1>Tudo pronto' + (p.name ? ', ' + esc(p.name) : '') + '!</h1>' +
        '<p class="onb-p">Quer cadastrar um remédio agora? O app avisa quando a próxima dose estiver chegando.</p>' +
        '<button class="btn block" data-onb="med">Cadastrar um remédio</button><button class="btn block ghost" style="margin-top:10px" data-onb="finish">Ir para o início</button>';
      break;
  }
  return '<div class="onb">' + head + '<div class="onb-body">' + body + '</div></div>';
}
function onbNext(skip) {
  const step = ONB[onb], sc = $('#screen');
  if (!skip) {
    if (step === 'name') { S.profile.name = $('#o-name').value.trim(); }
    if (step === 'birth') {
      const v = $('#o-birth').value;
      if (!fromBR(v) || ageFrom(fromBR(v)) === null) { toast('Digite a data assim: 20/05/1998.'); return; }
      S.profile.birth = fromBR(v);
    }
    if (step === 'body') {
      const h = num($('#o-h').value), w = num($('#o-w').value);
      if (!(h > 80 && h < 250)) { toast('Confira a altura em centímetros, por exemplo 163.'); return; }
      if (!(w > 20 && w < 400)) { toast('Confira o peso em quilos, por exemplo 68,5.'); return; }
      const tg = $('#o-t').value.trim();
      if (tg && !(num(tg) > 30 && num(tg) < 300)) { toast('Confira o peso meta em quilos.'); return; }
      S.profile.targetWeight = tg ? String(Math.round(num(tg) * 10) / 10) : '';
      S.profile.height = String(Math.round(h));
      S.weights = S.weights.filter((x) => x.d !== today());
      S.weights.push({ id: uid(), d: today(), kg: Math.round(w * 10) / 10 });
    }
    ['sex', 'activity', 'objective'].forEach((g) => { if (step === g) { const v = groupVal(sc, g); if (v) S.profile[g] = v; } });
    if (step === 'pace') { const g = objective() === 'ganhar' ? 'gainPace' : 'pace', v = groupVal(sc, g); if (v) S.profile[g] = v; }
    save();
  }
  onb = Math.min(onb + 1, ONB.length - 1);
  if (ONB[onb] === 'pace' && objective() === 'manter') onb++; // manter o peso não tem ritmo
  render(); window.scrollTo(0, 0);
  const f = $('.onb-body .input'); if (f && !f.value) setTimeout(() => f.focus(), 250);
}
function onbFinish(openMed) {
  S.meta.onboarded = true; save(); onb = null;
  askNotifOnce();
  if (openMed) { tab = 'remedios'; render(); medForm(null); } else go('inicio');
}
document.addEventListener('click', (e) => {
  if (onb === null || !e.target.closest('.onb')) return;
  if (pickChoice(e)) return;
  const b = e.target.closest('[data-onb]'); if (!b) return;
  const a = b.dataset.onb;
  if (a === 'next') onbNext(false);
  else if (a === 'skip') onbNext(true);
  else if (a === 'back') { onb = Math.max(0, onb - 1); if (ONB[onb] === 'pace' && objective() === 'manter') onb--; render(); }
  else if (a === 'med') onbFinish(true);
  else if (a === 'finish') onbFinish(false);
});
document.addEventListener('keydown', (e) => {
  if (onb !== null && e.key === 'Enter' && e.target.closest && e.target.closest('.onb')) { e.preventDefault(); onbNext(false); }
});

/* ---------- eventos ---------- */
document.addEventListener('click', (e) => {
  if (!e.target.isConnected) return; // o clique já foi tratado e a tela mudou
  if (e.target.closest('#sheet-bg')) { closeSheet(); return; }
  if (e.target.closest('#sheet') || e.target.closest('.onb')) return; // cada janela trata os próprios cliques
  const t = e.target.closest('[data-tab]'); if (t) { go(t.dataset.tab); return; }
  const day = e.target.closest('[data-day]'); if (day) { dayForm(day.dataset.day); return; }
  const fdel = e.target.closest('[data-fdel]');
  if (fdel) { const d = view.foodDay; S.food[d] = dayItems(d).filter((x) => x.id !== fdel.dataset.fdel); save(); render(); return; }
  const wdel = e.target.closest('[data-wdel]');
  if (wdel) { S.weights = S.weights.filter((w) => w.id !== wdel.dataset.wdel); view.wSel = null; save(); render(); return; }
  const gt = e.target.closest('[data-goal]'); if (gt) { const g = (S.goals || []).find((x) => x.id === gt.dataset.goal); if (g) { g.done = !g.done; save(); render(); } return; }
  const gd = e.target.closest('[data-goal-del]'); if (gd) { S.goals = (S.goals || []).filter((x) => x.id !== gd.dataset.goalDel); save(); render(); return; }
  const pl = e.target.closest('[data-pal]'); if (pl) { S.profile.palette = pl.dataset.pal; save(); applyPalette(pl.dataset.pal); render(); toast('Cores de ' + PAL.name + ' aplicadas.'); return; }
  const wp = e.target.closest('[data-wpt]'); if (wp) { view.wSel = +wp.dataset.wpt; const c = $('#w-card'); if (c) render(); return; }
  const cd = e.target.closest('[data-cday]'); if (cd) { if (cd.dataset.cday <= today()) { view.foodDay = cd.dataset.cday; render(); } return; }
  if (e.target.closest('#w-card')) { const ch = pickChoice(e); if (ch && ch.group === 'wrange') { view.wRange = ch.val; view.wSel = null; render(); return; } }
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
    case 'meal-save': saveMealAsCombo(a.dataset.meal); break;
    case 'weight-add': weightForm(); break;
    case 'settings': view.settings = true; render(); window.scrollTo(0, 0); break;
    case 'settings-back': view.settings = false; render(); window.scrollTo(0, 0); break;
    case 'profile-edit': profileForm(); break;
    case 'goal-add': goalForm(); break;
    case 'backup': backup(); break;
    case 'restore': restore(); break;
    case 'upd-check': case 'upd-go': case 'upd-close': case 'upd-browser': updateAction(a.dataset.act); break;
  }
});
window.appResume = function () {
  if (upd.state === 'needperm' && NATIVE && window.Android.canInstall()) { startUpdate(); return; }
  if (NATIVE && Date.now() - (S.meta.lastUpdateCheck || 0) > 30 * 60000 && ['idle', 'latest'].indexOf(upd.state) >= 0) checkUpdate(false);
  if (!$('#sheet-wrap').hidden) return;
  const ae = document.activeElement;
  if (ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
  render(); refreshUpdateUi();
};

/* ---------- início ---------- */
render();
syncReminders();
if (NATIVE) setTimeout(() => checkUpdate(false), 1200);
})();
