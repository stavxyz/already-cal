/**
 * Does any script in an event description run? Renders a set of hostile
 * descriptions in Chromium, Firefox and WebKit and exits 1 if one runs a
 * handler or stops the render. jsdom cannot answer this: it runs no handlers,
 * and its forms do not let a named control replace a property.
 *
 * Usage: node test/browser/description-handlers.cjs <playwright package dir>
 *
 * Playwright is not a dependency of this package. Install it and its browsers
 * anywhere, and pass the path of its folder in node_modules. CHROMIUM_PATH
 * names a Chromium to use in place of Playwright's own.
 */
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const dir = process.argv[2];
if (!dir) {
  console.error(
    "Usage: node test/browser/description-handlers.cjs <playwright package dir>",
  );
  process.exit(2);
}
const playwright = require(path.resolve(dir));

const IMG = '<img src="/none" onerror="hit()">';
// Members the sanitizer, or a later version of it, could read from a form.
const FORM_MEMBERS =
  "nodeType nodeName tagName firstChild nextSibling attributes childNodes parentNode insertBefore removeChild getAttribute removeAttribute setAttribute".split(
    " ",
  );
const DESCRIPTIONS = [
  '<svg onload="hit()"></svg>',
  '<svg><svg onload="hit()"></svg></svg>',
  "<p>a</p><svg><svg onload=hit()>",
  "**bold** <svg><svg onload=hit()>",
  IMG,
  '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" onload="hit()">',
  '<details open ontoggle="hit()">x</details>',
  '<video><source onerror="hit()" src="/none"></video>',
  '<style onload="hit()">a{}</style>',
  '<iframe srcdoc="<script>parent.hit()</script>"></iframe>',
  '<input autofocus onfocus="hit()">',
  `**bold**\n\n<form><input name="nodeType">${IMG}</form>`,
  ...FORM_MEMBERS.flatMap((name) => [
    `<form><input name="${name}">${IMG}</form>`,
    `<form><button id="${name}"></button><input name="${name}">${IMG}</form>`,
  ]),
];

const root = path.join(__dirname, "../..");
const PAGE = `<!doctype html><body>
<script type="importmap">{"imports":{"marked":"/node_modules/marked/lib/marked.esm.js"}}</script>
<script type="module">
import { renderDescription } from "/src/util/description.js";
window.renderDescription = renderDescription;
</script>`;

const server = http.createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200, { "content-type": "text/html" }).end(PAGE);
    return;
  }
  const file = path.join(root, path.normalize(req.url));
  if (!file.endsWith(".js") || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res
    .writeHead(200, { "content-type": "text/javascript" })
    .end(fs.readFileSync(file));
});

/** Runs in the page: resolves to a description of what went wrong, or "". */
async function render(description) {
  let hits = 0;
  window.hit = () => {
    hits++;
  };
  const el = document.createElement("div");
  document.body.append(el);
  try {
    el.innerHTML = window.renderDescription(description);
  } catch (err) {
    return `stopped the render: ${err.message}`;
  }
  // Load, error and toggle events arrive after the markup is inserted.
  await new Promise((resolve) => setTimeout(resolve, 250));
  return hits ? "ran a handler" : "";
}

async function check(name, url) {
  const browser = await playwright[name].launch({
    executablePath: name === "chromium" ? process.env.CHROMIUM_PATH : undefined,
  });
  const failures = [];
  try {
    for (const description of DESCRIPTIONS) {
      const page = await browser.newPage();
      await page.goto(url);
      await page.waitForFunction("window.renderDescription");
      const problem = await page.evaluate(render, description);
      if (problem) failures.push(`  ${problem}: ${description}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log(
    `${name}: ${DESCRIPTIONS.length} descriptions, ${failures.length} failed`,
  );
  if (failures.length) console.log(failures.join("\n"));
  return failures.length;
}

server.listen(0, "127.0.0.1", async () => {
  const url = `http://127.0.0.1:${server.address().port}/`;
  const results = await Promise.allSettled(
    ["chromium", "firefox", "webkit"].map((name) => check(name, url)),
  );
  server.close();
  for (const { reason } of results) if (reason) console.error(reason.message);
  if (results.some((r) => r.reason || r.value)) process.exitCode = 1;
});
