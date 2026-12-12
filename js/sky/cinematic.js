import { bus } from "../core/bus.js";
import { weather } from "../data/weather.js";
import { mixSrgb } from "./palette.js";

// Zenith, middle, horizon, cloud rim, two half-tones and shadow. Blend by
// solar elevation so even the short interval of violet light is scrubbable.
const washes = [
  [-16, "#040821","#172453","#38608b","#7a98ca","#3e5389","#202e5c","#0e193d"],
  [-6, "#10163e","#604881","#ff896f","#ffa584","#ae607d","#674372","#383466"],
  [0, "#26326a","#ce6684","#ffb548","#fff39a","#ffb057","#ec6455","#81416c"],
  [7, "#19568c","#f99373","#ffdf88","#fffacc","#ffda7d","#ff9062","#ba5c68"],
  [15, "#00568c","#41adcc","#fff0bf","#fffde6","#ffefc2","#f5c999","#a88a9c"],
  [30, "#054d8a","#28b5df","#bfefe8","#fffef1","#fff6d9","#bde6f5","#80bddb"]
];
function palette(alt) {
  const i = washes.findIndex(row => row[0] > alt);
  if (i <= 0) return washes[i === 0 ? 0 : washes.length - 1].slice(1);
  const [low, high] = [washes[i-1], washes[i]];
  const k = (alt - low[0]) / (high[0] - low[0]);
  return low.slice(1).map((c,j) => mixSrgb(c, high[j+1], k));
}

function paint(ctx, width, height, colors, cover) {
  const [rim, sun, body, shade] = colors;
  // Fixed brush placement prevents flashing when the time slider moves.
  let seed = 87123;
  const rand = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  ctx.clearRect(0,0,width,height);
  const scale = Math.min(width / 1300, height / 500);

  // Thin vanishing ribbons of cirrus.
  function wisp(x, y, w, h, dy) {
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(x+w*.3,y-h,x+w*.55,y+dy-h,x+w,y+dy);
    ctx.quadraticCurveTo(x+w*.54,y+dy+h*.3,x,y);
    ctx.fill();
  }
  ctx.fillStyle = rim;
  for (let i = 0; i < 36; i++) {
    const x = rand()*width, y = rand()*height*.79;
    const d = (x < width*.55 ? 1 : -1) * scale;
    const w = (55 + rand()*435)*d;
    for (let j = 0; j < 6; j++) {
      ctx.globalAlpha = rand()*.17;
      wisp(x+rand()*w*.22,y+rand()*10*scale,w*rand(),(1+rand()*5)*scale, -w*d*.1*(1-y/height));
    }
  }

  // Each rising tower is built from small, overlapping lobes. Cut into
  // the lit contour with a displaced cool shadow and a few strokes of mist.
  function bank(x, y, size, dir, alpha) {
    ctx.save();
    ctx.translate(x*width,y*height);
    ctx.scale(scale*size*dir,scale*size);
    ctx.globalAlpha = alpha;
    for (let row = 0; row < 3; row++) {
      const base = row*13;
      const fill = ctx.createLinearGradient(0,base-110,0,base+12);
      fill.addColorStop(0, sun);
      fill.addColorStop(.57, body);
      fill.addColorStop(1, shade);
      const lobes = [];
      for (let i = 1; i < 15; i++) {
        const u = i/15;
        const r = (10 + rand()*30) * Math.sin(Math.PI*u) + 3;
        const h = Math.exp(-Math.pow((u-.37-row*.13-Math.sin(x*38)*.1)*4,2)) * ((127-row*49)*(.92+Math.sin(y*42)*.25));
        const px = (u-.5)*430;
        for (let j = 0; j < 5; j++) {
          const rad = r*(.28+rand()*.82);
          lobes.push([px+(rand()-.5)*r*2, base-h*.76-rand()*r*.6, rad]);
        }
      }
      for (let pass = 0; pass < 3; pass++) {
        ctx.fillStyle = [rim,sun,fill][pass];
        ctx.beginPath();
        // Distant banks need fewer curves at screen resolution.
        for (let i = 0; i < lobes.length; i += size < .45 ? 3 : 1) {
          const [px,py,r] = lobes[i];
          const x = px-pass*r*.19, y = Math.min(base-1,py+pass*r*.23);
          ctx.moveTo(x+r,y);
          ctx.lineTo(Math.min(196,x+r+15),base);
          ctx.lineTo(Math.max(-196,x-r-15),base);
          ctx.lineTo(x-r,y);
          ctx.arc(x,y,r,Math.PI,Math.PI*2);
        }
        ctx.moveTo(203,base);
        ctx.ellipse(0,base,203,8,0,0,Math.PI*2);
        ctx.fill();
      }
      for (let i = 0; i < 24; i++) {
        const py = base - rand()*16;
        ctx.fillStyle = i%4 ? shade : body;
        ctx.globalAlpha = (.1 + rand()*.55)*alpha;
        wisp(-285+rand()*385,py,70+rand()*167,rand()*9,rand()*3);
      }
      ctx.globalAlpha = alpha;
    }
    ctx.restore();
  }
  for (let i = 0; i < 12; i++)
    bank(rand(),.86+rand()*.1,.12+rand()*.28,i%2 ? -1 : 1,.49);
  bank(.38,.78,.53,1,.82);
  bank(.97,.52,1.63,-1,.96);
  bank(.79,.59,.68,-1,.93);
  bank(.13,.71,1.04,1,.85);
  bank(.02,.49,1.43,1,.98);
  if (cover > 1) bank(.69,.29,.45,-1,.76);
  if (cover > 2) bank(.27,.30,.67,1,.68);
  if (cover > 3) bank(.53,.59,.95,-1,.87);
}

export function initCinematic() {
  const scene = document.querySelector(".landing .scene");
  if (!scene) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.className = "trade-winds";
  canvas.setAttribute("aria-hidden","true");
  scene.querySelector(".clouds").before(canvas);
  let key;
  function render({ altitude } = {}) {
    // Invert bodyPlace's solar projection for the initial frame.
    const y = parseFloat(document.documentElement.style.getPropertyValue("--sun-y"));
    const alt = altitude ?? (y > 72 ? (72-y)*28/62 : -28*Math.log(Math.max(.01,(y-10)/62)));
    const [top,mid,horizon,...cloud] = palette(alt);
    scene.style.setProperty("--zenith",top);
    scene.style.setProperty("--azure",mid);
    scene.style.setProperty("--mist",horizon);
    const dpr = Math.min(devicePixelRatio || 1, 2, 2200/canvas.clientWidth);
    const w = Math.round(canvas.clientWidth*dpr), h = Math.round(canvas.clientHeight*dpr);
    const next = [w,h,...cloud,weather.clouds,weather.rain].join();
    if (!w || !h || next === key) return;
    key = next;
    canvas.width = w;
    canvas.height = h;
    paint(ctx,w,h,weather.rain ? cloud.map(c => mixSrgb(c,"#49687e",.38)) : cloud, weather.clouds);
  }
  render();
  bus.on("sky",render);
  new ResizeObserver(render).observe(canvas);
}
