import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { buildPlanData, validatePlanData } from '../scripts/generate-plan.mjs';
import { verifyCorpusIntegrity } from '../scripts/fetch-vatican-ccc.mjs';
import {
  EDITORIAL_THEMES,
  computeContrastRatio,
  escapeHtml,
  isSafeGoogleAvatarUrl,
  isSafeVaticanUrl,
  isValidGoogleClientId,
  sha256PureJs,
} from '../js/security.js';
import {
  ANDROID_NATIVE_VOICE_URI,
  isAndroidNativeApp,
  requestAndroidGoogleSignIn,
  resetAndroidBridgeForTests,
  speakWithAndroidNativeTts,
  stopAndroidNativeTts,
  syncAndroidSystemBars,
  triggerAndroidHaptic,
} from '../js/android-bridge.js';
import { parseAndValidateGoogleClaims, verifyGoogleIdTokenCrypto } from '../js/auth.js';
import {
  DEFAULT_VOICE_URI,
  MONTH_BUCKETS,
  calculateStreaks,
  createDefaultState,
  createExportPayload,
  getMonthBucketForDay,
  getProfileStorageKey,
  getTodayPlanDay,
  loadState,
  mergeStates,
  parseBackupJson,
  resolveCurrentReadingDay,
  sanitizeState,
  saveState,
  shouldShowDailyGamificationWelcome,
} from '../js/storage.js';
import {
  getDayParagraphs,
  getSubstantiveDayParagraphs,
  normalizeCccPayload,
  searchFullTextCorpus,
} from '../js/ccc-service.js';
import {
  BUILTIN_NEURAL_AI_VOICES,
  DEFAULT_NEURAL_VOICE_URI,
  VOICE_STYLE_LABELS,
  buildSubstantiveCatechismSpeechQueue,
  humanizeCatechismTextForSpeech,
  mergeWithBuiltinNeuralAiVoices,
} from '../js/speech.js';
import {
  CATECHETICAL_LEVELS,
  CATECHISM_ACHIEVEMENTS,
  buildLast7DaysFlameStrip,
  computeGamificationProfile,
} from '../js/gamification.js';
import { SVG_ICONS, renderIcon } from '../js/icons.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

function toBase64Url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

test('1. Plano 365 dias: cobertura integral §§ 1–2865, 4 erratas do PDF e URLs oficiais exatas do Vaticano', () => {
  const planPath = path.join(ROOT_DIR, 'data', 'plan-365.json');
  assert.equal(fs.existsSync(planPath), true);
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const stats = validatePlanData(plan);
  assert.equal(stats.totalDays, 365);
  assert.equal(stats.totalParagraphs, 2865);
  assert.equal(stats.discrepancies, 4);

  const byDay = new Map(plan.auditReport.rangeDiscrepancies.map((item) => [item.day, item]));
  assert.equal(byDay.get(203)?.pdfRange, '1577 a 1589');
  assert.equal(byDay.get(203)?.canonicalRange, '1577 a 1580');
  assert.equal(byDay.get(221)?.pdfRange, '1739 a 1747');
  assert.equal(byDay.get(221)?.canonicalRange, '1739 a 1748');
  assert.equal(byDay.get(265)?.pdfRange, '2087 a 3094');
  assert.equal(byDay.get(265)?.canonicalRange, '2087 a 2094');
  assert.equal(byDay.get(352)?.pdfRange, '2773 a 3776');
  assert.equal(byDay.get(352)?.canonicalRange, '2773 a 2776');

  for (const d of plan.days) {
    assert.equal(isSafeVaticanUrl(d.vaticanUrl), true, `URL inválida no Dia ${d.day}: ${d.vaticanUrl}`);
  }
});

test('2. Texto Oficial do Vaticano (data/ccc-pt.json): 2.865/2.865 §§ + 2 Documentos + SHA-256 + busca integral', () => {
  const corpusRaw = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'data', 'ccc-pt.json'), 'utf8'));
  const integrity = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'data', 'ccc-pt.integrity.json'), 'utf8'),
  );
  const stats = verifyCorpusIntegrity(corpusRaw, integrity);
  assert.equal(stats.paragraphCount, 2865);
  assert.ok(stats.fideiDepositumParagraphs >= 20);
  assert.ok(stats.laetamurParagraphs >= 10);

  const corpus = normalizeCccPayload(corpusRaw);
  const plan = buildPlanData();
  for (const dayEntry of plan.days) {
    const items = getDayParagraphs(corpus, dayEntry);
    if (dayEntry.day <= 2) {
      assert.ok(items.length >= 10, `Dia ${dayEntry.day} sem parágrafos do documento oficial`);
    } else {
      assert.equal(items.length, dayEntry.paragraphCount);
    }
  }

  const hits = searchFullTextCorpus(corpus, plan.days, 'Eucaristia', 10);
  assert.ok(hits.length >= 5);
});

