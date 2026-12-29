/**
 * Ponte Segura Web <-> Android Nativo (WebViewCompat.addWebMessageListener)
 *
 * Opera EXCLUSIVAMENTE quando o aplicativo roda dentro do APK/AAB oficial
 * servido por WebViewAssetLoader na origem isolada `https://appassets.androidplatform.net`.
 * Na web (GitHub Pages) e em `file://`, todas as funções atuam como no-op seguro.
 */

const ANDROID_BRIDGE_GLOBAL = 'CatecismoAndroidBridge';
export const ANDROID_NATIVE_VOICE_URI = 'android-native:pt-BR';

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

export function isAndroidNativeApp() {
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

export function postAndroidCommand(payload) {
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

export function requestAndroidGoogleSignIn(clientId) {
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

export function notifyAndroidSignOut() {
  return postAndroidCommand({ type: 'GOOGLE_SIGN_OUT' });
}

export function speakWithAndroidNativeTts(text, { rate = 1.0, pitch = 1.0 } = {}, callbacks = {}) {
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

export function stopAndroidNativeTts() {
  activeTtsUtteranceId = '';
  activeTtsCallbacks = null;
  return postAndroidCommand({ type: 'TTS_STOP' });
}

export function syncAndroidSystemBars(themeId) {
  return postAndroidCommand({
    type: 'SET_THEME',
    theme: String(themeId || 'catechism'),
  });
}

export function triggerAndroidHaptic() {
  return postAndroidCommand({ type: 'HAPTIC_TICK' });
}

export function resetAndroidBridgeForTests() {
  bridgeListenerAttached = false;
  if (pendingSignInTimer !== null) {
    clearTimeout(pendingSignInTimer);
    pendingSignInTimer = null;
  }
  pendingSignInResolver = null;
  activeTtsCallbacks = null;
  activeTtsUtteranceId = '';
}
