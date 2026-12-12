import test from "node:test";
import assert from "node:assert/strict";
import { createBus } from "../../js/core/bus.js";
import { detectSeason, canopyLights, leiSVG } from "../../js/ui/seasons.js";
import { SECRETS, CATCH_SECRETS, markFound, isFound, resetFound, foundLabel, flashWindow, whaleSeason, pineappleSVG, WISHES } from "../../js/ui/eggs.js";

test("seasons by date and override", () => {
  assert.equal(detectSeason(new Date(Date.UTC(2026, 9, 31))), "halloween");
  assert.equal(detectSeason(new Date(Date.UTC(2026, 11, 20))), "winter");
  assert.equal(detectSeason(new Date(Date.UTC(2026, 11, 31))), "newyear");
  assert.equal(detectSeason(new Date(Date.UTC(2026, 5, 1)), "winter"), "winter");
});

test("canopy lights, lei and pineapple are drawn, not emoji", () => {
  for (const s of [canopyLights("winter"), leiSVG(), pineappleSVG(40)]) {
    assert.match(s, /<(svg|ellipse|path|g)/);
    assert.ok(!/\p{Extended_Pictographic}/u.test(s));
  }
  assert.equal(canopyLights("winter").match(/class="festoon"/g).length, 18);
  assert.equal(detectSeason(new Date(Date.UTC(2027, 0, 1))), "newyear");
  assert.equal(detectSeason(new Date(Date.UTC(2027, 0, 2))), "none");
});

test("every secret has a short riddle and a unique id; catch ids map to real secrets", () => {
  const ids = new Set(SECRETS.map((s) => s.id));
  assert.equal(ids.size, SECRETS.length);
  for (const s of SECRETS) assert.ok(s.riddle.length < 70 && s.name);
  for (const v of Object.values(CATCH_SECRETS)) assert.ok(ids.has(v));
  assert.ok(!/\p{Extended_Pictographic}/u.test(JSON.stringify(SECRETS)));
  assert.ok(WISHES.length > 3);
});

test("found state: marks once, emits on the bus, counts, ignores unknown ids", () => {
  resetFound([]);
  const bus = createBus(), seen = [];
  bus.on("found", (id) => seen.push(id));
  markFound("greenflash", bus);
  markFound("greenflash", bus);
  markFound("nope", bus);
  assert.deepEqual(seen, ["greenflash"]);
  assert.ok(isFound("greenflash") && !isFound("wish"));
  assert.equal(foundLabel(), `1 of ${SECRETS.length} found`);
  resetFound([]);
});

test("green flash window, whale season", () => {
  assert.equal(flashWindow(1071, 1073, { rain: false, clouds: 1 }), true);
  assert.equal(flashWindow(1071, 1090, { rain: false, clouds: 1 }), false);
  assert.equal(flashWindow(1071, 1073, { rain: false, clouds: 6 }), false);
  assert.equal(whaleSeason(12), true);
  assert.equal(whaleSeason(7), false);
});

test("island occasions follow the Honolulu calendar including the last Monday of May", () => {
  const day = iso => detectSeason(new Date(iso + "T00:00:00Z"));
  assert.equal(day("2027-05-01"), "lei");
  assert.equal(day("2027-05-24"), "none");
  assert.equal(day("2027-05-31"), "memorial");
  assert.equal(day("2026-05-25"), "memorial");
  assert.equal(day("2026-05-26"), "none");
  assert.equal(day("2027-06-11"), "kamehameha");
  assert.equal(day("2027-07-04"), "fourth");
  assert.equal(day("2027-12-30"), "winter");
  assert.equal(day("2027-12-31"), "newyear");
  assert.equal(day("2028-01-01"), "newyear");
  assert.equal(day("2028-01-02"), "none");
  assert.doesNotMatch(canopyLights("winter"), /wish-star/);
  assert.equal(canopyLights("winter", true).match(/wish-star/g).length, 6);
});
