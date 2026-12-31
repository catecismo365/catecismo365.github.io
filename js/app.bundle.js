/* Catecismo 365 — Bundle clássico zero-CORS (compatível com file://, http:// e GitHub Pages) */
/* Gerado automaticamente por scripts/build-bundle.mjs a partir de js/*.js */
(function initCatecismo365App() {
  'use strict';
  const __modules = Object.create(null);

  // --- Módulo: js/security.js ---
  (function module_security() {
    /**
     * Núcleo de Segurança da Informação & Acessibilidade WCAG — Catecismo 365
     *
     * Responsabilidades:
     *  - Escapamento anti-XSS e higienização de caracteres de controle
     *  - Detecção recursiva anti-prototype-pollution (__proto__, constructor, prototype)
     *  - Hash criptográfico SHA-256 (Web Crypto API + fallback FIPS 180-4 puro em JS, compatível com file://)
     *  - Acesso defensivo a localStorage (fallback em memória quando bloqueado por políticas estritas em file://)
     *  - Allowlists estritas para avatares HTTPS do Google, URLs oficiais do Vaticano e Google OAuth Client ID
     *  - Paletas sacro-editoriais oficiais (Ouro & Âmbar do Catecismo, Sépia, AMOLED) e auditoria de contraste WCAG
     */

    const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

    const EDITORIAL_THEMES = Object.freeze({
      catechism: Object.freeze({
        id: 'catechism',
        label: 'Capa Oficial (Ouro)',
        subtitle: 'Amarelo-ouro da capa clássica do Catecismo sobre marfim luminoso e rubrica romana',
        isDark: false,
        background: '#FAF5E8',
        surface: '#F2E4BE',
        surfaceElevated: '#FFFDF9',
        ink: '#1A1209',
        mutedInk: '#543D22',
        accent: '#7F1D1D',
        accentHover: '#631515',
        accentText: '#FFFDF9',
        gold: '#C89216',
        coverBg: '#E6B53B',
        border: '#DFC98B',
        themeColor: '#D9A326',
      }),
      sepia: Object.freeze({
        id: 'sepia',
        label: 'Velino Monástico',
        subtitle: 'Pergaminho sépia quente para leitura contemplativa prolongada',
        isDark: false,
        background: '#F2E6CF',
        surface: '#E5D3B3',
        surfaceElevated: '#FBF4E7',
        ink: '#22170B',
        mutedInk: '#553F28',
        accent: '#6E2219',
        accentHover: '#541912',
        accentText: '#FFFBF4',
        gold: '#A87620',
        coverBg: '#D8BE92',
        border: '#CEB68E',
        themeColor: '#6E2219',
      }),
      amoled: Object.freeze({
        id: 'amoled',
        label: 'Vigília Noturna',
        subtitle: 'Preto profundo OLED com marfim suave e ouro pontifício',
        isDark: true,
        background: '#090806',
        surface: '#14110C',
        surfaceElevated: '#1C1710',
        ink: '#F3EBDC',
        mutedInk: '#C5B79E',
        accent: '#EAB842',
        accentHover: '#F5CA63',
        accentText: '#191206',
        gold: '#D99B26',
        coverBg: '#17130C',
        border: '#33291A',
        themeColor: '#090806',
      }),
    });

    const memoryFallbackMap = new Map();
    const MEMORY_STORAGE_FALLBACK = {
      getItem: (key) => (memoryFallbackMap.has(String(key)) ? memoryFallbackMap.get(String(key)) : null),
      setItem: (key, val) => {
        memoryFallbackMap.set(String(key), String(val));
      },
      removeItem: (key) => {
        memoryFallbackMap.delete(String(key));
      },
    };

    function getSafeLocalStorage() {
      try {
        const candidate = globalThis.localStorage;
        if (!candidate || typeof candidate.getItem !== 'function' || typeof candidate.setItem !== 'function') {
          return MEMORY_STORAGE_FALLBACK;
        }
        const probeKey = '__catecismo365_storage_probe__';
        candidate.setItem(probeKey, '1');
        candidate.removeItem(probeKey);
        return candidate;
      } catch {
        return MEMORY_STORAGE_FALLBACK;
      }
    }

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function stripControlChars(value, maxLength = 4000) {
      return String(value ?? '')
        .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
        .slice(0, maxLength);
    }

    function hasForbiddenKeys(obj, depth = 0) {
      if (!obj || typeof obj !== 'object' || depth > 10) return false;
      if (Array.isArray(obj)) {
        return obj.some((item) => hasForbiddenKeys(item, depth + 1));
      }
      for (const key of Object.keys(obj)) {
        if (FORBIDDEN_OBJECT_KEYS.has(key)) return true;
        if (hasForbiddenKeys(obj[key], depth + 1)) return true;
      }
      return false;
    }

    function isValidGoogleClientId(clientId) {
      if (typeof clientId !== 'string') return false;
      const trimmed = clientId.trim();
      return /^[0-9]{6,20}-[a-z0-9_-]{8,128}\.apps\.googleusercontent\.com$/i.test(trimmed);
    }

    function isSafeGoogleAvatarUrl(rawUrl) {
      if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > 512) return false;
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:') return false;
        const host = parsed.hostname.toLowerCase();
        return host.endsWith('.googleusercontent.com') || host.endsWith('.ggpht.com');
      } catch {
        return false;
      }
    }

    function isSafeVaticanUrl(rawUrl) {
      if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > 512) return false;
      try {
        const parsed = new URL(rawUrl);
        return parsed.protocol === 'https:' && parsed.hostname.toLowerCase() === 'www.vatican.va';
      } catch {
        return false;
      }
    }

    function isSafeCloudSyncUrl(rawUrl) {
      if (typeof rawUrl !== 'string') return false;
      const trimmed = rawUrl.trim();
      if (!trimmed) return false;
      if (/^\.\/[a-zA-Z0-9/_.-]+$/.test(trimmed)) return true;
      try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'https:';
      } catch {
        return false;
      }
    }

    // Implementação pura FIPS 180-4 SHA-256 (fallback zero-dependências para file:// e contextos HTTP não seguros)
    const SHA256_K = new Uint32Array([
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ]);

    function sha256PureJs(inputBytes) {
      const bytes = inputBytes instanceof Uint8Array ? inputBytes : new TextEncoder().encode(String(inputBytes ?? ''));
      const bitLenHi = Math.floor((bytes.length * 8) / 0x100000000);
      const bitLenLo = (bytes.length * 8) >>> 0;
      const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
      const buf = new Uint8Array(paddedLen);
      buf.set(bytes);
      buf[bytes.length] = 0x80;
      const view = new DataView(buf.buffer);
      view.setUint32(paddedLen - 8, bitLenHi, false);
      view.setUint32(paddedLen - 4, bitLenLo, false);

      let h0 = 0x6a09e667;
      let h1 = 0xbb67ae85;
      let h2 = 0x3c6ef372;
      let h3 = 0xa54ff53a;
      let h4 = 0x510e527f;
      let h5 = 0x9b05688c;
      let h6 = 0x1f83d9ab;
      let h7 = 0x5be0cd19;

      const w = new Uint32Array(64);
      for (let offset = 0; offset < paddedLen; offset += 64) {
        for (let i = 0; i < 16; i += 1) {
          w[i] = view.getUint32(offset + i * 4, false);
        }
        for (let i = 16; i < 64; i += 1) {
          const s0 =
            ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
            ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
            (w[i - 15] >>> 3);
          const s1 =
            ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
            ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
            (w[i - 2] >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }

        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        let f = h5;
        let g = h6;
        let h = h7;

        for (let i = 0; i < 64; i += 1) {
          const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
          const ch = (e & f) ^ (~e & g);
          const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
          const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
          const maj = (a & b) ^ (a & c) ^ (b & c);
          const temp2 = (S0 + maj) >>> 0;

          h = g;
          g = f;
          f = e;
          e = (d + temp1) >>> 0;
          d = c;
          c = b;
          b = a;
          a = (temp1 + temp2) >>> 0;
        }

        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
      }

      return [h0, h1, h2, h3, h4, h5, h6, h7]
        .map((n) => n.toString(16).padStart(8, '0'))
        .join('');
    }

    async function sha256Hex(text) {
      const bytes = new TextEncoder().encode(String(text ?? ''));
      try {
        if (globalThis.crypto && globalThis.crypto.subtle && typeof globalThis.crypto.subtle.digest === 'function') {
          const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
          return Array.from(new Uint8Array(digest))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
        }
      } catch {
        // Fallback automático para implementação pura em JS
      }
      return sha256PureJs(bytes);
    }

    function parseHexChannel(hex, offset) {
      const raw = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return raw <= 0.03928 ? raw / 12.92 : Math.pow((raw + 0.055) / 1.055, 2.4);
    }

    function computeRelativeLuminance(hexColor) {
      const clean = String(hexColor || '').trim().replace(/^#/, '');
      if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
        throw new Error(`Cor hexadecimal inválida: ${hexColor}`);
      }
      const r = parseHexChannel(clean, 0);
      const g = parseHexChannel(clean, 2);
      const b = parseHexChannel(clean, 4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    function computeContrastRatio(fgHex, bgHex) {
      const l1 = computeRelativeLuminance(fgHex);
      const l2 = computeRelativeLuminance(bgHex);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
    }

    __modules['security'] = { getSafeLocalStorage, escapeHtml, stripControlChars, hasForbiddenKeys, isValidGoogleClientId, isSafeGoogleAvatarUrl, isSafeVaticanUrl, isSafeCloudSyncUrl, sha256PureJs, sha256Hex, computeRelativeLuminance, computeContrastRatio, FORBIDDEN_OBJECT_KEYS, EDITORIAL_THEMES };
  })();

  // --- Módulo: js/android-bridge.js ---
  (function module_android_bridge() {
    /**
     * Ponte Segura Web <-> Android Nativo (WebViewCompat.addWebMessageListener)
     *
     * Opera EXCLUSIVAMENTE quando o aplicativo roda dentro do APK/AAB oficial
     * servido por WebViewAssetLoader na origem isolada `https://appassets.androidplatform.net`.
     * Na web (GitHub Pages) e em `file://`, todas as funções atuam como no-op seguro.
     */

    const ANDROID_BRIDGE_GLOBAL = 'CatecismoAndroidBridge';
    const ANDROID_NATIVE_VOICE_URI = 'android-native:pt-BR';

    let bridgeListenerAttached = false;
    let pendingSignInResolver = null;
    let pendingSignInTimer = null;
    let activeTtsCallbacks = null;
    let activeTtsUtteranceId = '';
    let utteranceCounter = 0;

    function getNativeBridge() {
      try {
        if (typeof window === 'undefined') return null;
        const bridge = window[ANDROID_BRIDGE_GLOBAL];
        if (bridge && typeof bridge.postMessage === 'function') {
          return bridge;
        }
      } catch {
        // Ignora em ambientes restritos
      }
      return null;
    }

    function isAndroidNativeApp() {
      return Boolean(getNativeBridge());
    }

    function handleBridgeMessage(event) {
      let msg;
      try {
        const raw = typeof event?.data === 'string' ? event.data : String(event?.data || '');
        if (!raw || raw.length > 65536) return;
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'GOOGLE_SIGN_IN_RESULT') {
        if (pendingSignInTimer !== null) {
          clearTimeout(pendingSignInTimer);
          pendingSignInTimer = null;
        }
        const resolve = pendingSignInResolver;
        pendingSignInResolver = null;
        if (typeof resolve === 'function') {
          resolve({
            ok: Boolean(msg.ok),
            idToken: typeof msg.idToken === 'string' ? msg.idToken : '',
            canceled: Boolean(msg.canceled),
            reason: typeof msg.reason === 'string' ? msg.reason : '',
          });
        }
        return;
      }

      if (msg.type === 'TTS_EVENT') {
        if (!activeTtsCallbacks || msg.utteranceId !== activeTtsUtteranceId) return;
        const cbs = activeTtsCallbacks;
        if (msg.event === 'start') {
          if (typeof cbs.onStart === 'function') cbs.onStart();
        } else if (msg.event === 'end') {
          activeTtsCallbacks = null;
          activeTtsUtteranceId = '';
          if (typeof cbs.onEnd === 'function') cbs.onEnd();
        } else if (msg.event === 'error') {
          activeTtsCallbacks = null;
          activeTtsUtteranceId = '';
          if (typeof cbs.onError === 'function') {
            cbs.onError(typeof msg.reason === 'string' ? msg.reason : 'Erro na voz nativa Android.');
          }
        }
      }
    }

    function ensureBridgeListener() {
      const bridge = getNativeBridge();
      if (!bridge || bridgeListenerAttached) return Boolean(bridge);
      try {
        if (typeof bridge.addEventListener === 'function') {
          bridge.addEventListener('message', handleBridgeMessage);
        } else {
          bridge.onmessage = handleBridgeMessage;
        }
        bridgeListenerAttached = true;
        return true;
      } catch {
        return false;
      }
    }

    function postAndroidCommand(payload) {
      const bridge = getNativeBridge();
      if (!bridge) return false;
      ensureBridgeListener();
      try {
        bridge.postMessage(JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    }

    function requestAndroidGoogleSignIn(clientId) {
      if (!isAndroidNativeApp()) {
        return Promise.resolve({ ok: false, canceled: false, reason: 'Fora do aplicativo Android.' });
      }
      ensureBridgeListener();

      if (pendingSignInResolver) {
        const prev = pendingSignInResolver;
        pendingSignInResolver = null;
        if (pendingSignInTimer !== null) {
          clearTimeout(pendingSignInTimer);
          pendingSignInTimer = null;
        }
        prev({ ok: false, canceled: true, reason: 'Nova tentativa de login iniciada.' });
      }

      return new Promise((resolve) => {
        pendingSignInResolver = resolve;
        pendingSignInTimer = setTimeout(() => {
          pendingSignInTimer = null;
          const r = pendingSignInResolver;
          pendingSignInResolver = null;
          if (typeof r === 'function') {
            r({ ok: false, canceled: false, reason: 'Tempo esgotado ao aguardar o Google no Android.' });
          }
        }, 60000);

        const sent = postAndroidCommand({
          type: 'GOOGLE_SIGN_IN',
          clientId: String(clientId || ''),
        });
        if (!sent) {
          clearTimeout(pendingSignInTimer);
          pendingSignInTimer = null;
          pendingSignInResolver = null;
          resolve({ ok: false, canceled: false, reason: 'Não foi possível acionar o login nativo Android.' });
        }
      });
    }

    function notifyAndroidSignOut() {
      return postAndroidCommand({ type: 'GOOGLE_SIGN_OUT' });
    }

    function speakWithAndroidNativeTts(text, { rate = 1.0, pitch = 1.0 } = {}, callbacks = {}) {
      if (!isAndroidNativeApp()) return false;
      const cleanText = String(text || '').trim();
      if (!cleanText) return false;
      ensureBridgeListener();

      utteranceCounter += 1;
      const utteranceId = `c365-tts-${Date.now()}-${utteranceCounter}`;
      activeTtsUtteranceId = utteranceId;
      activeTtsCallbacks = callbacks;

      const sent = postAndroidCommand({
        type: 'TTS_SPEAK',
        utteranceId,
        text: cleanText.slice(0, 3800),
        rate: Math.min(1.5, Math.max(0.7, Number(rate) || 1.0)),
        pitch: Math.min(1.2, Math.max(0.85, Number(pitch) || 1.0)),
      });
      if (!sent) {
        activeTtsUtteranceId = '';
        activeTtsCallbacks = null;
      }
      return sent;
    }

    function stopAndroidNativeTts() {
      activeTtsUtteranceId = '';
      activeTtsCallbacks = null;
      return postAndroidCommand({ type: 'TTS_STOP' });
    }

    function syncAndroidSystemBars(themeId) {
      return postAndroidCommand({
        type: 'SET_THEME',
        theme: String(themeId || 'catechism'),
      });
    }

    function triggerAndroidHaptic() {
      return postAndroidCommand({ type: 'HAPTIC_TICK' });
    }

    function resetAndroidBridgeForTests() {
      bridgeListenerAttached = false;
      if (pendingSignInTimer !== null) {
        clearTimeout(pendingSignInTimer);
        pendingSignInTimer = null;
      }
      pendingSignInResolver = null;
      activeTtsCallbacks = null;
      activeTtsUtteranceId = '';
    }

    __modules['android-bridge'] = { isAndroidNativeApp, postAndroidCommand, requestAndroidGoogleSignIn, notifyAndroidSignOut, speakWithAndroidNativeTts, stopAndroidNativeTts, syncAndroidSystemBars, triggerAndroidHaptic, resetAndroidBridgeForTests, ANDROID_NATIVE_VOICE_URI };
  })();

  // --- Módulo: js/icons.js ---
  (function module_icons() {
    /**
     * Biblioteca de Ícones Vetoriais Sacro-Editoriais — Catecismo 365
     *
     * Substitui integralmente emojis do sistema operacional por traços vetoriais SVG
     * consistentes (stroke-width 1.85), herdando a paleta ouro/carmim via currentColor.
     */

    const SVG_ICONS = Object.freeze({
      flame:
        '<path fill="currentColor" stroke="none" d="M12.7 2.2c.4 2.5-.8 4.4-2.1 5.9-1.2 1.4-2.2 2.7-2.2 4.5 0 1.4.8 2.6 2 3.1-.5-1.1-.3-2.5.7-3.4.5 1.2 1.4 2 2.4 2.8.8.7 1.4 1.6 1.4 2.8 0 1.5-1 2.7-2.5 3.1 3.7-.3 6.5-3.4 6.5-7.3 0-4.7-3.1-8.8-6.2-11.5zM9.2 21c-2.6-1-4.2-3.5-4.2-6.5 0-2.6 1.1-4.8 2.8-6.7-.1 1.3.3 2.5 1.1 3.4-.9 1.1-1.3 2.4-1.3 3.8 0 2.6 1.5 4.8 3.6 5.9-.7.2-1.4.2-2 .1z"/>',
      sprout:
        '<path d="M12 21v-9"/><path d="M12 12C12 7.5 15.5 4.5 20 4c-.3 4.5-3.3 8-8 8z"/><path d="M12 14C12 10 9 7.2 4.5 7c.2 4 3 7 7.5 7z"/>',
      candle:
        '<path d="M12 3c1.2 1.6 1.8 2.7 1.8 3.8a1.8 1.8 0 1 1-3.6 0C10.2 5.7 10.8 4.6 12 3z"/><rect x="8.5" y="10.5" width="7" height="10.5" rx="1.5"/><path d="M6.5 21h11"/>',
      book:
        '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
      dove:
        '<path d="M3 14c2.5-1 4.5-3.5 5.5-6.5 1.6 2 4.1 3 6.8 2.7 1.2-2 3-3.4 5.2-4.2-.8 2.5-1.1 4.8-1 7.2-1.4 3.4-4.7 5.8-8.7 5.8-3.2 0-5.8-1.8-7.8-5z"/><path d="M15.5 13.5 21 15"/>',
      shield:
        '<path d="M12 2.5 4.5 5.5v6c0 5 3.3 8.8 7.5 10 4.2-1.2 7.5-5 7.5-10v-6L12 2.5z"/><path d="M12 7v8"/><path d="M9 10.5h6"/>',
      chalice:
        '<path d="M7 3h10v4a5 5 0 0 1-10 0V3z"/><path d="M12 12v6"/><path d="M8 21h8"/><path d="M9.5 18h5"/>',
      cross:
        '<path d="M12 3v18"/><path d="M6.5 9h11"/><circle cx="12" cy="9" r="2.2"/>',
      crown:
        '<path d="M3 17 5 7l4.5 4L12 5l2.5 6L19 7l2 10H3z"/><path d="M4 20h16"/>',
      trophy:
        '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H4.5a1.5 1.5 0 0 0 0 3H8"/><path d="M16 6h3.5a1.5 1.5 0 0 1 0 3H16"/><path d="M12 13v5"/><path d="M8 21h8"/><path d="M9.5 18h5"/>',
      laurel:
        '<path d="M7 20c-2.5-2.8-3.5-6.3-2.5-10.5C5.2 6.5 7 4.2 9 3"/><path d="M17 20c2.5-2.8 3.5-6.3 2.5-10.5C18.8 6.5 17 4.2 15 3"/><path d="M5 12l2.8-1.2"/><path d="M6 16l2.8-1"/><path d="M19 12l-2.8-1.2"/><path d="M18 16l-2.8-1"/><circle cx="12" cy="11" r="2.5"/>',
      scroll:
        '<path d="M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h1V6a2 2 0 0 1 0-2z"/><path d="M10 9h4"/><path d="M10 13h4"/>',
      scales:
        '<path d="M12 3v18"/><path d="M5 7h14"/><path d="M7 7 4.5 13h5L7 7z"/><path d="M17 7l-2.5 6h5L17 7z"/><path d="M8 21h8"/>',
      hands:
        '<path d="M12 4v14"/><path d="M8.5 17.5 12 4l3.5 13.5"/><path d="M6 20h12"/><path d="M9 12.5h6"/>',
      quill:
        '<path d="M20 4c-5.5 0-10.5 3.8-12.5 9.5L5 20l6.5-2.5C17.2 15.5 20 10.5 20 4z"/><path d="M5 20l8-8"/>',
      lock:
        '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
      check:
        '<polyline points="20 6 9 17 4 12"/>',
      volume:
        '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/>',
      play:
        '<polygon fill="currentColor" stroke="none" points="6 4 20 12 6 20 6 4"/>',
      pause:
        '<rect fill="currentColor" stroke="none" x="6" y="4" width="4.2" height="16" rx="1"/><rect fill="currentColor" stroke="none" x="13.8" y="4" width="4.2" height="16" rx="1"/>',
      stop:
        '<rect fill="currentColor" stroke="none" x="5.5" y="5.5" width="13" height="13" rx="2"/>',
      skipPrev:
        '<polygon fill="currentColor" stroke="none" points="19 20 9 12 19 4 19 20"/><rect fill="currentColor" stroke="none" x="5" y="4.5" width="2.5" height="15" rx="1"/>',
      skipNext:
        '<polygon fill="currentColor" stroke="none" points="5 4 15 12 5 20 5 4"/><rect fill="currentColor" stroke="none" x="16.5" y="4.5" width="2.5" height="15" rx="1"/>',
      starOutline:
        '<polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/>',
      starSolid:
        '<polygon fill="currentColor" stroke="currentColor" points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/>',
      close:
        '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
      medal:
        '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 9.8 6 3h4l2 4.5L14 3h4l-2.5 6.8"/>',
      sparkle:
        '<path d="M12 3l2.1 6.1L20 11.2l-5.9 2.1L12 19.5l-2.1-6.2L4 11.2l5.9-2.1L12 3z"/>',
    });

    function renderIcon(name, className = 'ui-icon') {
      const inner = SVG_ICONS[name] || SVG_ICONS.medal;
      return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
    }

    __modules['icons'] = { renderIcon, SVG_ICONS };
  })();

  // --- Módulo: js/auth.js ---
  (function module_auth() {
    /**
     * Autenticação com Conta Google (Google Identity Services · OAuth 2.0 / OIDC)
     * com verificação criptográfica RS256 do id_token via Web Crypto API + JWKS oficial do Google,
     * carregamento seguro sob HTTP/HTTPS e operação resiliente sob file://.
     */

    const { getSafeLocalStorage, isSafeGoogleAvatarUrl, isValidGoogleClientId, stripControlChars } = __modules['security'];
    const { isAndroidNativeApp, notifyAndroidSignOut, requestAndroidGoogleSignIn } = __modules['android-bridge'];

    const AUTH_SESSION_STORAGE_KEY = 'catecismo365_google_session_v2';
    const LOCAL_CLIENT_ID_STORAGE_KEY = 'catecismo365_local_google_client_id_v1';
    const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
    const GOOGLE_GSI_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

    let cachedJwks = null;
    let cachedJwksFetchedAt = 0;
    let gsiScriptRequested = false;
    const JWKS_TTL_MS = 30 * 60 * 1000;

    function isHttpOriginProtocol() {
      try {
        return (
          typeof window !== 'undefined' &&
          Boolean(window.location) &&
          /^https?:$/i.test(String(window.location.protocol || ''))
        );
      } catch {
        return false;
      }
    }

    function base64UrlToUint8Array(b64Url) {
      const padded = String(b64Url || '').replace(/-/g, '+').replace(/_/g, '/');
      const padLen = (4 - (padded.length % 4)) % 4;
      const base64 = padded + '='.repeat(padLen);
      if (typeof atob === 'function') {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
      }
      return new Uint8Array(Buffer.from(base64, 'base64'));
    }

    function decodeJwtPart(b64Url) {
      const bytes = base64UrlToUint8Array(b64Url);
      const json = new TextDecoder('utf-8').decode(bytes);
      return JSON.parse(json);
    }

    function parseAndValidateGoogleClaims(
      idToken,
      expectedClientId,
      nowSec = Math.floor(Date.now() / 1000),
    ) {
      if (typeof idToken !== 'string') return { ok: false, reason: 'Token ausente.' };
      const parts = idToken.split('.');
      if (parts.length !== 3) return { ok: false, reason: 'Formato JWT inválido.' };

      let header;
      let payload;
      try {
        header = decodeJwtPart(parts[0]);
        payload = decodeJwtPart(parts[1]);
      } catch {
        return { ok: false, reason: 'Falha ao decodificar JWT.' };
      }

      if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
        return { ok: false, reason: 'Cabeçalho JWT não usa RS256 com kid válido.' };
      }

      if (!payload || typeof payload !== 'object') {
        return { ok: false, reason: 'Payload JWT vazio.' };
      }

      const validIssuer =
        payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
      if (!validIssuer) {
        return { ok: false, reason: 'Emissor OIDC inválido.' };
      }

      if (!expectedClientId || payload.aud !== expectedClientId) {
        return { ok: false, reason: 'Audiência (aud) não corresponde ao Client ID configurado.' };
      }

      if (typeof payload.exp !== 'number' || payload.exp < nowSec - 30) {
        return { ok: false, reason: 'Token Google expirado.' };
      }

      if (typeof payload.iat === 'number' && payload.iat > nowSec + 120) {
        return { ok: false, reason: 'Timestamp iat inválido.' };
      }

      if (payload.email_verified !== true) {
        return { ok: false, reason: 'E-mail Google não verificado.' };
      }

      const sub = String(payload.sub || '');
      if (!/^[0-9]{5,40}$/.test(sub)) {
        return { ok: false, reason: 'Identificador sub Google inválido.' };
      }

      const email = stripControlChars(String(payload.email || '').trim().toLowerCase(), 160);
      if (!email.includes('@')) {
        return { ok: false, reason: 'E-mail Google ausente.' };
      }

      const rawPic = typeof payload.picture === 'string' ? payload.picture : '';
      const name = stripControlChars(payload.name || email.split('@')[0], 120);
      const givenName = stripControlChars(payload.given_name || name.split(' ')[0] || 'Leitor', 60);

      return {
        ok: true,
        header,
        signingInput: `${parts[0]}.${parts[1]}`,
        signatureBytes: base64UrlToUint8Array(parts[2]),
        user: {
          sub,
          email,
          emailVerified: true,
          name,
          givenName,
          picture: isSafeGoogleAvatarUrl(rawPic) ? rawPic : '',
          exp: payload.exp,
          verifiedSignature: false,
          signedInAt: new Date(nowSec * 1000).toISOString(),
        },
      };
    }

    async function fetchGoogleJwks(forceRefresh = false) {
      const now = Date.now();
      if (!forceRefresh && cachedJwks && now - cachedJwksFetchedAt < JWKS_TTL_MS) {
        return cachedJwks;
      }
      const resp = await fetch(GOOGLE_JWKS_URL, {
        headers: { Accept: 'application/json' },
        cache: 'no-cache',
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ao obter chaves JWKS do Google.`);
      }
      const json = await resp.json();
      if (!json || !Array.isArray(json.keys)) {
        throw new Error('Resposta JWKS inválida.');
      }
      cachedJwks = json.keys;
      cachedJwksFetchedAt = now;
      return cachedJwks;
    }

    async function verifyGoogleIdTokenCrypto(
      idToken,
      expectedClientId,
      { jwksOverride = null, nowSec = Math.floor(Date.now() / 1000) } = {},
    ) {
      const parsed = parseAndValidateGoogleClaims(idToken, expectedClientId, nowSec);
      if (!parsed.ok) return parsed;

      const subtle = globalThis.crypto?.subtle;
      if (!subtle) {
        return { ok: false, reason: 'Web Crypto API indisponível para validar assinatura RS256.' };
      }

      let keys;
      try {
        keys = jwksOverride || (await fetchGoogleJwks(false));
      } catch (err) {
        return { ok: false, reason: err instanceof Error ? err.message : 'Falha ao obter JWKS.' };
      }

      let jwk = keys.find((k) => k && k.kid === parsed.header.kid && k.kty === 'RSA');
      if (!jwk && !jwksOverride) {
        try {
          keys = await fetchGoogleJwks(true);
          jwk = keys.find((k) => k && k.kid === parsed.header.kid && k.kty === 'RSA');
        } catch {
          jwk = null;
        }
      }

      if (!jwk) {
        return { ok: false, reason: 'Chave pública correspondente (kid) não encontrada no JWKS do Google.' };
      }

      try {
        const publicKey = await subtle.importKey(
          'jwk',
          jwk,
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          false,
          ['verify'],
        );
        const dataBytes = new TextEncoder().encode(parsed.signingInput);
        const valid = await subtle.verify(
          'RSASSA-PKCS1-v1_5',
          publicKey,
          parsed.signatureBytes,
          dataBytes,
        );
        if (!valid) {
          return { ok: false, reason: 'Assinatura criptográfica RS256 inválida.' };
        }
        return {
          ok: true,
          user: { ...parsed.user, verifiedSignature: true },
        };
      } catch {
        return { ok: false, reason: 'Erro ao verificar assinatura RS256.' };
      }
    }

    function getRuntimeConfig() {
      const raw =
        typeof window !== 'undefined' &&
        window.CATECISMO365_CONFIG &&
        typeof window.CATECISMO365_CONFIG === 'object'
          ? window.CATECISMO365_CONFIG
          : {};
      return {
        organizationName:
          typeof raw.organizationName === 'string' && raw.organizationName.trim()
            ? raw.organizationName.trim()
            : 'Catecismo 365 · Plano Oficial de 1 Ano',
        googleClientId:
          typeof raw.googleClientId === 'string' && isValidGoogleClientId(raw.googleClientId)
            ? raw.googleClientId.trim()
            : '',
        enableGoogleOneTap: raw.enableGoogleOneTap !== false,
        cloudSyncEndpoint:
          typeof raw.cloudSyncEndpoint === 'string' ? raw.cloudSyncEndpoint.trim() : '',
      };
    }

    function resolveActiveGoogleClientId(storage = null) {
      const cfg = getRuntimeConfig();
      if (cfg.googleClientId) {
        return { clientId: cfg.googleClientId, lockedByConfig: true };
      }
      try {
        const activeStorage = storage || getSafeLocalStorage();
        const stored = activeStorage.getItem(LOCAL_CLIENT_ID_STORAGE_KEY) || '';
        if (isValidGoogleClientId(stored)) {
          return { clientId: stored.trim(), lockedByConfig: false };
        }
      } catch {
        // Sem acesso a storage
      }
      return { clientId: '', lockedByConfig: false };
    }

    function saveLocalGoogleClientId(rawClientId, storage = null) {
      const cfg = getRuntimeConfig();
      if (cfg.googleClientId) {
        throw new Error('O Client ID está protegido e bloqueado em config.js.');
      }
      const activeStorage = storage || getSafeLocalStorage();
      const trimmed = String(rawClientId || '').trim();
      if (!trimmed) {
        activeStorage.removeItem(LOCAL_CLIENT_ID_STORAGE_KEY);
        return '';
      }
      if (!isValidGoogleClientId(trimmed)) {
        throw new Error('Client ID inválido. Deve terminar em ".apps.googleusercontent.com".');
      }
      activeStorage.setItem(LOCAL_CLIENT_ID_STORAGE_KEY, trimmed);
      return trimmed;
    }

    function loadStoredSessionUser(storage = null) {
      try {
        const activeStorage = storage || getSafeLocalStorage();
        const raw = activeStorage.getItem(AUTH_SESSION_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !/^[0-9]{5,40}$/.test(String(parsed.sub || ''))) {
          return null;
        }
        return {
          sub: String(parsed.sub),
          email: stripControlChars(String(parsed.email || '').toLowerCase(), 160),
          emailVerified: parsed.emailVerified === true,
          name: stripControlChars(String(parsed.name || 'Leitor'), 120),
          givenName: stripControlChars(String(parsed.givenName || 'Leitor'), 60),
          picture: isSafeGoogleAvatarUrl(parsed.picture) ? parsed.picture : '',
          exp: Number(parsed.exp) || 0,
          verifiedSignature: Boolean(parsed.verifiedSignature),
          signedInAt: typeof parsed.signedInAt === 'string' ? parsed.signedInAt : '',
        };
      } catch {
        return null;
      }
    }

    function saveStoredSessionUser(user, storage = null) {
      try {
        const activeStorage = storage || getSafeLocalStorage();
        if (!user) {
          activeStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
          return;
        }
        const safeSession = {
          sub: user.sub,
          email: user.email,
          emailVerified: user.emailVerified,
          name: user.name,
          givenName: user.givenName,
          picture: isSafeGoogleAvatarUrl(user.picture) ? user.picture : '',
          exp: user.exp,
          verifiedSignature: Boolean(user.verifiedSignature),
          signedInAt: user.signedInAt,
        };
        activeStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(safeSession));
      } catch {
        // Ignora falha de quota
      }
    }

    function createGoogleAuthController({ onSignIn, onSignOut, onError } = {}) {
      let initializedClientId = '';

      function getGisApi() {
        return typeof window !== 'undefined' && window.google?.accounts?.id
          ? window.google.accounts.id
          : null;
      }

      function loadGisSdkIfHttp(onReady) {
        if (!isHttpOriginProtocol() || typeof document === 'undefined') return;
        if (getGisApi()) {
          if (typeof onReady === 'function') onReady();
          return;
        }
        if (gsiScriptRequested) return;
        gsiScriptRequested = true;
        try {
          const script = document.createElement('script');
          script.src = GOOGLE_GSI_SCRIPT_URL;
          script.async = true;
          script.defer = true;
          script.onload = () => {
            if (typeof onReady === 'function') onReady();
          };
          (document.head || document.documentElement).appendChild(script);
        } catch {
          // Ignora em ambiente offline
        }
      }

      async function handleCredential(response) {
        const { clientId } = resolveActiveGoogleClientId();
        const credential = response?.credential;
        const verified = await verifyGoogleIdTokenCrypto(credential, clientId);
        if (!verified.ok) {
          if (typeof onError === 'function') {
            onError(`Falha de segurança ao validar Conta Google: ${verified.reason}`);
          }
          return;
        }
        saveStoredSessionUser(verified.user);
        if (typeof onSignIn === 'function') {
          onSignIn(verified.user);
        }
      }

      async function triggerNativeAndroidSignIn() {
        const { clientId } = resolveActiveGoogleClientId();
        if (!clientId) {
          if (typeof onError === 'function') {
            onError('Google Client ID não configurado em config.js.');
          }
          return false;
        }
        const result = await requestAndroidGoogleSignIn(clientId);
        if (result.ok && result.idToken) {
          await handleCredential({ credential: result.idToken });
          return true;
        }
        if (!result.canceled && typeof onError === 'function') {
          onError(result.reason || 'Não foi possível entrar com a Conta Google no Android.');
        }
        return false;
      }

      function ensureInitialized({ promptOneTap = false } = {}) {
        if (!isHttpOriginProtocol()) return false;
        if (isAndroidNativeApp()) return true;
        const { clientId } = resolveActiveGoogleClientId();
        const gis = getGisApi();
        if (!clientId) return false;
        if (!gis) {
          loadGisSdkIfHttp(() => {
            ensureInitialized({ promptOneTap });
          });
          return false;
        }

        if (initializedClientId !== clientId) {
          try {
            gis.initialize({
              client_id: clientId,
              callback: (resp) => {
                void handleCredential(resp);
              },
              auto_select: false,
              cancel_on_tap_outside: true,
              itp_support: true,
            });
            initializedClientId = clientId;
          } catch {
            return false;
          }
        }

        const cfg = getRuntimeConfig();
        if (promptOneTap && cfg.enableGoogleOneTap) {
          try {
            gis.prompt();
          } catch {
            // One Tap pode estar em cooldown
          }
        }
        return true;
      }

      function renderGoogleButton(mountElement, themeId = 'catechism') {
        if (!mountElement || !isHttpOriginProtocol()) return false;
        const { clientId } = resolveActiveGoogleClientId();
        if (!clientId) return false;
        if (isAndroidNativeApp()) {
          mountElement.innerHTML = `
            <button type="button" class="google-trigger-btn" data-native-android-google-btn>
              <svg class="google-g-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.26a7.2 7.2 0 0 1 0-4.52V6.63H1.29a12 12 0 0 0 0 10.74l3.99-3.11z"/>
                <path fill="#EA4335" d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.63l3.99 3.11c.95-2.85 3.6-4.96 6.72-4.96z"/>
              </svg>
              <span>Continuar com Conta Google</span>
            </button>
          `;
          mountElement
            .querySelector('[data-native-android-google-btn]')
            ?.addEventListener('click', () => {
              void triggerNativeAndroidSignIn();
            });
          return true;
        }
        if (!ensureInitialized({ promptOneTap: false })) {
          loadGisSdkIfHttp(() => {
            renderGoogleButton(mountElement, themeId);
          });
          return false;
        }
        const gis = getGisApi();
        try {
          mountElement.innerHTML = '';
          gis.renderButton(mountElement, {
            type: 'standard',
            theme: themeId === 'amoled' ? 'filled_black' : 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'pill',
            locale: 'pt-BR',
            width: 300,
          });
          return true;
        } catch {
          return false;
        }
      }

      function promptSignIn() {
        if (isAndroidNativeApp()) {
          void triggerNativeAndroidSignIn();
          return true;
        }
        if (!ensureInitialized({ promptOneTap: false })) return false;
        try {
          getGisApi()?.prompt();
          return true;
        } catch {
          return false;
        }
      }

      function signOut() {
        if (isAndroidNativeApp()) {
          notifyAndroidSignOut();
        }
        const gis = getGisApi();
        if (gis && typeof gis.disableAutoSelect === 'function') {
          try {
            gis.disableAutoSelect();
          } catch {
            // Ignora
          }
        }
        saveStoredSessionUser(null);
        if (typeof onSignOut === 'function') {
          onSignOut();
        }
      }

      return {
        isHttpOrigin: isHttpOriginProtocol,
        isGisLoaded: () => Boolean(getGisApi()),
        ensureInitialized,
        renderGoogleButton,
        promptSignIn,
        signOut,
      };
    }

    __modules['auth'] = { isHttpOriginProtocol, base64UrlToUint8Array, decodeJwtPart, parseAndValidateGoogleClaims, verifyGoogleIdTokenCrypto, getRuntimeConfig, resolveActiveGoogleClientId, saveLocalGoogleClientId, loadStoredSessionUser, saveStoredSessionUser, createGoogleAuthController, AUTH_SESSION_STORAGE_KEY, LOCAL_CLIENT_ID_STORAGE_KEY, GOOGLE_JWKS_URL, GOOGLE_GSI_SCRIPT_URL };
  })();

  // --- Módulo: js/storage.js ---
  (function module_storage() {
    /**
     * Persistência local isolada por Conta Google (ou Visitante), migração v1 -> v2,
     * divisão do plano em 12 meses, resolução inteligente do dia inicial, cálculo de
     * sequência (streak) e backup JSON sanitizado com integridade SHA-256.
     */

    const { FORBIDDEN_OBJECT_KEYS, getSafeLocalStorage, hasForbiddenKeys, sha256Hex, stripControlChars } = __modules['security'];

    const LEGACY_STORAGE_KEY_V1 = 'catecismo365_state_v1';
    const GUEST_STORAGE_KEY = 'catecismo365_state_v2_guest';
    const BACKUP_SCHEMA_VERSION = 2;
    const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // Proteção anti-DoS (2 MB)

    const FONT_SCALE_STEPS = Object.freeze([0.85, 0.92, 1.0, 1.1, 1.22, 1.35, 1.5]);
    const DEFAULT_VOICE_URI = 'ia-vits:pt_BR-faber-medium';
    const ALLOWED_VOICE_STYLES = new Set(['contemplative', 'natural', 'study']);

    const MONTH_SPECS = [
      { monthName: 'Janeiro', shortName: 'Jan', daysCount: 31 },
      { monthName: 'Fevereiro', shortName: 'Fev', daysCount: 28 },
      { monthName: 'Março', shortName: 'Mar', daysCount: 31 },
      { monthName: 'Abril', shortName: 'Abr', daysCount: 30 },
      { monthName: 'Maio', shortName: 'Mai', daysCount: 31 },
      { monthName: 'Junho', shortName: 'Jun', daysCount: 30 },
      { monthName: 'Julho', shortName: 'Jul', daysCount: 31 },
      { monthName: 'Agosto', shortName: 'Ago', daysCount: 31 },
      { monthName: 'Setembro', shortName: 'Set', daysCount: 30 },
      { monthName: 'Outubro', shortName: 'Out', daysCount: 31 },
      { monthName: 'Novembro', shortName: 'Nov', daysCount: 30 },
      { monthName: 'Dezembro', shortName: 'Dez', daysCount: 31 },
    ];

    const MONTH_BUCKETS = Object.freeze(
      (() => {
        const arr = [];
        let cursor = 1;
        for (let i = 0; i < MONTH_SPECS.length; i += 1) {
          const spec = MONTH_SPECS[i];
          const startDay = cursor;
          const endDay = cursor + spec.daysCount - 1;
          arr.push(
            Object.freeze({
              index: i,
              monthNumber: i + 1,
              label: `Mês ${i + 1}`,
              monthName: spec.monthName,
              shortName: spec.shortName,
              startDay,
              endDay,
              daysCount: spec.daysCount,
            }),
          );
          cursor = endDay + 1;
        }
        return arr;
      })(),
    );

    function getMonthBucketForDay(dayNumber) {
      const clamped = Math.min(365, Math.max(1, Math.trunc(Number(dayNumber) || 1)));
      return (
        MONTH_BUCKETS.find((b) => clamped >= b.startDay && clamped <= b.endDay) || MONTH_BUCKETS[0]
      );
    }

    const ALLOWED_THEMES = new Set(['catechism', 'sepia', 'amoled']);
    const ALLOWED_SPACINGS = new Set(['compact', 'editorial', 'relaxed']);
    const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

    function getProfileStorageKey(authUser = null) {
      if (authUser && typeof authUser.sub === 'string' && /^[0-9]{5,40}$/.test(authUser.sub)) {
        return `catecismo365_state_v2_google_${authUser.sub}`;
      }
      return GUEST_STORAGE_KEY;
    }

    function getLocalDateKey(date = new Date()) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    function createDefaultState(today = new Date()) {
      const todayKey = getLocalDateKey(today);
      return {
        version: BACKUP_SCHEMA_VERSION,
        completedDays: {},
        notes: {},
        favorites: [],
        checkedParagraphs: {},
        lastAccessedDay: 1,
        lastAccessedDate: todayKey,
        lastDailyWelcomeDate: null,
        planStartDate: null,
        updatedAt: today.toISOString(),
        preferences: {
          theme: 'catechism',
          fontScale: 1.0,
          lineSpacing: 'editorial',
          speechRate: 1.0,
          preferredVoiceURI: DEFAULT_VOICE_URI,
          voiceStyle: 'natural',
          streakGraceDays: 1,
          showOpeningPrayer: true,
          dropCapEnabled: true,
          clearLocalOnSignOut: false,
        },
      };
    }

    function shouldShowDailyGamificationWelcome(state, now = new Date()) {
      if (!state || typeof state !== 'object') return true;
      return state.lastDailyWelcomeDate !== getLocalDateKey(now);
    }

    function getTodayPlanDay(planStartDate = null, now = new Date()) {
      const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (typeof planStartDate === 'string' && ISO_DATE_RE.test(planStartDate)) {
        const [y, m, d] = planStartDate.split('-').map(Number);
        const startMidnight = new Date(y, m - 1, d);
        const diffDays = Math.floor((localMidnight - startMidnight) / 86400000);
        return Math.min(365, Math.max(1, diffDays + 1));
      }

      const startOfYear = new Date(now.getFullYear(), 0, 1);
      const dayOfYear = Math.floor((localMidnight - startOfYear) / 86400000) + 1;
      return Math.min(365, Math.max(1, dayOfYear));
    }

    function parseDayNumber(raw) {
      const num = Number(raw);
      if (!Number.isInteger(num) || num < 1 || num > 365) return null;
      return num;
    }

    function findFirstPendingDayFrom(completedDays, startDay = 1) {
      const safeStart = Math.min(365, Math.max(1, Math.trunc(startDay || 1)));
      for (let d = safeStart; d <= 365; d += 1) {
        if (!completedDays[String(d)]) return d;
      }
      for (let d = 1; d < safeStart; d += 1) {
        if (!completedDays[String(d)]) return d;
      }
      return 365;
    }

    /**
     * Resolve o dia inicial de leitura:
     *  - Visitante (não logado): começa sempre no Dia 1.
     *  - Usuário logado com Conta Google: abre no seu dia atual de leitura:
     *      · Se definiu data de início do plano (`planStartDate`), usa a progressão dessa data
     *        (avançando se o dia já foi concluído em data anterior).
     *      · Caso contrário (plano sequencial padrão):
     *          - Com 0 dias concluídos -> Dia 1.
     *          - Se concluiu um dia hoje (`date >= todayKey`) -> permanece nele até a virada do dia.
     *          - Se o último dia acessado/concluído foi em data anterior -> avança automaticamente
     *            para o próximo dia pendente da sequência (protegendo contra `lastAccessedDay` órfão).
     */
    function resolveCurrentReadingDay(state, authUser = null, now = new Date()) {
      if (!authUser) {
        return 1;
      }

      const completed =
        state && state.completedDays && typeof state.completedDays === 'object'
          ? state.completedDays
          : {};
      const todayKey = getLocalDateKey(now);

      if (typeof state?.planStartDate === 'string' && ISO_DATE_RE.test(state.planStartDate)) {
        const calDay = getTodayPlanDay(state.planStartDate, now);
        const calDoneDate = completed[String(calDay)];
        if (typeof calDoneDate === 'string' && calDoneDate < todayKey) {
          return findFirstPendingDayFrom(completed, Math.min(365, calDay + 1));
        }
        return calDay;
      }

      const completedEntries = Object.entries(completed).filter(
        ([k]) => !FORBIDDEN_OBJECT_KEYS.has(k) && parseDayNumber(k) !== null,
      );
      if (completedEntries.length === 0) {
        return 1;
      }

      const lastDay = parseDayNumber(state?.lastAccessedDay);

      // Se o usuário concluiu algum dia hoje, mantém o mais recente concluído hoje
      // (a menos que ele já tenha avançado manualmente para o próximo dia pendente imediato)
      let latestCompletedToday = null;
      for (const [k, dateVal] of completedEntries) {
        const dNum = Number(k);
        if (typeof dateVal === 'string' && dateVal >= todayKey) {
          if (latestCompletedToday === null || dNum > latestCompletedToday) {
            latestCompletedToday = dNum;
          }
        }
      }

      if (lastDay && completed[String(lastDay)]) {
        if (completed[String(lastDay)] >= todayKey) {
          return lastDay;
        }
        return findFirstPendingDayFrom(completed, lastDay < 365 ? lastDay + 1 : 365);
      }

      if (lastDay && lastDay > 1 && completed[String(lastDay - 1)] && !completed[String(lastDay)]) {
        if (latestCompletedToday !== null && lastDay === latestCompletedToday + 1) {
          return lastDay;
        }
        if (latestCompletedToday === null) {
          return lastDay;
        }
      }

      if (latestCompletedToday !== null) {
        return latestCompletedToday;
      }

      return findFirstPendingDayFrom(completed, 1);
    }

    /**
     * Resolve o dia-alvo para o atalho "Dia Atual" durante uma sessão ativa:
     *  - Para usuário logado: igual a `resolveCurrentReadingDay`.
     *  - Para visitante: começa no Dia 1 e acompanha eventual progresso feito na sessão local.
     */
    function resolveTargetDayForSession(state, authUser = null, now = new Date()) {
      if (authUser) {
        return resolveCurrentReadingDay(state, authUser, now);
      }
      if (typeof state?.planStartDate === 'string' && ISO_DATE_RE.test(state.planStartDate)) {
        return getTodayPlanDay(state.planStartDate, now);
      }
      const hasCompleted =
        state && state.completedDays && Object.keys(state.completedDays).length > 0;
      if (hasCompleted) {
        return resolveCurrentReadingDay(state, { sub: 'guest-session' }, now);
      }
      return 1;
    }

    function isoDateToDayIndex(isoDate) {
      const [y, m, d] = isoDate.split('-').map(Number);
      return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    }

    function calculateStreaks(completedDays, now = new Date(), graceDays = 0) {
      const safeGrace = Math.min(2, Math.max(0, Math.trunc(Number(graceDays) || 0)));
      const maxStep = 1 + safeGrace;

      const uniqueDates = new Set();
      if (completedDays && typeof completedDays === 'object') {
        for (const [k, val] of Object.entries(completedDays)) {
          if (FORBIDDEN_OBJECT_KEYS.has(k) || parseDayNumber(k) === null) continue;
          if (typeof val === 'string' && ISO_DATE_RE.test(val)) {
            uniqueDates.add(val);
          }
        }
      }

      if (uniqueDates.size === 0) {
        return { currentStreak: 0, bestStreak: 0, activeToday: false, graceDays: safeGrace };
      }

      const sorted = Array.from(uniqueDates).sort();
      const dayIndices = sorted.map(isoDateToDayIndex);

      let bestStreak = 1;
      let running = 1;
      for (let i = 1; i < dayIndices.length; i += 1) {
        const diff = dayIndices[i] - dayIndices[i - 1];
        if (diff >= 1 && diff <= maxStep) {
          running += 1;
          if (running > bestStreak) bestStreak = running;
        } else {
          running = 1;
        }
      }

      const todayKey = getLocalDateKey(now);
      const todayIdx = isoDateToDayIndex(todayKey);
      const activeToday = uniqueDates.has(todayKey);

      // Busca retroativa da sequência ativa (aceitando a última leitura dentro da janela de tolerância)
      let anchorPos = -1;
      for (let i = dayIndices.length - 1; i >= 0; i -= 1) {
        const gapFromToday = todayIdx - dayIndices[i];
        if (gapFromToday >= 0 && gapFromToday <= maxStep) {
          anchorPos = i;
          break;
        }
      }

      let currentStreak = 0;
      if (anchorPos >= 0) {
        currentStreak = 1;
        for (let i = anchorPos; i > 0; i -= 1) {
          const diff = dayIndices[i] - dayIndices[i - 1];
          if (diff >= 1 && diff <= maxStep) {
            currentStreak += 1;
          } else {
            break;
          }
        }
      }

      return { currentStreak, bestStreak, activeToday, graceDays: safeGrace };
    }

    function hasAnyUserProgress(state) {
      if (!state || typeof state !== 'object') return false;
      return (
        Object.keys(state.completedDays || {}).length > 0 ||
        Object.keys(state.notes || {}).length > 0 ||
        (Array.isArray(state.favorites) && state.favorites.length > 0) ||
        Object.keys(state.checkedParagraphs || {}).length > 0
      );
    }

    function sanitizeState(raw, fallbackDate = new Date()) {
      const base = createDefaultState(fallbackDate);
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return base;
      }

      const source =
        raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : raw;

      const completedDays = {};
      if (
        source.completedDays &&
        typeof source.completedDays === 'object' &&
        !Array.isArray(source.completedDays)
      ) {
        for (const [key, dateVal] of Object.entries(source.completedDays)) {
          if (FORBIDDEN_OBJECT_KEYS.has(key)) continue;
          const dayNum = parseDayNumber(key);
          if (dayNum === null) continue;
          completedDays[String(dayNum)] =
            typeof dateVal === 'string' && ISO_DATE_RE.test(dateVal)
              ? dateVal
              : getLocalDateKey(fallbackDate);
        }
      } else if (Array.isArray(source.completedDays)) {
        for (const item of source.completedDays) {
          const dayNum = parseDayNumber(item);
          if (dayNum !== null) {
            completedDays[String(dayNum)] = getLocalDateKey(fallbackDate);
          }
        }
      }

      const notes = {};
      if (source.notes && typeof source.notes === 'object' && !Array.isArray(source.notes)) {
        for (const [key, entry] of Object.entries(source.notes)) {
          if (FORBIDDEN_OBJECT_KEYS.has(key)) continue;
          const dayNum = parseDayNumber(key);
          if (dayNum === null) continue;
          if (typeof entry === 'string') {
            const cleanText = stripControlChars(entry, 12000);
            if (cleanText.trim()) {
              notes[String(dayNum)] = { text: cleanText, updatedAt: fallbackDate.toISOString() };
            }
          } else if (entry && typeof entry === 'object' && typeof entry.text === 'string') {
            const cleanText = stripControlChars(entry.text, 12000);
            if (cleanText.trim()) {
              notes[String(dayNum)] = {
                text: cleanText,
                updatedAt:
                  typeof entry.updatedAt === 'string' && !Number.isNaN(Date.parse(entry.updatedAt))
                    ? stripControlChars(entry.updatedAt, 40)
                    : fallbackDate.toISOString(),
              };
            }
          }
        }
      }

      const favSet = new Set();
      if (Array.isArray(source.favorites)) {
        for (const item of source.favorites) {
          const dayNum = parseDayNumber(item);
          if (dayNum !== null) favSet.add(dayNum);
        }
      }

      const checkedParagraphs = {};
      if (
        source.checkedParagraphs &&
        typeof source.checkedParagraphs === 'object' &&
        !Array.isArray(source.checkedParagraphs)
      ) {
        for (const [key, list] of Object.entries(source.checkedParagraphs)) {
          if (FORBIDDEN_OBJECT_KEYS.has(key)) continue;
          const dayNum = parseDayNumber(key);
          if (dayNum === null || !Array.isArray(list)) continue;
          const cleanList = Array.from(
            new Set(
              list
                .map(Number)
                .filter((n) => Number.isInteger(n) && n >= 1 && n <= 2865),
            ),
          ).sort((a, b) => a - b);
          if (cleanList.length > 0) {
            checkedParagraphs[String(dayNum)] = cleanList;
          }
        }
      }

      const rawPrefs =
        source.preferences && typeof source.preferences === 'object' ? source.preferences : {};

      const rawTheme = rawPrefs.theme === 'parchment' ? 'catechism' : rawPrefs.theme;

      const parsedScale = Number(rawPrefs.fontScale);
      const fontScale = Number.isFinite(parsedScale)
        ? Math.min(1.5, Math.max(0.85, Math.round(parsedScale * 100) / 100))
        : base.preferences.fontScale;

      const parsedRate = Number(rawPrefs.speechRate);
      const speechRate = Number.isFinite(parsedRate)
        ? Math.min(1.5, Math.max(0.7, Math.round(parsedRate * 100) / 100))
        : base.preferences.speechRate;

      const rawVoiceUri =
        typeof rawPrefs.preferredVoiceURI === 'string'
          ? stripControlChars(rawPrefs.preferredVoiceURI, 200).trim()
          : '';
      const preferredVoiceURI = rawVoiceUri || DEFAULT_VOICE_URI;

      const voiceStyle = ALLOWED_VOICE_STYLES.has(rawPrefs.voiceStyle)
        ? rawPrefs.voiceStyle
        : base.preferences.voiceStyle;

      const parsedGrace = Number(rawPrefs.streakGraceDays);
      const streakGraceDays =
        Number.isInteger(parsedGrace) && parsedGrace >= 0 && parsedGrace <= 2
          ? parsedGrace
          : base.preferences.streakGraceDays;

      const planStartDate =
        typeof source.planStartDate === 'string' && ISO_DATE_RE.test(source.planStartDate)
          ? source.planStartDate
          : null;

      const lastAccessedDay = parseDayNumber(source.lastAccessedDay) ?? 1;
      const lastAccessedDate =
        typeof source.lastAccessedDate === 'string' && ISO_DATE_RE.test(source.lastAccessedDate)
          ? source.lastAccessedDate
          : getLocalDateKey(fallbackDate);
      const lastDailyWelcomeDate =
        typeof source.lastDailyWelcomeDate === 'string' && ISO_DATE_RE.test(source.lastDailyWelcomeDate)
          ? source.lastDailyWelcomeDate
          : null;

      return {
        version: BACKUP_SCHEMA_VERSION,
        completedDays,
        notes,
        favorites: Array.from(favSet).sort((a, b) => a - b),
        checkedParagraphs,
        lastAccessedDay,
        lastAccessedDate,
        lastDailyWelcomeDate,
        planStartDate,
        updatedAt:
          typeof source.updatedAt === 'string' && !Number.isNaN(Date.parse(source.updatedAt))
            ? stripControlChars(source.updatedAt, 40)
            : fallbackDate.toISOString(),
        preferences: {
          theme: ALLOWED_THEMES.has(rawTheme) ? rawTheme : base.preferences.theme,
          fontScale,
          lineSpacing: ALLOWED_SPACINGS.has(rawPrefs.lineSpacing)
            ? rawPrefs.lineSpacing
            : base.preferences.lineSpacing,
          speechRate,
          preferredVoiceURI,
          voiceStyle,
          streakGraceDays,
          showOpeningPrayer: rawPrefs.showOpeningPrayer !== false,
          dropCapEnabled: rawPrefs.dropCapEnabled !== false,
          clearLocalOnSignOut: rawPrefs.clearLocalOnSignOut === true,
        },
      };
    }

    function mergeStates(currentState, incomingState) {
      const base = sanitizeState(currentState);
      const extra = sanitizeState(incomingState);

      const mergedCompleted = { ...base.completedDays, ...extra.completedDays };
      const mergedNotes = { ...base.notes };
      for (const [dayKey, note] of Object.entries(extra.notes)) {
        const existing = mergedNotes[dayKey];
        if (!existing || Date.parse(note.updatedAt) >= Date.parse(existing.updatedAt)) {
          mergedNotes[dayKey] = note;
        }
      }
      const mergedFavorites = Array.from(new Set([...base.favorites, ...extra.favorites])).sort(
        (a, b) => a - b,
      );

      const mergedChecked = { ...base.checkedParagraphs };
      for (const [dayKey, nums] of Object.entries(extra.checkedParagraphs)) {
        const prev = mergedChecked[dayKey] || [];
        mergedChecked[dayKey] = Array.from(new Set([...prev, ...nums])).sort((a, b) => a - b);
      }

      const extraIsNewer = Date.parse(extra.updatedAt) >= Date.parse(base.updatedAt);
      const mergedWelcomeDate =
        [base.lastDailyWelcomeDate, extra.lastDailyWelcomeDate].filter(Boolean).sort().pop() || null;

      return sanitizeState({
        ...base,
        completedDays: mergedCompleted,
        notes: mergedNotes,
        favorites: mergedFavorites,
        checkedParagraphs: mergedChecked,
        lastDailyWelcomeDate: mergedWelcomeDate,
        planStartDate: extra.planStartDate ?? base.planStartDate,
        updatedAt: new Date().toISOString(),
        preferences: extraIsNewer
          ? { ...base.preferences, ...extra.preferences }
          : { ...extra.preferences, ...base.preferences },
      });
    }

    function loadState(authUser = null, storage = null) {
      try {
        const activeStorage = storage || getSafeLocalStorage();
        const key = getProfileStorageKey(authUser);
        let raw = activeStorage.getItem(key);
        if (!raw && !authUser) {
          raw = activeStorage.getItem(LEGACY_STORAGE_KEY_V1);
        }
        if (!raw) return createDefaultState();
        return sanitizeState(JSON.parse(raw));
      } catch {
        return createDefaultState();
      }
    }

    function saveState(state, authUser = null, storage = null) {
      try {
        const activeStorage = storage || getSafeLocalStorage();
        const stamped = { ...sanitizeState(state), updatedAt: new Date().toISOString() };
        activeStorage.setItem(getProfileStorageKey(authUser), JSON.stringify(stamped));
        return true;
      } catch {
        return false;
      }
    }

    function clearProfileState(authUser = null, storage = null) {
      try {
        const activeStorage = storage || getSafeLocalStorage();
        activeStorage.removeItem(getProfileStorageKey(authUser));
      } catch {
        // Ignora
      }
    }

    async function createExportPayload(state, authUser = null, now = new Date()) {
      const cleanData = sanitizeState(state, now);
      const streaks = calculateStreaks(cleanData.completedDays, now);
      const dataJson = JSON.stringify(cleanData);
      const integritySha256 = await sha256Hex(dataJson);

      return {
        app: 'catecismo-365',
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt: now.toISOString(),
        account: authUser
          ? {
              provider: 'google',
              email: authUser.email,
              name: authUser.name,
            }
          : { provider: 'guest' },
        summary: {
          completedDays: Object.keys(cleanData.completedDays).length,
          notesCount: Object.keys(cleanData.notes).length,
          favoritesCount: cleanData.favorites.length,
          currentStreak: streaks.currentStreak,
          bestStreak: streaks.bestStreak,
        },
        integritySha256,
        data: cleanData,
      };
    }

    async function parseBackupJson(jsonText) {
      if (typeof jsonText !== 'string' || !jsonText.trim()) {
        throw new Error('Arquivo JSON vazio.');
      }
      const byteSize = new TextEncoder().encode(jsonText).length;
      if (byteSize > MAX_BACKUP_BYTES) {
        throw new Error('Arquivo excede o limite de segurança de 2 MB.');
      }
      let parsed;
      try {
        parsed = JSON.parse(jsonText);
      } catch {
        throw new Error('O arquivo selecionado não contém um JSON válido.');
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Estrutura de backup inválida.');
      }
      if (hasForbiddenKeys(parsed)) {
        throw new Error('Arquivo rejeitado por medida de segurança (chaves proibidas detectadas).');
      }

      const source = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      const hasKnownKey =
        'completedDays' in source || 'notes' in source || 'favorites' in source || 'preferences' in source;
      if (!hasKnownKey) {
        throw new Error('Este JSON não parece ser um backup do Catecismo 365.');
      }

      let digestVerified = false;
      if (typeof parsed.integritySha256 === 'string' && /^[0-9a-f]{64}$/i.test(parsed.integritySha256)) {
        const expected = await sha256Hex(JSON.stringify(parsed.data));
        if (expected !== parsed.integritySha256.toLowerCase()) {
          throw new Error('Falha na verificação SHA-256: o arquivo de backup foi alterado ou corrompido.');
        }
        digestVerified = true;
      }

      return {
        state: sanitizeState(parsed),
        digestVerified,
      };
    }

    __modules['storage'] = { getMonthBucketForDay, getProfileStorageKey, getLocalDateKey, createDefaultState, shouldShowDailyGamificationWelcome, getTodayPlanDay, resolveCurrentReadingDay, resolveTargetDayForSession, calculateStreaks, hasAnyUserProgress, sanitizeState, mergeStates, loadState, saveState, clearProfileState, createExportPayload, parseBackupJson, LEGACY_STORAGE_KEY_V1, GUEST_STORAGE_KEY, BACKUP_SCHEMA_VERSION, MAX_BACKUP_BYTES, FONT_SCALE_STEPS, DEFAULT_VOICE_URI, ALLOWED_VOICE_STYLES, MONTH_BUCKETS };
  })();

  // --- Módulo: js/ccc-service.js ---
  (function module_ccc_service() {
    /**
     * Serviço do Corpus Oficial do Catecismo da Igreja Católica (vatican.va · Português)
     *
     * Responsabilidades:
     *  - Carregar o corpus oficial imediatamente via bundle global (file:// e HTTP/HTTPS sem CORS)
     *    ou via fetch('./data/ccc-pt.json') como fallback
     *  - Verificar assinatura criptográfica SHA-256 de forma assíncrona (não bloqueante) via Web Crypto ou pure-JS
     *  - Executar busca instantânea acento-insensível em todos os 2.865 parágrafos oficiais
     */

    const { FORBIDDEN_OBJECT_KEYS, sha256Hex } = __modules['security'];

    function normalizeTextForSearch(input) {
      return String(input || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    }

    function computeCanonicalCorpusDigestInput(corpus) {
      const parts = [];
      for (const docId of ['fidei-depositum', 'laetamur-magnopere']) {
        const doc = corpus.documents?.[docId];
        parts.push(`DOC:${docId}`);
        if (doc && Array.isArray(doc.paragraphs)) {
          for (const p of doc.paragraphs) {
            parts.push(String(p));
          }
        }
      }
      for (let n = 1; n <= 2865; n += 1) {
        const item = corpus.paragraphs?.[String(n)];
        parts.push(`P:${n}:${item?.heading || ''}:${item?.text || ''}`);
      }
      return parts.join('\n');
    }

    function normalizeCccPayload(raw, sourceLabel = './data/ccc-pt.json') {
      const emptyResult = {
        meta: {
          title: 'Catecismo da Igreja Católica',
          language: 'pt',
          edition: '',
          source: sourceLabel,
          licenseNotice: 'Copyright © Libreria Editrice Vaticana',
          hasFullText: false,
          sha256: '',
          sourceAuditNotes: [],
        },
        documents: {},
        paragraphs: {},
        paragraphCount: 0,
        hasFullText: false,
        integrityVerified: false,
        expectedSha256: '',
        verifiedSha256: '',
        sourceLabel,
        error: null,
      };

      if (!raw || typeof raw !== 'object') {
        return { ...emptyResult, error: 'Payload JSON inválido para o texto do Catecismo.' };
      }

      const paragraphs = {};
      const documents = {};

      function addParagraph(numRaw, entry) {
        const num = Number(numRaw);
        if (!Number.isInteger(num) || num < 1 || num > 2865) return;

        if (typeof entry === 'string') {
          const text = entry.trim();
          if (text) {
            paragraphs[String(num)] = { number: num, text, heading: null };
          }
          return;
        }

        if (entry && typeof entry === 'object') {
          const text = String(entry.text ?? entry.texto ?? entry.content ?? '').trim();
          if (!text) return;
          paragraphs[String(num)] = {
            number: num,
            text,
            heading:
              typeof entry.heading === 'string' && entry.heading.trim() ? entry.heading.trim() : null,
          };
        }
      }

      if (Array.isArray(raw)) {
        for (const item of raw) {
          if (item && typeof item === 'object') {
            addParagraph(item.number ?? item.id ?? item.numero, item);
          }
        }
      } else {
        if (raw.paragraphs && typeof raw.paragraphs === 'object') {
          if (Array.isArray(raw.paragraphs)) {
            for (const item of raw.paragraphs) {
              if (item && typeof item === 'object') {
                addParagraph(item.number ?? item.id ?? item.numero, item);
              }
            }
          } else {
            for (const [key, val] of Object.entries(raw.paragraphs)) {
              if (FORBIDDEN_OBJECT_KEYS.has(key)) continue;
              addParagraph(key, val);
            }
          }
        } else {
          for (const [key, val] of Object.entries(raw)) {
            if (FORBIDDEN_OBJECT_KEYS.has(key)) continue;
            if (/^\d+$/.test(key)) addParagraph(key, val);
          }
        }

        if (raw.documents && typeof raw.documents === 'object' && !Array.isArray(raw.documents)) {
          for (const [docId, doc] of Object.entries(raw.documents)) {
            if (FORBIDDEN_OBJECT_KEYS.has(docId) || !doc || typeof doc !== 'object') continue;
            documents[docId] = {
              title: typeof doc.title === 'string' ? doc.title : docId,
              author: typeof doc.author === 'string' ? doc.author : '',
              date: typeof doc.date === 'string' ? doc.date : '',
              officialUrl: typeof doc.officialUrl === 'string' ? doc.officialUrl : '',
              paragraphs: Array.isArray(doc.paragraphs)
                ? doc.paragraphs.map((p) => String(p).trim()).filter(Boolean)
                : [],
            };
          }
        }
      }

      const paragraphCount = Object.keys(paragraphs).length;
      const docParagraphsCount = Object.values(documents).reduce(
        (sum, doc) => sum + doc.paragraphs.length,
        0,
      );
      const hasFullText = paragraphCount > 0 || docParagraphsCount > 0;
      const rawMeta = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
      const metaSha = typeof rawMeta.sha256 === 'string' ? rawMeta.sha256.toLowerCase() : '';

      return {
        meta: {
          title: typeof rawMeta.title === 'string' ? rawMeta.title : emptyResult.meta.title,
          language: typeof rawMeta.language === 'string' ? rawMeta.language : 'pt',
          edition: typeof rawMeta.edition === 'string' ? rawMeta.edition : '',
          source: typeof rawMeta.source === 'string' ? rawMeta.source : sourceLabel,
          licenseNotice:
            typeof rawMeta.licenseNotice === 'string'
              ? rawMeta.licenseNotice
              : emptyResult.meta.licenseNotice,
          hasFullText,
          sha256: metaSha,
          sourceAuditNotes: Array.isArray(rawMeta.sourceAuditNotes)
            ? rawMeta.sourceAuditNotes.map(String)
            : [],
        },
        documents,
        paragraphs,
        paragraphCount,
        hasFullText,
        integrityVerified: false,
        expectedSha256: metaSha,
        verifiedSha256: '',
        sourceLabel,
        error: null,
      };
    }

    async function verifyCorpusSha256Async(corpus) {
      if (!corpus || !corpus.hasFullText || !corpus.expectedSha256) {
        return false;
      }
      const computed = await sha256Hex(computeCanonicalCorpusDigestInput(corpus));
      corpus.verifiedSha256 = computed;
      corpus.integrityVerified = computed === corpus.expectedSha256;
      return corpus.integrityVerified;
    }

    async function loadOfficialVaticanCorpus() {
      // 1) Prioriza bundle pré-carregado (funciona 100% em file:// sem CORS e instantaneamente em HTTPS)
      if (
        typeof globalThis !== 'undefined' &&
        globalThis.__CATECISMO365_CORPUS__ &&
        typeof globalThis.__CATECISMO365_CORPUS__ === 'object'
      ) {
        const corpus = normalizeCccPayload(globalThis.__CATECISMO365_CORPUS__, './data/ccc-pt.bundle.js');
        const bundledIntegrity = globalThis.__CATECISMO365_INTEGRITY__;
        if (
          bundledIntegrity &&
          typeof bundledIntegrity.sha256 === 'string' &&
          /^[0-9a-f]{64}$/i.test(bundledIntegrity.sha256)
        ) {
          corpus.expectedSha256 = bundledIntegrity.sha256.toLowerCase();
        }
        return corpus;
      }

      // 2) Fallback via fetch JSON (servidor HTTP/HTTPS quando carregado sem bundles)
      try {
        const [corpusRes, integrityRes] = await Promise.all([
          fetch('./data/ccc-pt.json', { headers: { Accept: 'application/json' }, cache: 'default' }),
          fetch('./data/ccc-pt.integrity.json', {
            headers: { Accept: 'application/json' },
            cache: 'no-cache',
          }).catch(() => null),
        ]);

        if (!corpusRes.ok) {
          throw new Error(`HTTP ${corpusRes.status} ao carregar ./data/ccc-pt.json`);
        }

        const payload = await corpusRes.json();
        const corpus = normalizeCccPayload(payload, './data/ccc-pt.json');

        if (integrityRes && integrityRes.ok) {
          try {
            const integrityJson = await integrityRes.json();
            if (typeof integrityJson?.sha256 === 'string' && /^[0-9a-f]{64}$/i.test(integrityJson.sha256)) {
              corpus.expectedSha256 = integrityJson.sha256.toLowerCase();
            }
          } catch {
            // Mantém meta.sha256
          }
        }

        return corpus;
      } catch (err) {
        return {
          meta: {
            title: 'Catecismo da Igreja Católica',
            language: 'pt',
            edition: '',
            source: './data/ccc-pt.json',
            licenseNotice: 'Copyright © Libreria Editrice Vaticana',
            hasFullText: false,
            sha256: '',
            sourceAuditNotes: [],
          },
          documents: {},
          paragraphs: {},
          paragraphCount: 0,
          hasFullText: false,
          integrityVerified: false,
          expectedSha256: '',
          verifiedSha256: '',
          sourceLabel: './data/ccc-pt.json',
          error: err instanceof Error ? err.message : 'Falha ao carregar o corpus oficial.',
        };
      }
    }

    function getDayParagraphs(corpus, dayEntry) {
      if (!corpus || !dayEntry) return [];
      if (dayEntry.documentId) {
        const doc = corpus.documents?.[dayEntry.documentId];
        if (!doc || !Array.isArray(doc.paragraphs)) return [];
        let inEndnotes = false;
        return doc.paragraphs.map((text, idx) => {
          const trimmed = String(text || '').trim();
          const isEndnoteHeader = /^\s*notas?\s*$/i.test(trimmed);
          if (isEndnoteHeader) {
            inEndnotes = true;
          }
          const isEndnote = inEndnotes || /^\s*\[\d{1,4}\]\s+/.test(trimmed);
          return {
            number: null,
            label: `Parágrafo ${idx + 1}`,
            heading: idx === 0 ? doc.title : null,
            text: trimmed,
            isEndnote,
            isEndnoteHeader,
          };
        });
      }

      if (!Number.isInteger(dayEntry.startParagraph) || !Number.isInteger(dayEntry.endParagraph)) {
        return [];
      }

      const list = [];
      for (let n = dayEntry.startParagraph; n <= dayEntry.endParagraph; n += 1) {
        const found = corpus.paragraphs?.[String(n)];
        if (found) {
          list.push({ ...found, isEndnote: false, isEndnoteHeader: false });
        }
      }
      return list;
    }

    function getSubstantiveDayParagraphs(corpus, dayEntry) {
      return getDayParagraphs(corpus, dayEntry).filter((p) => !p.isEndnote);
    }

    function searchFullTextCorpus(corpus, planDays, rawQuery, limit = 30) {
      const normQuery = normalizeTextForSearch(rawQuery);
      if (!corpus?.hasFullText || normQuery.length < 3) return [];

      const tokens = normQuery.split(/\s+/).filter((t) => t.length >= 2);
      if (tokens.length === 0) return [];

      const paragraphToDay = new Map();
      for (const d of planDays) {
        if (d.startParagraph === null || d.endParagraph === null) continue;
        for (let p = d.startParagraph; p <= d.endParagraph; p += 1) {
          paragraphToDay.set(p, d);
        }
      }

      const hits = [];
      for (let n = 1; n <= 2865; n += 1) {
        const item = corpus.paragraphs[String(n)];
        if (!item) continue;
        const normBody = normalizeTextForSearch(`${item.heading || ''} ${item.text}`);
        let matchedAll = true;
        for (const tk of tokens) {
          if (!normBody.includes(tk)) {
            matchedAll = false;
            break;
          }
        }
        if (!matchedAll) continue;

        const dayEntry = paragraphToDay.get(n);
        if (!dayEntry) continue;

        const normOnlyText = normalizeTextForSearch(item.text);
        const pos = normOnlyText.indexOf(tokens[0]);
        const startIdx = pos > 55 ? pos - 55 : 0;
        const rawSnippet = item.text.slice(startIdx, startIdx + 200).trim();
        const snippet = `${startIdx > 0 ? '…' : ''}${rawSnippet}${
          startIdx + 200 < item.text.length ? '…' : ''
        }`;

        hits.push({
          paragraph: n,
          dayEntry,
          heading: item.heading,
          snippet,
        });

        if (hits.length >= limit) break;
      }

      return hits;
    }

    __modules['ccc-service'] = { normalizeTextForSearch, computeCanonicalCorpusDigestInput, normalizeCccPayload, verifyCorpusSha256Async, loadOfficialVaticanCorpus, getDayParagraphs, getSubstantiveDayParagraphs, searchFullTextCorpus };
  })();

  // --- Módulo: js/speech.js ---
  (function module_speech() {
    /**
     * Motor de Leitura em Voz Humanizada com IA Neural HD (VITS / Piper ONNX WebAssembly)
     * e fallback gracioso para Web Speech API — inspirado no Lectio 365.
     *
     * Destaques:
     *  - Voz padrão: ✦ IA Neural: Faber HD (Português Brasil) — IA Neural HD (Offline após 1º uso)
     *  - Cache persistente local em OPFS + CacheStorage ('catecismo365-ai-voices-v1')
     *  - Pré-carregamento (prefetch) do próximo trecho em background para cadência contínua
     *  - Leitura estritamente substantiva do Catecismo: exclui notas finais, referências
     *    numéricas de rodapé "(12)", "(659)", "[1]", citações parentéticas "(Sl 119, 105)",
     *    "(Cf. ...)" e etapas externas (orações/reflexões/anotações pessoais)
     */

    const { ANDROID_NATIVE_VOICE_URI, isAndroidNativeApp, speakWithAndroidNativeTts, stopAndroidNativeTts } = __modules['android-bridge'];

    const AI_VITS_URI_PREFIX = 'ia-vits:';
    const DEFAULT_NEURAL_VOICE_URI = 'ia-vits:pt_BR-faber-medium';

    const ANDROID_NATIVE_VOICE_DESCRIPTOR = Object.freeze({
      voiceURI: ANDROID_NATIVE_VOICE_URI,
      name: 'Voz Nativa Android (Português Brasil · Offline)',
      lang: 'pt-BR',
      tier: 'enhanced',
      tierLabel: 'Voz Nativa Android (100% Offline)',
      score: 94,
      rateCompensation: 1.0,
      pitchCompensation: 1.0,
    });

    const VOICE_STYLE_ORDER = Object.freeze(['contemplative', 'natural', 'study']);

    const VOICE_STYLE_LABELS = Object.freeze({
      contemplative: 'Leitura Pausada',
      natural: 'Narrativa Natural',
      study: 'Estudo Fluido',
    });

    const VOICE_STYLE_DESCRIPTIONS = Object.freeze({
      contemplative: 'Cadência serena e pausada para meditação tranquila de cada parágrafo',
      natural: 'Ritmo orgânico e expressivo, equilibrado para leitura diária em voz alta',
      study: 'Dicção clara e dinâmica com pausas curtas para acompanhamento de estudo',
    });

    const VOICE_STYLE_SUBTITLES = Object.freeze({
      contemplative: 'Ritmo calmo e sereno',
      natural: 'Cadência humana',
      study: 'Ritmo ágil',
    });

    const STYLE_CONFIG = {
      contemplative: { rateFactor: 0.93, pauseFactor: 1.38 },
      natural: { rateFactor: 0.99, pauseFactor: 1.0 },
      study: { rateFactor: 1.07, pauseFactor: 0.68 },
    };

    const BUILTIN_NEURAL_AI_VOICES = Object.freeze([
      Object.freeze({
        voiceURI: 'ia-vits:pt_BR-faber-medium',
        name: '✦ IA Neural: Faber HD (Português Brasil)',
        lang: 'pt-BR',
        tier: 'neural',
        tierLabel: 'IA Neural HD (Offline após 1º uso)',
        score: 100,
        rateCompensation: 1.0,
        pitchCompensation: 1.0,
      }),
      Object.freeze({
        voiceURI: 'ia-vits:pt_BR-edresson-low',
        name: '✦ IA Neural: Edresson (Português Brasil)',
        lang: 'pt-BR',
        tier: 'neural',
        tierLabel: 'IA Neural (Offline após 1º uso)',
        score: 91,
        rateCompensation: 1.0,
        pitchCompensation: 1.0,
      }),
    ]);

    const NEURAL_VOICE_HINTS = [
      'natural',
      'neural',
      'wavenet',
      'chirp',
      'journey',
      'multilingual',
      'francisca',
      'antonio',
      'thalita',
      'giovanna',
      'donato',
      'leila',
      'julio',
      'raquel',
      'duarte',
      'humberto',
      'nicolau',
      'valerio',
      'yara',
    ];

    const ENHANCED_VOICE_HINTS = [
      'google português',
      'google portugues',
      'enhanced',
      'premium',
      'luciana',
      'felipe',
      'fernanda',
      'joana',
    ];

    const LEGACY_ROBOTIC_VOICE_HINTS = [
      'desktop',
      'espeak',
      'mbrola',
      'festival',
      'sapi',
      'eloquence',
      'microsoft maria',
      'microsoft daniel',
      'microsoft helia',
    ];

    const VITS_HF_BASE = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main';
    const VITS_ORT_WASM_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/';
    const VITS_PIPER_WASM_BASE =
      'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
    const VITS_PIPER_JS =
      'https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js/+esm';
    const VITS_ORT_JS = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/+esm';
    const VITS_CACHE_STORAGE_NAME = 'catecismo365-ai-voices-v1';
    const VITS_VOICE_PATHS = {
      'pt_BR-faber-medium': 'pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx',
      'pt_BR-edresson-low': 'pt/pt_BR/edresson/low/pt_BR-edresson-low.onnx',
    };

    function isBuiltinAiVoiceUri(voiceURI) {
      return typeof voiceURI === 'string' && voiceURI.startsWith(AI_VITS_URI_PREFIX);
    }

    function isSpeechSupported() {
      return (
        typeof window !== 'undefined' &&
        (isAndroidNativeApp() ||
          ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') ||
          typeof Audio === 'function')
      );
    }

    function rankPortugueseVoices(voices) {
      if (!Array.isArray(voices)) return [];
      const ranked = [];

      for (const voice of voices) {
        if (!voice || typeof voice.lang !== 'string') continue;
        const langLower = voice.lang.toLowerCase();
        if (!langLower.startsWith('pt')) continue;

        const nameLower = String(voice.name || '').toLowerCase();
        const isBr =
          langLower.includes('br') || nameLower.includes('brazil') || nameLower.includes('brasil');
        const isLegacyRobotic = LEGACY_ROBOTIC_VOICE_HINTS.some((hint) => nameLower.includes(hint));

        let tier = 'local';
        let tierLabel = 'Voz Local Offline';
        let score = isBr ? 48 : 42;
        let rateCompensation = 0.97;

        if (NEURAL_VOICE_HINTS.some((hint) => nameLower.includes(hint))) {
          tier = 'neural';
          tierLabel = 'Voz Neural Natural';
          score = isBr ? 95 : 86;
          if (
            nameLower.includes('francisca') ||
            nameLower.includes('antonio') ||
            nameLower.includes('thalita')
          ) {
            score += 3;
          }
          rateCompensation = 1.0;
        } else if (
          ENHANCED_VOICE_HINTS.some((hint) => nameLower.includes(hint)) ||
          (voice.localService === false && !isLegacyRobotic)
        ) {
          tier = 'enhanced';
          tierLabel = 'Voz Alta Qualidade';
          score = isBr ? 76 : 68;
          rateCompensation = 0.99;
        } else if (isLegacyRobotic) {
          tier = 'local';
          tierLabel = 'Voz Local (Básica)';
          score = isBr ? 28 : 24;
          rateCompensation = 0.96;
        }

        ranked.push({
          voiceURI: voice.voiceURI,
          name: voice.name,
          lang: voice.lang,
          tier,
          tierLabel,
          score,
          rateCompensation,
          pitchCompensation: 1.0,
        });
      }

      ranked.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
      return ranked;
    }

    function mergeWithBuiltinNeuralAiVoices(systemRanked = []) {
      const extras = isAndroidNativeApp() ? [ANDROID_NATIVE_VOICE_DESCRIPTOR] : [];
      const merged = [...BUILTIN_NEURAL_AI_VOICES, ...extras, ...systemRanked];
      merged.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
      return merged;
    }

    /**
     * Higieniza e humaniza o texto do Catecismo EXCLUSIVAMENTE para síntese vocal (pt-BR),
     * sem alterar o texto oficial exibido na tela nem o SHA-256 do corpus:
     *  - Remove números de notas de rodapé "(12)", "(659)", "[1]"
     *  - Remove citações bíblicas/bibliográficas parentéticas "(Sl 119, 105)", "(Cf. LG 11)"
     *  - Preserva parênteses explicativos substantivos de doutrina
     *  - Adapta grafias lusitanas pré-acordo para prosódia natural brasileira (Faber HD)
     */
    function humanizeCatechismTextForSpeech(rawText) {
      let text = String(rawText || '').trim();
      if (!text) return '';

      // Remove marcadores de supressão editorial ([...], (…))
      text = text.replace(/\[\s*(?:\.\.\.|…)\s*\]/g, ' ');
      text = text.replace(/\(\s*(?:\.\.\.|…)\s*\)/g, ' ');

      // Remove marcadores numéricos de notas de rodapé: (12), (659), (119)(120), [1], [5]
      text = text.replace(/\(\s*\d{1,4}\s*\)/g, '');
      text = text.replace(/\[\s*\d{1,4}\s*\]/g, '');

      // Remove notas remissivas parentéticas (Cf. ..., ver ..., cfr. ...)
      text = text.replace(/\(\s*(?:cf\.?|cfr\.?|ver)\s+[^()]{1,110}\)/gi, '');

      // Remove citações bíblicas parentéticas (ex.: "(Sl 119, 105)", "(1 Cor, 13, 12)", "(2 Cor 1, 20)")
      text = text.replace(
        /\(\s*(?:(?:[1-3]|I{1,3})\s*)?[A-ZÁÉÍÓÚ][a-záéíóú]{0,12}\.?,?\s+\d{1,3}\s*[,:.]\s*\d{1,3}[^()]{0,75}\)/g,
        '',
      );

      // Remove referências conciliares/magisteriais abreviadas parentéticas: (LG 11), (GS 22), (CIC § 123)
      text = text.replace(
        /\(\s*(?:LG|GS|DV|SC|UR|AA|PO|AG|CD|OT|GE|NA|DH|DS|CIC|AAS|PG|PL|DH|CCEO)\s+§?\s*\d+[^()]{0,65}\)/gi,
        '',
      );

      // Desembrulha parênteses explicativos substantivos sem apagar o conteúdo doutrinal
      text = text.replace(/\(([^()]{1,160})\)/g, ', $1, ');

      // Remove aspas angulares e colchetes residuais mantendo o texto interno
      text = text.replace(/[«»[\]]/g, '');

      // Normaliza travessões e quebras de linha em pausas naturais
      text = text.replace(/\n+/g, '. ');
      text = text.replace(/\s*[—–]\s*/g, ', ');

      // Expande abreviações tradicionais
      text = text.replace(
        /\bS\.\s+(Mateus|Marcos|Lucas|João|Paulo|Pedro|Tiago|Judas|Tomás|Agostinho|Irineu|Cirilo|Ambrósio|Basílio|Gregório|Atanásio|João Crisóstomo|Leão|Bento|Francisco|Inácio|Justino|Hilário)\b/g,
        'São $1',
      );
      text = text.replace(/\bSto\.\s+/g, 'Santo ');
      text = text.replace(/\bSta\.\s+/g, 'Santa ');
      text = text.replace(/\bcap\.\s*(\d+)/gi, 'capítulo $1');
      text = text.replace(/\bV\.\s*g\./gi, 'por exemplo');

      // Normaliza enclíticos reverenciais capitalizados ("servir-Se" -> "servir-se")
      text = text.replace(
        /([A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç]+)-(Se|Lhe|Lhes|Vos|Nos|Me|Te|Lo|La|Los|Las)\b/g,
        (_m, verb, pron) => `${verb}-${pron.toLowerCase()}`,
      );

      // Normaliza consoantes mudas lusitanas e grafias tradicionais apenas na voz pt-BR
      text = text
        .replace(/(^|[^A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç])(?:[ÁA]men|[ÁA]MEN)\b/g, '$1Amém')
        .replace(/\b([Aa])cç(ão|ões)\b/g, '$1ç$2')
        .replace(/\b([Aa])ct(o|os|ual|uais|ualmente|ividade|ividades|ivo|iva|ivos|ivas)\b/g, '$1t$2')
        .replace(/\b([Rr])ect(o|a|os|as|idão)\b/g, '$1et$2')
        .replace(/\b([Bb])aptis(mo|mos|mal|mais|ta|tas|tério)\b/g, '$1atis$2')
        .replace(/\b([Bb])aptiz([a-záéíóúâêôãõç]+)\b/g, '$1atiz$2')
        .replace(/\bEgipto\b/g, 'Egito')
        .replace(/(^|[^A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç])([Óó])ptim(o|a|os|as)\b/g, '$1$2tim$3')
        .replace(/\b([Aa])flicç(ão|ões)\b/g, '$1fliç$2')
        .replace(/\b([Vv])ictóri(a|as)\b/g, '$1itóri$2')
        .replace(/\b([Ee])xact(o|a|os|as|amente|idão)\b/g, '$1xat$2')
        .replace(/\b([Ss])ubtil(eza|ezas|mente)?\b/g, '$1util$2')
        .replace(/\b([Ss])umptuos(o|a|os|as|amente)\b/g, '$1untuos$2')
        .replace(/\b([Dd])irecç(ão|ões)\b/g, '$1ireç$2')
        .replace(/\b([Pp])rotecç(ão|ões)\b/g, '$1roteç$2')
        .replace(/\b([Ii])nstrucç(ão|ões)\b/g, '$1nstruç$2')
        .replace(/\b([Ee])lecç(ão|ões)\b/g, '$1leç$2')
        .replace(/\b([Cc])arácter\b/g, '$1aráter')
        .replace(/\b([Cc])ollectiv(o|a|os|as)\b/g, '$1oletiv$2')
        .replace(/\b([Aa])dopt([a-záéíóúâêôãõç]+)\b/g, '$1dot$2')
        .replace(/\b([Aa])dopç(ão|ões)\b/g, '$1doç$2')
        .replace(/\bhá-de\b/gi, 'há de')
        .replace(/\bhei-de\b/gi, 'hei de')
        .replace(/\bhão-de\b/gi, 'hão de');

      // Limpa pontuação duplicada e espaços
      text = text
        .replace(/;\s*/g, ', ')
        .replace(/\s+([,.:!?])/g, '$1')
        .replace(/,\s*,+/g, ', ')
        .replace(/([.!?:])\s*,/g, '$1')
        .replace(/,\s*([.!?])/g, '$1')
        .replace(/\.{2,}/g, '.')
        .replace(/\s{2,}/g, ' ')
        .replace(/^[,\s.]+/, '')
        .trim();

      if (!text) return '';
      if (!/[.!?:]$/.test(text)) {
        text = `${text}.`;
      }
      return text;
    }

    function humanizeCatechismHeadingForSpeech(heading) {
      let clean = String(heading || '').trim();
      if (!clean) return '';
      // Remove numeração romana seca no início para evitar leitura soletrada ("I V ponto")
      clean = clean.replace(/^(?:[IVXLC]{1,6}|[A-Z])\.\s+/i, '');
      clean = clean.replace(/^§\s*\d+\.?\s*/i, '');
      return humanizeCatechismTextForSpeech(clean);
    }

    function splitLongTextIntoBreathClauses(text, maxChars = 240) {
      if (text.length <= maxChars) return [text];
      const clauses = [];
      let remaining = text;

      while (remaining.length > maxChars) {
        const windowStr = remaining.slice(0, maxChars);
        const minCut = Math.floor(maxChars * 0.45);
        let cutIdx = -1;

        for (const sep of ['. ', '! ', '? ', ': ', ', ']) {
          const idx = windowStr.lastIndexOf(sep);
          if (idx >= minCut) {
            cutIdx = idx + sep.length;
            break;
          }
        }

        if (cutIdx === -1) {
          const spaceIdx = windowStr.lastIndexOf(' ');
          cutIdx = spaceIdx >= minCut ? spaceIdx + 1 : maxChars;
        }

        const piece = remaining.slice(0, cutIdx).trim();
        if (piece) clauses.push(piece);
        remaining = remaining.slice(cutIdx).trim();
      }

      if (remaining) clauses.push(remaining);
      return clauses;
    }

    function computePauseMs(spokenText, isEndOfParagraph, pauseFactor) {
      let base = 210;
      if (/[?!]$/.test(spokenText)) {
        base = 460;
      } else if (/\.$/.test(spokenText)) {
        base = isEndOfParagraph ? 420 : 280;
      } else if (/:$/.test(spokenText)) {
        base = 270;
      }
      return Math.round(base * pauseFactor);
    }

    /**
     * Constrói a fila prosódica lendo EXCLUSIVAMENTE o texto substantivo do Catecismo
     * (sem orações externas, sem reflexões guiadas, sem anotações pessoais, sem notas ao final
     * e sem marcadores numéricos de notas de rodapé).
     */
    function buildSubstantiveCatechismSpeechQueue(
      dayEntry,
      paragraphs,
      { baseRate = 1.0, style = 'natural', startFromIndex = 0 } = {},
    ) {
      const cfg = STYLE_CONFIG[style] || STYLE_CONFIG.natural;
      const clampedBase = Math.min(1.45, Math.max(0.7, Number(baseRate) || 1.0));
      const safeStart = Math.max(0, Math.trunc(startFromIndex || 0));
      const list = Array.isArray(paragraphs) ? paragraphs : [];
      const queue = [];

      if (safeStart === 0 && dayEntry) {
        const announcement = dayEntry.documentId
          ? `${humanizeCatechismTextForSpeech(dayEntry.pdfLabel || dayEntry.section)}`
          : `Catecismo da Igreja Católica. Parágrafos ${dayEntry.startParagraph} a ${dayEntry.endParagraph}.`;
        queue.push({
          index: 0,
          paraIndex: null,
          paraNumber: null,
          label: dayEntry.documentId ? dayEntry.pdfLabel : `Catecismo ${dayEntry.rangeLabel}`,
          spokenText: announcement,
          rate: Math.min(1.45, Math.max(0.75, Math.round(clampedBase * cfg.rateFactor * 0.97 * 100) / 100)),
          pitch: 1.0,
          pauseAfterMs: Math.round(680 * cfg.pauseFactor),
        });
      }

      let reachedEndnotes = false;
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i];
        if (!p) continue;
        const rawTrimmed = String(p.text || '').trim();

        // Interrompe imediatamente se atingir bloco de "Notas" ou nota bibliográfica final
        if (p.isEndnote || /^\s*notas?\s*$/i.test(rawTrimmed)) {
          reachedEndnotes = true;
          break;
        }
        if (reachedEndnotes || /^\s*\[\d{1,4}\]\s+/.test(rawTrimmed)) {
          continue;
        }
        if (i < safeStart) continue;

        // Pula título duplicado já anunciado no cabeçalho do documento no índice 0
        if (p.heading && !(dayEntry?.documentId && i === 0)) {
          const spokenHeading = humanizeCatechismHeadingForSpeech(p.heading);
          if (spokenHeading) {
            queue.push({
              index: queue.length,
              paraIndex: i,
              paraNumber: p.number ?? null,
              label: p.number ? `§ ${p.number}` : p.label || `Bloco ${i + 1}`,
              spokenText: spokenHeading,
              rate: Math.min(1.45, Math.max(0.75, Math.round(clampedBase * cfg.rateFactor * 0.96 * 100) / 100)),
              pitch: 1.0,
              pauseAfterMs: Math.round(480 * cfg.pauseFactor),
            });
          }
        }

        const humanized = humanizeCatechismTextForSpeech(rawTrimmed);
        if (!humanized) continue;

        const clauses = splitLongTextIntoBreathClauses(humanized, 240);
        for (let cIdx = 0; cIdx < clauses.length; cIdx += 1) {
          const clause = clauses[cIdx];
          if (!clause) continue;
          const isLastClause = cIdx === clauses.length - 1;
          const isExpressive = /[?!:]/.test(clause) || rawTrimmed.includes('«');
          const segRate =
            Math.round(clampedBase * cfg.rateFactor * (isExpressive ? 0.99 : 1.0) * 100) / 100;

          queue.push({
            index: queue.length,
            paraIndex: i,
            paraNumber: p.number ?? null,
            label: p.number ? `§ ${p.number}` : p.label || `Trecho ${i + 1}`,
            spokenText: clause,
            rate: Math.min(1.45, Math.max(0.75, segRate)),
            pitch: 1.0,
            pauseAfterMs: computePauseMs(clause, isLastClause, cfg.pauseFactor),
          });
        }
      }

      return queue;
    }

    function encodePcmFloatToWav(samples, sampleRate) {
      const numSamples = samples.length;
      const headerBytes = 44;
      const view = new DataView(new ArrayBuffer(numSamples * 2 + headerBytes));
      view.setUint32(0, 1179011410, true); // RIFF
      view.setUint32(4, view.buffer.byteLength - 8, true);
      view.setUint32(8, 1163280727, true); // WAVE
      view.setUint32(12, 544501094, true); // fmt
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true); // PCM
      view.setUint16(22, 1, true); // mono
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      view.setUint32(36, 1635017060, true); // data
      view.setUint32(40, numSamples * 2, true);
      let offset = headerBytes;
      for (let i = 0; i < numSamples; i += 1) {
        const s = samples[i];
        if (s >= 1) view.setInt16(offset, 32767, true);
        else if (s <= -1) view.setInt16(offset, -32768, true);
        else view.setInt16(offset, (s * 32768) | 0, true);
        offset += 2;
      }
      return view.buffer;
    }

    function createSpeechController({ onStateChange, onVoicesChange, onFallbackNotice } = {}) {
      const supported = isSpeechSupported();
      let rawVoicesByURI = new Map();
      let rankedVoices = [...BUILTIN_NEURAL_AI_VOICES];
      let queue = [];
      let cursor = 0;
      let status = 'idle'; // idle | speaking | paused
      let activeSegmentLabel = '';
      let activeParaIndex = null;
      let activeParaNumber = null;
      let loadingStatus = '';
      let sessionToken = 0;
      let stepTimer = null;
      let audioEl = null;
      let audioUrl = null;
      let rate = 1.0;
      let voiceStyle = 'natural';
      let preferredVoiceURI = DEFAULT_NEURAL_VOICE_URI;

      let vitsPiperMod = null;
      let vitsOrtMod = null;
      const vitsSessionCache = new Map();
      const vitsPrefetchMap = new Map();

      function getSelectedVoice() {
        if (rankedVoices.length === 0) return BUILTIN_NEURAL_AI_VOICES[0];
        if (preferredVoiceURI) {
          const exact = rankedVoices.find((v) => v.voiceURI === preferredVoiceURI);
          if (exact) return exact;
        }
        return rankedVoices[0];
      }

      function getBestSystemFallbackVoice() {
        for (const v of rankedVoices) {
          if (!isBuiltinAiVoiceUri(v.voiceURI) && rawVoicesByURI.has(v.voiceURI)) {
            return v;
          }
        }
        return null;
      }

      function notify() {
        if (typeof onStateChange === 'function') {
          onStateChange({
            supported,
            status,
            activeSegmentLabel,
            activeParaIndex,
            activeParaNumber,
            loadingStatus,
            currentIndex: cursor,
            totalSegments: queue.length,
            selectedVoice: getSelectedVoice(),
            voiceStyle,
          });
        }
      }

      function refreshVoices(emitCallback = true) {
        const byUri = new Map();
        const descriptors = [];
        if (
          typeof window !== 'undefined' &&
          window.speechSynthesis &&
          typeof window.speechSynthesis.getVoices === 'function'
        ) {
          try {
            const rawList = window.speechSynthesis.getVoices() || [];
            for (const v of rawList) {
              byUri.set(v.voiceURI, v);
              descriptors.push({
                voiceURI: v.voiceURI,
                name: v.name,
                lang: v.lang,
                localService: v.localService,
              });
            }
          } catch {
            // Ignora erro em WebViews restritas
          }
        }
        rawVoicesByURI = byUri;
        const systemRanked = rankPortugueseVoices(descriptors);
        rankedVoices = mergeWithBuiltinNeuralAiVoices(systemRanked);
        if (emitCallback && typeof onVoicesChange === 'function') {
          onVoicesChange(rankedVoices);
        }
      }

      if (typeof window !== 'undefined' && window.speechSynthesis) {
        // Carrega vozes iniciais sem disparar callback síncrono antes do retorno do controlador (evita TDZ)
        refreshVoices(false);
        if (typeof window.speechSynthesis.addEventListener === 'function') {
          window.speechSynthesis.addEventListener('voiceschanged', () => refreshVoices(true));
        } else {
          window.speechSynthesis.onvoiceschanged = () => refreshVoices(true);
        }
      }

      function clearStepTimer() {
        if (stepTimer !== null) {
          clearTimeout(stepTimer);
          stepTimer = null;
        }
      }

      function releaseAudio() {
        if (audioEl) {
          try {
            audioEl.onended = null;
            audioEl.onerror = null;
            audioEl.pause();
            audioEl.src = '';
          } catch {
            // Ignora
          }
          audioEl = null;
        }
        if (audioUrl) {
          try {
            if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
              URL.revokeObjectURL(audioUrl);
            }
          } catch {
            // Ignora
          }
          audioUrl = null;
        }
      }

      async function readCachedVitsFile(url) {
        const fileName = url.split('/').pop();
        if (
          typeof navigator !== 'undefined' &&
          navigator.storage &&
          typeof navigator.storage.getDirectory === 'function'
        ) {
          try {
            const rootDir = await navigator.storage.getDirectory();
            const dir = await rootDir.getDirectoryHandle('piper', { create: true });
            const fh = await dir.getFileHandle(fileName);
            const file = await fh.getFile();
            if (file && file.size > 0) return file;
          } catch {
            // Continua para CacheStorage
          }
        }
        if (typeof caches !== 'undefined' && typeof caches.open === 'function') {
          try {
            const cache = await caches.open(VITS_CACHE_STORAGE_NAME);
            const matched = await cache.match(url);
            if (matched) return await matched.blob();
          } catch {
            // Continua para rede
          }
        }
        return null;
      }

      async function writeCachedVitsFile(url, blob) {
        const fileName = url.split('/').pop();
        if (
          typeof navigator !== 'undefined' &&
          navigator.storage &&
          typeof navigator.storage.getDirectory === 'function'
        ) {
          try {
            const rootDir = await navigator.storage.getDirectory();
            const dir = await rootDir.getDirectoryHandle('piper', { create: true });
            const fh = await dir.getFileHandle(fileName, { create: true });
            if (typeof fh.createWritable === 'function') {
              const writable = await fh.createWritable();
              await writable.write(blob);
              await writable.close();
              return;
            }
          } catch {
            // Continua para CacheStorage
          }
        }
        if (typeof caches !== 'undefined' && typeof caches.open === 'function') {
          try {
            const cache = await caches.open(VITS_CACHE_STORAGE_NAME);
            await cache.put(
              url,
              new Response(blob, {
                headers: { 'Content-Type': blob.type || 'application/octet-stream' },
              }),
            );
          } catch {
            // Ignora
          }
        }
      }

      async function fetchVitsAssetWithCache(url, onProgress) {
        const cached = await readCachedVitsFile(url);
        if (cached) return cached;
        if (typeof fetch !== 'function') {
          throw new Error('Fetch indisponível para carregar modelo neural.');
        }
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`Falha ao baixar voz neural IA (${res.status}).`);
        }
        const total = Number(res.headers ? res.headers.get('Content-Length') || 0 : 0);
        const reader =
          res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
        let blob;
        if (reader) {
          const chunks = [];
          let loaded = 0;
          while (true) {
            const step = await reader.read();
            if (step.done) break;
            if (step.value) {
              chunks.push(step.value);
              loaded += step.value.length;
              if (typeof onProgress === 'function') {
                onProgress(loaded, total);
              }
            }
          }
          blob = new Blob(chunks, {
            type: (res.headers && res.headers.get('Content-Type')) || 'application/octet-stream',
          });
        } else {
          blob = await res.blob();
        }
        await writeCachedVitsFile(url, blob);
        return blob;
      }

      async function ensureVitsModelSession(voiceId, onStatus) {
        if (vitsSessionCache.has(voiceId)) {
          return vitsSessionCache.get(voiceId);
        }
        const relPath = VITS_VOICE_PATHS[voiceId];
        if (!relPath) {
          throw new Error(`Modelo de IA Neural desconhecido: ${voiceId}`);
        }

        if (typeof onStatus === 'function') {
          onStatus('Inicializando motor de IA Neural (1º uso salva offline)…');
        }
        if (!vitsPiperMod) {
          vitsPiperMod = await import(VITS_PIPER_JS);
        }
        if (!vitsOrtMod) {
          vitsOrtMod = await import(VITS_ORT_JS);
        }
        vitsOrtMod.env.allowLocalModels = false;
        vitsOrtMod.env.wasm.numThreads = 1;
        vitsOrtMod.env.wasm.wasmPaths = VITS_ORT_WASM_BASE;

        const cfgBlob = await fetchVitsAssetWithCache(`${VITS_HF_BASE}/${relPath}.json`);
        const config = JSON.parse(await cfgBlob.text());

        let lastPct = -1;
        const modelBlob = await fetchVitsAssetWithCache(
          `${VITS_HF_BASE}/${relPath}`,
          (loaded, total) => {
            if (typeof onStatus !== 'function') return;
            if (total > 0) {
              const pct = Math.min(100, Math.round((loaded / total) * 100));
              if (pct !== lastPct) {
                lastPct = pct;
                onStatus(`Baixando voz IA Neural para uso offline (${pct}%)…`);
              }
            } else {
              const mb = (loaded / 1048576).toFixed(1);
              onStatus(`Baixando voz IA Neural (${mb} MB)…`);
            }
          },
        );

        if (typeof onStatus === 'function') {
          onStatus('Preparando rede neural em memória…');
        }
        const modelBuffer = await modelBlob.arrayBuffer();
        const session = await vitsOrtMod.InferenceSession.create(modelBuffer);
        const entry = { session, config };
        vitsSessionCache.set(voiceId, entry);
        return entry;
      }

      async function synthesizeVitsSegmentWav(voiceId, spokenText, segRate, onStatus) {
        const { session, config } = await ensureVitsModelSession(voiceId, onStatus);
        let phonemeIds = null;
        const phonemizer = await vitsPiperMod.createPiperPhonemize({
          print: (line) => {
            try {
              const parsed = JSON.parse(line);
              if (parsed && Array.isArray(parsed.phoneme_ids) && parsed.phoneme_ids.length > 0) {
                phonemeIds = parsed.phoneme_ids;
              }
            } catch {
              // Ignora linhas não-JSON
            }
          },
          printErr: () => {},
          locateFile: (file) =>
            file.endsWith('.wasm')
              ? `${VITS_PIPER_WASM_BASE}.wasm`
              : file.endsWith('.data')
                ? `${VITS_PIPER_WASM_BASE}.data`
                : file,
        });
        phonemizer.callMain([
          '-l',
          (config.espeak && config.espeak.voice) || 'pt-br',
          '--input',
          JSON.stringify([{ text: spokenText.trim() }]),
          '--espeak_data',
          '/espeak-ng-data',
        ]);
        if (!phonemeIds || phonemeIds.length === 0) {
          throw new Error('Fonemização neural vazia.');
        }

        const noiseScale =
          config.inference && typeof config.inference.noise_scale === 'number'
            ? config.inference.noise_scale
            : 0.667;
        const baseLengthScale =
          config.inference && typeof config.inference.length_scale === 'number'
            ? config.inference.length_scale
            : 1.0;
        const noiseW =
          config.inference && typeof config.inference.noise_w === 'number'
            ? config.inference.noise_w
            : 0.8;
        const clampedRate = Math.min(1.45, Math.max(0.75, segRate || 1.0));
        const effectiveLengthScale = baseLengthScale / clampedRate;

        const feeds = {
          input: new vitsOrtMod.Tensor('int64', phonemeIds, [1, phonemeIds.length]),
          input_lengths: new vitsOrtMod.Tensor('int64', [phonemeIds.length]),
          scales: new vitsOrtMod.Tensor('float32', [noiseScale, effectiveLengthScale, noiseW]),
        };
        if (config.speaker_id_map && Object.keys(config.speaker_id_map).length > 0) {
          feeds.sid = new vitsOrtMod.Tensor('int64', [0]);
        }
        const results = await session.run(feeds);
        const pcmData = results && results.output ? results.output.data : null;
        if (!pcmData || pcmData.length === 0) {
          throw new Error('Áudio neural vazio.');
        }
        const sampleRate = (config.audio && config.audio.sample_rate) || 22050;
        return new Blob([encodePcmFloatToWav(pcmData, sampleRate)], { type: 'audio/wav' });
      }

      function triggerVitsPrefetch(voiceId, nextIdx) {
        if (nextIdx >= queue.length) return;
        const nextSeg = queue[nextIdx];
        if (!nextSeg) return;
        const key = `${voiceId}|${nextIdx}|${nextSeg.rate}`;
        if (vitsPrefetchMap.has(key)) return;
        if (vitsPrefetchMap.size >= 2) {
          const oldest = vitsPrefetchMap.keys().next().value;
          if (oldest !== undefined) vitsPrefetchMap.delete(oldest);
        }
        const p = synthesizeVitsSegmentWav(voiceId, nextSeg.spokenText, nextSeg.rate).catch(() => null);
        vitsPrefetchMap.set(key, p);
      }

      function scheduleNextSegment(token, pauseAfterMs) {
        if (token !== sessionToken) return;
        cursor += 1;
        if (cursor >= queue.length) {
          stop();
          return;
        }
        stepTimer = setTimeout(() => {
          stepTimer = null;
          void speakCurrentSegment(token);
        }, Math.max(60, pauseAfterMs || 240));
      }

      function speakSegmentWithAndroidNativeTts(token, seg) {
        const started = speakWithAndroidNativeTts(
          seg.spokenText,
          { rate: Math.min(1.45, Math.max(0.75, seg.rate || rate)), pitch: 1.0 },
          {
            onEnd: () => {
              if (token !== sessionToken) return;
              scheduleNextSegment(token, seg.pauseAfterMs);
            },
            onError: () => {
              if (token !== sessionToken) return;
              stop();
            },
          },
        );
        if (!started) {
          stop();
          if (typeof onFallbackNotice === 'function') {
            onFallbackNotice('Voz nativa do Android indisponível neste dispositivo.');
          }
        }
      }

      function speakSegmentWithSystemVoice(token, seg, rankedVoice) {
        if (rankedVoice && rankedVoice.voiceURI === ANDROID_NATIVE_VOICE_URI && isAndroidNativeApp()) {
          speakSegmentWithAndroidNativeTts(token, seg);
          return;
        }
        if (
          typeof window === 'undefined' ||
          !window.speechSynthesis ||
          typeof window.SpeechSynthesisUtterance !== 'function'
        ) {
          if (isAndroidNativeApp()) {
            speakSegmentWithAndroidNativeTts(token, seg);
            return;
          }
          stop();
          if (typeof onFallbackNotice === 'function') {
            onFallbackNotice('Síntese de voz indisponível neste navegador.');
          }
          return;
        }

        const rawVoice = rankedVoice ? rawVoicesByURI.get(rankedVoice.voiceURI) : null;
        const rateComp = rankedVoice ? rankedVoice.rateCompensation : 0.97;

        const utter = new window.SpeechSynthesisUtterance(seg.spokenText);
        utter.lang = rankedVoice ? rankedVoice.lang : 'pt-BR';
        if (rawVoice) utter.voice = rawVoice;
        utter.rate = Math.min(1.45, Math.max(0.75, (seg.rate || rate) * rateComp));
        // pitch = 1.0 estritamente para evitar distorção metálica de DSP
        utter.pitch = 1.0;

        utter.onend = () => {
          if (token !== sessionToken) return;
          scheduleNextSegment(token, seg.pauseAfterMs);
        };
        utter.onerror = (event) => {
          if (token !== sessionToken) return;
          if (event && (event.error === 'canceled' || event.error === 'interrupted')) return;
          stop();
        };

        try {
          window.speechSynthesis.speak(utter);
        } catch {
          stop();
        }
      }

      async function playAudioBlobForSegment(token, seg, wavBlob, onStarted) {
        if (token !== sessionToken) return;
        if (
          typeof Audio !== 'function' ||
          typeof URL === 'undefined' ||
          typeof URL.createObjectURL !== 'function'
        ) {
          throw new Error('Reprodutor HTMLAudioElement indisponível.');
        }
        releaseAudio();
        const url = URL.createObjectURL(wavBlob);
        const audio = new Audio(url);
        audioEl = audio;
        audioUrl = url;

        audio.onended = () => {
          releaseAudio();
          scheduleNextSegment(token, seg.pauseAfterMs);
        };
        audio.onerror = () => {
          if (token !== sessionToken) return;
          releaseAudio();
          stop();
        };

        if (typeof onStarted === 'function') onStarted();
        await audio.play();
      }

      async function speakCurrentSegment(token) {
        if (token !== sessionToken) return;
        const seg = queue[cursor];
        if (!seg) {
          stop();
          return;
        }

        status = 'speaking';
        activeSegmentLabel = seg.label || '';
        activeParaIndex = Number.isInteger(seg.paraIndex) ? seg.paraIndex : null;
        activeParaNumber = Number.isInteger(seg.paraNumber) ? seg.paraNumber : null;
        notify();

        const selected = getSelectedVoice();
        if (selected && isBuiltinAiVoiceUri(selected.voiceURI)) {
          const voiceId = selected.voiceURI.slice(AI_VITS_URI_PREFIX.length);
          try {
            const cacheKey = `${voiceId}|${cursor}|${seg.rate}`;
            let wavBlob = null;
            if (vitsPrefetchMap.has(cacheKey)) {
              wavBlob = await vitsPrefetchMap.get(cacheKey);
              vitsPrefetchMap.delete(cacheKey);
            }
            if (!wavBlob) {
              wavBlob = await synthesizeVitsSegmentWav(voiceId, seg.spokenText, seg.rate, (msg) => {
                if (token !== sessionToken) return;
                loadingStatus = msg;
                notify();
              });
            }
            if (token !== sessionToken) return;
            loadingStatus = '';
            notify();
            await playAudioBlobForSegment(token, seg, wavBlob, () => {
              triggerVitsPrefetch(voiceId, cursor + 1);
            });
            return;
          } catch {
            if (token !== sessionToken) return;
            loadingStatus = '';
            const fallbackVoice = getBestSystemFallbackVoice();
            const hasWebSpeech =
              typeof window !== 'undefined' &&
              Boolean(window.speechSynthesis) &&
              typeof window.SpeechSynthesisUtterance === 'function';
            if (isAndroidNativeApp()) {
              if (typeof onFallbackNotice === 'function') {
                onFallbackNotice(
                  'Usando a Voz Nativa Offline do Android enquanto a voz IA Neural está sem conexão.',
                );
              }
              notify();
              speakSegmentWithAndroidNativeTts(token, seg);
              return;
            }
            if (hasWebSpeech) {
              if (typeof onFallbackNotice === 'function') {
                onFallbackNotice(
                  'Voz IA Neural offline indisponível neste modo/rede; usando locutor do dispositivo.',
                );
              }
              notify();
              speakSegmentWithSystemVoice(token, seg, fallbackVoice);
              return;
            }
            stop();
            if (typeof onFallbackNotice === 'function') {
              onFallbackNotice(
                'Conecte-se à internet uma primeira vez (via servidor/GitHub Pages) para baixar a voz IA Neural offline.',
              );
            }
            return;
          }
        }

        speakSegmentWithSystemVoice(token, seg, selected);
      }

      function stop() {
        sessionToken += 1;
        clearStepTimer();
        releaseAudio();
        vitsPrefetchMap.clear();
        if (isAndroidNativeApp()) {
          stopAndroidNativeTts();
        }
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignora
          }
        }
        queue = [];
        cursor = 0;
        status = 'idle';
        activeSegmentLabel = '';
        activeParaIndex = null;
        activeParaNumber = null;
        loadingStatus = '';
        notify();
      }

      function playQueue(segments) {
        if (!supported || !Array.isArray(segments) || segments.length === 0) {
          return false;
        }
        refreshVoices(false);
        stop();
        queue = segments
          .map((s, idx) => ({
            index: idx,
            paraIndex: Number.isInteger(s?.paraIndex) ? s.paraIndex : null,
            paraNumber: Number.isInteger(s?.paraNumber) ? s.paraNumber : null,
            label: s?.label || '',
            spokenText: String(s?.spokenText ?? s?.text ?? '').trim(),
            rate: Number.isFinite(s?.rate) ? s.rate : rate,
            pitch: 1.0,
            pauseAfterMs: Number.isFinite(s?.pauseAfterMs) ? s.pauseAfterMs : 300,
          }))
          .filter((s) => s.spokenText.length > 0);

        if (queue.length === 0) return false;
        sessionToken += 1;
        cursor = 0;
        status = 'speaking';
        void speakCurrentSegment(sessionToken);
        return true;
      }

      function pause() {
        if (status !== 'speaking') return;
        clearStepTimer();
        if (audioEl && !audioEl.paused) {
          try {
            audioEl.pause();
          } catch {
            // Ignora
          }
          status = 'paused';
          loadingStatus = '';
          notify();
          return;
        }
        sessionToken += 1;
        releaseAudio();
        if (isAndroidNativeApp()) {
          stopAndroidNativeTts();
        }
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignora
          }
        }
        status = 'paused';
        loadingStatus = '';
        notify();
      }

      function resume() {
        if (status !== 'paused' || queue.length === 0) return;
        if (audioEl && audioEl.paused && audioEl.src) {
          status = 'speaking';
          notify();
          try {
            const playPromise = audioEl.play();
            if (playPromise && typeof playPromise.catch === 'function') {
              playPromise.catch(() => {
                sessionToken += 1;
                releaseAudio();
                void speakCurrentSegment(sessionToken);
              });
            }
            return;
          } catch {
            // Recai para re-síntese do segmento atual
          }
        }
        sessionToken += 1;
        status = 'speaking';
        notify();
        void speakCurrentSegment(sessionToken);
      }

      function stepSegment(delta) {
        if (queue.length === 0) return;
        const nextIdx = Math.min(queue.length - 1, Math.max(0, cursor + delta));
        sessionToken += 1;
        clearStepTimer();
        releaseAudio();
        if (isAndroidNativeApp()) {
          stopAndroidNativeTts();
        }
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignora
          }
        }
        cursor = nextIdx;
        status = 'speaking';
        loadingStatus = '';
        void speakCurrentSegment(sessionToken);
      }

      function setOptions({ speechRate, voiceURI, voiceStyle: nextStyle } = {}) {
        if (typeof speechRate === 'number' && Number.isFinite(speechRate)) {
          rate = Math.min(1.5, Math.max(0.7, speechRate));
        }
        if (typeof voiceURI === 'string' && voiceURI.trim()) {
          preferredVoiceURI = voiceURI.trim();
        }
        if (typeof nextStyle === 'string' && STYLE_CONFIG[nextStyle]) {
          voiceStyle = nextStyle;
        }
      }

      return {
        supported,
        getVoices: () => rankedVoices,
        getSelectedVoice,
        getStatus: () => ({
          supported,
          status,
          activeSegmentLabel,
          activeParaIndex,
          activeParaNumber,
          loadingStatus,
          currentIndex: cursor,
          totalSegments: queue.length,
          selectedVoice: getSelectedVoice(),
          voiceStyle,
        }),
        playQueue,
        play: playQueue,
        pause,
        resume,
        stop,
        stepSegment,
        setOptions,
      };
    }

    __modules['speech'] = { isBuiltinAiVoiceUri, isSpeechSupported, rankPortugueseVoices, mergeWithBuiltinNeuralAiVoices, humanizeCatechismTextForSpeech, humanizeCatechismHeadingForSpeech, buildSubstantiveCatechismSpeechQueue, createSpeechController, AI_VITS_URI_PREFIX, DEFAULT_NEURAL_VOICE_URI, VOICE_STYLE_ORDER, VOICE_STYLE_LABELS, VOICE_STYLE_DESCRIPTIONS, VOICE_STYLE_SUBTITLES, BUILTIN_NEURAL_AI_VOICES };
  })();

  // --- Módulo: js/gamification.js ---
  (function module_gamification() {
    /**
     * Motor de Gamificação Catequética — Catecismo 365
     *
     * Responsabilidades:
     *  - Ofensiva Diária (dias consecutivos com tolerância configurável e marcos de perseverança)
     *  - Faixa Semanal de Chamas (últimos 7 dias)
     *  - 8 Níveis Catequéticos & Pontos de Sabedoria (XP)
     *  - 12 Medalhas / Conquistas desbloqueáveis ao longo dos 365 dias e dos 4 Pilares
     *  - Mensagens motivacionais e citações fiéis do Catecismo da Igreja Católica
     */

    const { getLocalDateKey } = __modules['storage'];

    const STREAK_MILESTONES = Object.freeze([1, 3, 7, 14, 21, 30, 60, 90, 180, 365]);

    const CATECHETICAL_LEVELS = Object.freeze([
      Object.freeze({ level: 1, title: 'Catecúmeno', minDays: 0, iconKey: 'sprout', emblem: 'I' }),
      Object.freeze({ level: 2, title: 'Neófito na Fé', minDays: 3, iconKey: 'candle', emblem: 'II' }),
      Object.freeze({ level: 3, title: 'Discípulo da Verdade', minDays: 10, iconKey: 'book', emblem: 'III' }),
      Object.freeze({ level: 4, title: 'Peregrino da Tradição', minDays: 30, iconKey: 'dove', emblem: 'IV' }),
      Object.freeze({ level: 5, title: 'Sentinela do Credo', minDays: 75, iconKey: 'shield', emblem: 'V' }),
      Object.freeze({ level: 6, title: 'Guardião dos Sacramentos', minDays: 150, iconKey: 'chalice', emblem: 'VI' }),
      Object.freeze({ level: 7, title: 'Mestre da Catequese', minDays: 250, iconKey: 'cross', emblem: 'VII' }),
      Object.freeze({ level: 8, title: 'Doctor Fidei · Coroa 365', minDays: 365, iconKey: 'crown', emblem: 'VIII' }),
    ]);

    const CATECHISM_QUOTES = Object.freeze([
      Object.freeze({
        ref: 'CIC § 1',
        text: 'Deus, infinitamente perfeito e bem-aventurado em Si mesmo, num desígnio de pura bondade, criou livremente o homem para o tornar participante da sua vida bem-aventurada.',
      }),
      Object.freeze({
        ref: 'CIC § 27',
        text: 'O desejo de Deus está inscrito no coração do homem, já que o homem é criado por Deus e para Deus; e Deus não cessa de atrair o homem a Si.',
      }),
      Object.freeze({
        ref: 'CIC § 184',
        text: 'A fé é um antegozo do conhecimento que nos tornará felizes na vida futura.',
      }),
      Object.freeze({
        ref: 'CIC § 426',
        text: 'No centro da catequese encontramos essencialmente uma Pessoa, a de Jesus de Nazaré, Filho único do Pai.',
      }),
      Object.freeze({
        ref: 'CIC § 1324',
        text: 'A Eucaristia é fonte e cume de toda a vida cristã.',
      }),
      Object.freeze({
        ref: 'CIC § 2082',
        text: 'Aquilo que Deus manda, Ele o torna possível pela sua graça.',
      }),
      Object.freeze({
        ref: 'CIC § 2558',
        text: 'Grande é o mistério da fé. A Igreja professa-o no Símbolo dos Apóstolos e celebra-o na liturgia sacramental, para que a vida dos fiéis se conforme com Cristo no Espírito Santo.',
      }),
      Object.freeze({
        ref: 'CIC § 2758',
        text: 'A oração da «Hora» de Jesus, justamente chamada «oração sacerdotal», recapitula toda a economia da criação e da salvação.',
      }),
    ]);

    function countRangeDone(completedDays, startDay, endDay) {
      let done = 0;
      for (let d = startDay; d <= endDay; d += 1) {
        if (completedDays[String(d)]) done += 1;
      }
      return done;
    }

    const CATECHISM_ACHIEVEMENTS = Object.freeze([
      Object.freeze({
        id: 'first-flame',
        iconKey: 'flame',
        title: 'Primeira Chama',
        description: 'Concluiu o 1º dia da jornada no Catecismo.',
        isUnlocked: (ctx) => ctx.completedDaysCount >= 1,
      }),
      Object.freeze({
        id: 'streak-3',
        iconKey: 'candle',
        title: 'Tríduo de Constância',
        description: 'Alcançou 3 dias seguidos de ofensiva.',
        isUnlocked: (ctx) => ctx.bestStreak >= 3 || ctx.currentStreak >= 3,
      }),
      Object.freeze({
        id: 'streak-7',
        iconKey: 'laurel',
        title: 'Semana Perseverante',
        description: 'Manteve a chama acesa por 7 dias de ofensiva.',
        isUnlocked: (ctx) => ctx.bestStreak >= 7 || ctx.currentStreak >= 7,
      }),
      Object.freeze({
        id: 'streak-14',
        iconKey: 'shield',
        title: 'Quinzena Fiel',
        description: 'Sustentou 14 dias consecutivos de estudo.',
        isUnlocked: (ctx) => ctx.bestStreak >= 14 || ctx.currentStreak >= 14,
      }),
      Object.freeze({
        id: 'streak-30',
        iconKey: 'crown',
        title: 'Mês Inabalável',
        description: 'Alcançou 30 dias seguidos de ofensiva.',
        isUnlocked: (ctx) => ctx.bestStreak >= 30 || ctx.currentStreak >= 30,
      }),
      Object.freeze({
        id: 'pontifical-docs',
        iconKey: 'scroll',
        title: 'Documentos Pontifícios',
        description: 'Concluiu Fidei Depositum e Laetamur Magnopere.',
        isUnlocked: (ctx) => Boolean(ctx.completedDays['1'] && ctx.completedDays['2']),
      }),
      Object.freeze({
        id: 'pillar-1',
        iconKey: 'dove',
        title: 'Pilar I: Profissão da Fé',
        description: 'Completou integralmente a 1ª Parte do Catecismo.',
        isUnlocked: (ctx) => ctx.partDone['parte-1'] === true,
      }),
      Object.freeze({
        id: 'pillar-2',
        iconKey: 'chalice',
        title: 'Pilar II: Os Sacramentos',
        description: 'Completou integralmente a 2ª Parte do Catecismo.',
        isUnlocked: (ctx) => ctx.partDone['parte-2'] === true,
      }),
      Object.freeze({
        id: 'pillar-3',
        iconKey: 'scales',
        title: 'Pilar III: A Vida em Cristo',
        description: 'Completou integralmente a 3ª Parte do Catecismo.',
        isUnlocked: (ctx) => ctx.partDone['parte-3'] === true,
      }),
      Object.freeze({
        id: 'pillar-4',
        iconKey: 'hands',
        title: 'Pilar IV: A Oração Cristã',
        description: 'Completou integralmente a 4ª Parte do Catecismo.',
        isUnlocked: (ctx) => ctx.partDone['parte-4'] === true,
      }),
      Object.freeze({
        id: 'scribe',
        iconKey: 'quill',
        title: 'Escriba da Fé',
        description: 'Registrou 5 ou mais anotações pessoais.',
        isUnlocked: (ctx) => ctx.notesCount >= 5,
      }),
      Object.freeze({
        id: 'crown-365',
        iconKey: 'trophy',
        title: 'Coroa dos 365 Dias',
        description: 'Percorreu todos os 365 dias e 2.865 parágrafos.',
        isUnlocked: (ctx) => ctx.completedDaysCount >= 365,
      }),
    ]);

    const WEEKDAY_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    function buildLast7DaysFlameStrip(completedDays = {}, now = new Date()) {
      const doneDateSet = new Set();
      if (completedDays && typeof completedDays === 'object') {
        for (const val of Object.values(completedDays)) {
          if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
            doneDateSet.add(val);
          }
        }
      }

      const strip = [];
      for (let offset = -6; offset <= 0; offset += 1) {
        const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
        const dateKey = getLocalDateKey(dt);
        strip.push({
          dateKey,
          weekdayShort: WEEKDAY_SHORT_PT[dt.getDay()],
          dayOfMonth: dt.getDate(),
          done: doneDateSet.has(dateKey),
          isToday: offset === 0,
        });
      }
      return strip;
    }

    function pickCatechismQuote(seed = 0) {
      const len = CATECHISM_QUOTES.length;
      const idx = ((Math.trunc(seed) % len) + len) % len;
      return CATECHISM_QUOTES[idx] || CATECHISM_QUOTES[0];
    }

    function computeGamificationProfile({
      state,
      planParts = [],
      completedParagraphs = 0,
      streaks = { currentStreak: 0, bestStreak: 0, activeToday: false, graceDays: 1 },
      now = new Date(),
      quoteSeed = 0,
    } = {}) {
      const completedDays = state?.completedDays || {};
      const completedDaysCount = Object.keys(completedDays).length;
      const notesCount = Object.keys(state?.notes || {}).length;
      const favoritesCount = Array.isArray(state?.favorites) ? state.favorites.length : 0;

      let checkedIndividually = 0;
      for (const list of Object.values(state?.checkedParagraphs || {})) {
        if (Array.isArray(list)) checkedIndividually += list.length;
      }

      const partDone = {};
      for (const part of planParts) {
        const total = part.endDay - part.startDay + 1;
        partDone[part.id] = total > 0 && countRangeDone(completedDays, part.startDay, part.endDay) >= total;
      }

      const ctx = {
        completedDays,
        completedDaysCount,
        notesCount,
        favoritesCount,
        currentStreak: streaks.currentStreak || 0,
        bestStreak: streaks.bestStreak || 0,
        partDone,
      };

      const unlockedAchievements = [];
      const lockedAchievements = [];
      for (const ach of CATECHISM_ACHIEVEMENTS) {
        if (ach.isUnlocked(ctx)) {
          unlockedAchievements.push(ach);
        } else {
          lockedAchievements.push(ach);
        }
      }

      const milestonesReached = STREAK_MILESTONES.filter((m) => ctx.bestStreak >= m).length;
      const effectiveParagraphs = Math.max(completedParagraphs, checkedIndividually);
      const totalXp =
        completedDaysCount * 25 +
        effectiveParagraphs * 2 +
        notesCount * 10 +
        milestonesReached * 15 +
        unlockedAchievements.length * 20;

      let currentLevel = CATECHETICAL_LEVELS[0];
      let nextLevel = CATECHETICAL_LEVELS[1] || null;
      for (let i = 0; i < CATECHETICAL_LEVELS.length; i += 1) {
        if (completedDaysCount >= CATECHETICAL_LEVELS[i].minDays) {
          currentLevel = CATECHETICAL_LEVELS[i];
          nextLevel = CATECHETICAL_LEVELS[i + 1] || null;
        }
      }

      let levelProgressPct = 100;
      let daysToNextLevel = 0;
      if (nextLevel) {
        const span = Math.max(1, nextLevel.minDays - currentLevel.minDays);
        const doneInTier = Math.max(0, completedDaysCount - currentLevel.minDays);
        levelProgressPct = Math.min(100, Math.round((doneInTier / span) * 100));
        daysToNextLevel = Math.max(0, nextLevel.minDays - completedDaysCount);
      }

      let nextStreakMilestone = null;
      for (const m of STREAK_MILESTONES) {
        if (m > ctx.currentStreak) {
          nextStreakMilestone = m;
          break;
        }
      }
      const daysToNextMilestone =
        nextStreakMilestone !== null ? Math.max(0, nextStreakMilestone - ctx.currentStreak) : 0;
      const milestoneProgressPct =
        nextStreakMilestone !== null
          ? Math.min(100, Math.round((ctx.currentStreak / nextStreakMilestone) * 100))
          : 100;

      return {
        completedDaysCount,
        pctDays: (completedDaysCount / 365) * 100,
        currentStreak: ctx.currentStreak,
        bestStreak: ctx.bestStreak,
        activeToday: Boolean(streaks.activeToday),
        graceDays: streaks.graceDays ?? 1,
        totalXp,
        currentLevel,
        nextLevel,
        levelProgressPct,
        daysToNextLevel,
        nextStreakMilestone,
        daysToNextMilestone,
        milestoneProgressPct,
        unlockedAchievements,
        lockedAchievements,
        totalAchievements: CATECHISM_ACHIEVEMENTS.length,
        last7Days: buildLast7DaysFlameStrip(completedDays, now),
        featuredQuote: pickCatechismQuote(quoteSeed + completedDaysCount + ctx.currentStreak),
      };
    }

    __modules['gamification'] = { buildLast7DaysFlameStrip, pickCatechismQuote, computeGamificationProfile, STREAK_MILESTONES, CATECHETICAL_LEVELS, CATECHISM_QUOTES, CATECHISM_ACHIEVEMENTS };
  })();

  // --- Módulo: js/app.js ---
  (function module_app() {
    /**
     * Controlador Principal — Catecismo 365 v2.4
     *
     * Integra:
     *  - Direção visual editorial de alto padrão inspirada na Capa Oficial do Catecismo + Brasão do Vaticano
     *  - Biblioteca vetorial SVG exclusiva (sem emojis cartonizados do sistema)
     *  - Central de Ofensivas, 8 Níveis & 12 Medalhas em modal de rolagem única
     *  - Leitura em Voz Humanizada com IA Neural HD (Faber HD · Offline após 1º uso) lendo substantivamente
     *    apenas o texto oficial do Catecismo (sem notas finais nem referências numéricas)
     *  - Aba "Plano de Leitura" organizada em 12 Meses e pelos 4 Pilares + Aba "Ajustes" enxuta
     *  - Dia inicial inteligente: Dia 1 para visitante; dia atual de leitura para usuário logado com Google
     */

    const { EDITORIAL_THEMES, escapeHtml, isSafeGoogleAvatarUrl, isSafeVaticanUrl } = __modules['security'];
    const { syncAndroidSystemBars, triggerAndroidHaptic } = __modules['android-bridge'];
    const { renderIcon } = __modules['icons'];
    const { createGoogleAuthController, loadStoredSessionUser, resolveActiveGoogleClientId, saveLocalGoogleClientId } = __modules['auth'];
    const { FONT_SCALE_STEPS, MONTH_BUCKETS, calculateStreaks, clearProfileState, createDefaultState, getLocalDateKey, getMonthBucketForDay, hasAnyUserProgress, loadState, mergeStates, resolveCurrentReadingDay, resolveTargetDayForSession, saveState, shouldShowDailyGamificationWelcome } = __modules['storage'];
    const { getDayParagraphs, getSubstantiveDayParagraphs, loadOfficialVaticanCorpus, normalizeTextForSearch, searchFullTextCorpus, verifyCorpusSha256Async } = __modules['ccc-service'];
    const { VOICE_STYLE_DESCRIPTIONS, buildSubstantiveCatechismSpeechQueue, createSpeechController, isBuiltinAiVoiceUri } = __modules['speech'];
    const { computeGamificationProfile } = __modules['gamification'];

    const DEVOTIONAL_GUIDES = {
      intro: {
        intention:
          'Silencie o coração por alguns instantes e agradeça à Igreja pelo dom do Catecismo como guia seguro da fé católica.',
        openingTitle: 'Invocação ao Espírito Santo',
        openingPrayer:
          'Vinde, Espírito Santo, enchei os corações dos vossos fiéis e acendei neles o fogo do vosso amor. Enviai o vosso Espírito e tudo será criado, e renovareis a face da terra. Amém.',
        openingSource: 'Oração tradicional da Igreja',
        prompts: [
          'Qual expectativa ou graça você pede a Deus ao iniciar esta jornada de 365 dias no Catecismo?',
          'Como o estudo fiel da doutrina pode fortalecer sua comunhão concreta com a Igreja?',
        ],
        closingPrayer:
          'Senhor, concedei-me constância, humildade e amor à verdade ao longo de todo este ano de leitura. Glória ao Pai, ao Filho e ao Espírito Santo. Amém.',
      },
      'parte-1': {
        intention:
          'Peça a graça de contemplar as verdades da fé não apenas com a inteligência, mas com adesão amorosa de todo o coração.',
        openingTitle: 'Oração antes do estudo (São Tomás de Aquino)',
        openingPrayer:
          'Criador inefável, dignai-Vos infundir sobre as trevas da minha inteligência um raio da vossa claridade. Dai-me agudeza para entender, capacidade para reter e graça para viver o que hoje medito. Amém.',
        openingSource: 'Adaptado da Oração de São Tomás de Aquino',
        prompts: [
          'Que atributo de Deus ou verdade do Credo mais iluminou sua leitura de hoje?',
          'De que modo esta verdade transforma sua confiança em Deus nas situações desta semana?',
        ],
        closingPrayer:
          'Senhor, eu creio, mas aumentai a minha fé! Que o que hoje professei com os lábios se torne testemunho em minha vida. Amém.',
      },
      'parte-2': {
        intention:
          'Prepare-se para redescobrir a ação viva de Cristo na Liturgia e nos Sacramentos que santificam a Igreja.',
        openingTitle: 'Oração de preparação litúrgica',
        openingPrayer:
          'Senhor Jesus Cristo, Sumo e Eterno Sacerdote, abri os olhos da minha alma para compreender a riqueza da vossa graça celebrada nos santos mistérios da Igreja. Amém.',
        openingSource: 'Oração devocional',
        prompts: [
          'Como esta leitura aprofunda sua participação na Santa Missa e nos Sacramentos?',
          'Que gesto concreto de reverência ou gratidão litúrgica você pode viver na próxima celebração?',
        ],
        closingPrayer:
          'Bendito sejais, Senhor, pelas fontes de salvação que nos deixastes nos Sacramentos da vossa Igreja. Amém.',
      },
      'parte-3': {
        intention:
          'Coloque diante de Deus suas escolhas cotidianas, pedindo a luz do Espírito Santo para viver a verdadeira liberdade dos filhos de Deus.',
        openingTitle: 'Oração por um coração dócil',
        openingPrayer:
          'Espírito de Sabedoria e Fortaleza, iluminai minha consciência para discernir o bem, amar os mandamentos de Deus e servir ao próximo com caridade sincera. Amém.',
        openingSource: 'Oração devocional',
        prompts: [
          'Que virtude ou mandamento abordado hoje desafia diretamente sua rotina atual?',
          'Qual atitude concreta de caridade ou conversão você deseja praticar ainda hoje?',
        ],
        closingPrayer:
          'Senhor, não me deixeis caminhar pelas minhas próprias forças; sustentai os meus passos na fidelidade ao vosso Evangelho. Amém.',
      },
      'parte-4': {
        intention:
          'Recolha-se na presença amorosa do Pai, deixando que a leitura de hoje se transforme imediatamente em diálogo orante.',
        openingTitle: 'Súplica dos discípulos',
        openingPrayer:
          'Senhor, ensinai-nos a orar! Acalmai meus pensamentos dispersos e atraí meu coração para a intimidade convosco no silêncio e na escuta. Amém.',
        openingSource: 'Inspirado em Lc 11,1',
        prompts: [
          'O que esta passagem ensina sobre o modo como Deus escuta e conduz a oração do cristão?',
          'Qual frase ou petição do Pai-Nosso você deseja repetir hoje durante suas atividades?',
        ],
        closingPrayer:
          'Pai nosso, que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu. Amém.',
      },
    };

    const LINE_SPACING_VALUES = {
      compact: 1.5,
      editorial: 1.76,
      relaxed: 2.0,
    };

    let planData = null;
    let corpusData = null;
    let authUser = loadStoredSessionUser();
    let state = loadState(authUser);
    let activeDay = 1;
    let activeView = 'daily';
    let overviewMode = 'grid';
    let selectedMonthFilter = 'all';
    let noteDebounceTimer = null;
    let toastTimer = null;
    let pendingInitialOneTap = false;

    const speech = createSpeechController({
      onStateChange: renderSpeechControls,
      onVoicesChange: renderVoiceOptions,
      onFallbackNotice: (msg) => showToast(msg),
    });

    const googleAuth = createGoogleAuthController({
      onSignIn: handleGoogleSignIn,
      onSignOut: handleGoogleSignOut,
      onError: (msg) => showToast(msg),
    });

    function showToast(message) {
      const el = document.getElementById('toast');
      const live = document.getElementById('live-status');
      if (live) live.textContent = message;
      if (!el) return;
      el.textContent = message;
      el.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        el.hidden = true;
      }, 3800);
    }

    function getInitials(name) {
      const parts = String(name || 'L').trim().split(/\s+/);
      return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'L';
    }

    function renderAvatarHtml(user) {
      if (user && isSafeGoogleAvatarUrl(user.picture)) {
        return `<span class="avatar-circle"><img src="${escapeHtml(user.picture)}" alt="" referrerpolicy="no-referrer" /></span>`;
      }
      return `<span class="avatar-circle" aria-hidden="true">${escapeHtml(getInitials(user?.name))}</span>`;
    }

    function getPartMeta(partId) {
      return planData.parts.find((p) => p.id === partId) || planData.parts[0];
    }

    function getDayEntry(dayNumber) {
      return planData.days[dayNumber - 1];
    }

    function getTargetDay() {
      return resolveTargetDayForSession(state, authUser);
    }

    function findNextPendingDay(afterDay = 0) {
      const start = Number.isInteger(afterDay) && afterDay >= 1 && afterDay <= 365 ? afterDay : 0;
      for (let offset = 1; offset <= 365; offset += 1) {
        const candidate = ((start + offset - 1) % 365) + 1;
        if (!state.completedDays[String(candidate)]) {
          return candidate;
        }
      }
      return null;
    }

    function persistCurrentState() {
      saveState(state, authUser);
    }

    function computeProgressMetrics() {
      const completedKeys = Object.keys(state.completedDays);
      const completedDaysCount = completedKeys.length;
      const pctDays = (completedDaysCount / 365) * 100;

      let completedParagraphs = 0;
      for (const key of completedKeys) {
        const entry = getDayEntry(Number(key));
        if (entry && entry.paragraphCount) {
          completedParagraphs += entry.paragraphCount;
        }
      }
      const pctParagraphs = (completedParagraphs / 2865) * 100;
      const graceDays = state.preferences.streakGraceDays ?? 1;
      const streaks = calculateStreaks(state.completedDays, new Date(), graceDays);
      const gamification = computeGamificationProfile({
        state,
        planParts: planData?.parts || [],
        completedParagraphs,
        streaks,
        quoteSeed: activeDay,
      });

      return {
        completedDaysCount,
        pctDays,
        completedParagraphs,
        pctParagraphs,
        ...streaks,
        gamification,
      };
    }

    function handleGoogleSignIn(user) {
      const guestSnapshot = !authUser ? state : null;
      authUser = user;

      const existingGoogleState = loadState(authUser);
      if (guestSnapshot && hasAnyUserProgress(guestSnapshot)) {
        state = mergeStates(existingGoogleState, guestSnapshot);
        clearProfileState(null);
      } else {
        state = existingGoogleState;
      }

      activeDay = resolveCurrentReadingDay(state, authUser);
      state.lastAccessedDay = activeDay;
      state.lastAccessedDate = getLocalDateKey();
      persistCurrentState();

      speech.setOptions({
        speechRate: state.preferences.speechRate,
        voiceURI: state.preferences.preferredVoiceURI,
        voiceStyle: state.preferences.voiceStyle,
      });

      closeAccountModal();
      applyTypographyAndTheme();
      renderAccountChrome();
      switchView(activeView);
      showToast(`Paz e Bem, ${user.givenName}! Retomando sua leitura no Dia ${activeDay} de 365.`);
    }

    function handleGoogleSignOut() {
      authUser = null;
      state = loadState(null);
      activeDay = 1;
      speech.stop();
      speech.setOptions({
        speechRate: state.preferences.speechRate,
        voiceURI: state.preferences.preferredVoiceURI,
        voiceStyle: state.preferences.voiceStyle,
      });
      closeAccountModal();
      applyTypographyAndTheme();
      renderAccountChrome();
      switchView(activeView);
      showToast('Você saiu da Conta Google. Seu perfil vinculado continua salvo neste dispositivo.');
    }

    function applyTypographyAndTheme() {
      const { theme, fontScale, lineSpacing, dropCapEnabled, streakGraceDays, showOpeningPrayer } =
        state.preferences;
      const palette = EDITORIAL_THEMES[theme] || EDITORIAL_THEMES.catechism;
      document.documentElement.setAttribute('data-theme', palette.id);

      const px = Math.round(18 * fontScale * 10) / 10;
      document.documentElement.style.setProperty('--reader-font-size', `${px}px`);
      document.documentElement.style.setProperty(
        '--reader-line-height',
        String(LINE_SPACING_VALUES[lineSpacing] || 1.76),
      );

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', palette.themeColor);
      syncAndroidSystemBars(palette.id);

      document.querySelectorAll('[data-quick-theme]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.quickTheme === palette.id));
      });
      document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === palette.id));
      });
      document.querySelectorAll('[data-spacing]').forEach((btn) => {
        const active = btn.dataset.spacing === lineSpacing;
        btn.classList.toggle('btn-primary', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll('[data-streak-grace]').forEach((btn) => {
        const active = Number(btn.dataset.streakGrace) === (streakGraceDays ?? 1);
        btn.classList.toggle('btn-primary', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      const label = document.getElementById('font-scale-label');
      if (label) label.textContent = `${Math.round(fontScale * 100)}% (${Math.round(px)}px)`;

      const dropBtn = document.getElementById('btn-toggle-dropcap');
      if (dropBtn) {
        dropBtn.setAttribute('aria-pressed', String(dropCapEnabled));
        dropBtn.textContent = dropCapEnabled ? 'Ativa' : 'Oculta';
        dropBtn.classList.toggle('btn-primary', dropCapEnabled);
      }

      const prayerPrefBtn = document.getElementById('btn-settings-toggle-prayer');
      if (prayerPrefBtn) {
        const on = showOpeningPrayer !== false;
        prayerPrefBtn.setAttribute('aria-pressed', String(on));
        prayerPrefBtn.textContent = on ? 'Exibir' : 'Recolhida';
        prayerPrefBtn.classList.toggle('btn-primary', on);
      }
    }

    function renderAccountChrome() {
      const sidebarSlot = document.getElementById('sidebar-account-slot');
      const mobileBtn = document.getElementById('mobile-account-btn');
      const heroGreeting = document.getElementById('hero-greeting');
      const heroGoogleBtn = document.getElementById('btn-hero-google');
      const noteOwner = document.getElementById('note-owner-badge');

      if (authUser) {
        if (sidebarSlot) {
          sidebarSlot.innerHTML = `
            <button type="button" class="account-chip-card" data-open-account-modal>
              ${renderAvatarHtml(authUser)}
              <div class="account-meta">
                <div class="account-name">${escapeHtml(authUser.name)}</div>
                <div class="account-email">${escapeHtml(authUser.email)}</div>
              </div>
            </button>
          `;
        }
        if (mobileBtn) mobileBtn.textContent = authUser.givenName.slice(0, 10);
        if (heroGreeting) heroGreeting.textContent = `Paz e Bem, ${authUser.givenName}! · Conta Google vinculada`;
        if (heroGoogleBtn) heroGoogleBtn.hidden = true;
        if (noteOwner) {
          noteOwner.textContent = `Vinculado a ${authUser.email}`;
          noteOwner.className = 'pill pill-success';
        }
      } else {
        if (sidebarSlot) {
          sidebarSlot.innerHTML = `
            <button type="button" class="google-trigger-btn" data-open-account-modal>
              <svg class="google-g-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.26a7.2 7.2 0 0 1 0-4.52V6.63H1.29a12 12 0 0 0 0 10.74l3.99-3.11z"/>
                <path fill="#EA4335" d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.63l3.99 3.11c.95-2.85 3.6-4.96 6.72-4.96z"/>
              </svg>
              <span>Entrar com Google</span>
            </button>
          `;
        }
        if (mobileBtn) mobileBtn.textContent = 'Google';
        if (heroGreeting) heroGreeting.textContent = 'Paz e Bem · Jornada Anual da Fé Católica';
        if (heroGoogleBtn) heroGoogleBtn.hidden = false;
        if (noteOwner) {
          noteOwner.textContent = 'Perfil Visitante (local)';
          noteOwner.className = 'pill pill-subtle';
        }
      }
    }

    function openAccountModal() {
      const modal = document.getElementById('account-modal');
      const body = document.getElementById('account-modal-body');
      if (!modal || !body) return;
      const { clientId, lockedByConfig } = resolveActiveGoogleClientId();
      const metrics = computeProgressMetrics();

      if (authUser) {
        body.innerHTML = `
          <div class="status-box">
            <div class="row gap-10">
              ${renderAvatarHtml(authUser)}
              <div class="account-meta">
                <div class="account-name">${escapeHtml(authUser.name)}</div>
                <div class="account-email">${escapeHtml(authUser.email)}</div>
              </div>
            </div>
            <div class="row wrap gap-6 mt-6">
              <span class="pill pill-success">${renderIcon('check', 'ui-icon-sm')} Conta Google Vinculada</span>
              <span class="pill">${renderIcon('flame', 'flame-svg flame-svg-sm')} ${metrics.currentStreak}d de ofensiva</span>
            </div>
            <div class="muted-sm mt-6">
              Progresso salvo: <strong>${metrics.completedDaysCount}/365 dias</strong> ·
              <strong>${state.favorites.length} favoritos</strong> ·
              <strong>${Object.keys(state.notes).length} anotações</strong> ·
              <strong>${metrics.gamification.unlockedAchievements.length}/${metrics.gamification.totalAchievements} medalhas</strong>.
            </div>
          </div>
          <div class="row wrap gap-8">
            <button type="button" class="btn btn-danger btn-full" id="btn-google-signout">Sair da Conta Google</button>
          </div>
        `;
        document.getElementById('btn-google-signout')?.addEventListener('click', () => googleAuth.signOut());
      } else if (!googleAuth.isHttpOrigin()) {
        body.innerHTML = `
          <div class="audit-callout">
            <strong>Modo Arquivo Local (<code>file://</code>) detectado:</strong>
            Você pode ler todos os 365 dias, usar a ofensiva e medalhas, pesquisar, favoritar e fazer anotações normalmente aqui.
            <div class="muted-sm mt-6">
              Por política do Google, o login com Conta Google funciona ao acessar pela web (<code>https://</code> no GitHub Pages) ou pelo servidor local (<code>npm run serve</code> em <code>http://127.0.0.1:4365/</code>).
            </div>
          </div>
          <div class="row-between mt-6">
            <a href="./privacidade.html" class="footer-link">Política de Privacidade</a>
            <button type="button" class="btn btn-sm btn-primary" data-close-account-modal>Continuar leitura</button>
          </div>
        `;
      } else {
        body.innerHTML = `
          <p class="muted-sm">
            Entre com sua Conta Google para vincular seus dias concluídos, ofensiva diária, medalhas, favoritos e anotações pessoais. Ao entrar, sua leitura abre exatamente no seu dia atual de leitura.
          </p>
          ${
            clientId
              ? `
                <div id="google-signin-button-mount" class="google-mount-box">
                  <button type="button" class="google-trigger-btn" id="btn-fallback-google-prompt">
                    <span>Continuar com Google</span>
                  </button>
                </div>
                <div class="muted-sm">Autenticação oficial Google${
                  lockedByConfig ? ' configurada neste portal.' : '.'
                }</div>
              `
              : `
                <div class="audit-callout">
                  <strong>Ativação do Login Google:</strong>
                  Configure seu <code>googleClientId</code> em <code>config.js</code> ou informe abaixo para testar nesta instância:
                </div>
                <div class="field-block">
                  <label class="field-label" for="modal-client-id-input">Google OAuth Web Client ID</label>
                  <div class="row gap-8">
                    <input id="modal-client-id-input" type="text" class="input flex-1" placeholder="1234567890-xxxx.apps.googleusercontent.com" autocomplete="off" />
                    <button type="button" class="btn btn-primary" id="btn-save-local-client-id">Ativar</button>
                  </div>
                </div>
              `
          }
          <div class="row-between mt-6">
            <a href="./privacidade.html" class="footer-link">Política de Privacidade</a>
            <button type="button" class="btn btn-sm" data-close-account-modal>Continuar sem login</button>
          </div>
        `;

        if (clientId) {
          const mount = document.getElementById('google-signin-button-mount');
          const mounted = googleAuth.renderGoogleButton(mount, state.preferences.theme);
          if (!mounted) {
            document.getElementById('btn-fallback-google-prompt')?.addEventListener('click', () => {
              if (!googleAuth.promptSignIn()) {
                showToast('SDK do Google ainda carregando ou indisponível offline.');
              }
            });
          }
        } else {
          document.getElementById('btn-save-local-client-id')?.addEventListener('click', () => {
            const val = document.getElementById('modal-client-id-input')?.value || '';
            try {
              saveLocalGoogleClientId(val);
              showToast('Google Client ID ativado! Clique no botão do Google para entrar.');
              openAccountModal();
            } catch (err) {
              showToast(err.message);
            }
          });
        }
      }

      modal.hidden = false;
      document.getElementById('btn-close-account-modal')?.focus();
    }

    function closeAccountModal() {
      const modal = document.getElementById('account-modal');
      if (modal) modal.hidden = true;
    }

    function openGamificationModal({ mode = 'hub', completedDay = null, newlyUnlocked = [] } = {}) {
      const modal = document.getElementById('gamification-modal');
      const content = document.getElementById('gamification-modal-content');
      if (!modal || !content) return;

      const metrics = computeProgressMetrics();
      const g = metrics.gamification;
      const isCelebration = mode === 'celebration' && Number.isInteger(completedDay);
      const nextSuggestedDay = isCelebration ? findNextPendingDay(completedDay) : null;

      const streakLabel =
        g.currentStreak === 1 ? '1 dia de ofensiva' : `${g.currentStreak} dias de ofensiva`;

      const bannerKicker = isCelebration
        ? g.completedDaysCount >= 365
          ? 'Vitória Completa · Coroa dos 365 Dias'
          : 'Meta Diária Concluída'
        : 'Ofensiva Diária, Níveis & Conquistas';

      const bannerTitle = isCelebration
        ? g.completedDaysCount >= 365
          ? 'Glória a Deus! 365 Dias Concluídos!'
          : `Dia ${completedDay} concluído · ${streakLabel}`
        : g.currentStreak > 0
          ? g.activeToday
            ? `${streakLabel} garantido hoje`
            : `${streakLabel} · Proteja sua chama hoje`
          : 'Acenda hoje a sua chama de ofensiva';

      const bannerIconKey = isCelebration
        ? 'trophy'
        : g.currentStreak > 0
          ? 'flame'
          : g.currentLevel.iconKey || 'laurel';

      const weekStripHtml = g.last7Days
        .map(
          (d) => `
            <div class="week-day-pill ${d.done ? 'lit' : ''} ${d.isToday ? 'today' : ''}" title="${escapeHtml(d.dateKey)}">
              <span>${escapeHtml(d.weekdayShort)}</span>
              <span class="week-day-ring" aria-hidden="true">${
                d.done ? renderIcon('flame', 'flame-svg flame-svg-sm') : ''
              }</span>
              <span>${d.dayOfMonth}</span>
            </div>
          `,
        )
        .join('');

      const newlyUnlockedHtml =
        newlyUnlocked.length > 0
          ? `
            <div class="level-progress-card">
              <div class="kicker inline-icon-wrap">${renderIcon('sparkle', 'ui-icon-sm')} Nova(s) Medalha(s) Desbloqueada(s)</div>
              <div class="row wrap gap-8">
                ${newlyUnlocked
                  .map(
                    (a) =>
                      `<span class="pill pill-success">${renderIcon(a.iconKey, 'ui-icon-sm')} ${escapeHtml(a.title)}</span>`,
                  )
                  .join('')}
              </div>
            </div>
          `
          : '';

      const allAchievements = [...g.unlockedAchievements, ...g.lockedAchievements];
      const achievementsGridHtml = allAchievements
        .map((ach) => {
          const isUnlocked = g.unlockedAchievements.some((u) => u.id === ach.id);
          return `
            <div class="achievement-card ${isUnlocked ? 'unlocked' : ''}">
              <div class="achievement-top">
                <span class="achievement-icon" aria-hidden="true">${renderIcon(ach.iconKey, 'ui-icon')}</span>
                <span class="achievement-status-icon" aria-hidden="true">${renderIcon(
                  isUnlocked ? 'check' : 'lock',
                  'ui-icon-sm',
                )}</span>
              </div>
              <div class="achievement-title">${escapeHtml(ach.title)}</div>
              <div class="achievement-desc">${escapeHtml(ach.description)}</div>
            </div>
          `;
        })
        .join('');

      const nextMilestoneText =
        g.nextStreakMilestone !== null
          ? g.nextStreakMilestone === 1
            ? 'Falta 1 dia para a 1ª chama'
            : `${g.daysToNextMilestone === 1 ? 'Falta 1 dia' : `Faltam ${g.daysToNextMilestone} dias`} para ${g.nextStreakMilestone}d`
          : 'Marco máximo alcançado!';

      const nextLevelText = g.nextLevel
        ? `${g.daysToNextLevel === 1 ? 'Falta 1 dia' : `Faltam ${g.daysToNextLevel} dias`} para ${g.nextLevel.title}`
        : 'Grau máximo de sabedoria alcançado!';

      content.innerHTML = `
        <div class="gamification-banner">
          <div class="row-between">
            <div class="kicker">${escapeHtml(bannerKicker)}</div>
            <button type="button" class="btn btn-icon btn-sm" data-close-gamification aria-label="Fechar janela de ofensiva e conquistas">
              ${renderIcon('close', 'ui-icon-sm')}
            </button>
          </div>
          <div class="gamification-emblem-row">
            <span class="gamification-emblem" aria-hidden="true">${renderIcon(bannerIconKey, 'ui-icon-lg')}</span>
            <div class="min-w-0">
              <h2 id="gamification-modal-title" class="gamification-title">${escapeHtml(bannerTitle)}</h2>
              <div class="row wrap gap-6">
                <span class="pill pill-cover">${renderIcon(g.currentLevel.iconKey, 'ui-icon-sm')} Nível ${g.currentLevel.level} · ${escapeHtml(g.currentLevel.title)}</span>
                <span class="pill pill-success">${g.totalXp.toLocaleString('pt-BR')} XP</span>
              </div>
            </div>
          </div>
        </div>

        <div class="gamification-body">
          ${newlyUnlockedHtml}

          <div class="gamification-stats-grid">
            <div class="gamification-stat-box">
              <div class="kicker">Ofensiva Atual</div>
              <div class="gamification-stat-val">${renderIcon('flame', 'flame-svg')} ${g.currentStreak}d</div>
              <div class="muted-sm">Recorde: ${g.bestStreak}d</div>
            </div>
            <div class="gamification-stat-box">
              <div class="kicker">Jornada 365</div>
              <div class="gamification-stat-val">${g.completedDaysCount}/365</div>
              <div class="muted-sm">${g.pctDays.toFixed(1)}% concluído</div>
            </div>
            <div class="gamification-stat-box">
              <div class="kicker">Medalhas</div>
              <div class="gamification-stat-val">${g.unlockedAchievements.length}/${g.totalAchievements}</div>
              <div class="muted-sm">${escapeHtml(nextMilestoneText)}</div>
            </div>
          </div>

          <div>
            <div class="kicker mb-12">Chama dos Últimos 7 Dias</div>
            <div class="week-flame-grid">${weekStripHtml}</div>
          </div>

          <div class="level-progress-card">
            <div class="row-between">
              <strong class="inline-icon-wrap">${renderIcon(g.currentLevel.iconKey, 'ui-icon-sm')} Nível ${g.currentLevel.level} · ${escapeHtml(g.currentLevel.title)}</strong>
              <span class="muted-sm">${g.levelProgressPct}%</span>
            </div>
            <div class="mini-bar" aria-hidden="true">
              <div class="mini-bar-fill" style="width:${g.levelProgressPct}%"></div>
            </div>
            <div class="muted-sm">${escapeHtml(nextLevelText)}</div>
          </div>

          <blockquote class="gamification-quote-box">
            <p class="gamification-quote-text">«${escapeHtml(g.featuredQuote.text)}»</p>
            <div class="muted-sm text-right">— Catecismo da Igreja Católica (${escapeHtml(g.featuredQuote.ref)})</div>
          </blockquote>

          <div>
            <div class="kicker mb-12">Galeria de Conquistas (${g.unlockedAchievements.length}/${g.totalAchievements})</div>
            <div class="achievements-grid">${achievementsGridHtml}</div>
          </div>
        </div>

        <div class="gamification-footer">
          <div class="row wrap gap-8">
            ${
              isCelebration && nextSuggestedDay
                ? `<button type="button" class="btn btn-primary btn-lg flex-1" data-gamify-advance="${nextSuggestedDay}">Avançar para o Dia ${nextSuggestedDay} →</button>`
                : ''
            }
            <button type="button" class="btn ${isCelebration && nextSuggestedDay ? '' : 'btn-primary btn-full'}" data-close-gamification>
              ${isCelebration ? 'Continuar aqui' : 'Voltar à leitura'}
            </button>
          </div>
        </div>
      `;

      modal.hidden = false;
      content.querySelector?.('[data-close-gamification]')?.focus?.();
    }

    function closeGamificationModal() {
      const modal = document.getElementById('gamification-modal');
      if (modal) modal.hidden = true;
      if (pendingInitialOneTap) {
        pendingInitialOneTap = false;
        if (!authUser && googleAuth.isHttpOrigin()) {
          googleAuth.ensureInitialized({ promptOneTap: true });
        }
      }
    }

    function maybeOpenDailyGamificationWelcome() {
      if (!planData || !corpusData) return false;
      if (!shouldShowDailyGamificationWelcome(state)) return false;
      const accModal = document.getElementById('account-modal');
      if (accModal && !accModal.hidden) return false;
      const gamifyModal = document.getElementById('gamification-modal');
      if (gamifyModal && !gamifyModal.hidden) {
        state.lastDailyWelcomeDate = getLocalDateKey();
        persistCurrentState();
        return false;
      }
      state.lastDailyWelcomeDate = getLocalDateKey();
      persistCurrentState();
      renderGlobalProgressChrome();
      openGamificationModal({ mode: 'hub' });
      return true;
    }

    function renderGlobalProgressChrome() {
      const metrics = computeProgressMetrics();
      const g = metrics.gamification;

      const sidebarPct = document.getElementById('sidebar-pct');
      const sidebarBar = document.getElementById('sidebar-bar-fill');
      const sidebarMeta = document.getElementById('sidebar-meta');
      const mobileSub = document.getElementById('mobile-subtitle');

      if (sidebarPct) sidebarPct.textContent = `${metrics.pctDays.toFixed(1)}%`;
      if (sidebarBar) sidebarBar.style.width = `${Math.min(100, metrics.pctDays)}%`;
      if (sidebarMeta) {
        sidebarMeta.textContent = `${metrics.completedDaysCount}/365 dias · ${g.unlockedAchievements.length}/${g.totalAchievements} medalhas`;
      }
      if (mobileSub) {
        mobileSub.textContent = `Dia ${activeDay}/365 · ${metrics.completedDaysCount} concluídos`;
      }

      const streakText =
        g.currentStreak === 1 ? '1 dia de ofensiva' : `${g.currentStreak} dias de ofensiva`;
      const sidebarStreakCount = document.getElementById('sidebar-streak-count');
      const sidebarXpPill = document.getElementById('sidebar-xp-pill');
      const sidebarLevelLabel = document.getElementById('sidebar-level-label');
      const sidebarStreakCard = document.getElementById('btn-sidebar-streak');
      if (sidebarStreakCount) sidebarStreakCount.textContent = streakText;
      if (sidebarXpPill) sidebarXpPill.textContent = `${g.totalXp.toLocaleString('pt-BR')} XP`;
      if (sidebarLevelLabel) {
        sidebarLevelLabel.innerHTML = `${renderIcon(g.currentLevel.iconKey, 'ui-icon-sm')} <span>Nível ${g.currentLevel.level} · ${escapeHtml(g.currentLevel.title)}</span>`;
      }
      if (sidebarStreakCard) sidebarStreakCard.classList.toggle('active-today', g.activeToday);

      const mobileStreakVal = document.getElementById('mobile-streak-val');
      if (mobileStreakVal) mobileStreakVal.textContent = `${g.currentStreak}d`;

      const heroStreakBtn = document.getElementById('btn-hero-streak');
      const heroStreakPillText = document.getElementById('hero-streak-pill-text');
      const heroLevelPillText = document.getElementById('hero-level-pill-text');
      if (heroStreakBtn) heroStreakBtn.classList.toggle('active-today', g.activeToday);
      if (heroStreakPillText) heroStreakPillText.textContent = streakText;
      if (heroLevelPillText) {
        heroLevelPillText.innerHTML = `<span class="inline-icon-wrap">${renderIcon(g.currentLevel.iconKey, 'ui-icon-sm')} <span>Nível ${g.currentLevel.level} · ${escapeHtml(g.currentLevel.title)} · ${g.totalXp.toLocaleString('pt-BR')} XP</span></span>`;
      }

      const ringFg = document.getElementById('hero-ring-fg');
      const heroPct = document.getElementById('hero-pct');
      const heroStreak = document.getElementById('hero-streak');
      if (ringFg) {
        const circumference = 2 * Math.PI * 26;
        const offset = circumference * (1 - metrics.pctDays / 100);
        ringFg.setAttribute('stroke-dasharray', circumference.toFixed(2));
        ringFg.setAttribute('stroke-dashoffset', offset.toFixed(2));
      }
      if (heroPct) heroPct.textContent = `${metrics.pctDays.toFixed(1)}%`;
      if (heroStreak) {
        heroStreak.textContent = `${metrics.completedDaysCount}/365 dias`;
      }
    }

    function updateActiveSpokenParagraphDom(paraIndex) {
      if (typeof document === 'undefined') return;
      document.querySelectorAll('.ccc-paragraph-card.speaking').forEach((node) => {
        node.classList.remove('speaking');
      });
      if (Number.isInteger(paraIndex)) {
        const target = document.querySelector(`.ccc-paragraph-card[data-para-idx="${paraIndex}"]`);
        if (target) {
          target.classList.add('speaking');
          if (typeof target.scrollIntoView === 'function') {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
    }

    function renderSpeechControls(info = speech.getStatus()) {
      const statusEl = document.getElementById('speech-status-text');
      const tierBadge = document.getElementById('speech-tier-badge');
      const playBtn = document.getElementById('btn-speech-play');
      const pauseBtn = document.getElementById('btn-speech-pause');
      const stopBtn = document.getElementById('btn-speech-stop');
      const prevBtn = document.getElementById('btn-speech-prev');
      const nextBtn = document.getElementById('btn-speech-next');

      const selectedVoice = info.selectedVoice || speech.getSelectedVoice();
      const currentStyle = state.preferences.voiceStyle || 'natural';

      if (tierBadge && selectedVoice) {
        tierBadge.textContent = selectedVoice.tierLabel;
        tierBadge.className = `voice-badge ${selectedVoice.tier === 'neural' ? 'neural' : ''}`;
      }

      document.querySelectorAll('[data-voice-style]').forEach((btn) => {
        const isActive = btn.dataset.voiceStyle === currentStyle;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });

      if (!info.supported) {
        if (playBtn) {
          playBtn.disabled = true;
          playBtn.textContent = 'Indisponível';
        }
        if (pauseBtn) pauseBtn.hidden = true;
        if (stopBtn) stopBtn.hidden = true;
        if (prevBtn) prevBtn.hidden = true;
        if (nextBtn) nextBtn.hidden = true;
        if (statusEl) statusEl.textContent = 'Leitura em voz alta indisponível neste navegador.';
        return;
      }

      if (info.status === 'speaking') {
        if (playBtn) playBtn.hidden = true;
        if (pauseBtn) {
          pauseBtn.hidden = false;
          pauseBtn.innerHTML = `${renderIcon('pause', 'ui-icon-sm')} <span>Pausar</span>`;
        }
        if (stopBtn) {
          stopBtn.hidden = false;
          stopBtn.innerHTML = `${renderIcon('stop', 'ui-icon-sm')} <span>Parar</span>`;
        }
        if (prevBtn) prevBtn.hidden = false;
        if (nextBtn) nextBtn.hidden = false;
        if (statusEl) {
          statusEl.textContent = info.loadingStatus
            ? info.loadingStatus
            : info.activeSegmentLabel
              ? `Narrando Catecismo · ${info.activeSegmentLabel}`
              : 'Narrando texto oficial do Catecismo…';
        }
        updateActiveSpokenParagraphDom(info.activeParaIndex);
      } else if (info.status === 'paused') {
        if (playBtn) {
          playBtn.hidden = false;
          playBtn.innerHTML = `${renderIcon('play', 'ui-icon-sm')} <span>Continuar</span>`;
        }
        if (pauseBtn) pauseBtn.hidden = true;
        if (stopBtn) {
          stopBtn.hidden = false;
          stopBtn.innerHTML = `${renderIcon('stop', 'ui-icon-sm')} <span>Parar</span>`;
        }
        if (prevBtn) prevBtn.hidden = true;
        if (nextBtn) nextBtn.hidden = true;
        if (statusEl) {
          statusEl.textContent = info.activeSegmentLabel
            ? `Pausado em ${info.activeSegmentLabel}`
            : 'Narração pausada.';
        }
      } else {
        if (playBtn) {
          playBtn.hidden = false;
          playBtn.disabled = false;
          playBtn.innerHTML = `${renderIcon('play', 'ui-icon-sm')} <span>Ouvir Catecismo</span>`;
        }
        if (pauseBtn) pauseBtn.hidden = true;
        if (stopBtn) stopBtn.hidden = true;
        if (prevBtn) prevBtn.hidden = true;
        if (nextBtn) nextBtn.hidden = true;
        if (statusEl) {
          statusEl.textContent =
            VOICE_STYLE_DESCRIPTIONS[currentStyle] || VOICE_STYLE_DESCRIPTIONS.natural;
        }
        updateActiveSpokenParagraphDom(null);
      }
    }

    function renderVoiceOptions(voices = speech.getVoices()) {
      const select = document.getElementById('daily-voice-select');
      if (!select) return;

      const selectedUri = state.preferences.preferredVoiceURI || speech.getSelectedVoice()?.voiceURI || '';
      const optionsHtml =
        voices.length > 0
          ? voices
              .map((v) => {
                const label = isBuiltinAiVoiceUri(v.voiceURI)
                  ? v.name
                  : `${v.name} [${v.tierLabel}]`;
                return `<option value="${escapeHtml(v.voiceURI)}" ${
                  v.voiceURI === selectedUri ? 'selected' : ''
                }>${escapeHtml(label)}</option>`;
              })
              .join('')
          : '<option value="">Voz padrão do navegador (pt-BR)</option>';

      select.innerHTML = optionsHtml;
      select.value = selectedUri || voices[0]?.voiceURI || '';
      renderSpeechControls();
    }

    function startSubstantiveCatechismReading(startFromIndex = 0) {
      const entry = getDayEntry(activeDay);
      const substantiveParagraphs = getSubstantiveDayParagraphs(corpusData, entry);
      const queue = buildSubstantiveCatechismSpeechQueue(entry, substantiveParagraphs, {
        baseRate: state.preferences.speechRate,
        style: state.preferences.voiceStyle,
        startFromIndex,
      });

      speech.setOptions({
        speechRate: state.preferences.speechRate,
        voiceURI: state.preferences.preferredVoiceURI,
        voiceStyle: state.preferences.voiceStyle,
      });

      const ok = speech.playQueue(queue);
      if (!ok) showToast('Leitura em voz indisponível para este trecho.');
    }

    function formatDeduplicatedHierarchyHtml(entry) {
      const rawSegments = [entry.part, entry.section, entry.chapter]
        .map((s) => String(s || '').trim())
        .filter(Boolean);
      const uniqueSegments = [];
      for (const seg of rawSegments) {
        const prev = uniqueSegments[uniqueSegments.length - 1];
        if (!prev || normalizeTextForSearch(prev) !== normalizeTextForSearch(seg)) {
          uniqueSegments.push(seg);
        }
      }
      return uniqueSegments
        .map((seg) => `<span>${escapeHtml(seg)}</span>`)
        .join('<span class="trail-sep" aria-hidden="true">›</span>');
    }

    function renderDailyView() {
      const entry = getDayEntry(activeDay);
      const partMeta = getPartMeta(entry.partId);
      const monthBucket = getMonthBucketForDay(entry.day);
      const guide = DEVOTIONAL_GUIDES[entry.partId] || DEVOTIONAL_GUIDES.intro;
      const targetDay = getTargetDay();
      const isCompleted = Boolean(state.completedDays[String(activeDay)]);
      const isFavorite = state.favorites.includes(activeDay);

      const loadingEl = document.getElementById('daily-loading');
      const contentEl = document.getElementById('daily-content');
      if (loadingEl) loadingEl.hidden = true;
      if (contentEl) contentEl.hidden = false;

      const partBadge = document.getElementById('day-part-badge');
      if (partBadge) {
        partBadge.textContent = partMeta.pillarLabel;
        partBadge.style.background = partMeta.colorHex;
      }

      document.getElementById('day-range-pill').textContent = entry.documentId
        ? 'Documento Pontifício'
        : `CIC ${entry.rangeLabel} (${entry.paragraphCount} §)`;
      const monthPill = document.getElementById('day-month-pill');
      if (monthPill) {
        monthPill.textContent = `${monthBucket.label} · ${monthBucket.monthName}`;
      }
      document.getElementById('day-time-pill').textContent = `~${entry.estimatedMinutes} min`;
      document.getElementById('day-heading').textContent = `Dia ${entry.day} de 365`;

      const trailEl = document.getElementById('day-hierarchy-trail');
      if (trailEl) {
        trailEl.innerHTML = formatDeduplicatedHierarchyHtml(entry);
      }

      const notTodayBanner = document.getElementById('day-not-today-banner');
      if (activeDay !== targetDay) {
        notTodayBanner.hidden = false;
        notTodayBanner.innerHTML = `<span>Você está consultando o <strong>Dia ${activeDay}</strong> · Sua leitura atual está no <strong>Dia ${targetDay}</strong>.</span>`;
      } else {
        notTodayBanner.hidden = true;
      }

      document.getElementById('day-selector-input').value = String(activeDay);
      document.getElementById('btn-prev-day').disabled = activeDay <= 1;
      document.getElementById('btn-next-day').disabled = activeDay >= 365;
      document.getElementById('btn-today-shortcut').textContent = `Dia Atual (Dia ${targetDay})`;

      const nextPendingBtn = document.getElementById('btn-next-pending');
      if (nextPendingBtn) {
        const nextPendingDay = findNextPendingDay(activeDay);
        const hasAnotherPending = nextPendingDay !== null && nextPendingDay !== activeDay;
        nextPendingBtn.disabled = !hasAnotherPending;
        nextPendingBtn.title =
          nextPendingDay === null
            ? 'Todos os 365 dias já foram concluídos'
            : nextPendingDay === activeDay
              ? `Apenas o Dia ${activeDay} está pendente`
              : `Ir para o próximo dia pendente (Dia ${nextPendingDay})`;
      }

      const favBtn = document.getElementById('btn-favorite-day');
      favBtn.setAttribute('aria-pressed', String(isFavorite));
      favBtn.classList.toggle('btn-favorite-active', isFavorite);
      favBtn.innerHTML = renderIcon(isFavorite ? 'starSolid' : 'starOutline', 'ui-icon');
      favBtn.title = isFavorite ? 'Remover dos favoritos' : 'Salvar nos favoritos';

      const stepDonePill = document.getElementById('step-pill-done');
      if (stepDonePill) {
        stepDonePill.classList.toggle('done-step', isCompleted);
        stepDonePill.innerHTML = isCompleted ? '<span>✓</span> Concluído' : '<span>4</span> Concluir';
      }

      // Etapa 1: Oração inicial
      document.getElementById('opening-prayer-title').textContent = guide.openingTitle;
      document.getElementById('opening-intention').textContent = guide.intention;
      document.getElementById('opening-prayer-text').textContent = guide.openingPrayer;
      document.getElementById('opening-prayer-source').textContent = `— ${guide.openingSource}`;
      const prayerOpen = state.preferences.showOpeningPrayer;
      document.getElementById('opening-prayer-body').hidden = !prayerOpen;
      const togglePrayerBtn = document.getElementById('btn-toggle-prayer');
      togglePrayerBtn.setAttribute('aria-expanded', String(prayerOpen));
      togglePrayerBtn.textContent = prayerOpen ? 'Recolher' : 'Expandir';

      // Etapa 2: Folha Impressa com Texto Oficial do Vaticano
      const auditEl = document.getElementById('pdf-audit-callout');
      if (entry.audit?.hasRangeDiscrepancy) {
        auditEl.hidden = false;
        auditEl.innerHTML = `
          <strong>Nota de Continuidade do Plano:</strong>
          Para manter a sequência integral do Catecismo (§§ 1–2865), este dia apresenta a faixa canônica
          <strong>${escapeHtml(entry.rangeLabel)}</strong>.
        `;
      } else {
        auditEl.hidden = true;
      }

      const corpusPill = document.getElementById('corpus-status-pill');
      const readingTitle = document.getElementById('reading-block-title');
      const readingBody = document.getElementById('reading-body');
      const vaticanLink = document.getElementById('reading-vatican-link');
      const allParagraphs = getDayParagraphs(corpusData, entry);
      const substantiveParagraphs = allParagraphs.filter((p) => !p.isEndnote);
      const endnoteParagraphs = allParagraphs.filter((p) => p.isEndnote && !p.isEndnoteHeader);

      readingTitle.textContent = entry.documentId ? entry.pdfLabel : `Catecismo ${entry.rangeLabel}`;
      if (vaticanLink && isSafeVaticanUrl(entry.vaticanUrl)) {
        vaticanLink.href = entry.vaticanUrl;
      }

      readingBody.classList.toggle('drop-cap-active', Boolean(state.preferences.dropCapEnabled));

      if (substantiveParagraphs.length > 0) {
        if (corpusPill) {
          corpusPill.textContent = 'Texto Oficial da Santa Sé';
          corpusPill.className = 'pill pill-official';
        }

        const checkedSet = new Set(state.checkedParagraphs[String(activeDay)] || []);
        const substantiveHtml = substantiveParagraphs
          .map((p, idx) => {
            const isRead = p.number ? checkedSet.has(p.number) : false;
            const firstClass = idx === 0 && !p.number ? 'ccc-first-para-text' : '';
            return `
              ${p.heading ? `<div class="ccc-heading">${escapeHtml(p.heading)}</div>` : ''}
              <div class="ccc-paragraph-card ${isRead ? 'para-read' : ''}" data-para-idx="${idx}">
                <p class="ccc-paragraph ${firstClass}">
                  ${
                    p.number
                      ? `<button type="button" class="para-num-btn" data-toggle-para="${p.number}" aria-pressed="${isRead}" title="Marcar § ${p.number} como lido">${
                          isRead ? '✓ ' : ''
                        }§ ${p.number}</button>`
                      : ''
                  }${escapeHtml(p.text)}<button type="button" class="para-speak-btn" data-speak-from-idx="${idx}" aria-label="Ouvir a partir deste parágrafo" title="Ouvir com IA Neural a partir daqui">${renderIcon('volume', 'ui-icon-sm')}</button>
                </p>
              </div>
            `;
          })
          .join('');

        const endnotesHtml =
          endnoteParagraphs.length > 0
            ? `
              <details class="editorial-endnotes">
                <summary>Notas bibliográficas do documento (${endnoteParagraphs.length}) — omitidas na leitura em voz</summary>
                <ul class="editorial-endnotes-list">
                  ${endnoteParagraphs.map((n) => `<li>${escapeHtml(n.text)}</li>`).join('')}
                </ul>
              </details>
            `
            : '';

        readingBody.innerHTML = substantiveHtml + endnotesHtml;
      } else {
        if (corpusPill) {
          corpusPill.textContent = 'Texto indisponível';
          corpusPill.className = 'pill pill-warn';
        }
        readingBody.innerHTML =
          '<p class="muted">Não foi possível carregar o texto oficial do Catecismo.</p>';
      }

      // Etapa 3: Reflexão guiada e Nota pessoal
      document.getElementById('reflection-prompts').innerHTML = guide.prompts
        .map((q) => `<li>${escapeHtml(q)}</li>`)
        .join('');

      document.getElementById('note-day-label').textContent = String(activeDay);
      const noteTextarea = document.getElementById('day-note-textarea');
      const existingNote = state.notes[String(activeDay)];
      if (document.activeElement !== noteTextarea) {
        noteTextarea.value = existingNote ? existingNote.text : '';
      }
      document.getElementById('note-save-status').textContent = existingNote
        ? `Salvo em ${new Date(existingNote.updatedAt).toLocaleString('pt-BR')}`
        : 'Salvamento automático ativo';

      // Etapa 4: Conclusão
      document.getElementById('closing-prayer-text').textContent = guide.closingPrayer;
      const completeBtn = document.getElementById('btn-complete-day');
      completeBtn.setAttribute('aria-pressed', String(isCompleted));
      completeBtn.className = `btn btn-lg btn-full ${isCompleted ? 'btn-success' : 'btn-primary'}`;
      completeBtn.textContent = isCompleted
        ? `✓ Dia ${activeDay} concluído (clique para desmarcar)`
        : `Marcar Dia ${activeDay} como concluído (+25 XP · Acender Ofensiva)`;

      const advanceBtn = document.getElementById('btn-advance-next-day');
      advanceBtn.hidden = !isCompleted || activeDay >= 365;
      advanceBtn.textContent = `Avançar para o Dia ${Math.min(365, activeDay + 1)} →`;

      renderGlobalProgressChrome();
      renderAccountChrome();
      renderVoiceOptions();
      renderSpeechControls();
    }

    function renderOverviewView() {
      const metrics = computeProgressMetrics();
      const g = metrics.gamification;

      document.getElementById('overview-metrics').innerHTML = `
        <div class="metric-card">
          <div class="kicker">Concluído (Dias)</div>
          <div class="metric-value">${metrics.pctDays.toFixed(1)}%</div>
          <div class="muted-sm">${metrics.completedDaysCount} de 365 dias</div>
        </div>
        <div class="metric-card">
          <div class="kicker">Parágrafos Lidos</div>
          <div class="metric-value">${metrics.completedParagraphs.toLocaleString('pt-BR')}</div>
          <div class="muted-sm">de 2.865 (${metrics.pctParagraphs.toFixed(1)}%)</div>
        </div>
        <div class="metric-card">
          <div class="kicker">Ofensiva Diária</div>
          <div class="metric-value">${renderIcon('flame', 'flame-svg')} ${metrics.currentStreak}d</div>
          <div class="muted-sm">Recorde: ${metrics.bestStreak} dia${metrics.bestStreak === 1 ? '' : 's'}</div>
        </div>
        <div class="metric-card">
          <div class="kicker">Nível &amp; XP</div>
          <div class="metric-value">${g.totalXp.toLocaleString('pt-BR')} XP</div>
          <div class="muted-sm inline-icon-wrap">${renderIcon(g.currentLevel.iconKey, 'ui-icon-sm')} ${escapeHtml(g.currentLevel.title)}</div>
        </div>
      `;

      const achBanner = document.getElementById('overview-achievements-strip');
      if (achBanner) {
        achBanner.innerHTML = `
          <div class="row-between">
            <div>
              <div class="kicker">Conquistas &amp; Perseverança</div>
              <h2 class="card-title inline-icon-wrap">${renderIcon(g.currentLevel.iconKey, 'ui-icon')} Nível ${g.currentLevel.level} · ${escapeHtml(g.currentLevel.title)} (${g.unlockedAchievements.length}/${g.totalAchievements} medalhas)</h2>
              <div class="muted-sm mt-4">${
                g.nextLevel
                  ? `Faltam ${g.daysToNextLevel} dia(s) concluído(s) para alcançar ${escapeHtml(g.nextLevel.title)}.`
                  : 'Você alcançou o grau máximo da jornada!'
              }</div>
            </div>
            <button type="button" class="btn btn-primary" data-open-gamification>Abrir Central de Ofensiva &amp; Medalhas</button>
          </div>
        `;
      }

      document.getElementById('parts-progress-list').innerHTML = planData.parts
        .map((part) => {
          const total = part.endDay - part.startDay + 1;
          let done = 0;
          for (let d = part.startDay; d <= part.endDay; d += 1) {
            if (state.completedDays[String(d)]) done += 1;
          }
          const pct = Math.round((done / total) * 100);
          return `
            <div class="part-progress-item">
              <div class="row-between">
                <span><strong>${escapeHtml(part.shortTitle)}</strong> <span class="muted-sm">(Dias ${part.startDay}–${part.endDay})</span></span>
                <strong>${done}/${total} (${pct}%)</strong>
              </div>
              <div class="mini-bar" aria-hidden="true">
                <div class="mini-bar-fill" style="width:${pct}%;background:${escapeHtml(part.colorHex)}"></div>
              </div>
            </div>
          `;
        })
        .join('');

      const monthGrid = document.getElementById('overview-month-grid');
      if (monthGrid) {
        const allPct = Math.round((metrics.completedDaysCount / 365) * 100);
        const allBtnHtml = `
          <button
            type="button"
            class="month-btn"
            role="tab"
            aria-selected="${String(selectedMonthFilter === 'all')}"
            data-month-filter="all"
          >
            <span class="month-btn-top">
              <span class="month-btn-label">Todos os 12</span>
              <span class="month-btn-count">${metrics.completedDaysCount}/365</span>
            </span>
            <span class="month-btn-sub">Jornada completa</span>
            <span class="month-btn-bar" aria-hidden="true"><span class="month-btn-fill" style="width:${allPct}%"></span></span>
          </button>
        `;

        const monthsHtml = MONTH_BUCKETS.map((m) => {
          let doneInMonth = 0;
          for (let d = m.startDay; d <= m.endDay; d += 1) {
            if (state.completedDays[String(d)]) doneInMonth += 1;
          }
          const pctMonth = Math.round((doneInMonth / m.daysCount) * 100);
          const isSelected = selectedMonthFilter === m.index;
          return `
            <button
              type="button"
              class="month-btn"
              role="tab"
              aria-selected="${String(isSelected)}"
              data-month-filter="${m.index}"
            >
              <span class="month-btn-top">
                <span class="month-btn-label">${escapeHtml(m.label)} · ${escapeHtml(m.shortName)}</span>
                <span class="month-btn-count">${doneInMonth}/${m.daysCount}</span>
              </span>
              <span class="month-btn-sub">Dias ${m.startDay}–${m.endDay}</span>
              <span class="month-btn-bar" aria-hidden="true"><span class="month-btn-fill" style="width:${pctMonth}%"></span></span>
            </button>
          `;
        }).join('');

        monthGrid.innerHTML = allBtnHtml + monthsHtml;
      }

      const partFilter = document.getElementById('overview-part-filter').value;
      const statusFilter = document.getElementById('overview-status-filter').value;

      const matchesDayFilters = (d) => {
        if (partFilter !== 'all' && d.partId !== partFilter) return false;
        const isDone = Boolean(state.completedDays[String(d.day)]);
        if (statusFilter === 'completed' && !isDone) return false;
        if (statusFilter === 'pending' && isDone) return false;
        if (statusFilter === 'favorites' && !state.favorites.includes(d.day)) return false;
        if (statusFilter === 'notes' && !state.notes[String(d.day)]) return false;
        return true;
      };

      const bucketsToShow =
        selectedMonthFilter === 'all'
          ? MONTH_BUCKETS
          : MONTH_BUCKETS.filter((m) => m.index === selectedMonthFilter);

      let totalMatched = 0;
      const sectionsHtml = [];

      for (const m of bucketsToShow) {
        const daysInMonth = planData.days.filter(
          (d) => d.day >= m.startDay && d.day <= m.endDay && matchesDayFilters(d),
        );
        if (daysInMonth.length === 0) continue;
        totalMatched += daysInMonth.length;

        let doneInMonth = 0;
        for (let d = m.startDay; d <= m.endDay; d += 1) {
          if (state.completedDays[String(d)]) doneInMonth += 1;
        }

        const firstDayObj = daysInMonth[0];
        const lastDayObj = daysInMonth[daysInMonth.length - 1];
        const rangeHint =
          firstDayObj.documentId && lastDayObj.endParagraph
            ? `Docs Pontifícios – § ${lastDayObj.endParagraph}`
            : firstDayObj.startParagraph && lastDayObj.endParagraph
              ? `CIC §§ ${firstDayObj.startParagraph}–${lastDayObj.endParagraph}`
              : '';

        const bodyHtml =
          overviewMode === 'grid'
            ? `<div class="days-grid">${daysInMonth
                .map((d) => {
                  const isDone = Boolean(state.completedDays[String(d.day)]);
                  const isCur = d.day === activeDay;
                  const badge = state.favorites.includes(d.day)
                    ? '★'
                    : state.notes[String(d.day)]
                      ? '✎'
                      : '';
                  return `
                    <button
                      type="button"
                      class="day-cell ${isDone ? 'completed' : ''} ${isCur ? 'current' : ''}"
                      data-open-day="${d.day}"
                      title="Dia ${d.day} (${escapeHtml(m.monthName)}): ${escapeHtml(d.rangeLabel)} — ${escapeHtml(d.chapter || d.section)}"
                    >
                      ${badge ? `<span class="day-cell-badge" aria-hidden="true">${badge}</span>` : ''}
                      <span>D${d.day}</span>
                      <span class="day-cell-sub">${d.documentId ? 'Doc' : `§${d.startParagraph}`}</span>
                    </button>
                  `;
                })
                .join('')}</div>`
            : `<div class="days-list">${daysInMonth
                .map((d) => {
                  const isDone = Boolean(state.completedDays[String(d.day)]);
                  return `
                    <div class="day-list-item ${isDone ? 'completed' : ''}">
                      <div class="min-w-0 flex-1">
                        <div class="row wrap gap-6">
                          <strong>Dia ${d.day}</strong>
                          <span class="pill">${escapeHtml(d.rangeLabel)}</span>
                        </div>
                        <div class="muted-sm">${escapeHtml(d.part)}${
                          d.section && d.section !== d.part ? ` · ${escapeHtml(d.section)}` : ''
                        }${d.chapter ? ` · ${escapeHtml(d.chapter)}` : ''}</div>
                      </div>
                      <div class="row">
                        <button type="button" class="btn btn-sm" data-open-day="${d.day}">Abrir</button>
                        <button type="button" class="btn btn-sm ${isDone ? 'btn-success' : ''}" data-quick-toggle="${d.day}">
                          ${isDone ? '✓ Concluído' : 'Concluir'}
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join('')}</div>`;

        sectionsHtml.push(`
          <section class="month-section-card" data-month-section="${m.monthNumber}" aria-label="${escapeHtml(m.label)} — ${escapeHtml(m.monthName)}">
            <header class="month-section-header">
              <div>
                <div class="kicker">${escapeHtml(m.label)} · Dias ${m.startDay} a ${m.endDay}</div>
                <h3 class="month-section-title">${escapeHtml(m.monthName)}${rangeHint ? ` <span class="muted-sm">(${escapeHtml(rangeHint)})</span>` : ''}</h3>
              </div>
              <span class="pill ${doneInMonth === m.daysCount ? 'pill-success' : ''}">
                ${doneInMonth}/${m.daysCount} concluídos
              </span>
            </header>
            ${bodyHtml}
          </section>
        `);
      }

      document.getElementById('overview-count-label').textContent =
        selectedMonthFilter === 'all'
          ? `Exibindo ${totalMatched} de 365 dias distribuídos nos 12 meses.`
          : `Exibindo ${totalMatched} dia(s) em ${MONTH_BUCKETS[selectedMonthFilter].label} (${MONTH_BUCKETS[selectedMonthFilter].monthName}).`;

      const container = document.getElementById('overview-days-container');
      container.innerHTML =
        sectionsHtml.length > 0
          ? sectionsHtml.join('')
          : '<p class="muted">Nenhum dia corresponde aos filtros selecionados.</p>';
    }

    function highlightSafeSnippet(snippet, rawQuery) {
      const escaped = escapeHtml(snippet);
      const terms = String(rawQuery || '')
        .trim()
        .split(/\s+/)
        .filter((t) => t.length >= 3)
        .slice(0, 4);
      if (terms.length === 0) return escaped;
      const regexSrc = terms.map((t) => escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      try {
        return escaped.replace(new RegExp(`(${regexSrc})`, 'gi'), '<mark>$1</mark>');
      } catch {
        return escaped;
      }
    }

    function renderSearchResults() {
      const input = document.getElementById('search-input');
      const resultsEl = document.getElementById('search-results');
      const rawQuery = (input?.value || '').trim();

      if (!rawQuery) {
        resultsEl.innerHTML =
          '<p class="muted-sm">Digite um número do Catecismo (<code>1</code> a <code>2865</code>), um dia (<code>dia 137</code>), um tema do sumário ou qualquer palavra do texto oficial (ex.: <code>Eucaristia</code>, <code>bem-aventurança</code>).</p>';
        return;
      }

      const matches = [];
      const seenKeys = new Set();

      const dayMatch = rawQuery.match(/^(?:dia\s*|#)(\d{1,3})$/i);
      if (dayMatch) {
        const dNum = Number(dayMatch[1]);
        if (dNum >= 1 && dNum <= 365) {
          const entry = getDayEntry(dNum);
          seenKeys.add(`day:${entry.day}`);
          matches.push({ entry, badge: `Dia ${entry.day}`, reason: 'Correspondência direta por dia', snippet: '' });
        }
      }

      const paraMatch = rawQuery.match(/^(?:§|n[º°]?\.?|cic)?\s*(\d{1,4})$/i);
      if (paraMatch) {
        const num = Number(paraMatch[1]);
        if (num >= 1 && num <= 2865) {
          const found = planData.days.find(
            (d) => d.startParagraph !== null && num >= d.startParagraph && num <= d.endParagraph,
          );
          if (found) {
            const paraObj = corpusData?.paragraphs?.[String(num)];
            seenKeys.add(`para:${num}`);
            matches.push({
              entry: found,
              badge: `CIC § ${num}`,
              reason: `Parágrafo oficial localizado no Dia ${found.day}`,
              snippet: paraObj ? paraObj.text.slice(0, 220) + (paraObj.text.length > 220 ? '…' : '') : '',
            });
          }
        }
      }

      const normQuery = normalizeTextForSearch(rawQuery);
      if (normQuery.length >= 2) {
        for (const d of planData.days) {
          const haystack = normalizeTextForSearch(
            `${d.part} ${d.section} ${d.chapter || ''} ${d.pdfLabel || ''} ${d.rangeLabel}`,
          );
          const noteText = state.notes[String(d.day)]?.text || '';
          if (haystack.includes(normQuery) && !seenKeys.has(`day:${d.day}`)) {
            seenKeys.add(`day:${d.day}`);
            matches.push({ entry: d, badge: d.rangeLabel, reason: 'Sumário do Catecismo', snippet: '' });
          } else if (noteText && normalizeTextForSearch(noteText).includes(normQuery)) {
            matches.push({
              entry: d,
              badge: `Nota · Dia ${d.day}`,
              reason: 'Encontrado nas suas anotações pessoais',
              snippet: noteText.slice(0, 180),
            });
          }
          if (matches.length >= 15) break;
        }
      }

      if (normQuery.length >= 3 && corpusData?.hasFullText) {
        const fullHits = searchFullTextCorpus(corpusData, planData.days, rawQuery, 25);
        for (const hit of fullHits) {
          if (seenKeys.has(`para:${hit.paragraph}`)) continue;
          seenKeys.add(`para:${hit.paragraph}`);
          matches.push({
            entry: hit.dayEntry,
            badge: `CIC § ${hit.paragraph}`,
            reason: hit.heading ? `Texto Oficial · ${hit.heading}` : 'Texto Oficial do Vaticano',
            snippet: hit.snippet,
          });
        }
      }

      if (matches.length === 0) {
        resultsEl.innerHTML = `<p class="muted">Nenhum resultado encontrado para "<strong>${escapeHtml(rawQuery)}</strong>".</p>`;
        return;
      }

      resultsEl.innerHTML = matches
        .slice(0, 35)
        .map(
          ({ entry, badge, reason, snippet }) => `
            <button type="button" class="result-item" data-open-day="${entry.day}">
              <div class="min-w-0 flex-1">
                <div class="row wrap gap-8">
                  <strong>Dia ${entry.day}</strong>
                  <span class="pill">${escapeHtml(badge)}</span>
                  <span class="muted-sm">${escapeHtml(reason)}</span>
                </div>
                <div class="muted-sm">${escapeHtml(entry.part)}${
                  entry.section && entry.section !== entry.part ? ` · ${escapeHtml(entry.section)}` : ''
                }${entry.chapter ? ` · ${escapeHtml(entry.chapter)}` : ''}</div>
                ${snippet ? `<p class="search-snippet">${highlightSafeSnippet(snippet, rawQuery)}</p>` : ''}
              </div>
              <span class="btn btn-sm btn-primary">Abrir →</span>
            </button>
          `,
        )
        .join('');
    }

    function renderSavedLists() {
      const favBadge = document.getElementById('favorites-count-badge');
      const favList = document.getElementById('favorites-list');
      favBadge.textContent = String(state.favorites.length);

      if (state.favorites.length === 0) {
        favList.innerHTML = '<p class="muted-sm">Nenhum dia favoritado ainda. Use o ícone de estrela na tela de leitura.</p>';
      } else {
        favList.innerHTML = state.favorites
          .map((dayNum) => {
            const d = getDayEntry(dayNum);
            return `
              <button type="button" class="result-item" data-open-day="${d.day}">
                <div>
                  <strong>Dia ${d.day} · ${escapeHtml(d.rangeLabel)}</strong>
                  <div class="muted-sm">${escapeHtml(d.chapter || d.section)}</div>
                </div>
                <span>→</span>
              </button>
            `;
          })
          .join('');
      }

      const noteEntries = Object.entries(state.notes).sort((a, b) => Number(a[0]) - Number(b[0]));
      document.getElementById('notes-count-badge').textContent = String(noteEntries.length);
      const notesList = document.getElementById('notes-list');

      if (noteEntries.length === 0) {
        notesList.innerHTML = '<p class="muted-sm">Nenhuma anotação pessoal salva ainda.</p>';
      } else {
        notesList.innerHTML = noteEntries
          .map(([dayKey, note]) => {
            const d = getDayEntry(Number(dayKey));
            const excerpt = note.text.length > 130 ? `${note.text.slice(0, 130)}…` : note.text;
            return `
              <button type="button" class="result-item" data-open-day="${d.day}">
                <div class="min-w-0">
                  <strong>Dia ${d.day} · ${escapeHtml(d.rangeLabel)}</strong>
                  <div class="muted-sm">${escapeHtml(excerpt)}</div>
                </div>
                <span>→</span>
              </button>
            `;
          })
          .join('');
      }
    }

    function resetConfirmControlsUi(confirming) {
      const askBtn = document.getElementById('btn-ask-reset');
      const cancelBtn = document.getElementById('btn-cancel-reset');
      const confirmBtn = document.getElementById('btn-confirm-reset');
      if (askBtn) askBtn.hidden = confirming;
      if (cancelBtn) cancelBtn.hidden = !confirming;
      if (confirmBtn) confirmBtn.hidden = !confirming;
    }

    function renderSettingsView() {
      applyTypographyAndTheme();
      renderAccountChrome();
      resetConfirmControlsUi(false);

      const authBadge = document.getElementById('settings-auth-badge');
      const accountPanel = document.getElementById('settings-account-panel');
      if (authUser) {
        authBadge.textContent = 'Google Conectado';
        authBadge.className = 'pill pill-success';
        accountPanel.innerHTML = `
          <div class="status-box">
            <div class="row gap-10">
              ${renderAvatarHtml(authUser)}
              <div class="account-meta">
                <div class="account-name">${escapeHtml(authUser.name)}</div>
                <div class="account-email">${escapeHtml(authUser.email)}</div>
              </div>
            </div>
            <div class="muted-sm">Seu progresso, ofensiva, conquistas e anotações estão vinculados a esta conta.</div>
          </div>
          <div class="row wrap gap-8">
            <button type="button" class="btn btn-primary" data-open-account-modal>Gerenciar Conta Google</button>
            <button type="button" class="btn btn-danger" id="btn-settings-signout">Sair da Conta</button>
          </div>
        `;
        document.getElementById('btn-settings-signout')?.addEventListener('click', () => googleAuth.signOut());
      } else {
        authBadge.textContent = 'Visitante';
        authBadge.className = 'pill pill-subtle';
        accountPanel.innerHTML = `
          <div class="status-box">
            <strong>Modo Visitante Ativo</strong>
            <div class="muted-sm">Sem login, a leitura diária começa sempre no Dia 1. Entre com o Google para retomar sempre do seu dia atual de leitura e salvar suas conquistas.</div>
          </div>
          <button type="button" class="google-trigger-btn" data-open-account-modal>
            <svg class="google-g-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.26a7.2 7.2 0 0 1 0-4.52V6.63H1.29a12 12 0 0 0 0 10.74l3.99-3.11z"/>
              <path fill="#EA4335" d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.63l3.99 3.11c.95-2.85 3.6-4.96 6.72-4.96z"/>
            </svg>
            <span>Entrar / Vincular com Conta Google</span>
          </button>
        `;
      }
    }

    function switchView(viewName) {
      activeView = viewName;
      document.querySelectorAll('.view-panel').forEach((panel) => {
        panel.hidden = panel.id !== `view-${viewName}`;
      });
      document.querySelectorAll('[data-view]').forEach((btn) => {
        const isCurrent = btn.dataset.view === viewName;
        btn.classList.toggle('active', isCurrent);
        if (isCurrent) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });

      if (viewName === 'daily') renderDailyView();
      if (viewName === 'overview') renderOverviewView();
      if (viewName === 'search') {
        renderSearchResults();
        renderSavedLists();
      }
      if (viewName === 'settings') renderSettingsView();
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }

    function selectDay(dayNumber, { navigateToDaily = true, updateHash = true } = {}) {
      const clamped = Math.min(365, Math.max(1, Math.round(Number(dayNumber) || 1)));
      if (activeDay !== clamped) speech.stop();
      activeDay = clamped;
      state.lastAccessedDay = clamped;
      state.lastAccessedDate = getLocalDateKey();
      persistCurrentState();

      if (updateHash && typeof history !== 'undefined' && typeof history.replaceState === 'function') {
        try {
          history.replaceState(null, '', `#dia-${clamped}`);
        } catch {
          // Alguns navegadores restringem history.replaceState em file://
        }
      }

      if (navigateToDaily) switchView('daily');
      else renderDailyView();
    }

    function toggleDayComplete(dayNumber) {
      const key = String(dayNumber);
      if (state.completedDays[key]) {
        delete state.completedDays[key];
        persistCurrentState();
        showToast(`Dia ${dayNumber} marcado como pendente.`);
        if (activeView === 'daily') renderDailyView();
        if (activeView === 'overview') renderOverviewView();
        renderGlobalProgressChrome();
        return;
      }

      const beforeUnlockedIds = new Set(
        computeProgressMetrics().gamification.unlockedAchievements.map((a) => a.id),
      );

      state.completedDays[key] = getLocalDateKey();
      persistCurrentState();
      triggerAndroidHaptic();

      const afterMetrics = computeProgressMetrics();
      const newlyUnlocked = afterMetrics.gamification.unlockedAchievements.filter(
        (a) => !beforeUnlockedIds.has(a.id),
      );

      if (activeView === 'daily') renderDailyView();
      if (activeView === 'overview') renderOverviewView();
      renderGlobalProgressChrome();

      openGamificationModal({
        mode: 'celebration',
        completedDay: dayNumber,
        newlyUnlocked,
      });
    }

    function resolveInitialDay() {
      try {
        const hashMatch = String(window.location?.hash || '').match(/dia-(\d{1,3})/i);
        if (hashMatch) {
          const num = Number(hashMatch[1]);
          if (num >= 1 && num <= 365) return num;
        }
        const params = new URLSearchParams(String(window.location?.search || ''));
        const queryDay = Number(params.get('dia'));
        if (Number.isInteger(queryDay) && queryDay >= 1 && queryDay <= 365) {
          return queryDay;
        }
      } catch {
        // Continua para regra padrão
      }

      return resolveCurrentReadingDay(state, authUser);
    }

    function handleVoiceSelectionChange(newVoiceUri) {
      state.preferences.preferredVoiceURI = newVoiceUri;
      speech.setOptions({ voiceURI: newVoiceUri });
      persistCurrentState();
      renderVoiceOptions();
      const status = speech.getStatus();
      if (status.status === 'speaking') {
        startSubstantiveCatechismReading(status.activeParaIndex ?? 0);
      }
    }

    function bindEvents() {
      document.querySelectorAll('[data-view]').forEach((btn) => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
      });

      document.querySelectorAll('[data-quick-theme], [data-theme-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.preferences.theme = btn.dataset.quickTheme || btn.dataset.themeChoice;
          persistCurrentState();
          applyTypographyAndTheme();
        });
      });

      document.getElementById('btn-prev-day')?.addEventListener('click', () => selectDay(activeDay - 1));
      document.getElementById('btn-next-day')?.addEventListener('click', () => selectDay(activeDay + 1));
      document.getElementById('btn-today-shortcut')?.addEventListener('click', () => {
        const targetDay = getTargetDay();
        if (activeDay === targetDay) {
          showToast(`Você já está no seu dia atual de leitura (Dia ${targetDay}).`);
          return;
        }
        selectDay(targetDay);
      });
      document.getElementById('mobile-account-btn')?.addEventListener('click', openAccountModal);
      document.getElementById('btn-hero-google')?.addEventListener('click', openAccountModal);
      document.getElementById('btn-close-account-modal')?.addEventListener('click', closeAccountModal);
      document.getElementById('account-modal')?.addEventListener('click', (event) => {
        if (event.target.id === 'account-modal') closeAccountModal();
      });
      document.getElementById('gamification-modal')?.addEventListener('click', (event) => {
        if (event.target.id === 'gamification-modal') closeGamificationModal();
      });

      document.getElementById('btn-next-pending')?.addEventListener('click', () => {
        const nextPending = findNextPendingDay(activeDay);
        if (nextPending === null) {
          showToast('Parabéns! Todos os 365 dias do plano já foram concluídos.');
          return;
        }
        if (nextPending === activeDay) {
          showToast(`O Dia ${activeDay} é o último dia pendente restante do plano!`);
          return;
        }
        selectDay(nextPending);
      });

      document.getElementById('day-selector-input')?.addEventListener('change', (event) => {
        selectDay(event.target.value);
      });

      document.getElementById('btn-favorite-day')?.addEventListener('click', () => {
        const idx = state.favorites.indexOf(activeDay);
        if (idx >= 0) {
          state.favorites.splice(idx, 1);
          showToast(`Dia ${activeDay} removido dos favoritos.`);
        } else {
          state.favorites.push(activeDay);
          state.favorites.sort((a, b) => a - b);
          showToast(`Dia ${activeDay} salvo nos favoritos.`);
        }
        persistCurrentState();
        renderDailyView();
      });

      document.getElementById('btn-toggle-prayer')?.addEventListener('click', () => {
        state.preferences.showOpeningPrayer = !state.preferences.showOpeningPrayer;
        persistCurrentState();
        renderDailyView();
      });

      document.getElementById('btn-complete-day')?.addEventListener('click', () => toggleDayComplete(activeDay));
      document.getElementById('btn-advance-next-day')?.addEventListener('click', () => selectDay(activeDay + 1));

      document.getElementById('day-note-textarea')?.addEventListener('input', (event) => {
        const text = event.target.value;
        const statusEl = document.getElementById('note-save-status');
        if (statusEl) statusEl.textContent = 'Salvando...';
        clearTimeout(noteDebounceTimer);
        noteDebounceTimer = setTimeout(() => {
          const key = String(activeDay);
          if (text.trim()) {
            state.notes[key] = { text: text.slice(0, 12000), updatedAt: new Date().toISOString() };
            if (statusEl) statusEl.textContent = `Salvo em ${new Date().toLocaleTimeString('pt-BR')}`;
          } else {
            delete state.notes[key];
            if (statusEl) statusEl.textContent = 'Nota limpa';
          }
          persistCurrentState();
          renderGlobalProgressChrome();
        }, 280);
      });

      document.getElementById('btn-speech-play')?.addEventListener('click', () => {
        const cur = speech.getStatus();
        if (cur.status === 'paused') {
          speech.resume();
          return;
        }
        startSubstantiveCatechismReading(0);
      });
      document.getElementById('btn-speech-pause')?.addEventListener('click', () => speech.pause());
      document.getElementById('btn-speech-stop')?.addEventListener('click', () => speech.stop());
      document.getElementById('btn-speech-prev')?.addEventListener('click', () => speech.stepSegment(-1));
      document.getElementById('btn-speech-next')?.addEventListener('click', () => speech.stepSegment(1));

      document.getElementById('daily-voice-select')?.addEventListener('change', (event) => {
        handleVoiceSelectionChange(event.target.value);
      });

      document.querySelectorAll('[data-voice-style]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextStyle = btn.dataset.voiceStyle;
          if (!nextStyle) return;
          state.preferences.voiceStyle = nextStyle;
          speech.setOptions({ voiceStyle: nextStyle });
          persistCurrentState();
          renderSpeechControls();
          const status = speech.getStatus();
          if (status.status === 'speaking') {
            startSubstantiveCatechismReading(status.activeParaIndex ?? 0);
          }
        });
      });

      document.addEventListener('click', (event) => {
        const target = event.target?.closest?.('button');
        if (!target) return;

        if (target.hasAttribute('data-open-gamification')) {
          openGamificationModal({ mode: 'hub' });
          return;
        }
        if (target.hasAttribute('data-close-gamification')) {
          closeGamificationModal();
          return;
        }
        if (target.dataset.gamifyAdvance) {
          closeGamificationModal();
          selectDay(Number(target.dataset.gamifyAdvance));
          return;
        }
        if (target.hasAttribute('data-open-account-modal')) {
          openAccountModal();
          return;
        }
        if (target.hasAttribute('data-close-account-modal')) {
          closeAccountModal();
          return;
        }
        if (target.dataset.monthFilter !== undefined) {
          selectedMonthFilter =
            target.dataset.monthFilter === 'all' ? 'all' : Number(target.dataset.monthFilter);
          renderOverviewView();
          return;
        }
        if (target.dataset.quickSearch) {
          const input = document.getElementById('search-input');
          if (input) {
            input.value = target.dataset.quickSearch;
            renderSearchResults();
          }
          return;
        }
        if (target.dataset.openDay) {
          selectDay(Number(target.dataset.openDay));
          return;
        }
        if (target.dataset.quickToggle) {
          toggleDayComplete(Number(target.dataset.quickToggle));
          return;
        }
        if (target.dataset.speakFromIdx !== undefined) {
          const idx = Number(target.dataset.speakFromIdx) || 0;
          startSubstantiveCatechismReading(idx);
          return;
        }
        if (target.dataset.togglePara) {
          const pNum = Number(target.dataset.togglePara);
          const key = String(activeDay);
          const list = new Set(state.checkedParagraphs[key] || []);
          if (list.has(pNum)) list.delete(pNum);
          else list.add(pNum);
          if (list.size > 0) {
            state.checkedParagraphs[key] = Array.from(list).sort((a, b) => a - b);
          } else {
            delete state.checkedParagraphs[key];
          }
          persistCurrentState();
          renderDailyView();
        }
      });

      document.getElementById('overview-part-filter')?.addEventListener('change', renderOverviewView);
      document.getElementById('overview-status-filter')?.addEventListener('change', renderOverviewView);
      document.querySelectorAll('[data-overview-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          overviewMode = btn.dataset.overviewMode;
          document.querySelectorAll('[data-overview-mode]').forEach((b) => {
            const active = b.dataset.overviewMode === overviewMode;
            b.classList.toggle('btn-primary', active);
            b.setAttribute('aria-pressed', String(active));
          });
          renderOverviewView();
        });
      });

      document.getElementById('search-input')?.addEventListener('input', renderSearchResults);
      document.getElementById('btn-clear-search')?.addEventListener('click', () => {
        const input = document.getElementById('search-input');
        if (input) {
          input.value = '';
          input.focus?.();
        }
        renderSearchResults();
      });

      document.getElementById('btn-font-dec')?.addEventListener('click', () => {
        const idx = FONT_SCALE_STEPS.findIndex((s) => s >= state.preferences.fontScale - 0.01);
        const nextIdx = Math.max(0, (idx === -1 ? 2 : idx) - 1);
        state.preferences.fontScale = FONT_SCALE_STEPS[nextIdx];
        persistCurrentState();
        applyTypographyAndTheme();
      });
      document.getElementById('btn-font-inc')?.addEventListener('click', () => {
        const idx = FONT_SCALE_STEPS.findIndex((s) => s >= state.preferences.fontScale - 0.01);
        const nextIdx = Math.min(FONT_SCALE_STEPS.length - 1, (idx === -1 ? 2 : idx) + 1);
        state.preferences.fontScale = FONT_SCALE_STEPS[nextIdx];
        persistCurrentState();
        applyTypographyAndTheme();
      });
      document.getElementById('btn-font-reset')?.addEventListener('click', () => {
        state.preferences.fontScale = 1.0;
        persistCurrentState();
        applyTypographyAndTheme();
      });
      document.querySelectorAll('[data-spacing]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.preferences.lineSpacing = btn.dataset.spacing;
          persistCurrentState();
          applyTypographyAndTheme();
        });
      });
      document.getElementById('btn-toggle-dropcap')?.addEventListener('click', () => {
        state.preferences.dropCapEnabled = !state.preferences.dropCapEnabled;
        persistCurrentState();
        applyTypographyAndTheme();
      });
      document.getElementById('btn-settings-toggle-prayer')?.addEventListener('click', () => {
        state.preferences.showOpeningPrayer = !state.preferences.showOpeningPrayer;
        persistCurrentState();
        applyTypographyAndTheme();
      });
      document.querySelectorAll('[data-streak-grace]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.preferences.streakGraceDays = Number(btn.dataset.streakGrace) || 0;
          persistCurrentState();
          applyTypographyAndTheme();
          renderGlobalProgressChrome();
          showToast(`Tolerância da ofensiva ajustada para ${state.preferences.streakGraceDays} dia(s).`);
        });
      });

      document.getElementById('btn-ask-reset')?.addEventListener('click', () => {
        resetConfirmControlsUi(true);
      });
      document.getElementById('btn-cancel-reset')?.addEventListener('click', () => {
        resetConfirmControlsUi(false);
      });
      document.getElementById('btn-confirm-reset')?.addEventListener('click', () => {
        state = createDefaultState();
        state.lastDailyWelcomeDate = getLocalDateKey();
        persistCurrentState();
        activeDay = resolveCurrentReadingDay(state, authUser);
        applyTypographyAndTheme();
        renderSettingsView();
        renderGlobalProgressChrome();
        showToast('Progresso de leitura reiniciado para o Dia 1.');
      });

      window.addEventListener(
        'scroll',
        () => {
          const bar = document.getElementById('scroll-progress-bar');
          if (!bar) return;
          const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          const pct = maxScroll > 0 ? Math.min(100, (window.scrollY / maxScroll) * 100) : 0;
          bar.style.width = `${pct.toFixed(1)}%`;
        },
        { passive: true },
      );

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          maybeOpenDailyGamificationWelcome();
        }
      });

      window.addEventListener('focus', () => {
        maybeOpenDailyGamificationWelcome();
      });

      window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          closeAccountModal();
          closeGamificationModal();
          return;
        }
        if (!event.altKey || activeView !== 'daily') return;
        if (event.key === 'ArrowLeft' && activeDay > 1) {
          event.preventDefault();
          selectDay(activeDay - 1);
        } else if (event.key === 'ArrowRight' && activeDay < 365) {
          event.preventDefault();
          selectDay(activeDay + 1);
        }
      });
    }

    function registerServiceWorker() {
      if (
        typeof window !== 'undefined' &&
        String(window.location?.hostname || '') === 'appassets.androidplatform.net'
      ) {
        return;
      }
      if (
        typeof window !== 'undefined' &&
        /^https?:$/i.test(String(window.location?.protocol || '')) &&
        typeof navigator !== 'undefined' &&
        'serviceWorker' in navigator
      ) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
            // Fallback silencioso
          });
        });
      }
    }

    function refreshVaticanFavicon() {
      if (typeof document === 'undefined' || !document.head) return;
      try {
        const existing = document.querySelectorAll('link[rel*="icon"]');
        if (!existing || existing.length === 0) return;
        existing.forEach((oldLink) => {
          if (typeof oldLink.cloneNode === 'function' && oldLink.parentNode) {
            const fresh = oldLink.cloneNode(true);
            oldLink.parentNode.replaceChild(fresh, oldLink);
          }
        });
      } catch {
        // Fallback silencioso em ambientes sem DOM completo
      }
    }

    async function bootstrap() {
      refreshVaticanFavicon();
      applyTypographyAndTheme();
      renderAccountChrome();

      try {
        if (
          typeof globalThis !== 'undefined' &&
          globalThis.__CATECISMO365_PLAN__ &&
          typeof globalThis.__CATECISMO365_PLAN__ === 'object'
        ) {
          planData = globalThis.__CATECISMO365_PLAN__;
        } else {
          const planResp = await fetch('./data/plan-365.json', { cache: 'no-cache' });
          if (!planResp.ok) throw new Error(`HTTP ${planResp.status} ao carregar data/plan-365.json`);
          planData = await planResp.json();
        }
        corpusData = await loadOfficialVaticanCorpus();
      } catch (err) {
        const loadingEl = document.getElementById('daily-loading');
        if (loadingEl) {
          loadingEl.innerHTML = `
            <div class="kicker">Erro de carregamento</div>
            <h1 class="page-title">Não foi possível carregar o Catecismo 365</h1>
            <p class="muted">${escapeHtml(err instanceof Error ? err.message : String(err))}</p>
          `;
        }
        return;
      }

      const partFilterSelect = document.getElementById('overview-part-filter');
      if (partFilterSelect) {
        for (const part of planData.parts) {
          const opt = document.createElement('option');
          opt.value = part.id;
          opt.textContent = `${part.shortTitle} (Dias ${part.startDay}–${part.endDay})`;
          partFilterSelect.appendChild(opt);
        }
      }

      speech.setOptions({
        speechRate: state.preferences.speechRate,
        voiceURI: state.preferences.preferredVoiceURI,
        voiceStyle: state.preferences.voiceStyle,
      });

      bindEvents();
      if (typeof window !== 'undefined') {
        window.__catecismoHandleBack = () => {
          const gamifyModal = document.getElementById('gamification-modal');
          if (gamifyModal && !gamifyModal.hidden) {
            closeGamificationModal();
            return true;
          }
          const accModal = document.getElementById('account-modal');
          if (accModal && !accModal.hidden) {
            closeAccountModal();
            return true;
          }
          if (activeView !== 'daily') {
            switchView('daily');
            return true;
          }
          return false;
        };
      }
      activeDay = resolveInitialDay();
      selectDay(activeDay, { navigateToDaily: true, updateHash: false });
      registerServiceWorker();

      // Abre automaticamente a Central de Ofensiva no 1º acesso do usuário em cada dia (ou via #ofensiva)
      const forceOfensivaHash = String(window.location?.hash || '').toLowerCase() === '#ofensiva';
      const openedDailyWelcome = maybeOpenDailyGamificationWelcome();
      if (forceOfensivaHash && !openedDailyWelcome) {
        openGamificationModal({ mode: 'hub' });
      }

      // Verificação silenciosa de integridade SHA-256 em segundo plano
      setTimeout(() => {
        void verifyCorpusSha256Async(corpusData);
      }, 15);

      if (!authUser && googleAuth.isHttpOrigin()) {
        setTimeout(() => {
          const gamifyModal = document.getElementById('gamification-modal');
          if (gamifyModal && !gamifyModal.hidden) {
            pendingInitialOneTap = true;
            googleAuth.ensureInitialized({ promptOneTap: false });
          } else {
            googleAuth.ensureInitialized({ promptOneTap: true });
          }
        }, 300);
      }
    }

    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          void bootstrap();
        });
      } else {
        void bootstrap();
      }
    }

    __modules['app'] = {  };
  })();

})();
