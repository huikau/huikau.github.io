// Secrets: pineapple rain, the "aloha" boat, green flash, whales, shooting stars, the ʻiwa,
// and the "Things to find" panel in the footer that keeps track of which ones have been found.
import { $, params, scene } from "../core/dom.js";
import { motion } from "../core/motion.js";
import { sunTimes } from "../core/astro.js";
import { bus as siteBus } from "../core/bus.js";
import { store } from "../core/store.js";
import { weather } from "../data/weather.js";
import { fishSVG } from "../game/fishart.js";

// ---------- Things to find ----------
export const FOUND_KEY = "huikau-found";

/** One riddle per secret. Short, kid-friendly, and they don't say where to look. `name` shows once it's found. */
export const SECRETS = [
  { id: "greenflash", riddle: "Wait for the sun to touch the sea on a clear evening.", name: "The green flash" },
  { id: "wish", riddle: "Make a wish when the sky is dark.", name: "A shooting star" },
  { id: "aloha", riddle: "Spell a friendly word.", name: "The aloha boat" },
  { id: "captain", riddle: "Tap the captain three times.", name: "The captain's boat ride" },
  { id: "pineapple", riddle: "The pineapple has a secret.", name: "Pineapple rain" },
  { id: "whale", riddle: "Some visitors only come in winter.", name: "A humpback whale" },
  { id: "iwa", riddle: "Look up for a long-winged bird.", name: "An ʻiwa" },
  { id: "golden", riddle: "A rare gold fish swims here.", name: "The golden ulua" },
  { id: "halloween", riddle: "Something spooky bites in late October.", name: "A Halloween catch" },
  { id: "gift", riddle: "A present waits in the water at Christmastime.", name: "A present from the sea" },
  { id: "newyear", riddle: "Watch the sky on the last night of the year.", name: "New Year fireworks" },
  { id: "friday", riddle: "Flowers come out on the last day of the work week.", name: "Aloha Friday" }
];

/** Which secret (if any) a catch event unlocks. */
export const CATCH_SECRETS = { golden: "golden", skeleton: "halloween", pumpkin: "halloween", gift: "gift", popper: "newyear" };

const known = new Set(SECRETS.map((s) => s.id));
let found = new Set((store.get(FOUND_KEY, []) || []).filter((id) => known.has(id)));

export const isFound = (id) => found.has(id);
export const foundIds = () => [...found];
/** Test hook: reload the found set from storage (or clear it). */
export function resetFound(ids = null) {
  found = new Set((ids ?? store.get(FOUND_KEY, []) ?? []).filter((id) => known.has(id)));
}

function record(id) {
  if (!known.has(id) || found.has(id)) return false;
  found.add(id);
  store.set(FOUND_KEY, [...found]);
  return true;
}

/** Mark a secret as found: saved, and announced on the bus as ("found", id). Safe to call again. */
export function markFound(id, bus = siteBus) {
  if (record(id)) bus.emit("found", id);
}

/** "3 of 12 found" */
export const foundLabel = () => `${found.size} of ${SECRETS.length} found`;

const CHECK = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="2" y="2" width="16" height="16" rx="3.5" class="fb-box"/><path d="M5.6 10.4L8.8 13.6L14.6 6.6" class="fb-tick"/></svg>';

function renderFinds() {
  const list = $("finds-list");
  if (!list) return;
  list.innerHTML = SECRETS.map((s) => {
    const yes = found.has(s.id);
    return `<li class="${yes ? "is-found" : ""}" data-id="${s.id}">${CHECK}<span class="finds-text"><span class="sr-only">${yes ? "Found: " : "Not found yet: "}</span>${s.riddle}${yes ? `<span class="finds-name">${s.name}</span>` : ""}</span></li>`;
  }).join("");
  const count = $("finds-count");
  if (count) count.textContent = foundLabel();
}

let toastTimer;
function toast(text) {
  let el = document.querySelector(".found-toast");
  if (!el) {
    el = document.createElement("p");
    el.className = "found-toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = text;
  void el.offsetWidth;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3800);
}

