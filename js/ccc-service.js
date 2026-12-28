/**
 * Serviço do Corpus Oficial do Catecismo da Igreja Católica (vatican.va · Português)
 *
 * Responsabilidades:
 *  - Carregar o corpus oficial imediatamente via bundle global (file:// e HTTP/HTTPS sem CORS)
 *    ou via fetch('./data/ccc-pt.json') como fallback
 *  - Verificar assinatura criptográfica SHA-256 de forma assíncrona (não bloqueante) via Web Crypto ou pure-JS
 *  - Executar busca instantânea acento-insensível em todos os 2.865 parágrafos oficiais
 */

import { FORBIDDEN_OBJECT_KEYS, sha256Hex } from './security.js';

export function normalizeTextForSearch(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function computeCanonicalCorpusDigestInput(corpus) {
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

export function normalizeCccPayload(raw, sourceLabel = './data/ccc-pt.json') {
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

export async function verifyCorpusSha256Async(corpus) {
  if (!corpus || !corpus.hasFullText || !corpus.expectedSha256) {
    return false;
  }
  const computed = await sha256Hex(computeCanonicalCorpusDigestInput(corpus));
  corpus.verifiedSha256 = computed;
  corpus.integrityVerified = computed === corpus.expectedSha256;
  return corpus.integrityVerified;
}

export async function loadOfficialVaticanCorpus() {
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

export function getDayParagraphs(corpus, dayEntry) {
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

export function getSubstantiveDayParagraphs(corpus, dayEntry) {
  return getDayParagraphs(corpus, dayEntry).filter((p) => !p.isEndnote);
}

export function searchFullTextCorpus(corpus, planDays, rawQuery, limit = 30) {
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
