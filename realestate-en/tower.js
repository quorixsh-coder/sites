/* Photo-real tower: a real drone orbit (frame sequence) that you drag to rotate. Scroll also moves it. */
(()=>{
const host=document.getElementById("tower3d");if(!host)return;
const N=94,RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const cv=document.createElement("canvas");host.prepend(cv);const g=cv.getContext("2d");
const imgs=new Array(N),ok=new Array(N).fill(false);
let pos=0,vel=0,target=0,drag=false,lastX=0,lastT=0,started=false,prog=0,idle=0,dir=1,shown=-1;

const order=[];const add=i=>{if(i<N&&!order.includes(i))order.push(i)};
add(0);for(const s of [16,8,4,2,1])for(let i=0;i<N;i+=s)add(i);
const load=()=>{if(started)return;started=true;let k=0;const next=()=>{if(k>=order.length)return;const i=order[k++];const im=new Image();im.decoding="async";im.onload=()=>{ok[i]=true;imgs[i]=im;if(i===0)draw(true);next()};im.onerror=next;im.src="../realestate/tower/"+String(i).padStart(3,"0")+".webp"};for(let p=0;p<4;p++)next()};
new IntersectionObserver(es=>{if(es[0].isIntersecting)load()},{rootMargin:"600px"}).observe(host);

const near=i=>{if(ok[i])return i;for(let d=1;d<N;d++){if(ok[i-d])return i-d;if(ok[i+d])return i+d}return -1};
const size=()=>{const r=host.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);shown=-1;draw(true)};
function draw(force){const i=near(Math.max(0,Math.min(N-1,Math.round(pos))));if(i<0||(!force&&i===shown))return;shown=i;const im=imgs[i],W=cv.width,H=cv.height,s=Math.max(W/im.width,H/im.height),w=im.width*s,h=im.height*s;g.imageSmoothingQuality="high";g.drawImage(im,(W-w)/2,(H-h)/2,w,h)}
new ResizeObserver(size).observe(host);

host.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastT=performance.now();vel=0;host.setPointerCapture(e.pointerId);host.classList.add("grab")});
host.addEventListener("pointermove",e=>{if(!drag)return;const t=performance.now(),dx=e.clientX-lastX,k=N/Math.max(320,host.clientWidth)*1.6;target-=dx*k;vel=-dx*k/Math.max(8,t-lastT)*16;lastX=e.clientX;lastT=t;idle=0});
const up=()=>{drag=false;host.classList.remove("grab")};host.addEventListener("pointerup",up);host.addEventListener("pointercancel",up);
host.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){target+=(e.key==="ArrowLeft"?3:-3);idle=0;e.preventDefault()}});

window.towerProgress=p=>{const d=(p-prog)*N*.45;prog=p;if(!drag)target+=d};
window.towerSelect=()=>{};
let vis=false;new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(host);
let t0=performance.now();
const loop=t=>{requestAnimationFrame(loop);const dt=Math.min(.05,(t-t0)/1000);t0=t;if(!vis)return;
  if(!drag){target+=vel;vel*=.92;idle+=dt;if(!RM&&idle>2.5){target+=dir*dt*3;}}
  if(target>N-1){target=N-1;dir=-1;vel=0}if(target<0){target=0;dir=1;vel=0}
  pos+=(target-pos)*Math.min(1,dt*10);draw(false)};
requestAnimationFrame(loop);
setTimeout(()=>host.dispatchEvent(new CustomEvent("floor",{detail:15,bubbles:true})),0);
})();