export function initFinds({ bus = siteBus } = {}) {
  renderFinds();
  const status = $("finds-status");
  bus.on("found", (id) => {
    record(id); // someone else may have emitted it without saving
    renderFinds();
    const s = SECRETS.find((x) => x.id === id);
    if (!s) return;
    const line = `Secret found: ${s.name}. ${foundLabel()}.`;
    if (status) status.textContent = line;
    toast(line);
  });
  bus.on("catch", (c) => { const id = CATCH_SECRETS[c?.id]; if (id) markFound(id, bus); });
}

// ---------- Pineapple rain ----------
/** One falling pineapple, drawn in the same hand as the catch art (cropped to the fruit). */
export const pineappleSVG = (size) => fishSVG("pineapple", { size }).replace('viewBox="0 0 120 80"', 'viewBox="30 0 60 80"').replace(/height="[\d.]+"/, `height="${(size * 80 / 60).toFixed(1)}"`);

export function rainPineapples() {
  markFound("pineapple");
  if (document.querySelector(".rain")) return;
  const rain = document.createElement("div");
  rain.className = "rain";
  rain.setAttribute("aria-hidden", "true");
  const still = motion.reduced;
  const n = still ? 14 : 36;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("span");
    const size = 30 + Math.random() * 36;
    p.innerHTML = pineappleSVG(size);
    p.style.cssText = `left:${Math.random() * 96}%;--d:${2.2 + Math.random() * 2}s;--delay:${Math.random() * 1.2}s;--r:${Math.random() * 720 - 360}deg`;
    if (still) p.style.top = `${4 + Math.random() * 78}%`;
    rain.appendChild(p);
  }
  document.body.appendChild(rain);
  setTimeout(() => rain.remove(), still ? 3200 : 5000);
}

// ---------- The "aloha" boat ----------
export function sailBoat() {
  const boat = $("boat");
  if (!boat) return;
  markFound("aloha");
  if (boat.classList.contains("sail")) return;
  boat.classList.add("sail");
  if (motion.reduced) { // a still, complete page: the boat just rests mid-sea for a few seconds
    setTimeout(() => boat.classList.remove("sail"), 5000);
    return;
  }
  boat.addEventListener("animationend", (e) => { if (e.target === boat) boat.classList.remove("sail"); });
}

// Pineapple tap, typing "aloha", and three taps on the captain
export function initEggs() {
  if ($("pine")) $("pine").addEventListener("click", rainPineapples);
  let typed = "";
  addEventListener("keydown", (e) => {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    typed = (typed + e.key.toLowerCase()).slice(-5);
    if (typed === "aloha") sailBoat();
  });
  // js/game/fishing.js sends the boat on three quick taps; this just notes that the captain was tapped
  const ula = $("ula");
  if (ula) {
    let taps = [];
    ula.addEventListener("click", () => {
      const t = Date.now();
      taps = taps.filter((x) => t - x < 900).concat(t);
      if (taps.length >= 3) { taps = []; markFound("captain"); }
    });
  }
  initFinds();
}

// ---------- Green flash ----------
/** True within five minutes of sunset (m = minutes since HST midnight) on a clear sky. */
export const flashWindow = (m, setMin, w) => Math.abs(m - setMin) < 5 && !w.rain && (w.clouds ?? 0) < 4;

export function initGreenFlash({ clock, weather: w = weather, bus = siteBus }) {
  const flash = $("greenflash");
  if (!flash) return;
  const test = params().get("flash") === "1";
  let inWindow = false;
  const fire = () => {
    markFound("greenflash");
    if (motion.reduced) { // still: hold the line on the horizon for a moment
      flash.classList.add("go");
      setTimeout(() => flash.classList.remove("go"), 4000);
      return;
    }
    flash.classList.remove("go");
    void flash.offsetWidth;
    flash.classList.add("go");
  };
  const check = () => {
    if (test) return;
    const now = flashWindow(clock.minutesExact(), sunTimes(clock.hst()).set, w);
    if (now && !inWindow) fire(); // once each time sunset comes into range (also when the Time Machine is scrubbed to it)
    inWindow = now;
  };
  if (test) { setTimeout(fire, 1200); setInterval(fire, 9000); }
  setInterval(check, 4000);
  bus.on("tick", check);
  setTimeout(check, 1500);
}

