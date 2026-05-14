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

// ── Logo / Favicon variants ──────────────────────────────────────────────────
console.log('\n📦 Logo variants')
const logoVariants = [
  { name: 'favicon-16.png',       size: 16  },
  { name: 'favicon-32.png',       size: 32  },
  { name: 'logo-128.png',         size: 128 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'icon-192.png',         size: 192 },
  { name: 'icon-512.png',         size: 512 },
]

for (const { name, size } of logoVariants) {
  const info = await sharp(logoSource)
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(join(publicDir, name))
  console.log(`  ✓ ${name.padEnd(22)} ${size}×${size}  ${kb(info.size)}`)
}

// favicon.ico — 32×32 PNG with .ico extension (supported by all modern browsers)
const icoInfo = await sharp(logoSource).resize(32, 32).png().toFile(join(publicDir, 'favicon.ico'))
console.log(`  ✓ favicon.ico              32×32   ${kb(icoInfo.size)}`)

// ── Illustration landing ─────────────────────────────────────────────────────
console.log('\n🖼  Illustration variants')

// Source is 1024×1024 — cap at source resolution to avoid upscale quality loss.
// CSS object-cover handles display at larger viewport sizes.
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

// PNG fallback for browsers without WebP support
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
