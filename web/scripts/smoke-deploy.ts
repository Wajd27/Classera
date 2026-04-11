/**
 * Post-deploy smoke checks.
 *
 * Usage:
 *   npx tsx scripts/smoke-deploy.ts https://your-production-host.example
 *
 * Optional: SMOKE_SESSION_COOKIE="next-auth.session-token=..." to also GET /api/courses
 * (must be a valid session cookie for a logged-in user).
 */
const base = process.argv[2];
if (!base) {
    console.error("Usage: npx tsx scripts/smoke-deploy.ts <base-url>");
    process.exit(1);
}

const baseUrl = base.replace(/\/$/, "");

async function main() {
    const liveUrl = `${baseUrl}/api/health`;
    const liveRes = await fetch(liveUrl, { headers: { Accept: "application/json" } });
    const liveText = await liveRes.text();
    let liveJson: unknown;
    try {
        liveJson = JSON.parse(liveText);
    } catch {
        liveJson = null;
    }
    if (!liveRes.ok) {
        console.error("FAIL /api/health status", liveRes.status, liveText.slice(0, 500));
        process.exit(1);
    }
    const liveData = (liveJson as { data?: { status?: string; checks?: string } })?.data;
    if (liveData?.status !== "ok" || liveData?.checks !== "live") {
        console.error("FAIL /api/health body", liveJson);
        process.exit(1);
    }
    console.log("OK /api/health (liveness)", liveData);

    const readyUrl = `${baseUrl}/api/health/ready`;
    const readyRes = await fetch(readyUrl, { headers: { Accept: "application/json" } });
    const readyText = await readyRes.text();
    let readyJson: unknown;
    try {
        readyJson = JSON.parse(readyText);
    } catch {
        readyJson = null;
    }
    if (!readyRes.ok) {
        console.error("FAIL /api/health/ready status", readyRes.status, readyText.slice(0, 500));
        process.exit(1);
    }
    const readyData = (readyJson as { data?: { status?: string; database?: string } })?.data;
    if (readyData?.status !== "ok" || readyData?.database !== "connected") {
        console.error("FAIL /api/health/ready body", readyJson);
        process.exit(1);
    }
    console.log("OK /api/health/ready (database)", readyData);

    const cookie = process.env.SMOKE_SESSION_COOKIE;
    if (cookie) {
        const courses = await fetch(`${baseUrl}/api/courses?limit=1`, {
            headers: { Accept: "application/json", Cookie: cookie },
        });
        if (!courses.ok) {
            console.error("FAIL /api/courses", courses.status, await courses.text());
            process.exit(1);
        }
        console.log("OK /api/courses (authenticated smoke)");
    }
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
