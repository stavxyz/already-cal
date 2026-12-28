import { encodeOrKeep } from "./util/encode.js";
import { EVENT_PATH_RE } from "./util/event-path.js";

export const VALID_VIEWS = ["month", "week", "day", "grid", "list"];

function storageKey(config) {
  const prefix = config?.storageKeyPrefix || "already";
  return `${prefix}-view`;
}

/**
 * The id an event hash carries, percent-decoded as eventHref encoded it. A
 * malformed escape (a bare `%` in a hash a visitor typed or a host built
 * without encoding) is kept as written, which is what every version before
 * the encoder read.
 */
function decodeHashId(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** The route a hash fragment (without its `#`) names, or null. */
function routeFromHash(hash) {
  // #event/abc123. An empty argument is no route, as eventHref treats an
  // empty id; the same holds for #day/ below.
  if (hash.startsWith("event/") && hash.length > 6) {
    return { view: "detail", eventId: decodeHashId(hash.slice(6)) };
  }

  // #day/2026-04-04
  if (hash.startsWith("day/") && hash.length > 4) {
    return { view: "day", date: hash.slice(4) };
  }

  // #month, #week, #grid, #list, #day
  if (VALID_VIEWS.includes(hash)) {
    return { view: hash };
  }

  return null;
}

/**
 * The event the URL path names (/event/<id>, served by a host's routing),
 * or null. EVENT_PATH_RE is shared with share-url.js's collapse so parse +
 * collapse stay inverses.
 */
function routeFromPath() {
  const pathMatch = window.location.pathname.match(EVENT_PATH_RE);
  if (!pathMatch) return null;
  try {
    return { view: "detail", eventId: decodeURIComponent(pathMatch[1]) };
  } catch {
    // A malformed escape in the path (/event/%E0%A4%A) is no route; letting
    // it throw would take the whole first render down with it.
    return null;
  }
}

/**
 * Parse the current URL hash or path into a view state object. The hash is
 * read before the path: every route the widget writes is a hash and the path
 * never changes, so on a page served at an event deep link the path may
 * supply the route only when the hash names none, or Back and the other
 * events' links could never leave that event.
 */
export function parseHash() {
  const hash = window.location.hash.slice(1); // remove #
  return routeFromHash(hash) ?? routeFromPath();
}

// A browser that blocks a site's storage, or a sandboxed frame, throws on any
// use of it. The view is then not remembered.
//
// sessionStorage, so that a visitor's choice ends with the tab: keeping it on
// their device for longer can need their consent.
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
    // Not remembered.
  }
}

// Versions before 0.16.0 kept the view in localStorage, which never expires.
function forgetOldSaved(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so an old entry cannot be reached.
  }
}

/** The view to open on when neither the host nor the URL names one. */
export function savedOrDefaultView(defaultView, enabledViews, config) {
  const saved = readSaved(storageKey(config));
  if (saved && enabledViews.includes(saved)) return saved;
  return defaultView || "month";
}

/** Determine the initial view from config, URL, or sessionStorage. */
export function getInitialView(defaultView, enabledViews, config) {
  forgetOldSaved(storageKey(config));

  // Priority: initialEvent > hash/path > sessionStorage > config default
  if (config?.initialEvent) {
    return { view: "detail", eventId: config.initialEvent };
  }

  const fromHash = parseHash();
  if (fromHash) return fromHash;

  return { view: savedOrDefaultView(defaultView, enabledViews, config) };
}

/** Navigate to a view by setting the URL hash and saving to sessionStorage. */
export function setView(view, config) {
  window.location.hash = view;
  const key = storageKey(config);
  save(key, view);
}

/**
 * Navigate to the day view for a specific date.
 *
 * `dateStr` must be YYYY-MM-DD built from local calendar fields (see
 * toDateKey), matching the `#day/2026-04-04` shape parseHash reads back.
 * Persists "day" the way setView does, so a reload returns to the day view.
 */
export function setDayView(dateStr, config) {
  window.location.hash = `day/${dateStr}`;
  const key = storageKey(config);
  save(key, "day");
}

/**
 * The href that opens an entry's detail view: the fragment `#event/<id>`,
 * or the page's URL with that fragment when the document has a base
 * element. It is the one writer of the event route that parseHash
 * reads. A part with no id of its own (or an empty one) links to its
 * parent, where it is shown. An entry with neither has no route, so this
 * returns null and the caller renders nothing activatable in place of a
 * link to nowhere. The id is percent-encoded into the fragment and
 * parseHash decodes it, so an id with a space or a non-ASCII character
 * round-trips; left as it is, the browser would encode those characters
 * when the fragment is set and the hash would name an id no event has
 * (#106). The path form, /event/<id>, has always worked this way.
 */
export function eventHref(entry) {
  const id = entry?.id || entry?.parentId;
  if (!id) return null;
  const fragment = `#event/${encodeOrKeep(id)}`;
  // A relative fragment is the right href on almost every page: the browser
  // resolves it against the page's current URL each time it is used, so it
  // cannot go stale when a host changes the path or the query. A <base href>
  // breaks that, because the fragment then resolves against the base and a
  // middle click or a new tab opens another page. Only there is the href
  // made absolute, from the page's URL as it is at render time.
  if (document.querySelector("base[href]") === null) return fragment;
  return new URL(fragment, window.location.href).href;
}

/** Register a callback for hash change events. Returns an unsubscribe function. */
export function onHashChange(callback) {
  // The URL the visitor arrived on. A change that lands back on it (the
  // browser's Back through the entries the widget wrote) is read like the
  // first load, path and all. Any other change is read from the hash alone,
  // so a hash that names no route leaves the view where it is, as it always
  // has on a page with no event path. `location.hash` alone could not tell
  // the two apart: the bare `#` a host's <a href="#"> leaves and the
  // fragment-less arrival URL both read as "", and falling back to the path
  // on the former pulled a visitor who had left the event straight back in.
  const arrival = window.location.href;
  const handler = () => {
    const parsed =
      window.location.href === arrival
        ? parseHash()
        : routeFromHash(window.location.hash.slice(1));
    if (parsed) callback(parsed);
  };
  window.addEventListener("hashchange", handler);
  return () => window.removeEventListener("hashchange", handler);
}
