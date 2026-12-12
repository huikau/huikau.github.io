// Sculpt the existing illustration as a textured relief, in its original pixel coordinates.
// Each vertex carries depth plus separate weights for the blank, hair and shoulders.
import { sunPosition } from "../core/astro.js";
import { initTackle } from "./tackle.js";
import { motion } from "../core/motion.js";

const { sin, cos, exp, PI } = Math;
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const bell = (x, y) => exp(-x*x - y*y);

function vertex(x, y) {
  const face = bell((x-316)/53, (y-146)/62);
  const body = bell((x-301)/112, (y-243)/117);
  const hair = ease((x-119)/42) * ease((283-x)/92) * ease((y-92)/58) * ease((281-y)/56);
  const rod = clamp((x-431)/201) ** 1.65 * ease((246-y)/70);
  const rail = 398 - .00012*(x-64)**2;
  const hull = ease((y-rail+22)/25);
  const bow = 75 - 53*((x-353)/339)**2 - 44*((y-rail-13)/112)**2;
  const depth = hull*bow + (1-hull)*(48*body + 45*face + 15*hair + 19*bell((x-424)/38,(y-247)/64)
    + 18*bell((x-248)/197,(y-48)/25) - 24*bell((x-84)/67,(y-296)/75));
  return [x,y,depth, rod,hair,body,face,hull];
}

const vertexSource = `#version 300 es
in vec3 point;
in vec4 joints;
in float hull;
uniform vec3 pose;
uniform vec2 bend;
out vec2 uv;
out vec3 surface;
out float gelcoat;
void main(){
  uv = point.xy / vec2(740.,493.);
  vec3 p = point;
  float wave = sin(p.y*.081 + p.x*.035 + pose.x*3.8);
  p.xy += joints.y * vec2(-6.+5.*wave, 5.*sin(p.x*.061 + pose.x*4.)+wave*2.);
  p.y -= joints.z*pose.z;
  p.xy += joints.w*vec2(1.4*sin(pose.x*1.6),-pose.z*.45);
  // Follow through from her grip, with a softer response at the shoulder.
  vec2 offset = (point.xy-vec2(415.,245.))/vec2(55.,64.);
  p.xy += (joints.x+.124*exp(-dot(offset,offset)))*bend;
  // Turn the raised surfaces about the boat's vertical axis.
  p.xz = mat2(cos(pose.y),-sin(pose.y),sin(pose.y),cos(pose.y))*vec2(p.x-370.,p.z);
  p.x += 370.;
  surface = p;
  gelcoat = hull;
  gl_Position = vec4((p.x-370.)/430., (246.5-p.y)/346.5, 0., 1.);
}`;

