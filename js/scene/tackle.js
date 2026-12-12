import { fishSVG } from "../game/fishart.js";
// All distances are in the rig's 320 × 150 viewBox. The button stays put
// during a bite so following the float underwater never costs a catch.
export const CAST_MS = 1150;
export const REEL_MS = 900;
const { sin, cos, exp, PI } = Math;
const unit = x => Math.max(0, Math.min(1,x));
const smooth = x => unit(x)**2*(3-2*unit(x));
const mix = (a,b,u) => a+(b-a)*u;

export function trajectory(state, age, t, tipX, tipY, power=0) {
  const swing = 9 + 7*sin(2.8*t);
  const homeX = tipX+swing, homeY = tipY+Math.sqrt(49**2-swing**2);
  const water = 112+1.4*sin(t*3.7)+.8*sin(t*5.6);
  let x=homeX, y=homeY, roll=-swing, slack=2, depth=0, wet=false, impact=-1;
  if (state==="cast") {
    const back = smooth(age/.31);
    const u = unit((age-.31)/(CAST_MS/1000-.31));
    x = mix(mix(homeX,182,back),285,u);
    y = mix(mix(homeY,6,back),water,u) - 4*(105+power*28)*u*(1-u);
    roll = mix(roll,30,back)-390*u;
    slack = 2+12*sin(PI*u);
  } else if (state==="waiting" || state==="bite") {
    wet=true;
    const strike=state==="bite";
    impact = age;
    const jerk = strike ? smooth(age/.18)*(1-.72*smooth((age-.2)/.21)) : 0;
    const dive = strike ? smooth((age-.43)/.24) : 0;
    depth = strike ? 15*jerk + dive*(14+5*sin(10*age)) : 9*exp(-5*age)*sin(16*age);
    x = 285 + 2*sin(t*2.7) - 5*jerk + dive*3*sin(age*9);
    y = water+depth;
    roll = 6*sin(t*3.7) + (strike ? jerk*23-12*dive : 24*exp(-4*age)*sin(age*12));
    slack = strike ? 0 : 14*smooth(age/.48)+2*sin(t*2.4);
  } else if (state==="reel" || state==="gotaway") {
    const u = smooth(age/(state==="reel" ? REEL_MS/1000 : .89));
    x=mix(285,homeX,u);
    y=mix(water+14,homeY,u)-42*sin(PI*u);
    roll=mix(25,-swing,u);
    slack=state==="reel"?2:20*sin(PI*u);
    impact=age;
  }
  return {x,y,roll,slack,water,depth,wet,impact};
}

