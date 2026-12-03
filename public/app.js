import { demo } from './demo.js';

const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  pr: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M6 7.5v9m12 0v-5a5 5 0 0 0-5-5h-1m3-3-3 3 3 3"/>',
  issue: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5m0 4h.01"/>',
  repo: '<path d="M19 18H6a2 2 0 0 0 0 4h13V3H6a2 2 0 0 0-2 2v15m4-13h7m-7 4h5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  inbox: '<path d="M4 4h16l2 10v5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-5L4 4Zm-2 10h6l1.5 3h5l1.5-3h6"/>',
  org: '<path d="M3 21h18M5 21V8h6V3h8v18M8 12h.01M8 16h.01m7-9h.01m0 4h.01m0 4h.01"/>',
  link: '<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  external: '<path d="M8 16 17 7M8 7h9v9"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  sync: '<path d="M21 9a9 9 0 0 0-15-3L3 9m0-5v5h5m-5 6a9 9 0 0 0 15 3l3-3m0 5v-5h-5"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48l-.02-1.88c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.45-1.11-1.45-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.26-4.56-1.11-4.56-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.6 9.6 0 0 1 12 6.82c.85 0 1.71.11 2.51.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.69-4.57 4.94.36.31.68.92.68 1.86l-.01 2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/>',
};
const icon = (id, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id] ?? ''}</svg>`;
const h = text => String(text ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const gitUrl = value => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.origin === 'https://github.com' && !url.username && !url.password ? h(url.href) : null;
  } catch { return null; }
};
const external = (url, text, classes = 'text-link') => `<a class="${classes}" href="${gitUrl(url) ?? 'https://github.com'}" target="_blank" rel="noopener noreferrer">${text}${icon('external', 15)}</a>`;
const views = {
  overview: ['Overview', 'grid', 'Work overview', 'Track what’s moving across your GitHub workspace.'],
  pulls: ['Pull requests', 'pr', 'Pull requests', 'Follow pull requests you’re involved in and see what needs your review.'],
  issues: ['Issues', 'issue', 'Issues', 'Keep track of the issues you’re working on across repositories.'],
  repositories: ['Repositories', 'repo', 'Repositories', 'Browse repositories you can access on GitHub.'],
  inbox: ['Inbox', 'inbox', 'Inbox', 'Catch up on your GitHub notifications.'],
  organizations: ['Organizations', 'org', 'Organizations', 'See the organizations connected to your GitHub account.'],
  connections: ['Connections', 'link', 'Connections', 'Connect GitHub to bring your work into Mergepoint.'],
};
const callbackErrors = {
  expired: 'This connection attempt expired. Start again from this page.',
  cancelled: 'GitHub authorization was cancelled.',
  failed: 'GitHub could not complete the connection. Check your OAuth settings and try again.',
  configuration: 'Set up a GitHub OAuth app before connecting.',
};
const getView = () => Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
const callbackStatus = new URLSearchParams(location.search).get('github');
const initialError = Object.hasOwn(callbackErrors, callbackStatus) ? callbackErrors[callbackStatus] : '';
if (initialError) history.replaceState(null, '', '/' + location.hash);
let view = getView(), activeTab = 'all', loading = false, error = initialError ?? '', mobileOpen = false;
let session = { configured: false, connected: false }, workspace = demo;
let toastTimer;
const main = document.querySelector('#main');
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const searchDialog = document.querySelector('#search-dialog');
const desktop = window.mergepointDesktop;
const mark = '<img class="mark" src="/assets/mark.svg" width="36" height="36" alt="">';
const ghButton = () => `<a class="button primary" href="${session.configured ? '/auth/github' : '#connections'}">${icon('github', 19)} Connect GitHub ${icon('arrow', 16)}</a>`;
const heading = () => `<div class="page-heading"><p class="eyebrow"><span></span> WORKSPACE</p><div class="heading-line"><div><h1>${views[view][2]}</h1><p>${views[view][3]}</p></div>
  ${view !== 'connections' ? `<button class="button refresh" data-action="refresh" ${loading ? 'disabled' : ''}>${icon('sync', 16)} <span>${loading ? 'Syncing…' : 'Refresh'}</span></button>` : ''}</div></div>`;

function time(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(+date)) return '—';
  const hours = Math.max(0, Math.floor((Date.now() - +date) / 3600000));
  if (!hours) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  if (hours < 168) return `${Math.floor(hours / 24)}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}
