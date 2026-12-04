import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/core/**/*.test.mjs'],
    testTimeout: 25000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
