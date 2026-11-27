import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const mode = process.argv[2];
if (!['api', 'browser'].includes(mode)) throw new Error('Select api or browser verification.');
const root = fileURLToPath(new URL('../', import.meta.url));
const args = mode === 'api' ? ['--test', '--test-concurrency=1', 'tests/api.test.js'] : ['tests/browser.mjs'];
const child = spawn(process.execPath, args, { cwd: root, env: process.env, windowsHide: true, stdio: ['inherit', 'pipe', 'pipe'] });
let output = '';
child.stdout.on('data', (data) => { output += data; process.stdout.write(data); });
child.stderr.on('data', (data) => { output += data; process.stderr.write(data); });
child.on('error', (error) => { output += error.stack; });
child.on('close', async (code) => {
  await mkdir(path.join(root, 'test-results'), { recursive: true });
  await writeFile(path.join(root, 'test-results', `${mode}-result.json`), JSON.stringify({
    mode, exitCode: code, passed: code === 0, completedAt: new Date().toISOString(), output,
  }, null, 2));
  process.exitCode = code ?? 1;
});
