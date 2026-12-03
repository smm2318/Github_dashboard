<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:0ff0798d5813bddb3f67ad381ee393cf405451cc1ae78e14abecb462179fcdfc -->

# Mergepoint

Mergepoint is a GitHub workspace for tracking repositories, pull requests, issues, and notifications across projects. Use the overview to see recent work, press `/` to search, open source items on GitHub, or mark notifications as read from the inbox.

## Run locally

Requires Node.js 22 or later. No dependencies to install.

```sh
npm start
```

Open [Mergepoint on localhost](http://localhost:3000). It starts in demo mode with sample data.

## Connect GitHub

1. [Register a GitHub OAuth app](https://github.com/settings/applications/new). For local development, use `http://localhost:3000` as the homepage and `http://localhost:3000/auth/github/callback` as the authorization callback URL.
2. Copy `.env.example` to `.env`, then set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` with the values from GitHub. For a hosted instance, set `APP_URL` to the public HTTPS origin, and register that origin plus `/auth/github/callback` with GitHub.
3. Restart Mergepoint and choose **Connect GitHub**. The dashboard imports work after you authorize it. Choose **Refresh** to sync it again.

See the [GitHub OAuth app setup guide](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) and [GitHub REST API documentation](https://docs.github.com/en/rest).

## What gets imported

- Repositories the account owns, collaborates on, or can access through an organization, including private repositories where allowed.
- Issues and pull requests involving the account, plus pull requests waiting for its review.
- Organizations available to the account and inbox notifications GitHub still exposes.

GitHub permissions, organization policies, notification retention, and [GitHub Search limits](https://docs.github.com/en/rest/search/search) govern what the API returns. The dashboard does not clone repositories or import every item in every repository. Code changes, reviews, merges, and repository administration take place on GitHub.

OAuth tokens are held on the server in memory for up to eight hours. A server restart clears sessions. For a hosted instance, use HTTPS and a single server process unless you adapt the session store. The OAuth app requests `repo` for private repository access, plus `read:user`, `read:org`, and `notifications`. Disconnecting ends the Mergepoint session; [GitHub’s authorized applications page](https://github.com/settings/applications) lets you revoke the app.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:c98419fd64670767507aff00292a0b4e65976eae63f819d7766b53f166532d65 -->

## Verification

Run `npm test` to exercise sign-in, paginated imports, partial results, and notification updates against a simulated GitHub API.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:fbf8c3c3fe4ac1862e33da74c6581d9f492c3ddedccd7dfffbd40e521d76131e -->

## Download a portable build

Open a successful [Build Mergepoint run](https://github.com/smm2318/Github_dashboard/actions/workflows/mergepoint.yml) and download the ZIP for your operating system from **Artifacts**:

| System | Artifact | Launcher |
| --- | --- | --- |
| Windows (x64) | `mergepoint-windows.zip` | `Start-Mergepoint.cmd` |
| macOS (Apple Silicon or Intel) | `mergepoint-macos.zip` | `Start-Mergepoint.command` |
| Linux (x64, glibc) | `mergepoint-linux.zip` | `./start-mergepoint.sh` |

Extract the entire ZIP and run the launcher from the extracted folder. Node.js is included. Mergepoint starts locally and opens your default browser; if it doesn't open automatically, visit [http://localhost:3000](http://localhost:3000). Keep the launcher terminal open while using the dashboard. Press Ctrl+C to stop it.

The app starts with sample data. To connect GitHub, follow the OAuth setup above and place your private `.env` beside the launcher. If you change the port, update both `PORT` and `APP_URL`, and use the matching callback URL in GitHub.

GitHub Actions runs the tests and verifies that each archive launches before uploading it. Keep actual credentials in your ignored local `.env` or in your server environment. The downloadable template has blank OAuth fields.

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->