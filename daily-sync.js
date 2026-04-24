const fs = require("fs");
const { dataPath } = require("./data-dir");

const SUMMARY_FILE = dataPath("daily-summaries.json");
const DATA_FILE = dataPath("data.json");
const EVENTS_FILE = dataPath("events.json");
const WAITTIME_TODAY_FILE = dataPath("waittime-today.json");
const WAITTIME_YESTERDAY_FILE = dataPath("waittime-yesterday.json");

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function loadSummaries() {
  if (!fs.existsSync(SUMMARY_FILE)) {
    return { entries: [], lastSyncedAt: null };
  }
  try {
    const raw = fs.readFileSync(SUMMARY_FILE, "utf8");
    const data = JSON.parse(raw);
    if (!Array.isArray(data.entries)) data.entries = [];
    return data;
  } catch {
    return { entries: [], lastSyncedAt: null };
  }
}

function saveSummaries(data) {
  fs.writeFileSync(SUMMARY_FILE, JSON.stringify(data, null, 2), "utf8");
}

function loadRecords() {
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed.records || [];
  } catch {
    return [];
  }
}

function loadEvents() {
  if (!fs.existsSync(EVENTS_FILE)) return { events: [] };
  try {
    return JSON.parse(fs.readFileSync(EVENTS_FILE, "utf8"));
  } catch {
    return { events: [] };
  }
}

function loadWaittimeToday(targetDate) {
  for (const file of [WAITTIME_TODAY_FILE, WAITTIME_YESTERDAY_FILE]) {
    if (!fs.existsSync(file)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(file, "utf8"));
      if (data && data.date === targetDate) return data;
    } catch {
      // ignore
    }
  }
  return null;
}

function aggregateWaittimes(log) {
  if (!log || !Array.isArray(log.snapshots)) return {};
  const agg = {};
  log.snapshots.forEach((snap) => {
    (snap.items || []).forEach((it) => {
      const key = `${it.park}|${it.name}`;
      if (!agg[key]) {
        agg[key] = {
          park: it.park,
          name: it.name,
          waits: [],
          peakWait: null,
          peakAt: null,
        };
      }
      const w = Number(it.wait);
      if (Number.isFinite(w)) {
        agg[key].waits.push(w);
        if (agg[key].peakWait === null || w > agg[key].peakWait) {
          agg[key].peakWait = w;
          agg[key].peakAt = snap.hhmm;
        }
      }
    });
  });
  const byPark = { land: [], sea: [] };
  Object.values(agg).forEach((a) => {
    if (!byPark[a.park]) byPark[a.park] = [];
    const avg = a.waits.length
      ? Math.round(a.waits.reduce((s, n) => s + n, 0) / a.waits.length)
      : null;
    byPark[a.park].push({
      name: a.name,
      samples: a.waits.length,
      avgWait: avg,
      peakWait: a.peakWait,
      peakAt: a.peakAt,
      minWait: a.waits.length ? Math.min(...a.waits) : null,
    });
  });
  Object.keys(byPark).forEach((p) => {
    byPark[p].sort((a, b) => (b.avgWait || 0) - (a.avgWait || 0));
  });
  return byPark;
}

