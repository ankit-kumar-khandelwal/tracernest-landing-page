const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { isDeepStrictEqual } = require('node:util');

const origin = 'https://tracernest.info';
const manifestUrl = origin + '/funding.json';
const verificationPath = '/.well-known/funding-manifest-urls';
const verificationUrl = origin + verificationPath;
const repositorySlug = 'ankit-kumar-khandelwal/tracernest-logger';
const repositoryUrl = 'https://github.com/' + repositorySlug;
const repositoryProofUrl = repositoryUrl + '/blob/main' + verificationPath;
const repositoryProofRawUrl = 'https://raw.githubusercontent.com/' + repositorySlug + '/main' + verificationPath;
const schemaUrl = 'https://fundingjson.org/schema/v1.1.0.json';

function validatePublicData(value) {
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      assert(!/phone|password|credential|secret|token|private.?key|account.?number|routing.?number|card.?number|iban|swift|ifsc/i.test(key),
        'Potential private contact, credential, or payment field in funding.json');
      validatePublicData(entry);
    }
  }
  if (typeof value === 'string') {
    const privateDataPatterns = [
      /(?<![\w.])\+?(?:\(\d{2,4}\)[ .-]?)?\d(?:[ .()-]?\d){9,14}(?!\d)/,
      /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:gh[pousr]_[\w]+|github_pat_[\w]+|(?:AKIA|ASIA)[A-Z0-9]{16}|(?:sk|rk)_(?:live|test)_[\w]+)\b/,
      /\b(?:password|api[ _-]?key|access[ _-]?token|bank account|account number|routing number|card number|cvv|iban|swift|ifsc)\s*[:=]/i,
      /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){11,30}\b/
    ];
    assert(!privateDataPatterns.some(pattern => pattern.test(value)),
      'Potential private contact, credential, or payment data in funding.json');
  }
}

function validateBudget(plan) {
  if (plan.amount === 0) return;

  const description = plan.description || '';
  const amountPattern = '(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\\.[0-9]{1,2})?';
  const toMinorUnits = amount => BigInt(amount.replaceAll(',', '').split('.')[0]) * 100n
    + BigInt((amount.split('.')[1] || '').padEnd(2, '0'));
  const amount = String(plan.amount);
  assert(new RegExp(`^${amountPattern}$`).test(amount), `Invalid requested amount for ${plan.guid}`);

  const request = new RegExp(`\\bseeks ([A-Z]{3}) (${amountPattern}) (?:in funding|to support)\\b`).exec(description);
  assert(request && request[1] === plan.currency && toMinorUnits(request[2]) === toMinorUnits(amount),
    `The requested amount in the description must match amount and currency for ${plan.guid}`);

  const budget = /(?:^|\n)Proposed funding allocation:\s*\n([^\n]+(?:\n[^\n]+)*)/.exec(description);
  const inlineBudget = /(?:^|\.\s+)Budget: ([^\n]+?\))\.(?:\s|$)/.exec(description);
  assert(budget || inlineBudget, `Missing proposed funding allocation for ${plan.guid}`);
  const lines = budget ? budget[1].split('\n') : inlineBudget[1].split(/(?<=\)), (?:and )?/);
  const linePattern = budget
    ? new RegExp(`^- .+: ([A-Z]{3}) (${amountPattern})\\.$`)
    : new RegExp(`^[^()]+ \\((?:([A-Z]{3}) )?(${amountPattern})\\)$`);
  let total = 0n;
  for (const line of lines) {
    const allocation = linePattern.exec(line);
    assert(allocation && (allocation[1] ?? plan.currency) === plan.currency, `Invalid allocation line for ${plan.guid}`);
    total += toMinorUnits(allocation[2]);
  }
  assert(total === toMinorUnits(amount), `Budget allocation must total the requested amount for ${plan.guid}`);
}

