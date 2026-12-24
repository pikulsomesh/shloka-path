import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'
import { lookUpLabels } from './tools/labels/plugin.ts'
import { packBooks } from './tools/books/pack.ts'
import { outlines } from './tools/outlines.ts'
import { clipLists } from './tools/clips.ts'
import { splitNames } from './tools/split-names.ts'

packBooks()

// The site is served from a subfolder on GitHub Pages, so every address depends on this.
const base = '/shloka-path/'

export default defineConfig({
  base,
  plugins: [splitNames(), clipLists(), outlines(), lookUpLabels(), svelte()],
  define: {
    __COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? 'local').slice(0, 7)),
  },
  optimizeDeps: { exclude: ['harfbuzzjs'] }, // It finds its .wasm file beside itself.
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // What every visit starts with is one file. Dozens of small ones would hold up the first page.
            { name: 'app', tags: ['$initial'] },
          ],
        },
        chunkFileNames: ({ facadeModuleId }) => {
          const [, text] = /content\/texts\/([\w-]+)\/text\.json\?parts$/.exec(facadeModuleId ?? '') ?? []
          return text ? `assets/text-${text}-[hash].js` : 'assets/[name]-[hash].js'
        },
        // tools/build-sw.mjs knows the translations and the long books by these names.
        assetFileNames: ({ originalFileNames: [file = ''] }) => {
          const [, own] = /content\/labels\/(\w+)\.json$/.exec(file) ?? []
          if (own) return `assets/labels-${own}-[hash][extname]`
          const [, language, text] = /content\/meanings\/(\w+)\/([\w-]+)\.json$/.exec(file) ?? []
          const [, book, part] = /app\/books\/packed\/([\w-]+)\/([\w-]+)\.json$/.exec(file) ?? []
          if (book) return `assets/book-${book}-${part}-[hash][extname]`
          const [, into, long, piece] = /app\/books\/packed-in\/(\w+)\/([\w-]+)\/([\w-]+)\.json$/.exec(file) ?? []
          if (into) return `assets/book-${long}-${piece}-in-${into}-[hash][extname]`
          return language ? `assets/meanings-${language}-${text}-[hash][extname]` : 'assets/[name]-[hash][extname]'
        },
      },
    },
  },
  // Some tests go through every line of every text. The time says nothing about the app, and a busy computer needs longer.
  test: { testTimeout: 60_000, include: ['tests/unit/**/*.test.ts'], setupFiles: ['tests/unit/setup.ts'] },
})
