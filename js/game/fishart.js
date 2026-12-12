// Island-screenprint art for every species: one parametric fish generator plus a small set of
// hand-drawn items, all built from the same layer list so they share a keyline, flat 3-tone fills
// and one light direction (light from upper left, belly and underside in the light tone).
// fishSVG(speciesOrId, { size, silhouette, title, color, opacity }) -> SVG string (viewBox 120x80).
import { speciesById } from "../data/species.js";

const INK = "#0B2226", SAND = "#F7EEDB", SW = 2.2;
const f1 = (n) => Math.round(n * 10) / 10;
const pt = (p) => `${f1(p[0])} ${f1(p[1])}`;

// ---- path helpers -------------------------------------------------------------------------
function bez(pts, closed) {
  const n = pts.length, at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = "";
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return d;
}
const blob = (pts) => `M${pt(pts[0])}${bez(pts, true)}Z`;
const curve = (pts) => `M${pt(pts[0])}${bez(pts, false)}`;
const poly = (pts) => `M${pts.map(pt).join("L")}Z`;
const lines = (pts) => `M${pts.map(pt).join("L")}`;
function ell(cx, cy, rx, ry, rot = 0) {
  const a = rot * Math.PI / 180, dx = Math.cos(a) * rx, dy = Math.sin(a) * rx;
  return `M${pt([cx - dx, cy - dy])}A${f1(rx)} ${f1(ry)} ${rot} 1 0 ${pt([cx + dx, cy + dy])}A${f1(rx)} ${f1(ry)} ${rot} 1 0 ${pt([cx - dx, cy - dy])}Z`;
}
const rotAbout = (c, a, p) => {
  const r = a * Math.PI / 180, x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)];
};
const star = (cx, cy, r) => poly([[cx, cy - r], [cx + r * .22, cy - r * .22], [cx + r, cy], [cx + r * .22, cy + r * .22], [cx, cy + r], [cx - r * .22, cy + r * .22], [cx - r, cy], [cx - r * .22, cy - r * .22]]);

// layer: { d, f: role | "none", s: stroke role | "none", w: stroke width, detail, clip, cap }
// roles: body light accent ink white (or any #hex)
const F = (d, f, o) => ({ d, f, ...o });
const S = (d, w, s = "ink", o) => ({ d, f: "none", s, w, ...o });
const bold = (d, w = 8, inner = "body", o) => [S(d, w, "ink"), S(d, w - 3.8, inner, { detail: true, ...o })]; // keylined thick stroke

// deterministic scatter so the same species always draws the same
function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)), ((h >>> 0) % 10000) / 10000);
}

