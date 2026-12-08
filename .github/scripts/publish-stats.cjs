const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {
  site, packageName, sources, dayMs, day, shiftDay, isDay, isCount, isVersion,
  readVersion, readDownloads, readGitHub, readWebsite
} = require('./stats-sources.cjs');

const groupNames = Object.keys(sources);
const refreshIntervalHours = 6;
const expiryMs = 12 * 60 * 60 * 1000;
const number = new Intl.NumberFormat('en-US');
const files = ['stats.json', 'stats-history.json'];
const iso = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
  && new Date(value).toISOString() === value;
const exactKeys = (value, keys) => assert.deepEqual(Object.keys(value).sort(), [...keys].sort());
const historyDate = (key, value, at) => key === 'npmDownloads' ? value.daily.end : value.end || at.slice(0, 10);

function checkValue(key, value) {
  if (key === 'npmDownloads') {
    exactKeys(value, ['daily', 'weekly', 'monthly', 'total', 'timeZone']);
    for (const [window, length] of Object.entries({ daily: 1, weekly: 7, monthly: 30, total: null })) {
      const period = value[window];
      exactKeys(period, ['count', 'start', 'end']);
      assert(isCount(period.count) && isDay(period.start) && isDay(period.end)
        && period.end === value.daily.end && period.start <= period.end);
      if (length) assert.equal(period.start, shiftDay(period.end, 1 - length));
    }
    assert(value.daily.count <= value.weekly.count && value.weekly.count <= value.monthly.count
      && value.monthly.count <= value.total.count && value.timeZone === 'UTC');
  } else if (key === 'npmVersion') {
    exactKeys(value, ['version', 'firstPublished']);
    assert(isVersion(value.version) && isDay(value.firstPublished));
  } else if (key === 'github') {
    exactKeys(value, ['stars', 'forks', 'subscribers', 'openIssuesAndPullRequests']);
    assert(Object.values(value).every(isCount));
  } else {
    exactKeys(value, ['activeUsers', 'start', 'end', 'timeZone']);
    assert(isCount(value.activeUsers) && isDay(value.start) && isDay(value.end)
      && value.start === shiftDay(value.end, -6) && typeof value.timeZone === 'string' && value.timeZone);
    new Intl.DateTimeFormat('en', { timeZone: value.timeZone });
  }
}

function validate(snapshot, history) {
  exactKeys(snapshot, ['schemaVersion', 'generatedAt', 'refreshIntervalHours', 'package', 'metrics']);
  assert(snapshot.schemaVersion === 1 && snapshot.package === packageName
    && snapshot.refreshIntervalHours === refreshIntervalHours && iso(snapshot.generatedAt));
  exactKeys(history, ['schemaVersion', 'generatedAt', 'entries', 'sources']);
  assert(history.schemaVersion === 1 && history.generatedAt === snapshot.generatedAt && Array.isArray(history.entries));
  assert.deepEqual(history.sources, sources);
  exactKeys(snapshot.metrics, groupNames);
  const dates = new Map();
  let previous = '';
  for (const row of history.entries) {
    exactKeys(row, ['date', 'metrics']);
    assert(isDay(row.date) && row.date > previous && row.date <= snapshot.generatedAt.slice(0, 10));
    previous = row.date;
    dates.set(row.date, row.metrics);
    assert(Object.keys(row.metrics).length > 0);
    for (const [key, observation] of Object.entries(row.metrics)) {
      assert(groupNames.includes(key));
      exactKeys(observation, ['lastSuccessAt', 'value']);
      assert(iso(observation.lastSuccessAt) && observation.lastSuccessAt <= snapshot.generatedAt);
      checkValue(key, observation.value);
      assert.equal(row.date, historyDate(key, observation.value, observation.lastSuccessAt));
    }
  }
  for (const key of groupNames) {
    const metric = snapshot.metrics[key];
    exactKeys(metric, ['source', 'status', 'lastSuccessAt', 'freshUntil', 'value']);
    assert.deepEqual(metric.source, sources[key]);
    assert(['fresh', 'stale', 'unavailable'].includes(metric.status));
    if (metric.status === 'unavailable') {
      assert(metric.value === null && metric.lastSuccessAt === null && metric.freshUntil === null);
      continue;
    }
    assert(iso(metric.lastSuccessAt) && metric.lastSuccessAt <= snapshot.generatedAt && iso(metric.freshUntil));
    if (metric.status === 'fresh') assert(metric.freshUntil > snapshot.generatedAt);
    checkValue(key, metric.value);
    const date = historyDate(key, metric.value, metric.lastSuccessAt);
    assert.deepEqual(dates.get(date)?.[key], { lastSuccessAt: metric.lastSuccessAt, value: metric.value });
  }
}

