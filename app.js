const ALERT_KEY = "dpaInsightAlertSettings";

const parkLabel = { land: "ランド", sea: "シー" };
const weatherLabel = { sunny: "晴れ", cloudy: "くもり", rainy: "雨" };
const sourceLabel = { official: "公式", x: "X", web: "Web" };
const weekdayLabel = ["日", "月", "火", "水", "木", "金", "土"];
const attractionsByPark = {
  land: [
    { name: "美女と野獣", fullName: "美女と野獣\"魔法のものがたり\"", price: 2000 },
    { name: "ベイマックス", fullName: "ベイマックスのハッピーライド", price: 1500 },
    { name: "スプラッシュ", fullName: "スプラッシュ・マウンテン", price: 1500 },
  ],
  sea: [
    { name: "ソアリン", fullName: "ソアリン：ファンタスティック・フライト", price: 2000 },
    { name: "トイマニ", fullName: "トイ・ストーリー・マニア！", price: 2000 },
    { name: "センターオブジアース", fullName: "センター・オブ・ジ・アース", price: 1500 },
    { name: "タワテラ", fullName: "タワー・オブ・テラー", price: 1500 },
    { name: "アナとエルサのフローズンジャーニー", fullName: "アナとエルサのフローズンジャーニー", price: 2000 },
    { name: "ラプンツェルのランタンフェスティバル", fullName: "ラプンツェルのランタンフェスティバル", price: 2000 },
    { name: "ピーターパンのネバーランドアドベンチャー", fullName: "ピーターパンのネバーランドアドベンチャー", price: 2000 },
  ],
};

const showsByPark = {
  land: [
    { name: "イッツ・ア・スウィーツフルタイム！", fullName: "イッツ・ア・スウィーツフルタイム！", price: 2500, start: "2026-04-09", end: "2026-06-30" },
    { name: "ディズニー・ハーモニー・イン・カラー", fullName: "ディズニー・ハーモニー・イン・カラー", price: 2500 },
    { name: "エレクトリカルパレード・ドリームライツ", fullName: "東京ディズニーランド・エレクトリカルパレード・ドリームライツ", price: 2500 },
    { name: "Reach for the Stars", fullName: "Reach for the Stars", price: 2500 },
    { name: "ミッキーのマジカルミュージックワールド", fullName: "ミッキーのマジカルミュージックワールド", price: 2500 },
    { name: "The D-Groovationz4 Live", fullName: "The D-Groovationz4 Live: Happy! Funky! Groovy! Tour", price: 2500, start: "2026-09-30" },
  ],
  sea: [
    { name: "ダンス・ザ・グローブ！", fullName: "ダンス・ザ・グローブ！", price: 2500, start: "2026-01-14", end: "2027-03-31" },
    { name: "ビリーヴ！シー・オブ・ドリームス", fullName: "ビリーヴ！～シー・オブ・ドリームス～", price: 2500 },
    { name: "ドリームス・テイク・フライト", fullName: "ドリームス・テイク・フライト", price: 2500 },
  ],
};

const listsByCategory = {
  attractions: attractionsByPark,
  shows: showsByPark,
};

let activeCategory = "attractions";

function itemsForPark(park) {
  return (listsByCategory[activeCategory] || attractionsByPark)[park] || [];
}

function isItemActive(item, dateKey) {
  if (item.start && dateKey < item.start) return false;
  if (item.end && dateKey > item.end) return false;
  return true;
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function currentList(park) {
  const today = todayKey();
  return itemsForPark(park)
    .filter((it) => isItemActive(it, today))
    .map((it) => it.name);
}

function itemMetaMap(park) {
  const m = {};
  itemsForPark(park).forEach((it) => {
    m[it.name] = it;
  });
  return m;
}

const autoForm = document.getElementById("auto-form");
const predictForm = document.getElementById("predict-form");
const recordsBody = document.getElementById("records-body");
const estimatesBody = document.getElementById("estimates-body");
const predictResult = document.getElementById("predict-result");
const clearDataButton = document.getElementById("clear-data");
const autoStatus = document.getElementById("auto-status");
const runEstimationButton = document.getElementById("run-estimation");
const collectNowButton = document.getElementById("collect-now");
const stopAutoButton = document.getElementById("stop-auto");
const intervalInput = document.getElementById("interval-minutes");
const alertForm = document.getElementById("alert-form");
const alertStatus = document.getElementById("alert-status");
const alertInput = document.getElementById("alert-before-minutes");
const notifyTestButton = document.getElementById("notify-test");
const parkToggleBtn = document.getElementById("park-toggle");
const weeklyParkSelect = {
  get value() {
    return parkToggleBtn?.dataset.park || "land";
  },
  set value(v) {
    if (parkToggleBtn) parkToggleBtn.dataset.park = v;
  },
};
const PARK_LABELS = {
  land: { icon: "🏰", name: "東京ディズニーランド", other: "シーへ切替" },
  sea: { icon: "🌊", name: "東京ディズニーシー", other: "ランドへ切替" },
};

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

let crowdSensitivityCache = null;
let crowdModelCache = null;

const FEATURE_KEYS = [
  "crowdLevel",
  "weekend",
  "friday",
  "isHoliday",
  "schoolBreak",
  "overseas",
  "weatherSunny",
  "weatherRainy",
  "eventImpact",
  "sinMonth",
  "cosMonth",
  "sinDOY",
  "cosDOY",
];

function buildFeatureVectorFromDate(date, park, { crowdLevel = 3, weather = "cloudy" } = {}) {
  const ctx = buildDayContext(date, park);
  const d = new Date(`${date}T00:00:00`);
  const wd = d.getDay();
  const month = d.getMonth() + 1;
  const doy = Math.floor(
    (d - new Date(d.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24)
  );
  const eventImpact = (ctx.eventsToday || []).reduce(
    (s, e) => s + Number(e.impact || 0),
    0
  );
  return {
    crowdLevel: Number(crowdLevel || 3),
    weekend: wd === 0 || wd === 6 ? 1 : 0,
    friday: wd === 5 ? 1 : 0,
    isHoliday: ctx.isHoliday ? 1 : 0,
    schoolBreak: ctx.schoolBreak ? 1 : 0,
    overseas: ctx.overseas ? 1 : 0,
    weatherSunny: weather === "sunny" ? 1 : 0,
    weatherRainy: weather === "rainy" ? 1 : 0,
    eventImpact,
    sinMonth: Math.sin((2 * Math.PI * month) / 12),
    cosMonth: Math.cos((2 * Math.PI * month) / 12),
    sinDOY: Math.sin((2 * Math.PI * doy) / 365),
    cosDOY: Math.cos((2 * Math.PI * doy) / 365),
  };
}

function solveLinear(A, b) {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i += 1) {
    let maxRow = i;
    for (let k = i + 1; k < n; k += 1) {
      if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) maxRow = k;
    }
    [M[i], M[maxRow]] = [M[maxRow], M[i]];
    if (Math.abs(M[i][i]) < 1e-10) return null;
    for (let k = i + 1; k < n; k += 1) {
      const factor = M[k][i] / M[i][i];
      for (let j = i; j <= n; j += 1) M[k][j] -= factor * M[i][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j += 1) x[i] -= M[i][j] * x[j];
    x[i] /= M[i][i];
  }
  return x;
}

function fitRidge(rows, featureKeys, lambda) {
  const n = rows.length;
  const p = featureKeys.length + 1;
  const X = rows.map((r) => [1, ...featureKeys.map((k) => Number(r.features[k] || 0))]);
  const y = rows.map((r) => r.y);
  const XtX = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let a = 0; a < p; a += 1) {
      for (let b = 0; b < p; b += 1) XtX[a][b] += X[i][a] * X[i][b];
    }
  }
  for (let a = 1; a < p; a += 1) XtX[a][a] += lambda;
  const Xty = new Array(p).fill(0);
  for (let i = 0; i < n; i += 1) {
    for (let a = 0; a < p; a += 1) Xty[a] += X[i][a] * y[i];
  }
  const beta = solveLinear(XtX, Xty);
  if (!beta) return null;

  const meanY = y.reduce((a, b) => a + b, 0) / n;
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i += 1) {
    let yhat = beta[0];
    for (let a = 1; a < p; a += 1) yhat += beta[a] * X[i][a];
    ssRes += (y[i] - yhat) ** 2;
    ssTot += (y[i] - meanY) ** 2;
  }
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
  const coefMap = { _bias_: beta[0] };
  featureKeys.forEach((k, i) => {
    coefMap[k] = beta[i + 1];
  });
  return { coefMap, featureKeys, n, r2, lambda };
}

function predictResidualFromModel(model, features) {
  if (!model) return 0;
  let sum = model.coefMap._bias_;
  model.featureKeys.forEach((k) => {
    sum += (model.coefMap[k] || 0) * Number(features[k] || 0);
  });
  return sum;
}

function computeCrowdSensitivity() {
  const valid = recordsCache.filter((r) => {
    const mins = timeToMinutes(r.soldOutTime);
    return mins !== null && Number(r.crowdLevel) >= 1 && Number(r.crowdLevel) <= 5;
  });
  if (valid.length < 5) return null;

  const sums = {};
  const counts = {};
  valid.forEach((r) => {
    const mins = timeToMinutes(r.soldOutTime);
    const key = `${r.park}|${r.attraction}|${r.passType || "dpa"}`;
    sums[key] = (sums[key] || 0) + mins;
    counts[key] = (counts[key] || 0) + 1;
  });
  const means = {};
  Object.keys(sums).forEach((k) => {
    means[k] = sums[k] / counts[k];
  });

  const xs = [];
  const ys = [];
  valid.forEach((r) => {
    const key = `${r.park}|${r.attraction}|${r.passType || "dpa"}`;
    if (counts[key] < 2) return;
    const mins = timeToMinutes(r.soldOutTime);
    xs.push(Number(r.crowdLevel));
    ys.push(mins - means[key]);
  });
  if (xs.length < 5) return null;

  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return null;
  const slope = num / den;
  return { slope, n };
}

function computeCrowdModel() {
  const valid = recordsCache.filter((r) => {
    const m = timeToMinutes(r.soldOutTime);
    return m !== null && Number(r.crowdLevel) >= 1 && Number(r.crowdLevel) <= 5;
  });
  if (valid.length < 15) return null;

  const groups = {};
  valid.forEach((r) => {
    const k = `${r.park}|${r.attraction}|${r.passType || "dpa"}`;
    (groups[k] = groups[k] || []).push(r);
  });
  const means = {};
  Object.entries(groups).forEach(([k, arr]) => {
    means[k] =
      arr.reduce((s, r) => s + timeToMinutes(r.soldOutTime), 0) / arr.length;
  });

  const rows = [];
  valid.forEach((r) => {
    const k = `${r.park}|${r.attraction}|${r.passType || "dpa"}`;
    if (groups[k].length < 2) return;
    const features = buildFeatureVectorFromDate(r.date, r.park, {
      crowdLevel: r.crowdLevel,
      weather: r.weather,
    });
    const y = timeToMinutes(r.soldOutTime) - means[k];
    rows.push({ features, y });
  });
  if (rows.length < 15) return null;

  const lambda = Math.max(3, rows.length / 6);
  return fitRidge(rows, FEATURE_KEYS, lambda);
}