// ---------- Humpback whales, December through April ----------
export const whaleSeason = (month) => [12, 1, 2, 3, 4].includes(month);

export function initWhales({ month }) {
  const whale = $("whale");
  const whaleTest = params().get("whale") === "1";
  if (whale && (whaleTest || whaleSeason(month))) {
    const mist = whale.querySelector(".wh-droplets");
    if (mist && !motion.reduced) {
      mist.innerHTML = Array.from({length:94},(_,i)=>{
        const r = Math.random, blow = i<62;
        const x = blow ? 85+r()*10 : 106+r()*135;
        const y = blow ? 130 : 113-Math.abs(x-172)*.24;
        const dx = blow ? -48+r()*75 : -10+r()*12;
        const dy = blow ? -44-r()*78 : 32+r()*19;
        const delay = blow ? 1.18+r()*.53 : 5.18+r()*1.12;
        return `<circle cx="${x}" cy="${y}" r="${.52+r()*1.5}" style="--life:${.55+r()*.96}s;--delay:${delay}s;--dx:${dx}px;--dy:${dy}px"/>`;
      }).join("");
    }
    const surface = () => {
      const mobile = whale.closest(".scene").clientWidth < 721;
      whale.style.left = mobile ? "77%" : `${33+Math.random()*12}%`;
      whale.className = "whale spouting";
      markFound("whale");
      setTimeout(() => { whale.className = "whale"; }, motion.reduced ? 6000 : 8600);
      if (!motion.reduced) setTimeout(surface, whaleTest ? 11000 : 30000 + Math.random() * 50000);
    };
    setTimeout(surface, whaleTest ? 1500 : 8000 + Math.random() * 20000);
  }
}

// ---------- Shooting stars after dark; click one to make a wish ----------
export const WISHES = [
  "Wish made. Ula promises not to tell.",
  "Wish made. May your next cast be a big one.",
  "Wish made. Calm seas and a full cooler.",
  "Wish made. Watch for it on the next tide.",
  "You caught a shooting star. That's rarer than a golden ulua."
];
// Choose the trajectory in scene pixels so a meteor never changes its
// bearing with the aspect ratio. Breakaway fragments cool as they fall.
function meteor(button, sky, still) {
  const w = sky.clientWidth, h = sky.clientHeight;
  const distance = Math.min(w * (.22 + Math.random() * .19), h * .95);
  const dx = Math.random() < .5 ? distance : -distance;
  const dy = distance * (.23 + Math.random() * .3);
  const x = still ? w*.66 : (w-distance) * (.21 + Math.random() * .6) + Math.max(0,-dx);
  const y = h * (.25 + Math.random() * .14);
  button.style.cssText = `left:${x}px;top:${y}px;--dx:${dx}px;--dy:${dy}px;
    --angle:${Math.atan2(dy,dx)}rad;--flight:${1.34 + Math.random()*.6}s;
    --train:${Math.min(213,distance*.63)}px`;
  const train = document.createElement("span");
  train.className = "meteor";
  train.setAttribute("aria-hidden","true");
  train.append(document.createElement("i"));
  for (let i = 0; i < 7; i++) {
    const spark = document.createElement("i");
    spark.style.cssText = `width:${2+Math.random()*14}px;right:${3+Math.random()*36}%;
      top:${42+Math.random()*16}%;--drift:${Math.random()*19-8}px`;
    train.append(spark);
  }
  button.append(train);
}