test('3. Brasão Oficial da Cidade do Vaticano (SVG, PNGs, favicon.ico) e Contraste WCAG AAA/AA', () => {
  for (const theme of Object.values(EDITORIAL_THEMES)) {
    const bodyContrast = computeContrastRatio(theme.ink, theme.background);
    const surfaceContrast = computeContrastRatio(theme.ink, theme.surfaceElevated);
    const mutedContrast = computeContrastRatio(theme.mutedInk, theme.background);
    const buttonContrast = computeContrastRatio(theme.accentText, theme.accent);
    const coverContrast = computeContrastRatio(theme.ink, theme.coverBg);

    assert.ok(bodyContrast >= 10, `${theme.id}: contraste ink/bg=${bodyContrast} (< 10)`);
    assert.ok(surfaceContrast >= 10, `${theme.id}: contraste ink/card=${surfaceContrast} (< 10)`);
    assert.ok(mutedContrast >= 4.5, `${theme.id}: contraste muted/bg=${mutedContrast} (< 4.5)`);
    assert.ok(buttonContrast >= 4.5, `${theme.id}: contraste botão=${buttonContrast} (< 4.5)`);
    assert.ok(coverContrast >= 7, `${theme.id}: contraste ink/coverBg=${coverContrast} (< 7)`);
  }

  for (const svgName of ['icon.svg', 'vatican-coat-of-arms.svg']) {
    const svg = fs.readFileSync(path.join(ROOT_DIR, 'assets', svgName), 'utf8');
    assert.ok(svg.includes('<svg'), `assets/${svgName} deve ser SVG válido`);
    assert.ok(svg.includes('#ed1d25'), `assets/${svgName} deve conter escudo vermelho Gules (#ed1d25)`);
    assert.ok(svg.includes('#ffd500'), `assets/${svgName} deve conter chave/coroa dourada (#ffd500)`);
    assert.equal(/<script\b/i.test(svg), false, `assets/${svgName} não pode conter script`);
  }

  for (const icoName of ['favicon.ico', 'vatican-favicon.ico']) {
    const ico = fs.readFileSync(path.join(ROOT_DIR, icoName));
    assert.equal(ico.readUInt16LE(0), 0);
    assert.equal(ico.readUInt16LE(2), 1);
    assert.equal(ico.readUInt16LE(4), 4, `${icoName} deve conter 4 resoluções (16, 32, 48 e 64)`);
  }

  for (const [pngName, expectedSize] of [
    ['vatican-favicon-16.png', 16],
    ['vatican-favicon-32.png', 32],
    ['vatican-favicon-48.png', 48],
    ['vatican-favicon-64.png', 64],
    ['vatican-icon-192.png', 192],
    ['vatican-icon-512.png', 512],
    ['favicon-32.png', 32],
    ['favicon-64.png', 64],
    ['icon-192.png', 192],
    ['icon-512.png', 512],
  ]) {
    const buf = fs.readFileSync(path.join(ROOT_DIR, 'assets', pngName));
    assert.deepEqual(buf.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    assert.equal(buf.readUInt32BE(16), expectedSize);
    assert.equal(buf.readUInt32BE(20), expectedSize);
  }

  for (const htmlFile of ['index.html', 'privacidade.html']) {
    const htmlText = fs.readFileSync(path.join(ROOT_DIR, htmlFile), 'utf8');
    assert.ok(
      htmlText.includes('./assets/vatican-coat-of-arms.svg?v=vatican-2026'),
      `${htmlFile} deve apontar favicon SVG para vatican-coat-of-arms.svg com cache-buster`,
    );
    assert.ok(
      htmlText.includes('./assets/vatican-favicon-32.png?v=vatican-2026'),
      `${htmlFile} deve apontar favicon PNG 32x32 para vatican-favicon-32.png`,
    );
    assert.ok(
      htmlText.includes('./vatican-favicon.ico?v=vatican-2026'),
      `${htmlFile} deve apontar shortcut icon para vatican-favicon.ico`,
    );
    assert.equal(
      /rel="[^"]*icon[^"]*"[^>]+href="\.\/(?:assets\/icon\.svg|favicon\.ico)"/.test(htmlText),
      false,
      `${htmlFile} não deve usar URLs antigas de favicon em cache`,
    );
  }
});

test('4. Segurança da Informação: CSP estrita, SHA-256 pure-JS, config congelada e limpeza visual de textos técnicos', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const cspMatch = indexHtml.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
  assert.ok(cspMatch);
  const csp = cspMatch[1];

  const scriptSrc = csp.match(/script-src\s+([^;]+)/i)?.[1] || '';
  const scriptTokens = scriptSrc.trim().split(/\s+/);
  assert.equal(scriptTokens.includes("'unsafe-inline'"), false, "script-src não pode permitir 'unsafe-inline'");
  assert.equal(scriptTokens.includes("'unsafe-eval'"), false, "script-src não pode permitir 'unsafe-eval'");
  assert.equal(
    scriptTokens.includes("'wasm-unsafe-eval'"),
    true,
    "script-src deve autorizar 'wasm-unsafe-eval' para ONNX/WASM neural",
  );
  assert.ok(csp.includes("object-src 'none'"));
  assert.ok(csp.includes("base-uri 'self'"));
  assert.ok(csp.includes('https://huggingface.co'));
  assert.ok(csp.includes('https://fonts.googleapis.com'));
  assert.ok(csp.includes('https://fonts.gstatic.com'));

  // Verifica limpeza visual solicitada pelo usuário (v2.3 e v2.4)
  assert.equal(indexHtml.includes('Edição Oficial · 365 Dias'), false, 'Texto "Edição Oficial · 365 Dias" deve ter sido removido da sidebar');
  assert.equal(indexHtml.includes('SHA-256'), false, 'Não deve exibir texto técnico SHA-256 na interface do usuário');
  assert.equal(indexHtml.includes('Calendário &amp; Voz Humanizada'), false, 'Card de Calendário & Voz não deve existir na aba Ajustes');
  assert.equal(indexHtml.includes('Segurança da Informação &amp; Backup Assinado'), false, 'Card de Segurança & Backup não deve existir na aba Ajustes');
  assert.equal(indexHtml.includes('Auditoria de Integridade'), false, 'Seção de Auditoria do PDF não deve existir na aba Ajustes');
  assert.equal(indexHtml.includes('Lectio Divina'), false, 'Rótulo "Lectio Divina" deve ter sido substituído por "Leitura Pausada"');
  assert.equal(indexHtml.includes('Leitura Pausada'), true, 'Rótulo "Leitura Pausada" deve constar no seletor de estilo de voz');

  const cssText = fs.readFileSync(path.join(ROOT_DIR, 'css', 'styles.css'), 'utf8');
  assert.ok(
    /\.sidebar-nav::-webkit-scrollbar\s*\{[^}]*display:\s*none/s.test(cssText),
    'Barra de rolagem nativa da sidebar esquerda deve estar oculta no WebKit/Chromium',
  );
  assert.ok(
    /\.sidebar-nav\s*\{[^}]*scrollbar-width:\s*none/s.test(cssText),
    'Barra de rolagem nativa da sidebar esquerda deve estar oculta no Firefox/padrão',
  );
  assert.ok(
    /\.modal-card\.gamification-modal-card\s*\{[^}]*overflow:\s*hidden/s.test(cssText),
    'Modal de ofensivas deve ter overflow: hidden para evitar barra de rolagem dupla',
  );

  for (const sample of ['', 'abc', '«Ámen» — Catecismo da Igreja Católica · São João Paulo II', 'x'.repeat(2500)]) {
    const expected = crypto.createHash('sha256').update(sample, 'utf8').digest('hex');
    assert.equal(sha256PureJs(sample), expected);
  }

  const cfgJs = fs.readFileSync(path.join(ROOT_DIR, 'config.js'), 'utf8');
  assert.ok(cfgJs.includes('Object.freeze('));

  // Verifica autoria oficial da Missão Católica Reavivamento em todo o app
  for (const authorFile of ['index.html', 'privacidade.html', 'config.js', 'manifest.json', 'package.json']) {
    const content = fs.readFileSync(path.join(ROOT_DIR, authorFile), 'utf8');
    assert.ok(
      content.includes('Missão Católica Reavivamento'),
      `${authorFile} deve declarar autoria da Missão Católica Reavivamento`,
    );
  }

  assert.equal(isSafeGoogleAvatarUrl('https://lh3.googleusercontent.com/a/abc=s96-c'), true);
  assert.equal(isSafeGoogleAvatarUrl('http://lh3.googleusercontent.com/a/abc'), false);
  assert.equal(isSafeGoogleAvatarUrl('https://evil.example.com/avatar.png'), false);
  assert.equal(isValidGoogleClientId('123456789012-abc123def456.apps.googleusercontent.com'), true);
  assert.equal(isValidGoogleClientId('evil.com'), false);
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
});

