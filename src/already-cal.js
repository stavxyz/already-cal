import { composeEvents, compositeLeadImage } from "./composite.js";
import { CONTENT_DEFAULTS } from "./content-defaults.js";
import { loadData } from "./data.js";
import { register } from "./registry.js";
import {
  getInitialView,
  onHashChange,
  parseHash,
  savedOrDefaultView,
  setDayView,
  setView,
  VALID_VIEWS,
} from "./router.js";
import { applyTheme } from "./theme.js";
import { addThemeName, getTheme, getThemeNames } from "./themes/registry.js";
import { keepEventHrefsCurrent } from "./ui/event-link.js";
import { closeEventPopover } from "./ui/event-popover.js";
import { renderHeader } from "./ui/header.js";
import { paginateEvents, renderPaginationButtons } from "./ui/pagination.js";
import { renderPastToggle } from "./ui/past-toggle.js";
import { renderEmpty, renderError, renderLoading } from "./ui/states.js";
import {
  applyStickyClasses,
  resolveSticky,
  updateStickyOffsets,
} from "./ui/sticky.js";
import { createTagFilter } from "./ui/tag-filter.js";
import { renderViewSelector } from "./ui/view-selector.js";
import {
  eventDayKey,
  formatDateRange,
  isPast,
  parseDateKey,
  resolveTimeZone,
  zoneAbbrev,
} from "./util/dates.js";
import {
  DEFAULT_ALLOWED_ATTRS,
  DEFAULT_ALLOWED_TAGS,
  DEFAULT_ALLOWED_URL_SCHEMES,
  DEFAULT_RAW_TEXT_ELEMENTS,
  isSafeLinkUrl,
  renderDescription,
} from "./util/description.js";
import {
  postInteractionToParent,
  postReadyToParent,
} from "./util/ready-handshake.js";
import { rsvpViaFetch } from "./util/rsvp-transport.js";
import { makeThrottle } from "./util/throttle.js";
import { renderDayView } from "./views/day.js";
import { renderDetailView } from "./views/detail.js";
import { renderGridView } from "./views/grid.js";
import { renderListView } from "./views/list.js";
import { renderMonthView } from "./views/month.js";
import { placeByDay } from "./views/placement.js";
import { renderWeekView } from "./views/week.js";

const DEFAULTS = {
  defaultView: "month",
  showPastEvents: false,
  views: ["month", "week", "day", "grid", "list"],
  theme: {},
  locale: null, // defaults to navigator.language || 'en-US' at runtime
  weekStartDay: 0, // 0=Sunday, 1=Monday, etc.
  storageKeyPrefix: "already",
  mobileBreakpoint: 768,
  mobileDefaultView: "list",
  mobileHiddenViews: ["week"],
  maxEventsPerDay: 3,
  locationLinkTemplate: "https://maps.google.com/?q={location}",
  ...CONTENT_DEFAULTS,
  sanitization: null, // null = use defaults in description.js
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
  onRsvp: null, // async (event, { name, email, partySize, website }) => ({ partySize })
  showHeader: true,
  headerTitle: null, // override calendar name
  headerDescription: null, // override calendar description
  headerIcon: null, // URL to icon/logo image
  subscribeUrl: null, // auto-generated from google.calendarId if not set
  shareUrl: null, // canonical page URL to share; falls back to current page URL
  renderEmpty: null,
  renderLoading: null,
  renderError: null,
  i18n: {},
  initialEvent: null,
  sticky: true,
  pageSize: 10,
};

