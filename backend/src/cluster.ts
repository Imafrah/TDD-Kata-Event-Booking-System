import cluster from 'node:cluster';
import os from 'node:os';
import { loadConfig } from './config/env.js';
import { AppDatabase } from './db/database.js';
import { seedInitialData } from './db/seed.js';
import { startServer } from './server.js';

async function bootstrapCluster(): Promise<void> {
  const workerCount = Math.max(
    1,
    Number(process.env.CLUSTER_WORKERS ?? os.availableParallelism())
  );

  if (cluster.isPrimary) {
    const config = loadConfig();
    const database = new AppDatabase(config.dbPath);
    await seedInitialData(database, config);
    database.close();

    console.log(`Primary ${process.pid} spawning ${workerCount} API workers...`);
    for (let i = 0; i < workerCount; i += 1) {
      cluster.fork();
    }

    cluster.on('exit', (worker, code, signal) => {
      console.warn(
        `Worker ${worker.process.pid} exited (code=${code}, signal=${signal}). Restarting...`
      );
      cluster.fork();
    });
  } else {
    await startServer({ skipSeed: true });
  }
}

bootstrapCluster().catch((error) => {
  console.error('Cluster startup failed:', error);
  process.exit(1);
});
