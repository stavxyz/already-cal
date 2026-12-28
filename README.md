# already-cal

Display Google Calendar events on any website. Six views, responsive design, full theming, no framework dependencies.

**Live:** [nobigbendwall.org/event-calendar/](https://nobigbendwall.org/event-calendar/)

## Quick Start

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/stavxyz/already-cal@main/dist/already-cal.min.css">
<script src="https://cdn.jsdelivr.net/gh/stavxyz/already-cal@main/dist/already-cal.min.js"></script>

<!-- Zero JS — just data attributes -->
<div data-already-cal
     data-api-key="YOUR_GOOGLE_API_KEY"
     data-calendar-id="YOUR_CALENDAR_ID@group.calendar.google.com"
     data-default-view="grid">
</div>
```

Or initialize with JavaScript for more control:

```js
Already.init({
  el: '#cal',
  google: {
    apiKey: 'YOUR_GOOGLE_API_KEY',
    calendarId: 'YOUR_CALENDAR_ID@group.calendar.google.com',
  },
});
```

## How It Works

Put URLs in your Google Calendar event descriptions — already-cal does the rest:

- **Image URLs** (`.png`, `.jpg`, etc.) become the event thumbnail and detail gallery
- **Google Drive links** (`drive.google.com/file/d/.../view`) are converted to servable image URLs
- **Platform URLs** (Eventbrite, Instagram, Zoom, etc.) become action buttons
- **Google Calendar attachments** with `image/*` MIME types are added to the gallery
- **Descriptions** are auto-detected as HTML, markdown, or plain text and rendered accordingly

Everything is extracted and cleaned up automatically. Raw URLs are removed from the rendered description so they don't clutter the text.

## Data Sources

### 1. Pre-loaded (recommended for production)

Pass event data server-side. Accepts already-cal schema **or raw Google Calendar API JSON** — already-cal auto-detects the format. Your server can just proxy and cache the Google Calendar API response with zero transform.

```js
Already.init({
  el: '#cal',
  data: googleCalendarApiResponse, // { items: [...], summary: '...', timeZone: '...' }
});
```

### 2. Fetch URL

Point at your own endpoint returning already-cal schema or raw Google Calendar API JSON.

```js
Already.init({ el: '#cal', fetchUrl: 'https://your-api.com/events' });
```

### 3. Direct Google Calendar API

Fetches client-side. The API key is visible in page source — restrict it in the Google Cloud Console.

```js
Already.init({
  el: '#cal',
  google: { apiKey: 'YOUR_API_KEY', calendarId: 'YOUR_CALENDAR_ID' },
});
```

## Views

| View | Hash | Description |
|------|------|-------------|
| Month | `#month` | Calendar grid with event chips |
| Week | `#week` | 7-column layout |
| Day | `#day` or `#day/2026-04-04` | Single day |
| Grid | `#grid` | Card layout with thumbnails |
| List | `#list` | Compact chronological list |
| Detail | `#event/<id>` or `/event/<id>` | Two-column: image gallery + event info |

Visitors can switch views via the selector bar, which includes inline SVG icons for each view. Their choice is kept in sessionStorage until the tab closes. Below `mobileBreakpoint`, a page whose URL names no view opens on `mobileDefaultView` instead. Detail view shows an image gallery when an event has multiple images — tapping any image opens a fullscreen lightbox overlay (see [Event Images](#event-images) below).

Grid and list views are paginated (default: 10 events per page, configurable via `pageSize`) with "Load more" and "Show earlier" buttons. Month, week, and day views show all events for their date range.

## Configuration

Every option has a sensible default. Pass only what you need.

```js
Already.init({
  el: '#cal',                          // CSS selector or DOM element

  // --- Data (pick one) ---
  data: { /* already-cal or Google Calendar API JSON */ },
  fetchUrl: 'https://...',
  google: { apiKey, calendarId, maxResults: 50 },

  // --- Header ---
  showHeader: true,                    // calendar name + description + subscribe button
  headerTitle: null,                   // override calendar name from data
  headerDescription: null,             // override calendar description from data
  headerIcon: null,                    // URL to icon/logo
  subscribeUrl: null,                  // auto-generated from calendarId if not set
  shareUrl: null,                      // canonical page URL to share; falls back to current page URL

  // --- RSVP (see "RSVP" below) ---
  rsvpAllEvents: false,                // every event takes RSVPs; otherwise only events flagged #already:rsvp
  onRsvp: null,                        // async (event, { name, email, partySize, website }) => ({ partySize })

  // --- Views ---
  defaultView: 'month',
  views: ['month', 'week', 'day', 'grid', 'list'],
  showPastEvents: false,               // visitors can toggle this
  pageSize: 10,                        // events per page in grid/list views

  // --- Sticky header ---
  sticky: true,                        // true | false | object (see configuration.md)

  // --- Theming ---
  // Shorthand (layout name only):
  // theme: 'hero',
  // Full control:
  theme: {
    layout: 'clean',                     // clean | hero | badge | compact
    palette: 'light',                    // light | dark | warm | cool
    orientation: 'vertical',             // vertical | horizontal (ignored for compact)
    imagePosition: 'left',               // left | right | alternating (horizontal only)
    primary: '#8B4513',                  // CSS custom property overrides
    radius: '12px',
  },

  // --- Locale ---
  locale: 'en-US',                     // default: navigator.language
  weekStartDay: 0,                     // 0=Sunday, 1=Monday
  i18n: {
    viewLabels: { month: 'Month', week: 'Week', day: 'Day', grid: 'Grid', list: 'List' },
    noUpcomingEvents: 'No upcoming events.',
    showPastEvents: 'Show past events',
    hidePastEvents: 'Hide past events',
    couldNotLoad: 'Could not load events.',
    eventNotFound: 'Event not found.',
    retry: 'Retry',
    allDay: 'All Day',
    noEventsThisDay: 'No events this day.',
    back: '← Back',
    moreEvents: '+{count} more',
    subscribe: 'Subscribe',
    clearFilter: 'Clear',
    loadMore: 'Load more',
    showEarlier: 'Show earlier',
    rsvp: 'RSVP',
    rsvpFor: 'RSVP for {title}',
    details: 'Details',
    openEvent: 'Open event',
    rsvpName: 'Name',
    rsvpEmail: 'Email',
    rsvpPartySize: 'How many are coming?',
    rsvpSubmit: 'RSVP',
    rsvpCancel: 'Cancel',
    rsvpDone: "You're on the list: {count} going",
    rsvpInvalid: 'Check your name, email and party size.',
    rsvpStarted: 'This event has already started.',
    rsvpClosed: 'This event is not taking RSVPs.',
    rsvpFailed: 'Could not save your RSVP. Try again.',
    moreParts: '+{count} more',
    compositeParts: 'Schedule',
    subscribeApple: 'Apple Calendar',
    subscribeGoogle: 'Google Calendar',
    subscribeOutlook: 'Outlook',
    subscribeCopy: 'Copy iCal link',
    share: 'Share',
    copied: '📋 Copied!',
  },

  // --- Responsive ---
  mobileBreakpoint: 768,
  mobileDefaultView: 'list',
  mobileHiddenViews: ['week'],

  // --- Deep-linking ---
  initialEvent: null,                  // event ID to open on load

  // --- Behavior ---
  maxEventsPerDay: 3,                  // month view: chips before "+N more"
  locationLinkTemplate: 'https://maps.google.com/?q={location}',
  storageKeyPrefix: 'already',        // for multiple instances
  imageExtensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'],  // null or omitted also falls back to this

  // --- Link extraction ---
  // 18 built-in: Eventbrite, Google Forms, Google Maps, Zoom, Google Meet,
  // Instagram, Facebook, X/Twitter, Reddit, YouTube, TikTok, LinkedIn,
  // Discord, Luma, Mobilize, Action Network, GoFundMe, Partiful.
  // Social platforms auto-detect handles:
  //   "https://instagram.com/example-org" → "Follow @example-org on Instagram"
  knownPlatforms: [
    ...Already.DEFAULTS.knownPlatforms,
    { pattern: /your-site\.com/i, label: 'Visit Our Site' },
    { pattern: /custom\.app/i, labelFn: (url) => `Open ${new URL(url).pathname}` },
  ],

  // --- Sanitization ---
  sanitization: {
    allowedTags: ['p','a','strong','em','ul','ol','li','br','img','blockquote','code','pre','h1','h2','h3','h4','h5','h6'],
    allowedAttrs: { a: ['href','target','rel'], img: ['src','alt'] },
    // Note: independent of `allowedAttrs`, the sanitizer unconditionally
    // forces `rel="noopener noreferrer"` onto any `<a target="_blank">`
    // (merged with author-supplied tokens) as defense-in-depth against
    // window.opener leaks. Removing `rel` from `allowedAttrs.a` does NOT
    // disable this — it only prevents author-supplied `rel` hints
    // (e.g. `external`, `nofollow`) from surviving.
  },

  // --- Callbacks ---
  onEventClick: (event, view) => {},   // return false to prevent navigation
  onViewChange: (newView, oldView) => {},
  onDataLoad: (data) => {},
  onError: (error) => {},

  // --- Data hooks ---
  eventFilter: (event) => true,
  eventTransform: (event) => event,

  // --- Custom renderers ---
  renderEmpty: null,
  renderLoading: null,
  renderError: null,
});
```

When `subscribeUrl` (or the URL derived from `google.calendarId`) is a webcal or https feed, the header's Subscribe button opens a menu with Apple Calendar, Google Calendar, Outlook and Copy iCal link, in that order. The four labels come from the `i18n` keys `subscribeApple`, `subscribeGoogle`, `subscribeOutlook` and `subscribeCopy`. For any other `subscribeUrl` the header shows a single link instead.

For detailed descriptions of every option, callback signatures, custom renderer examples, and data hook behavior, see the **[full configuration reference](docs/configuration.md)**.

The most common options are also available as HTML `data-` attributes for zero-JS setup. See the [data attributes table](#data-attributes) below. Some options (callbacks, custom renderers, sticky, pageSize, and others) require JavaScript initialization — see the [full data attributes reference](docs/configuration.md#data-attributes) for details.

### Data attributes

| Attribute | Maps to |
|-----------|---------|
| `data-already-cal` | Enables auto-init (required) |
| `data-api-key` | `google.apiKey` |
| `data-calendar-id` | `google.calendarId` |
| `data-max-results` | `google.maxResults` |
| `data-fetch-url` | `fetchUrl` |
| `data-share-url` | `shareUrl` |
| `data-default-view` | `defaultView` |
| `data-views` | `views` (comma-separated: `"month,week,list"`) |
| `data-locale` | `locale` |
| `data-week-start-day` | `weekStartDay` |
| `data-show-past-events` | `showPastEvents` (`"true"`) |
| `data-mobile-breakpoint` | `mobileBreakpoint` |
| `data-mobile-default-view` | `mobileDefaultView` |
| `data-mobile-hidden-views` | `mobileHiddenViews` (comma-separated) |
| `data-max-events-per-day` | `maxEventsPerDay` |
| `data-location-link-template` | `locationLinkTemplate` |
| `data-storage-key-prefix` | `storageKeyPrefix` |
| `data-theme-*` | `theme.*` (e.g. `data-theme-primary="#333"`) |

## Themes

Themes have two independent axes: **layouts** (card structure) and **palettes** (visual style). Mix any layout with any palette.

### Layouts

| Layout | Description |
|--------|-------------|
| `clean` | Image, title, date, location. Minimal and fast to scan. **(default)** |
| `hero` | Large image, bold uppercase title, description preview, location and date footer |
| `badge` | Date badge overlay on image, tags, description, action footer (Details link) |
| `compact` | No image, inline date badge, dense info. Great for text-heavy calendars |

### Palettes

| Palette | Vibe |
|---------|------|
| `light` | Clean default — system-ui, subtle shadows **(default)** |
| `dark` | Dark mode — dark backgrounds, no shadows |
| `warm` | Earthy/organic — Georgia serif, generous radius, warm shadows |
| `cool` | Modern/minimal — system font, tight radius, crisp shadows |

### Usage

```js
// Shorthand — just pick a layout (defaults to light palette)
Already.init({ el: '#cal', theme: 'hero' });

