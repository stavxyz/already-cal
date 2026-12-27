/**
 * Does the built widget still work in a real browser? Renders every view of
 * dist/already-cal.js in Chromium, Firefox, and WebKit, first with ordinary
 * events and then with 50 events whose descriptions are built to stall a
 * parser. Exits 1 on a page error, an empty view, or a slow render.
 *
 * Usage: node test/browser/views.cjs <playwright package dir>
 *
 * CHROMIUM_PATH names a Chromium to use in place of Playwright's own.
 */
const fs = require("node:fs");
const path = require("node:path");

if (!process.argv[2]) {
  console.error("Usage: node test/browser/views.cjs <playwright package dir>");
  process.exit(2);
}
const playwright = require(path.resolve(process.argv[2]));
const script = path.join(__dirname, "../../dist/already-cal.js");
const VIEWS = ["month", "week", "day", "grid", "list"];
const LIMIT_MS = 3000;
// Its cards show the description.
const LAYOUT = "badge";

const each = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join("");
const HOSTILE = [
  "![](".repeat(299),
  `${"a|".repeat(1000)}\n${"-|".repeat(1000)}\n${"a\n".repeat(1000)}`,
  `[a](${"\u00a0".repeat(9000)}"b`,
  `${each(400, (i) => `<b a${i}>`)}${each(400, (i) => `<em a${i}>`)}${"</b>x".repeat(400)}`,
  `${each(400, (i) => `<b id="${i}">`)}${"<p>a".repeat(800)}`,
  each(32, (i) => `${">".repeat(32 - i)}a\n`),
  `a|${"a|".repeat(1100)}\r${"-|".repeat(1101)}\r${"a\r".repeat(2700)}`,
  `![a](${"(".repeat(8100)}`,
  `]${"www..".repeat(1900)}`,
  `<p>${"<b ".repeat(16000)}`,
  `<p ${each(30000, (i) => `a${i} `)}>`,
  "<div>".repeat(4000),
  "<p>" + "<em><code><strong>".repeat(3) + "<p>a".repeat(4900),
  "#already:constructor:x",
  `<p>${each(250, (i) => `<b a=${each(8, (bit) => ((i >> bit) & 1 ? "A" : "a"))}>`)}${"<p>a".repeat(1100)}`,
];

/** Runs in the page: resolves to the render time and what is on the page. */
async function render({ view, layout, descriptions }) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const start = performance.now();
  window.Already.init({
    el,
    defaultView: view,
    theme: { layout },
    data: {
      calendar: { name: "Test", timezone: "UTC" },
      events: descriptions.map((description, i) => ({
        id: `e${i}`,
        title: `Event ${i}`,
        description: `**x** ${description}`,
        start: new Date(Date.now() + 60000 * (i + 1)).toISOString(),
        end: new Date(Date.now() + 60000 * (i + 31)).toISOString(),
      })),
    },
  });
  while (!el.textContent.includes("Event 0")) {
    if (performance.now() - start > 5000) return { missing: true };
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  return { ms: performance.now() - start };
}

async function check(name) {
  const executablePath =
    name === "chromium" ? process.env.CHROMIUM_PATH : undefined;
  const browser = await playwright[name].launch({ executablePath });
  const problems = [];
  try {
    for (const [kind, descriptions] of Object.entries({
      ordinary: ["see [page](https://example.com/)", "<p>a <b>b</b></p>"],
      hostile: Array.from(
        { length: 50 },
        (_, i) => HOSTILE[i % HOSTILE.length],
      ),
    })) {
      for (const view of VIEWS) {
        const page = await browser.newPage({ locale: "en-US" });
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));
        await page.route("**/*", (route) =>
          route.fulfill({
            contentType: "text/html",
            body: "<!doctype html><body></body>",
          }),
        );
        await page.goto("http://widget.test/");
        await page.addScriptTag({ content: fs.readFileSync(script, "utf8") });
        const { ms, missing } = await page.evaluate(render, {
          view,
          layout: LAYOUT,
          descriptions,
        });
        if (missing) errors.push("no event was shown");
        if (ms > LIMIT_MS) errors.push(`took ${ms.toFixed(0)} ms`);
        for (const error of errors)
          problems.push(`  ${kind}, ${view}: ${error}`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log(
    `${name}: ${VIEWS.length * 2} renders, ${problems.length} problems`,
  );
  if (problems.length) console.log(problems.join("\n"));
  return problems.length;
}

Promise.allSettled(["chromium", "firefox", "webkit"].map(check)).then(
  (results) => {
    for (const { reason } of results) if (reason) console.error(reason.message);
    if (results.some((r) => r.reason || r.value)) process.exitCode = 1;
  },
);