const I18N_DEFAULTS = {
  viewLabels: {
    month: "Month",
    week: "Week",
    day: "Day",
    grid: "Grid",
    list: "List",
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
  copied: "📋 Copied!",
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
  rsvpFailed: "Could not save your RSVP. Try again.",
};

// Expose defaults so consumers can extend rather than copy them
// (e.g. `Already.DEFAULTS.knownPlatforms`, `Already.DEFAULT_ALLOWED_TAGS`).
// Sanitizer constants are frozen at the source (see description.js).
// `renderDescription` and `isSafeLinkUrl` are for custom layouts.
export {
  DEFAULT_ALLOWED_ATTRS,
  DEFAULT_ALLOWED_TAGS,
  DEFAULT_ALLOWED_URL_SCHEMES,
  DEFAULT_RAW_TEXT_ELEMENTS,
  DEFAULTS,
  isSafeLinkUrl,
  renderDescription,
  rsvpViaFetch,
};

/**
 * Register a custom layout render function.
 * Must return an HTMLElement. Built-in names (clean, hero, badge, compact)
 * cannot be overridden. Re-registering a custom name replaces the previous.
 */
export function registerLayout(name, renderFn) {
  register("layout", name, renderFn);
}

/**
 * Register a custom theme bundle. Packages a layout, palette/orientation
 * defaults, constraints, and CSS custom property overrides into a reusable unit.
 *
 * If `bundle.layout` is a render function, it is auto-registered in the
 * layout registry under the theme name. Built-in names cannot be overridden.
 */
export function registerTheme(name, bundle) {
  if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) {
    throw new Error(`registerTheme("${name}"): bundle must be a plain object`);
  }
  const hasLayoutFn = typeof bundle.layout === "function";
  // Validate with the original bundle (function layout passes validation).
  // This ensures invalid bundles never cause side effects in the layout registry.
  register("theme", name, bundle);
  if (hasLayoutFn) {
    register("layout", name, bundle.layout);
    // Update stored theme entry to use the string name instead of the function
    register("theme", name, { ...bundle, layout: name });
  }
  addThemeName(name);
  THEMES = buildThemesSnapshot();
}

const SNAPSHOT_OPTIONAL_KEYS = ["defaults", "constraints", "overrides"];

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

/**
 * Frozen snapshot of all registered theme bundles (built-in and custom).
 * Updated when registerTheme() is called. In the IIFE bundle, esbuild's
 * getter ensures each access to Already.THEMES returns the latest snapshot.
 */
export let THEMES = buildThemesSnapshot();

/** The most recently created instance. In multi-instance setups, only the last init()'d instance is stored here. */
export let _instance = null;

/** Convenience method — delegates to the last-created instance's setConfig. Single-instance only. */
export function setConfig(config) {
  if (!_instance) {
    console.warn(
      "already-cal: setConfig() called but no instance exists. Call init() first.",
    );
    return;
  }
  _instance.setConfig(config);
}

