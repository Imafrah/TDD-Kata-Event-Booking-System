import express, { Express, NextFunction, Request, Response } from 'express';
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
    })().catch((err) => {
      cachedAppPromise = null;
      throw err;
    });
  }
  return cachedAppPromise;
}

const vercelApp = express();
vercelApp.use(async (req: Request, res: Response, next: NextFunction) => {
  try {
    const app = await getServerlessApp();
    app(req, res, next);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Server initialization failed';
    console.error('Vercel handler initialization error:', error);
    res.status(500).json({
      error: message,
      nodeVersion: process.version
    });
  }
});

export default vercelApp;
