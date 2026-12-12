import express, { Express, Request, Response } from 'express';
import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { AppDatabase } from './db/database.js';
import { seedInitialData } from './db/seed.js';

let cachedAppPromise: Promise<Express> | null = null;

async function getServerlessApp(): Promise<Express> {
  if (!cachedAppPromise) {
    cachedAppPromise = (async () => {
      const config = loadConfig();
      const database = new AppDatabase(config.dbPath);
      await seedInitialData(database, config);
      return createApp(database, config);
    })();
  }
  return cachedAppPromise;
}

const vercelApp = express();
vercelApp.use(async (req: Request, res: Response, next) => {
  try {
    const app = await getServerlessApp();
    app(req, res, next);
  } catch (error) {
    next(error);
  }
});

export default vercelApp;