const format = value => new Intl.NumberFormat().format(value ?? 0);
const unreadCount = () => workspace.notifications.filter(row => row.unread).length;
const nav = id => `<a class="nav-item${view === id ? ' selected' : ''}" href="#${id}" ${view === id ? 'aria-current="page"' : ''}>${icon(views[id][1], 18)}<span>${views[id][0]}</span>${id === 'inbox' && unreadCount() ? `<small>${format(unreadCount())}</small>` : ''}</a>`;

function renderChrome() {
  sidebar.classList.toggle('mobile-open', mobileOpen);
  sidebar.innerHTML = `<a class="brand" href="#overview">${mark}<span>Mergepoint<small>GITHUB WORKSPACE</small></span></a>
    <div class="sidebar-nav"><p class="section-label">WORKSPACE</p>
    <nav aria-label="Work">${['overview', 'pulls', 'issues', 'repositories', 'inbox'].map(nav).join('')}</nav>
    <p class="section-label secondary-label">MANAGE</p><nav aria-label="Manage">${['organizations', 'connections'].map(nav).join('')}</nav></div>
    <div class="sidebar-bottom"><a href="#connections" class="profile"><span class="avatar">${h(workspace.user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase())}</span>
    <span class="profile-text"><strong>${h(workspace.user.name)}</strong><small>${session.connected ? '@' + h(workspace.user.login) : 'Demo workspace'}</small></span>${icon('dots', 17)}</a></div>`;
  topbar.innerHTML = `<div class="breadcrumb"><button class="icon-button mobile-toggle" aria-label="Toggle navigation" aria-expanded="${mobileOpen}" data-action="menu">${icon('menu', 19)}</button>
    <span class="crumb-start">${icon('org', 17)} Workspace ${icon('chevron', 13)}</span> <strong>${views[view][0]}</strong></div>
    <div class="header-actions"><button class="global-search" data-action="search" aria-label="Search workspace">${icon('search', 18)} <span>Search anything...</span> <kbd>/</kbd></button><a class="connection-pill" href="#connections"><i class="${session.connected ? 'live' : ''}"></i><span>${session.connected ? 'GitHub connected' : 'Demo mode'}</span></a></div>`;
}

function hero() {
  return `<section class="hero" aria-label="GitHub workspace">
    <div class="hero-art"><img src="/assets/graph.svg" alt=""><span>WORKSPACE GRAPH <b>//</b> 01</span></div>
    <div class="hero-content"><p class="hero-label">${icon('github', 17)} GITHUB WORKSPACE</p>
    <h2>${session.connected ? 'Everything in sync.' : 'Your GitHub, in one place.'}</h2>
    <p class="hero-copy">${session.connected ? `Welcome, ${h(workspace.user.name)}. Here’s what’s happening across your GitHub workspace.` : 'Import repositories, pull requests, issues, and notifications to see what’s moving across all your projects.'}</p>
    ${session.connected ? `<a class="button live-button" href="#inbox">${icon('inbox', 17)} Open inbox ${icon('arrow', 16)}</a>` : ghButton()}</div>
  </section>`;
}

const warning = (...keys) => keys.map(key => workspace.warnings?.[key]).filter(Boolean).map(message => `<p class="notice">${icon('issue', 16)}${h(message)}</p>`).join('');
const empty = (title, description, id) => `<div class="empty"><span class="empty-icon">${icon(id, 22)}</span><h3>${title}</h3><p>${description}</p></div>`;
const tabs = choices => `<div class="tabs" role="group" aria-label="Filter results">${choices.map(([id, label]) => `<button class="tab ${activeTab === id ? 'current' : ''}" data-tab="${id}" aria-pressed="${activeTab === id}">${label}</button>`).join('')}</div>`;
const stateLabels = { open: 'Open', closed: 'Closed', draft: 'Draft', merged: 'Merged' };
const status = row => {
  const key = row.review ? 'review' : Object.hasOwn(stateLabels, row.state) ? row.state : 'other';
  return `<span class="status ${key}"><i></i>${row.review ? 'Review requested' : h(stateLabels[key] ?? row.state)}</span>`;
};

