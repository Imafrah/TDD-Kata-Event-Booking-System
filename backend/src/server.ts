import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { AppDatabase } from './db/database.js';
import { seedInitialData } from './db/seed.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const database = new AppDatabase(config.dbPath);

  await seedInitialData(database, config);

  const app = createApp(database, config);
  const server = app.listen(config.port, () => {
    console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
  });

  const shutdown = () => {
    server.close(() => {
      database.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
