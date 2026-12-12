import { motion } from "../core/motion.js";

// Time of bloom, position, radius, outer and inner star colours, falling willow.
const gold = "#ffb33c", rose = "#ff407d", ice = "#50edff", violet = "#b885ff";
const period = 16, ascent = .95;
const score = [
  [0, .49, .265, 1, gold, rose, true],
  [.34, .855, .245, .81, rose, ice],
  [1.04, .64, .21, .52, ice, gold],
  [3.55, .43, .32, .67, violet, rose],
  [3.91, .56, .24, .72, ice, gold],
  [4.27, .72, .225, .83, violet, ice],
  [6.98, .84, .27, 1.03, gold, ice, true],
  [8.12, .48, .26, .87, rose, gold],
  [10.9, .425, .33, .57, ice, violet],
  [11.05, .89, .29, .57, ice, violet],
  [11.61, .54, .245, .91, rose, gold],
  [11.77, .79, .21, .74, rose, gold],
  [12.23, .65, .235, 1.1, gold, ice, true]
];
const { sin, cos, exp, min, max, PI } = Math;
const clamp = v => min(1,max(0,v));

// Reuse small, soft point sprites instead of applying a blur per particle.
function spark(color) {
  const image = document.createElement("canvas");
  image.width = image.height = 48;
  const ctx = image.getContext("2d");
  const g = ctx.createRadialGradient(24,24,0,24,24,24);
  g.addColorStop(0,"#fffcea");
  g.addColorStop(.11,"#fffbe5");
  g.addColorStop(.22,color);
  g.addColorStop(.45,color+"5a");
  g.addColorStop(1,color+"00");
  ctx.fillStyle = g;
  ctx.fillRect(0,0,48,48);
  return image;
}

