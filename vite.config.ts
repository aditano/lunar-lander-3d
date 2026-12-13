import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/lunar-lander-3d/",
  test: {
    include: ["src/**/*.test.ts"],
  },
});