export function initShootingStars() {
  const shooting = $("shooting"), wish = $("wish");
  if (!shooting) return;
  shooting.removeAttribute("aria-hidden");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  reduce.addEventListener("change", () => shooting.replaceChildren());
  const sceneEl = scene();
  let wishTimer;
  const test = params().get("shoot") === "1";
  const makeWish = (s) => {
    wish.textContent = WISHES[Math.floor(Math.random() * WISHES.length)];
    wish.classList.add("show");
    clearTimeout(wishTimer);
    wishTimer = setTimeout(() => wish.classList.remove("show"), 4500);
    markFound("wish");
    s.remove();
  };
  const launch = () => {
    const sky = sceneEl.dataset.sky;
    if (sky === "night" || sky === "dusk" || test) {
      const s = document.createElement("button");
      s.type = "button";
      s.className = "shoot";
      s.setAttribute("aria-label", "Shooting star: make a wish");
      meteor(s, shooting, reduce.matches);
      s.addEventListener("click", () => makeWish(s));
      s.addEventListener("animationend", e => {
        if (e.target === s) s.remove();
      });
      if (reduce.matches) {
        s.classList.add("still");
        setTimeout(() => {
          if (s === document.activeElement) s.addEventListener("blur", () => s.remove(), { once: true });
          else s.remove();
        }, 6000);
      }
      shooting.appendChild(s);
    }
    const pair = !reduce.matches && Math.random() < .18;
    setTimeout(launch, test ? 2500 : pair ? 1700 + Math.random()*1800 : 8200 + Math.random()*14800);
  };
  // the stars are quick, so "w" also makes a wish on whichever one is up
  addEventListener("keydown", (e) => {
    if (e.key !== "w" || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target?.tagName || "")) return;
    const s = shooting.querySelector(".shoot");
    if (s) makeWish(s);
  });
  setTimeout(launch, test ? 1000 : 4000);
}

// ---------- An ʻiwa (frigatebird) gliding over in daylight ----------
// An ʻiwa seen from below. Each wing is drawn flat along its local span,
// then projected in two sections, with the primaries trailing the wrist.
function frigatebird(iwa) {
  const wing = (side) => `
    <g class="iwa-${side}">
      <g>
        <path fill="currentColor" d="M-21 0 Q-17 18 -16 32 L-13 30 Q-14 41 -11 48 L-9 46 Q-10 55 -5 65 L-4 62 L0 76 L2 74 L7 86 L34 86 Q37 79 32 69 Q19 45 15 13 Q14 0 3 -3Z"/>
        <path fill="#75b7b7" opacity=".38" d="M9 1 Q15 7 16 23 Q22 50 32 71 Q36 79 33 84 Q26 61 14 46 Q14 27 9 24 Q5 5 0 3Z"/>
        <path fill="#060e21" opacity=".7" d="M-20 1 Q5 22 9 45 L16 64 L-3 49 L11 65 L-6 55 L9 72 L-3 65 L8 83 L-4 68 L-4 65 L-10 48 L-10 42 L-14 47Z"/>
        <path fill="#d8f5ea" opacity=".62" d="M11 5 Q17 34 29 63 Q20 51 14 23Z"/>
      </g>
      <g>
        <path fill="currentColor" d="M6 -2 L34 -2 Q37 4 31 13 Q12 41 -4 61 Q-18 79 -52 101 L-40 87 L-56 97 L-38 80 L-52 87 L-34 69 L-45 75 L-27 55 L-33 58 L-19 41 L-23 42 L-8 24 L-10 24 Z"/>
        <path fill="#70a3b4" opacity=".35" d="M34 0 Q37 5 27 19 L-5 60 L-34 85 Q-6 52 8 28 L-10 44 L12 15 L1 21 L14 4Z"/>
        <path fill="#d8f5ea" opacity=".64" d="M33 0 Q38 4 25 21 L-4 59 Q27 13 33 0Z"/>
        <path fill="#060d1c" opacity=".9" d="M-4 22 L-32 57 L-23 50 L-45 75 L-32 67 L-52 87 L-34 78 L-56 97 L-36 84 L-52 101 L-16 73 L5 45 L-33 83 L1 42 L-27 69 L-1 34 L-24 56Z"/>
      </g>
    </g>`;
  iwa.setAttribute("viewBox", "-124 -112 242 224");
  iwa.innerHTML = `
    <g class="iwa-flight">
    ${wing("far")}
    <g class="iwa-tail">
      <path fill="#101c32" d="M-19 -6 Q-58 -2 -110 -24 Q-88 -7 -49 2 Q-81 14 -117 21 Q-85 23 -26 9Z"/>
      <path fill="#315162" d="M-36 1 L-104 -21 Q-70 -6 -24 -6Z M-34 4 Q-83 19 -107 20 L-36 8Z"/>
    </g>
    <path fill="#0c1629" d="M-53 2 Q-34 -6 -8 -10 Q13 -14 35 -11 C46 -12 47 -19 59 -18 Q69 -18 73 -11 L70 -4 Q61 -3 56 1 Q37 21 1 14 Q-32 8 -53 2Z"/>
    <path fill="#245569" d="M-25 -6 Q7 -16 36 -11 L52 -17 Q45 -7 36 -6 Q16 -3 3 -6Z"/>
    <path fill="#ff552e" d="M28 11 Q43 4 48 -2 Q56 1 65 -5 Q57 12 39 13Z"/>
    <path fill="#bc2330" d="M28 11 Q42 10 56 5 Q47 16 28 11Z"/>
    <path fill="#ede4c0" stroke="#142331" stroke-width="1" d="M66 -12 Q83 -14 101 -10 Q108 -9 103 -2 Q104 -7 99 -7 L64 -5Z"/>
    <path fill="#937f72" d="M65 -7 L100 -8 L64 -5Z"/>
    <circle cx="60" cy="-11" r="3.6" fill="#f2c37e"/>
    <circle cx="61" cy="-11" r="2.4" fill="#091323"/>
    ${wing("near")}
    </g>`;
  const body = iwa.querySelector(".iwa-flight");
  const tail = iwa.querySelector(".iwa-tail");
  const wings = ["far","near"].map(name => iwa.querySelector(".iwa-"+name).children);
  return (t) => {
    // A few strong strokes between long glides. The tips lag on recovery.
    const stroke = time => {
      const u = (time + 7.6) % 9;
      return u < 2.4 ? .81 * Math.sin(u * Math.PI / 2.4) * Math.sin(u * Math.PI * 2.5) : 0;
    };
    const bank = .59 + .16 * Math.sin(t * .91) + .08 * Math.sin(t * .46);
    const yaw = .21 + .075 * Math.cos(t * .72);
    const beat = stroke(t);
    body.setAttribute("transform", `translate(0 ${beat*4}) rotate(${beat*2})`);
    tail.setAttribute("transform", `scale(1 ${.41+bank}) rotate(${4*Math.sin(t*1.7)})`);
    wings.forEach(([arm, tips], i) => {
      const side = i ? 1 : -1;
      const angle = side * bank - beat - .09;
      const wrist = side * bank - stroke(t-.084) + .04;
      const dx = -side * yaw * Math.cos(angle);
      const dy = Math.sin(angle);
      arm.setAttribute("transform", `matrix(1 0 ${dx} ${dy} 0 0)`);
      tips.setAttribute("transform", `matrix(1 0 ${-side*yaw*Math.cos(wrist)} ${Math.sin(wrist)} ${dx*85} ${dy*85})`);
    });
  };
}

