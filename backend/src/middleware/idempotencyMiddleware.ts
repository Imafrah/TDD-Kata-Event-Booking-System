import crypto from 'node:crypto';
import { NextFunction, Response } from 'express';
import { AppDatabase } from '../db/database.js';
import { ConflictError } from '../domain/errors.js';
import { AuthenticatedRequest } from './authMiddleware.js';

interface IdempotencyRow {
  request_hash: string;
  status_code: number;
  response_body: string;
}

/**
 * Enforces idempotent execution for mutating requests carrying an Idempotency-Key header.
 * Replays identical retries without re-executing business logic and rejects key reuse with mismatched payloads.
 */
export function createIdempotencyMiddleware(database: AppDatabase) {
  const selectStmt = database.db.prepare(`
    SELECT request_hash, status_code, response_body
    FROM idempotency_keys
    WHERE user_id = ? AND method = ? AND path = ? AND idempotency_key = ?
    LIMIT 1
  `);

  const insertStmt = database.db.prepare(`
    INSERT OR IGNORE INTO idempotency_keys (
      user_id, method, path, idempotency_key, request_hash, status_code, response_body, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const rawKey = req.headers['idempotency-key'];
    const idempotencyKey = typeof rawKey === 'string' ? rawKey.trim() : '';
    if (!idempotencyKey) {
      next();
      return;
    }

    const userId = req.user?.sub ?? 'anonymous';
    const method = req.method.toUpperCase();
    const requestPath = req.originalUrl;
    const requestHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(req.body ?? {}))
      .digest('hex');

    const existing = selectStmt.get(userId, method, requestPath, idempotencyKey) as
      | IdempotencyRow
      | undefined;

    if (existing) {
      if (existing.request_hash !== requestHash) {
        next(new ConflictError('Idempotency-Key was already used with a different payload'));
        return;
      }

      res.setHeader('X-Idempotent-Replay', 'true');
      res.status(existing.status_code).json(JSON.parse(existing.response_body));
      return;
    }

    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        insertStmt.run(
          userId,
          method,
          requestPath,
          idempotencyKey,
          requestHash,
          res.statusCode,
          JSON.stringify(body),
          new Date().toISOString()
        );
      }
      return originalJson(body);
    }) as Response['json'];

    next();
  };
}
