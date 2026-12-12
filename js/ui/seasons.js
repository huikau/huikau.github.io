import { initFireworks } from "./fireworks.js";
import { $, params } from "../core/dom.js";
import { markFound } from "./eggs.js";

const INK = "#0B2226";

/** Season for an HST Date (read with getUTC*); `override` is the ?season= value. */
export function detectSeason(hst, override) {
  const month = hst.getUTCMonth() + 1, date = hst.getUTCDate();
  let season = "none";
  if (month === 5 && date === 1) season = "lei";
  else if (month === 5 && date >= 25 && hst.getUTCDay() === 1) season = "memorial";
  else if (month === 6 && date === 11) season = "kamehameha";
  else if (month === 7 && date === 4) season = "fourth";
  else if (month === 10 && date >= 15) season = "halloween";
  else if (month === 12 && date <= 30) season = "winter";
  else if ((month === 12 && date === 31) || (month === 1 && date === 1)) season = "newyear";
  if (["lei", "memorial", "kamehameha", "fourth", "halloween", "winter", "newyear", "none"].includes(override)) season = override;
  return season;
}

export const isFriday = (hst, override) => override != null ? override === "1" : hst.getUTCDay() === 5;

// Attach the bulbs to the canopy in the boat's own coordinates. The whole
// strand then shares the boat's translation, pitch and scale.
export function canopyLights(season, stars = false) {
  const colors = season === "winter"
    ? ["#ff525b","#ffc943","#33eba2","#7fbaff","#fff1bb"]
    : ["#ff911c","#bf78ff","#ffce73"];
  let bulbs = "";
  for (let i=0;i<18;i++) {
    const u=i/17, x=105+357*u, y=84-26*u+7*Math.abs(Math.sin(3*Math.PI*u));
    bulbs += `<g class="festoon" transform="translate(${x} ${y})" style="color:${colors[i%colors.length]};animation-delay:-${i*.71}s">
      ${stars && i%3===1 ? `<path d="M0 0V18" stroke="#edcb85" stroke-width="1.8"/>
        <g class="wish-star"><circle cy="24" r="18" fill="#ffb735" opacity=".25"/>
        <path d="M0 11L3 20L13 20L5 26L8 36L0 30L-8 36L-5 26L-13 20L-3 20Z" fill="#ffdd64" stroke="#fff8c0" stroke-width="2"/></g>` : ""}
      <path d="M0 -5V3" stroke="#172c33" stroke-width="4"/>
      <circle cy="5" r="13" fill="currentColor" opacity=".18"/>
      <ellipse cy="6" rx="4.4" ry="6" fill="currentColor" stroke="#09252e" stroke-width="1.2"/>
      <ellipse cx="-1" cy="4" rx="1.6" ry="2.8" fill="#fff9de"/></g>`;
  }
  return `<svg class="boat-trim garland" aria-hidden="true" viewBox="0 0 740 493">
    <path d="M105 80q60 10 119-9q60 10 119-9q60 10 119-9" fill="none" stroke="#132d33" stroke-width="3"/>${bulbs}</svg>`;
}

// ---------- the Friday lei ----------
const FLOWER = ["#D8456B", "#F7EEDB", "#F5A623", "#D8456B", "#F7EEDB"];

