import { passage } from "../../js/core/motion.js";
import test from "node:test";
import assert from "node:assert/strict";
import { buildLandSvg, litFromAltitude, stickerFromAltitude, nearRidgeY, farRidgeY, VIEW } from "../../js/scene/land.js";
import { LINE_STATES, STATES, BOBBER, TIP, BOAT, boatPoint, boatMarkup } from "../../js/scene/ula.js";

test("land: the SVG is deterministic and has every layer", () => {
  const a = buildLandSvg(), b = buildLandSvg();
  assert.equal(a, b);
  for (const c of ["land-far", "land-near", "land-sand", "palm-trunk", "palm-leaf-front", "land-near-key"]) assert.ok(a.includes(c), c);
  assert.ok(!/NaN|undefined/.test(a));
  assert.ok(a.length < 40000, "stays small");
});

test("land: Lēʻahi is the tallest thing on the near ridge, and the far ridge sinks to the right", () => {
  const xs = Array.from({ length: 181 }, (_, i) => i * 8);
  const peak = xs.reduce((m, x) => (nearRidgeY(x) < nearRidgeY(m) ? x : m), 0);
  assert.ok(Math.abs(peak - 660) < 80, `peak at ${peak}`);
  assert.ok(farRidgeY(1400) > farRidgeY(300));
  for (const x of xs) assert.ok(nearRidgeY(x) < VIEW.h && farRidgeY(x) < VIEW.h);
});

test("land: lit and sticker follow the sun", () => {
  assert.equal(litFromAltitude(-30), 0);
  assert.equal(litFromAltitude(40), 1);
  assert.ok(litFromAltitude(0) > .4 && litFromAltitude(0) < .6);
  assert.equal(stickerFromAltitude(-20), 1);
  assert.equal(stickerFromAltitude(30), 0);
  assert.ok(stickerFromAltitude(2) > 0 && stickerFromAltitude(2) < 1);
});

test("ula: every line runs from the rod tip in the boat illustration to the bobber", () => {
  assert.deepEqual([...STATES].sort(), ["bite", "cast", "gotaway", "idle", "landed", "reel", "waiting"]);
  // the rod tip is at (632, 40) in the 740 x 493 illustration; TIP is that point in rig units, rounded
  const tip = boatPoint(632, 40);
  assert.ok(Math.abs(tip.x - TIP.x) < 1 && Math.abs(tip.y - TIP.y) < 1, `tip ${tip.x},${tip.y}`);
  assert.ok(Math.abs(BOAT.w / BOAT.h - BOAT.src.w / BOAT.src.h) < .01, "the boat keeps its aspect ratio");
  for (const s of STATES) {
    const start = LINE_STATES[s].cord.match(/^M(-?[\d.]+)\s+(-?[\d.]+)/), end = LINE_STATES[s].cord.match(/(-?[\d.]+)\s+(-?[\d.]+)$/);
    assert.deepEqual([Number(start[1]), Number(start[2])], [TIP.x, TIP.y], s);
    assert.deepEqual([Number(end[1]), Number(end[2])], [BOBBER.x, BOBBER.y], s);
  }
  const m = boatMarkup();
  assert.ok(m.includes('class="cord"') && m.includes("ula-wash") && !/NaN|undefined/.test(m));
});

test("the loaded rod bends down, the cast lifts it, and the line tightens", async () => {
  const { boatPose, tipAt } = await import("../../js/scene/boat-motion.js");
  for (let t = 0; t < 12; t += .1) {
    const idle = boatPose(t,"idle",1);
    const cast = boatPose(t,"cast",.275);
    const bite = boatPose(t,"bite",.6);
    assert.ok(tipAt(cast)[1] < tipAt(idle)[1]-10);
    assert.ok(tipAt(bite)[1] > tipAt(idle)[1]+15);
    assert.equal(bite.slack,0);
    for (const state of STATES) assert.ok(tipAt(boatPose(t,state,t)).every(Number.isFinite));
  }
});

test("the float leaves the rod, arcs through the air, strikes the water and submerges", async () => {
  const { trajectory, CAST_MS } = await import("../../js/scene/tackle.js");
  const at = (state,age,power=0) => trajectory(state,age,1,217,-13,power);
  const rest = at("idle",0), apex = at("cast",.63), end = at("cast",CAST_MS/1000);
  assert.ok(rest.y<rest.water-50 && apex.y<rest.y-50);
  assert.ok(at("cast",.63,1).y<apex.y);
  assert.ok(Math.abs(end.y-end.water)<.01 && end.x===285);
  assert.ok(at("waiting",.1).depth>2);
  assert.ok(at("bite",.8).depth>16);
  assert.equal(at("bite",1).slack,0);
  assert.ok(at("reel",.56).y<rest.y);
});

test("the bait shadow circles continuously, flexes and closes on a bite", async () => {
  const { quarryPose } = await import("../../js/scene/tackle.js");
  for (const t of [0,.5,1.5,3,6]) {
    const q = quarryPose(t);
    assert.deepEqual(quarryPose(t,0), q);
    assert.notEqual(q.outline, quarryPose(t+.15).outline);
    assert.doesNotMatch(q.outline, /NaN|undefined/);
    assert.ok(q.blur > 0 && q.opacity > 0 && q.opacity < .5);
    assert.equal(Math.abs(quarryPose(t+.45,.45).x),0);
    assert.ok(quarryPose(t+1,1).y > quarryPose(t+.45,.45).y);
  }
});

test("section travel accelerates through three quarters and lands gently", () => {
  assert.equal(passage(0), 0);
  assert.equal(passage(1), 1);
  assert.ok(passage(.25) < .1);
  assert.ok(passage(.75) - passage(.5) > passage(.5) - passage(.25));
  assert.ok(passage(.95) > .98);
});
