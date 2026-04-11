import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        /** Unit tests only; integration lives in `tests/integration/` (see `vitest.integration.config.ts`). */
        include: ["lib/**/*.test.ts", "tests/api/**/*.test.ts"],
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "."),
        },
    },
});