test('5. Login Google OIDC: verificação criptográfica real RS256 via Web Crypto API e rejeição de adulteração', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwkPub = { ...publicKey.export({ format: 'jwk' }), kid: 'test-google-key-1', alg: 'RS256', use: 'sig' };
  const clientId = '987654321098-testclient1234.apps.googleusercontent.com';
  const nowSec = Math.floor(Date.now() / 1000);

  function signJwt(headerObj, payloadObj) {
    const h = toBase64Url(JSON.stringify(headerObj));
    const p = toBase64Url(JSON.stringify(payloadObj));
    const signingInput = `${h}.${p}`;
    const sig = crypto.sign('RSA-SHA256', Buffer.from(signingInput, 'utf8'), privateKey);
    return `${signingInput}.${toBase64Url(sig)}`;
  }

  const validToken = signJwt(
    { alg: 'RS256', typ: 'JWT', kid: 'test-google-key-1' },
    {
      iss: 'https://accounts.google.com',
      aud: clientId,
      sub: '108293847561029384756',
      email: 'fiel@exemplo.org',
      email_verified: true,
      name: 'Maria Clara',
      given_name: 'Maria',
      picture: 'https://lh3.googleusercontent.com/a/photo=s96-c',
      iat: nowSec - 10,
      exp: nowSec + 3600,
    },
  );

  const okRes = await verifyGoogleIdTokenCrypto(validToken, clientId, {
    jwksOverride: [jwkPub],
    nowSec,
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.user.verifiedSignature, true);

  const parts = validToken.split('.');
  const tamperedPayload = toBase64Url(
    JSON.stringify({
      iss: 'https://accounts.google.com',
      aud: clientId,
      sub: '999999999999999999999',
      email: 'atacante@evil.org',
      email_verified: true,
      exp: nowSec + 3600,
    }),
  );
  const tamperedRes = await verifyGoogleIdTokenCrypto(`${parts[0]}.${tamperedPayload}.${parts[2]}`, clientId, {
    jwksOverride: [jwkPub],
    nowSec,
  });
  assert.equal(tamperedRes.ok, false);

  assert.equal(
    parseAndValidateGoogleClaims(validToken, '111111111111-outroclient.apps.googleusercontent.com', nowSec).ok,
    false,
  );
  assert.equal(parseAndValidateGoogleClaims(validToken, clientId, nowSec + 7200).ok, false);
});

