import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { get as httpGet } from 'node:http';
import { test } from 'node:test';
import { githubClient } from '../github.js';
import { buildServer } from '../server.js';

const listen = async (t, server) => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
};
const startup = (t, config) => listen(t, buildServer(config));
const cookie = response => response.headers.getSetCookie().at(-1).split(';')[0];
const get = (base, path, headers) => fetch(base + path, { redirect: 'manual', headers });
const config = {
  APP_URL: 'https://workspace.example',
  GITHUB_CLIENT_ID: 'client-from-fixture',
  GITHUB_CLIENT_SECRET: 'secret-from-fixture',
};
const repo = (id, name) => ({
  id, name, full_name: 'octo/' + name, html_url: 'https://github.com/octo/' + name,
  description: 'Example repository', private: true, language: 'TypeScript', stargazers_count: 3,
  pushed_at: '2026-01-01T12:00:00Z',
});
const pull = {
  id: 7, number: 2, title: 'Example pull request', state: 'open',
  html_url: 'https://github.com/octo/first/pull/2', repository_url: 'https://api.github.com/repos/octo/first',
  updated_at: '2026-01-01T12:00:00Z', pull_request: { merged_at: null },
};

test('demo loads without credentials and private endpoints reject anonymous users', async t => {
  const base = await startup(t, { env: {}, fetcher: async () => assert.fail('Demo must not call GitHub') });
  const response = await get(base, '/');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Mergepoint/);
  assert.deepEqual(await (await get(base, '/api/session')).json(), { configured: false, connected: false });
  assert.equal((await get(base, '/api/workspace')).status, 401);
  assert.equal((await get(base, '/auth/github')).headers.get('location'), '/?github=configuration#connections');
});

test('OAuth sends a PKCE verifier, imports paginated work, marks a notification, and ends the session', async t => {
  let challenge;
  const mutations = [];
  const fetcher = async (target, request) => {
    const url = new URL(target);
    if (url.hostname === 'github.com') {
      assert.equal(url.pathname, '/login/oauth/access_token');
      assert.equal(request.method, 'POST');
      assert.equal(request.body.get('redirect_uri'), 'https://workspace.example/auth/github/callback');
      assert.equal(request.body.get('code'), 'fixture-code');
      assert.equal(createHash('sha256').update(request.body.get('code_verifier')).digest('base64url'), challenge);
      return Response.json({ access_token: 'token-from-fixture' });
    }
    assert.equal(url.origin, 'https://api.github.com');
    assert.equal(request.headers.Authorization, 'Bearer token-from-fixture');
    switch (url.pathname) {
      case '/user':
        return Response.json({ login: 'octo', name: 'Octo User', html_url: 'https://github.com/octo' });
      case '/user/repos':
        if (url.searchParams.get('page') === '2') return Response.json([repo(2, 'second')]);
        return Response.json([repo(1, 'first')], { headers: { Link: '<https://api.github.com/user/repos?page=2>; rel="next"' } });
      case '/search/issues': {
        const query = url.searchParams.get('q');
        if (query === 'is:pr involves:octo' || query === 'is:pr is:open review-requested:octo') return Response.json({ total_count: 1, items: [pull] });
        assert.equal(query, 'is:issue involves:octo');
        return Response.json({ total_count: 1, items: [{ ...pull, id: 8, html_url: 'https://github.com/octo/first/issues/2', pull_request: undefined }] });
      }
      case '/notifications':
        return Response.json([{ id: '25', subject: { title: pull.title, type: 'PullRequest', url: 'https://api.github.com/repos/octo/first/pulls/2' }, repository: repo(1, 'first'), unread: true, reason: 'review_requested', updated_at: pull.updated_at }]);
      case '/notifications/threads/25':
        mutations.push(request.method);
        return new Response(null, { status: 205 });
      case '/user/orgs':
        return Response.json({ message: 'Forbidden' }, { status: 403 });
      default:
        assert.fail('Unexpected GitHub route: ' + url);
    }
  };
  const base = await startup(t, { env: config, fetcher });

  const start = await get(base, '/auth/github');
  assert.match(start.headers.get('set-cookie'), /__Host-mp_oauth=.*HttpOnly; SameSite=Lax;.*Secure/);
  const authorize = new URL(start.headers.get('location'));
  assert.equal(authorize.origin, 'https://github.com');
  assert.equal(authorize.searchParams.get('code_challenge_method'), 'S256');
  challenge = authorize.searchParams.get('code_challenge');
  const callback = '/auth/github/callback?code=fixture-code&state=' + authorize.searchParams.get('state');
  const finish = await get(base, callback, { Cookie: cookie(start) });
  assert.equal(finish.headers.get('location'), '/');
  const auth = { Cookie: cookie(finish) };
  assert.match(auth.Cookie, /^__Host-mp_session=/);
  assert.equal((await get(base, callback, { Cookie: cookie(start) })).headers.get('location'), '/?github=expired#connections');

  const imported = await get(base, '/api/workspace', auth);
  assert.equal(imported.headers.get('cache-control'), 'no-store');
  assert.equal(imported.status, 200);
  const workspace = await imported.json();
  assert.equal(workspace.user.login, 'octo');
  assert.deepEqual(workspace.repositories.map(row => row.name), ['first', 'second']);
  assert.equal(workspace.repositories[0].private, true);
  assert.equal(workspace.pulls.length, 1);
  assert.equal(workspace.pulls[0].review, true);
  assert.equal(workspace.issues.length, 1);
  assert.equal(workspace.notifications[0].url, 'https://github.com/octo/first/pull/2');
  assert.deepEqual(workspace.organizations, []);
  assert.match(workspace.warnings.organizations, /permissions/);
  assert.doesNotMatch(JSON.stringify(workspace), /token-from-fixture/);

  const headers = { ...auth, 'Content-Type': 'application/json' };
  const remote = await fetch(base + '/api/notifications/25', { method: 'PATCH', headers: { ...headers, Origin: 'https://elsewhere.example' } });
  assert.equal(remote.status, 403);
  assert.deepEqual(mutations, []);
  const mark = await fetch(base + '/api/notifications/25', { method: 'PATCH', headers: { ...headers, Origin: config.APP_URL } });
  assert.deepEqual(await mark.json(), { unread: false });
  assert.deepEqual(mutations, ['PATCH']);

  const disconnect = await fetch(base + '/api/session', { method: 'DELETE', headers });
  assert.equal(disconnect.status, 200);
  assert.equal((await get(base, '/api/workspace', auth)).status, 401);
});

