import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { AppConfig, loadConfig } from './config/env.js';
import { AppDatabase } from './db/database.js';
import { createAuthenticateMiddleware } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { SqliteEventRepository } from './repositories/sqliteEventRepository.js';
import { SqliteUserRepository } from './repositories/sqliteUserRepository.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createEventRoutes } from './routes/eventRoutes.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';

export function createApp(database: AppDatabase, customConfig?: Partial<AppConfig>): Express {
  const config: AppConfig = { ...loadConfig(), ...customConfig };
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json());

  const userRepo = new SqliteUserRepository(database);
  const eventRepo = new SqliteEventRepository(database);

  const authService = new AuthService(userRepo, config.jwtSecret, config.jwtExpiresIn);
  const eventService = new EventService(eventRepo);
  const authenticate = createAuthenticateMiddleware(authService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authService));
  app.use('/api/events', createEventRoutes(eventService, authenticate));

  app.use(errorHandler);

  return app;
}
