// From the water, the hotel facades are just slivers of colour beneath the folded crater rim.
// Seed all the detail so the same rooms light up every evening.
const path = (d, fill, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");

function skyline(random) {
  let lights = "";
  const row = (n, start, y, height) => repeat(n, i => {
    const x = start + 10 * i + random(5);
    const w = 6 + random(11);
    const h = Math.floor(14 + random(height) * Math.sin(Math.PI * i / n));
    let windows = "";
    for (let j = 4; j < h; j += 3) {
      windows += `M${x + 1} ${y - h + j}h${w - 2}v1H${x + 1}Z`;
      if (random(3)) lights += `M${x + 1 + random(w - 3)} ${y - h + j}h2v1.3h-2Z`;
    }
    return path(`M${x} ${y}v-${h}h3v-2h4v2h${w - 7}v${h}Z`, "var(--hotel)")
      + path(`M${x + w} ${y}v-${h}h-${Math.ceil(w / 3)}V${y}Z${windows}`, "var(--pali)", .8);
  });
  return `<g opacity=".65">${row(40, 76, 259, 54)}</g>${row(33, 142, 258, 72)}
    <g class="lamps">${path(lights, "#ffe298")}</g>`;
}

// Fan of split leaves, re-used at three distances along the water.
function grove() {
  const leaf = `M0 0Q31 -42 74 -4Q60 -10 53 -9L48 -14L50 -8L43 -10L40 -16L40 -9
    L32 -9L29 -14L30 -8L24 -8L20 -11L21 -7Q9 -5 0 0`;
  const crown = [-65, -30, 3, 31, 68].map((angle, i) =>
    `<g transform="rotate(${angle}) scale(${[.58,.8,1,.76,.61][i]})">${path(leaf, i % 2 ? "var(--forest)" : "var(--palm)")}</g>`
  ).join("");
  const palm = (x, y, size, lean) =>
    `<use href="#coconut" transform="translate(${x} ${y}) rotate(${lean}) scale(${size})"/>`;
  return `<defs><g id="coconut">
    ${path("M-6 0Q1 -92 -38 -172L-33 -173Q7 -97 7 0Z", "var(--palm)")}
    <g transform="translate(-35 -171)">${crown}<g transform="scale(-1 .96) rotate(12)">${crown}</g></g>
    </g></defs>` +
    repeat(27, i => palm(508 + 19 * i, 251, (.12 + .075 * Math.sin(i * 5)).toFixed(2), 14 * Math.cos(i))) +
    palm(858, 261, .35, -9) + palm(939, 263, .76, -12) + palm(955, 263, .57, 26) + palm(1005, 261, 1.13, -4);
}

export function initPanorama() {
  const land = document.querySelector(".landing #land");
  if (!land) return;
  let seed = 33;
  const random = n => Math.floor(n * ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const forest = (start, y, size, fill) => path(repeat(125, i => {
    const x = Math.round(start + (1000 - start) * i / 124);
    const h = 2 + random(size) + Math.round(size * (.29 + .27 * Math.sin(x / 24)));
    return `M${x} ${y}q${h} -${h * 2} ${2 * h} 0Z`;
  }), fill);
  land.classList.add("panorama");
  land.innerHTML = `<svg class="land-svg" aria-hidden="true" viewBox="0 0 1000 270" preserveAspectRatio="none">
    <defs>
      <linearGradient id="cliff" x2="0" y2="1">
        <stop stop-color="var(--ochre)"/><stop offset=".44" stop-color="var(--grass)"/>
        <stop offset="1" stop-color="var(--forest)"/>
      </linearGradient>
    </defs>
    <path fill="var(--pali)" d="M0 270L45 251L72 245L105 224L117 227L160 193L180 198L206 181L214 183L263 154L278 163L304 150L337 174L351 173L379 182L403 173L445 186L458 181L533 207L555 199L601 220L701 270Z"/>
    <path fill="var(--mist)" opacity=".33" d="M0 270L45 251L72 245L105 224L117 227L160 193L180 198L206 181L214 183L263 154L204 221L278 163L304 150L259 215L337 174L351 173L379 182L403 173L333 236L445 186L458 181L533 207L544 270Z"/>
    <path fill="url(#cliff)" d="M201 270L327 221L366 215L432 181L474 172L503 156L520 154L572 129L588 128L618 107L637 101L685 63L694 64L715 48L727 48L738 33L748 35L752 29L762 34L770 55L794 70L802 93L823 110L834 133L846 138L866 169L897 188L930 202L1000 219V271Z"/>
    <path fill="var(--ridge)" d="M310 262L465 211L520 154L503 184L567 157L618 107L590 154L628 138L685 63L654 129L686 101L715 48L690 121L733 63L752 29L762 34L765 83L803 156L808 181L864 244L780 196L734 122L672 211L717 110L666 169L607 206L637 152L579 203L543 213L569 172L481 227L438 223Z"/>
    <path fill="var(--forest)" opacity=".68" d="M762 34L770 55L794 70L802 93L823 110L834 133L846 138L866 169L897 188L930 202L1000 219V262L895 237L845 194L808 132L813 156L781 88L776 88L788 131Z"/>
    <path fill="var(--ochre)" opacity=".67" d="M715 48L695 93L667 118L695 77ZM738 33L713 91L731 60ZM666 103L631 148L611 163ZM755 41L744 88L753 76L759 107ZM586 136L529 176L542 159Z"/>
    <path fill="var(--mist)" opacity=".14" d="M180 262L431 182L543 169L579 158L786 173L981 227L1000 269Z"/>
    <path fill="var(--ridge)" d="M92 265L302 218L398 224L444 214L456 216L528 188L547 195L588 176L616 183L634 178L679 209L702 197L727 206L750 197L784 209L850 191L943 220L1000 217V270Z"/>
    ${skyline(random)}
    <path fill="var(--forest)" d="M15 270Q141 246 359 250T620 241T787 244T1000 231V269Z"/>
    ${forest(80, 258, 12, "var(--ridge)")}
    ${forest(433, 252, 16, "var(--forest)")}
    <path fill="var(--sand)" d="M0 270Q139 257 281 260T550 255T893 259L1000 247V273Z"/>
    ${grove()}
    <g class="harbor-lights">${repeat(104,i=>{
      const x=54+i*8.9,y=254-9*Math.sin(x/320)+3*Math.sin(x/13);
      return `<g transform="translate(${x} ${y})"><circle r="5" fill="currentColor" opacity=".22"/><circle r="1.9" fill="currentColor"/><circle r=".9" fill="white"/></g>`;
    })}</g>
    ${forest(819, 267, 19, "var(--palm)")}
    <path fill="var(--palm)" d="M746 271L797 267L814 261L906 264L1000 252V277Z"/>
    <path fill="var(--hotel)" d="M0 270L201 266L154 269L443 267L512 271ZM626 275L813 273L878 277Z"/>
  </svg>`;
}
