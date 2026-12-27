import { marked } from "marked";
import { decodeHtmlEntities } from "./html-entities.js";
import { escapeHtml } from "./sanitize.js";

/**
 * Default tag allow-list. Frozen so consumers can't mutate the shared
 * default at runtime.
 */
export const DEFAULT_ALLOWED_TAGS = Object.freeze([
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
  "h6",
]);

/**
 * Default per-tag attribute allow-list. Frozen (including inner arrays) so
 * consumers can't mutate the shared default at runtime.
 *
 * `rel` is permitted on `<a>` so authors can opt into hints like
 * `external` / `nofollow` / `me`. Independent of this allow-list, the
 * sanitizer additionally FORCES `noopener noreferrer` into the `rel`
 * value on any `<a target="_blank">` — defense-in-depth against
 * window.opener leaks on older browsers without the modern implicit
 * `noopener` default for `_blank`. See `sanitizeAttributes`.
 *
 * The forced rel is UNCONDITIONAL: a consumer who passes a custom
 * `allowedAttrs.a` that omits `rel` does NOT opt out of the security
 * guarantee. The post-filter pass in `sanitizeAttributes` writes `rel`
 * directly on the element after the allow-list strip, so the attribute
 * survives regardless of the consumer's config. Removing `rel` from a
 * custom allow-list only prevents author-supplied `rel` hints from
 * passing through; it cannot disable the noopener/noreferrer force.
 */
export const DEFAULT_ALLOWED_ATTRS = deepFreezeRecord({
  a: ["href", "target", "rel"],
  img: ["src", "alt"],
});

/**
 * `rel` tokens forced onto `<a target="_blank">` regardless of author input.
 * Merged with any tokens the author already supplied so unrelated hints
 * (e.g. `external`, `nofollow`) are preserved.
 *
 * Both tokens are needed:
 * - `noopener` — prevents the opened tab from accessing `window.opener`
 *   and tabnabbing the source page.
 * - `noreferrer` — additionally suppresses the `Referer` header, which
 *   is desirable for embed surfaces where the embedding host may not
 *   want to leak its own URL to outbound destinations.
 *
 * Modern Chrome/Firefox/Safari default `_blank` to behave as if
 * `noopener` were set, but the explicit attribute remains the industry-
 * standard belt-and-suspenders and survives older browsers / nested
 * iframe contexts that don't apply the implicit default consistently.
 */
const FORCED_BLANK_REL_TOKENS = Object.freeze(["noopener", "noreferrer"]);

/**
 * Default URL-scheme allow-list, applied per-attribute.
 * `<a href>` permits http/https/mailto/tel; `<img src>` permits http/https only.
 * Relative URLs (no scheme prefix, e.g. "/path", "#frag", "//host") are ALWAYS
 * allowed regardless of this list — they have no scheme to validate.
 * `data:` is intentionally NOT on the img allow-list — it would let
 * `data:image/svg+xml;base64,...` smuggle SVG XSS through. Operators who need
 * inline data images can override via `config.sanitization.allowedUrlSchemes`.
 *
 * Frozen (including inner arrays) so consumers can't mutate the shared
 * default at runtime.
 */
export const DEFAULT_ALLOWED_URL_SCHEMES = deepFreezeRecord({
  a: ["http", "https", "mailto", "tel"],
  img: ["http", "https"],
});

/**
 * Elements whose children are NOT user-visible content in the normal flow:
 * program source (<script>, <style>), declarative-only (<template>),
 * fallback-when-JS-disabled (<noscript>), or form-state initial-value
 * (<textarea>). When any of these are disallowed, drop the whole element
 * — hoisting their children would render program text or form values as
 * visible content.
 *
 * Frozen so consumers can't mutate the shared default at runtime.
 * Exposed as an array (not a Set) so it's truly immutable — `Object.freeze`
 * is a no-op on Set's prototype methods (`add`/`delete`), so freezing a Set
 * doesn't actually prevent mutation. Exposed for inspection / re-export
 * only — there is intentionally no `config.sanitization.rawTextElements`
 * knob, because dropping these tags whole-element (rather than hoisting
 * children) is a security invariant: an operator who let `<style>` content
 * render as text would expose raw CSS source, and an operator who let
 * `<script>` children render would expose script bodies. The set is
 * deliberately not extensible at config time. Consumers needing different
 * behavior should wrap `sanitizeHtml` or fork the helper.
 */
