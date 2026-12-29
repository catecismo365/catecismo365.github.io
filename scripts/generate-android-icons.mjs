#!/usr/bin/env node
/**
 * Gera ícones adaptativos Android (mdpi..xxxhdpi), splash crest (Android 12+)
 * e ativos gráficos oficiais da Google Play Store a partir do Brasão Oficial da Cidade do Vaticano:
 *  - android/app/src/main/res/mipmap-*{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher{,_round,_foreground}.png
 *  - android/app/src/main/res/drawable-nodpi/splash_crest.png (288×288)
 *  - play-store/icon-512x512.png (512×512 PNG opaco 32-bit, padrão Google Play)
 *  - play-store/feature-graphic-1024x500.png (1024×500 PNG editorial, padrão Google Play)
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function main() {
  const srcPng = path.join(ROOT_DIR, 'assets', 'vatican-icon-512.png');
  if (!fs.existsSync(srcPng)) {
    throw new Error(`Fonte do Brasão do Vaticano ausente: ${srcPng}`);
  }

  const resDir = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res');
  const playDir = path.join(ROOT_DIR, 'play-store');
  fs.mkdirSync(playDir, { recursive: true });
  fs.mkdirSync(path.join(resDir, 'drawable-nodpi'), { recursive: true });
  for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
    fs.mkdirSync(path.join(resDir, `mipmap-${d}`), { recursive: true });
  }

  const esc = (p) => p.replace(/'/g, "''");

  const psScript = `
Add-Type -AssemblyName System.Drawing

$srcPath = '${esc(srcPng)}'
$resDir = '${esc(resDir)}'
$playDir = '${esc(playDir)}'

$origBmp = New-Object System.Drawing.Bitmap($srcPath)
try {
  # Auto-crop transparent margins from Vatican Coat of Arms
  $minX = $origBmp.Width; $minY = $origBmp.Height; $maxX = 0; $maxY = 0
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
  $cropRect = New-Object System.Drawing.Rectangle($minX, $minY, [Math]::Max(1, $maxX - $minX + 1), [Math]::Max(1, $maxY - $minY + 1))
  $crest = $origBmp.Clone($cropRect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

  try {
    function Set-HQ([System.Drawing.Graphics]$g) {
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    }

    function Draw-CrestCentered([System.Drawing.Graphics]$g, [System.Drawing.Bitmap]$img, [float]$cx, [float]$cy, [float]$maxBox) {
      $scale = [Math]::Min($maxBox / $img.Width, $maxBox / $img.Height)
      $w = $img.Width * $scale
      $h = $img.Height * $scale
      $g.DrawImage($img, [float]($cx - $w / 2.0), [float]($cy - $h / 2.0), [float]$w, [float]$h)
    }

    function Save-Foreground([string]$dest, [int]$size, [float]$fillRatio) {
      $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
          Set-HQ $g
          $g.Clear([System.Drawing.Color]::Transparent)
          Draw-CrestCentered $g $crest ($size / 2.0) ($size / 2.0) ($size * $fillRatio)
        } finally { $g.Dispose() }
        $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
      } finally { $bmp.Dispose() }
    }

    function Save-GoldBadgeIcon([string]$dest, [int]$size, [bool]$roundMask) {
      $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
          Set-HQ $g
          $g.Clear([System.Drawing.Color]::Transparent)

          $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
          $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
            $rect,
            [System.Drawing.Color]::FromArgb(255, 248, 223, 134),
            [System.Drawing.Color]::FromArgb(255, 224, 168, 42),
            50.0
          )
          try {
            if ($roundMask) {
              $g.FillEllipse($brush, 0, 0, $size - 1, $size - 1)
              $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(140, 125, 26, 26), [Math]::Max(1.2, $size * 0.028))
              try {
                $inset = [float]($size * 0.055)
                $g.DrawEllipse($pen, $inset, $inset, [float]($size - 2 * $inset), [float]($size - 2 * $inset))
              } finally { $pen.Dispose() }
            } else {
              $g.FillRectangle($brush, $rect)
              $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(135, 125, 26, 26), [Math]::Max(1.2, $size * 0.022))
              try {
                $inset = [float]($size * 0.055)
                $g.DrawRectangle($pen, $inset, $inset, [float]($size - 2 * $inset), [float]($size - 2 * $inset))
              } finally { $pen.Dispose() }
            }
          } finally { $brush.Dispose() }

          Draw-CrestCentered $g $crest ($size / 2.0) ($size / 2.0) ($size * 0.72)
        } finally { $g.Dispose() }
        $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
      } finally { $bmp.Dispose() }
    }

    # 1. Android Adaptive Foregrounds (108dp canvas; safe zone = 66dp -> 56% fill leaves crisp margin)
    $densities = @(
      @{ name = 'mdpi';    fg = 108; legacy = 48  },
      @{ name = 'hdpi';    fg = 162; legacy = 72  },
      @{ name = 'xhdpi';   fg = 216; legacy = 96  },
      @{ name = 'xxhdpi';  fg = 324; legacy = 144 },
      @{ name = 'xxxhdpi'; fg = 432; legacy = 192 }
    )
    foreach ($d in $densities) {
      $dir = Join-Path $resDir ("mipmap-" + $d.name)
      Save-Foreground (Join-Path $dir "ic_launcher_foreground.png") $d.fg 0.56
      Save-GoldBadgeIcon (Join-Path $dir "ic_launcher.png") $d.legacy $false
      Save-GoldBadgeIcon (Join-Path $dir "ic_launcher_round.png") $d.legacy $true
    }

    # 2. Android 12+ Splash Screen Crest (288x288; circular safe viewport = 192dp -> 58% fill)
    Save-Foreground (Join-Path $resDir "drawable-nodpi\\splash_crest.png") 288 0.58

    # 3. Google Play Store Hi-Res Icon (512x512 opaque PNG, 32-bit)
    Save-GoldBadgeIcon (Join-Path $playDir "icon-512x512.png") 512 $false

    # 4. Google Play Store Feature Graphic (1024x500 PNG)
    $fgBmp = New-Object System.Drawing.Bitmap(1024, 500, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $g = [System.Drawing.Graphics]::FromImage($fgBmp)
      try {
        Set-HQ $g
        $fullRect = New-Object System.Drawing.Rectangle(0, 0, 1024, 500)
        $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
          $fullRect,
          [System.Drawing.Color]::FromArgb(255, 250, 232, 162),
          [System.Drawing.Color]::FromArgb(255, 222, 166, 42),
          25.0
        )
        try { $g.FillRectangle($bgBrush, $fullRect) } finally { $bgBrush.Dispose() }

        # Top and bottom Roman crimson bars
        $crimson = [System.Drawing.Color]::FromArgb(255, 125, 26, 26)
        $crimsonBrush = New-Object System.Drawing.SolidBrush($crimson)
        try {
          $g.FillRectangle($crimsonBrush, 0, 0, 1024, 14)
          $g.FillRectangle($crimsonBrush, 0, 486, 1024, 14)
        } finally { $crimsonBrush.Dispose() }

        # Inner editorial double border
        $outerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(145, 125, 26, 26), 2.5)
        $innerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 125, 26, 26), 1.2)
        try {
          $g.DrawRectangle($outerPen, 26, 30, 972, 440)
          $g.DrawRectangle($innerPen, 36, 40, 952, 420)
        } finally { $outerPen.Dispose(); $innerPen.Dispose() }

        # Cream plaque on the left for Vatican Coat of Arms
        $plaqueBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 255, 251, 239))
        $plaquePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 184, 134, 24), 2.0)
        try {
          $g.FillRectangle($plaqueBrush, 72, 86, 270, 328)
          $g.DrawRectangle($plaquePen, 72, 86, 270, 328)
        } finally { $plaqueBrush.Dispose(); $plaquePen.Dispose() }

        Draw-CrestCentered $g $crest 207.0 250.0 245.0

        # Typography on the right
        $inkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 34, 21, 9))
        $accentBrush = New-Object System.Drawing.SolidBrush($crimson)
        $mutedBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 86, 56, 24))
        $kickerFont = New-Object System.Drawing.Font("Georgia", 15, [System.Drawing.FontStyle]::Bold)
        $titleFont = New-Object System.Drawing.Font("Georgia", 46, [System.Drawing.FontStyle]::Bold)
        $subFont = New-Object System.Drawing.Font("Georgia", 19, [System.Drawing.FontStyle]::Regular)
        $pillFont = New-Object System.Drawing.Font("Segoe UI", 13.5, [System.Drawing.FontStyle]::Bold)
        $authorFont = New-Object System.Drawing.Font("Georgia", 14.5, [System.Drawing.FontStyle]::Bold)
        try {
          $g.DrawString("EDIÇÃO OFICIAL · TEXTO DA SANTA SÉ", $kickerFont, $accentBrush, 386, 98)
          $g.DrawString("Catecismo 365", $titleFont, $inkBrush, 382, 134)
          $g.DrawString("O Catecismo da Igreja Católica em 1 Ano", $subFont, $mutedBrush, 386, 212)

          # Divider rule
          $rulePen = New-Object System.Drawing.Pen($crimson, 2.0)
          try { $g.DrawLine($rulePen, 386, 260, 620, 260) } finally { $rulePen.Dispose() }

          # Highlight pill
          $badgeBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(235, 255, 251, 239))
          try {
            $g.FillRectangle($badgeBg, 386, 282, 560, 44)
            $g.DrawString("365 Dias · §§ 1–2865 · Voz IA Neural · 100% Offline", $pillFont, $inkBrush, 404, 294)
          } finally { $badgeBg.Dispose() }

          # Authorship signature
          $g.DrawString("Uma iniciativa da Missão Católica Reavivamento", $authorFont, $accentBrush, 386, 356)
        } finally {
          $inkBrush.Dispose(); $accentBrush.Dispose(); $mutedBrush.Dispose()
          $kickerFont.Dispose(); $titleFont.Dispose(); $subFont.Dispose(); $pillFont.Dispose(); $authorFont.Dispose()
        }
      } finally { $g.Dispose() }
      $fgBmp.Save((Join-Path $playDir "feature-graphic-1024x500.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $fgBmp.Dispose() }
  } finally { $crest.Dispose() }
} finally { $origBmp.Dispose() }
`;

  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
    stdio: 'pipe',
  });

  console.log(
    '[OK] Ícones adaptativos Android (mdpi..xxxhdpi), splash_crest.png, play-store/icon-512x512.png e play-store/feature-graphic-1024x500.png gerados.',
  );
}

main();
