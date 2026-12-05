const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');
const { collect, validate } = require('./publish-stats.cjs');
const { sources, readDownloads, readWebsite, shiftDay } = require('./stats-sources.cjs');

const env = { GA4_PROPERTY_ID: '123', GA4_ACCESS_TOKEN: 'test-token', GA4_TIME_ZONE: 'Asia/Kolkata' };
const month = (end, count = 10) => ({
  package: 'tracernest-logger', start: shiftDay(end, -29), end,
  downloads: Array.from({ length: 30 }, (_, i) => ({ day: shiftDay(end, i - 29), downloads: count }))
});
const analytics = {
  rowCount: 1, metricHeaders: [{ name: 'activeUsers' }],
  metadata: { timeZone: 'Asia/Kolkata', subjectToThresholding: false },
  rows: [{ metricValues: [{ value: '42' }] }]
};

function api({ end = '2026-12-03', stars = 7, fail = false, suppress = false } = {}) {
  return async (url, options) => {
    if (fail) return Response.json({}, { status: 503 });
    if (url === sources.npmVersion.url) return Response.json({
      name: 'tracernest-logger', 'dist-tags': { latest: '2.1.2' }, time: { created: '2026-11-16T07:22:00Z' }
    });
    if (url === sources.npmDownloads.url) {
      const data = month(end);
      for (const row of data.downloads) {
        if (row.day < '2026-11-16') row.downloads = 0;
      }
      return Response.json(data);
    }
    if (url === sources.github.url) return Response.json({
      full_name: 'ankit-kumar-khandelwal/tracernest-logger', stargazers_count: stars,
      forks_count: 2, subscribers_count: 1, open_issues_count: 3
    });
    if (url.startsWith('https://analyticsdata.googleapis.com/')) {
      const request = JSON.parse(options.body);
      assert.equal(options.headers.Authorization, 'Bearer test-token');
      assert.deepEqual(request.dateRanges, [{ startDate: '2026-11-26', endDate: '2026-12-02' }]);
      assert.equal(request.dimensionFilter.filter.stringFilter.value, 'tracernest.info');
      return Response.json(suppress ? { ...analytics, metadata: { ...analytics.metadata, subjectToThresholding: true } } : analytics);
    }
    return Response.json({}, { status: 404 });
  };
}

test('publishes exact windows and deduplicates a repeated report date', async () => {
  const first = await collect(null, null, new Date('2026-12-05T04:00:00Z'), env, api());
  const next = await collect(...first, new Date('2026-12-05T10:00:00Z'), env, api({ stars: 8 }));
  validate(...next);
  const [snapshot, history] = next;
  const windows = snapshot.metrics.npmDownloads.value;
  assert.deepEqual(windows.daily, { count: 10, start: '2026-12-03', end: '2026-12-03' });
  assert.equal(windows.weekly.count, 70);
  assert.equal(windows.monthly.count, 180);
  assert.deepEqual(windows.total, { count: 180, start: '2026-11-16', end: '2026-12-03' });
  assert.equal(snapshot.metrics.website.value.activeUsers, 42);
  assert.deepEqual(history.entries.map(row => row.date), ['2026-12-02', '2026-12-03', '2026-12-05']);
  assert.equal(history.entries[2].metrics.github.value.stars, 8);
  assert(!JSON.stringify(next).includes('test-token'));
});

test('keeps verified values and history during a failure and marks them stale', async () => {
  const first = await collect(null, null, new Date('2026-12-05T04:00:00Z'), env, api());
  const next = await collect(...first, new Date('2026-12-05T10:00:00Z'), env, api({ fail: true }));
  validate(...next);
  for (const [key, metric] of Object.entries(next[0].metrics)) {
    assert.equal(metric.status, 'stale');
    assert.equal(metric.lastSuccessAt, first[0].metrics[key].lastSuccessAt);
    assert.deepEqual(metric.value, first[0].metrics[key].value);
  }
  assert.deepEqual(next[1].entries, first[1].entries);
});

test('preserves a newer npm period when an older report becomes available', async () => {
  const first = await collect(null, null, new Date('2026-12-05T04:00:00Z'), {}, api());
  const next = await collect(...first, new Date('2026-12-05T10:00:00Z'), {}, api({ end: '2026-12-02' }));
  validate(...next);
  assert.equal(next[0].metrics.npmDownloads.status, 'stale');
  assert.equal(next[0].metrics.npmDownloads.value.daily.end, '2026-12-03');
  assert.equal(next[0].metrics.website.value, null);
  assert.equal(next[0].metrics.website.status, 'unavailable');
});

test('queries nonoverlapping lifetime ranges, and rejects truncation', async () => {
  const calls = [];
  const fetcher = async url => {
    if (url === sources.npmDownloads.url) return Response.json(month('2026-12-03', 0));
    const [, start, end] = url.match(/\/point\/(.+):(.+)\/tracernest-logger$/);
    calls.push({ start, end });
    return Response.json({ package: 'tracernest-logger', start, end, downloads: 5 });
  };
  const result = await readDownloads('2023-11-15', '2026-12-05', fetcher);
  assert.equal(result.daily.count, 0);
  assert.equal(result.total.count, 15);
  assert.equal(calls.at(-1).end, '2026-11-03');
  for (let i = 1; i < calls.length; i++) assert.equal(shiftDay(calls[i - 1].end, 1), calls[i].start);
  await assert.rejects(readDownloads('2023-11-15', '2026-12-05', async url => url === sources.npmDownloads.url
    ? Response.json(month('2026-12-03')) : Response.json({ package: 'tracernest-logger', downloads: 30 })),
  /Incomplete npm lifetime data/);
});

test('rejects thresholded website reports', async () => {
  await assert.rejects(readWebsite('123', 'test-token', 'Asia/Kolkata',
    new Date('2026-12-05T04:00:00Z'), api({ suppress: true })), /publishable aggregate/);
});

test('the homepage live refresh keeps its lifetime total when npm is incomplete', async () => {
  const app = readFileSync(path.join(__dirname, '../../app.js'), 'utf8');
  const browserScript = app.slice(app.indexOf('  // Helper: Set text across matching stat nodes'),
    app.indexOf('  // Fetch GitHub Contributors dynamically'));
  const values = { daily: { textContent: '2' }, weekly: { textContent: '10' },
    monthly: { textContent: '300', dataset: {
      reportStart: '2026-10-16', reportEnd: '2026-12-02', reportCount: '300'
    } } };
  const document = {
    getElementById: () => values.monthly,
    querySelectorAll: selector => [values[selector.match(/^#npm-(\w+)/)[1]]]
  };
  const fetcher = async url => url.includes('/range/') ? Response.json(month('2026-12-03'))
    : Response.json({ package: 'tracernest-logger', start: '2026-11-04', end: '2026-12-03', downloads: 999 });
  class FixedDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : ['2026-12-05T04:00:00Z']));
    }
  }
  await runInNewContext(browserScript + '\nfetchNpmStats()', { document, fetch: fetcher, Date: FixedDate });
  assert.equal(values.daily.textContent, '10');
  assert.equal(values.weekly.textContent, '70');
  assert.equal(values.monthly.textContent, '300');
});
