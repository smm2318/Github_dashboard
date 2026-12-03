import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const windows = process.platform === 'win32';
const mac = process.platform === 'darwin';
const extract = windows ? join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'unzip';
const probe = createServer().listen(0, '127.0.0.1');
await once(probe, 'listening');
const { port } = probe.address();
await new Promise(resolve => probe.close(resolve));

const url = `http://127.0.0.1:${port}`;
const folder = mkdtempSync(join(tmpdir(), 'mergepoint-smoke-'));
const app = join(folder, 'Mergepoint');
const launcher = windows ? 'Start-Mergepoint.cmd' : mac ? 'Start-Mergepoint.command' : 'start-mergepoint.sh';
let child, closed, output = '', startupError;
try {
  execFileSync(extract, windows
    ? ['-xf', resolve(process.argv[2]), '-C', folder]
    : ['-q', resolve(process.argv[2]), '-d', folder]);
  assert.ok(!existsSync(join(app, '.env')), 'The archive must not contain a local .env');
  if (mac) {
    for (const arch of ['arm64', 'x64']) assert.ok(existsSync(join(app, 'runtime', `node-${arch}`)));
  }
  writeFileSync(join(app, '.env'), [
    `PORT=${port}`, `APP_URL=${url}`, 'GITHUB_CLIENT_ID=desktop-test-id',
    'GITHUB_CLIENT_SECRET=desktop-test-secret', '',
  ].join('\n'), { mode: 0o600 });

  const env = { ...process.env };
  for (const key of ['PORT', 'APP_URL', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET']) delete env[key];
  const command = windows ? (env.ComSpec || 'cmd.exe') : join(app, launcher);
  const args = windows ? ['/d', '/c', launcher, '--no-browser'] : ['--no-browser'];
  child = spawn(command, args, { cwd: app, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  child.on('error', error => { startupError = error; });
  closed = once(child, 'close').catch(() => {});
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { output += chunk; });
  const deadline = Date.now() + 20_000;
  while (!output.includes(`Mergepoint is running at ${url}`)) {
    if (startupError || child.exitCode !== null || Date.now() > deadline) {
      throw new Error(`Launcher did not start Mergepoint: ${startupError ?? output}`);
    }
    await sleep(100);
  }

  const request = path => fetch(url + path, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
  assert.match(await (await request('/')).text(), /<title>Mergepoint/);
  assert.equal((await request('/manifest.webmanifest')).status, 200);
  assert.deepEqual(await (await request('/api/session')).json(), { configured: true, connected: false });
  const oauth = await request('/auth/github');
  assert.equal(oauth.status, 303);
  const authorization = new URL(oauth.headers.get('location'));
  assert.equal(authorization.origin, 'https://github.com');
  assert.equal(authorization.searchParams.get('redirect_uri'), url + '/auth/github/callback');
  assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256');
  assert.match(authorization.searchParams.get('code_challenge'), /^[A-Za-z0-9_-]{43}$/);
  console.log(`The ${process.platform} archive starts via its launcher, serves the app and reads local OAuth settings.`);
} finally {
  if (child?.pid && child.exitCode === null) {
    if (windows) {
      try {
        execFileSync('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore', timeout: 5000 });
      } catch {
        child.kill();
      }
    } else {
      child.kill();
    }
  }
  await closed;
  rmSync(folder, { recursive: true, force: true });
}
