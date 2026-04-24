const fs = require("fs");
const { dataPath } = require("./data-dir");

const LOGWT_URL = "https://yosocal.com/logwt.xml";
const HISTORY_FILE = dataPath("history.json");

const LAND_EXCLUDE = new Set([5, 27, 28, 38, 39]);
const SEA_EXCLUDE = new Set([70, 72, 73, 83]);

function landLevel(avg) {
  if (avg < 15) return 1;
  if (avg < 25) return 2;
  if (avg < 40) return 3;
  if (avg < 55) return 4;
  return 5;
}

function seaLevel(avg) {
  if (avg < 10) return 1;
  if (avg < 20) return 2;
  if (avg < 35) return 3;
  if (avg < 50) return 4;
  return 5;
}

function toIsoDate(ymd) {
  return `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
}

function parseLogWt(raw) {
  const lines = raw.split(/\r?\n/);
  const entries = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("<")) continue;
    const cols = trimmed.split(",");
    if (cols.length < 84) continue;
    const date = cols[0];
    if (!/^\d{8}$/.test(date)) continue;

    const landWaits = [];
    for (let j = 2; j <= 43; j += 1) {
      if (LAND_EXCLUDE.has(j)) continue;
      const v = cols[j];
      if (!v || v === "-" || v === "R") continue;
      const n = Number(v);
      if (!Number.isFinite(n)) continue;
      landWaits.push(n);
    }
    const seaWaits = [];
    for (let j = 44; j <= 84; j += 1) {
      if (SEA_EXCLUDE.has(j)) continue;
      const v = cols[j];
      if (!v || v === "-" || v === "R") continue;
      const n = Number(v);
      if (!Number.isFinite(n)) continue;
      seaWaits.push(n);
    }

    const iso = toIsoDate(date);
    if (landWaits.length >= 8) {
      const avg = landWaits.reduce((s, n) => s + n, 0) / landWaits.length;
      entries.push({
        date: iso,
        park: "land",
        avgWait: Number(avg.toFixed(1)),
        crowdLevel: landLevel(avg),
        source: "yosocal",
      });
    }
    if (seaWaits.length >= 8) {
      const avg = seaWaits.reduce((s, n) => s + n, 0) / seaWaits.length;
      entries.push({
        date: iso,
        park: "sea",
        avgWait: Number(avg.toFixed(1)),
        crowdLevel: seaLevel(avg),
        source: "yosocal",
      });
    }
  }
  return entries;
}

async function fetchLogWt() {
  const response = await fetch(LOGWT_URL, {
    headers: { "User-Agent": "DPA-Insight/1.0 (history sync)" },
  });
  if (!response.ok) {
    throw new Error(`logwt.xml fetch failed: ${response.status}`);
  }
  return await response.text();
}

async function syncHistory() {
  const raw = await fetchLogWt();
  const entries = parseLogWt(raw);
  const payload = {
    syncedAt: new Date().toISOString(),
    source: LOGWT_URL,
    count: entries.length,
    entries,
  };
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(payload));
  return payload;
}

function loadHistory() {
  if (!fs.existsSync(HISTORY_FILE)) {
    return { syncedAt: null, source: LOGWT_URL, count: 0, entries: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"));
  } catch (err) {
    return { syncedAt: null, source: LOGWT_URL, count: 0, entries: [], error: err.message };
  }
}

function historyIsStale(maxAgeHours = 24 * 7) {
  const data = loadHistory();
  if (!data.syncedAt) return true;
  const ageMs = Date.now() - new Date(data.syncedAt).getTime();
  return ageMs > maxAgeHours * 60 * 60 * 1000;
}

module.exports = { syncHistory, loadHistory, historyIsStale, HISTORY_FILE };
