import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

const mock = (name: string) =>
  fileURLToPath(new URL(`./src/__tests__/setup/mocks/${name}.mock.ts`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^chalk$/, replacement: mock('chalk') },
      { find: /^ink(-select-input|-spinner)?$/, replacement: mock('ink') },
    ],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: [...configDefaults.exclude, '**/__tests__/setup/**'],
    setupFiles: ['src/__tests__/setup/vitest.setup.ts'],
    testTimeout: 10_000,
    coverage: {
      provider: 'istanbul',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.d.ts',
        'src/cli.ts', // Main CLI entry point
        'src/__tests__/**', // Exclude test files
        'src/ui/ink/**', // Ink components tested via integration tests
      ],
      reporter: ['text', 'lcov', 'html'],
      thresholds: { branches: 20, functions: 20, lines: 25, statements: 25 },
    },
  },
});