test('6. Isolamento multiusuário no localStorage, streak, anti-prototype-pollution e backup SHA-256', async () => {
  const mem = createMemoryStorage();
  const userA = { sub: '111111111111', email: 'ana@exemplo.org', name: 'Ana' };
  const userB = { sub: '222222222222', email: 'pedro@exemplo.org', name: 'Pedro' };

  assert.notEqual(getProfileStorageKey(userA), getProfileStorageKey(userB));

  const stateA = sanitizeState({
    completedDays: { 1: '2026-12-25', 2: '2026-12-26' },
    notes: { 1: { text: 'Anotação privada da Ana', updatedAt: '2026-12-26T10:00:00.000Z' } },
    favorites: [1],
    preferences: { theme: 'amoled' },
  });
  saveState(stateA, userA, mem);

  const loadedB = loadState(userB, mem);
  assert.equal(Object.keys(loadedB.completedDays).length, 0);
  assert.equal(Object.keys(loadedB.notes).length, 0);

  assert.equal(getTodayPlanDay(null, new Date(2026, 0, 1)), 1);
  assert.equal(getTodayPlanDay('2026-03-01', new Date(2026, 2, 10)), 10);
  assert.equal(calculateStreaks(stateA.completedDays, new Date(2026, 11, 26)).currentStreak, 2);

  const exported = await createExportPayload(stateA, userA, new Date(2026, 11, 26));
  const parsedOk = await parseBackupJson(JSON.stringify(exported));
  assert.equal(parsedOk.digestVerified, true);

  const altered = { ...exported, data: { ...exported.data, favorites: [1, 365] } };
  await assert.rejects(() => parseBackupJson(JSON.stringify(altered)), /SHA-256/);
  await assert.rejects(
    () => parseBackupJson('{"data":{"completedDays":{"1":"2026-12-26"},"__proto__":{"admin":true}}}'),
    /chaves proibidas/,
  );
  await assert.rejects(() => parseBackupJson(`{"data":{"notes":{"1":"${'a'.repeat(2_200_000)}"}}}`), /2 MB/);

  const merged = mergeStates(loadedB, parsedOk.state);
  assert.deepEqual(merged.favorites, [1]);
});

