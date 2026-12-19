import type http from 'node:http';
import { env, loadEnv } from './config/env.js';
import { closeDb, connectDb } from './config/db.js';
import { createApp } from './app.js';

let server: http.Server | null = null;

async function start(): Promise<void> {
  loadEnv();
  await connectDb();
  const app = createApp();

  server = app.listen(env.PORT, () => {
    console.log(`Rally Court backend listening on http://localhost:${env.PORT}`);
  });
}

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}. Shutting down cleanly...`);
  if (server) {
    await new Promise<void>((resolve) => {
      server!.close(() => resolve());
    });
    server = null;
  }
  await closeDb();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

start().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : 'Unknown startup error';
  console.error('Failed to start Rally Court backend:', msg);
  process.exit(1);
});