// ---- the fish generator -------------------------------------------------------------------
function fishLayers(a, id) {
  const cy = 40, x0 = a.x0 ?? 16, x1 = a.x1 ?? 92, L = x1 - x0, st = a.body;
  const X = (f) => x0 + f * L;
  const interp = (f, k) => {
    for (let i = 1; i < st.length; i++) if (f <= st[i][0]) {
      const t = (f - st[i - 1][0]) / (st[i][0] - st[i - 1][0] || 1);
      return st[i - 1][k] + (st[i][k] - st[i - 1][k]) * t;
    }
    return st[st.length - 1][k];
  };
  const topY = (f) => cy - interp(f, 1), botY = (f) => cy + interp(f, 2);
  const last = st[st.length - 1], yt = cy - last[1], yb = cy + last[2];
  const top = st.map((s) => [X(s[0]), cy - s[1]]), bot = st.map((s) => [X(s[0]), cy + s[2]]).reverse();
  const bodyD = `M${pt(top[0])}${bez(top, false)}L${pt(bot[0])}${bez(bot, false)}Z`;
  const rnd = rng(id);
  const under = [], over = [];
  const finFill = a.finFill ?? "accent";

  // tail
  const T = a.tail || { type: "forked", len: 20, spread: 14 };
  if (T.type !== "none") {
    const xe = x1 - 1, tl = T.len, ts = T.spread, nx = xe + tl;
    let d;
    if (T.type === "forked" || T.type === "lunate") {
      const sw = T.type === "lunate" ? .15 : .5, nt = T.notch ?? (T.type === "lunate" ? .3 : .55);
      d = `M${pt([xe, yt])}Q${pt([xe + tl * sw, cy - ts * .8])} ${pt([nx, cy - ts])}Q${pt([xe + tl * nt, cy])} ${pt([nx, cy + ts])}Q${pt([xe + tl * sw, cy + ts * .8])} ${pt([xe, yb])}Z`;
    } else if (T.type === "truncate") {
      d = `M${pt([xe, yt])}Q${pt([xe + tl * .6, cy - ts * .9])} ${pt([nx, cy - ts])}Q${pt([nx - T.len * .1, cy])} ${pt([nx, cy + ts])}Q${pt([xe + tl * .6, cy + ts * .9])} ${pt([xe, yb])}Z`;
    } else if (T.type === "rounded") {
      d = `M${pt([xe, yt])}C${pt([xe + tl * .5, cy - ts * 1.3])} ${pt([nx + 2, cy - ts * .8])} ${pt([nx, cy])}C${pt([nx + 2, cy + ts * .8])} ${pt([xe + tl * .5, cy + ts * 1.3])} ${pt([xe, yb])}Z`;
    } else { // shark: long upper lobe, short lower lobe
      d = `M${pt([xe, yt])}Q${pt([xe + tl * .3, cy - ts * 1.1])} ${pt([nx + 2, cy - ts * 1.5])}Q${pt([xe + tl * .55, cy - ts * .3])} ${pt([xe + tl * .7, cy + ts * .1])}Q${pt([xe + tl * .95, cy + ts * .6])} ${pt([nx - 4, cy + ts * .75])}Q${pt([xe + tl * .3, cy + ts * .5])} ${pt([xe, yb])}Z`;
    }
    under.push(F(d, a.tailFill ?? finFill, { joint: "tail", pivot: [xe, cy] }));
  }

  // fins (dorsal and anal ride the body edge; drawn behind the body so only the outer part shows)
  const sail = (A, edge, dir) => {
    const xa = X(A.a), xb = X(A.b), px = xa + (xb - xa) * (A.peak ?? .4);
    const ya = edge(A.a) + dir * 2, yb2 = edge(A.b) + dir * 2, py = edge(A.peak != null ? A.a + (A.b - A.a) * A.peak : (A.a + A.b) / 2) + dir * A.h;
    return `M${pt([xa, ya])}C${pt([xa + (px - xa) * .5, ya + dir * A.h * .6])} ${pt([px - 2, py - dir * 2])} ${pt([px, py])}Q${pt([px + (xb - px) * .35, py - dir * A.h * .65])} ${pt([xb, yb2])}Z`;
  };
  const fins = a.fins || {};
  for (const A of fins.dorsal || []) under.push(F(sail(A, (f) => topY(f), -1), finFill));
  for (const A of fins.anal || []) under.push(F(sail(A, (f) => botY(f), 1), finFill));
  if (fins.pelvic) {
    const p = fins.pelvic, x = X(p.f), y = botY(p.f);
    under.push(F(poly([[x - 2, y - 2], [x + 3, y - 2], [x - p.len * .1 + 2, y + p.len]]), finFill));
  }

  // pattern layers clipped to the body
  const pat = [];
  const R = a.pal;
  for (const P of a.patterns || []) {
    const c = P.c || "accent";
    if (P.type === "bars") {
      for (let i = 0; i < P.n; i++) {
        const xc = X(P.f[0] + (P.f[1] - P.f[0]) * (P.n === 1 ? .5 : i / (P.n - 1))), w = P.w / 2, t = P.tilt || 0;
        pat.push(F(poly([[xc - w + t, 0], [xc + w + t, 0], [xc + w - t, 90], [xc - w - t, 90]]), c, { clip: 1, w: 0 }));
      }
    } else if (P.type === "stripes") {
      for (const dy of P.ys) pat.push(F(`M${pt([X(P.f[0]), cy + dy - P.th / 2])}Q${pt([X((P.f[0] + P.f[1]) / 2), cy + dy - P.th / 2 - 1.2])} ${pt([X(P.f[1]), cy + dy - P.th / 2])}L${pt([X(P.f[1]), cy + dy + P.th / 2])}Q${pt([X((P.f[0] + P.f[1]) / 2), cy + dy + P.th / 2 - 1.2])} ${pt([X(P.f[0]), cy + dy + P.th / 2])}Z`, c, { clip: 1, w: 0 }));
    } else if (P.type === "spots") {
      for (let i = 0; i < P.n; i++) pat.push(F(ell(X(P.f[0] + rnd() * (P.f[1] - P.f[0])), cy + P.y[0] + rnd() * (P.y[1] - P.y[0]), P.r, P.r), c, { clip: 1, w: 0 }));
    } else if (P.type === "saddle") {
      for (let i = 0; i < P.n; i++) {
        const f = P.f[0] + (P.f[1] - P.f[0]) * (P.n === 1 ? .5 : i / (P.n - 1));
        pat.push(F(ell(X(f), topY(f), P.w / 2, P.depth), c, { clip: 1, w: 0 }));
      }
    } else if (P.type === "poly") {
      pat.push(F(poly(P.pts.map((p) => [X(p[0]), cy + p[1]])), c, { clip: 1, w: 0 }));
    }
  }

  // extras
  const ctx = { X, topY, botY, cy, x0, x1, R };
  for (const name of a.extras || []) {
    const e = EXTRAS[name](ctx, a);
    under.push(...(e.under || []));
    over.push(...(e.over || []));
  }
  // pectoral fin and gill (over the body, light from upper left)
  const front = [];
  if (a.gill !== false) {
    const g = (a.eye?.f ?? .1) + .1, gx = X(g);
    front.push(S(`M${pt([gx, topY(g) + 3])}Q${pt([gx + 4, cy])} ${pt([gx, botY(g) - 3])}`, 1.6, "ink", { detail: true }));
  }
  if (fins.pectoral) {
    const p = fins.pectoral, x = X(p.f), y = cy + (p.dy ?? 3), l = p.len;
    front.push(F(`M${pt([x, y])}Q${pt([x + l * .5, y - l * .25])} ${pt([x + l, y + l * .2])}Q${pt([x + l * .45, y + l * .38])} ${pt([x - 1, y + 3])}Z`, finFill, { detail: true, joint: "paddle", pivot: [x, y] }));
  }
  const E = a.eye || { f: .1, dy: -3, r: 3.2 }, ex = X(E.f), ey = cy + E.dy;
  const eye = [F(ell(ex, ey, E.r, E.r), "white", { w: 1.4, detail: true }), F(ell(ex + .4, ey, E.r * .5, E.r * .5), "ink", { w: 0, detail: true })];

  const layers = [...under, F(bodyD, "body", { body: 1 })];
  if (a.belly != null) layers.push(F(`M0 ${cy + a.belly}Q60 ${cy + a.belly - 4} 120 ${cy + a.belly}L120 90L0 90Z`, "light", { clip: 1, w: 0 }));
  layers.push(...pat, S(bodyD, SW, "ink", { silKeep: 0 }), ...over, ...front, ...eye);
  return layers;
}

