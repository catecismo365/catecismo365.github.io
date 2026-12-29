/**
 * Configuração do Portal Web — Catecismo 365 (Edição GitHub Pages · Blindada)
 *
 * COMO ATIVAR O LOGIN COM CONTA GOOGLE NO GITHUB PAGES:
 *  1. Acesse https://console.cloud.google.com/apis/credentials e crie/selecione seu projeto.
 *  2. Configure a "Tela de permissão OAuth" como Externo e publique o aplicativo.
 *  3. Crie um "ID do cliente OAuth 2.0" do tipo "Aplicativo da Web".
 *  4. Em "Origens JavaScript autorizadas", adicione APENAS a origem base do seu GitHub Pages
 *     (sem barra "/" no final e sem o nome do repositório):
 *       https://SEU-USUARIO.github.io
 *     (Para testes locais, você pode adicionar também http://127.0.0.1:4365 e http://localhost:4365)
 *  5. Cole o ID gerado (termina em .apps.googleusercontent.com) em googleClientId abaixo.
 *
 * SEGURANÇA: este objeto é congelado com Object.freeze() no boot para impedir adulteração em runtime.
 */
(function initCatecismoConfig() {
  'use strict';

  const config = {
    organizationName: 'Missão Católica Reavivamento',
    author: 'Missão Católica Reavivamento',
    siteTitle: 'Catecismo 365 — Catecismo da Igreja Católica em 1 Ano · Missão Católica Reavivamento',
    // Cole aqui o Client ID OAuth 2.0 Web (ex.: '1234567890-abcdef.apps.googleusercontent.com')
    googleClientId: '1027811097352-p73f9tio9bb8f9mo2nl0u1d51k81m05h.apps.googleusercontent.com',
    // Ativa o prompt discreto Google One Tap quando googleClientId estiver preenchido
    enableGoogleOneTap: true,
    // Mantenha vazio ('') no GitHub Pages (hospedagem estática) para evitar requisições 404.
    // Se hospedar em servidor próprio com endpoint HTTPS de sync autenticado, informe './api/sync.php' ou URL HTTPS.
    cloudSyncEndpoint: '',
  };

  Object.freeze(config);
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'CATECISMO365_CONFIG', {
      value: config,
      writable: false,
      configurable: false,
      enumerable: true,
    });
  }
})();