test('7. Caminhos relativos (./) e Smoke Test HTTP real servindo todos os ativos estáticos', async () => {
  const relFiles = [
    'index.html',
    'privacidade.html',
    'manifest.json',
    'sw.js',
    'config.js',
    'js/app.js',
    'js/android-bridge.js',
    'js/icons.js',
    'js/ccc-service.js',
    'js/gamification.js',
  ];
  for (const rel of relFiles) {
    const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.equal(
      /["']\/(assets|css|js|data|manifest\.json|sw\.js|config\.js|favicon\.ico)/.test(content),
      false,
      `${rel} não deve conter caminhos absolutos na raiz "/"`,
    );
  }

  const swText = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
  assert.ok(swText.includes("key.startsWith('catecismo365-pwa-')"), 'sw.js não pode apagar catecismo365-ai-voices-v1');

  const MIME = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
  };

  const server = http.createServer((req, res) => {
    const cleanPath = (req.url || '/').split('?')[0];
    const target = path.resolve(ROOT_DIR, `.${cleanPath === '/' ? '/index.html' : cleanPath}`);
    if (!target.startsWith(ROOT_DIR) || !fs.existsSync(target)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(target);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const endpoints = [
      '/',
      '/index.html',
      '/privacidade.html',
      '/config.js',
      '/favicon.ico',
      '/vatican-favicon.ico',
      '/manifest.json',
      '/sw.js',
      '/css/styles.css',
      '/assets/vatican-coat-of-arms.svg',
      '/assets/vatican-favicon-16.png',
      '/assets/vatican-favicon-32.png',
      '/assets/vatican-favicon-48.png',
      '/assets/vatican-favicon-64.png',
      '/assets/vatican-icon-192.png',
      '/assets/vatican-icon-512.png',
      '/assets/icon.svg',
      '/assets/favicon-32.png',
      '/assets/icon-192.png',
      '/assets/icon-512.png',
      '/data/plan-365.json',
      '/data/plan-365.bundle.js',
      '/data/ccc-pt.integrity.json',
      '/data/ccc-pt.json',
      '/data/ccc-pt.bundle.js',
      '/js/app.bundle.js',
    ];
    for (const ep of endpoints) {
      const resp = await fetch(`http://127.0.0.1:${port}${ep}`);
      assert.equal(resp.status, 200, `Endpoint ${ep} retornou HTTP ${resp.status}`);
      const buf = await resp.arrayBuffer();
      assert.ok(buf.byteLength > 0, `Endpoint ${ep} retornou corpo vazio`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('8. Simulação completa de navegador em file:///.../index.html (Edge com fetch/localStorage/crypto.subtle bloqueados + Gamificação)', async () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.equal(
    /<script[^>]+type=["']module["']/i.test(indexHtml),
    false,
    'index.html NÃO deve usar <script type="module"> para funcionar em file://',
  );
  assert.ok(indexHtml.includes('./data/plan-365.bundle.js'));
  assert.ok(indexHtml.includes('./data/ccc-pt.bundle.js'));
  assert.ok(indexHtml.includes('./js/app.bundle.js'));
  assert.equal(indexHtml.includes('mobile-today-btn'), false, 'Não deve existir botão duplicado mobile-today-btn');
  assert.equal(indexHtml.includes('data-jump-today'), false, 'Não deve existir botão duplicado data-jump-today');
  assert.equal(
    (indexHtml.match(/Dia Atual/g) || []).length,
    1,
    'Deve existir estritamente um único botão "Dia Atual" no HTML',
  );

  const idMatches = Array.from(indexHtml.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]);
  const elementsById = new Map();

  function makeElement(id = '', tag = 'div', attrs = {}) {
    const listeners = new Map();
    const classSet = new Set();
    const attrMap = new Map(Object.entries(attrs));
    const dataset = {};
    const children = [];

    const el = {
      id,
      tagName: tag.toUpperCase(),
      hidden:
        id === 'daily-content' ||
        id === 'account-modal' ||
        id === 'gamification-modal' ||
        id === 'toast',
      disabled: false,
      value: id === 'overview-part-filter' || id === 'overview-status-filter' ? 'all' : '',
      textContent: '',
      innerHTML: '',
      href: '',
      title: '',
      className: '',
      dataset,
      children,
      style: {
        setProperty: () => {},
        width: '',
        background: '',
      },
      classList: {
        add: (...cls) => cls.forEach((c) => classSet.add(c)),
        remove: (...cls) => cls.forEach((c) => classSet.delete(c)),
        toggle: (c, force) => {
          const on = force === undefined ? !classSet.has(c) : Boolean(force);
          if (on) classSet.add(c);
          else classSet.delete(c);
        },
        contains: (c) => classSet.has(c),
      },
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      getAttribute: (k) => attrMap.get(k) ?? null,
      removeAttribute: (k) => attrMap.delete(k),
      hasAttribute: (k) => attrMap.has(k),
      appendChild: (child) => {
        children.push(child);
        return child;
      },
      querySelector: () => null,
      addEventListener: (ev, fn) => {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev).push(fn);
      },
      dispatch: (ev, eventObj = {}) => {
        const list = listeners.get(ev) || [];
        for (const fn of list) fn({ target: el, preventDefault: () => {}, ...eventObj });
      },
      closest: () => el,
      focus: () => {},
      click: () => el.dispatch('click'),
    };
    return el;
  }

  for (const id of idMatches) {
    elementsById.set(id, makeElement(id));
  }

  const navButtons = ['daily', 'overview', 'search', 'settings'].map((view) => {
    const b = makeElement('', 'button');
    b.dataset.view = view;
    return b;
  });
  const viewPanels = ['view-daily', 'view-overview', 'view-search', 'view-settings'].map((id) =>
    elementsById.get(id),
  );
  const metaThemeEl = makeElement('', 'meta');
  const docListeners = new Map();
  const winListeners = new Map();

  const documentMock = {
    readyState: 'complete',
    activeElement: null,
    documentElement: makeElement('html', 'html'),
    head: makeElement('head', 'head'),
    body: makeElement('body', 'body'),
    getElementById: (id) => elementsById.get(id) || null,
    querySelector: (sel) => (sel.includes('theme-color') ? metaThemeEl : null),
    querySelectorAll: (sel) => {
      if (sel === '[data-view]') return navButtons;
      if (sel === '.view-panel') return viewPanels;
      return [];
    },
    createElement: (tag) => makeElement('', tag),
    addEventListener: (ev, fn) => {
      if (!docListeners.has(ev)) docListeners.set(ev, []);
      docListeners.get(ev).push(fn);
    },
  };

  const timers = [];
  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Map,
    Set,
    Array,
    Object,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    Promise,
    Uint8Array,
    Uint32Array,
    DataView,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    setTimeout: (fn) => {
      timers.push(fn);
      return timers.length;
    },
    clearTimeout: () => {},
    document: documentMock,
    navigator: {},
    speechSynthesis: {
      getVoices: () => [
        {
          voiceURI: 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)',
          name: 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)',
          lang: 'pt-BR',
          localService: false,
        },
      ],
      cancel: () => {},
      speak: () => {},
      pause: () => {},
      resume: () => {},
      addEventListener: () => {},
    },
    SpeechSynthesisUtterance: function SpeechSynthesisUtterance(text) {
      this.text = text;
    },
    history: {
      replaceState: () => {
        throw new Error('SecurityError: replaceState blocked under file://');
      },
    },
    fetch: () => Promise.reject(new TypeError('Failed to fetch under file://')),
    crypto: {},
    addEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    scrollTo: () => {},
    confirm: () => true,
    location: { protocol: 'file:', hash: '', search: '' },
  };
  Object.defineProperty(sandbox, 'localStorage', {
    get() {
      throw new Error('SecurityError: localStorage denied under file://');
    },
  });
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  for (const scriptRel of [
    'config.js',
    'data/plan-365.bundle.js',
    'data/ccc-pt.bundle.js',
    'js/app.bundle.js',
  ]) {
    const code = fs.readFileSync(path.join(ROOT_DIR, scriptRel), 'utf8');
    vm.runInContext(code, ctx, { filename: scriptRel });
  }

  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(elementsById.get('daily-loading').hidden, true);
  assert.equal(elementsById.get('daily-content').hidden, false);
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 1 de 365');
  assert.equal(elementsById.get('daily-voice-select').value, 'ia-vits:pt_BR-faber-medium');
  assert.equal(elementsById.get('speech-tier-badge').textContent, 'IA Neural HD (Offline após 1º uso)');
  assert.equal(elementsById.get('corpus-status-pill').textContent, 'Texto Oficial da Santa Sé');

  // No 1º acesso do dia, a janela "Ofensiva Diária, Níveis & Conquistas" deve abrir automaticamente
  assert.equal(
    elementsById.get('gamification-modal').hidden,
    false,
    '1º acesso do dia deve abrir automaticamente o modal de Ofensiva Diária, Níveis & Conquistas',
  );
  assert.ok(
    elementsById.get('gamification-modal-content').innerHTML.includes('Ofensiva Diária, Níveis'),
  );
  // Fecha o modal inicial via handler de voltar antes de prosseguir com a leitura
  assert.equal(sandbox.window.__catecismoHandleBack(), true);
  assert.equal(elementsById.get('gamification-modal').hidden, true);

  // Conclui o Dia 1 e confirma abertura do modal de celebração de ofensiva + medalha Primeira Chama
  elementsById.get('btn-complete-day').click();
  assert.equal(elementsById.get('gamification-modal').hidden, false, 'Concluir dia deve abrir modal de celebração');
  assert.ok(elementsById.get('gamification-modal-content').innerHTML.includes('Primeira Chama'));
  assert.equal(elementsById.get('sidebar-streak-count').textContent, '1 dia de ofensiva');

  // Avança para Dia 3 e verifica deduplicação de "Prólogo" (sem "Prólogo › Prólogo")
  elementsById.get('day-selector-input').value = '3';
  elementsById.get('day-selector-input').dispatch('change');
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 3 de 365');
  assert.equal(
    (elementsById.get('day-hierarchy-trail').innerHTML.match(/Prólogo/g) || []).length,
    1,
    'Trilha hierárquica não deve repetir "Prólogo › Prólogo"',
  );
  assert.ok(elementsById.get('reading-body').innerHTML.includes('para-num-btn'));

  // Verifica aviso sem botão duplicado de "Dia Atual"
  assert.equal(elementsById.get('day-not-today-banner').hidden, false);
  assert.equal(elementsById.get('day-not-today-banner').innerHTML.includes('<button'), false);
  assert.equal(elementsById.get('day-not-today-banner').innerHTML.includes('data-jump-today'), false);

  // Testa "Próximo pendente" a partir de um dia pendente (Dia 3 -> Dia 4 -> Dia 5) e wrap-around (Dia 365 -> Dia 2, pulando Dia 1 concluído)
  assert.equal(elementsById.get('btn-next-pending').disabled, false);
  elementsById.get('btn-next-pending').click();
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 4 de 365');
  elementsById.get('btn-next-pending').click();
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 5 de 365');

  elementsById.get('day-selector-input').value = '365';
  elementsById.get('day-selector-input').dispatch('change');
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 365 de 365');
  elementsById.get('btn-next-pending').click();
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 2 de 365');

  // Testa retorno pelo único botão "Dia Atual (Dia 1)" a partir de um dia distante (Dia 10 -> Dia 1)
  elementsById.get('day-selector-input').value = '10';
  elementsById.get('day-selector-input').dispatch('change');
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 10 de 365');
  assert.equal(elementsById.get('day-not-today-banner').hidden, false);
  elementsById.get('btn-today-shortcut').click();
  assert.equal(elementsById.get('day-heading').textContent, 'Dia 1 de 365');
  assert.equal(elementsById.get('day-not-today-banner').hidden, true);

  // Abre Plano de Leitura e confirma 12 meses + faixa de conquistas
  navButtons[1].click();
  const monthSections =
    elementsById.get('overview-days-container').innerHTML.match(/data-month-section="/g) || [];
  assert.equal(monthSections.length, 12);
  assert.ok(elementsById.get('overview-achievements-strip').innerHTML.includes('Conquistas'));

  // Abre aba Ajustes limpa sem erros
  navButtons[3].click();
  assert.equal(elementsById.get('view-settings').hidden, false);

  // Testa Busca e Modal Google em file://
  navButtons[2].click();
  elementsById.get('search-input').value = 'Eucaristia';
  elementsById.get('search-input').dispatch('input');
  assert.ok(elementsById.get('search-results').innerHTML.includes('CIC §'));

  elementsById.get('btn-hero-google').click();
  assert.equal(elementsById.get('account-modal').hidden, false);
  assert.ok(elementsById.get('account-modal-body').innerHTML.includes('file://'));
});

test('9. Voz Humanizada IA Neural (Faber HD) e leitura estritamente substantiva do Catecismo (sem notas finais)', () => {
  const faber = BUILTIN_NEURAL_AI_VOICES.find((v) => v.voiceURI === 'ia-vits:pt_BR-faber-medium');
  assert.ok(faber);
  assert.equal(faber.name, '✦ IA Neural: Faber HD (Português Brasil)');
  assert.equal(faber.tierLabel, 'IA Neural HD (Offline após 1º uso)');
  assert.equal(DEFAULT_NEURAL_VOICE_URI, 'ia-vits:pt_BR-faber-medium');
  assert.equal(DEFAULT_VOICE_URI, 'ia-vits:pt_BR-faber-medium');
  assert.equal(VOICE_STYLE_LABELS.contemplative, 'Leitura Pausada');
  assert.equal(Object.values(VOICE_STYLE_LABELS).includes('Lectio Divina'), false);

  const merged = mergeWithBuiltinNeuralAiVoices([
    { voiceURI: 'sys-pt', name: 'Microsoft Maria Desktop', lang: 'pt-BR', tier: 'local', tierLabel: 'Voz Local', score: 28 },
  ]);
  assert.equal(merged[0].voiceURI, 'ia-vits:pt_BR-faber-medium');

  const sampleRaw =
    'A Igreja venera as Escrituras (119) e proclama Deus (a sua verdade, a sua bondade, a sua beleza) «como farol» (Sl 119, 105)(120) e em acto de fé (Cf. Mt 5, 45; LG 11) [...]. Ámen (659).';
  const spoken = humanizeCatechismTextForSpeech(sampleRaw);
  assert.equal(/\(\d+\)|\[\d+\]/.test(spoken), false);
  assert.equal(/119|120|659|Sl |Cf\.|Mt 5|LG 11/.test(spoken), false);
  assert.ok(spoken.includes('a sua verdade, a sua bondade, a sua beleza'));
  assert.ok(spoken.includes('ato de fé'));
  assert.ok(spoken.includes('Amém'));

  const plan = buildPlanData();
  const corpus = normalizeCccPayload(
    JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'data', 'ccc-pt.json'), 'utf8')),
  );

  const day1Entry = plan.days[0];
  const day1Sub = getSubstantiveDayParagraphs(corpus, day1Entry);
  const day1Queue = buildSubstantiveCatechismSpeechQueue(day1Entry, day1Sub, { style: 'natural' });
  const day1FullSpoken = day1Queue.map((s) => s.spokenText).join(' ');
  assert.ok(day1Queue.length > 10);
  assert.equal(/Enchiridion Vaticanum|AAS 54|AAS 58|AAS 78/i.test(day1FullSpoken), false);
  assert.equal(/Oração conclusiva|Reflexão guiada|Invocação ao Espírito Santo/i.test(day1FullSpoken), false);

  const day3Entry = plan.days[2];
  const day3Sub = getSubstantiveDayParagraphs(corpus, day3Entry);
  const day3Queue = buildSubstantiveCatechismSpeechQueue(day3Entry, day3Sub, { style: 'contemplative' });
  const day3FullSpoken = day3Queue.map((s) => s.spokenText).join(' ');
  assert.ok(day3FullSpoken.includes('Deus, infinitamente perfeito e bem-aventurado'));
  assert.equal(/Oração antes do estudo|Reflexão guiada|Oração conclusiva/i.test(day3FullSpoken), false);
  assert.equal(/\(\d+\)/.test(day3FullSpoken), false);
});

