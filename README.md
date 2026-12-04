# TracerNest website

The static site is published by GitHub Pages from the root of `main`. The repository root is the publish directory. Keep `.nojekyll` in that directory so Pages publishes the static files, including `.well-known`. The existing `CNAME` identifies `tracernest.info`. Run `npm start` for a local preview and `npm test` for the repository test command.

## Funding manifest

`funding.json` describes TracerNest and its funding plans for public crawlers and grant applications. FOSS United accepts a manifest URL and refreshes it weekly. [.well-known/funding-manifest-urls](.well-known/funding-manifest-urls) contains the canonical URL for domain verification. Keep it as a single line, `https://tracernest.info/funding.json`. [Funding JSON specification](https://fundingjson.org/#wellknown) · [FOSS United grant application](https://www.fossunited.org/grants/apply/new)

- Keep project, plan, and channel GUIDs stable and unique. Use lowercase letters, digits, and hyphens. Each plan must reference existing channel GUIDs. Use `spdx:` before standard license identifiers.
- When changing a budgeted plan, update its `amount`, `currency`, the opening `seeks INR 200,000 to support` text, and every affected allocation. The inline format is `Budget: purpose (INR 20,000), and another purpose (5,000).` Amounts without a currency use the plan's currency. A bulleted list under `Proposed funding allocation:` also works when each item takes the form `- Purpose: INR 20,000.` and blank lines surround the list. Allocations must add up to the request. Set a completed or closed plan to `inactive`.
- Add `funding.history` when there is actual funding income or expense to report. Record the fiscal `year`, three-letter `currency`, and confirmed aggregate `income` and/or `expenses`. Include aggregate `taxes` and a public description if relevant. Keep proposed allocations in the plan and report actual totals in history.
- Review the entire manifest as public data. Use the public project contact email and public HTTPS payment provider pages. Keep personal phone numbers, credentials, private payment links, bank and card details, and private transaction or donor information out of the manifest. Automated checks flag common patterns. Review every edit for sensitive information in free text.
- The website verification file proves the association with `tracernest.info`. The source repository is on `github.com`, so it needs its own proof if a platform requires repository provenance. To verify it separately, a maintainer of `tracernest-logger` can add `.well-known/funding-manifest-urls` to that repository with the same canonical URL and then add its GitHub file URL as `projects[].repositoryUrl.wellKnown`. [Funding JSON domain verification](https://fundingjson.org/#wellknown)

## Validate changes and check deployment

Run `node .github/scripts/validate-funding.cjs` to check the JSON, IDs, channel links, budget totals, privacy patterns, and required Pages files locally. The **Validate funding manifest** workflow also validates the official v1.1.0 JSON Schema using Ajv, installed in the runner's temporary directory, and runs the checks against an extracted archive of the committed static site. GitHub Pages handles publication through its existing branch deployment.

After Pages publishes the change, use the following from the repository root. On Windows, use `curl.exe` in place of `curl`.

```sh
curl --fail --silent --show-error --include https://tracernest.info/funding.json
curl --fail --silent --show-error --include https://tracernest.info/.well-known/funding-manifest-urls
node .github/scripts/validate-funding.cjs --live
```

Expect direct HTTP 200 responses, `application/json` for the manifest, and a single canonical URL in the verification body. The automated live check compares the published manifest to the local copy and also checks for `text/plain` on the verification response. GitHub Pages assigns MIME types based on file extensions and has no per-file override. The extensionless verification file may receive `application/octet-stream` even with the correct URL in its body. If a consumer requires the explicit `text/plain` header, configure that exact path on an HTTPS proxy or host that supports custom response headers. The local Node server already sets this header. [GitHub Pages MIME types](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site#mime-types-on-github-pages)