async function collect(previous, previousHistory, now, env, fetcher = fetch) {
  const timestamp = now.toISOString();
  const today = day(now);
  const version = readVersion(fetcher);
  const requests = {
    npmVersion: version,
    npmDownloads: version.catch(() => previous?.metrics.npmVersion.value).then(value => {
      assert(value?.firstPublished, 'Missing verified npm publication date');
      return readDownloads(value.firstPublished, today, fetcher);
    }),
    github: readGitHub(env.STATS_GITHUB_TOKEN, fetcher),
    website: readWebsite(env.GA4_PROPERTY_ID, env.GA4_ACCESS_TOKEN, env.GA4_TIME_ZONE, now, fetcher)
  };
  const rows = new Map((previousHistory?.entries || []).map(row => [row.date, { ...row.metrics }]));
  const metrics = Object.fromEntries(await Promise.all(groupNames.map(async key => {
    const earlier = previous?.metrics[key];
    const source = sources[key];
    try {
      const value = await requests[key];
      checkValue(key, value);
      const dataEnd = key === 'npmDownloads' ? value.daily.end : value.end;
      const earlierEnd = key === 'npmDownloads' ? earlier?.value?.daily.end : earlier?.value?.end;
      assert(!dataEnd || !earlierEnd || dataEnd >= earlierEnd, 'Reporting period moved backwards');
      const freshUntil = new Date(Math.min(now.getTime() + expiryMs,
        key === 'npmDownloads' ? Date.parse(dataEnd) + 4 * dayMs : Infinity)).toISOString();
      const date = historyDate(key, value, timestamp);
      const row = rows.get(date) || {};
      row[key] = { lastSuccessAt: timestamp, value };
      rows.set(date, row);
      return [key, { source, status: freshUntil > timestamp ? 'fresh' : 'stale',
        lastSuccessAt: timestamp, freshUntil, value }];
    } catch {
      // Keep API payloads, URLs with property IDs, and credential errors out of logs.
      console.warn(`${source.name} refresh unavailable; ${earlier?.value ? 'retaining the previous observation' : 'no observation published'}.`);
      return [key, earlier?.value ? { ...earlier, status: 'stale' } :
        { source, status: 'unavailable', lastSuccessAt: null, freshUntil: null, value: null }];
    }
  })));
  return [
    { schemaVersion: 1, generatedAt: timestamp, refreshIntervalHours, package: packageName, metrics },
    { schemaVersion: 1, generatedAt: timestamp, sources, entries: [...rows.keys()].sort()
      .map(date => ({ date, metrics: rows.get(date) })) }
  ];
}

