const fs = require("fs");
const { dataPath } = require("./data-dir");

const CURRENT_FILE = dataPath("waittime-current.json");
const TODAY_FILE = dataPath("waittime-today.json");
const YESTERDAY_FILE = dataPath("waittime-yesterday.json");
const STATE_FILE = dataPath("waittime-state.json");
const HISTORY_FILE = dataPath("waittime-history.json");
const DATA_FILE = dataPath("data.json");
const HISTORY_MAX_DAYS = 90;

const PARK_OPEN_HOUR = 8;
const PARK_CLOSE_HOUR = 21;

function isParkOpenNow(date = new Date()) {
  const h = date.getHours();
  return h >= PARK_OPEN_HOUR && h < PARK_CLOSE_HOUR;
}

const URLS = {
  land: "https://www.tokyodisneyresort.jp/_/realtime/tdl_attraction.json",
  sea: "https://www.tokyodisneyresort.jp/_/realtime/tds_attraction.json",
};

const SOLD_OUT_MARKERS = ["販売していません", "販売終了", "完売", "販売停止"];
const PP_SOLD_OUT_MARKERS = [
  "発行終了",
  "発行停止",
  "発行なし",
  "プライオリティパス発行なし",
  "40周年記念プライオリティパス発行なし",
];

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function hhmm(date = new Date()) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function isSellingDpa(status) {
  if (!status) return false;
  return !SOLD_OUT_MARKERS.some((m) => status.includes(m));
}
function isSellingPp(status) {
  if (!status) return false;
  return !PP_SOLD_OUT_MARKERS.some((m) => status.includes(m));
}