function refreshCrowdSensitivity() {
  crowdSensitivityCache = computeCrowdSensitivity();
  crowdModelCache = computeCrowdModel();
}

function baseSoldoutEstimate(name, ctxOrCrowdLevel) {
  const base = BASE_SOLDOUT_TIME[name];
  if (!base) return null;
  const [h, m] = base.split(":").map(Number);
  let minutes = h * 60 + m;

  const ctx =
    typeof ctxOrCrowdLevel === "object" && ctxOrCrowdLevel !== null
      ? ctxOrCrowdLevel
      : { crowdLevel: ctxOrCrowdLevel };
  const crowdLevel = Number(ctx.crowdLevel || 3);

  if (crowdModelCache && ctx.date && ctx.park) {
    const features = buildFeatureVectorFromDate(ctx.date, ctx.park, {
      crowdLevel,
      weather: ctx.weather || "cloudy",
    });
    minutes += predictResidualFromModel(crowdModelCache, features);
  } else if (crowdSensitivityCache) {
    minutes += (crowdLevel - 3) * crowdSensitivityCache.slope;
  }

  minutes = Math.max(9 * 60, Math.min(22 * 60, Math.round(minutes)));
  return minutes;
}
function updateParkToggleLabel() {
  if (!parkToggleBtn) return;
  const park = parkToggleBtn.dataset.park === "sea" ? "sea" : "land";
  const meta = PARK_LABELS[park];
  const iconEl = parkToggleBtn.querySelector(".park-toggle-icon");
  const labelEl = parkToggleBtn.querySelector(".park-toggle-label");
  const hintEl = parkToggleBtn.querySelector(".park-toggle-hint");
  if (iconEl) iconEl.textContent = meta.icon;
  if (labelEl) labelEl.textContent = meta.name;
  if (hintEl) hintEl.textContent = `タップで${meta.other} ⇄`;
  parkToggleBtn.classList.toggle("is-sea", park === "sea");
}
const weeklyRangeSelect = document.getElementById("weekly-range");
const weeklyHead = document.getElementById("weekly-head");
const weeklyBody = document.getElementById("weekly-body");
const weeklyChart = document.getElementById("weekly-chart");
const weeklyUpdated = document.getElementById("weekly-updated");
const officialBoard = document.getElementById("official-board");
const calendarEl = document.getElementById("calendar");
const calendarLegend = document.getElementById("calendar-legend");
const syncHistoryButton = document.getElementById("sync-history");
const syncEventsButton = document.getElementById("sync-events");
const todayDateEl = document.getElementById("today-date");
const todaySubEl = document.getElementById("today-sub");
const todayCrowdLand = document.getElementById("today-crowd-land");
const todayCrowdSea = document.getElementById("today-crowd-sea");
const todayLabelLand = document.getElementById("today-label-land");
const todayLabelSea = document.getElementById("today-label-sea");
const dailySummaryStatus = document.getElementById("daily-summary-status");
const runDailyButton = document.getElementById("run-daily");
const waittimeGrid = document.getElementById("waittime-grid");
const waittimeStatus = document.getElementById("waittime-status");
const refreshWaittimeButton = document.getElementById("refresh-waittime");
const waittimeTabButtons = document.querySelectorAll(".waittime-tab");
let waittimeActivePark = "land";
const chartTodaySvg = document.getElementById("chart-today");
const chartWeekSvg = document.getElementById("chart-week");
const chartMonthSvg = document.getElementById("chart-month");
const chartTodayNote = document.getElementById("chart-today-note");
const chartWeekNote = document.getElementById("chart-week-note");
const chartMonthNote = document.getElementById("chart-month-note");
const dayModal = document.getElementById("day-modal");
const dayModalTitle = document.getElementById("day-modal-title");
const dayModalKicker = document.getElementById("day-modal-kicker");
const dayModalSub = document.getElementById("day-modal-sub");
const dayModalBody = document.getElementById("day-modal-body");
const chartModal = document.getElementById("chart-modal");
const chartModalTitle = document.getElementById("chart-modal-title");
const chartModalPark = document.getElementById("chart-modal-park");
const chartModalSub = document.getElementById("chart-modal-sub");
let chartModalCurrent = null;
const todayEventsByPark = {
  land: document.getElementById("today-events-land"),
  sea: document.getElementById("today-events-sea"),
};
const todaySoldoutByPark = {
  land: document.getElementById("today-soldout-land"),
  sea: document.getElementById("today-soldout-sea"),
};
const todayPpByPark = {
  land: document.getElementById("today-pp-land"),
  sea: document.getElementById("today-pp-sea"),
};
const eventListEl = document.getElementById("event-list");

let recordsCache = [];
let eventsCache = { events: [], holidays: [], schoolBreaks: [], overseasPeaks: [] };
let historyCache = { entries: [], syncedAt: null, count: 0 };

function getAlertSettings() {
  return JSON.parse(localStorage.getItem(ALERT_KEY) || '{"beforeMinutes":30}');
}

function saveAlertSettings(settings) {
  localStorage.setItem(ALERT_KEY, JSON.stringify(settings));
}

function dateToWeekday(dateStr) {
  const date = new Date(dateStr);
  return weekdayLabel[date.getDay()];
}

