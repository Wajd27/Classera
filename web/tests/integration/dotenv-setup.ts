import { existsSync } from "fs";
import { resolve } from "path";
import { config } from "dotenv";

/** Load `.env.local` for local runs; GitHub Actions injects `DATABASE_URL` directly. */
if (process.env.CI !== "true") {
    const envPath = resolve(__dirname, "../../.env.local");
    if (existsSync(envPath)) {
        config({ path: envPath, quiet: true });
    }
}