export const DEFAULT_RAW_TEXT_ELEMENTS = Object.freeze([
  "script",
  "style",
  "noscript",
  "template",
  "textarea",
]);

/** Internal lookup, built at module init from the frozen public list. */
const RAW_TEXT_ELEMENTS_SET = new Set(DEFAULT_RAW_TEXT_ELEMENTS);

const HTML_TAG_RE = /<\/?[a-z][a-z0-9]*[\s>]/i;
// The link branch detects `[text](url)`. Neither class may accept `[`. The
// simpler `\[.+?\]\(.+?\)` is super-linear: on a string like "[a](" repeated,
// every `[` starts a lazy scan to the end of the line looking for a `)` that
// never comes, which takes seconds at a few thousand characters. Excluding
// `[` from both the text and the url classes stops each attempt at the next
// `[`, where the next attempt starts, so no character is scanned by more
// than one attempt and the test is linear. The length bounds are generous
// limits for real links. Cost: link text containing nested brackets
// (`[a [b] c](url)`) or a url containing `[` is not detected by this branch
// alone.
const MARKDOWN_RE =
  /(?:^|\n)#{1,6}\s|(?:^|\n)[-*]\s|\*\*|__|\[[^[\]\n]{1,500}\]\([^[)\n]{1,2000}\)/;
// Extracts the URL scheme (everything before the first colon), case-insensitive.
// Anchored at start with no leading-whitespace allowance because the caller
// (`isUrlSchemeAllowed`) explicitly strips leading C0 controls + space first
// — see the WHATWG URL parser comment there.
const URL_SCHEME_RE = /^([a-z][a-z0-9+.-]*):/i;

/** Auto-detect whether text is HTML, markdown, or plain text. */
export function detectFormat(text) {
  if (!text) return "plain";
  if (HTML_TAG_RE.test(text)) return "html";
  if (MARKDOWN_RE.test(text)) return "markdown";
  return "plain";
}

/** Freeze a record-of-arrays, freezing each inner array as well. */
function deepFreezeRecord(obj) {
  for (const key of Object.keys(obj)) {
    if (Array.isArray(obj[key])) Object.freeze(obj[key]);
  }
  return Object.freeze(obj);
}

/**
 * Normalize per-tag list entries to arrays so `.includes()` always works.
 * Used for both `allowedAttrs` and `allowedUrlSchemes` so callers can pass
 * arrays OR Sets symmetrically — the alternative would be a subtle crash
 * if someone passes a Set to one option but not the other.
 */
function normalizePerTagLists(raw) {
  return Object.fromEntries(
    Object.entries(raw).map(([tag, list]) => [
      tag,
      Array.isArray(list) ? list : Array.from(list),
    ]),
  );
}

/**
 * Drop keys whose values are null/undefined. Used before per-tag merges so
 * that `{ a: null }` from a caller falls back to the default for `<a>` rather
 * than crashing the merge (e.g. `Array.from(null)` throws TypeError).
 */
function dropNullishValues(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));
}

/**
 * Sanitize HTML by removing disallowed tags and attributes.
 *
 * Each `config.sanitization` option has its own merge semantics — see the
 * per-option `@param` docs below. The general principle: per-tag options
 * (`allowedAttrs`, `allowedUrlSchemes`) merge with the defaults so that
 * tightening one tag doesn't accidentally disable the safety rails on
 * others; the flat tag list (`allowedTags`) is replaced wholesale.
 *
 * @param {string} html - raw HTML to sanitize.
 * @param {object} [config] - optional configuration.
 * @param {object} [config.sanitization]
 * @param {string[]|Set<string>} [config.sanitization.allowedTags] - tag
 *   allow-list. REPLACES the default; use the exported `DEFAULT_ALLOWED_TAGS`
 *   to extend, e.g. `[...DEFAULT_ALLOWED_TAGS, "details", "summary"]`. An
 *   empty array or Set IS respected (not coerced to the default — the `||`
 *   fallback only catches `null`/`undefined`/missing), so passing `[]`
 *   correctly means "allow zero tags, hoist everything to text".
 *   `noscript` is dropped even when listed.
 * @param {object} [config.sanitization.allowedAttrs] - per-tag attribute
 *   allow-list. Per-tag MERGE with the defaults — keys you provide override
 *   that tag's allow-list, keys you omit fall back to the default. Per-tag
 *   values may be arrays or Sets (both accepted; normalized to arrays
 *   internally). To disable attributes for a tag entirely, pass that tag
 *   with an empty array (e.g. `{ a: [] }` to allow no attrs on `<a>`).
 *   Setting the entire option to `{}` is indistinguishable from omitting it;
 *   both yield defaults. Per-tag null/undefined values are dropped before
 *   merge so the default for that tag is preserved.
 * @param {object} [config.sanitization.allowedUrlSchemes] - per-tag URL-scheme
 *   allow-list. Same per-tag MERGE semantics as `allowedAttrs`, including
 *   array/Set acceptance and null-drop. Shape: `{ a: ["http", "https", ...],
 *   img: [...] }`. Relative URLs (no scheme prefix, e.g. "/path", "#frag",
 *   "//host") are ALWAYS allowed regardless of this list. Schemes outside
 *   the list cause the attribute to be stripped, but the element survives.
 * @returns {string} sanitized HTML.
 */
