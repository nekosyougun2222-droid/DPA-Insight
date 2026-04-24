const fs = require("fs");
const { dataPath } = require("./data-dir");

const EVENTS_FILE = dataPath("events.json");

const SOURCES = [
  { park: "land", url: "https://www.tokyodisneyresort.jp/tdl/event/" },
  { park: "sea", url: "https://www.tokyodisneyresort.jp/tds/event.html" },
];

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

const IMPACT_RULES = [
  { match: /25周年|アニバーサリー|周年|ジュビリー/, impact: 3 },
  { match: /ハロウィーン|クリスマス|お正月|カウントダウン/, impact: 2 },
  { match: /パルパルーザ|フード.?ワイン|ファンタイム|ラソス|サマー|イースター|七夕/, impact: 1 },
  { match: /プログラム|特別バージョン|スター.?ツアーズ|グルート|ライブ/, impact: 0 },
];

function inferImpact(name) {
  for (const rule of IMPACT_RULES) {
    if (rule.match.test(name)) return rule.impact;
  }
  return 1;
}

function normalizeYmd(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function cleanName(raw) {
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchText(url) {
  const r = await fetch(url, {
    headers: {
      "User-Agent": UA,
      "Accept-Language": "ja,en;q=0.9",
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!r.ok) throw new Error(`fetch ${url} -> ${r.status}`);
  return await r.text();
}

function hasJapaneseKana(s) {
  return /[\u3040-\u309f\u30a0-\u30ff]/.test(s);
}

function validDate(y, m, d) {
  if (!(y >= 2020 && y <= 2099)) return false;
  if (!(m >= 1 && m <= 12)) return false;
  if (!(d >= 1 && d <= 31)) return false;
  return true;
}

function parseCardEvents(html, park) {
  const results = [];
  const cardRe = new RegExp(
    "<h3[^>]*class=\"heading3\"[^>]*>([\\s\\S]*?)</h3>" +
      "((?:(?!<h3)[\\s\\S])*?)" +
      "(\\d{4})年(\\d{1,2})月(\\d{1,2})日（[^）]+）\\s*～\\s*(?:(\\d{4})年)?(\\d{1,2})月(\\d{1,2})日（[^）]+）",
    "g"
  );
  let m;
  while ((m = cardRe.exec(html)) !== null) {
    const name = cleanName(m[1]);
    const startY = Number(m[3]);
    const startM = Number(m[4]);
    const startD = Number(m[5]);
    const endY = m[6] ? Number(m[6]) : startY;
    const endM = Number(m[7]);
    const endD = Number(m[8]);
    const adjustedEndY = endM < startM && !m[6] ? startY + 1 : endY;
    if (!name || name.length > 80) continue;
    if (!hasJapaneseKana(name)) continue;
    if (!validDate(startY, startM, startD)) continue;
    if (!validDate(adjustedEndY, endM, endD)) continue;
    results.push({
      name,
      park,
      start: normalizeYmd(startY, startM, startD),
      end: normalizeYmd(adjustedEndY, endM, endD),
      impact: inferImpact(name),
      source: "tokyodisneyresort",
    });
  }
  return results;
}

function parseUpcomingEvents(html, park) {
  const results = [];
  const pRe = new RegExp(
    "<p class=\"text\">([\\s\\S]*?)<br\\s*/?>\\s*" +
      "(\\d{4})年(\\d{1,2})月(\\d{1,2})日[^<]*～\\s*(?:(\\d{4})年)?(\\d{1,2})月(\\d{1,2})日[^<]*</p>",
    "g"
  );
  let m;
  while ((m = pRe.exec(html)) !== null) {
    const name = cleanName(m[1]);
    const startY = Number(m[2]);
    const startM = Number(m[3]);
    const startD = Number(m[4]);
    const endY = m[5] ? Number(m[5]) : startY;
    const endM = Number(m[6]);
    const endD = Number(m[7]);
    const adjustedEndY = endM < startM && !m[5] ? startY + 1 : endY;
    if (!name || name.length > 80) continue;
    if (!hasJapaneseKana(name)) continue;
    if (!validDate(startY, startM, startD)) continue;
    if (!validDate(adjustedEndY, endM, endD)) continue;
    results.push({
      name,
      park,
      start: normalizeYmd(startY, startM, startD),
      end: normalizeYmd(adjustedEndY, endM, endD),
      impact: inferImpact(name),
      source: "tokyodisneyresort",
    });
  }
  return results;
}

function dedupe(events) {
  const seen = new Map();
  for (const ev of events) {
    const key = `${ev.park}|${ev.name}|${ev.start}|${ev.end}`;
    if (!seen.has(key)) seen.set(key, ev);
  }
  return Array.from(seen.values());
}

function loadFile() {
  if (!fs.existsSync(EVENTS_FILE)) {
    return { events: [], holidays: [], schoolBreaks: [], overseasPeaks: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(EVENTS_FILE, "utf8"));
  } catch {
    return { events: [], holidays: [], schoolBreaks: [], overseasPeaks: [] };
  }
}

function saveFile(payload) {
  fs.writeFileSync(EVENTS_FILE, JSON.stringify(payload, null, 2));
}

async function syncEvents() {
  const scraped = [];
  const errors = [];
  for (const src of SOURCES) {
    try {
      const html = await fetchText(src.url);
      scraped.push(...parseCardEvents(html, src.park));
      scraped.push(...parseUpcomingEvents(html, src.park));
    } catch (e) {
      errors.push(`${src.park}: ${e.message}`);
    }
  }
  const current = loadFile();
  const manualEvents = (current.events || []).filter(
    (e) => !e.source || e.source === "manual"
  );
  const merged = dedupe([...manualEvents, ...scraped]);
  merged.sort((a, b) => a.start.localeCompare(b.start));
  const payload = {
    ...current,
    events: merged,
    lastUpdated: new Date().toISOString(),
    scrapedCount: scraped.length,
    scrapeErrors: errors,
  };
  saveFile(payload);
  return payload;
}

function eventsAreStale(maxAgeHours = 24) {
  const data = loadFile();
  if (!data.lastUpdated) return true;
  const last = new Date(data.lastUpdated).getTime();
  if (!Number.isFinite(last)) return true;
  return Date.now() - last > maxAgeHours * 60 * 60 * 1000;
}

module.exports = { syncEvents, eventsAreStale, EVENTS_FILE };