const EXTRAS = {
  horn: ({ X, topY }) => ({ under: [F(poly([[X(.07), topY(.07) + 4], [X(.16), topY(.16) + 3], [X(-.02), topY(.1) - 19]]), "light")] }),
  beak: ({ X, cy }) => ({ over: [F(`M${pt([X(.01), cy - 1])}Q${pt([X(-.06), cy - 1])} ${pt([X(-.06), cy + 5])}Q${pt([X(-.02), cy + 9])} ${pt([X(.07), cy + 8])}L${pt([X(.07), cy - 1])}Z`, "white"), S(lines([[X(-.05), cy + 3], [X(.04), cy + 3.5]]), 1.2, "ink", { detail: true })] }),
  cheek: ({ X, cy }) => ({ over: [F(ell(X(.2), cy + 4, 6, 4, 20), "accent", { w: 0, detail: true })] }),
  finlets: ({ X, topY, botY }) => {
    const out = [];
    for (let i = 0; i < 5; i++) {
      const f = .76 + i * .045;
      out.push(F(poly([[X(f), topY(f) + 2], [X(f + .05), topY(f + .05) + 2], [X(f + .015), topY(f) - 5]]), "accent"));
      out.push(F(poly([[X(f), botY(f) - 2], [X(f + .05), botY(f + .05) - 2], [X(f + .015), botY(f) + 5]]), "accent"));
    }
    return { under: out };
  },
  barbels: ({ X, botY }) => ({ over: [S(curve([[X(.03), botY(.03) - 1], [X(.0), botY(.03) + 5], [X(.03), botY(.03) + 9]]), 1.6, "ink", { detail: true }), S(curve([[X(.06), botY(.06) - 1], [X(.05), botY(.06) + 6], [X(.09), botY(.06) + 9]]), 1.6, "ink", { detail: true })] }),
  threads: ({ X, cy }) => ({ over: [0, 1, 2, 3, 4].map((i) => S(curve([[X(.3), cy + 4], [X(.3) + 2 + i * 1.5, cy + 12 + i * 2], [X(.3) - 6 + i * 3, cy + 22 + i * 1.5]]), 1.3, "ink", { detail: true })) }),
  spikes: ({ X, topY, botY }) => {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const f = .2 + i * .1;
      out.push(F(poly([[X(f) - 2.5, topY(f) + 2], [X(f) + 2.5, topY(f) + 2], [X(f), topY(f) - 3.5]]), "accent", { w: 1.4 }));
      out.push(F(poly([[X(f) - 2.5, botY(f) - 2], [X(f) + 2.5, botY(f) - 2], [X(f), botY(f) + 3.5]]), "accent", { w: 1.4 }));
    }
    return { under: out };
  },
  brow: ({ X, cy }) => ({ over: [S(lines([[X(.2) - 5, cy - 11], [X(.2) + 4, cy - 7.5]]), 2, "ink", { detail: true })] }),
  slits: ({ X, cy }) => ({ over: [0, 1, 2].map((i) => S(lines([[X(.2) + i * 2.6, cy - 5], [X(.2) + i * 2.6 - 1, cy + 3]]), 1.3, "ink", { detail: true })) }),
  sparkle: () => ({ over: [F(star(106, 14, 7), "white", { w: 1.2, detail: true }), F(star(14, 66, 5), "white", { w: 1.2, detail: true }), F(star(100, 66, 3.5), "white", { w: 1, detail: true })] })
};

