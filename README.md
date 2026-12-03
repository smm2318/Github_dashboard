<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:0ff0798d5813bddb3f67ad381ee393cf405451cc1ae78e14abecb462179fcdfc -->

# Mergepoint

Mergepoint is a GitHub workspace for tracking repositories, pull requests, issues, and notifications across projects. Use the overview to see recent work, press `/` to search, open source items on GitHub, or mark notifications as read from the inbox.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:5522d74adabdc7974b6a4ddd17daec314f752d457b1d2f65ad9158d3f924c0f9 -->

## Install Mergepoint

Open a successful [Build Mergepoint run](https://github.com/smm2318/Github_dashboard/actions/workflows/mergepoint.yml) and choose the file for your operating system under **Artifacts**:

| System | Download | Install |
| --- | --- | --- |
| Windows (x64) | `Mergepoint-Windows-x64.exe` | Open the installer, then launch Mergepoint from Start. |
| macOS (Apple Silicon or Intel) | `Mergepoint-macOS.dmg` | Open the disk image and drag Mergepoint to Applications. |
| Linux (x64) | `Mergepoint-Linux-x64.deb` or `.AppImage` | Install the Debian package with your software installer, or allow the AppImage to execute in your file manager and open it. |

Mergepoint opens its own window and includes its runtime. The Windows installer isn't signed and the macOS app isn't notarized, so your OS may warn about the download. Only install files from the linked project workflow. The AppImage requires FUSE; the Debian package doesn't.

## Connect GitHub in the desktop app

1. Open **Connections**. [Register a GitHub OAuth app](https://github.com/settings/applications/new) with homepage `http://localhost:3000` and authorization callback `http://localhost:3000/auth/github/callback`. If your existing OAuth app already uses those values, reuse it.
2. Paste your GitHub OAuth **Client ID** and **Client secret** into Mergepoint and choose **Save credentials**. The app uses your OS credential storage if available; otherwise the values last until you quit.
3. Choose **Connect GitHub**. Complete authorization in your browser, then return to the Mergepoint window.

If another application is using port 3000, close it before opening Mergepoint. The backend only listens on the local machine.

## Run the web app from source

For development or web hosting, use Node.js 22.12 or later and run `npm start`. Open [Mergepoint on localhost](http://localhost:3000). For GitHub sign-in, set `APP_URL`, `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in your ignored local `.env` or in the host environment, then restart. For a hosted instance, set `APP_URL` and the GitHub homepage to the public HTTPS origin, and add `/auth/github/callback` to that origin for the callback URL.

See the [GitHub OAuth setup guide](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) and [GitHub REST API documentation](https://docs.github.com/en/rest).

<!-- /coderabbit-ai-generated:v1 -->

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

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:2037db538f280ca82ccb69fabf888370d96b9a4b6652dbd479efc2ba38fdfc10 -->

GitHub Actions builds the installers and tests the packaged application on Windows, macOS (Apple Silicon), and Linux before uploading the downloads. The macOS installer also includes the Intel build. Never put OAuth credentials in the repository or any build artifact.

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->