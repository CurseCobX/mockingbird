import fs from 'node:fs'
import path from 'node:path'

const src = path.resolve('apps/web/.vercel/output')
const dest = path.resolve('.vercel/output')

if (!fs.existsSync(src)) {
  throw new Error(`Expected Nitro Build Output directory at ${src}`)
}

fs.rmSync(dest, { recursive: true, force: true })
fs.cpSync(src, dest, { recursive: true, verbatimSymlinks: true })
console.log(`Copied Vercel Build Output API v3 -> ${dest}`)
