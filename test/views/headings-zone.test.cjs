require("../setup-dom.cjs");
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert");

const originalTZ = process.env.TZ;
after(() => {
  if (originalTZ === undefined) delete process.env.TZ;
  else process.env.TZ = originalTZ;
});

let renderDayView, renderWeekView, placement;
before(async () => {
  ({ renderDayView } = await import("../../src/views/day.js"));
  ({ renderWeekView } = await import("../../src/views/week.js"));
  const { placeByDay } = await import("../../src/views/placement.js");
  const { eventDayKey } = await import("../../src/util/dates.js");
  placement = placeByDay([], eventDayKey);
});

// The viewer is on another date than the calendar for part of every day.
describe("headings name the viewer's day, whatever the calendar's zone", () => {
  for (const [zone, hour] of [
    ["Asia/Tokyo", 0],
    ["America/Chicago", 23],
  ]) {
    it(zone, () => {
      process.env.TZ = zone;
      const container = document.createElement("div");
      const date = new Date(2026, 11, 29, hour); // a Tuesday
      renderDayView(container, placement, "UTC", date, {});
      assert.match(
        container.querySelector(".already-day-title").textContent,
        /December 29, 2026/,
      );
      renderWeekView(container, placement, "UTC", date, {});
      assert.strictEqual(
        container.querySelector(".already-week-title").textContent,
        "Dec 27 – Jan 2",
      );
    });
  }
});