export function initFireworks(fw, season) {
  const colors = ["#ff253e", "#fffafa", "#367aff"];
  const show = season === "fourth" ? score.map((shell, i) =>
    [...shell.slice(0,4), colors[i%3], colors[(i+1)%3], false]) : score;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  fw.replaceChildren(canvas);
  const sprites = new Map([gold, rose, ice, violet, ...colors].map(c => [c,spark(c)]));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const landing = !!fw.closest(".landing");
  let width, height, horizon, radius, visible, frame, last, elapsed = .69;
  let seed = 1138;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = Array.from({length:132}, (_,i) => {
    const angle = i * 2.4 + .055*rand();
    const speed = (i%4 ? .73 : .28) + rand()*.35;
    return {
      vx: cos(angle)*speed, vy: sin(angle)*speed,
      life: 1.22 + rand()*1.06, phase: rand()*PI*2, size: .55+rand()*.85
    };
  });
  function glow(color, x, y, d, opacity) {
    ctx.globalAlpha = clamp(opacity);
    ctx.drawImage(sprites.get(color), x-d/2,y-d/2,d,d);
  }

  function reflect(x, r, color, t, strength) {
    const depth = (height-horizon)*.66;
    ctx.save();
    ctx.translate(x,horizon);
    ctx.scale(.66,depth / r);
    glow(color,0,r*.39,r*1.8,.22*strength);
    ctx.restore();
    ctx.fillStyle = color;
    for (let i=0; i<82; i++) {
      const v = i/82;
      const drift = sin(i*9.32+t*3.2)*.24 + sin(i*1.8)*.25;
      const w = (1+cos(i*4.9+t*5)) * (.023+v*.087)*r;
      ctx.globalAlpha = strength * (1-v) * (.57+.26*sin(i*2.8+t*6));
      ctx.fillRect(x+drift*r*(.36+v)-w/2,horizon+v*depth,w,1+v);
    }
  }

  function bloom(t, [at, u, v, size, color, core, willow]) {
    const age = (t-at+period+ascent)%period - ascent;
    if (age > 3.2) return;
    const compact = width < 720;
    const x = width * (compact ? .579 + .66*(u-.425) : u);
    const y = max(compact ? 141 : 118, height*v);
    const r = radius*size;
    if (age < 0) {
      // A shallow arc slows as it reaches the crown.
      for (let i=0; i<32; i++) {
        const a = -age + i*.008;
        if (a > ascent) break;
        const px = x + (u>.65 ? -1 : 1)*r*a*.36 + sin(i*4)*i*.075;
        const py = y + (horizon-y)*(.4*a+.6*a*a);
        glow(gold,px,py,i ? 4 : 12, (1-i/32)*clamp(-age*9));
      }
      reflect(x,r*.43,gold,age,.23*clamp(-age*8));
      return;
    }
    const life = willow ? 1.35 : 1;
    const ageN = age/life;
    const fall = willow ? .34 : .19;
    const intensity = clamp(age*6)*clamp(1.45-ageN*.76);
    glow(color,x,y,r*2.9,.29*intensity);
    glow(gold,x,y,r*.83,.94*exp(-age*6));
    // Dust catches the light after the faster sparks separate.
    const spin = at*3 + Math.floor((t-age)/period)*.88;
    const c = cos(spin), s = sin(spin);
    for (let i=0; i<28; i++) {
      const a = i*2.4 + spin;
      const offset = (1-exp(-age*2))*r*(.14+.52*i/28);
      const px = x + offset*cos(a) + age*age*4;
      const py = y + offset*sin(a) + fall*r*.38*ageN*ageN;
      glow(i%2 ? core : color,px,py,r*(.24+.28*sin(i)**2),.075*intensity);
      glow(gold,px,py,4+2*sin(i),.72*intensity*(.55+.45*sin(a+age*13)));
    }
    reflect(x,r,color,age,intensity);
    const travel = 1-exp(-2.65*age);
    const point = min(1.25,max(.72,r/117));
    ctx.lineCap = "round";
    for (let i=0; i<(compact ? 78 : stars.length); i++) {
      const star = stars[i];
      const fade = clamp((star.life-ageN)*1.6);
      if (!fade) continue;
      const hue = i%4 ? color : core;
      const dx = r*(c*star.vx-s*star.vy), dy = r*(s*star.vx+c*star.vy);
      const px = x + dx*travel + age*age*3;
      const py = y + dy*travel + r*fall*ageN*ageN;
      const light = fade*(.76+.24*sin(16*age+star.phase));
      const trail = max(0,age - (willow ? .38 : .19)*star.size);
      ctx.strokeStyle = hue;
      ctx.lineWidth = point*star.size;
      ctx.beginPath();
      for (let k=0; k<5; k++) {
        const a = trail+(age-trail)*k*.25;
        const f = 1-exp(-2.65*a);
        const tx = x + dx*f + a*a*3;
        const ty = y + dy*f + r*fall*(a/life)**2;
        ctx.lineTo(tx,ty);
        if (k<4 && i%3 === 0) glow(gold,tx,ty,point*4,light*(k+1)*.18);
      }
      ctx.globalAlpha = light*(i%3 ? .68 : .34);
      ctx.stroke();
      glow(hue,px,py,point*star.size*10,light);
    }
  }

  function paint() {
    ctx.clearRect(0,0,width,height);
    for (const shell of show) bloom(reduced.matches ? .87 : elapsed,shell);
  }
  function resize() {
    width = fw.clientWidth;
    height = fw.clientHeight;
    if (!width || !height) return;
    horizon = height*(landing ? .62 : .72);
    radius = min(width*.134,height*.176);
    const dpr = min(1.6, devicePixelRatio, 2048/width);
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalCompositeOperation = "lighter";
    paint();
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now-last < 33) return;
    elapsed += min(.1,(now-last)/1000);
    last = now;
    paint();
  }
  function run() {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
    else if (visible) paint();
  }
  resize();
  new ResizeObserver(resize).observe(fw);
  reduced.addEventListener("change", run);
  motion.onVisible(fw, () => { visible=true; run(); }, () => { visible=false; run(); });
}
