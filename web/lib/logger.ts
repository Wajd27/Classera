/**
 * One JSON object per line — suitable for log aggregators (Datadog, CloudWatch, etc.).
 * In development, `debug` is emitted; in production it is a no-op.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

function emit(level: LogLevel, msg: string, meta?: Record<string, unknown>): void {
    const line = JSON.stringify({
        ts: new Date().toISOString(),
        level,
        msg,
        ...meta,
    });
    switch (level) {
        case "error":
            console.error(line);
            break;
        case "warn":
            console.warn(line);
            break;
        default:
            console.log(line);
    }
}

const isDev = process.env.NODE_ENV === "development";

export const logger = {
    debug(msg: string, meta?: Record<string, unknown>) {
        if (isDev) emit("debug", msg, meta);
    },
    info(msg: string, meta?: Record<string, unknown>) {
        emit("info", msg, meta);
    },
    warn(msg: string, meta?: Record<string, unknown>) {
        emit("warn", msg, meta);
    },
    error(msg: string, meta?: Record<string, unknown>) {
        emit("error", msg, meta);
    },
};

/** Safe fields for logging caught errors (Prisma adds `code` on Error). */
export function serializeError(err: unknown): Record<string, unknown> {
    if (err instanceof Error) {
        const out: Record<string, unknown> = {
            name: err.name,
            message: err.message,
        };
        const code = (err as { code?: string }).code;
        if (code) out.prismaCode = code;
        return out;
    }
    if (typeof err === "object" && err !== null) {
        return { kind: (err as object).constructor?.name ?? "Object" };
    }
    return { message: String(err) };
}