// Full control
Already.init({
  el: '#cal',
  theme: {
    layout: 'badge',
    palette: 'dark',
    orientation: 'horizontal',  // vertical (default) | horizontal
    imagePosition: 'alternating', // left (default) | right | alternating

    // CSS custom property overrides (applied on top of palette)
    primary: '#e63946',
    radius: '0px',
  },
});
```

Grid view uses the theme's orientation (default: vertical). List view always renders horizontal cards (vertical for compact). The `imagePosition` option only applies in horizontal orientation.

### CSS Custom Properties

Palettes set these properties, except `error`, which has a built-in fallback of `#c0392b` and is used only when you set it. Override any of them in the theme config:

`primary`, `primaryText`, `background`, `surface`, `text`, `textSecondary`, `border`, `borderControl`, `borderGrid`, `error`, `fontFamily`, `fontWeightNormal`, `fontWeightBold`, `fontSizeSm`, `fontSizeBase`, `fontSizeLg`, `radius`, `radiusSm`, `shadow`, `shadowHover`, `highlight`, `spacing`

That list is every `--already-*` custom property the stylesheet uses. A property whose name begins `--_already-` belongs to the stylesheet's own mechanics and is not a theme token: it can change or go in any release.

### Customizing Beyond Built-in Palettes

The four built-in palettes cover common styles, but you can override any CSS custom property directly in the theme config. Any key beyond the fixed theme keys (`layout`, `palette`, `orientation`, `imagePosition`) is converted from camelCase to a CSS custom property (`--already-kebab-case`) and applied to the mount element:

