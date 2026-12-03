import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Writes a service worker that keeps a copy of the built site, so it opens offline. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((file) => !/\.(html|woff)$/.test(file))
      const files = ['/', ...[...built, ...readdirSync('public')].map((file) => `/${file}`)]
      // Built files have a hash in their name. The page and public files don't, so hash their content.
      const contents = ['index.html', ...readdirSync('public').map((file) => `public/${file}`)].map((file) =>
        readFileSync(file),
      )
      const version = createHash('sha256').update(files.join()).update(Buffer.concat(contents)).digest('hex').slice(0, 12)
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', JSON.stringify(version))
        .replace('__FILES__', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({ plugins: [react(), offline()] })