function timeToMinutes(timeText) {
  const [h, m] = timeText.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMinutes) {
  const clamped = Math.max(0, Math.min(totalMinutes, 23 * 60 + 59));
  const h = Math.floor(clamped / 60)
    .toString()
    .padStart(2, "0");
  const m = (clamped % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

function formatDateMd(dateText) {
  const date = new Date(dateText);
  return `${date.getMonth() + 1}/${date.getDate()}(${weekdayLabel[date.getDay()]})`;
}

function daysBetween(baseDateText, targetDateText) {
  const base = new Date(`${baseDateText}T00:00:00`);
  const target = new Date(`${targetDateText}T00:00:00`);
  return Math.floor((base.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));
}

async function fetchRecords() {
  const response = await fetch("/api/records");
  if (!response.ok) throw new Error("記録の取得に失敗しました");
  const data = await response.json();
  recordsCache = data.records || [];
  refreshCrowdSensitivity();
  invalidateCrowdCaches();
}

let dailySummariesCache = { entries: [], lastSyncedAt: null };
let waittimeCache = { generatedAt: null, attractions: [] };
let waittimeTodayCache = { date: null, summary: [] };

async function fetchWaittimes() {
  try {
    const [curRes, todayRes] = await Promise.all([
      fetch("/api/waittimes/current"),
      fetch("/api/waittimes/today"),
    ]);
    if (curRes.ok) waittimeCache = await curRes.json();
    if (todayRes.ok) waittimeTodayCache = await todayRes.json();
  } catch {
    waittimeCache = { generatedAt: null, attractions: [] };
    waittimeTodayCache = { date: null, summary: [] };
  }
}

function waittimeTodayLookup(park, name) {
  const list = waittimeTodayCache && waittimeTodayCache.summary;
  if (!Array.isArray(list)) return null;
  return list.find((x) => x.park === park && x.name === name) || null;
}

function ymdLocal(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function yesterdayActualSoldOut(park, attraction, passType = "dpa") {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yKey = ymdLocal(y);
  const rec = recordsCache.find(
    (r) =>
      r.park === park &&
      r.attraction === attraction &&
      r.date === yKey &&
      (r.passType || "dpa") === passType
  );
  return rec ? rec.soldOutTime : null;
}

function todayActualSoldOut(park, attraction, passType = "dpa") {
  const tKey = ymdLocal(new Date());
  const rec = recordsCache.find(
    (r) =>
      r.park === park &&
      r.attraction === attraction &&
      r.date === tKey &&
      (r.passType || "dpa") === passType
  );
  return rec ? rec.soldOutTime : null;
}

function predictedSoldOutTime(park, attraction, passType = "dpa") {
  const today = ymdLocal(new Date());
  const crowdLevel = 3;
  const pred = predictSoldOut({
    park,
    attraction,
    date: today,
    weather: "cloudy",
    crowdLevel,
    passType,
  });
  if (pred && pred.time) return { time: pred.time, kind: "model" };
  if (passType === "dpa") {
    const base = baseSoldoutEstimate(attraction, {
      crowdLevel,
      date: today,
      park,
      weather: "cloudy",
    });
    if (base !== null) return { time: minutesToTime(base), kind: "base" };
  }
  return null;
}

function waitColorClass(w) {
  if (w === null || w === undefined) return "";
  if (w <= 15) return "wait-1";
  if (w <= 30) return "wait-2";
  if (w <= 60) return "wait-3";
  if (w <= 90) return "wait-4";
  return "wait-5";
}

const THEME_PORT_ORDER = {
  land: [
    "アドベンチャーランド",
    "ウエスタンランド",
    "クリッターカントリー",
    "ファンタジーランド",
    "トゥーンタウン",
    "トゥモローランド",
    "ワールドバザール",
  ],
  sea: [
    "メディテレーニアンハーバー",
    "アメリカンウォーターフロント",
    "ポートディスカバリー",
    "ロストリバーデルタ",
    "アラビアンコースト",
    "マーメイドラグーン",
    "ミステリアスアイランド",
    "ファンタジースプリングス",
  ],
};

const THEME_PORT_PATTERNS = {
  land: [
    ["アドベンチャーランド", ["カリブの海賊", "ウエスタンリバー", "ジャングルクルーズ", "チキルーム", "スイスファミリー"]],
    ["ウエスタンランド", ["ビッグサンダー", "マークトウェイン", "カントリーベア", "シューティングギャラリー", "トムソーヤ"]],
    ["クリッターカントリー", ["スプラッシュ", "ビーバー", "カヌー"]],
    ["ファンタジーランド", ["美女と野獣", "白雪姫", "ピノキオ", "ピーターパン", "ダンボ", "アリスのティーパーティ", "キャッスルカルーセル", "イッツ・ア・スモールワールド", "フィルハーマジック", "ホーンテッドマンション", "フォレストシアター"]],
    ["トゥーンタウン", ["ロジャーラビット", "ガジェット", "チップとデール", "グーフィー", "ミニーの家", "ドナルドのボート", "ミッキーの家", "トゥーンパーク"]],
    ["トゥモローランド", ["スペース・マウンテン", "スター・ツアーズ", "バズ・ライトイヤー", "モンスターズ・インク", "スティッチ・エンカウンター", "ベイマックス", "トゥモローランド・ホール"]],
  ],
  sea: [
    ["ファンタジースプリングス", ["アナとエルサ", "ピーターパンのネバーランド", "ティンカーベル", "ラプンツェル"]],
    ["ミステリアスアイランド", ["センター・オブ・ジ・アース", "海底2万マイル"]],
    ["マーメイドラグーン", ["フランダー", "ブローフィッシュ", "ジャンピン・ジェリーフィッシュ", "ワールプール", "スカットル", "アリエル", "マーメイドラグーンシアター"]],
    ["アラビアンコースト", ["シンドバッド", "ジャスミン", "キャラバンカルーセル", "マジックランプ"]],
    ["ロストリバーデルタ", ["インディ・ジョーンズ", "レイジングスピリッツ"]],
    ["ポートディスカバリー", ["ニモ&フレンズ", "シーライダー", "アクアトピア"]],
    ["アメリカンウォーターフロント", ["タートル・トーク", "トイ・ストーリー", "タワー・オブ・テラー", "ビッグシティ・ヴィークル", "エレクトリックレールウェイ"]],
    ["メディテレーニアンハーバー", ["ソアリン", "ヴェネツィアン・ゴンドラ", "トランジットスチーマー"]],
  ],
};

function getThemePort(park, name) {
  const patterns = THEME_PORT_PATTERNS[park];
  if (!patterns) return null;
  for (const [port, keys] of patterns) {
    if (keys.some((k) => name.includes(k))) return port;
  }
  return null;
}

const THEME_PORT_COORDS = {
  land: {
    "ワールドバザール": [35.6330, 139.8805],
    "アドベンチャーランド": [35.6335, 139.8790],
    "ウエスタンランド": [35.6348, 139.8788],
    "クリッターカントリー": [35.6350, 139.8778],
    "ファンタジーランド": [35.6348, 139.8810],
    "トゥーンタウン": [35.6355, 139.8819],
    "トゥモローランド": [35.6335, 139.8820],
  },
  sea: {
    "メディテレーニアンハーバー": [35.6263, 139.8878],
    "アメリカンウォーターフロント": [35.6280, 139.8888],
    "ポートディスカバリー": [35.6286, 139.8896],
    "ロストリバーデルタ": [35.6272, 139.8905],
    "アラビアンコースト": [35.6257, 139.8898],
    "マーメイドラグーン": [35.6252, 139.8892],
    "ミステリアスアイランド": [35.6266, 139.8894],
    "ファンタジースプリングス": [35.6289, 139.8908],
  },
};

const USER_PORT_MAX_DISTANCE_M = 350;

let currentUserPort = null;

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function detectPortFromCoords(lat, lon) {
  let best = null;
  for (const [park, ports] of Object.entries(THEME_PORT_COORDS)) {
    for (const [port, [plat, plon]] of Object.entries(ports)) {
      const d = haversineMeters(lat, lon, plat, plon);
      if (!best || d < best.dist) best = { park, port, dist: d };
    }
  }
  if (best && best.dist <= USER_PORT_MAX_DISTANCE_M) return best;
  return null;
}

function initGeolocation() {
  if (!navigator.geolocation) return;
  const handle = (pos) => {
    const detected = detectPortFromCoords(
      pos.coords.latitude,
      pos.coords.longitude
    );
    const prevKey = currentUserPort
      ? `${currentUserPort.park}|${currentUserPort.port}`
      : null;
    const newKey = detected ? `${detected.park}|${detected.port}` : null;
    if (prevKey !== newKey) {
      currentUserPort = detected;
      renderWaittimes();
    }
  };
  const fail = () => {};
  try {
    navigator.geolocation.getCurrentPosition(handle, fail, {
      enableHighAccuracy: false,
      maximumAge: 60000,
      timeout: 10000,
    });
    navigator.geolocation.watchPosition(handle, fail, {
      enableHighAccuracy: true,
      maximumAge: 30000,
      timeout: 15000,
    });
  } catch (e) {
    // ignore
  }
}

function renderWaittimes() {
  if (!waittimeGrid) return;
  if (waittimeStatus) {
    const gen = waittimeCache.generatedAt
      ? new Date(waittimeCache.generatedAt).toLocaleTimeString("ja-JP", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "ー";
    const total = (waittimeCache.attractions || []).length;
    waittimeStatus.textContent = `最終取得 ${gen} / 全${total}施設 / 自動更新: 10分間隔`;
  }
  const park = waittimeActivePark;
  const items = (waittimeCache.attractions || []).filter((a) => a.park === park);
  if (!items.length) {
    waittimeGrid.innerHTML = `<div class="today-empty">待ち時間データの取得に失敗しました。</div>`;
    return;
  }

  const groups = new Map();
  items.forEach((a) => {
    const port = getThemePort(a.park, a.name) || "その他";
    if (!groups.has(port)) groups.set(port, []);
    groups.get(port).push(a);
  });
  groups.forEach((arr) => {
    arr.sort((a, b) => {
      const wa = a.wait === null ? -1 : Number(a.wait);
      const wb = b.wait === null ? -1 : Number(b.wait);
      return wb - wa;
    });
  });
  const order = THEME_PORT_ORDER[park] || [];
  const orderedPorts = [...order.filter((p) => groups.has(p))];
  for (const p of groups.keys()) {
    if (!orderedPorts.includes(p)) orderedPorts.push(p);
  }

  const activeUserPort =
    currentUserPort && currentUserPort.park === park ? currentUserPort.port : null;
  if (activeUserPort && orderedPorts.includes(activeUserPort)) {
    const idx = orderedPorts.indexOf(activeUserPort);
    if (idx > 0) {
      orderedPorts.splice(idx, 1);
      orderedPorts.unshift(activeUserPort);
    }
  }

  const cellHtml = (a) => {
    const classes = ["waittime-cell"];
    const isClosed =
      a.operatingCD && a.operatingCD !== "001" && a.operatingCD !== "002";
    if (isClosed || a.wait === null) classes.push("closed");
    if (a.dpaStatus && !a.dpaStatus.includes("販売していません")) classes.push("dpa-active");
    if (a.ppStatus && !a.ppStatus.includes("発行なし")) classes.push("pp-active");
    classes.push(waitColorClass(a.wait));
    const waitText =
      a.wait === null || a.wait === undefined ? "ー" : String(a.wait);
    const opText = a.operating || "";
    const badges = [];
    if (a.dpaStatus && !a.dpaStatus.includes("販売していません")) badges.push("DPA販売中");
    if (a.ppStatus && !a.ppStatus.includes("発行なし")) badges.push("PP発行中");
    const badgeHtml = badges.length
      ? `<div class="waittime-cell-sub" style="color:#e8cd78;font-weight:700;">${badges.join(" / ")}</div>`
      : "";
    const nameAttr = a.name.replace(/"/g, "&quot;");
    const today = waittimeTodayLookup(a.park, a.name);
    const peakHtml =
      today && today.peakWait !== null && today.peakWait !== undefined
        ? `<div class="waittime-cell-peak">
            <span class="waittime-peak-label">本日ピーク</span>
            <span class="waittime-peak-value">${today.peakWait}分</span>
            ${today.peakAt ? `<span class="waittime-peak-at">${today.peakAt}</span>` : ""}
            ${
              today.avgWait !== null && today.avgWait !== undefined
                ? `<span class="waittime-peak-avg">平均${today.avgWait}分</span>`
                : ""
            }
          </div>`
        : "";

    const buildPassRow = (label, passType) => {
      const yAct = yesterdayActualSoldOut(a.park, a.name, passType);
      const tAct = todayActualSoldOut(a.park, a.name, passType);
      const pred = predictedSoldOutTime(a.park, a.name, passType);
      if (!yAct && !tAct && !pred) return "";
      const labelCls = passType === "dpa" ? "pass-dpa" : "pass-pp";
      const todayDisplay = tAct
        ? `<span class="pass-actual">実績 ${tAct}</span>`
        : pred
        ? `<span class="pass-pred">予想 ${pred.time}${pred.kind === "base" ? "*" : ""}</span>`
        : `<span class="pass-none">ー</span>`;
      const yestDisplay = yAct
        ? `<span class="pass-yest">昨日 ${yAct}</span>`
        : `<span class="pass-yest-none">昨日 ー</span>`;
      return `<div class="waittime-cell-pass ${labelCls}">
        <span class="pass-label">${label}</span>
        ${yestDisplay}
        <span class="pass-arrow">→</span>
        ${todayDisplay}
      </div>`;
    };

    const passBlockHtml = `${buildPassRow("DPA", "dpa")}${buildPassRow("PP", "pp")}`;
    return `<div class="${classes.join(" ")}" role="button" tabindex="0" data-park="${a.park}" data-name="${nameAttr}" aria-label="${nameAttr}の待ち時間推移を見る">
      <div class="waittime-cell-name">${a.name}</div>
      <div class="waittime-cell-main">
        <span class="waittime-cell-value">${waitText}</span>
        <span class="waittime-cell-unit">${a.wait === null ? "" : "分"}</span>
      </div>
      <div class="waittime-cell-sub">${opText}${a.updateTime ? ` / 更新 ${a.updateTime}` : ""}</div>
      ${peakHtml}
      ${passBlockHtml}
      ${badgeHtml}
    </div>`;
  };

  waittimeGrid.innerHTML = orderedPorts
    .map((port) => {
      const arr = groups.get(port);
      const cells = arr.map(cellHtml).join("");
      const portCls = `waittime-port-${park}`;
      const isHere = port === activeUserPort;
      const hereBadge = isHere
        ? `<span class="waittime-port-here">📍 現在地</span>`
        : "";
      const sectionCls = isHere
        ? `waittime-port-section ${portCls} is-here`
        : `waittime-port-section ${portCls}`;
      return `<section class="${sectionCls}">
        <header class="waittime-port-head">
          <span class="waittime-port-name">${port}</span>
          <span class="waittime-port-meta">
            ${hereBadge}
            <span class="waittime-port-count">${arr.length}施設</span>
          </span>
        </header>
        <div class="waittime-port-grid">${cells}</div>
      </section>`;
    })
    .join("");
  waittimeGrid.querySelectorAll(".waittime-cell").forEach((cell) => {
    const open = () =>
      openChartModal(cell.dataset.park, cell.dataset.name);
    cell.addEventListener("click", open);
    cell.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        open();
      }
    });
  });
}

function svgEscape(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderLineChart(svg, options) {
  if (!svg) return;
  const W = 600;
  const H = 240;
  const padL = 40;
  const padR = 10;
  const padT = 14;
  const padB = 28;
  const series = options.series || [];
  if (!series.length || series.every((s) => !s.points.length)) {
    svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" fill="#3b335e" font-size="14" text-anchor="middle">データがありません</text>`;
    return;
  }
  let ymax = 10;
  series.forEach((s) => {
    s.points.forEach((p) => {
      if (p.y !== null && p.y > ymax) ymax = p.y;
    });
  });
  ymax = Math.ceil(ymax / 10) * 10;
  if (ymax < 30) ymax = 30;
  const labels = options.labels || [];
  const n = labels.length || (series[0] && series[0].points.length) || 1;
  const xAt = (i) => padL + ((W - padL - padR) * i) / Math.max(1, n - 1);
  const yAt = (v) => padT + (H - padT - padB) * (1 - v / ymax);

  const gridLines = [];
  const yTicks = 4;
  for (let i = 0; i <= yTicks; i++) {
    const v = Math.round((ymax * i) / yTicks);
    const y = yAt(v);
    gridLines.push(
      `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="rgba(160,117,240,0.28)" />`
    );
    gridLines.push(
      `<text x="${padL - 6}" y="${y + 3}" fill="#3b335e" font-size="10" text-anchor="end">${v}</text>`
    );
  }

  const xTickEvery = Math.max(1, Math.floor(n / 6));
  const xLabels = [];
  labels.forEach((lb, i) => {
    if (i % xTickEvery === 0 || i === n - 1) {
      const x = xAt(i);
      xLabels.push(
        `<text x="${x}" y="${H - 8}" fill="#3b335e" font-size="10" text-anchor="middle">${svgEscape(lb)}</text>`
      );
    }
  });

  const polys = [];
  series.forEach((s) => {
    const segments = [];
    let cur = [];
    s.points.forEach((p, i) => {
      if (p.y === null || p.y === undefined || !Number.isFinite(Number(p.y))) {
        if (cur.length) segments.push(cur);
        cur = [];
      } else {
        cur.push(`${xAt(i)},${yAt(p.y)}`);
      }
    });
    if (cur.length) segments.push(cur);
    segments.forEach((seg) => {
      if (seg.length < 2) {
        const [x, y] = seg[0].split(",");
        polys.push(`<circle cx="${x}" cy="${y}" r="3" fill="${s.color}" />`);
      } else {
        polys.push(
          `<polyline fill="none" stroke="${s.color}" stroke-width="2" points="${seg.join(" ")}" />`
        );
      }
    });
    s.points.forEach((p, i) => {
      if (p.y === null || p.y === undefined) return;
      polys.push(
        `<circle cx="${xAt(i)}" cy="${yAt(p.y)}" r="2" fill="${s.color}" />`
      );
    });
  });

  svg.innerHTML = `${gridLines.join("")}${polys.join("")}${xLabels.join("")}`;
}

async function fetchAndRenderCharts(parkArg, nameArg) {
  const park = parkArg || (chartModalCurrent && chartModalCurrent.park);
  const name = nameArg || (chartModalCurrent && chartModalCurrent.name);
  if (!park || !name) return;
  try {
    const res = await fetch(
      `/api/waittimes/series?park=${encodeURIComponent(park)}&name=${encodeURIComponent(name)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    const today = data.today || [];
    renderLineChart(chartTodaySvg, {
      labels: today.map((p) => p.t),
      series: [
        {
          color: "#ee4c8c",
          points: today.map((p) => ({ y: p.w === null ? null : Number(p.w) })),
        },
      ],
    });
    if (chartTodayNote) {
      const valid = today.filter((p) => Number.isFinite(Number(p.w)));
      if (valid.length) {
        const waits = valid.map((p) => Number(p.w));
        const avg = Math.round(waits.reduce((s, n) => s + n, 0) / waits.length);
        const peak = Math.max(...waits);
        chartTodayNote.textContent = `サンプル ${valid.length}点 / 平均 ${avg}分 / ピーク ${peak}分`;
      } else {
        chartTodayNote.textContent = `本日のデータはまだありません（10分間隔で自動蓄積）`;
      }
    }

    const week = data.week || [];
    renderLineChart(chartWeekSvg, {
      labels: week.map((p) => p.d.slice(5)),
      series: [
        { color: "#ee4c8c", points: week.map((p) => ({ y: p.avg })) },
        { color: "#7c52db", points: week.map((p) => ({ y: p.peak })) },
      ],
    });
    if (chartWeekNote) {
      chartWeekNote.textContent = week.length
        ? `${week.length}日分のデータ`
        : `データを蓄積中...`;
    }

    const month = data.month || [];
    renderLineChart(chartMonthSvg, {
      labels: month.map((p) => p.d.slice(5)),
      series: [
        { color: "#ee4c8c", points: month.map((p) => ({ y: p.avg })) },
        { color: "#7c52db", points: month.map((p) => ({ y: p.peak })) },
      ],
    });
    if (chartMonthNote) {
      chartMonthNote.textContent = month.length
        ? `${month.length}日分のデータ`
        : `データを蓄積中...`;
    }
  } catch (err) {
    console.error("chart fetch failed", err);
  }
}

function openDayModal(dateKey) {
  if (!dayModal || !dateKey) return;
  const today = toDateKey(new Date());
  const isPast = dateKey < today;
  const isToday = dateKey === today;
  const entry = (dailySummariesCache.entries || []).find((e) => e.date === dateKey);
  const d = new Date(`${dateKey}T00:00:00`);
  const weekday = ["日", "月", "火", "水", "木", "金", "土"][d.getDay()];
  if (dayModalTitle) {
    dayModalTitle.textContent = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${weekday}）`;
  }
  if (dayModalKicker) {
    dayModalKicker.textContent = isToday
      ? "TODAY / LIVE"
      : isPast
      ? "DAILY SUMMARY"
      : "FORECAST";
  }

  const landCrowd = crowdScoreForDate(dateKey, "land");
  const seaCrowd = crowdScoreForDate(dateKey, "sea");
  const ctx = landCrowd.ctx;
  const flags = [];
  if (ctx.isHoliday) flags.push("🎌 祝日");
  if (ctx.schoolBreak) flags.push(`📚 ${ctx.schoolBreak.name}`);
  if (ctx.overseas) flags.push(`✈ ${ctx.overseas.name}`);
  if (dayModalSub) {
    const statusLabel = isPast
      ? entry
        ? "集計済みデータ"
        : "集計データなし（公式イベント・予測のみ表示）"
      : isToday
      ? "進行中 / 予測と速報"
      : "予測ベースの情報";
    dayModalSub.textContent = flags.length ? `${statusLabel} / ${flags.join(" / ")}` : statusLabel;
  }

  if (dayModalBody) {
    dayModalBody.innerHTML = renderDayModalContent(dateKey, entry, {
      isPast,
      isToday,
      landCrowd,
      seaCrowd,
    });
  }

  dayModal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeDayModal() {
  if (!dayModal) return;
  dayModal.hidden = true;
  document.body.style.overflow = "";
}

function renderDayModalContent(dateKey, entry, opts) {
  const { isPast, isToday, landCrowd, seaCrowd } = opts;
  const sections = ["land", "sea"].map((park) => {
    const label = park === "land" ? "🏰 東京ディズニーランド" : "🌊 東京ディズニーシー";
    const parkCls = park === "land" ? "day-park-land" : "day-park-sea";
    const p = entry?.parks?.[park];
    const crowdInfo = park === "land" ? landCrowd : seaCrowd;
    const events = (eventsCache.events || []).filter(
      (e) => e.park === park && dateKey >= e.start && dateKey <= e.end
    );

    const crowdBlock = `<div class="day-stat-row">
      <span class="day-stat-label">混雑予想</span>
      <span class="day-stat-value">★${crowdInfo.level} ${crowdLabel(crowdInfo.level)}</span>
    </div>`;

    let actualBlock = "";
    if (p) {
      const crowdActual =
        p.crowdLevel != null ? `★${p.crowdLevel}` : "ー";
      const avgWait =
        p.avgWait != null ? `${p.avgWait}分` : "ー";
      actualBlock = `<div class="day-stat-row">
        <span class="day-stat-label">実測 混雑度 / 平均待ち</span>
        <span class="day-stat-value">${crowdActual} / ${avgWait}</span>
      </div>
      <div class="day-stat-row">
        <span class="day-stat-label">DPA記録</span>
        <span class="day-stat-value">${p.dpaCount ?? 0}件 / 追跡施設 ${p.uniqueAttractions ?? 0}種</span>
      </div>`;
    }

    function predictionForDate(name) {
      const pred = predictSoldOut({
        park,
        attraction: name,
        date: dateKey,
        weather: "cloudy",
        crowdLevel: crowdInfo.level,
      });
      if (pred && pred.time) return { time: pred.time, kind: "pred" };
      const base = baseSoldoutEstimate(name, {
        crowdLevel: crowdInfo.level,
        date: dateKey,
        park,
        weather: "cloudy",
      });
      if (base !== null) return { time: minutesToTime(base), kind: "base" };
      return null;
    }

    let dpaBlock;
    if (isPast) {
      const actualByName = new Map();
      (p?.dpa || []).forEach((x) => actualByName.set(x.attraction, x));
      const names = new Set([
        ...actualByName.keys(),
        ...currentList(park),
      ]);
      const rows = [...names]
        .map((name) => {
          const actual = actualByName.get(name);
          const actualTime = actual
            ? actual.earliestSoldOutTime || actual.avgSoldOutTime || null
            : null;
          const pred = predictionForDate(name);
          if (!actual && !pred) return null;
          return {
            name,
            actual,
            actualTime,
            pred,
            sortKey: actualTime || pred?.time || "99:99",
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
      dpaBlock = rows.length
        ? `<ul class="day-list day-list-compare">
            <li class="day-list-head">
              <span class="day-list-name">アトラクション</span>
              <span class="day-list-col">予想</span>
              <span class="day-list-col">実績</span>
            </li>
            ${rows
              .map(
                (r) => `<li>
                  <span class="day-list-name">${r.name}</span>
                  <span class="day-list-col pred-col">${
                    r.pred
                      ? `${r.pred.time}${r.pred.kind === "base" ? " <small>(参考)</small>" : ""}`
                      : "ー"
                  }</span>
                  <span class="day-list-col actual-col">${
                    r.actualTime
                      ? `${r.actualTime}${
                          r.actual && r.actual.samples
                            ? ` <small>(${r.actual.samples}件)</small>`
                            : ""
                        }`
                      : "ー"
                  }</span>
                </li>`
              )
              .join("")}
          </ul>`
        : `<p class="day-empty">この日のDPAデータがありません</p>`;
    } else {
      const predicted = currentList(park)
        .map((name) => {
          const pred = predictionForDate(name);
          if (!pred) return null;
          return { name, time: pred.time, kind: pred.kind };
        })
        .filter(Boolean)
        .sort((a, b) => a.time.localeCompare(b.time));
      dpaBlock = predicted.length
        ? `<ul class="day-list">${predicted
            .map(
              (x) => `<li>
                <span class="day-list-name">${x.name}</span>
                <span class="day-list-value">予想 ${x.time}${x.kind === "base" ? " <small>(参考)</small>" : ""}</span>
              </li>`
            )
            .join("")}</ul>`
        : `<p class="day-empty">予測データ不足</p>`;
    }

    let waitBlock = "";
    if (p && p.waittimes && p.waittimes.length) {
      const top = p.waittimes.slice(0, 8);
      waitBlock = `<h4>📊 混雑TOP（待ち時間）</h4>
        <ul class="day-list">${top
          .map(
            (w) => `<li>
              <span class="day-list-name">${w.name}</span>
              <span class="day-list-value">平均${w.avgWait ?? "ー"}分 / ピーク${w.peakWait ?? "ー"}分${w.peakAt ? ` @${w.peakAt}` : ""}</span>
            </li>`
          )
          .join("")}</ul>`;
    }

    let eventsBlock = "";
    if (events.length) {
      eventsBlock = `<h4>🎉 開催中のイベント</h4>
        <ul class="day-list">${events
          .map(
            (e) => `<li>
              <span class="day-list-name">${e.name}</span>
              <span class="day-list-value"><small>${e.start} 〜 ${e.end}</small></span>
            </li>`
          )
          .join("")}</ul>`;
    }

    const dpaHeading = isPast ? "🎟 DPA 売り切れ（予想 vs 実績）" : "🎟 DPA 売り切れ予想";
    return `<div class="day-park-block ${parkCls}">
      <h3>${label}</h3>
      ${crowdBlock}
      ${actualBlock}
      <h4>${dpaHeading}</h4>
      ${dpaBlock}
      ${waitBlock}
      ${eventsBlock}
    </div>`;
  });

  let footer = "";
  if (isToday && entry) {
    footer = `<p class="day-footer-note">本日分は随時更新されます。当日20:55に自動で確定集計されます。</p>`;
  } else if (isPast && !entry) {
    footer = `<p class="day-footer-note">この日は集計データが残っていません。当日 20:55 以降に自動集計されます。</p>`;
  }
  return sections.join("") + footer;
}

function openChartModal(park, name) {
  if (!chartModal || !park || !name) return;
  chartModalCurrent = { park, name };
  if (chartModalTitle) chartModalTitle.textContent = name;
  if (chartModalPark)
    chartModalPark.textContent = park === "land" ? "🏰 東京ディズニーランド" : "🌊 東京ディズニーシー";
  const info = (waittimeCache.attractions || []).find(
    (a) => a.park === park && a.name === name
  );
  if (chartModalSub) {
    if (info) {
      const waitText =
        info.wait === null || info.wait === undefined ? "ー" : `${info.wait}分`;
      const parts = [`現在の待ち時間: ${waitText}`];
      if (info.operating) parts.push(info.operating);
      if (info.updateTime) parts.push(`公式更新 ${info.updateTime}`);
      chartModalSub.textContent = parts.join(" / ");
    } else {
      chartModalSub.textContent = "ー";
    }
  }
  chartModal.hidden = false;
  document.body.style.overflow = "hidden";
  [chartTodaySvg, chartWeekSvg, chartMonthSvg].forEach((svg) => {
    if (svg)
      svg.innerHTML = `<text x="300" y="120" fill="#3b335e" font-size="14" text-anchor="middle">読み込み中...</text>`;
  });
  fetchAndRenderCharts(park, name);
}

function closeChartModal() {
  if (!chartModal) return;
  chartModal.hidden = true;
  document.body.style.overflow = "";
  chartModalCurrent = null;
}

async function refreshWaittimeNow() {
  if (!refreshWaittimeButton) return;
  const original = refreshWaittimeButton.textContent;
  refreshWaittimeButton.disabled = true;
  refreshWaittimeButton.textContent = "更新中...";
  try {
    await fetch("/api/waittimes/sync", { method: "POST" });
    await fetchWaittimes();
    renderWaittimes();
    renderToday();
    refreshWaittimeButton.textContent = "更新完了";
  } catch {
    refreshWaittimeButton.textContent = "更新失敗";
  }
  setTimeout(() => {
    refreshWaittimeButton.textContent = original;
    refreshWaittimeButton.disabled = false;
  }, 1500);
}

async function fetchDailySummaries() {
  try {
    const res = await fetch("/api/daily-summaries");
    if (!res.ok) return;
    dailySummariesCache = await res.json();
  } catch {
    dailySummariesCache = { entries: [], lastSyncedAt: null };
  }
}

function renderDailySummaries() {
  if (dailySummaryStatus) {
    const totalDays = (dailySummariesCache.entries || []).length;
    dailySummaryStatus.textContent = dailySummariesCache.lastSyncedAt
      ? `最終集計: ${new Date(dailySummariesCache.lastSyncedAt).toLocaleString("ja-JP")} / 累計 ${totalDays} 日分`
      : "まだ集計データがありません（毎日20:55以降に自動集計）";
    dailySummaryStatus.style.display = "";
  }
}

async function runDailyNow() {
  if (!runDailyButton) return;
  const original = runDailyButton.textContent;
  runDailyButton.disabled = true;
  runDailyButton.textContent = "集計中...";
  try {
    const res = await fetch("/api/daily-summaries/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!res.ok) throw new Error("サーバーエラー");
    await fetchDailySummaries();
    renderDailySummaries();
    renderCalendar();
    runDailyButton.textContent = "集計完了";
  } catch (e) {
    runDailyButton.textContent = "集計失敗";
  }
  setTimeout(() => {
    runDailyButton.textContent = original;
    runDailyButton.disabled = false;
  }, 1500);
}

async function fetchEvents() {
  try {
    const response = await fetch("/api/events");
    if (!response.ok) return;
    const data = await response.json();
    eventsCache = {
      events: data.events || [],
      holidays: data.holidays || [],
      schoolBreaks: data.schoolBreaks || [],
      overseasPeaks: data.overseasPeaks || [],
    };
    invalidateCrowdCaches();
  } catch (err) {
    // ignore, keep defaults
  }
}

async function fetchHistory() {
  try {
    const response = await fetch("/api/history");
    if (!response.ok) return;
    const data = await response.json();
    historyCache = {
      entries: data.entries || [],
      syncedAt: data.syncedAt || null,
      count: data.count || 0,
    };
    invalidateCrowdCaches();
  } catch (err) {
    // ignore
  }
}

async function syncHistory() {
  try {
    const response = await fetch("/api/history/sync", { method: "POST" });
    if (!response.ok) return false;
    await fetchHistory();
    renderCalendar();
    return true;
  } catch (err) {
    return false;
  }
}

async function syncEvents() {
  try {
    const response = await fetch("/api/events/sync", { method: "POST" });
    if (!response.ok) return false;
    await fetchEvents();
    renderCalendar();
    renderEventList();
    return true;
  } catch (err) {
    return false;
  }
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function inRange(dateKey, start, end) {
  return dateKey >= start && dateKey <= end;
}

function buildDayContext(dateKey, park) {
  const date = new Date(`${dateKey}T00:00:00`);
  const weekday = date.getDay();
  const isHoliday = eventsCache.holidays.includes(dateKey);
  const schoolBreak = eventsCache.schoolBreaks.find((b) => inRange(dateKey, b.start, b.end));
  const overseas = eventsCache.overseasPeaks.find((o) => inRange(dateKey, o.start, o.end));
  const eventsToday = eventsCache.events.filter((e) => {
    if (!inRange(dateKey, e.start, e.end)) return false;
    if (park && e.park && e.park !== park) return false;
    return true;
  });
  return { date, weekday, isHoliday, schoolBreak, overseas, eventsToday };
}

function mdOf(dateKey) {
  return dateKey.slice(5);
}

function mdInRange(md, startKey, endKey) {
  const mdStart = mdOf(startKey);
  const mdEnd = mdOf(endKey);
  if (mdStart <= mdEnd) return md >= mdStart && md <= mdEnd;
  return md >= mdStart || md <= mdEnd;
}

function meanCrowd(records) {
  const valid = records.filter((r) => Number(r.crowdLevel));
  if (!valid.length) return null;
  return valid.reduce((s, r) => s + Number(r.crowdLevel), 0) / valid.length;
}

function shrunkDelta(subset, baseline, k = 4) {
  const m = meanCrowd(subset);
  if (m === null) return { delta: 0, n: 0, mean: null };
  const n = subset.length;
  return { delta: (m - baseline) * (n / (n + k)), n, mean: m };
}

function fallbackScore(ctx) {
  let score = 2.5;
  if (ctx.weekday === 6) score += 1.0;
  else if (ctx.weekday === 0) score += 0.8;
  else if (ctx.weekday === 5) score += 0.2;
  else score -= 0.2;
  if (ctx.isHoliday) score += 0.8;
  if (ctx.schoolBreak) score += 0.6;
  if (ctx.overseas) score += 0.4;
  const eventImpact = ctx.eventsToday.reduce((m, e) => Math.max(m, Number(e.impact || 0)), 0);
  score += eventImpact * 0.5;
  return score;
}

const crowdScoreCache = new Map();
const parkRecordsCache = new Map();

function invalidateCrowdCaches() {
  crowdScoreCache.clear();
  parkRecordsCache.clear();
}

function getParkCrowdRecords(park) {
  if (parkRecordsCache.has(park)) return parkRecordsCache.get(park);
  const ownRecords = recordsCache.filter((r) => r.park === park && Number(r.crowdLevel));
  const historyRecords = historyCache.entries.filter(
    (r) => r.park === park && Number(r.crowdLevel)
  );
  const combined = [...historyRecords, ...ownRecords];
  parkRecordsCache.set(park, combined);
  return combined;
}

function crowdScoreForDate(dateKey, park) {
  const cacheKey = `${dateKey}|${park}`;
  if (crowdScoreCache.has(cacheKey)) return crowdScoreCache.get(cacheKey);
  const ctx = buildDayContext(dateKey, park);
  const parkRecords = getParkCrowdRecords(park);
  const basisParts = [];

  if (parkRecords.length < 5) {
    const score = fallbackScore(ctx);
    basisParts.push(`実データ ${parkRecords.length}件のため暫定値を使用`);
    const result = {
      level: Math.max(1, Math.min(5, Math.round(score))),
      ctx,
      basis: basisParts,
    };
    crowdScoreCache.set(cacheKey, result);
    return result;
  }

  const baseline = meanCrowd(parkRecords);
  basisParts.push(`平均${baseline.toFixed(2)}（n=${parkRecords.length}）`);

  const md = mdOf(dateKey);
  const sameMonthDay = parkRecords.filter((r) => mdOf(r.date) === md);

  if (sameMonthDay.length >= 2) {
    const m = meanCrowd(sameMonthDay);
    const blend = m * 0.7 + baseline * 0.3;
    basisParts.push(`過去同日 ${m.toFixed(2)}×0.7（n=${sameMonthDay.length}）`);
    const result = {
      level: Math.max(1, Math.min(5, Math.round(blend))),
      ctx,
      basis: basisParts,
    };
    crowdScoreCache.set(cacheKey, result);
    return result;
  }

  const weekdayRecords = parkRecords.filter(
    (r) => new Date(`${r.date}T00:00:00`).getDay() === ctx.weekday
  );
  const wd = shrunkDelta(weekdayRecords, baseline);
  if (wd.n) basisParts.push(`同曜日Δ${wd.delta.toFixed(2)}（n=${wd.n}）`);

  const holidayMDs = new Set(eventsCache.holidays.map(mdOf));
  const holidayRecords = ctx.isHoliday
    ? parkRecords.filter((r) => holidayMDs.has(mdOf(r.date)))
    : [];
  const hd = shrunkDelta(holidayRecords, baseline);
  if (ctx.isHoliday && hd.n) basisParts.push(`祝日Δ${hd.delta.toFixed(2)}（n=${hd.n}）`);

  const schoolRecords = ctx.schoolBreak
    ? parkRecords.filter((r) =>
        mdInRange(mdOf(r.date), ctx.schoolBreak.start, ctx.schoolBreak.end)
      )
    : [];
  const sd = shrunkDelta(schoolRecords, baseline);
  if (ctx.schoolBreak && sd.n)
    basisParts.push(`${ctx.schoolBreak.name}Δ${sd.delta.toFixed(2)}（n=${sd.n}）`);

  const overseasRecords = ctx.overseas
    ? parkRecords.filter((r) =>
        mdInRange(mdOf(r.date), ctx.overseas.start, ctx.overseas.end)
      )
    : [];
  const od = shrunkDelta(overseasRecords, baseline);
  if (ctx.overseas && od.n)
    basisParts.push(`${ctx.overseas.name}Δ${od.delta.toFixed(2)}（n=${od.n}）`);

  let eventDeltaSum = 0;
  ctx.eventsToday.forEach((e) => {
    const matches = eventsCache.events.filter((x) => x.name === e.name);
    const evRecords = parkRecords.filter((r) =>
      matches.some((m) => mdInRange(mdOf(r.date), m.start, m.end))
    );
    const ed = shrunkDelta(evRecords, baseline);
    if (ed.n) {
      eventDeltaSum += ed.delta;
      basisParts.push(`${e.name}Δ${ed.delta.toFixed(2)}（n=${ed.n}）`);
    } else {
      const fallbackImpact = Number(e.impact || 0) * 0.5;
      eventDeltaSum += fallbackImpact;
      if (fallbackImpact) basisParts.push(`${e.name}暫定+${fallbackImpact.toFixed(2)}`);
    }
  });

  const score =
    baseline + wd.delta + hd.delta + sd.delta + od.delta + eventDeltaSum;
  const result = {
    level: Math.max(1, Math.min(5, Math.round(score))),
    ctx,
    basis: basisParts,
  };
  crowdScoreCache.set(cacheKey, result);
  return result;
}

function crowdLabel(level) {
  return ["", "空いている", "やや空き", "普通", "混雑", "激混み"][level] || "";
}

function renderToday() {
  if (!todayDateEl) return;
  const today = todayKey();
  const d = new Date(`${today}T00:00:00`);
  const weekdayNames = ["日", "月", "火", "水", "木", "金", "土"];
  const weekday = weekdayNames[d.getDay()];
  todayDateEl.textContent = `${d.getMonth() + 1}月${d.getDate()}日（${weekday}）`;

  const landScore = crowdScoreForDate(today, "land");
  const seaScore = crowdScoreForDate(today, "sea");
  if (todayCrowdLand) todayCrowdLand.textContent = `★${landScore.level}`;
  if (todayCrowdSea) todayCrowdSea.textContent = `★${seaScore.level}`;
  if (todayLabelLand) todayLabelLand.textContent = crowdLabel(landScore.level);
  if (todayLabelSea) todayLabelSea.textContent = crowdLabel(seaScore.level);

  const noteParts = [];
  if (landScore.ctx?.isHoliday) noteParts.push("祝日");
  if (landScore.ctx?.schoolBreak) noteParts.push(landScore.ctx.schoolBreak.name);
  if (landScore.ctx?.overseas) noteParts.push(landScore.ctx.overseas.name);
  if (crowdModelCache) {
    const pct = Math.max(0, Math.min(100, Math.round(crowdModelCache.r2 * 100)));
    noteParts.push(
      `多変量モデル稼働 n=${crowdModelCache.n} / 説明力R²=${pct}%（混雑度・天候・曜日・季節・休暇・イベント統合）`
    );
  } else if (crowdSensitivityCache) {
    const s = crowdSensitivityCache.slope;
    const sign = s >= 0 ? "+" : "";
    noteParts.push(
      `簡易モデル（混雑度1段階${sign}${s.toFixed(1)}分・n=${crowdSensitivityCache.n}）`
    );
  } else {
    noteParts.push("多変量モデル: データ蓄積待ち（記録15件以上で発動）");
  }
  if (todaySubEl) {
    todaySubEl.textContent = noteParts.length
      ? noteParts.join(" / ")
      : "通常営業日の予測";
  }

  ["land", "sea"].forEach((park) => {
    const eventsEl = todayEventsByPark[park];
    if (eventsEl) {
      const events = (eventsCache.events || []).filter(
        (e) => e.park === park && today >= e.start && today <= e.end
      );
      if (!events.length) {
        eventsEl.innerHTML = `<div class="today-empty">本日開催中のスペシャルイベントはありません。</div>`;
      } else {
        eventsEl.innerHTML = events
          .map((e) => {
            const impactTag = e.impact
              ? `<span class="event-impact">+${e.impact.toFixed(1)}</span>`
              : "";
            return `<div class="today-event-item">
              <strong>${e.name}</strong>${impactTag}
              <div style="font-size:0.75rem; opacity:0.75; margin-top:2px;">
                ${e.start} 〜 ${e.end}
              </div>
            </div>`;
          })
          .join("");
      }
    }

    const soldoutEl = todaySoldoutByPark[park];
    if (soldoutEl) {
      const crowdLevel = park === "land" ? landScore.level : seaScore.level;
      const items = itemsForPark(park).filter((it) => isItemActive(it, today));
      const predictions = [];
      items.forEach((it) => {
        const result = predictSoldOut({
          park,
          attraction: it.name,
          date: today,
          weather: "cloudy",
          crowdLevel,
        });
        if (result) {
          predictions.push({
            name: it.fullName || it.name,
            time: result.time,
            confidence: result.confidence,
            basedOn: "history",
          });
        } else {
          const minutes = baseSoldoutEstimate(it.name, {
            crowdLevel,
            date: today,
            park,
            weather: "cloudy",
          });
          if (minutes !== null) {
            predictions.push({
              name: it.fullName || it.name,
              time: minutesToTime(minutes),
              confidence: crowdModelCache ? 60 : 40,
              basedOn: crowdModelCache ? "model" : "baseline",
            });
          }
        }
      });
      predictions.sort((a, b) => a.time.localeCompare(b.time));
      if (!predictions.length) {
        soldoutEl.innerHTML = `<div class="today-empty">予測に必要なデータが不足しています。</div>`;
      } else {
        soldoutEl.innerHTML = predictions
          .map((p) => {
            const note =
              p.basedOn === "baseline"
                ? " <small style=\"opacity:0.6;\">(参考値)</small>"
                : p.basedOn === "model"
                ? " <small style=\"opacity:0.6;\">(AIモデル)</small>"
                : "";
            return `<div class="today-soldout-item">
              <span class="today-soldout-name">${p.name}${note}</span>
              <span class="today-soldout-time">${p.time}</span>
            </div>`;
          })
          .join("");
      }
    }

    const ppEl = todayPpByPark[park];
    if (ppEl) {
      const crowdLevel = park === "land" ? landScore.level : seaScore.level;
      const ppAttractions = getPpAttractionsForPark(park, today);
      const ppPreds = [];
      ppAttractions.forEach((name) => {
        const actual = todayActualSoldOut(park, name, "pp");
        if (actual) {
          ppPreds.push({ name, time: actual, basedOn: "actual" });
          return;
        }
        const pred = predictSoldOut({
          park,
          attraction: name,
          date: today,
          weather: "cloudy",
          crowdLevel,
          passType: "pp",
        });
        if (pred) {
          ppPreds.push({ name, time: pred.time, basedOn: "history" });
        }
      });
      ppPreds.sort((a, b) => a.time.localeCompare(b.time));
      if (!ppPreds.length) {
        ppEl.innerHTML = `<div class="today-empty">本日PP発券対象のアトラクションが確認できないか、予測データが不足しています。</div>`;
      } else {
        ppEl.innerHTML = ppPreds
          .map((p) => {
            const note =
              p.basedOn === "actual"
                ? ' <small style="opacity:0.75;color:#6d3fc8;">(本日実績)</small>'
                : ' <small style="opacity:0.6;">(予想)</small>';
            return `<div class="today-soldout-item today-pp-item">
              <span class="today-soldout-name">${p.name}${note}</span>
              <span class="today-soldout-time">${p.time}</span>
            </div>`;
          })
          .join("");
      }
    }
  });
}

function getPpAttractionsForPark(park, todayDate) {
  const names = new Set();
  const attractions = (waittimeCache && waittimeCache.attractions) || [];
  attractions
    .filter((a) => a.park === park)
    .forEach((a) => {
      const s = a.ppStatus;
      if (!s) return;
      const isNotOffered =
        s.includes("プライオリティパス発行なし") ||
        s.includes("40周年記念プライオリティパス発行なし") ||
        s.trim() === "発行なし";
      if (!isNotOffered) names.add(a.name);
    });
  recordsCache
    .filter(
      (r) =>
        r.park === park &&
        (r.passType || "dpa") === "pp" &&
        r.date === todayDate
    )
    .forEach((r) => names.add(r.attraction));
  return [...names];
}

function renderEventList() {
  if (!eventListEl) return;
  const park = weeklyParkSelect?.value || "land";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const horizon = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
  const horizonKey = toDateKey(horizon);
  const startKey = toDateKey(today);
  const relevant = eventsCache.events
    .filter((e) => {
      if (e.park && e.park !== park) return false;
      return e.end >= startKey && e.start <= horizonKey;
    })
    .sort((a, b) => a.start.localeCompare(b.start));
  if (!relevant.length) {
    eventListEl.innerHTML = `<p class="note">このパークの直近イベント情報はまだありません。「公式イベントを同期」で取得できます。</p>`;
    return;
  }
  eventListEl.innerHTML = relevant
    .map((e) => {
      const impactLabel = e.impact >= 3 ? "大" : e.impact >= 2 ? "中" : e.impact >= 1 ? "小" : "なし";
      return `<div class="event-card">
        <div class="event-card-name">${e.name}<span class="event-impact">混雑影響 ${impactLabel}</span></div>
        <div class="event-card-dates">${e.start} 〜 ${e.end}</div>
      </div>`;
    })
    .join("");
}

function renderCalendar() {
  if (!calendarEl) return;
  const park = weeklyParkSelect?.value || "land";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startKey = toDateKey(today);
  const PAST_DAYS = 14;
  const FUTURE_DAYS = 30;
  const days = [];
  for (let i = -PAST_DAYS; i < FUTURE_DAYS; i += 1) {
    const d = new Date(today.getTime() + i * 24 * 60 * 60 * 1000);
    days.push(toDateKey(d));
  }

  const summaryDates = new Set(
    (dailySummariesCache.entries || []).map((e) => e.date)
  );

  const firstWeekday = new Date(`${days[0]}T00:00:00`).getDay();
  const headers = weekdayLabel
    .map((w) => `<div class="calendar-head">${w}</div>`)
    .join("");
  const leading = Array.from({ length: firstWeekday })
    .map(() => `<div class="cal-cell cal-empty"></div>`)
    .join("");

  const cells = days
    .map((key) => {
      const { level, ctx, basis } = crowdScoreForDate(key, park);
      const tags = [];
      if (ctx.isHoliday) tags.push("祝");
      if (ctx.schoolBreak) tags.push(ctx.schoolBreak.name);
      if (ctx.overseas) tags.push(ctx.overseas.name);
      ctx.eventsToday.forEach((e) => tags.push(e.name));
      const classes = ["cal-cell"];
      if (ctx.weekday === 0) classes.push("cal-sunday");
      if (ctx.weekday === 6) classes.push("cal-saturday");
      if (key === startKey) classes.push("cal-today");
      if (key < startKey) classes.push("cal-past");
      if (summaryDates.has(key)) classes.push("cal-has-summary");
      const date = new Date(`${key}T00:00:00`);
      const isToday = key === startKey ? " (今日)" : "";
      const hasSummaryBadge = summaryDates.has(key)
        ? `<span class="cal-summary-badge" title="集計済み">💾</span>`
        : "";
      const title = basis && basis.length ? basis.join(" / ") : "";
      return `<div class="${classes.join(" ")}" role="button" tabindex="0" data-date="${key}" title="${title.replace(/"/g, "&quot;")}" aria-label="${key}の詳細を見る">
        <div class="cal-date">${date.getMonth() + 1}/${date.getDate()}${isToday}${hasSummaryBadge}</div>
        <div class="cal-crowd crowd-${level}">★${level} ${crowdLabel(level)}</div>
        ${tags
          .slice(0, 3)
          .map((t) => `<div class="cal-tag">${t}</div>`)
          .join("")}
      </div>`;
    })
    .join("");

  calendarEl.innerHTML = headers + leading + cells;
  calendarEl.querySelectorAll(".cal-cell[data-date]").forEach((cell) => {
    const open = () => openDayModal(cell.dataset.date);
    cell.addEventListener("click", open);
    cell.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        open();
      }
    });
  });
  if (calendarLegend) {
    const combined = getParkCrowdRecords(park);
    const histCount = historyCache.entries.filter(
      (r) => r.park === park && Number(r.crowdLevel)
    ).length;
    const ownCount = combined.length - histCount;
    const baseline = meanCrowd(combined);
    const syncedText = historyCache.syncedAt
      ? new Date(historyCache.syncedAt).toLocaleDateString("ja-JP")
      : "未同期";
    const dataNote =
      combined.length >= 5
        ? `過去実績 ${histCount}日 + 自前データ ${ownCount}件（平均★${baseline.toFixed(2)}） / 過去の同日・同曜日・祝日・学生休暇・海外休暇・同一イベント期のΔで算出 / 履歴同期: ${syncedText}`
        : `実データ不足（${combined.length}件）のため暫定値で表示中。「履歴を同期」で過去データを取得できます`;
    calendarLegend.textContent = `★1=空き / ★2=やや空き / ★3=普通 / ★4=混雑 / ★5=激混み｜${dataNote}`;
  }
}

function renderRecords() {
  const records = [...recordsCache].sort((a, b) =>
    `${b.date}${b.soldOutTime}`.localeCompare(`${a.date}${a.soldOutTime}`)
  );
  if (!records.length) {
    recordsBody.innerHTML = `<tr><td colspan="9">まだ記録がありません。</td></tr>`;
    return;
  }

  recordsBody.innerHTML = records
    .map(
      (r) => `<tr>
      <td>${r.date}</td>
      <td>${dateToWeekday(r.date)}</td>
      <td>${parkLabel[r.park] || r.park}</td>
      <td>${r.attraction}</td>
      <td>${r.soldOutTime}</td>
      <td>${weatherLabel[r.weather] || "-"}</td>
      <td>${r.crowdLevel || "-"}</td>
      <td>${sourceLabel[r.source] || r.source}</td>
      <td>${r.reliability}%</td>
    </tr>`
    )
    .join("");
}

function weightedAverage(entries) {
  let weightedSum = 0;
  let weightTotal = 0;
  entries.forEach((r) => {
    const time = timeToMinutes(r.soldOutTime);
    const weight = Math.max(1, Number(r.reliability || 50));
    weightedSum += time * weight;
    weightTotal += weight;
  });
  return weightTotal ? Math.round(weightedSum / weightTotal) : null;
}

function calculateConfidence(sampleSize) {
  if (sampleSize >= 20) return 90;
  if (sampleSize >= 12) return 82;
  if (sampleSize >= 7) return 74;
  if (sampleSize >= 3) return 64;
  return 45;
}

function predictSoldOut({ park, attraction, date, weather, crowdLevel, passType = "dpa" }) {
  const targetWeekday = new Date(date).getDay();
  const sameAttraction = recordsCache.filter(
    (r) =>
      r.park === park &&
      r.attraction.trim() === attraction.trim() &&
      (r.passType || "dpa") === passType
  );
  const sameWeekday = sameAttraction.filter((r) => new Date(r.date).getDay() === targetWeekday);
  const sameWeather = sameAttraction.filter((r) => r.weather === weather);
  const source =
    (sameWeekday.length >= 3 && sameWeekday) ||
    (sameWeather.length >= 3 && sameWeather) ||
    sameAttraction;
  if (!source.length) return null;
  let baseMinutes = weightedAverage(source);
  if (baseMinutes === null) return null;
  if (crowdModelCache) {
    const targetFeatures = buildFeatureVectorFromDate(date, park, {
      crowdLevel,
      weather,
    });
    const avgFeatures = {};
    FEATURE_KEYS.forEach((k) => { avgFeatures[k] = 0; });
    source.forEach((item) => {
      const f = buildFeatureVectorFromDate(item.date, park, {
        crowdLevel: item.crowdLevel,
        weather: item.weather,
      });
      FEATURE_KEYS.forEach((k) => {
        avgFeatures[k] += Number(f[k] || 0);
      });
    });
    FEATURE_KEYS.forEach((k) => { avgFeatures[k] /= source.length; });
    const targetRes = predictResidualFromModel(crowdModelCache, targetFeatures);
    const avgRes = predictResidualFromModel(crowdModelCache, avgFeatures);
    baseMinutes = Math.round(baseMinutes + (targetRes - avgRes));
  } else {
    const avgCrowd =
      source.reduce((sum, item) => sum + Number(item.crowdLevel || 3), 0) / source.length;
    if (crowdSensitivityCache) {
      const crowdDelta = (Number(crowdLevel) - avgCrowd) * crowdSensitivityCache.slope;
      baseMinutes = Math.round(baseMinutes + crowdDelta);
    }
  }
  return {
    time: minutesToTime(baseMinutes),
    confidence: Math.min(95, calculateConfidence(source.length)),
    sampleSize: source.length,
  };
}

function renderAttractionEstimates() {
  if (!recordsCache.length) {
    estimatesBody.innerHTML = `<tr><td colspan="4">まずWeb自動収集を実行してください。</td></tr>`;
    return;
  }
  const latest = recordsCache[recordsCache.length - 1];
  const targets = currentList(latest.park);
  const rows = targets
    .map((name) => {
      const result = predictSoldOut({
        park: latest.park,
        attraction: name,
        date: latest.date,
        weather: latest.weather || "cloudy",
        crowdLevel: latest.crowdLevel || 3,
      });
      if (!result) return null;
      return `<tr><td>${name}</td><td>${result.time}</td><td>${result.confidence}%</td><td>${result.sampleSize}件</td></tr>`;
    })
    .filter(Boolean)
    .join("");
  estimatesBody.innerHTML =
    rows || `<tr><td colspan="4">推定に必要なデータが不足しています。</td></tr>`;
}

function renderWeeklyDashboard() {
  const park = weeklyParkSelect?.value || "land";
  const rangeDays = weeklyRangeSelect?.value === "all" ? null : Number(weeklyRangeSelect?.value || 180);
  const parkRecords = recordsCache.filter(
    (r) => r.park === park && (r.passType || "dpa") === "dpa"
  );
  if (!parkRecords.length) {
    weeklyHead.innerHTML = "";
    weeklyBody.innerHTML = `<tr><td>データがまだありません。自動収集で蓄積してください。</td></tr>`;
    weeklyChart.innerHTML = "";
    weeklyUpdated.textContent = "";
    return;
  }

  const uniqueDates = [...new Set(parkRecords.map((r) => r.date))]
    .sort((a, b) => a.localeCompare(b))
    .slice(-7);
  const attractions = currentList(park);
  const latestDate = uniqueDates[uniqueDates.length - 1];

  function scopedRecords(attraction, targetDate) {
    return parkRecords.filter((r) => {
      if (r.attraction !== attraction) return false;
      if (rangeDays !== null && daysBetween(latestDate, r.date) > rangeDays) return false;
      return r.date <= targetDate;
    });
  }

  function estimateUsingHistory(attraction, targetDate) {
    const targetWeekday = new Date(targetDate).getDay();
    const scoped = scopedRecords(attraction, targetDate);
    const sameWeekday = scoped.filter((r) => new Date(r.date).getDay() === targetWeekday);
    const weekdayAvg = weightedAverage(sameWeekday);
    const overallAvg = weightedAverage(scoped);
    if (weekdayAvg === null && overallAvg === null) return null;
    if (weekdayAvg === null) return overallAvg;
    if (overallAvg === null) return weekdayAvg;
    return Math.round(weekdayAvg * 0.65 + overallAvg * 0.35);
  }

  weeklyHead.innerHTML = `<tr><th>日付</th>${attractions
    .map((a) => `<th>${a}</th>`)
    .join("")}</tr>`;

  weeklyBody.innerHTML = uniqueDates
    .map((date) => {
      const cols = attractions.map((attraction) => {
        const avg = estimateUsingHistory(attraction, date);
        return `<td>${avg === null ? "-" : minutesToTime(avg)}</td>`;
      });
      return `<tr><td>${formatDateMd(date)}</td>${cols.join("")}</tr>`;
    })
    .join("");

  const earliest = 9 * 60;
  const latest = 22 * 60;
  weeklyChart.innerHTML = attractions
    .map((attraction) => {
      const weekEstimates = uniqueDates
        .map((date) => estimateUsingHistory(attraction, date))
        .filter((x) => x !== null);
      const avg = weekEstimates.length
        ? Math.round(weekEstimates.reduce((sum, x) => sum + x, 0) / weekEstimates.length)
        : null;
      if (avg === null) return null;
      const ratio = Math.max(0, Math.min(1, (avg - earliest) / (latest - earliest)));
      const width = Math.round(ratio * 100);
      return `<div class="chart-row">
        <div class="chart-label">${attraction}</div>
        <div class="chart-bar-bg"><div class="chart-bar" style="width:${width}%"></div></div>
        <div class="chart-value">${minutesToTime(avg)}</div>
      </div>`;
    })
    .filter(Boolean)
    .join("");

  const now = new Date();
  const todayText = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  const yestDateObj = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayText = `${yestDateObj.getFullYear()}-${String(
    yestDateObj.getMonth() + 1
  ).padStart(2, "0")}-${String(yestDateObj.getDate()).padStart(2, "0")}`;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const meta = itemMetaMap(park);

  function yesterdayActualTime(attraction) {
    const recs = parkRecords.filter(
      (r) => r.attraction === attraction && r.date === yesterdayText
    );
    if (!recs.length) return null;
    const mins = recs
      .map((r) => timeToMinutes(r.soldOutTime))
      .filter((m) => m !== null);
    if (!mins.length) return null;
    return Math.round(mins.reduce((s, n) => s + n, 0) / mins.length);
  }

  function todayPrediction(attraction) {
    const crowd = crowdScoreForDate(todayText, park).level;
    const pred = predictSoldOut({
      park,
      attraction,
      date: todayText,
      weather: "cloudy",
      crowdLevel: crowd,
    });
    if (pred && pred.time) return { minutes: timeToMinutes(pred.time), baseline: false };
    const base = baseSoldoutEstimate(attraction, {
      crowdLevel: crowd,
      date: todayText,
      park,
      weather: "cloudy",
    });
    if (base !== null) return { minutes: base, baseline: true };
    return null;
  }

  officialBoard.innerHTML = attractions
    .map((attraction) => {
      const item = meta[attraction] || {};
      const display = item.fullName || attraction;
      const priceLabel = item.price ? `¥${item.price.toLocaleString()}/回` : "";
      const periodLabel =
        item.start || item.end ? `${item.start || "ー"} 〜 ${item.end || "ー"}` : "";
      const subParts = [];
      if (priceLabel) subParts.push(priceLabel);
      if (periodLabel) subParts.push(`期間限定: ${periodLabel}`);
      const subLine = subParts.join(" / ");

      const yestMin = yesterdayActualTime(attraction);
      const todayPred = todayPrediction(attraction);

      if (yestMin === null && !todayPred) {
        return `<div class="official-row">
          <div class="official-main">
            <div class="official-name">${display}</div>
            <div class="official-sub">${subLine}</div>
          </div>
          <div class="official-times">
            <div class="official-time-item"><span class="official-time-label">昨日実績</span><span class="official-time-value">ー</span></div>
            <div class="official-time-item predicted"><span class="official-time-label">今日予想</span><span class="official-time-value">ー</span></div>
          </div>
          <div class="official-status status-open">データ蓄積待ち</div>
        </div>`;
      }

      const yestText = yestMin !== null ? minutesToTime(yestMin) : "ー";
      const todayText2 = todayPred ? minutesToTime(todayPred.minutes) : "ー";
      const isBaseline = todayPred?.baseline;

      let statusClass = "status-open";
      let statusText = "販売中予想";
      if (todayPred) {
        const remain = todayPred.minutes - nowMinutes;
        if (remain <= 0) {
          statusClass = "status-closed";
          statusText = "売り切れ見込み";
        } else if (remain <= 60) {
          statusClass = "status-soon";
          statusText = "まもなく終了";
        } else if (isBaseline) {
          statusClass = "status-soon";
          statusText = "参考予想";
        }
      }

      return `<div class="official-row">
        <div class="official-main">
          <div class="official-name">${display}</div>
          <div class="official-sub">${subLine}</div>
        </div>
        <div class="official-times">
          <div class="official-time-item">
            <span class="official-time-label">昨日実績</span>
            <span class="official-time-value">${yestText}</span>
          </div>
          <div class="official-time-item predicted">
            <span class="official-time-label">今日予想${isBaseline ? "（参考）" : ""}</span>
            <span class="official-time-value">${todayText2}</span>
          </div>
        </div>
        <div class="official-status ${statusClass}">${statusText}</div>
      </div>`;
    })
    .filter(Boolean)
    .join("");

  weeklyUpdated.textContent = `${parkLabel[park]}の直近7日表示 / 参照データ: ${
    rangeDays === null ? "全期間" : `過去${rangeDays}日`
  } / 最新: ${latestDate}`;
}

function showPredictResult(result, park, attraction) {
  if (!result) {
    predictResult.textContent =
      "予測に必要な履歴が不足しています。自動収集でデータを増やしてください。";
    return;
  }
  const alert = getAlertSettings();
  predictResult.textContent = `${parkLabel[park]}「${attraction}」の予測売り切れ時刻は ${result.time} 頃（信頼度 ${result.confidence}% / 参照データ ${result.sampleSize}件）です。通知は ${alert.beforeMinutes} 分前に設定されています。`;
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  const permission = await Notification.requestPermission();
  return permission === "granted";
}

function fireNotification(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

async function refreshAutomationStatus() {
  const response = await fetch("/api/automation/status");
  if (!response.ok) return;
  const data = await response.json();
  const runText = data.running ? "稼働中" : "停止中";
  const last = data.lastRunAt ? `最終実行: ${data.lastRunAt}` : "最終実行なし";
  const err = data.error ? ` / エラー: ${data.error}` : "";
  autoStatus.textContent = `自動収集: ${runText}（${data.intervalMinutes}分間隔） / ${last}${err}`;
}

async function collectNow() {
  autoStatus.textContent = "Web情報ソースから収集中です...";
  const response = await fetch("/api/collect-main", { method: "POST" });
  const data = await response.json();
  if (!response.ok) {
    autoStatus.textContent = `収集失敗: ${data.error || "unknown error"}`;
    return;
  }
  await fetchRecords();
  renderRecords();
  renderAttractionEstimates();
  renderWeeklyDashboard();
  renderCalendar();
  renderToday();
  autoStatus.textContent = `収集完了: 新規 ${data.added} 件追加（解析 ${data.fetchedTotal} 件 / モード ${data.mode || "web"}）`;
  refreshAutomationStatus();
}

autoForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const intervalMinutes = Number(intervalInput.value || 30);
  const response = await fetch("/api/automation/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intervalMinutes, mode: "web" }),
  });
  const data = await response.json();
  if (!response.ok) {
    autoStatus.textContent = `開始失敗: ${data.error || "unknown error"}`;
    return;
  }
  autoStatus.textContent = `Web主力の自動収集を開始しました（${intervalMinutes}分間隔）。`;
  refreshAutomationStatus();
});

collectNowButton.addEventListener("click", collectNow);

stopAutoButton.addEventListener("click", async () => {
  const response = await fetch("/api/automation/stop", { method: "POST" });
  const data = await response.json();
  if (!response.ok) {
    autoStatus.textContent = `停止失敗: ${data.error || "unknown error"}`;
    return;
  }
  autoStatus.textContent = "自動収集を停止しました。";
  refreshAutomationStatus();
});

if (runDailyButton) {
  runDailyButton.addEventListener("click", runDailyNow);
}

if (refreshWaittimeButton) {
  refreshWaittimeButton.addEventListener("click", refreshWaittimeNow);
}

waittimeTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    waittimeActivePark = btn.dataset.park || "land";
    waittimeTabButtons.forEach((b) => b.classList.toggle("active", b === btn));
    renderWaittimes();
  });
});

function isParkOpenClient(date = new Date()) {
  const h = date.getHours();
  return h >= 8 && h < 21;
}

setInterval(async () => {
  if (!isParkOpenClient()) {
    if (waittimeStatus) {
      waittimeStatus.textContent = "パーク閉園時間帯のため自動更新を休止中（8:00〜20:59のみ稼働）";
    }
    return;
  }
  await fetchWaittimes();
  renderWaittimes();
  renderToday();
  if (chartModalCurrent) fetchAndRenderCharts();
}, 5 * 60 * 1000);

if (chartModal) {
  chartModal.addEventListener("click", (ev) => {
    const target = ev.target;
    if (target && target.dataset && target.dataset.close === "1") {
      closeChartModal();
    }
  });
}

if (dayModal) {
  dayModal.addEventListener("click", (ev) => {
    const target = ev.target;
    if (target && target.dataset && target.dataset.close === "1") {
      closeDayModal();
    }
  });
}

document.addEventListener("keydown", (ev) => {
  if (ev.key !== "Escape") return;
  if (chartModal && !chartModal.hidden) closeChartModal();
  else if (dayModal && !dayModal.hidden) closeDayModal();
});

if (parkToggleBtn) {
  updateParkToggleLabel();
  parkToggleBtn.addEventListener("click", () => {
    const next = parkToggleBtn.dataset.park === "land" ? "sea" : "land";
    parkToggleBtn.dataset.park = next;
    updateParkToggleLabel();
    renderWeeklyDashboard();
    renderCalendar();
    renderEventList();
  });
}

if (syncHistoryButton) {
  syncHistoryButton.addEventListener("click", async () => {
    syncHistoryButton.disabled = true;
    const original = syncHistoryButton.textContent;
    syncHistoryButton.textContent = "同期中...";
    const ok = await syncHistory();
    syncHistoryButton.textContent = ok ? "同期完了" : "同期失敗";
    setTimeout(() => {
      syncHistoryButton.textContent = original;
      syncHistoryButton.disabled = false;
    }, 2500);
  });
}

const tabButtons = document.querySelectorAll(".tab-button");
tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    if (!tab || !listsByCategory[tab]) return;
    activeCategory = tab;
    tabButtons.forEach((b) => {
      const isActive = b.dataset.tab === tab;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-selected", isActive ? "true" : "false");
    });
    renderAttractionEstimates();
    renderWeeklyDashboard();
  });
});

