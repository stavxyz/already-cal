require("./setup-dom.cjs");
const { describe, it, before, after, afterEach } = require("node:test");
const assert = require("node:assert");
const { createTestEvent, until } = require("./helpers.cjs");

let init;
const width = window.innerWidth;
before(async () => {
  ({ init } = await import("../src/already-cal.js"));
  window.innerWidth = 400;
});
after(() => {
  window.innerWidth = width;
});

let mounted;
afterEach(() => {
  mounted.instance.destroy();
  mounted.container.remove();
  sessionStorage.clear();
});

function mount(extra) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const instance = init({
    el: container,
    defaultView: "month",
    data: {
      events: [createTestEvent({ id: "e1", title: "Gig" })],
      calendar: { name: "Test Cal", description: "", timezone: "UTC" },
    },
    ...extra,
  });
  mounted = { instance, container };
  return container;
}

describe("the first view on a narrow screen", () => {
  it("is the event that initialEvent names", async () => {
    const container = mount({ initialEvent: "e1" });
    await until(() => container.querySelector(".already-detail-back"));
    assert.strictEqual(container.querySelector(".already-list"), null);
  });

  it("is mobileDefaultView when nothing says what to open", async () => {
    const container = mount({ mobileDefaultView: "grid" });
    await until(() => container.querySelector(".already-grid"));
    assert.strictEqual(container.querySelector(".already-month"), null);
  });
});
