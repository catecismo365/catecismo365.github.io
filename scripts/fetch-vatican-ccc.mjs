#!/usr/bin/env node
/**
 * Extrator e Auditor do Texto Oficial do Catecismo da Igreja Católica em Português
 * Fonte Oficial: Arquivo da Santa Sé (https://www.vatican.va/archive/cathechism_po/index_new/prima-pagina-cic_po.html)
 *
 * Gera:
 *  - data/ccc-pt.json            (todos os 2.865 parágrafos §§ 1–2865 + Fidei Depositum + Laetamur Magnopere)
 *  - data/ccc-pt.integrity.json  (assinatura criptográfica SHA-256 canônica e métricas de auditoria)
 *
 * Uso:
 *  node scripts/fetch-vatican-ccc.mjs          # baixa do site oficial do Vaticano (TLS nativo), extrai e valida
 *  node scripts/fetch-vatican-ccc.mjs --verify # valida data/ccc-pt.json local e SHA-256 sem acessar a rede (CI)
 */

import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export const VATICAN_BASE_URL = 'https://www.vatican.va/archive/cathechism_po/index_new/';

export const VATICAN_PARAGRAPH_PAGES = [
  { file: 'prologo%201-25_po.html', start: 1, end: 25, label: 'Prólogo' },
  { file: 'p1s1c1_26-49_po.html', start: 26, end: 49, label: '1ª Parte · 1ª Seção · Cap. I' },
  { file: 'p1s1c2_50-141_po.html', start: 50, end: 141, label: '1ª Parte · 1ª Seção · Cap. II' },
  { file: 'p1s1c3_142-184_po.html', start: 142, end: 184, label: '1ª Parte · 1ª Seção · Cap. III' },
  { file: 'p1s2_185-197_po.html', start: 185, end: 197, label: '1ª Parte · 2ª Seção · Introdução' },
  { file: 'p1s2c1_198-421_po.html', start: 198, end: 421, label: '1ª Parte · 2ª Seção · Cap. I' },
  { file: 'p1s2cap2_422-682_po.html', start: 422, end: 682, label: '1ª Parte · 2ª Seção · Cap. II' },
  { file: 'p1s2cap3_683-1065_po.html', start: 683, end: 1065, label: '1ª Parte · 2ª Seção · Cap. III' },
  { file: 'p2s1cap1_1066-1075_po.html', start: 1066, end: 1075, label: '2ª Parte · Introdução' },
  { file: 'p2s1cap1_1076-1134_po.html', start: 1076, end: 1134, label: '2ª Parte · 1ª Seção · Cap. I' },
  { file: 'p2s1cap2_1135-1209_po.html', start: 1135, end: 1209, label: '2ª Parte · 1ª Seção · Cap. II' },
  { file: 'p2s2cap1_1210-1419_po.html', start: 1210, end: 1419, label: '2ª Parte · 2ª Seção · Cap. I' },
  { file: 'p2s2cap1_1420-1532_po.html', start: 1420, end: 1532, label: '2ª Parte · 2ª Seção · Cap. II' },
  { file: 'p2s2cap3_1533-1666_po.html', start: 1533, end: 1666, label: '2ª Parte · 2ª Seção · Cap. III' },
  { file: 'p2s2cap4_1667-1690_po.html', start: 1667, end: 1690, label: '2ª Parte · 2ª Seção · Cap. IV' },
  { file: 'p3-intr_1691-1698_po.html', start: 1691, end: 1698, label: '3ª Parte · Introdução' },
  { file: 'p3s1cap1_1699-1876_po.html', start: 1699, end: 1876, label: '3ª Parte · 1ª Seção · Cap. I' },
  { file: 'p3s1cap2_1877-1948_po.html', start: 1877, end: 1948, label: '3ª Parte · 1ª Seção · Cap. II' },
  { file: 'p3s1cap3_1949-2051_po.html', start: 1949, end: 2051, label: '3ª Parte · 1ª Seção · Cap. III' },
  { file: 'p3s2-intr_2052-2082_po.html', start: 2052, end: 2082, label: '3ª Parte · 2ª Seção · Introdução' },
  { file: 'p3s2cap1_2083-2195_po.html', start: 2083, end: 2195, label: '3ª Parte · 2ª Seção · Cap. I' },
  { file: 'p3s2cap2_2196-2557_po.html', start: 2196, end: 2557, label: '3ª Parte · 2ª Seção · Cap. II' },
  { file: 'p4-intr_2558-2565_po.html', start: 2558, end: 2565, label: '4ª Parte · 1ª Seção · Introdução' },
  { file: 'p4s1cap1_2566-2649_po.html', start: 2566, end: 2649, label: '4ª Parte · 1ª Seção · Cap. I' },
  { file: 'p4s1cap2_2650-2696_po.html', start: 2650, end: 2696, label: '4ª Parte · 1ª Seção · Cap. II' },
  { file: 'p4s1cap3_2697-2758_po.html', start: 2697, end: 2758, label: '4ª Parte · 1ª Seção · Cap. III' },
  { file: 'p4s2_2759-2865_po.html', start: 2759, end: 2865, label: '4ª Parte · 2ª Seção · Pai-Nosso' },
];

