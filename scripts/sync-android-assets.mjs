#!/usr/bin/env node
/**
 * Sincroniza os ativos web auditados do Catecismo 365 para dentro do app Android offline:
 *  Destino: android/app/src/main/assets/www/
 *
 * Copia apenas os arquivos estritamente necessários em runtime (bundles zero-CORS, CSS, HTML,
 * ícones do Brasão do Vaticano e manifesto de integridade), evitando duplicar os JSONs brutos
 * já empacotados nos bundles e mantendo o APK/AAB enxuto e 100% funcional offline no 1º uso.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyCorpusIntegrity } from './fetch-vatican-ccc.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WWW_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'assets', 'www');

const ROOT_FILES = [
  'index.html',
  'privacidade.html',
  'config.js',
  'manifest.json',
  'favicon.ico',
  'vatican-favicon.ico',
];

const EXTRA_FILES = [
  'css/styles.css',
  'js/app.bundle.js',
  'data/plan-365.bundle.js',
  'data/ccc-pt.bundle.js',
  'data/ccc-pt.integrity.json',
];

const ASSET_FILES = [
  'assets/vatican-coat-of-arms.svg',
  'assets/vatican-favicon-16.png',
  'assets/vatican-favicon-32.png',
  'assets/vatican-favicon-48.png',
  'assets/vatican-favicon-64.png',
  'assets/vatican-icon-192.png',
  'assets/vatican-icon-512.png',
  'assets/icon.svg',
];

function copyRelativeFile(relPath) {
  const src = path.join(ROOT_DIR, relPath);
  const dest = path.join(WWW_DIR, relPath);
  if (!fs.existsSync(src)) {
    throw new Error(`Arquivo obrigatório ausente para o build Android: ${relPath}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return fs.statSync(dest).size;
}

function main() {
  // Audita SHA-256 do corpus oficial do Vaticano antes de empacotar no APK/AAB
  const corpusRaw = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'data', 'ccc-pt.json'), 'utf8'));
  const integrity = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'data', 'ccc-pt.integrity.json'), 'utf8'),
  );
  const stats = verifyCorpusIntegrity(corpusRaw, integrity);

  fs.rmSync(WWW_DIR, { recursive: true, force: true });
  fs.mkdirSync(WWW_DIR, { recursive: true });

  const allFiles = [...ROOT_FILES, ...EXTRA_FILES, ...ASSET_FILES];
  let totalBytes = 0;
  for (const rel of allFiles) {
    totalBytes += copyRelativeFile(rel);
  }

  console.log(
    `[OK] Ativos Android sincronizados em android/app/src/main/assets/www/ (${allFiles.length} arquivos · ${(totalBytes / 1048576).toFixed(2)} MB · corpus SHA-256 ${stats.sha256.slice(0, 16)}...).`,
  );
}

main();
