/**
 * Autenticação com Conta Google (Google Identity Services · OAuth 2.0 / OIDC)
 * com verificação criptográfica RS256 do id_token via Web Crypto API + JWKS oficial do Google,
 * carregamento seguro sob HTTP/HTTPS e operação resiliente sob file://.
 */

import {
  getSafeLocalStorage,
  isSafeGoogleAvatarUrl,
  isValidGoogleClientId,
  stripControlChars,
} from './security.js';
import {
  isAndroidNativeApp,
  notifyAndroidSignOut,
  requestAndroidGoogleSignIn,
} from './android-bridge.js';

export const AUTH_SESSION_STORAGE_KEY = 'catecismo365_google_session_v2';
export const LOCAL_CLIENT_ID_STORAGE_KEY = 'catecismo365_local_google_client_id_v1';
export const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
export const GOOGLE_GSI_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

let cachedJwks = null;
let cachedJwksFetchedAt = 0;
let gsiScriptRequested = false;
const JWKS_TTL_MS = 30 * 60 * 1000;

export function isHttpOriginProtocol() {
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

export function base64UrlToUint8Array(b64Url) {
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

export function decodeJwtPart(b64Url) {
  const bytes = base64UrlToUint8Array(b64Url);
  const json = new TextDecoder('utf-8').decode(bytes);
  return JSON.parse(json);
}

export function parseAndValidateGoogleClaims(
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

export async function verifyGoogleIdTokenCrypto(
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

export function getRuntimeConfig() {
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

export function resolveActiveGoogleClientId(storage = null) {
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

export function saveLocalGoogleClientId(rawClientId, storage = null) {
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

export function loadStoredSessionUser(storage = null) {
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

export function saveStoredSessionUser(user, storage = null) {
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

export function createGoogleAuthController({ onSignIn, onSignOut, onError } = {}) {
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
