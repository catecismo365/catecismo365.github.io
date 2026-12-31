/**
 * Persistência local isolada por Conta Google (ou Visitante), migração v1 -> v2,
 * divisão do plano em 12 meses, resolução inteligente do dia inicial, cálculo de
 * sequência (streak) e backup JSON sanitizado com integridade SHA-256.
 */

import {
  FORBIDDEN_OBJECT_KEYS,
  getSafeLocalStorage,
  hasForbiddenKeys,
  sha256Hex,
  stripControlChars,
} from './security.js';

export const LEGACY_STORAGE_KEY_V1 = 'catecismo365_state_v1';
export const GUEST_STORAGE_KEY = 'catecismo365_state_v2_guest';
export const BACKUP_SCHEMA_VERSION = 2;
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // Proteção anti-DoS (2 MB)

export const FONT_SCALE_STEPS = Object.freeze([0.85, 0.92, 1.0, 1.1, 1.22, 1.35, 1.5]);
export const DEFAULT_VOICE_URI = 'ia-vits:pt_BR-faber-medium';
export const ALLOWED_VOICE_STYLES = new Set(['contemplative', 'natural', 'study']);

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

export const MONTH_BUCKETS = Object.freeze(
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

export function getMonthBucketForDay(dayNumber) {
  const clamped = Math.min(365, Math.max(1, Math.trunc(Number(dayNumber) || 1)));
  return (
    MONTH_BUCKETS.find((b) => clamped >= b.startDay && clamped <= b.endDay) || MONTH_BUCKETS[0]
  );
}

const ALLOWED_THEMES = new Set(['catechism', 'sepia', 'amoled']);
const ALLOWED_SPACINGS = new Set(['compact', 'editorial', 'relaxed']);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function getProfileStorageKey(authUser = null) {
  if (authUser && typeof authUser.sub === 'string' && /^[0-9]{5,40}$/.test(authUser.sub)) {
    return `catecismo365_state_v2_google_${authUser.sub}`;
  }
  return GUEST_STORAGE_KEY;
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createDefaultState(today = new Date()) {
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

export function shouldShowDailyGamificationWelcome(state, now = new Date()) {
  if (!state || typeof state !== 'object') return true;
  return state.lastDailyWelcomeDate !== getLocalDateKey(now);
}

export function getTodayPlanDay(planStartDate = null, now = new Date()) {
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
export function resolveCurrentReadingDay(state, authUser = null, now = new Date()) {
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
export function resolveTargetDayForSession(state, authUser = null, now = new Date()) {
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

export function calculateStreaks(completedDays, now = new Date(), graceDays = 0) {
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

export function hasAnyUserProgress(state) {
  if (!state || typeof state !== 'object') return false;
  return (
    Object.keys(state.completedDays || {}).length > 0 ||
    Object.keys(state.notes || {}).length > 0 ||
    (Array.isArray(state.favorites) && state.favorites.length > 0) ||
    Object.keys(state.checkedParagraphs || {}).length > 0
  );
}

export function sanitizeState(raw, fallbackDate = new Date()) {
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

export function mergeStates(currentState, incomingState) {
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

export function loadState(authUser = null, storage = null) {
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

export function saveState(state, authUser = null, storage = null) {
  try {
    const activeStorage = storage || getSafeLocalStorage();
    const stamped = { ...sanitizeState(state), updatedAt: new Date().toISOString() };
    activeStorage.setItem(getProfileStorageKey(authUser), JSON.stringify(stamped));
    return true;
  } catch {
    return false;
  }
}

export function clearProfileState(authUser = null, storage = null) {
  try {
    const activeStorage = storage || getSafeLocalStorage();
    activeStorage.removeItem(getProfileStorageKey(authUser));
  } catch {
    // Ignora
  }
}

export async function createExportPayload(state, authUser = null, now = new Date()) {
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

export async function parseBackupJson(jsonText) {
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