test('10. Aba "Plano de Leitura" e separação exata dos 365 dias em 12 Meses', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('<span>Plano de Leitura</span>'));
  assert.ok(indexHtml.includes('<h1 class="page-title">Plano de Leitura</h1>'));
  assert.ok(indexHtml.includes('<span>Ajustes</span>'));
  assert.equal(indexHtml.includes('Visão Anual'), false);

  assert.equal(MONTH_BUCKETS.length, 12);
  let expectedStart = 1;
  let totalDays = 0;
  for (let i = 0; i < 12; i += 1) {
    const m = MONTH_BUCKETS[i];
    assert.equal(m.index, i);
    assert.equal(m.monthNumber, i + 1);
    assert.equal(m.startDay, expectedStart);
    assert.equal(m.endDay - m.startDay + 1, m.daysCount);
    expectedStart = m.endDay + 1;
    totalDays += m.daysCount;
  }
  assert.equal(totalDays, 365);
  assert.equal(MONTH_BUCKETS[11].endDay, 365);
  assert.equal(getMonthBucketForDay(1).monthNumber, 1);
  assert.equal(getMonthBucketForDay(32).monthNumber, 2);
  assert.equal(getMonthBucketForDay(365).monthNumber, 12);
});

test('11. Regra do Dia Inicial: Dia 1 para visitante e dia atual de leitura para usuário logado', () => {
  const dec28 = new Date(2026, 11, 28);
  const dec29 = new Date(2026, 11, 29);
  const loggedUser = { sub: '108293847561029384756', email: 'fiel@exemplo.org', name: 'Maria' };

  const fresh = createDefaultState(dec28);
  assert.equal(fresh.lastAccessedDay, 1);
  assert.equal(resolveCurrentReadingDay(fresh, null, dec28), 1);

  const staleGuest = sanitizeState({ lastAccessedDay: 360, completedDays: { 1: '2026-12-27' } }, dec28);
  assert.equal(resolveCurrentReadingDay(staleGuest, null, dec28), 1);

  const freshLogged = sanitizeState({ lastAccessedDay: 360, completedDays: {} }, dec28);
  assert.equal(resolveCurrentReadingDay(freshLogged, loggedUser, dec28), 1);

  const progressYesterday = sanitizeState(
    {
      lastAccessedDay: 5,
      completedDays: {
        1: '2026-12-23',
        2: '2026-12-24',
        3: '2026-12-25',
        4: '2026-12-26',
        5: '2026-12-27',
      },
    },
    dec28,
  );
  assert.equal(resolveCurrentReadingDay(progressYesterday, loggedUser, dec28), 6);

  const progressToday = sanitizeState(
    {
      lastAccessedDay: 6,
      completedDays: {
        ...progressYesterday.completedDays,
        6: '2026-12-28',
      },
    },
    dec28,
  );
  assert.equal(resolveCurrentReadingDay(progressToday, loggedUser, dec28), 6);
  assert.equal(resolveCurrentReadingDay(progressToday, loggedUser, dec29), 7);
});