```js
Already.init({
  el: '#cal',
  theme: {
    layout: 'clean',
    palette: 'light',
    // These become CSS custom properties, applied on top of the palette:
    primary: '#2563eb',           // --already-primary
    fontFamily: 'Georgia, serif', // --already-font-family
    radius: '0px',                // --already-radius
    shadow: 'none',               // --already-shadow
  },
});
```

This is equivalent to:

```css
.already {
  --already-primary: #2563eb;
  --already-font-family: Georgia, serif;
  --already-radius: 0px;
  --already-shadow: none;
}
```

The JS approach is useful for runtime changes via `setConfig()`. The CSS approach works for static overrides.

### Custom Layouts

Register your own card layouts via `Already.registerLayout()`:

```js
Already.registerLayout('timeline', (event, options) => {
  const card = document.createElement('div');
  card.className = 'already-card already-card--timeline';
  card.textContent = event.title;
  return card;
});

Already.init({ el: '#cal', theme: { layout: 'timeline' } });
```

The render function receives an event and an options object (`orientation`, `imagePosition`, `index`, `timezone`, `locale`, `config`) and must return an `HTMLElement`. `options.timezone` is the calendar/source-zone fallback, not necessarily the zone times are shown in — built-in layouts render event times in the viewer's local zone (with the source zone appended when it differs). If a custom layout throws or returns something invalid, an error card is rendered in its place and the error is logged via `console.error`. Built-in layout names cannot be overridden. See the [full custom layout reference](docs/configuration.md#custom-layouts) for details.