function validateManifest(manifest) {
  assert.equal(manifest.$schema, schemaUrl);
  assert.equal(manifest.entity.webpageUrl.wellKnown, verificationUrl);
  assert.equal(new URL(manifest.entity.webpageUrl.url).origin, origin);
  for (const project of manifest.projects) {
    if (new URL(project.webpageUrl.url).origin === origin) {
      assert.equal(project.webpageUrl.wellKnown, verificationUrl);
    }
    if (project.guid === 'tracernest') {
      assert.equal(project.repositoryUrl.url, repositoryUrl);
      assert.equal(project.repositoryUrl.wellKnown, repositoryProofUrl);
    }
  }
  validatePublicData(manifest);

  const { channels, plans } = manifest.funding;
  const guids = new Set();
  for (const { guid } of [...manifest.projects, ...channels, ...plans]) {
    assert(/^[a-z0-9-]{1,32}$/.test(guid) && !guids.has(guid), 'Invalid or duplicate funding GUID');
    guids.add(guid);
  }
  const channelGuids = new Set(channels.map(channel => channel.guid));
  for (const channel of channels) {
    let address;
    try {
      address = new URL(channel.address);
    } catch {
      throw new Error('Funding channel addresses must be public HTTPS payment pages');
    }
    assert(address.protocol === 'https:' && !address.username && !address.password && !address.search && !address.hash,
      'Funding channel addresses must be public HTTPS payment pages without credentials or parameters');
  }
  for (const plan of plans) {
    assert(plan.channels.length > 0 && new Set(plan.channels).size === plan.channels.length
      && plan.channels.every(guid => channelGuids.has(guid)), `Missing, duplicate, or unknown channel for ${plan.guid}`);
    validateBudget(plan);
  }
}

function validateVerification(text) {
  assert(text === manifestUrl || text === manifestUrl + '\n' || text === manifestUrl + '\r\n',
    'The well-known file must contain only the canonical manifest URL on a single line');
}

async function fetchEndpoint(url, contentType, validateBody) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, `${url} must return HTTP 200 directly`);
  validateBody(await response.text());
  assert.equal(response.headers.get('content-type')?.split(';')[0].trim().toLowerCase(), contentType,
    `${url} must return Content-Type: ${contentType}`);
  console.log(`Verified ${url}`);
}

async function main() {
  const target = process.argv[2] || '.';
  if (target === '--live') {
    const expected = JSON.parse(await readFile('funding.json', 'utf8'));
    const checks = await Promise.allSettled([
      fetchEndpoint(manifestUrl, 'application/json', body => {
        assert(isDeepStrictEqual(JSON.parse(body), expected), 'The published manifest differs from funding.json');
      }),
      fetchEndpoint(verificationUrl, 'text/plain', validateVerification),
      fetchEndpoint(repositoryProofRawUrl, 'text/plain', validateVerification)
    ]);
    for (const result of checks) {
      if (result.status === 'rejected') {
        console.error(result.reason.message);
        process.exitCode = 1;
      }
    }
    return;
  }

  const manifest = JSON.parse(await readFile(join(target, 'funding.json'), 'utf8'));
  const schemaFile = process.argv[3];
  if (schemaFile) {
    const Ajv = require('ajv');
    const schema = JSON.parse(await readFile(schemaFile, 'utf8'));
    const validate = new Ajv({ allErrors: true }).compile(schema);
    if (!validate(manifest)) {
      throw new Error(validate.errors.map(error => `${error.instancePath || '/'} ${error.message}`).join('\n'));
    }
    console.log(`Passed the official Funding JSON schema (${schemaUrl}).`);
  }
  validateManifest(manifest);
  validateVerification(await readFile(join(target, verificationPath), 'utf8'));
  await readFile(join(target, '.nojekyll'));
  assert.equal((await readFile(join(target, 'CNAME'), 'utf8')).trim(), new URL(origin).hostname);
  console.log('Validated the funding manifest, GUIDs, channel references, budget, privacy checks, and Pages files.');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