test('OAuth state must match the original browser and cannot be retried', async t => {
  const base = await startup(t, { env: config, fetcher: async () => assert.fail('A mismatched state must never be exchanged') });
  const start = await get(base, '/auth/github');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  for (const value of ['wrong-state', state]) {
    const failed = await get(base, '/auth/github/callback?code=fixture-code&state=' + value, { Cookie: cookie(start) });
    assert.equal(failed.headers.get('location'), '/?github=expired#connections');
  }
});

test('desktop OAuth uses a one-time launch ticket and passes the session only to the app', async t => {
  const host = { Host: 'localhost:3000' };
  let handoff, challenge;
  const server = buildServer({
    env: { ...config, APP_URL: 'http://localhost:3000' },
    desktopOAuth: async (name, value, expiry) => {
      assert.equal(name, 'mp_session');
      assert.ok(expiry > Date.now());
      handoff = { Cookie: name + '=' + value };
    },
    fetcher: async (target, { body }) => {
      assert.equal(target, 'https://github.com/login/oauth/access_token');
      assert.equal(body.get('code'), 'desktop-code');
      assert.equal(body.get('redirect_uri'), 'http://localhost:3000/auth/github/callback');
      assert.equal(createHash('sha256').update(body.get('code_verifier')).digest('base64url'), challenge);
      return Response.json({ access_token: 'desktop-token' });
    },
  });
  const base = await listen(t, server);
  const desktopRequest = (path, headers) => new Promise((resolve, reject) => {
    httpGet(base + path, { headers }, async response => {
      try {
        const chunks = [];
        for await (const chunk of response) chunks.push(chunk);
        resolve(new Response(Buffer.concat(chunks), { status: response.statusCode, headers: response.headers }));
      } catch (error) {
        reject(error);
      }
    }).on('error', reject);
  });
  assert.equal((await desktopRequest('/api/session')).status, 403);
  assert.equal((await desktopRequest('/auth/github', host)).status, 403);
  const launch = new URL(server.beginDesktopSignIn());
  const start = await desktopRequest(launch.pathname + launch.search, host);
  assert.equal(start.status, 303);
  assert.equal((await desktopRequest(launch.pathname + launch.search, host)).status, 403);
  const authorize = new URL(start.headers.get('location'));
  challenge = authorize.searchParams.get('code_challenge');
  const callback = '/auth/github/callback?code=desktop-code&state=' + authorize.searchParams.get('state');
  const browser = { ...host, Cookie: cookie(start) };
  const finish = await desktopRequest(callback, browser);
  assert.equal(finish.headers.get('location'), '/desktop-sign-in/complete');
  assert.doesNotMatch(finish.headers.get('set-cookie'), /mp_session/);
  assert.match(await (await desktopRequest('/desktop-sign-in/complete', host)).text(), /GitHub connected/);
  assert.deepEqual(await (await desktopRequest('/api/session', browser)).json(), { configured: true, connected: false });
  assert.deepEqual(await (await desktopRequest('/api/session', { ...host, ...handoff })).json(), { configured: true, connected: true });
  const replay = await desktopRequest(callback, browser);
  assert.equal(replay.headers.get('location'), '/desktop-sign-in/retry');
  server.resetDesktopSignIn();
  assert.deepEqual(await (await desktopRequest('/api/session', { ...host, ...handoff })).json(), { configured: true, connected: false });
});

test('GitHub search exposes truncated results and pagination stays on the API origin', async () => {
  const first = githubClient('fixture', async () => Response.json({ items: [{ id: 1 }], total_count: 1001 }));
  assert.deepEqual(await first.pages('/search/issues'), { items: [{ id: 1 }], limited: true });
  let calls = 0;
  const second = githubClient('fixture', async () => {
    calls++;
    return Response.json([], { headers: { Link: '<https://elsewhere.example/path>; rel="next"' } });
  });
  await assert.rejects(second.pages('/user/repos'), /Invalid GitHub API URL/);
  assert.equal(calls, 1);
});
