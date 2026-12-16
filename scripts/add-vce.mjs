// Builds what Vercel serves: the VCE site (copied into vce/ by npm run sync:vce) at the root of dist/.
// The tools (Ani Panel/Move, Hello Glass, Patch Pixelizer) came off the site on 2026-12-16; their source is kept
// at the git tag tools-archive-2026-12-16, and vercel.json sends their old addresses home.
import { cpSync, rmSync } from 'node:fs'

const here = (p) => new URL(`../${p}`, import.meta.url)
rmSync(here('dist/'), { recursive: true, force: true })
cpSync(here('vce/'), here('dist/'), { recursive: true })
console.log('VCE copied to dist/')
