import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const packageJson = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
for (const name of ['build', 'start', 'test', 'test:browser']) assert(packageJson.scripts[name], `${name} script is required`);
for (const name of ['vue', 'vue-router', 'pinia', 'express', 'mongoose', 'dotenv']) assert(packageJson.dependencies[name], `${name} is required`);
const env = await readFile(path.join(root, '.env'), 'utf8');
assert.match(env, /^MONGODB_URI=mongodb:\/\/127\.0\.0\.1:27017\/cis3339_homework1$/m);
assert.doesNotMatch(env, /mongodb\+srv|password|secret|token|@/i);
for (const name of ['README.md', 'package-lock.json', 'backend/server.js', 'src/main.js', '.gitignore']) await access(path.join(root, name));
const gitignore = await readFile(path.join(root, '.gitignore'), 'utf8');
assert.match(gitignore, /^node_modules\/$/m);
assert(!gitignore.split(/\r?\n/).some((line) => ['.env', '.env*', '*.env'].includes(line.trim())), '.env must not be ignored');
const sourceFiles = [];
async function inspect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', 'test-results'].includes(entry.name)) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await inspect(file); else sourceFiles.push(file);
  }
}
await inspect(root);
assert(!sourceFiles.some((file) => path.basename(file) === 'students.json'), 'No legacy JSON database may be submitted');
for (const file of sourceFiles.filter((file) => file.endsWith('.vue'))) {
  const source = await readFile(file, 'utf8');
  assert.match(source, /<script setup>/, `${file} must use Composition API`);
  assert.doesNotMatch(source, /export default\s*\{|document\.getElementById|innerHTML\s*=/);
}
const backend = await Promise.all(sourceFiles.filter((file) => file.includes(`${path.sep}backend${path.sep}`)).map((file) => readFile(file, 'utf8')));
assert(backend.every((source) => !/writeFile|readFile|students\.json/.test(source)), 'Backend must persist to MongoDB');
if (process.argv.includes('--git')) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0');
  assert(tracked.includes('.env'), 'The real .env must be tracked in Git');
  assert(!tracked.some((file) => file.split('/').includes('node_modules')), 'node_modules must not be tracked');
}
console.log(`PASS: ${sourceFiles.length} source/documentation files checked; local .env present; no legacy JSON database or Vue Options API.`);
