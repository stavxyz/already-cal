const { describe, it, before } = require("node:test");
const assert = require("node:assert");

// Server-side consumers run enrichGoogleEvent and plainTextDescription on
// event descriptions that anyone who can edit a calendar controls. Each input
// below is one that a super-linear regex or an uncapped marked.parse would
// take from hundreds of milliseconds to minutes on, so each must stay linear.
// Each test times the input at 128,000 and at 512,000 characters, taking runs
// alternately so a burst of machine load hits both lengths, and requires the
// best longer run to take less than 8 times as long as the best shorter run,
// plus 10 ms for timer noise on inputs that finish in under a millisecond. It
// takes at least 3 runs of each and, while the ratio is over, up to 9,
// because other load on the machine can slow every run of one length for a
// while. Linear work measured 4 to 7 times growth over that step, which
// leaves little headroom under 8; inputs that finish in a few milliseconds
// vary more, which the 10 ms allowance covers. Quadratic work grows about 16
// times (a reintroduced per-match strip loop measured 11 to 17), so the
// ratio separates them without depending on how fast the machine is. The absolute
// ceiling at 512,000 characters catches a cost that is large at both
// lengths, such as a Markdown parse limit raised far enough that marked's
// cubic cost dominates. Run with `npm run test:perf`, not inside the
// parallel `npm test`, whose other test files skew the timings.
const SHORT = 128000;
const LONG = 512000;
const MAX_GROWTH = 8;
const NOISE_MS = 10;
const CEILING_MS = 1000;
const MIN_RUNS = 3;
const MAX_RUNS = 9;

function repeatTo(unit, length) {
  return unit.repeat(Math.ceil(length / unit.length)).slice(0, length);
}

function sequenceTo(unit, length) {
  let out = "";
  for (let i = 0; out.length < length; i++) out += unit(i);
  return out.slice(0, length);
}

const INPUTS = {
  '"[a](" repeated': (n) => repeatTo("[a](", n),
  '"**a" repeated': (n) => repeatTo("**a", n),
  '"__a" repeated': (n) => repeatTo("__a", n),
  '"# " lines': (n) => repeatTo("# \n", n),
  '"- " lines': (n) => repeatTo("- \n", n),
  '"<a " repeated': (n) => repeatTo("<a ", n),
  'unclosed "<" repeated': (n) => repeatTo("<", n),
  '"&#" and digits': (n) => `&#${"1".repeat(n - 2)}`,
  '"&#1" repeated': (n) => repeatTo("&#1", n),
  '"http://" repeated': (n) => repeatTo("http://", n),
  "one long URL": (n) => `https://example.com/${"a".repeat(n - 20)}`,
  '"#already:" repeated': (n) => repeatTo("#already:", n),
  '"#already:x" lines': (n) => repeatTo("#already:x \n", n),
  '"#already:x:<a href="h"" repeated': (n) =>
    repeatTo('#already:x:<a href="h"', n),
  '"#already:x:<a href="" repeated': (n) => repeatTo('#already:x:<a href="', n),
  '"#already:x:<a " repeated': (n) => repeatTo("#already:x:<a ", n),
  '"#already:x:<a " then "href="x" " repeated': (n) =>
    `#already:x:<a ${repeatTo('href="x" ', n - 14)}`,
  '"#already:x:<a href=\'" then one long run': (n) =>
    `#already:x:<a href='${"a".repeat(n - 27)}">x</a>`,
  '"// " comment lines': (n) => repeatTo("// x\n", n),
  "a long text, then paragraphs filled by a comment": (n) =>
    `${"a".repeat(n / 2)}${repeatTo("<p>// </p>", n / 2)}`,
  "a long whitespace run, then paragraphs filled by a comment": (n) =>
    `x${" ".repeat(n / 2 - 1)}${repeatTo("<p>// </p>", n / 2)}`,
  "Markdown with unclosed links": (n) => `**x** ${repeatTo("[a](", n - 6)}`,
  "Markdown with unclosed image links": (n) =>
    `**x** ${repeatTo("![a](", n - 6)}`,
  "one long whitespace run": (n) => `a${" ".repeat(n - 2)}b`,
  "<br> then a long whitespace run": (n) => `x<br>${" ".repeat(n - 6)}y`,
  "URL path of slashes": (n) => `https://x.com${"/".repeat(n - 14)}a`,
  "URL of dots then a letter": (n) => `https://a${".".repeat(n - 10)}x`,
  "URL of dots and commas then a letter": (n) =>
    `https://a${".,".repeat((n - 10) / 2)}x`,
  "URL of closing parentheses": (n) => `https://a.com/${")".repeat(n - 14)}`,
  "Eventbrite URL of digits": (n) =>
    `https://eventbrite.com/e/${"1".repeat(n - 26)}a`,
  "distinct PDF URLs": (n) => sequenceTo((i) => `https://a.co/${i}.pdf `, n),
  "distinct image URLs": (n) => sequenceTo((i) => `https://a.co/${i}.png `, n),
  "distinct directives": (n) => sequenceTo((i) => `#already:tag:t${i}\n`, n),
  // With no space or newline to cut at, marked gets the whole parse limit of
  // "[](", the slowest input found for it, so raising the limit several
  // times over shows here.
  "Markdown with unclosed empty links and no spaces": (n) =>
    `**x**${repeatTo("[](", n - 5)}`,
  "Markdown with unclosed empty image links and no spaces": (n) =>
    `**x**${repeatTo("![](", n - 5)}`,
};