function openLink(url, title) {
  const target = gitUrl(url);
  return target ? `<a class="item-name" href="${target}" target="_blank" rel="noopener noreferrer">${h(title)} ${icon('external', 13)}</a>` : `<span class="item-name">${h(title)}</span>`;
}
function activityRows(rows) {
  if (!rows.length) return empty('No work to show', 'Items will appear here when they match this view.', 'pr');
  return `<ul class="item-list">${rows.map(row => `<li class="activity-row">
    <span class="item-icon ${row.kind === 'pr' ? 'purple' : 'green'}">${icon(row.kind, 18)}</span>
    <div class="item-content">${openLink(row.url, row.title)}<span class="item-meta">${h(row.repo)} <i></i> #${h(row.number)}</span></div>
    ${status(row)}<time datetime="${h(row.updatedAt)}">${time(row.updatedAt)}</time>
  </li>`).join('')}</ul>`;
}
const langClasses = { TypeScript: 'typescript', Go: 'go', MDX: 'mdx', HCL: 'hcl', Python: 'python', JavaScript: 'javascript', Rust: 'rust', Ruby: 'ruby' };
const repoLang = row => row.language ? `<span class="language"><i class="${Object.hasOwn(langClasses, row.language) ? langClasses[row.language] : ''}"></i>${h(row.language)}</span>` : '';
function repoRows(rows, compact = false) {
  if (!rows.length) return empty('No repositories to show', 'Repositories you can access will appear here after import.', 'repo');
  return `<ul class="item-list">${rows.map(row => `<li class="repo-row${compact ? ' compact' : ''}">
    <span class="item-icon neutral">${icon('repo', 18)}</span><div class="item-content">
      ${openLink(row.url, compact ? row.name : row.fullName)}${row.private ? `<span class="private" aria-label="Private repository" title="Private repository">${icon('lock', 13)}</span>` : ''}
      <span class="item-meta description">${h(row.description || row.fullName)}</span>
      <div class="repo-meta">${repoLang(row)}<span>${icon('star', 14)} ${format(row.stars)}</span></div>
    </div>${compact ? '' : `<time datetime="${h(row.updatedAt)}">${time(row.updatedAt)}</time>`}</li>`).join('')}</ul>`;
}
function overview() {
  const stats = [
    ['Pull requests', 'pr', 'purple', workspace.pulls.filter(row => ['open', 'draft'].includes(row.state)).length, 'Open pull requests', 'pulls'],
    ['Open issues', 'issue', 'green', workspace.issues.filter(row => row.state === 'open').length, 'Across your repositories', 'issues'],
    ['Repositories', 'repo', 'blue', workspace.repositories.length, 'Accessible repositories', 'repositories'],
    ['Unread inbox', 'bell', 'amber', unreadCount(), 'GitHub notifications', 'inbox'],
  ];
  const recent = [...workspace.pulls, ...workspace.issues].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).filter(row => activeTab === 'all' || row.kind === activeTab).slice(0, 5);
  return hero() + `<section class="stats" aria-label="Workspace at a glance">${stats.map(([label, id, color, count, sub, dest]) => `<a class="stat" href="#${dest}">
      <span class="item-icon ${color}">${icon(id, 18)}</span><span class="stat-arrow">${icon('external', 17)}</span>
      <p>${label}</p><strong>${format(count)}</strong><small>${sub}</small></a>`).join('')}</section>
    <div class="dashboard-grid">
      <section class="panel"><div class="panel-head"><div><h2>Recent work</h2><p>The latest across pull requests and issues.</p></div></div>
      ${tabs([['all', 'All activity'], ['pr', 'Pull requests'], ['issue', 'Issues']])}${warning('pulls', 'issues')}${activityRows(recent)}</section>
      <section class="panel repo-panel"><div class="panel-head"><div><h2>Repositories</h2><p>Recently updated projects.</p></div><a class="text-link" href="#repositories">View all ${icon('arrow', 15)}</a></div>
      ${warning('repositories')}${repoRows(workspace.repositories.slice(0, 3), true)}</section>
    </div>`;
}
const reasons = { review_requested: 'Review requested', mention: 'Mention', subscribed: 'Subscribed', assign: 'Assigned', comment: 'Comment', author: 'Author', team_mention: 'Team mention' };
function notificationRows(rows) {
  if (!rows.length) return empty(activeTab === 'all' ? 'Your inbox is empty' : 'No unread notifications', 'New GitHub notifications will appear here.', 'inbox');
  return `<ul class="item-list">${rows.map(row => `<li class="notice-row">
    <span class="item-icon ${row.kind === 'PullRequest' ? 'purple' : 'green'}">${icon(row.kind === 'PullRequest' ? 'pr' : row.kind === 'Issue' ? 'issue' : 'bell', 18)}</span>
    <div class="item-content">${openLink(row.url, row.title)}<span class="item-meta">${h(row.repo)} <i></i> ${h(reasons[row.reason] ?? row.reason.replaceAll('_', ' '))}</span></div>
    <time datetime="${h(row.updatedAt)}">${time(row.updatedAt)}</time>
    ${row.unread ? `<button class="button subtle" data-read="${h(row.id)}">${icon('check', 15)} Mark read</button>` : '<span class="read-label">Read</span>'}
    </li>`).join('')}</ul>`;
}

