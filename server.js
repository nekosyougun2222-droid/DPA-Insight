const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const historySync = require("./history-sync");
const eventsSync = require("./events-sync");
const dailySync = require("./daily-sync");
const waittimeSync = require("./waittime-sync");

const { dataPath } = require("./data-dir");

const PORT = process.env.PORT || 8080;
const AUTO_START_MODE = (process.env.AUTO_START_MODE || "web").toLowerCase() === "x" ? "x" : "web";
const AUTO_START_INTERVAL_MINUTES = Math.max(5, Number(process.env.AUTO_START_INTERVAL_MINUTES || 30));
const DATA_FILE = dataPath("data.json");
const ENV_FILE = path.join(__dirname, ".env");

function loadEnvFile() {
  if (!fs.existsSync(ENV_FILE)) return;
  const raw = fs.readFileSync(ENV_FILE, "utf8");
  raw.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const index = trimmed.indexOf("=");
    if (index < 1) return;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^"|"$/g, "");
    if (!process.env[key]) {
      process.env[key] = value;
    }
  });
}

loadEnvFile();

const parkLabel = { land: "ランド", sea: "シー" };

const attractionConfig = {
  land: [
    { name: "美女と野獣", query: "美女と野獣 魔法のものがたり DPA 売り切れ" },
    { name: "ベイマックス", query: "ベイマックスのハッピーライド DPA 売り切れ" },
    { name: "スプラッシュ", query: "スプラッシュマウンテン DPA 売り切れ" },
  ],
  sea: [
    { name: "ソアリン", query: "ソアリン ファンタスティックフライト DPA 売り切れ" },
    { name: "トイマニ", query: "トイストーリーマニア DPA 売り切れ" },
    { name: "センターオブジアース", query: "センターオブジアース DPA 売り切れ" },
    { name: "タワテラ", query: "タワーオブテラー DPA 売り切れ" },
    { name: "アナとエルサのフローズンジャーニー", query: "アナとエルサのフローズンジャーニー DPA 売り切れ" },
    { name: "ラプンツェルのランタンフェスティバル", query: "ラプンツェル ランタンフェスティバル DPA 売り切れ" },
    { name: "ピーターパンのネバーランドアドベンチャー", query: "ピーターパン ネバーランドアドベンチャー DPA 売り切れ" },
  ],
};

const showConfig = {
  land: [
    { name: "イッツ・ア・スウィーツフルタイム！", query: "イッツアスウィーツフルタイム DPA 売り切れ", start: "2026-04-09", end: "2026-06-30" },
    { name: "ディズニー・ハーモニー・イン・カラー", query: "ハーモニーインカラー DPA 売り切れ" },
    { name: "エレクトリカルパレード・ドリームライツ", query: "エレクトリカルパレード ドリームライツ DPA 売り切れ" },
    { name: "Reach for the Stars", query: "Reach for the Stars DPA 売り切れ ディズニー" },
    { name: "ミッキーのマジカルミュージックワールド", query: "マジカルミュージックワールド DPA 売り切れ" },
    { name: "The D-Groovationz4 Live", query: "D-Groovationz4 DPA 売り切れ", start: "2026-09-30" },
  ],
  sea: [
    { name: "ダンス・ザ・グローブ！", query: "ダンスザグローブ DPA 売り切れ", start: "2026-01-14", end: "2027-03-31" },
    { name: "ビリーヴ！シー・オブ・ドリームス", query: "ビリーヴ シーオブドリームス DPA 売り切れ" },
    { name: "ドリームス・テイク・フライト", query: "ドリームステイクフライト DPA 売り切れ" },
  ],
};

function isConfigActive(item, today) {
  if (item.start && today < item.start) return false;
  if (item.end && today > item.end) return false;
  return true;
}

