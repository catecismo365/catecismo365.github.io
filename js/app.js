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

import {
  EDITORIAL_THEMES,
  escapeHtml,
  isSafeGoogleAvatarUrl,
  isSafeVaticanUrl,
} from './security.js';
import {
  syncAndroidSystemBars,
  triggerAndroidHaptic,
} from './android-bridge.js';
import { renderIcon } from './icons.js';
import {
  createGoogleAuthController,
  loadStoredSessionUser,
  resolveActiveGoogleClientId,
  saveLocalGoogleClientId,
} from './auth.js';
import {
  FONT_SCALE_STEPS,
  MONTH_BUCKETS,
  calculateStreaks,
  clearProfileState,
  createDefaultState,
  getLocalDateKey,
  getMonthBucketForDay,
  hasAnyUserProgress,
  loadState,
  mergeStates,
  resolveCurrentReadingDay,
  resolveTargetDayForSession,
  saveState,
  shouldShowDailyGamificationWelcome,
} from './storage.js';
import {
  getDayParagraphs,
  getSubstantiveDayParagraphs,
  loadOfficialVaticanCorpus,
  normalizeTextForSearch,
  searchFullTextCorpus,
  verifyCorpusSha256Async,
} from './ccc-service.js';
import {
  VOICE_STYLE_DESCRIPTIONS,
  buildSubstantiveCatechismSpeechQueue,
  createSpeechController,
  isBuiltinAiVoiceUri,
} from './speech.js';
import { computeGamificationProfile } from './gamification.js';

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
