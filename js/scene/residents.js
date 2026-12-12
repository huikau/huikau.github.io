// Resident shoals travel on elliptical orbits. Project the tangent onto
// the screen so the body foreshortens as it banks around each end.
export function residents(zone, layer) {
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d");
  if (!c) return () => {};
  canvas.className = "reef-residents";
  canvas.setAttribute("aria-hidden", "true");
  zone.insertBefore(canvas, layer);
  const palettes = [
    ["#fffed0","#ffdb24","#ec8108","#893924"],
    ["#fffede","#e4fcff","#8bbfc7","#385777"],
    ["#b4ffff","#21e9ff","#1470e7","#122857"]
  ];
  const path = d => new Path2D(d);
  const body = path("M-49 6Q-43 3 -36 -9C-17 -37 13 -32 30 -7L40 -4V4L30 6Q1 37 -29 16Q-35 11 -49 9Z");
  const tail = path("M33 0Q41 -6 58 -18Q49 0 58 18Q42 7 33 0");
  const fins = path("M-29 -13Q-5 -44 25 -29L30 -6ZM-11 16Q4 31 28 26L30 4Z");
  const stripes = path("M-35 -18Q-38 2 -22 23L-14 24Q-27 4 -24 -23ZM-12 -30Q-12 5 9 26L20 18Q5 0 5 -29Z");
  const paddle = path("M-13 3Q0 1 13 14Q-9 17 -13 3");
  const streamer = path("M-14 -20Q-6 -47 55 -48Q13 -44 4 -21Z");
  function dot(x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function paint(shape,color) { c.fillStyle=color; c.fill(shape); }
  function fish(kind,phase) {
    const colors=palettes[kind], beat=Math.sin(phase);
    const shade=c.createLinearGradient(0,-28,0,26);
    colors.forEach((color,i)=>shade.addColorStop([0,.28,.72,1][i],color));
    c.save();
    c.translate(35,0); c.scale(.82+.27*beat,1); c.rotate(.17*beat); c.translate(-35,0);
    paint(tail,kind===1?"#ffc728":shade);
    c.restore();
    paint(fins,kind===1?"#ffbd12":shade);
    if (kind===1) paint(streamer,"#fffbd4");
    paint(body,shade);
    c.save(); c.clip(body);
    if (kind===1) {
      paint(stripes,"#101b37");
      dot(28,-3,13,"#ffbf00");
    }
    const gleam=c.createRadialGradient(-12,-11,0,-10,-8,38);
    gleam.addColorStop(0,"#ffffff70"); gleam.addColorStop(.68,"#eefaff00"); gleam.addColorStop(1,"#02295055");
    paint(body,gleam);
    c.strokeStyle="#09284366"; c.lineWidth=1.4;
    c.stroke(path("M-23 -7Q-14 6 -23 12M-49 7L-41 7"));
    c.restore();
    c.save(); c.translate(-13,3); c.scale(1,.65+.42*beat); c.translate(13,-3);
    paint(paddle,kind===1?"#ffc62ccc":"#ffffff70"); c.stroke(paddle); c.restore();
    dot(-31,-2,4.9,"#ffde75"); dot(-31,-2,4,"#051528"); dot(-32,-3,1.4,"white");
  }
  let time=0, elapsed=0;
  function draw(dt) {
    elapsed+=dt;
    if (dt && elapsed<.032) return;
    time+=elapsed; elapsed=0;
    const w=zone.clientWidth,h=zone.clientHeight;
    if (!w || !h) return;
    const d=Math.min(devicePixelRatio,2,2400/w);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
    }
    c.setTransform(d,0,0,d,0,0); c.clearRect(0,0,w,h);
    const school=[];
    // Give collected species the foreground as the guide fills up.
    const catches=Number(zone.dataset.catches) || 0;
    const density=(w<600?.65:1) / (1 + catches * .22);
    for (const [kind,count,start,speed,lane,size] of [
      [2,8,-.75,.18,.47,.45],[0,4,-.28,.15,.67,.86],[1,3,.71,.135,.54,1.05],[2,4,3.25,.2,.78,.55]
    ]) {
      for(let i=0;i<Math.ceil(count*density);i++){
        const a=start+time*speed-i*(w<600?.37:.19)+.035*Math.sin(time+i);
        const depth=Math.cos(a), phase=time*7+i*11+kind;
        const x=w*(.5+.43*Math.sin(a));
        const y=h*(lane+.052*Math.sin(a*3+i*4)+.022*Math.cos(time*1.3+i));
        school.push({kind,depth,x,y,phase,size});
      }
    }
    for(const {kind,depth,x,y,phase,size} of school.sort((a,b)=>a.depth-b.depth)){
      c.save(); c.translate(x,y);
      const scale=size*Math.min(1.13,.49+w/2050)*(.87+.24*depth);
      c.globalAlpha=(.8+.19*depth) * Math.max(.48,1-catches*.055);
      c.rotate(.085*Math.sin(phase/5)+.035*Math.cos(phase));
      c.scale(-Math.sign(depth)*Math.hypot(depth,.17)*scale,scale*(kind===2?.63:1));
      fish(kind,phase); c.restore();
    }
  }
  draw(0);
  return draw;
}
