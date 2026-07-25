import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // API files intentionally exercise one shared integration database. Some
    // scenarios temporarily mutate seeded relationships and restore them, so
    // cross-file parallelism can expose another file to that transient state.
    fileParallelism: false,
    include: ["test/**/*.ts"]
  }
});
