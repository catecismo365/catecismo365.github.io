#!/usr/bin/env node
/**
 * Gerador e Auditor Determinístico — Catecismo em 1 Ano (365 Dias)
 *
 * Constrói:
 *  - data/plan-365.json  (plano estruturado dos 365 dias + links exatos no vatican.va + auditoria do PDF)
 *  - data/plan-365.csv   (tabela plana auditável para revisão humana)
 *  - assets/icon-192.png e assets/icon-512.png (ícones PNG nativos em Amarelo-Ouro & Laranja-Âmbar do Catecismo)
 *
 * Uso:
 *  node scripts/generate-plan.mjs          # gera arquivos e valida
 *  node scripts/generate-plan.mjs --check  # valida sem sobrescrever (usado no CI)
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { VATICAN_BASE_URL, VATICAN_INTRO_DOCS, VATICAN_PARAGRAPH_PAGES } from './fetch-vatican-ccc.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const VATICAN_CIC_INDEX_URL = `${VATICAN_BASE_URL}prima-pagina-cic_po.html`;

export const PARTS_CATALOG = [
  {
    id: 'intro',
    shortTitle: 'Documentos & Prólogo',
    title: 'Documentos Introdutórios e Prólogo',
    pillarLabel: 'Abertura',
    colorHex: '#B37B00',
    startDay: 1,
    endDay: 5,
    vaticanUrl: VATICAN_CIC_INDEX_URL,
  },
  {
    id: 'parte-1',
    shortTitle: '1ª Parte · Profissão de Fé',
    title: '1ª parte: PROFISSÃO DE FÉ',
    pillarLabel: 'O Credo',
    colorHex: '#2C5584',
    startDay: 6,
    endDay: 136,
    vaticanUrl: `${VATICAN_BASE_URL}index-prima-parte_po.html`,
  },
  {
    id: 'parte-2',
    shortTitle: '2ª Parte · Mistério Cristão',
    title: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    pillarLabel: 'Os Sacramentos',
    colorHex: '#A63A14',
    startDay: 137,
    endDay: 215,
    vaticanUrl: `${VATICAN_BASE_URL}index-seconda-parte_po.html`,
  },
  {
    id: 'parte-3',
    shortTitle: '3ª Parte · Vida em Cristo',
    title: '3ª parte: VIDA em Cristo',
    pillarLabel: 'Os Mandamentos',
    colorHex: '#4F6D31',
    startDay: 216,
    endDay: 324,
    vaticanUrl: `${VATICAN_BASE_URL}index-terza-parte_po.html`,
  },
  {
    id: 'parte-4',
    shortTitle: '4ª Parte · Oração Cristã',
    title: '4ª parte: ORAÇÃO Cristã',
    pillarLabel: 'O Pai-Nosso',
    colorHex: '#C85000',
    startDay: 325,
    endDay: 365,
    vaticanUrl: `${VATICAN_BASE_URL}index-quarta-parte_po.html`,
  },
];

// Hierarquia fiel às 9 páginas do PDF "Catecismo em 1 ano - Plano de Leitura.pdf"
const STRUCTURAL_SPANS = [
  {
    startDay: 1,
    endDay: 1,
    partId: 'intro',
    part: 'Documentos Introdutórios',
    section: 'Constituição Apostólica',
    chapter: 'Fidei Depositum',
    pdfLabel: 'Constituição Apostólica Fidei Depositum',
    documentId: 'fidei-depositum',
    vaticanUrl: VATICAN_INTRO_DOCS['fidei-depositum'].officialUrl,
  },
  {
    startDay: 2,
    endDay: 2,
    partId: 'intro',
    part: 'Documentos Introdutórios',
    section: 'Carta Apostólica',
    chapter: 'Laetamur Magnopere',
    pdfLabel: 'Carta Apostólica Laetamur Magnopere',
    documentId: 'laetamur-magnopere',
    vaticanUrl: VATICAN_INTRO_DOCS['laetamur-magnopere'].officialUrl,
  },
  {
    startDay: 3,
    endDay: 5,
    partId: 'intro',
    part: 'Prólogo',
    section: 'Prólogo',
    chapter: null,
    pdfLabel: 'Prólogo',
    documentId: null,
  },
  // 1ª Parte: PROFISSÃO DE FÉ (Dias 6–136)
  {
    startDay: 6,
    endDay: 8,
    partId: 'parte-1',
    part: '1ª parte: PROFISSÃO DE FÉ',
    section: '1ª Seção: "Eu creio" – "Nós cremos"',
    chapter: 'Capítulo I: O homem é capaz de Deus',
  },
  {
    startDay: 9,
    endDay: 20,
    partId: 'parte-1',
    part: '1ª parte: PROFISSÃO DE FÉ',
    section: '1ª Seção: "Eu creio" – "Nós cremos"',
    chapter: 'Capítulo II: Deus vem ao encontro do homem',
  },
  {
    startDay: 21,
    endDay: 25,
    partId: 'parte-1',
    part: '1ª parte: PROFISSÃO DE FÉ',
    section: '1ª Seção: "Eu creio" – "Nós cremos"',
    chapter: 'Capítulo III: A resposta do homem a Deus',
  },
  {
    startDay: 26,
    endDay: 26,
    partId: 'parte-1',
    part: '1ª parte: PROFISSÃO DE FÉ',
    section: '2ª Seção: A Profissão da Fé Cristã – Os Símbolos da Fé',
    chapter: 'Introdução',
  },
  {
    startDay: 27,
    endDay: 55,
    partId: 'parte-1',
    part: '1ª parte: PROFISSÃO DE FÉ',
    section: '2ª Seção: A Profissão da Fé Cristã – Os Símbolos da Fé',
    chapter: 'Capítulo I: Creio em Deus Pai',
  },
  {
    startDay: 56,
    endDay: 88,
    partId: 'parte-1',
    part: '1ª parte: PROFISSÃO DE FÉ',
    section: '2ª Seção: A Profissão da Fé Cristã – Os Símbolos da Fé',
    chapter: 'Capítulo II: Creio em Jesus Cristo',
  },
  {
    startDay: 89,
    endDay: 136,
    partId: 'parte-1',
    part: '1ª parte: PROFISSÃO DE FÉ',
    section: '2ª Seção: A Profissão da Fé Cristã – Os Símbolos da Fé',
    chapter: 'Capítulo III: Creio no Espírito Santo',
  },
  // 2ª Parte: CELEBRAÇÃO do Mistério Cristão (Dias 137–215)
  {
    startDay: 137,
    endDay: 137,
    partId: 'parte-2',
    part: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    section: 'Introdução',
    chapter: null,
  },
  {
    startDay: 138,
    endDay: 145,
    partId: 'parte-2',
    part: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    section: '1ª Seção: A Economia Sacramental',
    chapter: 'Capítulo I: O Mistério Pascal',
  },
  {
    startDay: 146,
    endDay: 154,
    partId: 'parte-2',
    part: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    section: '1ª Seção: A Economia Sacramental',
    chapter: 'Capítulo II: A Celebração Sacramental',
  },
  {
    startDay: 155,
    endDay: 180,
    partId: 'parte-2',
    part: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    section: '2ª Seção: Os Sete Sacramentos da Igreja',
    chapter: 'Capítulo I: Os Sacramentos da Iniciação Cristã',
  },
  {
    startDay: 181,
    endDay: 195,
    partId: 'parte-2',
    part: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    section: '2ª Seção: Os Sete Sacramentos da Igreja',
    chapter: 'Capítulo II: Os Sacramentos de Cura',
  },
  {
    startDay: 196,
    endDay: 212,
    partId: 'parte-2',
    part: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    section: '2ª Seção: Os Sete Sacramentos da Igreja',
    chapter: 'Capítulo III: Sacramentos do Serviço e da Comunhão',
  },
  {
    startDay: 213,
    endDay: 215,
    partId: 'parte-2',
    part: '2ª parte: CELEBRAÇÃO do Mistério Cristão',
    section: '2ª Seção: Os Sete Sacramentos da Igreja',
    chapter: 'Capítulo IV: Outras celebrações',
  },
  // 3ª Parte: VIDA em Cristo (Dias 216–324)
  {
    startDay: 216,
    endDay: 216,
    partId: 'parte-3',
    part: '3ª parte: VIDA em Cristo',
    section: 'Introdução',
    chapter: null,
  },
  {
    startDay: 217,
    endDay: 236,
    partId: 'parte-3',
    part: '3ª parte: VIDA em Cristo',
    section: '1ª Seção: A Vocação do Homem: A Vida no Espírito',
    chapter: 'Capítulo I: A dignidade da pessoa humana',
  },
  {
    startDay: 237,
    endDay: 246,
    partId: 'parte-3',
    part: '3ª parte: VIDA em Cristo',
    section: '1ª Seção: A Vocação do Homem: A Vida no Espírito',
    chapter: 'Capítulo II: A comunidade humana',
  },
  {
    startDay: 247,
    endDay: 259,
    partId: 'parte-3',
    part: '3ª parte: VIDA em Cristo',
    section: '1ª Seção: A Vocação do Homem: A Vida no Espírito',
    chapter: 'Capítulo III: A Salvação de Deus',
  },
  {
    startDay: 260,
    endDay: 263,
    partId: 'parte-3',
    part: '3ª parte: VIDA em Cristo',
    section: '2ª Seção: Os Dez Mandamentos',
    chapter: 'Introdução',
  },
  {
    startDay: 264,
    endDay: 278,
    partId: 'parte-3',
    part: '3ª parte: VIDA em Cristo',
    section: '2ª Seção: Os Dez Mandamentos',
    chapter: 'Capítulo I: "Amarás o Senhor, teu Deus..."',
  },
  {
    startDay: 279,
    endDay: 324,
    partId: 'parte-3',
    part: '3ª parte: VIDA em Cristo',
    section: '2ª Seção: Os Dez Mandamentos',
    chapter: 'Capítulo II: "Amarás o próximo como a ti mesmo..."',
  },
  // 4ª Parte: ORAÇÃO Cristã (Dias 325–365)
  {
    startDay: 325,
    endDay: 325,
    partId: 'parte-4',
    part: '4ª parte: ORAÇÃO Cristã',
    section: '1ª Seção: A Oração na Vida Cristã',
    chapter: 'Introdução',
  },
  {
    startDay: 326,
    endDay: 335,
    partId: 'parte-4',
    part: '4ª parte: ORAÇÃO Cristã',
    section: '1ª Seção: A Oração na Vida Cristã',
    chapter: 'Capítulo I: A revelação da oração',
  },
  {
    startDay: 336,
    endDay: 341,
    partId: 'parte-4',
    part: '4ª parte: ORAÇÃO Cristã',
    section: '1ª Seção: A Oração na Vida Cristã',
    chapter: 'Capítulo II: A tradição da oração',
  },
  {
    startDay: 342,
    endDay: 349,
    partId: 'parte-4',
    part: '4ª parte: ORAÇÃO Cristã',
    section: '1ª Seção: A Oração na Vida Cristã',
    chapter: 'Capítulo III: A vida de oração',
  },
  {
    startDay: 350,
    endDay: 365,
    partId: 'parte-4',
    part: '4ª parte: ORAÇÃO Cristã',
    section: '2ª Seção: A Oração do Senhor: "Pai-nosso!"',
    chapter: null,
  },
];

// 363 parágrafos finais canônicos (Dias 3 a 365), onde start(3) = 1 e start(d) = end(d-1) + 1
const CANONICAL_ENDS_DAY_3_TO_365 = [
  // Pág. 1 (Dias 3–42 · 40 dias)
  10, 17, 25, 30, 38, 49, 55, 64, 73, 79, 87, 100, 104, 108, 114, 120, 127, 141, 149, 159,
  165, 175, 184, 197, 202, 209, 213, 221, 231, 237, 242, 248, 256, 267, 278, 289, 294, 301, 305, 314,
  // Pág. 2 (Dias 43–84 · 42 dias)
  324, 330, 336, 354, 361, 368, 373, 384, 390, 395, 401, 409, 421, 429, 435, 440, 445, 455, 463, 469,
  483, 489, 498, 511, 521, 530, 534, 540, 546, 553, 558, 570, 576, 582, 594, 598, 605, 614, 623, 630, 637, 647,
  // Pág. 3 (Dias 85–126 · 42 dias)
  658, 667, 672, 682, 686, 690, 701, 710, 716, 726, 730, 736, 747, 757, 766, 769, 780, 786, 796, 810,
  816, 822, 829, 838, 845, 856, 862, 870, 879, 887, 896, 903, 913, 924, 930, 945, 953, 962, 970, 975, 980, 987,
  // Pág. 4 (Dias 127–168 · 42 dias)
  996, 1004, 1009, 1019, 1029, 1037, 1041, 1050, 1060, 1065, 1075, 1083, 1090, 1098, 1103, 1112, 1121, 1129, 1134, 1144,
  1152, 1162, 1167, 1173, 1178, 1186, 1199, 1209, 1212, 1222, 1228, 1233, 1245, 1255, 1261, 1266, 1274, 1284, 1292, 1301, 1311, 1321,
  // Pág. 5 (Dias 169–210 · 42 dias; Dia 203 canônico = 1580, PDF = 1589)
  1327, 1332, 1336, 1344, 1355, 1361, 1372, 1381, 1390, 1401, 1405, 1419, 1424, 1433, 1439, 1449, 1460, 1467, 1470, 1479,
  1484, 1498, 1505, 1513, 1519, 1523, 1532, 1538, 1543, 1553, 1561, 1568, 1571, 1576, 1580, 1589, 1600, 1611, 1620, 1624, 1632, 1642,
  // Pág. 6 (Dias 211–252 · 42 dias; Dia 221 canônico = 1748, PDF = 1747)
  1654, 1666, 1673, 1679, 1690, 1698, 1715, 1719, 1729, 1738, 1748, 1754, 1761, 1766, 1775, 1782, 1789, 1802, 1811, 1821,
  1829, 1845, 1848, 1853, 1864, 1876, 1885, 1889, 1896, 1904, 1912, 1917, 1927, 1933, 1938, 1948, 1953, 1960, 1964, 1974, 1986, 1995,
  // Pág. 7 (Dias 253–294 · 42 dias; Dia 265 canônico = 2094, PDF = 3094)
  2005, 2011, 2016, 2029, 2040, 2046, 2051, 2055, 2063, 2071, 2082, 2086, 2094, 2100, 2109, 2117, 2128, 2132, 2141, 2149,
  2155, 2166, 2173, 2179, 2183, 2195, 2200, 2213, 2220, 2231, 2237, 2243, 2246, 2257, 2266, 2269, 2275, 2283, 2291, 2301, 2306, 2317,
  // Pág. 8 (Dias 295–336 · 42 dias)
  2330, 2336, 2345, 2350, 2359, 2363, 2372, 2379, 2386, 2400, 2406, 2414, 2418, 2425, 2436, 2442, 2449, 2463, 2470, 2474,
  2487, 2492, 2499, 2503, 2513, 2519, 2533, 2540, 2547, 2557, 2565, 2573, 2580, 2584, 2597, 2606, 2615, 2622, 2628, 2638, 2649, 2654,
  // Pág. 9 (Dias 337–365 · 29 dias; Dia 352 canônico = 2776, PDF = 3776)
  2662, 2672, 2682, 2690, 2696, 2704, 2708, 2724, 2728, 2733, 2741, 2745, 2758, 2764, 2772, 2776, 2785, 2793, 2802, 2806,
  2815, 2821, 2827, 2837, 2841, 2845, 2849, 2856, 2865,
];

const PDF_RAW_ANOMALIES = {
  203: {
    pdfStart: 1577,
    pdfEnd: 1589,
    canonicalStart: 1577,
    canonicalEnd: 1580,
    pdfPage: 5,
    severity: 'overlap',
    code: 'PDF_OVERLAP_203_204',
    summary: 'Sobreposição com o Dia 204 (PDF traz 1577 a 1589; Dia 204 traz 1581 a 1589)',
    details:
      'No PDF (pág. 5), o Dia 203 repete os §§ 1581–1589 que pertencem ao Dia 204. No CIC (Sacramento da Ordem), §§ 1577–1580 encerram o tópico "VI. Quem pode receber este sacramento" e § 1581 inicia "VII. Os efeitos do sacramento da Ordem". Normalizado para §§ 1577–1580.',
  },
  221: {
    pdfStart: 1739,
    pdfEnd: 1747,
    canonicalStart: 1739,
    canonicalEnd: 1748,
    pdfPage: 6,
    severity: 'gap',
    code: 'PDF_MISSING_PARAGRAPH_1748',
    summary: 'Omissão do § 1748 entre o Dia 221 (1739 a 1747) e o Dia 222 (1749 a 1754)',
    details:
      'No PDF (pág. 6), há uma lacuna de 1 parágrafo: o § 1748 ficou ausente. No CIC (3ª Parte, 1ª Seção, Cap. I, Art. 3 — A liberdade do homem), o § 1748 encerra o bloco "Resumindo" imediatamente antes do Art. 4 (§ 1749). Normalizado para §§ 1739–1748 para cobertura integral.',
  },
  265: {
    pdfStart: 2087,
    pdfEnd: 3094,
    canonicalStart: 2087,
    canonicalEnd: 2094,
    pdfPage: 7,
    severity: 'typo_out_of_bounds',
    code: 'PDF_TYPO_3094',
    summary: 'Erro de digitação no milhar (PDF traz 2087 a 3094; CIC termina no § 2865)',
    details:
      'No PDF (pág. 7), o Dia 265 imprime "2087 a 3094" entre o Dia 264 (2083 a 2086) e o Dia 266 (2095 a 2100). Trata-se de erro de digitação da tecla 3 em vez de 2. Normalizado para §§ 2087–2094 (virtudes teologais no 1º Mandamento).',
  },
  352: {
    pdfStart: 2773,
    pdfEnd: 3776,
    canonicalStart: 2773,
    canonicalEnd: 2776,
    pdfPage: 9,
    severity: 'typo_out_of_bounds',
    code: 'PDF_TYPO_3776',
    summary: 'Erro de digitação no milhar (PDF traz 2773 a 3776; CIC termina no § 2865)',
    details:
      'No PDF (pág. 9), o Dia 352 imprime "2773 a 3776" entre o Dia 351 (2765 a 2772) e o Dia 353 (2777 a 2785). Trata-se de erro de digitação da tecla 3 em vez de 2. Normalizado para §§ 2773–2776 (bloco "Resumindo" do Artigo 1 do Pai-Nosso).',
  },
};

const PDF_CHAPTER_ABBREVIATIONS = {
  211: 'Capítulo III',
  212: 'Capítulo III',
  336: 'Capítulo II',
};

function getPdfPageForDay(day) {
  if (day <= 42) return 1;
  if (day <= 84) return 2;
  if (day <= 126) return 3;
  if (day <= 168) return 4;
  if (day <= 210) return 5;
  if (day <= 252) return 6;
  if (day <= 294) return 7;
  if (day <= 336) return 8;
  return 9;
}

function findSpanForDay(day) {
  const span = STRUCTURAL_SPANS.find((s) => day >= s.startDay && day <= s.endDay);
  if (!span) {
    throw new Error(`Dia ${day} sem mapeamento em STRUCTURAL_SPANS.`);
  }
  return span;
}

function resolveExactVaticanUrlForParagraph(paragraphNumber) {
  const page = VATICAN_PARAGRAPH_PAGES.find(
    (p) => paragraphNumber >= p.start && paragraphNumber <= p.end,
  );
  return page ? `${VATICAN_BASE_URL}${page.file}` : VATICAN_CIC_INDEX_URL;
}

export function buildPlanData() {
  if (CANONICAL_ENDS_DAY_3_TO_365.length !== 363) {
    throw new Error(
      `Esperados 363 fins canônicos (Dias 3–365), encontrados ${CANONICAL_ENDS_DAY_3_TO_365.length}.`,
    );
  }

  const days = [];
  let prevEnd = 0;

  for (let day = 1; day <= 365; day += 1) {
    const span = findSpanForDay(day);
    const pdfPage = getPdfPageForDay(day);
    const pdfChapterCell = PDF_CHAPTER_ABBREVIATIONS[day] || null;

    if (day <= 2) {
      days.push({
        day,
        pdfPage,
        partId: span.partId,
        part: span.part,
        section: span.section,
        chapter: span.chapter,
        pdfLabel: span.pdfLabel,
        documentId: span.documentId,
        startParagraph: null,
        endParagraph: null,
        paragraphCount: 0,
        rangeLabel: span.pdfLabel,
        pdfOriginalRange: span.pdfLabel,
        estimatedMinutes: day === 1 ? 8 : 6,
        vaticanUrl: span.vaticanUrl,
        audit: {
          hasRangeDiscrepancy: false,
          note:
            day === 1
              ? 'Documento pontifício introdutório sem numeração sequencial (§§ 1–2865 iniciam no Dia 3).'
              : 'Carta Apostólica de promulgação da edição típica latina (1997), anterior à série §§ 1–2865.',
        },
      });
      continue;
    }

    const startParagraph = prevEnd + 1;
    const endParagraph = CANONICAL_ENDS_DAY_3_TO_365[day - 3];
    prevEnd = endParagraph;

    const anomaly = PDF_RAW_ANOMALIES[day] || null;
    const pdfOriginalRange = anomaly
      ? `${anomaly.pdfStart} a ${anomaly.pdfEnd}`
      : `${startParagraph} a ${endParagraph}`;
    const paragraphCount = endParagraph - startParagraph + 1;
    const estimatedMinutes = Math.max(3, Math.round(paragraphCount * 0.65));

    const audit = anomaly
      ? {
          hasRangeDiscrepancy: true,
          severity: anomaly.severity,
          code: anomaly.code,
          pdfStart: anomaly.pdfStart,
          pdfEnd: anomaly.pdfEnd,
          summary: anomaly.summary,
          details: anomaly.details,
        }
      : pdfChapterCell
        ? {
            hasRangeDiscrepancy: false,
            pdfChapterCell,
            note: `Célula de capítulo abreviada no PDF como "${pdfChapterCell}" na quebra de página (pág. ${pdfPage}); expandida para o título completo.`,
          }
        : null;

    days.push({
      day,
      pdfPage,
      partId: span.partId,
      part: span.part,
      section: span.section,
      chapter: span.chapter,
      pdfLabel: span.pdfLabel || null,
      documentId: null,
      startParagraph,
      endParagraph,
      paragraphCount,
      rangeLabel: `§§ ${startParagraph} a ${endParagraph}`,
      pdfOriginalRange,
      estimatedMinutes,
      vaticanUrl: resolveExactVaticanUrlForParagraph(startParagraph),
      audit,
    });
  }

  return {
    meta: {
      title: 'Catecismo da Igreja Católica em 1 Ano (365 Dias)',
      sourcePdf: 'Catecismo em 1 ano - Plano de Leitura.pdf',
      sourcePdfPages: 9,
      officialTextSource: VATICAN_CIC_INDEX_URL,
      totalDays: 365,
      numberedDays: 363,
      introductoryDocumentDays: 2,
      totalParagraphs: 2865,
      schemaVersion: '2.0.0',
      textSourceContract: './data/ccc-pt.schema.json',
      defaultTextSourcePath: './data/ccc-pt.json',
    },
    parts: PARTS_CATALOG,
    auditReport: {
      verifiedRangeCoverage: '§§ 1 a 2865 (100% contíguo após normalização das 4 erratas do PDF)',
      rangeDiscrepanciesCount: Object.keys(PDF_RAW_ANOMALIES).length,
      rangeDiscrepancies: Object.entries(PDF_RAW_ANOMALIES).map(([dayKey, item]) => ({
        day: Number(dayKey),
        pdfPage: item.pdfPage,
        code: item.code,
        severity: item.severity,
        pdfRange: `${item.pdfStart} a ${item.pdfEnd}`,
        canonicalRange: `${item.canonicalStart} a ${item.canonicalEnd}`,
        summary: item.summary,
        details: item.details,
      })),
      structuralNotes: [
        'Dias 1 e 2 (Constituição Apostólica Fidei Depositum e Carta Apostólica Laetamur Magnopere) não possuem numeração na série §§ 1–2865; são vinculados por documentId ao texto oficial do Vaticano.',
        'Dias 211–212 (topo da pág. 6) exibem célula abreviada "Capítulo III" (continuação de "Capítulo III: Sacramentos do Serviço e da Comunhão").',
        'Dia 336 (rodapé da pág. 8) exibe célula abreviada "Capítulo II" (início de "Capítulo II: A tradição da oração", continuado na pág. 9).',
        'Dias 3–5 (Prólogo), Dia 137 (Introdução da 2ª Parte), Dia 216 (Introdução da 3ª Parte) e Dias 350–365 (2ª Seção: Pai-Nosso) mesclam colunas no PDF por não possuírem subdivisão de capítulo numerado.',
        'Na página oficial do Vaticano p3s2cap2_2196-2557_po.html, o § 2439 apresenta erro tipográfico "1439." entre 2438 e 2440; corrigido automaticamente na extração preservando o § 1439 legítimo.',
      ],
    },
    days,
  };
}

export function validatePlanData(plan) {
  if (!plan || !Array.isArray(plan.days)) {
    throw new Error('Estrutura de plano inválida: array days ausente.');
  }
  if (plan.days.length !== 365) {
    throw new Error(`Esperados 365 dias, encontrados ${plan.days.length}.`);
  }

  let expectedNextParagraph = 1;
  let totalCovered = 0;

  for (let i = 0; i < 365; i += 1) {
    const entry = plan.days[i];
    const expectedDay = i + 1;
    if (entry.day !== expectedDay) {
      throw new Error(`Ordem incorreta no índice ${i}: esperado dia ${expectedDay}, obtido ${entry.day}.`);
    }
    if (typeof entry.vaticanUrl !== 'string' || !entry.vaticanUrl.startsWith('https://www.vatican.va/')) {
      throw new Error(`Dia ${expectedDay} com vaticanUrl inválida: ${entry.vaticanUrl}`);
    }

    if (expectedDay <= 2) {
      if (entry.startParagraph !== null || entry.endParagraph !== null || !entry.documentId) {
        throw new Error(`Dia introdutório ${expectedDay} deve ter parágrafos nulos e documentId.`);
      }
      continue;
    }

    if (!Number.isInteger(entry.startParagraph) || !Number.isInteger(entry.endParagraph)) {
      throw new Error(`Dia ${expectedDay} possui faixa de parágrafos inválida.`);
    }
    if (entry.startParagraph > entry.endParagraph) {
      throw new Error(`Dia ${expectedDay} possui faixa invertida (${entry.startParagraph} > ${entry.endParagraph}).`);
    }
    if (entry.startParagraph !== expectedNextParagraph) {
      throw new Error(
        `Descontinuidade no Dia ${expectedDay}: esperado início §${expectedNextParagraph}, obtido §${entry.startParagraph}.`,
      );
    }

    totalCovered += entry.endParagraph - entry.startParagraph + 1;
    expectedNextParagraph = entry.endParagraph + 1;
  }

  if (expectedNextParagraph !== 2866 || totalCovered !== 2865) {
    throw new Error(
      `Cobertura final inválida: último parágrafo = ${expectedNextParagraph - 1}, total = ${totalCovered} (esperado 2865).`,
    );
  }

  if (plan.auditReport.rangeDiscrepancies.length !== 4) {
    throw new Error('Esperadas exatamente 4 discrepâncias numéricas documentadas do PDF.');
  }

  return {
    totalDays: plan.days.length,
    totalParagraphs: totalCovered,
    discrepancies: plan.auditReport.rangeDiscrepancies.length,
  };
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(plan) {
  const header = [
    'dia',
    'pagina_pdf',
    'parte_id',
    'parte',
    'secao',
    'capitulo',
    'document_id',
    'inicio_canonico',
    'fim_canonico',
    'qtd_paragrafos',
    'faixa_pdf_original',
    'divergencia_pdf',
    'vatican_url',
    'observacao_auditoria',
  ];

  const lines = [header.join(',')];
  for (const d of plan.days) {
    lines.push(
      [
        d.day,
        d.pdfPage,
        d.partId,
        d.part,
        d.section,
        d.chapter || '',
        d.documentId || '',
        d.startParagraph ?? '',
        d.endParagraph ?? '',
        d.paragraphCount,
        d.pdfOriginalRange,
        d.audit?.hasRangeDiscrepancy ? 'SIM' : 'NAO',
        d.vaticanUrl,
        d.audit?.summary || d.audit?.note || '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}

// --- Gerador PNG nativo (CRC32 + zlib.deflateSync) com paleta oficial Amarelo-Ouro & Laranja-Âmbar do Catecismo ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function renderCatechismCrestPng(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y += 1) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0;
    for (let x = 0; x < size; x += 1) {
      const px = rowOffset + 1 + x * 4;
      const nx = (x - cx) / size;
      const ny = (y - cy) / size;
      const dist = Math.hypot(nx, ny);

      // Fundo em degradê icônico do Catecismo: Amarelo Pontifício (#F5C518) -> Laranja Âmbar (#C85000)
      const t = Math.min(1, Math.max(0, (x * 0.45 + y * 0.9) / (1.35 * size)));
      let r = Math.round(245 * (1 - t) + 200 * t);
      let g = Math.round(197 * (1 - t) + 80 * t);
      let b = Math.round(24 * (1 - t) + 0 * t);

      // Anel heráldico externo em sépia-úmber nobre (#4A2308) + filete ouro claro (#FFF3C4)
      if (dist <= 0.435 && dist >= 0.405) {
        r = 74;
        g = 35;
        b = 8;
      } else if (dist <= 0.405 && dist >= 0.382) {
        r = 255;
        g = 243;
        b = 196;
      }

      // Escudo central marfim-solar (#FFFBF0)
      const inShieldTop = Math.abs(nx) <= 0.25 && ny >= -0.27 && ny <= 0.04;
      const shieldBottomRadius = 0.25;
      const inShieldBottom = ny > 0.04 && Math.hypot(nx, (ny - 0.04) * 0.92) <= shieldBottomRadius;
      if (inShieldTop || inShieldBottom) {
        r = 255;
        g = 251;
        b = 240;
      }

      // Contorno do escudo em âmbar escuro (#9A3B00)
      const onShieldEdge =
        (Math.abs(Math.abs(nx) - 0.25) <= 0.016 && ny >= -0.27 && ny <= 0.04) ||
        (Math.abs(ny + 0.27) <= 0.016 && Math.abs(nx) <= 0.25) ||
        (ny > 0.04 && Math.abs(Math.hypot(nx, (ny - 0.04) * 0.92) - shieldBottomRadius) <= 0.016);
      if (onShieldEdge) {
        r = 154;
        g = 59;
        b = 0;
      }

      // Chaves cruzadas estilizadas no topo (diagonais em X acima do centro)
      const keyDiag1 = Math.abs(nx - (ny + 0.14)) <= 0.02 && Math.abs(nx) <= 0.11 && ny >= -0.24 && ny <= -0.05;
      const keyDiag2 = Math.abs(nx + (ny + 0.14)) <= 0.02 && Math.abs(nx) <= 0.11 && ny >= -0.24 && ny <= -0.05;
      if (keyDiag1 || keyDiag2) {
        r = 212;
        g = 148;
        b = 10;
      }

      // Cruz Pastoral / Cajado do Bom Pastor centralizada no escudo (#7C2D00)
      const inStaff = Math.abs(nx) <= 0.028 && ny >= -0.18 && ny <= 0.22;
      const inCrossBar = Math.abs(ny + 0.04) <= 0.026 && Math.abs(nx) <= 0.14;
      // Arco do cajado / ovelha estilizada
      const inMedallionDot = Math.hypot(nx, ny - 0.07) <= 0.065 && Math.hypot(nx, ny - 0.07) >= 0.036;
      if (inStaff || inCrossBar || inMedallionDot) {
        r = 124;
        g = 45;
        b = 0;
      }

      // Gema dourada no centro da cruz
      if (Math.hypot(nx, ny + 0.04) <= 0.024) {
        r = 245;
        g = 197;
        b = 24;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const plan = buildPlanData();
  const stats = validatePlanData(plan);
  const jsonContent = `${JSON.stringify(plan, null, 2)}\n`;
  const csvContent = buildCsv(plan);

  const jsonPath = path.join(ROOT_DIR, 'data', 'plan-365.json');
  const csvPath = path.join(ROOT_DIR, 'data', 'plan-365.csv');
  const icon192Path = path.join(ROOT_DIR, 'assets', 'icon-192.png');
  const icon512Path = path.join(ROOT_DIR, 'assets', 'icon-512.png');

  if (checkOnly) {
    if (!fs.existsSync(jsonPath) || !fs.existsSync(csvPath)) {
      console.error('Erro: data/plan-365.json ou data/plan-365.csv ausentes. Execute `npm run generate`.');
      process.exit(1);
    }
    const diskJson = fs.readFileSync(jsonPath, 'utf8').replace(/\r\n/g, '\n');
    if (diskJson !== jsonContent) {
      console.error('Erro: data/plan-365.json está desatualizado em relação ao gerador.');
      process.exit(1);
    }
    const diskCsv = fs.readFileSync(csvPath, 'utf8').replace(/\r\n/g, '\n');
    if (diskCsv !== csvContent) {
      console.error('Erro: data/plan-365.csv está desatualizado em relação ao gerador.');
      process.exit(1);
    }
    console.log(
      `[OK] Plano validado: ${stats.totalDays} dias · ${stats.totalParagraphs}/2865 parágrafos contínuos · ${stats.discrepancies} erratas do PDF documentadas.`,
    );
    return;
  }

  fs.mkdirSync(path.join(ROOT_DIR, 'data'), { recursive: true });
  fs.mkdirSync(path.join(ROOT_DIR, 'assets'), { recursive: true });
  fs.writeFileSync(jsonPath, jsonContent, 'utf8');
  fs.writeFileSync(csvPath, csvContent, 'utf8');
  if (!fs.existsSync(icon192Path)) {
    fs.writeFileSync(icon192Path, renderCatechismCrestPng(192));
  }
  if (!fs.existsSync(icon512Path)) {
    fs.writeFileSync(icon512Path, renderCatechismCrestPng(512));
  }

  console.log(
    `[GERADO] data/plan-365.json e data/plan-365.csv: ${stats.totalDays} dias · ${stats.totalParagraphs}/2865 parágrafos · ${stats.discrepancies} erratas do PDF sinalizadas.`,
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === __filename) {
  main();
}
