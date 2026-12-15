import * as T from "three";
import { GroundedSkybox } from "three/addons/objects/GroundedSkybox.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/* Photoreal boutique hotel on a real beach panorama (Poly Haven, CC0).
   Real PBR materials, glass with real room photos behind it, soft sun shadows, AO.
   Pick a room type: its rooms light up. Scroll: golden hour -> blue hour. */
const host = document.getElementById("hotel3d");
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SMALL = matchMedia("(max-width: 900px)").matches;
let started = false;
if (host) {
  const lazy = new IntersectionObserver(es => { if (es[0].isIntersecting && !started) { started = true; lazy.disconnect(); start().catch(e => { console.warn(e); host.classList.add("nogl"); }); } }, { rootMargin: "1200px" });
  lazy.observe(host);
}

async function start() {
  const R = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  R.outputColorSpace = T.SRGBColorSpace;
  R.toneMapping = T.NeutralToneMapping;
  R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.domElement.style.opacity = "0"; R.domElement.style.transition = "opacity 1.2s ease";
  host.prepend(R.domElement);

  const S = new T.Scene();
  const cam = new T.PerspectiveCamera(30, 1, 0.5, 2000);
  const TL = new T.TextureLoader();
  const tex = (u, srgb = false, rep = 1) => new Promise(res => TL.load(u, t => { if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = R.capabilities.getMaxAnisotropy(); res(t); }));

  /* ---------- real sky + ground: ground-projected beach panorama ---------- */
  const ENV_ROT = -3.5;
  const sky = await tex("../hotel/3d/sky.jpg", true);
  sky.mapping = T.EquirectangularReflectionMapping; sky.wrapS = T.ClampToEdgeWrapping; sky.wrapT = T.ClampToEdgeWrapping;
  const pm = new T.PMREMGenerator(R);
  const envRT = pm.fromEquirectangular(sky);
  S.environment = envRT.texture;
  S.environmentRotation.y = ENV_ROT;
  const ground = new GroundedSkybox(sky, 22, 900, 160);
  ground.position.y = 22 - .02; ground.rotation.y = ENV_ROT; S.add(ground);
  const skyMat = ground.material;

  /* sun matches the sun in the photo (u≈0.6 on the horizon), lifted a little for readable shadows */
  const sunDir = new T.Vector3(Math.cos(.628), 0, Math.sin(.628)).applyAxisAngle(new T.Vector3(0, 1, 0), ENV_ROT);
  sunDir.y = .12; sunDir.normalize();
  const rim = new T.DirectionalLight(0xffb27a, 2.2); rim.position.copy(sunDir).multiplyScalar(80); S.add(rim);
  // key light: low warm golden-hour light raking the facade from the front-left (like a real dusk shoot)
  const keyDir = new T.Vector3(-.75, .32, .62).normalize();
  const sun = new T.DirectionalLight(0xffc48f, 3.2);
  sun.position.copy(keyDir).multiplyScalar(80); sun.castShadow = true;
  sun.shadow.mapSize.set(SMALL ? 2048 : 4096, SMALL ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -30, near: 10, far: 200 });
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  S.add(sun);

  /* ---------- PBR materials (Poly Haven CC0 textures) ---------- */
  const pbr = async (name, extra = {}) => {
    const [d, n, a] = await Promise.all([tex(`../hotel/3d/tex/${name}_diff.jpg`, true), tex(`../hotel/3d/tex/${name}_nor.jpg`), tex(`../hotel/3d/tex/${name}_arm.jpg`)]);
    return new T.MeshStandardMaterial({ map: d, normalMap: n, aoMap: a, roughnessMap: a, metalnessMap: a, metalness: 1, ...extra });
  };
  const [stucco, paving, tiles, wood] = await Promise.all([
    pbr("white_stucco_02", { color: 0xfff2e2, normalScale: new T.Vector2(.6, .6) }),
    pbr("rectangular_paving", { color: 0xf3e8d8 }),
    pbr("blue_floor_tiles_01"),
    pbr("brown_planks_05", { color: 0xd9b48c }),
  ]);
  // world-scale UVs: one texture tile per s metres
  const uvScale = (g, s) => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); let u, v; if (ay > .5) { u = p.getX(i); v = p.getZ(i); } else if (ax > .5) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); } uv.setXY(i, u / s, v / s); } return g; };
  const glass = new T.MeshPhysicalMaterial({ color: 0xdfeff2, metalness: 0, roughness: .03, transparent: true, opacity: .32, envMapIntensity: 1.6, ior: 1.5 });
  const alu = new T.MeshStandardMaterial({ color: 0x3a3d40, metalness: .85, roughness: .32 });
  const steel = new T.MeshStandardMaterial({ color: 0xc9ccce, metalness: 1, roughness: .25 });
  const fabric = new T.MeshStandardMaterial({ color: 0xf2ede4, roughness: .95, side: T.DoubleSide });
  const cushion = new T.MeshStandardMaterial({ color: 0xf6f3ee, roughness: .9 });
  const shadowCatcher = new T.ShadowMaterial({ opacity: .42 });

  const add = (geo, mat, x, y, z, p = S, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; p.add(m); return m; };
  const box = (w, h, d, s = 3) => uvScale(new T.BoxGeometry(w, h, d), s);

  /* ---------- site: terrace, pool ---------- */
  const sc = add(new T.PlaneGeometry(400, 400), shadowCatcher, 0, .01, 0, S, false); sc.rotation.x = -Math.PI / 2;
  const PW = 16, PD = 5.2, px = -2, pz = 8.2;
  const x0 = px - PW / 2 - .4, x1 = px + PW / 2 + .4, z0 = pz - PD / 2 - .4, z1 = pz + PD / 2 + .4;
  for (const [w, d, x, z] of [[40, z0 + 1, 0, (z0 - 1) / 2], [40, 17 - z1, 0, (17 + z1) / 2], [x0 + 20, z1 - z0, (x0 - 20) / 2, pz], [20 - x1, z1 - z0, (20 + x1) / 2, pz]])
    add(box(w, .3, d, 4), paving, x, .15, z, S, false);
  add(box(40.4, .34, .4), stucco, 0, .17, 17.1);
  add(box(PW, .05, PD, 1.2), tiles, px, -1.2, pz, S, false);
  add(box(PW, 1.4, .1, 1.2), tiles, px, -.55, pz - PD / 2, S, false);
  add(box(PW, 1.4, .1, 1.2), tiles, px, -.55, pz + PD / 2, S, false);
  add(box(.1, 1.4, PD, 1.2), tiles, px - PW / 2, -.55, pz, S, false);
  add(box(.1, 1.4, PD, 1.2), tiles, px + PW / 2, -.55, pz, S, false);
  for (const [w, d, x, z] of [[PW + .8, .4, px, pz - PD / 2 - .2], [PW + .8, .4, px, pz + PD / 2 + .2], [.4, PD, px - PW / 2 - .2, pz], [.4, PD, px + PW / 2 + .2, pz]]) add(box(w, .08, d, 2), paving, x, .34, z);
  // water: animated normal map from canvas noise
  const wc = document.createElement("canvas"); wc.width = wc.height = 256; const wg = wc.getContext("2d"); const idt = wg.createImageData(256, 256);
  const hgt = (x, y) => Math.sin(x * .098) * Math.cos(y * .074) + Math.sin((x + y) * .049) * .7 + Math.sin(x * .2 - y * .13) * .3;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1); const i = (y * 256 + x) * 4; idt.data[i] = 128 + dx * 60; idt.data[i + 1] = 128 + dy * 60; idt.data[i + 2] = 255; idt.data[i + 3] = 255; }
  wg.putImageData(idt, 0, 0);
  const wn = new T.CanvasTexture(wc); wn.wrapS = wn.wrapT = T.RepeatWrapping; wn.repeat.set(3, 1);
  const water = new T.MeshPhysicalMaterial({ color: 0x9fe6df, metalness: 0, roughness: .03, transmission: 1, thickness: 1.2, ior: 1.33, normalMap: wn, normalScale: new T.Vector2(.35, .35), attenuationColor: new T.Color(0x2fb3b0), attenuationDistance: 2.2, envMapIntensity: 1.2 });
  const wtr = add(new T.PlaneGeometry(PW, PD), water, px, .22, pz, S, false); wtr.rotation.x = -Math.PI / 2;
  const poolGlow = new T.PointLight(0x7fe3d2, 0, 16, 1.5); poolGlow.position.set(px, -.6, pz); S.add(poolGlow);
  tiles.emissive = new T.Color(0x56d6d0); tiles.emissiveIntensity = 0;

  /* ---------- the building (metres) ---------- */
  const B = new T.Group(); S.add(B);
  const BAYS = 6, BW = 4, W = BAYS * BW, D = 13, GF = 4.2, FH = 3.3, FLOORS = 3;
  const roomY = f => GF + (f - 1) * FH;
  const roofY = GF + FLOORS * FH;
  add(box(W, GF, .3), stucco, 0, GF / 2, -D, B);
  add(box(.5, roofY + .4, D + .2), stucco, -W / 2 - .25, (roofY + .4) / 2, -D / 2, B);
  add(box(.5, roofY + .4, D + .2), stucco, W / 2 + .25, (roofY + .4) / 2, -D / 2, B);
  add(box(W, .3, 3, 2), wood, 0, GF - .15, -1.3, B);
  const lobbyImg = await tex("../hotel/images/suite-living-s.webp", true);
  lobbyImg.wrapS = lobbyImg.wrapT = T.ClampToEdgeWrapping;
  const lobbyMat = new T.MeshStandardMaterial({ map: lobbyImg, emissiveMap: lobbyImg, emissive: 0xffffff, emissiveIntensity: .35, roughness: .9 });
  for (let i = 0; i < 3; i++) add(new T.PlaneGeometry(W / 3, GF - .4), lobbyMat, -W / 3 + i * W / 3, (GF - .4) / 2, -6.4, B, false);
  add(box(W, GF - .3, .04), glass, 0, (GF - .3) / 2, -2.8, B, false);
  for (let i = 0; i <= 8; i++) add(box(.08, GF - .3, .12), alu, -W / 2 + i * W / 8, (GF - .3) / 2, -2.8, B);
  for (let i = 1; i < BAYS; i++) add(box(.45, GF, .45, 2), stucco, -W / 2 + i * BW, GF / 2, -.3, B);

  const roomPhotos = ["room-sea", "suite-balcony", "suite-teal", "room-family", "room-curtains", "bath-warm"];
  const photoTex = await Promise.all(roomPhotos.map(n => tex(`../hotel/images/${n}-s.webp`, true)));
  photoTex.forEach(t => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; });
  const roomBoxMat = new T.MeshStandardMaterial({ color: 0x5a4a3c, roughness: 1, side: T.BackSide });
  const typeOf = (f, b) => (b === 0 || b === BAYS - 1) ? (f === 3 ? "spa" : "family") : f === 3 ? "spa" : f === 2 ? "suite" : "sea";
  const rooms = [];
  const loader = new GLTFLoader();
  const gl = u => new Promise((res, rej) => loader.load(u, g => res(g.scene), undefined, rej));
  const [plant, shrub, tableSet] = await Promise.all([gl("../hotel/3d/models/potted_plant_02/potted_plant_02.gltf.json"), gl("../hotel/3d/models/shrub_01/shrub_01.gltf.json"), gl("../hotel/3d/models/outdoor_table_chair_set_01/outdoor_table_chair_set_01.gltf.json")]);
  const place = (src, x, y, z, s = 1, ry = 0, p = B) => { const o = src.clone(); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); p.add(o); return o; };

  for (let f = 1; f <= FLOORS + 1; f++) {
    const y = roomY(f);
    const top = f === FLOORS + 1;
    add(box(W + .4, .32, D + (top ? 0 : 2.2), 3), stucco, 0, y - .16, -D / 2 + (top ? 0 : 1.1), B);
    if (top) break;
    for (let b = 0; b < BAYS; b++) {
      const x = -W / 2 + BW * (b + .5);
      add(box(.28, FH - .32, 2.4, 3), stucco, -W / 2 + BW * b + (b === 0 ? .14 : 0), y + (FH - .32) / 2, 1, B);
      if (b === BAYS - 1) add(box(.28, FH - .32, 2.4, 3), stucco, W / 2 - .14, y + (FH - .32) / 2, 1, B);
      add(box(.35, FH - .32, .3), stucco, x - BW / 2 + .175, y + (FH - .32) / 2, -.15, B);
      add(box(.35, FH - .32, .3), stucco, x + BW / 2 - .175, y + (FH - .32) / 2, -.15, B);
      add(box(BW, .45, .3), stucco, x, y + FH - .32 - .225, -.15, B);
      const ow = BW - .7, oh = FH - .32 - .45;
      const rb = add(new T.BoxGeometry(ow + .2, oh + .1, 3.2), roomBoxMat, x, y + oh / 2, -1.9, B, false);
      const t = typeOf(f, b);
      const ph = photoTex[(b + f * 2) % photoTex.length];
      const im = new T.MeshStandardMaterial({ map: ph, emissiveMap: ph, emissive: new T.Color(0xffffff), emissiveIntensity: .12, roughness: .9 });
      add(new T.PlaneGeometry(ow + .2, (ow + .2) * .66), im, x, y + oh * .5, -3.45, B, false);
      add(box(ow, oh, .03), glass, x, y + oh / 2, -.25, B, false);
      add(box(ow, .07, .1), alu, x, y + oh - .035, -.25, B); add(box(ow, .07, .1), alu, x, y + .035, -.25, B);
      add(box(.07, oh, .1), alu, x, y + oh / 2, -.25, B); add(box(.07, oh, .1), alu, x - ow / 2, y + oh / 2, -.25, B); add(box(.07, oh, .1), alu, x + ow / 2, y + oh / 2, -.25, B);
      add(box(BW - .3, 1.05, .025), glass, x, y + .55, 2.05, B, false);
      add(new T.CylinderGeometry(.03, .03, BW - .3, 10).rotateZ(Math.PI / 2), steel, x, y + 1.1, 2.05, B);
      const strip = new T.MeshBasicMaterial({ color: 0x7fe3d2, transparent: true, opacity: 0 });
      add(new T.BoxGeometry(BW - .4, .05, .05), strip, x, y - .3, 2.2, B, false);
      if ((f + b) % 2 === 0) place(tableSet, x - .6, y, 1.1, 1, Math.PI / 2 + .2);
      if ((f + b) % 3 === 1) place(plant, x + 1.3, y, 1.5, 2.2);
      const light = new T.PointLight(0xffc489, 0, 6, 2); light.position.set(x, y + oh * .7, -1.2); B.add(light);
      rooms.push({ type: t, no: f * 100 + b + 1, im, strip, light, glassMesh: rb, sel: 0, base: .25 + ((f * 7 + b * 3) % 5) * .15 });
    }
  }
  // roof: penthouse volume + wooden pergola
  add(box(13, 3.2, 9, 3), stucco, -5.5, roofY + 1.6, -D / 2 - 1.2, B);
  const phIm = new T.MeshStandardMaterial({ map: photoTex[1], emissiveMap: photoTex[1], emissive: 0xffffff, emissiveIntensity: .12, roughness: .9 });
  const phBox = add(new T.BoxGeometry(11.2, 2.4, 3), roomBoxMat, -5.5, roofY + 1.3, -3.5, B, false);
  add(new T.PlaneGeometry(11.2, 2.4), phIm, -5.5, roofY + 1.3, -4.95, B, false);
  add(box(11.4, 2.5, .03), glass, -5.5, roofY + 1.3, -2.05, B, false);
  for (let i = 0; i <= 6; i++) add(box(.07, 2.5, .1), alu, -11.2 + i * 1.9, roofY + 1.3, -2.05, B);
  const phLight = new T.PointLight(0xffc489, 0, 9, 2); phLight.position.set(-5.5, roofY + 2, -3); B.add(phLight);
  const phStrip = new T.MeshBasicMaterial({ color: 0x7fe3d2, transparent: true, opacity: 0 });
  add(new T.BoxGeometry(11, .05, .05), phStrip, -5.5, roofY + .05, -1.95, B, false);
  rooms.push({ type: "ph", no: 501, im: phIm, strip: phStrip, light: phLight, glassMesh: phBox, sel: 0, base: .5 });
  for (let i = 0; i < 14; i++) add(box(.12, .18, 5.2, 2), wood, 2.5 + i * .62, roofY + 2.8, -3.8, B);
  for (const [x, z] of [[2.4, -1.4], [10.6, -1.4], [2.4, -6.2], [10.6, -6.2]]) add(box(.18, 2.8, .18, 2), wood, x, roofY + 1.4, z, B);
  for (const x of [3.5, 6.5, 9.5]) place(tableSet, x, roofY, -3.6, 1, Math.PI / 2);
  add(box(W + .4, 1.05, .03), glass, 0, roofY + .55, -.05, B, false);
  add(new T.CylinderGeometry(.03, .03, W + .4, 10).rotateZ(Math.PI / 2), steel, 0, roofY + 1.08, -.05, B);
  for (let i = 0; i < 7; i++) { const x = -11 + i * 3.6; add(box(2.2, .5, .9, 2), stucco, x, .55, .4, S); place(shrub, x - .5, .8, .4, 2.6, i, S); place(shrub, x + .45, .8, .45, 2.2, i * 2, S); }

  /* ---------- sunbeds & parasols ---------- */
  const bedFrame = new RoundedBoxGeometry(.75, .12, 2, 2, .03), bedPad = new RoundedBoxGeometry(.7, .1, 1.45, 3, .045), bedBack = new RoundedBoxGeometry(.7, .09, .62, 3, .04);
  for (let i = 0; i < 7; i++) {
    const x = -12 + i * 3.4, z = 13.2;
    for (const dx of [-.55, .55]) {
      const g = new T.Group(); g.position.set(x + dx, .3, z); S.add(g);
      add(bedFrame, wood, 0, .28, 0, g); add(bedPad, cushion, 0, .39, .2, g);
      const bk = add(bedBack, cushion, 0, .55, -.72, g); bk.rotation.x = .6;
      for (const [lx, lz] of [[-.32, -.9], [.32, -.9], [-.32, .9], [.32, .9]]) add(new T.BoxGeometry(.05, .26, .05), wood, lx, .13, lz, g);
    }
    if (i % 2 === 0) {
      add(new T.CylinderGeometry(.035, .035, 2.5, 10), wood, x, 1.55, z - .3);
      add(new T.ConeGeometry(1.45, .5, 24, 1, true), fabric, x, 2.75, z - .3);
    }
  }
  const lantern = new T.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc98f, emissiveIntensity: 0, roughness: .5 });
  for (let i = 0; i < 9; i++) add(new T.CylinderGeometry(.09, .09, .6, 12), lantern, -16 + i * 4, .6, 16.4);

  /* ---------- post-processing ---------- */
  const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(R, rt);
  comp.addPass(new RenderPass(S, cam));
  comp.addPass(new UnrealBloomPass(new T.Vector2(1, 1), .22, .5, .92));
  comp.addPass(new OutputPass());

  /* ---------- camera rig ---------- */
  const tgt = new T.Vector3(0, 6.5, 0);
  const st = { yaw: .5, pitch: .1, dist: 62, yawT: .5, pitchT: .1, distT: 62, p: .5, t: 0, tT: 0 };
  const lerp = (a, b, k) => a + (b - a) * k;
  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); comp.setSize(w, h); cam.aspect = w / h;
    cam.fov = w / h < .9 ? 46 : 30; cam.updateProjectionMatrix();
    st.distT = w / h < .9 ? 50 : 62; st.look = w / h < .9 ? 1.2 : 0;
  }
  new ResizeObserver(size).observe(host); size();

  let drag = null, moved = 0;
  host.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, yaw: st.yawT, pitch: st.pitchT }; moved = 0; host.setPointerCapture(e.pointerId); });
  host.addEventListener("pointermove", e => {
    if (!drag) { hover(e); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    st.yawT = T.MathUtils.clamp(drag.yaw - dx * .005, -1.25, 1.25);
    st.pitchT = T.MathUtils.clamp(drag.pitch + dy * .003, .03, .5);
    kick();
  });
  host.addEventListener("pointerup", e => { if (drag && moved < 6) pick(e); drag = null; });
  host.addEventListener("pointercancel", () => drag = null);
  const ray = new T.Raycaster(), ptr = new T.Vector2();
  const targets = rooms.map(r => (r.glassMesh.userData.room = r, r.glassMesh));
  const hit = e => { const r = host.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, cam); return ray.intersectObjects(targets, false)[0]; };
  function hover(e) { if (e.pointerType !== "mouse") return; host.style.cursor = hit(e) ? "pointer" : ""; }
  function pick(e) { const h = hit(e); if (!h) return; const u = h.object.userData.room; select(u.type, u.no); document.dispatchEvent(new CustomEvent("hotelroom", { detail: { type: u.type, no: u.no } })); }

  let selType = "suite", selNo = null;
  function select(type, no = null) { selType = type; selNo = no; kick(); }
  window.hotelSelect = t => select(t);
  window.hotelSnap = () => { st.t = st.tT; st.yaw = st.yawT + (st.p - .5) * .3; kick(); };
  window.hotelProgress = p => { st.p = p; st.tT = T.MathUtils.clamp((p - .56) / .3, 0, 1); kick(); };

  /* ---------- loop ---------- */
  let vis = true, raf = 0, last = performance.now();
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: "100px" }).observe(host);
  function kick() { if (!raf && vis) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  const clock = document.getElementById("clock"); let lastClock = "";
  const day = new T.Color(0xffffff), dusk = new T.Color(0x35406a);
  let first = true;
  function loop(now) {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = RM ? 1 : 1 - Math.pow(.002, dt);
    st.t = lerp(st.t, st.tT, RM ? 1 : 1 - Math.pow(.03, dt));
    const t = st.t;
    const yawS = RM ? 0 : (st.p - .5) * .3;
    st.yaw = lerp(st.yaw, st.yawT + yawS, k); st.pitch = lerp(st.pitch, st.pitchT, k); st.dist = lerp(st.dist, st.distT, k);
    cam.position.set(tgt.x + Math.sin(st.yaw) * Math.cos(st.pitch) * st.dist, tgt.y + Math.sin(st.pitch) * st.dist, tgt.z + 6 + Math.cos(st.yaw) * Math.cos(st.pitch) * st.dist);
    cam.lookAt(tgt.x, tgt.y - .5 + (st.look || 0), tgt.z + 3);
    wn.offset.x += dt * .02; wn.offset.y += dt * .013;
    skyMat.color.copy(day).lerp(dusk, t);
    S.environmentIntensity = lerp(1.25, .3, t);
    sun.intensity = lerp(3.2, 0, Math.min(1, t * 1.6)); rim.intensity = lerp(2.2, 0, Math.min(1, t * 1.4));
    shadowCatcher.opacity = lerp(.42, .12, t);
    R.toneMappingExposure = lerp(1.0, 1.15, t);
    tiles.emissiveIntensity = lerp(0, .9, t); poolGlow.intensity = lerp(0, 60, t);
    lantern.emissiveIntensity = lerp(.1, 4, t);
    lobbyMat.emissiveIntensity = lerp(.35, 1.4, t);
    const pulse = RM ? 1 : .85 + Math.sin(now * .003) * .15;
    let moving = false;
    for (const r of rooms) {
      const on = r.type === selType && (selNo == null || selNo === r.no) ? 1 : 0;
      r.sel = lerp(r.sel, on, RM ? 1 : 1 - Math.pow(.004, dt)); if (Math.abs(r.sel - on) > .01) moving = true;
      const lit = lerp(r.base * .4, r.base * 2.2, t);
      r.im.emissiveIntensity = lit * (1 - r.sel) + r.sel * lerp(.9, 2.6, t);
      r.light.intensity = (lit * 4) * (1 - r.sel) + r.sel * lerp(6, 18, t);
      r.strip.opacity = r.sel * pulse;
    }
    comp.render();
    if (first) { first = false; R.domElement.style.opacity = "1"; }
    const mins = Math.round(lerp(18 * 60 + 20, 20 * 60 + 5, t)), lbl = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")} · ${t < .4 ? "Sunset" : "Blue hour"}`;
    if (lbl !== lastClock && clock) { clock.textContent = lbl; lastClock = lbl; }
    const settling = Math.abs(st.yaw - (st.yawT + yawS)) > .0005 || Math.abs(st.pitch - st.pitchT) > .0005 || Math.abs(st.t - st.tT) > .001 || moving;
    if (vis && (settling || !RM)) raf = requestAnimationFrame(loop);
  }
  kick();
}