// ---- hand-drawn items ----------------------------------------------------------------------
const dot = (x,y,r,f) => F(ell(x,y,r,r),f,{w:0,detail:true});
const finishes = {
  octopus: ["#ffb597","#eb4c82","#77115a"],
  lobster: ["#ffd77e","#ff591a","#921534"],
  pineapple: ["#fff997","#ffb72c","#bd4811"],
  slipper: ["#8affef","#138d98","#063651"],
  coconut: ["#f7c67e","#a36537","#432029"],
  plumeria: ["#ff9600","#fffdf2","#ff839d"],
  boot: ["#fbc17d","#aa5830","#4a2224"],
  wave: ["#98fff0","#00b6cd","#073485"],
  cap: ["#afffec","#15ccba","#034967"],
  skeleton: ["#ffffff","#fff1c3","#89abab"],
  pumpkin: ["#ffec75","#ff771c","#a12023"],
  gift: ["#ff9891","#ed3150","#8a1043"],
  popper: ["#fffccd","#ffb526","#e44319"]
};
const ITEMS = {
  octopus() {
    const arms = [
      "M44 36C20 50 23 16 10 27Q4 34 13 35",
      "M43 40C25 59 13 43 7 49Q4 56 14 56",
      "M47 42C38 51 37 69 24 63Q18 59 24 55",
      "M55 42C52 57 39 67 49 72Q57 75 57 66"
    ];
    const limbs = arms.flatMap((d,i)=>[false,true].map(mirror=>{
      const joint={ motion:"arm", mirror, delay:i*.54+(mirror ? .37 : 0) };
      return [S(d,10,"#562448",joint), S(d,7.4,"#e85378",{...joint,detail:true}),
        S(d,2.3,"#ffbc9e",{...joint,detail:true,dots:true})];
    }));
    return [...limbs,
      F("M38 29C31 16 41 4 59 4S88 16 82 30Q79 37 86 44Q78 47 73 44Q61 55 47 44Q42 48 34 44Q41 37 38 29Z","body"),
      ...[[48,14,4],[54,10,2],[71,17,2.7],[76,22,1.5],[67,12,1.3]].map(([x,y,r])=>dot(x,y,r,"#ffbbb4")),
      ...[50,70].flatMap(x=>[F(ell(x,30,7,8),"white",{detail:true,w:1.6}),
        dot(x+1,31,4.7,"#241831"),dot(x,29,1.7,"#fff"),dot(x-5,40,2,"#ff916f")]),
      S("M57 39Q60 43 63 39",1.8,"#571738",{detail:true})];
  },
  lobster() {
    const feelers=["M36 35Q9 8 4 28","M42 31Q21 1 77 5"];
    const legs=Array.from({length:5},(_,i)=>{
      const x=39+i*7;
      return `M${x} 47l${i*3-11} 9 -6 10 -6 2`;
    });
    return [
      ...feelers.flatMap((d,i)=>[S(d,3.6,"#602131",{motion:"feeler",delay:i}),
        S(d,1.8,"#ff983a",{motion:"feeler",detail:true,delay:i})]),
      ...legs.flatMap(d=>[S(d,5,"#671f2a"), S(d,2.7,"#fd6734",{detail:true})]),
      F("M89 41Q108 35 114 46L105 50Q119 55 112 64L100 59Q104 73 92 69L85 51Z","body"),
      S("M94 49L109 45M94 51L110 59M92 52L97 65",1.7,"#ffcb73",{detail:true}),
      ...[4,3,2,1,0].flatMap(i=>{
        const x=64+i*7,y=38+i*i*.54;
        return [F(ell(x,y,9,14-i, i*6),"body",{w:1.6}),
          dot(x+2,y+5,1.8,"#ffe798"),dot(x,y-6,1.6,"#fff6b8")];
      }),
      F("M26 45L34 36L26 25L41 30L38 21L50 27L53 21L60 27Q71 32 65 51Q47 59 26 45Z","body"),
      ...[[40,39],[48,33],[55,40],[49,47],[61,36],[58,48]].map(([x,y])=>dot(x,y,1.8,"#fff3b6")),
      S("M32 44Q18 40 9 46M30 46Q20 48 15 55",1.8,"#912837"),
      ...[[32,36],[42,30]].flatMap(([x,y])=>[F(ell(x,y,4,4),"ink",{w:1}),dot(x-1,y-1,1.5,"white")])];
  },
  honu() {
    const shell = "M24 48C24 30 42 17 60 17C80 17 94 32 94 48Z";
    return [F(blob([[88, 48], [100, 56], [104, 64], [97, 64], [88, 56]]), "light"),
      F(blob([[22, 46], [16, 50], [10, 52], [18, 55], [26, 52]]), "light"),
      F(blob([[86, 36], [92, 30], [104, 28], [108, 34], [102, 40], [92, 42]]), "light"),
      F(blob([[48, 52], [60, 50], [78, 52], [92, 66], [100, 74], [86, 72], [70, 60], [52, 58]]), "light"),
      F(shell, "body"),
      S("M60 17C60 30 60 40 60 48M43 21C45 32 46 40 46 48M78 22C76 32 75 40 75 48M26 36C44 36 78 36 92 36", 1.7, "accent", { detail: true }),
      F(`M24 48L94 48L94 52C94 55 90 56 86 56L32 56C27 56 24 55 24 52Z`, "light"),
      F(ell(101, 37, 8, 6.5, 10), "light"), F(ell(103, 35, 2.6, 2.6), "white", { w: 1.2, detail: true }), F(ell(103.6, 35, 1.2, 1.2), "ink", { w: 0, detail: true }),
      S(lines([[106, 41], [109, 40]]), 1.4, "ink", { detail: true })];
  },
  pineapple() {
    const scales = Array.from({length:5}, (_,i) => [45,55,65,75].map(x=>{
      const y=35+i*9;
      return S(`M${x+(i%2)*5-5} ${y}l5 4 5-4`,1.7,"#a65517",{detail:true});
    })).flat();
    return [
      F("M55 34Q47 21 31 19Q40 15 48 20L40 6Q51 10 56 20L60 1L65 20Q71 9 81 6L73 20Q80 15 89 19Q75 21 65 34Z","accent"),
      S("M60 30V12M55 28L49 18M65 28L72 18",2,"#b6ed5c",{detail:true}),
      F(ell(60,52,22,25),"body",{body:true}),
      ...scales.map(l=>({...l,clip:1})),
      ...[46,56,66].flatMap(x=>[43,52,61].map(y=>dot(x,y,1.6,"#fff592")))];
  },
  slipper() {
    const sole="M30 56C36 40 37 9 66 6C95 3 100 29 80 44L56 70C44 81 23 73 30 56Z";
    return [F("M29 58Q26 77 45 77Q54 77 63 68L86 43Q97 31 90 18Z","#112e50"),
      F(sole,"body"),S("M35 57Q31 68 44 69M48 24Q56 10 71 11",2.6,"#93ffee",{detail:true}),
      ...bold("M37 42Q43 27 67 22Q79 33 73 50",8,"accent"),
      S("M38 41Q44 27 67 21Q76 30 74 43",2,"#ffb192",{detail:true}),
      F(ell(67,22,5,5),"#ffd342",{detail:true}),dot(66,21,2,"white")];
  },
  coconut() {
    return [F(ell(60, 42, 30, 32), "body",{body:true}),
      ...[0,1,2,3,4,5].map(i=>S(`M${36+i*7} 65q-8 -20 13 -52`,1,"#b37a4c",{clip:1,detail:true})), F(`M34 30C40 18 52 12 64 13C54 22 44 30 38 44Z`, "light", { w: 0, detail: true }),
      S("M32 56C44 66 70 68 88 52M30 44C40 54 74 56 90 40", 1.5, "accent", { detail: true, clip: 1 }),
      F(ell(52, 30, 3.5, 3.5), "ink", { w: 0, detail: true }), F(ell(66, 28, 3.5, 3.5), "ink", { w: 0, detail: true }), F(ell(60, 40, 3.5, 3.5), "ink", { w: 0, detail: true }),
      F(poly([[64, 48], [92, 44], [96, 62], [68, 66]]), "white", { w: 1.8 }),
      S(lines([[70, 53], [90, 51]]) + lines([[71, 59], [86, 57]]), 1.6, "accent", { detail: true })];
  },
  plumeria() {
    const petals = [];
    for (let i = 0; i < 5; i++) {
      const a = -90 + i * 72, c = [60, 40];
      petals.push(F(blob([[60,40],[44,26],[48,10],[65,3],[77,15],[71,30]].map((p) => rotAbout(c, a + 90, p))), "body"));
    }
    return [...petals, ...[0, 1, 2, 3, 4].map((i) => S(curve([[60, 40], rotAbout([60, 40], i * 72, [57, 26]), rotAbout([60, 40], i * 72, [58, 16])]), 1.8, "accent", { detail: true })),
      dot(60,40,4,"#ff8521")];
  },
  boot() {
    return [
      F("M25 10L61 8Q58 41 80 44Q104 45 103 63L21 65Q29 44 25 10Z","body"),
      F("M21 61Q60 63 103 59L102 70L53 71L49 67L47 73H20Z","#392933"),
      S("M26 65H46M58 66L98 64",2,"#e0a758",{detail:true,dots:true}),
      F("M23 8Q44 12 63 6L64 17Q44 23 23 19Z","#603632"),
      S("M29 14Q44 17 58 12M79 49Q92 49 96 55",2.6,"#ffcb86",{detail:true}),
      S("M26 44Q45 43 48 61M76 44Q67 51 69 61",2,"#612e27",{detail:true}),
      ...[0,1,2,3].flatMap(i=>{
        const x=48+i*i,y=25+i*7;
        return [F(ell(x,y,3,3),"#ffb72c",{detail:true,w:1}),S(`M${x} ${y}l16 -3`,2.7,"white",{detail:true})];
      })];
  },
  wave() {
    return [
      F("M6 68C28 67 28 11 73 10Q103 8 107 37C88 21 70 37 73 50Q76 63 112 66Q99 76 76 70T33 71Q18 74 6 68Z","body"),
      F("M29 66Q42 32 72 30Q46 44 58 64Q46 60 29 66Z","#0063a0",{w:0,detail:true}),
      S("M22 63Q36 54 42 38M68 60Q54 40 81 29",2.8,"#9cffff",{detail:true}),
      F("M38 31Q36 20 49 19Q47 10 61 11Q74 1 84 11Q104 7 102 23Q114 24 106 42L98 32Q93 39 89 29Q79 35 74 23Q63 28 59 23Z","white",{w:1.4}),
      ...[[25,46],[37,17],[48,9],[85,43],[97,51],[64,66],[104,12],[41,53]].map(([x,y],i)=>dot(x,y,2+i%2,"#fff"))];
  },
  cap() {
    return [
      F("M13 56Q14 11 52 10Q92 8 92 53L46 63Z","body"),
      F("M14 55Q14 17 52 10Q33 23 40 60Z","#086978"),
      S("M19 51L35 55M44 53Q37 26 52 12",1.7,"#8affe8",{detail:true,dots:true}),
      F(ell(52,10,5,3),"accent"),
      F("M40 59Q65 46 91 50L113 61Q104 74 74 67Z","#102c42"),
      S("M51 59Q76 56 108 62",2.2,"#32cfc9",{detail:true}),
      F(ell(65,33,16,16),"#145264",{detail:true,s:"#ffd66e"}),
      S("M56 42L74 35M74 42L56 35",2.5,"white",{detail:true}),
      F("M60 37C48 20 79 18 71 35L70 39H61Z","light",{detail:true,w:1}),
      dot(62,31,2.5,"ink"),dot(69,31,2.5,"ink")];
  },
  skeleton() {
    const ribs = [0, 1, 2, 3, 4].flatMap((i) => bold(curve([[38 + i * 10, 40], [36 + i * 10, 28 - i], [40 + i * 10, 20 - i]]), 6, "white").concat(bold(curve([[38 + i * 10, 40], [36 + i * 10, 52 + i], [40 + i * 10, 60 + i]]), 6, "white")));
    return [F(poly([[92, 40], [112, 22], [108, 40], [112, 58]]), "light"), ...bold("M26 40L96 40", 8, "white"), ...ribs,
      F("M6 40C6 28 16 20 28 20C34 20 40 30 40 40C40 50 34 60 28 60C16 60 6 52 6 40Z", "body"),
      F("M6 40L20 46L20 54L12 54C8 50 6 46 6 40Z", "light", { w: 0, detail: true }), S("M12 52L12 56M16 52L16 56", 1.4, "ink", { detail: true }),
      F(ell(26, 34, 5.5, 5.5), "ink", { w: 0 }), F(ell(27, 33.5, 1.6, 1.6), "white", { w: 0, detail: true })];
  },
  pumpkin() {
    return [F("M54 21Q58 6 73 4L77 11Q66 10 65 22Z", "accent"),
      F(ell(36, 48, 22, 26), "body"), F(ell(84, 48, 22, 26), "body"), F(ell(60, 48, 26, 29), "body"),
      S("M60 19C54 36 54 60 60 77M42 26C32 38 32 58 42 72M78 26C88 38 88 58 78 72", 1.6, "#C24F1C", { detail: true }),
      F(ell(46, 36, 6, 9, 30), "light", { w: 0, detail: true }),
      F(poly([[44, 40], [54, 48], [38, 48]]), "ink", { w: 1.5 }), F(poly([[76, 40], [82, 48], [68, 48]]), "ink", { w: 1.5 }),
      F("M42 58L50 62L55 56L60 64L66 56L71 62L78 58C74 70 64 72 60 72C56 72 46 70 42 58Z", "ink", { w: 1.5 }),
      F("M52 62L56 60L60 66L64 60L68 62C65 67 55 67 52 62Z", "light", { w: 0, detail: true })];
  },
  gift() {
    return [F("M22 36L98 36L98 74L22 74Z", "body"), F("M22 36L98 36L98 46L22 46Z", "accent", { w: 0, detail: true }),
      F("M22 24L98 24L98 36L22 36Z", "body"),       F("M52 24L68 24L68 74L52 74Z", "light"),
      F("M60 24C46 4 28 10 38 22C44 28 56 24 60 24Z", "light"), F("M60 24C74 4 92 10 82 22C76 28 64 24 60 24Z", "light"),
      F(ell(60, 24, 6, 6), "light"), dot(58,22,2,"#fffadc"), ...[32,43,77,88].map(x=>dot(x,51,2,"#ffda93")), S("M22 74L18 78M98 74L102 78", 1.6, "accent", { detail: true }),
      S("M26 62C32 56 36 68 42 62M78 62C84 56 88 68 94 62", 2, "accent", { detail: true })];
  },
  popper() {
    const burst = [[-30, "light"], [-8, "accent"], [14, "body"], [36, "light"]].map(([a, c], i) => {
      const o = [53, 34], q = [[0, 0], [14, -12], [12, -26], [26, -24]].map((p) => rotAbout([0, 0], a, p)).map((p) => [o[0] + p[0], o[1] + p[1]]);
      return S(curve(q), 3.2, c);
    });
    return [F("M23 74L40 24Q59 27 70 46Z", "body"), F("M25 71L41 27L46 29Z", "light", { w: 0, detail: true }),
      S("M32 49L42 61M36 36L55 53", 5, "accent", { detail: true }),
      F(poly([[40, 24], [48, 22], [58, 30], [66, 40], [50, 28]]), "accent", { w: 1.8 }),
      ...burst.map((d) => ({ ...d, w: 3.2 })),
      ...[[86, 20, "accent"], [94, 40, "light"], [76, 10, "body"], [100, 26, "body"]].map(([x, y, c]) => F(ell(x, y, 2.6, 2.6), c, { w: 1.4 }))];
  }
};

