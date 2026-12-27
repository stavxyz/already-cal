require("../setup-dom.cjs");
const { describe, it, before, after, afterEach } = require("node:test");
const assert = require("node:assert");
const { createTestEvent } = require("../helpers.cjs");

let renderDetailView;

before(async () => {
  const mod = await import("../../src/views/detail.js");
  renderDetailView = mod.renderDetailView;
});

// The detail view renders .already-detail-date through formatEventWhen, which
// formats in the VIEWER's zone and may append a " · ... " source suffix. These
// fixtures are fixed ISO instants, so the rendered text moves with the ambient
// TZ; pin the viewer zone so the assertions below are deterministic everywhere,
// and restore it afterward so no state leaks into other test files.
let originalTZ;

before(() => {
  originalTZ = process.env.TZ;
  process.env.TZ = "UTC";
});

after(() => {
  if (originalTZ === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTZ;
  }
});

afterEach(() => {
  document.querySelector(".already-lightbox-close")?.click();
  delete navigator.share;
  delete navigator.clipboard;
  delete navigator._lastShare;
});

describe("renderDetailView", () => {
  const baseEvent = createTestEvent({
    id: "detail-1",
    title: "Concert in the Park",
    description: "<p>A great show</p>",
    location: "Central Park",
    start: "2026-04-15T20:00:00Z",
    end: "2026-04-15T23:00:00Z",
  });

  it("renders event title", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {});
    assert.strictEqual(
      container.querySelector(".already-detail-title").textContent,
      "Concert in the Park",
    );
  });

  it("links the title to the event website", () => {
    const container = document.createElement("div");
    const event = createTestEvent({
      title: "Austin City Limits",
      website: "https://www.aclfestival.com/",
    });
    renderDetailView(container, event, "UTC", () => {}, {});
    const heading = container.querySelector("h2");
    assert.strictEqual(heading.className, "already-detail-title");
    const link = heading.querySelector("a.already-detail-title-link");
    assert.ok(link);
    assert.strictEqual(
      link.getAttribute("href"),
      "https://www.aclfestival.com/",
    );
    assert.strictEqual(link.getAttribute("target"), "_blank");
    assert.strictEqual(link.getAttribute("rel"), "noopener");
    const text = link.firstChild;
    assert.strictEqual(text.className, "already-detail-title-text");
    assert.strictEqual(text.textContent, "Austin City Limits");
    const mark = link.querySelector(".already-detail-title-mark");
    assert.ok(mark);
    assert.strictEqual(mark.getAttribute("aria-hidden"), "true");
    assert.ok(mark.textContent.endsWith("\u2197"));
    assert.strictEqual(mark.textContent.charAt(0), "\u2060");
  });

  it("renders a plain title when the event has no website", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {});
    const heading = container.querySelector(".already-detail-title");
    assert.strictEqual(heading.querySelector("a"), null);
    assert.strictEqual(heading.textContent, "Concert in the Park");
  });

  it("renders date", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {});
    assert.ok(container.querySelector(".already-detail-date"));
    assert.ok(
      container.querySelector(".already-detail-date").textContent.length > 0,
    );
  });

  it("renders location with maps link", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {});
    const locLink = container.querySelector(".already-detail-location a");
    assert.ok(locLink);
    assert.strictEqual(locLink.textContent, "Central Park");
    assert.ok(locLink.href.includes("maps.google.com"));
    assert.strictEqual(locLink.target, "_blank");
  });

  it("fills every {location} placeholder in a host's link template", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {
      locationLinkTemplate:
        "https://maps.example/?q={location}&label={location}",
    });
    assert.strictEqual(
      container
        .querySelector(".already-detail-location a")
        .getAttribute("href"),
      "https://maps.example/?q=Central%20Park&label=Central%20Park",
    );
  });

  it("renders a location that cannot be encoded", () => {
    const container = document.createElement("div");
    renderDetailView(
      container,
      createTestEvent({ location: "Hall \ud83d" }),
      {},
    );
    assert.ok(container.querySelector(".already-detail-location a"));
  });

  it("omits location when empty", () => {
    const container = document.createElement("div");
    const event = { ...baseEvent, location: "" };
    renderDetailView(container, event, "UTC", () => {}, {});
    assert.strictEqual(
      container.querySelector(".already-detail-location"),
      null,
    );
  });

  it("renders description HTML", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {});
    const desc = container.querySelector(".already-detail-description");
    assert.ok(desc);
  });

  it("omits description block when whitespace-only", () => {
    // Symmetric trim-gate with badge + hero layouts: a description like
    // `"   \n  "` should NOT produce an empty `.already-detail-description`
    // div. Pinning the cross-layout description-rendering contract that
    // #190 was opened to make uniform.
    const container = document.createElement("div");
    const event = { ...baseEvent, description: "   \n  " };
    renderDetailView(container, event, "UTC", () => {}, {});
    assert.strictEqual(
      container.querySelector(".already-detail-description"),
      null,
    );
  });

  it("renders scalar tags as pills", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      tags: [
        { key: "tag", value: "outdoor" },
        { key: "cost", value: "$25" },
      ],
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    const tags = container.querySelectorAll(".already-detail-tag");
    assert.strictEqual(tags.length, 2);
    assert.strictEqual(tags[0].textContent, "outdoor");
    assert.strictEqual(tags[1].textContent, "cost: $25");
  });

  it("renders URL-valued tags as link buttons", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      tags: [{ key: "rsvp", value: "https://example.com" }],
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    const link = container.querySelector(".already-detail-link");
    assert.ok(link);
    assert.strictEqual(link.textContent, "Rsvp");
    assert.strictEqual(link.href, "https://example.com/");
  });

  it("renders attachments", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      attachments: [
        { label: "Flyer.pdf", url: "https://example.com/flyer.pdf" },
      ],
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    const att = container.querySelector(".already-detail-attachment");
    assert.ok(att);
    assert.strictEqual(att.textContent, "Flyer.pdf");
  });

  it("leaves out links and attachments whose URL could run script", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      attachments: [
        { label: "Bad", url: "javascript:x()" },
        { label: "Good", url: "/flyer.pdf" },
      ],
      links: [
        { label: "Bad", url: "javascript:x()" },
        { label: "Good", url: "https://example.com/" },
      ],
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    const hrefs = (selector) =>
      [...container.querySelectorAll(selector)].map((a) =>
        a.getAttribute("href"),
      );
    assert.deepStrictEqual(hrefs(".already-detail-attachment"), ["/flyer.pdf"]);
    assert.deepStrictEqual(hrefs(".already-detail-link"), [
      "https://example.com/",
    ]);
  });

  it("renders back button and calls onBack", () => {
    const container = document.createElement("div");
    let backCalled = false;
    renderDetailView(
      container,
      baseEvent,
      "UTC",
      () => {
        backCalled = true;
      },
      {},
    );
    const btn = container.querySelector(".already-detail-back");
    assert.ok(btn);
    btn.click();
    assert.strictEqual(backCalled, true);
  });

  it("renders gallery for multiple images", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      images: ["https://a.com/1.jpg", "https://a.com/2.jpg"],
      image: "https://a.com/1.jpg",
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    assert.ok(container.querySelector(".already-detail-gallery"));
    assert.ok(container.querySelector(".already-detail-gallery-prev"));
    assert.ok(container.querySelector(".already-detail-gallery-next"));
    assert.ok(container.querySelector(".already-detail-gallery-counter"));
  });

  it("renders single image without carousel controls", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      image: "https://a.com/1.jpg",
      images: ["https://a.com/1.jpg"],
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    assert.ok(container.querySelector(".already-detail-gallery"));
    assert.strictEqual(
      container.querySelector(".already-detail-gallery-prev"),
      null,
    );
  });

  it("title uses textContent (XSS safe)", () => {
    const container = document.createElement("div");
    const event = { ...baseEvent, title: "<img onerror=alert(1)>" };
    renderDetailView(container, event, "UTC", () => {}, {});
    const title = container.querySelector(".already-detail-title");
    assert.strictEqual(title.textContent, "<img onerror=alert(1)>");
    assert.ok(!title.innerHTML.includes("<img"));
  });

  it("shows magnifying glass badge on gallery image", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      image: "https://a.com/1.jpg",
      images: ["https://a.com/1.jpg"],
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    const badge = container.querySelector(".already-detail-gallery-zoom");
    assert.ok(badge, "zoom badge should be present");
  });

  it("opens lightbox when gallery image is clicked", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      image: "https://a.com/1.jpg",
      images: ["https://a.com/1.jpg"],
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    container.querySelector(".already-detail-gallery-img").click();
    const lightbox = document.querySelector(".already-lightbox");
    assert.ok(lightbox, "lightbox should open on image click");
  });

  it("opens lightbox at correct index for multi-image gallery", () => {
    const container = document.createElement("div");
    const event = {
      ...baseEvent,
      images: ["https://a.com/1.jpg", "https://a.com/2.jpg"],
      image: "https://a.com/1.jpg",
    };
    renderDetailView(container, event, "UTC", () => {}, {});
    // Navigate to second image
    container.querySelector(".already-detail-gallery-next").click();
    // Click image to open lightbox
    container.querySelector(".already-detail-gallery-img").click();
    const lightboxImg = document.querySelector(".already-lightbox-img");
    assert.strictEqual(lightboxImg.src, "https://a.com/2.jpg");
  });

  it("renders an event-share button when shareBase is set", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {
      shareBase: "https://host.example/cal",
      i18n: { share: "Share" },
    });
    const share = container.querySelector(".already-detail-share");
    assert.ok(share, "share button present");
    assert.strictEqual(share.getAttribute("aria-label"), "Share");
  });

  it("omits the event-share button when shareBase is absent", () => {
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {});
    assert.strictEqual(container.querySelector(".already-detail-share"), null);
  });

  it("event-share builds a per-event path URL", async () => {
    Object.defineProperty(navigator, "share", {
      value: async (d) => {
        navigator._lastShare = d;
      },
      configurable: true,
    });
    const container = document.createElement("div");
    const event = { ...baseEvent, id: "evt-9", title: "Gig" };
    renderDetailView(container, event, "UTC", () => {}, {
      shareBase: "https://host.example/cal",
      i18n: { share: "Share" },
    });
    const share = container.querySelector(".already-detail-share");
    share.click();
    await share._shareResult;
    assert.strictEqual(
      navigator._lastShare.url,
      "https://host.example/cal/event/evt-9",
    );
    assert.strictEqual(navigator._lastShare.title, "Gig");
    delete navigator.share;
    delete navigator._lastShare;
  });

  it("keeps the Back button working alongside share", () => {
    const container = document.createElement("div");
    let backCalled = false;
    renderDetailView(
      container,
      baseEvent,
      "UTC",
      () => {
        backCalled = true;
      },
      {
        shareBase: "https://host.example/cal",
      },
    );
    const back = container.querySelector(".already-detail-back");
    assert.ok(back);
    back.click();
    assert.strictEqual(backCalled, true);
  });

  it("copy fallback shows the clipboard-emoji label by default", async () => {
    // No navigator.share (jsdom default) → copy path. No i18n.copied passed, so
    // the default "📋 Copied!" applies.
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async () => {} },
      configurable: true,
    });
    const container = document.createElement("div");
    renderDetailView(container, baseEvent, "UTC", () => {}, {
      shareBase: "https://host.example/cal",
    });
    const share = container.querySelector(".already-detail-share");
    share.click();
    await share._shareResult;
    assert.strictEqual(
      share.querySelector(".already-share-label").textContent,
      "📋 Copied!",
    );
  });
});
