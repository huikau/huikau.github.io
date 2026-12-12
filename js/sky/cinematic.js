import { bus } from "../core/bus.js";
import { weather } from "../data/weather.js";
import { hexToRgb, mixSrgb } from "./palette.js";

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

// Cache the relief, not the colour. A time change only remaps the light
// levels, so individual curls keep their shape through sunset.
function cumulus(seed, peak) {
  const rand = () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296);
  const w=512, h=224, field=new Float32Array(w*h);
  const grain=Float32Array.from({length:65536},()=>rand()-.5);
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y);
    let u=x-i, v=y-j;
    u*=u*(3-2*u); v*=v*(3-2*v);
    const k=i+256*j;
    return (1-v)*((1-u)*grain[k&65535]+u*grain[(k+1)&65535])
      + v*((1-u)*grain[(k+256)&65535]+u*grain[(k+257)&65535]);
  }
  // Project overlapping domes onto a depth buffer. Smaller lobes form
  // where the sun catches the windward edges of the rising columns.
  function dome(cx,cy,r,aspect,z) {
    for(let y=Math.max(0,Math.floor(cy-r*aspect));y<Math.min(h,cy+r*aspect);y++){
      const dy=(y-cy)/aspect;
      for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(w,cx+r);x++){
        const d=r*r-dy*dy-(x-cx)**2;
        if(d>0) field[y*w+x]=Math.max(field[y*w+x],Math.sqrt(d)+z);
      }
    }
  }
  dome(251,183,206,.055,0);
  for(let i=0;i<24;i++){
    const x=62+16*i, weight=Math.sin(Math.PI*i/24);
    const lift=peak*Math.exp(-(((x-296)/81)**2)) + 34*weight*rand();
    const r=12+weight*(20+rand()*27);
    const y=181-lift-r*.32;
    dome(x,177,r*1.24,.36,0);
    dome(x,(y+183)/2,r,(183-y)/r*.55,0);
    dome(x,y,r,.89,0);
    for(let j=0;j<15;j++){
      const a=rand()*Math.PI*2, size=r*(.12+.31*rand());
      dome(x+Math.cos(a)*r*.87,y+Math.sin(a)*r*.72,size,.92,0);
    }
  }
  const map=new Uint8Array(w*h), alpha=new Uint8Array(w*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    let dx=0,dy=0;
    for(let s=32;s>=2;s/=2){
      dx+=noise(x/s,y/s)*s*.62;
      dy+=noise(y/s+17,x/s)*s*.64;
    }
    const u=Math.round(x+dx), v=Math.round(y+dy*(y<170?1:.38));
    if(u<5 || u>=w-5 || v<3 || v>202) continue;
    const k=v*w+u, z=field[k];
    if(!z) continue;
    const slope=(field[k+3]-field[k-3] + field[k+3*w]-field[k-3*w])/12;
    const edge=Math.max(0,1-z/24);
    const light=.24+(175-v)/248+.31*Math.tanh(slope)+.42*edge+dy*.012;
    const i=y*w+x;
    alpha[i]=255*Math.min(1,z/7,(203-v)/14);
    map[i]=Math.min(255,Math.max(0,light*255));
  }
  const sheet=document.createElement("canvas");
  sheet.width=w; sheet.height=h;
  const brush=sheet.getContext("2d"), pixels=brush.createImageData(w,h);
  return ramp=>{
    for(let i=0;i<map.length;i++){
      if(!alpha[i]) continue;
      const c=ramp[map[i]], j=i*4;
      pixels.data[j]=c[0]; pixels.data[j+1]=c[1]; pixels.data[j+2]=c[2]; pixels.data[j+3]=alpha[i];
    }
    brush.putImageData(pixels,0,0);
    return sheet;
  };
}

function paint(ctx, width, height, colors, cover, relief) {
  const [rim] = colors;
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
      ctx.globalAlpha = rand()*.10;
      wisp(x+rand()*w*.22,y+rand()*10*scale,w*rand(),(1+rand()*5)*scale, -w*d*.1*(1-y/height));
    }
  }

  const ramp=Array.from({length:256},(_,i)=>{
    const t=i*3/256, k=Math.floor(t);
    return hexToRgb(mixSrgb(colors[3-k],colors[2-k],t-k)).map(c=>c*255);
  });
  const clouds=relief.map(draw=>draw(ramp));
  function bank(index,x,y,size,dir,alpha) {
    ctx.save();
    ctx.translate(x*width,y*height);
    ctx.scale(size*scale*dir,size*scale*(.81+.23*Math.sin(x*54)));
    ctx.globalAlpha=alpha;
    ctx.drawImage(clouds[index],-256,-189);
    for(let j=0;j<22;j++){
      ctx.fillStyle=j%3 ? colors[2] : colors[1];
      ctx.globalAlpha=alpha*(.08+rand()*.28);
      wisp(rand()*360-258,-13+rand()*25,60+rand()*190,rand()*6,rand()*4-2);
    }
    ctx.restore();
  }
  for(let i=0;i<15;i++) bank(i%3,rand(),.89+rand()*.12,.13+rand()*.23,i%2?1:-1,.44);
  bank(1,.33,.82,.58,1,.74);
  bank(2,1.01,.53,1.61,-1,.98);
  bank(0,.79,.58,.78,-1,.95);
  bank(0,.1,.71,1.08,1,.81);
  bank(1,.01,.43,1.64,1,.94);
  bank(0,.69,.24,.53,-1,.64);
  if(cover>1) bank(0,.24,.24,.77,1,.75);
  if(cover>2) bank(0,.57,.77,.94,-1,.65);
  if(cover>3) bank(2,.52,.34,1.12,-1,.86);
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
  const relief=[cumulus(45,30),cumulus(837,72),cumulus(375,91)];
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
    paint(ctx,w,h,weather.rain ? cloud.map(c => mixSrgb(c,"#49687e",.38)) : cloud, weather.clouds, relief);
  }
  render();
  bus.on("sky",render);
  new ResizeObserver(render).observe(canvas);
}