if (syncEventsButton) {
  syncEventsButton.addEventListener("click", async () => {
    syncEventsButton.disabled = true;
    const original = syncEventsButton.textContent;
    syncEventsButton.textContent = "同期中...";
    const ok = await syncEvents();
    syncEventsButton.textContent = ok ? "同期完了" : "同期失敗";
    setTimeout(() => {
      syncEventsButton.textContent = original;
      syncEventsButton.disabled = false;
    }, 2500);
  });
}
weeklyRangeSelect.addEventListener("change", renderWeeklyDashboard);

predictForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(predictForm);
  const input = {
    park: fd.get("park"),
    attraction: String(fd.get("attraction")).trim(),
    date: fd.get("date"),
    weather: fd.get("weather"),
    crowdLevel: Number(fd.get("crowdLevel")),
  };
  const result = predictSoldOut(input);
  showPredictResult(result, input.park, input.attraction);
  if (result) {
    const ok = await requestNotificationPermission();
    if (ok) {
      fireNotification("DPA Insight 予測完了", `${input.attraction} は ${result.time} 頃に売り切れ予想です`);
    }
  }
});

alertForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const beforeMinutes = Number(alertInput.value || 30);
  saveAlertSettings({ beforeMinutes });
  alertStatus.textContent = `通知タイミングを ${beforeMinutes} 分前に保存しました。`;
});

