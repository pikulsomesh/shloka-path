import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'
import { lookUpLabels } from './tools/labels/plugin.ts'
import { outlines } from './tools/outlines.ts'
import { splitNames } from './tools/split-names.ts'

// The site is served from a subfolder on GitHub Pages, so every address depends on this.
const base = '/shloka-path/'

export default defineConfig({
  base,
  plugins: [splitNames(), outlines(), lookUpLabels(), svelte()],
  define: {
    __COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? 'local').slice(0, 7)),
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        // tools/build-sw.mjs knows the translations by these names.
        assetFileNames: ({ originalFileNames: [file = ''] }) => {
          const [, own] = /content\/labels\/(\w+)\.json$/.exec(file) ?? []
          if (own) return `assets/labels-${own}-[hash][extname]`
          const [, language, text] = /content\/meanings\/(\w+)\/([\w-]+)\.json$/.exec(file) ?? []
          return language ? `assets/meanings-${language}-${text}-[hash][extname]` : 'assets/[name]-[hash][extname]'
        },
      },
    },
  },
  test: { include: ['tests/unit/**/*.test.ts'], setupFiles: ['tests/unit/setup.ts'] },
})
