const API = 'https://api.github.com';
const WEB = 'https://github.com';

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function githubClient(token, fetcher = fetch) {
  const request = async (path, method = 'GET') => {
    const url = new URL(path, API);
    if (url.origin !== API) throw new Error('Invalid GitHub API URL');
    const response = await fetcher(url, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
    });
    if (!response.ok) {
      if (response.status === 401) throw new GitHubError(401, 'Your GitHub session has expired. Reconnect to import your work.');
      if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after')) {
        throw new GitHubError(429, 'GitHub limited this import. Wait a few minutes and refresh.');
      }
      throw new GitHubError(response.status, 'GitHub could not return this data. Check your account permissions or try again.');
    }
    return response;
  };

  async function pages(path) {
    const items = [];
    let next = path;
    let limited = false;
    do {
      const response = await request(next);
      const page = await response.json();
      items.push(...(Array.isArray(page) ? page : page.items));
      next = response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
      if (!Array.isArray(page)) {
        limited ||= Boolean(page.incomplete_results || page.total_count > 1000);
        if (items.length >= 1000) break;
      }
    } while (next);
    return { items, limited };
  }
  return { request, pages };
}

const timestampOrder = (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
const repoPath = (value) => value ? new URL(value, API).pathname.split('/').slice(-2).join('/') : '';
const workItem = (row, kind, review = false) => ({
  id: row.id,
  kind,
  number: row.number,
  title: row.title,
  repo: repoPath(row.repository_url),
  url: row.html_url,
  updatedAt: row.updated_at,
  state: row.pull_request?.merged_at ? 'merged' : row.draft && row.state === 'open' ? 'draft' : row.state,
  review,
});

function notificationUrl(row) {
  const match = row.subject.url?.match(/\/(pulls|issues)\/(\d+)$/);
  if (match) return `${WEB}/${row.repository.full_name}/${match[1] === 'pulls' ? 'pull' : 'issues'}/${match[2]}`;
  return `${WEB}/notifications`;
}

export async function importWorkspace(client) {
  const account = await (await client.request('/user')).json();
  if (!/^[a-z\d][a-z\d-]*$/i.test(account.login)) throw new Error('Unexpected GitHub account name');
  const search = (query) => client.pages('/search/issues?' + new URLSearchParams({
    q: query, sort: 'updated', order: 'desc', per_page: '100',
  }));
  const collect = async (query, normalize) => {
    const { items, limited } = await query;
    return { items: normalize(items), limited };
  };
  const groups = {
    repositories: collect(client.pages('/user/repos?visibility=all&affiliation=owner,collaborator,organization_member&sort=pushed&per_page=100'), (rows) =>
      rows.map(row => ({
        id: row.id, name: row.name, fullName: row.full_name, description: row.description,
        url: row.html_url, language: row.language, stars: row.stargazers_count,
        private: row.private, updatedAt: row.pushed_at, fork: row.fork,
      }))),
    issues: collect(search(`is:issue involves:${account.login}`), (rows) => rows.map(row => workItem(row, 'issue')).sort(timestampOrder)),
    pulls: (async () => {
      const results = await Promise.allSettled([
        search(`is:pr involves:${account.login}`), search(`is:pr is:open review-requested:${account.login}`),
      ]);
      const [involved, review] = results;
      if (results.every(result => result.status === 'rejected')) throw involved.reason;
      if (results.some(result => result.status === 'rejected' && result.reason?.status === 401)) {
        throw results.find(result => result.status === 'rejected' && result.reason?.status === 401).reason;
      }
      const items = new Map((involved.value?.items ?? []).map(row => [row.id, workItem(row, 'pr')]));
      for (const row of review.value?.items ?? []) items.set(row.id, workItem(row, 'pr', true));
      return {
        items: [...items.values()].sort(timestampOrder),
        limited: results.some(result => result.value?.limited),
        partial: results.some(result => result.status === 'rejected'),
      };
    })(),
    notifications: collect(client.pages('/notifications?all=true&per_page=100'), (rows) =>
      rows.map(row => ({
        id: String(row.id), title: row.subject.title, kind: row.subject.type, repo: row.repository.full_name,
        updatedAt: row.updated_at, unread: row.unread, reason: row.reason, url: notificationUrl(row),
      })).sort(timestampOrder)),
    organizations: collect(client.pages('/user/orgs?per_page=100'), (rows) =>
      rows.map(row => ({ id: row.id, name: row.login, description: row.description, url: `${WEB}/${row.login}` }))),
  };
  const keys = Object.keys(groups);
  const results = await Promise.allSettled(Object.values(groups));
  const expired = results.find(result => result.status === 'rejected' && result.reason?.status === 401);
  if (expired) throw expired.reason;
  const data = { user: { login: account.login, name: account.name || account.login, url: account.html_url }, syncedAt: new Date().toISOString(), warnings: {} };
  for (const [index, key] of keys.entries()) {
    const result = results[index];
    data[key] = result.value?.items ?? [];
    if (result.status === 'rejected') data.warnings[key] = result.reason instanceof GitHubError ? result.reason.message : 'This import failed. Refresh to try again.';
    else if (result.value.partial) data.warnings[key] = 'This import returned only some pull requests. Refresh to try again.';
    else if (result.value.limited) data.warnings[key] = 'GitHub Search returned partial results for this view.';
  }
  return data;
}