export function sanitizeHtml(html, config) {
  const sanitization = config?.sanitization;
  const allowedTags = new Set(
    sanitization?.allowedTags || DEFAULT_ALLOWED_TAGS,
  );
  // Never allowed: the parser below reads its content as elements and the live
  // page reads it as text, so what is cleaned is not what the page would show.
  allowedTags.delete("noscript");
  // Drop null/undefined per-tag values from user input BEFORE merging so they
  // don't shadow the default for that tag (e.g. `{ a: null }` → keep default).
  // Normalize both options to arrays so callers may pass arrays OR Sets
  // symmetrically (avoids a subtle TypeError on `.includes()` mid-render).
  const allowedAttrs = normalizePerTagLists({
    ...DEFAULT_ALLOWED_ATTRS,
    ...dropNullishValues(sanitization?.allowedAttrs ?? {}),
  });
  const allowedUrlSchemes = normalizePerTagLists({
    ...DEFAULT_ALLOWED_URL_SCHEMES,
    ...dropNullishValues(sanitization?.allowedUrlSchemes ?? {}),
  });

  // Parse in a document that has no window. An element of the live document can
  // run event handlers from the markup, even after the walk below detaches it.
  const div = document.implementation
    .createHTMLDocument("")
    .createElement("div");
  div.innerHTML = html;
  sanitizeNode(div, allowedTags, allowedAttrs, allowedUrlSchemes);
  return div.innerHTML;
}

/**
 * Returns true if the URL is acceptable under the per-tag scheme allow-list.
 * Values without a scheme (empty, fragment-only, path-only, protocol-relative)
 * are treated as relative and always allowed.
 *
 * Per the WHATWG URL parser, browsers strip leading C0 controls (0x00-0x1F)
 * and space (0x20) from a URL before parsing, plus embedded tab/LF/CR. Without
 * matching that, an attacker could hide the scheme as `\x01javascript:` or
 * `java\tscript:` and bypass a naive prefix check.
 */
function isUrlSchemeAllowed(url, allowedSchemes) {
  if (url == null) return true;
  // Leading 0x00-0x20 strip + embedded \t\n\r strip, mirroring the WHATWG URL
  // parser. The character class deliberately covers more than just \s: \s
  // doesn't include 0x00-0x08 or 0x0E-0x1F, but browsers do strip those.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: C0 controls are exactly what we need per WHATWG URL parser leading-strip rule.
  const normalized = url.replace(/^[\x00-\x20]+|[\t\n\r]/g, "");
  const match = URL_SCHEME_RE.exec(normalized);
  if (!match) return true; // no scheme → relative URL, allow
  const scheme = match[1].toLowerCase();
  return allowedSchemes.includes(scheme);
}

/**
 * True if `url` may be the href of a link taken from an event's data. Applies
 * the scheme list that `<a href>` in a description gets, so a `javascript:`
 * URL is refused and a relative one is accepted.
 */
export function isSafeLinkUrl(url, config) {
  if (typeof url !== "string" || url === "") return false;
  const schemes =
    config?.sanitization?.allowedUrlSchemes?.a ?? DEFAULT_ALLOWED_URL_SCHEMES.a;
  return isUrlSchemeAllowed(url, Array.from(schemes));
}

/**
 * True if `url` may be the source of an image taken from an event's data.
 * `data:` and `blob:` run nothing in an image, and a host may build its own.
 */
export function isSafeImageUrl(url, config) {
  if (typeof url !== "string" || url === "") return false;
  const schemes =
    config?.sanitization?.allowedUrlSchemes?.img ??
    DEFAULT_ALLOWED_URL_SCHEMES.img;
  return isUrlSchemeAllowed(url, [...schemes, "data", "blob"]);
}

