import { defineConfig } from "vitest/config";

// Pure-lib tests (parse, geo, filters) — no DOM environment needed.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
