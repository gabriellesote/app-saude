// /home/user/app-saude/assets/www/config.js
// Configurações do app. O endereço abaixo é onde o app procura versões novas.
window.APP_CONFIG = {
  githubOwner: 'gabriellesote',
  githubRepo: 'app-saude',
  updateUrl: 'https://raw.githubusercontent.com/gabriellesote/app-saude/main/atualizacao/version.json',
  // só baixa APKs destes endereços (segurança)
  allowedApkPrefixes: [
    'https://github.com/gabriellesote/app-saude/',
    'https://raw.githubusercontent.com/gabriellesote/app-saude/'
  ]
};
