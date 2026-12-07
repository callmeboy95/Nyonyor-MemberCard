/* global __dirname */
// One-off script to regenerate native icon assets from assets/images/logo.png.
// Run with: node scripts/generate-icons.js
// Requires `sharp` (installed temporarily with `npm install --no-save sharp`).
const path = require('path');
const sharp = require('sharp');

const IMAGES_DIR = path.join(__dirname, '..', 'assets', 'images');
const SOURCE = path.join(IMAGES_DIR, 'logo.png');
const CREAM = { r: 255, g: 248, b: 241, alpha: 1 };

async function resizedContent(width) {
  return sharp(SOURCE).resize({ width }).toBuffer();
}

async function composite(size, contentWidth, background, outPath) {
  const content = await resizedContent(contentWidth);
  const meta = await sharp(content).metadata();
  await sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([
      {
        input: content,
        left: Math.round((size - meta.width) / 2),
        top: Math.round((size - meta.height) / 2),
      },
    ])
    .png()
    .toFile(outPath);
  console.log('wrote', outPath);
}

async function monochrome(size, contentWidth, outPath) {
  const content = await sharp(SOURCE).resize({ width: contentWidth }).ensureAlpha().toBuffer();
  const meta = await sharp(content).metadata();
  const alpha = await sharp(content).extractChannel('alpha').toBuffer();
  const white = await sharp({
    create: { width: meta.width, height: meta.height, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
  })
    .joinChannel(alpha)
    .png()
    .toBuffer();

  await sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      {
        input: white,
        left: Math.round((size - meta.width) / 2),
        top: Math.round((size - meta.height) / 2),
      },
    ])
    .png()
    .toFile(outPath);
  console.log('wrote', outPath);
}

async function main() {
  // Top-level / iOS icon: opaque background (Apple requires no alpha), generous ~72% fill.
  await composite(1024, 1001, CREAM, path.join(IMAGES_DIR, 'icon.png'));

  // Android adaptive icon foreground: transparent, kept inside the ~66% safe zone.
  await composite(1024, 897, { r: 0, g: 0, b: 0, alpha: 0 }, path.join(IMAGES_DIR, 'android-icon-foreground.png'));

  // Android adaptive icon background: flat brand cream, same size as foreground.
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: CREAM } })
    .png()
    .toFile(path.join(IMAGES_DIR, 'android-icon-background.png'));
  console.log('wrote', path.join(IMAGES_DIR, 'android-icon-background.png'));

  // Android 13+ themed monochrome icon: white silhouette on transparent, same safe zone as foreground.
  await monochrome(1024, 897, path.join(IMAGES_DIR, 'android-icon-monochrome.png'));

  // Web favicon.
  await composite(196, 191, { r: 0, g: 0, b: 0, alpha: 0 }, path.join(IMAGES_DIR, 'favicon.png'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
