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
  build: { target: 'es2022', assetsInlineLimit: 0 },
  test: { include: ['tests/unit/**/*.test.ts'] },
})
