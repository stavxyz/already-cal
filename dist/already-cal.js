var Already = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/already-cal.js
  var already_cal_exports = {};
  __export(already_cal_exports, {
    DEFAULTS: () => DEFAULTS,
    DEFAULT_ALLOWED_ATTRS: () => DEFAULT_ALLOWED_ATTRS,
    DEFAULT_ALLOWED_TAGS: () => DEFAULT_ALLOWED_TAGS,
    DEFAULT_ALLOWED_URL_SCHEMES: () => DEFAULT_ALLOWED_URL_SCHEMES,
    DEFAULT_RAW_TEXT_ELEMENTS: () => DEFAULT_RAW_TEXT_ELEMENTS,
    THEMES: () => THEMES,
    _instance: () => _instance,
    init: () => init,
    isSafeLinkUrl: () => isSafeLinkUrl,
    registerLayout: () => registerLayout,
    registerTheme: () => registerTheme,
    renderDescription: () => renderDescription,
    rsvpViaFetch: () => rsvpViaFetch,
    setConfig: () => setConfig
  });

  // src/util/dates.js
  var DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
  function zoneFor(isoString, timezone) {
    return DATE_ONLY_RE.test(isoString) ? "UTC" : timezone;
  }
  function viewerTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      return "UTC";
    }
  }
  function resolveTimeZone(timeZone, fallback) {
    for (const candidate of [timeZone, fallback]) {
      if (!candidate) continue;
      try {
        new Intl.DateTimeFormat(void 0, { timeZone: candidate });
        return candidate;
      } catch {
      }
    }
    return "UTC";
  }
  function zoneAbbrev(isoString, timeZone, locale) {
    const parts = new Intl.DateTimeFormat(locale || "en-US", {
      timeZone,
      hour: "numeric",
      timeZoneName: "short"
    }).formatToParts(new Date(isoString));
    const part = parts.find((p) => p.type === "timeZoneName");
    return part ? part.value : "";
  }
  function wallClockDiffers(isoString, zoneA, zoneB, locale) {
    const opts = { hour: "numeric", minute: "2-digit" };
    const date = new Date(isoString);
    const a = new Intl.DateTimeFormat(locale || "en-US", {
      ...opts,
      timeZone: zoneA
    }).format(date);
    const b = new Intl.DateTimeFormat(locale || "en-US", {
      ...opts,
      timeZone: zoneB
    }).format(date);
    return a !== b;
  }
  function parseEventDate(value) {
    return DATE_ONLY_RE.test(value) ? /* @__PURE__ */ new Date(`${value}T00:00:00`) : new Date(value);
  }
  function formatDate(isoString, timezone, locale) {
    locale = locale || "en-US";
    return new Intl.DateTimeFormat(locale, {
      timeZone: zoneFor(isoString, resolveTimeZone(timezone)),
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    }).format(new Date(isoString));
  }
  function formatDateShort(isoString, timezone, locale) {
    locale = locale || "en-US";
    return new Intl.DateTimeFormat(locale, {
      timeZone: zoneFor(isoString, resolveTimeZone(timezone)),
      month: "short",
      day: "numeric"
    }).format(new Date(isoString));
  }
  function formatDateRange(start, end, opts = {}) {
    const {
      allDay = false,
      timeZone,
      locale = "en-US",
      withTime = true,
      dateStyle = "short"
    } = opts;
    if (!start) return "";
    const zone = zoneFor(start, timeZone);
    const showTime = withTime && !allDay;
    const dateOpts = dateStyle === "time" ? {} : dateStyle === "full" ? { weekday: "long", month: "long", day: "numeric", year: "numeric" } : { month: "short", day: "numeric" };
    const timeOpts = showTime || dateStyle === "time" ? { hour: "numeric", minute: "2-digit" } : {};
    const fmt = new Intl.DateTimeFormat(locale || "en-US", {
      timeZone: zone,
      ...dateOpts,
      ...timeOpts
    });
    const startDate = new Date(start);
    if (Number.isNaN(startDate.getTime())) return "";
    let endDate = end ? new Date(end) : null;
    if (endDate && allDay) endDate = new Date(endDate.getTime() - 864e5);
    const raw = !endDate || Number.isNaN(endDate.getTime()) || endDate <= startDate ? fmt.format(startDate) : fmt.formatRange(startDate, endDate);
    return raw.replace(/\s+/g, " ");
  }
  function formatEventWhen(event, opts = {}) {
    const { sourceZoneFallback, locale = "en-US", dateStyle = "short" } = opts;
    const start = event.start;
    const end = event.end;
    if (!start) return "";
    if (event.allDay || DATE_ONLY_RE.test(start)) {
      return formatDateRange(start, end, { allDay: true, locale, dateStyle });
    }
    const viewer = viewerTimeZone();
    const source = resolveTimeZone(event._sourceTimeZone, sourceZoneFallback);
    const primary = formatDateRange(start, end, {
      timeZone: viewer,
      locale,
      dateStyle
    });
    if (source === viewer || !wallClockDiffers(start, source, viewer, locale)) {
      return primary;
    }
    const sourceTime = formatDateRange(start, void 0, {
      timeZone: source,
      locale,
      dateStyle: "time"
    });
    const abbrev = zoneAbbrev(start, source, locale);
    return `${primary} \xB7 ${sourceTime}${abbrev ? ` ${abbrev}` : ""}`;
  }
  function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }
  function getFirstDayOfMonth(year, month, weekStartDay) {
    weekStartDay = weekStartDay || 0;
    const raw = new Date(year, month, 1).getDay();
    return (raw - weekStartDay + 7) % 7;
  }
  function isSameDay(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
  }
  function isToday(date) {
    return isSameDay(date, /* @__PURE__ */ new Date());
  }
  function isPast(isoString) {
    return parseEventDate(isoString) < /* @__PURE__ */ new Date();
  }
  function getMonthName(year, month, locale) {
    locale = locale || "en-US";
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric"
    }).format(new Date(year, month));
  }
  function getDatePartsInTz(isoString, timezone) {
    const d = new Date(isoString);
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zoneFor(isoString, timezone),
      year: "numeric",
      month: "numeric",
      day: "numeric"
    });
    const parts = {};
    for (const { type, value } of fmt.formatToParts(d)) {
      if (type === "year") parts.year = parseInt(value, 10);
      if (type === "month") parts.month = parseInt(value, 10) - 1;
      if (type === "day") parts.day = parseInt(value, 10);
    }
    return parts;
  }
  function getEventDateParts(isoString) {
    return getDatePartsInTz(isoString, viewerTimeZone());
  }
  function dayKey(isoString, zone) {
    if (!isoString || Number.isNaN(new Date(isoString).getTime())) return "";
    const p = getDatePartsInTz(isoString, zone);
    const two = (n) => String(n).padStart(2, "0");
    return `${p.year}-${two(p.month + 1)}-${two(p.day)}`;
  }
  function dayKeyInZone(isoString, timeZone, fallback) {
    return dayKey(isoString, resolveTimeZone(timeZone, fallback));
  }
  function eventDayKey(isoString) {
    return dayKey(isoString, viewerTimeZone());
  }
  function startOrder(entry) {
    return parseEventDate(entry.start).getTime();
  }
  function formatScheduleTime(event, opts = {}) {
    const { sourceZoneFallback, locale, allDayLabel = "All Day" } = opts;
    if (event.allDay) return allDayLabel;
    const startDay = eventDayKey(event.start);
    const oneDay = startDay !== "" && startDay === eventDayKey(event.end);
    return formatEventWhen(
      { ...event, end: oneDay ? event.end : void 0 },
      { sourceZoneFallback, locale, dateStyle: "time" }
    );
  }
  var MONTH_NAMES_SHORT = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAY",
    "JUN",
    "JUL",
    "AUG",
    "SEP",
    "OCT",
    "NOV",
    "DEC"
  ];
  function toDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  function parseDateKey(key) {
    const [year, month, day] = String(key).split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  function getWeekDates(date, weekStartDay) {
    weekStartDay = weekStartDay || 0;
    const d = new Date(date);
    const day = d.getDay();
    const diff = (day - weekStartDay + 7) % 7;
    const start = new Date(d);
    start.setDate(d.getDate() - diff);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const current = new Date(start);
      current.setDate(start.getDate() + i);
      dates.push(current);
    }
    return dates;
  }
  function getDayNames(locale, weekStartDay) {
    locale = locale || "en-US";
    weekStartDay = weekStartDay || 0;
    const names = [];
    const base = new Date(2026, 0, 4);
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + (weekStartDay + i) % 7);
      names.push(new Intl.DateTimeFormat(locale, { weekday: "short" }).format(d));
    }
    return names;
  }

  // src/util/tags.js
  function hasKey(tag2) {
    return tag2 != null && typeof tag2 === "object" && typeof tag2.key === "string" && tag2.key !== "";
  }
  function isLinkTag(tag2) {
    return hasKey(tag2) && tag2.key !== "tag" && typeof tag2.value === "string" && tag2.value.startsWith("http");
  }
  function isCategoryTag(tag2) {
    if (typeof tag2 === "string") return tag2.trim() !== "";
    if (!hasKey(tag2) || isLinkTag(tag2)) return false;
    if (typeof tag2.value === "string") return tag2.value.trim() !== "";
    return Number.isFinite(tag2.value);
  }
  function tagLabel(tag2) {
    if (typeof tag2 === "string") return tag2;
    if (tag2 == null) return "";
    const value = String(tag2.value ?? "");
    return tag2.key === "tag" ? value : `${tag2.key}: ${value}`;
  }

  // src/composite.js
  var NO_PARTS = Object.freeze([]);
  function isDateOnly(value) {
    return typeof value === "string" && DATE_ONLY_RE.test(value);
  }
  var FLOATING_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;
  var isFloating = (value) => typeof value === "string" && FLOATING_RE.test(value);
  var OFFSET_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;
  function zoneFreeTime(value) {
    if (isDateOnly(value)) return new Date(value).getTime();
    if (isFloating(value)) return (/* @__PURE__ */ new Date(`${value}Z`)).getTime();
    if (typeof value === "string" && OFFSET_RE.test(value)) {
      return new Date(value).getTime();
    }
    return Number.NaN;
  }
  var sourceOf = (entry) => entry._sourceKey ?? null;
  var startInstant = (entry) => zoneFreeTime(entry.start);
  function windowOf(parent) {
    if (isDateOnly(parent.start)) {
      if (!isDateOnly(parent.end) || parent.end <= parent.start) return null;
      return {
        allDay: true,
        from: parent.start,
        to: parent.end,
        length: zoneFreeTime(parent.end) - zoneFreeTime(parent.start)
      };
    }
    const from = zoneFreeTime(parent.start);
    const to = zoneFreeTime(parent.end);
    if (Number.isNaN(from) || Number.isNaN(to) || to <= from) return null;
    return { allDay: false, from, to, length: to - from };
  }
  function positionOf(entry) {
    if (isDateOnly(entry.start)) return { date: entry.start, at: Number.NaN };
    return { date: null, at: zoneFreeTime(entry.start) };
  }
  function dateInOwnZone(entry, calendarZone) {
    if (isFloating(entry.start)) return entry.start.slice(0, 10);
    return dayKeyInZone(entry.start, entry._sourceTimeZone, calendarZone);
  }
  function startsInside(entry, position2, win, calendarZone) {
    if (position2.date !== null) {
      return win.allDay && position2.date >= win.from && position2.date < win.to;
    }
    if (Number.isNaN(position2.at)) return false;
    if (!win.allDay) return position2.at >= win.from && position2.at < win.to;
    position2.ownDate ??= dateInOwnZone(entry, calendarZone);
    return position2.ownDate >= win.from && position2.ownDate < win.to;
  }
  function isCloser(a, b) {
    if (a.own !== b.own) return a.own;
    if (a.parent.win.length !== b.parent.win.length) {
      return a.parent.win.length < b.parent.win.length;
    }
    if (a.parent.start !== b.parent.start) return a.parent.start > b.parent.start;
    return a.parent.index < b.parent.index;
  }
  function selectVisible(events) {
    return events.filter((e) => !e.hidden);
  }
  function groupParts(visible, { timeZone } = {}) {
    const parents = [];
    for (const [index, entry] of visible.entries()) {
      if (!entry.composite || entry.id == null) continue;
      const win = windowOf(entry);
      if (!win) continue;
      parents.push({
        entry,
        index,
        win,
        start: startInstant(entry),
        source: sourceOf(entry),
        taken: []
      });
    }
    if (parents.length === 0) return visible;
    const partIndexes = /* @__PURE__ */ new Set();
    for (const [index, entry] of visible.entries()) {
      if (entry.composite || entry.standalone) continue;
      const position2 = positionOf(entry);
      const source = sourceOf(entry);
      let best = null;
      for (const parent of parents) {
        const own = parent.source === source;
        if (!own && !entry.partOf) continue;
        if (!startsInside(entry, position2, parent.win, timeZone)) continue;
        const candidate = { parent, own };
        if (best === null || isCloser(candidate, best)) best = candidate;
      }
      if (!best) continue;
      best.parent.taken.push({ entry, index });
      partIndexes.add(index);
    }
    const composed = /* @__PURE__ */ new Map();
    for (const parent of parents) {
      if (parent.taken.length === 0) continue;
      parent.taken.sort(
        (a, b) => startOrder(a.entry) - startOrder(b.entry) || a.index - b.index
      );
      composed.set(parent.index, {
        ...parent.entry,
        parts: parent.taken.map((t) => ({
          ...t.entry,
          parentId: parent.entry.id
        }))
      });
    }
    const topLevel = [];
    for (const [index, entry] of visible.entries()) {
      if (partIndexes.has(index)) continue;
      topLevel.push(composed.get(index) ?? entry);
    }
    return topLevel;
  }
  function partsOf(event) {
    const parts = event?.parts;
    if (!event?.composite || event.id == null) return NO_PARTS;
    if (!Array.isArray(parts) || parts.length === 0) return NO_PARTS;
    return parts.every((p) => p && p.parentId === event.id) ? parts : NO_PARTS;
  }
  function composeEvents(events, options2 = {}) {
    const all = Array.isArray(events) ? events : [];
    const topLevel = groupParts(selectVisible(all), options2);
    const index = /* @__PURE__ */ new Map();
    const remember = (id, value) => {
      if (id != null && !index.has(id)) index.set(id, value);
    };
    for (const event of topLevel) {
      remember(event.id, { event, part: null });
      for (const part of partsOf(event)) {
        remember(part.id, { event, part });
      }
    }
    for (const entry of all) {
      if (entry.hidden) remember(entry.id, { event: entry, part: null });
    }
    return { events: topLevel, lookup: (id) => index.get(id) ?? null };
  }
  var SET_ASIDE_MARKS = /[\u0300-\u036f\u20d0-\u20ff\ufe00-\ufe0f\u{e0100}-\u{e01ef}]/gu;
  var KEPT = /[\p{L}\p{N}]\p{M}*/gu;
  function titleKey(title) {
    const text = String(title ?? "").normalize("NFKD").toLowerCase();
    return (text.replace(SET_ASIDE_MARKS, "").match(KEPT) ?? []).join("");
  }
  function isSecondListing(part, parent) {
    const key = titleKey(part?.title);
    return key !== "" && key === titleKey(parent?.title);
  }
  function ownImages(event) {
    if (Array.isArray(event.images) && event.images.length > 0) {
      return event.images;
    }
    return event.image ? [event.image] : [];
  }
  function compositeImages(event) {
    const parts = partsOf(event);
    const own = ownImages(event);
    if (parts.length === 0) return own;
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const url of [...own, ...parts.flatMap(ownImages)]) {
      if (seen.has(url)) continue;
      seen.add(url);
      out.push(url);
    }
    return out;
  }
  function compositeLeadImage(event) {
    const own = event.image || null;
    if (own || partsOf(event).length === 0) return own;
    return compositeImages(event)[0] || null;
  }
  function compositeTags(event) {
    const parts = partsOf(event);
    const own = event.tags || [];
    if (parts.length === 0) return own;
    const seen = new Set(own.map(tagLabel));
    const out = [...own];
    for (const part of parts) {
      for (const tag2 of part.tags || []) {
        const label = tagLabel(tag2);
        if (seen.has(label)) continue;
        seen.add(label);
        out.push(tag2);
      }
    }
    return out;
  }

  // src/util/html-entities.js
  function decodeAmp(text) {
    return text.replace(/&amp;/g, "&");
  }
  var NAMED_ENTITIES = Object.assign(/* @__PURE__ */ Object.create(null), {
    amp: "&",
    AMP: "&",
    lt: "<",
    LT: "<",
    gt: ">",
    GT: ">",
    quot: '"',
    QUOT: '"',
    apos: "'",
    nbsp: "\xA0",
    rsquo: "\u2019",
    lsquo: "\u2018",
    rdquo: "\u201D",
    ldquo: "\u201C",
    mdash: "\u2014",
    ndash: "\u2013",
    hellip: "\u2026",
    eacute: "\xE9",
    Eacute: "\xC9",
    egrave: "\xE8",
    Egrave: "\xC8",
    aacute: "\xE1",
    Aacute: "\xC1",
    iacute: "\xED",
    Iacute: "\xCD",
    oacute: "\xF3",
    Oacute: "\xD3",
    uacute: "\xFA",
    Uacute: "\xDA",
    ntilde: "\xF1",
    Ntilde: "\xD1",
    uuml: "\xFC",
    Uuml: "\xDC",
    ouml: "\xF6",
    Ouml: "\xD6",
    auml: "\xE4",
    Auml: "\xC4",
    ccedil: "\xE7",
    Ccedil: "\xC7",
    copy: "\xA9",
    COPY: "\xA9",
    reg: "\xAE",
    REG: "\xAE",
    trade: "\u2122",
    deg: "\xB0"
  });
  var ENTITY_RE = /&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi;
  var WIN1252_C1_REPLACEMENTS = /* @__PURE__ */ new Map([
    [128, 8364],
    [130, 8218],
    [131, 402],
    [132, 8222],
    [133, 8230],
    [134, 8224],
    [135, 8225],
    [136, 710],
    [137, 8240],
    [138, 352],
    [139, 8249],
    [140, 338],
    [142, 381],
    [145, 8216],
    [146, 8217],
    [147, 8220],
    [148, 8221],
    [149, 8226],
    [150, 8211],
    [151, 8212],
    [152, 732],
    [153, 8482],
    [154, 353],
    [155, 8250],
    [156, 339],
    [158, 382],
    [159, 376]
  ]);
  function decodeHtmlEntities(text) {
    if (!text) return text;
    return text.replace(ENTITY_RE, (match, body) => {
      if (body[0] === "#") {
        const isHex = body[1]?.toLowerCase() === "x";
        const codePoint = isHex ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
        if (!Number.isInteger(codePoint) || codePoint === 0 || codePoint > 1114111 || codePoint >= 55296 && codePoint <= 57343) {
          return "\uFFFD";
        }
        return String.fromCodePoint(
          WIN1252_C1_REPLACEMENTS.get(codePoint) ?? codePoint
        );
      }
      const decoded = NAMED_ENTITIES[body];
      return decoded === void 0 ? match : decoded;
    });
  }

  // src/util/sanitize.js
  var ESC_MAP = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };
  var URL_PATTERN = /https?:\/\/[^\s<>"]+/gi;
  function escapeHtml(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
  }
  function stripMatches(text, matches) {
    if (matches.length === 0) return text;
    const wanted = new Set(matches.map((m) => m.text.toLowerCase()));
    const spans = matches.map((m) => [m.index, m.index + m.text.length]);
    for (const span of wrappingAnchorSpans(text, wanted)) spans.push(span);
    spans.sort((a, b) => a[0] - b[0]);
    let out = "";
    let cursor = 0;
    for (const [start, end] of spans) {
      if (start > cursor) out += text.slice(cursor, start);
      if (end > cursor) cursor = end;
    }
    return out + text.slice(cursor);
  }
  var ANCHOR_OPEN_RE = /<a/gi;
  function wrappingAnchorSpans(text, wanted) {
    const spans = [];
    let gt = -1;
    let closeEnd = -1;
    ANCHOR_OPEN_RE.lastIndex = 0;
    let open = ANCHOR_OPEN_RE.exec(text);
    while (open !== null) {
      const afterOpen = open.index + 2;
      if (gt < afterOpen) {
        gt = text.indexOf(">", afterOpen);
        if (gt === -1) break;
        const lt = text.indexOf("<", gt + 1);
        closeEnd = lt !== -1 && text.slice(lt, lt + 4).toLowerCase() === "</a>" && wanted.has(text.slice(gt + 1, lt).toLowerCase()) ? lt + 4 : -1;
      }
      if (closeEnd !== -1) {
        spans.push([open.index, closeEnd]);
        ANCHOR_OPEN_RE.lastIndex = closeEnd;
      } else {
        ANCHOR_OPEN_RE.lastIndex = open.index + 1;
      }
      open = ANCHOR_OPEN_RE.exec(text);
    }
    return spans;
  }
  function cleanupHtml(str) {
    if (!str) return "";
    return str.replace(/(<br\s*\/?>[\s]*){2,}/gi, "<br><br>").replace(/^(\s*<br\s*\/?>[\s]*)+/gi, "").replace(/(?<!\s)\s*(?:<br\s*\/?>\s*)+$/gi, "").replace(/\n{3,}/g, "\n\n").trim();
  }

  // src/util/tokens.js
  var TRACKING_PARAMS = /* @__PURE__ */ new Set([
    "fbclid",
    // Facebook click ID
    "si"
    // Spotify session ID (share tracking)
  ]);
  var TRACKING_PREFIX = "utm_";
  var TRAILING_SLASHES_RE = /(?<!\/)\/+$/;
  function trimTrailingSlashes(path) {
    return path.replace(TRAILING_SLASHES_RE, "");
  }
  function normalizeUrl(url) {
    try {
      const u = new URL(url);
      u.protocol = "https:";
      u.hostname = u.hostname.replace(/^www\./, "");
      const pathname = trimTrailingSlashes(u.pathname);
      const cleaned = new URLSearchParams();
      for (const [key, value] of u.searchParams) {
        if (key.startsWith(TRACKING_PREFIX)) continue;
        if (TRACKING_PARAMS.has(key)) continue;
        cleaned.append(key, value);
      }
      const search = cleaned.toString();
      return u.origin + pathname + (search ? `?${search}` : "") + u.hash;
    } catch {
      return url;
    }
  }
  var TokenSet = class {
    constructor() {
      this._map = /* @__PURE__ */ new Map();
    }
    get size() {
      return this._map.size;
    }
    has(canonicalId) {
      return this._map.has(canonicalId);
    }
    add(token) {
      if (!this._map.has(token.canonicalId)) {
        this._map.set(token.canonicalId, token);
        return true;
      }
      return false;
    }
    addAll(tokens) {
      for (const t of tokens) {
        this.add(t);
      }
    }
    ofType(type) {
      return [...this._map.values()].filter((t) => t.type === type);
    }
  };

  // src/util/images.js
  var DEFAULT_IMAGE_EXTENSIONS = Object.freeze([
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp"
  ]);
  var DRIVE_ID_PATTERN = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=view&)?id=)([a-zA-Z0-9_-]+)/;
  var DRIVE_URL_PATTERN = new RegExp(
    `https?:\\/\\/${DRIVE_ID_PATTERN.source}[^\\s<>"]*`,
    "gi"
  );
  var DROPBOX_PATTERN = /(?:www\.)?dropbox\.com\/(?:scl\/fi|s)\//;
  var DROPBOX_DIRECT_PATTERN = /dl\.dropboxusercontent\.com/;
  var NON_IMAGE_EXTENSIONS = /* @__PURE__ */ new Set([
    "pdf",
    "doc",
    "docx",
    "xls",
    "xlsx",
    "csv",
    "ppt",
    "pptx",
    "zip",
    "txt"
  ]);
  var DROPBOX_URL_PATTERN = /https?:\/\/(?:(?:www\.)?dropbox\.com\/(?:scl\/fi|s)\/|dl\.dropboxusercontent\.com\/)[^\s<>"]+/gi;
  function getPathExtension(url) {
    try {
      const pathname = new URL(url).pathname;
      const lastSegment = pathname.split("/").pop();
      const dotIdx = lastSegment.lastIndexOf(".");
      if (dotIdx === -1) return null;
      return lastSegment.slice(dotIdx + 1).toLowerCase();
    } catch {
      return null;
    }
  }
  function normalizeImageUrl(url) {
    if (!url) return null;
    const m = url.match(DRIVE_ID_PATTERN);
    if (m) return `https://lh3.googleusercontent.com/d/${m[1]}`;
    if (DROPBOX_DIRECT_PATTERN.test(url)) return url;
    if (DROPBOX_PATTERN.test(url)) {
      if (typeof console !== "undefined" && console.warn && !normalizeImageUrl._dropboxWarned) {
        console.warn(
          "already-cal: Dropbox image URL detected. If images fail to render, Dropbox may be serving incorrect content-type headers. Consider re-hosting images on a more reliable service."
        );
        normalizeImageUrl._dropboxWarned = true;
      }
      if (url.includes("dl=0")) return url.replace("dl=0", "raw=1");
      if (url.includes("?")) return `${url}&raw=1`;
      return `${url}?raw=1`;
    }
    return url;
  }
  function buildImagePattern(extensions) {
    const ext = extensions.join("|");
    return new RegExp(`^https?://[^\\s<>"]+\\.(?:${ext})(?:\\?[^\\s<>"]*)?`, "i");
  }
  function imageCanonicalId(originalUrl) {
    const driveMatch = originalUrl.match(DRIVE_ID_PATTERN);
    if (driveMatch) return `image:drive:${driveMatch[1]}`;
    const dropboxMatch = originalUrl.match(
      /dropbox\.com\/(?:scl\/fi|s)\/([^?]+)/
    );
    if (dropboxMatch) return `image:dropbox:${dropboxMatch[1]}`;
    const normalized = normalizeUrl(originalUrl);
    try {
      const u = new URL(normalized);
      return `image:${u.hostname}${u.pathname}`;
    } catch {
      return `image:${normalized}`;
    }
  }
  function extractImageTokens(description, config) {
    if (!description) return { tokens: [], description };
    description = decodeAmp(description);
    const extensions = config?.imageExtensions || DEFAULT_IMAGE_EXTENSIONS;
    const pattern = buildImagePattern(extensions);
    const seen = /* @__PURE__ */ new Set();
    const tokens = [];
    const toStrip = [];
    let match;
    for (const run of description.matchAll(URL_PATTERN)) {
      match = pattern.exec(run[0]);
      if (match === null) continue;
      const originalUrl = match[0];
      const normalized = normalizeImageUrl(originalUrl);
      const cid = imageCanonicalId(originalUrl);
      if (normalized && !seen.has(cid)) {
        seen.add(cid);
        tokens.push({
          canonicalId: cid,
          type: "image",
          source: "url",
          url: normalized,
          label: "",
          metadata: {}
        });
      }
      toStrip.push({ index: run.index, text: originalUrl });
    }
    DRIVE_URL_PATTERN.lastIndex = 0;
    match = DRIVE_URL_PATTERN.exec(description);
    while (match !== null) {
      const originalUrl = match[0];
      const normalized = normalizeImageUrl(originalUrl);
      const cid = imageCanonicalId(originalUrl);
      if (normalized && !seen.has(cid)) {
        seen.add(cid);
        tokens.push({
          canonicalId: cid,
          type: "image",
          source: "url",
          url: normalized,
          label: "",
          metadata: {}
        });
      }
      toStrip.push({ index: match.index, text: originalUrl });
      match = DRIVE_URL_PATTERN.exec(description);
    }
    DROPBOX_URL_PATTERN.lastIndex = 0;
    match = DROPBOX_URL_PATTERN.exec(description);
    while (match !== null) {
      const originalUrl = match[0];
      const ext = getPathExtension(originalUrl);
      toStrip.push({ index: match.index, text: originalUrl });
      match = DROPBOX_URL_PATTERN.exec(description);
      if (ext && NON_IMAGE_EXTENSIONS.has(ext)) continue;
      const normalized = normalizeImageUrl(originalUrl);
      const cid = imageCanonicalId(originalUrl);
      if (normalized && !seen.has(cid)) {
        seen.add(cid);
        tokens.push({
          canonicalId: cid,
          type: "image",
          source: "url",
          url: normalized,
          label: "",
          metadata: {}
        });
      }
    }
    const cleaned = cleanupHtml(stripMatches(description, toStrip));
    return { tokens, description: cleaned };
  }

  // src/util/links.js
  var PROFILE_PREFIXES = /* @__PURE__ */ new Set(["r", "u", "groups"]);
  function pathSegments(url) {
    try {
      return trimTrailingSlashes(new URL(url).pathname).split("/").filter(Boolean);
    } catch {
      return [];
    }
  }
  function handleAt(url) {
    try {
      const segments = pathSegments(url);
      if (segments.length === 0) return null;
      if (segments.length === 2 && PROFILE_PREFIXES.has(segments[0])) {
        return `${segments[0]}/${segments[1]}`;
      }
      if (segments.length === 1) {
        const seg = segments[0].replace(/^@/, "");
        if (/\.(jpg|jpeg|png|gif|webp|pdf|html|js|css|php)$/i.test(seg))
          return null;
        return seg;
      }
      return null;
    } catch {
      return null;
    }
  }
  var DEFAULT_PLATFORMS = [
    {
      pattern: /eventbrite\.com/i,
      label: "RSVP on Eventbrite",
      canonicalize(url) {
        const segs = pathSegments(url);
        const slug = segs[segs.length - 1] || "";
        const m = slug.match(/(?<!\d)(\d+)$/);
        return `eventbrite:${m ? m[1] : slug}`;
      }
    },
    {
      pattern: /docs\.google\.com\/forms/i,
      label: "Fill Out Form",
      canonicalize(url) {
        const segs = pathSegments(url);
        const eIdx = segs.indexOf("e");
        const id = eIdx !== -1 ? segs[eIdx + 1] : segs[segs.length - 1];
        return `googleforms:${id || ""}`;
      }
    },
    {
      pattern: /goo\.gl\/maps|maps\.app\.goo\.gl|google\.com\/maps/i,
      label: "View on Map",
      canonicalize(url) {
        const segs = pathSegments(url);
        if (/maps\.app\.goo\.gl/.test(url)) {
          return `googlemaps:${segs[0] || ""}`;
        }
        return `googlemaps:${segs.join("/")}`;
      }
    },
    {
      pattern: /zoom\.us/i,
      label: "Join Zoom",
      canonicalize(url) {
        const segs = pathSegments(url);
        const jIdx = segs.indexOf("j");
        const id = jIdx !== -1 ? segs[jIdx + 1] : segs[segs.length - 1];
        return `zoom:${id || ""}`;
      }
    },
    {
      pattern: /meet\.google\.com/i,
      label: "Join Google Meet",
      canonicalize(url) {
        const segs = pathSegments(url);
        return `googlemeet:${segs[0] || ""}`;
      }
    },
    {
      pattern: /instagram\.com/i,
      labelFn: (url) => {
        const h = handleAt(url);
        return h ? `Follow @${h} on Instagram` : "View on Instagram";
      },
      canonicalize(url) {
        const segs = pathSegments(url);
        if (segs.length === 0) return "instagram:";
        if (segs.length === 1) return `instagram:${segs[0].replace(/^@/, "")}`;
        return `instagram:${segs.join("/")}`;
      }
    },
    {
      pattern: /facebook\.com|fb\.com/i,
      labelFn: (url) => {
        const h = handleAt(url);
        return h ? `${h} on Facebook` : "View on Facebook";
      },
      canonicalize(url) {
        const segs = pathSegments(url);
        return `facebook:${segs.join("/")}`;
      }
    },
    {
      pattern: /(?:twitter\.com|(?:^|\/\/)(?:www\.)?x\.com)/i,
      labelFn: (url) => {
        const h = handleAt(url);
        return h ? `Follow @${h} on X` : "View on X";
      },
      canonicalize(url) {
        const segs = pathSegments(url);
        return `x:${segs.join("/")}`;
      }
    },
    {
      pattern: /reddit\.com/i,
      labelFn: (url) => {
        const h = handleAt(url);
        return h ? `${h} on Reddit` : "View on Reddit";
      },
      canonicalize(url) {
        const segs = pathSegments(url);
        return `reddit:${segs.join("/")}`;
      }
    },
    {
      pattern: /youtube\.com|youtu\.be/i,
      label: "Watch on YouTube",
      canonicalize(url) {
        try {
          const parsed = new URL(url);
          if (/youtu\.be/.test(url)) {
            const segs2 = pathSegments(url);
            return `youtube:${segs2[0] || ""}`;
          }
          const v = parsed.searchParams.get("v");
          if (v) return `youtube:${v}`;
          const segs = pathSegments(url);
          return `youtube:${segs.join("/")}`;
        } catch {
          return "youtube:";
        }
      }
    },
    {
      pattern: /tiktok\.com/i,
      labelFn: (url) => {
        const h = handleAt(url);
        return h ? `@${h} on TikTok` : "View on TikTok";
      },
      canonicalize(url) {
        const segs = pathSegments(url);
        if (segs.length === 0) return "tiktok:";
        return `tiktok:${segs[0].replace(/^@/, "")}`;
      }
    },
    {
      pattern: /linkedin\.com/i,
      label: "View on LinkedIn",
      canonicalize(url) {
        const segs = pathSegments(url);
        return `linkedin:${segs.join("/")}`;
      }
    },
    {
      pattern: /discord\.gg|discord\.com/i,
      label: "Join Discord",
      canonicalize(url) {
        const segs = pathSegments(url);
        if (/discord\.gg/.test(url)) return `discord:${segs[0] || ""}`;
        const invIdx = segs.indexOf("invite");
        if (invIdx !== -1) return `discord:${segs[invIdx + 1] || ""}`;
        return `discord:${segs.join("/")}`;
      }
    },
    {
      pattern: /lu\.ma/i,
      label: "RSVP on Luma",
      canonicalize(url) {
        const segs = pathSegments(url);
        return `luma:${segs[0] || ""}`;
      }
    },
    {
      pattern: /mobilize\.us/i,
      label: "RSVP on Mobilize",
      canonicalize(url) {
        const segs = pathSegments(url);
        return `mobilize:${segs.join("/")}`;
      }
    },
    {
      pattern: /actionnetwork\.org/i,
      label: "Take Action",
      canonicalize(url) {
        const segs = pathSegments(url);
        return `actionnetwork:${segs.join("/")}`;
      }
    },
    {
      pattern: /gofundme\.com/i,
      label: "Donate on GoFundMe",
      canonicalize(url) {
        const segs = pathSegments(url);
        const fIdx = segs.indexOf("f");
        const slug = fIdx !== -1 ? segs[fIdx + 1] : segs[segs.length - 1];
        return `gofundme:${slug || ""}`;
      }
    },
    {
      pattern: /partiful\.com/i,
      label: "RSVP on Partiful",
      canonicalize(url) {
        const segs = pathSegments(url);
        const eIdx = segs.indexOf("e");
        const id = eIdx !== -1 ? segs[eIdx + 1] : segs[segs.length - 1];
        return `partiful:${id || ""}`;
      }
    }
  ];
  function extractLinkTokens(description, config) {
    if (!description) return { tokens: [], description };
    description = decodeAmp(description);
    const platforms = config?.knownPlatforms || DEFAULT_PLATFORMS;
    const tokens = [];
    const toStrip = [];
    const seen = /* @__PURE__ */ new Set();
    for (const found of description.matchAll(URL_PATTERN)) {
      const url = found[0];
      const normalized = normalizeUrl(url);
      for (const platform of platforms) {
        if (platform.pattern.test(url)) {
          const canonicalId = platform.canonicalize ? platform.canonicalize(normalized) : null;
          if (canonicalId && seen.has(canonicalId)) {
            toStrip.push({ index: found.index, text: url });
            break;
          }
          if (canonicalId) seen.add(canonicalId);
          const label = platform.labelFn ? platform.labelFn(url) : platform.label;
          tokens.push({
            canonicalId: canonicalId || `link:${normalized}`,
            type: "link",
            source: "url",
            url,
            label,
            metadata: {}
          });
          toStrip.push({ index: found.index, text: url });
          break;
        }
      }
    }
    const cleaned = cleanupHtml(stripMatches(description, toStrip));
    return { tokens, description: cleaned };
  }

  // src/content-defaults.js
  var CONTENT_DEFAULTS = Object.freeze({
    imageExtensions: DEFAULT_IMAGE_EXTENSIONS,
    knownPlatforms: DEFAULT_PLATFORMS
  });

  // src/util/attachments.js
  var IMAGE_EXTENSIONS = new Set(DEFAULT_IMAGE_EXTENSIONS);
  var EXTENSION_MAP = {
    pdf: { label: "Download PDF", type: "pdf" },
    doc: { label: "Download Document", type: "doc" },
    docx: { label: "Download Document", type: "docx" },
    xls: { label: "Download Spreadsheet", type: "xls" },
    xlsx: { label: "Download Spreadsheet", type: "xlsx" },
    csv: { label: "Download Spreadsheet", type: "csv" },
    ppt: { label: "Download Presentation", type: "ppt" },
    pptx: { label: "Download Presentation", type: "pptx" },
    zip: { label: "Download Archive", type: "zip" },
    txt: { label: "Download File", type: "txt" }
  };
  function normalizeAttachmentUrl(url) {
    if (!url) return url;
    const driveMatch = url.match(DRIVE_ID_PATTERN);
    if (driveMatch)
      return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
    if (DROPBOX_DIRECT_PATTERN.test(url)) return url;
    if (DROPBOX_PATTERN.test(url)) {
      if (url.includes("dl=0")) return url.replace("dl=0", "raw=1");
      if (url.includes("?")) return `${url}&raw=1`;
      return `${url}?raw=1`;
    }
    return url;
  }
  function classifyUrl(url) {
    const ext = getPathExtension(url);
    if (ext) {
      if (IMAGE_EXTENSIONS.has(ext)) return null;
      if (Object.hasOwn(EXTENSION_MAP, ext)) return EXTENSION_MAP[ext];
      return null;
    }
    const driveMatch = url.match(DRIVE_ID_PATTERN);
    if (driveMatch) return { label: "Download File", type: "file" };
    return null;
  }
  function attachmentCanonicalId(url) {
    const driveMatch = url.match(DRIVE_ID_PATTERN);
    if (driveMatch) return `attachment:drive:${driveMatch[1]}`;
    const normalized = normalizeUrl(url);
    try {
      const u = new URL(normalized);
      return `attachment:${u.hostname}${u.pathname}`;
    } catch {
      return `attachment:${normalized}`;
    }
  }
  function extractAttachmentTokens(description, _config) {
    if (!description) return { tokens: [], description };
    description = decodeAmp(description);
    const tokens = [];
    const toStrip = [];
    const seen = /* @__PURE__ */ new Set();
    for (const found of description.matchAll(URL_PATTERN)) {
      const url = found[0];
      const classification = classifyUrl(url);
      if (!classification) continue;
      const cid = attachmentCanonicalId(url);
      if (seen.has(cid)) {
        toStrip.push({ index: found.index, text: url });
        continue;
      }
      seen.add(cid);
      const normalizedUrl = normalizeAttachmentUrl(url);
      tokens.push({
        canonicalId: cid,
        type: "attachment",
        source: "url",
        url: normalizedUrl,
        label: classification.label,
        metadata: { fileType: classification.type }
      });
      toStrip.push({ index: found.index, text: url });
    }
    const cleaned = cleanupHtml(stripMatches(description, toStrip));
    return { tokens, description: cleaned };
  }
  function deriveTypeFromMimeType(mimeType) {
    if (!mimeType) return "file";
    if (mimeType.includes("pdf")) return "pdf";
    if (mimeType.includes("presentation") || mimeType.includes("powerpoint"))
      return "presentation";
    if (mimeType.includes("sheet") || mimeType.includes("excel") || mimeType.includes("csv"))
      return "spreadsheet";
    if (mimeType.includes("word") || mimeType.includes("document")) return "doc";
    if (mimeType.includes("zip") || mimeType.includes("archive") || mimeType.includes("compressed"))
      return "archive";
    return "file";
  }
  function labelForType(type) {
    const map = {
      pdf: "Download PDF",
      doc: "Download Document",
      spreadsheet: "Download Spreadsheet",
      presentation: "Download Presentation",
      archive: "Download Archive"
    };
    return map[type] || "Download File";
  }

  // src/util/comments.js
  var COMMENT_START_RE = /[ \t]*\/\/ /y;
  var TAG_RE = /<(\/?)([a-z][a-z0-9]*)(?![\w-])[^<>]{0,1024}>/iy;
  var BLOCK_TAGS = new Set(
    "br p div ul ol li h1 h2 h3 h4 h5 h6 blockquote pre table tr td th hr tbody thead tfoot section article header footer nav aside figure dl dt dd form".split(" ")
  );
  var VOID_TAGS = /* @__PURE__ */ new Set(["img", "input", "wbr", "source", "area", "col"]);
  var BREAK_RE = new RegExp(
    `\\n|<br\\s*\\/?>|<(\\/?)(${[...BLOCK_TAGS].filter((t) => t !== "br").join("|")})(?![\\w-])[^<>]{0,1024}>`,
    "gi"
  );
  function commentEnd(text, from) {
    const open = [];
    let j = from;
    while (j < text.length) {
      const c = text[j];
      if (c === "\n") return j;
      if (c !== "<") {
        j++;
        continue;
      }
      TAG_RE.lastIndex = j;
      const m = TAG_RE.exec(text);
      if (!m) {
        j++;
        continue;
      }
      const name = m[2].toLowerCase();
      if (m[1]) {
        const k = open.lastIndexOf(name);
        if (k === -1) return j;
        open.length = k;
      } else if (BLOCK_TAGS.has(name)) {
        return j;
      } else if (!VOID_TAGS.has(name) && !m[0].endsWith("/>")) {
        open.push(name);
      }
      j += m[0].length;
    }
    return j;
  }
  function commentAt(text, pos) {
    COMMENT_START_RE.lastIndex = pos;
    const m = COMMENT_START_RE.exec(text);
    return m ? commentEnd(text, pos + m[0].length) : -1;
  }
  var BREAK_AT_RE = new RegExp(BREAK_RE.source, "iy");
  var OPENER_RE = /^<([a-z][a-z0-9]{0,15})(?![\w-])[^<>]{0,1024}>$/i;
  var CLOSERS = /* @__PURE__ */ new Map();
  function lineBreakAt(text, pos) {
    BREAK_AT_RE.lastIndex = pos;
    const m = BREAK_AT_RE.exec(text);
    return m && !m[2] ? m[0].length : 0;
  }
  function closingTagAt(text, pos, name) {
    let re = CLOSERS.get(name);
    if (!re) {
      re = new RegExp(`\\s*</${name}\\s*>`, "iy");
      CLOSERS.set(name, re);
    }
    re.lastIndex = pos;
    const m = re.exec(text);
    return m ? m[0].length : 0;
  }
  var KeptText = class {
    #pieces = [];
    // Indexes of the pieces that are not only whitespace.
    #solid = [];
    add(piece) {
      if (piece === "") return;
      if (/\S/.test(piece)) this.#solid.push(this.#pieces.length);
      this.#pieces.push(piece);
    }
    /** Name of the block-level element whose opening tag, with nothing but
     *  whitespace after it, ends the text, or null. */
    openerAtEnd() {
      const last = this.#pieces[this.#solid.at(-1)];
      const m = last === void 0 ? null : OPENER_RE.exec(last);
      if (!m || last.endsWith("/>")) return null;
      const name = m[1].toLowerCase();
      return BLOCK_TAGS.has(name) ? name : null;
    }
    /** Remove that opening tag and the whitespace after it. */
    dropOpener() {
      this.#pieces.length = this.#solid.pop();
    }
    toString() {
      return this.#pieces.join("");
    }
  };
  function dropEmptyWrappers(out, text, i) {
    for (; ; ) {
      const name = out.openerAtEnd();
      const closing = name ? closingTagAt(text, i, name) : 0;
      if (!closing) return i;
      out.dropOpener();
      i += closing;
    }
  }
  function removeComments(text) {
    const out = new KeptText();
    let i = 0;
    let lineStart = true;
    while (i <= text.length) {
      if (lineStart) {
        const end2 = commentAt(text, i);
        if (end2 !== -1) {
          const taken2 = lineBreakAt(text, end2);
          i = end2 + taken2;
          lineStart = taken2 > 0;
          continue;
        }
      }
      BREAK_RE.lastIndex = i;
      const m = BREAK_RE.exec(text);
      if (!m) {
        out.add(text.slice(i));
        break;
      }
      out.add(text.slice(i, m.index));
      const after = m.index + m[0].length;
      const end = m[0] === "\n" ? -1 : commentAt(text, after);
      if (end === -1) {
        out.add(m[0]);
        i = after;
        lineStart = true;
        continue;
      }
      if (!m[2]) {
        i = end;
        lineStart = false;
        continue;
      }
      const taken = lineBreakAt(text, end);
      if (!m[1] && !m[0].endsWith("/>")) {
        const closing = closingTagAt(text, end + taken, m[2]);
        if (closing) {
          i = dropEmptyWrappers(out, text, end + taken + closing);
          lineStart = false;
          continue;
        }
      }
      out.add(m[0]);
      i = end + taken;
      lineStart = taken > 0;
    }
    return out.toString();
  }
  function stripComments(description) {
    if (!description) return "";
    let text = decodeAmp(description);
    text = text.replace(/\r\n/g, "\n");
    text = removeComments(text);
    text = text.replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "").replace(/\n+$/, "");
    return text;
  }

  // node_modules/marked/lib/marked.esm.js
  function _getDefaults() {
    return {
      async: false,
      breaks: false,
      extensions: null,
      gfm: true,
      hooks: null,
      pedantic: false,
      renderer: null,
      silent: false,
      tokenizer: null,
      walkTokens: null
    };
  }
  var _defaults = _getDefaults();
  function changeDefaults(newDefaults) {
    _defaults = newDefaults;
  }
  var noopTest = { exec: () => null };
  function edit(regex, opt = "") {
    let source = typeof regex === "string" ? regex : regex.source;
    const obj = {
      replace: (name, val) => {
        let valSource = typeof val === "string" ? val : val.source;
        valSource = valSource.replace(other.caret, "$1");
        source = source.replace(name, valSource);
        return obj;
      },
      getRegex: () => {
        return new RegExp(source, opt);
      }
    };
    return obj;
  }
  var other = {
    codeRemoveIndent: /^(?: {1,4}| {0,3}\t)/gm,
    outputLinkReplace: /\\([\[\]])/g,
    indentCodeCompensation: /^(\s+)(?:```)/,
    beginningSpace: /^\s+/,
    endingHash: /#$/,
    startingSpaceChar: /^ /,
    endingSpaceChar: / $/,
    nonSpaceChar: /[^ ]/,
    newLineCharGlobal: /\n/g,
    tabCharGlobal: /\t/g,
    multipleSpaceGlobal: /\s+/g,
    blankLine: /^[ \t]*$/,
    doubleBlankLine: /\n[ \t]*\n[ \t]*$/,
    blockquoteStart: /^ {0,3}>/,
    blockquoteSetextReplace: /\n {0,3}((?:=+|-+) *)(?=\n|$)/g,
    blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm,
    listReplaceTabs: /^\t+/,
    listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g,
    listIsTask: /^\[[ xX]\] /,
    listReplaceTask: /^\[[ xX]\] +/,
    anyLine: /\n.*\n/,
    hrefBrackets: /^<(.*)>$/,
    tableDelimiter: /[:|]/,
    tableAlignChars: /^\||\| *$/g,
    tableRowBlankLine: /\n[ \t]*$/,
    tableAlignRight: /^ *-+: *$/,
    tableAlignCenter: /^ *:-+: *$/,
    tableAlignLeft: /^ *:-+ *$/,
    startATag: /^<a /i,
    endATag: /^<\/a>/i,
    startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i,
    endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i,
    startAngleBracket: /^</,
    endAngleBracket: />$/,
    pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/,
    unicodeAlphaNumeric: /[\p{L}\p{N}]/u,
    escapeTest: /[&<>"']/,
    escapeReplace: /[&<>"']/g,
    escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/,
    escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,
    unescapeTest: /&(#(?:\d+)|(?:#x[0-9A-Fa-f]+)|(?:\w+));?/ig,
    caret: /(^|[^\[])\^/g,
    percentDecode: /%25/g,
    findPipe: /\|/g,
    splitPipe: / \|/,
    slashPipe: /\\\|/g,
    carriageReturn: /\r\n|\r/g,
    spaceLine: /^ +$/gm,
    notSpaceStart: /^\S*/,
    endingNewline: /\n$/,
    listItemRegex: (bull) => new RegExp(`^( {0,3}${bull})((?:[	 ][^\\n]*)?(?:\\n|$))`),
    nextBulletRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`),
    hrRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}((?:- *){3,}|(?:_ *){3,}|(?:\\* *){3,})(?:\\n+|$)`),
    fencesBeginRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}(?:\`\`\`|~~~)`),
    headingBeginRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}#`),
    htmlBeginRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}<(?:[a-z].*>|!--)`, "i")
  };
  var newline = /^(?:[ \t]*(?:\n|$))+/;
  var blockCode = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
  var fences = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/;
  var hr = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
  var heading = /^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/;
  var bullet = /(?:[*+-]|\d{1,9}[.)])/;
  var lheadingCore = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |blockCode|fences|blockquote|heading|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/;
  var lheading = edit(lheadingCore).replace(/bull/g, bullet).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/\|table/g, "").getRegex();
  var lheadingGfm = edit(lheadingCore).replace(/bull/g, bullet).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex();
  var _paragraph = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table| +\n)[^\n]+)*)/;
  var blockText = /^[^\n]+/;
  var _blockLabel = /(?!\s*\])(?:\\.|[^\[\]\\])+/;
  var def = edit(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", _blockLabel).replace("title", /(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex();
  var list = edit(/^( {0,3}bull)([ \t][^\n]+?)?(?:\n|$)/).replace(/bull/g, bullet).getRegex();
  var _tag = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
  var _comment = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
  var html = edit(
    "^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n+|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>\\n*|$)|<![A-Z][\\s\\S]*?(?:>\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!script|pre|style|textarea)([a-z][\\w-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</(?!script|pre|style|textarea)[a-z][\\w-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))",
    "i"
  ).replace("comment", _comment).replace("tag", _tag).replace("attribute", / +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex();
  var paragraph = edit(_paragraph).replace("hr", hr).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", _tag).getRegex();
  var blockquote = edit(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace("paragraph", paragraph).getRegex();
  var blockNormal = {
    blockquote,
    code: blockCode,
    def,
    fences,
    heading,
    hr,
    html,
    lheading,
    list,
    newline,
    paragraph,
    table: noopTest,
    text: blockText
  };
  var gfmTable = edit(
    "^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)"
  ).replace("hr", hr).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}	)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", _tag).getRegex();
  var blockGfm = {
    ...blockNormal,
    lheading: lheadingGfm,
    table: gfmTable,
    paragraph: edit(_paragraph).replace("hr", hr).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("table", gfmTable).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", _tag).getRegex()
  };
  var blockPedantic = {
    ...blockNormal,
    html: edit(
      `^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`
    ).replace("comment", _comment).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(),
    def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/,
    heading: /^(#{1,6})(.*)(?:\n+|$)/,
    fences: noopTest,
    // fences not supported
    lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/,
    paragraph: edit(_paragraph).replace("hr", hr).replace("heading", " *#{1,6} *[^\n]").replace("lheading", lheading).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").getRegex()
  };
  var escape = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
  var inlineCode = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
  var br = /^( {2,}|\\)\n(?!\s*$)/;
  var inlineText = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
  var _punctuation = /[\p{P}\p{S}]/u;
  var _punctuationOrSpace = /[\s\p{P}\p{S}]/u;
  var _notPunctuationOrSpace = /[^\s\p{P}\p{S}]/u;
  var punctuation = edit(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, _punctuationOrSpace).getRegex();
  var _punctuationGfmStrongEm = /(?!~)[\p{P}\p{S}]/u;
  var _punctuationOrSpaceGfmStrongEm = /(?!~)[\s\p{P}\p{S}]/u;
  var _notPunctuationOrSpaceGfmStrongEm = /(?:[^\s\p{P}\p{S}]|~)/u;
  var blockSkip = /\[[^[\]]*?\]\((?:\\.|[^\\\(\)]|\((?:\\.|[^\\\(\)])*\))*\)|`[^`]*?`|<[^<>]*?>/g;
  var emStrongLDelimCore = /^(?:\*+(?:((?!\*)punct)|[^\s*]))|^_+(?:((?!_)punct)|([^\s_]))/;
  var emStrongLDelim = edit(emStrongLDelimCore, "u").replace(/punct/g, _punctuation).getRegex();
  var emStrongLDelimGfm = edit(emStrongLDelimCore, "u").replace(/punct/g, _punctuationGfmStrongEm).getRegex();
  var emStrongRDelimAstCore = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
  var emStrongRDelimAst = edit(emStrongRDelimAstCore, "gu").replace(/notPunctSpace/g, _notPunctuationOrSpace).replace(/punctSpace/g, _punctuationOrSpace).replace(/punct/g, _punctuation).getRegex();
  var emStrongRDelimAstGfm = edit(emStrongRDelimAstCore, "gu").replace(/notPunctSpace/g, _notPunctuationOrSpaceGfmStrongEm).replace(/punctSpace/g, _punctuationOrSpaceGfmStrongEm).replace(/punct/g, _punctuationGfmStrongEm).getRegex();
  var emStrongRDelimUnd = edit(
    "^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)",
    "gu"
  ).replace(/notPunctSpace/g, _notPunctuationOrSpace).replace(/punctSpace/g, _punctuationOrSpace).replace(/punct/g, _punctuation).getRegex();
  var anyPunctuation = edit(/\\(punct)/, "gu").replace(/punct/g, _punctuation).getRegex();
  var autolink = edit(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
  var _inlineComment = edit(_comment).replace("(?:-->|$)", "-->").getRegex();
  var tag = edit(
    "^comment|^</[a-zA-Z][\\w:-]*\\s*>|^<[a-zA-Z][\\w-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>"
  ).replace("comment", _inlineComment).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
  var _inlineLabel = /(?:\[(?:\\.|[^\[\]\\])*\]|\\.|`[^`]*`|[^\[\]\\`])*?/;
  var link = edit(/^!?\[(label)\]\(\s*(href)(?:(?:[ \t]*(?:\n[ \t]*)?)(title))?\s*\)/).replace("label", _inlineLabel).replace("href", /<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]*/).replace("title", /"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex();
  var reflink = edit(/^!?\[(label)\]\[(ref)\]/).replace("label", _inlineLabel).replace("ref", _blockLabel).getRegex();
  var nolink = edit(/^!?\[(ref)\](?:\[\])?/).replace("ref", _blockLabel).getRegex();
  var reflinkSearch = edit("reflink|nolink(?!\\()", "g").replace("reflink", reflink).replace("nolink", nolink).getRegex();
  var inlineNormal = {
    _backpedal: noopTest,
    // only used for GFM url
    anyPunctuation,
    autolink,
    blockSkip,
    br,
    code: inlineCode,
    del: noopTest,
    emStrongLDelim,
    emStrongRDelimAst,
    emStrongRDelimUnd,
    escape,
    link,
    nolink,
    punctuation,
    reflink,
    reflinkSearch,
    tag,
    text: inlineText,
    url: noopTest
  };
  var inlinePedantic = {
    ...inlineNormal,
    link: edit(/^!?\[(label)\]\((.*?)\)/).replace("label", _inlineLabel).getRegex(),
    reflink: edit(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", _inlineLabel).getRegex()
  };
  var inlineGfm = {
    ...inlineNormal,
    emStrongRDelimAst: emStrongRDelimAstGfm,
    emStrongLDelim: emStrongLDelimGfm,
    url: edit(/^((?:ftp|https?):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/, "i").replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![-_])/).getRegex(),
    _backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/,
    del: /^(~~?)(?=[^\s~])((?:\\.|[^\\])*?(?:\\.|[^\s~\\]))\1(?=[^~]|$)/,
    text: /^([`~]+|[^`~])(?:(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|https?:\/\/|ftp:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)))/
  };
  var inlineBreaks = {
    ...inlineGfm,
    br: edit(br).replace("{2,}", "*").getRegex(),
    text: edit(inlineGfm.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex()
  };
  var block = {
    normal: blockNormal,
    gfm: blockGfm,
    pedantic: blockPedantic
  };
  var inline = {
    normal: inlineNormal,
    gfm: inlineGfm,
    breaks: inlineBreaks,
    pedantic: inlinePedantic
  };
  var escapeReplacements = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };
  var getEscapeReplacement = (ch) => escapeReplacements[ch];
  function escape2(html2, encode) {
    if (encode) {
      if (other.escapeTest.test(html2)) {
        return html2.replace(other.escapeReplace, getEscapeReplacement);
      }
    } else {
      if (other.escapeTestNoEncode.test(html2)) {
        return html2.replace(other.escapeReplaceNoEncode, getEscapeReplacement);
      }
    }
    return html2;
  }
  function cleanUrl(href) {
    try {
      href = encodeURI(href).replace(other.percentDecode, "%");
    } catch {
      return null;
    }
    return href;
  }
  function splitCells(tableRow, count) {
    const row = tableRow.replace(other.findPipe, (match, offset, str) => {
      let escaped = false;
      let curr = offset;
      while (--curr >= 0 && str[curr] === "\\") escaped = !escaped;
      if (escaped) {
        return "|";
      } else {
        return " |";
      }
    }), cells = row.split(other.splitPipe);
    let i = 0;
    if (!cells[0].trim()) {
      cells.shift();
    }
    if (cells.length > 0 && !cells.at(-1)?.trim()) {
      cells.pop();
    }
    if (count) {
      if (cells.length > count) {
        cells.splice(count);
      } else {
        while (cells.length < count) cells.push("");
      }
    }
    for (; i < cells.length; i++) {
      cells[i] = cells[i].trim().replace(other.slashPipe, "|");
    }
    return cells;
  }
  function rtrim(str, c, invert) {
    const l = str.length;
    if (l === 0) {
      return "";
    }
    let suffLen = 0;
    while (suffLen < l) {
      const currChar = str.charAt(l - suffLen - 1);
      if (currChar === c && !invert) {
        suffLen++;
      } else if (currChar !== c && invert) {
        suffLen++;
      } else {
        break;
      }
    }
    return str.slice(0, l - suffLen);
  }
  function findClosingBracket(str, b) {
    if (str.indexOf(b[1]) === -1) {
      return -1;
    }
    let level = 0;
    for (let i = 0; i < str.length; i++) {
      if (str[i] === "\\") {
        i++;
      } else if (str[i] === b[0]) {
        level++;
      } else if (str[i] === b[1]) {
        level--;
        if (level < 0) {
          return i;
        }
      }
    }
    if (level > 0) {
      return -2;
    }
    return -1;
  }
  function outputLink(cap, link2, raw, lexer2, rules) {
    const href = link2.href;
    const title = link2.title || null;
    const text = cap[1].replace(rules.other.outputLinkReplace, "$1");
    lexer2.state.inLink = true;
    const token = {
      type: cap[0].charAt(0) === "!" ? "image" : "link",
      raw,
      href,
      title,
      text,
      tokens: lexer2.inlineTokens(text)
    };
    lexer2.state.inLink = false;
    return token;
  }
  function indentCodeCompensation(raw, text, rules) {
    const matchIndentToCode = raw.match(rules.other.indentCodeCompensation);
    if (matchIndentToCode === null) {
      return text;
    }
    const indentToCode = matchIndentToCode[1];
    return text.split("\n").map((node) => {
      const matchIndentInNode = node.match(rules.other.beginningSpace);
      if (matchIndentInNode === null) {
        return node;
      }
      const [indentInNode] = matchIndentInNode;
      if (indentInNode.length >= indentToCode.length) {
        return node.slice(indentToCode.length);
      }
      return node;
    }).join("\n");
  }
  var _Tokenizer = class {
    options;
    rules;
    // set by the lexer
    lexer;
    // set by the lexer
    constructor(options2) {
      this.options = options2 || _defaults;
    }
    space(src) {
      const cap = this.rules.block.newline.exec(src);
      if (cap && cap[0].length > 0) {
        return {
          type: "space",
          raw: cap[0]
        };
      }
    }
    code(src) {
      const cap = this.rules.block.code.exec(src);
      if (cap) {
        const text = cap[0].replace(this.rules.other.codeRemoveIndent, "");
        return {
          type: "code",
          raw: cap[0],
          codeBlockStyle: "indented",
          text: !this.options.pedantic ? rtrim(text, "\n") : text
        };
      }
    }
    fences(src) {
      const cap = this.rules.block.fences.exec(src);
      if (cap) {
        const raw = cap[0];
        const text = indentCodeCompensation(raw, cap[3] || "", this.rules);
        return {
          type: "code",
          raw,
          lang: cap[2] ? cap[2].trim().replace(this.rules.inline.anyPunctuation, "$1") : cap[2],
          text
        };
      }
    }
    heading(src) {
      const cap = this.rules.block.heading.exec(src);
      if (cap) {
        let text = cap[2].trim();
        if (this.rules.other.endingHash.test(text)) {
          const trimmed = rtrim(text, "#");
          if (this.options.pedantic) {
            text = trimmed.trim();
          } else if (!trimmed || this.rules.other.endingSpaceChar.test(trimmed)) {
            text = trimmed.trim();
          }
        }
        return {
          type: "heading",
          raw: cap[0],
          depth: cap[1].length,
          text,
          tokens: this.lexer.inline(text)
        };
      }
    }
    hr(src) {
      const cap = this.rules.block.hr.exec(src);
      if (cap) {
        return {
          type: "hr",
          raw: rtrim(cap[0], "\n")
        };
      }
    }
    blockquote(src) {
      const cap = this.rules.block.blockquote.exec(src);
      if (cap) {
        let lines = rtrim(cap[0], "\n").split("\n");
        let raw = "";
        let text = "";
        const tokens = [];
        while (lines.length > 0) {
          let inBlockquote = false;
          const currentLines = [];
          let i;
          for (i = 0; i < lines.length; i++) {
            if (this.rules.other.blockquoteStart.test(lines[i])) {
              currentLines.push(lines[i]);
              inBlockquote = true;
            } else if (!inBlockquote) {
              currentLines.push(lines[i]);
            } else {
              break;
            }
          }
          lines = lines.slice(i);
          const currentRaw = currentLines.join("\n");
          const currentText = currentRaw.replace(this.rules.other.blockquoteSetextReplace, "\n    $1").replace(this.rules.other.blockquoteSetextReplace2, "");
          raw = raw ? `${raw}
${currentRaw}` : currentRaw;
          text = text ? `${text}
${currentText}` : currentText;
          const top = this.lexer.state.top;
          this.lexer.state.top = true;
          this.lexer.blockTokens(currentText, tokens, true);
          this.lexer.state.top = top;
          if (lines.length === 0) {
            break;
          }
          const lastToken = tokens.at(-1);
          if (lastToken?.type === "code") {
            break;
          } else if (lastToken?.type === "blockquote") {
            const oldToken = lastToken;
            const newText = oldToken.raw + "\n" + lines.join("\n");
            const newToken = this.blockquote(newText);
            tokens[tokens.length - 1] = newToken;
            raw = raw.substring(0, raw.length - oldToken.raw.length) + newToken.raw;
            text = text.substring(0, text.length - oldToken.text.length) + newToken.text;
            break;
          } else if (lastToken?.type === "list") {
            const oldToken = lastToken;
            const newText = oldToken.raw + "\n" + lines.join("\n");
            const newToken = this.list(newText);
            tokens[tokens.length - 1] = newToken;
            raw = raw.substring(0, raw.length - lastToken.raw.length) + newToken.raw;
            text = text.substring(0, text.length - oldToken.raw.length) + newToken.raw;
            lines = newText.substring(tokens.at(-1).raw.length).split("\n");
            continue;
          }
        }
        return {
          type: "blockquote",
          raw,
          tokens,
          text
        };
      }
    }
    list(src) {
      let cap = this.rules.block.list.exec(src);
      if (cap) {
        let bull = cap[1].trim();
        const isordered = bull.length > 1;
        const list2 = {
          type: "list",
          raw: "",
          ordered: isordered,
          start: isordered ? +bull.slice(0, -1) : "",
          loose: false,
          items: []
        };
        bull = isordered ? `\\d{1,9}\\${bull.slice(-1)}` : `\\${bull}`;
        if (this.options.pedantic) {
          bull = isordered ? bull : "[*+-]";
        }
        const itemRegex = this.rules.other.listItemRegex(bull);
        let endsWithBlankLine = false;
        while (src) {
          let endEarly = false;
          let raw = "";
          let itemContents = "";
          if (!(cap = itemRegex.exec(src))) {
            break;
          }
          if (this.rules.block.hr.test(src)) {
            break;
          }
          raw = cap[0];
          src = src.substring(raw.length);
          let line = cap[2].split("\n", 1)[0].replace(this.rules.other.listReplaceTabs, (t) => " ".repeat(3 * t.length));
          let nextLine = src.split("\n", 1)[0];
          let blankLine = !line.trim();
          let indent = 0;
          if (this.options.pedantic) {
            indent = 2;
            itemContents = line.trimStart();
          } else if (blankLine) {
            indent = cap[1].length + 1;
          } else {
            indent = cap[2].search(this.rules.other.nonSpaceChar);
            indent = indent > 4 ? 1 : indent;
            itemContents = line.slice(indent);
            indent += cap[1].length;
          }
          if (blankLine && this.rules.other.blankLine.test(nextLine)) {
            raw += nextLine + "\n";
            src = src.substring(nextLine.length + 1);
            endEarly = true;
          }
          if (!endEarly) {
            const nextBulletRegex = this.rules.other.nextBulletRegex(indent);
            const hrRegex = this.rules.other.hrRegex(indent);
            const fencesBeginRegex = this.rules.other.fencesBeginRegex(indent);
            const headingBeginRegex = this.rules.other.headingBeginRegex(indent);
            const htmlBeginRegex = this.rules.other.htmlBeginRegex(indent);
            while (src) {
              const rawLine = src.split("\n", 1)[0];
              let nextLineWithoutTabs;
              nextLine = rawLine;
              if (this.options.pedantic) {
                nextLine = nextLine.replace(this.rules.other.listReplaceNesting, "  ");
                nextLineWithoutTabs = nextLine;
              } else {
                nextLineWithoutTabs = nextLine.replace(this.rules.other.tabCharGlobal, "    ");
              }
              if (fencesBeginRegex.test(nextLine)) {
                break;
              }
              if (headingBeginRegex.test(nextLine)) {
                break;
              }
              if (htmlBeginRegex.test(nextLine)) {
                break;
              }
              if (nextBulletRegex.test(nextLine)) {
                break;
              }
              if (hrRegex.test(nextLine)) {
                break;
              }
              if (nextLineWithoutTabs.search(this.rules.other.nonSpaceChar) >= indent || !nextLine.trim()) {
                itemContents += "\n" + nextLineWithoutTabs.slice(indent);
              } else {
                if (blankLine) {
                  break;
                }
                if (line.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4) {
                  break;
                }
                if (fencesBeginRegex.test(line)) {
                  break;
                }
                if (headingBeginRegex.test(line)) {
                  break;
                }
                if (hrRegex.test(line)) {
                  break;
                }
                itemContents += "\n" + nextLine;
              }
              if (!blankLine && !nextLine.trim()) {
                blankLine = true;
              }
              raw += rawLine + "\n";
              src = src.substring(rawLine.length + 1);
              line = nextLineWithoutTabs.slice(indent);
            }
          }
          if (!list2.loose) {
            if (endsWithBlankLine) {
              list2.loose = true;
            } else if (this.rules.other.doubleBlankLine.test(raw)) {
              endsWithBlankLine = true;
            }
          }
          let istask = null;
          let ischecked;
          if (this.options.gfm) {
            istask = this.rules.other.listIsTask.exec(itemContents);
            if (istask) {
              ischecked = istask[0] !== "[ ] ";
              itemContents = itemContents.replace(this.rules.other.listReplaceTask, "");
            }
          }
          list2.items.push({
            type: "list_item",
            raw,
            task: !!istask,
            checked: ischecked,
            loose: false,
            text: itemContents,
            tokens: []
          });
          list2.raw += raw;
        }
        const lastItem = list2.items.at(-1);
        if (lastItem) {
          lastItem.raw = lastItem.raw.trimEnd();
          lastItem.text = lastItem.text.trimEnd();
        } else {
          return;
        }
        list2.raw = list2.raw.trimEnd();
        for (let i = 0; i < list2.items.length; i++) {
          this.lexer.state.top = false;
          list2.items[i].tokens = this.lexer.blockTokens(list2.items[i].text, []);
          if (!list2.loose) {
            const spacers = list2.items[i].tokens.filter((t) => t.type === "space");
            const hasMultipleLineBreaks = spacers.length > 0 && spacers.some((t) => this.rules.other.anyLine.test(t.raw));
            list2.loose = hasMultipleLineBreaks;
          }
        }
        if (list2.loose) {
          for (let i = 0; i < list2.items.length; i++) {
            list2.items[i].loose = true;
          }
        }
        return list2;
      }
    }
    html(src) {
      const cap = this.rules.block.html.exec(src);
      if (cap) {
        const token = {
          type: "html",
          block: true,
          raw: cap[0],
          pre: cap[1] === "pre" || cap[1] === "script" || cap[1] === "style",
          text: cap[0]
        };
        return token;
      }
    }
    def(src) {
      const cap = this.rules.block.def.exec(src);
      if (cap) {
        const tag2 = cap[1].toLowerCase().replace(this.rules.other.multipleSpaceGlobal, " ");
        const href = cap[2] ? cap[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "";
        const title = cap[3] ? cap[3].substring(1, cap[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : cap[3];
        return {
          type: "def",
          tag: tag2,
          raw: cap[0],
          href,
          title
        };
      }
    }
    table(src) {
      const cap = this.rules.block.table.exec(src);
      if (!cap) {
        return;
      }
      if (!this.rules.other.tableDelimiter.test(cap[2])) {
        return;
      }
      const headers = splitCells(cap[1]);
      const aligns = cap[2].replace(this.rules.other.tableAlignChars, "").split("|");
      const rows = cap[3]?.trim() ? cap[3].replace(this.rules.other.tableRowBlankLine, "").split("\n") : [];
      const item = {
        type: "table",
        raw: cap[0],
        header: [],
        align: [],
        rows: []
      };
      if (headers.length !== aligns.length) {
        return;
      }
      for (const align of aligns) {
        if (this.rules.other.tableAlignRight.test(align)) {
          item.align.push("right");
        } else if (this.rules.other.tableAlignCenter.test(align)) {
          item.align.push("center");
        } else if (this.rules.other.tableAlignLeft.test(align)) {
          item.align.push("left");
        } else {
          item.align.push(null);
        }
      }
      for (let i = 0; i < headers.length; i++) {
        item.header.push({
          text: headers[i],
          tokens: this.lexer.inline(headers[i]),
          header: true,
          align: item.align[i]
        });
      }
      for (const row of rows) {
        item.rows.push(splitCells(row, item.header.length).map((cell, i) => {
          return {
            text: cell,
            tokens: this.lexer.inline(cell),
            header: false,
            align: item.align[i]
          };
        }));
      }
      return item;
    }
    lheading(src) {
      const cap = this.rules.block.lheading.exec(src);
      if (cap) {
        return {
          type: "heading",
          raw: cap[0],
          depth: cap[2].charAt(0) === "=" ? 1 : 2,
          text: cap[1],
          tokens: this.lexer.inline(cap[1])
        };
      }
    }
    paragraph(src) {
      const cap = this.rules.block.paragraph.exec(src);
      if (cap) {
        const text = cap[1].charAt(cap[1].length - 1) === "\n" ? cap[1].slice(0, -1) : cap[1];
        return {
          type: "paragraph",
          raw: cap[0],
          text,
          tokens: this.lexer.inline(text)
        };
      }
    }
    text(src) {
      const cap = this.rules.block.text.exec(src);
      if (cap) {
        return {
          type: "text",
          raw: cap[0],
          text: cap[0],
          tokens: this.lexer.inline(cap[0])
        };
      }
    }
    escape(src) {
      const cap = this.rules.inline.escape.exec(src);
      if (cap) {
        return {
          type: "escape",
          raw: cap[0],
          text: cap[1]
        };
      }
    }
    tag(src) {
      const cap = this.rules.inline.tag.exec(src);
      if (cap) {
        if (!this.lexer.state.inLink && this.rules.other.startATag.test(cap[0])) {
          this.lexer.state.inLink = true;
        } else if (this.lexer.state.inLink && this.rules.other.endATag.test(cap[0])) {
          this.lexer.state.inLink = false;
        }
        if (!this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(cap[0])) {
          this.lexer.state.inRawBlock = true;
        } else if (this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(cap[0])) {
          this.lexer.state.inRawBlock = false;
        }
        return {
          type: "html",
          raw: cap[0],
          inLink: this.lexer.state.inLink,
          inRawBlock: this.lexer.state.inRawBlock,
          block: false,
          text: cap[0]
        };
      }
    }
    link(src) {
      const cap = this.rules.inline.link.exec(src);
      if (cap) {
        const trimmedUrl = cap[2].trim();
        if (!this.options.pedantic && this.rules.other.startAngleBracket.test(trimmedUrl)) {
          if (!this.rules.other.endAngleBracket.test(trimmedUrl)) {
            return;
          }
          const rtrimSlash = rtrim(trimmedUrl.slice(0, -1), "\\");
          if ((trimmedUrl.length - rtrimSlash.length) % 2 === 0) {
            return;
          }
        } else {
          const lastParenIndex = findClosingBracket(cap[2], "()");
          if (lastParenIndex === -2) {
            return;
          }
          if (lastParenIndex > -1) {
            const start = cap[0].indexOf("!") === 0 ? 5 : 4;
            const linkLen = start + cap[1].length + lastParenIndex;
            cap[2] = cap[2].substring(0, lastParenIndex);
            cap[0] = cap[0].substring(0, linkLen).trim();
            cap[3] = "";
          }
        }
        let href = cap[2];
        let title = "";
        if (this.options.pedantic) {
          const link2 = this.rules.other.pedanticHrefTitle.exec(href);
          if (link2) {
            href = link2[1];
            title = link2[3];
          }
        } else {
          title = cap[3] ? cap[3].slice(1, -1) : "";
        }
        href = href.trim();
        if (this.rules.other.startAngleBracket.test(href)) {
          if (this.options.pedantic && !this.rules.other.endAngleBracket.test(trimmedUrl)) {
            href = href.slice(1);
          } else {
            href = href.slice(1, -1);
          }
        }
        return outputLink(cap, {
          href: href ? href.replace(this.rules.inline.anyPunctuation, "$1") : href,
          title: title ? title.replace(this.rules.inline.anyPunctuation, "$1") : title
        }, cap[0], this.lexer, this.rules);
      }
    }
    reflink(src, links) {
      let cap;
      if ((cap = this.rules.inline.reflink.exec(src)) || (cap = this.rules.inline.nolink.exec(src))) {
        const linkString = (cap[2] || cap[1]).replace(this.rules.other.multipleSpaceGlobal, " ");
        const link2 = links[linkString.toLowerCase()];
        if (!link2) {
          const text = cap[0].charAt(0);
          return {
            type: "text",
            raw: text,
            text
          };
        }
        return outputLink(cap, link2, cap[0], this.lexer, this.rules);
      }
    }
    emStrong(src, maskedSrc, prevChar = "") {
      let match = this.rules.inline.emStrongLDelim.exec(src);
      if (!match) return;
      if (match[3] && prevChar.match(this.rules.other.unicodeAlphaNumeric)) return;
      const nextChar = match[1] || match[2] || "";
      if (!nextChar || !prevChar || this.rules.inline.punctuation.exec(prevChar)) {
        const lLength = [...match[0]].length - 1;
        let rDelim, rLength, delimTotal = lLength, midDelimTotal = 0;
        const endReg = match[0][0] === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd;
        endReg.lastIndex = 0;
        maskedSrc = maskedSrc.slice(-1 * src.length + lLength);
        while ((match = endReg.exec(maskedSrc)) != null) {
          rDelim = match[1] || match[2] || match[3] || match[4] || match[5] || match[6];
          if (!rDelim) continue;
          rLength = [...rDelim].length;
          if (match[3] || match[4]) {
            delimTotal += rLength;
            continue;
          } else if (match[5] || match[6]) {
            if (lLength % 3 && !((lLength + rLength) % 3)) {
              midDelimTotal += rLength;
              continue;
            }
          }
          delimTotal -= rLength;
          if (delimTotal > 0) continue;
          rLength = Math.min(rLength, rLength + delimTotal + midDelimTotal);
          const lastCharLength = [...match[0]][0].length;
          const raw = src.slice(0, lLength + match.index + lastCharLength + rLength);
          if (Math.min(lLength, rLength) % 2) {
            const text2 = raw.slice(1, -1);
            return {
              type: "em",
              raw,
              text: text2,
              tokens: this.lexer.inlineTokens(text2)
            };
          }
          const text = raw.slice(2, -2);
          return {
            type: "strong",
            raw,
            text,
            tokens: this.lexer.inlineTokens(text)
          };
        }
      }
    }
    codespan(src) {
      const cap = this.rules.inline.code.exec(src);
      if (cap) {
        let text = cap[2].replace(this.rules.other.newLineCharGlobal, " ");
        const hasNonSpaceChars = this.rules.other.nonSpaceChar.test(text);
        const hasSpaceCharsOnBothEnds = this.rules.other.startingSpaceChar.test(text) && this.rules.other.endingSpaceChar.test(text);
        if (hasNonSpaceChars && hasSpaceCharsOnBothEnds) {
          text = text.substring(1, text.length - 1);
        }
        return {
          type: "codespan",
          raw: cap[0],
          text
        };
      }
    }
    br(src) {
      const cap = this.rules.inline.br.exec(src);
      if (cap) {
        return {
          type: "br",
          raw: cap[0]
        };
      }
    }
    del(src) {
      const cap = this.rules.inline.del.exec(src);
      if (cap) {
        return {
          type: "del",
          raw: cap[0],
          text: cap[2],
          tokens: this.lexer.inlineTokens(cap[2])
        };
      }
    }
    autolink(src) {
      const cap = this.rules.inline.autolink.exec(src);
      if (cap) {
        let text, href;
        if (cap[2] === "@") {
          text = cap[1];
          href = "mailto:" + text;
        } else {
          text = cap[1];
          href = text;
        }
        return {
          type: "link",
          raw: cap[0],
          text,
          href,
          tokens: [
            {
              type: "text",
              raw: text,
              text
            }
          ]
        };
      }
    }
    url(src) {
      let cap;
      if (cap = this.rules.inline.url.exec(src)) {
        let text, href;
        if (cap[2] === "@") {
          text = cap[0];
          href = "mailto:" + text;
        } else {
          let prevCapZero;
          do {
            prevCapZero = cap[0];
            cap[0] = this.rules.inline._backpedal.exec(cap[0])?.[0] ?? "";
          } while (prevCapZero !== cap[0]);
          text = cap[0];
          if (cap[1] === "www.") {
            href = "http://" + cap[0];
          } else {
            href = cap[0];
          }
        }
        return {
          type: "link",
          raw: cap[0],
          text,
          href,
          tokens: [
            {
              type: "text",
              raw: text,
              text
            }
          ]
        };
      }
    }
    inlineText(src) {
      const cap = this.rules.inline.text.exec(src);
      if (cap) {
        const escaped = this.lexer.state.inRawBlock;
        return {
          type: "text",
          raw: cap[0],
          text: cap[0],
          escaped
        };
      }
    }
  };
  var _Lexer = class __Lexer {
    tokens;
    options;
    state;
    tokenizer;
    inlineQueue;
    constructor(options2) {
      this.tokens = [];
      this.tokens.links = /* @__PURE__ */ Object.create(null);
      this.options = options2 || _defaults;
      this.options.tokenizer = this.options.tokenizer || new _Tokenizer();
      this.tokenizer = this.options.tokenizer;
      this.tokenizer.options = this.options;
      this.tokenizer.lexer = this;
      this.inlineQueue = [];
      this.state = {
        inLink: false,
        inRawBlock: false,
        top: true
      };
      const rules = {
        other,
        block: block.normal,
        inline: inline.normal
      };
      if (this.options.pedantic) {
        rules.block = block.pedantic;
        rules.inline = inline.pedantic;
      } else if (this.options.gfm) {
        rules.block = block.gfm;
        if (this.options.breaks) {
          rules.inline = inline.breaks;
        } else {
          rules.inline = inline.gfm;
        }
      }
      this.tokenizer.rules = rules;
    }
    /**
     * Expose Rules
     */
    static get rules() {
      return {
        block,
        inline
      };
    }
    /**
     * Static Lex Method
     */
    static lex(src, options2) {
      const lexer2 = new __Lexer(options2);
      return lexer2.lex(src);
    }
    /**
     * Static Lex Inline Method
     */
    static lexInline(src, options2) {
      const lexer2 = new __Lexer(options2);
      return lexer2.inlineTokens(src);
    }
    /**
     * Preprocessing
     */
    lex(src) {
      src = src.replace(other.carriageReturn, "\n");
      this.blockTokens(src, this.tokens);
      for (let i = 0; i < this.inlineQueue.length; i++) {
        const next = this.inlineQueue[i];
        this.inlineTokens(next.src, next.tokens);
      }
      this.inlineQueue = [];
      return this.tokens;
    }
    blockTokens(src, tokens = [], lastParagraphClipped = false) {
      if (this.options.pedantic) {
        src = src.replace(other.tabCharGlobal, "    ").replace(other.spaceLine, "");
      }
      while (src) {
        let token;
        if (this.options.extensions?.block?.some((extTokenizer) => {
          if (token = extTokenizer.call({ lexer: this }, src, tokens)) {
            src = src.substring(token.raw.length);
            tokens.push(token);
            return true;
          }
          return false;
        })) {
          continue;
        }
        if (token = this.tokenizer.space(src)) {
          src = src.substring(token.raw.length);
          const lastToken = tokens.at(-1);
          if (token.raw.length === 1 && lastToken !== void 0) {
            lastToken.raw += "\n";
          } else {
            tokens.push(token);
          }
          continue;
        }
        if (token = this.tokenizer.code(src)) {
          src = src.substring(token.raw.length);
          const lastToken = tokens.at(-1);
          if (lastToken?.type === "paragraph" || lastToken?.type === "text") {
            lastToken.raw += "\n" + token.raw;
            lastToken.text += "\n" + token.text;
            this.inlineQueue.at(-1).src = lastToken.text;
          } else {
            tokens.push(token);
          }
          continue;
        }
        if (token = this.tokenizer.fences(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.heading(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.hr(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.blockquote(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.list(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.html(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.def(src)) {
          src = src.substring(token.raw.length);
          const lastToken = tokens.at(-1);
          if (lastToken?.type === "paragraph" || lastToken?.type === "text") {
            lastToken.raw += "\n" + token.raw;
            lastToken.text += "\n" + token.raw;
            this.inlineQueue.at(-1).src = lastToken.text;
          } else if (!this.tokens.links[token.tag]) {
            this.tokens.links[token.tag] = {
              href: token.href,
              title: token.title
            };
          }
          continue;
        }
        if (token = this.tokenizer.table(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.lheading(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        let cutSrc = src;
        if (this.options.extensions?.startBlock) {
          let startIndex = Infinity;
          const tempSrc = src.slice(1);
          let tempStart;
          this.options.extensions.startBlock.forEach((getStartIndex) => {
            tempStart = getStartIndex.call({ lexer: this }, tempSrc);
            if (typeof tempStart === "number" && tempStart >= 0) {
              startIndex = Math.min(startIndex, tempStart);
            }
          });
          if (startIndex < Infinity && startIndex >= 0) {
            cutSrc = src.substring(0, startIndex + 1);
          }
        }
        if (this.state.top && (token = this.tokenizer.paragraph(cutSrc))) {
          const lastToken = tokens.at(-1);
          if (lastParagraphClipped && lastToken?.type === "paragraph") {
            lastToken.raw += "\n" + token.raw;
            lastToken.text += "\n" + token.text;
            this.inlineQueue.pop();
            this.inlineQueue.at(-1).src = lastToken.text;
          } else {
            tokens.push(token);
          }
          lastParagraphClipped = cutSrc.length !== src.length;
          src = src.substring(token.raw.length);
          continue;
        }
        if (token = this.tokenizer.text(src)) {
          src = src.substring(token.raw.length);
          const lastToken = tokens.at(-1);
          if (lastToken?.type === "text") {
            lastToken.raw += "\n" + token.raw;
            lastToken.text += "\n" + token.text;
            this.inlineQueue.pop();
            this.inlineQueue.at(-1).src = lastToken.text;
          } else {
            tokens.push(token);
          }
          continue;
        }
        if (src) {
          const errMsg = "Infinite loop on byte: " + src.charCodeAt(0);
          if (this.options.silent) {
            console.error(errMsg);
            break;
          } else {
            throw new Error(errMsg);
          }
        }
      }
      this.state.top = true;
      return tokens;
    }
    inline(src, tokens = []) {
      this.inlineQueue.push({ src, tokens });
      return tokens;
    }
    /**
     * Lexing/Compiling
     */
    inlineTokens(src, tokens = []) {
      let maskedSrc = src;
      let match = null;
      if (this.tokens.links) {
        const links = Object.keys(this.tokens.links);
        if (links.length > 0) {
          while ((match = this.tokenizer.rules.inline.reflinkSearch.exec(maskedSrc)) != null) {
            if (links.includes(match[0].slice(match[0].lastIndexOf("[") + 1, -1))) {
              maskedSrc = maskedSrc.slice(0, match.index) + "[" + "a".repeat(match[0].length - 2) + "]" + maskedSrc.slice(this.tokenizer.rules.inline.reflinkSearch.lastIndex);
            }
          }
        }
      }
      while ((match = this.tokenizer.rules.inline.anyPunctuation.exec(maskedSrc)) != null) {
        maskedSrc = maskedSrc.slice(0, match.index) + "++" + maskedSrc.slice(this.tokenizer.rules.inline.anyPunctuation.lastIndex);
      }
      while ((match = this.tokenizer.rules.inline.blockSkip.exec(maskedSrc)) != null) {
        maskedSrc = maskedSrc.slice(0, match.index) + "[" + "a".repeat(match[0].length - 2) + "]" + maskedSrc.slice(this.tokenizer.rules.inline.blockSkip.lastIndex);
      }
      let keepPrevChar = false;
      let prevChar = "";
      while (src) {
        if (!keepPrevChar) {
          prevChar = "";
        }
        keepPrevChar = false;
        let token;
        if (this.options.extensions?.inline?.some((extTokenizer) => {
          if (token = extTokenizer.call({ lexer: this }, src, tokens)) {
            src = src.substring(token.raw.length);
            tokens.push(token);
            return true;
          }
          return false;
        })) {
          continue;
        }
        if (token = this.tokenizer.escape(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.tag(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.link(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.reflink(src, this.tokens.links)) {
          src = src.substring(token.raw.length);
          const lastToken = tokens.at(-1);
          if (token.type === "text" && lastToken?.type === "text") {
            lastToken.raw += token.raw;
            lastToken.text += token.text;
          } else {
            tokens.push(token);
          }
          continue;
        }
        if (token = this.tokenizer.emStrong(src, maskedSrc, prevChar)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.codespan(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.br(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.del(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (token = this.tokenizer.autolink(src)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        if (!this.state.inLink && (token = this.tokenizer.url(src))) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          continue;
        }
        let cutSrc = src;
        if (this.options.extensions?.startInline) {
          let startIndex = Infinity;
          const tempSrc = src.slice(1);
          let tempStart;
          this.options.extensions.startInline.forEach((getStartIndex) => {
            tempStart = getStartIndex.call({ lexer: this }, tempSrc);
            if (typeof tempStart === "number" && tempStart >= 0) {
              startIndex = Math.min(startIndex, tempStart);
            }
          });
          if (startIndex < Infinity && startIndex >= 0) {
            cutSrc = src.substring(0, startIndex + 1);
          }
        }
        if (token = this.tokenizer.inlineText(cutSrc)) {
          src = src.substring(token.raw.length);
          if (token.raw.slice(-1) !== "_") {
            prevChar = token.raw.slice(-1);
          }
          keepPrevChar = true;
          const lastToken = tokens.at(-1);
          if (lastToken?.type === "text") {
            lastToken.raw += token.raw;
            lastToken.text += token.text;
          } else {
            tokens.push(token);
          }
          continue;
        }
        if (src) {
          const errMsg = "Infinite loop on byte: " + src.charCodeAt(0);
          if (this.options.silent) {
            console.error(errMsg);
            break;
          } else {
            throw new Error(errMsg);
          }
        }
      }
      return tokens;
    }
  };
  var _Renderer = class {
    options;
    parser;
    // set by the parser
    constructor(options2) {
      this.options = options2 || _defaults;
    }
    space(token) {
      return "";
    }
    code({ text, lang, escaped }) {
      const langString = (lang || "").match(other.notSpaceStart)?.[0];
      const code = text.replace(other.endingNewline, "") + "\n";
      if (!langString) {
        return "<pre><code>" + (escaped ? code : escape2(code, true)) + "</code></pre>\n";
      }
      return '<pre><code class="language-' + escape2(langString) + '">' + (escaped ? code : escape2(code, true)) + "</code></pre>\n";
    }
    blockquote({ tokens }) {
      const body = this.parser.parse(tokens);
      return `<blockquote>
${body}</blockquote>
`;
    }
    html({ text }) {
      return text;
    }
    heading({ tokens, depth }) {
      return `<h${depth}>${this.parser.parseInline(tokens)}</h${depth}>
`;
    }
    hr(token) {
      return "<hr>\n";
    }
    list(token) {
      const ordered = token.ordered;
      const start = token.start;
      let body = "";
      for (let j = 0; j < token.items.length; j++) {
        const item = token.items[j];
        body += this.listitem(item);
      }
      const type = ordered ? "ol" : "ul";
      const startAttr = ordered && start !== 1 ? ' start="' + start + '"' : "";
      return "<" + type + startAttr + ">\n" + body + "</" + type + ">\n";
    }
    listitem(item) {
      let itemBody = "";
      if (item.task) {
        const checkbox = this.checkbox({ checked: !!item.checked });
        if (item.loose) {
          if (item.tokens[0]?.type === "paragraph") {
            item.tokens[0].text = checkbox + " " + item.tokens[0].text;
            if (item.tokens[0].tokens && item.tokens[0].tokens.length > 0 && item.tokens[0].tokens[0].type === "text") {
              item.tokens[0].tokens[0].text = checkbox + " " + escape2(item.tokens[0].tokens[0].text);
              item.tokens[0].tokens[0].escaped = true;
            }
          } else {
            item.tokens.unshift({
              type: "text",
              raw: checkbox + " ",
              text: checkbox + " ",
              escaped: true
            });
          }
        } else {
          itemBody += checkbox + " ";
        }
      }
      itemBody += this.parser.parse(item.tokens, !!item.loose);
      return `<li>${itemBody}</li>
`;
    }
    checkbox({ checked }) {
      return "<input " + (checked ? 'checked="" ' : "") + 'disabled="" type="checkbox">';
    }
    paragraph({ tokens }) {
      return `<p>${this.parser.parseInline(tokens)}</p>
`;
    }
    table(token) {
      let header = "";
      let cell = "";
      for (let j = 0; j < token.header.length; j++) {
        cell += this.tablecell(token.header[j]);
      }
      header += this.tablerow({ text: cell });
      let body = "";
      for (let j = 0; j < token.rows.length; j++) {
        const row = token.rows[j];
        cell = "";
        for (let k = 0; k < row.length; k++) {
          cell += this.tablecell(row[k]);
        }
        body += this.tablerow({ text: cell });
      }
      if (body) body = `<tbody>${body}</tbody>`;
      return "<table>\n<thead>\n" + header + "</thead>\n" + body + "</table>\n";
    }
    tablerow({ text }) {
      return `<tr>
${text}</tr>
`;
    }
    tablecell(token) {
      const content = this.parser.parseInline(token.tokens);
      const type = token.header ? "th" : "td";
      const tag2 = token.align ? `<${type} align="${token.align}">` : `<${type}>`;
      return tag2 + content + `</${type}>
`;
    }
    /**
     * span level renderer
     */
    strong({ tokens }) {
      return `<strong>${this.parser.parseInline(tokens)}</strong>`;
    }
    em({ tokens }) {
      return `<em>${this.parser.parseInline(tokens)}</em>`;
    }
    codespan({ text }) {
      return `<code>${escape2(text, true)}</code>`;
    }
    br(token) {
      return "<br>";
    }
    del({ tokens }) {
      return `<del>${this.parser.parseInline(tokens)}</del>`;
    }
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const cleanHref = cleanUrl(href);
      if (cleanHref === null) {
        return text;
      }
      href = cleanHref;
      let out = '<a href="' + href + '"';
      if (title) {
        out += ' title="' + escape2(title) + '"';
      }
      out += ">" + text + "</a>";
      return out;
    }
    image({ href, title, text, tokens }) {
      if (tokens) {
        text = this.parser.parseInline(tokens, this.parser.textRenderer);
      }
      const cleanHref = cleanUrl(href);
      if (cleanHref === null) {
        return escape2(text);
      }
      href = cleanHref;
      let out = `<img src="${href}" alt="${text}"`;
      if (title) {
        out += ` title="${escape2(title)}"`;
      }
      out += ">";
      return out;
    }
    text(token) {
      return "tokens" in token && token.tokens ? this.parser.parseInline(token.tokens) : "escaped" in token && token.escaped ? token.text : escape2(token.text);
    }
  };
  var _TextRenderer = class {
    // no need for block level renderers
    strong({ text }) {
      return text;
    }
    em({ text }) {
      return text;
    }
    codespan({ text }) {
      return text;
    }
    del({ text }) {
      return text;
    }
    html({ text }) {
      return text;
    }
    text({ text }) {
      return text;
    }
    link({ text }) {
      return "" + text;
    }
    image({ text }) {
      return "" + text;
    }
    br() {
      return "";
    }
  };
  var _Parser = class __Parser {
    options;
    renderer;
    textRenderer;
    constructor(options2) {
      this.options = options2 || _defaults;
      this.options.renderer = this.options.renderer || new _Renderer();
      this.renderer = this.options.renderer;
      this.renderer.options = this.options;
      this.renderer.parser = this;
      this.textRenderer = new _TextRenderer();
    }
    /**
     * Static Parse Method
     */
    static parse(tokens, options2) {
      const parser2 = new __Parser(options2);
      return parser2.parse(tokens);
    }
    /**
     * Static Parse Inline Method
     */
    static parseInline(tokens, options2) {
      const parser2 = new __Parser(options2);
      return parser2.parseInline(tokens);
    }
    /**
     * Parse Loop
     */
    parse(tokens, top = true) {
      let out = "";
      for (let i = 0; i < tokens.length; i++) {
        const anyToken = tokens[i];
        if (this.options.extensions?.renderers?.[anyToken.type]) {
          const genericToken = anyToken;
          const ret = this.options.extensions.renderers[genericToken.type].call({ parser: this }, genericToken);
          if (ret !== false || !["space", "hr", "heading", "code", "table", "blockquote", "list", "html", "paragraph", "text"].includes(genericToken.type)) {
            out += ret || "";
            continue;
          }
        }
        const token = anyToken;
        switch (token.type) {
          case "space": {
            out += this.renderer.space(token);
            continue;
          }
          case "hr": {
            out += this.renderer.hr(token);
            continue;
          }
          case "heading": {
            out += this.renderer.heading(token);
            continue;
          }
          case "code": {
            out += this.renderer.code(token);
            continue;
          }
          case "table": {
            out += this.renderer.table(token);
            continue;
          }
          case "blockquote": {
            out += this.renderer.blockquote(token);
            continue;
          }
          case "list": {
            out += this.renderer.list(token);
            continue;
          }
          case "html": {
            out += this.renderer.html(token);
            continue;
          }
          case "paragraph": {
            out += this.renderer.paragraph(token);
            continue;
          }
          case "text": {
            let textToken = token;
            let body = this.renderer.text(textToken);
            while (i + 1 < tokens.length && tokens[i + 1].type === "text") {
              textToken = tokens[++i];
              body += "\n" + this.renderer.text(textToken);
            }
            if (top) {
              out += this.renderer.paragraph({
                type: "paragraph",
                raw: body,
                text: body,
                tokens: [{ type: "text", raw: body, text: body, escaped: true }]
              });
            } else {
              out += body;
            }
            continue;
          }
          default: {
            const errMsg = 'Token with "' + token.type + '" type was not found.';
            if (this.options.silent) {
              console.error(errMsg);
              return "";
            } else {
              throw new Error(errMsg);
            }
          }
        }
      }
      return out;
    }
    /**
     * Parse Inline Tokens
     */
    parseInline(tokens, renderer = this.renderer) {
      let out = "";
      for (let i = 0; i < tokens.length; i++) {
        const anyToken = tokens[i];
        if (this.options.extensions?.renderers?.[anyToken.type]) {
          const ret = this.options.extensions.renderers[anyToken.type].call({ parser: this }, anyToken);
          if (ret !== false || !["escape", "html", "link", "image", "strong", "em", "codespan", "br", "del", "text"].includes(anyToken.type)) {
            out += ret || "";
            continue;
          }
        }
        const token = anyToken;
        switch (token.type) {
          case "escape": {
            out += renderer.text(token);
            break;
          }
          case "html": {
            out += renderer.html(token);
            break;
          }
          case "link": {
            out += renderer.link(token);
            break;
          }
          case "image": {
            out += renderer.image(token);
            break;
          }
          case "strong": {
            out += renderer.strong(token);
            break;
          }
          case "em": {
            out += renderer.em(token);
            break;
          }
          case "codespan": {
            out += renderer.codespan(token);
            break;
          }
          case "br": {
            out += renderer.br(token);
            break;
          }
          case "del": {
            out += renderer.del(token);
            break;
          }
          case "text": {
            out += renderer.text(token);
            break;
          }
          default: {
            const errMsg = 'Token with "' + token.type + '" type was not found.';
            if (this.options.silent) {
              console.error(errMsg);
              return "";
            } else {
              throw new Error(errMsg);
            }
          }
        }
      }
      return out;
    }
  };
  var _Hooks = class {
    options;
    block;
    constructor(options2) {
      this.options = options2 || _defaults;
    }
    static passThroughHooks = /* @__PURE__ */ new Set([
      "preprocess",
      "postprocess",
      "processAllTokens"
    ]);
    /**
     * Process markdown before marked
     */
    preprocess(markdown) {
      return markdown;
    }
    /**
     * Process HTML after marked is finished
     */
    postprocess(html2) {
      return html2;
    }
    /**
     * Process all tokens before walk tokens
     */
    processAllTokens(tokens) {
      return tokens;
    }
    /**
     * Provide function to tokenize markdown
     */
    provideLexer() {
      return this.block ? _Lexer.lex : _Lexer.lexInline;
    }
    /**
     * Provide function to parse tokens
     */
    provideParser() {
      return this.block ? _Parser.parse : _Parser.parseInline;
    }
  };
  var Marked = class {
    defaults = _getDefaults();
    options = this.setOptions;
    parse = this.parseMarkdown(true);
    parseInline = this.parseMarkdown(false);
    Parser = _Parser;
    Renderer = _Renderer;
    TextRenderer = _TextRenderer;
    Lexer = _Lexer;
    Tokenizer = _Tokenizer;
    Hooks = _Hooks;
    constructor(...args) {
      this.use(...args);
    }
    /**
     * Run callback for every token
     */
    walkTokens(tokens, callback) {
      let values = [];
      for (const token of tokens) {
        values = values.concat(callback.call(this, token));
        switch (token.type) {
          case "table": {
            const tableToken = token;
            for (const cell of tableToken.header) {
              values = values.concat(this.walkTokens(cell.tokens, callback));
            }
            for (const row of tableToken.rows) {
              for (const cell of row) {
                values = values.concat(this.walkTokens(cell.tokens, callback));
              }
            }
            break;
          }
          case "list": {
            const listToken = token;
            values = values.concat(this.walkTokens(listToken.items, callback));
            break;
          }
          default: {
            const genericToken = token;
            if (this.defaults.extensions?.childTokens?.[genericToken.type]) {
              this.defaults.extensions.childTokens[genericToken.type].forEach((childTokens) => {
                const tokens2 = genericToken[childTokens].flat(Infinity);
                values = values.concat(this.walkTokens(tokens2, callback));
              });
            } else if (genericToken.tokens) {
              values = values.concat(this.walkTokens(genericToken.tokens, callback));
            }
          }
        }
      }
      return values;
    }
    use(...args) {
      const extensions = this.defaults.extensions || { renderers: {}, childTokens: {} };
      args.forEach((pack) => {
        const opts = { ...pack };
        opts.async = this.defaults.async || opts.async || false;
        if (pack.extensions) {
          pack.extensions.forEach((ext) => {
            if (!ext.name) {
              throw new Error("extension name required");
            }
            if ("renderer" in ext) {
              const prevRenderer = extensions.renderers[ext.name];
              if (prevRenderer) {
                extensions.renderers[ext.name] = function(...args2) {
                  let ret = ext.renderer.apply(this, args2);
                  if (ret === false) {
                    ret = prevRenderer.apply(this, args2);
                  }
                  return ret;
                };
              } else {
                extensions.renderers[ext.name] = ext.renderer;
              }
            }
            if ("tokenizer" in ext) {
              if (!ext.level || ext.level !== "block" && ext.level !== "inline") {
                throw new Error("extension level must be 'block' or 'inline'");
              }
              const extLevel = extensions[ext.level];
              if (extLevel) {
                extLevel.unshift(ext.tokenizer);
              } else {
                extensions[ext.level] = [ext.tokenizer];
              }
              if (ext.start) {
                if (ext.level === "block") {
                  if (extensions.startBlock) {
                    extensions.startBlock.push(ext.start);
                  } else {
                    extensions.startBlock = [ext.start];
                  }
                } else if (ext.level === "inline") {
                  if (extensions.startInline) {
                    extensions.startInline.push(ext.start);
                  } else {
                    extensions.startInline = [ext.start];
                  }
                }
              }
            }
            if ("childTokens" in ext && ext.childTokens) {
              extensions.childTokens[ext.name] = ext.childTokens;
            }
          });
          opts.extensions = extensions;
        }
        if (pack.renderer) {
          const renderer = this.defaults.renderer || new _Renderer(this.defaults);
          for (const prop in pack.renderer) {
            if (!(prop in renderer)) {
              throw new Error(`renderer '${prop}' does not exist`);
            }
            if (["options", "parser"].includes(prop)) {
              continue;
            }
            const rendererProp = prop;
            const rendererFunc = pack.renderer[rendererProp];
            const prevRenderer = renderer[rendererProp];
            renderer[rendererProp] = (...args2) => {
              let ret = rendererFunc.apply(renderer, args2);
              if (ret === false) {
                ret = prevRenderer.apply(renderer, args2);
              }
              return ret || "";
            };
          }
          opts.renderer = renderer;
        }
        if (pack.tokenizer) {
          const tokenizer = this.defaults.tokenizer || new _Tokenizer(this.defaults);
          for (const prop in pack.tokenizer) {
            if (!(prop in tokenizer)) {
              throw new Error(`tokenizer '${prop}' does not exist`);
            }
            if (["options", "rules", "lexer"].includes(prop)) {
              continue;
            }
            const tokenizerProp = prop;
            const tokenizerFunc = pack.tokenizer[tokenizerProp];
            const prevTokenizer = tokenizer[tokenizerProp];
            tokenizer[tokenizerProp] = (...args2) => {
              let ret = tokenizerFunc.apply(tokenizer, args2);
              if (ret === false) {
                ret = prevTokenizer.apply(tokenizer, args2);
              }
              return ret;
            };
          }
          opts.tokenizer = tokenizer;
        }
        if (pack.hooks) {
          const hooks = this.defaults.hooks || new _Hooks();
          for (const prop in pack.hooks) {
            if (!(prop in hooks)) {
              throw new Error(`hook '${prop}' does not exist`);
            }
            if (["options", "block"].includes(prop)) {
              continue;
            }
            const hooksProp = prop;
            const hooksFunc = pack.hooks[hooksProp];
            const prevHook = hooks[hooksProp];
            if (_Hooks.passThroughHooks.has(prop)) {
              hooks[hooksProp] = (arg) => {
                if (this.defaults.async) {
                  return Promise.resolve(hooksFunc.call(hooks, arg)).then((ret2) => {
                    return prevHook.call(hooks, ret2);
                  });
                }
                const ret = hooksFunc.call(hooks, arg);
                return prevHook.call(hooks, ret);
              };
            } else {
              hooks[hooksProp] = (...args2) => {
                let ret = hooksFunc.apply(hooks, args2);
                if (ret === false) {
                  ret = prevHook.apply(hooks, args2);
                }
                return ret;
              };
            }
          }
          opts.hooks = hooks;
        }
        if (pack.walkTokens) {
          const walkTokens2 = this.defaults.walkTokens;
          const packWalktokens = pack.walkTokens;
          opts.walkTokens = function(token) {
            let values = [];
            values.push(packWalktokens.call(this, token));
            if (walkTokens2) {
              values = values.concat(walkTokens2.call(this, token));
            }
            return values;
          };
        }
        this.defaults = { ...this.defaults, ...opts };
      });
      return this;
    }
    setOptions(opt) {
      this.defaults = { ...this.defaults, ...opt };
      return this;
    }
    lexer(src, options2) {
      return _Lexer.lex(src, options2 ?? this.defaults);
    }
    parser(tokens, options2) {
      return _Parser.parse(tokens, options2 ?? this.defaults);
    }
    parseMarkdown(blockType) {
      const parse2 = (src, options2) => {
        const origOpt = { ...options2 };
        const opt = { ...this.defaults, ...origOpt };
        const throwError = this.onError(!!opt.silent, !!opt.async);
        if (this.defaults.async === true && origOpt.async === false) {
          return throwError(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
        }
        if (typeof src === "undefined" || src === null) {
          return throwError(new Error("marked(): input parameter is undefined or null"));
        }
        if (typeof src !== "string") {
          return throwError(new Error("marked(): input parameter is of type " + Object.prototype.toString.call(src) + ", string expected"));
        }
        if (opt.hooks) {
          opt.hooks.options = opt;
          opt.hooks.block = blockType;
        }
        const lexer2 = opt.hooks ? opt.hooks.provideLexer() : blockType ? _Lexer.lex : _Lexer.lexInline;
        const parser2 = opt.hooks ? opt.hooks.provideParser() : blockType ? _Parser.parse : _Parser.parseInline;
        if (opt.async) {
          return Promise.resolve(opt.hooks ? opt.hooks.preprocess(src) : src).then((src2) => lexer2(src2, opt)).then((tokens) => opt.hooks ? opt.hooks.processAllTokens(tokens) : tokens).then((tokens) => opt.walkTokens ? Promise.all(this.walkTokens(tokens, opt.walkTokens)).then(() => tokens) : tokens).then((tokens) => parser2(tokens, opt)).then((html2) => opt.hooks ? opt.hooks.postprocess(html2) : html2).catch(throwError);
        }
        try {
          if (opt.hooks) {
            src = opt.hooks.preprocess(src);
          }
          let tokens = lexer2(src, opt);
          if (opt.hooks) {
            tokens = opt.hooks.processAllTokens(tokens);
          }
          if (opt.walkTokens) {
            this.walkTokens(tokens, opt.walkTokens);
          }
          let html2 = parser2(tokens, opt);
          if (opt.hooks) {
            html2 = opt.hooks.postprocess(html2);
          }
          return html2;
        } catch (e) {
          return throwError(e);
        }
      };
      return parse2;
    }
    onError(silent, async) {
      return (e) => {
        e.message += "\nPlease report this to https://github.com/markedjs/marked.";
        if (silent) {
          const msg = "<p>An error occurred:</p><pre>" + escape2(e.message + "", true) + "</pre>";
          if (async) {
            return Promise.resolve(msg);
          }
          return msg;
        }
        if (async) {
          return Promise.reject(e);
        }
        throw e;
      };
    }
  };
  var markedInstance = new Marked();
  function marked(src, opt) {
    return markedInstance.parse(src, opt);
  }
  marked.options = marked.setOptions = function(options2) {
    markedInstance.setOptions(options2);
    marked.defaults = markedInstance.defaults;
    changeDefaults(marked.defaults);
    return marked;
  };
  marked.getDefaults = _getDefaults;
  marked.defaults = _defaults;
  marked.use = function(...args) {
    markedInstance.use(...args);
    marked.defaults = markedInstance.defaults;
    changeDefaults(marked.defaults);
    return marked;
  };
  marked.walkTokens = function(tokens, callback) {
    return markedInstance.walkTokens(tokens, callback);
  };
  marked.parseInline = markedInstance.parseInline;
  marked.Parser = _Parser;
  marked.parser = _Parser.parse;
  marked.Renderer = _Renderer;
  marked.TextRenderer = _TextRenderer;
  marked.Lexer = _Lexer;
  marked.lexer = _Lexer.lex;
  marked.Tokenizer = _Tokenizer;
  marked.Hooks = _Hooks;
  marked.parse = marked;
  var options = marked.options;
  var setOptions = marked.setOptions;
  var use = marked.use;
  var walkTokens = marked.walkTokens;
  var parseInline = marked.parseInline;
  var parser = _Parser.parse;
  var lexer = _Lexer.lex;

  // src/util/description.js
  var DEFAULT_ALLOWED_TAGS = Object.freeze([
    "p",
    "a",
    "strong",
    "em",
    "ul",
    "ol",
    "li",
    "br",
    "img",
    "blockquote",
    "code",
    "pre",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6"
  ]);
  var DEFAULT_ALLOWED_ATTRS = deepFreezeRecord({
    a: ["href", "target", "rel"],
    img: ["src", "alt"]
  });
  var FORCED_BLANK_REL_TOKENS = Object.freeze(["noopener", "noreferrer"]);
  var DEFAULT_ALLOWED_URL_SCHEMES = deepFreezeRecord({
    a: ["http", "https", "mailto", "tel"],
    img: ["http", "https"]
  });
  var DEFAULT_RAW_TEXT_ELEMENTS = Object.freeze([
    "script",
    "style",
    "noscript",
    "template",
    "textarea"
  ]);
  var RAW_TEXT_ELEMENTS_SET = new Set(DEFAULT_RAW_TEXT_ELEMENTS);
  var HTML_TAG_RE = /<\/?[a-z][a-z0-9]*[\s>]/i;
  var MARKDOWN_RE = /(?:^|\n)#{1,6}\s|(?:^|\n)[-*]\s|\*\*|__|\[[^[\]\n]{1,500}\]\([^[)\n]{1,2000}\)/;
  var URL_SCHEME_RE = /^([a-z][a-z0-9+.-]*):/i;
  function detectFormat(text) {
    if (!text) return "plain";
    if (HTML_TAG_RE.test(text)) return "html";
    if (MARKDOWN_RE.test(text)) return "markdown";
    return "plain";
  }
  function deepFreezeRecord(obj) {
    for (const key of Object.keys(obj)) {
      if (Array.isArray(obj[key])) Object.freeze(obj[key]);
    }
    return Object.freeze(obj);
  }
  function normalizePerTagLists(raw) {
    return Object.fromEntries(
      Object.entries(raw).map(([tag2, list2]) => [
        tag2,
        Array.isArray(list2) ? list2 : Array.from(list2)
      ])
    );
  }
  function dropNullishValues(obj) {
    return Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));
  }
  function sanitizeHtml(html2, config) {
    const sanitization = config?.sanitization;
    const allowedTags = new Set(
      sanitization?.allowedTags || DEFAULT_ALLOWED_TAGS
    );
    allowedTags.delete("noscript");
    const allowedAttrs = normalizePerTagLists({
      ...DEFAULT_ALLOWED_ATTRS,
      ...dropNullishValues(sanitization?.allowedAttrs ?? {})
    });
    const allowedUrlSchemes = normalizePerTagLists({
      ...DEFAULT_ALLOWED_URL_SCHEMES,
      ...dropNullishValues(sanitization?.allowedUrlSchemes ?? {})
    });
    const div = document.implementation.createHTMLDocument("").createElement("div");
    div.innerHTML = html2;
    sanitizeNode(div, allowedTags, allowedAttrs, allowedUrlSchemes);
    return div.innerHTML;
  }
  function isUrlSchemeAllowed(url, allowedSchemes) {
    if (url == null) return true;
    const normalized = url.replace(/^[\x00-\x20]+|[\t\n\r]/g, "");
    const match = URL_SCHEME_RE.exec(normalized);
    if (!match) return true;
    const scheme = match[1].toLowerCase();
    return allowedSchemes.includes(scheme);
  }
  function isSafeLinkUrl(url, config) {
    if (typeof url !== "string" || url === "") return false;
    const schemes = config?.sanitization?.allowedUrlSchemes?.a ?? DEFAULT_ALLOWED_URL_SCHEMES.a;
    return isUrlSchemeAllowed(url, Array.from(schemes));
  }
  function isSafeImageUrl(url, config) {
    if (typeof url !== "string" || url === "") return false;
    const schemes = config?.sanitization?.allowedUrlSchemes?.img ?? DEFAULT_ALLOWED_URL_SCHEMES.img;
    return isUrlSchemeAllowed(url, [...schemes, "data", "blob"]);
  }
  function mergeRelTokens(existing) {
    const seen = /* @__PURE__ */ new Set();
    const tokens = [];
    for (const token of (existing || "").split(/\s+/)) {
      if (!token) continue;
      const lower = token.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      tokens.push(token);
    }
    for (const forced of FORCED_BLANK_REL_TOKENS) {
      if (seen.has(forced)) continue;
      seen.add(forced);
      tokens.push(forced);
    }
    return tokens.join(" ");
  }
  function readFrom(proto, node, name) {
    return Reflect.get(proto, name, node);
  }
  function sanitizeAttributes(element, allowedAttrs, allowedUrlSchemes) {
    const { getAttribute, removeAttribute, setAttribute } = Element.prototype;
    const tag2 = readFrom(Node.prototype, element, "nodeName").toLowerCase();
    const allowedNames = allowedAttrs[tag2] || [];
    const schemes = allowedUrlSchemes[tag2];
    const attrs = Array.from(readFrom(Element.prototype, element, "attributes"));
    for (const attr of attrs) {
      if (!allowedNames.includes(attr.name)) {
        removeAttribute.call(element, attr.name);
        continue;
      }
      if (schemes && (tag2 === "a" && attr.name === "href" || tag2 === "img" && attr.name === "src") && !isUrlSchemeAllowed(attr.value, schemes)) {
        removeAttribute.call(element, attr.name);
      }
    }
    const target = getAttribute.call(element, "target");
    if (tag2 === "a" && target !== null && target.toLowerCase() !== "_self") {
      setAttribute.call(element, "target", "_blank");
    }
    if (tag2 === "a" && (getAttribute.call(element, "target") || "").toLowerCase() === "_blank") {
      setAttribute.call(
        element,
        "rel",
        mergeRelTokens(getAttribute.call(element, "rel"))
      );
    }
  }
  function sanitizeNode(node, allowedTags, allowedAttrs, allowedUrlSchemes) {
    const proto = Node.prototype;
    const { insertBefore, removeChild } = proto;
    let child = readFrom(proto, node, "firstChild");
    while (child) {
      const next = readFrom(proto, child, "nextSibling");
      if (readFrom(proto, child, "nodeType") === Node.ELEMENT_NODE) {
        const tag2 = readFrom(proto, child, "nodeName").toLowerCase();
        if (!allowedTags.has(tag2)) {
          if (RAW_TEXT_ELEMENTS_SET.has(tag2)) {
            removeChild.call(node, child);
            child = next;
            continue;
          }
          const firstHoisted = readFrom(proto, child, "firstChild");
          let hoisted = firstHoisted;
          while (hoisted) {
            insertBefore.call(node, hoisted, child);
            hoisted = readFrom(proto, child, "firstChild");
          }
          removeChild.call(node, child);
          child = firstHoisted ?? next;
          continue;
        }
        sanitizeAttributes(child, allowedAttrs, allowedUrlSchemes);
        sanitizeNode(child, allowedTags, allowedAttrs, allowedUrlSchemes);
      }
      child = next;
    }
  }
  var SCRIPT_STYLE_OPEN_RE = /<(script|style)\b[^<>]*>/gi;
  function stripScriptStyle(html2) {
    const lower = html2.toLowerCase();
    let out = "";
    let cursor = 0;
    SCRIPT_STYLE_OPEN_RE.lastIndex = 0;
    let match = SCRIPT_STYLE_OPEN_RE.exec(html2);
    while (match !== null) {
      const name = match[1].toLowerCase();
      const openEnd = SCRIPT_STYLE_OPEN_RE.lastIndex;
      const closerIdx = lower.indexOf(`</${name}`, openEnd);
      if (closerIdx === -1) {
        out += html2.slice(cursor, match.index);
        cursor = html2.length;
        break;
      }
      const closeTagEnd = html2.indexOf(">", closerIdx);
      const afterClose = closeTagEnd === -1 ? html2.length : closeTagEnd + 1;
      out += html2.slice(cursor, match.index);
      cursor = afterClose;
      SCRIPT_STYLE_OPEN_RE.lastIndex = cursor;
      match = SCRIPT_STYLE_OPEN_RE.exec(html2);
    }
    return out + html2.slice(cursor);
  }
  var BLOCK_TAG_RE = /<\/?(?:br|p|div|li|ul|ol|tr|td|h[1-6]|blockquote|hr)\b[^<>]*>/gi;
  var TAG_RE2 = /<[^<>]*>/g;
  var MAX_MARKDOWN_LENGTH = 1e4;
  var MAX_BRACKETS = 300;
  var MAX_OPEN_BRACKETS = 100;
  var WHOLE_LINK_RE = /\[[^[\]\n]*\]\((?:[^()\s]|\([^()\s]*\))+(?: "[^"\n]*")?\)/g;
  var MAX_MARK_CHARS = 1e3;
  var WHOLE_MARK_RE = /(?:^|[\s(])(\*\*|__|[*_`])[^\s*_~`!<[\]\\](?:[^\n*_~`!<[\]\\]{0,200}[^\s*_~`!<[\]\\])?\1(?=[\s.,:;)]|$)/gm;
  var MAX_QUOTE_LINES = 100;
  var MAX_TABLE_CELLS = 5e3;
  var MAX_OPEN_PARENS = 100;
  var MAX_ADDRESSES = 300;
  var LONG_WORD_RE = /[!-~]{1001}/;
  var MAX_LINE_NESTING = 3;
  var LINE_MARKER = "[ \\t]*(?:>|(?:[-+*]|\\d{1,9}[.)])(?=[ \\t]))";
  var QUOTE_LINE_RE = new RegExp(
    `^(?:${LINE_MARKER}){0,${MAX_LINE_NESTING}}?[ \\t]*>`,
    "gm"
  );
  var NESTED_LINE_RE = new RegExp(
    `^(?![ \\t]*([-*])(?:[ \\t]*\\1){2,}[ \\t]*$)(?:${LINE_MARKER}){${MAX_LINE_NESTING + 1}}`,
    "m"
  );
  function tableCells(text) {
    const lines = text.split("\n");
    const widest = lines.reduce(
      (most, line) => Math.max(most, line.split("|").length),
      0
    );
    return widest > 1 ? widest * lines.length : 0;
  }
  function isCostlyMarkdown(text) {
    const count = (re, from = text) => from.match(re)?.length ?? 0;
    const unlinked = text.replace(WHOLE_LINK_RE, "");
    return text.length > MAX_MARKDOWN_LENGTH || count(/\[/g) > MAX_BRACKETS || count(/\[/g, unlinked) > MAX_OPEN_BRACKETS || text.replace(WHOLE_MARK_RE, "").replace(/[^*_~`!]+/g, "").length > MAX_MARK_CHARS || count(QUOTE_LINE_RE) > MAX_QUOTE_LINES || tableCells(text) > MAX_TABLE_CELLS || count(/\(/g, unlinked.replace(/\([^()]*\)/g, "")) > MAX_OPEN_PARENS || count(/www\.|:\/\/|@/gi) > MAX_ADDRESSES || LONG_WORD_RE.test(text) || NESTED_LINE_RE.test(text);
  }
  function plainSpaces(text) {
    return text.replace(/\r\n?/g, "\n").replace(/\n\s{50,}/g, "\n\n").replace(/[^\S\n]{9,}/g, (run) => " ".repeat(Math.min(run.length, 100)));
  }
  var MAX_HTML_LENGTH = 5e4;
  var MAX_HTML_TAGS = 4e3;
  var MAX_HTML_ELEMENTS = 2e4;
  var FORMATTING_TAG_RE = /<(?:a|b|big|code|em|font|i|nobr|s|small|strike|strong|tt|u)(?=[\s/>])/gi;
  function tagEnd(html2, at) {
    let quote = "";
    let named = false;
    let value = false;
    let bare = false;
    for (let i = at; i < html2.length; i++) {
      const ch = html2[i];
      if (quote) {
        if (ch === quote) quote = "";
      } else if (ch === ">") {
        return i + 1;
      } else if (/[\t\n\f\r ]/.test(ch)) {
        bare = false;
      } else if (value) {
        value = false;
        named = false;
        if (ch === '"' || ch === "'") quote = ch;
        else bare = true;
      } else if (!bare) {
        value = ch === "=" && named;
        named = ch !== "/";
      }
    }
    return html2.length;
  }
  function isCostlyHtml(html2) {
    const tags = html2.match(/<[a-z/!?]/gi)?.length ?? 0;
    if (html2.length > MAX_HTML_LENGTH || tags > MAX_HTML_TAGS) return true;
    const kinds = /* @__PURE__ */ new Set();
    for (const { 0: open, index } of html2.matchAll(FORMATTING_TAG_RE)) {
      const at = index + open.length;
      const end = open.toLowerCase() === "<a" ? at : tagEnd(html2, at);
      kinds.add(open.toLowerCase() + html2.slice(at, end));
      if (tags * (3 * kinds.size + 1) > MAX_HTML_ELEMENTS) return true;
    }
    return false;
  }
  function textOfHtml(html2) {
    const lines = stripScriptStyle(html2).replace(/\s+/g, " ").replace(BLOCK_TAG_RE, "\n").replace(TAG_RE2, "");
    return decodeHtmlEntities(lines).split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
  }
  function escapedText(text) {
    return escapeHtml(text).replace(/\n/g, "<br>");
  }
  var RENDER_BUDGET_MS = 1e3;
  var renderedMs = 0;
  var resetQueued = false;
  function spendRenderTime(ms) {
    renderedMs += ms;
    if (resetQueued) return;
    resetQueued = true;
    setTimeout(() => {
      renderedMs = 0;
      resetQueued = false;
    });
  }
  function renderDescription(text, config) {
    if (!text) return "";
    const format = detectFormat(text);
    if (format === "plain") return escapedText(text);
    const start = performance.now();
    try {
      if (renderedMs < RENDER_BUDGET_MS) {
        const source = format === "html" ? text : plainSpaces(text);
        if (format === "html" || !isCostlyMarkdown(source)) {
          const html2 = format === "html" ? text : marked.parse(source);
          if (!isCostlyHtml(html2)) return sanitizeHtml(html2, config);
        }
      }
    } catch (err) {
      console.warn("already-cal: description shown as plain text:", err);
    } finally {
      spendRenderTime(performance.now() - start);
    }
    return escapedText(format === "html" ? textOfHtml(text) : text);
  }

  // src/util/directives.js
  var DIRECTIVE_PATTERN = /#already:([^\s<>]+)/gi;
  var LINKED_VALUE = /(#already:[a-z0-9-]+:)<a\b([^<>]*)>[^<]*<\/a>/gi;
  var SPACED_VALUE = /(#already:[a-z0-9-]+:)(?:[ \t]|&nbsp;|\u00a0)+(?=<a\b|https?:\/\/)/gi;
  var LINKED_HREF = /(?:^|\s)href\s*=\s*(["'])([^"']*)\1/i;
  var FLAG_FIELDS = /* @__PURE__ */ new Map([
    ["featured", "featured"],
    ["hidden", "hidden"],
    ["image-shuffle", "imageShuffle"],
    ["rsvp", "rsvp"],
    ["composite", "composite"],
    ["standalone", "standalone"],
    ["part-of", "partOf"]
  ]);
  var RESERVED_KEYS = /* @__PURE__ */ new Set(["composite", "part-of"]);
  function noFlags() {
    const flags = {};
    for (const field2 of FLAG_FIELDS.values()) flags[field2] = false;
    return flags;
  }
  var DIRECTIVE_PLATFORMS = {
    instagram: {
      label: (v) => `Follow @${v} on Instagram`,
      canonicalPrefix: "instagram",
      url: (v) => `https://instagram.com/${v}`
    },
    facebook: {
      label: (v) => `${v} on Facebook`,
      canonicalPrefix: "facebook",
      url: (v) => `https://facebook.com/${v}`
    },
    x: {
      label: (v) => `Follow @${v} on X`,
      canonicalPrefix: "x",
      url: (v) => `https://x.com/${v}`
    },
    twitter: {
      label: (v) => `Follow @${v} on X`,
      canonicalPrefix: "x",
      url: (v) => `https://x.com/${v}`
    },
    reddit: {
      label: (v) => `r/${v} on Reddit`,
      canonicalPrefix: "reddit",
      url: (v) => `https://reddit.com/r/${v}`
    },
    youtube: {
      label: () => "Watch on YouTube",
      canonicalPrefix: "youtube",
      url: (v) => `https://youtube.com/${v}`
    },
    tiktok: {
      label: (v) => `@${v} on TikTok`,
      canonicalPrefix: "tiktok",
      url: (v) => `https://tiktok.com/@${v}`
    },
    linkedin: {
      label: () => "View on LinkedIn",
      canonicalPrefix: "linkedin",
      url: (v) => `https://linkedin.com/in/${v}`
    },
    discord: {
      label: () => "Join Discord",
      canonicalPrefix: "discord",
      url: (v) => `https://discord.gg/${v}`
    },
    zoom: {
      label: () => "Join Zoom",
      canonicalPrefix: "zoom",
      url: (v) => `https://zoom.us/j/${v}`
    },
    googlemeet: {
      label: () => "Join Google Meet",
      canonicalPrefix: "googlemeet",
      url: (v) => `https://meet.google.com/${v}`
    },
    meet: {
      label: () => "Join Google Meet",
      canonicalPrefix: "googlemeet",
      url: (v) => `https://meet.google.com/${v}`
    },
    eventbrite: {
      label: () => "RSVP on Eventbrite",
      canonicalPrefix: "eventbrite",
      url: (v) => `https://eventbrite.com/e/${v}`
    },
    luma: {
      label: () => "RSVP on Luma",
      canonicalPrefix: "luma",
      url: (v) => `https://lu.ma/${v}`
    },
    mobilize: {
      label: () => "RSVP on Mobilize",
      canonicalPrefix: "mobilize",
      url: (v) => `https://mobilize.us/${v}`
    },
    actionnetwork: {
      label: () => "Take Action",
      canonicalPrefix: "actionnetwork",
      url: (v) => `https://actionnetwork.org/${v}`
    },
    gofundme: {
      label: () => "Donate on GoFundMe",
      canonicalPrefix: "gofundme",
      url: (v) => `https://gofundme.com/f/${v}`
    },
    partiful: {
      label: () => "RSVP on Partiful",
      canonicalPrefix: "partiful",
      url: (v) => `https://partiful.com/e/${v}`
    },
    googleforms: {
      label: () => "Fill Out Form",
      canonicalPrefix: "googleforms",
      url: (v) => `https://docs.google.com/forms/d/e/${v}/viewform`
    },
    forms: {
      label: () => "Fill Out Form",
      canonicalPrefix: "googleforms",
      url: (v) => `https://docs.google.com/forms/d/e/${v}/viewform`
    },
    googlemaps: {
      label: () => "View on Map",
      canonicalPrefix: "googlemaps",
      url: (v) => `https://maps.google.com/?q=${v}`
    },
    maps: {
      label: () => "View on Map",
      canonicalPrefix: "googlemaps",
      url: (v) => `https://maps.google.com/?q=${v}`
    }
  };
  function parseDirective(body) {
    const colonIdx = body.indexOf(":");
    if (colonIdx === -1) return null;
    const type = body.slice(0, colonIdx).toLowerCase();
    const value = body.slice(colonIdx + 1);
    if (!value) return null;
    const platform = Object.hasOwn(DIRECTIVE_PLATFORMS, type) ? DIRECTIVE_PLATFORMS[type] : null;
    if (platform) {
      return {
        canonicalId: `${platform.canonicalPrefix}:${value}`,
        type: "link",
        source: "directive",
        url: platform.url(value),
        label: platform.label(value),
        metadata: {}
      };
    }
    if (type === "image") {
      const driveMatch = value.match(/^drive:(.+)$/);
      if (driveMatch) {
        const driveId = driveMatch[1];
        return {
          canonicalId: `image:drive:${driveId}`,
          type: "image",
          source: "directive",
          url: `https://lh3.googleusercontent.com/d/${driveId}`,
          label: "",
          metadata: {}
        };
      }
      const isUrl = value.startsWith("http://") || value.startsWith("https://");
      const url = isUrl ? normalizeImageUrl(value) : null;
      return {
        canonicalId: isUrl ? imageCanonicalId(value) : `image:${value}`,
        type: "image",
        source: "directive",
        url: url || value,
        label: "",
        metadata: {}
      };
    }
    if (type === "tag") {
      return {
        canonicalId: `tag:${value}`,
        type: "tag",
        source: "directive",
        url: null,
        label: value,
        metadata: { key: "tag", value }
      };
    }
    return {
      canonicalId: `tag:${type}:${value}`,
      type: "tag",
      source: "directive",
      url: value.startsWith("http") ? value : null,
      label: `${type}: ${value}`,
      metadata: { key: type, value }
    };
  }
  function extractDirectives(description) {
    if (!description) return { tokens: [], description, ...noFlags() };
    description = decodeAmp(description).replace(SPACED_VALUE, "$1").replace(LINKED_VALUE, (m, key, attrs) => {
      const href = LINKED_HREF.exec(attrs);
      return href ? key + href[2] : m;
    });
    const tokens = [];
    const seen = /* @__PURE__ */ new Set();
    const flags = noFlags();
    const matches = [...description.matchAll(DIRECTIVE_PATTERN)];
    for (const match of matches) {
      const body = match[1];
      const bodyLower = body.toLowerCase();
      const field2 = FLAG_FIELDS.get(bodyLower);
      if (field2) {
        flags[field2] = true;
        continue;
      }
      const colonIdx = bodyLower.indexOf(":");
      if (colonIdx > 0 && RESERVED_KEYS.has(bodyLower.slice(0, colonIdx))) {
        continue;
      }
      const token = parseDirective(body);
      if (!token) continue;
      if (!seen.has(token.canonicalId)) {
        seen.add(token.canonicalId);
        tokens.push(token);
      }
    }
    const cleaned = cleanupHtml(
      stripMatches(
        description,
        matches.map((m) => ({ index: m.index, text: m[0] }))
      )
    );
    return { tokens, description: cleaned, ...flags };
  }

  // src/util/hash.js
  function stableIndex(key, length) {
    if (!(length > 1)) return 0;
    const str = String(key ?? "");
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) % length;
  }

  // src/data.js
  async function loadData(config) {
    let data;
    if (config.data) {
      if (config.data.items && !config.data.events) {
        data = transformGoogleEvents(config.data, config);
      } else {
        data = config.data;
      }
    } else if (config.fetchUrl) {
      const res = await fetch(config.fetchUrl);
      if (!res.ok) throw new Error(`Failed to fetch events: ${res.status}`);
      data = await res.json();
    } else if (config.google) {
      data = await fetchGoogleCalendar(config.google, config);
    } else {
      throw new Error(
        "already-cal: No data source configured. Provide data, fetchUrl, or google config."
      );
    }
    if (data.events) {
      data = {
        ...data,
        events: objectsOf(data.events).map((event) => enrichEvent(event, config))
      };
    }
    if (config.eventTransform && data.events) {
      data = { ...data, events: data.events.map(config.eventTransform) };
    }
    if (config.eventFilter && data.events) {
      data = { ...data, events: data.events.filter(config.eventFilter) };
    }
    return data;
  }
  function objectsOf(list2) {
    return Array.isArray(list2) ? list2.filter((item) => item && typeof item === "object") : [];
  }
  function textOr(value, fallback) {
    return typeof value === "string" ? value : fallback;
  }
  var TEXT_FIELDS = ["id", "title", "location", "start", "end"];
  function isPlainObject(value) {
    return value !== null && typeof value === "object" && typeof value.getTime !== "function";
  }
  function isHttpString(value) {
    return typeof value === "string" && value.startsWith("http");
  }
  var TRAILING_PUNCTUATION = ".,;:!?'*";
  var IMG_SRC_PREFIX_RE = /\bsrc\s*=\s*["']?$/i;
  var HOSTED_URL_RE = /^https?:\/\/[^/\s?#:]/i;
  function countChar(text, ch) {
    let n = 0;
    for (let i = text.indexOf(ch); i !== -1; i = text.indexOf(ch, i + 1)) n++;
    return n;
  }
  function trimProse(url) {
    let unbalanced = countChar(url, ")") - countChar(url, "(");
    let end = url.length;
    while (end > 0) {
      const ch = url[end - 1];
      if (TRAILING_PUNCTUATION.includes(ch)) end--;
      else if (ch === ")" && unbalanced > 0) {
        end--;
        unbalanced--;
      } else break;
    }
    return url.slice(0, end);
  }
  function firstPlainUrl(text) {
    for (const match of text.matchAll(URL_PATTERN)) {
      const before = text.slice(Math.max(0, match.index - 16), match.index);
      if (IMG_SRC_PREFIX_RE.test(before)) continue;
      const url = trimProse(match[0]);
      return HOSTED_URL_RE.test(url) ? url : null;
    }
    return null;
  }
  function enrichEvent(source, config) {
    const event = { ...source };
    for (const field2 of TEXT_FIELDS) {
      if (isPlainObject(event[field2])) delete event[field2];
    }
    let description = textOr(event.description, "");
    const isSafeImage = (url) => isSafeImageUrl(url, config);
    let image = isSafeImage(event.image) ? event.image : null;
    let images = Array.isArray(event.images) ? event.images.filter(isSafeImage) : [];
    let links = objectsOf(event.links);
    const flags = {};
    for (const field2 of FLAG_FIELDS.values())
      flags[field2] = event[field2] || false;
    const tokenSet = new TokenSet();
    description = stripComments(description);
    if (description) {
      const result = extractDirectives(description);
      description = result.description;
      tokenSet.addAll(result.tokens);
      for (const field2 of FLAG_FIELDS.values()) {
        if (result[field2]) flags[field2] = true;
      }
    }
    if (images.length === 0 && description) {
      const result = extractImageTokens(description, config);
      description = result.description;
      tokenSet.addAll(result.tokens);
    }
    const attachmentImages = getImagesFromAttachments(
      event._imageAttachments || event.attachments
    );
    if (attachmentImages.length > 0) {
      const imgTokens = tokenSet.ofType("image");
      const existing = new Set(imgTokens.map((t) => t.url));
      for (const ai of attachmentImages) {
        if (!existing.has(ai)) {
          tokenSet.add({
            canonicalId: `image:attachment:${ai}`,
            type: "image",
            source: "url",
            url: ai,
            label: "",
            metadata: {}
          });
        }
      }
    }
    if (links.length === 0 && description) {
      const result = extractLinkTokens(description, config);
      description = result.description;
      tokenSet.addAll(result.tokens);
    }
    let attachments = objectsOf(event.attachments);
    if (description) {
      const result = extractAttachmentTokens(description, config);
      if (result.tokens.length > 0) {
        tokenSet.addAll(result.tokens);
        description = result.description;
      }
    }
    const imageTokens = tokenSet.ofType("image");
    if (imageTokens.length > 0 && images.length === 0) {
      images = imageTokens.map((t) => t.url).filter(isSafeImage);
    }
    if (flags.imageShuffle && images.length > 1 && !image) {
      const i = stableIndex(event.id, images.length);
      images = [images[i], ...images.slice(0, i), ...images.slice(i + 1)];
    }
    if (!image && images.length > 0) image = images[0];
    const linkTokens = tokenSet.ofType("link");
    if (linkTokens.length > 0 && links.length === 0) {
      links = linkTokens.map((t) => ({ label: t.label, url: t.url || "" }));
    }
    const attachmentTokens = tokenSet.ofType("attachment");
    if (attachmentTokens.length > 0) {
      const tokenAttachments = attachmentTokens.map((t) => ({
        label: t.label,
        url: t.url,
        type: t.metadata.fileType || "file"
      }));
      attachments = [...attachments, ...tokenAttachments];
    }
    const tagTokens = tokenSet.ofType("tag");
    const existingTags = (Array.isArray(event.tags) ? event.tags : []).filter(
      (tag2) => typeof tag2 === "string" || tag2 && typeof tag2 === "object"
    );
    const tags = [
      ...existingTags,
      ...tagTokens.map((t) => ({ key: t.metadata.key, value: t.metadata.value }))
    ];
    const descriptionFormat = event.descriptionFormat || detectFormat(description);
    const directiveWebsite = tagTokens.find(
      (t) => t.metadata.key === "website" && isHttpString(t.metadata.value)
    );
    const existingWebsiteTag = existingTags.find(
      (t) => t.key === "website" && isHttpString(t.value)
    );
    const website = isHttpString(event.website) ? event.website : existingWebsiteTag ? existingWebsiteTag.value : directiveWebsite ? directiveWebsite.metadata.value : firstPlainUrl(description);
    const isSafe = (item) => isSafeLinkUrl(item?.url, config);
    const { _imageAttachments, ...rest } = event;
    return {
      ...rest,
      description,
      descriptionFormat,
      image,
      images,
      links: links.filter(isSafe),
      website,
      attachments: attachments.filter(isSafe),
      tags,
      ...flags,
      htmlLink: isSafeLinkUrl(event.htmlLink, config) ? event.htmlLink : ""
    };
  }
  async function fetchGoogleCalendar({ apiKey, calendarId, maxResults = 50 }, config) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?key=${apiKey}&timeMin=${now}&singleEvents=true&orderBy=startTime&maxResults=${maxResults}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Google Calendar API error: ${res.status}`);
    const data = await res.json();
    return transformGoogleEvents(data, config);
  }
  function getImagesFromAttachments(attachments) {
    return objectsOf(attachments).filter((a) => textOr(a.mimeType, "").startsWith("image/")).map((a) => normalizeImageUrl(textOr(a.fileUrl || a.url, ""))).filter(Boolean);
  }
  function enrichGoogleEvent(item, config) {
    const apiAttachments = [];
    const imageAttachments = [];
    for (const a of objectsOf(item.attachments)) {
      const mimeType = textOr(a.mimeType, "");
      if (mimeType.startsWith("image/")) {
        imageAttachments.push({ mimeType, url: a.fileUrl });
      } else {
        const type = deriveTypeFromMimeType(mimeType);
        apiAttachments.push({
          label: a.title || labelForType(type),
          url: a.fileUrl,
          type
        });
      }
    }
    return enrichEvent(
      {
        id: item.id,
        title: item.summary || "Untitled Event",
        description: item.description || "",
        location: item.location || "",
        start: item.start?.dateTime || item.start?.date || "",
        end: item.end?.dateTime || item.end?.date || "",
        allDay: !item.start?.dateTime,
        image: null,
        images: [],
        links: [],
        htmlLink: item.htmlLink || "",
        attachments: apiAttachments,
        _imageAttachments: imageAttachments,
        _sourceTimeZone: item._sourceTimeZone,
        // Only when the producer supplied one: an absent key and an undefined
        // one are different things to a host comparing event shapes.
        ...item._sourceKey !== void 0 ? { _sourceKey: item._sourceKey } : {}
      },
      config
    );
  }
  function transformGoogleEvents(googleData, config) {
    const events = objectsOf(googleData.items).map(
      (item) => enrichGoogleEvent(item, config)
    );
    return {
      events,
      calendar: {
        name: googleData.summary || "",
        description: googleData.description || "",
        timezone: googleData.timeZone || "UTC"
      },
      generated: (/* @__PURE__ */ new Date()).toISOString()
    };
  }

  // src/registry.js
  var registries = /* @__PURE__ */ Object.create(null);
  var builtIns = /* @__PURE__ */ Object.create(null);
  var validators = /* @__PURE__ */ Object.create(null);
  function defineType(type, validator) {
    if (registries[type]) {
      throw new Error(`Registry type "${type}" is already defined`);
    }
    if (typeof validator !== "function") {
      throw new TypeError(
        `Registry "${type}": validator must be a function, got: ${typeof validator}`
      );
    }
    registries[type] = /* @__PURE__ */ new Map();
    builtIns[type] = /* @__PURE__ */ new Set();
    validators[type] = validator;
  }
  function registerBuiltIn(type, name, impl) {
    assertTypeDefined(type);
    if (typeof name !== "string" || name === "") {
      throw new Error(
        `Registry "${type}": name must be a non-empty string, got: ${typeof name}`
      );
    }
    if (builtIns[type].has(name)) {
      throw new Error(
        `Registry "${type}": built-in "${name}" is already registered`
      );
    }
    validators[type](name, impl);
    registries[type].set(name, impl);
    builtIns[type].add(name);
  }
  function register(type, name, impl) {
    assertTypeDefined(type);
    if (typeof name !== "string" || name === "") {
      throw new Error(
        `Registry "${type}": name must be a non-empty string, got: ${typeof name}`
      );
    }
    if (builtIns[type].has(name)) {
      throw new Error(
        `Registry "${type}": "${name}" is a built-in and cannot be overridden`
      );
    }
    validators[type](name, impl);
    registries[type].set(name, impl);
  }
  function get(type, name, fallback) {
    if (!registries[type]) return fallback;
    return registries[type].get(name) ?? fallback;
  }
  function has(type, name) {
    if (!registries[type]) return false;
    return registries[type].has(name);
  }
  function assertTypeDefined(type) {
    if (!registries[type]) {
      throw new Error(`Registry type "${type}" is not defined`);
    }
  }

  // src/util/encode.js
  function encodeOrKeep(text) {
    try {
      return encodeURIComponent(text);
    } catch {
      return text;
    }
  }

  // src/util/event-path.js
  var EVENT_PATH_RE = /\/event\/([^/]+)\/?$/;

  // src/router.js
  var VALID_VIEWS = ["month", "week", "day", "grid", "list"];
  function storageKey(config) {
    const prefix = config?.storageKeyPrefix || "already";
    return `${prefix}-view`;
  }
  function decodeHashId(text) {
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  }
  function routeFromHash(hash) {
    if (hash.startsWith("event/") && hash.length > 6) {
      return { view: "detail", eventId: decodeHashId(hash.slice(6)) };
    }
    if (hash.startsWith("day/") && hash.length > 4) {
      return { view: "day", date: hash.slice(4) };
    }
    if (VALID_VIEWS.includes(hash)) {
      return { view: hash };
    }
    return null;
  }
  function routeFromPath() {
    const pathMatch = window.location.pathname.match(EVENT_PATH_RE);
    if (!pathMatch) return null;
    try {
      return { view: "detail", eventId: decodeURIComponent(pathMatch[1]) };
    } catch {
      return null;
    }
  }
  function parseHash() {
    const hash = window.location.hash.slice(1);
    return routeFromHash(hash) ?? routeFromPath();
  }
  function readSaved(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }
  function save(key, value) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
    }
  }
  function forgetOldSaved(key) {
    try {
      localStorage.removeItem(key);
    } catch {
    }
  }
  function savedOrDefaultView(defaultView, enabledViews, config) {
    const saved = readSaved(storageKey(config));
    if (saved && enabledViews.includes(saved)) return saved;
    return defaultView || "month";
  }
  function getInitialView(defaultView, enabledViews, config) {
    forgetOldSaved(storageKey(config));
    if (config?.initialEvent) {
      return { view: "detail", eventId: config.initialEvent };
    }
    const fromHash = parseHash();
    if (fromHash) return fromHash;
    return { view: savedOrDefaultView(defaultView, enabledViews, config) };
  }
  function setView(view, config) {
    window.location.hash = view;
    const key = storageKey(config);
    save(key, view);
  }
  function setDayView(dateStr, config) {
    window.location.hash = `day/${dateStr}`;
    const key = storageKey(config);
    save(key, "day");
  }
  function eventHref(entry) {
    const id = entry?.id || entry?.parentId;
    if (!id) return null;
    const fragment = `#event/${encodeOrKeep(id)}`;
    if (document.querySelector("base[href]") === null) return fragment;
    return new URL(fragment, window.location.href).href;
  }
  function onHashChange(callback) {
    const arrival = window.location.href;
    const handler = () => {
      const parsed = window.location.href === arrival ? parseHash() : routeFromHash(window.location.hash.slice(1));
      if (parsed) callback(parsed);
    };
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }

  // src/views/helpers.js
  function createElement(tag2, className, attrs) {
    const el = document.createElement(tag2);
    if (className) el.className = className;
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        el.setAttribute(key, value);
      }
    }
    return el;
  }
  function eventLinkText(entry, config) {
    return String(entry?.title ?? "").trim() || config?.i18n?.openEvent || "Open event";
  }
  function createTagPills(event, wrapperClass, pillClass) {
    const tags = compositeTags(event).filter(isCategoryTag);
    if (tags.length === 0) return null;
    const wrapper = createElement("div", wrapperClass);
    for (const tag2 of tags) {
      const pill = createElement("span", pillClass);
      pill.textContent = tagLabel(tag2);
      wrapper.appendChild(pill);
    }
    return wrapper;
  }
  function bindEventClick(el, event, viewName, config, { canNavigate } = {}) {
    if (el === null || !el.hasAttribute("href")) return;
    el.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      e.preventDefault();
      if (canNavigate && !canNavigate()) return;
      if (config.onEventClick) {
        const result = config.onEventClick(event, viewName);
        if (result === false) return;
      }
      window.location.hash = new URL(el.href).hash;
    });
  }
  function applyEventClasses(el, event, baseClass) {
    let cls = baseClass;
    if (isPast(event.end || event.start)) cls += ` ${baseClass}--past`;
    if (event.featured) cls += ` ${baseClass}--featured`;
    el.className = cls;
  }
  function sortFeatured(events) {
    return [...events].sort(
      (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0)
    );
  }
  function sortFeaturedByDate(events) {
    const dateKey = (e) => eventDayKey(e.start);
    const groups = /* @__PURE__ */ new Map();
    for (const e of events) {
      const key = dateKey(e);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }
    return [...groups.values()].flatMap(
      (group) => [...group].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    );
  }

  // src/layouts/helpers.js
  function buildCardClasses(layoutName, orientation, imagePosition, index) {
    let cls = `already-card already-card--${layoutName}`;
    cls += ` already-card--${orientation}`;
    if (orientation === "horizontal" && (imagePosition === "right" || imagePosition === "alternating" && index % 2 === 1)) {
      cls += " already-card--image-right";
    }
    return cls;
  }
  function createCardImage(event) {
    const src = compositeLeadImage(event);
    if (!src) return null;
    const wrapper = createElement("div", "already-card__image");
    const img = document.createElement("img");
    img.src = src;
    img.alt = event.title;
    img.setAttribute("loading", "lazy");
    img.onerror = () => {
      const badge = wrapper.querySelector(".already-card__badge");
      if (badge) {
        const card = wrapper.parentElement;
        const body = card?.querySelector(".already-card__body");
        if (body) {
          badge.classList.add("already-card__badge--inline");
          body.insertBefore(badge, body.firstChild);
        }
      }
      wrapper.style.display = "none";
    };
    wrapper.appendChild(img);
    return wrapper;
  }
  function createPartsSlot(event) {
    if (partsOf(event).length === 0) return null;
    return createElement("div", "already-card__parts");
  }
  function buildBadge(isoString) {
    const dateParts = getEventDateParts(isoString);
    const badge = createElement("div", "already-card__badge");
    const day = createElement("div", "already-card__badge-day");
    day.textContent = dateParts.day;
    badge.appendChild(day);
    const month = createElement("div", "already-card__badge-month");
    month.textContent = MONTH_NAMES_SHORT[dateParts.month] || "";
    badge.appendChild(month);
    return badge;
  }
  function renderErrorCard(event) {
    const card = createElement("div", "already-card already-card--error");
    const body = createElement("div", "already-card__body");
    const title = createElement("div", "already-card__title");
    title.textContent = event.title || "Unknown Event";
    body.appendChild(title);
    const msg = createElement("div", "already-card__meta");
    msg.textContent = "Could not display this event";
    body.appendChild(msg);
    card.appendChild(body);
    return card;
  }
  function safeRenderCard(renderFn, event, options2) {
    try {
      const card = renderFn(event, options2);
      if (!(card instanceof HTMLElement)) {
        throw new TypeError(
          `Layout returned ${typeof card} instead of HTMLElement`
        );
      }
      return card;
    } catch (err) {
      console.error(
        `already-cal: Layout render error for "${event.title}":`,
        err
      );
      return renderErrorCard(event);
    }
  }

  // src/layouts/badge/badge.js
  function render(event, options2) {
    const { orientation, imagePosition, index, timezone, locale } = options2;
    const card = createElement("div");
    card.className = buildCardClasses("badge", orientation, imagePosition, index);
    const imageEl = createCardImage(event);
    if (imageEl) {
      imageEl.classList.add("already-card__image--badged");
      const badge = buildBadge(event.start);
      imageEl.appendChild(badge);
      card.appendChild(imageEl);
    }
    const body = createElement("div", "already-card__body");
    if (!imageEl) {
      const badge = buildBadge(event.start);
      badge.classList.add("already-card__badge--inline");
      body.appendChild(badge);
    }
    const title = createElement("div", "already-card__title");
    title.textContent = event.title;
    body.appendChild(title);
    const meta = createElement("div", "already-card__meta");
    meta.textContent = formatEventWhen(event, {
      sourceZoneFallback: timezone,
      locale,
      dateStyle: "full"
    });
    body.appendChild(meta);
    if (event.location) {
      const loc = createElement("div", "already-card__location");
      loc.textContent = `\u{1F4CD} ${event.location}`;
      body.appendChild(loc);
    }
    const partsSlot = createPartsSlot(event);
    if (partsSlot) body.appendChild(partsSlot);
    const tagsEl = createTagPills(
      event,
      "already-card__tags",
      "already-card__tag"
    );
    if (tagsEl) body.appendChild(tagsEl);
    if (event.description?.trim()) {
      const desc = createElement("div", "already-card__description");
      desc.innerHTML = renderDescription(event.description, options2.config);
      body.appendChild(desc);
    }
    if (isSafeLinkUrl(event.htmlLink, options2.config)) {
      const actions = createElement("div", "already-card__footer");
      const details = createElement("a", "already-card__action already-control", {
        href: event.htmlLink,
        target: "_blank",
        rel: "noopener noreferrer"
      });
      details.textContent = options2.config?.i18n?.details || "Details";
      actions.appendChild(details);
      body.appendChild(actions);
    }
    card.appendChild(body);
    return card;
  }

  // src/layouts/clean/clean.js
  function render2(event, options2) {
    const { orientation, imagePosition, index, timezone, locale } = options2;
    const card = createElement("div");
    card.className = buildCardClasses("clean", orientation, imagePosition, index);
    const imageEl = createCardImage(event);
    if (imageEl) card.appendChild(imageEl);
    const body = createElement("div", "already-card__body");
    const title = createElement("div", "already-card__title");
    title.textContent = event.title;
    body.appendChild(title);
    const meta = createElement("div", "already-card__meta");
    meta.textContent = formatEventWhen(event, {
      sourceZoneFallback: timezone,
      locale,
      dateStyle: "short"
    });
    body.appendChild(meta);
    if (event.location) {
      const loc = createElement("div", "already-card__location");
      loc.textContent = event.location;
      body.appendChild(loc);
    }
    const partsSlot = createPartsSlot(event);
    if (partsSlot) body.appendChild(partsSlot);
    card.appendChild(body);
    return card;
  }

  // src/layouts/compact/compact.js
  function render3(event, options2) {
    const { timezone, locale } = options2;
    const card = createElement("div");
    card.className = "already-card already-card--compact";
    const body = createElement("div", "already-card__body");
    const row = createElement("div", "already-card__compact-row");
    const info = createElement("div", "already-card__compact-info");
    const title = createElement("div", "already-card__title");
    title.textContent = event.title;
    info.appendChild(title);
    const meta = createElement("div", "already-card__meta");
    meta.textContent = formatEventWhen(event, {
      sourceZoneFallback: timezone,
      locale,
      dateStyle: "short"
    });
    info.appendChild(meta);
    if (event.location) {
      const loc = createElement("div", "already-card__location");
      loc.textContent = `\u{1F4CD} ${event.location}`;
      info.appendChild(loc);
    }
    const partsSlot = createPartsSlot(event);
    if (partsSlot) info.appendChild(partsSlot);
    row.appendChild(info);
    const badge = buildBadge(event.start);
    badge.classList.add("already-card__badge--inline");
    row.appendChild(badge);
    body.appendChild(row);
    const tagsEl = createTagPills(
      event,
      "already-card__tags",
      "already-card__tag"
    );
    if (tagsEl) body.appendChild(tagsEl);
    card.appendChild(body);
    return card;
  }

  // src/layouts/hero/hero.js
  function render4(event, options2) {
    const { orientation, imagePosition, index, timezone, locale } = options2;
    const card = createElement("div");
    card.className = buildCardClasses("hero", orientation, imagePosition, index);
    const imageEl = createCardImage(event);
    if (imageEl) card.appendChild(imageEl);
    const body = createElement("div", "already-card__body");
    const title = createElement("div", "already-card__title");
    title.textContent = event.title;
    body.appendChild(title);
    const partsSlot = createPartsSlot(event);
    if (partsSlot) body.appendChild(partsSlot);
    if (event.description?.trim()) {
      const desc = createElement("div", "already-card__description");
      desc.innerHTML = renderDescription(event.description, options2.config);
      body.appendChild(desc);
    }
    const footer = createElement("div", "already-card__footer");
    if (event.location) {
      const loc = createElement("span", "already-card__location");
      loc.textContent = event.location;
      footer.appendChild(loc);
    }
    const meta = createElement("span", "already-card__meta");
    meta.textContent = formatEventWhen(event, {
      sourceZoneFallback: timezone,
      locale,
      dateStyle: "short"
    });
    footer.appendChild(meta);
    body.appendChild(footer);
    card.appendChild(body);
    return card;
  }

  // src/layouts/registry.js
  defineType("layout", (name, fn) => {
    if (typeof fn !== "function") {
      throw new Error(`Layout "${name}" must be a function`);
    }
  });
  registerBuiltIn("layout", "clean", render2);
  registerBuiltIn("layout", "hero", render4);
  registerBuiltIn("layout", "badge", render);
  registerBuiltIn("layout", "compact", render3);
  function getLayout(name) {
    return get("layout", name, render2);
  }

  // src/themes/registry.js
  var VALID_PALETTES = /* @__PURE__ */ new Set(["light", "dark", "warm", "cool"]);
  var VALID_ORIENTATIONS = /* @__PURE__ */ new Set(["vertical", "horizontal"]);
  var VALID_IMAGE_POSITIONS = /* @__PURE__ */ new Set(["left", "right", "alternating"]);
  var VALID_BUNDLE_KEYS = /* @__PURE__ */ new Set([
    "layout",
    "defaults",
    "constraints",
    "overrides"
  ]);
  var DIMENSION_KEYS = /* @__PURE__ */ new Set(["orientation", "imagePosition", "palette"]);
  var DIMENSION_VALIDATORS = {
    orientation: VALID_ORIENTATIONS,
    imagePosition: VALID_IMAGE_POSITIONS,
    palette: VALID_PALETTES
  };
  function isPlainObject2(value) {
    return value != null && typeof value === "object" && !Array.isArray(value);
  }
  var themeNames = [];
  function validateBundle(name, bundle) {
    if (!isPlainObject2(bundle)) {
      throw new Error(`Theme "${name}": bundle must be a plain object`);
    }
    for (const key of Object.keys(bundle)) {
      if (!VALID_BUNDLE_KEYS.has(key)) {
        throw new Error(`Theme "${name}": unknown key "${key}"`);
      }
    }
    if (bundle.layout !== void 0) {
      if (typeof bundle.layout !== "function" && typeof bundle.layout !== "string") {
        throw new Error(
          `Theme "${name}": layout must be a function or string, got ${typeof bundle.layout}`
        );
      }
      if (typeof bundle.layout === "string" && !has("layout", bundle.layout)) {
        throw new Error(
          `Theme "${name}": layout "${bundle.layout}" is not a registered layout`
        );
      }
    }
    for (const section of ["defaults", "constraints"]) {
      if (bundle[section] !== void 0) {
        if (!isPlainObject2(bundle[section])) {
          throw new Error(`Theme "${name}": ${section} must be a plain object`);
        }
        for (const [key, value] of Object.entries(bundle[section])) {
          if (!DIMENSION_KEYS.has(key)) {
            throw new Error(`Theme "${name}": unknown ${section} key "${key}"`);
          }
          if (!DIMENSION_VALIDATORS[key].has(value)) {
            throw new Error(
              `Theme "${name}": invalid ${section} value "${value}" for "${key}"`
            );
          }
        }
      }
    }
    if (bundle.overrides !== void 0) {
      if (!isPlainObject2(bundle.overrides)) {
        throw new Error(`Theme "${name}": overrides must be a plain object`);
      }
    }
  }
  defineType("theme", validateBundle);
  var BUILT_IN_THEMES = [
    ["clean", { layout: "clean" }],
    ["hero", { layout: "hero" }],
    ["badge", { layout: "badge" }],
    ["compact", { layout: "compact", constraints: { orientation: "vertical" } }]
  ];
  for (const [name, bundle] of BUILT_IN_THEMES) {
    registerBuiltIn("theme", name, bundle);
    themeNames.push(name);
  }
  function getTheme(name) {
    return get("theme", name);
  }
  function getThemeNames() {
    return [...themeNames];
  }
  function addThemeName(name) {
    if (!themeNames.includes(name)) {
      themeNames.push(name);
    }
  }

  // src/theme.js
  var THEME_KEYS = /* @__PURE__ */ new Set([
    "layout",
    "orientation",
    "imagePosition",
    "palette"
  ]);
  var THEME_DEFAULTS = {
    layout: "clean",
    orientation: "vertical",
    imagePosition: "left",
    palette: "light"
  };
  function resolveDimension(dimension, userValue, bundle, validSet, themeName) {
    const constraint = bundle?.constraints?.[dimension];
    const bundleDefault = bundle?.defaults?.[dimension];
    if (constraint !== void 0) {
      if (userValue !== void 0 && userValue !== constraint) {
        throw new Error(
          `already-cal: Theme "${themeName}" constrains ${dimension} to "${constraint}", but "${userValue}" was passed`
        );
      }
      return constraint;
    }
    if (userValue !== void 0) {
      if (validSet.has(userValue)) {
        return userValue;
      }
      console.warn(
        `already-cal: Invalid ${dimension} "${userValue}", falling back to default`
      );
    }
    if (bundleDefault !== void 0) {
      return bundleDefault;
    }
    return THEME_DEFAULTS[dimension];
  }
  function resolveTheme(theme) {
    if (typeof theme === "string") {
      theme = { layout: theme };
    }
    const input = theme || {};
    const bundle = input.layout ? getTheme(input.layout) : void 0;
    let layout;
    if (bundle) {
      layout = bundle.layout || input.layout;
    } else if (has("layout", input.layout)) {
      layout = input.layout;
    } else {
      if (input.layout != null && input.layout !== THEME_DEFAULTS.layout) {
        console.warn(
          `already-cal: Unknown layout "${input.layout}", falling back to "${THEME_DEFAULTS.layout}"`
        );
      }
      layout = THEME_DEFAULTS.layout;
    }
    const themeName = input.layout;
    const orientation = resolveDimension(
      "orientation",
      input.orientation,
      bundle,
      VALID_ORIENTATIONS,
      themeName
    );
    const rawImagePosition = resolveDimension(
      "imagePosition",
      input.imagePosition,
      bundle,
      VALID_IMAGE_POSITIONS,
      themeName
    );
    const palette = resolveDimension(
      "palette",
      input.palette,
      bundle,
      VALID_PALETTES,
      themeName
    );
    const imagePosition = orientation === "horizontal" ? rawImagePosition : THEME_DEFAULTS.imagePosition;
    const userOverrides = {};
    for (const [key, value] of Object.entries(input)) {
      if (!THEME_KEYS.has(key)) {
        userOverrides[key] = value;
      }
    }
    const overrides = { ...bundle?.overrides ?? {}, ...userOverrides };
    return { layout, orientation, imagePosition, palette, overrides };
  }
  function applyTheme(el, themeInput, previousOverrideKeys) {
    const theme = resolveTheme(themeInput);
    el.dataset.layout = theme.layout;
    el.dataset.orientation = theme.orientation;
    el.dataset.imagePosition = theme.imagePosition;
    el.dataset.palette = theme.palette;
    for (const prop of previousOverrideKeys) {
      el.style.removeProperty(prop);
    }
    const overrideKeys = [];
    for (const [key, value] of Object.entries(theme.overrides)) {
      const prop = `--already-${key.replace(/([A-Z])/g, "-$1").toLowerCase()}`;
      el.style.setProperty(prop, value);
      overrideKeys.push(prop);
    }
    return { ...theme, overrideKeys };
  }

  // src/ui/event-link.js
  var LINK_HOST_CLASS = "already-link-host";
  var ownLinks = /* @__PURE__ */ new WeakSet();
  var CONTROL_SELECTOR = 'a, button, input, select, textarea, [tabindex], [role="button"], [role="link"]';
  function hiddenName(text) {
    const span = createElement("span", "already-sr-only");
    span.textContent = text;
    return span;
  }
  function linkTitle(host, href, { titleSelector, linkClass, fallbackText }) {
    if (href == null) return null;
    const link2 = createElement("a", `already-event-link ${linkClass}`, { href });
    ownLinks.add(link2);
    const title = host.querySelector(titleSelector);
    const holdsControl = title !== null && (title.matches(CONTROL_SELECTOR) || title.querySelector(CONTROL_SELECTOR) !== null);
    const holdsText = title !== null && title.textContent.trim() !== "";
    if (holdsText && !holdsControl) {
      while (title.firstChild) link2.appendChild(title.firstChild);
      title.appendChild(link2);
    } else {
      link2.appendChild(hiddenName(fallbackText));
      link2.classList.add("already-event-link--hidden");
      host.prepend(link2);
    }
    host.classList.add(LINK_HOST_CLASS);
    return link2;
  }
  function fillEventAnchor(el, title, fallbackText) {
    const text = String(title ?? "");
    el.textContent = text;
    if (text.trim() !== "" || !el.hasAttribute("href")) return;
    el.appendChild(hiddenName(fallbackText));
  }
  function eventAnchor(href, className) {
    if (href == null) return createElement("div", className);
    const link2 = createElement("a", className, { href });
    ownLinks.add(link2);
    return link2;
  }
  function eventLinkAt(target) {
    const link2 = target?.closest?.("a[href]") ?? null;
    if (link2 === null) return null;
    const ours = ownLinks.has(link2) || link2.getAttribute("href").trim().startsWith("#");
    if (!ours) return null;
    try {
      const { hash } = new URL(link2.href);
      return hash.startsWith("#event/") ? { link: link2, hash } : null;
    } catch {
      return null;
    }
  }
  function keepEventHrefsCurrent(root) {
    const refresh = (e) => {
      if (document.querySelector("base[href]") === null) return;
      const found = eventLinkAt(e.target);
      if (found === null) return;
      found.link.href = new URL(found.hash, window.location.href).href;
    };
    const types = ["pointerover", "pointerdown", "focusin", "contextmenu"];
    for (const type of types) root.addEventListener(type, refresh);
    return () => {
      for (const type of types) root.removeEventListener(type, refresh);
    };
  }

  // src/ui/card-parts.js
  var MAX_PARTS = 3;
  function partWhen(part, parent, { timezone, locale, i18n }) {
    const otherDay = eventDayKey(part.start) !== eventDayKey(parent.start);
    if (part.allDay && !otherDay) return i18n.allDay || "All Day";
    return formatEventWhen(
      { ...part, end: void 0 },
      {
        sourceZoneFallback: timezone,
        locale,
        dateStyle: otherDay ? "short" : "time"
      }
    );
  }
  function decorateParts(card, event, config, { timezone } = {}) {
    const slot = card.querySelector(".already-card__parts");
    const parts = partsOf(event);
    if (parts.length === 0) {
      slot?.remove();
      return;
    }
    card.classList.add("already-card--composite");
    const listed = parts.filter((part) => !isSecondListing(part, event));
    if (listed.length === 0) {
      slot?.remove();
      return;
    }
    const i18n = config?.i18n || {};
    const format = { timezone, locale: config?.locale, i18n };
    const block2 = slot || createElement("div", "already-card__parts");
    block2.textContent = "";
    for (const part of listed.slice(0, MAX_PARTS)) {
      const line = createElement("div", "already-card__part");
      const when = createElement("span", "already-card__part-time");
      when.textContent = partWhen(part, event, format);
      line.appendChild(when);
      if (part.title) {
        const title = createElement("span", "already-card__part-title");
        title.textContent = part.title;
        line.append(" ", title);
      }
      block2.appendChild(line);
    }
    if (listed.length > MAX_PARTS) {
      const more = createElement("div", "already-card__parts-more");
      more.textContent = (i18n.moreParts || "+{count} more").replaceAll(
        "{count}",
        listed.length - MAX_PARTS
      );
      block2.appendChild(more);
    }
    if (!slot) {
      (card.querySelector(".already-card__body") || card).appendChild(block2);
    }
  }

  // src/ui/rsvp-state.js
  var RSVP_OPEN_CLASS = "already-card--rsvp-open";

  // src/ui/rsvp-form.js
  var NAME_MAX = 80;
  var EMAIL_MAX = 254;
  var PARTY_MAX = 20;
  var CRAMPED_BODY_PX = 320;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function offersRsvp(event, config, now = /* @__PURE__ */ new Date()) {
    if (!config || typeof config.onRsvp !== "function") return false;
    if (!(event.rsvp || config.rsvpAllEvents)) return false;
    if (!event.start) return false;
    const start = parseEventDate(event.start);
    if (Number.isNaN(start.getTime())) return false;
    return start > now;
  }
  function field(form, name, labelText, attrs) {
    const wrap = createElement("label", "already-rsvp__field");
    const text = createElement("span", "already-rsvp__label");
    text.textContent = labelText;
    const input = createElement("input", "already-rsvp__input", {
      name,
      ...attrs
    });
    wrap.appendChild(text);
    wrap.appendChild(input);
    form.appendChild(wrap);
    return input;
  }
  function createRsvpForm(event, config, { onClose, onDone }) {
    const i18n = config.i18n || {};
    const invalidText = i18n.rsvpInvalid || "Check your name, email and party size.";
    const startedText = i18n.rsvpStarted || "This event has already started.";
    const failedText = i18n.rsvpFailed || "Could not save your RSVP. Try again.";
    const closedText = i18n.rsvpClosed || "This event is not taking RSVPs.";
    const rejectionText = /* @__PURE__ */ new Map([
      ["event_started", startedText],
      ["invalid_field", invalidText],
      ["rsvp_unavailable", closedText],
      ["event_not_found", closedText]
    ]);
    const form = createElement("form", "already-rsvp", { novalidate: "" });
    const name = field(form, "name", i18n.rsvpName || "Name", {
      type: "text",
      maxlength: String(NAME_MAX),
      autocomplete: "name",
      required: ""
    });
    const email = field(form, "email", i18n.rsvpEmail || "Email", {
      type: "email",
      maxlength: String(EMAIL_MAX),
      autocomplete: "email",
      required: ""
    });
    const size = field(
      form,
      "partySize",
      i18n.rsvpPartySize || "How many are coming?",
      {
        type: "number",
        min: "1",
        max: String(PARTY_MAX),
        value: "1",
        inputmode: "numeric"
      }
    );
    const website = createElement("input", "already-rsvp__hp", {
      type: "text",
      name: "website",
      tabindex: "-1",
      autocomplete: "off",
      "aria-hidden": "true"
    });
    form.appendChild(website);
    const actions = createElement("div", "already-rsvp__actions");
    const submit = createElement("button", "already-rsvp__submit", {
      type: "submit"
    });
    submit.textContent = i18n.rsvpSubmit || "RSVP";
    const cancel = createElement("button", "already-rsvp__cancel", {
      type: "button"
    });
    cancel.textContent = i18n.rsvpCancel || "Cancel";
    actions.appendChild(submit);
    actions.appendChild(cancel);
    form.appendChild(actions);
    const error = createElement("p", "already-rsvp__error", { role: "alert" });
    error.hidden = true;
    form.appendChild(error);
    function showError(text) {
      error.textContent = text;
      error.hidden = false;
    }
    let pending = false;
    form.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (pending) return;
      onClose();
    });
    cancel.addEventListener("click", onClose);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fields = {
        name: name.value.trim(),
        email: email.value.trim().toLowerCase(),
        partySize: Number.parseInt(size.value, 10),
        website: website.value
      };
      if (!fields.name || fields.name.length > NAME_MAX)
        return showError(invalidText);
      if (!EMAIL_RE.test(fields.email) || fields.email.length > EMAIL_MAX)
        return showError(invalidText);
      if (!Number.isInteger(fields.partySize) || fields.partySize < 1 || fields.partySize > PARTY_MAX)
        return showError(invalidText);
      error.hidden = true;
      submit.disabled = true;
      cancel.disabled = true;
      pending = true;
      try {
        const result = await config.onRsvp(event, fields);
        const count = result && Number.isInteger(result.partySize) ? result.partySize : fields.partySize;
        const done = createElement("p", "already-rsvp__done", {
          role: "status",
          tabindex: "-1"
        });
        done.textContent = (i18n.rsvpDone || "You're on the list: {count} going").replaceAll("{count}", String(count));
        form.replaceWith(done);
        onDone();
        done.focus();
      } catch (err) {
        pending = false;
        submit.disabled = false;
        cancel.disabled = false;
        showError(rejectionText.get(err?.code) || failedText);
      }
    });
    return { form, focus: () => name.focus() };
  }
  function appendRsvpControl(container, event, config) {
    if (!offersRsvp(event, config)) return null;
    const i18n = config.i18n || {};
    const button = createElement(
      "button",
      "already-card__action already-rsvp__open",
      { type: "button" }
    );
    const visible = i18n.rsvp || "RSVP";
    button.textContent = visible;
    const title = String(event.title ?? "").trim();
    if (title) {
      const named = (i18n.rsvpFor || "RSVP for {title}").replaceAll(
        "{title}",
        () => title
      );
      const containsVisible = named.toLowerCase().includes(visible.toLowerCase());
      button.setAttribute(
        "aria-label",
        containsVisible ? named : `${visible}: ${title}`
      );
    }
    const setOpen = (open) => {
      const card = container.closest(".already-card");
      if (!card) return;
      const body = card.querySelector(".already-card__body");
      const cramped = open && !!body && body.clientWidth < CRAMPED_BODY_PX;
      card.classList.toggle(RSVP_OPEN_CLASS, open);
      card.classList.toggle("already-card--rsvp-cramped", cramped);
    };
    button.addEventListener("click", () => {
      const { form, focus } = createRsvpForm(event, config, {
        onClose: () => {
          form.replaceWith(button);
          setOpen(false);
          button.focus();
        },
        onDone: () => setOpen(false)
      });
      button.replaceWith(form);
      setOpen(true);
      focus();
    });
    container.appendChild(button);
    return button;
  }
  function decorateRsvp(card, event, config) {
    if (card.classList.contains("already-card--error")) return;
    if (card.querySelector(
      ".already-rsvp__open, .already-rsvp, .already-rsvp__done"
    ))
      return;
    if (!offersRsvp(event, config)) return;
    const actionFooter = [...card.querySelectorAll(".already-card__footer")].find(
      (footer) => footer.querySelector(".already-card__action")
    );
    if (actionFooter) {
      actionFooter.classList.add("already-card__footer--rsvp", "already-control");
      appendRsvpControl(actionFooter, event, config);
      return;
    }
    const row = createElement(
      "div",
      "already-card__footer already-card__footer--rsvp already-card__rsvp already-control"
    );
    appendRsvpControl(row, event, config);
    (card.querySelector(".already-card__body") || card).appendChild(row);
  }

  // src/views/card-decoration.js
  function applyCardState(card, event) {
    if (isPast(event.end || event.start))
      card.classList.add("already-card--past");
    if (event.featured) card.classList.add("already-card--featured");
    card.dataset.eventId = event.id;
  }
  function linkCard(card, event, viewName, config) {
    const link2 = linkTitle(card, eventHref(event), {
      titleSelector: ".already-card__title",
      linkClass: "already-card__link",
      fallbackText: eventLinkText(event, config)
    });
    bindEventClick(link2, event, viewName, config, {
      canNavigate: () => !card.classList.contains(RSVP_OPEN_CLASS)
    });
  }
  function decorateEventCard(card, event, viewName, config, { timezone, rsvp = true } = {}) {
    if (card.classList.contains("already-card--error")) return;
    applyCardState(card, event);
    linkCard(card, event, viewName, config);
    decorateParts(card, event, config, { timezone });
    if (rsvp) decorateRsvp(card, event, config);
  }

  // src/ui/event-popover.js
  var OPEN_DELAY_MS = 150;
  var CLOSE_GRACE_MS = 120;
  var EDGE_GAP_PX = 8;
  var active = null;
  var openTimer = null;
  var closeTimer = null;
  var lastPointerWasTouch = false;
  function clearTimers() {
    if (openTimer) {
      clearTimeout(openTimer);
      openTimer = null;
    }
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }
  function closeEventPopover(root) {
    if (root && active && active.root !== root) return;
    clearTimers();
    if (!active) return;
    const { el, detach } = active;
    active = null;
    detach();
    el.remove();
  }
  function openEventPopover(anchorEl, event, root, config, viewName, timezone) {
    closeEventPopover();
    config = config || {};
    const theme = config._theme || THEME_DEFAULTS;
    const el = document.createElement("div");
    el.className = "already-event-popover";
    const card = safeRenderCard(getLayout(theme.layout), event, {
      orientation: theme.orientation,
      imagePosition: theme.imagePosition,
      index: 0,
      timezone,
      locale: config.locale,
      config
    });
    card.classList.add("already-event-popover__card");
    decorateEventCard(card, event, viewName || "month", config, {
      timezone,
      rsvp: false
    });
    card.addEventListener("click", () => closeEventPopover());
    el.appendChild(card);
    root.appendChild(el);
    position(el, anchorEl, root);
    const onKeydown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeEventPopover();
      }
    };
    const onPointerDown = (e) => {
      if (el.contains(e.target) || anchorEl.contains(e.target)) return;
      closeEventPopover();
    };
    const onDismiss = () => closeEventPopover();
    document.addEventListener("keydown", onKeydown, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("visibilitychange", onDismiss);
    window.addEventListener("scroll", onDismiss, true);
    window.addEventListener("resize", onDismiss);
    window.addEventListener("blur", onDismiss);
    el.addEventListener("mouseenter", clearTimers);
    el.addEventListener("mouseleave", scheduleClose);
    active = {
      el,
      root,
      anchorEl,
      detach() {
        document.removeEventListener("keydown", onKeydown, true);
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("visibilitychange", onDismiss);
        window.removeEventListener("scroll", onDismiss, true);
        window.removeEventListener("resize", onDismiss);
        window.removeEventListener("blur", onDismiss);
      }
    };
    return el;
  }
  function position(el, anchorEl, root) {
    const rootRect = root.getBoundingClientRect?.();
    const anchorRect = anchorEl.getBoundingClientRect?.();
    if (!rootRect || !anchorRect || !rootRect.width) return;
    const elRect = el.getBoundingClientRect();
    const style = window.getComputedStyle?.(root);
    const borderX = (Number.parseFloat(style?.borderLeftWidth) || 0) + (Number.parseFloat(style?.borderRightWidth) || 0);
    const usableWidth = rootRect.width - borderX;
    let top = anchorRect.bottom - rootRect.top;
    if (top + elRect.height > rootRect.height) {
      const flipped = anchorRect.top - rootRect.top - elRect.height;
      top = flipped >= 0 ? flipped : Math.max(0, rootRect.height - elRect.height);
    }
    let left = anchorRect.left - rootRect.left;
    if (left + elRect.width > usableWidth - EDGE_GAP_PX) {
      left = Math.max(EDGE_GAP_PX, usableWidth - elRect.width - EDGE_GAP_PX);
    }
    el.style.top = `${top}px`;
    el.style.left = `${left}px`;
  }
  function scheduleClose() {
    clearTimers();
    closeTimer = setTimeout(() => closeEventPopover(), CLOSE_GRACE_MS);
  }
  function bindEventPopover(anchorEl, event, root, config, viewName, timezone) {
    anchorEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") {
        lastPointerWasTouch = false;
        return;
      }
      lastPointerWasTouch = true;
      clearTimers();
      if (active?.anchorEl === anchorEl) return;
      if (e.cancelable) e.preventDefault();
      openEventPopover(anchorEl, event, root, config, viewName, timezone);
    });
    anchorEl.addEventListener("mouseenter", () => {
      if (lastPointerWasTouch) return;
      clearTimers();
      openTimer = setTimeout(() => {
        openEventPopover(anchorEl, event, root, config, viewName, timezone);
      }, OPEN_DELAY_MS);
    });
    anchorEl.addEventListener("mouseleave", () => {
      scheduleClose();
    });
  }

  // src/util/share-url.js
  function buildShareUrl(base, target) {
    const normalized = normalizeBase(base);
    if (target.kind === "event") {
      return `${normalized}/event/${encodeOrKeep(target.eventId)}`;
    }
    return target.view ? `${normalized}#${target.view}` : normalized;
  }
  function normalizeBase(base) {
    let result;
    try {
      const url = new URL(base);
      result = `${url.origin}${url.pathname}`;
    } catch {
      result = base.split(/[?#]/)[0];
    }
    return trimTrailingSlashes(result).replace(EVENT_PATH_RE, "");
  }

  // src/util/share.js
  async function shareOrCopy({ title, url }) {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return "shared";
      } catch (err) {
        if (err && err.name === "AbortError") return "shared";
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(url);
        return "copied";
      } catch {
        return "failed";
      }
    }
    return "failed";
  }

  // src/ui/share-button.js
  var NATIVE_SHARE_ICON = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 2v8.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M5.25 4.25 8 1.5l2.75 2.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 6.5H4A1.5 1.5 0 0 0 2.5 8v5A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V8A1.5 1.5 0 0 0 12 6.5h-1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  var SHARE_ICON = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="3.5" r="1.7" stroke="currentColor" stroke-width="1.5"/><circle cx="4" cy="8" r="1.7" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12.5" r="1.7" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 7.2l5-2.7M5.5 8.8l5 2.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  function createShareButton({
    className,
    label,
    copiedLabel,
    getUrl,
    getTitle,
    copiedDuration = 2e3
  }) {
    const btn = createElement("button", className, {
      type: "button",
      "aria-label": label
    });
    const hasNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
    btn.innerHTML = hasNativeShare ? NATIVE_SHARE_ICON : SHARE_ICON;
    const labelSpan = createElement("span", "already-share-label");
    labelSpan.textContent = label;
    labelSpan.setAttribute("aria-live", "polite");
    btn.appendChild(labelSpan);
    let revertTimer = null;
    function clearRevert() {
      if (revertTimer) {
        clearTimeout(revertTimer);
        revertTimer = null;
      }
    }
    function showCopied() {
      clearRevert();
      labelSpan.textContent = copiedLabel;
      revertTimer = setTimeout(() => {
        labelSpan.textContent = label;
        revertTimer = null;
      }, copiedDuration);
    }
    btn.addEventListener("click", () => {
      btn._shareResult = (async () => {
        const outcome = await shareOrCopy({ title: getTitle(), url: getUrl() });
        if (outcome === "copied") showCopied();
        return outcome;
      })();
    });
    btn.destroy = clearRevert;
    return btn;
  }

  // src/util/subscribe-targets.js
  var GCAL_ICAL_RE = /^https?:\/\/calendar\.google\.com\/calendar\/ical\/([^/]+)\/public\/basic\.ics/i;
  function googleCalIdToCid(calendarId) {
    return btoa(calendarId).replace(/=+$/, "");
  }
  function swapScheme(url, scheme) {
    return url.replace(/^[a-z]+:/i, scheme);
  }
  function buildSubscribeTargets(subscribeUrl) {
    if (typeof subscribeUrl !== "string" || subscribeUrl === "") return null;
    let scheme;
    try {
      scheme = new URL(subscribeUrl).protocol;
    } catch {
      return null;
    }
    if (scheme !== "webcal:" && scheme !== "https:") return null;
    const webcalUrl = swapScheme(subscribeUrl, "webcal:");
    const httpsUrl = swapScheme(subscribeUrl, "https:");
    const m = httpsUrl.match(GCAL_ICAL_RE);
    let googleCid;
    if (m) {
      try {
        googleCid = googleCalIdToCid(decodeURIComponent(m[1]));
      } catch {
        googleCid = encodeURIComponent(webcalUrl);
      }
    } else {
      googleCid = encodeURIComponent(webcalUrl);
    }
    return [
      { id: "apple", kind: "link", url: webcalUrl },
      {
        id: "google",
        kind: "link",
        url: `https://calendar.google.com/calendar/r?cid=${googleCid}`
      },
      {
        id: "outlook",
        kind: "link",
        url: "https://outlook.office.com/calendar/0/addfromweb?url=" + encodeURIComponent(webcalUrl)
      },
      { id: "copy", kind: "copy", url: httpsUrl }
    ];
  }

  // src/ui/subscribe-menu.js
  var CAL_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M5 1v2M11 1v2M2 6h12M3 3h10a1 1 0 011 1v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function targetLabel(id, i18n) {
    if (id === "apple") return i18n.subscribeApple || "Apple Calendar";
    if (id === "google") return i18n.subscribeGoogle || "Google Calendar";
    if (id === "outlook") return i18n.subscribeOutlook || "Outlook";
    if (id === "copy") return i18n.subscribeCopy || "Copy iCal link";
    return "";
  }
  function createSubscribeMenu({ subscribeUrl, label, i18n = {} }) {
    const targets = buildSubscribeTargets(subscribeUrl);
    if (!targets) return null;
    const LIST_ID = "already-subscribe-list";
    const wrap = createElement("div", "already-subscribe-menu");
    const btn = createElement("button", "already-header-subscribe", {
      type: "button",
      "aria-expanded": "false",
      "aria-controls": LIST_ID
    });
    btn.innerHTML = CAL_ICON;
    btn.appendChild(document.createTextNode(` ${label || "Subscribe"}`));
    const list2 = createElement("ul", "already-subscribe-list");
    list2.id = LIST_ID;
    list2.hidden = true;
    let revertTimer = null;
    const copiedLabel = i18n.copied || "\u{1F4CB} Copied!";
    for (const t of targets) {
      const text = targetLabel(t.id, i18n);
      const li = document.createElement("li");
      if (t.kind === "copy") {
        const item = createElement("button", "already-subscribe-item", {
          type: "button"
        });
        const lbl = createElement("span", "already-subscribe-item-label", {
          "aria-live": "polite"
        });
        lbl.textContent = text;
        item.appendChild(lbl);
        item.addEventListener("click", () => {
          item._copyResult = (async () => {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              try {
                await navigator.clipboard.writeText(t.url);
                lbl.textContent = copiedLabel;
                if (revertTimer) clearTimeout(revertTimer);
                revertTimer = setTimeout(() => {
                  lbl.textContent = text;
                  revertTimer = null;
                }, 2e3);
                return "copied";
              } catch {
                return "failed";
              }
            }
            return "failed";
          })();
        });
        li.appendChild(item);
      } else {
        const item = createElement("a", "already-subscribe-item", {
          href: t.url
        });
        if (t.url.startsWith("https:")) {
          item.setAttribute("target", "_blank");
          item.setAttribute("rel", "noopener noreferrer");
        }
        item.textContent = text;
        li.appendChild(item);
      }
      list2.appendChild(li);
    }
    function close() {
      list2.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }
    function open() {
      list2.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    }
    function cleanup() {
      if (revertTimer) clearTimeout(revertTimer);
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeydown);
    }
    function onDocClick(e) {
      if (!document.contains(wrap)) return cleanup();
      if (!wrap.contains(e.target)) close();
    }
    function onKeydown(e) {
      if (!document.contains(wrap)) return cleanup();
      if (e.key === "Escape" && !list2.hidden) {
        close();
        btn.focus();
      }
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (list2.hidden) open();
      else close();
    });
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeydown);
    wrap.appendChild(btn);
    wrap.appendChild(list2);
    wrap.destroy = cleanup;
    return wrap;
  }

  // src/ui/header.js
  function safeHttpUrl(raw) {
    if (typeof raw !== "string" || raw === "") return null;
    try {
      const u = new URL(raw);
      return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
    } catch {
      return null;
    }
  }
  function renderHeader(container, calendarData, config) {
    if (!config.showHeader) {
      container.querySelector(".already-subscribe-menu")?.destroy?.();
      container.innerHTML = "";
      return;
    }
    const name = config.headerTitle ?? calendarData?.name ?? "";
    const description = config.headerDescription ?? calendarData?.description ?? "";
    const i18n = config.i18n || {};
    const subscribeLabel = i18n.subscribe || "Subscribe";
    let subscribeUrl = config.subscribeUrl || null;
    if (!subscribeUrl && config.google?.calendarId) {
      subscribeUrl = `https://calendar.google.com/calendar/ical/${encodeURIComponent(config.google.calendarId)}/public/basic.ics`;
    }
    if (!subscribeUrl && calendarData?.calendarId) {
      subscribeUrl = `https://calendar.google.com/calendar/ical/${encodeURIComponent(calendarData.calendarId)}/public/basic.ics`;
    }
    const shareButton = config.shareBase ? createShareButton({
      className: "already-header-subscribe already-header-share",
      label: i18n.share || "Share",
      copiedLabel: i18n.copied || "\u{1F4CB} Copied!",
      getTitle: () => config.headerTitle || calendarData?.name || document.title || "Calendar",
      getUrl: () => buildShareUrl(config.shareBase, {
        kind: "calendar",
        ...config.getShareState ? config.getShareState() : {}
      })
    }) : null;
    if (!name && !description && !subscribeUrl && !shareButton) {
      container.querySelector(".already-subscribe-menu")?.destroy?.();
      container.innerHTML = "";
      return;
    }
    const header = document.createElement("div");
    header.className = "already-header";
    if (config.headerIcon) {
      const icon = document.createElement("img");
      icon.className = "already-header-icon";
      icon.src = config.headerIcon;
      icon.alt = "";
      icon.loading = "lazy";
      header.appendChild(icon);
    }
    const textCol = document.createElement("div");
    textCol.className = "already-header-text";
    if (name) {
      const h = document.createElement("h2");
      h.className = "already-header-name";
      const linkUrl = safeHttpUrl(config.headerUrl);
      if (linkUrl) {
        const a = document.createElement("a");
        a.className = "already-header-name-link";
        a.href = linkUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = name;
        h.appendChild(a);
      } else {
        h.textContent = name;
      }
      textCol.appendChild(h);
    }
    if (description) {
      const p = document.createElement("p");
      p.className = "already-header-description";
      p.textContent = description;
      textCol.appendChild(p);
    }
    header.appendChild(textCol);
    const actions = document.createElement("div");
    actions.className = "already-header-actions";
    if (subscribeUrl) {
      const menu = createSubscribeMenu({
        subscribeUrl,
        label: subscribeLabel,
        i18n
      });
      if (menu) {
        actions.appendChild(menu);
      } else {
        const safeUrl = safeHttpUrl(subscribeUrl);
        if (safeUrl) {
          const btn = document.createElement("a");
          btn.className = "already-header-subscribe";
          btn.href = safeUrl;
          btn.target = "_blank";
          btn.rel = "noopener noreferrer";
          btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M5 1v2M11 1v2M2 6h12M3 3h10a1 1 0 011 1v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 8v4M6 10h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg> ${escapeHtml(subscribeLabel)}`;
          actions.appendChild(btn);
        }
      }
    }
    if (shareButton) actions.appendChild(shareButton);
    if (actions.childNodes.length > 0) header.appendChild(actions);
    container.querySelector(".already-subscribe-menu")?.destroy?.();
    container.innerHTML = "";
    container.appendChild(header);
  }

  // src/ui/pagination.js
  function paginateEvents(events, showPast, pageSize, paginationState) {
    if (!events || events.length === 0) {
      return {
        visible: [],
        hasMoreFuture: false,
        hasMorePast: false,
        remainingFuture: 0,
        remainingPast: 0
      };
    }
    if (!showPast) {
      const limit = pageSize + paginationState.futureCount;
      const visible2 = events.slice(0, limit);
      const remainingFuture2 = Math.max(0, events.length - limit);
      return {
        visible: visible2,
        hasMoreFuture: remainingFuture2 > 0,
        hasMorePast: false,
        remainingFuture: remainingFuture2,
        remainingPast: 0
      };
    }
    const past = [];
    const future = [];
    for (const event of events) {
      if (isPast(event.end || event.start)) {
        past.push(event);
      } else {
        future.push(event);
      }
    }
    const pastReversed = [...past].reverse();
    const pastLimit = pageSize + paginationState.pastCount;
    const visiblePast = pastReversed.slice(0, pastLimit);
    const remainingPast = Math.max(0, pastReversed.length - pastLimit);
    const futureLimit = pageSize + paginationState.futureCount;
    const visibleFuture = future.slice(0, futureLimit);
    const remainingFuture = Math.max(0, future.length - futureLimit);
    const visiblePastChronological = [...visiblePast].reverse();
    const visible = [...visiblePastChronological, ...visibleFuture];
    return {
      visible,
      hasMoreFuture: remainingFuture > 0,
      hasMorePast: remainingPast > 0,
      remainingFuture,
      remainingPast
    };
  }
  function renderPaginationButtons(topContainer, bottomContainer, paginated, i18n, callbacks) {
    topContainer.innerHTML = "";
    bottomContainer.innerHTML = "";
    if (paginated.hasMorePast) {
      const btn = document.createElement("button");
      btn.className = "already-show-earlier";
      btn.textContent = `${i18n.showEarlier || "Show earlier"} (${paginated.remainingPast} remaining)`;
      btn.addEventListener("click", callbacks.onShowEarlier);
      topContainer.appendChild(btn);
    }
    if (paginated.hasMoreFuture) {
      const btn = document.createElement("button");
      btn.className = "already-load-more";
      btn.textContent = `${i18n.loadMore || "Load more"} (${paginated.remainingFuture} remaining)`;
      btn.addEventListener("click", callbacks.onLoadMore);
      bottomContainer.appendChild(btn);
    }
  }

  // src/ui/past-toggle.js
  function renderPastToggle(container, showingPast, onToggle, config) {
    const i18n = config?.i18n || {};
    const showLabel = i18n.showPastEvents || "Show past events";
    const hideLabel = i18n.hidePastEvents || "Hide past events";
    const btn = document.createElement("button");
    btn.className = "already-past-toggle";
    btn.textContent = showingPast ? hideLabel : showLabel;
    btn.addEventListener("click", onToggle);
    container.innerHTML = "";
    container.appendChild(btn);
  }

  // src/ui/states.js
  function renderLoading(container, config) {
    if (config?.renderLoading) {
      const result = config.renderLoading();
      if (typeof result === "string") {
        container.innerHTML = result;
      } else if (result instanceof HTMLElement || result instanceof DocumentFragment) {
        container.innerHTML = "";
        container.appendChild(result);
      }
      return;
    }
    container.innerHTML = `
    <div class="already-loading">
      <div class="already-loading-pulse"></div>
      <div class="already-loading-pulse"></div>
      <div class="already-loading-pulse"></div>
    </div>`;
  }
  function renderEmpty(container, hasPastEvents, onShowPast, config) {
    const i18n = config?.i18n || {};
    const noUpcomingEvents = i18n.noUpcomingEvents || "No upcoming events.";
    const showPastEvents = i18n.showPastEvents || "Show past events";
    if (config?.renderEmpty) {
      const result = config.renderEmpty({ hasPastEvents });
      if (typeof result === "string") {
        container.innerHTML = result;
      } else if (result instanceof HTMLElement || result instanceof DocumentFragment) {
        container.innerHTML = "";
        container.appendChild(result);
      }
      return;
    }
    const pastLink = hasPastEvents ? `<button class="already-empty-past-link" onclick="this.dispatchEvent(new CustomEvent('already:show-past', { bubbles: true }))">${escapeHtml(showPastEvents)}</button>` : "";
    container.innerHTML = `
    <div class="already-empty">
      <div class="already-empty-icon">\u{1F4C5}</div>
      <p>${escapeHtml(noUpcomingEvents)}</p>
      ${pastLink}
    </div>`;
    if (hasPastEvents) {
      container.querySelector(".already-empty-past-link")?.addEventListener("click", onShowPast);
    }
  }
  function renderError(container, message, onRetry, config, text) {
    const i18n = config?.i18n || {};
    const shown = text || i18n.couldNotLoad || "Could not load events.";
    const retry = i18n.retry || "Retry";
    if (config?.renderError) {
      const result = config.renderError({ message });
      if (typeof result === "string") {
        container.innerHTML = result;
      } else if (result instanceof HTMLElement || result instanceof DocumentFragment) {
        container.innerHTML = "";
        container.appendChild(result);
      }
      return;
    }
    container.innerHTML = `
    <div class="already-error">
      <p>${escapeHtml(shown)}</p>
      <button class="already-error-retry">${escapeHtml(retry)}</button>
    </div>`;
    container.querySelector(".already-error-retry")?.addEventListener("click", onRetry);
  }

  // src/ui/sticky.js
  var ALL_ON = { header: true, viewSelector: true, tagFilter: true };
  var ALL_OFF = { header: false, viewSelector: false, tagFilter: false };
  function resolveSticky(value) {
    if (value === false) return { ...ALL_OFF };
    if (value === true || value === void 0 || value === null || typeof value !== "object") {
      return { ...ALL_ON };
    }
    return {
      header: value.header !== false,
      viewSelector: value.viewSelector !== false,
      tagFilter: value.tagFilter !== false
    };
  }
  function applyStickyClasses(stickyConfig, headerContainer, selectorContainer, tagFilterContainer) {
    const containers = [
      [stickyConfig.header, headerContainer],
      [stickyConfig.viewSelector, selectorContainer],
      [stickyConfig.tagFilter, tagFilterContainer]
    ];
    for (const [enabled, container] of containers) {
      container.classList.toggle("already-sticky", enabled);
    }
  }
  function updateStickyOffsets(stickyConfig, headerContainer, selectorContainer, tagFilterContainer) {
    let offset = 0;
    if (stickyConfig.header && headerContainer.classList.contains("already-sticky")) {
      headerContainer.style.top = `${offset}px`;
      offset += headerContainer.offsetHeight;
    }
    if (stickyConfig.viewSelector && selectorContainer.classList.contains("already-sticky")) {
      selectorContainer.style.top = `${offset}px`;
      offset += selectorContainer.offsetHeight;
    }
    if (stickyConfig.tagFilter && tagFilterContainer.classList.contains("already-sticky")) {
      tagFilterContainer.style.top = `${offset}px`;
    }
  }

  // src/ui/tag-filter.js
  function createTagFilter(onFilterChange, config) {
    const selectedTags = /* @__PURE__ */ new Set();
    const clearLabel = config?.i18n?.clearFilter || "Clear";
    function render5(container, events) {
      const tagCounts = /* @__PURE__ */ new Map();
      for (const event of events) {
        for (const tag2 of compositeTags(event)) {
          if (!isCategoryTag(tag2)) continue;
          const label = tagLabel(tag2);
          tagCounts.set(label, (tagCounts.get(label) || 0) + 1);
        }
      }
      if (tagCounts.size === 0) {
        container.innerHTML = "";
        return;
      }
      const sortedTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]);
      const bar = document.createElement("div");
      bar.className = "already-tag-filter";
      for (const [label] of sortedTags) {
        const pill = document.createElement("button");
        pill.className = "already-tag-pill" + (selectedTags.has(label) ? " already-tag-pill--active" : "");
        pill.textContent = label;
        pill.addEventListener("click", () => {
          if (selectedTags.has(label)) {
            selectedTags.delete(label);
          } else {
            selectedTags.add(label);
          }
          render5(container, events);
          onFilterChange();
        });
        bar.appendChild(pill);
      }
      if (selectedTags.size > 0) {
        const clear = document.createElement("button");
        clear.className = "already-tag-clear";
        clear.textContent = clearLabel;
        clear.addEventListener("click", () => {
          selectedTags.clear();
          render5(container, events);
          onFilterChange();
        });
        bar.appendChild(clear);
      }
      container.innerHTML = "";
      container.appendChild(bar);
    }
    function getFilter() {
      if (selectedTags.size === 0) return null;
      return (event) => {
        for (const tag2 of compositeTags(event)) {
          if (!isCategoryTag(tag2)) continue;
          if (selectedTags.has(tagLabel(tag2))) return true;
        }
        return false;
      };
    }
    function getSelectedTags() {
      return new Set(selectedTags);
    }
    return { render: render5, getFilter, getSelectedTags };
  }

  // src/ui/view-selector.js
  var DEFAULT_VIEW_LABELS = {
    month: "Month",
    week: "Week",
    day: "Day",
    grid: "Grid",
    list: "List"
  };
  var SVG_NS = "http://www.w3.org/2000/svg";
  function createSvg() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("aria-hidden", "true");
    return svg;
  }
  function svgEl(tag2, attrs) {
    const e = document.createElementNS(SVG_NS, tag2);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  }
  var VIEW_ICONS = {
    month: () => {
      const svg = createSvg();
      svg.appendChild(
        svgEl("rect", { x: "1", y: "3", width: "14", height: "12", rx: "1" })
      );
      svg.appendChild(svgEl("line", { x1: "1", y1: "7", x2: "15", y2: "7" }));
      svg.appendChild(svgEl("line", { x1: "5.5", y1: "7", x2: "5.5", y2: "15" }));
      svg.appendChild(
        svgEl("line", { x1: "10.5", y1: "7", x2: "10.5", y2: "15" })
      );
      return svg;
    },
    week: () => {
      const svg = createSvg();
      svg.appendChild(
        svgEl("rect", { x: "1", y: "1", width: "3", height: "14", rx: "0.5" })
      );
      svg.appendChild(
        svgEl("rect", { x: "6.5", y: "1", width: "3", height: "14", rx: "0.5" })
      );
      svg.appendChild(
        svgEl("rect", { x: "12", y: "1", width: "3", height: "14", rx: "0.5" })
      );
      return svg;
    },
    day: () => {
      const svg = createSvg();
      svg.appendChild(
        svgEl("rect", { x: "3", y: "1", width: "10", height: "14", rx: "1" })
      );
      svg.appendChild(svgEl("line", { x1: "5.5", y1: "5", x2: "10.5", y2: "5" }));
      svg.appendChild(svgEl("line", { x1: "5.5", y1: "8", x2: "10.5", y2: "8" }));
      svg.appendChild(svgEl("line", { x1: "5.5", y1: "11", x2: "9", y2: "11" }));
      return svg;
    },
    grid: () => {
      const svg = createSvg();
      svg.appendChild(
        svgEl("rect", { x: "1", y: "1", width: "6", height: "6", rx: "1" })
      );
      svg.appendChild(
        svgEl("rect", { x: "9", y: "1", width: "6", height: "6", rx: "1" })
      );
      svg.appendChild(
        svgEl("rect", { x: "1", y: "9", width: "6", height: "6", rx: "1" })
      );
      svg.appendChild(
        svgEl("rect", { x: "9", y: "9", width: "6", height: "6", rx: "1" })
      );
      return svg;
    },
    list: () => {
      const svg = createSvg();
      svg.appendChild(svgEl("line", { x1: "1", y1: "3", x2: "15", y2: "3" }));
      svg.appendChild(svgEl("line", { x1: "1", y1: "8", x2: "15", y2: "8" }));
      svg.appendChild(svgEl("line", { x1: "1", y1: "13", x2: "15", y2: "13" }));
      return svg;
    }
  };
  function renderViewSelector(container, views, activeView, isMobile, config) {
    const i18n = config?.i18n || {};
    const viewLabels = { ...DEFAULT_VIEW_LABELS, ...i18n.viewLabels };
    const mobileHiddenViews = config?.mobileHiddenViews || ["week"];
    const known = views.filter((v) => VALID_VIEWS.includes(v));
    const filtered = isMobile ? known.filter((v) => !mobileHiddenViews.includes(v)) : known;
    const bar = document.createElement("div");
    bar.className = "already-view-selector";
    bar.setAttribute("role", "tablist");
    for (const view of filtered) {
      const tab = document.createElement("button");
      tab.className = "already-view-tab" + (view === activeView ? " already-view-tab--active" : "");
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", view === activeView ? "true" : "false");
      const iconFn = VIEW_ICONS[view];
      if (iconFn) tab.appendChild(iconFn());
      tab.appendChild(document.createTextNode(viewLabels[view] || view));
      tab.addEventListener("click", () => setView(view, config));
      bar.appendChild(tab);
    }
    container.innerHTML = "";
    container.appendChild(bar);
  }

  // src/util/ready-handshake.js
  function postReadyToParent(version) {
    postToParent({ type: "already:ready", version });
  }
  function postInteractionToParent() {
    postToParent({ type: "already:interaction" });
  }
  function postToParent(message) {
    if (typeof window === "undefined") return;
    if (window.parent === window) return;
    if (!document.referrer) return;
    let parentOrigin;
    try {
      parentOrigin = new URL(document.referrer).origin;
    } catch {
      return;
    }
    if (!parentOrigin || parentOrigin === "null") return;
    try {
      window.parent.postMessage(message, parentOrigin);
    } catch {
    }
  }

  // src/util/rsvp-transport.js
  function rsvpViaFetch(url, fetchImpl = globalThis.fetch) {
    return async function onRsvp(event, fields) {
      let res;
      try {
        res = await fetchImpl(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId: event.id, ...fields })
        });
      } catch (cause) {
        throw rsvpError("network_error", 0, cause);
      }
      let body = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      if (!res.ok) {
        const code = body && typeof body.error === "string" ? body.error : `http_${res.status}`;
        throw rsvpError(code, res.status);
      }
      if (!body || typeof body !== "object")
        throw rsvpError("bad_response", res.status);
      return body;
    };
  }
  function rsvpError(code, status, cause) {
    const err = new Error(`rsvp: ${code}`);
    err.code = code;
    err.status = status;
    if (cause) err.cause = cause;
    return err;
  }

  // src/util/throttle.js
  function makeThrottle({ thresholdMs, now }) {
    let lastAdmittedAt = -Infinity;
    return function tryAdmit() {
      const t = now();
      if (t - lastAdmittedAt < thresholdMs) return false;
      lastAdmittedAt = t;
      return true;
    };
  }

  // src/views/day.js
  function renderDayView(container, placement, timezone, currentDate, config, onDate) {
    config = config || {};
    const locale = config.locale;
    const i18n = config.i18n || {};
    const allDayLabel = i18n.allDay || "All Day";
    const noEventsLabel = i18n.noEventsThisDay || "No events this day.";
    const { byDay, sameDayParts } = placement;
    const day = createElement("div", "already-day");
    const nav = createElement("div", "already-day-nav");
    const show = (date) => {
      onDate?.(toDateKey(date));
      renderDayView(container, placement, timezone, date, config, onDate);
    };
    const prevBtn = createElement("button", "already-day-prev", {
      "aria-label": "Previous day"
    });
    prevBtn.textContent = "\u2039";
    prevBtn.addEventListener("click", () => {
      const prev = new Date(currentDate);
      prev.setDate(prev.getDate() - 1);
      show(prev);
    });
    nav.appendChild(prevBtn);
    const title = createElement("span", "already-day-title");
    title.textContent = formatDate(currentDate.toISOString(), timezone, locale);
    nav.appendChild(title);
    const nextBtn = createElement("button", "already-day-next", {
      "aria-label": "Next day"
    });
    nextBtn.textContent = "\u203A";
    nextBtn.addEventListener("click", () => {
      const next = new Date(currentDate);
      next.setDate(next.getDate() + 1);
      show(next);
    });
    nav.appendChild(nextBtn);
    day.appendChild(nav);
    const dayEvents = sortFeatured(byDay.get(toDateKey(currentDate)) || []);
    function renderRow(entry, isPart) {
      const item = createElement("div");
      applyEventClasses(item, entry, "already-day-event");
      if (isPart) item.classList.add("already-day-event--part");
      const timeEl = createElement("div", "already-day-event-time");
      timeEl.textContent = formatScheduleTime(entry, {
        sourceZoneFallback: timezone,
        locale,
        allDayLabel
      });
      item.appendChild(timeEl);
      const info = createElement("div", "already-day-event-info");
      const titleEl = createElement("div", "already-day-event-title");
      titleEl.textContent = entry.title;
      info.appendChild(titleEl);
      if (entry.location) {
        const loc = createElement("div", "already-day-event-location");
        loc.textContent = entry.location;
        info.appendChild(loc);
      }
      item.appendChild(info);
      const link2 = linkTitle(item, eventHref(entry), {
        titleSelector: ".already-day-event-title",
        linkClass: "already-day-event__link",
        fallbackText: eventLinkText(entry, config)
      });
      bindEventClick(link2, entry, "day", config);
      return item;
    }
    if (dayEvents.length === 0) {
      const empty = createElement("div", "already-day-empty");
      empty.textContent = noEventsLabel;
      day.appendChild(empty);
    } else {
      for (const event of dayEvents) {
        day.appendChild(renderRow(event, false));
        for (const part of sameDayParts.get(event) || []) {
          day.appendChild(renderRow(part, true));
        }
      }
    }
    container.innerHTML = "";
    container.appendChild(day);
  }

  // src/views/detail-entry.js
  var titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function renderEntryBody(container, event, config) {
    if (event.description?.trim()) {
      const desc = createElement("div", "already-detail-description");
      desc.innerHTML = renderDescription(event.description, config);
      container.appendChild(desc);
    }
    const attachments = (event.attachments || []).filter(
      (att) => isSafeLinkUrl(att.url, config)
    );
    if (attachments.length > 0) {
      const attachDiv = createElement("div", "already-detail-attachments");
      for (const att of attachments) {
        const a = createElement("a", "already-detail-attachment", {
          href: att.url,
          target: "_blank",
          rel: "noopener"
        });
        a.textContent = att.label;
        attachDiv.appendChild(a);
      }
      container.appendChild(attachDiv);
    }
    const urlTags = (event.tags || []).filter(isLinkTag);
    const allLinks = [
      ...event.links || [],
      ...urlTags.map((t) => ({ label: titleCase(t.key), url: t.value }))
    ].filter((link2) => isSafeLinkUrl(link2.url, config));
    if (allLinks.length > 0) {
      const linksDiv = createElement("div", "already-detail-links");
      for (const link2 of allLinks) {
        const a = createElement("a", "already-detail-link", {
          href: link2.url,
          target: "_blank",
          rel: "noopener"
        });
        a.textContent = link2.label;
        linksDiv.appendChild(a);
      }
      container.appendChild(linksDiv);
    }
    const rsvpRow = createElement("div", "already-detail-rsvp");
    if (appendRsvpControl(rsvpRow, event, config)) container.appendChild(rsvpRow);
  }

  // src/views/detail-parts.js
  var sameInstant = (a, b) => new Date(a).getTime() === new Date(b).getTime();
  function renderDetailParts(event, { timezone, locale, config, focusPartId } = {}) {
    const parts = partsOf(event);
    if (parts.length === 0) return null;
    const i18n = config?.i18n || {};
    const list2 = createElement("div", "already-detail-parts", {
      role: "group",
      "aria-label": i18n.compositeParts || "Schedule"
    });
    const dayOf = (part) => eventDayKey(part.start);
    const parentDay = eventDayKey(event.start);
    const needsDays = parts.some((part) => dayOf(part) !== parentDay);
    let lastDay = null;
    let pendingHeading = null;
    for (const part of parts) {
      const day = dayOf(part);
      if (needsDays && day !== lastDay) {
        const heading2 = createElement("div", "already-detail-parts-day", {
          role: "heading",
          "aria-level": "3"
        });
        heading2.textContent = formatDate(part.start, viewerTimeZone(), locale);
        pendingHeading = heading2;
        lastDay = day;
      }
      const item = createElement("div", "already-detail-part");
      if (part.id != null) item.dataset.eventId = part.id;
      if (focusPartId != null && part.id === focusPartId) {
        item.classList.add("already-detail-part--target");
        item.setAttribute("aria-current", "true");
      }
      const showTitle = Boolean(part.title) && !isSecondListing(part, event);
      const showTime = !(sameInstant(part.start, event.start) && sameInstant(part.end, event.end));
      if (showTime || showTitle) {
        const head = createElement("div", "already-detail-part-head");
        if (showTime) {
          const when = createElement("span", "already-detail-part-time");
          when.textContent = formatScheduleTime(part, {
            sourceZoneFallback: timezone,
            locale,
            allDayLabel: i18n.allDay || "All Day"
          });
          head.appendChild(when);
        }
        if (showTime && showTitle) head.append(" ");
        if (showTitle) {
          const title = createElement("span", "already-detail-part-title", {
            role: "heading",
            "aria-level": needsDays ? "4" : "3"
          });
          title.textContent = part.title;
          head.appendChild(title);
        }
        item.appendChild(head);
      }
      if (part.location && part.location !== event.location) {
        const loc = createElement("div", "already-detail-part-location");
        loc.textContent = part.location;
        item.appendChild(loc);
      }
      renderEntryBody(item, part, config);
      if (item.childNodes.length > 0) {
        if (pendingHeading) list2.appendChild(pendingHeading);
        pendingHeading = null;
        list2.appendChild(item);
      }
    }
    if (list2.querySelector(".already-detail-part") === null) return null;
    return list2;
  }

  // src/views/lightbox.js
  var currentClose = null;
  function openLightbox(allImages, startIndex, altText) {
    if (!allImages || allImages.length === 0) return;
    const images = [...allImages];
    if (currentClose) currentClose();
    const previousFocus = document.activeElement;
    const savedOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let current = (startIndex % images.length + images.length) % images.length;
    let counterEl = null;
    const overlay = createElement("div", "already-lightbox", {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Image viewer"
    });
    const img = document.createElement("img");
    img.className = "already-lightbox-img";
    img.src = images[current];
    img.alt = altText;
    img.setAttribute("tabindex", "0");
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Close image viewer");
    img.onerror = () => {
      images.splice(current, 1);
      if (images.length > 0) {
        goTo(current);
      } else {
        close();
      }
    };
    const closeBtn = createElement("button", "already-lightbox-close", {
      "aria-label": "Close"
    });
    closeBtn.textContent = "\xD7";
    function close() {
      if (currentClose !== close) return;
      document.removeEventListener("keydown", onKeydown);
      currentClose = null;
      document.body.style.overflow = savedOverflow;
      overlay.remove();
      if (previousFocus?.focus) previousFocus.focus();
    }
    function goTo(idx) {
      current = (idx + images.length) % images.length;
      img.src = images[current];
      if (counterEl) counterEl.textContent = `${current + 1} / ${images.length}`;
    }
    function onKeydown(e) {
      if (e.key === "Escape") {
        close();
        e.preventDefault();
        return;
      }
      if (e.key === "ArrowLeft") {
        goTo(current - 1);
        e.preventDefault();
        return;
      }
      if (e.key === "ArrowRight") {
        goTo(current + 1);
        e.preventDefault();
        return;
      }
      if (e.key === "Tab") {
        const focusable = overlay.querySelectorAll('button, [role="button"]');
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    }
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      close();
    });
    img.addEventListener("click", (e) => {
      e.stopPropagation();
      close();
    });
    overlay.addEventListener("click", close);
    document.addEventListener("keydown", onKeydown);
    currentClose = close;
    overlay.appendChild(closeBtn);
    overlay.appendChild(img);
    if (images.length > 1) {
      const prevBtn = createElement("button", "already-lightbox-prev", {
        "aria-label": "Previous image"
      });
      prevBtn.textContent = "\u2039";
      prevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        goTo(current - 1);
      });
      const nextBtn = createElement("button", "already-lightbox-next", {
        "aria-label": "Next image"
      });
      nextBtn.textContent = "\u203A";
      nextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        goTo(current + 1);
      });
      counterEl = createElement("div", "already-lightbox-counter");
      counterEl.textContent = `${current + 1} / ${images.length}`;
      overlay.appendChild(prevBtn);
      overlay.appendChild(nextBtn);
      overlay.appendChild(counterEl);
    }
    document.body.appendChild(overlay);
    closeBtn.focus();
  }

  // src/views/detail.js
  function renderGallery(images, altText) {
    const gallery = createElement("div", "already-detail-gallery");
    let loadedImages = [...images];
    let current = 0;
    let counter = null;
    const imgEl = document.createElement("img");
    imgEl.className = "already-detail-gallery-img";
    imgEl.src = images[0];
    imgEl.alt = altText;
    imgEl.setAttribute("loading", "lazy");
    imgEl.onerror = () => {
      const failed = loadedImages[current];
      loadedImages = loadedImages.filter((u) => u !== failed);
      if (loadedImages.length === 0) {
        gallery.closest(".already-detail-image")?.remove();
        return;
      }
      current = 0;
      imgEl.src = loadedImages[0];
      if (counter) counter.textContent = `1 / ${loadedImages.length}`;
    };
    gallery.appendChild(imgEl);
    const zoomBadge = createElement("div", "already-detail-gallery-zoom", {
      "aria-hidden": "true"
    });
    zoomBadge.textContent = "\u2315";
    gallery.appendChild(zoomBadge);
    imgEl.style.cursor = "zoom-in";
    imgEl.addEventListener("click", () => {
      openLightbox(loadedImages, current, altText);
    });
    if (images.length <= 1) return gallery;
    counter = createElement("div", "already-detail-gallery-counter");
    counter.textContent = `1 / ${images.length}`;
    gallery.appendChild(counter);
    const prevBtn = createElement("button", "already-detail-gallery-prev", {
      "aria-label": "Previous image"
    });
    prevBtn.textContent = "\u2039";
    gallery.appendChild(prevBtn);
    const nextBtn = createElement("button", "already-detail-gallery-next", {
      "aria-label": "Next image"
    });
    nextBtn.textContent = "\u203A";
    gallery.appendChild(nextBtn);
    function goTo(idx) {
      current = (idx + loadedImages.length) % loadedImages.length;
      imgEl.src = loadedImages[current];
      counter.textContent = `${current + 1} / ${loadedImages.length}`;
    }
    prevBtn.addEventListener("click", () => goTo(current - 1));
    nextBtn.addEventListener("click", () => goTo(current + 1));
    gallery.setAttribute("tabindex", "0");
    gallery.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        goTo(current - 1);
        e.preventDefault();
      }
      if (e.key === "ArrowRight") {
        goTo(current + 1);
        e.preventDefault();
      }
    });
    return gallery;
  }
  function renderDetailView(container, event, timezone, onBack, config, options2 = {}) {
    config = config || {};
    const locale = config.locale;
    const i18n = config.i18n || {};
    const backLabel = i18n.back || "\u2190 Back";
    const locationTemplate = config.locationLinkTemplate || "https://maps.google.com/?q={location}";
    const images = compositeImages(event);
    const hasImages = images.length > 0;
    const detail = createElement("div", "already-detail");
    const actions = createElement("div", "already-detail-actions");
    const backBtn = createElement("button", "already-detail-back");
    backBtn.textContent = backLabel;
    backBtn.addEventListener("click", onBack);
    actions.appendChild(backBtn);
    if (config.shareBase) {
      const shareBtn = createShareButton({
        className: "already-detail-share",
        label: i18n.share || "Share",
        copiedLabel: i18n.copied || "\u{1F4CB} Copied!",
        getTitle: () => event.title,
        getUrl: () => buildShareUrl(config.shareBase, { kind: "event", eventId: event.id })
      });
      actions.appendChild(shareBtn);
    }
    detail.appendChild(actions);
    const body = createElement(
      "div",
      hasImages ? "already-detail-body already-detail-body--has-image" : "already-detail-body"
    );
    if (hasImages) {
      const galleryCol = createElement("div", "already-detail-image");
      galleryCol.appendChild(renderGallery(images, event.title));
      body.appendChild(galleryCol);
    }
    const content = createElement("div", "already-detail-content");
    const titleEl = createElement("h2", "already-detail-title");
    if (event.website) {
      const link2 = createElement("a", "already-detail-title-link", {
        href: event.website,
        target: "_blank",
        rel: "noopener"
      });
      const text = createElement("span", "already-detail-title-text");
      text.textContent = event.title;
      link2.appendChild(text);
      const mark = createElement("span", "already-detail-title-mark", {
        "aria-hidden": "true"
      });
      mark.textContent = "\u2060\u2197";
      link2.appendChild(mark);
      titleEl.appendChild(link2);
    } else {
      titleEl.textContent = event.title;
    }
    content.appendChild(titleEl);
    const meta = createElement("div", "already-detail-meta");
    const dateStr = formatEventWhen(event, {
      sourceZoneFallback: timezone,
      locale,
      dateStyle: "full"
    });
    const dateDiv = createElement("div", "already-detail-date");
    dateDiv.textContent = dateStr;
    meta.appendChild(dateDiv);
    if (event.location) {
      const mapsUrl = locationTemplate.replaceAll(
        "{location}",
        encodeOrKeep(event.location)
      );
      const locDiv = createElement("div", "already-detail-location");
      const locLink = createElement("a", null, {
        href: mapsUrl,
        target: "_blank",
        rel: "noopener"
      });
      locLink.textContent = event.location;
      locDiv.appendChild(locLink);
      meta.appendChild(locDiv);
    }
    content.appendChild(meta);
    const tagsEl = createTagPills(
      event,
      "already-detail-tags",
      "already-detail-tag"
    );
    if (tagsEl) content.appendChild(tagsEl);
    renderEntryBody(content, event, config);
    const partsEl = renderDetailParts(event, {
      timezone,
      locale,
      config,
      focusPartId: options2.focusPartId
    });
    if (partsEl) content.appendChild(partsEl);
    body.appendChild(content);
    detail.appendChild(body);
    container.innerHTML = "";
    container.appendChild(detail);
    backBtn.focus();
    detail.querySelector(".already-detail-part--target")?.scrollIntoView?.({ block: "nearest" });
  }

  // src/views/grid.js
  function renderGridView(container, events, timezone, config) {
    config = config || {};
    const locale = config.locale;
    const theme = config._theme || THEME_DEFAULTS;
    events = sortFeaturedByDate(events);
    const grid = createElement("div", "already-grid");
    const renderCard = getLayout(theme.layout);
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const card = safeRenderCard(renderCard, event, {
        orientation: theme.orientation,
        imagePosition: theme.imagePosition,
        index: i,
        timezone,
        locale,
        config
      });
      decorateEventCard(card, event, "grid", config, { timezone });
      grid.appendChild(card);
    }
    container.innerHTML = "";
    container.appendChild(grid);
  }

  // src/views/list.js
  function renderListView(container, events, timezone, config) {
    config = config || {};
    const locale = config.locale;
    const theme = config._theme || THEME_DEFAULTS;
    const orientation = theme.layout === "compact" ? "vertical" : "horizontal";
    events = sortFeaturedByDate(events);
    const list2 = createElement("div", "already-list");
    const renderCard = getLayout(theme.layout);
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const card = safeRenderCard(renderCard, event, {
        orientation,
        imagePosition: theme.imagePosition,
        index: i,
        timezone,
        locale,
        config
      });
      decorateEventCard(card, event, "list", config, { timezone });
      list2.appendChild(card);
    }
    container.innerHTML = "";
    container.appendChild(list2);
  }

  // src/views/month.js
  function renderMonthView(container, placement, timezone, currentDate, config) {
    config = config || {};
    const locale = config.locale;
    const weekStartDay = config.weekStartDay || 0;
    const maxEventsPerDay = config.maxEventsPerDay || 3;
    const i18n = config.i18n || {};
    const moreEventsTemplate = i18n.moreEvents || "+{count} more";
    closeEventPopover(container.closest?.(".already") || container);
    const { byDay } = placement;
    const popoverRoot = container.closest?.(".already") || container;
    const dayViewEnabled = !config.views || config.views.includes("day");
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month, weekStartDay);
    const monthName = getMonthName(year, month, locale);
    const dayNames = getDayNames(locale, weekStartDay);
    const grid = createElement("div", "already-month");
    const nav = createElement("div", "already-month-nav");
    const prevBtn = createElement("button", "already-month-prev", {
      "aria-label": "Previous month"
    });
    prevBtn.textContent = "\u2039";
    prevBtn.addEventListener("click", () => {
      renderMonthView(
        container,
        placement,
        timezone,
        new Date(year, month - 1, 1),
        config
      );
    });
    nav.appendChild(prevBtn);
    const title = createElement("span", "already-month-title");
    title.textContent = monthName;
    nav.appendChild(title);
    const nextBtn = createElement("button", "already-month-next", {
      "aria-label": "Next month"
    });
    nextBtn.textContent = "\u203A";
    nextBtn.addEventListener("click", () => {
      renderMonthView(
        container,
        placement,
        timezone,
        new Date(year, month + 1, 1),
        config
      );
    });
    nav.appendChild(nextBtn);
    grid.appendChild(nav);
    const headerRow = createElement("div", "already-month-header", {
      role: "row"
    });
    for (const name of dayNames) {
      const cell = createElement("div", "already-month-dayname");
      cell.textContent = name;
      headerRow.appendChild(cell);
    }
    grid.appendChild(headerRow);
    const body = createElement("div", "already-month-body", { role: "grid" });
    let row = createElement("div", "already-month-row", { role: "row" });
    for (let i = 0; i < firstDay; i++) {
      row.appendChild(
        createElement("div", "already-month-cell already-month-cell--empty", {
          role: "gridcell"
        })
      );
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(year, month, d);
      const dayEvents = sortFeatured(byDay.get(toDateKey(cellDate)) || []);
      const today = isToday(cellDate);
      const cell = createElement("div", null, { role: "gridcell" });
      cell.className = "already-month-cell" + (today ? " already-month-cell--today" : "") + (dayEvents.length ? " already-month-cell--has-events" : "");
      const dayNum = createElement("div", "already-month-day");
      dayNum.textContent = d;
      cell.appendChild(dayNum);
      cell.addEventListener("click", (e) => {
        if (e.target.closest?.(".already-month-chip")) return;
        if (!dayViewEnabled) return;
        setDayView(toDateKey(cellDate), config);
      });
      for (const event of dayEvents.slice(0, maxEventsPerDay)) {
        const chip = eventAnchor(
          eventHref(event),
          "already-month-chip" + (event.featured ? " already-month-chip--featured" : "")
        );
        fillEventAnchor(chip, event.title, eventLinkText(event, config));
        bindEventClick(chip, event, "month", config);
        bindEventPopover(chip, event, popoverRoot, config, "month", timezone);
        cell.appendChild(chip);
      }
      if (dayEvents.length > maxEventsPerDay) {
        const more = createElement("div", "already-month-more");
        more.textContent = moreEventsTemplate.replaceAll(
          "{count}",
          dayEvents.length - maxEventsPerDay
        );
        cell.appendChild(more);
      }
      row.appendChild(cell);
      if ((firstDay + d) % 7 === 0) {
        body.appendChild(row);
        row = createElement("div", "already-month-row", { role: "row" });
      }
    }
    const remaining = (firstDay + daysInMonth) % 7;
    if (remaining > 0) {
      for (let i = remaining; i < 7; i++) {
        row.appendChild(
          createElement("div", "already-month-cell already-month-cell--empty", {
            role: "gridcell"
          })
        );
      }
      body.appendChild(row);
    }
    grid.appendChild(body);
    container.innerHTML = "";
    container.appendChild(grid);
  }

  // src/views/placement.js
  function placeByDay(events, dayKeyOf) {
    const byDay = /* @__PURE__ */ new Map();
    const sameDayParts = /* @__PURE__ */ new Map();
    const elsewhere = [];
    const itemsOn = (day) => {
      let items = byDay.get(day);
      if (!items) {
        items = [];
        byDay.set(day, items);
      }
      return items;
    };
    for (const event of events) {
      const day = dayKeyOf(event.start);
      if (day === "") continue;
      itemsOn(day).push(event);
      const folded = [];
      for (const part of partsOf(event)) {
        const partDay = dayKeyOf(part.start);
        if (partDay === "") continue;
        if (partDay !== day) elsewhere.push({ part, day: partDay });
        else if (!isSecondListing(part, event)) folded.push(part);
      }
      if (folded.length > 0) sameDayParts.set(event, folded);
    }
    for (const { part, day } of elsewhere) {
      const items = itemsOn(day);
      const when = startOrder(part);
      const later = items.findIndex((item) => startOrder(item) > when);
      items.splice(later === -1 ? items.length : later, 0, part);
    }
    return { byDay, sameDayParts };
  }

  // src/views/week.js
  function renderWeekView(container, placement, timezone, currentDate, config) {
    config = config || {};
    const locale = config.locale;
    const weekStartDay = config.weekStartDay || 0;
    const dates = getWeekDates(currentDate, weekStartDay);
    const { byDay } = placement;
    const popoverRoot = container.closest?.(".already") || container;
    closeEventPopover(popoverRoot);
    const dayViewEnabled = !config.views || config.views.includes("day");
    const week = createElement("div", "already-week");
    const nav = createElement("div", "already-week-nav");
    const startLabel = formatDateShort(dates[0].toISOString(), timezone, locale);
    const endLabel = formatDateShort(dates[6].toISOString(), timezone, locale);
    const prevBtn = createElement("button", "already-week-prev", {
      "aria-label": "Previous week"
    });
    prevBtn.textContent = "\u2039";
    prevBtn.addEventListener("click", () => {
      const prev = new Date(currentDate);
      prev.setDate(prev.getDate() - 7);
      renderWeekView(container, placement, timezone, prev, config);
    });
    nav.appendChild(prevBtn);
    const title = createElement("span", "already-week-title");
    title.textContent = `${startLabel} \u2013 ${endLabel}`;
    nav.appendChild(title);
    const nextBtn = createElement("button", "already-week-next", {
      "aria-label": "Next week"
    });
    nextBtn.textContent = "\u203A";
    nextBtn.addEventListener("click", () => {
      const next = new Date(currentDate);
      next.setDate(next.getDate() + 7);
      renderWeekView(container, placement, timezone, next, config);
    });
    nav.appendChild(nextBtn);
    week.appendChild(nav);
    const columns = createElement("div", "already-week-columns");
    const dayFmt = new Intl.DateTimeFormat(locale || "en-US", {
      weekday: "short"
    });
    for (const date of dates) {
      const col = createElement(
        "div",
        `already-week-col${isToday(date) ? " already-week-col--today" : ""}`
      );
      const header = createElement("div", "already-week-col-header");
      const dayName = dayFmt.format(date);
      const dayNameEl = createElement("span", "already-week-dayname");
      dayNameEl.textContent = dayName;
      header.appendChild(dayNameEl);
      const dayNumEl = createElement("span", "already-week-daynum");
      dayNumEl.textContent = date.getDate();
      header.appendChild(dayNumEl);
      col.appendChild(header);
      const dayEvents = sortFeatured(byDay.get(toDateKey(date)) || []);
      for (const event of dayEvents) {
        const block2 = eventAnchor(
          eventHref(event),
          "already-week-event" + (event.featured ? " already-week-event--featured" : "")
        );
        fillEventAnchor(block2, event.title, eventLinkText(event, config));
        bindEventClick(block2, event, "week", config);
        bindEventPopover(block2, event, popoverRoot, config, "week", timezone);
        col.appendChild(block2);
      }
      col.addEventListener("click", (e) => {
        if (e.target.closest?.(".already-week-event")) return;
        if (!dayViewEnabled) return;
        setDayView(toDateKey(date), config);
      });
      columns.appendChild(col);
    }
    week.appendChild(columns);
    container.innerHTML = "";
    container.appendChild(week);
  }

  // src/already-cal.js
  var DEFAULTS = {
    defaultView: "month",
    showPastEvents: false,
    views: ["month", "week", "day", "grid", "list"],
    theme: {},
    locale: null,
    // defaults to navigator.language || 'en-US' at runtime
    weekStartDay: 0,
    // 0=Sunday, 1=Monday, etc.
    storageKeyPrefix: "already",
    mobileBreakpoint: 768,
    mobileDefaultView: "list",
    mobileHiddenViews: ["week"],
    maxEventsPerDay: 3,
    locationLinkTemplate: "https://maps.google.com/?q={location}",
    ...CONTENT_DEFAULTS,
    sanitization: null,
    // null = use defaults in description.js
    eventFilter: null,
    eventTransform: null,
    onEventClick: null,
    onViewChange: null,
    onError: null,
    onDataLoad: null,
    // Native RSVP: the view-wide switch and the host's submit function. Flat
    // keys on purpose: init merges one level deep, so a nested object a host
    // passed would replace the whole default.
    rsvpAllEvents: false,
    onRsvp: null,
    // async (event, { name, email, partySize, website }) => ({ partySize })
    showHeader: true,
    headerTitle: null,
    // override calendar name
    headerDescription: null,
    // override calendar description
    headerIcon: null,
    // URL to icon/logo image
    subscribeUrl: null,
    // auto-generated from google.calendarId if not set
    shareUrl: null,
    // canonical page URL to share; falls back to current page URL
    renderEmpty: null,
    renderLoading: null,
    renderError: null,
    i18n: {},
    initialEvent: null,
    sticky: true,
    pageSize: 10
  };
  var I18N_DEFAULTS = {
    viewLabels: {
      month: "Month",
      week: "Week",
      day: "Day",
      grid: "Grid",
      list: "List"
    },
    noUpcomingEvents: "No upcoming events.",
    showPastEvents: "Show past events",
    hidePastEvents: "Hide past events",
    couldNotLoad: "Could not load events.",
    eventNotFound: "Event not found.",
    retry: "Retry",
    allDay: "All Day",
    noEventsThisDay: "No events this day.",
    back: "\u2190 Back",
    moreEvents: "+{count} more",
    moreParts: "+{count} more",
    compositeParts: "Schedule",
    subscribe: "Subscribe",
    subscribeApple: "Apple Calendar",
    subscribeGoogle: "Google Calendar",
    subscribeOutlook: "Outlook",
    subscribeCopy: "Copy iCal link",
    share: "Share",
    copied: "\u{1F4CB} Copied!",
    clearFilter: "Clear",
    loadMore: "Load more",
    showEarlier: "Show earlier",
    rsvp: "RSVP",
    rsvpFor: "RSVP for {title}",
    details: "Details",
    openEvent: "Open event",
    rsvpName: "Name",
    rsvpEmail: "Email",
    rsvpPartySize: "How many are coming?",
    rsvpSubmit: "RSVP",
    rsvpCancel: "Cancel",
    rsvpDone: "You're on the list: {count} going",
    rsvpInvalid: "Check your name, email and party size.",
    rsvpStarted: "This event has already started.",
    rsvpClosed: "This event is not taking RSVPs.",
    rsvpFailed: "Could not save your RSVP. Try again."
  };
  function registerLayout(name, renderFn) {
    register("layout", name, renderFn);
  }
  function registerTheme(name, bundle) {
    if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) {
      throw new Error(`registerTheme("${name}"): bundle must be a plain object`);
    }
    const hasLayoutFn = typeof bundle.layout === "function";
    register("theme", name, bundle);
    if (hasLayoutFn) {
      register("layout", name, bundle.layout);
      register("theme", name, { ...bundle, layout: name });
    }
    addThemeName(name);
    THEMES = buildThemesSnapshot();
  }
  var SNAPSHOT_OPTIONAL_KEYS = ["defaults", "constraints", "overrides"];
  function buildThemesSnapshot() {
    const result = {};
    for (const name of getThemeNames()) {
      const bundle = getTheme(name);
      if (!bundle) continue;
      const copy = { layout: bundle.layout };
      for (const key of SNAPSHOT_OPTIONAL_KEYS) {
        if (bundle[key]) {
          copy[key] = Object.freeze({ ...bundle[key] });
        }
      }
      result[name] = Object.freeze(copy);
    }
    return Object.freeze(result);
  }
  var THEMES = buildThemesSnapshot();
  var _instance = null;
  function setConfig(config) {
    if (!_instance) {
      console.warn(
        "already-cal: setConfig() called but no instance exists. Call init() first."
      );
      return;
    }
    _instance.setConfig(config);
  }
  function init(userConfig) {
    const config = { ...DEFAULTS, ...userConfig };
    config.i18n = { ...I18N_DEFAULTS, ...config.i18n };
    if (config.i18n.viewLabels) {
      config.i18n.viewLabels = {
        ...I18N_DEFAULTS.viewLabels,
        ...userConfig?.i18n?.viewLabels
      };
    }
    config.locale = config.locale || typeof navigator !== "undefined" && navigator.language || "en-US";
    config.pageSize = Number.isFinite(config.pageSize) && config.pageSize > 0 ? config.pageSize : DEFAULTS.pageSize;
    config.shareBase = config.shareUrl ?? window.location.href;
    const el = typeof config.el === "string" ? document.querySelector(config.el) : config.el;
    if (!el) {
      console.error("already-cal: Element not found:", config.el);
      return;
    }
    let themeResult;
    try {
      themeResult = applyTheme(el, config.theme, []);
    } catch (err) {
      el.classList.add("already");
      el.innerHTML = "";
      const errorDiv = document.createElement("div");
      errorDiv.className = "already-error";
      const p = document.createElement("p");
      p.textContent = err.message?.startsWith("already-cal:") ? err.message : "Could not initialize calendar. Check the browser console for details.";
      errorDiv.appendChild(p);
      el.appendChild(errorDiv);
      throw err;
    }
    config._theme = themeResult;
    el.classList.add("already");
    const headerContainer = document.createElement("div");
    headerContainer.className = "already-header-container";
    const selectorContainer = document.createElement("div");
    selectorContainer.className = "already-selector-container";
    const tagFilterContainer = document.createElement("div");
    tagFilterContainer.className = "already-tag-filter-container";
    const viewContainer = document.createElement("div");
    viewContainer.className = "already-view-container";
    viewContainer.setAttribute("aria-live", "polite");
    const toggleContainer = document.createElement("div");
    toggleContainer.className = "already-toggle-container";
    const paginationTopContainer = document.createElement("div");
    paginationTopContainer.className = "already-pagination-top";
    const paginationBottomContainer = document.createElement("div");
    paginationBottomContainer.className = "already-pagination-bottom";
    el.innerHTML = "";
    el.appendChild(headerContainer);
    el.appendChild(selectorContainer);
    el.appendChild(tagFilterContainer);
    el.appendChild(paginationTopContainer);
    el.appendChild(viewContainer);
    el.appendChild(paginationBottomContainer);
    el.appendChild(toggleContainer);
    const stickyConfig = resolveSticky(config.sticky);
    applyStickyClasses(
      stickyConfig,
      headerContainer,
      selectorContainer,
      tagFilterContainer
    );
    let destroyed = false;
    let calendar = null;
    let composition = null;
    let showPast = config.showPastEvents;
    const currentDate = /* @__PURE__ */ new Date();
    let lastView = null;
    let lastDate;
    let lastViewState = null;
    config.getShareState = () => ({ view: lastView });
    let paginationState = { futureCount: 0, pastCount: 0 };
    const tagFilter = createTagFilter(() => {
      paginationState = { futureCount: 0, pastCount: 0 };
      if (lastViewState) renderView(lastViewState);
    }, config);
    const isMobile = () => window.innerWidth < config.mobileBreakpoint;
    const startView = () => isMobile() && config.mobileDefaultView || savedOrDefaultView(config.defaultView, config.views, config);
    let originalMeta = null;
    function captureOriginalMeta() {
      originalMeta = {};
      for (const prop of ["og:title", "og:description", "og:image", "og:url"]) {
        const metaEl = document.querySelector(`meta[property="${prop}"]`);
        originalMeta[prop] = metaEl ? metaEl.getAttribute("content") : null;
      }
    }
    function setMetaTag(property, content) {
      let metaEl = document.querySelector(`meta[property="${property}"]`);
      if (!metaEl) {
        metaEl = document.createElement("meta");
        metaEl.setAttribute("property", property);
        document.head.appendChild(metaEl);
      }
      metaEl.setAttribute("content", content);
    }
    function setEventMeta(event) {
      const calendarTz = calendar?.timezone || "UTC";
      const sourceTz = resolveTimeZone(event._sourceTimeZone, calendarTz);
      const dateStr = formatDateRange(event.start, event.end, {
        allDay: event.allDay,
        timeZone: sourceTz,
        locale: config.locale,
        dateStyle: "full"
      });
      const abbrev = event.allDay ? "" : zoneAbbrev(event.start, sourceTz, config.locale);
      const whenStr = abbrev ? `${dateStr} ${abbrev}` : dateStr;
      const descParts = [whenStr];
      if (event.location) descParts.push(event.location);
      setMetaTag("og:title", event.title);
      setMetaTag("og:description", descParts.join(" \xB7 "));
      const image = compositeLeadImage(event);
      if (image) setMetaTag("og:image", image);
      setMetaTag("og:url", window.location.href);
    }
    function restoreOriginalMeta() {
      if (!originalMeta) return;
      for (const [prop, content] of Object.entries(originalMeta)) {
        if (content === null) {
          const metaEl = document.querySelector(`meta[property="${prop}"]`);
          if (metaEl) metaEl.remove();
        } else {
          setMetaTag(prop, content);
        }
      }
    }
    function getFilteredEvents() {
      if (!composition) return [];
      if (showPast) return composition.events;
      return composition.events.filter((e) => !isPast(e.end || e.start));
    }
    function hasPastEvents() {
      if (!composition) return false;
      return composition.events.some((e) => isPast(e.end || e.start));
    }
    function makePaginationCallbacks(viewState) {
      return {
        onShowEarlier: () => {
          paginationState = {
            ...paginationState,
            pastCount: paginationState.pastCount + config.pageSize
          };
          renderView(viewState);
        },
        onLoadMore: () => {
          const anchorEl = viewContainer.querySelector(
            ".already-card:last-child"
          );
          const anchorOffset = anchorEl ? anchorEl.getBoundingClientRect().top : null;
          paginationState = {
            ...paginationState,
            futureCount: paginationState.futureCount + config.pageSize
          };
          renderView(viewState);
          if (anchorEl && anchorOffset !== null) {
            const newAnchor = viewContainer.querySelector(
              `[data-event-id="${CSS.escape(anchorEl.dataset.eventId)}"]`
            );
            if (newAnchor) {
              window.scrollTo(
                0,
                window.scrollY + (newAnchor.getBoundingClientRect().top - anchorOffset)
              );
            }
          }
        }
      };
    }
    function calendarTarget() {
      if (lastView) return { view: lastView, date: lastDate };
      const named = parseHash();
      if (named && named.view !== "detail") return named;
      return { view: startView() };
    }
    function leaveEvent() {
      const target = calendarTarget();
      const before = window.location.hash;
      if (target.date) setDayView(target.date, config);
      else setView(target.view, config);
      if (window.location.hash === before) renderView(target);
    }
    function renderView(viewState) {
      closeEventPopover(el);
      const found = viewState.view === "detail" ? composition?.lookup(viewState.eventId) ?? null : null;
      if (found && config.onEventClick) {
        const result = config.onEventClick(found.part ?? found.event, "detail");
        if (result === false) {
          if (!lastViewState) renderView(calendarTarget());
          return;
        }
      }
      viewContainer.querySelector(".already-detail-share")?.destroy?.();
      headerContainer.querySelector(".already-header-share")?.toggleAttribute("hidden", viewState.view === "detail");
      lastViewState = viewState;
      const allEvents = getFilteredEvents();
      const timezone = calendar?.timezone || "UTC";
      if (viewState.view !== "detail") {
        tagFilter.render(tagFilterContainer, allEvents);
      } else {
        tagFilterContainer.innerHTML = "";
      }
      const tagFilterFn = tagFilter.getFilter();
      const events = tagFilterFn ? allEvents.filter(tagFilterFn) : allEvents;
      if (viewState.view !== "detail") {
        restoreOriginalMeta();
      }
      if (viewState.view !== "detail" && lastView !== viewState.view) {
        paginationState = { futureCount: 0, pastCount: 0 };
        if (config.onViewChange) {
          config.onViewChange(viewState.view, lastView);
        }
      }
      if (viewState.view !== "detail") {
        renderViewSelector(
          selectorContainer,
          config.views,
          viewState.view,
          isMobile(),
          config
        );
        lastView = viewState.view;
        lastDate = viewState.view === "day" ? viewState.date : void 0;
      }
      updateStickyOffsets(
        stickyConfig,
        headerContainer,
        selectorContainer,
        tagFilterContainer
      );
      paginationTopContainer.innerHTML = "";
      paginationBottomContainer.innerHTML = "";
      const dayPlacement = () => placeByDay(events, eventDayKey);
      switch (viewState.view) {
        case "month":
          renderMonthView(
            viewContainer,
            dayPlacement(),
            timezone,
            currentDate,
            config
          );
          break;
        case "week":
          renderWeekView(
            viewContainer,
            dayPlacement(),
            timezone,
            currentDate,
            config
          );
          break;
        case "day": {
          const dayDate = viewState.date ? parseDateKey(viewState.date) : currentDate;
          renderDayView(
            viewContainer,
            dayPlacement(),
            timezone,
            dayDate,
            config,
            (date) => {
              lastDate = date;
              lastViewState = { view: "day", date };
            }
          );
          break;
        }
        case "grid": {
          const paginated = paginateEvents(
            events,
            showPast,
            config.pageSize,
            paginationState
          );
          renderGridView(viewContainer, paginated.visible, timezone, config);
          renderPaginationButtons(
            paginationTopContainer,
            paginationBottomContainer,
            paginated,
            config.i18n,
            makePaginationCallbacks(viewState)
          );
          break;
        }
        case "list": {
          const paginated = paginateEvents(
            events,
            showPast,
            config.pageSize,
            paginationState
          );
          renderListView(viewContainer, paginated.visible, timezone, config);
          renderPaginationButtons(
            paginationTopContainer,
            paginationBottomContainer,
            paginated,
            config.i18n,
            makePaginationCallbacks(viewState)
          );
          break;
        }
        case "detail": {
          if (found) {
            const { event, part } = found;
            setEventMeta(event);
            selectorContainer.innerHTML = "";
            renderDetailView(viewContainer, event, timezone, leaveEvent, config, {
              focusPartId: part?.id
            });
          } else {
            renderError(
              viewContainer,
              config.i18n.eventNotFound,
              leaveEvent,
              config,
              config.i18n.eventNotFound
            );
          }
          return;
        }
      }
      if (hasPastEvents()) {
        renderPastToggle(
          toggleContainer,
          showPast,
          () => {
            showPast = !showPast;
            paginationState = { futureCount: 0, pastCount: 0 };
            renderView(viewState);
          },
          config
        );
      } else {
        toggleContainer.innerHTML = "";
      }
      if (events.length === 0 && viewState.view !== "detail") {
        renderEmpty(
          viewContainer,
          hasPastEvents(),
          () => {
            showPast = true;
            renderView(viewState);
          },
          config
        );
      }
    }
    let removeHashListener = null;
    let removeHrefRefresh = null;
    let interactionCleanup = null;
    async function start() {
      captureOriginalMeta();
      renderLoading(viewContainer, config);
      try {
        const data = await loadData(config);
        if (destroyed) return;
        if (config.onDataLoad) {
          config.onDataLoad(data);
        }
        calendar = data.calendar;
        composition = composeEvents(data.events, {
          timeZone: data.calendar?.timezone
        });
      } catch (err) {
        if (destroyed) return;
        console.error("already-cal:", err);
        if (config.onError) {
          config.onError(err);
        }
        renderError(viewContainer, err.message, start, config);
        return;
      }
      renderHeader(headerContainer, calendar, config);
      const initial = getInitialView(config.defaultView, config.views, config);
      if (isMobile() && !config.initialEvent && !parseHash()) {
        initial.view = startView();
      }
      renderView(initial);
      removeHashListener = onHashChange((viewState) => {
        renderView(viewState);
      });
      removeHrefRefresh = keepEventHrefsCurrent(el);
      postReadyToParent(
        true ? "0.16.0" : "unknown"
      );
      if (window.parent !== window && document.referrer) {
        const tryAdmitInteraction = makeThrottle({
          thresholdMs: 2e3,
          now: () => performance.now()
        });
        const handleInteraction = () => {
          if (destroyed) return;
          if (!tryAdmitInteraction()) return;
          postInteractionToParent();
        };
        el.addEventListener("click", handleInteraction);
        el.addEventListener("wheel", handleInteraction, { passive: true });
        el.addEventListener("touchstart", handleInteraction, { passive: true });
        el.addEventListener("keydown", handleInteraction);
        interactionCleanup = () => {
          el.removeEventListener("click", handleInteraction);
          el.removeEventListener("wheel", handleInteraction);
          el.removeEventListener("touchstart", handleInteraction);
          el.removeEventListener("keydown", handleInteraction);
        };
      }
    }
    function setConfig2(newConfig) {
      if (destroyed) return;
      if (!newConfig || typeof newConfig !== "object") {
        console.warn(
          "already-cal: setConfig() expects a plain object, got:",
          typeof newConfig
        );
        return;
      }
      let needsRerender = false;
      if (newConfig.theme !== void 0) {
        try {
          const prev = config._theme;
          const newThemeResult = applyTheme(
            el,
            newConfig.theme,
            themeResult.overrideKeys
          );
          if (newThemeResult.layout !== prev.layout || newThemeResult.orientation !== prev.orientation || newThemeResult.imagePosition !== prev.imagePosition) {
            needsRerender = true;
          }
          themeResult = newThemeResult;
          config._theme = newThemeResult;
        } catch (err) {
          console.error("already-cal: theme update failed:", err);
        }
      }
      if (newConfig.views !== void 0) {
        const views = Array.isArray(newConfig.views) ? newConfig.views.filter((v) => VALID_VIEWS.includes(v)) : [];
        if (views.length > 0) {
          config.views = views;
          needsRerender = true;
        } else {
          console.warn(
            "already-cal: views must be an array with at least one known view, got:",
            newConfig.views
          );
        }
      }
      if (newConfig.showPastEvents !== void 0) {
        showPast = newConfig.showPastEvents;
        needsRerender = true;
      }
      if (newConfig.pageSize !== void 0) {
        if (Number.isFinite(newConfig.pageSize) && newConfig.pageSize > 0) {
          config.pageSize = newConfig.pageSize;
          needsRerender = true;
        } else {
          console.warn(
            "already-cal: invalid pageSize ignored:",
            newConfig.pageSize
          );
        }
      }
      if (newConfig.defaultView !== void 0) {
        if (config.views.includes(newConfig.defaultView)) {
          config.defaultView = newConfig.defaultView;
          if (lastViewState && lastViewState.view !== "detail") {
            lastViewState = { ...lastViewState, view: newConfig.defaultView };
          }
          needsRerender = true;
        } else {
          console.warn(
            "already-cal: invalid defaultView ignored:",
            newConfig.defaultView
          );
        }
      }
      if (needsRerender && composition && lastViewState) {
        paginationState = { futureCount: 0, pastCount: 0 };
        renderView(lastViewState);
      }
    }
    function handleResize() {
      updateStickyOffsets(
        stickyConfig,
        headerContainer,
        selectorContainer,
        tagFilterContainer
      );
    }
    function handleMessage(event) {
      if ((event.source === window.parent || event.source === window) && event.data && typeof event.data === "object" && !Array.isArray(event.data) && event.data.type === "already:config" && event.data.config && typeof event.data.config === "object" && !Array.isArray(event.data.config)) {
        instance.setConfig(event.data.config);
      }
    }
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("message", handleMessage);
      if (removeHashListener) removeHashListener();
      if (removeHrefRefresh) removeHrefRefresh();
      if (interactionCleanup) interactionCleanup();
      closeEventPopover(el);
      headerContainer.querySelector(".already-header-share")?.destroy?.();
      headerContainer.querySelector(".already-subscribe-menu")?.destroy?.();
      viewContainer.querySelector(".already-detail-share")?.destroy?.();
      el.innerHTML = "";
      el.classList.remove("already");
      for (const attr of ["layout", "orientation", "imagePosition", "palette"]) {
        delete el.dataset[attr];
      }
      for (const prop of themeResult.overrideKeys) {
        el.style.removeProperty(prop);
      }
      if (_instance === instance) {
        _instance = null;
      }
    }
    const instance = { setConfig: setConfig2, destroy };
    start();
    window.addEventListener("resize", handleResize);
    window.addEventListener("message", handleMessage);
    _instance = instance;
    return instance;
  }
  function autoInit() {
    const elements = document.querySelectorAll("[data-already-cal]");
    for (const el of elements) {
      const config = { el };
      const dataset = el.dataset;
      if (dataset.calendarId || dataset.apiKey) {
        config.google = {};
        if (dataset.calendarId) config.google.calendarId = dataset.calendarId;
        if (dataset.apiKey) config.google.apiKey = dataset.apiKey;
        if (dataset.maxResults)
          config.google.maxResults = parseInt(dataset.maxResults, 10);
      }
      if (dataset.fetchUrl) config.fetchUrl = dataset.fetchUrl;
      if (dataset.shareUrl) config.shareUrl = dataset.shareUrl;
      if (dataset.defaultView) config.defaultView = dataset.defaultView;
      if (dataset.locale) config.locale = dataset.locale;
      if (dataset.weekStartDay)
        config.weekStartDay = parseInt(dataset.weekStartDay, 10);
      if (dataset.storageKeyPrefix)
        config.storageKeyPrefix = dataset.storageKeyPrefix;
      if (dataset.mobileBreakpoint)
        config.mobileBreakpoint = parseInt(dataset.mobileBreakpoint, 10);
      if (dataset.mobileDefaultView)
        config.mobileDefaultView = dataset.mobileDefaultView;
      if (dataset.maxEventsPerDay)
        config.maxEventsPerDay = parseInt(dataset.maxEventsPerDay, 10);
      if (dataset.locationLinkTemplate)
        config.locationLinkTemplate = dataset.locationLinkTemplate;
      if (dataset.showPastEvents !== void 0)
        config.showPastEvents = dataset.showPastEvents === "true";
      const theme = {};
      let hasTheme = false;
      for (const [key, value] of Object.entries(dataset)) {
        if (key.startsWith("theme") && key.length > 5) {
          const themeProp = key.charAt(5).toLowerCase() + key.slice(6);
          theme[themeProp] = value;
          hasTheme = true;
        }
      }
      if (hasTheme) config.theme = theme;
      if (dataset.views) {
        config.views = dataset.views.split(",").map((v) => v.trim());
      }
      if (dataset.mobileHiddenViews) {
        config.mobileHiddenViews = dataset.mobileHiddenViews.split(",").map((v) => v.trim());
      }
      init(config);
    }
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", autoInit);
    } else {
      Promise.resolve().then(autoInit);
    }
  }
  return __toCommonJS(already_cal_exports);
})();
//# sourceMappingURL=already-cal.js.map
