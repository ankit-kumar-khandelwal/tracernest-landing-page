/**
 * TracerNest Official Web Engine & Errsole Interactive Demo Simulator
 * Modern Minimalist Edition (Light & Dark Mode Support)
 * Dynamic Version & NPM Metrics Engine
 * Author: Ankit Khandelwal <ankit@tracernest.online>
 * GitHub: https://github.com/ankit-kumar-khandelwal/tracernest-logger
 * LinkedIn: https://www.linkedin.com/in/ankit-khandelwal-3068a9194/
 */

(function () {
  'use strict';

  // SVG Icons Pool for UI
  const SVG_ICONS = {
    pause: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>',
    play: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>',
    lock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
    key: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>'
  };

  // State Management
  const state = {
    isStreaming: true,
    streamTimer: null,
    filterLevel: 'ALL',
    searchQuery: '',
    isRegex: false,
    selectedLog: null,
    isDecrypted: false,
    logs: []
  };

  // Sample Pool for Realistic Microservice Telemetry
  const SAMPLE_LOG_TEMPLATES = [
    {
      level: 'INFO',
      status: 200,
      method: 'GET',
      route: '/api/v1/auth/session',
      msg: 'Session token verified successfully (Bearer jwt)',
      payload: { userId: 'usr_849204', role: 'admin', ip: '192.168.1.104', ua: 'Mozilla/5.0' },
      stack: null,
      latency: '8ms'
    },
    {
      level: 'HTTP',
      status: 200,
      method: 'POST',
      route: '/api/v1/checkout/intent',
      msg: 'Stripe payment intent created ($149.00 USD)',
      payload: { cartId: 'crt_99302', currency: 'usd', amount: 14900, customerEmail: 'customer@enterprise.io' },
      stack: null,
      latency: '45ms'
    },
    {
      level: 'WARN',
      status: 429,
      method: 'POST',
      route: '/api/v1/search/query',
      msg: 'Rate limit approaching threshold (95/100 requests in 60s)',
      payload: { clientIp: '198.51.100.42', apiKeyPrefix: 'pk_live_***', quotaRemaining: 5 },
      stack: null,
      latency: '12ms'
    },
    {
      level: 'ERROR',
      status: 500,
      method: 'POST',
      route: '/api/v1/orders/dispatch',
      msg: 'Database deadlock detected: Transaction [Tx_4920] rolled back',
      payload: { orderId: 'ord_882041', itemsCount: 4, shippingPostal: '94103', warehouseId: 'wh_west_1' },
      stack: 'Error: ER_LOCK_DEADLOCK: Deadlock found when trying to get lock; try restarting transaction\n    at Packet.asError (/app/node_modules/mysql2/lib/packets/packet.js:728:17)\n    at Query.execute (/app/src/services/OrderDispatcher.ts:142:11)\n    at async dispatchOrder (/app/src/controllers/OrderController.ts:58:9)\n    at async Layer.handle [as handle_request] (/app/src/routes/api.ts:24:5)',
      latency: '185ms'
    },
    {
      level: 'HTTP',
      status: 201,
      method: 'PUT',
      route: '/api/v1/users/profile',
      msg: 'User profile preferences updated',
      payload: { userId: 'usr_849204', timezone: 'America/Los_Angeles', notifications: { email: true, sms: false } },
      stack: null,
      latency: '22ms'
    },
    {
      level: 'WARN',
      status: 404,
      method: 'GET',
      route: '/assets/images/avatar-default.webp',
      msg: 'Static asset not found in storage bucket',
      payload: { cdnEdge: 'us-west-edge-1', cacheHit: false },
      stack: null,
      latency: '14ms'
    },
    {
      level: 'ERROR',
      status: 502,
      method: 'POST',
      route: '/api/v1/integrations/webhook',
      msg: 'Upstream gateway timeout: Partner webhook failed to respond within 5000ms',
      payload: { webhookUrl: 'https://partner.webhook.com/v2/events', retryAttempt: 3, timeoutMs: 5000 },
      stack: 'GatewayTimeoutError: ETIMEDOUT connect 203.0.113.195:443\n    at ClientRequest.<anonymous> (/app/src/services/WebhookClient.ts:98:14)\n    at Object.onceWrapper (node:events:628:26)\n    at ClientRequest.emit (node:events:514:28)\n    at TLSSocket.socketErrorListener (node:_http_client:501:9)',
      latency: '5002ms'
    },
    {
      level: 'INFO',
      status: 200,
      method: 'GET',
      route: '/tracernest/api/telemetry',
      msg: 'Telemetry flight recorder flushed 120 buffer chunks to MySQL pool',
      payload: { engine: 'MySQL 8.0 Pool', recordsCount: 120, latencyP99: '4.2ms' },
      stack: null,
      latency: '4ms'
    }
  ];

  // DOM Elements
  const logStreamList = document.getElementById('log-stream-list');
  const logCountEl = document.getElementById('log-count');
  const streamStatusEl = document.getElementById('stream-status');
  const btnToggleStream = document.getElementById('btn-toggle-stream');
  const streamIconContainer = document.getElementById('stream-icon-container');
  const streamText = document.getElementById('stream-text');
  const btnSimulateError = document.getElementById('btn-simulate-error');
  const btnSimulateHttp = document.getElementById('btn-simulate-http');
  const btnClearLogs = document.getElementById('btn-clear-logs');
  const filterPills = document.getElementById('filter-pills');
  const searchInput = document.getElementById('log-search-input');
  const regexToggleBtn = document.getElementById('regex-toggle');

  // Modal Elements
  const logModal = document.getElementById('log-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnModalDismiss = document.getElementById('btn-modal-dismiss');
  const modalLevel = document.getElementById('modal-level');
  const modalTitle = document.getElementById('modal-title');
  const modalTime = document.getElementById('modal-time');
  const modalRoute = document.getElementById('modal-route');
  const modalStatus = document.getElementById('modal-status');
  const modalLatency = document.getElementById('modal-latency');
  const modalIp = document.getElementById('modal-ip');
  const modalMemory = document.getElementById('modal-memory');
  const modalPayloadCode = document.getElementById('modal-payload-code');
  const modalStackCode = document.getElementById('modal-stack-code');
  const modalStackSection = document.getElementById('modal-stack-section');
  const btnToggleDecrypt = document.getElementById('btn-toggle-decrypt');
  const encryptionLabel = document.getElementById('encryption-label');

  const copyInstallBtn = document.getElementById('copy-install-btn');
  const btnCopyEmail = document.getElementById('btn-copy-email');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const contributorsGrid = document.getElementById('contributors-grid');
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const navLinks = document.getElementById('nav-links');
  const mobileBackdrop = document.getElementById('mobile-backdrop');

  // Helper: Format Time
  function formatTime(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, '0')}`;
  }

  // Simulated AES-256-GCM Ciphertext Generator
  function generateAesCiphertext(jsonObj) {
    const raw = JSON.stringify(jsonObj);
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = ((hash << 5) - hash) + raw.charCodeAt(i);
      hash |= 0;
    }
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    return {
      _vault: "TRACERNEST_AES_256_GCM",
      cipher: `aes-256-gcm:c98f${hex}71b9...[${raw.length * 2} bytes ciphertext]`,
      iv: "e3b0c44298fc1c149afbf4c8",
      authTag: `8f9b${hex.slice(0, 4)}e412...`,
      storage: "MySQL Persistent DB (Zero Plaintext at Rest)"
    };
  }

  // Generate a Log Record
  function createLogRecord(template) {
    const now = new Date();
    const id = 'log_' + Math.random().toString(36).substring(2, 9);
    return {
      id: id,
      time: formatTime(now),
      timestamp: now.toISOString(),
      level: template.level,
      status: template.status,
      method: template.method,
      route: template.route,
      msg: template.msg,
      payload: template.payload,
      stack: template.stack,
      latency: template.latency,
      ip: '192.168.1.' + Math.floor(Math.random() * 200 + 10),
      memory: `${(16 + Math.random() * 4).toFixed(1)} MB`
    };
  }

  // Render Log Rows with Security Escaping
  function renderLogs() {
    logStreamList.innerHTML = '';

    const filtered = state.logs.filter((log) => {
      // Level Filter
      if (state.filterLevel !== 'ALL' && log.level !== state.filterLevel) {
        return false;
      }

      // Search Query Filter
      if (state.searchQuery.trim() !== '') {
        const query = state.searchQuery.trim();
        if (state.isRegex) {
          try {
            const rx = new RegExp(query, 'i');
            return rx.test(log.msg) || rx.test(log.route) || rx.test(String(log.status)) || rx.test(log.level);
          } catch (e) {
            return false;
          }
        } else {
          const lower = query.toLowerCase();
          return (
            log.msg.toLowerCase().includes(lower) ||
            log.route.toLowerCase().includes(lower) ||
            String(log.status).includes(lower) ||
            log.level.toLowerCase().includes(lower)
          );
        }
      }

      return true;
    });

    if (filtered.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-state';
      emptyDiv.textContent = 'No telemetry logs match current filter criteria.';
      logStreamList.appendChild(emptyDiv);
      return;
    }

    filtered.forEach((log) => {
      const row = document.createElement('div');
      row.className = 'log-row';
      row.dataset.id = log.id;

      // Time Column
      const timeCol = document.createElement('div');
      timeCol.className = 'col-time';
      timeCol.textContent = log.time;

      // Level Column
      const levelCol = document.createElement('div');
      levelCol.className = 'col-level';
      const levelTag = document.createElement('span');
      levelTag.className = `level-tag ${log.level.toLowerCase()}`;
      levelTag.textContent = log.level;
      levelCol.appendChild(levelTag);

      // Status Column
      const statusCol = document.createElement('div');
      statusCol.className = 'col-status';
      const statusTag = document.createElement('span');
      const statusGroup = log.status >= 500 ? 's5xx' : (log.status >= 400 ? 's4xx' : 's2xx');
      statusTag.className = `status-tag ${statusGroup}`;
      statusTag.textContent = String(log.status);
      statusCol.appendChild(statusTag);

      // Method / Route Column
      const methodCol = document.createElement('div');
      methodCol.className = 'col-method';
      methodCol.textContent = `${log.method} ${log.route}`;

      // Message Column
      const msgCol = document.createElement('div');
      msgCol.className = 'col-msg';
      msgCol.textContent = log.msg;

      // Inspect Button Column
      const actionCol = document.createElement('div');
      actionCol.className = 'col-action';
      const inspectBtn = document.createElement('button');
      inspectBtn.className = 'inspect-btn';
      inspectBtn.textContent = 'Inspect';
      inspectBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLogModal(log);
      });
      actionCol.appendChild(inspectBtn);

      row.appendChild(timeCol);
      row.appendChild(levelCol);
      row.appendChild(statusCol);
      row.appendChild(methodCol);
      row.appendChild(msgCol);
      row.appendChild(actionCol);

      row.addEventListener('click', () => {
        openLogModal(log);
      });

      logStreamList.appendChild(row);
    });

    updateCounters();
  }

  // Update Counters & Badges
  function updateCounters() {
    if (logCountEl) logCountEl.textContent = state.logs.length;
    const badgeAll = document.getElementById('badge-all');
    if (badgeAll) badgeAll.textContent = state.logs.length;

    const counts = { ERROR: 0, WARN: 0, HTTP: 0, INFO: 0 };
    state.logs.forEach((l) => {
      if (counts[l.level] !== undefined) counts[l.level]++;
    });

    const badgeErr = document.getElementById('badge-error');
    if (badgeErr) badgeErr.textContent = counts.ERROR;
    const badgeWarn = document.getElementById('badge-warn');
    if (badgeWarn) badgeWarn.textContent = counts.WARN;
    const badgeHttp = document.getElementById('badge-http');
    if (badgeHttp) badgeHttp.textContent = counts.HTTP;
    const badgeInfo = document.getElementById('badge-info');
    if (badgeInfo) badgeInfo.textContent = counts.INFO;
  }

  // Add a Log Entry
  function pushLog(log, animate = true) {
    state.logs.unshift(log);
    if (state.logs.length > 150) {
      state.logs.pop(); // Keep memory lean
    }
    renderLogs();

    if (animate && logStreamList) {
      const firstRow = logStreamList.querySelector('.log-row');
      if (firstRow && firstRow.classList) {
        firstRow.classList.add('highlight-new');
      }
    }
  }

  // Open Inspector Modal
  function openLogModal(log) {
    state.selectedLog = log;
    state.isDecrypted = false;

    modalLevel.textContent = log.level;
    modalLevel.className = `modal-level-badge level-tag ${log.level.toLowerCase()}`;
    modalTitle.textContent = `${log.method} ${log.route} (${log.status})`;
    modalTime.textContent = log.timestamp;
    modalRoute.textContent = `${log.method} ${log.route}`;
    modalStatus.textContent = `${log.status} ${log.status >= 500 ? 'Internal Error' : (log.status >= 400 ? 'Client Error' : 'OK')}`;
    modalLatency.textContent = log.latency;
    modalIp.textContent = log.ip;
    modalMemory.textContent = log.memory;

    updateModalPayloadView();

    if (log.stack) {
      modalStackSection.style.display = 'block';
      modalStackCode.textContent = log.stack;
    } else {
      modalStackSection.style.display = 'none';
    }

    logModal.style.display = 'flex';
  }

  function updateModalPayloadView() {
    if (!state.selectedLog) return;

    if (state.isDecrypted) {
      modalPayloadCode.textContent = JSON.stringify(state.selectedLog.payload, null, 2);
      modalPayloadCode.style.color = 'var(--teal-700)';
      modalPayloadCode.style.background = 'var(--teal-50)';
      encryptionLabel.innerHTML = 'Viewing: <strong style="color: var(--teal-700);">Decrypted Plaintext (In-Memory Only)</strong>';
      btnToggleDecrypt.innerHTML = SVG_ICONS.lock + '<span id="decrypt-btn-text">Lock Ciphertext</span>';
    } else {
      const encrypted = generateAesCiphertext(state.selectedLog.payload);
      modalPayloadCode.textContent = JSON.stringify(encrypted, null, 2);
      modalPayloadCode.style.color = 'var(--teal-600)';
      modalPayloadCode.style.background = 'var(--bg-subtle)';
      encryptionLabel.innerHTML = 'Viewing: <strong style="color: var(--teal-600);">Encrypted at Rest (AES-256-GCM)</strong>';
      btnToggleDecrypt.innerHTML = SVG_ICONS.key + '<span id="decrypt-btn-text">Decrypt Payload</span>';
    }
  }

  function closeModal() {
    logModal.style.display = 'none';
    state.selectedLog = null;
  }

  // Live Auto-Stream Engine
  function startStreaming() {
    state.isStreaming = true;
    streamStatusEl.textContent = 'LIVE STREAMING';
    streamText.textContent = 'Pause Stream';
    streamIconContainer.innerHTML = SVG_ICONS.pause;
    state.streamTimer = setInterval(() => {
      const randTemplate = SAMPLE_LOG_TEMPLATES[Math.floor(Math.random() * SAMPLE_LOG_TEMPLATES.length)];
      pushLog(createLogRecord(randTemplate), true);
    }, 2800);
  }

  function pauseStreaming() {
    state.isStreaming = false;
    streamStatusEl.textContent = 'STREAM PAUSED';
    streamText.textContent = 'Resume Stream';
    streamIconContainer.innerHTML = SVG_ICONS.play;
    if (state.streamTimer) {
      clearInterval(state.streamTimer);
      state.streamTimer = null;
    }
  }

  const npmPackage = 'tracernest-logger';
  const npmRegistry = 'https://registry.npmjs.org/' + npmPackage;
  const npmDownloads = 'https://api.npmjs.org/downloads';
  const npmRefreshInterval = 5 * 60 * 1000;
  const dayMs = 86400000;
  const versionSelector = '#nav-version, #npm-version, [data-npm-version], [data-dynamic-version]';
  const isNpmCount = value => Number.isSafeInteger(value) && value >= 0;
  const isNpmVersion = value => typeof value === 'string'
    && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(value);
  const shiftNpmDay = (day, offset) => new Date(Date.parse(day) + offset * dayMs).toISOString().slice(0, 10);
  const isNpmDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && shiftNpmDay(value, 0) === value;

  async function fetchNpmJson(url, signal) {
    const response = await fetch(url, { cache: 'no-cache', signal });
    if (!response.ok) throw new Error('npm request failed');
    return response.json();
  }

  function initNpmStats() {
    const totalCard = document.getElementById('npm-monthly');
    const reportStatus = document.getElementById('npm-report-status');
    const versionStatus = document.getElementById('npm-version-status');
    const versionNodes = document.querySelectorAll(versionSelector);
    if (!totalCard && !versionNodes.length) return;

    let lastStart = -Infinity;
    let pending;

    function refresh() {
      if (document.hidden || pending) return;
      lastStart = Date.now();
      const signal = AbortSignal.timeout(15000);
      let metadataRequest;
      const metadata = () => (metadataRequest ??= fetchNpmJson(npmRegistry, signal));

      const version = async () => {
        let latest;
        try {
          const data = await fetchNpmJson(npmRegistry + '/latest', signal);
          if (data.name === npmPackage && isNpmVersion(data.version)) latest = data.version;
        } catch {
          // Try the registry's package metadata if the latest endpoint fails.
        }
        if (!latest) {
          const data = await metadata();
          if (data.name === npmPackage) latest = data['dist-tags']?.latest;
        }
        if (!isNpmVersion(latest)) throw new Error('Invalid npm package version');
        versionNodes.forEach(el => {
          const format = el.getAttribute('data-version-format') || el.getAttribute('data-dynamic-version');
          el.textContent = format === 'bare' ? latest : 'v' + latest;
        });
        if (versionStatus) versionStatus.textContent = 'Latest Release';
      };

      pending = Promise.allSettled([
        versionNodes.length && version().catch(() => {
          if (versionStatus) versionStatus.textContent = 'Last Known Release';
        }),
        totalCard && fetchNpmStats(totalCard, metadata, signal).then(() => {
          showNpmReport(reportStatus, totalCard.dataset.reportEnd, false);
        }).catch(() => {
          showNpmReport(reportStatus, totalCard.dataset.reportEnd, true);
        })
      ]).finally(() => { pending = null; });
      return pending;
    }

    function refreshIfDue() {
      if (Date.now() - lastStart >= npmRefreshInterval) return refresh();
    }

    refresh();
    setInterval(refresh, npmRefreshInterval);
    document.addEventListener('visibilitychange', refreshIfDue);
    window.addEventListener('online', refresh);
    window.addEventListener('pageshow', event => {
      if (event.persisted) refreshIfDue();
    });
  }

  function showNpmReport(status, end, retained) {
    if (!status) return;
    if (!end) {
      status.textContent = 'npm download data unavailable. ';
      return;
    }
    const time = document.createElement('time');
    time.dateTime = end;
    time.textContent = end;
    status.replaceChildren(retained ? 'Last available npm download data through ' : 'npm reports downloads through ',
      time, ' UTC. ');
  }

  async function fetchNpmStats(totalCard, metadata, signal) {
    const { reportStart, reportEnd } = totalCard.dataset;
    const data = await fetchNpmJson(npmDownloads + '/range/last-month/' + npmPackage, signal);
    const { start, end, downloads } = data;
    const today = new Date().toISOString().slice(0, 10);
    if (data.package !== npmPackage || !isNpmDay(end) || end >= today || (reportEnd && end < reportEnd)
      || start !== shiftNpmDay(end, -29) || !Array.isArray(downloads) || downloads.length !== 30
      || !downloads.every((row, index) => isNpmCount(row?.downloads)
        && row.day === shiftNpmDay(start, index))) throw new Error('Incomplete npm daily data');

    let firstPublished = reportStart;
    if (!isNpmDay(firstPublished)) {
      const data = await metadata();
      if (data.name === npmPackage) firstPublished = data.time?.created?.slice(0, 10);
    }
    if (!isNpmDay(firstPublished) || firstPublished > end) throw new Error('Invalid npm publication date');

    const sum = rows => rows.reduce((total, row) => total + row.downloads, 0);
    let total = sum(downloads.filter(row => row.day >= firstPublished));
    // Use bounded, exact ranges so the lifetime count also works for older packages.
    for (let partStart = firstPublished; partStart < start;) {
      const partEnd = [shiftNpmDay(partStart, 364), shiftNpmDay(start, -1)].sort()[0];
      const part = await fetchNpmJson(npmDownloads + '/point/' + partStart + ':' + partEnd + '/' + npmPackage, signal);
      if (part.package !== npmPackage || part.start !== partStart || part.end !== partEnd
        || !isNpmCount(part.downloads)) throw new Error('Incomplete npm lifetime data');
      total += part.downloads;
      partStart = shiftNpmDay(partEnd, 1);
    }
    const daily = downloads.at(-1).downloads;
    const weekly = sum(downloads.slice(-7));
    if (![daily, weekly, total].every(isNpmCount) || total < weekly) throw new Error('Invalid npm totals');

    for (const [key, value] of Object.entries({ daily, weekly, monthly: total })) {
      document.querySelectorAll('#npm-' + key + ', [data-npm-' + key + ']').forEach(el => {
        el.textContent = value.toLocaleString('en-US');
      });
    }
    totalCard.dataset.reportStart = firstPublished;
    totalCard.dataset.reportEnd = end;
  }

  // Fetch GitHub Contributors dynamically with Lead Maintainer pinned and Join card appended
  async function fetchContributors() {
    if (!contributorsGrid) return;
    const repoUrl = 'https://api.github.com/repos/ankit-kumar-khandelwal/tracernest-logger/contributors';
    try {
      const res = await fetch(repoUrl);
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) return;

      const maintainerLogin = 'ankit-kumar-khandelwal';
      const maintainerItem = data.find((c) => c.login && c.login.toLowerCase() === maintainerLogin.toLowerCase());
      const others = data.filter((c) => !c.login || c.login.toLowerCase() !== maintainerLogin.toLowerCase());

      // Rebuild container
      contributorsGrid.innerHTML = '';

      // Lead Maintainer Card (Ankit Khandelwal)
      const leadCard = document.createElement('div');
      leadCard.className = 'contributor-card maintainer-card';
      leadCard.innerHTML = `
        <div class="contributor-avatar-wrap">
          <img src="${maintainerItem ? maintainerItem.avatar_url : 'https://avatars.githubusercontent.com/u/96085438?v=4'}" alt="Ankit Khandelwal" class="contributor-avatar" onerror="this.src='https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png'">
          <span class="maintainer-star-badge" title="Lead Maintainer">★</span>
        </div>
        <div class="contributor-meta">
          <h4>Ankit Khandelwal</h4>
          <span class="contributor-role">Creator &amp; Lead Maintainer</span>
          <span class="contributor-commits">${maintainerItem ? maintainerItem.contributions + ' commits' : 'Project Creator'}</span>
        </div>
        <a href="https://github.com/ankit-kumar-khandelwal" target="_blank" rel="noopener noreferrer" class="contributor-gh-link" title="View GitHub Profile">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
          <span>@ankit-kumar-khandelwal</span>
        </a>
      `;
      contributorsGrid.appendChild(leadCard);

      // Other Contributors
      others.forEach((c) => {
        if (!c.login || c.type === 'Bot') return;
        const card = document.createElement('div');
        card.className = 'contributor-card';
        card.innerHTML = `
          <div class="contributor-avatar-wrap">
            <img src="${c.avatar_url}" alt="${c.login}" class="contributor-avatar" onerror="this.src='https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png'">
          </div>
          <div class="contributor-meta">
            <h4>${c.login}</h4>
            <span class="contributor-role">Contributor</span>
            <span class="contributor-commits">${c.contributions} ${c.contributions === 1 ? 'commit' : 'commits'}</span>
          </div>
          <a href="${c.html_url}" target="_blank" rel="noopener noreferrer" class="contributor-gh-link" title="View GitHub Profile">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
            <span>@${c.login}</span>
          </a>
        `;
        contributorsGrid.appendChild(card);
      });

      // Join Contributor Invitation Card
      const joinCard = document.createElement('div');
      joinCard.className = 'contributor-card join-contributor-card';
      joinCard.innerHTML = `
        <div class="contributor-avatar-wrap">
          <div class="avatar-placeholder-dashed" title="Become a contributor">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </div>
        </div>
        <div class="contributor-meta">
          <h4>Your Name Here</h4>
          <span class="contributor-role">Future Contributor</span>
          <span class="contributor-commits">Submit your first PR</span>
        </div>
        <a href="contribute.html" class="contributor-gh-link join-link">
          <span>View Open Tracks &darr;</span>
        </a>
      `;
      contributorsGrid.appendChild(joinCard);
    } catch (e) {
      // Fallback is preserved in static HTML
    }
  }

  // Fetch Advisor Credits strictly from CREDITS.md on GitHub
  async function fetchCredits() {
    const creditsGrid = document.getElementById('credits-grid');
    if (!creditsGrid) return;

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function getInitials(name) {
      if (!name) return 'TN';
      const parts = name.trim().split(/\s+/).filter(Boolean);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function readProfile(value) {
      const text = value.trim();
      const markdownLink = text.match(/^\[[^\]]+\]\(\s*(<[^<>]+>|[^\s)]+)(?:\s+["'][^"']*["'])?\s*\)$/);
      const address = (markdownLink ? markdownLink[1] : text).replace(/^<([^<>]+)>$/, '$1');
      try {
        const url = new URL(address);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
      } catch {
        return null;
      }
    }

    // Credits must be fetched always from this file on GitHub not any other
    const CREDITS_URL = 'https://raw.githubusercontent.com/ankit-kumar-khandelwal/tracernest-logger/main/CREDITS.md';
    let raw = '';
    try {
      const res = await fetch(CREDITS_URL, { cache: 'no-cache' });
      if (res.ok) {
        raw = await res.text();
      }
    } catch (e) {
      console.warn('Failed to fetch CREDITS.md from GitHub:', e);
    }

    if (!raw) {
      // If network is offline and grid already has content, preserve it
      if (creditsGrid.querySelector('.credit-card')) return;
      creditsGrid.innerHTML = `
        <div class="credits-status">
          Advisors are credited directly in <a href="https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/CREDITS.md" target="_blank" rel="noopener noreferrer" style="color:var(--teal-400);text-decoration:underline;">CREDITS.md</a>.
        </div>`;
      return;
    }

    // Strip HTML comments to ignore draft or template entries
    const cleaned = raw.replace(/<!--[\s\S]*?-->/g, '');
    const sections = cleaned.split(/\r?\n(?=##\s+)/);
    const advisors = [];

    for (const sec of sections) {
      const trimmed = sec.trim();
      if (!trimmed.startsWith('##')) continue;
      const lines = trimmed.split(/\r?\n/);
      const name = lines[0].replace(/^##\s+/, '').trim();
      if (!name || name.toLowerCase().includes('advisor credits') || name.toLowerCase().includes('credits')) continue;

      let role = '';
      let focus = '';
      let quote = '';
      let profile = null;

      for (let i = 1; i < lines.length; i++) {
        const l = lines[i].trim();
        const mRole = l.match(/^\*\*Role:\*\*\s*(.*)$/i);
        if (mRole) role = mRole[1].trim();
        const mFocus = l.match(/^\*\*Focus:\*\*\s*(.*)$/i);
        if (mFocus) focus = mFocus[1].trim();
        const mQuote = l.match(/^\*\*Quote:\*\*\s*(.*)$/i);
        if (mQuote) quote = mQuote[1].trim();
        const mProf = l.match(/^\*\*Profile:\*\*\s*(.*)$/i);
        if (mProf) profile = readProfile(mProf[1]);
      }

      if (quote.startsWith('"') && quote.endsWith('"')) {
        quote = quote.slice(1, -1);
      }
      if (quote.startsWith('“') && quote.endsWith('”')) {
        quote = quote.slice(1, -1);
      }
      if (quote.startsWith('«') && quote.endsWith('»')) {
        quote = quote.slice(1, -1);
      }

      if (name && role && quote) {
        advisors.push({ name, role, focus, quote, profile });
      }
    }

    if (advisors.length === 0) {
      if (creditsGrid.querySelector('.credit-card')) return;
      creditsGrid.innerHTML = `
        <div class="credits-status">
          No advisor credits found in <a href="https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/CREDITS.md" target="_blank" rel="noopener noreferrer" style="color:var(--teal-400);text-decoration:underline;">CREDITS.md</a>.
        </div>`;
      return;
    }

    creditsGrid.innerHTML = '';
    advisors.forEach((adv) => {
      const card = document.createElement('div');
      card.className = 'credit-card';
      const initials = getInitials(adv.name);
      const focusTags = adv.focus.split(/,\s*(?:and\s+)?/i)
        .map(tag => tag.trim())
        .filter(Boolean)
        .map(tag => `<li>${escapeHtml(tag)}</li>`)
        .join('');
      const focusHtml = focusTags
        ? `<ul class="credit-focus-tags" role="list" aria-label="Focus areas">${focusTags}</ul>`
        : '';

      let profileHtml = '';
      if (adv.profile) {
        const hostname = adv.profile.hostname;
        const isLinkedIn = hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com');
        const profileLabel = isLinkedIn ? 'LinkedIn profile' : 'Profile';
        profileHtml = `
          <a href="${escapeHtml(adv.profile.href)}" target="_blank" rel="noopener noreferrer"
            class="btn-credit-linkedin credit-profile-link" title="${profileLabel}"
            aria-label="View ${escapeHtml(adv.name)}'s ${profileLabel}">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
              stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              ${isLinkedIn
                ? '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle>'
                : '<path d="M7 17 17 7M7 7h10v10"></path>'}
            </svg>
          </a>`;
      }
      card.innerHTML = `
        <div class="credit-card-top">
          <div class="credit-avatar" aria-hidden="true">${escapeHtml(initials)}</div>
          <div class="credit-person-info">
            <h3 class="credit-name">${escapeHtml(adv.name)}</h3>
            <div class="credit-role">${escapeHtml(adv.role)}</div>
          </div>
          ${profileHtml}
        </div>
        <p class="credit-quote">&ldquo;${escapeHtml(adv.quote)}&rdquo;</p>
        ${focusHtml}
      `;
      creditsGrid.appendChild(card);
    });
  }

  // Dark Mode Initialization and Toggle
  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    try {
      localStorage.setItem('tracernest-theme', nextTheme);
    } catch (e) {}
  }

  function initTheme() {
    try {
      const savedTheme = localStorage.getItem('tracernest-theme');
      if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    } catch (e) {}
  }

  // Prepopulate Initial Data for Demo Simulator
  function initInitialLogs() {
    if (typeof SAMPLE_LOG_TEMPLATES !== 'undefined' && Array.isArray(SAMPLE_LOG_TEMPLATES)) {
      SAMPLE_LOG_TEMPLATES.forEach((tpl) => {
        state.logs.push(createLogRecord(tpl));
      });
      renderLogs();
    }
  }

  // Setup Event Listeners
  function initEvents() {
    // Stream Toggle
    if (btnToggleStream) {
      btnToggleStream.addEventListener('click', () => {
        if (state.isStreaming) {
          pauseStreaming();
        } else {
          startStreaming();
        }
      });
    }

    // Simulate Error Button
    if (btnSimulateError) {
      btnSimulateError.addEventListener('click', () => {
        const errorTemplate = SAMPLE_LOG_TEMPLATES.find((t) => t.level === 'ERROR');
        pushLog(createLogRecord(errorTemplate), true);

        // Friendly community hint in live console
        if (!state.hasSimulatedCommunityHint) {
          state.hasSimulatedCommunityHint = true;
          setTimeout(() => {
            pushLog({
              id: 'star_' + Date.now().toString(36),
              timestamp: formatTime(new Date()),
              level: 'INFO',
              service: 'community',
              method: 'STAR',
              path: '/repos/ankit-kumar-khandelwal/tracernest-logger',
              statusCode: 200,
              duration: 0.2,
              ip: '127.0.0.1',
              memory: '0.0MB',
              payload: {
                message: "⭐ Zero-port telemetry captured! If TracerNest saves you debugging time, consider starring on GitHub & contributing!",
                repo: "https://github.com/ankit-kumar-khandelwal/tracernest-logger"
              },
              isNew: true
            }, false);
          }, 900);
        }
      });
    }

    // Simulate HTTP Button
    if (btnSimulateHttp) {
      btnSimulateHttp.addEventListener('click', () => {
        const httpTemplate = SAMPLE_LOG_TEMPLATES.find((t) => t.level === 'HTTP');
        pushLog(createLogRecord(httpTemplate), true);
      });
    }

    // Clear Logs
    if (btnClearLogs) {
      btnClearLogs.addEventListener('click', () => {
        state.logs = [];
        renderLogs();
      });
    }

    // Filter Pills
    if (filterPills) {
      filterPills.querySelectorAll('.filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          filterPills.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          state.filterLevel = btn.dataset.level;
          renderLogs();
        });
      });
    }

    // Search Input
    if (searchInput) {
      let debounceTimer;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          state.searchQuery = e.target.value;
          renderLogs();
        }, 150);
      });
    }

    // Regex Toggle
    if (regexToggleBtn) {
      regexToggleBtn.addEventListener('click', () => {
        state.isRegex = !state.isRegex;
        regexToggleBtn.classList.toggle('active', state.isRegex);
        renderLogs();
      });
    }

    // Decrypt Button
    if (btnToggleDecrypt) {
      btnToggleDecrypt.addEventListener('click', () => {
        state.isDecrypted = !state.isDecrypted;
        updateModalPayloadView();
      });
    }

    // Modal Close
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
    if (btnModalDismiss) btnModalDismiss.addEventListener('click', closeModal);
    if (logModal) {
      logModal.addEventListener('click', (e) => {
        if (e.target === logModal) closeModal();
      });
    }

    // Copy Install Command
    if (copyInstallBtn) {
      copyInstallBtn.addEventListener('click', () => {
        const textToCopy = 'npm install tracernest-logger';
        navigator.clipboard.writeText(textToCopy).then(() => {
          const span = copyInstallBtn.querySelector('span');
          const orig = span ? span.textContent : 'Copy';
          if (span) span.textContent = 'Copied!';
          copyInstallBtn.style.background = 'var(--teal-600)';
          copyInstallBtn.style.color = '#ffffff';
          copyInstallBtn.style.borderColor = 'var(--teal-600)';
          setTimeout(() => {
            if (span) span.textContent = orig;
            copyInstallBtn.style.background = '';
            copyInstallBtn.style.color = '';
            copyInstallBtn.style.borderColor = '';
          }, 2000);
        });
      });
    }

    document.querySelectorAll('[data-copy-snippet]').forEach((button) => {
      const code = button.closest('.quick-start-code').querySelector('pre code');
      const label = button.querySelector('span');
      let resetLabel;

      button.hidden = false;
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
          button.setAttribute('data-copied', '');
          label.textContent = 'Copied';
        } catch {
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(code);
          selection.removeAllRanges();
          selection.addRange(range);
          button.removeAttribute('data-copied');
          label.textContent = 'Copy manually';
        }

        clearTimeout(resetLabel);
        resetLabel = setTimeout(() => {
          button.removeAttribute('data-copied');
          label.textContent = 'Copy code';
        }, 2500);
      });
    });

    // Copy Email Buttons (handles multiple copy-email triggers across pages)
    document.querySelectorAll('.copy-email-mini-btn, #btn-copy-email').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const card = btn.closest('.contact-email-card');
        const mailLink = card ? card.querySelector('a[href^="mailto:"]') : null;
        const email =
          btn.getAttribute('data-email') ||
          (mailLink ? mailLink.textContent.trim() : 'ankit@tracernest.online');
        navigator.clipboard.writeText(email).then(() => {
          const span = btn.querySelector('span');
          const orig = span ? span.textContent : 'Copy';
          if (span) span.textContent = 'Copied!';
          btn.style.background = 'var(--teal-600)';
          btn.style.color = '#ffffff';
          btn.style.borderColor = 'var(--teal-600)';
          setTimeout(() => {
            if (span) span.textContent = orig;
            btn.style.background = '';
            btn.style.color = '';
            btn.style.borderColor = '';
          }, 2000);
        });
      });
    });

    function closeNavGroups() {
      navLinks?.querySelectorAll('.nav-group[open]').forEach(group => {
        group.open = false;
      });
    }

    function closeMobileMenu(restoreFocus = false) {
      closeNavGroups();
      if (!navLinks?.classList.contains('open')) return;

      if (mobileMenuToggle) {
        mobileMenuToggle.classList.remove('open');
        mobileMenuToggle.setAttribute('aria-expanded', 'false');
      }
      navLinks.classList.remove('open');
      if (mobileBackdrop) {
        mobileBackdrop.classList.remove('open');
      }
      document.body.style.overflow = '';
      if (restoreFocus) mobileMenuToggle?.focus();
    }

    function toggleMobileMenu() {
      const isOpen = navLinks && navLinks.classList.contains('open');
      if (isOpen) {
        closeMobileMenu();
      } else {
        if (mobileMenuToggle) {
          mobileMenuToggle.classList.add('open');
          mobileMenuToggle.setAttribute('aria-expanded', 'true');
        }
        if (navLinks) {
          navLinks.classList.add('open');
        }
        if (mobileBackdrop) {
          mobileBackdrop.classList.add('open');
        }
        document.body.style.overflow = 'hidden';
        const firstNavControl = navLinks?.querySelector(':scope > .nav-link-item, summary');
        firstNavControl?.focus();
      }
    }

    if (mobileMenuToggle) {
      mobileMenuToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMobileMenu();
      });
    }

    if (mobileBackdrop) {
      mobileBackdrop.addEventListener('click', () => closeMobileMenu(true));
    }

    navLinks?.addEventListener('click', event => {
      if (event.target.closest('a')) closeMobileMenu(true);
    });

    document.addEventListener('click', event => {
      if (!navLinks?.contains(event.target)) closeNavGroups();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openGroup = navLinks?.querySelector('.nav-group[open]');
        if (openGroup) {
          openGroup.open = false;
          openGroup.querySelector('summary').focus();
        } else if (navLinks?.classList.contains('open')) {
          closeMobileMenu(true);
        }
        if (logModal && logModal.style.display === 'flex') {
          closeModal();
        }
      }
    });

    window.addEventListener('resize', () => {
      if (!window.matchMedia('(max-width: 1140px)').matches && navLinks?.classList.contains('open')) closeMobileMenu();
    });

    // Theme Toggle Handler
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // Contact form replaced by direct communication channels & knowledge base
  }

  // Floating Star Toast Notification - Always loads on every reload/visit
  function initFloatingStarToast() {
    const toast = document.getElementById('floating-star-toast');
    const closeBtn = document.getElementById('toast-close-btn');
    const starBtn = document.getElementById('toast-star-btn');
    const reviewBtn = document.getElementById('toast-review-btn');
    const contributeBtn = document.getElementById('toast-contribute-btn');
    if (!toast) return;

    // Purge any past dismissal flag so it always loads on every reload/visit
    try {
      localStorage.removeItem('tracernest_star_toast_dismissed');
      sessionStorage.removeItem('tracernest_star_toast_dismissed');
    } catch (e) {}

    // Reset inline styling so CSS animation plays cleanly on every reload
    toast.style.opacity = '';
    toast.style.transform = '';
    toast.style.transition = '';

    // Always display toast whenever site loads or reloads (snappy 1.5s entrance)
    setTimeout(() => {
      toast.style.display = 'block';
    }, 1500);

    function dismissToast() {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(() => {
        toast.style.display = 'none';
      }, 250);
      // Intentionally do NOT persist dismissal in localStorage so it always reappears on reload
    }

    if (closeBtn) closeBtn.addEventListener('click', dismissToast);
    if (reviewBtn) {
      reviewBtn.addEventListener('click', () => {
        setTimeout(dismissToast, 1200);
      });
    }
    if (starBtn) {
      starBtn.addEventListener('click', () => {
        setTimeout(dismissToast, 1200);
      });
    }
    if (contributeBtn) {
      contributeBtn.addEventListener('click', () => {
        setTimeout(dismissToast, 600);
      });
    }
  }

  // Article text from BLOGS.md for full-text search and the legacy hash reader.
  const DEFAULT_BLOG_ARTICLES = [
    {
      "title": "TracerNest v2.1.9 Release Notes and Upgrade Guide",
      "slug": "tracernest-2-1-9-release-guide",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "4 min read",
      "tags": [
        "Releases",
        "Node.js",
        "Laravel",
        "Go",
        "Python",
        "Security"
      ],
      "summary": "See what changed in TracerNest v2.1.9 for Laravel strict CSP, administrator recovery, safe SQLite reopen, and the Go and Python guides.",
      "content": "### Choose your runtime\n\nTracerNest mounts its dashboard at a path such as `/tracernest` on your existing application port. Use the embedded dashboard for application logs, HTTP request and response inspection, live Server-Sent Events (SSE), and runtime diagnostics. Each first-party integration has zero additional runtime dependencies and defaults to a 5,000-entry buffer or retention limit, depending on its storage model.\n\n- **Node.js 22.5+** supports Express, Fastify, NestJS, and native HTTP. Node.js defaults to encrypted SQLite WAL and also supports MySQL, PostgreSQL, and TimescaleDB. [Node.js getting started guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/getting-started.md)\n- **Laravel 13, 12, and 11** use the native middleware and Monolog 3 handler. Use Laravel-managed MySQL, SQLite, or PostgreSQL, or ship events by HTTP. [Laravel integration guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/laravel.md)\n- **Go 1.21+** uses `NewServer(...).Middleware(mux)` and a `log/slog` handler. The embedded dashboard reads from an in-process ring buffer. [Go integration guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/go.md)\n- **Python 3.9+** uses `TracerNestApp` for WSGI, ASGI, or the standard-library HTTP server. Wire up application logs with `TracerNestHandler`. The embedded dashboard reads from an in-process ring buffer. [Python integration guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/python.md)\n\n### Install TracerNest\n\n```bash\n# Node.js\nnpm install tracernest-logger@2.1.9\n\n# Laravel (Composer)\ncomposer require tracernest/tracernest-logger\n\n# Go\ngo get github.com/ankit-kumar-khandelwal/tracernest-logger/integrations/go/v2@v2.1.9\n\n# Python (release wheel)\npython -m pip install https://github.com/ankit-kumar-khandelwal/tracernest-logger/releases/download/integrations%2Fpython%2Fv2.1.9/tracernest_logger-2.1.9-py3-none-any.whl\n```\n\n### Laravel dashboard support for strict CSP\n\nThe Laravel dashboard serves CSS through a same-origin `GET /dashboard.css` route under the dashboard mount path, handled by `TracerNestController::dashboardCss()`. The HTML now loads `<basePath>/dashboard.css?v=2.1.9` through a stylesheet link, which works with `style-src 'self'`.\n\nThe controller forwards the script nonce from `Vite::cspNonce()` and supplies default `Content-Security-Policy` headers for dashboard HTML. `TracerNestMiddleware::ensureDashboardCsp()` harmonizes headers from outer Laravel CSP middleware on those dashboard HTML responses.\n\nIf you installed the Laravel integration with npm, update the package and run `npx tracernest-install-laravel --force` to refresh the published routes, controller, middleware, and dashboard. Review local edits before replacing the published files. [Laravel setup](laravel-logging-dashboard.html#setup)\n\n### Recover a Node.js administrator account\n\nRun `npx tracernest-reset-admin` for interactive recovery. The command uses `resetOrCreateAdmin()`, which can create an administrator even if the existing `users` table is empty.\n\n- `--username` and `--password` set credentials explicitly. `--random` generates a temporary password.\n- `--keep-users` preserves the other users. `--clear` and its alias `--reset-all` remove existing users and sessions before provisioning the administrator.\n- `--yes` skips the interactive confirmation. Reserve `--clear` or `--reset-all` for an intentional reset of all accounts and sessions.\n\n### SQLite reopen and remote write fixes\n\nOn reopen, the SQL store only considers restoring a companion `.sql` dump when the SQLite database file is absent (`!sqliteExists`) and restore is enabled. Recovery uses `skipSqlRestore: true`. This preserves an existing database with an empty user table without reintroducing deleted users from an older dump. The command also awaits `flushPendingWrites()` for pending MySQL and PostgreSQL writes before closing.\n\n### Expanded Go and Python documentation\n\nThe release adds dedicated Go and Python documentation and expands their integration READMEs. The redesigned root README covers Node.js, Laravel PHP, Go, and Python.\n\n- **Go** [Go guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/go.md) · [Go integration README](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/integrations/go/README.md)\n- **Python** [Python guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/python.md) · [Python integration README](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/integrations/python/README.md)\n- **All supported runtimes** [Package README](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/README.md)\n\n### Inspect, stream, and retain logs\n\nUse the dashboard to inspect request and response bodies, monitor health and runtime metrics, and export logs as JSON, NDJSON, or CSV. Live streaming uses an authenticated SSE ticket. Where supported, set TTL rules for expiry, review operator actions in the audit trail, and use daily compressed NDJSON archives on Node.js. Usage telemetry in Node.js and Laravel is opt-in.\n\n### Review access and deployment\n\nThe dashboard offers four roles. **Admin** manages the system and users, **operator** can inspect and stream logs and manage retention, **auditor** can inspect logs and audit history, and **viewer** can read and stream logs. Browser sessions use signed HttpOnly cookies and default to a 30-minute idle timeout and a 24-hour absolute timeout. Logout revokes the active session, and password changes, role changes, or account deactivation invalidate prior sessions. Login attempts are throttled per IP and per account.\n\nUse the deployment guide when setting up the dashboard with Docker or Helm. [Changelog](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/CHANGELOG.md) · [Deployment guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/DEPLOYMENT.md)"
    },
    {
      "title": "Fastify Request Logging and a Self-Hosted Dashboard",
      "slug": "fastify-request-logging-dashboard",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Fastify",
        "Node.js",
        "HTTP Logging"
      ],
      "summary": "Mount TracerNest with the Fastify plugin, verify a request in the dashboard, and decide where Fastify's JSON logs should go.",
      "content": "### Register the dashboard in your Fastify app\n\nTracerNest's Fastify adapter uses the application listener. A request to `/tracernest` opens the dashboard on the same port as your API. This example assumes you already have Fastify in your project and are using Node.js 22.5 or later. [TracerNest release guide](tracernest-2-1-9-release-guide.html)\n\n```bash\nnpm install tracernest-logger\n```\n\nSave the following as `server.mjs`. Register the adapter at the root of your application so you can verify requests across the routes you want to monitor.\n\n```javascript\nimport Fastify from 'fastify';\nimport { TracerNestLogger, tracernestFastify } from 'tracernest-logger';\n\nconst app = Fastify({ logger: true });\nconst tracer = new TracerNestLogger({ path: '/tracernest' });\n\napp.register(tracernestFastify(tracer));\n\napp.get('/api/catalog', async request => {\n  request.log.info({ route: '/api/catalog' }, 'Catalog requested');\n  return { items: ['notebook', 'pencil'] };\n});\n\nawait app.listen({ host: '127.0.0.1', port: 3000 });\n```\n\n### Verify a real application request\n\nRun `node server.mjs` and open `http://127.0.0.1:3000/api/catalog`. Sign in to the dashboard at `http://127.0.0.1:3000/tracernest` and locate the request. Check the method, route, status code, and duration before relying on payload inspection.\n\nIf you have a larger app with nested plugins, repeat the check for one route from each relevant plugin. Fastify's plugin scope affects where hooks apply. A working dashboard URL and a captured API request are separate checks. [Fastify plugin reference](https://fastify.dev/docs/latest/Reference/Plugins/)\n\n### Keep one path for each application log\n\nFastify's structured logger and TracerNest's HTTP records answer different questions. The HTTP event tells you how the request completed. The application message records what the handler did. If you also connect a log stream to TracerNest, send a test message and count the copies before changing production output. Decide which log destinations need the message and how long each will keep it. [Pino, Winston, and TracerNest comparison](pino-vs-winston-vs-tracernest-comparison.html)"
    },
    {
      "title": "Go net/http Logging with slog and an Embedded Dashboard",
      "slug": "go-slog-net-http-dashboard",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Go",
        "HTTP Logging",
        "Observability"
      ],
      "summary": "Connect Go's slog logger and net/http router to one TracerNest dashboard, then decide when a process-local buffer is enough.",
      "content": "### Use the same server for your API and dashboard\n\nThe Go integration pairs a `log/slog` handler with HTTP middleware. The handler records application messages. The middleware sees HTTP requests that pass through the wrapped router. Both can use the same embedded TracerNest instance.\n\nFrom your Go module, install the v2 integration. The example uses Go 1.21 or later.\n\n```bash\ngo get github.com/ankit-kumar-khandelwal/tracernest-logger/integrations/go/v2@v2.1.9\n```\n\n```go\npackage main\n\nimport (\n    \"log\"\n    \"log/slog\"\n    \"net/http\"\n\n    tracernest \"github.com/ankit-kumar-khandelwal/tracernest-logger/integrations/go/v2\"\n)\n\nfunc main() {\n    dashboard := tracernest.NewServer(tracernest.ServerConfig{\n        BasePath: \"/tracernest\",\n    })\n    handler := dashboard.SlogHandler(\"catalog-api\")\n    defer handler.Close()\n\n    logger := slog.New(handler)\n    mux := http.NewServeMux()\n    mux.HandleFunc(\"/api/catalog\", func(w http.ResponseWriter, r *http.Request) {\n        logger.Info(\"catalog requested\", \"method\", r.Method)\n        w.WriteHeader(http.StatusNoContent)\n    })\n\n    if err := http.ListenAndServe(\"127.0.0.1:8080\", dashboard.Middleware(mux)); err != nil {\n        log.Print(err)\n    }\n}\n```\n\n### Check both kinds of events\n\nRun the application and call `http://127.0.0.1:8080/api/catalog`. Open `http://127.0.0.1:8080/tracernest`. Look for the `204` HTTP event and the separate `catalog requested` application message. If only the HTTP event appears, check which `slog.Logger` instance your handler uses. If only the message appears, check that the listener wraps the router with TracerNest middleware.\n\n### Account for process boundaries\n\nThe embedded Go dashboard reads from a process-local ring buffer with a default capacity of 5,000 entries. Each replica has its own history, and a process restart clears that history. This works for local debugging or inspecting a particular instance. Use the HTTP shipping option with a collector when operators need events from multiple replicas in one place. [Go integration setup](go-logging.html)"
    },
    {
      "title": "FastAPI Request Logging with Python Logging and TracerNest",
      "slug": "fastapi-request-logging-dashboard",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Python",
        "FastAPI",
        "HTTP Logging"
      ],
      "summary": "Wrap a FastAPI application with TracerNest ASGI middleware, add a standard-library logging handler, and verify both event sources.",
      "content": "### Wrap the ASGI application\n\nUse TracerNest on Python 3.9+ with an existing FastAPI and Uvicorn setup. Install the TracerNest wheel for the release used in this example. [Python integration setup](python-logging.html)\n\n```bash\npython -m pip install https://github.com/ankit-kumar-khandelwal/tracernest-logger/releases/download/integrations%2Fpython%2Fv2.1.9/tracernest_logger-2.1.9-py3-none-any.whl\n```\n\nSave this as `orders_api.py`. Define routes on the FastAPI object and hand Uvicorn the wrapped ASGI application.\n\n```python\nimport logging\n\nfrom fastapi import FastAPI\nfrom tracernest_handler import TracerNestHandler\nfrom tracernest_server import TracerNestApp\n\napi = FastAPI()\ntracer = TracerNestApp(base_path=\"/tracernest\")\n\nlogger = logging.getLogger(\"orders_api\")\nlogger.setLevel(logging.INFO)\nlogger.addHandler(TracerNestHandler(service=\"orders-api\", server=tracer))\n\n@api.get(\"/api/orders\")\ndef list_orders():\n    logger.info(\"orders list requested\")\n    return {\"orders\": []}\n\napp = tracer.asgi_middleware(api)\n```\n\n### Verify the request and application message\n\nStart the app with `python -m uvicorn orders_api:app --host 127.0.0.1 --port 8000`. Call `/api/orders`, then open `/tracernest` on port 8000. Confirm that the request and the message both appear. If the route works and the dashboard returns a 404, check that Uvicorn loaded `orders_api:app`. Use the wrapped ASGI application as the Uvicorn target so TracerNest can handle dashboard requests.\n\nIf the dashboard shows the request but misses the application message, check the logger name, the effective log level, and the handler attached to that logger. [FastAPI middleware documentation](https://fastapi.tiangolo.com/advanced/middleware/)\n\n### Plan for multiple workers\n\nThe local ring buffer belongs to the Python process. With multiple Uvicorn workers, one request can reach a different process from the next dashboard request. Use a single worker to verify the integration. When your service runs multiple workers or replicas and needs one shared history, follow the remote HTTP handler setup and verify that the collector receives records from each worker. [Python collector setup](python-logging.html#collector)"
    },
    {
      "title": "Redact Sensitive Headers and Payload Fields in Node.js Logs",
      "slug": "redact-sensitive-data-nodejs-logs",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Security",
        "Node.js",
        "Data Privacy",
        "Operations"
      ],
      "summary": "Configure request header and JSON field redaction in TracerNest, then verify the dashboard and exports using synthetic data.",
      "content": "### Choose what operators need to see\n\nA production request record is usually useful with a route, status code, duration, and correlation ID. Identify which routes require body inspection and which data would be inappropriate to collect. Payroll requests, file uploads, and account recovery are examples to review against your own data inventory.\n\nIn the Node.js integration, `sensitiveHeaders` adds header names, `sensitiveFieldKeys` adds JSON keys, and `excludeRoutes` removes selected routes from HTTP logging. `maxHttpBodyBytes` bounds how much body data the logger captures. A size limit controls capture volume. Redaction and exclusions control what can be retained. [TracerNest configuration reference](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/configuration.md)\n\n```javascript\nconst tracer = new TracerNestLogger({\n  path: '/tracernest',\n  sensitiveHeaders: ['x-partner-session'],\n  sensitiveFieldKeys: ['recoveryAnswer', 'payoutAccount'],\n  excludeRoutes: ['/api/documents/upload'],\n  maxHttpBodyBytes: 64 * 1024\n});\n```\n\n### Verify the outputs people actually use\n\nIn staging, send one request with dummy values in the configured header and fields. Use a different marker in the response body and another for ordinary metadata that operators should see. Check the request and response tabs, the live view, and a fresh export. If you archive logs, inspect a new archive as well. Confirm that the markers meant for redaction are masked and that the route excluded from capture yields no HTTP record.\n\nApplication code can still send values directly to stdout or another logger. Review free-text exceptions, query strings, and alternate log destinations separately. Use a narrowly scoped `customRedactionPatterns` rule for known formats and test it against benign messages too.\n\n### Handle records captured before the change\n\nReview existing records and copies if a field was captured before the redaction rule was deployed. Retention cleanup for the active store, archive expiry, and access to previously generated exports require separate checks. [Log retention and archives](nodejs-log-retention-ttl-archives.html) · [AES-256-GCM payload encryption](encrypt-application-logs-aes-256-gcm-nodejs.html)"
    },
    {
      "title": "Node.js Log Retention with TTL Rules and NDJSON Archives",
      "slug": "nodejs-log-retention-ttl-archives",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Databases",
        "Retention",
        "Operations"
      ],
      "summary": "Combine the buffer size, persisted log limit, TTL rules, and compressed archives to preserve the right amount of investigation history.",
      "content": "### Start with an event rate and an investigation window\n\nAt a steady 20 records per second, 5,000 records represent about four minutes of traffic. At two records per second, the same count represents about 42 minutes. Treat those numbers as estimates. Peak traffic, the mix of event types, and configured policies can make the history shorter.\n\nStart by measuring your record rate during the busiest investigation window. List which events are useful for the first response and which need longer review. If health checks are filling the store, decide whether to exclude them from HTTP logging or give them their own expiry rule.\n\n### Set capacity and expiry independently\n\nIn Node.js, `bufferSize` controls the in-process ring, while `maxPersistedLogs` bounds the SQL history. Both default to 5,000. A TTL rule makes matching entries eligible for expiration by age. The persisted record limit can remove a record before its TTL expires.\n\n```javascript\nconst tracer = new TracerNestLogger({\n  bufferSize: 5000,\n  maxPersistedLogs: 20000,\n  ttl: [\n    { name: 'Routine probe traffic', pattern: '/healthz', ttlSeconds: 300 },\n    { name: 'Application errors', level: 'error', ttlSeconds: 604800 }\n  ]\n});\n```\n\nThis example expresses a five-minute TTL for probe traffic and a seven-day TTL for error-level records. The persisted count can still shorten how much history is available. Test the rule match and cleanup behavior on your own sample events. [TracerNest configuration reference](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/configuration.md)\n\n### Account for each retained copy\n\nTracerNest's optional Node.js archiver can write daily compressed NDJSON. Record where that archive is stored and how old files are expired. Include database snapshots and exported files when reviewing access and retention. To test the full lifecycle, create a known set of staging records, verify which appear in the dashboard and archive, and check again after the configured cleanup runs. [Release guide](tracernest-2-1-9-release-guide.html)"
    },
    {
      "title": "Troubleshoot TracerNest Live Logs over Server-Sent Events",
      "slug": "troubleshoot-tracernest-live-logs-sse",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Streaming",
        "Infrastructure",
        "Troubleshooting",
        "Operations"
      ],
      "summary": "Separate capture failures, session problems, and proxy buffering when the dashboard's live log view stalls.",
      "content": "### Start with a request you can identify\n\nMake one staging request to an ordinary API route and record its route, timestamp, and status. Open the historical log view and look for it. If the event is missing there, start with middleware placement, route exclusions, or a service or worker mismatch. Verify that capture works before investigating the live stream.\n\nWhen the event appears in history, switch to the live view and make the request again. Check that the active filters allow that service and event type.\n\n### Look at the ticket and the stream separately\n\nTracerNest's live view first requests a stream ticket, then opens the Server-Sent Events connection. With the browser's Network panel open, reload the dashboard and inspect the requests under your configured dashboard path.\n\n- A ticket request that returns `401` points to an authentication issue. Sign in again and verify that the browser is using the expected dashboard origin and path.\n- A forbidden response calls for checking the account's streaming permission. Use a role with live-log access and open a fresh session after changing roles.\n- A stream request that stays pending can be operating normally. Inspect whether events arrive when you produce another matching request.\n\n### Check the proxy path with a controlled comparison\n\nIn an approved staging environment, compare the same request through the normal proxy path and against the application listener. If events are prompt at the app and arrive in batches through NGINX, test disabling response buffering on the stream location. If the stream closes after a repeatable idle interval, check the proxy read timeout and any load-balancer idle limit. NGINX measures its read timeout between successive upstream reads. Scope any buffering change to the stream route. [NGINX proxy module reference](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)\n\nRepeat the test after a session expires or a connection is interrupted. A useful result is a fresh authorized connection and new events after the dashboard reconnects. [Dashboard security and access](tracernest-rbac-session-management.html)"
    },
    {
      "title": "TracerNest Dashboard Roles and Session Management",
      "slug": "tracernest-rbac-session-management",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Security",
        "RBAC",
        "Operations"
      ],
      "summary": "Assign the dashboard's four built-in roles by job, then verify access, logout, and account changes with staging accounts.",
      "content": "### Assign roles by the task someone needs to perform\n\nStart with the operator's actual work. A support engineer who checks error logs may only need the viewer role. An on-call engineer who exports incident data and changes retention rules needs different access. An auditor who reviews historical exports and operator activity uses a separate role.\n\n- **Viewer** can read logs and follow the live stream.\n- **Auditor** can read and export logs and review the audit trail.\n- **Operator** can read, stream, and export logs and manage TTL retention.\n- **Admin** manages the dashboard's users, system settings, and permitted administrative actions.\n\nTreat exported files as a separate data access path. The dashboard can limit who creates an export, while subsequent access depends on where that file is stored and shared. [Dashboard roles in the release guide](tracernest-2-1-9-release-guide.html)\n\n### Check that sessions end when expected\n\nThe dashboard uses signed HttpOnly session cookies. In the documented defaults, a session can time out after 30 minutes of inactivity and has a 24-hour absolute lifetime. Confirm the configured values for the environment you operate.\n\nCreate test accounts for the roles your team uses. With a viewer session, verify log and stream access. With an auditor session, verify audit access and confirm the role lacks user-management permissions. Test sign-out in a separate tab, then repeat with a test account whose role or password has changed. The session should require fresh authentication once it is invalidated.\n\n### Recheck permissions after an operational change\n\nWhen granting export access for an investigation, record who needs it and when it can be removed. After updating the role, sign in as the test account again and verify the new permission set. Use the audit view to review the relevant operator actions. Pair role checks with redaction checks so authorized views and exports contain only the data the job requires. [Redact sensitive data in Node.js logs](redact-sensitive-data-nodejs-logs.html)"
    },
    {
      "title": "Diagnose Slow Node.js API Requests with Logs and Runtime Metrics",
      "slug": "diagnose-slow-nodejs-api-requests",
      "date": "2026-12-15",
      "author": "TracerNest",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Observability",
        "Performance",
        "Operations"
      ],
      "summary": "Compare p95 and p99 latency by route, inspect representative requests, and use runtime metrics to narrow down the cause.",
      "content": "### Identify the affected route and time window\n\nStart with a route, status class, and a time range before and during the slowdown. Compare request volume alongside p95 and p99 latency. A handful of extreme requests can move p99 when traffic is low. A route that suddenly receives more uploads can also change the overall latency picture. Check the count and compare similar request groups before choosing a hypothesis.\n\nFor example, imagine p50 for `POST /api/orders` stays at 85 ms while p99 rises from 420 ms to 1.8 s. Look for a few slow requests and one healthy request from the same period. Compare payload size where available, status code, trace ID, and any application messages logged during the request.\n\n### Use runtime metrics to narrow the investigation\n\nThe optional Node.js runtime monitor samples process behavior. Compare the timing of the slow requests to event-loop delay and memory activity. A rise in event-loop delay across many routes can direct you toward synchronous work in the process. A slowdown isolated to requests calling the same upstream service calls for checking that dependency. Either pattern is a starting point for further measurement.\n\n```javascript\nconst tracer = new TracerNestLogger({\n  path: '/tracernest',\n  runtimeMonitor: {\n    enabled: true,\n    samplingIntervalMs: 2000\n  }\n});\n```\n\nA sample taken every two seconds can miss shorter bursts. Keep the sampling interval in mind when comparing timestamps. [TracerNest release guide](tracernest-2-1-9-release-guide.html)\n\n### Verify the next change with the same comparison\n\nIf a request crosses services, follow its trace ID into the next service and compare application timings there. If the slow path is local, record a specific hypothesis and test it under a comparable request rate. After the change, repeat the same route, status, time-window, and volume comparison and look for improvement in both typical and tail latency. [Distributed request tracing with W3C Trace Context](microservices-distributed-tracing-sqlite-mysql.html)"
    },
    {
      "title": "Errsole Alternative for Node.js with an Embedded Dashboard",
      "slug": "errsole-alternative-nodejs-zero-port-telemetry",
      "date": "2026-11-20",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Errsole Alternative",
        "Zero-Port",
        "Observability"
      ],
      "summary": "Evaluate TracerNest as an Errsole alternative and mount log search, live streaming, and role-based access on your existing Node.js port.",
      "content": "### Decide where the dashboard should run\n\nA logging dashboard needs an HTTP route, a storage backend, and a way to control who can see production data. TracerNest v2.1.9 embeds its dashboard in Express, Fastify, NestJS, or native Node.js HTTP. With embedded mode, your application serves the dashboard and the API on the same listener. The package declares zero runtime dependencies and requires Node.js 22.5 or later.\n\nWhen evaluating TracerNest alongside Errsole, compare the deployment topology you would actually run. Check how the dashboard is routed, where logs are persisted, how exports are authorized, and whether your team can delegate read access separately from administrative privileges.\n\n### Mount the dashboard on Express\n\n```javascript\nconst express = require('express');\nconst { TracerNestLogger } = require('tracernest-logger');\n\nconst app = express();\nconst tracer = new TracerNestLogger({ path: '/tracernest' });\n\napp.use(tracer.middleware());\napp.use(express.json());\napp.get('/api/users', (_req, res) => res.json({ status: 'ok' }));\n\napp.listen(3000);\n```\n\nRegister the middleware before body parsers and application routes. Put application error handlers at the end of the middleware chain and keep the dashboard prefix distinct from your catch-all route. Visit `http://localhost:3000/tracernest` on the same port as `/api/users`. [Express log viewer setup](express-log-viewer-without-extra-ports.html)\n\n### Evaluate access and storage\n\nThe dashboard has admin, operator, auditor, and viewer roles, signed HttpOnly session cookies, and explicit session revocation on logout. Use the viewer role for read and live-stream access. Use the auditor role for exports and audit review.\n\nNode.js starts with encrypted SQLite WAL storage. MySQL and PostgreSQL are available for shared storage, with TimescaleDB support for time-based retention. For a dedicated central collector, use the optional standalone listener and the ingestion endpoint. [Deployment guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/DEPLOYMENT.md)"
    },
    {
      "title": "How to Encrypt Application Logs with AES-256-GCM in Node.js",
      "slug": "encrypt-application-logs-aes-256-gcm-nodejs",
      "date": "2026-11-22",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Security",
        "Cryptography",
        "AES-256-GCM",
        "Node.js"
      ],
      "summary": "See what TracerNest encrypts at rest, how Node.js authenticates ciphertext, and how to preserve the key used to read historical payloads.",
      "content": "### Start with the data you capture\n\nAuthorization headers, session cookies, and application credentials can appear in captured HTTP traffic. In TracerNest v2.1.9, Node.js encrypts captured request and response bodies at rest with AES-256-GCM. Configure sensitive header and field redaction before storage, and use dashboard roles to limit who can inspect or export logs. Review application log messages, metadata, and archives separately when deciding what your deployment needs to protect. [Configuration reference](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/configuration.md)\n\n### How authenticated encryption works\n\nThis standalone example shows the Node.js primitives behind authenticated encryption. It uses a 32-byte key, a fresh 12-byte nonce for each encryption, and an authentication tag. Store the nonce and tag with the ciphertext, and keep the key separately.\n\n```javascript\nconst { createCipheriv, createDecipheriv, randomBytes } = require('node:crypto');\n\nfunction encryptPayload(plaintext, key) {\n  const iv = randomBytes(12);\n  const cipher = createCipheriv('aes-256-gcm', key, iv);\n  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);\n  return { iv, ciphertext, tag: cipher.getAuthTag() };\n}\n\nfunction decryptPayload({ iv, ciphertext, tag }, key) {\n  const decipher = createDecipheriv('aes-256-gcm', key, iv);\n  decipher.setAuthTag(tag);\n  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');\n}\n```\n\nOnly use plaintext after `decipher.final()` succeeds. Authentication covers the encrypted payload and any associated data explicitly supplied to the cipher.\n\n### Keep the storage key available across deployments\n\nNode.js defaults to SQLite WAL in `dataDir`, which defaults to `./.tracernest`. The local `.master.key` uses mode `0600` on systems that support POSIX permissions. Persist the data directory across restarts and preserve the existing key during a storage migration. For Docker or Helm deployments, configure a stable `masterKey` through your secret store. [Security guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/security.md)"
    },
    {
      "title": "Self-Hosted Logging in Laravel 13, 12, and 11 with Monolog",
      "slug": "self-hosted-logging-laravel-13-monolog-bridge",
      "date": "2026-11-24",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Laravel",
        "PHP",
        "Monolog",
        "Telemetry"
      ],
      "summary": "Install the native Laravel integration, wire up Monolog 3, and use the embedded dashboard to inspect logs and request telemetry.",
      "content": "### Install the Laravel integration\n\nTracerNest works inside Laravel's HTTP pipeline. The browser dashboard uses your existing route and port, and the PHP integration runs without `node_modules` in production. Use Composer for the auto-discovered service provider.\n\n```bash\ncomposer require tracernest/tracernest-logger\n```\n\nTo scaffold the integration into an application with the npm installer, run these commands from your Laravel project.\n\n```bash\nnpm install tracernest-logger\nnpx tracernest-install-laravel\n```\n\nFor an existing npm-based install, update the npm package and run `npx tracernest-install-laravel --force` to refresh the published files. Review customizations before overwriting them. [Laravel setup](laravel-logging-dashboard.html#setup)\n\n### Wire application logs into the dashboard\n\nAdd the TracerNest Monolog 3 channel to the logging stack you already use. The documented channel configuration depends on whether you installed the Composer package or published files into the application. With the handler in your stack, application messages appear alongside HTTP method, route, response status, duration, and other captured request metadata. Configure local storage through Laravel's MySQL, SQLite, or PostgreSQL connection, or use remote HTTP mode when sending events to a collector. [Laravel Monolog and storage configuration](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/laravel.md)\n\n### Check the dashboard after upgrading\n\nRun the application and open `http://localhost:8000/tracernest` if you use `php artisan serve`. Verify a request and an application log appear. The integration captures HTTP events through terminable middleware and exposes dashboard API routes without Laravel's session middleware lock.\n\nIn v2.1.9, the dashboard serves `<basePath>/dashboard.css?v=2.1.9` through a same-origin stylesheet link for `style-src 'self'`. It forwards the script nonce from `Vite::cspNonce()`. The controller and middleware coordinate the Content Security Policy on dashboard HTML responses. When checking the upgrade, open the Network panel and confirm the stylesheet loads from the dashboard's origin. [v2.1.9 release notes](tracernest-2-1-9-release-guide.html)\n\nThe metrics and health APIs use a two-second micro-cache and SSE rolls over promptly on the PHP built-in server. Use the dashboard roles to grant operator or auditor access. The default buffer and persisted-log limit are 5,000 entries where configured."
    },
    {
      "title": "Migrating TracerNest Logs from SQLite to MySQL",
      "slug": "zero-downtime-sqlite-to-mysql-migration",
      "date": "2026-11-25",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Databases",
        "SQLite",
        "MySQL",
        "Migrations"
      ],
      "summary": "Use TracerNest's SQLite-to-MySQL migration support and verify retention, encryption key continuity, and historical logs before switching production replicas.",
      "content": "### Choose a storage layout for your deployment\n\nSQLite WAL is the default for Node.js and works well for a single application instance with a persistent local data directory. On multiple replicas, each local database stores the events seen by that replica. A shared MySQL or MariaDB deployment can make those events available through a common backend. PostgreSQL and TimescaleDB are also supported storage options in v2.1.9. [Deployment guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/DEPLOYMENT.md)\n\n### Configure the target and preserve the source\n\nSet `dialect: 'mysql'` and supply an existing `mysql2` pool or MySQL connection details using the documented Node.js options. TracerNest supports automatic migration of existing SQLite logs to MySQL. Keep the source data directory and its `.master.key`, or the same explicitly configured `masterKey`, available so older encrypted payloads can still be read.\n\n- Snapshot the SQLite data and retain the matching key securely before switching configuration.\n- Check `maxPersistedLogs` before importing history. The default SQL retention limit is 5,000 entries.\n- Validate the migration with a copy of production-shaped data. For replicas with separate SQLite files, account for each source explicitly during rollout.\n\n### Verify the cutover\n\nOpen the dashboard against the target database and inspect a recent event and a historical entry. Check that a captured body can still be decrypted and that the retention policy leaves the expected history available. Verify the rollout, rollback, and interruption behavior in your deployment before relying on continuous ingestion during a database switch. [Node.js configuration reference](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/configuration.md)"
    },
    {
      "title": "Reducing Supply Chain Risk in Node.js Observability",
      "slug": "eliminating-supply-chain-vulnerabilities-nodejs",
      "date": "2026-11-26",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Security",
        "AppSec",
        "Supply Chain",
        "Zero-Dependencies"
      ],
      "summary": "Check TracerNest's zero-runtime-dependency design, package provenance, SBOM, and the remaining runtime security controls.",
      "content": "### Why the dependency footprint matters\n\nObservability code can process request bodies, headers, and other data your application handles. A smaller dependency tree reduces the number of third-party releases in that path. TracerNest v2.1.9 declares an empty `dependencies` object. Its Node.js implementation uses built-in modules such as `node:http`, `node:crypto`, `node:sqlite`, and `node:tls`. Any optional host framework or database pool still belongs to the application's own dependency inventory.\n\n### Verify the package and provenance\n\n```bash\nnpm view tracernest-logger@2.1.9 dependencies --json\nnpm view tracernest-logger@2.1.9 dist.integrity --json\n```\n\nThe README documents npm publication with OIDC provenance and links the project's OpenSSF Baseline, SPDX SBOM, and OpenVEX files. Check the package version you are deploying when reviewing these artifacts. [npm package](https://www.npmjs.com/package/tracernest-logger) · [SBOM](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/sbom.spdx.json) · [OpenVEX](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/vex.json) · [OpenSSF Baseline](https://www.bestpractices.dev/projects/17647)\n\n### Review what runs in production\n\nReview the Node.js runtime, host framework, database connection, and any webhook or email destinations as part of the deployment. HTTPS and signed HttpOnly sessions protect access to the dashboard. Role-based permissions distinguish users who manage the system from those who read logs or review audit records. Redaction and retention controls govern the log data the dashboard can access. [TracerNest security](security.html)"
    },
    {
      "title": "Global Telemetry Architecture for Self-Hosted Logs",
      "slug": "global-telemetry-architecture-self-hosting-logs",
      "date": "2026-11-27",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Infrastructure",
        "Data Sovereignty",
        "Global",
        "Data Privacy"
      ],
      "summary": "Design regional log storage for Node.js, Laravel, Go, and Python and account for backups, retention, exports, and optional telemetry.",
      "content": "### Place collection and storage deliberately\n\nA regional dashboard can keep common debugging queries close to the services that produced the events. Start by mapping where request and response data is collected, stored, backed up, exported, and accessed. Deploy the dashboard on your existing application port and give it a dedicated path such as `/tracernest`.\n\n### Choose how services share logs\n\n- **Instance-local storage** works for services whose logs are read by the team operating that instance. Node.js has SQLite WAL. The Go and Python embedded servers use process-local ring buffers that reset with the process.\n- **Regional persistent storage** lets Node.js replicas use MySQL, PostgreSQL, or TimescaleDB. Laravel can use a regional database configured in `config/database.php`.\n- **A regional HTTP collector** can receive events from multiple runtimes through `POST /api/logs/ingest`. Use a separate collector per region if each region needs its own storage and access boundary. Keep trace context across service calls so teams can match events. [Deployment guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/DEPLOYMENT.md)\n\n### Apply retention and access policies per region\n\nSize the 5,000-entry default capacity against peak event volume and the investigation window you need. For Node.js deployments, TTL policies govern expiry and optional NDJSON archives can retain selected data outside the live store. Include the archive, exports, and backups in the same review as the primary database. Use the dashboard's built-in roles to restrict exports and audit access.\n\nThe optional usage telemetry in Node.js and Laravel is disabled by default. If enabled, it sends installation and runtime metadata such as a random installation ID and package version. Application logs, paths, payloads, IP addresses, hostnames, and credentials are outside that schema. [Telemetry guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/telemetry.md)"
    },
    {
      "title": "How to View Express.js Logs Without Opening Extra Ports",
      "slug": "express-log-viewer-without-extra-ports",
      "date": "2026-11-27",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Express.js",
        "Node.js",
        "Web Dashboard",
        "Zero-Port"
      ],
      "summary": "Mount TracerNest before Express body parsers and routes, then inspect logs and live HTTP telemetry on your application's existing port.",
      "content": "### Install and mount on Express\n\nWith Node.js 22.5 or later, install `tracernest-logger` and mount its middleware before body parsers and application routes. Express remains the server for both your application and the TracerNest dashboard.\n\n```bash\nnpm install tracernest-logger\n```\n\n```javascript\nconst express = require('express');\nconst { TracerNestLogger } = require('tracernest-logger');\n\nconst app = express();\nconst tracer = new TracerNestLogger({\n  path: '/tracernest',\n  bufferSize: 5000,\n  maxPersistedLogs: 5000,\n  telemetry: false\n});\n\napp.use(tracer.middleware());\napp.use(express.json());\n\napp.get('/api/users', (_req, res) => res.json({ users: ['Alice', 'Bob'] }));\napp.listen(3000);\n```\n\nCall `/api/users`, then visit `http://localhost:3000/tracernest` and sign in to inspect the request. When putting Express behind an existing proxy, route the dashboard path through the same listener and keep it clear of application catch-all routes. Keep SSE streaming enabled along that route if operators use the live view.\n\n### Configure access and retention\n\nSign-in uses a signed HttpOnly cookie. Use a viewer account for read-only log access and streaming. Operators can also export and manage TTL. In v2.1.9, administrators can use `npx tracernest-reset-admin` for recovery. [Security guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/security.md)\n\nNode.js defaults to encrypted SQLite WAL. The in-memory buffer and SQL retention limit are both 5,000 unless configured otherwise. Review route exclusions, sensitive fields, request body limits, and retention before enabling capture for production data. [Node.js configuration reference](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/configuration.md)"
    },
    {
      "title": "Pino vs. Winston vs. TracerNest for Node.js Logging",
      "slug": "pino-vs-winston-vs-tracernest-comparison",
      "date": "2026-11-27",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Winston",
        "Pino",
        "Benchmarks",
        "Comparison"
      ],
      "summary": "Compare structured output, configurable transports, and an embedded observability dashboard, using the benchmark workload that matches your deployment.",
      "content": "### Compare the logging jobs\n\n- **Pino** produces structured log streams that can feed a collector or an existing logging pipeline.\n- **Winston** offers configurable formats and transports for applications that route messages to different destinations.\n- **TracerNest** combines application logs and HTTP request telemetry with an embedded self-hosted dashboard, live SSE, role-based access, and AES-256-GCM encryption for captured Node.js HTTP bodies.\n\nThose tools can coexist. Keep a working Pino or Winston pipeline and use an adapter to send the subset of events you want to see in TracerNest. The Node.js API exposes `logStream()` for compatible streams and `winstonTransport()` for Winston. For example, you can add TracerNest as a stream transport to an existing Winston logger.\n\n```javascript\nlogger.add(new winston.transports.Stream({ stream: tracer.logStream() }));\n```\n\nReview whether the same messages are already flowing through console capture before adding a second logging path. [Application logging guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/application-logging.md)\n\n### Read benchmark modes independently\n\nPlain stream emission, HTTP middleware capture, and encrypted persistence exercise different paths. Compare like-for-like output and durability requirements, then look at p99 latency and memory as well as throughput. The published suite reports its scenarios separately and links to the underlying data. [Node.js logging benchmarks](benchmarks.html)\n\n### Choose storage and access together\n\nTracerNest v2.1.9 defaults to a 5,000-entry buffer and a 5,000-log SQL retention limit in Node.js. Use it alongside an existing archival pipeline if your team needs a different long-term storage policy. If the embedded dashboard is your primary operator interface, configure roles, redaction, and retention to match the data it will expose."
    },
    {
      "title": "Distributed Request Tracing with TracerNest and W3C Trace Context",
      "slug": "microservices-distributed-tracing-sqlite-mysql",
      "date": "2026-11-27",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Microservices",
        "Docker",
        "Kubernetes",
        "W3C Trace Context"
      ],
      "summary": "Enable W3C Trace Context in Node.js, match request events across services, and choose local or shared storage for the resulting logs.",
      "content": "### Track the same request across service boundaries\n\nFor a request that passes through a gateway and several services, the W3C `traceparent` header carries a trace ID that joins related events. Use the same trace ID across hops and propagate context with your outgoing HTTP clients. An application-specific `x-request-id` can still help locate a request at the edge.\n\nTracerNest v2.1.9 supports W3C Trace Context in Node.js, Go, and Python. In Node.js, enable it when creating the logger.\n\n```javascript\nconst { TracerNestLogger } = require('tracernest-logger');\n\nconst tracer = new TracerNestLogger({\n  path: '/tracernest',\n  traceContext: {\n    enabled: true,\n    baggage: { maxBytes: 8192 }\n  }\n});\n```\n\nCheck that each outbound client forwards the trace context and that receiver events show the same trace ID. Keep credentials and customer data out of baggage. [API observability guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/api-observability.md)\n\n### Make the events available to the same team\n\nUse SQLite WAL for a local Node.js service, or a shared MySQL or PostgreSQL backend for a multi-replica Node.js deployment. Docker and Helm recipes are available in v2.1.9. Keep a stable `masterKey` for deployments that need to read existing encrypted payloads.\n\nFor Go and Python, each embedded dashboard reads its own bounded ring buffer. Use the remote shipping mode and the optional HTTP collector when you want events from multiple runtimes in one dashboard. Keep the collector and storage within the network boundary intended for the logs. [Deployment guide](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/DEPLOYMENT.md)"
    },
    {
      "title": "Building a Zero-Dependency Node.js Logger with Native Libraries",
      "slug": "node-js-logger-zero-dependencies-guide",
      "date": "2026-11-27",
      "author": "Ankit Khandelwal",
      "readTime": "3 min read",
      "tags": [
        "Node.js",
        "Architecture",
        "Zero-Dependencies",
        "Performance"
      ],
      "summary": "See how Node.js 22.5+ supplies the HTTP, SQLite, cryptography, and TLS primitives behind the TracerNest dashboard.",
      "content": "### Build on the Node.js runtime\n\nTracerNest v2.1.9 requires Node.js 22.5 or later and declares zero runtime npm dependencies. It serves its dashboard through the host application's HTTP listener and uses native Node.js modules for key parts of the logging pipeline.\n\n- `node:http` provides HTTP handling and the streaming response used for live logs.\n- `node:sqlite` provides the built-in SQLite database. SQLite WAL is the default durable backend.\n- `node:crypto` provides authenticated AES-256-GCM encryption for captured HTTP bodies.\n- `node:tls` provides verified transport for the PostgreSQL client and SMTP connections.\n\n### Attach to native HTTP\n\n```javascript\nconst http = require('node:http');\nconst { TracerNestLogger } = require('tracernest-logger');\n\nconst tracer = new TracerNestLogger({ path: '/tracernest' });\nconst server = http.createServer((_req, res) => res.end('OK'));\ntracer.attach(server);\nserver.listen(3000);\n```\n\nThe same package provides adapters for Express, Fastify, and NestJS. Mount the Express middleware before parsers and routes. The optional standalone collector is available when you need a separate ingestion service. [Getting started](https://github.com/ankit-kumar-khandelwal/tracernest-logger/blob/main/docs/getting-started.md)\n\n### Size the storage and monitoring workload\n\nThe default Node.js ring buffer and SQL retention limit are 5,000 entries each. Account for capture sizes, ingestion rate, and the history operators need when tuning those values. Optional daily NDJSON archival and V8 runtime monitoring are available when you need longer retention or event-loop diagnostics. Use the published benchmark modes to compare the workload closest to your own. [Benchmark suite](benchmarks.html)"
    }
  ];

  // Filter the server-rendered blog directory and open article hash links.
  function initBlogs() {
    const grid = document.getElementById('blogs-grid');
    if (!grid) return;

    const controls = document.getElementById('blog-directory-controls');
    const searchInput = document.getElementById('blog-search-input');
    const directoryTitle = document.getElementById('blog-directory-title');
    const resultsStatus = document.getElementById('blog-results-status');
    const noResults = document.getElementById('blog-no-results');
    const clearFilters = document.getElementById('blog-clear-filters');
    const filterPillsContainer = document.getElementById('blog-filter-pills');
    const readerModal = document.getElementById('blog-reader-modal');
    const modalTitle = document.getElementById('modal-article-title');
    const modalTag = document.getElementById('modal-article-tag');
    const modalDate = document.getElementById('modal-article-date');
    const modalReadTime = document.getElementById('modal-article-readtime');
    const modalAuthor = document.getElementById('modal-article-author');
    const modalBody = document.getElementById('modal-article-body');
    const modalClose = document.getElementById('modal-article-close');
    const modalCloseBottom = document.getElementById('modal-article-close-bottom');

    const articles = new Map(DEFAULT_BLOG_ARTICLES.map(article => [article.slug, article]));
    const filterButtons = Array.from(filterPillsContainer?.querySelectorAll('[data-tag]') ?? []);
    let activeTag = 'all';

    function searchTerms(text) {
      return text
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .normalize('NFKC')
        .toLowerCase()
        .replace(/\bv(?=\d+\.\d)/g, '')
        .match(/\d+(?:\.\d+)+|[\p{L}\p{N}]+/gu) ?? [];
    }

    const cards = Array.from(grid.querySelectorAll('.blog-card[data-slug]'), card => {
      const { slug, tags } = card.dataset;
      const article = articles.get(slug);
      const title = card.querySelector('.blog-card-title')?.textContent ?? '';
      const summary = card.querySelector('.blog-card-excerpt')?.textContent ?? '';
      const content = article?.content.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') ?? '';

      return {
        card,
        tags: (tags ?? '').split(',').map(tag => tag.trim().toLowerCase()),
        words: searchTerms([title, summary, tags, slug, article?.author, content].join(' '))
      };
    });

    // Render the subset of Markdown used by BLOGS.md.
    function renderMarkdownToHtml(md) {
      function escapeHtml(value) {
        return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }

      function renderInline(text) {
        return escapeHtml(text).replace(
          /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(((?:https:\/\/|[\w-]+\.html)[a-zA-Z0-9./%_#?=&+~-]*)\)/g,
          (_match, code, bold, label, href) => {
            if (code) return '<code class="blog-inline-code">' + code + '</code>';
            if (bold) return '<strong>' + bold + '</strong>';
            return '<a class="blog-content-link" href="' + href + '">' + label + '</a>';
          }
        );
      }

      const fences = /(```[\w-]*\n[\s\S]*?\n```)/g;
      return md.split(fences).map((part, index) => {
        if (index % 2 === 1) {
          const firstLineEnd = part.indexOf('\n');
          const language = part.slice(3, firstLineEnd) || 'code';
          const code = escapeHtml(part.slice(firstLineEnd + 1, -4));
          return '<div class="blog-code-block"><div class="blog-code-header">' + language +
            '</div><pre tabindex="0"><code>' + code + '</code></pre></div>';
        }
        return part.trim().split(/\n{2,}/).filter(Boolean).map(block => {
          if (block.startsWith('### ')) return '<h3>' + renderInline(block.slice(4)) + '</h3>';
          if (block.startsWith('- ')) {
            const items = block.split('\n').map(line => '<li>' + renderInline(line.slice(2)) + '</li>');
            return '<ul>' + items.join('') + '</ul>';
          }
          return '<p>' + renderInline(block) + '</p>';
        }).join('\n');
      }).join('\n');
    }

    // Open Reader Modal for Article
    function openArticleReader(article) {
      if (!readerModal || !article) return;
      if (modalTitle) modalTitle.textContent = article.title;
      if (modalTag) modalTag.textContent = article.tags && article.tags[0] ? article.tags[0] : 'Engineering';
      if (modalDate) modalDate.textContent = article.date;
      if (modalReadTime) modalReadTime.textContent = article.readTime;
      if (modalAuthor) modalAuthor.textContent = article.author;
      if (modalBody) modalBody.innerHTML = renderMarkdownToHtml(article.content);

      readerModal.style.display = 'flex';
      readerModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      history.replaceState(null, '', '#' + article.slug);
    }

    function closeArticleReader() {
      if (!readerModal) return;
      readerModal.style.display = 'none';
      readerModal.classList.remove('active');
      document.body.style.overflow = '';
      if (window.location.hash.startsWith('#') && window.location.hash !== '#') {
        history.replaceState(null, '', window.location.pathname);
      }
    }

    if (modalClose) modalClose.addEventListener('click', closeArticleReader);
    if (modalCloseBottom) modalCloseBottom.addEventListener('click', closeArticleReader);
    if (readerModal) {
      readerModal.addEventListener('click', (e) => {
        if (e.target === readerModal) closeArticleReader();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && readerModal && (readerModal.style.display === 'flex' || readerModal.classList.contains('active'))) {
        closeArticleReader();
      }
    });

    function applyFilters() {
      const terms = searchTerms(searchInput?.value ?? '');
      let visibleCount = 0;
      for (const { card, tags, words } of cards) {
        const matchesTag = activeTag === 'all' || tags.includes(activeTag);
        const matchesQuery = terms.every(term =>
          words.some(word => word === term || (term.length > 2 && word.startsWith(term)))
        );
        card.hidden = !matchesTag || !matchesQuery;
        if (!card.hidden) visibleCount++;
      }

      const isFiltered = activeTag !== 'all' || terms.length > 0;
      directoryTitle.textContent = isFiltered ? 'Matching articles' : 'All articles';
      resultsStatus.textContent = isFiltered
        ? `${visibleCount} of ${cards.length} articles`
        : `${cards.length} articles`;
      noResults.hidden = visibleCount > 0;
      clearFilters.hidden = !isFiltered;
    }

    function selectTag(tag) {
      activeTag = tag;
      for (const button of filterButtons) {
        const isActive = button.dataset.tag.toLowerCase() === activeTag;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      }
      applyFilters();
    }

    if (controls && searchInput && directoryTitle && resultsStatus && noResults && clearFilters) {
      for (const button of filterButtons) {
        button.addEventListener('click', () => selectTag(button.dataset.tag.toLowerCase()));
      }
      searchInput.addEventListener('input', applyFilters);
      clearFilters.addEventListener('click', () => {
        searchInput.value = '';
        selectTag('all');
        searchInput.focus();
      });
      controls.hidden = false;
      selectTag('all');
    }

    function checkUrlHash() {
      const hash = window.location.hash.replace(/^#(?:article-)?/, '');
      if (!hash) return;

      const found = articles.get(hash) ?? DEFAULT_BLOG_ARTICLES.find(article =>
        article.slug.includes(hash) || hash.includes(article.slug)
      );
      if (found) openArticleReader(found);
    }

    window.addEventListener('hashchange', checkUrlHash);
    checkUrlHash();
  }


  async function fetchContributeIssues(repository) {
    const issues = new Map();
    const completedByIssue = new Map();
    const api = 'https://api.github.com/repos/' + repository + '/issues';
    const closingReference = /\b(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?)[ \t]+(?:(https:\/\/github\.com\/[^/\s]+\/[^/\s]+)\/issues\/|([^/\s#]+\/[^/\s#]+)#|#)(\d+)\b/gi;
    const repositoryUrl = 'https://github.com/' + repository.toLowerCase();
    let page = 1;
    let hasNextPage;
    do {
      const response = await fetch(api + '?state=all&per_page=100&page=' + page, {
        headers: { Accept: 'application/vnd.github.full+json' },
        cache: 'no-cache',
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error('GitHub issues request failed');
      const items = await response.json();
      if (!Array.isArray(items)) throw new Error('Invalid GitHub issues response');

      for (const issue of items) {
        if (!Number.isInteger(issue.number)) continue;
        if (!issue.pull_request) {
          issues.set(issue.number, issue);
          continue;
        }

        const author = issue.user?.login;
        if (!issue.pull_request.merged_at || !author) continue;
        for (const [, referenceUrl, referenceRepo, number] of (issue.body ?? '').matchAll(closingReference)) {
          const targetRepo = referenceUrl ?? (referenceRepo ? 'https://github.com/' + referenceRepo : repositoryUrl);
          if (targetRepo.toLowerCase() !== repositoryUrl) continue;
          const issueNumber = Number(number);
          if (!completedByIssue.has(issueNumber)) completedByIssue.set(issueNumber, new Set());
          completedByIssue.get(issueNumber).add(author);
        }
      }
      hasNextPage = response.headers.get('link')?.includes('rel="next"');
      page += 1;
    } while (hasNextPage);
    return { issues, completedByIssue };
  }

  async function fetchContributeClosingAuthor(repository, number) {
    const api = 'https://api.github.com/repos/' + repository;
    const options = () => ({
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-cache',
      signal: AbortSignal.timeout(5000)
    });
    let closingEvent;
    let page = 1;
    let hasNextPage;
    do {
      const response = await fetch(api + '/issues/' + number + '/timeline?per_page=100&page=' + page, options());
      if (!response.ok) throw new Error('GitHub issue timeline request failed');
      for (const event of await response.json()) {
        if (event.event === 'closed') closingEvent = event;
      }
      hasNextPage = response.headers.get('link')?.includes('rel="next"');
      page += 1;
    } while (hasNextPage);

    const sha = closingEvent?.commit_id;
    if (!sha || !/^[a-f0-9]{40}$/i.test(sha)) return null;
    const response = await fetch(api + '/commits/' + sha, options());
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('GitHub closing commit request failed');
    return (await response.json()).author?.login ?? null;
  }

  function initContributeIssues(openGrid, closedGrid) {
    const status = document.getElementById('issues-status');
    const repository = 'ankit-kumar-khandelwal/tracernest-logger';
    const refreshInterval = 90000;
    const closingAuthors = new Map();
    let lastAttempt = -Infinity;
    let lastSnapshot;
    let refreshing = false;
    let refreshTimer;
    // Keep the completed roadmap available when the GitHub issue list cannot load.
    const completedRoadmap = new Map([
      [22, 'PostgreSQL & TimescaleDB Adapter'],
      [23, 'NestJS & Hono Middleware Adapters'],
      [24, 'Real-Time V8 Memory & Event-Loop Widget'],
      [25, 'Docker Compose & Helm Production Recipes'],
      [45, 'Streaming NDJSON Archival & Log Compaction'],
      [46, 'OpenTelemetry W3C Trace Context & Baggage'],
      [47, 'Comprehensive TypeScript Definitions']
    ]);
    status.textContent = 'Loading issues from GitHub…';
    openGrid.setAttribute('aria-busy', 'true');
    closedGrid.setAttribute('aria-busy', 'true');

    async function refreshIssues() {
      if (document.hidden || refreshing || Date.now() - lastAttempt < refreshInterval) return;
      window.clearTimeout(refreshTimer);
      lastAttempt = Date.now();
      refreshing = true;
      try {
        const { issues, completedByIssue } = await fetchContributeIssues(repository);
        // Look up one new closing commit per refresh so attribution stays within the public API budget.
        let lookedUpClosingCommit = false;
        for (const issue of issues.values()) {
          if (issue.state !== 'closed' || issue.state_reason !== 'completed' || completedByIssue.has(issue.number)) continue;
          const cached = closingAuthors.get(issue.number);
          if (cached && cached.updatedAt === issue.updated_at) {
            if (cached.author) completedByIssue.set(issue.number, new Set([cached.author]));
          } else if (!lookedUpClosingCommit) {
            lookedUpClosingCommit = true;
            try {
              const author = await fetchContributeClosingAuthor(repository, issue.number);
              closingAuthors.set(issue.number, { updatedAt: issue.updated_at, author });
              if (author) completedByIssue.set(issue.number, new Set([author]));
            } catch {
              // Keep showing the issue and retry the supplemental attribution on a later refresh.
            }
          }
        }
        const snapshot = JSON.stringify([
          [...issues.values()], [...completedByIssue].map(([number, authors]) => [number, [...authors]])
        ]);
        if (snapshot !== lastSnapshot) {
          renderContributeIssues(repository, issues, completedByIssue, openGrid, closedGrid);
          lastSnapshot = snapshot;
        }
        status.textContent = '';
      } catch {
        if (lastSnapshot !== undefined) {
          status.textContent = 'GitHub issues could not refresh. Showing the last successful update.';
        } else {
          const fallback = new Map([...completedRoadmap].map(([number, title]) => [
            number, { number, title, state: 'closed', state_reason: 'completed' }
          ]));
          renderContributeIssues(repository, fallback, new Map(), openGrid, closedGrid, true);
          status.textContent = 'GitHub issues could not load. Showing previously completed roadmap work.';
        }
      } finally {
        refreshing = false;
        refreshTimer = window.setTimeout(refreshIssues, refreshInterval);
      }
    }

    document.addEventListener('visibilitychange', refreshIssues);
    window.addEventListener('focus', refreshIssues);
    refreshIssues();
  }

  function contributeProfileLink(login) {
    const link = document.createElement('a');
    link.href = 'https://github.com/' + encodeURIComponent(login);
    link.textContent = '@' + login;
    return link;
  }

  function renderContributeIssues(repository, issues, completedByIssue, openGrid, closedGrid, loadFailed = false) {
    const template = document.getElementById('issue-card-template');
    const openCards = [];
    const closedCards = [];
    const contributors = new Set();
    const stateNames = { open: 'Open', done: 'Done', closed: 'Closed' };

    for (const issue of issues.values()) {
      const state = issue.state === 'open' ? 'open' : issue.state_reason === 'completed' ? 'done' : 'closed';

      const card = template.content.firstElementChild.cloneNode(true);
      const labelList = card.querySelector('.issue-card-labels');
      const statePill = card.querySelector('.pill-state');
      const link = card.querySelector('.issue-link');
      const description = card.querySelector('.issue-card-summary');
      const labels = new Set(issue.labels?.map(label => label.name));
      const assignees = issue.assignees?.length ? issue.assignees : [issue.assignee];
      const claimedBy = assignees.map(assignee => assignee?.login).filter(Boolean);
      const completedBy = state === 'done' ? [...(completedByIssue.get(issue.number) ?? [])] : [];
      const reporter = issue.user?.login;
      const excerpt = (issue.body_text ?? issue.body ?? '').replace(/\s+/g, ' ').trim();

      card.querySelector('.issue-number').textContent = '#' + issue.number;
      card.querySelector('.issue-card-title').textContent = issue.title;
      statePill.textContent = stateNames[state];
      statePill.classList.add('pill-' + state);
      description.textContent = excerpt.length > 240 ? excerpt.slice(0, 240).trimEnd() + '…' : excerpt;
      description.hidden = !excerpt;
      link.href = 'https://github.com/' + repository + '/issues/' + issue.number;
      link.setAttribute('aria-label', 'View issue #' + issue.number + ' on GitHub');

      for (const label of labels) {
        const pill = document.createElement('span');
        pill.className = 'track-pill pill-category';
        pill.textContent = label;
        labelList.append(pill);
      }
      labelList.hidden = !labels.size;

      const credits = card.querySelector('.issue-card-credits');
      const reportedBy = reporter && !claimedBy.includes(reporter) && !completedBy.includes(reporter) ? [reporter] : [];
      for (const [role, names] of [['Completed by', completedBy], ['Claimed by', claimedBy], ['Reported by', reportedBy]]) {
        if (!names.length) continue;
        const credit = document.createElement('p');
        credit.className = 'issue-card-credit';
        credit.append(role + ' ');
        names.forEach((login, index) => {
          if (index) credit.append(', ');
          credit.append(contributeProfileLink(login));
          contributors.add(login);
        });
        credits.append(credit);
      }
      credits.hidden = !credits.childElementCount;

      (state === 'open' ? openCards : closedCards).push(card);
    }

    for (const [group, grid, cards] of [['open', openGrid, openCards], ['closed', closedGrid, closedCards]]) {
      const count = document.getElementById(group + '-issues-count');
      count.textContent = cards.length + (cards.length === 1 ? ' issue' : ' issues');
      count.hidden = loadFailed;
      document.getElementById(group + '-issues-empty').hidden = cards.length > 0;
      grid.replaceChildren(...cards);
      grid.hidden = !cards.length;
      grid.removeAttribute('aria-busy');
    }
    const openEmpty = document.getElementById('open-issues-empty');
    openEmpty.textContent = loadFailed ? 'Open issues are unavailable.' : 'No open issues.';
    const contributorList = document.getElementById('issue-contributor-list');
    contributorList.replaceChildren(...[...contributors].sort((a, b) => a.localeCompare(b)).map(login => {
      const item = document.createElement('li');
      item.append(contributeProfileLink(login));
      return item;
    }));
    document.getElementById('issue-contributors').hidden = !contributors.size;
  }

  // Initialize Application
  function init() {
    initTheme();
    if (document.getElementById('log-stream')) {
      initInitialLogs();
      startStreaming();
    }
    initEvents();
    initNpmStats();
    if (document.getElementById('contributors-grid')) {
      fetchContributors();
    }
    const openIssuesGrid = document.getElementById('open-issues-grid');
    const closedIssuesGrid = document.getElementById('closed-issues-grid');
    if (openIssuesGrid && closedIssuesGrid) initContributeIssues(openIssuesGrid, closedIssuesGrid);
    if (document.getElementById('credits-grid')) {
      fetchCredits();
    }
    if (document.getElementById('blogs-grid')) {
      initBlogs();
    }
    initFloatingStarToast();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
