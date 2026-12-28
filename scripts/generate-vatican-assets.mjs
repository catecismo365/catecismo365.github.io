#!/usr/bin/env node
/**
 * Gera os ativos oficiais do Brasão de Armas da Cidade do Vaticano para o app e favicon:
 *  - assets/vatican-coat-of-arms.svg e assets/icon.svg (vetor oficial público)
 *  - assets/vatican-favicon-{16,32,48,64}.png e assets/vatican-icon-{192,512}.png (nomes exclusivos p/ cache-busting)
 *  - assets/favicon-{32,64}.png e assets/icon-{192,512}.png (compatibilidade)
 *  - vatican-favicon.ico e favicon.ico (ICO multi-resolução 16×16, 32×32, 48×48 e 64×64)
 *
 * Uso:
 *  node scripts/generate-vatican-assets.mjs           # Usa fonte local já auditada se existir
 *  node scripts/generate-vatican-assets.mjs --fetch   # Baixa novamente da Wikimedia Commons
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const VATICAN_SVG_URL =
  'https://upload.wikimedia.org/wikipedia/commons/3/3a/Coat_of_arms_of_Vatican_City_%282023%E2%80%93present%29.svg';
const VATICAN_PNG_500_URL =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Coat_of_arms_of_Vatican_City_%282023%E2%80%93present%29.svg/500px-Coat_of_arms_of_Vatican_City_%282023%E2%80%93present%29.svg.png';

function buildMultiResIco(pngBuffers) {
  const count = pngBuffers.length;
  const headerSize = 6;
  const entrySize = 16;
  let offset = headerSize + count * entrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4);

  const entries = [];
  for (const { size, buffer } of pngBuffers) {
    const entry = Buffer.alloc(entrySize);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0; // palette colors
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += buffer.length;
    entries.push(entry);
  }

  return Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.buffer)]);
}

function resizeToSquarePngWindows(srcPngPath, targets) {
  const targetLines = targets
    .map(
      ({ size, padPx, outPath }) =>
        `Resize-TrimmedSquare -Cropped $cropped -Dest '${outPath.replace(/'/g, "''")}' -Size ${size} -PadPx ${padPx}`,
    )
    .join('\n');

  const psScript = `
Add-Type -AssemblyName System.Drawing
$origBmp = New-Object System.Drawing.Bitmap('${srcPngPath.replace(/'/g, "''")}')
try {
  $minX = $origBmp.Width
  $minY = $origBmp.Height
  $maxX = 0
  $maxY = 0
  for ($y = 0; $y -lt $origBmp.Height; $y++) {
    for ($x = 0; $x -lt $origBmp.Width; $x++) {
      if ($origBmp.GetPixel($x, $y).A -gt 8) {
        if ($x -lt $minX) { $minX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  $cropW = [Math]::Max(1, $maxX - $minX + 1)
  $cropH = [Math]::Max(1, $maxY - $minY + 1)
  $cropRect = New-Object System.Drawing.Rectangle($minX, $minY, $cropW, $cropH)
  $cropped = $origBmp.Clone($cropRect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  try {
    function Resize-TrimmedSquare {
      param([System.Drawing.Bitmap]$Cropped, [string]$Dest, [int]$Size, [int]$PadPx)
      $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
          $g.Clear([System.Drawing.Color]::Transparent)
          $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
          $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
          $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
          $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
          $avail = [Math]::Max(1, $Size - (2 * $PadPx))
          $scale = [Math]::Min($avail / $Cropped.Width, $avail / $Cropped.Height)
          $w = [Math]::Max(1, [int][Math]::Round($Cropped.Width * $scale))
          $h = [Math]::Max(1, [int][Math]::Round($Cropped.Height * $scale))
          $x = [int][Math]::Floor(($Size - $w) / 2)
          $y = [int][Math]::Floor(($Size - $h) / 2)
          $g.DrawImage($Cropped, $x, $y, $w, $h)
        } finally { $g.Dispose() }
        $bmp.Save($Dest, [System.Drawing.Imaging.ImageFormat]::Png)
      } finally { $bmp.Dispose() }
    }
${targetLines}
  } finally { $cropped.Dispose() }
} finally { $origBmp.Dispose() }
`;

  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
    stdio: 'pipe',
  });
}

function main() {
  const forceFetch = process.argv.includes('--fetch');
  const curlBin = process.platform === 'win32' ? 'curl.exe' : 'curl';
  const assetsDir = path.join(ROOT_DIR, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  const svgLocalPath = path.join(assetsDir, 'vatican-coat-of-arms.svg');
  const pngLocalPath = path.join(assetsDir, 'icon-512.png');

  // 1) Obter e auditar SVG oficial do Brasão da Cidade do Vaticano
  let svgRaw;
  if (!forceFetch && fs.existsSync(svgLocalPath)) {
    svgRaw = fs.readFileSync(svgLocalPath, 'utf8');
  } else {
    svgRaw = execFileSync(
      curlBin,
      ['-sL', '--fail', '-A', 'Catecismo365/2.6 (https://github.com)', VATICAN_SVG_URL],
      { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 },
    );
  }

  if (!svgRaw.includes('<svg') || /<script\b/i.test(svgRaw) || /href\s*=\s*["']https?:/i.test(svgRaw)) {
    throw new Error('SVG do Brasão do Vaticano falhou na auditoria de segurança.');
  }

  fs.writeFileSync(path.join(assetsDir, 'icon.svg'), svgRaw, 'utf8');
  fs.writeFileSync(svgLocalPath, svgRaw, 'utf8');

  // 2) Obter PNG matriz 512px/500px e gerar PNGs quadrados recortados + ICO 4 resoluções
  const tmpPng = path.join(os.tmpdir(), `vatican-coa-${Date.now()}.png`);
  try {
    let pngBuf;
    if (!forceFetch && fs.existsSync(pngLocalPath)) {
      pngBuf = fs.readFileSync(pngLocalPath);
    } else {
      pngBuf = execFileSync(
        curlBin,
        ['-sL', '--fail', '-A', 'Catecismo365/2.6 (https://github.com)', VATICAN_PNG_500_URL],
        { encoding: 'buffer', maxBuffer: 5 * 1024 * 1024 },
      );
    }

    if (!pngBuf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
      throw new Error('PNG do Brasão do Vaticano retornou assinatura inválida.');
    }
    fs.writeFileSync(tmpPng, pngBuf);

    const v512 = path.join(assetsDir, 'vatican-icon-512.png');
    const v192 = path.join(assetsDir, 'vatican-icon-192.png');
    const v64 = path.join(assetsDir, 'vatican-favicon-64.png');
    const v48 = path.join(assetsDir, 'vatican-favicon-48.png');
    const v32 = path.join(assetsDir, 'vatican-favicon-32.png');
    const v16 = path.join(assetsDir, 'vatican-favicon-16.png');

    resizeToSquarePngWindows(tmpPng, [
      { size: 512, padPx: 10, outPath: v512 },
      { size: 192, padPx: 4, outPath: v192 },
      { size: 64, padPx: 0, outPath: v64 },
      { size: 48, padPx: 0, outPath: v48 },
      { size: 32, padPx: 0, outPath: v32 },
      { size: 16, padPx: 0, outPath: v16 },
    ]);

    // Espelha também nos nomes legados para compatibilidade total
    fs.copyFileSync(v512, path.join(assetsDir, 'icon-512.png'));
    fs.copyFileSync(v192, path.join(assetsDir, 'icon-192.png'));
    fs.copyFileSync(v64, path.join(assetsDir, 'favicon-64.png'));
    fs.copyFileSync(v32, path.join(assetsDir, 'favicon-32.png'));

    const icoBuf = buildMultiResIco([
      { size: 16, buffer: fs.readFileSync(v16) },
      { size: 32, buffer: fs.readFileSync(v32) },
      { size: 48, buffer: fs.readFileSync(v48) },
      { size: 64, buffer: fs.readFileSync(v64) },
    ]);
    fs.writeFileSync(path.join(ROOT_DIR, 'vatican-favicon.ico'), icoBuf);
    fs.writeFileSync(path.join(ROOT_DIR, 'favicon.ico'), icoBuf);

    console.log(
      `[OK] Brasão oficial da Cidade do Vaticano gerado: vatican-coat-of-arms.svg (${svgRaw.length} B), vatican-favicon-{16,32,48,64}.png, vatican-icon-{192,512}.png e vatican-favicon.ico (${icoBuf.length} B · 4 resoluções).`,
    );
  } finally {
    if (fs.existsSync(tmpPng)) fs.unlinkSync(tmpPng);
  }
}

main();
