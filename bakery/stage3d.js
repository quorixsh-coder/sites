import * as T from "three";
import {GLTFLoader} from "./vendor/jsm/loaders/GLTFLoader.js";
import {RGBELoader} from "./vendor/jsm/loaders/RGBELoader.js";
import {RoundedBoxGeometry} from "./vendor/jsm/geometries/RoundedBoxGeometry.js";

const CFG=window.FX||{},host=document.getElementById("stage3d");
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(host)start();

function start(){
 const R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
 R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
 host.append(R.domElement);
 const S=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.01,100);
 const key=new T.DirectionalLight(0xfff1e0,1.6);key.position.set(-2,4,3);S.add(key);
 const G=new T.Group(),I=new T.Group();G.add(I);S.add(G);
 const tex=new T.TextureLoader(),gl=new GLTFLoader();
 const loadTex=u=>new Promise(r=>tex.load(u,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;r(t)}));
 const loadGlb=u=>new Promise((r,j)=>gl.load(u,g=>r(g.scene),undefined,j));
 const env=new Promise(r=>new RGBELoader().load("3d/studio.hdr",h=>{const pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(h).texture;h.dispose();r()}));

 const B={
  async pizza(){const t=await loadTex("3d/pizza.webp");
   // real photo of a pizza mapped from above onto a disc with a raised crust
   const prof=[[0,0],[.47,0],[.5,.012],[.5,.03],[.485,.045],[.465,.042],[.44,.03],[0,.028]].map(a=>new T.Vector2(a[0],a[1]));
   const g=new T.LatheGeometry(prof,128),p=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)*.9,.5-p.getZ(i)*.9);
   g.computeVertexNormals();
   const m=new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.2,roughness:.62,metalness:0});
   const pz=new T.Mesh(g,m);I.add(pz);pz.userData.spin=1;I.rotation.x=.62;},
  async streetfood(){const t=await loadTex("3d/shawarma.webp");t.wrapS=T.RepeatWrapping;t.repeat.set(1,1);
   const prof=[];for(let i=0;i<=40;i++){const y=i/40;prof.push(new T.Vector2(.15+.11*Math.pow(y,.8)-.05*Math.pow(y,6)+.006*Math.sin(y*40),y*1.0))}
   prof.unshift(new T.Vector2(0,0));prof.push(new T.Vector2(0,1));
   const meat=new T.Mesh(new T.LatheGeometry(prof,96),new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.2,roughness:.45,envMapIntensity:.7}));
   const rod=new T.Mesh(new T.CylinderGeometry(.012,.012,1.5,24),new T.MeshStandardMaterial({color:0xdddddd,metalness:1,roughness:.18}));rod.position.y=.5;
   const plate=new T.Mesh(new T.CylinderGeometry(.26,.26,.012,64),new T.MeshStandardMaterial({color:0xcccccc,metalness:1,roughness:.25}));plate.position.y=-.03;
   const sp=new T.Group();sp.add(meat,rod,plate);sp.position.y=-.5;sp.userData.spin=1;I.add(sp)},
  async restaurant(){I.add(await loadGlb("3d/restaurant.glb"))},
  async bakery(){const c=await loadGlb("3d/bakery.glb");I.add(c);I.rotation.x=.35},
  async beauty(){const pop=new T.Color(CFG.pop||"#f6c1a9"),acc=new T.Color(CFG.accent||"#d6336c");
   const glass=new T.Mesh(new RoundedBoxGeometry(.62,.78,.3,6,.07),new T.MeshPhysicalMaterial({color:0xffffff,transmission:1,thickness:.5,roughness:.02,ior:1.5,clearcoat:1,envMapIntensity:1.4,attenuationColor:pop,attenuationDistance:1.2}));
   const liq=new T.Mesh(new RoundedBoxGeometry(.5,.52,.2,6,.05),new T.MeshPhysicalMaterial({color:acc.clone().lerp(pop,.45),transmission:.75,thickness:.3,roughness:.05,ior:1.33}));liq.position.y=-.1;
   const neck=new T.Mesh(new T.CylinderGeometry(.06,.06,.08,48),new T.MeshStandardMaterial({color:0xd8b26a,metalness:1,roughness:.2}));neck.position.y=.43;
   const cap=new T.Mesh(new RoundedBoxGeometry(.3,.26,.3,6,.04),new T.MeshStandardMaterial({color:0x1a1a1a,metalness:.2,roughness:.25}));cap.position.y=.58;
   const lab=new T.Mesh(new T.PlaneGeometry(.26,.08),new T.MeshStandardMaterial({color:0xf3e6d0,metalness:.6,roughness:.35}));lab.position.set(0,0,.152);
   const P=new T.Group();P.add(liq,glass,neck,cap,lab);I.add(P)},
  async shop(){const h=await loadGlb("3d/shop.glb");I.add(h);I.rotation.x=.25}
 };
 Promise.all([env,(B[CFG.model]||B.pizza)()]).then(()=>{
  const sp=new T.Box3().setFromObject(I).getBoundingSphere(new T.Sphere());
  I.position.sub(sp.center);
  const rad=sp.radius*1.05;let lift=0;
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;
   const f=w<600?.72:.52,tn=Math.tan(T.MathUtils.degToRad(cam.fov/2)),d=rad/(f*tn*Math.min(1,cam.aspect));
   cam.position.set(0,0,d);cam.near=d/50;cam.far=d*10;cam.lookAt(0,0,0);cam.updateProjectionMatrix();lift=d*tn*(w<600?.16:.2)};
  resize();addEventListener("resize",resize);
  let mx=0,my=0,vis=false,prog=0,t0=performance.now();
  addEventListener("pointermove",e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;host.classList.toggle("on",vis)}).observe(host);
  const st=document.querySelector(".statement");
  const hook=()=>{if(window.ScrollTrigger&&st)ScrollTrigger.create({trigger:st,start:"top bottom",end:"+=220%",onUpdate:s=>prog=s.progress});else setTimeout(hook,300)};hook();
  const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  const spinner=[];I.traverse(o=>{if(o.userData.spin)spinner.push(o)});
  (function loop(now){requestAnimationFrame(loop);if(!vis)return;const t=RM?0:(now-t0)/1000,k=ease(prog*1.6);
   G.scale.setScalar(.72+.28*k);
   const yaw=spinner.length?Math.sin(prog*Math.PI*2)*.35+mx*.3:prog*Math.PI*2+t*.25+mx*.4;
   G.rotation.y+=(yaw-G.rotation.y)*.08;G.rotation.x+=((my*.2)-G.rotation.x)*.06;
   G.position.y=lift+Math.sin(t*.9)*.04*rad;
   spinner.forEach(o=>o.rotation.y=prog*Math.PI*2.5+t*.35);
   R.render(S,cam)})(t0);
 });
}
