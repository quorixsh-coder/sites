import * as T from "three";
import {GLTFLoader} from "./vendor/jsm/loaders/GLTFLoader.js";
import {RGBELoader} from "./vendor/jsm/loaders/RGBELoader.js";

/* One real object: a CC0 vintage microscope (Poly Haven), turned by scroll + pointer. */
const host=document.getElementById("micro3d");
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(host){try{start()}catch(e){host.classList.add("nogl")}}

function start(){
  const R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputColorSpace=T.SRGBColorSpace;
  R.toneMapping=T.AgXToneMapping??T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;
  R.shadowMap.enabled=true;R.shadowMap.type=T.VSMShadowMap;
  host.append(R.domElement);
  const S=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.01,100);
  const key=new T.DirectionalLight(0xfff4e6,2.4);key.position.set(-3,6,4);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=12;key.shadow.blurSamples=20;key.shadow.bias=-.0004;S.add(key);
  const rim=new T.DirectionalLight(0xcfe0ff,1.1);rim.position.set(4,3,-5);S.add(rim);
  new RGBELoader().load("3d/studio.hdr",h=>{const pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(h).texture;S.environmentIntensity=1.1;h.dispose()});
  const G=new T.Group();S.add(G);
  let radius=1;
  new GLTFLoader().load("3d/microscope.glb",g=>{
    const m=g.scene;const box=new T.Box3().setFromObject(m),c=box.getCenter(new T.Vector3());
    m.position.sub(c);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.envMapIntensity=1.2;if(o.material.map)o.material.map.anisotropy=R.capabilities.getMaxAnisotropy()}}});G.add(m);
    radius=box.getBoundingSphere(new T.Sphere()).radius;
    const sz=box.getSize(new T.Vector3());
    // soft contact shadow on an invisible floor, like a product photo
    const floor=new T.Mesh(new T.PlaneGeometry(radius*8,radius*8),new T.ShadowMaterial({opacity:.45}));floor.rotation.x=-Math.PI/2;floor.position.y=-sz.y/2-.0005;floor.receiveShadow=true;S.add(floor);
    const sc=key.shadow.camera,e=radius*1.6;sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.near=.01;sc.far=radius*20;key.position.set(-radius*3,radius*6,radius*4);sc.updateProjectionMatrix();
    fit();host.classList.add("ready");
  },undefined,()=>host.classList.add("nogl"));

  function fit(){
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    R.setSize(w,h,false);cam.aspect=w/h;
    // distance so the bounding sphere fits both vertical and horizontal FOV with margin
    const vf=T.MathUtils.degToRad(cam.fov)/2,hf=Math.atan(Math.tan(vf)*cam.aspect);
    const d=radius*1.18/Math.sin(Math.min(vf,hf));
    cam.position.set(0,radius*.25,d);cam.lookAt(0,0,0);cam.near=d/50;cam.far=d*4;cam.updateProjectionMatrix();
  }
  new ResizeObserver(fit).observe(host);

  let px=0,py=0,sp=0,vis=true;
  host.closest("section").addEventListener("pointermove",e=>{const r=host.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5});
  new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(host);
  const sec=host.closest("section");
  const t0=performance.now();
  (function loop(){
    requestAnimationFrame(loop);if(!vis)return;
    const r=sec.getBoundingClientRect(),p=Math.min(1,Math.max(0,1-(r.bottom)/(r.height+innerHeight)));
    sp+=((RM?0:p*Math.PI*1.6)-sp)*.08;
    const t=(performance.now()-t0)/1000;
    G.rotation.y=-.6+sp+(RM?0:Math.sin(t*.4)*.06)+px*.35;
    G.rotation.x=0;
    
    R.render(S,cam);
  })();
}