function average(nums) {
  const valid = nums.filter((n) => Number.isFinite(n));
  if (!valid.length) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function timeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== "string") return null;
  const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function minutesToTime(mins) {
  if (mins === null || mins === undefined) return null;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function aggregateForDate(targetDate, historyLoader) {
  const records = loadRecords().filter((r) => r.date === targetDate);
  const eventsStore = loadEvents();
  const activeEvents = (eventsStore.events || []).filter(
    (e) => targetDate >= e.start && targetDate <= e.end
  );

  const historyStore = historyLoader ? historyLoader() : { entries: [] };
  const dailyHistory = (historyStore.entries || []).filter((h) => h.date === targetDate);

  const waittimeLog = loadWaittimeToday(targetDate);
  const waittimesByPark = aggregateWaittimes(waittimeLog);

  const parks = {};
  ["land", "sea"].forEach((park) => {
    const parkRecords = records.filter((r) => r.park === park);
    const h = dailyHistory.find((x) => x.park === park);
    const evs = activeEvents.filter((e) => e.park === park);

    const byAttraction = {};
    parkRecords.forEach((r) => {
      const key = r.attraction;
      if (!byAttraction[key]) {
        byAttraction[key] = {
          attraction: key,
          category: r.category || null,
          samples: 0,
          timesMin: [],
          reliabilities: [],
          sources: new Set(),
        };
      }
      const t = timeToMinutes(r.soldOutTime);
      if (t !== null) byAttraction[key].timesMin.push(t);
      byAttraction[key].reliabilities.push(Number(r.reliability || 0));
      byAttraction[key].sources.add(r.source || "unknown");
      byAttraction[key].samples += 1;
    });

    const dpaSummary = Object.values(byAttraction).map((a) => {
      const avgMin = average(a.timesMin);
      const earliest = a.timesMin.length ? Math.min(...a.timesMin) : null;
      return {
        attraction: a.attraction,
        category: a.category,
        samples: a.samples,
        avgSoldOutTime: avgMin !== null ? minutesToTime(Math.round(avgMin)) : null,
        earliestSoldOutTime: earliest !== null ? minutesToTime(earliest) : null,
        avgReliability: Math.round(average(a.reliabilities) || 0),
        sources: Array.from(a.sources),
      };
    });

    dpaSummary.sort((a, b) =>
      (a.avgSoldOutTime || "23:59").localeCompare(b.avgSoldOutTime || "23:59")
    );

    const wt = (waittimesByPark[park] || []).filter((x) => x.samples > 0);
    const parkAvgFromWaits = wt.length
      ? Math.round(wt.reduce((s, n) => s + (n.avgWait || 0), 0) / wt.length)
      : null;
    const highest = wt[0] || null;

    parks[park] = {
      crowdLevel: h?.crowdLevel ?? null,
      avgWait: h?.avgWait ?? parkAvgFromWaits ?? null,
      dpaCount: parkRecords.length,
      uniqueAttractions: Object.keys(byAttraction).length,
      fastestSoldOut: dpaSummary.length ? dpaSummary[0] : null,
      dpa: dpaSummary,
      activeEvents: evs.map((e) => ({
        name: e.name,
        impact: e.impact || 0,
        start: e.start,
        end: e.end,
      })),
      waittimes: wt,
      waittimeHighest: highest,
      waittimeTrackedCount: wt.length,
    };
  });

  return {
    date: targetDate,
    generatedAt: new Date().toISOString(),
    parks,
  };
}

function runDailySummary(targetDate, historyLoader) {
  const date = targetDate || todayKey();
  const summary = aggregateForDate(date, historyLoader);
  const all = loadSummaries();
  all.entries = all.entries.filter((e) => e.date !== date);
  all.entries.push(summary);
  all.entries.sort((a, b) => b.date.localeCompare(a.date));
  if (all.entries.length > 800) all.entries = all.entries.slice(0, 800);
  all.lastSyncedAt = new Date().toISOString();
  saveSummaries(all);
  return summary;
}

function hasSummaryFor(date) {
  const all = loadSummaries();
  return all.entries.some((e) => e.date === date);
}

function isAfterEndOfDay(threshold = { hour: 23, minute: 30 }) {
  const now = new Date();
  return (
    now.getHours() > threshold.hour ||
    (now.getHours() === threshold.hour && now.getMinutes() >= threshold.minute)
  );
}

function isAfterMorningCutoff(threshold = { hour: 8, minute: 55 }) {
  const now = new Date();
  return (
    now.getHours() > threshold.hour ||
    (now.getHours() === threshold.hour && now.getMinutes() >= threshold.minute)
  );
}

function isAfterClosingCutoff(threshold = { hour: 20, minute: 55 }) {
  const now = new Date();
  return (
    now.getHours() > threshold.hour ||
    (now.getHours() === threshold.hour && now.getMinutes() >= threshold.minute)
  );
}

module.exports = {
  runDailySummary,
  loadSummaries,
  aggregateForDate,
  hasSummaryFor,
  isAfterEndOfDay,
  isAfterMorningCutoff,
  isAfterClosingCutoff,
  todayKey,
  yesterdayKey,
};
