import {
  deriveTypeFromMimeType,
  extractAttachmentTokens,
  labelForType,
} from "./util/attachments.js";
import { stripComments } from "./util/comments.js";
import {
  detectFormat,
  isSafeImageUrl,
  isSafeLinkUrl,
} from "./util/description.js";
import { extractDirectives, FLAG_FIELDS } from "./util/directives.js";
import { stableIndex } from "./util/hash.js";
import { extractImageTokens, normalizeImageUrl } from "./util/images.js";
import { extractLinkTokens } from "./util/links.js";
import { URL_PATTERN } from "./util/sanitize.js";
import { TokenSet } from "./util/tokens.js";

/** Load event data from the configured source (pre-loaded, fetch URL, or Google Calendar API). */
export async function loadData(config) {
  let data;

  // Mode 1: Pre-loaded data
  if (config.data) {
    // Auto-detect raw Google Calendar API response (has `items` instead of `events`)
    if (config.data.items && !config.data.events) {
      data = transformGoogleEvents(config.data, config);
    } else {
      data = config.data;
    }
  }
  // Mode 2: Fetch from URL
  else if (config.fetchUrl) {
    const res = await fetch(config.fetchUrl);
    if (!res.ok) throw new Error(`Failed to fetch events: ${res.status}`);
    data = await res.json();
  }
  // Mode 3: Direct Google Calendar API
  else if (config.google) {
    data = await fetchGoogleCalendar(config.google, config);
  } else {
    throw new Error(
      "already-cal: No data source configured. Provide data, fetchUrl, or google config.",
    );
  }

  // Enrich events: extract images/links from descriptions for all data sources
  if (data.events) {
    data = {
      ...data,
      events: objectsOf(data.events).map((event) => enrichEvent(event, config)),
    };
  }

  // Apply eventTransform
  if (config.eventTransform && data.events) {
    data = { ...data, events: data.events.map(config.eventTransform) };
  }

  // Apply eventFilter
  if (config.eventFilter && data.events) {
    data = { ...data, events: data.events.filter(config.eventFilter) };
  }

  return data;
}

/** The objects of a list. Data from a feed or a host page may hold anything. */
function objectsOf(list) {
  return Array.isArray(list)
    ? list.filter((item) => item && typeof item === "object")
    : [];
}

function textOr(value, fallback) {
  return typeof value === "string" ? value : fallback;
}

// Views turn these into text, which throws for some objects. A host page may
// give a Date for `start` and `end`.
const TEXT_FIELDS = ["id", "title", "location", "start", "end"];

function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.getTime !== "function"
  );
}

function isHttpString(value) {
  return typeof value === "string" && value.startsWith("http");
}

