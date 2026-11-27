import { MongoMemoryServer } from 'mongodb-memory-server';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

async function freePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => { socket.once('error', reject); socket.listen(0, '127.0.0.1', resolve); });
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

export async function startHarness() {
  // This is a real temporary MongoDB process, never a JSON store or mocked database.
  // Production startup does not import this file or download a database binary.
  const database = await MongoMemoryServer.create({ instance: { storageEngine: 'wiredTiger' } });
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  let child;
  let output = '';
  async function start() {
    output = '';
    child = spawn(process.execPath, ['backend/server.js'], {
      cwd: root,
      env: { ...process.env, MONGODB_URI: database.getUri('cis3339_test'), PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    child.stdout.on('data', (data) => { output += data; });
    child.stderr.on('data', (data) => { output += data; });
    let spawnError;
    child.on('error', (error) => { spawnError = error; });
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (spawnError) throw spawnError;
      if (child.exitCode !== null) throw new Error(`Production server exited: ${output}`);
      try {
        const response = await fetch(`${url}/api/health`);
        if (response.ok) return;
      } catch { /* Server is still starting. */ }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Timed out waiting for server: ${output}`);
  }
  async function stopServer() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
  try { await start(); } catch (error) { await stopServer(); await database.stop(); throw error; }
  return {
    url,
    uri: database.getUri('cis3339_test'),
    getOutput: () => output,
    restart: async () => { await stopServer(); await start(); },
    stop: async () => { await stopServer(); await database.stop(); },
  };
}
