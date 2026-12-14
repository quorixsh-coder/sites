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
addEventListener("load",()=>{gs()});

/* ---------------- 3D ---------------- */
})();
