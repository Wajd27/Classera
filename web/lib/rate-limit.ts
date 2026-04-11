import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

function clientIp(headers: Headers): string {
    const xf = headers.get("x-forwarded-for");
    if (xf) {
        const first = xf.split(",")[0]?.trim();
        if (first) return first;
    }
    return headers.get("x-real-ip")?.trim() || "unknown";
}

function redisAvailable(): boolean {
    return Boolean(
        process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    );
}

const authBucket = redisAvailable()
    ? new Ratelimit({
          redis: Redis.fromEnv(),
          limiter: Ratelimit.slidingWindow(30, "1 m"),
          prefix: "classera:rl:auth_post",
      })
    : null;

const registerBucket = redisAvailable()
    ? new Ratelimit({
          redis: Redis.fromEnv(),
          limiter: Ratelimit.slidingWindow(10, "1 h"),
          prefix: "classera:rl:register",
      })
    : null;

export type RateLimitResult =
    | { limited: false }
    | { limited: true; retryAfterSec: number };

function toResult(success: boolean, reset: number): RateLimitResult {
    if (success) return { limited: false };
    const retryAfterSec = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
    return { limited: true, retryAfterSec };
}

/** Limits POST /api/auth/* (credentials, etc.) when Upstash env is set. */
export async function limitAuthPost(headers: Headers): Promise<RateLimitResult> {
    if (!authBucket) return { limited: false };
    const ip = clientIp(headers);
    const { success, reset } = await authBucket.limit(ip);
    return toResult(success, reset);
}

/** Limits registration abuse when Upstash env is set (stricter than auth). */
export async function limitRegister(headers: Headers): Promise<RateLimitResult> {
    if (!registerBucket) return { limited: false };
    const ip = clientIp(headers);
    const { success, reset } = await registerBucket.limit(ip);
    return toResult(success, reset);
}