export function initIwa() {
  const iwa = $("iwa");
  if (!iwa) return;
  const sceneEl = scene();
  const iwaTest = params().get("iwa") === "1";
  const pose = frigatebird(iwa);
  pose(0);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false, frame, flight;
  function animate() {
    if (!visible || reduce.matches || !iwa.classList.contains("glide")) return;
    pose((flight?.currentTime || 0)/1000);
    frame = requestAnimationFrame(animate);
  }
  reduce.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    iwa.classList.remove("glide");
    pose(0);
  });
  motion.onVisible(sceneEl, () => {
    visible = true;
    animate();
  }, () => {
    visible = false;
    cancelAnimationFrame(frame);
  });
  const fly = () => {
    if (sceneEl.dataset.sky !== "night" || iwaTest) {
      iwa.style.top = `${12 + Math.random() * 4}%`;
      iwa.classList.remove("glide");
      void iwa.getBoundingClientRect();
      iwa.classList.add("glide");
      if (!reduce.matches) {
        flight = iwa.getAnimations().find(a => a.animationName === "glide");
        cancelAnimationFrame(frame);
        animate();
      }
      markFound("iwa");
      if (reduce.matches) setTimeout(() => iwa.classList.remove("glide"), 6000);
    }
    setTimeout(fly, iwaTest ? 28000 : 40000 + Math.random() * 50000);
  };
  iwa.addEventListener("animationend", (e) => { if (e.animationName === "glide") iwa.classList.remove("glide"); });
  setTimeout(fly, iwaTest ? 800 : 12000 + Math.random() * 25000);
}
