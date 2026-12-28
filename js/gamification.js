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

import { getLocalDateKey } from './storage.js';

export const STREAK_MILESTONES = Object.freeze([1, 3, 7, 14, 21, 30, 60, 90, 180, 365]);

export const CATECHETICAL_LEVELS = Object.freeze([
  Object.freeze({ level: 1, title: 'Catecúmeno', minDays: 0, iconKey: 'sprout', emblem: 'I' }),
  Object.freeze({ level: 2, title: 'Neófito na Fé', minDays: 3, iconKey: 'candle', emblem: 'II' }),
  Object.freeze({ level: 3, title: 'Discípulo da Verdade', minDays: 10, iconKey: 'book', emblem: 'III' }),
  Object.freeze({ level: 4, title: 'Peregrino da Tradição', minDays: 30, iconKey: 'dove', emblem: 'IV' }),
  Object.freeze({ level: 5, title: 'Sentinela do Credo', minDays: 75, iconKey: 'shield', emblem: 'V' }),
  Object.freeze({ level: 6, title: 'Guardião dos Sacramentos', minDays: 150, iconKey: 'chalice', emblem: 'VI' }),
  Object.freeze({ level: 7, title: 'Mestre da Catequese', minDays: 250, iconKey: 'cross', emblem: 'VII' }),
  Object.freeze({ level: 8, title: 'Doctor Fidei · Coroa 365', minDays: 365, iconKey: 'crown', emblem: 'VIII' }),
]);

export const CATECHISM_QUOTES = Object.freeze([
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

export const CATECHISM_ACHIEVEMENTS = Object.freeze([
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

export function buildLast7DaysFlameStrip(completedDays = {}, now = new Date()) {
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

export function pickCatechismQuote(seed = 0) {
  const len = CATECHISM_QUOTES.length;
  const idx = ((Math.trunc(seed) % len) + len) % len;
  return CATECHISM_QUOTES[idx] || CATECHISM_QUOTES[0];
}

export function computeGamificationProfile({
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
