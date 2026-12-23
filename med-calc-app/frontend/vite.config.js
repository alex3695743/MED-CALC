import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const appRoot = fileURLToPath(new URL('../', import.meta.url))
const metadata = JSON.parse(readFileSync(resolve(appRoot, 'calculator-metadata.json'), 'utf8'))
function sourceFiles(directory) {
  return readdirSync(resolve(appRoot, directory), { withFileTypes: true }).flatMap((entry) => {
    const name = `${directory}/${entry.name}`
    return entry.isDirectory() ? sourceFiles(name) : [name]
  })
}
const files = ['calculator-metadata.json', 'frontend/package.json', 'frontend/pnpm-lock.yaml',
  'frontend/vite.config.js', 'frontend/index.html',
  'backend/calculators/cardiology/score2/review_intervals.json', ...sourceFiles('frontend/src')].sort()
const digest = createHash('sha256')
for (const name of files) {
  digest.update(`${name}\0`)
  digest.update(readFileSync(resolve(appRoot, name), 'utf8').replace(/\r\n/g, '\n'))
  digest.update('\0')
}
let gitCommit = null
let gitDirty = null
try {
  const git = (...args) => execFileSync('git', ['-C', appRoot, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 3000 }).trim()
  gitCommit = git('rev-parse', 'HEAD')
  gitDirty = Boolean(git('status', '--porcelain', '--untracked-files=normal', '--', ...files))
} catch {
  // Un paquete sin Git sigue teniendo su versión y su huella de archivos.
}
const frontendBuild = {
  version: metadata.app_version,
  revision: { git_commit: gitCommit, git_dirty: gitDirty, source_sha256: digest.digest('hex') },
}

export default defineConfig({
  define: { __FRONTEND_BUILD__: JSON.stringify(frontendBuild) },
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})