function page() {
  if (view === 'overview') return overview();
  if (view === 'connections') return connections();
  if (view === 'pulls' || view === 'issues') {
    const filters = [['all', 'All'], ['open', 'Open'], ['closed', 'Closed']];
    if (view === 'pulls') filters.splice(2, 0, ['review', 'Needs review']);
    const rows = workspace[view].filter(row => activeTab === 'all' || (activeTab === 'review' && row.review) || (activeTab === 'open' && ['open', 'draft'].includes(row.state)) || (activeTab === 'closed' && ['closed', 'merged'].includes(row.state)));
    return `<section class="panel view-panel">${tabs(filters)}${warning(view)}${activityRows(rows)}</section>`;
  }
  if (view === 'repositories') {
    const rows = workspace.repositories.filter(row => activeTab === 'all' || row.private === (activeTab === 'private'));
    return `<section class="panel view-panel">${tabs([['all', 'All repositories'], ['public', 'Public'], ['private', 'Private']])}${warning(view)}${repoRows(rows)}</section>`;
  }
  if (view === 'inbox') {
    return `<section class="panel view-panel">${tabs([['all', 'All notifications'], ['unread', 'Unread']])}${warning('notifications')}${notificationRows(workspace.notifications.filter(row => activeTab === 'all' || row.unread))}</section>`;
  }
  return `<section class="panel view-panel">${warning('organizations')}${workspace.organizations.length ? `<ul class="item-list">${workspace.organizations.map(row => `<li class="repo-row"><span class="item-icon green">${icon('org', 18)}</span><div class="item-content">${openLink(row.url, row.name)}<span class="item-meta description">${h(row.description || 'GitHub organization')}</span></div></li>`).join('')}</ul>` : empty('No organizations to show', 'Your organizations will appear here after import.', 'org')}</section>`;
}

function desktopSettings(callback) {
  return `<details class="desktop-settings" ${session.configured ? '' : 'open'}><summary>${session.configured ? 'Change OAuth credentials' : 'Set up GitHub sign-in'}</summary>
    <ol class="setup-steps"><li>${external(demo.links.oauth, 'Register a GitHub OAuth app')} using <code>${h(location.origin)}</code> as the homepage.</li>
    <li>Set this authorization callback URL:</li></ol>
    <div class="callback"><code>${h(callback)}</code><button class="icon-button" data-copy="${h(callback)}" aria-label="Copy local callback URL">${icon('copy', 17)}</button></div>
    <form id="desktop-settings">
      <label>Client ID <input name="clientId" required maxlength="256" autocomplete="off" spellcheck="false"></label>
      <label>Client secret <input name="clientSecret" type="password" required maxlength="256" autocomplete="off"></label>
      <button class="button subtle" type="submit">Save credentials</button>
    </form>
  </details>`;
}

