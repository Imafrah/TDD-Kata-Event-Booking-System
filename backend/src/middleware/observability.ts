import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

export interface MetricsSnapshot {
  totalRequests: number;
  statusCounts: {
    '2xx': number;
    '4xx': number;
    '5xx': number;
  };
  avgResponseTimeMs: number;
}

/**
 * Tracks lightweight in-process HTTP request counts, status distributions, and latency.
 */
export class MetricsCollector {
  private totalRequests = 0;
  private totalDurationMs = 0;
  private status2xx = 0;
  private status4xx = 0;
  private status5xx = 0;

  record(statusCode: number, durationMs: number): void {
    this.totalRequests += 1;
    this.totalDurationMs += durationMs;

    if (statusCode >= 500) {
      this.status5xx += 1;
    } else if (statusCode >= 400) {
      this.status4xx += 1;
    } else if (statusCode >= 200 && statusCode < 300) {
      this.status2xx += 1;
    }
  }

  snapshot(): MetricsSnapshot {
    return {
      totalRequests: this.totalRequests,
      statusCounts: {
        '2xx': this.status2xx,
        '4xx': this.status4xx,
        '5xx': this.status5xx
      },
      avgResponseTimeMs:
        this.totalRequests > 0
          ? Number((this.totalDurationMs / this.totalRequests).toFixed(2))
          : 0
    };
  }
}

export function createRequestContextMiddleware(metrics: MetricsCollector) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && incomingId.trim()
        ? incomingId.trim()
        : crypto.randomUUID();

    res.setHeader('X-Request-Id', requestId);

    const start = performance.now();
    res.on('finish', () => {
      metrics.record(res.statusCode, performance.now() - start);
    });

    next();
  };
}
