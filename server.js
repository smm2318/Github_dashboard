import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { githubClient, importWorkspace } from './github.js';

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/demo.js', ['demo.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/assets/graph.svg', ['assets/graph.svg', 'image/svg+xml']],
  ['/assets/mark.svg', ['assets/mark.svg', 'image/svg+xml']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json']],
  ['/assets/icon-180.png', ['assets/icon-180.png', 'image/png']],
  ['/assets/icon-192.png', ['assets/icon-192.png', 'image/png']],
  ['/assets/icon-512.png', ['assets/icon-512.png', 'image/png']],
  ['/assets/inter.woff2', ['assets/inter.woff2', 'font/woff2']],
  ['/assets/inter-license.txt', ['assets/inter-license.txt', 'text/plain; charset=utf-8']],
]);

const random = () => randomBytes(32).toString('base64url');
const matches = (a, b) => Boolean(a && b && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b)));
const cookies = (req) => new Map((req.headers.cookie ?? '').split(/;\s*/).filter(entry => entry.includes('=')).map(entry => entry.split(/=(.*)/s, 2)));

export function buildServer({ env = process.env, fetcher = fetch, desktopOAuth } = {}) {
  const publicUrl = env.APP_URL ? new URL(env.APP_URL) : null;
  if (publicUrl && (publicUrl.href !== publicUrl.origin + '/' || (publicUrl.protocol !== 'https:' && !(publicUrl.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(publicUrl.hostname))))) {
    throw new Error('APP_URL must be an HTTPS origin or an HTTP localhost origin, without a path.');
  }
  const configured = () => Boolean(publicUrl && env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
  const redirectUri = publicUrl ? new URL('/auth/github/callback', publicUrl).href : null;
  const sessions = new Map();
  const attempts = new Map();
  let desktopTicket, generation = 0;
  const secure = publicUrl?.protocol === 'https:';
  const name = key => (secure ? '__Host-' : '') + key;
  const cookie = (key, value, maxAge) => `${name(key)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const map of [sessions, attempts]) for (const [id, entry] of map) if (entry.expires <= now) map.delete(id);
  }, 60_000);
  cleanup.unref();

  const server = createServer(async (req, res) => {
    const method = req.method;
    const jar = cookies(req);
    const sid = jar.get(name('mp_session'));
    const session = sessions.get(sid);
    const active = session && session.expires > Date.now() ? session : null;
    const json = (status, data) => res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(data));
    const redirect = (location, headers = {}) => res.writeHead(303, { Location: location, 'Cache-Control': 'no-store', ...headers }).end();
    const sameSite = !req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin';
    const validMutation = sameSite && (!req.headers.origin || req.headers.origin === publicUrl?.origin) && req.headers['content-type'] === 'application/json';
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; manifest-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      if (desktopOAuth && req.headers.host !== publicUrl.host) return json(403, { error: 'Invalid app origin.' });
      const path = new URL('http://localhost' + (req.url.startsWith('/') ? req.url : '/invalid-request'));
      if (path.pathname === '/api/session' && method === 'GET') {
        return json(200, { configured: configured(), connected: Boolean(active) });
      }
      if (path.pathname === '/auth/github' && method === 'GET') {
        if (!configured()) return redirect('/?github=configuration#connections');
        // A browser must initiate OAuth with an app navigation.
        if (req.headers['sec-fetch-site'] === 'cross-site') return redirect('/#connections');
        if (desktopOAuth) {
          if (!desktopTicket || desktopTicket.expires <= Date.now() ||
              !matches(desktopTicket.value, path.searchParams.get('desktop'))) {
            return json(403, { error: 'Start GitHub sign-in from the Mergepoint window.' });
          }
          desktopTicket = undefined;
        }
        const state = random(), verifier = random();
        const id = random();
        attempts.set(id, { state, verifier, generation, expires: Date.now() + 600_000 });
        const authorize = new URL('https://github.com/login/oauth/authorize');
        authorize.search = new URLSearchParams({
          client_id: env.GITHUB_CLIENT_ID, redirect_uri: redirectUri, state,
          code_challenge: createHash('sha256').update(verifier).digest('base64url'),
          code_challenge_method: 'S256', scope: 'repo read:user read:org notifications',
        });
        return redirect(authorize.href, { 'Set-Cookie': cookie('mp_oauth', id, 600) });
      }
      if (path.pathname === '/auth/github/callback' && method === 'GET') {
        const id = jar.get(name('mp_oauth'));
        const attempt = attempts.get(id);
        attempts.delete(id);
        const clear = cookie('mp_oauth', '', 0);
        const finish = (status, sessionCookie) => {
          if (!desktopOAuth) return redirect(status ? '/?github=' + status + '#connections' : '/', {
            'Set-Cookie': sessionCookie ? [clear, sessionCookie] : clear,
          });
          return redirect('/desktop-sign-in/' + (status ? 'retry' : 'complete'), { 'Set-Cookie': clear });
        };
        if (!configured() || !attempt || attempt.generation !== generation ||
            attempt.expires <= Date.now() || !matches(attempt.state, path.searchParams.get('state'))) {
          return finish('expired');
        }
        const code = path.searchParams.get('code');
        if (!code) return finish('cancelled');
        try {
          const result = await fetcher('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET,
              code, redirect_uri: redirectUri, code_verifier: attempt.verifier,
            }),
            signal: AbortSignal.timeout(15000),
            redirect: 'error',
          });
          const body = await result.json();
          if (!result.ok || !body.access_token || attempt.generation !== generation) throw new Error('GitHub connection failed');
          sessions.delete(sid);
          const id = random();
          const expires = Date.now() + 8 * 60 * 60 * 1000;
          sessions.set(id, { token: body.access_token, expires });
          if (desktopOAuth) {
            try {
              await desktopOAuth(name('mp_session'), id, expires);
            } catch (error) {
              sessions.delete(id);
              throw error;
            }
          }
          return finish('', cookie('mp_session', id, 28800));
        } catch {
          return finish('failed');
        }
      }
      if (desktopOAuth && method === 'GET' &&
          ['/desktop-sign-in/complete', '/desktop-sign-in/retry'].includes(path.pathname)) {
        const message = path.pathname.endsWith('/complete')
          ? 'GitHub connected. You can close this tab and return to Mergepoint.'
          : 'GitHub sign-in did not finish. Check your OAuth settings and try again from Mergepoint.';
        return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
          .end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Mergepoint</title><main><h1>Mergepoint</h1><p>' + message + '</p></main></html>');
      }
      if (path.pathname === '/api/session' && method === 'DELETE') {
        if (!validMutation) return json(403, { error: 'This request must come from Mergepoint.' });
        sessions.delete(sid);
        res.setHeader('Set-Cookie', cookie('mp_session', '', 0));
        return json(200, { connected: false });
      }
      if (path.pathname === '/api/workspace' && method === 'GET') {
        if (!active) return json(401, { error: 'Connect GitHub to import your workspace.' });
        if (!active.pending) {
          active.pending = importWorkspace(githubClient(active.token, fetcher)).finally(() => { active.pending = null; });
        }
        return json(200, await active.pending);
      }
      const thread = path.pathname.match(/^\/api\/notifications\/(\d+)$/);
      if (thread && method === 'PATCH') {
        if (!validMutation) return json(403, { error: 'This request must come from Mergepoint.' });
        if (!active) return json(401, { error: 'Connect GitHub to update notifications.' });
        await githubClient(active.token, fetcher).request('/notifications/threads/' + thread[1], 'PATCH');
        return json(200, { unread: false });
      }
      const asset = assets.get(path.pathname);
      if (method === 'GET' && asset) {
        const body = await readFile(new URL('public/' + asset[0], import.meta.url));
        return res.writeHead(200, { 'Content-Type': asset[1], 'Cache-Control': asset[0].endsWith('.woff2') ? 'public, max-age=86400' : 'no-cache' }).end(body);
      }
      return json(404, { error: 'Page not found.' });
    } catch (error) {
      if (error.status === 401 && active) {
        sessions.delete(sid);
        res.setHeader('Set-Cookie', cookie('mp_session', '', 0));
      }
      const status = error.status === 401 || error.status === 429 ? error.status : 502;
      return json(status, { error: error.status ? error.message : 'We could not reach GitHub. Try refreshing in a moment.' });
    }
  });
  if (desktopOAuth) {
    server.beginDesktopSignIn = () => {
      attempts.clear();
      generation++;
      desktopTicket = { value: random(), expires: Date.now() + 60_000 };
      const url = new URL('/auth/github', publicUrl);
      url.searchParams.set('desktop', desktopTicket.value);
      return url.href;
    };
    server.resetDesktopSignIn = () => {
      generation++;
      desktopTicket = undefined;
      attempts.clear();
      sessions.clear();
    };
  }
  server.on('close', () => clearInterval(cleanup));
  return server;
}

if (import.meta.url === (process.argv[1] ? pathToFileURL(process.argv[1]).href : '')) {
  const port = Number(process.env.PORT || 3000);
  buildServer().listen(port, '0.0.0.0', () => console.log(`Mergepoint is listening on port ${port}`));
}