function renderStats(snapshot) {
  const { generatedAt, metrics } = snapshot;
  const group = (key, title, body) => {
    const { source, status, lastSuccessAt, freshUntil, value } = metrics[key];
    return [
      '      <section class="stats-report">',
      `        <h2>${title}</h2>`,
      `        <p>Source: <a href="${source.url}">${source.name}</a>. Status at publication: <strong>${status}</strong>.`
        + (value ? ` Last successful update <time datetime="${lastSuccessAt}">${lastSuccessAt}</time>. Freshness deadline <time datetime="${freshUntil}">${freshUntil}</time>.</p>` : '</p>'),
      value ? body(value) : '        <p>No verified data is available.</p>',
      '      </section>'
    ].join('\n');
  };
  const range = ({ start, end }) => start === end ? end : `${start} to ${end}`;
  return [
    `      <p>Snapshot generated <time datetime="${generatedAt}">${generatedAt}</time>.</p>`,
    group('npmDownloads', 'npm downloads', value => {
      const labels = { daily: 'Daily', weekly: 'Weekly (7 days)', monthly: 'Monthly (30 days)', total: 'Total since first publication' };
      return '        <dl>\n' + Object.keys(labels).map(key =>
        `          <dt>${labels[key]}</dt><dd>${number.format(value[key].count)} downloads · ${range(value[key])} (UTC)</dd>`).join('\n') + '\n        </dl>';
    }),
    group('npmVersion', 'Latest npm package version', value =>
      `        <p><strong>${value.version}</strong>. First published ${value.firstPublished} (UTC).</p>`),
    group('github', 'GitHub repository', ({ stars, forks, subscribers, openIssuesAndPullRequests }) =>
      `        <dl><dt>Stars</dt><dd>${number.format(stars)}</dd><dt>Forks</dt><dd>${number.format(forks)}</dd><dt>Subscribers</dt><dd>${number.format(subscribers)}</dd><dt>Open issues and pull requests</dt><dd>${number.format(openIssuesAndPullRequests)}</dd></dl>`),
    group('website', 'Website active users', value =>
      `        <p><strong>${number.format(value.activeUsers)}</strong> active users · ${range(value)} (${value.timeZone}).</p>`)
  ].join('\n');
}

function replaceOnce(text, pattern, replacement) {
  assert(pattern.test(text), `Missing template marker ${pattern}`);
  return text.replace(pattern, replacement);
}

function renderHome(html, { metrics }) {
  const downloads = metrics.npmDownloads.value;
  const version = metrics.npmVersion.value?.version;
  for (const [id, value] of Object.entries({
    'npm-daily': downloads && number.format(downloads.daily.count),
    'npm-weekly': downloads && number.format(downloads.weekly.count),
    'npm-monthly': downloads && number.format(downloads.total.count),
    'npm-version': version && `v${version}`
  })) {
    html = replaceOnce(html, new RegExp(`id="${id}"[^>]*>[^<]*(</div>)`),
      (_match, end) => {
        const period = id === 'npm-monthly' && downloads?.total;
        const baseline = period
          ? ` data-report-start="${period.start}" data-report-end="${period.end}" data-report-count="${period.count}"` : '';
        return `id="${id}"${baseline}>${value ?? 'Unavailable'}${end}`;
      });
  }
  html = replaceOnce(html, /(id="nav-version">)[^<]*(<\/span>)/,
    (_match, start, end) => start + (version ? `v${version}` : 'Unavailable') + end);
  html = replaceOnce(html, /<!-- stats-summary:start -->[\s\S]*?<!-- stats-summary:end -->/,
    () => '<!-- stats-summary:start -->' + (downloads
      ? `Published npm snapshot through <time datetime="${downloads.daily.end}">${downloads.daily.end}</time> UTC (${metrics.npmDownloads.status} at publication). `
      : 'Published npm snapshot unavailable. ') + '<a href="/stats/">Statistics, reporting periods, and sources</a><!-- stats-summary:end -->');
  const softwareId = /("@id": "https:\/\/tracernest\.info\/#software",)(?:\r?\n      "softwareVersion": "[^"]+",)?/;
  return replaceOnce(html, softwareId, (_match, id) => version && metrics.npmVersion.status === 'fresh'
    ? id + '\n      "softwareVersion": ' + JSON.stringify(version) + ',' : id);
}

