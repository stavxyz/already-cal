require("./setup-dom.cjs");
const { describe, it, before, afterEach } = require("node:test");
const assert = require("node:assert");

// Anyone who can edit a calendar, or invite its owner, writes the event data
// and descriptions here. None of it may stop the page or run in it.
let enrichEvent;
let renderDescription;
let plainTextDescription;
let isSafeLinkUrl;
let renderEmpty;
let renderError;
let renderViewSelector;
let openLightbox;
let renderDetailView;

before(async () => {
  ({ enrichEvent } = await import("../src/data.js"));
  ({ renderDescription, isSafeLinkUrl } = await import(
    "../src/already-cal.js"
  ));
  ({ plainTextDescription } = await import("../src/util/description.js"));
  ({ renderEmpty, renderError } = await import("../src/ui/states.js"));
  ({ renderViewSelector } = await import("../src/ui/view-selector.js"));
  ({ openLightbox } = await import("../src/views/lightbox.js"));
  ({ renderDetailView } = await import("../src/views/detail.js"));
});

afterEach(() => {
  document.body.innerHTML = "";
});

describe("names that every object has", () => {
  for (const name of ["constructor", "__proto__", "toString", "valueOf"]) {
    it(`#already:${name}:x is an ordinary tag`, () => {
      const { tags } = enrichEvent(
        { id: "e", description: `#already:${name}:x` },
        {},
      );
      // Directive keys are lowercased.
      assert.deepStrictEqual(tags, [{ key: name.toLowerCase(), value: "x" }]);
    });
  }

  it("a file extension named constructor gives a file, not a function", () => {
    const { attachments } = enrichEvent(
      { id: "e", description: "https://a.example/a.constructor" },
      {},
    );
    assert.deepStrictEqual(attachments, []);
  });
});

describe("links of an enriched event", () => {
  it("leaves out every link, attachment, and event URL that could run script", () => {
    const bad = { label: "x", url: "java\tscript:alert(1)" };
    const good = { label: "y", url: "https://example.com/" };
    const event = enrichEvent(
      {
        id: "e",
        links: [bad, good, null],
        attachments: [bad, { ...good, type: "file" }],
        htmlLink: "javascript:alert(1)",
      },
      {},
    );
    assert.deepStrictEqual(event.links, [good]);
    assert.deepStrictEqual(event.attachments, [{ ...good, type: "file" }]);
    assert.strictEqual(event.htmlLink, "");
  });

  it("leaves out images that could run script, and keeps a host's own", () => {
    const fromText = enrichEvent(
      { id: "e", description: "#already:image:javascript:alert(1)" },
      {},
    );
    assert.strictEqual(fromText.image, null);
    assert.deepStrictEqual(fromText.images, []);
    const own = ["data:image/png;base64,AA==", "/a.png", "https://a.example/a"];
    const event = enrichEvent(
      { id: "e", image: "javascript:1", images: ["javascript:1", ...own] },
      {},
    );
    assert.deepStrictEqual(event.images, own);
    assert.strictEqual(event.image, own[0]);
  });

  it("treats links that are not a list as none", () => {
    const event = enrichEvent(
      { id: "e", links: "https://a.example", attachments: {} },
      {},
    );
    assert.deepStrictEqual(event.links, []);
    assert.deepStrictEqual(event.attachments, []);
  });

  it("follows the host's own scheme list", () => {
    const link = { label: "x", url: "webcal://example.com/a.ics" };
    const config = {
      sanitization: { allowedUrlSchemes: { a: ["https", "webcal"] } },
    };
    assert.deepStrictEqual(enrichEvent({ links: [link] }, {}).links, []);
    assert.deepStrictEqual(enrichEvent({ links: [link] }, config).links, [
      link,
    ]);
  });
});

describe("helpers for custom layouts", () => {
  it("are exported, and refuse script", () => {
    assert.strictEqual(isSafeLinkUrl("javascript:alert(1)"), false);
    assert.strictEqual(
      renderDescription('<p>a</p><img src="x" onerror="alert(1)">'),
      '<p>a</p><img src="x">',
    );
  });
});

