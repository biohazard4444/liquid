import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    testTimeout: 15_000,
    hookTimeout: 15_000,
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
    },
  },
});
