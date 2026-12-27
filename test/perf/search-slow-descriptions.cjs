/**
 * Which short descriptions take longest to render? Combines pieces of Markdown
 * or HTML at random for half a minute and prints the slowest, to find patterns
 * that the limits in src/util/description.js miss. Run it after a change to
 * those limits, or to the version of marked. The times are jsdom's for HTML,
 * so check a slow one in test/browser/views.cjs.
 *
 * Usage: node test/perf/search-slow-descriptions.cjs [markdown|html] [seconds]
 */
require("../setup-dom.cjs");

const mode = process.argv[2] ?? "markdown";
const seconds = Number(process.argv[3] ?? 30);
if (!["markdown", "html"].includes(mode) || !(seconds > 0)) {
  console.error(
    "Usage: search-slow-descriptions.cjs [markdown|html] [seconds]",
  );
  process.exit(2);
}

const LENGTH = 9000;
const STARTS = {
  markdown:
    "|[a](|[a](<|[a](x |![a](|[a]: |<a |`|- |1. |http://a|www.a|_a |**a |\\|&|<!--|]|***|~~|> |a\n",
  html: "<b><i><u><s><em>|<p>|<table><tr><td>|<ul><li>|<b><i><b a><i a>|<a>|<object>|<p ",
};
const PIECES = {
  markdown:
    ' |\u00a0|\t|\n|\r|a|1|(|)|\\|&|<|>|-|=|"|:|.|/|#|_|*|`|~|!|[|]|_a|a* |a@|www.|a@a.|[]|](|\n- |\n>|\r\n|&a|<a',
  html: "<b>|<i>|<b a=b>|<b a=B>|</b>|</i>|<b a>|<p>|</p>|<div>|</div>|<a>|</a>|<li>|<td>|<table>|</table>|<b |<a |a0 |a=\"|'|x|&#32;|&lt;|<!--|-->|<svg>|</svg>|<button>|</button>",
};
const split = (list) => list.split("|");
const pick = (list) => list[Math.floor(Math.random() * list.length)];

(async () => {
  const { renderDescription } = await import("../../src/util/description.js");
  const starts = split(STARTS[mode]);
  const pieces = split(PIECES[mode]);
  const lead = mode === "html" ? "<p>" : "**x** ";
  const end = performance.now() + seconds * 1000;
  const slowest = [];
  let tried = 0;
  while (performance.now() < end) {
    const start = pick(starts);
    const piece = Array.from({ length: 1 + (tried % 3) }, () =>
      pick(pieces),
    ).join("");
    const close = pick(["", "b", ")", ">", '"', "\n", "|"]);
    const count = Math.floor(pick([800, 4000, LENGTH]) / piece.length);
    const text = `${lead}${start}${piece.repeat(count)}${close}`;
    const before = performance.now();
    renderDescription(text);
    slowest.push([performance.now() - before, start, piece, count, close]);
    slowest.sort((a, b) => b[0] - a[0]);
    slowest.length = Math.min(slowest.length, 10);
    tried++;
    // Lets the time budget of one pass start again.
    await new Promise((resolve) => setTimeout(resolve));
  }
  console.log(
    `${tried} descriptions; the slowest, as start, piece, and close:`,
  );
  for (const [ms, start, piece, count, close] of slowest)
    console.log(
      `${ms.toFixed(0)} ms  ${JSON.stringify([start, piece, close])} x ${count}`,
    );
})();