const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec3 pose;
uniform vec3 sun;
in vec2 uv;
in vec3 surface;
in float gelcoat;
out vec4 color;
void main(){
  vec4 ink = texture(art,uv);
  if(ink.a < .003) discard;
  vec3 n = normalize(cross(dFdy(surface),dFdx(surface)));
  vec3 light = normalize(vec3(sun.x,-.65,.55));
  float diffuse = dot(n,light);
  vec3 viewHalf = normalize(light+vec3(0.,0.,1.));
  float shine = pow(max(dot(n,viewHalf),0.),44.);
  float dusk = sun.y;
  vec3 key = mix(vec3(1.,.98,.94),vec3(1.,.76,.52),dusk);
  vec3 pigment = ink.rgb*(.83 + .31*diffuse*key);
  pigment += shine*key*(.08+.3*gelcoat);
  // The moulded lip rolls under the rub rail, then turns toward the keel.
  vec2 tex = uv * vec2(740.,493.);
  float railY = 398. - .000115*pow(abs(tex.x-94.),2.) - 7.*smoothstep(615.,716.,tex.x);
  float below = tex.y-railY;
  float side = smoothstep(-2.,5.,below);
  float keel = smoothstep(28.,91.,below);
  float shade = exp(-abs(below-5.)*.105)*.38;
  vec3 bounce = mix(vec3(.91,.99,1.03),vec3(.32,.75,.84),keel);
  pigment *= mix(vec3(1.),bounce*(1.-shade),side);
  float flare = smoothstep(490.,690.,tex.x);
  pigment += side*vec3(.065,.035,.008)*flare;
  // Light refracted from the sea on the underside of the hull.
  float ripple = sin(tex.x*.056+pose.x*2.3+sin(tex.y*.11+pose.x));
  float lattice = sin(tex.y*.10+1.7*ripple+pose.x*1.7)+
                  cos(tex.x*.058+2.1*sin(tex.y*.09-pose.x*.84));
  float band = pow(max(0.,1.-abs(lattice)*.94),3.);
  pigment += gelcoat*vec3(.14,.43,.40)*(.15+band*.65)*keel;
  // Travelling highlights on the chrome rail and brass reel.
  float steel = exp(-pow(abs((uv.y*493.-railY+6.)/4.),2.));
  float glint = exp(-pow(abs((uv.x-.5-.42*sin(pose.x*1.24))/.047),2.));
  float reel = length(uv*vec2(740.,493.)-vec2(446.,265.));
  float flash = pow(max(0.,cos(pose.x*2.6)),14.);
  pigment += vec3(1.,.95,.75)*(.65*steel*glint+.54*flash*exp(-abs(reel-16.)*.46));
  // Warm pool from the canopy lamp at night.
  vec2 dist = (surface.xy-vec2(364.,100.))/vec2(113.,134.);
  pigment = mix(pigment, pigment*vec3(.60,.74,.94)+vec3(.48,.28,.09)*exp(-dot(dist,dist)),sun.z);
  // Indirect amber light from the footwell, blue light below the transom.
  vec2 deck = (tex-vec2(348.,357.))/vec2(185.,47.);
  pigment += sun.z * vec3(.48,.235,.065)*exp(-dot(deck,deck));
  vec2 stern = (tex-vec2(91.,476.))/vec2(104.,31.);
  pigment += sun.z * vec3(.018,.37,.48)*exp(-dot(stern,stern));
  color = vec4(pigment,ink.a);
}`;

function program(gl) {
  const p = gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(p,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  return p;
}

function renderer(gl, image) {
  const p = program(gl), points = [], indices = [];
  const cols = 126, rows = 84;
  for (let j=0; j<=rows; j++) for (let i=0; i<=cols; i++) {
    points.push(...vertex(740*i/cols,493*j/rows));
    const a = j*(cols+1)+i, b = a+cols+1;
    if (i<cols && j<rows) indices.push(a,b,a+1,a+1,b,b+1);
  }
  for (const [target,data] of [[gl.ARRAY_BUFFER,new Float32Array(points)],[gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices)]]) {
    gl.bindBuffer(target,gl.createBuffer());
    gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  for (const [name,size,offset] of [["point",3,0],["joints",4,12],["hull",1,28]]) {
    const loc = gl.getAttribLocation(p,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset);
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const [pose,bend,sun] = ["pose","bend","sun"].map(n=>gl.getUniformLocation(p,n));
  return (v, light) => {
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(pose,v.t,v.yaw,v.breath);
    gl.uniform2f(bend,v.dx,v.dy);
    gl.uniform3fv(sun,light);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}

// Damped response of the rod, plus a shorter impulse from the boat on a strike.
export function boatPose(t,state,age) {
  const strike = state==="bite" || state==="reel";
  const pull = strike ? (1-exp(-10*age))*(1+.48*sin(age*14)*exp(-age*1.4)) : 0;
  const cast = state==="cast" ? sin(PI*clamp(age/.56))-.68*sin(PI*clamp((age-.30)/.46)) : 0;
  const release = state==="landed" || state==="gotaway" ? exp(-age*4)*cos(age*12) : 0;
  const wave = sin(t*1.92), pitch = .022*sin(t*1.92+.8)+.010*sin(t*3.7);
  return {
    t, yaw:.09*sin(t*.87), breath:2.4*sin(t*2.1)+pull*3,
    tilt:pitch+.041*pull-.03*cast,
    lift:3.5*wave+1.1*sin(t*3.12)+2*pull-4*cast,
    dx:3*sin(t*2.2)+13*pull-40*cast,
    dy:5*cos(t*2.4)+67*pull+38*release-72*cast,
    slack: strike ? 0 : 17+3*sin(t*2.35)-14*cast
  };
}

export function tipAt(v) {
  const x = -14+(370+(262+v.dx)*cos(v.yaw))*270/740-113;
  const y = -28+(40+v.dy)*180/493-132;
  return [113+x*cos(v.tilt)-y*sin(v.tilt),132+v.lift+x*sin(v.tilt)+y*cos(v.tilt)];
}

export async function animateBoat({frame,svg,rig,bus,boat,clock}) {
  if (!rig.closest(".landing")) return;
  if (motion.reduced) {
    const paint = initTackle(rig,svg);
    const trim = hardware(frame);
    hullWash(svg)({t:0,lift:0,tilt:0});
    const lighting = ({altitude}) => trim({yaw:0},clamp((3-altitude)/10));
    lighting(sunPosition(clock.now()));
    bus.on("sky",lighting);
    const still = () => paint(boat.state, 2, 0, 217, -13, 0);
    bus.on("game", still);
    still();
    return;
  }
  const image = frame.querySelector("#ula");
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.className = "boat-relief";
  canvas.setAttribute("aria-hidden","true");
  const gl = canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:false,depth:false,antialias:false});
  const tackle = initTackle(rig,svg);
  let draw = gl && renderer(gl,image);
  const tip = svg.querySelector(".ula-tip");
  const lamp = svg.querySelector(".ula-light");
  const light = [0,0,0];
  function illuminate({altitude,azimuth}) {
    light[0] = -sin(azimuth*PI/180);
    light[1] = clamp(1-Math.abs(altitude)/18);
    light[2] = clamp((3-altitude)/10);
  }
  bus.on("sky",illuminate);
  illuminate(sunPosition(clock.now()));
  if (draw) image.after(canvas);
  function resize() {
    if (!draw) return;
    const width = Math.ceil(Math.min(860,canvas.getBoundingClientRect().width*devicePixelRatio*1.55));
    canvas.width = width;
    canvas.height = Math.round(width*693/860);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(rig.closest(".scene"));
  let previous;
  const wash = hullWash(svg);
  const fittings = hardware(frame);

  let id, last=0, t=0, start=performance.now(), pull=0, power=0, catchId;
  bus.on("windup", amount => { pull=amount; });
  bus.on("release-cast", () => { power=pull; });
  bus.on("game", event => {
    start=performance.now();
    catchId=event.hooked;
    if (event.state!=="cast") power=0;
    pull=0;
  });
  function render(now) {
    id = requestAnimationFrame(render);
    if (now-last<30) return;
    const dt = Math.min(.08,(now-last)/1000);
    t += dt;
    last = now;
    const state = boat.state, age = Math.max(0,(now-start)/1000);
    const v = boatPose(t,state,age);
    if (state==="idle") {
      v.dx-=38*pull;
      v.dy-=61*pull;
      v.tilt-=.027*pull;
    }
    if (!draw) v.dx = v.dy = v.yaw = 0;
    // A change of fishing state cannot move the tip or float instantaneously.
    if (previous) for (const key of ["dx","dy","tilt","lift","breath"]) {
      v[key] += (previous[key]-v[key])*exp(-dt*17);
    }
    previous = v;
    draw?.(v,light);
    bus.emit("swell", v);
    wash(v);
    fittings(v,light[2]);
    const [x,y] = tipAt(v);
    tackle(state,age,t,x,y,power,catchId);
    tip.setAttribute("cx",x);
    tip.setAttribute("cy",y);
    lamp.setAttribute("transform",`translate(${142*v.tilt} ${v.lift}) rotate(${v.tilt*180/PI} 123 -10)`);
    frame.style.transform = `translateY(${v.lift}px) rotate(${v.tilt}rad)`;
    if (draw) rig.classList.add("relief");
  }
  motion.onVisible(frame,()=>{ last=performance.now(); id=requestAnimationFrame(render); },()=>cancelAnimationFrame(id));
  canvas.addEventListener("webglcontextlost",()=>{
    draw = null;
    observer.disconnect();
    bus.off("sky",illuminate);
    rig.classList.remove("relief");
    canvas.remove();
  },{once:true});
}

// Attached to the pitching frame. The three groups sit at different depths
// in the relief, so each receives its own small parallax correction.
function hardware(frame) {
  const layer = document.createElementNS("http://www.w3.org/2000/svg","svg");
  layer.setAttribute("aria-hidden","true");
  layer.setAttribute("class","boat-trim");
  layer.setAttribute("viewBox","0 0 740 493");
  layer.innerHTML = `
    <defs>
      <linearGradient id="stainless" x2="0" y2="1">
        <stop stop-color="#25354a"/><stop offset=".27" stop-color="#fffde3"/>
        <stop offset=".49" stop-color="#afc3c8"/><stop offset=".6" stop-color="#26374a"/>
        <stop offset=".88" stop-color="#637183"/><stop offset="1" stop-color="#e7fbff"/>
      </linearGradient>
      <radialGradient id="deck-spot">
        <stop stop-color="#fff6cf"/><stop offset=".17" stop-color="#ffbb53" stop-opacity=".77"/>
        <stop offset="1" stop-color="#ff9025" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="cowling">
      <path d="M48 314Q88 327 122 322L120 332Q84 337 46 324Z" fill="#0b2036"/>
      <path d="M49 316Q78 326 120 324L107 327Q67 327 49 316Z" fill="#62e1d6"/>
      <path d="M91 270L121 276M96 277L120 282M100 284L118 288" stroke="#091c32" stroke-width="3.3" stroke-linecap="round"/>
      <path d="M90 272L121 278M95 279L120 284M99 286L118 290" stroke="#c5deef" stroke-opacity=".7" stroke-width="1.4"/>
    </g>
    <g class="bow-cleat">
      <ellipse cx="583" cy="349" rx="18" ry="3" transform="rotate(-5 583 349)" fill="#37303a" opacity=".45"/>
      <path d="M568 346L573 345L572 339L562 338L559 334L601 330L599 335L588 337L589 343L595 344L595 347L568 349Z"
        stroke="#1a2e39" stroke-width="1.6" fill="url(#stainless)" stroke-linejoin="round"/>
      <path d="M577 338L584 337L585 343L578 344Z" fill="#fff5dd"/>
      <path d="M563 335L596 332" stroke="white" stroke-width="1.6"/>
    </g>
    <g class="rail-light" transform="translate(627 372) rotate(-7)">
      <ellipse cy="2" rx="15" ry="6" fill="#101f2e" opacity=".48"/>
      <rect x="-14" y="-5" width="28" height="10" rx="5" fill="url(#stainless)" stroke="#142735" stroke-width="1.5"/>
      <rect x="-9" y="-2" width="18" height="4" rx="2" fill="#fff2bd"/>
      <ellipse class="lamp-flare" rx="57" ry="35" fill="url(#deck-spot)"/>
    </g>`;
  frame.append(layer);
  const glow = layer.querySelector(".lamp-flare");
  const motor = layer.querySelector(".cowling"), cleat = layer.querySelector(".bow-cleat");
  return ({yaw},night) => {
    const shift = (x,z) => (x-370)*(cos(yaw)-1)+z*sin(yaw);
    motor.setAttribute("transform",`translate(${shift(86,-24)} 0)`);
    cleat.setAttribute("transform",`translate(${shift(582,0)} 0)`);
    glow.setAttribute("opacity",night);
  };
}

// Surface contact follows the curve of the chine. Split the foam into
// individual crests where water runs up the hull, leaving calm gaps.
function hullWash(svg) {
  const base = svg.querySelector(".ula-wash");
  const edge = svg.querySelector(".ula-wash-crest");
  const lace = svg.querySelector(".ula-spray");
  base.insertAdjacentHTML("beforebegin",`
    <defs><linearGradient id="sea-glass" x2="0" y2="1">
      <stop stop-color="#048490" stop-opacity=".91"/>
      <stop offset=".64" stop-color="#006c7a" stop-opacity=".42"/>
      <stop offset="1" stop-color="#006c7a" stop-opacity="0"/>
    </linearGradient></defs>`);
  return ({t,lift,tilt}) => {
    const crest = [], streaks = [], bubbles = [];
    for (let i=0;i<=110;i++) {
      const x=i*2;
      const bow=ease((x-176)/46);
      const wave=sin(x*.121+t*3.2)+.51*cos(x*.31-t*4.1)+.28*sin(x*.51+t*4.9);
      const y=146.7 + lift*.72 + tilt*(x-113)*.86 - 4*ease((32-x)/32) - 18*bow + wave*(1+bow);
      crest.push(`${x} ${y.toFixed(2)}`);
      if(i>0 && (wave<.2 || (bow>.45 && wave<1))) streaks.push(`M${crest[i-1]}L${crest[i]}`);
      if(i%3===0 && wave<-.45) bubbles.push(`M${x-1} ${(y+2+sin(i+t)).toFixed(2)}h${1+i%5}`);
    }
    base.setAttribute("d",`M${crest.join("L")}L188 ${150+lift+tilt*75}Q110 ${157+lift} 12 ${149+lift-tilt*100}Z`);
    edge.setAttribute("d",streaks.join(""));
    lace.setAttribute("d",bubbles.join(""));
  };
}