test('12. Gamificação Catequética: Ofensiva com tolerância, 8 Níveis & XP, Faixa 7 Dias, 12 Medalhas e Ícones SVG', () => {
  assert.equal(CATECHETICAL_LEVELS.length, 8);
  assert.equal(CATECHISM_ACHIEVEMENTS.length, 12);
  for (const lvl of CATECHETICAL_LEVELS) {
    assert.ok(SVG_ICONS[lvl.iconKey], `Ícone SVG ausente para nível ${lvl.level}: ${lvl.iconKey}`);
    assert.ok(renderIcon(lvl.iconKey).includes('<svg'));
  }
  for (const ach of CATECHISM_ACHIEVEMENTS) {
    assert.ok(SVG_ICONS[ach.iconKey], `Ícone SVG ausente para medalha ${ach.id}: ${ach.iconKey}`);
    assert.ok(renderIcon(ach.iconKey).includes('<svg'));
  }

  const dec28 = new Date(2026, 11, 28);
  // Lacuna de 1 dia (25 e 27): rigoroso (grace=0) = 1d; equilibrado (grace=1) = 2d!
  const gappedCompleted = { 1: '2026-12-25', 2: '2026-12-27' };
  assert.equal(calculateStreaks(gappedCompleted, dec28, 0).currentStreak, 1);
  assert.equal(calculateStreaks(gappedCompleted, dec28, 1).currentStreak, 2);

  const strip = buildLast7DaysFlameStrip(gappedCompleted, dec28);
  assert.equal(strip.length, 7);
  assert.equal(strip[6].isToday, true);
  assert.equal(strip[5].done, true); // 27/dez
  assert.equal(strip[3].done, true); // 25/dez

  const plan = buildPlanData();
  const activeState = sanitizeState({
    completedDays: {
      1: '2026-12-26',
      2: '2026-12-27',
      3: '2026-12-28',
    },
    notes: {
      1: { text: 'Nota 1', updatedAt: '2026-12-26T10:00:00Z' },
      2: { text: 'Nota 2', updatedAt: '2026-12-27T10:00:00Z' },
      3: { text: 'Nota 3', updatedAt: '2026-12-28T10:00:00Z' },
      4: { text: 'Nota 4', updatedAt: '2026-12-28T10:00:00Z' },
      5: { text: 'Nota 5', updatedAt: '2026-12-28T10:00:00Z' },
    },
  });
  const streaks = calculateStreaks(activeState.completedDays, dec28, 1);
  const profile = computeGamificationProfile({
    state: activeState,
    planParts: plan.parts,
    completedParagraphs: 10,
    streaks,
    now: dec28,
  });

  assert.equal(profile.currentStreak, 3);
  assert.equal(profile.currentLevel.level, 2); // Neófito na Fé (3+ dias)
  assert.ok(profile.totalXp > 150);
  const unlockedIds = new Set(profile.unlockedAchievements.map((a) => a.id));
  assert.equal(unlockedIds.has('first-flame'), true);
  assert.equal(unlockedIds.has('streak-3'), true);
  assert.equal(unlockedIds.has('pontifical-docs'), true);
  assert.equal(unlockedIds.has('scribe'), true);
  assert.equal(unlockedIds.has('crown-365'), false);

  // Valida exibição automática do modal de Ofensiva apenas no 1º acesso de cada dia
  const dailyMem = createMemoryStorage();
  const dec31 = new Date(2026, 11, 31);
  const jan01 = new Date(2027, 0, 1);
  const firstVisitState = loadState(null, dailyMem);
  assert.equal(shouldShowDailyGamificationWelcome(firstVisitState, dec31), true);

  firstVisitState.lastDailyWelcomeDate = '2026-12-31';
  saveState(firstVisitState, null, dailyMem);
  const secondVisitSameDay = loadState(null, dailyMem);
  assert.equal(shouldShowDailyGamificationWelcome(secondVisitSameDay, dec31), false);
  assert.equal(shouldShowDailyGamificationWelcome(secondVisitSameDay, jan01), true);
});