function time(enrichGoogleEvent, plainTextDescription, description) {
  const start = performance.now();
  const event = enrichGoogleEvent({ id: "e", description }, {});
  plainTextDescription(event);
  return performance.now() - start;
}

describe("adversarial descriptions", () => {
  let enrichGoogleEvent;
  let plainTextDescription;
  before(async () => {
    ({ enrichGoogleEvent, plainTextDescription } = await import(
      "../../src/core.js"
    ));
    // Warm up so one-time JIT and regex compilation isn't timed below.
    for (const make of Object.values(INPUTS)) {
      plainTextDescription(
        enrichGoogleEvent({ id: "w", description: make(1000) }, {}),
      );
    }
  });

  for (const [label, make] of Object.entries(INPUTS)) {
    it(`${label}: time grows less than ${MAX_GROWTH}x from ${SHORT} to ${LONG} characters`, () => {
      const short = make(SHORT);
      const long = make(LONG);
      assert.strictEqual(short.length, SHORT);
      assert.strictEqual(long.length, LONG);
      let tShort = Number.POSITIVE_INFINITY;
      let tLong = Number.POSITIVE_INFINITY;
      for (let run = 1; run <= MAX_RUNS; run++) {
        tShort = Math.min(
          tShort,
          time(enrichGoogleEvent, plainTextDescription, short),
        );
        tLong = Math.min(
          tLong,
          time(enrichGoogleEvent, plainTextDescription, long),
        );
        if (run >= MIN_RUNS && tLong < MAX_GROWTH * tShort + NOISE_MS) break;
      }
      const times = `${tShort.toFixed(1)} ms at ${SHORT}, ${tLong.toFixed(1)} ms at ${LONG}`;
      assert.ok(tLong < MAX_GROWTH * tShort + NOISE_MS, times);
      assert.ok(tLong < CEILING_MS, times);
    });
  }
});

// These are slow at lengths far below the ones above, so what is checked is
// the time itself, at the lengths people do write.
describe("descriptions built to stall the Markdown and HTML parsers", () => {
  const quotes = (depth, lines, sep) =>
    Array.from(
      { length: lines },
      (_, i) => `${">".repeat(1 + ((lines - i - 1) % depth))}a`,
    ).join(sep);
  const SLOW = {
    "nested quotes": () => quotes(30, 30, "\n"),
    "quotes within the depth limit": () => quotes(3, 100, "\nb\n"),
    "list markers and quotes": () => repeatTo("> - > a\nb\n", 1000),
    "unclosed links": () => repeatTo("[](", 299),
    "unclosed emphasis": () => repeatTo("*a ", 2990),
    "open parentheses in a link": () => `![a](${repeatTo("(", 9900)}`,
    "a run of spaces": () => `![a](${repeatTo(" ", 9900)}b`,
    "a run of non-breaking spaces": () => `[a](${repeatTo("\u00a0", 9900)}b`,
    "a table with short rows": () =>
      `${"a|".repeat(1200)}\n${"-|".repeat(1200)}\n${"a\n".repeat(1200)}`,
    "a table with old line ends": () =>
      `a|${"a|".repeat(1100)}\r${"-|".repeat(1101)}\r${"a\r".repeat(2700)}`,
    "a run of empty lines": () => `[a](${repeatTo(" \n", 9000)}b`,
    "formatting tags that never end": () => `<p>${repeatTo('<b a="', 9900)}`,
    "a run of underscores": () => repeatTo("_", 990),
    "long text of unclosed marks": () => repeatTo("*a [](", 9000),
  };
  const LIMIT_MS = 1000;
  let mod;
  before(async () => {
    require("../setup-dom.cjs");
    mod = await import("../../src/util/description.js");
    mod.renderDescription("**x** [a](https://example.com)\n\n> b");
  });

  it(`fifty events with costly descriptions: under ${LIMIT_MS} ms`, () => {
    const start = performance.now();
    for (let i = 0; i < 50; i++) {
      mod.renderDescription(`**${i}** ${repeatTo("![](", 1196)}`);
      mod.renderDescription(`**${i}** ${repeatTo("![](", 396)}`);
    }
    assert.ok(performance.now() - start < LIMIT_MS);
  });

  for (const [label, make] of Object.entries(SLOW)) {
    it(`${label}: under ${LIMIT_MS} ms`, async () => {
      const description = `**x**\n\n${make()}`;
      for (const run of [
        () => mod.renderDescription(description),
        () => mod.plainTextDescription({ description }),
      ]) {
        let best = Number.POSITIVE_INFINITY;
        for (let i = 0; i < MIN_RUNS; i++) {
          const start = performance.now();
          run();
          best = Math.min(best, performance.now() - start);
          // Without this, the runs after a slow one are cut short.
          await new Promise((resolve) => setTimeout(resolve));
        }
        assert.ok(best < LIMIT_MS, `${best.toFixed(0)} ms`);
      }
    });
  }
});