export const VATICAN_INTRO_DOCS = {
  'fidei-depositum': {
    title: 'Constituição Apostólica «Fidei Depositum»',
    author: 'São João Paulo II',
    date: '1992-10-11',
    officialUrl:
      'https://www.vatican.va/content/john-paul-ii/pt/apost_constitutions/documents/hf_jp-ii_apc_19921011_fidei-depositum.html',
  },
  'laetamur-magnopere': {
    title: 'Carta Apostólica «Laetamur Magnopere»',
    author: 'São João Paulo II',
    date: '1997-08-15',
    officialUrl:
      'https://www.vatican.va/content/john-paul-ii/pt/apost_letters/1997/documents/hf_jp-ii_apl_15081997_laetamur.html',
  },
};

const NAMED_HTML_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  shy: '',
  laquo: '«',
  raquo: '»',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  sect: '§',
  copy: '©',
  reg: '®',
  ordm: 'º',
  ordf: 'ª',
  deg: '°',
  middot: '·',
  bull: '•',
  iexcl: '¡',
  iquest: '¿',
  Agrave: 'À',
  Aacute: 'Á',
  Acirc: 'Â',
  Atilde: 'Ã',
  Auml: 'Ä',
  Aring: 'Å',
  AElig: 'Æ',
  Ccedil: 'Ç',
  Egrave: 'È',
  Eacute: 'É',
  Ecirc: 'Ê',
  Euml: 'Ë',
  Igrave: 'Ì',
  Iacute: 'Í',
  Icirc: 'Î',
  Iuml: 'Ï',
  Ntilde: 'Ñ',
  Ograve: 'Ò',
  Oacute: 'Ó',
  Ocirc: 'Ô',
  Otilde: 'Õ',
  Ouml: 'Ö',
  OElig: 'Œ',
  Ugrave: 'Ù',
  Uacute: 'Ú',
  Ucirc: 'Û',
  Uuml: 'Ü',
  Yacute: 'Ý',
  agrave: 'à',
  aacute: 'á',
  acirc: 'â',
  atilde: 'ã',
  auml: 'ä',
  aring: 'å',
  aelig: 'æ',
  ccedil: 'ç',
  egrave: 'è',
  eacute: 'é',
  ecirc: 'ê',
  euml: 'ë',
  igrave: 'ì',
  iacute: 'í',
  icirc: 'î',
  iuml: 'ï',
  ntilde: 'ñ',
  ograve: 'ò',
  oacute: 'ó',
  ocirc: 'ô',
  otilde: 'õ',
  ouml: 'ö',
  oelig: 'œ',
  ugrave: 'ù',
  uacute: 'ú',
  ucirc: 'û',
  uuml: 'ü',
  yacute: 'ý',
  yuml: 'ÿ',
  szlig: 'ß',
};