### Custom Theme Bundles

Package a layout, dimension defaults, constraints, and CSS overrides into a named bundle via `Already.registerTheme()`:

```js
Already.registerTheme("timeline", {
  layout: (event, options) => {
    const card = document.createElement("div");
    card.className = "already-card already-card--timeline";
    card.textContent = event.title;
    return card;
  },
  defaults: { palette: "cool" },
  constraints: { orientation: "vertical" },
  overrides: { primary: "#2563eb", radius: "4px" },
});

// Use it like any built-in theme
Already.init({ el: "#cal", theme: "timeline" });

// Or combine with user overrides
Already.init({ el: "#cal", theme: { layout: "timeline", palette: "dark" } });
```

The bundle's `layout` function is auto-registered so you don't need a separate `registerLayout()` call. Constraints are enforced — a user value that conflicts with a constraint throws (from `init()`) or logs via `console.error` (from `setConfig()`). User CSS overrides win over bundle overrides. `Already.THEMES` is a frozen snapshot of all registered bundles.

See the [full custom theme bundle reference](docs/configuration.md#custom-themes) for all bundle keys, validation rules, and the priority chain.

## Link Extraction

URLs in event descriptions matching known platforms are extracted and rendered as action buttons. The URL is removed from the description text.

| Platform | Example label |
|----------|--------------|
| Eventbrite | RSVP on Eventbrite |
| Google Forms | Fill Out Form |
| Google Maps | View on Map |
| Zoom | Join Zoom |
| Google Meet | Join Google Meet |
| Instagram | Follow @example-org on Instagram |
| Facebook | example-org on Facebook |
| X / Twitter | Follow @example-org on X |
| Reddit | r/ExampleOrg on Reddit |
| YouTube | Watch on YouTube |
| TikTok | @example-org on TikTok |
| LinkedIn | View on LinkedIn |
| Discord | Join Discord |
| Luma | RSVP on Luma |
| Mobilize | RSVP on Mobilize |
| Action Network | Take Action |
| GoFundMe | Donate on GoFundMe |
| Partiful | RSVP on Partiful |

Social platforms auto-detect handles from profile URLs (e.g. `instagram.com/example-org`). Links to individual posts, reels, or status pages get a generic label instead (e.g. "View on Instagram"). Facebook groups and Reddit communities (`/r/`, `/u/`) are recognized as profile-like destinations. Add your own platforms via `knownPlatforms` config.

## Event Images

already-cal collects images from three sources:

1. **Image URLs in the description** (`.png`, `.jpg`, `.gif`, `.webp`) — extracted and removed from rendered text
2. **Google Drive links in the description** (`drive.google.com/file/d/.../view`, `/open?id=...`, `/uc?id=...`) — converted to direct-servable URLs via `lh3.googleusercontent.com` and removed from rendered text. The file must be publicly shared.
3. **Dropbox links in the description** — URLs containing `/scl/fi/`, `/s/`, or on `dl.dropboxusercontent.com` are recognized and normalized to `?raw=1` for direct serving. The file must be publicly shared.
4. **Attachments** with `image/*` MIME type — from Google Calendar or your own data (Drive and Dropbox attachment URLs are also normalized)

The first image is the thumbnail (grid/list views). Multiple images show as a gallery in detail view. Tapping any gallery image opens a fullscreen lightbox overlay. For a recurring event, add the `#already:image-shuffle` flag directive to give each occurrence a stable thumbnail chosen from the event's images, whatever their source, instead of always the first one. The same occurrence always shows the same photo, and the photos vary down the list of occurrences, though two occurrences can land on the same one. See the [directives reference](docs/directives.md#shuffle-the-card-image).

- **Navigation:** Left/Right arrow keys, or on-screen prev/next buttons
- **Dismiss:** Close button, backdrop click, image click, or Escape key
- **Accessibility:** `role="dialog"` with `aria-modal="true"`, focus trapped within the overlay and restored to the gallery image on close
- **Display:** Image counter shows position (e.g. "2 / 5")

To add image attachments via the Google Calendar API, use `supportsAttachments: true` in your update call. Attachments can point to any public URL.

## Attachments

already-cal detects file URLs in event descriptions and surfaces them as downloadable attachments. Any URL ending in a recognized file extension — `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.csv`, `.ppt`, `.pptx`, `.zip`, `.txt` — is extracted from the description text and added to the event's `attachments` array.

Dropbox and Google Drive URLs are normalized to direct-download links before being stored. Each attachment follows this schema:

```js
{ label: 'Download PDF', url: 'https://...', type: 'pdf' }
```

Attachments are rendered as a list of download links in the detail view, below the event description.

## Directives

Directives let you control already-cal behavior directly from event descriptions using a `#already:<type>:<value>` syntax. The `#already:` prefix is case-insensitive. Directives are stripped from the rendered description.

```
#already:instagram:example-org     → "Follow @example-org on Instagram"
#already:image:https://example.com/flyer.png  → adds image to gallery
#already:image:drive:FILE_ID       → Google Drive image by file ID
#already:tag:fundraiser            → filterable tag badge
#already:cost:$25                  → key-value tag badge "cost: $25"
#already:featured                  → pins event to top, adds star badge
#already:composite                 → shows the entries inside this one's hours as its parts
#already:standalone                → keeps this entry out of every composite
#already:part-of                   → lets a composite on another calendar take this entry
#already:hidden                    → hides from views (still accessible via direct link)
#already:image-shuffle             → a stable image per occurrence, chosen from the list by a hash of the occurrence id
#already:rsvp                      → the event takes RSVPs when the host configured onRsvp
#already:website:https://example.com/fest → the detail title links to this page
```

A URL-valued directive pasted into Google Calendar is read from the link the editor turns it into (see [docs/directives.md](docs/directives.md)).

Without the directive, the detail title links to the first plain web link in the description; platform links (Instagram, Zoom, Eventbrite and the rest) stay as their own buttons.

All 18 built-in platforms are supported as directives, plus aliases (`twitter` → X, `meet` → Google Meet, `forms` → Google Forms, `maps` → Google Maps). Directives and URLs are deduplicated — `#already:instagram:foo` and `https://instagram.com/foo` produce one button, not two.

For an occasion made of several calendar entries, such as a weekly dinner and the band that plays during it, see [composite events](docs/directives.md#composite-events).

For the complete reference including all platforms, URL construction, tag types, and deduplication rules, see the **[directives reference](docs/directives.md)**.

## RSVP

Events flagged `#already:rsvp` (or every event, with `rsvpAllEvents: true`) get an RSVP button when you supply `onRsvp`. Every card layout in the grid and list views shows it (on purpose, the month, week and day views do not, including the hover cards in month and week): beside Badge's Details link when the event has one, otherwise in a row of its own at the bottom of the card. Opening it shows the form on its own line, below the Details link when there is one, with its fields at most 24rem wide; when a horizontal card's text column is narrower than 320px as the form opens (a phone, or a narrow column on a wide page), the card hides its image until the form closes so the form gets the card's width. The event detail view shows it as a button. The widget collects a name, an email and a party size and hands them to your function; it never knows where they go.

```js
Already.init({
  el: '#cal',
  google: { apiKey, calendarId },
  onRsvp: Already.rsvpViaFetch('https://your-server.example/rsvp'),
});
```

`Already.rsvpViaFetch(url)` posts `{ eventId, name, email, partySize, website }` as JSON and resolves with the response body; the done line shows `partySize` from the response. Write your own `onRsvp(event, fields)` for any other transport: resolve with `{ partySize }` to confirm, reject to show the failure message. `website` is a honeypot field; a real visitor never fills it. Labels come from `i18n` (`rsvp`, `rsvpName`, `rsvpEmail`, `rsvpPartySize`, `rsvpSubmit`, `rsvpCancel`, `rsvpDone`, `rsvpInvalid`, `rsvpStarted`, `rsvpClosed`, `rsvpFailed`), and the Badge footer's link to the Google event page is labeled `i18n.details`.

Badge's footer link to the Google event page, previously labeled RSVP, is now labeled Details (i18n.details); the RSVP button is separate and appears only when onRsvp is configured.

When `onRsvp` rejects, the form reads the error's `code` to pick its message. Rejections from `rsvpViaFetch` carry `code` and `status`. When the request itself fails, `code` is `network_error` and `status` is 0. When the response is not 2xx, `code` is the body's `error` field if the body is JSON with a string `error`, otherwise `http_<status>` (for example `http_502`), and `status` is the HTTP status. When a 2xx response's body is not JSON or not an object, `code` is `bad_response`. Of these, only a server `error` string from the table below gets a specific message; `network_error`, `http_<status>` and `bad_response` show `rsvpFailed`. A custom `onRsvp` should reject with an error whose `code` is one of these to get the specific message:

| `code` | Message (`i18n` key) |
|--------|----------------------|
| `event_started` | `rsvpStarted` |
| `invalid_field` | `rsvpInvalid` |
| `rsvp_unavailable`, `event_not_found` | `rsvpClosed` |
| any other code, or none | `rsvpFailed` (asks the visitor to try again) |

## Tag Filtering

When events have tags (via `#already:tag:` directives or key-value directives), a filter bar appears above the view. Tags display as clickable pills ordered by frequency.

- Click a pill to filter events to those matching that tag
- Select multiple pills for union/OR filtering (events matching **any** selected tag)
- A "Clear" button appears when tags are selected
- URL-valued tags are excluded from the filter bar (they render as link buttons instead)

The clear button label is configurable via `i18n.clearFilter`.

## Event Deep-Linking

Events can be linked directly via hash or path:

- **Hash:** `#event/<event-id>`, which works on any page. The id is percent-encoded the way `encodeURIComponent` does it, so an id with a space or a non-ASCII character opens too. The widget's own links are written this way, and a link you build by hand should be as well: an id that itself holds a valid escape such as `%41` must be encoded again (`%2541`), while a bare `@` or a malformed escape reads as it is.
- **Path:** `/event/<event-id>` — requires server-side routing to serve the same page

When the hash names a route, it wins over the path. On a page served at `/event/<id>`, the detail view's Back button and the links to other events write the hash, so the visitor can leave the event while the path stays in the address bar. The path's event opens when the hash names no route (a view, `event/<id>`, or `day/<date>`) on arrival, and again when the browser's own Back returns to the URL the visitor arrived on. Once the page has loaded, any other hash the widget does not know (a host's skip link, or the bare `#` a link to `#` leaves) leaves the view alone, and a reload keeps the view the hash names.

Use `initialEvent` to open a specific event on load:

```js
Already.init({
  el: '#cal',
  initialEvent: 'abc123',  // opens detail view for this event ID
  // ...
});
```

Priority order: `initialEvent` > URL hash/path > sessionStorage > `defaultView`. Below `mobileBreakpoint`, `mobileDefaultView` takes the place of the last two.

**Note:** already-cal manages client-side OG meta tags (`og:title`, `og:description`, `og:image`) when viewing event details. This works for JavaScript-rendering crawlers (like Google) but social media crawlers (Facebook, Twitter) that don't execute JS will not see these tags. For full social sharing support, use server-side rendering or a prerender service.

## Description Rendering

Event descriptions are written in **AFL (Already Format Language)** — a superset of plain text, HTML, and markdown that adds comments, directives, and automatic URL extraction. See the **[AFL reference](docs/afl.md)** for the full format specification.

The base format is auto-detected:

- **HTML** (contains `<tag>`) — sanitized to allowed tags and attributes
- **Markdown** (contains `# headings`, `**bold**`, `[links](url)`, `- lists`) — parsed with [marked](https://github.com/markedjs/marked), then sanitized
- **Plain text** (default) — escaped, newlines converted to `<br>`

Comment lines (`// `) are stripped before rendering. Extracted URLs (images, platform links, file attachments, directives) are removed from the rendered description. Sanitization rules are configurable via `sanitization` config.

## Past Events

A toggle button appears when past events exist. Visitors can show/hide past events, and the labels are configurable via `i18n.showPastEvents` and `i18n.hidePastEvents`. The initial state is controlled by `showPastEvents` config.

Toggle state is in-memory only — it resets on page reload. When past events are visible in grid/list views, they are paginated in reverse-chronological order (most recent first) with a separate "Show earlier" button.

## Event Object

Events are enriched with extracted images, links, attachments, tags, and featured/hidden flags. For the full event schema and data pipeline details, see **[docs/event-schema.md](docs/event-schema.md)**.

## Responsive

- **Desktop (>1024px)** — all views, full grid
- **Tablet (768–1024px)** — condensed month, 2-column grid
- **Mobile (<768px)** — defaults to list view, single-column, week view hidden

All breakpoints and mobile behavior are configurable.

## Internationalization

already-cal uses `Intl.DateTimeFormat` for all date/time formatting. Set `locale` and `weekStartDay` to match your audience. All UI strings are overridable via `i18n`.

## Multiple Instances

```js
Already.init({ el: '#events-a', storageKeyPrefix: 'cal-a', ... });
Already.init({ el: '#events-b', storageKeyPrefix: 'cal-b', ... });
```

## Runtime Updates

Update an already-cal instance's config without reinitializing:

```js
const cal = Already.init({ el: '#cal', ... });

// Switch theme at runtime
cal.setConfig({ theme: { layout: 'hero', palette: 'dark' } });

// Or use the global convenience method (single-instance)
Already.setConfig({ theme: { palette: 'warm' } });
```

Palette and CSS override changes are instant (CSS-only, no DOM rebuild). Layout, orientation, and imagePosition changes trigger a view re-render. Invalid values are logged via `console.warn` and ignored.

### Cross-Origin Updates (iframe)

When already-cal runs inside an iframe, use `postMessage`:

```js
const iframe = document.querySelector('iframe');
iframe.contentWindow.postMessage({
  type: 'already:config',
  config: { theme: { layout: 'badge', palette: 'cool' } }
}, '*');
```

Messages must have `type: "already:config"` and a `config` object. Other messages are silently ignored.

### Cleanup

Call `destroy()` to remove all event listeners, clear the mount element, and clean up CSS class/attributes:

```js
cal.destroy();
```

## Accessibility

- Every event opens through a real link: the card's title, a day row's title, a month chip, or a week block. Cards are not buttons, so the RSVP button, the Details link, and any link in a description inside them are ordinary controls, and a middle click opens the event in a new tab
- Event titles, chips, and blocks are anchors; the widget's own rules keep their colour, underline, background, bottom border, and box shadow against a host page's descendant anchor rules (`.page a`, `a:visited`)
- The RSVP button is named after its event ("RSVP for Burger Night")
- Keyboard navigation: Enter on an event link opens it; Enter/Space on buttons; arrow keys in image galleries and lightbox
- An axe-core check runs over every layout and view in the test suite
- ARIA attributes: `role="tablist"` on view selector, `aria-selected` on active tab, `aria-live="polite"` on the view container, `aria-label` on navigation buttons
- `role="grid"` and `role="gridcell"` on the month view calendar
- `role="dialog"` with `aria-modal="true"` on the image lightbox
- Focus management: back button auto-focused when entering detail view, focus trapped within lightbox and restored on close

## Development

```bash
npm install
npm run build           # build to dist/
npm run dev             # watch mode
npm test                # run tests
npm run test:coverage   # tests with c8 coverage report
npm run lint            # check formatting and lint rules
npm run format          # auto-fix formatting and lint
open dev.html           # local preview with mock data
```

## Documentation

| Document | Description |
|----------|-------------|
| [Configuration Reference](docs/configuration.md) | Every config option with types, defaults, and descriptions |
| [Event Schema](docs/event-schema.md) | Event object fields and data pipeline |
| [Core (server-side entry)](docs/core.md) | DOM-free event enrichment for server-side consumers |
| [Directives Reference](docs/directives.md) | `#already:` directive syntax for all platforms, images, and tags |
| [AFL Reference](docs/afl.md) | Already Format Language: comments, directives, URL extraction, format detection |
| [Architecture](docs/architecture.md) | Technical deep-dive: data pipeline, rendering flow, theme system, lifecycle |
| [Development Guide](docs/development.md) | Project structure, build system, testing, linting, CI |
| [Contributing](CONTRIBUTING.md) | How to contribute: workflow, code style, commit conventions |

## CI/CD

Three GitHub Actions workflows run automatically:

- **Quality** — Biome lint + format check on PRs and pushes to main (path-filtered)
- **Tests** — Node 20/22 matrix with c8 coverage on Node 22, build verification (path-filtered)
- **Release** — Tag-triggered (`v[0-9]*`): tests, builds, creates GitHub Release with dist assets

### Creating a release

1. Bump `version` in `package.json`, commit
2. `git tag v<version>`
3. `git push origin v<version>`
4. The release workflow builds, tests, and creates a GitHub Release with dist assets

## Built with

- Vanilla JavaScript (no framework)
- [esbuild](https://esbuild.github.io/) for bundling (IIFE format, `Already` global)
- [marked](https://github.com/markedjs/marked) for markdown (bundled)
- [Biome](https://biomejs.dev/) for linting and formatting
- [c8](https://github.com/bcoe/c8) for test coverage reporting
- CSS custom properties for theming
- `Intl.DateTimeFormat` for locale-aware formatting

Build outputs: `dist/already-cal.js` (+ sourcemap), `dist/already-cal.min.js`, `dist/already-cal.css`, `dist/already-cal.min.css`, and `dist/already-cal-core.mjs` (the DOM-free server-side entry; see [Core (server-side entry)](docs/core.md)). The default config object is available as `Already.DEFAULTS` for extending (e.g., `Already.DEFAULTS.knownPlatforms`).

## License

[AGPL-3.0](LICENSE)
