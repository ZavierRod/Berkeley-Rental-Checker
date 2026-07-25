import { Injectable } from "@nestjs/common";

import { prisma } from "@repo/db";

const latencyBoundsMs = [25, 100, 250, 1_000] as const;

type StatusClass = "2xx" | "3xx" | "4xx" | "5xx";

interface RequestAggregate {
  count: number;
  latencyBuckets: Record<string, number>;
  status: Record<StatusClass, number>;
}

function emptyRequestAggregate(): RequestAggregate {
  return {
    count: 0,
    latencyBuckets: {
      "1000+": 0,
      "1000": 0,
      "100": 0,
      "25": 0,
      "250": 0
    },
    status: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 }
  };
}

function statusClass(statusCode: number): StatusClass {
  if (statusCode >= 500) return "5xx";
  if (statusCode >= 400) return "4xx";
  if (statusCode >= 300) return "3xx";
  return "2xx";
}

function latencyBucket(durationMs: number) {
  return (
    latencyBoundsMs.find((bound) => durationMs <= bound)?.toString() ?? "1000+"
  );
}

@Injectable()
export class OperationalMetricsService {
  private readonly abuseBlocks = new Map<string, number>();
  private readonly analytics = new Map<string, number>();
  private readonly jobs = new Map<
    string,
    {
      failures: number;
      lastFailedAt: string | null;
      lastSucceededAt: string | null;
      successes: number;
    }
  >();
  private readonly requests = new Map<string, RequestAggregate>();
  private readonly startedAt = new Date();

  recordAbuseBlock(category: string) {
    this.abuseBlocks.set(category, (this.abuseBlocks.get(category) ?? 0) + 1);
  }

  recordAnalytics(event: string) {
    this.analytics.set(event, (this.analytics.get(event) ?? 0) + 1);
  }

  recordJob(name: string, status: "failed" | "succeeded") {
    const job = this.jobs.get(name) ?? {
      failures: 0,
      lastFailedAt: null,
      lastSucceededAt: null,
      successes: 0
    };
    if (status === "succeeded") {
      job.successes += 1;
      job.lastSucceededAt = new Date().toISOString();
    } else {
      job.failures += 1;
      job.lastFailedAt = new Date().toISOString();
    }
    this.jobs.set(name, job);
  }

  recordRequest(category: string, statusCode: number, durationMs: number) {
    const aggregate = this.requests.get(category) ?? emptyRequestAggregate();
    aggregate.count += 1;
    aggregate.status[statusClass(statusCode)] += 1;
    const bucket = latencyBucket(durationMs);
    aggregate.latencyBuckets[bucket] =
      (aggregate.latencyBuckets[bucket] ?? 0) + 1;
    this.requests.set(category, aggregate);
  }

  snapshot() {
    return {
      abuseBlocks: Object.fromEntries(
        [...this.abuseBlocks.entries()].sort(([left], [right]) =>
          left.localeCompare(right)
        )
      ),
      analytics: Object.fromEntries(
        [...this.analytics.entries()].sort(([left], [right]) =>
          left.localeCompare(right)
        )
      ),
      generatedAt: new Date().toISOString(),
      jobs: Object.fromEntries(
        [...this.jobs.entries()].sort(([left], [right]) =>
          left.localeCompare(right)
        )
      ),
      privacy:
        "Aggregate counters only; no IP address, account, property, unit, review, verification, token, query, body, or user-agent is collected.",
      requests: Object.fromEntries(
        [...this.requests.entries()]
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([category, aggregate]) => [
            category,
            {
              count: aggregate.count,
              latencyBucketsMs: { ...aggregate.latencyBuckets },
              status: { ...aggregate.status }
            }
          ])
      ),
      startedAt: this.startedAt.toISOString(),
      uptimeSeconds: Math.floor((Date.now() - this.startedAt.getTime()) / 1_000)
    };
  }

  async snapshotWithIngestion() {
    const [statusCounts, latest] = await Promise.all([
      prisma.ingestionRun.groupBy({
        _count: { _all: true },
        by: ["status"]
      }),
      prisma.ingestionRun.findFirst({
        orderBy: { startedAt: "desc" },
        select: {
          finishedAt: true,
          recordsFailed: true,
          startedAt: true,
          status: true
        }
      })
    ]);
    return {
      ...this.snapshot(),
      ingestion: {
        latest:
          latest === null
            ? null
            : {
                finishedAt: latest.finishedAt?.toISOString() ?? null,
                recordsFailed: latest.recordsFailed,
                startedAt: latest.startedAt.toISOString(),
                status: latest.status
              },
        statusCounts: Object.fromEntries(
          statusCounts.map((row) => [row.status, row._count._all])
        )
      }
    };
  }
}
