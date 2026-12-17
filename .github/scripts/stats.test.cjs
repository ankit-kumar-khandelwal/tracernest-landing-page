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

test('the homepage refreshes all npm cards and their reporting date while the tab stays open', async () => {
  const app = readFileSync(path.join(__dirname, '../../app.js'), 'utf8');
  const browserScript = app.slice(app.indexOf("  const npmPackage ="),
    app.indexOf('  // Fetch GitHub Contributors dynamically'));
  const values = {
    'npm-daily': { textContent: '2' },
    'npm-weekly': { textContent: '10' },
    'npm-monthly': { textContent: '300', dataset: {
      reportStart: '2025-10-16', reportEnd: '2026-12-02'
    } },
    'npm-version': { textContent: 'v2.1.2', getAttribute: () => null },
    'nav-version': { textContent: 'v2.1.2', getAttribute: () => null },
    'npm-version-status': {},
    'npm-report-status': { replaceChildren(_prefix, time) { this.end = time.dateTime; } }
  };
  const documentEvents = {};
  const windowEvents = {};
  const document = {
    getElementById: id => values[id],
    querySelectorAll: selector => selector.startsWith('#nav-version')
      ? [values['nav-version'], values['npm-version']] : [values[selector.split(',')[0].slice(1)]],
    createElement: () => ({}),
    addEventListener: (event, callback) => { documentEvents[event] = callback; }
  };
  const window = {
    addEventListener: (event, callback) => { windowEvents[event] = callback; }
  };
  let now = Date.parse('2026-12-05T04:00:00Z');
  let end = '2026-12-03';
  let latest = '2.1.3';
  let incomplete = true;
  const ranges = [];
  const fetcher = async url => {
    if (url.endsWith('/latest')) return Response.json({ name: 'tracernest-logger', version: latest });
    if (url.includes('/range/')) return Response.json(month(end));
    const [, start, requestedEnd] = url.match(/\/point\/(.+):(.+)\/tracernest-logger$/);
    ranges.push({ start, end: requestedEnd });
    return Response.json({ package: 'tracernest-logger', start,
      end: incomplete ? shiftDay(requestedEnd, -1) : requestedEnd, downloads: 100 });
  };
  class FixedDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }

    static now() { return now; }
  }
  let poll;
  runInNewContext(browserScript + '\ninitNpmStats()', {
    document, window, fetch: fetcher, Date: FixedDate, AbortSignal,
    setInterval: (callback, delay) => {
      assert.equal(delay, 300000);
      poll = callback;
    }
  });
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(values['npm-daily'].textContent, '2');
  assert.equal(values['npm-weekly'].textContent, '10');
  assert.equal(values['npm-monthly'].textContent, '300');
  assert.equal(values['npm-report-status'].end, '2026-12-02');
  assert.equal(values['nav-version'].textContent, 'v2.1.3');
  assert.equal(values['npm-version'].textContent, 'v2.1.3');

  incomplete = false;
  end = '2026-12-04';
  latest = '2.1.4';
  now += 300000;
  document.hidden = true;
  await poll();
  assert.equal(ranges.length, 1);
  document.hidden = false;
  await documentEvents.visibilitychange();
  assert.deepEqual(ranges.slice(1), [
    { start: '2025-10-16', end: '2026-10-15' },
    { start: '2026-10-16', end: '2026-11-04' }
  ]);
  assert.equal(values['npm-daily'].textContent, '10');
  assert.equal(values['npm-weekly'].textContent, '70');
  assert.equal(values['npm-monthly'].textContent, '500');
  assert.equal(values['npm-report-status'].end, '2026-12-04');
  assert.equal(values['nav-version'].textContent, 'v2.1.4');
  assert.equal(values['npm-version'].textContent, 'v2.1.4');

  end = '2026-12-03';
  await windowEvents.online();
  assert.equal(ranges.length, 3);
  assert.equal(values['npm-report-status'].end, '2026-12-04');

  end = '2026-12-05';
  now += 86400000;
  await poll();
  assert.equal(values['npm-report-status'].end, '2026-12-05');
});