/**
 * Merge author-supplied `rel` tokens with the FORCED_BLANK_REL_TOKENS so
 * `noopener` and `noreferrer` are always present on `<a target="_blank">`
 * regardless of what the author wrote. Whitespace-splits per the HTML
 * spec (rel is a space-delimited token list) and case-insensitively
 * dedupes so an author who wrote `NOOPENER` doesn't end up with both
 * `NOOPENER` and `noopener` in the output. Token order: author tokens
 * first (preserving their intent), then any forced tokens not already
 * present.
 *
 * Author casing is preserved on retained tokens (we only lowercase for
 * dedupe comparison). HTML `rel` tokens are ASCII case-insensitive per
 * spec, so `NOOPENER noreferrer` and `noopener noreferrer` are
 * functionally identical to browsers; we don't normalize because it
 * would silently rewrite author intent.
 *
 * An explicit `rel="opener"` from the author is NOT stripped — it
 * survives alongside the forced `noopener`. Per spec, `noopener` takes
 * precedence in browsers when both are present, so the security
 * guarantee still holds (the opened tab cannot reach `window.opener`).
 */
function mergeRelTokens(existing) {
  const seen = new Set();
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

/**
 * Read `name` from an untrusted node through the getter on `proto`. In a
 * browser, a form's named controls replace the form's own properties: with
 * `<input name="nodeType">` inside it, `form.nodeType` is the input. Reading or
 * calling a member on the node itself would let the markup steer the walk.
 */
function readFrom(proto, node, name) {
  return Reflect.get(proto, name, node);
}

/**
 * Strip attributes whose name isn't in `allowedNames`. For `href` on <a> and
 * `src` on <img>, additionally validate the URL scheme — if the scheme isn't
 * on the allow-list, drop the attribute (but keep the element so link text /
 * image alt survive).
 *
 * Post-filter, `<a target="_blank">` always gets `rel` forced to include
 * `noopener noreferrer` — see FORCED_BLANK_REL_TOKENS for rationale.
 */
function sanitizeAttributes(element, allowedAttrs, allowedUrlSchemes) {
  const { getAttribute, removeAttribute, setAttribute } = Element.prototype;
  const tag = readFrom(Node.prototype, element, "nodeName").toLowerCase();
  const allowedNames = allowedAttrs[tag] || [];
  const schemes = allowedUrlSchemes[tag];
  const attrs = Array.from(readFrom(Element.prototype, element, "attributes"));
  for (const attr of attrs) {
    if (!allowedNames.includes(attr.name)) {
      removeAttribute.call(element, attr.name);
      continue;
    }
    // URL-scheme validation for href/src (only when this tag has a scheme list).
    if (
      schemes &&
      ((tag === "a" && attr.name === "href") ||
        (tag === "img" && attr.name === "src")) &&
      !isUrlSchemeAllowed(attr.value, schemes)
    ) {
      removeAttribute.call(element, attr.name);
    }
  }

  // A named target could load the link into one of the host page's frames,
  // or keep window.opener, so every target but `_self` becomes `_blank`.
  const target = getAttribute.call(element, "target");
  if (tag === "a" && target !== null && target.toLowerCase() !== "_self") {
    setAttribute.call(element, "target", "_blank");
  }

  // Defense-in-depth: window.opener leak via target="_blank". Force
  // `noopener noreferrer` into the rel attribute regardless of what the
  // author wrote. Runs after the allow-list filter so `rel` is already
  // permitted to survive; merges with author tokens to preserve any
  // unrelated hints (external/nofollow/etc.).
  if (
    tag === "a" &&
    (getAttribute.call(element, "target") || "").toLowerCase() === "_blank"
  ) {
    setAttribute.call(
      element,
      "rel",
      mergeRelTokens(getAttribute.call(element, "rel")),
    );
  }
}

/**
 * Walk `node`'s children in-place, removing disallowed elements.
 *
 * Uses a live firstChild/nextSibling walk (not a snapshot) so that when a
 * disallowed wrapper has its children hoisted, those hoisted children are
 * re-examined on the next iteration — otherwise nested disallowed elements
 * (e.g. `<form><input></form>`) would survive because they were not in the
 * original snapshot of the parent's children.
 *
 * Raw-text elements (script/style/noscript/template/textarea) are dropped
 * entirely without hoisting children, so their program/data contents don't
 * leak as visible text.
 *
 * HTML comment nodes (`<!-- ... -->`) pass through unmodified — they are
 * inert (do not execute) so this is safe; documenting it so a future reader
 * doesn't wonder why they aren't filtered.
 */
function sanitizeNode(node, allowedTags, allowedAttrs, allowedUrlSchemes) {
  const proto = Node.prototype;
  const { insertBefore, removeChild } = proto;
  let child = readFrom(proto, node, "firstChild");
  while (child) {
    const next = readFrom(proto, child, "nextSibling");
    if (readFrom(proto, child, "nodeType") === Node.ELEMENT_NODE) {
      const tag = readFrom(proto, child, "nodeName").toLowerCase();
      if (!allowedTags.has(tag)) {
        if (RAW_TEXT_ELEMENTS_SET.has(tag)) {
          // Drop entirely — no hoisting. Preserves the safety property that
          // `<script>alert(1)</script>` produces no visible text.
          removeChild.call(node, child);
          child = next;
          continue;
        }
        // Hoist children, then remove the wrapper. Advance the cursor to the
        // first hoisted child so the loop re-examines it (otherwise newly
        // hoisted siblings would be skipped).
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

// Elements whose content is program text or stylesheet source, not visible
// copy: dropped whole (tag AND contents) before tag stripping so their
// bodies never leak into the plain-text output.
//
// Only the opener is matched by regex here; `[^<>]*` keeps that linear for
// the same reason as BLOCK_TAG_RE/TAG_RE below. A single combined regex
// with a non-greedy `[\s\S]*?<\/\1\s*>` (the previous approach) is
// quadratic when an opener has no matching closer: the engine scans
// forward to the end of the string looking for a closer that isn't there,
// then repeats that full scan for every later opener. stripScriptStyle
// below instead finds each opener with this regex and looks for its
// closer with a plain forward `indexOf`, never backtracking past text it
// already scanned.
const SCRIPT_STYLE_OPEN_RE = /<(script|style)\b[^<>]*>/gi;

/**
 * Remove `<script>`/`<style>` elements, including their contents, from
 * `html` in linear time. See the comment above `SCRIPT_STYLE_OPEN_RE` for
 * why this isn't one combined regex.
 *
 * If an opener's closer is never found, everything from that opener to the
 * end of the string is dropped and scanning stops there: this matches how
 * a real HTML parser treats an unclosed `<script>`/`<style>` (it consumes
 * the rest of the document as element content until EOF). It's also what
 * keeps the function linear: an unclosed opener is discovered by a single
 * forward `indexOf` scan to the end of the string, and once that happens
 * there's nothing left to scan, so the pathological case (many unclosed
 * openers in a row) costs at most one full-length scan for the whole
 * call, not one per opener.
 */
function stripScriptStyle(html) {
  const lower = html.toLowerCase();
  let out = "";
  let cursor = 0; // start of the next not-yet-appended segment of `html`
  SCRIPT_STYLE_OPEN_RE.lastIndex = 0;
  let match = SCRIPT_STYLE_OPEN_RE.exec(html);
  while (match !== null) {
    const name = match[1].toLowerCase();
    const openEnd = SCRIPT_STYLE_OPEN_RE.lastIndex;
    const closerIdx = lower.indexOf(`</${name}`, openEnd);
    if (closerIdx === -1) {
      // No closer anywhere in the rest of the string: keep everything up
      // to this opener, drop the opener through EOF, and stop scanning.
      out += html.slice(cursor, match.index);
      cursor = html.length;
      break;
    }
    const closeTagEnd = html.indexOf(">", closerIdx);
    const afterClose = closeTagEnd === -1 ? html.length : closeTagEnd + 1;
    out += html.slice(cursor, match.index);
    cursor = afterClose;
    SCRIPT_STYLE_OPEN_RE.lastIndex = cursor;
    match = SCRIPT_STYLE_OPEN_RE.exec(html);
  }
  return out + html.slice(cursor);
}

// Block-level tags: replaced with a space so text on either side of them
// doesn't get jammed together ("<p>a</p><p>b</p>" -> "a b", not "ab").
// `[^<>]*` (not `[^>]*`) keeps this linear-time: excluding `<` from the
// attribute-content class means a stray `<` with no matching `>` fails the
// match at that position in O(1) instead of backtracking through the rest
// of the string.
const BLOCK_TAG_RE =
  /<\/?(?:br|p|div|li|ul|ol|tr|td|h[1-6]|blockquote|hr)\b[^<>]*>/gi;

// Catch-all for any remaining (inline) tag, replaced with nothing so
// "Doors at <b>7pm</b>." becomes "Doors at 7pm." with no injected space.
// `[^<>]*`, not `[^>]*`: the latter is quadratic on a string of unclosed
// `<` characters (each failed match backtracks through the rest of the
// string before advancing), because `[^>]*` happily consumes `<` too.
// Excluding `<` bounds the backtrack to the run up to the next `<` or `>`.
const TAG_RE = /<[^<>]*>/g;

/** Strip HTML markup for plain-text output. See the tag-class comments above. */
function stripHtml(html) {
  return stripScriptStyle(html).replace(BLOCK_TAG_RE, " ").replace(TAG_RE, "");
}

/**
 * Most characters of a Markdown description that `plainTextDescription`
 * hands to `marked.parse`. marked (v15) is super-linear on some inputs, so
 * this caps the cost on descriptions an attacker controls. Unclosed link
 * syntax with empty link text, "[](" or "![](" repeated, is the slowest
 * input found and is roughly cubic: 31 to 38 ms at 1,000 characters (best of
 * five runs), about 0.5 s at 2,000, and 3 to 7 s at 4,000. "[a](" and
 * "![a](" repeated take about half as long. "__a" repeated is quadratic,
 * 4 s at 64,000. These are marked 15.0.12 on Node 26, on one shared
 * development machine. At 500 the same inputs take about 4 ms, and the cost
 * is paid once per event, so a calendar of many hostile events multiplies
 * it. The 250 to 500 characters that are parsed still come out as more
 * than the 200 or so characters a link preview shows, unless most of them
 * are link markup.
 */
const MARKDOWN_PARSE_LIMIT = 500;

// marked's time grows much faster than the text on these: `[` and `(` that
// nothing closes, marks such as `*` that close nothing, web and email
// addresses, words of thousands of characters, tables, whose short rows it
// fills up to the widest one, quotes, which it parses again for each level and
// each line, and long runs of spaces or empty lines, which plainSpaces
// shortens. The limits are well above what a written description holds, except
// one with a very long text or many dividers of marks, which is then shown as
// it was typed.
const MAX_MARKDOWN_LENGTH = 10000;
const MAX_BRACKETS = 300;
const MAX_OPEN_BRACKETS = 100;
const WHOLE_LINK_RE =
  /\[[^[\]\n]*\]\((?:[^()\s]|\([^()\s]*\))+(?: "[^"\n]*")?\)/g;
const MAX_MARK_CHARS = 1000;
// `**text**` and the like, set apart as a word. marked finds the end of each
// at once, so they do not count as marks.
const WHOLE_MARK_RE =
  /(?:^|[\s(])(\*\*|__|[*_`])[^\s*_~`!<[\]\\](?:[^\n*_~`!<[\]\\]{0,200}[^\s*_~`!<[\]\\])?\1(?=[\s.,:;)]|$)/gm;
const MAX_QUOTE_LINES = 100;
const MAX_TABLE_CELLS = 5000;
const MAX_OPEN_PARENS = 100;
const MAX_ADDRESSES = 300;
const LONG_WORD_RE = /[!-~]{1001}/;
const MAX_LINE_NESTING = 3;
const LINE_MARKER = "[ \\t]*(?:>|(?:[-+*]|\\d{1,9}[.)])(?=[ \\t]))";
const QUOTE_LINE_RE = new RegExp(
  `^(?:${LINE_MARKER}){0,${MAX_LINE_NESTING}}?[ \\t]*>`,
  "gm",
);
// A divider such as `* * * * *` is not a nested list.
const NESTED_LINE_RE = new RegExp(
  `^(?![ \\t]*([-*])(?:[ \\t]*\\1){2,}[ \\t]*$)(?:${LINE_MARKER}){${MAX_LINE_NESTING + 1}}`,
  "m",
);

/** Most cells a Markdown table in this text could have. */
function tableCells(text) {
  const lines = text.split("\n");
  const widest = lines.reduce(
    (most, line) => Math.max(most, line.split("|").length),
    0,
  );
  return widest > 1 ? widest * lines.length : 0;
}

/** Whether marked could take long enough on this text to stall the page. */
function isCostlyMarkdown(text) {
  const count = (re, from = text) => from.match(re)?.length ?? 0;
  const unlinked = text.replace(WHOLE_LINK_RE, "");
  return (
    text.length > MAX_MARKDOWN_LENGTH ||
    count(/\[/g) > MAX_BRACKETS ||
    count(/\[/g, unlinked) > MAX_OPEN_BRACKETS ||
    text.replace(WHOLE_MARK_RE, "").replace(/[^*_~`!]+/g, "").length >
      MAX_MARK_CHARS ||
    count(QUOTE_LINE_RE) > MAX_QUOTE_LINES ||
    tableCells(text) > MAX_TABLE_CELLS ||
    count(/\(/g, unlinked.replace(/\([^()]*\)/g, "")) > MAX_OPEN_PARENS ||
    count(/www\.|:\/\/|@/gi) > MAX_ADDRESSES ||
    LONG_WORD_RE.test(text) ||
    NESTED_LINE_RE.test(text)
  );
}

/** The text with the line ends marked reads it with, long runs of empty lines
 *  as one, and long runs of spaces within a line as at most 100 plain ones.
 *  marked's link rule tries every way to split such a run, in two places for
 *  plain spaces and in three for others, such as non-breaking ones. */
function plainSpaces(text) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\n\s{50,}/g, "\n\n")
    .replace(/[^\S\n]{9,}/g, (run) => " ".repeat(Math.min(run.length, 100)));
}

// An HTML parser opens each formatting element that is still open again after
// every tag that closed it by mistake, so a small text can become a great many
// elements. It keeps at most three equal ones of each kind open, and one <a>.
// It also takes time that grows with the square of the elements open at once
// and of the attributes in one tag, which the first two limits bound.
const MAX_HTML_LENGTH = 50000;
const MAX_HTML_TAGS = 4000;
const MAX_HTML_ELEMENTS = 20000;
const FORMATTING_TAG_RE =
  /<(?:a|b|big|code|em|font|i|nobr|s|small|strike|strong|tt|u)(?=[\s/>])/gi;

/** Where the tag whose name ends at `at` ends, as an HTML parser reads its
 *  attributes: a `>` in a quoted value does not end it. */
function tagEnd(html, at) {
  let quote = "";
  let named = false; // an attribute name came before, so `=` starts its value
  let value = false; // the next character that is not a space starts a value
  let bare = false; // inside a value without quotes
  for (let i = at; i < html.length; i++) {
    const ch = html[i];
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
  return html.length;
}

/** Whether the HTML could take long enough to parse to stall the page. */
function isCostlyHtml(html) {
  const tags = html.match(/<[a-z/!?]/gi)?.length ?? 0;
  if (html.length > MAX_HTML_LENGTH || tags > MAX_HTML_TAGS) return true;
  const kinds = new Set();
  for (const { 0: open, index } of html.matchAll(FORMATTING_TAG_RE)) {
    const at = index + open.length;
    const end = open.toLowerCase() === "<a" ? at : tagEnd(html, at);
    // Only the name: `a=x` and `a=X` make two different elements.
    kinds.add(open.toLowerCase() + html.slice(at, end));
    if (tags * (3 * kinds.size + 1) > MAX_HTML_ELEMENTS) return true;
  }
  return false;
}

/**
 * `marked.parse(text)` for at most the first MARKDOWN_PARSE_LIMIT characters.
 * A longer description is cut at the last newline before the limit if that
 * newline is in the second half of the limit, or else at the last newline or
 * space, whichever is later, if that is in the second half, so a line or word
 * is not split in two. If there is neither, it cuts at the limit, never
 * inside a surrogate pair. A cut in the first half is never used because it
 * would leave most of the parse budget unused. A cut that follows a `<`
 * with no `>` between them, as inside a tag, moves back to that `<` if it
 * is in the second half. The rest is appended unparsed, with every `<` that
 * does not start a tag, comment, or doctype escaped. The caller strips tags
 * and decodes entities from the whole result, so that rest still comes out
 * as readable text; only its Markdown syntax (such as `**` or `[text](url)`)
 * is left in place.
 */
function markdownToHtmlBounded(source) {
  const text = plainSpaces(source);
  if (isCostlyMarkdown(text.slice(0, MARKDOWN_PARSE_LIMIT))) {
    return escapeNonTagLt(text);
  }
  if (text.length <= MARKDOWN_PARSE_LIMIT) return marked.parse(text);
  const head = text.slice(0, MARKDOWN_PARSE_LIMIT);
  const newline = head.lastIndexOf("\n");
  let cut =
    newline >= MARKDOWN_PARSE_LIMIT / 2
      ? newline
      : Math.max(newline, head.lastIndexOf(" "));
  if (cut < MARKDOWN_PARSE_LIMIT / 2) {
    cut = MARKDOWN_PARSE_LIMIT;
    // Don't split a UTF-16 surrogate pair (an emoji, say) in two.
    const code = text.charCodeAt(cut - 1);
    if (code >= 0xd800 && code <= 0xdbff) cut -= 1;
  }
  // A cut inside a tag would hand its first half to marked and its second
  // half to the unparsed rest, and neither would be stripped as a tag, so
  // cut before the tag's `<` instead.
  const lt = head.lastIndexOf("<", cut - 1);
  if (lt >= MARKDOWN_PARSE_LIMIT / 2 && lt > head.lastIndexOf(">", cut - 1)) {
    cut = lt;
  }
  return `${marked.parse(text.slice(0, cut))}\n${escapeNonTagLt(text.slice(cut))}`;
}

// Every `<` that does not start a tag, an HTML comment, or a doctype is
// escaped, so the caller's tag stripping keeps text such as "a < b and c > d",
// "a </ b > c", "<? y >", "<b.c>", and "<foo@bar.com>". A tag here is `<`,
// an optional `/`, a letter, then letters, digits, or `-`, then whitespace,
// `/`, or `>`. The parsed head keeps the same text through marked.
const NON_TAG_LT_RE = /<(?!\/?[a-z][a-z0-9-]*[\s/>]|!--|!doctype)/gi;

function escapeNonTagLt(text) {
  return text.replace(NON_TAG_LT_RE, "&lt;");
}

/**
 * Plain text of an enriched event's description, for places that cannot show
 * markup, such as link-preview text. Public core API (see src/core.js). The
 * output is unescaped plain text: decoded entities can leave literal `<` or
 * `&` characters in the result (e.g. a description containing `&amp;lt;3`
 * decodes to `<3`), so a caller embedding the result in HTML or an HTML
 * attribute must escape it itself. The contract is readable plain text;
 * exact whitespace and entity output may change between minor versions.
 * Only the first 500 characters of a Markdown description are parsed as
 * Markdown, and the rest keeps its Markdown syntax (see
 * MARKDOWN_PARSE_LIMIT and docs/core.md). Uses no DOM, so it runs in Workers.
 */
export function plainTextDescription(event) {
  const text = typeof event?.description === "string" ? event.description : "";
  if (!text) return "";
  const format = event.descriptionFormat ?? detectFormat(text);
  const html = format === "markdown" ? markdownToHtmlBounded(text) : text;
  const stripped = format === "plain" ? html : stripHtml(html);
  return decodeHtmlEntities(stripped).replace(/\s+/g, " ").trim();
}

/** The text of HTML with its line breaks, for a description that is not
 *  rendered. */
function textOfHtml(html) {
  const lines = stripScriptStyle(html)
    .replace(/\s+/g, " ")
    .replace(BLOCK_TAG_RE, "\n")
    .replace(TAG_RE, "");
  return decodeHtmlEntities(lines)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

function escapedText(text) {
  return escapeHtml(text).replace(/\n/g, "<br>");
}

// The limits bound one description, and a view may show hundreds. Once those
// rendered without a pause have taken this long, the rest are shown as plain
// text until the page has had a turn.
const RENDER_BUDGET_MS = 1000;
let renderedMs = 0;
let resetQueued = false;

function spendRenderTime(ms) {
  renderedMs += ms;
  if (resetQueued) return;
  resetQueued = true;
  setTimeout(() => {
    renderedMs = 0;
    resetQueued = false;
  });
}

/**
 * Render event description text as sanitized HTML based on auto-detected
 * format. Text that would take too long to parse, or that cannot be parsed,
 * is shown as plain text. Public API: a custom layout must use this, because
 * `event.description` itself is not sanitized.
 */
export function renderDescription(text, config) {
  if (!text) return "";
  const format = detectFormat(text);
  if (format === "plain") return escapedText(text);
  const start = performance.now();
  try {
    if (renderedMs < RENDER_BUDGET_MS) {
      const source = format === "html" ? text : plainSpaces(text);
      if (format === "html" || !isCostlyMarkdown(source)) {
        const html = format === "html" ? text : marked.parse(source);
        if (!isCostlyHtml(html)) return sanitizeHtml(html, config);
      }
    }
  } catch (err) {
    // Such as a stack overflow on deeply nested markup.
    console.warn("already-cal: description shown as plain text:", err);
  } finally {
    spendRenderTime(performance.now() - start);
  }
  return escapedText(format === "html" ? textOfHtml(text) : text);
}
