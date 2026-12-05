import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'client/src/**/*.test.{js,jsx}',
      'server/src/**/*.test.mjs'
    ],
    environment: 'node'
  }
});