function connections() {
  const callback = 'http://localhost:3000/auth/github/callback';
  return `<section class="panel connection-panel"><div class="connection-title"><span class="item-icon neutral">${icon('github', 25)}</span><div><h2>GitHub</h2><p>${session.connected ? `Connected as @${h(workspace.user.login)}` : 'Import work from your GitHub account.'}</p></div></div>
  <p>Mergepoint brings in repositories, pull requests and issues you’re involved in, review requests, organizations, and inbox notifications that GitHub makes available to your account.</p>
  ${session.connected ? `<div class="connection-actions">${external(workspace.user.url, 'GitHub profile', 'button subtle')}<button class="button subtle" data-action="disconnect">Disconnect GitHub</button></div>`
    : session.configured ? ghButton()
    : desktop ? ''
      : `<p class="notice">${icon('issue', 16)} GitHub sign-in has not been configured for this instance. You can explore the demo workspace while it’s being set up.</p>
      <h3>Set up GitHub sign-in</h3><ol class="setup-steps"><li>${external(demo.links.oauth, 'Register a GitHub OAuth app')} and set its homepage to your app’s URL.</li>
      <li>Set the callback URL to your app’s origin followed by <code>/auth/github/callback</code>. For local development:</li></ol>
      <div class="callback"><code>${callback}</code><button class="icon-button" data-copy="${callback}" aria-label="Copy local callback URL">${icon('copy', 17)}</button></div>
      <p>Set <code>APP_URL</code>, <code>GITHUB_CLIENT_ID</code>, and <code>GITHUB_CLIENT_SECRET</code> on the server, then restart Mergepoint.</p>
      <a class="text-link" href="https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app" target="_blank" rel="noopener noreferrer">GitHub OAuth setup guide${icon('external', 15)}</a>`}
  ${desktop ? desktopSettings(location.origin + '/auth/github/callback') : ''}
  </section>`;
}

function render() {
  renderChrome();
  main.innerHTML = heading() + (error ? `<p class="notice error" role="alert">${icon('issue', 18)} ${h(error)}</p>` : '') +
    (session.connected && loading && workspace === demo ? empty('Importing your workspace', 'Getting the latest work from GitHub…', 'sync') : page()) +
    `<footer class="main-footer"><span>${icon('github', 15)} ${session.connected ? 'Powered by the GitHub API' : 'You’re viewing sample data'}</span><span>${session.connected && workspace.syncedAt ? 'Synced ' + time(workspace.syncedAt).toLowerCase() : 'Mergepoint / Workspace'}</span></footer>`;
}

function toast(message) {
  const box = document.querySelector('#toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 3200);
}
const blankWorkspace = () => ({ user: { name: 'GitHub account', login: 'github' }, pulls: [], issues: [], repositories: [], notifications: [], organizations: [], warnings: {} });
async function sync() {
  if (loading) return;
  if (!session.connected) return toast('Connect GitHub to refresh your workspace.');
  loading = true;
  error = '';
  render();
  try {
    const response = await fetch('/api/workspace');
    const body = await response.json();
    if (!response.ok) {
      if (response.status === 401) {
        session.connected = false;
        workspace = demo;
        location.hash = 'connections';
      }
      throw new Error(body.error);
    }
    workspace = body;
  } catch (problem) {
    error = problem.message === 'Failed to fetch' ? 'Could not reach Mergepoint. Try refreshing.' : problem.message;
    if (session.connected && workspace === demo) workspace = blankWorkspace();
  } finally {
    loading = false;
    render();
  }
}

async function markRead(id, control) {
  const row = workspace.notifications.find(item => item.id === id);
  if (!row) return;
  control.disabled = true;
  try {
    if (session.connected) {
      const response = await fetch('/api/notifications/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' } });
      if (!response.ok) throw new Error((await response.json()).error);
    }
    // Look up the row again in case a refresh replaced the workspace while the request was running.
    const current = workspace.notifications.find(item => item.id === id);
    if (current) current.unread = false;
    render();
    toast('Notification marked as read.');
  } catch (problem) {
    control.disabled = false;
    toast(problem.message);
  }
}
async function disconnect() {
  try {
    const response = await fetch('/api/session', { method: 'DELETE', headers: { 'Content-Type': 'application/json' } });
    if (!response.ok) throw new Error();
    location.assign('/#connections');
    location.reload();
  } catch {
    toast('Could not disconnect. Try again.');
  }
}

