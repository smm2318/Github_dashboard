import assert from 'node:assert/strict';
import { app, BrowserWindow, dialog, ipcMain, safeStorage, session, shell } from 'electron';
import { once } from 'node:events';
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { buildServer } from '../server.js';

const smoke = process.argv.includes('--smoke-test');
const port = smoke ? 41234 : 3000;
const origin = `http://localhost:${port}`;
const env = { APP_URL: origin };
const partition = 'mergepoint';
const preload = fileURLToPath(new URL('preload.cjs', import.meta.url));
const icon = fileURLToPath(new URL('../public/assets/icon-512.png', import.meta.url));
const isCredential = text => typeof text === 'string' && /^[A-Za-z0-9_.-]{1,256}$/.test(text);
let window, server, smokeDirectory;

function canStoreCredentials() {
  return !smoke && safeStorage.isEncryptionAvailable() &&
    (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text');
}

function showBrowser(url) {
  shell.openExternal(url).catch(() => dialog.showErrorBox('Could not open your browser', 'Check that you have a default browser set, then try again.'));
}

function createWindow() {
  window = new BrowserWindow({
    title: 'Mergepoint', width: 1330, height: 850, minWidth: 740, minHeight: 550,
    show: false, backgroundColor: '#101311', icon,
    webPreferences: {
      preload, partition, contextIsolation: true, sandbox: true, nodeIntegration: false,
      devTools: !app.isPackaged,
    },
  });
  const contents = window.webContents;
  const openGitHub = url => {
    const target = new URL(url);
    if (['https://github.com', 'https://docs.github.com'].includes(target.origin) && !target.username && !target.password) showBrowser(target.href);
  };
  contents.setWindowOpenHandler(({ url }) => {
    openGitHub(url);
    return { action: 'deny' };
  });
  contents.on('will-attach-webview', event => event.preventDefault());
  contents.on('will-redirect', event => {
    if (new URL(event.url).origin !== origin) event.preventDefault();
  });
  contents.on('will-navigate', event => {
    const url = new URL(event.url);
    if (url.origin === origin && url.pathname === '/auth/github') {
      event.preventDefault();
      showBrowser(server.beginDesktopSignIn());
    } else if (url.origin !== origin) {
      event.preventDefault();
      openGitHub(event.url);
    }
  });
  window.once('ready-to-show', () => { if (!smoke) window?.show(); });
  window.on('closed', () => { window = undefined; });
  return window.loadURL(origin);
}

async function readCredentials(filename) {
  if (!canStoreCredentials()) return;
  try {
    const { id, secret } = JSON.parse(safeStorage.decryptString(await readFile(filename)));
    if (isCredential(id) && isCredential(secret)) Object.assign(env, { GITHUB_CLIENT_ID: id, GITHUB_CLIENT_SECRET: secret });
  } catch {
    // If no credentials file can be read, the app starts in demo mode.
  }
}

async function run() {
  if (smoke) {
    smokeDirectory = await mkdtemp(join(tmpdir(), 'mergepoint-test-'));
    app.setPath('userData', smokeDirectory);
  }
  if (!app.requestSingleInstanceLock()) { app.quit(); return; }
  await app.whenReady();
  const credentialFile = join(app.getPath('userData'), 'github-oauth.enc');
  await readCredentials(credentialFile);
  const browserSession = session.fromPartition(partition);
  const mayWriteClipboard = (contents, permission, requestingOrigin) =>
    contents === window?.webContents && permission === 'clipboard-sanitized-write' && new URL(requestingOrigin).origin === origin;
  browserSession.setPermissionRequestHandler((contents, permission, callback, details) => {
    callback(mayWriteClipboard(contents, permission, details.requestingUrl));
  });
  browserSession.setPermissionCheckHandler(mayWriteClipboard);
  let saving = false;
  ipcMain.handle('github:save-credentials', async (event, id, secret) => {
    if (event.sender !== window?.webContents || event.senderFrame !== event.sender.mainFrame ||
        new URL(event.senderFrame.url).origin !== origin || !isCredential(id) || !isCredential(secret) || saving) {
      throw new Error('Could not save the OAuth settings.');
    }
    saving = true;
    try {
      const persisted = canStoreCredentials();
      if (persisted) {
        const temp = credentialFile + '.new';
        try {
          await writeFile(temp, safeStorage.encryptString(JSON.stringify({ id, secret })), { mode: 0o600 });
          await rename(temp, credentialFile);
        } finally {
          await rm(temp, { force: true });
        }
      }
      Object.assign(env, { GITHUB_CLIENT_ID: id, GITHUB_CLIENT_SECRET: secret });
      server.resetDesktopSignIn();
      await browserSession.cookies.remove(origin, 'mp_session');
      return { persisted };
    } finally {
      saving = false;
    }
  });
  server = buildServer({
    env,
    desktopOAuth: async (name, value, expires) => {
      await browserSession.cookies.set({ url: origin, name, value, httpOnly: true, sameSite: 'lax', expirationDate: expires / 1000 });
      if (window && !window.isDestroyed()) {
        window.webContents.reload();
        if (window.isMinimized()) window.restore();
        window.focus();
      }
    },
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  app.on('second-instance', () => {
    if (!window) { createWindow().catch(fail); return; }
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.on('activate', () => { if (!window) createWindow().catch(fail); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin' || smoke) app.quit(); });
  app.on('before-quit', () => server.close());
  await createWindow();

  if (smoke) {
    if (app.isPackaged) {
      await assert.rejects(readFile(new URL('../.env', import.meta.url)), { code: 'ENOENT' });
      await assert.rejects(readFile(new URL('../.env.example', import.meta.url)), { code: 'ENOENT' });
    }
    const script = `(async () => {
      if (!document.querySelector('.hero')) return false;
      if (typeof window.require !== 'undefined' || !window.mergepointDesktop) throw new Error('Unexpected renderer privileges.');
      const configured = await window.mergepointDesktop.saveCredentials('fixture-id', 'fixture-secret');
      const state = await fetch('/api/session').then(r => r.json());
      return configured.persisted === false && state.configured && !state.connected && document.title.startsWith('Mergepoint');
    })()`;
    for (let i = 0; i < 40; i++) {
      if (await window.webContents.executeJavaScript(script)) {
        console.log('Mergepoint desktop window, sandbox, and GitHub settings smoke test passed.');
        app.quit();
        return;
      }
      await wait(250);
    }
    throw new Error('Desktop smoke test did not render the dashboard or configure GitHub.');
  }
}

function fail(error) {
  if (smoke) console.error(error);
  else dialog.showErrorBox('Mergepoint could not start', error.code === 'EADDRINUSE'
    ? 'Another app is using port 3000. Close it, then open Mergepoint again.'
    : 'Close Mergepoint and try opening it again.');
  server?.close();
  app.exit(1);
}

run().catch(fail);
