import express, { Express, Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { AppConfig, loadConfig } from './config/env.js';
import { AppDatabase } from './db/database.js';
import { createAuthenticateMiddleware } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { SqliteUserRepository } from './repositories/sqliteUserRepository.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { AuthService } from './services/authService.js';

export function createApp(database: AppDatabase, customConfig?: Partial<AppConfig>): Express {
  const config: AppConfig = { ...loadConfig(), ...customConfig };
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json());

  const userRepo = new SqliteUserRepository(database);
  const authService = new AuthService(userRepo, config.jwtSecret, config.jwtExpiresIn);
  const authenticate = createAuthenticateMiddleware(authService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authService));

  // Protected events route placeholder until Events module is implemented
  const eventsRouter = Router();
  eventsRouter.use(authenticate);
  eventsRouter.get('/', (_req, res) => {
    res.status(200).json([]);
  });
  app.use('/api/events', eventsRouter);

  app.use(errorHandler);

  return app;
}