const WEB_SEARCH_SOURCES = [
  {
    name: "Google News RSS",
    buildUrl: (query) =>
      `https://news.google.com/rss/search?q=${encodeURIComponent(query + " 東京ディズニーリゾート")}&hl=ja&gl=JP&ceid=JP:ja`,
  },
];

function combinedConfigByPark() {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const combined = {};
  const parks = new Set([...Object.keys(attractionConfig), ...Object.keys(showConfig)]);
  parks.forEach((park) => {
    combined[park] = [
      ...(attractionConfig[park] || [])
        .filter((i) => isConfigActive(i, todayKey))
        .map((i) => ({ ...i, category: "attraction" })),
      ...(showConfig[park] || [])
        .filter((i) => isConfigActive(i, todayKey))
        .map((i) => ({ ...i, category: "show" })),
    ];
  });
  return combined;
}

const BASE_SOLDOUT_TIME = {
  "美女と野獣": "13:30",
  ベイマックス: "17:30",
  スプラッシュ: "19:00",
  ソアリン: "10:15",
  トイマニ: "14:30",
  センターオブジアース: "17:30",
  タワテラ: "17:30",
  "アナとエルサのフローズンジャーニー": "09:15",
  "ラプンツェルのランタンフェスティバル": "18:30",
  "ピーターパンのネバーランドアドベンチャー": "18:30",
  "イッツ・ア・スウィーツフルタイム！": "11:00",
  "ディズニー・ハーモニー・イン・カラー": "10:45",
  "エレクトリカルパレード・ドリームライツ": "15:30",
  "Reach for the Stars": "16:00",
  "ミッキーのマジカルミュージックワールド": "10:45",
  "The D-Groovationz4 Live": "11:00",
  "ダンス・ザ・グローブ！": "10:00",
  "ビリーヴ！シー・オブ・ドリームス": "10:30",
  "ドリームス・テイク・フライト": "09:30",
};

let automationTimer = null;
const automationState = {
  running: false,
  intervalMinutes: 30,
  mode: "web",
  lastRunAt: null,
  lastResult: null,
  error: null,
};

function defaultStore() {
  return { records: [] };
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultStore(), null, 2), "utf8");
  }
}

function readStore() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw || "{}");
}