/** Initialize an already-cal instance with the given configuration. */
export function init(userConfig) {
  const config = { ...DEFAULTS, ...userConfig };
  config.i18n = { ...I18N_DEFAULTS, ...config.i18n };
  if (config.i18n.viewLabels) {
    config.i18n.viewLabels = {
      ...I18N_DEFAULTS.viewLabels,
      ...userConfig?.i18n?.viewLabels,
    };
  }
  config.locale =
    config.locale ||
    (typeof navigator !== "undefined" && navigator.language) ||
    "en-US";
  config.pageSize =
    Number.isFinite(config.pageSize) && config.pageSize > 0
      ? config.pageSize
      : DEFAULTS.pageSize;
  config.shareBase = config.shareUrl ?? window.location.href;

  const el =
    typeof config.el === "string"
      ? document.querySelector(config.el)
      : config.el;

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
    p.textContent = err.message?.startsWith("already-cal:")
      ? err.message
      : "Could not initialize calendar. Check the browser console for details.";
    errorDiv.appendChild(p);
    el.appendChild(errorDiv);
    throw err;
  }
  config._theme = themeResult;

  el.classList.add("already");

  // Create layout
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
    tagFilterContainer,
  );

  let destroyed = false;
  // Render-time state: the calendar's metadata and the composed result (see
  // composite.js). The flat event list is deliberately not kept, so nothing
  // that runs at render time can read it and bring a hidden entry or a
  // composite's part back to the top level.
  let calendar = null;
  let composition = null;
  let showPast = config.showPastEvents;
  const currentDate = new Date();
  let lastView = null;
  let lastDate; // the day lastView showed, when its route named one
  let lastViewState = null;
  // Single seam for share targets: returns the live view today; a future
  // date-window feature adds `date` here without touching call sites.
  config.getShareState = () => ({ view: lastView });
  let paginationState = { futureCount: 0, pastCount: 0 };
  const tagFilter = createTagFilter(() => {
    paginationState = { futureCount: 0, pastCount: 0 };
    if (lastViewState) renderView(lastViewState);
  }, config);

  const isMobile = () => window.innerWidth < config.mobileBreakpoint;
  const startView = () =>
    (isMobile() && config.mobileDefaultView) ||
    savedOrDefaultView(config.defaultView, config.views, config);

  // OG meta tag management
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
    // The MERGED CALENDAR's zone — not the viewer's. og:/twitter: text is
    // deliberately source-anchored (see formatEventWhen's "do NOT use for
    // share/meta surfaces" note) so the client-side card matches the one the
    // worker renders server-side; naming it after the viewer would invite a
    // future refactor to swap in viewerTimeZone() and silently break that.
    const calendarTz = calendar?.timezone || "UTC";
    // resolveTimeZone keeps a malformed _sourceTimeZone from throwing a
    // RangeError here, which would block entry into the detail view entirely.
    const sourceTz = resolveTimeZone(event._sourceTimeZone, calendarTz);
    const dateStr = formatDateRange(event.start, event.end, {
      allDay: event.allDay,
      timeZone: sourceTz,
      locale: config.locale,
      dateStyle: "full",
    });
    const abbrev = event.allDay
      ? ""
      : zoneAbbrev(event.start, sourceTz, config.locale);
    const whenStr = abbrev ? `${dateStr} ${abbrev}` : dateStr;
    const descParts = [whenStr];
    if (event.location) descParts.push(event.location);

    setMetaTag("og:title", event.title);
    setMetaTag("og:description", descParts.join(" \u00b7 "));
    // A composite leads with its parent's image, or a part's when the parent
    // has none.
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
          pastCount: paginationState.pastCount + config.pageSize,
        };
        renderView(viewState);
      },
      onLoadMore: () => {
        // Scroll anchoring: remember the last visible event's viewport position,
        // re-render with more events, then restore scroll so the user doesn't jump.
        const anchorEl = viewContainer.querySelector(
          ".already-card:last-child",
        );
        const anchorOffset = anchorEl
          ? anchorEl.getBoundingClientRect().top
          : null;
        paginationState = {
          ...paginationState,
          futureCount: paginationState.futureCount + config.pageSize,
        };
        renderView(viewState);
        if (anchorEl && anchorOffset !== null) {
          const newAnchor = viewContainer.querySelector(
            `[data-event-id="${CSS.escape(anchorEl.dataset.eventId)}"]`,
          );
          if (newAnchor) {
            window.scrollTo(
              0,
              window.scrollY +
                (newAnchor.getBoundingClientRect().top - anchorOffset),
            );
          }
        }
      },
    };
  }

  // The calendar as the visitor last had it, or else what the page would have
  // opened on without the event. Never an event.
  function calendarTarget() {
    if (lastView) return { view: lastView, date: lastDate };
    const named = parseHash();
    if (named && named.view !== "detail") return named;
    return { view: startView() };
  }

  // Back, and Retry when an event is not found.
  function leaveEvent() {
    const target = calendarTarget();
    const before = window.location.hash;
    if (target.date) setDayView(target.date, config);
    else setView(target.view, config);
    // An event that initialEvent opened leaves the hash alone, so the hash can
    // already name the target. Setting it again fires no hashchange.
    if (window.location.hash === before) renderView(target);
  }

  function renderView(viewState) {
    // A re-render destroys the chip the pointer is sitting on, so no further
    // pointer event ever fires on it and an open card would hang there
    // permanently. Month and week nav re-render through their own view
    // functions rather than here, so those close separately.
    closeEventPopover(el);

    // The id may name a top-level event, a composite's part, or a hidden
    // entry. All three resolve through the one lookup.
    const found =
      viewState.view === "detail"
        ? (composition?.lookup(viewState.eventId) ?? null)
        : null;
    if (found && config.onEventClick) {
      // The callback gets the object for the entry the link names: the part
      // for a part's link, the composed parent otherwise.
      const result = config.onEventClick(found.part ?? found.event, "detail");
      if (result === false) {
        // The host shows the event itself, so the page stays as it is. On the
        // first render that is only the loading animation.
        if (!lastViewState) renderView(calendarTarget());
        return;
      }
    }

    // Tear down the prior detail-view share button's pending revert timer
    // before this render replaces it, so a stale timer can't fire late.
    viewContainer.querySelector(".already-detail-share")?.destroy?.();
    // Hide the header's calendar-share button on the event-detail view: the
    // detail view has its own event-share button, and two identical "Share"
    // buttons side by side confuse users about what each one shares.
    headerContainer
      .querySelector(".already-header-share")
      ?.toggleAttribute("hidden", viewState.view === "detail");
    lastViewState = viewState;
    const allEvents = getFilteredEvents();
    const timezone = calendar?.timezone || "UTC";

    // Tag filter UI. The pills come from every top-level event, before the
    // tag filter itself. Composition has already set hidden entries aside.
    if (viewState.view !== "detail") {
      tagFilter.render(tagFilterContainer, allEvents);
    } else {
      tagFilterContainer.innerHTML = "";
    }

    // Apply tag filter
    const tagFilterFn = tagFilter.getFilter();
    const events = tagFilterFn ? allEvents.filter(tagFilterFn) : allEvents;

    // OG meta management
    if (viewState.view !== "detail") {
      restoreOriginalMeta();
    }

    // Reset pagination on view switch (must be outside onViewChange guard)
    if (viewState.view !== "detail" && lastView !== viewState.view) {
      paginationState = { futureCount: 0, pastCount: 0 };
      if (config.onViewChange) {
        config.onViewChange(viewState.view, lastView);
      }
    }

    // Don't render selector for detail view
    if (viewState.view !== "detail") {
      renderViewSelector(
        selectorContainer,
        config.views,
        viewState.view,
        isMobile(),
        config,
      );
      lastView = viewState.view;
      // setConfig can change the view and leave the date behind.
      lastDate = viewState.view === "day" ? viewState.date : undefined;
    }

    updateStickyOffsets(
      stickyConfig,
      headerContainer,
      selectorContainer,
      tagFilterContainer,
    );

    paginationTopContainer.innerHTML = "";
    paginationBottomContainer.innerHTML = "";

    // From the list after the past and tag filters. Only the month, week,
    // and day cases call it, so the other views do not pay for it.
    const dayPlacement = () => placeByDay(events, eventDayKey);

    switch (viewState.view) {
      case "month":
        renderMonthView(
          viewContainer,
          dayPlacement(),
          timezone,
          currentDate,
          config,
        );
        break;
      case "week":
        renderWeekView(
          viewContainer,
          dayPlacement(),
          timezone,
          currentDate,
          config,
        );
        break;
      case "day": {
        const dayDate = viewState.date
          ? parseDateKey(viewState.date)
          : currentDate;
        renderDayView(
          viewContainer,
          dayPlacement(),
          timezone,
          dayDate,
          config,
          (date) => {
            lastDate = date;
            lastViewState = { view: "day", date };
          },
        );
        break;
      }
      case "grid": {
        const paginated = paginateEvents(
          events,
          showPast,
          config.pageSize,
          paginationState,
        );
        renderGridView(viewContainer, paginated.visible, timezone, config);
        renderPaginationButtons(
          paginationTopContainer,
          paginationBottomContainer,
          paginated,
          config.i18n,
          makePaginationCallbacks(viewState),
        );
        break;
      }
      case "list": {
        const paginated = paginateEvents(
          events,
          showPast,
          config.pageSize,
          paginationState,
        );
        renderListView(viewContainer, paginated.visible, timezone, config);
        renderPaginationButtons(
          paginationTopContainer,
          paginationBottomContainer,
          paginated,
          config.i18n,
          makePaginationCallbacks(viewState),
        );
        break;
      }
      case "detail": {
        if (found) {
          const { event, part } = found;
          setEventMeta(event);
          selectorContainer.innerHTML = "";
          renderDetailView(viewContainer, event, timezone, leaveEvent, config, {
            focusPartId: part?.id,
          });
        } else {
          renderError(
            viewContainer,
            config.i18n.eventNotFound,
            leaveEvent,
            config,
            config.i18n.eventNotFound,
          );
        }
        return; // skip past toggle for detail
      }
    }

    // Past events toggle
    if (hasPastEvents()) {
      renderPastToggle(
        toggleContainer,
        showPast,
        () => {
          showPast = !showPast;
          paginationState = { futureCount: 0, pastCount: 0 };
          renderView(lastViewState);
        },
        config,
      );
    } else {
      toggleContainer.innerHTML = "";
    }

    // Empty state
    if (events.length === 0 && viewState.view !== "detail") {
      renderEmpty(
        viewContainer,
        hasPastEvents(),
        () => {
          showPast = true;
          renderView(lastViewState);
        },
        config,
      );
    }
  }

  // Load and render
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
        timeZone: data.calendar?.timezone,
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

    // Render header with calendar name/description + subscribe button
    renderHeader(headerContainer, calendar, config);

    const initial = getInitialView(config.defaultView, config.views, config);

    // On mobile, override to mobileDefaultView unless the host page
    // (initialEvent) or the URL names what to open.
    if (isMobile() && !config.initialEvent && !parseHash()) {
      initial.view = startView();
    }

    renderView(initial);

    removeHashListener = onHashChange((viewState) => {
      renderView(viewState);
    });
    // On a page with a <base href> the event links are absolute and fixed at
    // render time; this keeps them current against a host's pushState.
    removeHrefRefresh = keepEventHrefsCurrent(el);

    // Signal "I'm initialized" to the parent window so a framing host
    // that wants to send config via postMessage can gate its first send
    // on a real ready signal instead of inferring it from the iframe's
    // load event. See src/util/ready-handshake.js for the why + the
    // no-op cases.
    //
    // Fires AFTER `renderView(initial)` succeeds, so the bundle is
    // painted before the consumer's gate opens. Note on ordering with
    // the inbound `already:config` listener (`window.addEventListener
    // ("message", handleMessage)` further down in init's body, after
    // start() is invoked): start() is async and yields at
    // `await loadData(config)` above; the synchronous code after the
    // start() invocation — including the message listener registration
    // — runs before the awaited promise resolves, so the inbound
    // listener is reliably wired before this postMessage fires.
    //
    // __ALREADY_VERSION__ is replaced at build time via esbuild's
    // `define` — see build.cjs. Falls back to "unknown" if a consumer
    // imports a source file directly without the build step.
    postReadyToParent(
      typeof __ALREADY_VERSION__ !== "undefined"
        ? __ALREADY_VERSION__
        : "unknown",
    );

    // Wire interaction signaling so a framing host (e.g. an embedding
    // landing-page demo carousel) can detect user engagement inside the
    // embed without having to instrument cross-origin iframe content.
    // See src/util/ready-handshake.js > postInteractionToParent for
    // the rationale + no-op contexts. The throttle keeps emits
    // sparse — the consumer just needs to know "engagement started";
    // they don't need every click.
    // Skip the no-op work if the embed isn't framed at all OR if the
    // referrer was stripped — `postInteractionToParent` would no-op
    // internally in both cases, so attaching listeners just to fire
    // them on every wheel tick would be wasted handler invocations.
    // Both conditions match the gates inside `postToParent` itself.
    if (window.parent !== window && document.referrer) {
      // 2-second throttle on the cross-origin interaction signal.
      // The consumer just needs to know "engagement started," not
      // every individual event. `makeThrottle` correctly admits the
      // first call (its `-Infinity` sentinel prevents the page-load
      // dead-zone regression where a visitor's first click at
      // ~700ms post-init was silently dropped). See
      // test/util/throttle.test.cjs for the pinned contract.
      const tryAdmitInteraction = makeThrottle({
        thresholdMs: 2000,
        now: () => performance.now(),
      });
      const handleInteraction = () => {
        if (destroyed) return;
        if (!tryAdmitInteraction()) return;
        postInteractionToParent();
      };
      // Passive on wheel + touchstart so we never block native scroll.
      // `keydown` is included because not every keyboard-driven
      // interaction in the bundle produces a bubbling click/focus
      // event — `views/detail.js` arrow-key gallery navigation calls
      // `goTo(idx)` directly without dispatching a synthetic click. A
      // visitor flipping through gallery images via arrow keys is
      // exactly the "engaged" signal the consumer needs, and without
      // `keydown` here that signal would be silent.
      el.addEventListener("click", handleInteraction);
      el.addEventListener("wheel", handleInteraction, { passive: true });
      el.addEventListener("touchstart", handleInteraction, { passive: true });
      el.addEventListener("keydown", handleInteraction);
      // Cleanup: piggyback on destroy() below. The listeners attach
      // to `el` which destroy() empties; the GC reclaims them when
      // the node detaches, but explicit removal is cheaper than
      // relying on the browser's detach cleanup.
      interactionCleanup = () => {
        el.removeEventListener("click", handleInteraction);
        el.removeEventListener("wheel", handleInteraction);
        el.removeEventListener("touchstart", handleInteraction);
        el.removeEventListener("keydown", handleInteraction);
      };
    }
  }

  function setConfig(newConfig) {
    if (destroyed) return;
    if (!newConfig || typeof newConfig !== "object") {
      console.warn(
        "already-cal: setConfig() expects a plain object, got:",
        typeof newConfig,
      );
      return;
    }

    let needsRerender = false;

    // Theme update — palette and CSS override changes are CSS-only (instant).
    // Layout/orientation/imagePosition changes require re-rendering the card structure.
    if (newConfig.theme !== undefined) {
      try {
        const prev = config._theme;
        const newThemeResult = applyTheme(
          el,
          newConfig.theme,
          themeResult.overrideKeys,
        );
        if (
          newThemeResult.layout !== prev.layout ||
          newThemeResult.orientation !== prev.orientation ||
          newThemeResult.imagePosition !== prev.imagePosition
        ) {
          needsRerender = true;
        }
        themeResult = newThemeResult;
        config._theme = newThemeResult;
      } catch (err) {
        console.error("already-cal: theme update failed:", err);
      }
    }

    if (newConfig.views !== undefined) {
      const views = Array.isArray(newConfig.views)
        ? newConfig.views.filter((v) => VALID_VIEWS.includes(v))
        : [];
      if (views.length > 0) {
        config.views = views;
        needsRerender = true;
      } else {
        console.warn(
          "already-cal: views must be an array with at least one known view, got:",
          newConfig.views,
        );
      }
    }

    if (newConfig.showPastEvents !== undefined) {
      showPast = newConfig.showPastEvents;
      needsRerender = true;
    }

    if (newConfig.pageSize !== undefined) {
      if (Number.isFinite(newConfig.pageSize) && newConfig.pageSize > 0) {
        config.pageSize = newConfig.pageSize;
        needsRerender = true;
      } else {
        console.warn(
          "already-cal: invalid pageSize ignored:",
          newConfig.pageSize,
        );
      }
    }

    if (newConfig.defaultView !== undefined) {
      if (config.views.includes(newConfig.defaultView)) {
        config.defaultView = newConfig.defaultView;
        if (lastViewState && lastViewState.view !== "detail") {
          lastViewState = { ...lastViewState, view: newConfig.defaultView };
        }
        needsRerender = true;
      } else {
        console.warn(
          "already-cal: invalid defaultView ignored:",
          newConfig.defaultView,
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
      tagFilterContainer,
    );
  }

  // postMessage listener for cross-origin config updates (e.g. iframe embeds).
  // Any site may embed the widget, so the origin is not checked, but only the
  // embedding page (or this page itself) may send: a theme value can put text
  // and images on the page.
  function handleMessage(event) {
    if (
      (event.source === window.parent || event.source === window) &&
      event.data &&
      typeof event.data === "object" &&
      !Array.isArray(event.data) &&
      event.data.type === "already:config" &&
      event.data.config &&
      typeof event.data.config === "object" &&
      !Array.isArray(event.data.config)
    ) {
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
    // Cancel any pending share-button revert timers — the header button
    // persists across renders; the current view may also have one pending.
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

  const instance = { setConfig, destroy };

  start();

  window.addEventListener("resize", handleResize);
  window.addEventListener("message", handleMessage);

  _instance = instance;
  return instance;
}

// Auto-init from data attributes
function autoInit() {
  const elements = document.querySelectorAll("[data-already-cal]");
  for (const el of elements) {
    const config = { el };
    const dataset = el.dataset;

    // Simple string/number configs from data attributes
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
    if (dataset.showPastEvents !== undefined)
      config.showPastEvents = dataset.showPastEvents === "true";

    // Theme from data attributes: data-theme-primary, data-theme-background, etc.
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

    // Views from comma-separated data attribute
    if (dataset.views) {
      config.views = dataset.views.split(",").map((v) => v.trim());
    }
    if (dataset.mobileHiddenViews) {
      config.mobileHiddenViews = dataset.mobileHiddenViews
        .split(",")
        .map((v) => v.trim());
    }

    init(config);
  }
}

// Auto-init when DOM is ready
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoInit);
  } else {
    // DOM already loaded, use microtask to allow inline scripts to run first
    Promise.resolve().then(autoInit);
  }
}
