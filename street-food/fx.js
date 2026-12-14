/* motion + 3D runtime for the niche templates (v4) */
(()=>{
const RM=matchMedia("(prefers-reduced-motion:reduce)").matches, FINE=matchMedia("(pointer:fine)").matches;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const CFG=window.FX||{};

/* split headline into words/chars for the rise animation */
$$("[data-split]").forEach(el=>{let k=0;const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){f.append(w);return}const ws=document.createElement("span");ws.className="w";[...w].forEach(ch=>{const s=document.createElement("span");s.className="ch";s.textContent=ch;s.style.setProperty("--i",k++);ws.append(s)});f.append(ws)});c.replaceWith(f)}else if(c.nodeType===1&&c.tagName!=="BR")walk(c)})};walk(el);el.classList.add("split")});

/* hero slideshow (Ken Burns + crossfade) */
const slides=$$(".hero-slides img");let si=0;
if(slides.length>1&&!RM)setInterval(()=>{slides[si].classList.remove("on");si=(si+1)%slides.length;slides[si].classList.add("on")},5200);

/* custom cursor + magnetic buttons */
if(FINE&&!RM){const c=document.createElement("div");c.className="cursor";document.body.append(c);let x=innerWidth/2,y=innerHeight/2,cx=x,cy=y;
addEventListener("pointermove",e=>{x=e.clientX;y=e.clientY});(function loop(){cx+=(x-cx)*.18;cy+=(y-cy)*.18;c.style.transform=`translate(${cx}px,${cy}px)`;requestAnimationFrame(loop)})();
document.addEventListener("pointerover",e=>{c.classList.toggle("big",!!e.target.closest("a,button,.item,.wcard,.gal figure"))});
$$(".btn").forEach(b=>{b.addEventListener("pointermove",e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.22}px,${(e.clientY-r.top-r.height/2)*.3}px)`});b.addEventListener("pointerleave",()=>{b.style.transform=""})});
/* tilt cards */
$$("[data-tilt]").forEach(t=>{t.addEventListener("pointermove",e=>{const r=t.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;t.style.transform=`perspective(900px) rotateY(${px*10}deg) rotateX(${-py*10}deg) translateZ(0)`;t.style.setProperty("--mx",(px+.5)*100+"%");t.style.setProperty("--my",(py+.5)*100+"%")});t.addEventListener("pointerleave",()=>{t.style.transform=""})});}

/* GSAP scroll effects */
function gs(){if(RM||!window.gsap||!window.ScrollTrigger)return;gsap.registerPlugin(ScrollTrigger);
 const st=$(".statement");if(st)gsap.fromTo(".statement .frame",{clipPath:"inset(18% 22% 18% 22% round 28px)"},{clipPath:"inset(0% 0% 0% 0% round 0px)",ease:"none",scrollTrigger:{trigger:st,start:"top top",end:"+=120%",scrub:true,pin:true}});
 if(st)gsap.fromTo(".statement .frame img",{scale:1.35},{scale:1,ease:"none",scrollTrigger:{trigger:st,start:"top top",end:"+=120%",scrub:true}});
 const hs=$(".hscroll"),tr=$(".hscroll .track");
 if(hs&&tr&&innerWidth>=900){gsap.to(tr,{x:()=>Math.max(0,tr.scrollWidth-innerWidth+80),ease:"none",scrollTrigger:{trigger:hs,start:"top top",end:()=>"+="+Math.max(0,tr.scrollWidth-innerWidth+80),scrub:.6,pin:true,invalidateOnRefresh:true}})}
 $$("[data-par]").forEach(im=>gsap.fromTo(im,{yPercent:-8},{yPercent:8,ease:"none",scrollTrigger:{trigger:im.parentElement,start:"top bottom",end:"bottom top",scrub:true}}));
 /* marquee rows react to scroll speed */
 const rows=$$(".prow");let skew=0;ScrollTrigger.create({onUpdate:s=>{const v=s.getVelocity();skew=gsap.utils.clamp(-8,8,v/250);rows.forEach((r,i)=>r.style.setProperty("--sk",(i?-skew:skew)+"deg"))}});
 gsap.ticker.add(()=>{skew*=.9;rows.forEach((r,i)=>r.style.setProperty("--sk",(i?-skew:skew).toFixed(2)+"deg"))});
 $$(".count").forEach(()=>{});
}
addEventListener("load",()=>{gs();if(!RM)three()});

/* ---------------- 3D ---------------- */
function three(){const host=$("#stage3d");if(!host||!window.THREE)return;const T=THREE;
 const R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;host.append(R.domElement);
 const S=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,100);cam.position.set(0,0.6,9);
 {const E=new T.Scene();E.background=new T.Color("#20160f");const box=(c,i,x,y,z,sx,sy)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);E.add(m)};
  box("#ffffff",6,-5,6,5,6,4);box("#ffffff",2.5,6,2,2,3,6);box(CFG.pop||"#ffcc66",3,4,-1,-6,6,3);box(CFG.accent||"#ff5533",2,-6,-2,-3,4,4);box("#ffffff",1.2,0,-6,0,10,10);
  const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(E,.03).texture;}
 S.add(new T.HemisphereLight(0xffffff,0x442211,.6));const key=new T.DirectionalLight(0xffffff,2.6);key.position.set(-4,6,5);S.add(key);
 const rim=new T.PointLight(new T.Color(CFG.pop||"#ffcc66"),40,30);rim.position.set(4,2,-3);S.add(rim);const rim2=new T.PointLight(new T.Color(CFG.accent||"#ff5533"),30,30);rim2.position.set(-4,-2,3);S.add(rim2);
 const G=new T.Group();S.add(G);const float=[];
 const M=(c,o={})=>new T.MeshPhysicalMaterial(Object.assign({color:new T.Color(c),roughness:.45,metalness:0,clearcoat:.6,clearcoatRoughness:.3},o));
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const bumpy=(geo,amt)=>{const p=geo.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+(Math.sin(v.x*9)+Math.sin(v.y*11)+Math.sin(v.z*7))*amt;p.setXYZ(i,v.x*n,v.y*n,v.z*n)}geo.computeVertexNormals();return geo};
 const I=new T.Group();G.add(I);const add=(mesh,flo)=>{if(!flo)I.add(mesh);return mesh};
 const B={
 pizza(){const P=new T.Group();
  P.add(new T.Mesh(new T.CylinderGeometry(1.6,1.62,.16,96),M("#e9b66b",{roughness:.8,clearcoat:0})));
  const cr=new T.Mesh(bumpy(new T.TorusGeometry(1.6,.2,24,96),.04),M("#d48a3c",{roughness:.75,clearcoat:.1}));cr.rotation.x=Math.PI/2;cr.position.y=.06;P.add(cr);
  const sauce=new T.Mesh(new T.CylinderGeometry(1.45,1.45,.03,96),M("#b8321c",{roughness:.5}));sauce.position.y=.09;P.add(sauce);
  const ch=new T.Mesh(bumpy(new T.CylinderGeometry(1.36,1.36,.05,96,1),.03),M("#f6d16a",{roughness:.55,clearcoat:.4}));ch.position.y=.12;P.add(ch);
  for(let i=0;i<9;i++){const a=i/9*6.28+rnd(-.2,.2),r=rnd(.35,1.1);const t=new T.Mesh(new T.CylinderGeometry(.24,.24,.05,32),M("#e2452c",{roughness:.35,clearcoat:1}));t.position.set(Math.cos(a)*r,.17,Math.sin(a)*r);P.add(t)}
  for(let i=0;i<12;i++){const a=rnd(0,6.28),r=rnd(.2,1.2);const o=new T.Mesh(new T.TorusGeometry(.07,.035,10,20),M("#1d1a16",{roughness:.2,clearcoat:1}));o.rotation.x=Math.PI/2;o.position.set(Math.cos(a)*r,.18,Math.sin(a)*r);P.add(o)}
  for(let i=0;i<7;i++){const a=rnd(0,6.28),r=rnd(.2,1.15);const l=new T.Mesh(new T.SphereGeometry(.2,16,8),M("#2f8f3a",{roughness:.4,clearcoat:.8}));l.scale.set(1,.12,.55);l.rotation.y=rnd(0,3);l.position.set(Math.cos(a)*r,.19,Math.sin(a)*r);P.add(l)}
  P.rotation.x=.55;P.scale.setScalar(1.05);add(P);
  for(let i=0;i<5;i++){const b=add(new T.Mesh(new T.SphereGeometry(.16,16,8),M(i%2?"#2f8f3a":"#e2452c",{clearcoat:1})),1);if(i%2)b.scale.set(1,.15,.6);b.position.set(rnd(-2.4,2.4),rnd(-1.8,1.8),rnd(-1,1))}},
 streetfood(){const prof=[];for(let i=0;i<=40;i++){const y=-1.7+i*.085;prof.push(new T.Vector2(.55+i*.012+Math.sin(i*1.7)*.04,y))}
  const g=new T.LatheGeometry(prof,96);const col=[],p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=.5+.5*Math.sin(y*14+Math.atan2(p.getZ(i),p.getX(i))*3);const c=new T.Color("#7a3a12").lerp(new T.Color("#d98a3a"),k*.8);col.push(c.r,c.g,c.b)}g.setAttribute("color",new T.Float32BufferAttribute(col,3));
  const meat=new T.Mesh(bumpy(g,.015),new T.MeshPhysicalMaterial({vertexColors:true,roughness:.55,clearcoat:.5}));const rod=new T.Mesh(new T.CylinderGeometry(.05,.05,4.6,16),M("#cfcfcf",{metalness:1,roughness:.2}));
  const spit=new T.Group();spit.add(meat,rod);spit.rotation.z=.12;add(spit);spit.userData.spin=1;
  for(let i=0;i<5;i++){const f=add(new T.Mesh(bumpy(new T.SphereGeometry(.28,24,16),.06),M("#8c4a1a",{roughness:.85,clearcoat:.2})),1);f.position.set(rnd(-2.6,2.6),rnd(-1.6,1.6),rnd(-.5,1.2))}
  const pita=add(new T.Mesh(new T.SphereGeometry(.5,32,16),M("#f0d199",{roughness:.8,clearcoat:0})),1);pita.scale.set(1,.16,1);pita.position.set(-2.4,-1.6,-.4);pita.rotation.set(1.1,0,.3);
  for(let i=0;i<3;i++){const k=add(new T.Mesh(new T.CapsuleGeometry(.09,.4,6,12),M("#6f8f2a",{clearcoat:1})),1);k.position.set(rnd(-2.4,2.4),rnd(-1.5,1.7),rnd(0,1));k.rotation.z=rnd(0,3)}},
 restaurant(){const prof=[[0,0],[.75,0],[.78,.05],[.12,.12],[.07,.3],[.06,1.3],[.4,1.55],[.62,2],[.66,2.6],[.63,2.6],[.59,2.02],[.36,1.6],[0,1.45]].map(a=>new T.Vector2(a[0],a[1]));
  const glass=new T.Mesh(new T.LatheGeometry(prof,64),new T.MeshPhysicalMaterial({color:"#ffffff",roughness:0,metalness:.1,transparent:true,opacity:.28,clearcoat:1,envMapIntensity:3,side:T.DoubleSide,depthWrite:false}));
  const wine=new T.Mesh(new T.LatheGeometry([[0,1.5],[.34,1.62],[.55,1.95],[.58,2.15],[0,2.15]].map(a=>new T.Vector2(a[0],a[1])),64),M("#8a1028",{roughness:.08,clearcoat:1,envMapIntensity:2}));
  const W=new T.Group();W.add(glass,wine);W.position.set(.6,-1.6,0);W.rotation.z=-.08;add(W);
  for(let i=0;i<8;i++){const o=add(new T.Mesh(new T.SphereGeometry(.17,24,16),M(i%3?"#5a6b2a":"#6b1f3a",{roughness:.15,clearcoat:1})),1);o.scale.set(1,1.25,1);o.position.set(rnd(-2.6,2.6),rnd(-1.4,1.9),rnd(-.6,1.2))}},
 bakery(){const donut=(icing,sc)=>{const d=new T.Group();d.add(new T.Mesh(bumpy(new T.TorusGeometry(.5,.26,32,64),.012),M("#d38b45",{roughness:.65,clearcoat:.2})));
   const ic=new T.Mesh(bumpy(new T.TorusGeometry(.5,.27,32,64),.02),M(icing,{roughness:.18,clearcoat:1}));ic.scale.set(1,1,.55);ic.position.z=.1;d.add(ic);
   for(let i=0;i<26;i++){const sp=new T.Mesh(new T.CapsuleGeometry(.022,.07,4,6),M(["#ffd166","#06d6a0","#118ab2","#ef476f","#ffffff"][i%5],{clearcoat:1}));const a=rnd(0,6.28),r=.5+rnd(-.15,.15);sp.position.set(Math.cos(a)*r,Math.sin(a)*r,.3);sp.rotation.z=rnd(0,3);d.add(sp)}
   d.scale.setScalar(sc);return d};
  const big=donut(CFG.pop||"#f7a9b8",1.45);big.rotation.set(-.2,.15,0);add(big);
  const c=add(donut("#5a2a17",.8),1);c.position.set(2.2,1.5,-.6);c.rotation.set(.4,-.5,0);
  const w=add(donut("#fff3e0",.7),1);w.position.set(-2.3,-1.4,.4);w.rotation.set(-.3,.6,0);
  const loaf=add(new T.Mesh(bumpy(new T.CapsuleGeometry(.45,1,12,24),.02),M("#b8692c",{roughness:.7,clearcoat:.3})),1);loaf.rotation.z=Math.PI/2.4;loaf.position.set(-2.2,1.5,-.3);
  for(let i=0;i<6;i++){const s=add(new T.Mesh(new T.CapsuleGeometry(.03,.1,4,6),M(["#ffd166","#06d6a0","#ef476f"][i%3])),1);s.position.set(rnd(-2.6,2.6),rnd(-1.8,1.8),rnd(0,1.2))}},
 beauty(){const bottle=new T.Mesh(new T.CapsuleGeometry(.75,.9,16,48),new T.MeshPhysicalMaterial({color:new T.Color(CFG.pop||"#f6c1a9"),transmission:.9,roughness:.06,thickness:1,ior:1.45,clearcoat:1,transparent:true}));bottle.scale.set(1,1,.55);
  const liq=new T.Mesh(new T.CapsuleGeometry(.62,.5,12,32),M(CFG.accent||"#d6336c",{roughness:.1,clearcoat:1,transmission:.4}));liq.scale.set(1,1,.5);liq.position.y=-.2;
  const cap=new T.Mesh(new T.CylinderGeometry(.28,.3,.7,48),M("#d4a64a",{metalness:1,roughness:.18}));cap.position.y=1.5;
  const P=new T.Group();P.add(bottle,liq,cap);P.position.set(.4,-.2,0);P.rotation.z=-.18;add(P);
  const L=new T.Group();const b1=new T.Mesh(new T.CylinderGeometry(.24,.24,1,48),M("#d4a64a",{metalness:1,roughness:.2}));const b2=new T.Mesh(new T.CylinderGeometry(.19,.19,.6,48),M("#b0123f",{roughness:.25,clearcoat:1}));b2.position.y=.75;const tip=new T.Mesh(new T.SphereGeometry(.19,32,16,0,6.29,0,1.3),M("#b0123f",{roughness:.25,clearcoat:1}));tip.position.y=1.05;tip.scale.y=1.6;L.add(b1,b2,tip);L.position.set(-1.9,-.9,.4);L.rotation.z=.5;add(L,1);
  for(let i=0;i<10;i++){const p=add(new T.Mesh(new T.SphereGeometry(rnd(.1,.2),32,16),M("#fbf5ef",{roughness:.12,clearcoat:1,sheen:1,sheenColor:new T.Color("#ffd9e4")})),1);p.position.set(rnd(-2.7,2.7),rnd(-1.8,2),rnd(-.8,1.2))}},
 shop(){const bag=new T.Group();const body=new T.Mesh(new T.BoxGeometry(1.6,1.9,.7),M(CFG.accent||"#ff6b3d",{roughness:.6,clearcoat:.3}));bag.add(body);
  for(const x of[-.38,.38]){const h=new T.Mesh(new T.TorusGeometry(.32,.045,12,32,Math.PI),M(CFG.deep||"#134e3a",{roughness:.4}));h.position.set(x,.95,0);bag.add(h)}
  const lab=new T.Mesh(new T.BoxGeometry(.9,.5,.02),M("#fff8ec"));lab.position.set(0,.1,.36);bag.add(lab);bag.rotation.set(.1,-.4,.05);add(bag);
  const gift=(c,s,x,y,z)=>{const g=new T.Group();g.add(new T.Mesh(new T.BoxGeometry(s,s,s),M(c,{roughness:.35,clearcoat:.8})));const r1=new T.Mesh(new T.BoxGeometry(s*1.02,s*1.02,s*.16),M("#fff1c9",{metalness:.3,roughness:.3}));const r2=r1.clone();r2.rotation.y=Math.PI/2;g.add(r1,r2);const bw=new T.Mesh(new T.TorusKnotGeometry(s*.12,s*.04,48,8,2,3),M("#fff1c9"));bw.position.y=s*.56;g.add(bw);g.position.set(x,y,z);g.rotation.set(rnd(0,1),rnd(0,1),0);return add(g,1)};
  gift(CFG.pop||"#ffd166",.8,2,1.3,-.3);gift("#ef476f",.6,-2.1,-1.3,.5);gift(CFG.deep||"#134e3a",.5,-2.2,1.5,-.5);gift("#06d6a0",.45,2.2,-1.4,.6)}
 };
 (B[CFG.model]||B.pizza)();
 const bx=new T.Box3().setFromObject(I),sp=bx.getBoundingSphere(new T.Sphere());I.position.sub(sp.center);const rad=sp.radius*1.08;
 let lift=0;const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;const f=w<600?.7:.5,tn=Math.tan(T.MathUtils.degToRad(cam.fov/2));const d=rad/(f*tn*Math.min(1,cam.aspect));cam.position.set(0,0,d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();lift=d*tn*(w<600?.16:.12)};resize();addEventListener("resize",resize);
 let mx=0,my=0,vis=false,prog=0,t0=performance.now();addEventListener("pointermove",e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
 new IntersectionObserver(e=>{vis=e[0].isIntersecting;host.classList.toggle("on",vis)}).observe(host);
 const st=$(".statement");if(window.ScrollTrigger&&st)ScrollTrigger.create({trigger:st,start:"top bottom",end:"+=220%",onUpdate:s=>prog=s.progress});
 const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
 (function loop(now){requestAnimationFrame(loop);if(!vis)return;const t=(now-t0)/1000,k=ease(prog*1.6);
  G.scale.setScalar(.7+.3*k);G.rotation.y+=((Math.sin(prog*Math.PI*2)*.55+Math.sin(t*.4)*.15+mx*.5)-G.rotation.y)*.08;if(CFG.model==="pizza"&&I.children[0])I.children[0].rotation.y=prog*Math.PI*2+t*.2;G.rotation.x+=((.12+my*.25)-G.rotation.x)*.06;G.position.y=lift+Math.sin(t*.9)*.05*rad;
  I.children.forEach(c=>{if(c.userData.spin)c.rotation.y=t*.8});
 R.render(S,cam)})(t0);
}
})();
