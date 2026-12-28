require("./setup-dom.cjs");
const { describe, it, before, afterEach } = require("node:test");
const assert = require("node:assert");

// Anyone who can edit a calendar, or invite its owner, writes the event data
// and descriptions here. None of it may stop the page or run in it.
let init;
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
  ({ init, renderDescription, isSafeLinkUrl } = await import(
    "../src/already-cal.js"
  ));
  ({ plainTextDescription } = await import("../src/util/description.js"));
  ({ renderEmpty, renderError } = await import("../src/ui/states.js"));
  ({ renderViewSelector } = await import("../src/ui/view-selector.js"));
  ({ openLightbox } = await import("../src/views/lightbox.js"));
  ({ renderDetailView } = await import("../src/views/detail.js"));
});

afterEach(async () => {
  document.body.innerHTML = "";
  await nextPass();
});

// Lets the time that descriptions may take in one pass start again.
const nextPass = () => new Promise((resolve) => setTimeout(resolve, 5));

const each = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join("");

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

describe("event data of the wrong type", () => {
  const FIELDS =
    "id title description location start end image images links tags attachments htmlLink website descriptionFormat _imageAttachments";
  const WRONG = [
    {},
    { toString: null },
    1,
    null,
    "x",
    [null],
    [1],
    [{ url: 1, mimeType: 1, fileUrl: 1, key: 1, value: 1, label: 1 }],
    [{ url: {}, mimeType: "image/png", fileUrl: {} }],
  ];
  const soon = new Date(Date.now() + 600000).toISOString();
  const events = FIELDS.split(" ").flatMap((field) =>
    WRONG.map((value) => ({
      id: "e",
      title: "T",
      start: soon,
      [field]: value,
    })),
  );

  for (const view of ["month", "week", "day", "grid", "list"]) {
    it(`does not keep the ${view} view from showing the other events`, async (t) => {
      t.mock.method(console, "error", () => {});
      const good = { id: "good", title: "Good", start: soon };
      for (const data of [
        { events: [null, 1, ...events, good] },
        {
          items: [
            null,
            ...WRONG.map((attachments) => ({ id: "e", attachments })),
            { id: "good", summary: "Good", start: { dateTime: soon } },
          ],
        },
      ]) {
        const el = document.createElement("div");
        document.body.replaceChildren(el);
        sessionStorage.clear();
        init({
          el,
          defaultView: view,
          maxEventsPerDay: 500,
          pageSize: 500,
          theme: { layout: "badge" },
          data: { calendar: { timezone: "UTC" }, ...data },
        });
        await nextPass();
        assert.ok(el.textContent.includes("Good"), el.textContent.slice(0, 80));
      }
    });
  }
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
    "a wide table with old line ends": `${"a|".repeat(100)}\r${"-|".repeat(100)}\r${"a\r".repeat(100)}`,
    "a wide table": `${"a|".repeat(100)}\n${"-|".repeat(100)}\n${"a\n".repeat(100)}`,
    "unclosed links": "[](".repeat(150),
    "unclosed emphasis": "*a ".repeat(1001),
    "a very long word": "a".repeat(1001),
    "unclosed parentheses": `![a](${"(".repeat(101)}`,
    "many addresses": "www.. ".repeat(301),
    "many links": "[a](b) ".repeat(301),
    "long text": "a ".repeat(5001),
  };
  for (const [label, text] of Object.entries(costly)) {
    it(`shows Markdown with ${label} as plain text`, () => {
      const html = renderDescription(`# T **x**\n\n${text}`);
      assert.ok(html.startsWith("# T **x**<br><br>"), html.slice(0, 60));
      assert.ok(!/<(?!br>)/.test(html));
    });
  }

  const spelling = (i) => each(8, (bit) => ((i >> bit) & 1 ? "A" : "a"));
  const costlyHtml = {
    "formatting tags that differ in letter case": `<p>${each(250, (i) => `<b a=${spelling(i)}>`)}${"<p>a".repeat(1100)}`,
    "a great many comments": `${"<div>".repeat(500)}${"<!>".repeat(4000)}`,
    "formatting tags that are each different": `${each(200, (i) => `<b a${i}>`)}${"</b>x".repeat(200)}`,
    "a > in a quoted value of each formatting tag": `<p>${each(400, (i) => `<code class="a>" a${i}>`)}${"<p>a".repeat(400)}`,
    "deep nesting": "<div>".repeat(4001),
    "a long text": `<p>${"a ".repeat(25000)}</p>`,
    "formatting tags that never end": `<p>x</p>${'<b a="'.repeat(3999)}`,
  };
  for (const [label, text] of Object.entries(costlyHtml)) {
    it(`shows HTML with ${label} as plain text`, () => {
      assert.ok(!/<(?!br>)/.test(renderDescription(`<p>x</p>${text}`)));
    });
  }

  it("reads a tag to its end, whatever its attributes hold", () => {
    const config = { sanitization: { allowedAttrs: { code: ["class"] } } };
    for (const html of [
      '<strong title="a > b">x</strong>',
      "<b title='<i >' a = \"<b >\" / =c d=/>x</b>",
      '<p>See <a title="<b ">the page</a>, then "Room 4"</p>',
    ])
      assert.ok(!renderDescription(html).includes("&gt;"), html);
    assert.strictEqual(
      renderDescription('<code class="a > b">x</code>', config),
      '<code class="a > b">x</code>',
    );
  });

  it("shows the rest of a view as plain text once its time is spent", async () => {
    let now = 0;
    const { performance } = globalThis;
    globalThis.performance = { now: () => (now += 600) };
    try {
      const html = () => renderDescription("<p>a</p>");
      await nextPass();
      assert.deepStrictEqual(
        [html(), html(), html()],
        ["<p>a</p>", "<p>a</p>", "a"],
      );
      await nextPass();
      assert.strictEqual(html(), "<p>a</p>");
    } finally {
      globalThis.performance = performance;
      await nextPass();
    }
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
    const lines = renderDescription(`**x** [a](${" \n".repeat(4500)}b`);
    assert.ok(lines.length < 200);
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

  it("still renders a long, ordinary description", async () => {
    const md = `# Program\n\n${"- **Name**: talk, see [page](https://example.com/a)\n".repeat(120)}\n${"-".repeat(60)}\n\n* * * * * *\n\n- - - - -\n\n> > a reply\n> a quote\n`;
    const html = renderDescription(md);
    assert.ok(html.includes("<h1>Program</h1>"));
    assert.strictEqual(html.match(/<strong>/g).length, 120);
    assert.ok(html.includes("<blockquote>"));
    await nextPass();
    const talks = "- **9:00** *Ann Lee*, [n](https://example.com/A_(b))\n";
    assert.strictEqual(
      renderDescription(talks.repeat(160)).match(/<strong>/g).length,
      160,
    );
    await nextPass();
    const list = `<ul>${'<li><strong>Name</strong> <a href="https://example.com/">page</a></li>'.repeat(120)}</ul>`;
    assert.strictEqual(renderDescription(list), list);
    await nextPass();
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