/** A five-petal blossom at (x, y). */
export function blossom(x, y, r, color, rot = 0) {
  const petals = [0, 72, 144, 216, 288].map((a) => `<ellipse cy="${(-r * .55).toFixed(2)}" rx="${(r * .5).toFixed(2)}" ry="${(r * .62).toFixed(2)}" transform="rotate(${a})"/>`).join("");
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})"><g fill="${color}" stroke="${INK}" stroke-width="1.2">${petals}</g><circle r="${(r * .24).toFixed(2)}" fill="#F5A623" stroke="${INK}" stroke-width=".8"/></g>`;
}
const leaf = (x, y, r, rot) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(r * .36).toFixed(2)}" ry="${(r * .78).toFixed(2)}" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#3E8F5A" stroke="${INK}" stroke-width="1.1"/>`;

/** A lei around Ula's neck in the boat illustration (rig coordinates: it hangs from her shoulders over the bandana). */
export function leiSVG(colors = FLOWER) {
  // shoulder to shoulder through a low point on her chest: a quadratic drape
  const A = [80.5, 41], C = [95.5, 63], B = [110.5, 41], n = 11;
  let leaves = "", flowers = "";
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), u = 1 - t;
    const x = u * u * A[0] + 2 * u * t * C[0] + t * t * B[0], y = u * u * A[1] + 2 * u * t * C[1] + t * t * B[1];
    const dx = 2 * u * (C[0] - A[0]) + 2 * t * (B[0] - C[0]), dy = 2 * u * (C[1] - A[1]) + 2 * t * (B[1] - C[1]);
    if (i < n - 1) leaves += leaf(x + dx * .05, y + dy * .05 + 1.6, 3.6, Math.atan2(dy, dx) * 180 / Math.PI);
    flowers += blossom(x, y, 3.9, colors[i % colors.length], i * 37);
  }
  return `<g class="ula-lei">${leaves}${flowers}</g>`;
}

export function initSeasons(clock) {
  const today = clock.hst();
  const p = params();
  const season = detectSeason(today, p.get("season"));
  document.body.classList.add(`season-${season}`);
  if (season === "winter" || season === "halloween") {
    $("ula-frame")?.insertAdjacentHTML("beforeend", canopyLights(season, season === "winter" && today.getUTCMonth() === 11 && today.getUTCDate() > 25));
  }
  const sea = document.querySelector(".landing .sea");
  if (sea && ["memorial", "kamehameha", "lei"].includes(season)) {
    sea.insertAdjacentHTML("beforeend", procession(season));
  }
  if (season === "newyear" || season === "fourth") {
    const fw = $("fireworks");
    if (fw) initFireworks(fw, season);
    if (season === "newyear") markFound("newyear");
  }

  const friday = isFriday(today, p.has("friday") ? p.get("friday") : null);
  if (friday) {
    const badge = $("friday");
    if (badge) badge.hidden = false;
    markFound("friday");
  }
  if (friday || flowers[season]) {
    const lei = $("lei");
    if (lei) { lei.innerHTML = leiSVG(flowers[season]); lei.removeAttribute("hidden"); } // (an SVG element has no .hidden property)
  }
  return { season, friday, month: today.getUTCMonth() + 1 };
}

// The lei moves with Ula, including on a holiday that falls on Friday.
const flowers = {
  lei: ["#ff567b", "#fff9c9", "#ff982f"],
  memorial: ["#fffbe7", "#d5edd3"],
  kamehameha: ["#ffcd31", "#cf2433", "#ffcd31"],
  fourth: ["#ed283a", "#ffffff", "#468efa"],
  halloween: ["#ff8e1a", "#b675ff"],
  winter: ["#ee344b", "#fffde0", "#279459"],
  newyear: ["#ffe272", "#fffbe1"]
};

function lantern(i) {
  const reflection = Array.from({length:11}, (_,j) => {
    const width = (21-j) * (.75+.22*Math.sin(i+j*8));
    return `<rect x="${19-width/2+Math.sin(j*4)*2}" y="${34+j*3}" width="${width}" height="1.8" rx="1" opacity="${.9-j*.078}"/>`;
  }).join("");
  return `<svg viewBox="0 0 38 66">
    <g fill="#ffbc53" class="candle-glint">${reflection}</g>
    <path d="M0 28L18 25L38 28L32 32L8 32Z" fill="#693127"/>
    <path d="M5 6L23 9V30L5 28Z" fill="#ffbd52"/>
    <path d="M23 9L33 5V27L23 30Z" fill="#ff8434"/>
    <path d="M5 6L15 3L33 5L23 9Z" fill="#a44b1c"/>
    <path d="M6 7L22 10V27L6 26Z" fill="#ffe497"/>
    <path d="M15 24Q9 22 15 13Q21 22 15 24" fill="#ffffec" class="candle-glint"/>
    <path d="M5 6L23 9L33 5M23 9V30M5 6V28L23 30L33 27V5" stroke="#9c411c" fill="none"/>
  </svg>`;
}

function canoe(i) {
  const sail = i%2 ? "#f9d77c" : "#e96135";
  return `<svg viewBox="0 0 156 113">
    <path d="M7 92Q56 96 145 92M28 96H123M50 101H92M45 105H72" fill="none" stroke="#ffd184" opacity=".68" stroke-width="2"/>
    <path d="M18 88L53 69H125L143 84M40 69H134" fill="none" stroke="#432518" stroke-width="2"/>
    ${[40,95].map(x=>`<g transform="translate(${x} 0)">
      <path d="M-4 86L4 7L46 81M4 7L17 84" fill="none" stroke="#48231a" stroke-width="2"/>
      <path d="M4 10Q23 28 46 80Q28 69 16 77Z" fill="${sail}"/>
      <path d="M4 10Q20 33 16 77L9 43Z" fill="#ffe5a3"/>
      <path d="M12 49L31 49L36 57L14 57Z" fill="#8f2c22"/>
      <path d="M13 49L19 56L22 49L28 56L31 49" fill="none" stroke="#ffe6a3" stroke-width="1.5"/>
      <path d="M4 5Q0 1 -14 6L4 10Z" fill="#b82328"/>
    </g>`).join("")}
    <path d="M2 74Q21 86 68 82L136 80L153 70Q149 92 120 92H30Q8 92 2 74" fill="#43241c"/>
    <path d="M10 81Q45 91 143 82" fill="none" stroke="#ffa631" stroke-width="3"/>
    <path d="M0 92H148M6 95H40" stroke="#d9fffa" opacity=".76"/>
  </svg>`;
}

// Place the near and distant rows relative to the animated sea's horizon.
export function procession(season) {
  const memorial = season === "memorial", fleet = season === "kamehameha";
  const count = memorial ? 32 : fleet ? 4 : 38;
  let html = "";
  for (let i=0;i<count;i++) {
    const u = (i*.618034+.08)%1, v = ((i*17+3)%31)/31;
    const x = fleet ? [8,27,47,86][i] : u*100;
    const y = fleet ? [22,35,15,19][i] : memorial ? 10+v*v*51 : 18+v*76;
    const w = fleet ? [10,15,8,9][i] : memorial ? .94+v*v*3.6 : 1.2+v*2.3;
    const art = memorial ? lantern(i) : fleet ? canoe(i) :
      `<svg viewBox="-18 -18 36 36">${blossom(0,0,13,flowers.lei[i%3],i*26)}</svg>`;
    html += `<span style="left:${x}%;top:${y}%;width:clamp(${w*6}px,${w}vw,${w*16}px);--speed:${7+v*6}s;--start:-${fleet ? (105-x)/123*(7+v*6)*4 : ((i*.371+.13)%1)*(7+v*6)}s">${art}</span>`;
  }
  return `<div class="island-day ${season}" aria-hidden="true">${html}</div>`;
}
