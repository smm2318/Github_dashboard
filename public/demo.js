const hour = 60 * 60 * 1000;
const past = hours => new Date(Date.now() - hours * hour).toISOString();
const repo = (id, name, description, language, stars, hours, isPrivate = false) => ({
  id, name, fullName: 'studio-north/' + name, description, language, stars, updatedAt: past(hours), private: isPrivate,
});
const work = (id, kind, title, name, number, hours, state = 'open', review = false) => ({
  id, kind, title, repo: 'studio-north/' + name, number, updatedAt: past(hours), state, review,
});
const notice = (id, title, name, kind, reason, hours, unread = true) => ({
  id, title, repo: 'studio-north/' + name, kind, reason, updatedAt: past(hours), unread,
});

export const demo = {
  user: { login: 'alexmorgan', name: 'Alex Morgan' },
  warnings: {},
  repositories: [
    repo(1, 'orbit-web', 'The main Orbit web application.', 'TypeScript', 128, 1),
    repo(2, 'ui-kit', 'Shared components and design tokens.', 'TypeScript', 84, 3),
    repo(3, 'platform-api', 'Core services and public API.', 'Go', 56, 5, true),
    repo(4, 'docs-site', 'Developer docs and product guides.', 'MDX', 31, 9),
    repo(5, 'infra', 'Deployment and infrastructure configs.', 'HCL', 12, 23, true),
    repo(6, 'metrics-worker', 'Background processing for workspace analytics.', 'Python', 8, 32),
  ],
  pulls: [
    work(1, 'pr', 'Add keyboard navigation to command menu', 'orbit-web', 248, 1, 'open', true),
    work(3, 'pr', 'Update design tokens for dark mode', 'ui-kit', 87, 3, 'merged'),
    work(5, 'pr', 'Cache repository summaries on the server', 'platform-api', 312, 20, 'open'),
    work(7, 'pr', 'Document workspace shortcuts', 'docs-site', 62, 25, 'open'),
    work(8, 'pr', 'Add health check for the metrics worker', 'infra', 109, 30, 'open', true),
    work(9, 'pr', 'Improve error messages in workspace settings', 'orbit-web', 245, 36, 'open'),
    work(10, 'pr', 'Add a compact density option to tables', 'ui-kit', 85, 38, 'draft'),
    work(11, 'pr', 'Retry delayed reporting jobs', 'metrics-worker', 73, 42, 'open'),
    work(12, 'pr', 'Migrate staging to a new runner', 'infra', 106, 48, 'open'),
    work(13, 'pr', 'Log request IDs in the export service', 'platform-api', 299, 50, 'open'),
    work(14, 'pr', 'Add a contribution guide', 'docs-site', 60, 74, 'open'),
    work(15, 'pr', 'Refactor workspace search ranking', 'orbit-web', 238, 96, 'open'),
    work(16, 'pr', 'Add reduced motion examples', 'docs-site', 58, 101, 'open'),
  ],
  issues: [
    work(2, 'issue', 'Empty state overlaps footer on mobile', 'orbit-web', 251, 2),
    work(4, 'issue', 'Rate limit headers missing on paginated responses', 'platform-api', 319, 5),
    work(6, 'issue', 'Review docs for new project setup', 'docs-site', 64, 23, 'closed'),
    work(17, 'issue', 'Show total results in notification filters', 'orbit-web', 246, 33),
    work(18, 'issue', 'Icons jump during loading', 'ui-kit', 91, 40),
    work(19, 'issue', 'Audit staging environment config', 'infra', 120, 59),
    work(20, 'issue', 'Retry exports on temporary errors', 'platform-api', 315, 65),
    work(21, 'issue', 'Clarify token permissions in setup guide', 'docs-site', 59, 82),
    work(22, 'issue', 'Report stalled background tasks', 'metrics-worker', 66, 105),
  ],
  notifications: [
    notice('1', 'Add keyboard navigation to command menu', 'orbit-web', 'PullRequest', 'review_requested', 1),
    notice('2', 'Empty state overlaps footer on mobile', 'orbit-web', 'Issue', 'mention', 2),
    notice('3', 'Update design tokens for dark mode', 'ui-kit', 'PullRequest', 'subscribed', 3),
    notice('4', 'Rate limit headers missing on paginated responses', 'platform-api', 'Issue', 'assign', 5),
    notice('5', 'Review docs for new project setup', 'docs-site', 'Issue', 'comment', 23, false),
  ],
  organizations: [{ id: 1, name: 'studio-north', description: 'The product engineering team.' }],
  links: { oauth: 'https://github.com/settings/applications/new' },
};
