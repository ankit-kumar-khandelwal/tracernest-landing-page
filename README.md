# TracerNest website

The TracerNest site uses GitHub Pages. The existing branch deployment publishes the repository root from `main`. The scheduled statistics workflow uses a static Pages artifact after it is enabled. Keep `.nojekyll` and `CNAME` at the root. Run `npm start` for a local preview and `npm test` for the repository test command.

## Project statistics

The homepage starts with the generated npm snapshot and checks npm on load, every five minutes while visible, and when the browser reconnects. Returning to the tab after five minutes triggers a check. Daily, weekly, and lifetime downloads share one reporting date. A failed download refresh keeps the last complete observation and its date. The [statistics page](https://tracernest.info/stats/) renders the published snapshot without JavaScript. Its source is `stats/index.html`, the directory index for the canonical `/stats/` URL. The Pages workflow also includes the page at `/stats/stats.html` for existing links. The [current JSON](https://tracernest.info/api/stats.json) contains the source, observations, timestamps and freshness for each metric group. The [history JSON](https://tracernest.info/api/stats-history.json) stores one observation per metric group and date. A later success replaces the observation for that date. Failed requests keep the previous values and timestamps, mark them stale, and leave the history intact. Missing observations have a null value.

- npm periods end on the latest completed day reported by npm. The weekly and monthly windows cover seven and 30 UTC days respectively. The lifetime total starts at the first publication date from the npm Registry. The history groups downloads by the end of their reporting window and registry versions and GitHub counts by observation date (UTC). Download counts include package downloads from automated processes and should not be treated as user counts.
- GitHub stars, forks, subscribers, and open issues plus pull requests are point-in-time observations from the repository API. Website users, when enabled, are a seven-day GA4 active-user aggregate for `tracernest.info` in the property’s time zone. That window ends three days before the report date to allow for processing. Sampled or thresholded GA4 results stay out of the dataset.
- Status reflects the result at `generatedAt`. Treat a `fresh` result as stale once it reaches `freshUntil`, even if a refresh could not run. The default freshness deadline is 12 hours after observation, with an additional source-age check for npm download data.
- `npm run build:stats` refreshes the JSON and both HTML pages in the working tree. `npm run check:stats` checks the JSON and the corresponding rendered HTML without networking. `npm run test:stats` exercises data collection, failure recovery, exact periods, and history deduplication against fixtures. The scripts use Node’s standard library.

### Enable scheduled publishing

1. Merge the workflow to the default branch after review. In **Settings → Pages**, switch the publishing source to **GitHub Actions**. Preserve the `tracernest.info` custom domain and HTTPS settings. Confirm that the `github-pages` environment allows deployments from `main`.
2. Set the repository Actions variable `ENABLE_STATS_PAGES_DEPLOY` to `true`, then run **Publish statistics and GitHub Pages** manually once. Existing required environment approvals still apply to scheduled jobs. The workflow also runs for pushes to `main` and every six hours at minute 17 UTC. It has no branch write permission and needs no branch protection bypass.
3. Verify `/stats/`, `/api/stats.json`, and `/api/stats-history.json` on the custom domain. Also check `/funding.json` and `/.well-known/funding-manifest-urls`. The artifact includes the hidden verification file.

The workflow restores its last validated snapshot and history from the Actions cache. If the cache is absent, it restores both public JSON files from the last Pages deployment. A first deployment can start from the checked-in seed. If the published endpoints are only partially available and no cache exists, the run fails to avoid overwriting history. Keep a copy of both JSON files before intentionally resetting both the Pages artifact and Actions cache.

### Optional website active users

Enable the Google Analytics Data API and grant a dedicated service account **Viewer** access to the GA4 property. Configure Google Cloud Workload Identity Federation for this repository’s `main` publishing workflow and allow that identity to impersonate the service account. Set repository Actions variables `GA4_PROPERTY_ID` (numeric GA4 property ID), `GA4_TIME_ZONE` (the property’s IANA time zone), `GA4_WORKLOAD_IDENTITY_PROVIDER` (full provider resource name), and `GA4_SERVICE_ACCOUNT` (service account email). The workflow requests a short-lived Analytics read-only token. Keep service-account keys and access tokens out of the repository. This feature reads an existing aggregate without installing any new tracking. [Google Analytics Data API](https://developers.google.com/analytics/devguides/reporting/data/v1) · [Google’s GitHub Actions authentication setup](https://github.com/google-github-actions/auth#workload-identity-federation)

## Funding manifest

`funding.json` describes TracerNest and its funding plans for public crawlers and grant applications. FOSS United accepts a manifest URL and refreshes it weekly. [.well-known/funding-manifest-urls](.well-known/funding-manifest-urls) contains the canonical URL for domain verification. Keep it as a single line, `https://tracernest.info/funding.json`. [Funding JSON specification](https://fundingjson.org/#wellknown) · [FOSS United grant application](https://www.fossunited.org/grants/apply/new)

- Keep project, plan, and channel GUIDs stable and unique. Use lowercase letters, digits, and hyphens. Each plan must reference existing channel GUIDs. Use `spdx:` before standard license identifiers.
- When changing a budgeted plan, update its `amount`, `currency`, the opening `seeks INR 200,000 to support` text, and every affected allocation. The inline format is `Budget: purpose (INR 20,000), and another purpose (5,000).` Amounts without a currency use the plan's currency. A bulleted list under `Proposed funding allocation:` also works when each item takes the form `- Purpose: INR 20,000.` and blank lines surround the list. Allocations must add up to the request. Set a completed or closed plan to `inactive`.
- Add `funding.history` when there is actual funding income or expense to report. Record the fiscal `year`, three-letter `currency`, and confirmed aggregate `income` and/or `expenses`. Include aggregate `taxes` and a public description if relevant. Keep proposed allocations in the plan and report actual totals in history.
- Review the entire manifest as public data. Use the public project contact email and public HTTPS payment provider pages. Keep personal phone numbers, credentials, private payment links, bank and card details, and private transaction or donor information out of the manifest. Automated checks flag common patterns. Review every edit for sensitive information in free text.
- The website and source repository each publish their own verification file. Keep `.well-known/funding-manifest-urls` on the `main` branch of `tracernest-logger` with the same canonical URL. The manifest links to the GitHub file, and the live check fetches its raw contents. Publish the repository proof before deploying a manifest that references it. [Funding JSON domain verification](https://fundingjson.org/#wellknown)

## Validate changes and check deployment

Run `node .github/scripts/validate-funding.cjs` to check the JSON, IDs, channel links, budget totals, privacy patterns, and required Pages files locally. The **Validate funding manifest** workflow also validates the official v1.1.0 JSON Schema using Ajv, installed in the runner's temporary directory, and runs the checks against an extracted archive of the committed static site. GitHub Pages handles publication through its existing branch deployment.

After Pages publishes the change, use the following from the repository root. On Windows, use `curl.exe` in place of `curl`.

```sh
curl --fail --silent --show-error --include https://tracernest.info/funding.json
curl --fail --silent --show-error --include https://tracernest.info/.well-known/funding-manifest-urls
node .github/scripts/validate-funding.cjs --live
```

Expect direct HTTP 200 responses, `application/json` for the manifest, and a single canonical URL in the verification body. The automated live check compares the published manifest to the local copy and also checks for `text/plain` on the verification response. GitHub Pages assigns MIME types based on file extensions and has no per-file override. The extensionless verification file may receive `application/octet-stream` even with the correct URL in its body. If a consumer requires the explicit `text/plain` header, configure that exact path on an HTTPS proxy or host that supports custom response headers. The local Node server already sets this header. [GitHub Pages MIME types](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site#mime-types-on-github-pages)