function readJsonOrNull(file) {
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

async function fetchPark(park) {
  const r = await fetch(URLS[park], {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/json, text/plain, */*",
      "Accept-Language": "ja-JP,ja;q=0.9",
      Referer: `https://www.tokyodisneyresort.jp/${park === "land" ? "tdl" : "tds"}/attraction.html`,
    },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${park}`);
  const arr = await r.json();
  return arr.map((item) => ({
    park,
    id: String(item.FacilityID || ""),
    name: item.FacilityName,
    wait: item.StandbyTime !== null && item.StandbyTime !== "" ? Number(item.StandbyTime) : null,
    operating: item.OperatingStatus || null,
    operatingCD: item.OperatingStatusCD || null,
    dpaStatus: item.DPAStatus || null,
    ppStatus: item.PPStatus || null,
    updateTime: item.UpdateTime || null,
    sourceFetched: new Date().toISOString(),
  }));
}

function appendDpaSoldOutRecord(entry, timeStr) {
  let store;
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = { records: [] };
  }
  if (!Array.isArray(store.records)) store.records = [];
  const today = todayKey();
  const dup = store.records.some(
    (r) =>
      r.date === today &&
      r.park === entry.park &&
      r.attraction === entry.name &&
      r.source === "tdr-official" &&
      (r.passType || "dpa") === "dpa"
  );
  if (dup) return false;
  store.records.push({
    park: entry.park,
    attraction: entry.name,
    category: "attraction",
    passType: "dpa",
    date: today,
    soldOutTime: timeStr,
    weather: "cloudy",
    crowdLevel: 3,
    source: "tdr-official",
    reliability: 99,
    rawText: `Official DPAStatus -> ${entry.dpaStatus || "sold out"}`,
    link: URLS[entry.park],
    webSource: "TDR-Realtime",
    createdAt: new Date().toISOString(),
  });
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  return true;
}

function appendPpSoldOutRecord(entry, timeStr) {
  let store;
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = { records: [] };
  }
  if (!Array.isArray(store.records)) store.records = [];
  const today = todayKey();
  const dup = store.records.some(
    (r) =>
      r.date === today &&
      r.park === entry.park &&
      r.attraction === entry.name &&
      r.source === "tdr-official" &&
      r.passType === "pp"
  );
  if (dup) return false;
  store.records.push({
    park: entry.park,
    attraction: entry.name,
    category: "attraction",
    passType: "pp",
    date: today,
    soldOutTime: timeStr,
    weather: "cloudy",
    crowdLevel: 3,
    source: "tdr-official",
    reliability: 99,
    rawText: `Official PPStatus -> ${entry.ppStatus || "issued out"}`,
    link: URLS[entry.park],
    webSource: "TDR-Realtime",
    createdAt: new Date().toISOString(),
  });
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  return true;
}

async function snapshot() {
  const [landData, seaData] = await Promise.all([fetchPark("land"), fetchPark("sea")]);
  const all = [...landData, ...seaData];
  const now = new Date();
  const snapshotTime = hhmm(now);

  writeJson(CURRENT_FILE, {
    generatedAt: now.toISOString(),
    attractions: all,
  });

  const today = todayKey();
  let todayLog = readJsonOrNull(TODAY_FILE);
  if (!todayLog || todayLog.date !== today) {
    if (todayLog && todayLog.date && Array.isArray(todayLog.snapshots) && todayLog.snapshots.length) {
      writeJson(YESTERDAY_FILE, todayLog);
    }
    todayLog = { date: today, snapshots: [] };
  }
  todayLog.snapshots.push({
    at: now.toISOString(),
    hhmm: snapshotTime,
    items: all.map((a) => ({
      park: a.park,
      name: a.name,
      wait: a.wait,
      op: a.operatingCD,
      dpa: a.dpaStatus,
      pp: a.ppStatus,
    })),
  });
  if (todayLog.snapshots.length > 300) {
    todayLog.snapshots = todayLog.snapshots.slice(-300);
  }
  writeJson(TODAY_FILE, todayLog);

  const prevState = readJsonOrNull(STATE_FILE) || { date: today, items: {} };
  if (prevState.date !== today) {
    prevState.date = today;
    prevState.items = {};
  }
  const newState = { date: today, items: {} };
  let detectedDpa = 0;
  let detectedPp = 0;
  all.forEach((a) => {
    const key = `${a.park}|${a.name}`;
    const wasSellingDpa = prevState.items[key]?.dpaSelling;
    const nowSellingDpa = isSellingDpa(a.dpaStatus);
    const wasSellingPp = prevState.items[key]?.ppSelling;
    const nowSellingPp = isSellingPp(a.ppStatus);

    if (wasSellingDpa === true && nowSellingDpa === false) {
      const added = appendDpaSoldOutRecord(a, snapshotTime);
      if (added) detectedDpa += 1;
    }
    if (wasSellingPp === true && nowSellingPp === false) {
      const added = appendPpSoldOutRecord(a, snapshotTime);
      if (added) detectedPp += 1;
    }
    newState.items[key] = {
      dpaSelling: nowSellingDpa,
      ppSelling: nowSellingPp,
      lastSeenAt: snapshotTime,
    };
  });
  writeJson(STATE_FILE, newState);

  appendToHistory(all, today, snapshotTime);

  return { count: all.length, detectedDpa, detectedPp, at: now.toISOString() };
}

function appendToHistory(attractions, today, hhmmStr) {
  let hist = readJsonOrNull(HISTORY_FILE);
  if (!hist || !hist.attractions) hist = { attractions: {} };
  attractions.forEach((a) => {
    const key = `${a.park}|${a.name}`;
    if (!hist.attractions[key]) {
      hist.attractions[key] = { park: a.park, name: a.name, days: {} };
    }
    const rec = hist.attractions[key];
    if (!rec.days[today]) rec.days[today] = [];
    const series = rec.days[today];
    if (series.length && series[series.length - 1].t === hhmmStr) {
      series[series.length - 1].w = a.wait !== null ? Number(a.wait) : null;
    } else {
      series.push({ t: hhmmStr, w: a.wait !== null ? Number(a.wait) : null });
    }
  });
  const cutoff = dateNDaysAgo(HISTORY_MAX_DAYS);
  Object.values(hist.attractions).forEach((rec) => {
    Object.keys(rec.days).forEach((d) => {
      if (d < cutoff) delete rec.days[d];
    });
  });
  writeJson(HISTORY_FILE, hist);
}

function dateNDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function loadHistory() {
  return readJsonOrNull(HISTORY_FILE) || { attractions: {} };
}

function listTrackedAttractions() {
  const cur = loadCurrent();
  return (cur.attractions || []).map((a) => ({ park: a.park, name: a.name }));
}

function getSeriesForAttraction(park, name) {
  const hist = loadHistory();
  const key = `${park}|${name}`;
  const rec = hist.attractions[key];
  const today = todayKey();
  if (!rec) return { today: [], week: [], month: [] };
  const todaySeries = (rec.days[today] || []).map((p) => ({ t: p.t, w: p.w }));
  const cutoffWeek = dateNDaysAgo(7);
  const cutoffMonth = dateNDaysAgo(30);
  const weekDaily = [];
  const monthDaily = [];
  Object.keys(rec.days)
    .sort()
    .forEach((d) => {
      const pts = rec.days[d].filter((p) => Number.isFinite(Number(p.w)));
      if (!pts.length) return;
      const waits = pts.map((p) => Number(p.w));
      const avg = Math.round(waits.reduce((s, n) => s + n, 0) / waits.length);
      const peak = Math.max(...waits);
      const min = Math.min(...waits);
      const entry = { d, avg, peak, min, samples: waits.length };
      if (d >= cutoffMonth) monthDaily.push(entry);
      if (d >= cutoffWeek) weekDaily.push(entry);
    });
  return { today: todaySeries, week: weekDaily, month: monthDaily };
}

function loadCurrent() {
  return readJsonOrNull(CURRENT_FILE) || { generatedAt: null, attractions: [] };
}

function loadTodayLog() {
  return readJsonOrNull(TODAY_FILE) || { date: todayKey(), snapshots: [] };
}

function aggregateTodayByAttraction() {
  const log = loadTodayLog();
  const agg = {};
  log.snapshots.forEach((snap) => {
    snap.items.forEach((it) => {
      const key = `${it.park}|${it.name}`;
      if (!agg[key]) {
        agg[key] = { park: it.park, name: it.name, waits: [], peak: null, peakAt: null };
      }
      if (it.wait !== null && it.wait !== undefined && Number.isFinite(Number(it.wait))) {
        const w = Number(it.wait);
        agg[key].waits.push({ time: snap.hhmm, wait: w });
        if (agg[key].peak === null || w > agg[key].peak) {
          agg[key].peak = w;
          agg[key].peakAt = snap.hhmm;
        }
      }
    });
  });
  return Object.values(agg).map((a) => {
    const ws = a.waits.map((w) => w.wait);
    return {
      park: a.park,
      name: a.name,
      samples: ws.length,
      avgWait: ws.length ? Math.round(ws.reduce((s, n) => s + n, 0) / ws.length) : null,
      peakWait: a.peak,
      peakAt: a.peakAt,
      minWait: ws.length ? Math.min(...ws) : null,
      series: a.waits,
    };
  });
}

function loadYesterdayLog() {
  return readJsonOrNull(YESTERDAY_FILE);
}

module.exports = {
  snapshot,
  loadCurrent,
  loadTodayLog,
  loadYesterdayLog,
  aggregateTodayByAttraction,
  loadHistory,
  listTrackedAttractions,
  getSeriesForAttraction,
  isParkOpenNow,
  PARK_OPEN_HOUR,
  PARK_CLOSE_HOUR,
};
