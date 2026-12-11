import { NextFunction, Request, Response } from "express";

export function securityHeaders(
    _req: Request,
    res: Response,
    next: NextFunction
) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
}

interface RateLimitOptions {
    windowMs: number;
    max: number;
    message: string;
}

interface HitRecord {
    count: number;
    resetAt: number;
}

export function createRateLimiter({
    windowMs,
    max,
    message,
}: RateLimitOptions) {
    const hits = new Map<string, HitRecord>();

    // Periodically purge expired entries so memory stays bounded
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits.entries()) {
            if (entry.resetAt <= now) {
                hits.delete(key);
            }
        }
    }, Math.max(windowMs, 60_000));
    cleanupTimer.unref();

    return (req: Request, res: Response, next: NextFunction) => {
        const ip = req.ip || req.socket.remoteAddress || "unknown";
        const now = Date.now();
        const existing = hits.get(ip);

        if (!existing || existing.resetAt <= now) {
            hits.set(ip, { count: 1, resetAt: now + windowMs });
            next();
            return;
        }

        if (existing.count >= max) {
            const retryAfterSec = Math.max(
                1,
                Math.ceil((existing.resetAt - now) / 1000)
            );
            res.setHeader("Retry-After", String(retryAfterSec));
            res.status(429).json({ error: message });
            return;
        }

        existing.count += 1;
        next();
    };
}
