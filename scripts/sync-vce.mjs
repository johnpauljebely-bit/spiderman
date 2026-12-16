// Copies the VCE site from ../vce-crowd (index.html and assets/) into vce/, so Vercel (which only sees this repo)
// can deploy it. Run it (npm run sync:vce) before committing. scripts/add-vce.mjs builds dist/ from it.
import { cpSync, existsSync, rmSync } from 'node:fs'

const here = (p) => new URL(`../${p}`, import.meta.url)
const skip = (src) => !src.endsWith('.DS_Store')
const from = here('../vce-crowd/')
if (!existsSync(new URL('index.html', from))) throw new Error(`Missing ${new URL('index.html', from).pathname}`)
rmSync(here('vce/'), { recursive: true, force: true })
for (const p of ['index.html', 'assets/']) cpSync(new URL(p, from), new URL(p, here('vce/')), { recursive: true, filter: skip })
console.log('../vce-crowd → vce/')
