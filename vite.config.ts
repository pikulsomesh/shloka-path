import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'
import { splitNames } from './tools/split-names.ts'

// The site is served from a subfolder on GitHub Pages, so every address depends on this.
const base = '/shloka-path/'

export default defineConfig({
  base,
  plugins: [splitNames(), svelte()],
  define: {
    __COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? 'local').slice(0, 7)),
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        // tools/build-sw.mjs knows the translations by this name.
        assetFileNames: ({ originalFileNames: [file = ''] }) => {
          const [, language, text] = /content\/meanings\/(\w+)\/([\w-]+)\.json$/.exec(file) ?? []
          return language ? `assets/meanings-${language}-${text}-[hash][extname]` : 'assets/[name]-[hash][extname]'
        },
      },
    },
  },
  test: { include: ['tests/unit/**/*.test.ts'] },
})