const TRAILING_PUNCTUATION = ".,;:!?'*";
const IMG_SRC_PREFIX_RE = /\bsrc\s*=\s*["']?$/i;
const HOSTED_URL_RE = /^https?:\/\/[^/\s?#:]/i;

function countChar(text, ch) {
  let n = 0;
  for (let i = text.indexOf(ch); i !== -1; i = text.indexOf(ch, i + 1)) n++;
  return n;
}

/**
 * Drops trailing prose punctuation and unbalanced `)`, each of which can
 * expose the other, in one backward pass. Moving an end index instead of
 * re-slicing or re-matching keeps a long run of either character linear.
 */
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

/**
 * First plain URL in the text. A URL that is an <img> src is page furniture,
 * not the event's page. Only the first candidate is considered on purpose: a
 * description whose first link is junk is one the owner should fix with the
 * `website` directive, not one we guess a better link for.
 */
function firstPlainUrl(text) {
  for (const match of text.matchAll(URL_PATTERN)) {
    const before = text.slice(Math.max(0, match.index - 16), match.index);
    if (IMG_SRC_PREFIX_RE.test(before)) continue;
    const url = trimProse(match[0]);
    return HOSTED_URL_RE.test(url) ? url : null;
  }
  return null;
}

/** Enrich a raw event: extract directives, images, links, attachments, and tags from description. */
export function enrichEvent(source, config) {
  const event = { ...source };
  for (const field of TEXT_FIELDS) {
    if (isPlainObject(event[field])) delete event[field];
  }
  let description = textOr(event.description, "");
  const isSafeImage = (url) => isSafeImageUrl(url, config);
  let image = isSafeImage(event.image) ? event.image : null;
  let images = Array.isArray(event.images)
    ? event.images.filter(isSafeImage)
    : [];
  let links = objectsOf(event.links);
  const flags = {};
  for (const field of FLAG_FIELDS.values())
    flags[field] = event[field] || false;

  const tokenSet = new TokenSet();

  // Step 0: Strip AFL comments (// lines)
  description = stripComments(description);

  // Step 1: Extract directives (#already: syntax)
  if (description) {
    const result = extractDirectives(description);
    description = result.description;
    tokenSet.addAll(result.tokens);
    for (const field of FLAG_FIELDS.values()) {
      if (result[field]) flags[field] = true;
    }
  }

  // Step 2: Extract images from description if not already set
  if (images.length === 0 && description) {
    const result = extractImageTokens(description, config);
    description = result.description;
    tokenSet.addAll(result.tokens);
  }

  // Fallback: check attachments for images
  const attachmentImages = getImagesFromAttachments(
    event._imageAttachments || event.attachments,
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
          metadata: {},
        });
      }
    }
  }

  // Step 3: Extract links from description if not already populated
  if (links.length === 0 && description) {
    const result = extractLinkTokens(description, config);
    description = result.description;
    tokenSet.addAll(result.tokens);
  }

  // Step 4: Extract file attachments from description
  let attachments = objectsOf(event.attachments);
  if (description) {
    const result = extractAttachmentTokens(description, config);
    if (result.tokens.length > 0) {
      tokenSet.addAll(result.tokens);
      description = result.description;
    }
  }

  // Build output arrays from token set
  const imageTokens = tokenSet.ofType("image");
  if (imageTokens.length > 0 && images.length === 0) {
    images = imageTokens.map((t) => t.url).filter(isSafeImage);
  }
  // #already:image-shuffle: pick which image leads per occurrence instead of
  // always the first directive. Keyed by the occurrence's own id: the same
  // id always gives the same index, so the same occurrence always leads
  // with the same image.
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
      type: t.metadata.fileType || "file",
    }));
    attachments = [...attachments, ...tokenAttachments];
  }

  // Build tags from tag tokens, merging with any existing tags
  const tagTokens = tokenSet.ofType("tag");
  const existingTags = (Array.isArray(event.tags) ? event.tags : []).filter(
    (tag) => typeof tag === "string" || (tag && typeof tag === "object"),
  );
  const tags = [
    ...existingTags,
    ...tagTokens.map((t) => ({ key: t.metadata.key, value: t.metadata.value })),
  ];

  // Detect format if not set
  const descriptionFormat =
    event.descriptionFormat || detectFormat(description);

  // Pre-set wins, then the website directive, then the first plain URL left
  // in the description after every other extractor has taken its share.
  const directiveWebsite = tagTokens.find(
    (t) => t.metadata.key === "website" && isHttpString(t.metadata.value),
  );
  // An event enriched earlier (an older core.js, a cached fetchUrl payload)
  // arrives with the directive stripped and its tag already in place.
  const existingWebsiteTag = existingTags.find(
    (t) => t.key === "website" && isHttpString(t.value),
  );
  const website = isHttpString(event.website)
    ? event.website
    : existingWebsiteTag
      ? existingWebsiteTag.value
      : directiveWebsite
        ? directiveWebsite.metadata.value
        : firstPlainUrl(description);

  // Every consumer, custom layouts included, may put these in an href.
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
    htmlLink: isSafeLinkUrl(event.htmlLink, config) ? event.htmlLink : "",
  };
}

async function fetchGoogleCalendar(
  { apiKey, calendarId, maxResults = 50 },
  config,
) {
  const now = new Date().toISOString();
  const url =
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events` +
    `?key=${apiKey}&timeMin=${now}&singleEvents=true&orderBy=startTime&maxResults=${maxResults}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Google Calendar API error: ${res.status}`);
  const data = await res.json();
  return transformGoogleEvents(data, config);
}

function getImagesFromAttachments(attachments) {
  return objectsOf(attachments)
    .filter((a) => textOr(a.mimeType, "").startsWith("image/"))
    .map((a) => normalizeImageUrl(textOr(a.fileUrl || a.url, "")))
    .filter(Boolean);
}

/**
 * Turn one raw Google Calendar API event into the event the widget renders.
 * Public core API (see src/core.js): the widget and server-side consumers
 * both call this, so they interpret event content identically. `config` is
 * passed straight through to `enrichEvent` and its extractors uncombined
 * with `CONTENT_DEFAULTS`: each extractor already falls back to its own
 * default (e.g. `config?.imageExtensions || DEFAULT_IMAGE_EXTENSIONS`) when
 * a key is missing, so an empty or partial `config` behaves identically to
 * one explicitly spread with `CONTENT_DEFAULTS`.
 */
export function enrichGoogleEvent(item, config) {
  // Separate image attachments from file attachments.
  // Image attachments keep mimeType so getImagesFromAttachments can process them.
  // File attachments get normalized to {label, url, type} schema.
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
        type,
      });
    }
  }

  // Build base event shape: enrichEvent handles description extraction.
  // _imageAttachments is internal, stripped by enrichEvent before returning.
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
      ...(item._sourceKey !== undefined ? { _sourceKey: item._sourceKey } : {}),
    },
    config,
  );
}

/** Transform raw Google Calendar API response into already-cal data format. */
export function transformGoogleEvents(googleData, config) {
  const events = objectsOf(googleData.items).map((item) =>
    enrichGoogleEvent(item, config),
  );

  return {
    events,
    calendar: {
      name: googleData.summary || "",
      description: googleData.description || "",
      timezone: googleData.timeZone || "UTC",
    },
    generated: new Date().toISOString(),
  };
}
