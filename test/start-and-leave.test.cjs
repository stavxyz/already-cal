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
  window.history.replaceState({}, "", "/");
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

  it("is the view that the hash names", async () => {
    window.history.replaceState({}, "", "/#month");
    const container = mount({});
    await until(() => container.querySelector(".already-month"));
    assert.strictEqual(container.querySelector(".already-list"), null);
  });

  it("is mobileDefaultView when the host declines the first event", async () => {
    const container = mount({ initialEvent: "e1", onEventClick: () => false });
    await until(() => container.querySelector(".already-list"));
    assert.strictEqual(container.querySelector(".already-loading"), null);
  });
});

describe("leaving an event that was the first view, on a narrow screen", () => {
  const atList = (c) =>
    until(() => c.querySelector(".already-list"), "the list");
  const back = async (c) => {
    await until(() => c.querySelector(".already-detail-back"), "the event");
    c.querySelector(".already-detail-back").click();
  };

  it("goes Back to mobileDefaultView from initialEvent", async () => {
    const container = mount({ initialEvent: "e1" });
    await back(container);
    await atList(container);
    assert.strictEqual(window.location.hash, "#list");
  });

  it("goes Back when the hash already names that view", async () => {
    window.history.replaceState({}, "", "/#list");
    const container = mount({ initialEvent: "e1" });
    await back(container);
    await atList(container);
    assert.strictEqual(container.querySelector(".already-detail"), null);
  });

  it("goes Back to mobileDefaultView from an event link", async () => {
    window.history.replaceState({}, "", "/#event/e1");
    const container = mount({});
    await back(container);
    await atList(container);
  });

  it("goes Back to mobileDefaultView from an event path", async () => {
    window.history.replaceState({}, "", "/cal/event/e1");
    const container = mount({});
    await back(container);
    await atList(container);
    assert.strictEqual(window.location.pathname, "/cal/event/e1");
  });

  it("retries into mobileDefaultView when the event is not found", async () => {
    window.history.replaceState({}, "", "/#event/gone");
    const container = mount({});
    await until(() => container.querySelector(".already-error button"));
    assert.match(
      container.querySelector(".already-error").textContent,
      /Event not found\./,
    );
    container.querySelector(".already-error button").click();
    await atList(container);
  });
});

describe("an event the host declines after the calendar is shown", () => {
  it("leaves the calendar as it was", async () => {
    const container = mount({
      onEventClick: () => false,
      shareUrl: "https://host.example/cal",
    });
    await until(() => container.querySelector(".already-list"));
    window.location.hash = "#event/e1";
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(container.querySelector(".already-list"));
    assert.strictEqual(
      container.querySelector(".already-header-share").hasAttribute("hidden"),
      false,
    );
  });

  it("leaves an open event open", async () => {
    let declined = false;
    const container = mount({
      initialEvent: "e1",
      onEventClick: () => !declined,
    });
    await until(() => container.querySelector(".already-detail-back"));
    declined = true;
    window.location.hash = "#event/e1";
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(container.querySelector(".already-detail-back"));
    assert.strictEqual(container.querySelector(".already-list"), null);
  });
});

describe("the view that Back and Retry return to", () => {
  const WIDE = 1200;
  const NARROW = 400;
  const open = async (url, extra, size) => {
    window.innerWidth = size;
    window.history.replaceState({}, "", url);
    const changes = [];
    const container = mount({
      ...extra,
      onViewChange: (view, from) => changes.push([from, view]),
    });
    return { container, changes };
  };
  const LEAVE = ".already-detail-back, .already-error-retry";
  const leave = async (container) => {
    await until(() => container.querySelector(LEAVE), "the event");
    container.querySelector(LEAVE).click();
    await until(() => container.querySelector(LEAVE) === null, "the calendar");
    // One more task, so that a second render would be seen.
    await new Promise((r) => setTimeout(r, 10));
  };
  afterEach(() => {
    window.innerWidth = NARROW;
  });

  for (const id of ["e1", "gone"]) {
    it(`is the saved view on a wide screen (${id})`, async () => {
      sessionStorage.setItem("already-view", "grid");
      const { container, changes } = await open(`/#event/${id}`, {}, WIDE);
      await leave(container);
      assert.ok(container.querySelector(".already-grid"));
      assert.strictEqual(window.location.hash, "#grid");
      assert.strictEqual(sessionStorage.getItem("already-view"), "grid");
      assert.deepStrictEqual(changes, [[null, "grid"]]);
    });

    it(`is the view the visitor came from (${id})`, async () => {
      const { container, changes } = await open("/#grid", {}, WIDE);
      await until(() => container.querySelector(".already-grid"), "grid");
      window.location.hash = `#event/${id}`;
      await leave(container);
      assert.ok(container.querySelector(".already-grid"));
      assert.strictEqual(window.location.hash, "#grid");
      assert.deepStrictEqual(changes, [[null, "grid"]]);
    });

    it(`is the day the visitor came from (${id})`, async () => {
      const { container } = await open("/#day/2099-06-15", {}, WIDE);
      await until(() => container.querySelector(".already-day"), "the day");
      window.location.hash = `#event/${id}`;
      await leave(container);
      assert.strictEqual(window.location.hash, "#day/2099-06-15");
      assert.match(container.textContent, /June 15, 2099/);
    });

    it(`is the view in the hash that initialEvent hid (${id})`, async () => {
      const { container } = await open("/#month", { initialEvent: id }, NARROW);
      await leave(container);
      assert.ok(container.querySelector(".already-month"));
      assert.strictEqual(window.location.hash, "#month");
    });
  }

  it("is the month view when defaultView is empty", async () => {
    const { container } = await open("/#event/e1", { defaultView: null }, WIDE);
    await leave(container);
    assert.ok(container.querySelector(".already-month"));
    assert.strictEqual(window.location.hash, "#month");
  });
});