export function initTackle(rig,svg) {
  const button = rig.querySelector("#bobber");
  const lure = button.querySelector("svg");
  const lines = svg.querySelectorAll(".cord,.cord-key");
  const spray = Array.from({length:13},(_,i)=>`<ellipse rx="${.55+i%3*.24}" ry="${1.05+i%4*.31}"/>`).join("");
  svg.insertAdjacentHTML("afterbegin",`
    <g class="disturbance" pointer-events="none">
      <defs><filter id="bait-haze" x="-45%" y="-90%" width="190%" height="280%" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="1.2"/>
      </filter></defs>
      <g class="quarry" opacity="0" fill="#002534" filter="url(#bait-haze)"><path/></g>
      <g class="surface-rings" stroke="#b9fff9" fill="none"><ellipse/><ellipse/><ellipse/></g>
      <g class="float-reflection"><ellipse rx="15" ry="3.8" opacity=".34" fill="#003745"/><path d="M-6 3h10m-7 2h11m-13 3h8" stroke="#ff9157" stroke-width="1.5" opacity=".6"/></g>
      <g class="spray-drops" fill="#e3ffff">${spray}</g>
    </g>`);
  const rings = svg.querySelectorAll(".surface-rings ellipse");
  const reflection = svg.querySelector(".float-reflection"), fish = svg.querySelector(".quarry");
  const silhouette = fish.querySelector("path");
  const haze = svg.querySelector("#bait-haze feGaussianBlur");
  const drops = svg.querySelectorAll(".spray-drops ellipse");
  const set = (el,x,y,angle=0) => el.setAttribute("transform",`translate(${x} ${y}) rotate(${angle})`);
  const prize = document.createElementNS(svg.namespaceURI,"g");
  svg.append(prize);
  let hook;
  rig.classList.add("casting-rig");
  return function paint(state,age,t,tx,ty,power,catchId) {
    const {x,y,roll,slack,water,depth,wet,impact} = trajectory(state,age,t,tx,ty,power);
    if (state==="reel" && catchId) {
      if (hook!==catchId) {
        prize.innerHTML=fishSVG(catchId,{size:53,living:true});
        hook=catchId;
      }
      const u=unit(age*1000/REEL_MS);
      prize.setAttribute("transform",`translate(${x} ${y+13}) rotate(${62+18*sin(t*23)}) translate(-6 -17.67)`);
      prize.style.opacity=smooth((u-.07)*5)*(1-smooth((u-.85)/.15));
    } else if (hook) { hook=null; prize.replaceChildren(); }
    const angle = roll*PI/180;
    const eyeX=x+19*sin(angle), eyeY=y-19*cos(angle);
    const path = `M${tx} ${ty}Q${(tx+eyeX)/2-slack} ${(ty+eyeY)/2+slack} ${eyeX} ${eyeY}`;
    for(const line of lines) line.setAttribute("d",path);
    // Use a moving waterline, leaving a faint refracted silhouette below it.
    const rest = !wet && state!=="cast";
    const cx = rest?228:285, cy = rest?34:112;
    button.style.transform = `translate(${cx-285}px,${cy-112}px)`;
    lure.style.transform = `translate(${x-cx}px,${y-cy}px) rotate(${roll}deg)`;
    const cut = wet ? (20-depth)*2.5 : 100;
    lure.style.maskImage = wet ? `linear-gradient(${180-roll}deg,black ${cut}%,#0003 ${cut+3}%)` : "none";
    set(reflection,x,water);
    reflection.style.opacity = wet ? unit(1-depth/19) : 0;
    const bite = state==="bite";
    rings.forEach((el,i)=>{
      const u = (age*.87+i/3)%1;
      const r = 6+u*(bite?43:29);
      set(el,285,water);
      el.setAttribute("rx",r);
      el.setAttribute("ry",r*.23);
      el.setAttribute("opacity",wet?(1-u)*.85:0);
      el.setAttribute("stroke-width",.6+(1-u)*.8);
    });
    const splash = bite && impact>.49 ? impact-.49 : impact;
    drops.forEach((el,i)=>{
      const u = splash/(.35+(i%5)*.065);
      const visible = u>=0 && u<=1;
      el.style.opacity=visible ? 1-u*u : 0;
      if (visible) {
        const side = (i%2?1:-1)*(7+((i*17)%31));
        set(el,285+side*(.19+u),water-(10+i%4*6)*4*u*(1-u),side*(1-2*u));
      }
    });
    if (!wet) {
      fish.setAttribute("opacity", 0);
      return;
    }
    const q = quarryPose(t, bite ? age : -1);
    fish.setAttribute("transform", `translate(${x+q.x} ${water+q.y}) scale(1 .48) rotate(${q.angle})`);
    silhouette.setAttribute("d", q.outline);
    haze.setAttribute("stdDeviation", `${q.blur} ${q.blur*1.65}`);
    fish.setAttribute("opacity", q.opacity * (bite ? 1 : smooth(age/.65)));
  };
}

// Follow the snout in the plane of the water. Project the entire fish and its
// wake of body motion together so turns naturally foreshorten the silhouette.
export function quarryPose(t, strike = -1) {
  const age = Math.max(0, strike);
  const lunge = smooth(age/.45);
  const pull = smooth((age-.45)/.52);
  const a = t*1.62 + .24*sin(t*2.1) - .98*age;
  const radius = (25 + 4*cos(t*2.2)) * (1-lunge);
  const deep = .5 + .5*sin(.96*t+.6);
  const x = radius*cos(a);
  const y = mix(16 + deep*5, 11 + pull*(9+3*sin(age*10)), lunge) + .48*radius*sin(a);
  const angle = (a + PI/2 + .18*sin(t*2.2) + 1.5*smooth(age/.35))*180/PI;

  // A wave travels from the shoulders to the fork. The tail trails outside
  // the turn, beats harder on the strike, then settles beneath the bait.
  const beat = 10*t + .55*sin(3*t) + 7*age;
  const effort = 1 + .8*sin(PI*lunge);
  const curve = 1-lunge;
  const waist = 2*curve + 1.6*sin(beat)*effort;
  const wrist = 7*curve + 4*sin(beat-1.15)*effort;
  const fin = 12*curve + 8*sin(beat-2.15)*effort;
  const reach = 43 + 2*cos(beat-2.15);
  const flare = 9 + 1.5*sin(beat*.5);
  const outline = `M0 0
    Q-2 -6 -12 -7 L-20 ${-flare-3} L-17 -6
    C-23 ${waist-5} -26 ${wrist-2} -32 ${wrist-1.5}
    Q-37 ${wrist-3} ${-reach} ${fin-9}
    Q-39 ${fin} ${-reach} ${fin+9}
    Q-37 ${wrist+3} -32 ${wrist+1.5}
    C-26 ${wrist+2} -23 ${waist+5} -17 6
    L-20 ${flare+3} L-12 7 Q-2 6 0 0Z`;
  return {x,y,angle,outline,
    blur: .82 + .78*deep*(1-lunge) + .58*pull,
    opacity: mix(.39-.16*deep,.48,lunge) - .22*pull};
}
