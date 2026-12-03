import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { loadEnvFile } from 'node:process';
import { buildServer } from '../server.js';

function start() {
  const root = new URL('../', import.meta.url);
  try {
    loadEnvFile(new URL('.env', root));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  const url = new URL(process.env.APP_URL || `http://localhost:${port}`);
  const loopback = new Map([['localhost', '127.0.0.1'], ['127.0.0.1', '127.0.0.1'], ['[::1]', '::1']]);
  const address = loopback.get(url.hostname);
  if (!address || url.protocol !== 'http:' || Number(url.port || 80) !== port || url.href !== url.origin + '/') {
    throw new Error(`APP_URL must be an HTTP loopback origin on port ${port}. For example, use http://localhost:${port}.`);
  }

  const server = buildServer({ env: { ...process.env, APP_URL: url.origin } });
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Stop the other app or update PORT and APP_URL in .env.`
      : `Mergepoint could not start: ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(port, address, () => {
    console.log(`Mergepoint is running at ${url.origin}. Press Ctrl+C to stop it.`);
    if (process.argv.includes('--no-browser')) return;
    const options = { windowsHide: true };
    const report = error => {
      if (error) console.error(`Open ${url.origin} in your browser to use Mergepoint.`);
    };
    if (process.platform === 'win32') {
      const system = process.env.SystemRoot || 'C:\\Windows';
      execFile(join(system, 'System32', 'rundll32.exe'), ['url.dll,FileProtocolHandler', url.href], options, report);
    } else {
      execFile(process.platform === 'darwin' ? 'open' : 'xdg-open', [url.href], options, report);
    }
  });
}

try {
  start();
} catch (error) {
  console.error(`Mergepoint could not start: ${error.message}`);
  process.exitCode = 1;
}
