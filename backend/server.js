import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { access } from 'node:fs/promises';
import { initializeDatabase } from './models.js';
import { createApp } from './app.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
let server;
try {
  await access(fileURLToPath(new URL('../dist/index.html', import.meta.url)));
  await initializeDatabase(process.env.MONGODB_URI);
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid port number.');
  server = createApp().listen(port, '127.0.0.1', () => console.log(`Student Management: http://localhost:${port}`));
  server.on('error', async (error) => {
    console.error(`Server could not start: ${error.message}`);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
} catch (error) {
  console.error(error.code === 'ENOENT'
    ? 'Production build missing. Run npm run build before npm start.'
    : `Startup failed: ${error.message}. Check .env and ensure local MongoDB Community Edition is running.`);
  await mongoose.disconnect();
  process.exitCode = 1;
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (server) server.close(async () => { await mongoose.disconnect(); process.exit(0); });
    else mongoose.disconnect().finally(() => process.exit(0));
  });
}
