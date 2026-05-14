import sharp from 'sharp'
import { existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const publicDir = join(__dirname, '..', 'public')
const brandSourceDir = join(publicDir, 'brand-source')
const illustrationsDir = join(publicDir, 'illustrations')

if (!existsSync(illustrationsDir)) mkdirSync(illustrationsDir, { recursive: true })

const logoSource = join(brandSourceDir, 'logo-source.png')
const illustrationSource = join(brandSourceDir, 'landing-illustration-source.png')

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`

// Rounded-corner mask: makes the 4 corners transparent.
// The source PNG has opaque white corners — this clips them to alpha=0.
// radiusRatio ~0.22 matches the visual radius of the Copilot logo (≈22% of size).
function roundedMask(size, radiusRatio = 0.22) {
  const r = Math.round(size * radiusRatio)
  return Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="white"/>` +
    `</svg>`
  )
}

// Generate a resized logo PNG with transparent rounded corners.
// trim() removes any white border/padding in the source before resizing,
// then the mask clips the remaining white corners to transparent.
async function logoWithRoundedCorners(size, compressionLevel = 9) {
  const trimmed = await sharp(logoSource).trim().toBuffer()
  return sharp(trimmed)
    .resize(size, size)
    .composite([{ input: roundedMask(size), blend: 'dest-in' }])
    .png({ compressionLevel })
}

// ── Logo variants with transparent corners ───────────────────────────────────
console.log('\n📦 Logo variants (rounded corners)')

// favicon-16, favicon-32, logo-128: need transparent corners for clean display.
const roundedVariants = [
  { name: 'favicon-16.png', size: 16  },
  { name: 'favicon-32.png', size: 32  },
  { name: 'logo-128.png',   size: 128 },
]
for (const { name, size } of roundedVariants) {
  const info = await (await logoWithRoundedCorners(size)).toFile(join(publicDir, name))
  console.log(`  ✓ ${name.padEnd(22)} ${size}×${size}  ${kb(info.size)}`)
}

// favicon.ico — same 32×32 with transparent corners
const icoInfo = await (await logoWithRoundedCorners(32)).toFile(join(publicDir, 'favicon.ico'))
console.log(`  ✓ favicon.ico              32×32   ${kb(icoInfo.size)}`)

// apple-touch-icon: iOS applies its own superellipse mask — keep full-bleed square.
// icon-192 / icon-512: maskable PWA icons — keep full-bleed square, no rounding.
const fullBleedVariants = [
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'icon-192.png',         size: 192 },
  { name: 'icon-512.png',         size: 512 },
]
for (const { name, size } of fullBleedVariants) {
  const info = await sharp(logoSource)
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(join(publicDir, name))
  console.log(`  ✓ ${name.padEnd(22)} ${size}×${size}  ${kb(info.size)}  [full-bleed]`)
}

// ── Illustration landing ─────────────────────────────────────────────────────
console.log('\n🖼  Illustration variants')

const illustrationVariants = [
  { name: 'landing-illustration-mobile.webp',  size: 768,  quality: 75 },
  { name: 'landing-illustration-tablet.webp',  size: 1024, quality: 80 },
  { name: 'landing-illustration-desktop.webp', size: 1024, quality: 85 },
]
for (const { name, size, quality } of illustrationVariants) {
  const info = await sharp(illustrationSource)
    .resize(size, size, { fit: 'cover', position: 'centre' })
    .webp({ quality })
    .toFile(join(illustrationsDir, name))
  console.log(`  ✓ illustrations/${name.padEnd(38)} ${size}×${size}  ${kb(info.size)}`)
}

const fallbackInfo = await sharp(illustrationSource)
  .resize(1024, 1024, { fit: 'cover', position: 'centre' })
  .png({ compressionLevel: 8 })
  .toFile(join(illustrationsDir, 'landing-illustration-fallback.png'))
console.log(`  ✓ illustrations/landing-illustration-fallback.png  1024×1024  ${kb(fallbackInfo.size)}`)

// ── OG image — 1200×630 landscape crop ──────────────────────────────────────
console.log('\n🔗 Open Graph')
const ogInfo = await sharp(illustrationSource)
  .resize(1200, 630, { fit: 'cover', position: 'centre' })
  .png()
  .toFile(join(publicDir, 'og-image.png'))
console.log(`  ✓ og-image.png  1200×630  ${kb(ogInfo.size)}`)

console.log('\n✅ All assets generated.\n')