// ---- rendering -----------------------------------------------------------------------------
let uid = 0;
const FILL_ROLE = (role, pal) => role === "body" ? pal[0] : role === "light" ? pal[1] : role === "accent" ? pal[2] : role === "ink" ? INK : role === "white" ? SAND : role;

function layersFor(art, id) {
  if (art.t === "fish") return fishLayers(art, id);
  return ITEMS[art.draw](art);
}

/** The parameter object for a species (or undefined). */
export function fishArt(id) { return speciesById[id]?.art; }

/**
 * SVG string for one species. opts: size (px width, default 96), silhouette (flat shape for an
 * uncaught slot), title (accessible name; omitted = decorative), color/opacity for the silhouette.
 */
export function fishSVG(speciesOrId, opts = {}) {
  const sp = typeof speciesOrId === "string" ? speciesById[speciesOrId] : speciesOrId;
  if (!sp) throw new Error(`fishSVG: unknown species ${speciesOrId}`);
  const { size = 96, silhouette = false, title, color = INK, opacity = .34 } = opts;
  const art = sp.art, pal = art.pal, cid = `fa${++uid}`;
  const layers = layersFor(art, sp.id).flat().filter(Boolean);
  const body = layers.find((l) => l.body) || layers.find((l) => l.clip && l.clipD);
  let out = "";
  if (!silhouette && body) out += `<defs><clipPath id="${cid}"><path d="${body.d}"/></clipPath></defs>`;
  // Use the actual outline for the light pass so stripes and spots wrap
  // around the same curved flank. Each inline SVG owns its paint servers.
  const living = opts.living && !silhouette && art.t === "fish";
  if (living) out += `<defs>
    <linearGradient id="${cid}depth" x2="0" y2="1">
      <stop stop-color="#00283e" stop-opacity=".46"/>
      <stop offset=".22" stop-color="#9fffff" stop-opacity=".17"/>
      <stop offset=".48" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset=".84" stop-color="#032248" stop-opacity=".42"/>
      <stop offset="1" stop-color="#55faff" stop-opacity=".33"/>
    </linearGradient>
    <radialGradient id="${cid}shine" cx=".34" cy=".29" r=".54">
      <stop stop-color="#fffeda" stop-opacity=".63"/>
      <stop offset=".48" stop-color="#bcffff" stop-opacity=".14"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient></defs>`;
  const finish = opts.living && !silhouette && finishes[art.draw];
  if (finish) {
    const focus = art.draw === "plumeria"
      ? 'gradientUnits="userSpaceOnUse" cx="60" cy="40" r="35"'
      : 'cx=".33" cy=".24" r=".81"';
    out += `<defs><radialGradient id="${cid}glaze" ${focus}>
      <stop stop-color="${finish[0]}"/><stop offset=".48" stop-color="${finish[1]}"/>
      <stop offset="1" stop-color="${finish[2]}"/></radialGradient></defs>`;
  }
  const keep = silhouette ? layers.filter((l) => !l.detail && !l.clip) : layers;
  const g = keep.map((l) => {
    const stroke = l.s ?? "ink", w = l.w ?? SW;
    const fill = l.f === "none" ? "none" : silhouette ? color :
      finish && l.f === "body" ? `url(#${cid}glaze)` : FILL_ROLE(l.f, pal);
    const st = l.f === "none" || w > 0 ? (silhouette ? color : FILL_ROLE(stroke, pal)) : "none";
    const clip = !silhouette && l.clip && body ? ` clip-path="url(#${cid})"` : "";
    let shape = `<path d="${l.d}" fill="${fill}" stroke="${w > 0 ? st : "none"}" stroke-width="${living ? w * .55 : finish ? w * .76 : w}"${l.cap ? ' stroke-linecap="round"' : ""}${clip}${l.dots ? ' stroke-dasharray=".4 5"' : ""}/>`;
    if (finish && l.motion) {
      const origin = l.motion === "arm" ? "47px 39px" : "36px 34px";
      shape = `<g class="find-${l.motion}" style="transform-origin:${origin};animation-delay:-${l.delay}s">${shape}</g>`;
    }
    if (l.mirror) shape = `<g transform="translate(120 0) scale(-1 1)">${shape}</g>`;
    if (!living) return shape;
    const light = name => `<path d="${l.d}" fill="url(#${cid}${name})"/>`;
    if (l.joint) return `<g class="swim-${l.joint}" style="transform-origin:${l.pivot[0]}px ${l.pivot[1]}px">${shape}${light("depth")}</g>`;
    if (l.silKeep === 0) return light("depth") + light("shine") + shape;
    return shape;
  }).join("");
  if (living) {
    const eye = art.eye || { f: .1, dy: -3, r: 3.2 };
    const x = (art.x0 ?? 16) * (1-eye.f) + (art.x1 ?? 92) * eye.f;
    out += `<g stroke-linejoin="round">${g}<circle cx="${x}" cy="${40+eye.dy-eye.r*.19}" r="${eye.r*.21}" fill="white"/></g>`;
  } else out += silhouette ? `<g opacity="${opacity}" stroke-linejoin="round">${g}</g>` : `<g stroke-linejoin="round" stroke-linecap="round">${g}</g>`;
  const label = title ? ` role="img" aria-label="${title.replace(/"/g, "&quot;")}"` : ` aria-hidden="true"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" width="${size}" height="${f1(size * 2 / 3)}"${label} focusable="false">${title ? `<title>${title}</title>` : ""}${out}</svg>`;
}
