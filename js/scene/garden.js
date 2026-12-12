// A still illustration drawn at the actual viewport aspect ratio. The existing
// swimmers, treasure, light shafts and plankton remain independent layers.
import { mulberry32 } from "./reef.js";

export function initGarden() {
  const zone = document.querySelector(".shore .reef-zone");
  if (!zone || zone.querySelector(".reef-garden")) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.className = "reef-garden";
  canvas.setAttribute("aria-hidden", "true");
  let frame;
  function draw() {
    const w = zone.clientWidth, h = zone.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 2, 2600 / w);
    if (canvas.isConnected && canvas.width === Math.round(w * scale) && canvas.height === Math.round(h * scale)) return;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.scale(scale, scale);
    paint(ctx, w, h);
    if (!canvas.isConnected) zone.prepend(canvas);
  }
  const resize = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  });
  const approach = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) resize.observe(zone);
    else resize.disconnect();
  }, { rootMargin: "600px" });
  approach.observe(zone);
}

function paint(c, w, h) {
  const random = mulberry32(64836);
  const between = (a,b) => a + (b-a) * random();
  const tau = Math.PI * 2;
  const unit = Math.min(h / 650, Math.max(.52, w / 1160));
  const stops = (g, colors) => {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length-1), color));
    return g;
  };
  const wash = (a,b,...colors) => stops(c.createLinearGradient(0,a,0,b),colors);
  function oval(x,y,rx,ry,fill,tilt=0) {
    c.fillStyle = fill;
    c.beginPath(); c.ellipse(x,y,rx,ry,tilt,0,tau); c.fill();
  }

  // Sunlit canyon with successively darker outcrops framing the sand channel.
  c.fillStyle = stops(c.createRadialGradient(w*.52,h*.63,1,w*.52,h*.63,h*.62),
    ["#39d9d6","#0c869cbb","#0a647800"]);
  c.fillRect(0,0,w,h);
  for (let i=0;i<28;i++) {
    const x=between(-w*.2,w*1.2), width=between(4,100);
    c.fillStyle=wash(0,h*.77,"#d7ffff00","#d7ffff0a","#d7ffff00");
    c.beginPath(); c.moveTo(x,0); c.lineTo(x+width*.25,0);
    c.lineTo(x*1.4-w*.2+width,h*.8); c.lineTo(x*1.4-w*.2,h*.8); c.fill();
  }
  for (const [layer, shade] of ["#147587","#0e5367","#073749"].entries()) {
    for (let x=-15; x<w+50; x+=between(6,19)) {
      const rise = Math.pow(Math.abs(2*x/w-1),1.8);
      const y=h*(.76+.05*layer-rise*between(.25,.38)) + 19*Math.sin(x*.032+layer);
      const r=between(11,39);
      oval(x,y+h*.21,r,h*.21,shade);
      for (let n=0;n<6;n++) oval(x+between(-r,r),y+3,between(3,12),between(3,19),shade);
    }
  }
  const floor = h*.815;
  c.fillStyle=wash(floor,h,"#248997","#83c6b7","#40938e","#124350");
  c.fillRect(0,floor,w,h-floor);
  for (let i=0;i<w*1.7;i++) {
    const x=random()*w, y=between(floor,h), t=(y-floor)/(h-floor);
    oval(x,y,between(1,33)*t+.2,between(.15,1.9),i%3?"#fff1bf32":"#1249543d",Math.sin(x*.036)*.07);
  }

  function boulder(x,y,r) {
    const g=stops(c.createRadialGradient(x-r*.23,y-r*.52,r*.08,x,y,r),
      ["#52b5aa","#176678","#103852","#091e31"]);
    oval(x,y,r,r*.76,g);
    for(let i=0;i<58;i++) {
      const a=random()*tau, d=Math.sqrt(random())*r, s=between(.008,.078)*r;
      oval(x+Math.cos(a)*d,y+Math.sin(a)*d*.73,s,s*.77,i%3?"#011d364a":"#b7ffe437");
    }
  }
  // Each antler forks towards the light. A second, narrower stroke rounds its rim.
  function coral(x,y,size,colors,levels) {
    const ink=wash(y-size,y,...colors);
    c.lineCap="round";
    function fork(x,y,a,length,n) {
      const dx=Math.sin(a)*length, dy=-Math.cos(a)*length;
      const radius=size*.006*Math.pow(1.47,n);
      const bend=between(-.18,.18)*length;
      for(const edge of [false,true]) {
        const offset=edge?radius*.42:0;
        c.strokeStyle=edge?"#ffefb960":ink;
        c.lineWidth=radius * (edge ? .48 : 2);
        c.beginPath(); c.moveTo(x-offset,y);
        c.quadraticCurveTo(x+dx*.5+bend-offset,y+dy*.54,x+dx-offset,y+dy);
        c.stroke();
      }
      if(!n) {
        oval(x+dx,y+dy,radius*1.24,radius*1.54,colors[0]);
        return;
      }
      for (const sign of [-1,1]) {
        fork(x+dx,y+dy,a*.7+sign*between(.18,.98),length*between(.63,.88),n-1);
      }
    }
    for(let i=-1;i<=1;i++) fork(x,y,i*.89, size*between(.23,.32),levels);
  }
  function plates(x,y,r) {
    for(let i=0;i<8;i++) {
      const py=y-i*r*.145, px=x+between(-.3,.3)*r, s=r*between(.64,1)*(1-i*.065);
      oval(px,py,s,s*.28,"#662f53");
      oval(px,py-s*.08,s,s*.24,"#ffcc7f");
      oval(px,py-s*.1,s*.94,s*.2,wash(py-s*.28,py+s*.1,"#91375b","#ec6659","#ffab64"));
      for(let j=0;j<20;j++) oval(px+between(-.8,.8)*s,py-s*between(.05,.18),1.1,.8,"#ffd49993");
    }
  }
  function sponge(x,y,r) {
    for(let i=0;i<8;i++) {
      const a=between(-.46,.46), len=between(.46,1)*r;
      c.save(); c.translate(x+between(-.48,.48)*r,y); c.rotate(a);
      c.fillStyle=stops(c.createLinearGradient(-r*.125,0,r*.125,0),["#512663","#b567ac","#ec98ac","#7b3984"]);
      c.fillRect(-r*.125,-len,r*.25,len);
      oval(0,-len,r*.126,r*.066,"#ffc1ac"); oval(0,-len,r*.094,r*.046,"#561e62");
      c.restore();
    }
  }
  const pink=["#ffd6a1","#f66a67","#ae2653","#472045"];
  const gold=["#fff4b1","#fcb14f","#ce5331","#64233d"];
  const sea=["#83f4e0","#19b5b0","#16546e","#092339"];
  for (let side=0;side<2;side++) {
    c.save();
    if(side) { c.translate(w,0); c.scale(-1,1); }
    c.translate(0,h); c.scale(unit,unit);
    const reach=Math.min(440,w*.43/unit);
    coral(reach*.58,-102,side?145:185,sea,5);
    coral(reach*.17,-154,side?260:230,side?pink:gold,6);
    for(let x=0;x<reach;x+=39) boulder(x,-147*(1-x/reach),between(50,95));
    plates(reach*.34,-106,side?64:78);
    sponge(reach*.65,-52,82);
    coral(reach*.82,-36,side?128:96,side?gold:pink,5);
    coral(reach*.09,-37,165,side?gold:pink,5);
    for(let x=0;x<reach;x+=22) boulder(x,-32*(1-x/reach),between(24,56));
    plates(reach*.54,2,43);
    for(let i=0;i<48;i++) {
      const x=random()*reach, height=between(18,133)*(1-x/reach*.84);
      c.fillStyle=wash(-height,0,"#41b6a4","#125d66","#031d30");
      c.beginPath(); c.moveTo(x,5); c.bezierCurveTo(x-27,-height*.6,x+18,-height*.87,x+5,-height);
      c.bezierCurveTo(x+36,-height*.75,x-8,-height*.67,x+14,5); c.fill();
    }
    c.restore();
  }
}
