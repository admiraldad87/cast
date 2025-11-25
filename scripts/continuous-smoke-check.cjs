const fs = require('fs');
const path = require('path');

// Configuration via environment variables:
// DURATION_HOURS - how long to run (default 8)
// INTERVAL_SECONDS - pause between checks (default 300 = 5m)
// OUTPUT_DIR - where logs are written (default ./logs)
// ENDPOINTS_FILE - endpoints config file (default ./scripts/smoke-endpoints.json)

const DURATION_HOURS = Number(process.env.DURATION_HOURS || '8');
const INTERVAL_SECONDS = Number(process.env.INTERVAL_SECONDS || '300');
const OUTPUT_DIR = process.env.OUTPUT_DIR || path.resolve(__dirname, '../logs');
const ENDPOINTS_FILE = process.env.ENDPOINTS_FILE || path.resolve(__dirname, './smoke-endpoints.json');

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

let endpointsConf;
try {
  endpointsConf = JSON.parse(fs.readFileSync(ENDPOINTS_FILE, 'utf8'));
} catch (err) {
  console.error('Failed to read endpoints file', ENDPOINTS_FILE, err);
  process.exit(2);
}

const endpoints = endpointsConf.endpoints || [];
if (!endpoints.length) {
  console.error('No endpoints configured in', ENDPOINTS_FILE);
  process.exit(2);
}

const startAt = Date.now();
const stopAt = startAt + DURATION_HOURS * 60 * 60 * 1000;

const runId = new Date().toISOString().replace(/[:.]/g, '-');
const logFile = path.join(OUTPUT_DIR, `smoke-${runId}.log`);
const jsonFile = path.join(OUTPUT_DIR, `smoke-${runId}.jsonl`);

function nowIso() {
  return new Date().toISOString();
}

async function checkEndpoint(url) {
  const record = { time: nowIso(), url };
  try {
    const t0 = Date.now();
    const res = await fetch(url, { method: 'GET' });
    const t1 = Date.now();
    record.status = res.status;
    record.ok = res.ok;
    record.ms = t1 - t0;
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      try {
        const json = await res.json();
        record.bodySnippet = JSON.stringify(json).slice(0, 1000);
      } catch (e) {
        record.bodySnippet = '<invalid-json>';
      }
    } else {
      const text = await res.text();
      record.bodySnippet = text.slice(0, 500);
    }
  } catch (err) {
    record.error = String(err.message || err);
    record.ok = false;
  }
  return record;
}

function appendLog(line) {
  fs.appendFileSync(logFile, line + '\n');
}

function appendJson(record) {
  fs.appendFileSync(jsonFile, JSON.stringify(record) + '\n');
}

async function runOnce() {
  const header = `--- Check @ ${nowIso()} ---`;
  console.log(header);
  appendLog(header);
  for (const url of endpoints) {
    process.stdout.write(`Checking ${url} ... `);
    const r = await checkEndpoint(url);
    const line = `${r.time} | ${r.url} | status=${r.status || 'ERR'} | ok=${r.ok} | ms=${r.ms || '-'}${r.error ? ' | err=' + r.error : ''}`;
    console.log(line);
    appendLog(line);
    appendJson(r);
  }
}

async function main() {
  console.log('Starting continuous smoke-check');
  console.log(`RunId=${runId} | duration=${DURATION_HOURS}h | interval=${INTERVAL_SECONDS}s | log=${logFile}`);
  appendLog(`Start: ${nowIso()} | duration=${DURATION_HOURS}h | interval=${INTERVAL_SECONDS}s`);

  while (Date.now() < stopAt) {
    await runOnce();
    const remaining = stopAt - Date.now();
    if (remaining <= 0) break;
    const sleep = Math.min(INTERVAL_SECONDS * 1000, remaining);
    await new Promise((res) => setTimeout(res, sleep));
  }

  appendLog(`Finished: ${nowIso()}`);
  console.log('Finished smoke-check run. Logs in', logFile);
}

main().catch((err) => {
  console.error('Fatal error in smoke-check:', err);
  process.exit(1);
});