function showSearch() {
  if (searchDialog.open) return;
  searchDialog.innerHTML = `<div class="search-input">${icon('search', 21)}<input id="search-query" type="search" placeholder="Search repositories, pull requests, issues..." aria-label="Search query" autocomplete="off"><button class="icon-button" data-action="close-search" aria-label="Close search"><kbd>Esc</kbd></button></div><div id="search-results"></div>`;
  searchDialog.showModal();
  searchDialog.querySelector('input').focus();
  searchResults('');
}
function searchResults(query) {
  const value = query.trim().toLowerCase();
  const data = [
    ...Object.entries(views).map(([id, [title, symbol]]) => ({ title, symbol, detail: 'Workspace view', href: '#' + id })),
    ...workspace.repositories.map(row => ({ title: row.fullName, symbol: 'repo', detail: 'Repository', url: row.url, href: '#repositories' })),
    ...workspace.pulls.map(row => ({ title: row.title, symbol: 'pr', detail: row.repo + ' #' + row.number, url: row.url, href: '#pulls' })),
    ...workspace.issues.map(row => ({ title: row.title, symbol: 'issue', detail: row.repo + ' #' + row.number, url: row.url, href: '#issues' })),
  ];
  const found = (value ? data.filter(row => (row.title + ' ' + row.detail).toLowerCase().includes(value)) : data.slice(0, Object.keys(views).length)).slice(0, 10);
  searchDialog.querySelector('#search-results').innerHTML = found.length ? `<p class="section-label">${value ? 'RESULTS' : 'JUMP TO'}</p>${found.map(row => {
    const url = gitUrl(row.url);
    return `<a class="result" href="${url ?? row.href}" ${url ? 'target="_blank" rel="noopener noreferrer"' : ''}>${icon(row.symbol, 18)} <span><strong>${h(row.title)}</strong><small>${h(row.detail)}</small></span>${icon(url ? 'external' : 'arrow', 16)}</a>`;
  }).join('')}` : '<p class="no-results">No matching work found.</p>';
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (event.target.closest('a[href^="#"]') && mobileOpen) {
    mobileOpen = false;
    renderChrome();
  }
  if (event.target.closest('.result') || event.target === searchDialog) searchDialog.close();
  if (!button) return;
  if (button.dataset.tab) {
    activeTab = button.dataset.tab;
    render();
    main.querySelector(`[data-tab="${activeTab}"]`)?.focus({ preventScroll: true });
  }
  if (button.dataset.read) markRead(button.dataset.read, button);
  if (button.dataset.copy) navigator.clipboard.writeText(button.dataset.copy).then(() => toast('Callback URL copied.'), () => toast('Select the callback URL to copy it.'));
  switch (button.dataset.action) {
    case 'search': showSearch(); break;
    case 'close-search': searchDialog.close(); break;
    case 'menu': {
      mobileOpen = !mobileOpen;
      renderChrome();
      const focusTarget = mobileOpen ? sidebar.querySelector('.nav-item') : topbar.querySelector('.mobile-toggle');
      focusTarget.focus();
      break;
    }
    case 'refresh': sync(); break;
    case 'disconnect': disconnect(); break;
  }
});
document.addEventListener('submit', async event => {
  const form = event.target;
  if (!desktop || form.id !== 'desktop-settings') return;
  event.preventDefault();
  const submit = form.querySelector('button[type=submit]');
  if (submit.disabled) return;
  submit.disabled = true;
  const fields = new FormData(form);
  try {
    const { persisted } = await desktop.saveCredentials(fields.get('clientId').trim(), fields.get('clientSecret').trim());
    session = { configured: true, connected: false };
    workspace = demo;
    error = '';
    render();
    main.querySelector('a[href="/auth/github"]')?.focus();
    toast(persisted ? 'Credentials saved. You can now connect GitHub.' : 'Credentials are available until you quit. Secure storage is unavailable.');
  } catch {
    toast('Could not save credentials. Check the client ID and secret and try again.');
    submit.disabled = false;
  }
});
document.addEventListener('input', event => {
  if (event.target.id === 'search-query') searchResults(event.target.value);
});
document.addEventListener('keydown', event => {
  if (searchDialog.open && event.key === 'Escape') {
    event.preventDefault();
    searchDialog.close();
  } else if (searchDialog.open && event.target.id === 'search-query' && ['Enter', 'ArrowDown'].includes(event.key)) {
    const first = searchDialog.querySelector('.result');
    if (first) {
      event.preventDefault();
      if (event.key === 'Enter') first.click();
      else first.focus();
    }
  } else if (!event.target.matches('input, textarea, [contenteditable]') && ((event.key === '/' && !event.metaKey && !event.ctrlKey) || (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)))) {
    event.preventDefault();
    showSearch();
  }
});
window.addEventListener('hashchange', () => {
  view = getView();
  activeTab = 'all';
  mobileOpen = false;
  scrollTo(0, 0);
  render();
  main.focus({ preventScroll: true });
});
render();
fetch('/api/session').then(response => {
  if (!response.ok) throw new Error();
  return response.json();
}).then(state => {
  session = state;
  if (state.connected) sync();
  else render();
}).catch(() => {
  error = 'Could not check your GitHub connection. Reload this page to try again.';
  render();
});
