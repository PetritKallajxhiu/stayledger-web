import { defineConfig } from 'vitest/config';

/**
 * Merged by the Angular unit-test builder (angular.json → test.runnerConfig).
 * The builder leaves packages for Vitest to load, so @stayledger/contracts has
 * to resolve to its TypeScript sources here as well, as it does in the app build.
 */
export default defineConfig({
  resolve: { conditions: ['@stayledger/source'] },
});
