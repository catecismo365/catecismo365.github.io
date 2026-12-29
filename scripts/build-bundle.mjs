#!/usr/bin/env node
/**
 * Empacotador Estático Zero-CORS — Catecismo 365
 *
 * Gera scripts clássicos (compatíveis com file:///.../index.html, http://localhost e GitHub Pages):
 *  - data/plan-365.bundle.js   (window.__CATECISMO365_PLAN__)
 *  - data/ccc-pt.bundle.js     (window.__CATECISMO365_CORPUS__ e window.__CATECISMO365_INTEGRITY__)
 *  - js/app.bundle.js          (IIFE clássico unindo os 6 módulos ES de js/*.js sem dependências)
 *
 * Uso:
 *  node scripts/build-bundle.mjs          # gera todos os bundles
 *  node scripts/build-bundle.mjs --check  # valida sincronismo dos bundles no CI
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ORDERED_JS_MODULES = [
  { id: 'security', relPath: 'js/security.js' },
  { id: 'android-bridge', relPath: 'js/android-bridge.js' },
  { id: 'icons', relPath: 'js/icons.js' },
  { id: 'auth', relPath: 'js/auth.js' },
  { id: 'storage', relPath: 'js/storage.js' },
  { id: 'ccc-service', relPath: 'js/ccc-service.js' },
  { id: 'speech', relPath: 'js/speech.js' },
  { id: 'gamification', relPath: 'js/gamification.js' },
  { id: 'app', relPath: 'js/app.js' },
];

function escapeJsonForScript(jsonString) {
  return String(jsonString)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
    .replace(/<\/script/gi, '<\\/script');
}

function transformEsModuleToClosure(modId, sourceCode) {
  const exportedNames = new Set();

  // Transforma imports relativos: import { a, b as c } from './xyz.js';
  let body = sourceCode.replace(
    /import\s*\{([\s\S]*?)\}\s*from\s*['"]\.\/([a-zA-Z0-9_-]+)\.js['"]\s*;/g,
    (_full, bindings, targetId) => {
      const normalized = bindings
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => part.replace(/\s+as\s+/g, ': '))
        .join(', ');
      return `const { ${normalized} } = __modules['${targetId}'];`;
    },
  );

  // Transforma exports nomeados de funções e constantes/variáveis
  body = body.replace(
    /^export\s+(async\s+)?function\s+([A-Za-z0-9_$]+)/gm,
    (_full, asyncKw, name) => {
      exportedNames.add(name);
      return `${asyncKw || ''}function ${name}`;
    },
  );

  body = body.replace(
    /^export\s+(const|let|var)\s+([A-Za-z0-9_$]+)/gm,
    (_full, declKw, name) => {
      exportedNames.add(name);
      return `${declKw} ${name}`;
    },
  );

  // Verifica que nenhum import/export ES restou sem conversão
  if (/^\s*(?:import|export)\s/m.test(body)) {
    throw new Error(`Sintaxe ES Module não convertida detectada em js/${modId}.js`);
  }

  const exportObject = Array.from(exportedNames).join(', ');
  return [
    `  // --- Módulo: js/${modId}.js ---`,
    `  (function module_${modId.replace(/-/g, '_')}() {`,
    body
      .split('\n')
      .map((line) => (line ? `    ${line}` : ''))
      .join('\n'),
    `    __modules['${modId}'] = { ${exportObject} };`,
    '  })();',
    '',
  ].join('\n');
}

export function buildAllBundles() {
  const planJson = fs.readFileSync(path.join(ROOT_DIR, 'data', 'plan-365.json'), 'utf8').trim();
  const corpusJson = fs.readFileSync(path.join(ROOT_DIR, 'data', 'ccc-pt.json'), 'utf8').trim();
  const integrityJson = fs
    .readFileSync(path.join(ROOT_DIR, 'data', 'ccc-pt.integrity.json'), 'utf8')
    .trim();

  const planBundle = `/* Gerado automaticamente por scripts/build-bundle.mjs — não editar manualmente */\n(function () {\n  'use strict';\n  globalThis.__CATECISMO365_PLAN__ = ${escapeJsonForScript(planJson)};\n})();\n`;

  const corpusBundle = `/* Gerado automaticamente por scripts/build-bundle.mjs — não editar manualmente */\n(function () {\n  'use strict';\n  globalThis.__CATECISMO365_CORPUS__ = ${escapeJsonForScript(corpusJson)};\n  globalThis.__CATECISMO365_INTEGRITY__ = ${escapeJsonForScript(integrityJson)};\n})();\n`;

  const moduleBlocks = ORDERED_JS_MODULES.map(({ id, relPath }) => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8').replace(/\r\n/g, '\n');
    return transformEsModuleToClosure(id, raw);
  });

  const appBundle = [
    '/* Catecismo 365 — Bundle clássico zero-CORS (compatível com file://, http:// e GitHub Pages) */',
    '/* Gerado automaticamente por scripts/build-bundle.mjs a partir de js/*.js */',
    '(function initCatecismo365App() {',
    "  'use strict';",
    '  const __modules = Object.create(null);',
    '',
    ...moduleBlocks,
    '})();',
    '',
  ].join('\n');

  return {
    planBundle,
    corpusBundle,
    appBundle,
  };
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const { planBundle, corpusBundle, appBundle } = buildAllBundles();

  const outputs = [
    { rel: 'data/plan-365.bundle.js', content: planBundle },
    { rel: 'data/ccc-pt.bundle.js', content: corpusBundle },
    { rel: 'js/app.bundle.js', content: appBundle },
  ];

  if (checkOnly) {
    for (const item of outputs) {
      const fullPath = path.join(ROOT_DIR, item.rel);
      if (!fs.existsSync(fullPath)) {
        console.error(`Erro: ${item.rel} ausente. Execute \`npm run bundle\`.`);
        process.exit(1);
      }
      const disk = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');
      if (disk !== item.content) {
        console.error(`Erro: ${item.rel} está desatualizado em relação aos arquivos fonte.`);
        process.exit(1);
      }
    }
    console.log('[OK] Bundles zero-CORS (plan-365.bundle.js, ccc-pt.bundle.js, app.bundle.js) sincronizados.');
    return;
  }

  for (const item of outputs) {
    fs.writeFileSync(path.join(ROOT_DIR, item.rel), item.content, 'utf8');
  }
  console.log(
    `[OK] Bundles zero-CORS gerados: data/plan-365.bundle.js (${planBundle.length} B), data/ccc-pt.bundle.js (${corpusBundle.length} B), js/app.bundle.js (${appBundle.length} B).`,
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === __filename) {
  main();
}