export function decodeHtmlEntities(input) {
  return String(input || '')
    .replace(/&shy;/gi, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&([a-zA-Z]+);/g, (full, name) =>
      Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, name)
        ? NAMED_HTML_ENTITIES[name]
        : full,
    )
    .replace(/\u00ad/g, '')
    .replace(/\u00a0/g, ' ');
}

function cleanInlineHtml(fragment) {
  return decodeHtmlEntities(
    String(fragment || '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
      // Remove tags de formatação inline SEM inserir espaço (evita quebrar "<b>45<i>.</i></b>" ou palavras)
      .replace(/<\/?(?:b|i|u|em|strong|font|span|a|small|sup|sub|center)\b[^>]*>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function fetchViaSystemCurl(url, encoding = 'iso-8859-1') {
  const curlBin = process.platform === 'win32' ? 'curl.exe' : 'curl';
  return new Promise((resolve, reject) => {
    execFile(
      curlBin,
      ['-sL', '--fail', '--retry', '2', '--max-time', '30', url],
      { encoding: 'buffer', maxBuffer: 25 * 1024 * 1024 },
      (err, stdout) => {
        if (err) {
          reject(new Error(`Falha ao baixar ${url}: ${err.message}`));
          return;
        }
        resolve(new TextDecoder(encoding).decode(stdout));
      },
    );
  });
}

function isLikelyHeading(rawHtml, cleanText) {
  if (!cleanText || cleanText.length > 220) return false;
  if (/^(?:CAP[ÍI]TULO|ARTIGO|PARTE|SEC[ÇC][ÃA]O|PR[ÓO]LOGO|INTRODU[ÇC][ÃA]O|RESUMINDO|CREDO|OS DEZ MANDAMENTOS|S[ÍI]MBOLO)/i.test(cleanText)) {
    return true;
  }
  if (/^(?:[IVXLC]{1,6}\.|[A-Z]\.|§\s*\d+)/.test(cleanText) && cleanText.length <= 160) {
    return true;
  }
  if (/^\s*<(?:b|strong|font)\b/i.test(rawHtml.trim()) && cleanText.length <= 140 && !/[»"?!]$/.test(cleanText)) {
    return true;
  }
  return false;
}

function isNavigationNoise(text) {
  if (!text) return true;
  return (
    /^Copyright\s*©?\s*Libreria Editrice Vaticana/i.test(text) ||
    /^(back|up|top|Search|The Holy See|riga)$/i.test(text) ||
    text === '.' ||
    text === '-'
  );
}

function parseVaticanParagraphPage(html, pageDef) {
  // Retira cabeçalho de navegação da 1ª tabela e rodapé de notas após <hr>
  const tables = html.split(/<table\b[^>]*>/i);
  let mainHtml = tables.length >= 3 ? tables.slice(2).join('<table ') : html;
  mainHtml = mainHtml.split(/<hr\b/i)[0];

  // Divide tanto em tags de abertura quanto fechamento (Vatican.va omite <p> em ~26 parágrafos)
  const rawBlocks = mainHtml.split(/<\/?(?:p|blockquote|li|tr|div|ul|ol|table|h[1-6]|td)\b[^>]*>/i);

  const paragraphs = new Map();
  let lastNum = pageDef.start - 1;
  let pendingHeadings = [];
  let sourceCorrections = [];

  for (const rawBlk of rawBlocks) {
    const clean = cleanInlineHtml(rawBlk);
    if (!clean || isNavigationNoise(clean)) continue;

    // Detecta início de parágrafo numerado sequencial
    const numMatch = clean.match(/^(\d{1,4})[.)]?\s+([\s\S]+)$/);
    if (numMatch) {
      let parsedNum = Number(numMatch[1]);
      let bodyText = numMatch[2].trim();

      // Correção verificada na página oficial p3s2cap2_2196-2557_po.html:
      // §2439 foi digitado como "1439." entre 2438 e 2440
      if (parsedNum === 1439 && pageDef.start === 2196 && lastNum === 2438) {
        parsedNum = 2439;
        sourceCorrections.push(
          'Vatican.va (p3s2cap2_2196-2557_po.html): rótulo digitado como "1439." entre §§ 2438 e 2440 corrigido para § 2439.',
        );
      }

      if (parsedNum >= pageDef.start && parsedNum <= pageDef.end && parsedNum === lastNum + 1) {
        const heading = pendingHeadings.length > 0 ? pendingHeadings.join(' · ') : null;
        pendingHeadings = [];
        paragraphs.set(parsedNum, {
          number: parsedNum,
          heading,
          text: bodyText,
        });
        lastNum = parsedNum;
        continue;
      }
    }

    // Se ainda não começamos ou se parece título/subtítulo da próxima seção, acumula em pendingHeadings
    if (lastNum < pageDef.start || isLikelyHeading(rawBlk, clean)) {
      if (clean.length <= 220 && !/^«/.test(clean)) {
        pendingHeadings.push(clean);
      } else if (lastNum >= pageDef.start && paragraphs.has(lastNum)) {
        const cur = paragraphs.get(lastNum);
        cur.text = `${cur.text}\n\n${clean}`;
      }
      continue;
    }

    // Continuação (citação patrística/bíblica, blockquote, lista ou quadro litúrgico) do parágrafo atual
    if (paragraphs.has(lastNum)) {
      const cur = paragraphs.get(lastNum);
      if (pendingHeadings.length > 0) {
        // Caso raro: bloco após um subtítulo que na verdade pertence ao fim do bloco anterior (ex.: Credo / Mandamentos)
        cur.text = `${cur.text}\n\n${pendingHeadings.join('\n')}\n${clean}`;
        pendingHeadings = [];
      } else {
        cur.text = `${cur.text}\n\n${clean}`;
      }
    }
  }

  if (lastNum !== pageDef.end) {
    throw new Error(
      `Extração incompleta em ${pageDef.file}: esperado término no §${pageDef.end}, parou no §${lastNum}.`,
    );
  }

  return { paragraphs, sourceCorrections };
}

function parsePontificalDocument(html) {
  const marker = '<div class="text parbase container vaticanrichtext">';
  const startIdx = html.indexOf(marker);
  if (startIdx < 0) {
    throw new Error('Contêiner oficial vaticanrichtext não encontrado no documento pontifício.');
  }
  let body = html.slice(startIdx + marker.length);
  const endMarkers = ['<!-- /TESTO -->', '<div class="clearfix"></div></div>', '</div>\n<!-- /TESTO -->'];
  let cutIdx = body.length;
  for (const em of endMarkers) {
    const idx = body.indexOf(em);
    if (idx >= 0 && idx < cutIdx) cutIdx = idx;
  }
  body = body.slice(0, cutIdx);

  const rawBlocks = body.split(/<\/?(?:p|blockquote|li|div|h[1-6])\b[^>]*>/i);
  const paragraphs = [];
  for (const blk of rawBlocks) {
    const clean = cleanInlineHtml(blk);
    if (!clean || isNavigationNoise(clean)) continue;
    paragraphs.push(clean);
  }
  if (paragraphs.length < 10) {
    throw new Error(`Documento pontifício retornou poucos parágrafos (${paragraphs.length}).`);
  }
  return paragraphs;
}

/**
 * Calcula SHA-256 canônico determinístico sobre todos os 2.865 parágrafos e os 2 documentos pontifícios.
 * O mesmo algoritmo é replicado no navegador (js/ccc-service.js) via Web Crypto API.
 */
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

export function computeCorpusSha256(corpus) {
  const canonical = computeCanonicalCorpusDigestInput(corpus);
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function verifyCorpusIntegrity(corpus, integrityManifest = null) {
  if (!corpus || typeof corpus !== 'object') {
    throw new Error('Corpus ccc-pt.json inválido.');
  }
  if (!corpus.meta?.hasFullText) {
    throw new Error('data/ccc-pt.json está com hasFullText=false (texto oficial ausente).');
  }

  for (const docId of ['fidei-depositum', 'laetamur-magnopere']) {
    const doc = corpus.documents?.[docId];
    if (!doc || !Array.isArray(doc.paragraphs) || doc.paragraphs.length < 10) {
      throw new Error(`Documento pontifício "${docId}" incompleto ou ausente.`);
    }
    for (const p of doc.paragraphs) {
      if (/<[a-z][^>]*>/i.test(p) || /&(?:aacute|ccedil|eacute|otilde|shy|nbsp);/i.test(p)) {
        throw new Error(`HTML/entidade residual detectado em ${docId}: ${p.slice(0, 80)}`);
      }
    }
  }

  let totalChars = 0;
  for (let n = 1; n <= 2865; n += 1) {
    const entry = corpus.paragraphs?.[String(n)];
    if (!entry || typeof entry.text !== 'string' || entry.text.trim().length < 5) {
      throw new Error(`Parágrafo oficial §${n} ausente ou vazio em data/ccc-pt.json.`);
    }
    if (/<(?:p|b|i|font|table|td|tr|div|br)\b/i.test(entry.text)) {
      throw new Error(`Tag HTML residual detectada no §${n}: ${entry.text.slice(0, 80)}`);
    }
    if (/&(?:[a-z]{2,8}|#x?[0-9a-f]+);/i.test(entry.text)) {
      throw new Error(`Entidade HTML não decodificada detectada no §${n}: ${entry.text.slice(0, 100)}`);
    }
    totalChars += entry.text.length;
  }

  // Spot-checks canônicos para garantir fidelidade de indexação (incluindo §1439 e §2439)
  if (!/Deus,\s+infinitamente perfeito/i.test(corpus.paragraphs['1'].text)) {
    throw new Error('Spot-check falhou no §1 (Prólogo).');
  }
  if (!/nações ricas/i.test(corpus.paragraphs['2439'].text)) {
    throw new Error('Spot-check falhou no §2439 (correção do rótulo "1439." no HTML do Vaticano).');
  }
  if (/nações ricas/i.test(corpus.paragraphs['1439'].text)) {
    throw new Error('Spot-check falhou no §1439: foi sobrescrito indevidamente pelo §2439.');
  }
  if (!/[ÁA]m[eéê][nm]/i.test(corpus.paragraphs['2865'].text)) {
    throw new Error('Spot-check falhou no §2865 (encerramento do Catecismo).');
  }

  const sha256 = computeCorpusSha256(corpus);
  if (corpus.meta.sha256 && corpus.meta.sha256 !== sha256) {
    throw new Error(`Divergência SHA-256 em meta.sha256 (${corpus.meta.sha256} != ${sha256}).`);
  }
  if (integrityManifest && integrityManifest.sha256 !== sha256) {
    throw new Error(
      `Divergência SHA-256 com data/ccc-pt.integrity.json (${integrityManifest.sha256} != ${sha256}).`,
    );
  }

  return {
    paragraphCount: 2865,
    fideiDepositumParagraphs: corpus.documents['fidei-depositum'].paragraphs.length,
    laetamurParagraphs: corpus.documents['laetamur-magnopere'].paragraphs.length,
    totalChars,
    sha256,
  };
}

async function harvestAllFromVatican() {
  console.log('Baixando texto oficial do Catecismo da Igreja Católica (vatican.va)...');

  const allParagraphs = {};
  const sourceAuditNotes = [];

  // Baixar as 27 páginas de parágrafos em lotes paralelos de 9
  for (let i = 0; i < VATICAN_PARAGRAPH_PAGES.length; i += 9) {
    const batch = VATICAN_PARAGRAPH_PAGES.slice(i, i + 9);
    const fetched = await Promise.all(
      batch.map(async (pageDef) => {
        const html = await fetchViaSystemCurl(VATICAN_BASE_URL + pageDef.file, 'iso-8859-1');
        return { pageDef, html };
      }),
    );

    for (const { pageDef, html } of fetched) {
      const { paragraphs, sourceCorrections } = parseVaticanParagraphPage(html, pageDef);
      for (const [num, entry] of paragraphs.entries()) {
        allParagraphs[String(num)] = entry;
      }
      sourceAuditNotes.push(...sourceCorrections);
    }
  }

  // Baixar os 2 documentos pontifícios introdutórios (Dias 1 e 2)
  const documents = {};
  for (const [docId, meta] of Object.entries(VATICAN_INTRO_DOCS)) {
    const html = await fetchViaSystemCurl(meta.officialUrl, 'utf-8');
    const paragraphs = parsePontificalDocument(html);
    documents[docId] = {
      title: meta.title,
      author: meta.author,
      date: meta.date,
      officialUrl: meta.officialUrl,
      paragraphs,
    };
  }

  const corpus = {
    $schema: './ccc-pt.schema.json',
    meta: {
      title: 'Catecismo da Igreja Católica',
      language: 'pt',
      edition: 'Edição Típica Latina (1997) — Texto Oficial em Português da Santa Sé',
      source: 'https://www.vatican.va/archive/cathechism_po/index_new/prima-pagina-cic_po.html',
      licenseNotice: 'Copyright © Libreria Editrice Vaticana — Arquivo Oficial da Santa Sé (vatican.va)',
      hasFullText: true,
      paragraphCount: 2865,
      fetchedAt: new Date().toISOString(),
      sourceAuditNotes,
      sha256: '',
    },
    documents,
    paragraphs: allParagraphs,
  };

  corpus.meta.sha256 = computeCorpusSha256(corpus);
  const stats = verifyCorpusIntegrity(corpus);

  const corpusPath = path.join(ROOT_DIR, 'data', 'ccc-pt.json');
  const integrityPath = path.join(ROOT_DIR, 'data', 'ccc-pt.integrity.json');

  fs.mkdirSync(path.join(ROOT_DIR, 'data'), { recursive: true });
  fs.writeFileSync(corpusPath, `${JSON.stringify(corpus)}\n`, 'utf8');

  const integrityManifest = {
    source: corpus.meta.source,
    licenseNotice: corpus.meta.licenseNotice,
    paragraphCount: stats.paragraphCount,
    documents: {
      'fidei-depositum': stats.fideiDepositumParagraphs,
      'laetamur-magnopere': stats.laetamurParagraphs,
    },
    totalChars: stats.totalChars,
    sha256: stats.sha256,
    verifiedAt: corpus.meta.fetchedAt,
    sourceAuditNotes,
  };
  fs.writeFileSync(integrityPath, `${JSON.stringify(integrityManifest, null, 2)}\n`, 'utf8');

  console.log(
    `[OK] Corpus oficial do Vaticano salvo: ${stats.paragraphCount}/2865 parágrafos · Fidei Depositum (${stats.fideiDepositumParagraphs} blocos) · Laetamur Magnopere (${stats.laetamurParagraphs} blocos) · SHA-256: ${stats.sha256.slice(0, 16)}...`,
  );
}

function verifyLocalOnly() {
  const corpusPath = path.join(ROOT_DIR, 'data', 'ccc-pt.json');
  const integrityPath = path.join(ROOT_DIR, 'data', 'ccc-pt.integrity.json');
  if (!fs.existsSync(corpusPath) || !fs.existsSync(integrityPath)) {
    console.error('Erro: data/ccc-pt.json ou data/ccc-pt.integrity.json ausentes. Execute `npm run fetch-vatican`.');
    process.exit(1);
  }
  const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'));
  const integrity = JSON.parse(fs.readFileSync(integrityPath, 'utf8'));
  const stats = verifyCorpusIntegrity(corpus, integrity);
  console.log(
    `[OK] Corpus oficial do Vaticano verificado: ${stats.paragraphCount}/2865 parágrafos · Fidei Depositum (${stats.fideiDepositumParagraphs}) · Laetamur Magnopere (${stats.laetamurParagraphs}) · SHA-256 íntegro (${stats.sha256.slice(0, 16)}...).`,
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === __filename) {
  if (process.argv.includes('--verify')) {
    verifyLocalOnly();
  } else {
    harvestAllFromVatican().catch((err) => {
      console.error('[ERRO]', err.message);
      process.exit(1);
    });
  }
}