describe("descriptions that would take too long to parse", () => {
  const costly = {
    "nested quotes": Array.from(
      { length: 32 },
      (_, i) => `${">".repeat(32 - i)}a`,
    ).join("\n"),
    "many quote lines": "> a\n".repeat(150),
    "a wide table": `${"a|".repeat(100)}\n${"-|".repeat(100)}\n${"a\n".repeat(100)}`,
    "unclosed links": "[](".repeat(150),
    "unclosed emphasis": "*a ".repeat(5000),
    "long text": "a ".repeat(5001),
  };
  for (const [label, text] of Object.entries(costly)) {
    it(`shows Markdown with ${label} as plain text`, () => {
      const html = renderDescription(`# T **x**\n\n${text}`);
      assert.ok(html.startsWith("# T **x**<br><br>"), html.slice(0, 60));
      assert.ok(!/<(?!br>)/.test(html));
    });
  }

  it("parses formatting tags without the attributes that make each one unique", () => {
    // The parser opens every one of them again after each stray closer.
    const open = (tag) =>
      Array.from({ length: 200 }, (_, i) => `<${tag} a${i}>`).join("");
    const html = renderDescription(
      `${open("strong")}${open("em")}${"</strong>x".repeat(200)}`,
    );
    assert.ok(html.match(/<(strong|em)>/g).length < 2000);
  });

  it("keeps the breaks of HTML that is shown as plain text", () => {
    const line = "<p>9:00&nbsp;am <b>Talk</b><i></i><u></u></p>\n";
    const html = renderDescription(line.repeat(700));
    assert.ok(
      html.startsWith("9:00\u00a0am Talk<br>9:00\u00a0am Talk<br>"),
      html.slice(0, 90),
    );
  });

  it("shortens long runs of spaces, which slow the Markdown parser", () => {
    for (const space of ["\u00a0", "\u3000", " ", "\t"]) {
      const html = renderDescription(`**x** ![a](${space.repeat(5000)}b`);
      assert.ok(html.startsWith("<p><strong>x</strong>"));
      assert.ok(html.length < 200);
    }
    // A short run stays as it was written.
    assert.strictEqual(
      renderDescription("**x** 9\u00a0am"),
      "<p><strong>x</strong> 9\u00a0am</p>\n".replace("\u00a0", "&nbsp;"),
    );
  });

  it("leaves Markdown that would take too long as it is in plain text", () => {
    const quotes = Array.from(
      { length: 20 },
      (_, i) => `${">".repeat(20 - i)}a`,
    ).join("\n");
    assert.ok(
      plainTextDescription({ description: `**x**\n\n${quotes}` }).startsWith(
        "**x** >>>>",
      ),
    );
  });

  it("shows HTML that would multiply into too many elements as plain text", () => {
    const html = renderDescription(
      `<b><i><u><s><em>${"<p>a&lt;i&gt;".repeat(4000)}`,
    );
    assert.ok(!/<(?!br>)/.test(html));
    assert.ok(html.includes("a&lt;i&gt;"));
  });

  it("shows a description as plain text when rendering it throws", (t) => {
    t.mock.method(console, "warn", () => {});
    const config = {
      get sanitization() {
        throw new RangeError("Maximum call stack size exceeded");
      },
    };
    assert.strictEqual(
      renderDescription("<p>a &lt;b&gt;</p>", config),
      "a &lt;b&gt;",
    );
  });

  it("still renders a long, ordinary description", () => {
    const md = `# Program\n\n${"- **Name**: talk, see [page](https://example.com/a)\n".repeat(120)}\n${"-".repeat(60)}\n\n> > a reply\n> a quote\n`;
    const html = renderDescription(md);
    assert.ok(html.includes("<h1>Program</h1>"));
    assert.strictEqual(html.match(/<strong>/g).length, 120);
    assert.ok(html.includes("<blockquote>"));
    const list = `<ul>${'<li><strong>Name</strong> <a href="https://example.com/">page</a></li>'.repeat(120)}</ul>`;
    assert.strictEqual(renderDescription(list), list);
    const schedule =
      "<p><strong>9:00 am</strong> Talk by <em>Ann</em></p>".repeat(400);
    assert.strictEqual(renderDescription(schedule), schedule);
  });
});

describe("text and view names set at run time", () => {
  it("shows i18n strings as text", () => {
    const el = document.createElement("div");
    const x = "<img src=x onerror=alert(1)>";
    const i18n = {
      noUpcomingEvents: x,
      showPastEvents: x,
      couldNotLoad: x,
      retry: x,
    };
    renderEmpty(el, true, () => {}, { i18n });
    assert.strictEqual(el.querySelector("img"), null);
    assert.strictEqual(el.querySelector("p").textContent, x);
    renderError(el, "m", () => {}, { i18n });
    assert.strictEqual(el.querySelector("img"), null);
    assert.strictEqual(el.querySelector("button").textContent, x);
  });

  it("gives no tab to a view that does not exist", () => {
    const el = document.createElement("div");
    renderViewSelector(el, ["grid", "constructor", "Click me"], "grid", false);
    assert.strictEqual(el.querySelectorAll("[role=tab]").length, 1);
  });
});

describe("images that do not load", () => {
  // The browser writes these URLs differently from the event.
  const urls = ["https://EXAMPLE.com/a b.png", "https://EXAMPLE.com/c d.png"];

  it("are each tried once by the detail gallery", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const event = enrichEvent(
      { id: "e", title: "T", start: "2026-04-04T10:00:00Z", images: urls },
      {},
    );
    renderDetailView(el, event, "UTC", () => {}, {});
    const img = el.querySelector(".already-detail-gallery-img");
    img.onerror();
    assert.ok(img.isConnected);
    img.onerror();
    assert.ok(!img.isConnected, "no image is left, so the gallery is gone");
  });

  it("are each tried once by the lightbox, which then closes", () => {
    openLightbox(urls, 0, "Alt");
    const img = document.querySelector(".already-lightbox-img");
    img.onerror();
    assert.ok(img.isConnected);
    img.onerror();
    assert.strictEqual(document.querySelector(".already-lightbox"), null);
    assert.strictEqual(urls.length, 2, "the caller's list is not changed");
  });
});
