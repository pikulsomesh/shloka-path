import { defineConfig } from 'vitest/config'

// These tests need the Firebase emulator: npm run test:sync
export default defineConfig({
  test: { include: ['tests/emulator/**/*.test.ts'], fileParallelism: false, testTimeout: 20000 },
})
