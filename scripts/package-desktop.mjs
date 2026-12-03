import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';

// Official Node.js LTS artifacts from https://nodejs.org/dist/v24.23.0/SHASUMS256.txt.
const version = 'v24.23.0';
const packages = {
  windows: {
    launcher: 'Start-Mergepoint.cmd',
    runtimes: [['win-x64', 'zip', 'node.exe', 'node.exe', '7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772']],
  },
  macos: {
    launcher: 'Start-Mergepoint.command',
    runtimes: [
      ['darwin-arm64', 'tar.gz', 'bin/node', 'node-arm64', 'fceeebf57c1f4f18aa6aa92114e60e3a55fa8a31210fffac52a2886b24a957c6'],
      ['darwin-x64', 'tar.gz', 'bin/node', 'node-x64', 'fea7684ed898b204119a840a8283e7062eb61c5a185c1965996d2ebfc36ef666'],
    ],
  },
  linux: {
    launcher: 'start-mergepoint.sh',
    runtimes: [['linux-x64', 'tar.gz', 'bin/node', 'node', '87245483164e626bcc267117435d5642609c53df37a26cc51d9545cc9956b49a']],
  },
};

const [target, outputDir] = process.argv.slice(2);
if (!Object.hasOwn(packages, target) || !outputDir) {
  console.error('Usage: node scripts/package-desktop.mjs <windows|macos|linux> <output-dir>');
  process.exit(1);
}
const { launcher, runtimes } = packages[target];
const destination = resolve(outputDir);
const work = mkdtempSync(join(tmpdir(), 'mergepoint-package-'));
const app = join(work, 'Mergepoint');
const runtimeDir = join(app, 'runtime');
const tar = process.platform === 'win32'
  ? join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe')
  : 'tar';
const sh = (command, args, options) => execFileSync(command, args, { stdio: 'inherit', ...options });

try {
  mkdirSync(runtimeDir, { recursive: true });
  const snapshot = join(work, 'app.tar');
  const script = target === 'windows' ? 'desktop/start.cmd' : 'desktop/start.sh';
  sh('git', ['archive', '--format=tar', '-o', snapshot, 'HEAD', '--',
    'server.js', 'github.js', 'package.json', 'public', 'README.md', '.gitignore', '.env.example', 'desktop/start.js', script]);
  sh(tar, ['-xf', snapshot, '-C', app]);
  const template = 'APP_URL=http://localhost:3000\nGITHUB_CLIENT_ID=\nGITHUB_CLIENT_SECRET=\nPORT=3000\n';
  const savedTemplate = readFileSync(join(app, '.env.example'), 'utf8').replaceAll('\r\n', '\n');
  if (savedTemplate !== template) {
    throw new Error('.env.example must match the safe defaults with blank OAuth credentials.');
  }
  renameSync(join(app, script), join(app, launcher));
  if (target !== 'windows') chmodSync(join(app, launcher), 0o755);

  for (const [platform, extension, binary, filename, checksum] of runtimes) {
    const distribution = `node-${version}-${platform}`;
    const archive = join(work, `${distribution}.${extension}`);
    const response = await fetch(`https://nodejs.org/dist/${version}/${distribution}.${extension}`, {
      redirect: 'error', signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error(`Could not download ${distribution}: HTTP ${response.status}`);
    await pipeline(response.body, createWriteStream(archive));
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive)) hash.update(chunk);
    if (hash.digest('hex') !== checksum) throw new Error(`Checksum mismatch for ${distribution}`);
    sh(tar, ['-xf', archive, '-C', work, `${distribution}/${binary}`, `${distribution}/LICENSE`]);
    copyFileSync(join(work, distribution, binary), join(runtimeDir, filename));
    copyFileSync(join(work, distribution, 'LICENSE'), join(runtimeDir, 'LICENSE'));
    if (target !== 'windows') chmodSync(join(runtimeDir, filename), 0o755);
  }

  mkdirSync(destination, { recursive: true });
  const archive = join(destination, `mergepoint-${target}.zip`);
  rmSync(archive, { force: true });
  if (process.platform === 'win32') {
    sh(tar, ['-a', '-cf', archive, '-C', work, 'Mergepoint']);
  } else {
    sh('zip', ['-q', '-r', archive, 'Mergepoint'], { cwd: work });
  }
  console.log(`Built ${archive}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
