const assert = require('node:assert/strict');

const site = 'https://tracernest.info';
const packageName = 'tracernest-logger';
const registry = 'https://registry.npmjs.org/' + packageName;
const npmApi = 'https://api.npmjs.org/downloads';
const repo = 'https://api.github.com/repos/ankit-kumar-khandelwal/tracernest-logger';
const dayMs = 86400000;
const day = date => date.toISOString().slice(0, 10);
const shiftDay = (date, offset) => day(new Date(Date.parse(date) + offset * dayMs));
const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && day(new Date(value)) === value;
const isCount = value => Number.isSafeInteger(value) && value >= 0;
const isVersion = value => typeof value === 'string' && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(value);

const sources = {
  npmDownloads: { name: 'npm Downloads API', url: npmApi + '/range/last-month/' + packageName },
  npmVersion: { name: 'npm Registry', url: registry },
  github: { name: 'GitHub REST API', url: repo },
  website: { name: 'Google Analytics 4 Data API', url: 'https://developers.google.com/analytics/devguides/reporting/data/v1' }
};

async function getJson(url, options = {}, fetcher = fetch) {
  const response = await fetcher(url, {
    ...options, redirect: 'error', signal: AbortSignal.timeout(12000)
  });
  assert(response.ok, `HTTP ${response.status}`);
  return response.json();
}

async function readVersion(fetcher) {
  const data = await getJson(registry, { headers: { Accept: 'application/json' } }, fetcher);
  const version = data['dist-tags']?.latest;
  const firstPublished = data.time?.created?.slice(0, 10);
  assert(data.name === packageName && isVersion(version) && isDay(firstPublished), 'Invalid npm package metadata');
  return { version, firstPublished };
}

async function readDownloads(firstPublished, today, fetcher) {
  const data = await getJson(sources.npmDownloads.url, {}, fetcher);
  const { end, downloads } = data;
  assert(data.package === packageName && isDay(end) && end < today && end >= firstPublished
    && data.start === shiftDay(end, -29) && Array.isArray(downloads) && downloads.length === 30
    && downloads.every((row, i) => isCount(row?.downloads) && row.day === shiftDay(data.start, i)),
  'Incomplete npm daily data');
  const sum = rows => rows.reduce((total, row) => total + row.downloads, 0);
  const window = length => ({
    count: sum(downloads.slice(-length)),
    start: shiftDay(end, 1 - length),
    end
  });
  let total = sum(downloads.filter(row => row.day >= firstPublished));
  // Small exact ranges avoid the npm API's maximum range and reject silent truncation.
  for (let start = firstPublished; start < data.start;) {
    const last = [shiftDay(start, 364), shiftDay(data.start, -1)].sort()[0];
    const part = await getJson(`${npmApi}/point/${start}:${last}/${packageName}`, {}, fetcher);
    assert(part.package === packageName && part.start === start && part.end === last
      && isCount(part.downloads), 'Incomplete npm lifetime data');
    total += part.downloads;
    start = shiftDay(last, 1);
  }
  assert(isCount(total), 'Invalid npm lifetime count');
  return {
    daily: window(1), weekly: window(7), monthly: window(30),
    total: { count: total, start: firstPublished, end },
    timeZone: 'UTC'
  };
}

async function readGitHub(token, fetcher) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const data = await getJson(repo, { headers }, fetcher);
  const counts = {
    stars: data.stargazers_count,
    forks: data.forks_count,
    subscribers: data.subscribers_count,
    openIssuesAndPullRequests: data.open_issues_count
  };
  assert(data.full_name === 'ankit-kumar-khandelwal/tracernest-logger'
    && Object.values(counts).every(isCount), 'Invalid GitHub repository data');
  return counts;
}

async function readWebsite(propertyId, token, timeZone, now, fetcher) {
  assert(/^\d+$/.test(propertyId || '') && token && timeZone, 'Analytics credentials are unavailable');
  const formatter = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  const localDay = `${parts.year}-${parts.month}-${parts.day}`;
  const start = shiftDay(localDay, -9);
  const end = shiftDay(localDay, -3);
  const data = await getJson(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dateRanges: [{ startDate: start, endDate: end }],
      metrics: [{ name: 'activeUsers' }],
      dimensionFilter: { filter: { fieldName: 'hostName', stringFilter: {
        matchType: 'EXACT', value: new URL(site).hostname
      } } }
    })
  }, fetcher);
  const raw = data.rows?.[0]?.metricValues?.[0]?.value;
  const reportedZone = data.metadata?.timeZone;
  assert(reportedZone && !data.metadata.subjectToThresholding && !data.metadata.samplingMetadatas?.some(
    sample => sample.samplesReadCount !== sample.samplingSpaceSize) && data.rowCount === 1
    && new Intl.DateTimeFormat('en', { timeZone: reportedZone }).resolvedOptions().timeZone === formatter.resolvedOptions().timeZone
    && data.metricHeaders?.[0]?.name === 'activeUsers' && /^\d+$/.test(raw || '')
    && isCount(Number(raw)), 'Analytics did not return a publishable aggregate');
  return { activeUsers: Number(raw), start, end, timeZone: reportedZone };
}

module.exports = {
  site, packageName, sources, dayMs, day, shiftDay, isDay, isCount, isVersion,
  getJson, readVersion, readDownloads, readGitHub, readWebsite
};