test('13. Ponte Segura Android Nativo (WebMessageListener): Login Credential Manager, TTS Offline, Tema e Haptic', async () => {
  assert.equal(isAndroidNativeApp(), false);
  const posted = [];
  let messageListener = null;

  globalThis.window = {
    CatecismoAndroidBridge: {
      postMessage: (raw) => {
        const parsed = JSON.parse(raw);
        posted.push(parsed);
        if (parsed.type === 'GOOGLE_SIGN_IN' && messageListener) {
          setImmediate(() => {
            messageListener({
              data: JSON.stringify({
                type: 'GOOGLE_SIGN_IN_RESULT',
                ok: true,
                idToken: 'header.payload.signature',
              }),
            });
          });
        }
        if (parsed.type === 'TTS_SPEAK' && messageListener) {
          setImmediate(() => {
            messageListener({
              data: JSON.stringify({
                type: 'TTS_EVENT',
                event: 'end',
                utteranceId: parsed.utteranceId,
              }),
            });
          });
        }
      },
      addEventListener: (ev, fn) => {
        if (ev === 'message') messageListener = fn;
      },
    },
  };

  try {
    resetAndroidBridgeForTests();
    assert.equal(isAndroidNativeApp(), true);

    const signInRes = await requestAndroidGoogleSignIn(
      '1027811097352-p73f9tio9bb8f9mo2nl0u1d51k81m05h.apps.googleusercontent.com',
    );
    assert.equal(signInRes.ok, true);
    assert.equal(signInRes.idToken, 'header.payload.signature');

    let ttsEnded = false;
    const started = speakWithAndroidNativeTts('Catecismo da Igreja Católica', { rate: 1.0 }, {
      onEnd: () => {
        ttsEnded = true;
      },
    });
    assert.equal(started, true);
    await new Promise((r) => setImmediate(r));
    assert.equal(ttsEnded, true);

    assert.equal(stopAndroidNativeTts(), true);
    assert.equal(syncAndroidSystemBars('amoled'), true);
    assert.equal(triggerAndroidHaptic(), true);
    assert.ok(posted.some((m) => m.type === 'SET_THEME' && m.theme === 'amoled'));
    assert.ok(posted.some((m) => m.type === 'HAPTIC_TICK'));

    const mergedVoices = mergeWithBuiltinNeuralAiVoices([]);
    assert.ok(mergedVoices.some((v) => v.voiceURI === ANDROID_NATIVE_VOICE_URI));
  } finally {
    resetAndroidBridgeForTests();
    delete globalThis.window;
  }
});
