import assert from "node:assert/strict";
import { setup } from "./helpers.mjs";

const env = await setup();
for (const width of [320, 390, 768, 1440]) {
  await env.test(`Island time and scenic view at ${width}px`, async () => {
    const p = await env.page("/?debug=1", { viewport: { width, height: 844 }, reduced: true });
    try {
      await p.locator(".panorama .land-svg").waitFor();
      await p.locator(".sea.lagoon").waitFor();
      await p.locator(".trade-winds").waitFor();
      const times = [];
      for (const name of ["dawn", "sunset", "stars"]) {
        await p.locator(`[data-moment="${name}"]`).click({ timeout: 3000 });
        times.push(Number(await p.locator("#tm-range").inputValue()));
      }
      assert.ok(times[0] < 720 && times[1] > 720 && times[2] === 1320);
      assert.equal(await p.locator(".scene").getAttribute("data-sky"), "night");
      await p.locator("#tm-live").click();
      assert.equal(await p.locator("#tm-range").inputValue(), "720");
      await p.locator("#view-toggle").click();
      assert.equal(await p.locator(".skybar").isVisible(), false);
      assert.equal(await p.locator("#ula").isVisible(), true);
      await p.keyboard.press("Escape");
      assert.equal(await p.locator(".skybar").isVisible(), true);
      await p.locator("#bobber").click({ trial: true, timeout: 3000 });
      assert.deepEqual(p.problems, []);
    } finally { await p.ctx.close(); }
  });
}

await env.test("winter shoreline, club badge and a drag cast on a phone", async () => {
  const p = await env.page("/?debug=1&season=winter&whale=1", {viewport:{width:390,height:844}});
  try {
    await p.waitForSelector("#rig.casting-rig");
    assert.equal(await p.locator(".l-post, .l-cord, #lights").count(),0);
    assert.equal(await p.locator("#ula-frame .festoon").count(),18);
    assert.ok(await p.locator(".harbor-lights").first().isVisible());
    const badge=await p.locator(".crew").boundingBox();
    assert.ok(badge.y>0 && badge.y+badge.height<844);
    await p.locator(".crew").click({trial:true,timeout:3000});
    const float=p.locator("#bobber"), rect=await float.boundingBox();
    await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
    await p.mouse.down();
    await p.mouse.move(rect.x-48,rect.y+30,{steps:4});
    assert.equal(await p.locator("#hint").innerText(),"Release to cast");
    await p.mouse.up();
    await p.waitForSelector('#rig[data-state="cast"]',{timeout:1600});
    await p.waitForSelector('#rig[data-state="waiting"]',{timeout:3000});
    const wet=await float.boundingBox();
    assert.ok(wet.y>rect.y+40);
    assert.ok(wet.y+wet.height/2>(await p.locator(".landing .sea").boundingBox()).y);
    await p.waitForSelector(".whale.spouting .wh-fan",{timeout:3100});
  } finally { await p.ctx.close(); }
});
await env.test("New Year replaces Christmas lights with a sky display", async () => {
  const p = await env.page("/?debug=1&season=newyear&t=21:00");
  try {
    await p.waitForSelector("#fireworks canvas");
    assert.equal(await p.locator(".festoon").count(), 0);
  } finally { await p.ctx.close(); }
});

await env.test("holiday dates on a phone, including reduced motion", async () => {
  for (const [day, selector, count] of [
    ["05-01", ".island-day.lei span", 38],
    ["05-31", ".island-day.memorial span", 32],
    ["06-11", ".island-day.kamehameha span", 4],
    ["07-04", "#fireworks canvas", 1],
    ["12-25", ".festoon", 18],
    ["12-28", ".wish-star", 6],
    ["12-31", "#fireworks canvas", 1]
  ]) {
    const p = await env.page("/?debug=1&date=2027-" + day + "&t=19:30", {viewport:{width:390,height:844},reduced:true});
    try {
      assert.equal(await p.locator(selector).count(),count,day);
      assert.ok(await p.locator("#lei").isVisible(),day);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),day);
      assert.equal(await p.evaluate(() => document.querySelector(".island-day")?.getAnimations({subtree:true}).length || 0),0);
    } finally { await p.ctx.close(); }
  }
});

await env.test("Reef links accelerate, accept interruption and return to the boat", async () => {
  const p = await env.page();
  try {
    await p.locator('nav a[href="#reef"]').click();
    await p.waitForFunction(() => scrollY > 0);
    await p.mouse.wheel(0, 40);
    await p.waitForTimeout(1700);
    assert.ok(await p.evaluate(() => document.querySelector("#reef").getBoundingClientRect().top > 100));
    await p.locator(".dive-link").click();
    await p.waitForFunction(() => document.activeElement.id === "reef");
    await p.locator('#reef a[href="#fishing"]').click();
    await p.waitForFunction(() => document.activeElement.id === "fishing");
    assert.equal(await p.evaluate(() => location.hash), "#fishing");
  } finally { await p.context().close(); }
});

await env.done("Voyage");
