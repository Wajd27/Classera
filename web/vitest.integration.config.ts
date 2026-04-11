import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        include: ["tests/integration/**/*.test.ts"],
        setupFiles: ["tests/integration/dotenv-setup.ts"],
        testTimeout: 120_000,
        hookTimeout: 120_000,
        poolOptions: {
            threads: { singleThread: true },
        },
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "."),
        },
    },
});
