import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { AppDatabase } from './db/database.js';
import { seedInitialData } from './db/seed.js';

export async function startServer(options: { skipSeed?: boolean } = {}): Promise<void> {
  const config = loadConfig();
  const database = new AppDatabase(config.dbPath);

  if (!options.skipSeed) {
    await seedInitialData(database, config);
  }

  const app = createApp(database, config);
  const server = app.listen(config.port, () => {
    console.log(
      `Event Ticket Booking API listening on http://localhost:${config.port} (pid ${process.pid})`
    );
  });

  // Tune HTTP Keep-Alive for high-concurrency connection reuse
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.maxRequestsPerSocket = 0;

  const shutdown = () => {
    server.close(() => {
      database.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (typeof require !== 'undefined' && require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}
