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

export const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const EDITORIAL_THEMES = Object.freeze({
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

export function getSafeLocalStorage() {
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

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripControlChars(value, maxLength = 4000) {
  return String(value ?? '')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .slice(0, maxLength);
}

export function hasForbiddenKeys(obj, depth = 0) {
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

export function isValidGoogleClientId(clientId) {
  if (typeof clientId !== 'string') return false;
  const trimmed = clientId.trim();
  return /^[0-9]{6,20}-[a-z0-9_-]{8,128}\.apps\.googleusercontent\.com$/i.test(trimmed);
}

export function isSafeGoogleAvatarUrl(rawUrl) {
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

export function isSafeVaticanUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > 512) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && parsed.hostname.toLowerCase() === 'www.vatican.va';
  } catch {
    return false;
  }
}

export function isSafeCloudSyncUrl(rawUrl) {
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

export function sha256PureJs(inputBytes) {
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

export async function sha256Hex(text) {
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

export function computeRelativeLuminance(hexColor) {
  const clean = String(hexColor || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Cor hexadecimal inválida: ${hexColor}`);
  }
  const r = parseHexChannel(clean, 0);
  const g = parseHexChannel(clean, 2);
  const b = parseHexChannel(clean, 4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function computeContrastRatio(fgHex, bgHex) {
  const l1 = computeRelativeLuminance(fgHex);
  const l2 = computeRelativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}
