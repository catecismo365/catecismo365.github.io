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

import {
  ANDROID_NATIVE_VOICE_URI,
  isAndroidNativeApp,
  speakWithAndroidNativeTts,
  stopAndroidNativeTts,
} from './android-bridge.js';

export const AI_VITS_URI_PREFIX = 'ia-vits:';
export const DEFAULT_NEURAL_VOICE_URI = 'ia-vits:pt_BR-faber-medium';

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

export const VOICE_STYLE_ORDER = Object.freeze(['contemplative', 'natural', 'study']);

export const VOICE_STYLE_LABELS = Object.freeze({
  contemplative: 'Leitura Pausada',
  natural: 'Narrativa Natural',
  study: 'Estudo Fluido',
});

export const VOICE_STYLE_DESCRIPTIONS = Object.freeze({
  contemplative: 'Cadência serena e pausada para meditação tranquila de cada parágrafo',
  natural: 'Ritmo orgânico e expressivo, equilibrado para leitura diária em voz alta',
  study: 'Dicção clara e dinâmica com pausas curtas para acompanhamento de estudo',
});

export const VOICE_STYLE_SUBTITLES = Object.freeze({
  contemplative: 'Ritmo calmo e sereno',
  natural: 'Cadência humana',
  study: 'Ritmo ágil',
});

const STYLE_CONFIG = {
  contemplative: { rateFactor: 0.93, pauseFactor: 1.38 },
  natural: { rateFactor: 0.99, pauseFactor: 1.0 },
  study: { rateFactor: 1.07, pauseFactor: 0.68 },
};

export const BUILTIN_NEURAL_AI_VOICES = Object.freeze([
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

export function isBuiltinAiVoiceUri(voiceURI) {
  return typeof voiceURI === 'string' && voiceURI.startsWith(AI_VITS_URI_PREFIX);
}

export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    (isAndroidNativeApp() ||
      ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') ||
      typeof Audio === 'function')
  );
}

export function rankPortugueseVoices(voices) {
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

export function mergeWithBuiltinNeuralAiVoices(systemRanked = []) {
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
export function humanizeCatechismTextForSpeech(rawText) {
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

export function humanizeCatechismHeadingForSpeech(heading) {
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
export function buildSubstantiveCatechismSpeechQueue(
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

export function createSpeechController({ onStateChange, onVoicesChange, onFallbackNotice } = {}) {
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
