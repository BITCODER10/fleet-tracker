import sharp from 'sharp'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const src = resolve(__dirname, '../public/icon-src.svg')
const svg = readFileSync(src)

const targets = [
  { file: 'icon-192.png',          size: 192 },
  { file: 'icon-512.png',          size: 512 },
  { file: 'icon-512-maskable.png', size: 512 },
  { file: 'apple-touch-icon.png',  size: 180 },
]

for (const { file, size } of targets) {
  const out = resolve(__dirname, '../public', file)
  await sharp(svg).resize(size, size).png().toFile(out)
  console.log(`✓ ${file} (${size}x${size})`)
}