function writeStore(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
      if (body.length > 1_000_000) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

function scoreReliability(text) {
  const lower = text.toLowerCase();
  let score = 62;
  if (/スクショ|画像|写真|photo|ss/.test(lower)) score += 14;
  if (/売り切れ|完売|sold out/.test(lower)) score += 10;
  if (/([01]?\d|2[0-3])[:：]([0-5]\d)/.test(text)) score += 8;
  return Math.max(35, Math.min(95, score));
}

function extractTime(text) {
  const colon = text.match(/([01]?\d|2[0-3])[:：]([0-5]\d)/);
  if (colon) return `${String(colon[1]).padStart(2, "0")}:${colon[2]}`;
  const ja = text.match(/([01]?\d|2[0-3])時([0-5]?\d)?分?/);
  if (!ja) return null;
  return `${String(ja[1]).padStart(2, "0")}:${String(ja[2] || "0").padStart(2, "0")}`;
}

function dedupeRecords(existing, incoming) {
  const keys = new Set(
    existing.map((x) => `${x.park}|${x.attraction}|${x.date}|${x.soldOutTime}|${x.rawText}`)
  );
  const appended = [];
  incoming.forEach((item) => {
    const key = `${item.park}|${item.attraction}|${item.date}|${item.soldOutTime}|${item.rawText}`;
    if (!keys.has(key)) {
      keys.add(key);
      appended.push(item);
    }
  });
  return appended;
}

function stripHtml(text) {
  return (text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function unescapeXml(text) {
  return (text || "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseRssItems(xml) {
  const items = [];
  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/g) || [];
  itemMatches.forEach((itemXml) => {
    const title = ((itemXml.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/) || [])[1] ||
      (itemXml.match(/<title>([\s\S]*?)<\/title>/) || [])[1] ||
      "").trim();
    const description = ((itemXml.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) || [])[1] ||
      (itemXml.match(/<description>([\s\S]*?)<\/description>/) || [])[1] ||
      "").trim();
    const pubDate = ((itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || "").trim();
    const link = ((itemXml.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || "").trim();
    items.push({
      title: unescapeXml(stripHtml(title)),
      description: unescapeXml(stripHtml(description)),
      pubDate,
      link,
    });
  });
  return items;
}

function extractDateFromPubDate(pubDate) {
  const d = new Date(pubDate);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function normalizeTimeByContext(time, text) {
  const base = Number(time.slice(0, 2));
  if (/(午後|夕方|夜|pm)/i.test(text) && base < 12) {
    return `${String(base + 12).padStart(2, "0")}:${time.slice(3, 5)}`;
  }
  return time;
}

async function xRecentSearch(query) {
  const rawToken = process.env.X_BEARER_TOKEN || "";
  const token = rawToken.includes("%") ? decodeURIComponent(rawToken) : rawToken;
  if (!token) {
    throw new Error("X_BEARER_TOKEN is missing");
  }
  const endpoint = new URL("https://api.twitter.com/2/tweets/search/recent");
  endpoint.searchParams.set("query", `${query} lang:ja -is:retweet`);
  endpoint.searchParams.set("max_results", "50");
  endpoint.searchParams.set("tweet.fields", "created_at,text");

  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`X API error ${response.status}: ${body}`);
  }
  const json = await response.json();
  return json.data || [];
}

async function collectFromX() {
  const now = new Date();
  const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  const allRecords = [];
  const details = [];

  const combined = combinedConfigByPark();
  for (const park of Object.keys(combined)) {
    for (const item of combined[park]) {
      const tweets = await xRecentSearch(item.query);
      let accepted = 0;
      tweets.forEach((tweet) => {
        const soldOutTime = extractTime(tweet.text || "");
        if (!soldOutTime) return;
        accepted += 1;
        allRecords.push({
          park,
          attraction: item.name,
          category: item.category,
          date: ymd,
          soldOutTime,
          weather: "cloudy",
          crowdLevel: 3,
          source: "x",
          reliability: scoreReliability(tweet.text || ""),
          rawText: tweet.text,
          tweetCreatedAt: tweet.created_at,
          createdAt: new Date().toISOString(),
        });
      });
      details.push({
        park: parkLabel[park],
        attraction: item.name,
        category: item.category,
        fetched: tweets.length,
        accepted,
      });
    }
  }

  const store = readStore();
  const appended = dedupeRecords(store.records, allRecords);
  store.records.push(...appended);
  writeStore(store);

  const result = {
    fetchedTotal: allRecords.length,
    added: appended.length,
    detail: details,
    at: new Date().toISOString(),
  };
  automationState.lastRunAt = result.at;
  automationState.lastResult = result;
  automationState.error = null;
  return result;
}

async function webSearch(query, source) {
  const targetUrl = source.buildUrl(query);
  const response = await fetch(targetUrl, {
    headers: {
      "User-Agent": "DPA-Insight/1.0 (+https://localhost)",
      Accept: "application/rss+xml, application/xml, text/xml, */*",
    },
  });
  if (!response.ok) {
    throw new Error(`Web source error ${response.status} from ${source.name}`);
  }
  const xml = await response.text();
  return parseRssItems(xml);
}

async function collectFromWeb() {
  const allRecords = [];
  const details = [];
  const combined = combinedConfigByPark();
  for (const park of Object.keys(combined)) {
    for (const item of combined[park]) {
      let fetched = 0;
      let accepted = 0;
      for (const source of WEB_SEARCH_SOURCES) {
        try {
          const entries = await webSearch(item.query, source);
          fetched += entries.length;
          entries.forEach((entry) => {
            const mergedText = `${entry.title} ${entry.description}`;
            if (!/(DPA|プレミアアクセス|Premier Access|売り切れ|完売|sold out)/i.test(mergedText)) {
              return;
            }
            const rawTime = extractTime(mergedText);
            if (!rawTime) return;
            accepted += 1;
            allRecords.push({
              park,
              attraction: item.name,
              category: item.category,
              date: extractDateFromPubDate(entry.pubDate),
              soldOutTime: normalizeTimeByContext(rawTime, mergedText),
              weather: "cloudy",
              crowdLevel: 3,
              source: "web",
              reliability: Math.min(90, scoreReliability(mergedText) + 6),
              rawText: mergedText,
              link: entry.link,
              webSource: source.name,
              createdAt: new Date().toISOString(),
            });
          });
        } catch (err) {
          details.push({
            park: parkLabel[park],
            attraction: item.name,
            category: item.category,
            source: source.name,
            fetched: 0,
            accepted: 0,
            error: err.message,
          });
        }
      }
      if (accepted === 0 && fetched > 0) {
        const base = BASE_SOLDOUT_TIME[item.name] || "13:00";
        const [h, m] = base.split(":").map(Number);
        const shiftedMinutes = h * 60 + m - Math.min(40, fetched * 3);
        const inferredHour = String(Math.max(0, Math.floor(shiftedMinutes / 60))).padStart(2, "0");
        const inferredMin = String(Math.max(0, shiftedMinutes % 60)).padStart(2, "0");
        allRecords.push({
          park,
          attraction: item.name,
          category: item.category,
          date: extractDateFromPubDate(new Date().toUTCString()),
          soldOutTime: `${inferredHour}:${inferredMin}`,
          weather: "cloudy",
          crowdLevel: 3,
          source: "web",
          reliability: 48,
          rawText: `Web mentions(${fetched}) inferred-time fallback`,
          link: "",
          webSource: "InferenceFallback",
          createdAt: new Date().toISOString(),
        });
      }
      details.push({
        park: parkLabel[park],
        attraction: item.name,
        category: item.category,
        source: "WEB_TOTAL",
        fetched,
        accepted,
      });
    }
  }

  const store = readStore();
  const appended = dedupeRecords(store.records, allRecords);
  store.records.push(...appended);
  writeStore(store);

  const result = {
    mode: "web",
    fetchedTotal: allRecords.length,
    added: appended.length,
    detail: details,
    at: new Date().toISOString(),
  };
  automationState.lastRunAt = result.at;
  automationState.lastResult = result;
  automationState.error = null;
  return result;
}

async function collectMain() {
  return collectFromWeb();
}

function startAutomation(intervalMinutes, mode = "web") {
  if (automationTimer) clearInterval(automationTimer);
  automationState.running = true;
  automationState.intervalMinutes = intervalMinutes;
  automationState.mode = mode;
  automationTimer = setInterval(async () => {
    try {
      if (automationState.mode === "x") {
        await collectFromX();
      } else {
        await collectFromWeb();
      }
    } catch (err) {
      automationState.error = err.message;
    }
  }, intervalMinutes * 60 * 1000);
}

async function runOneCycleByMode(mode) {
  if (mode === "x") return collectFromX();
  return collectFromWeb();
}

function stopAutomation() {
  if (automationTimer) clearInterval(automationTimer);
  automationTimer = null;
  automationState.running = false;
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".manifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function serveStatic(req, res, pathname) {
  const filePath = pathname === "/" ? "/index.html" : pathname;
  const safePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const absolutePath = path.join(__dirname, safePath);
  if (!absolutePath.startsWith(__dirname)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }
  fs.readFile(absolutePath, (err, data) => {
    if (err) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }
    const ext = path.extname(absolutePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const headers = { "Content-Type": contentType };

    // Service Worker は毎回最新を取るため no-cache
    if (pathname === "/sw.js") {
      headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
      headers["Service-Worker-Allowed"] = "/";
    } else if (
      pathname === "/manifest.webmanifest" ||
      pathname === "/index.html" ||
      pathname === "/"
    ) {
      headers["Cache-Control"] = "no-cache";
    } else if (ext === ".png" || ext === ".svg" || ext === ".ico" || ext === ".jpg" || ext === ".jpeg" || ext === ".webp") {
      headers["Cache-Control"] = "public, max-age=2592000";
    } else if (ext === ".js" || ext === ".css") {
      headers["Cache-Control"] = "public, max-age=3600";
    }

    res.writeHead(200, headers);
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;

  if (req.method === "GET" && pathname === "/api/records") {
    const store = readStore();
    sendJson(res, 200, { records: store.records });
    return;
  }

  if (req.method === "GET" && pathname === "/api/history") {
    const data = historySync.loadHistory();
    sendJson(res, 200, data);
    return;
  }

  if (req.method === "POST" && pathname === "/api/history/sync") {
    historySync
      .syncHistory()
      .then((result) => {
        sendJson(res, 200, {
          syncedAt: result.syncedAt,
          count: result.count,
          source: result.source,
        });
      })
      .catch((err) => {
        sendJson(res, 500, { error: err.message });
      });
    return;
  }

  if (req.method === "POST" && pathname === "/api/events/sync") {
    eventsSync
      .syncEvents()
      .then((result) => {
        sendJson(res, 200, {
          lastUpdated: result.lastUpdated,
          scrapedCount: result.scrapedCount,
          totalEvents: result.events.length,
          errors: result.scrapeErrors || [],
        });
      })
      .catch((err) => {
        sendJson(res, 500, { error: err.message });
      });
    return;
  }

  if (req.method === "GET" && pathname === "/api/daily-summaries") {
    const all = dailySync.loadSummaries();
    sendJson(res, 200, all);
    return;
  }

  if (req.method === "POST" && pathname === "/api/daily-summaries/run") {
    parseBody(req)
      .then((body) => {
        const targetDate = body && body.date ? body.date : null;
        const summary = dailySync.runDailySummary(targetDate, historySync.loadHistory);
        sendJson(res, 200, summary);
      })
      .catch((err) => sendJson(res, 500, { error: err.message }));
    return;
  }

  if (req.method === "GET" && pathname === "/api/waittimes/current") {
    sendJson(res, 200, waittimeSync.loadCurrent());
    return;
  }

  if (req.method === "GET" && pathname === "/api/waittimes/today") {
    sendJson(res, 200, {
      date: dailySync.todayKey(),
      summary: waittimeSync.aggregateTodayByAttraction(),
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/waittimes/series") {
    const park = url.searchParams.get("park") || "land";
    const name = url.searchParams.get("name") || "";
    if (!name) {
      sendJson(res, 400, { error: "name query required" });
      return;
    }
    sendJson(res, 200, {
      park,
      name,
      ...waittimeSync.getSeriesForAttraction(park, name),
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/waittimes/attractions") {
    sendJson(res, 200, { attractions: waittimeSync.listTrackedAttractions() });
    return;
  }

  if (req.method === "POST" && pathname === "/api/waittimes/sync") {
    waittimeSync
      .snapshot()
      .then((result) => sendJson(res, 200, result))
      .catch((err) => sendJson(res, 500, { error: err.message }));
    return;
  }

  if (req.method === "GET" && pathname === "/api/events") {
    const eventsFile = dataPath("events.json");
    if (!fs.existsSync(eventsFile)) {
      sendJson(res, 200, { events: [], holidays: [], schoolBreaks: [], overseasPeaks: [] });
      return;
    }
    const raw = fs.readFileSync(eventsFile, "utf8");
    try {
      sendJson(res, 200, JSON.parse(raw));
    } catch (err) {
      sendJson(res, 500, { error: `events.json parse error: ${err.message}` });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/collect-x") {
    try {
      const result = await collectFromX();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/collect-web") {
    try {
      const result = await collectFromWeb();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/collect-main") {
    try {
      const result = await collectMain();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return;
  }

  if (req.method === "GET" && pathname === "/api/automation/status") {
    sendJson(res, 200, automationState);
    return;
  }

  if (req.method === "POST" && pathname === "/api/automation/start") {
    try {
      const body = await parseBody(req);
      const intervalMinutes = Math.max(5, Number(body.intervalMinutes || 30));
      const mode = body.mode === "x" ? "x" : "web";
      startAutomation(intervalMinutes, mode);
      sendJson(res, 200, { ok: true, automationState });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/automation/stop") {
    stopAutomation();
    sendJson(res, 200, { ok: true, automationState });
    return;
  }

  if (req.method === "DELETE" && pathname === "/api/records") {
    writeStore(defaultStore());
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "GET" && (pathname === "/healthz" || pathname === "/api/health")) {
    sendJson(res, 200, { ok: true, ts: new Date().toISOString() });
    return;
  }

  serveStatic(req, res, pathname);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`DPA Insight server is running on port ${PORT}`);
  startAutomation(AUTO_START_INTERVAL_MINUTES, AUTO_START_MODE);
  runOneCycleByMode(AUTO_START_MODE).catch((err) => {
    automationState.error = err.message;
    console.error(`Initial auto collect failed: ${err.message}`);
  });
  console.log(
    `Auto collection started automatically (${AUTO_START_MODE}, every ${AUTO_START_INTERVAL_MINUTES} min)`
  );

  if (historySync.historyIsStale()) {
    console.log("Historical data is stale. Syncing from yosocal...");
    historySync
      .syncHistory()
      .then((result) => {
        console.log(`History synced: ${result.count} rows @ ${result.syncedAt}`);
      })
      .catch((err) => {
        console.error(`History sync failed: ${err.message}`);
      });
  } else {
    const data = historySync.loadHistory();
    console.log(`History cache ok (${data.count} rows, synced ${data.syncedAt})`);
  }

  if (eventsSync.eventsAreStale()) {
    console.log("Event catalog is stale. Syncing from tokyodisneyresort.jp...");
    eventsSync
      .syncEvents()
      .then((result) => {
        console.log(`Events synced: ${result.events.length} events`);
      })
      .catch((err) => {
        console.error(`Events sync failed: ${err.message}`);
      });
  }

  scheduleDailySummary();
  scheduleWaittimePolling();
});

function scheduleWaittimePolling() {
  const poll = async () => {
    if (!waittimeSync.isParkOpenNow()) {
      return;
    }
    try {
      const result = await waittimeSync.snapshot();
      if (result.detectedDpa) {
        console.log(
          `[waittime] ${result.at} DPA売り切れ検知 ${result.detectedDpa}件 / 全${result.count}施設`
        );
      }
    } catch (err) {
      console.error(`[waittime] snapshot failed: ${err.message}`);
    }
  };
  poll();
  setInterval(poll, 10 * 60 * 1000);
}

function scheduleDailySummary() {
  const tryDailyRun = () => {
    try {
      const targetDate = dailySync.todayKey();
      if (
        !dailySync.hasSummaryFor(targetDate) &&
        dailySync.isAfterClosingCutoff()
      ) {
        const summary = dailySync.runDailySummary(
          targetDate,
          historySync.loadHistory
        );
        const landN = summary.parks.land.dpaCount;
        const seaN = summary.parks.sea.dpaCount;
        console.log(
          `[daily-summary] ${targetDate} aggregated at ${new Date().toLocaleTimeString(
            "ja-JP"
          )} (Land DPA ${landN} / Sea DPA ${seaN})`
        );
      }
    } catch (err) {
      console.error(`[daily-summary] failed: ${err.message}`);
    }
  };
  tryDailyRun();
  setInterval(tryDailyRun, 5 * 60 * 1000);
}
