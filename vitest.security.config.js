import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/security/**/*.test.js'],
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
