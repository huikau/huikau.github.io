// An illustrated sea. Rows compress toward the horizon and each crest has
// a lit face and a sloping shadow. Only the sky and resize events read layout.
import { bus } from "../core/bus.js";
import { motion } from "../core/motion.js";
import { weather } from "../data/weather.js";
import { mixSrgb } from "../sky/palette.js";
import { glintSource } from "./surface.js";
import { currentMoonPhase } from "../sky/bodies.js";
import { moonIllumination } from "../core/astro.js";
import { clock } from "../core/clock.js";

const clamp = n => Math.max(0, Math.min(1, n));
const { sin, cos, PI } = Math;

export function initLagoon() {
  const sea = document.querySelector(".landing .scene .sea");
  const canvas = sea?.querySelector("#glints");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return null;
  sea.classList.add("lagoon");
  const scene = sea.closest(".scene");
  const boat = scene.querySelector("#ula");
  let width, height, hull, wash, light, day, speed, source, sky;
  let time = 0, last = 0, frame;
  let seed = 7292;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const flecks = Array.from({length: 470}, () => ({
    x: rand(), y: rand(), spread: rand() + rand() - 1, phase: rand() * 2 * PI, rate: .6 + rand() * 1.5
  }));
  const rings = [];
  const glow = document.createElement("canvas");
  glow.width = glow.height = 32;
  const brush = glow.getContext("2d");
  const bloom = brush.createRadialGradient(16,16,0,16,16,16);
  bloom.addColorStop(0, "#d6ffff");
  bloom.addColorStop(.14, "#61ffff");
  bloom.addColorStop(.3, "#20ffe685");
  bloom.addColorStop(1, "#00d8ff00");
  brush.fillStyle = bloom;
  brush.fillRect(0,0,32,32);

  function update(detail = sky) {
    sky = detail;
    if (!sky || !width || !height) return;
    const { altitude, colors } = sky;
    day = clamp((altitude + 10) / 24);
    speed = 1 / Math.max(.3, weather.calm || 1);
    const rect = canvas.getBoundingClientRect();
    const sun = scene.querySelector("#sun").getBoundingClientRect();
    const moon = scene.querySelector("#moon").getBoundingClientRect();
    const position = r => (r.left + r.width / 2 - rect.left) / rect.width * 100;
    source = glintSource({
      sunAlt: altitude, sunX: position(sun), moonX: position(moon),
      moonAlt: (rect.top - moon.top - moon.height / 2) / rect.height * 40,
      moonIllum: moonIllumination(currentMoonPhase(clock.now()))
    });
    const box = scene.querySelector("#rig").getBoundingClientRect();
    const scale = box.width/320;
    const b = {left:box.left-14*scale,top:box.top-28*scale,width:270*scale,height:180*scale};
    hull = { x: b.left - rect.left, y: b.top + b.height * .95 - rect.top, w: b.width };
    wash = ctx.createLinearGradient(0,0,0,height);
    wash.addColorStop(0, mixSrgb(colors.horizon, "#02547a", .43));
    wash.addColorStop(.14, mixSrgb("#162d58", "#007fa4", day));
    wash.addColorStop(.46, mixSrgb("#063454", "#14bebd", day));
    wash.addColorStop(.73, mixSrgb("#032745", "#099d9c", day));
    wash.addColorStop(1, mixSrgb("#031832", "#006a79", day));
    light = ctx.createRadialGradient(0,0,0,0,0,1);
    const warm = source.body === "sun";
    light.addColorStop(0, warm ? "#fff6a7" : "#c7eaff");
    light.addColorStop(.38, warm ? "#ffb04ba6" : "#88effe96");
    light.addColorStop(1, warm ? "#ffc68400" : "#a6c7ff00");
    draw();
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.5, 2400 / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    update();
  }

  function waves(t) {
    for (let i = 0; i < 30; i++) {
      const u = i / 29, depth = u * u;
      const y = height * depth, a = .7 + depth * height * .033;
      const step = 22 + u * 112;
      let x = -step * (1 + sin(76 * i) * .7 + .24 * sin(i + t * .42));
      for (let column = 0; x < width; column++) {
        const p = i * 13 + column * 2.4;
        const w = step * (1 + sin(p * 1.8) * .38);
        const h = a * (1.25 + .7 * sin(t + p * 3));
        const top = y + a * (sin(t + p) + sin(1.6 * p - t * .6));
        ctx.fillStyle = "#001e4c";
        ctx.globalAlpha = .08 + .08 * (.5 + .5 * cos(2 * p + t));
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.bezierCurveTo(x+w*.4,top+h*.7,x+w*.58,top-h*1.6,x+w,top);
        ctx.quadraticCurveTo(x+w*.65,top+h*1.7,x,top);
        ctx.fill();
        ctx.fillStyle = "#8affee";
        ctx.globalAlpha = (.09 + .18 * day) * (.6 + .4 * sin(t * 1.7 + p));
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.bezierCurveTo(x+w*.4,top+h*.7,x+w*.58,top-h*1.6,x+w,top);
        ctx.bezierCurveTo(x+w*.56,top-h*2.4,x+w*.42,top+h*.3,x,top);
        ctx.fill();
        x += w;
      }
    }
  }

  let swell = {lift:0,tilt:0};
  bus.on("swell", pose => { swell = pose; });
  function reflection(t) {
    if (!boat.naturalWidth) return;
    const {x,y,w} = hull;
    const k = w/270;
    ctx.save();
    ctx.translate(x+w/2,y+(swell.lift+3)*k);
    ctx.rotate(swell.tilt);
    ctx.scale(k,k);
    ctx.translate(-135,0);
    // Soft contact shadow. The slope of the bow leaves more open water
    // beneath its tip than the flat stern.
    ctx.save();
    ctx.translate(115,0);
    ctx.scale(119,12);
    const shadow = ctx.createRadialGradient(0,0,0,0,0,1);
    shadow.addColorStop(0,"#001831ed");
    shadow.addColorStop(.78,"#002337a8");
    shadow.addColorStop(1,"#00233700");
    ctx.globalAlpha=.91;
    ctx.fillStyle=shadow;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();

    // Reflect narrow fragments rather than a second complete silhouette.
    // Breaks shrink in the distance and slide across the same moving swell.
    for (let i=0; i<39; i++) {
      const u=i/39, a=t*2.4+i*.82, b=t*1.3-i*1.75;
      const f=(sin(a)+cos(b))*(1.4+u*13);
      const depth=1.08*i+.012*i*i;
      const row=467-387*u+sin(b)*7;
      const left=17+u*24, right=204+24*sin(u*4.2);
      const gap=left+(right-left)*(.50+.38*sin(i*3.8+t*.82));
      const height=(.93+.54*sin(b+a))*(1+.32*u);
      ctx.globalAlpha=(.23+.26*day)*(1-u)**1.7*(.67+.32*cos(a));
      for(const [start,end] of [[left,gap-4-u*10],[gap+5+u*10,right]]) {
        if(end-start<1) continue;
        ctx.drawImage(boat,start*740/270,row,(end-start)*740/270,6,
          start+f,depth,end-start,height);
      }
    }
    // Light pools under the outboard and courtesy lamp at blue hour.
    if(day<1) {
      ctx.globalCompositeOperation="lighter";
      for (const [cx,tint] of [[37,"#12bbec"],[227,"#ffb75c"]]) {
        const blue=cx<100;
        ctx.save();
        ctx.translate(cx,blue?0:-7);
        ctx.scale(blue?49:23,blue?22:14);
        const pool=ctx.createRadialGradient(0,0,0,0,0,1);
        pool.addColorStop(0,tint);
        pool.addColorStop(1,tint+"00");
        ctx.globalAlpha=(1-day)*(blue ? .48 : .26);
        ctx.fillStyle=pool;
        ctx.fillRect(-1,-1,2,2);
        ctx.restore();
        ctx.fillStyle=tint;
        for(let i=0;i<22;i++) {
          const u=i/22, a=i*17+t*2.3;
          ctx.globalAlpha=(1-day)*(.4+.36*sin(a))*(1-u)**1.6;
          const len=(blue?18:9)*(.7+.48*cos(i*2-t));
          ctx.fillRect(cx-len/2+sin(i*3+t)*(.8+u)*12, (blue?1:-5)+i*1.65+sin(a)*.7,len,.84);
        }
      }
    }
    ctx.restore();
  }

  function draw() {
    if (!sky || !width || !height) return;
    const t = time * speed;
    ctx.globalAlpha = 1;
    ctx.fillStyle = wash;
    ctx.fillRect(0,0,width,height);
    const cx = source.x * width / 100;
    if (source.strength) {
      ctx.save();
      ctx.translate(cx,0);
      ctx.scale(Math.max(130, width * .25),height * 1.32);
      ctx.globalAlpha = source.strength * .86;
      ctx.fillStyle = light;
      ctx.fillRect(-1,0,2,1);
      ctx.restore();
    }
    waves(t);
    reflection(t);
    ctx.fillStyle = source.body === "sun" ? "#fff5c2" : "#dcf8ff";
    for (const f of flecks) {
      const v = f.y * f.y;
      const pulse = .5 + .5 * sin(f.rate * t + f.phase);
      const y = height * v + (1 + 3 * v) * sin(t + f.phase);
      if (f.x < .5) {
        if (source.strength < .01) continue;
        const w = (6 + f.rate * 18) * (.45 + v) * pulse;
        const x = cx + (36 + width * (.026 + v * .16)) * f.spread + w * .26 * sin(f.phase + t);
        ctx.globalAlpha = source.strength * (1 - Math.abs(f.spread)) * pulse;
        ctx.beginPath();
        ctx.ellipse(x,y,w,.6 + 2 * v,0,0,2*PI);
        ctx.fill();
      } else {
        const x = (f.x - .5) * width * 2 + sin(f.phase + t * .5) * 8;
        const size = 4 + v * 15;
        ctx.globalAlpha = pulse ** 3 * (.3 + v * .7);
        if (day < .45) ctx.drawImage(glow,x-size/2,y-size/2,size,size);
        else ctx.fillRect(x,y,size * .68, .8 + v);
      }
    }
    ctx.strokeStyle = day > .4 ? "#fffbe4" : "#67ffef";
    for (const ring of rings) {
      const age = Math.min(1, (time - ring.start) * .72);
      if (age >= 1) continue;
      const radius = 2 + 98 * age;
      ctx.globalAlpha = .82 * (1-age) ** 2;
      ctx.beginPath();
      ctx.ellipse(ring.x,ring.y,radius,radius*.24,0,0,PI*2);
      ctx.stroke();
    }
  }

  function ripple(event) {
    if (motion.reduced || (event.type === "pointermove" && time - (rings.at(-1)?.start ?? -1) < .18)) return;
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    if (y < 0 || y > height) return;
    rings.push({ x, y, start: time });
    if (rings.length > 10) rings.shift();
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 39) return;
    time += Math.min(.1,(now - last) / 1000);
    last = now;
    draw();
  }
  if (!boat.complete) boat.addEventListener("load", draw, { once: true });
  resize();
  new ResizeObserver(resize).observe(canvas);
  bus.on("sky", update);
  if (!motion.reduced) {
    scene.addEventListener("pointermove", ripple, {passive:true});
    scene.addEventListener("pointerdown", ripple, {passive:true});
    motion.onVisible(canvas, () => { last = performance.now(); frame = requestAnimationFrame(animate); },
      () => cancelAnimationFrame(frame));
  }
  return { update, get source() { return source; } };
}
