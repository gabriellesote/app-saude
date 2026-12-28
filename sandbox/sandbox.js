// /home/user/app-saude/sandbox/sandbox.js
// Só para a prévia no Claude: imita as funções do celular (lembretes, atualização, compartilhar).
(function () {
  function banner(title, body) {
    var b = document.createElement('div');
    b.className = 'sb-notif';
    var t = document.createElement('b'); t.textContent = title;
    var p = document.createElement('span'); p.textContent = body;
    b.appendChild(t); b.appendChild(p);
    document.body.appendChild(b);
    setTimeout(function () { b.remove(); }, 4200);
  }
  var reminders = {};
  window.Android = {
    schedule: function (id, at, title, body) { reminders[id] = { at: at, title: title, body: body }; },
    cancel: function (id) { delete reminders[id]; },
    cancelAll: function () { reminders = {}; },
    notificationsAllowed: function () { return true; },
    askNotifications: function () {},
    testNotification: function () { banner('Teste do lembrete', 'Assim seus lembretes de remédio vão aparecer.'); },
    share: function () { banner('Prévia', 'No celular, aqui abre o menu de compartilhar com a cópia dos dados.'); },
    versionCode: function () { return 9; },
    versionName: function () { return '1.8 (prévia)'; },
    // na prévia, finge que existe uma versão nova para mostrar o aviso
    checkUpdate: function () { setTimeout(function () { window.onUpdateInfo(JSON.stringify({ versionCode: 10, versionName: '1.9 (exemplo)', apk: 'https://raw.githubusercontent.com/gabriellesote/app-saude/main/atualizacao/jabu-saude.apk', notes: 'Exemplo do aviso de versão nova. Na prévia nada é instalado.' })); }, 300); },
    canInstall: function () { return true; },
    openInstallPermission: function () {},
    installUpdate: function () {
      var p = 0, t = setInterval(function () {
        p += 20; window.onUpdateStatus('baixando', String(p));
        if (p >= 100) { clearInterval(t); window.onUpdateStatus('abrindo', ''); banner('Prévia', 'No celular, aqui abre a tela do Android com o botão Atualizar.'); }
      }, 250);
    },
    setBarColor: function () {},
    openUrl: function () { banner('Prévia', 'No celular, aqui abre o navegador para baixar o APK.'); },
    httpGet: function (id) { setTimeout(function () { window.onHttp(id, 'ERRO:prévia'); }, 300); }
  };
  window.sandboxReminders = function () { return reminders; };

  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.createElement('div');
    bar.className = 'sb-bar';
    bar.innerHTML = '<span>Prévia do app. Lembretes e atualização são simulados.</span>' +
      '<button id="sb-demo">Exemplo</button><button id="sb-clear">Limpar</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    bar.querySelector('#sb-clear').onclick = function (e) {
      if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Confirmar'; return; }
      try { localStorage.removeItem('jabu.v1'); } catch (err) {}
      location.reload();
    };
    bar.querySelector('#sb-demo').onclick = function () {
      var d = new Date(), pad = function (n) { return String(n).padStart(2, '0'); };
      var ymd = function (x) { return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
      var ago = function (n) { var x = new Date(d); x.setDate(x.getDate() - n); return x; };
      var S = {
        profile: { name: 'Gabi', sex: 'f', birth: '1998-05-20', height: '163', activity: '1.375', pace: '500', manualGoal: '', targetWeight: '64', palette: 'pessego' },
        goals: [{ id: 'g1', text: 'Beber 2,5 L de água por dia', done: false }, { id: 'g2', text: 'Caminhar 3 vezes por semana', done: true }],
        weights: [{ id: 'w1', d: ymd(ago(30)), kg: 72.4 }, { id: 'w2', d: ymd(ago(15)), kg: 71.8 }, { id: 'w3', d: ymd(ago(1)), kg: 71.2 }],
        meds: [
          { id: 'm1', name: 'Injeção trimestral', dose: '1 injeção', every: 3, unit: 'meses', remindBefore: true, color: '#F9876F', history: [new Date(ago(78).setHours(14, 30, 0, 0)).toISOString()] },
          { id: 'm2', name: 'Vitamina D', dose: '1 cápsula', every: 1, unit: 'dias', remindBefore: false, color: '#7FBF8E', history: [new Date(ago(1).setHours(8, 0, 0, 0)).toISOString()] }
        ],
        periodDays: {}, symptoms: {}, food: {}, custom: [], recent: ['t488', 't3', 't561'],
        meta: { lastUpdateCheck: Date.now(), notifAsked: true, onboarded: true }
      };
      [62, 61, 60, 59, 33, 32, 31, 30, 29, 4, 3, 2].forEach(function (n) { S.periodDays[ymd(ago(n))] = 'medio'; });
      S.symptoms[ymd(ago(3))] = { s: ['colica', 'cansaco'], humor: 'sensivel', nota: '' };
      S.food[ymd(d)] = [
        { id: 'f1', meal: 'cafe', fid: 't488', name: 'Ovo, de galinha, inteiro, cozido/10minutos', grams: 90, qty: '2 unidades (90 g)', kcal: 131.4, p: 12, c: 0.5, g: 8.6 },
        { id: 'f2', meal: 'cafe', fid: 't53', name: 'Pão, trigo, francês', grams: 50, qty: '', kcal: 150, p: 4, c: 29.3, g: 1.6 },
        { id: 'f3', meal: 'almoco', fid: 't3', name: 'Arroz, tipo 1, cozido', grams: 120, qty: '', kcal: 154, p: 3, c: 33.7, g: 0.2 }
      ];
      S.favs = ['t488', 't53', 'e9034'];
      S.combos = [{ id: 'c1', name: 'Café da manhã de sempre', items: [
        { fid: 't488', name: 'Ovo, de galinha, inteiro, cozido/10minutos', grams: 90, qty: '2 unidades (90 g)', kcal: 131.4, p: 12, c: 0.5, g: 8.6 },
        { fid: 't53', name: 'Pão, trigo, francês', grams: 50, qty: '1 unidade (50 g)', kcal: 150, p: 4, c: 29.3, g: 1.6 }] }];
      try { localStorage.setItem('jabu.v1', JSON.stringify(S)); } catch (err) {}
      location.reload();
    };
  });
})();