function renderPage(html, snapshot, history) {
  html = replaceOnce(html, /<!-- stats-content:start -->[\s\S]*?<!-- stats-content:end -->/,
    () => '<!-- stats-content:start -->\n' + renderStats(snapshot) + '\n      <!-- stats-content:end -->');
  return replaceOnce(html, /(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/,
    (_match, open, close) => {
      const dataset = {
        '@context': 'https://schema.org', '@type': 'Dataset', '@id': site + '/stats/#dataset',
        name: 'TracerNest project statistics',
        description: 'Reported npm downloads, latest npm package version, GitHub repository metrics, and aggregate website active users when available.',
        url: site + '/stats/',
        license: 'https://opensource.org/licenses/Apache-2.0',
        isAccessibleForFree: true,
        creator: { '@type': 'Person', '@id': site + '/#author', name: 'Ankit Khandelwal' },
        citation: Object.values(sources).map(source => source.url),
        distribution: files.map((file, i) => ({
          '@type': 'DataDownload', name: i ? 'Daily snapshot history' : 'Current snapshot',
          encodingFormat: 'application/json', contentUrl: site + '/api/' + file
        }))
      };
      if (history.entries.length) {
        dataset.temporalCoverage = `${history.entries[0].date}/${history.entries.at(-1).date}`;
      }
      const lastSuccess = Object.values(snapshot.metrics).map(metric => metric.lastSuccessAt).filter(Boolean).sort().at(-1);
      if (lastSuccess) dataset.dateModified = lastSuccess;
      return open + '\n  ' + JSON.stringify(dataset, null, 2) + '\n  ' + close;
    });
}

const json = value => JSON.stringify(value, null, 2) + '\n';
const read = (root, file) => fs.readFile(path.join(root, file), 'utf8');

async function readState(root) {
  const raw = await Promise.all(files.map(file => read(root, 'api/' + file).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  })));
  if (raw.every(value => value === null)) return null;
  assert(raw.every(value => value !== null), 'Incomplete stats checkpoint');
  const state = raw.map(value => JSON.parse(value));
  validate(...state);
  return state;
}

async function publishedState() {
  const responses = await Promise.all(files.map(file => fetch(site + '/api/' + file,
    { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000) })));
  if (responses.every(response => response.status === 404)) return null;
  assert(responses.every(response => response.ok
    && /^application\/json\b/i.test(response.headers.get('content-type') || '')),
  'Cannot restore the published stats checkpoint');
  const state = await Promise.all(responses.map(response => response.json()));
  validate(...state);
  return state;
}

async function main() {
  const [command, root = '.', checkpoint] = process.argv.slice(2);
  assert(['refresh', 'check'].includes(command), 'Usage: publish-stats.cjs refresh|check [site-root] [checkpoint-root]');
  const old = await readState(root);
  const [home, page] = await Promise.all([read(root, 'index.html'), read(root, 'stats/index.html')]);
  if (command === 'check') assert(old, 'No stats snapshots found');
  const prior = command === 'refresh' && checkpoint
    ? await readState(checkpoint) ?? await publishedState() ?? old : old;
  const state = command === 'refresh' ? await collect(prior?.[0], prior?.[1], new Date(), process.env) : old;
  validate(...state);
  const rendered = [renderHome(home, state[0]), renderPage(page, ...state)];
  if (command === 'check') {
    assert(home === rendered[0] && page === rendered[1], 'HTML and JSON statistics differ');
  } else {
    await fs.mkdir(path.join(root, 'api'), { recursive: true });
    await Promise.all([
      ...files.map((file, index) => fs.writeFile(path.join(root, 'api', file), json(state[index]))),
      fs.writeFile(path.join(root, 'index.html'), rendered[0]),
      fs.writeFile(path.join(root, 'stats/index.html'), rendered[1])
    ]);
  }
  console.log('Validated statistics, history, and static HTML.');
}

if (require.main === module) main().catch(error => {
  console.error(error instanceof assert.AssertionError ? error.message.split('\n')[0] : 'Statistics publishing failed.');
  process.exitCode = 1;
});

module.exports = { collect, validate, renderHome, renderPage };
