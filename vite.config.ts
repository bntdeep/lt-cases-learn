import { defineConfig } from 'vitest/config';

// base './' — собранный dist/ открывается откуда угодно (в т.ч. GitHub Pages в подпапке).
export default defineConfig({
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
});
