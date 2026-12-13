import express, { Express } from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import { AppConfig, loadConfig } from './config/env.js';
import { AppDatabase } from './db/database.js';
import { createAuthenticateMiddleware, requireAdmin } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createIdempotencyMiddleware } from './middleware/idempotencyMiddleware.js';
import {
  createRequestContextMiddleware,
  MetricsCollector
} from './middleware/observability.js';
import { createRateLimiter } from './middleware/rateLimiter.js';
import { SqliteBookingRepository } from './repositories/sqliteBookingRepository.js';
import { SqliteEventRepository } from './repositories/sqliteEventRepository.js';
import { SqliteUserRepository } from './repositories/sqliteUserRepository.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createBookingRoutes } from './routes/bookingRoutes.js';
import { createEventRoutes } from './routes/eventRoutes.js';
import { AuthService } from './services/authService.js';
import { BookingService } from './services/bookingService.js';
import { EventService } from './services/eventService.js';

export function createApp(database: AppDatabase, customConfig?: Partial<AppConfig>): Express {
  const config: AppConfig = { ...loadConfig(), ...customConfig };
  const app = express();
  const metrics = new MetricsCollector();

  app.use(createRequestContextMiddleware(metrics));
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigin === '*' ? true : config.corsOrigin,
      credentials: true
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));

  const userRepo = new SqliteUserRepository(database);
  const eventRepo = new SqliteEventRepository(database);
  const bookingRepo = new SqliteBookingRepository(database);

  const authService = new AuthService(userRepo, config.jwtSecret, config.jwtExpiresIn);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(bookingRepo, eventRepo, () =>
    eventService.invalidateCache()
  );

  const authenticate = createAuthenticateMiddleware(authService);
  const idempotency = createIdempotencyMiddleware(database);

  const apiRateLimiter = createRateLimiter({
    windowMs: config.rateLimitWindowMs,
    maxRequests: config.apiRateLimitMax,
    keyPrefix: 'api'
  });

  const authRateLimiter = createRateLimiter({
    windowMs: config.rateLimitWindowMs,
    maxRequests: config.authRateLimitMax,
    keyPrefix: 'auth'
  });

  app.use('/api', apiRateLimiter);

  app.get('/', (_req, res) => {
    res.status(200).json({
      service: 'TicketPulse Event Booking API',
      status: 'ok',
      health: '/api/health'
    });
  });

  app.get('/api/health', (_req, res) => {
    const dbReady = database.ping();
    const status = dbReady ? 200 : 503;
    res.status(status).json({
      status: dbReady ? 'ok' : 'degraded',
      database: dbReady ? 'connected' : 'unreachable',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/metrics', authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({
      ...metrics.snapshot(),
      cache: eventService.getCacheStats()
    });
  });

  app.use('/api/auth', authRateLimiter, createAuthRoutes(authService));
  app.use('/api/events', createEventRoutes(eventService, bookingService, authenticate, idempotency));
  app.use('/api/bookings', createBookingRoutes(bookingService, authenticate, idempotency));

  app.use(errorHandler);

  return app;
}
