import { handlers } from "@/lib/auth";
import { limitAuthPost } from "@/lib/rate-limit";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export const { GET } = handlers;

export async function POST(req: NextRequest) {
    const rl = await limitAuthPost(req.headers);
    if (rl.limited) {
        return NextResponse.json(
            {
                error: {
                    code: "TOO_MANY_REQUESTS",
                    message: "Too many requests. Try again later.",
                },
            },
            {
                status: 429,
                headers: { "Retry-After": String(rl.retryAfterSec) },
            }
        );
    }
    return handlers.POST(req);
}
