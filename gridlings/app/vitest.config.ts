import { defineConfig } from 'vitest/config';

// Unit tests run in Node: the maths engine in shared/ is plain TypeScript
// with no DOM imports.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['shared/**/*.test.ts', 'src/**/*.test.ts'],
  },
});
