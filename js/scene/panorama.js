// From the water, the hotel facades are just slivers of colour beneath the folded crater rim.
// Seed all the detail so the same rooms light up every evening.
const path = (d, fill, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");

function skyline(random) {
  let lights = "";
  const row = (n, start, y, height) => repeat(n, i => {
    const x = start + 10 * i + random(5);
    const w = 6 + random(11);
    const h = Math.floor(12 + random(height) * Math.sin(Math.PI * i / n));
    let windows = "";
    for (let j = 4; j < h; j += 3) {
      windows += `M${x + 1} ${y - h + j}h${w - 2}v1H${x + 1}Z`;
      if (random(3)) lights += `M${x + 1 + random(w - 3)} ${y - h + j}h2v1.3h-2Z`;
    }
    return path(`M${x} ${y}v-${h}h3v-2h4v2h${w - 7}v${h}Z`, "var(--hotel)")
      + path(`M${x + w} ${y}v-${h}h-${Math.ceil(w / 3)}V${y}Z${windows}`, "var(--pali)", .8);
  });
  return `<g opacity=".65">${row(40, 76, 259, 43)}</g>${row(33, 142, 258, 58)}
    <g class="lamps">${path(lights, "#ffe298")}</g>`;
}

// Long ridges behind the city fade into salt haze. Sample at irregular
// intervals so the far skyline never shares the closer spurs' silhouette.
function foothills(random) {
  return repeat(3,row=>{
    let edge="M0 271", folds="";
    for(let x=6;x<=530;x+=6) {
      const peak=76*Math.exp(-(((x-273-row*45)/172)**2));
      const y=Math.min(269,Math.round(270-peak*(1.37-row*.28)
        +9*Math.sin(x/31+row)+6*Math.cos(x/12)+random(6)));
      edge+=`L${x} ${y}`;
      if(x%24===0 && y<197) folds+=`M${x} ${y}q-12 29 -53 59l16 10Z`;
    }
    edge+="V271Z";
    return path(edge,"var(--pali)") + path(edge,row===2?"var(--forest)":"var(--mist)",[.42,.19,.22][row])
      +path(folds,"var(--pali)",.46);
  });
}

// Successive spurs bend out toward the beach. The short cross strokes are
// sunlit ledges on the windward side of each ravine.
function cliffs(random) {
  const peaks = [[390,178],[452,146],[494,121],[517,126],[554,91],[575,82],
    [593,95],[626,68],[648,59],[670,55],[694,32],[715,28],[729,17],
    [743,19],[757,39],[768,48],[792,57],[809,83],[823,88],[850,127],[892,164]];
  let rim="M152 271L348 190";
  for (const [x,y] of peaks) rim+=`L${x-12} ${y+4}l4 -4 4 1L${x} ${y}`;
  rim+="L960 177L1000 171V271Z";
  const folds=peaks.map(([x,y],i)=>{
    const end=x+(x-700)*.76+random(42)-28;
    const height=227-y, bend=random(24)-17;
    const line=(t,offset)=>[Math.round(x+(end-x)*t**1.45+bend*Math.sin(t*5)+offset*t), Math.round(y+height*t)];
    const summit = `M${x-9} ${y-2}l7 -3 6 1`;
    const edge=(offset)=>repeat(16,j=>{
      const t=(j+1)/16;
      return "L"+line(t,offset+random(10)-5);
    });
    const strip=(a,b)=>`${summit}${edge(a)}L${line(1,b)}`+
      repeat(15,j=>"L"+line((15-j)/16,b+random(9)))+"Z";
    return path(strip(-33,31),"url(#spur)",.92)
      +path(strip(-2,29),"var(--forest)",.46)
      +path(strip(-19,-8),i%4?"var(--grass)":"var(--ochre)",.43)
      +path(repeat(38,()=>{
        const t=random(95)/100, p=line(t,random(64)-36);
        return `M${p}q${random(6)} -${random(12)} ${4+random(9)} -3l-7 6Z`;
      }),"var(--ridge)",.42)
      +path(repeat(60,()=>{
        const t=random(95)/100, p=line(t,random(53)-32);
        return `M${p}l${2+random(9)} -${1+random(4)}l-3 4Z`;
      }),"var(--grass)",.32);
  }).join("");
  return `<defs>
    <clipPath id="summit"><path d="${rim}"/></clipPath>
    <linearGradient id="spur" x2=".22" y2="1">
      <stop stop-color="var(--ridge)"/><stop offset=".5" stop-color="var(--ridge)"/>
      <stop offset="1" stop-color="var(--forest)"/>
    </linearGradient>
    <linearGradient id="valley" x2="0" y2="1">
      <stop stop-color="var(--mist)" stop-opacity="0"/><stop offset="1" stop-color="var(--mist)" stop-opacity=".44"/>
    </linearGradient>
  </defs><g clip-path="url(#summit)">
    ${path(rim,"url(#cliff)")}${folds}
    ${path("M753 4Q767 133 867 225L1000 241V0Z","var(--forest)",.48)}
    ${path("M180 76H1000V248H180Z","url(#valley)")}
    ${path("M270 207Q481 195 513 163T635 128L588 155L624 150Q688 137 727 81L703 142L744 114L789 167L840 126L1000 209V270H270Z","var(--ridge)",.42)}
  </g>`;
}

// Build the canopy in depth order. Reuse small clusters so the time
// machine can tint a whole hillside without regenerating its foliage.
function canopy(random) {
  const cluster = (size, n) => repeat(n,()=>{
    const x=random(48)-24, y=random(9)+Math.round(x*x/67), r=3+random(size);
    return `M${x-r} ${y}a${r} ${r} 0 1 1 ${r*2} 0q-2 ${r} -${r*2} 0Z`;
  });
  return `<defs><g id="koa">
    ${path("M-24 8Q0 -14 25 8L20 18H-21Z","var(--forest)")}
    ${path(cluster(12,17),"var(--forest)")}
    ${path(cluster(9,21),"currentColor")}
    <g transform="translate(-3 -6)">${path(cluster(4,24),"var(--grass)",.48)}</g>
  </g></defs>`+repeat(3,row=>{
    const left=[414,312,66][row];
    const color=["var(--ridge)","var(--fern)","var(--leaf)"][row];
    const trees=repeat(62,i=>{
      const x=Math.round(left+(1000-left)*i/61);
      const y=Math.round(245-(2-row)*(29+15*Math.sin(x/51)+6*Math.cos(x/17))-random(9));
      return `<use href="#koa" transform="translate(${x} ${y}) scale(${.37+random(75)/100})"/>`;
    });
    return `<g color="${color}">${trees}</g>`;
  });
}

// Fan leaves catch thin stripes of light on the near headland.
function shoreLeaves(random) {
  return repeat(13,i=>{
    const x=834+i*15, size=.36+(i/15)**2;
    const leaves=repeat(10,j=>{
      const length=29+random(50);
      return `<g transform="rotate(${j*16-78+random(8)}) scale(1 ${length/70})">
        ${path("M0 0Q-17 -33 -9 -52L-4 -50L-8 -55Q-6 -64 0 -70Q12 -56 11 -38L6 -34L11 -35Q9 -16 0 0","var(--palm)")}
        ${path("M0 0Q-16 -41 0 -70Q-5 -39 0 0",j%3?"var(--leaf)":"var(--fern)",.78)}
      </g>`;
    });
    return `<g transform="translate(${x} 266) scale(${size})">${leaves}</g>`;
  });
}

// Fan of split leaves, re-used at three distances along the water.
function grove() {
  const leaf = `M0 0Q31 -43 75 -4Q60 -10 53 -9L48 -14L50 -8L43 -10L40 -16L40 -9
    L32 -9L29 -14L30 -8L24 -8L20 -11L21 -7Q9 -5 0 0`;
  const crown = [-64, -31, 2, 28, 57, 79].map((angle, i) =>
    `<g transform="rotate(${angle}) scale(${[.62,.91,1,.87,.72,.48][i]})">${path(leaf, i % 2 ? "var(--forest)" : "var(--palm)")}${path("M0 0Q27 -33 72 -6Q31 -30 0 0","var(--leaf)",.8)}</g>`
  ).join("");
  const palm = (x, y, size, lean) =>
    `<use href="#coconut" transform="translate(${x} ${y}) rotate(${lean}) scale(${size})"/>`;
  return `<defs><g id="coconut">
    ${path("M-6 0Q1 -92 -38 -172L-33 -173Q7 -97 7 0Z", "var(--palm)")}
    <g transform="translate(-35 -171)">${crown}<g transform="scale(-1 .96) rotate(12)">${crown}</g></g>
    </g></defs>` +
    repeat(54, i => palm(112 + 16 * i, 252, (.19 + .1 * Math.sin(i * 5)).toFixed(2), 18 * Math.cos(i))) +
    palm(849, 261, .46, -5) + palm(912, 263, .66, -14) + palm(968, 263, .82, 19) + palm(1002, 261, 1.24, -7);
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
    ${foothills(random)}
    ${cliffs(random)}
    <path fill="var(--ridge)" d="M92 265L302 218L398 224L444 214L456 216L528 188L547 195L588 176L616 183L634 178L679 209L702 197L727 206L750 197L784 209L850 191L943 220L1000 217V270Z"/>
    <g class="ridge-mist" fill="var(--mist)">
      <path d="M390 158Q453 135 540 142Q606 117 719 129Q650 129 585 149Q522 145 390 158"/>
      <path d="M678 104Q758 84 826 99L907 102Q840 100 805 108Q751 96 678 104"/>
      <path d="M713 111Q798 107 836 115L863 117Q761 111 713 111"/>
    </g>
    ${canopy(random)}
    ${skyline(random)}
    <path fill="var(--forest)" d="M15 270Q141 246 359 250T620 241T787 244T1000 231V269Z"/>
    ${forest(80, 258, 12, "var(--ridge)")}
    ${forest(433, 252, 16, "var(--forest)")}
    <path fill="var(--sand)" d="M0 270Q139 257 281 260T550 255T893 259L1000 247V273Z"/>
    <g color="var(--fern)">${repeat(85,i=>`<use href="#koa" transform="translate(${73+i*11} ${247+random(8)-Math.floor(i/7)}) scale(${.24+random(64)/100})"/>`)}</g>
    ${grove()}
    <g class="harbor-lights">${repeat(104,i=>{
      const x=54+i*8.9,y=254-9*Math.sin(x/320)+3*Math.sin(x/13);
      return `<g transform="translate(${x} ${y})"><circle r="5" fill="currentColor" opacity=".22"/><circle r="1.9" fill="currentColor"/><circle r=".9" fill="white"/></g>`;
    })}</g>
    ${forest(819, 267, 19, "var(--palm)")}
    ${shoreLeaves(random)}
    <path fill="var(--palm)" d="M746 271L797 267L814 261L906 264L1000 252V277Z"/>
    <path fill="var(--hotel)" d="M0 270L201 266L154 269L443 267L512 271ZM626 275L813 273L878 277Z"/>
  </svg>`;
}