notifyTestButton.addEventListener("click", async () => {
  const ok = await requestNotificationPermission();
  if (!ok) {
    alertStatus.textContent = "通知権限が許可されていません。ブラウザ設定を確認してください。";
    return;
  }
  fireNotification("DPA Insight", "テスト通知です。予測アラートは正常に動作可能です。");
  alertStatus.textContent = "テスト通知を送信しました。";
});

clearDataButton.addEventListener("click", () => {
  (async () => {
    const accepted = window.confirm("本当に全ての記録を削除しますか？");
    if (!accepted) return;
    const response = await fetch("/api/records", { method: "DELETE" });
    if (!response.ok) return;
    recordsCache = [];
    refreshCrowdSensitivity();
    invalidateCrowdCaches();
    renderRecords();
    renderAttractionEstimates();
    renderWeeklyDashboard();
    predictResult.textContent = "データを削除しました。";
  })();
});

runEstimationButton.addEventListener("click", renderAttractionEstimates);

function init() {
  const alert = getAlertSettings();
  alertInput.value = alert.beforeMinutes;
  Promise.all([
    fetchRecords(),
    fetchEvents(),
    fetchHistory(),
    fetchDailySummaries(),
    fetchWaittimes(),
  ])
    .then(() => {
      renderRecords();
      renderAttractionEstimates();
      renderWeeklyDashboard();
      renderCalendar();
      renderEventList();
      renderToday();
      renderDailySummaries();
      renderWaittimes();
    })
    .catch(() => {
      autoStatus.textContent =
        "サーバーに接続できません。先に start-server.bat でサーバーを起動してください。";
    });
  refreshAutomationStatus();
  initGeolocation();
  initPwaInstallHint();
}

function initPwaInstallHint() {
  const extra = document.getElementById("pwa-extra-hint");
  const btn = document.getElementById("pwa-install-btn");
  if (!extra || !btn) return;

  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  if (standalone) {
    extra.textContent = "現在、ホーム画面アプリ（スタンドアロン）として表示しています。";
    extra.hidden = false;
    return;
  }

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) {
    extra.textContent =
      "iPhone / iPad（Safari）: 画面下の「共有」→「ホーム画面に追加」を選んでください。";
    extra.hidden = false;
    return;
  }

  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btn.hidden = false;
    extra.textContent =
      "Android など（Chrome）: 下のボタンでインストールできる場合があります。表示されないときは、メニューの「アプリをインストール」や「ホーム画面に追加」を使ってください。";
    extra.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    btn.hidden = true;
    extra.textContent = "インストールしました。アプリ一覧やホーム画面から開けます。";
    extra.hidden = false;
  });

  btn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    btn.hidden = true;
  });
}

init();
