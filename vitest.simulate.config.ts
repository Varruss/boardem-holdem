import { defineConfig } from "vitest/config";

// `npm run simulate` and `npm run versus`: reports too slow to be part of `npm test`.
export default defineConfig({
  test: { include: ["src/simulate.report.ts", "src/versus.report.ts"], silent: false },
});
