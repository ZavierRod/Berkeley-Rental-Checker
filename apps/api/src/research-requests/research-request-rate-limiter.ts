import { Injectable } from "@nestjs/common";

interface RateBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
}

@Injectable()
export class ResearchRequestRateLimiter {
  private readonly buckets = new Map<string, RateBucket>();
  private maximumRequests = 5;
  private windowMilliseconds = 15 * 60 * 1000;

  static withLimits(
    maximumRequests: number,
    windowMilliseconds: number
  ): ResearchRequestRateLimiter {
    const limiter = new ResearchRequestRateLimiter();
    limiter.maximumRequests = maximumRequests;
    limiter.windowMilliseconds = windowMilliseconds;
    return limiter;
  }

  consume(clientKey: string, now = Date.now()): RateLimitDecision {
    const existing = this.buckets.get(clientKey);
    const bucket =
      existing && existing.resetAt > now
        ? existing
        : {
            count: 0,
            resetAt: now + this.windowMilliseconds
          };

    bucket.count += 1;
    this.buckets.set(clientKey, bucket);

    return {
      allowed: bucket.count <= this.maximumRequests,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    };
  }
}
