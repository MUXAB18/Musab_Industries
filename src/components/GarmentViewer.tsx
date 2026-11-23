"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";

const MODEL = "/models/tshirt-real.glb";
const TARGET_WIDTH = 3.5; // world units across the sleeves
const TARGET_HEIGHT = 3.0; // and the most the shirt may be tall

/* ---------- prints (decals) painted on a transparent canvas ---------- */
const imgCache = new Map<string, HTMLImageElement>();
function loadImg(src: string, done: () => void) {
  let im = imgCache.get(src);
  if (!im) { im = new Image(); im.src = src; imgCache.set(src, im); }
  if (!im.complete) im.addEventListener("load", done, { once: true });
  return im;
}
const lum = (hex: string) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };

type Decal = { back: boolean; x: number; y: number; w: number; h: number; draw: (g: Ctx) => void };
type Ctx = { ctx: CanvasRenderingContext2D; W: number; H: number; ink: string; light: boolean; logo: (cx: number, cy: number, w: number) => void; text: (s: string, cx: number, cy: number, size: number, col?: string, weight?: number, sp?: number) => void };

/* x: -1..1 across the body, y: 0..1 up the body (0 hem, 1 shoulder). w/h in body widths. */
function decalsFor(kind: number): Decal[] {
  if (kind === 0) return [
    { back: false, x: 0, y: 0.62, w: 0.62, h: 0.62, draw: (g) => { g.logo(0.5, 0.4, 0.8); g.text("MUSAB", 0.5, 0.86, 0.16, g.ink, 800, 0.03); } },
    { back: true, x: 0, y: 0.72, w: 0.82, h: 0.36, draw: (g) => { g.text("MUSAB", 0.5, 0.42, 0.22, g.ink, 900, 0.04); g.text("INDUSTRIES", 0.5, 0.82, 0.12, g.ink, 600, 0.12); } },
  ];
  if (kind === 1) return [
    { back: false, x: 0.5, y: 0.7, w: 0.26, h: 0.2, draw: (g) => { g.logo(0.5, 0.5, 0.95); } },
    { back: true, x: 0, y: 0.82, w: 0.7, h: 0.1, draw: (g) => { g.text("MUSAB INDUSTRIES", 0.5, 0.5, 0.062, g.ink, 700, 0.1); } },
  ];
  if (kind === 2) return [
    { back: false, x: 0, y: 0.6, w: 0.62, h: 0.8, draw: (g) => { g.logo(0.5, 0.2, 0.52); g.text("10", 0.5, 0.68, 0.5, g.ink, 900, 0.02); } },
    { back: true, x: 0, y: 0.62, w: 0.9, h: 0.96, draw: (g) => { g.text("MUSAB", 0.5, 0.1, 0.09, g.ink, 800, 0.2); g.text("10", 0.5, 0.58, 0.72, g.ink, 900, 0.04); } },
  ];
  return [
    { back: false, x: 0, y: 0.64, w: 0.62, h: 0.42, draw: (g) => {
      const col = g.light ? "rgba(10,27,54,.6)" : "rgba(255,255,255,.7)";
      g.ctx.save(); g.ctx.strokeStyle = g.light ? "rgba(10,27,54,.5)" : "rgba(255,255,255,.6)"; g.ctx.lineWidth = g.W * 0.012; g.ctx.setLineDash([g.W * 0.05, g.W * 0.035]);
      g.ctx.strokeRect(g.W * 0.03, g.H * 0.04, g.W * 0.94, g.H * 0.92); g.ctx.restore();
      g.text("YOUR LOGO", 0.5, 0.42, 0.12, col, 800, 0.1); g.text("HERE", 0.5, 0.62, 0.12, col, 800, 0.1); } },
    { back: true, x: 0, y: 0.86, w: 0.34, h: 0.12, draw: (g) => { g.ctx.fillStyle = "#fff"; g.ctx.fillRect(0, 0, g.W, g.H); g.text("YOUR LABEL", 0.5, 0.5, 0.115, "#0a1b36", 800, 0.08); } },
  ];
}

function decalTexture(d: Decal, hex: string, onImg: () => void) {
  const W = 640, H = Math.max(64, Math.round(W * (d.h / d.w)));
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const light = lum(hex) > 0.5, ink = light ? "#0a1b36" : "#ffffff";
  const g: Ctx = {
    ctx, W, H, ink, light,
    logo: (cx, cy, w) => {
      const im = loadImg(light ? "/logo-icon-navy.png" : "/logo-mark.png", onImg);
      if (im.complete && im.naturalWidth) { const pw = w * W, ph = pw * (im.naturalHeight / im.naturalWidth); ctx.drawImage(im, cx * W - pw / 2, cy * H - ph / 2, pw, ph); }
    },
    text: (s, cx, cy, size, col = ink, weight = 800, sp = 0) => {
      ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `${weight} ${Math.round(size * W)}px Montserrat, Arial, sans-serif`;
      (ctx as unknown as { letterSpacing: string }).letterSpacing = `${Math.round(sp * size * W)}px`;
      ctx.fillText(s, cx * W, cy * H);
    },
  };
  d.draw(g);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function tagTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 380;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f4efe2"; x.fillRect(0, 0, 256, 380);
  x.fillStyle = "#0a1b36"; x.fillRect(0, 0, 256, 70);
  x.fillStyle = "#c9a24b"; x.beginPath(); x.arc(128, 38, 12, 0, 7); x.fill();
  x.fillStyle = "#0a1b36"; x.textAlign = "center"; x.font = "800 30px Montserrat, Arial, sans-serif";
  x.fillText("YOUR", 128, 150); x.fillText("LABEL", 128, 190);
  x.font = "600 17px Montserrat, Arial, sans-serif"; x.fillStyle = "#4a5568";
  x.fillText("Made by", 128, 260); x.fillText("Musab Industries", 128, 284);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function ellipseShadow() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const x = c.getContext("2d")!; x.translate(128, 64); x.scale(1, 0.5);
  const g = x.createRadialGradient(0, 0, 2, 0, 0, 62);
  g.addColorStop(0, "rgba(10,27,54,.3)"); g.addColorStop(0.6, "rgba(10,27,54,.1)"); g.addColorStop(1, "rgba(10,27,54,0)");
  x.fillStyle = g; x.fillRect(-128, -128, 256, 256);
  return new THREE.CanvasTexture(c);
}

type Handle = { setGarment: (kind: number, hex: string) => void; setView: (a: number) => void };

export default function GarmentViewer({ kind, color, view = 0 }: { kind: number; color: string; view?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Handle | null>(null);
  const first = useRef({ kind, color, view });

  useEffect(() => {
    const el = host.current; if (!el) return;
    let disposed = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.6;
    const key = new THREE.DirectionalLight(0xfff3e0, 2.2); key.position.set(3, 4, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xbcd2ff, 1.0); rim.position.set(-4, 2, -3); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd9cfba, 0.5));

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0.1, 7.2);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = 0.07;
    controls.minPolarAngle = Math.PI / 2 - 0.55; controls.maxPolarAngle = Math.PI / 2 + 0.45;
    controls.autoRotate = false; controls.rotateSpeed = 0.9;
    renderer.domElement.style.touchAction = "pan-y";
    let resume: ReturnType<typeof setTimeout> | undefined;
    let sway = reduce ? 0 : 1, swayTarget = sway;
    controls.addEventListener("start", () => { swayTarget = 0; renderer.domElement.style.cursor = "grabbing"; clearTimeout(resume); });
    controls.addEventListener("end", () => { renderer.domElement.style.cursor = "grab"; if (!reduce) resume = setTimeout(() => { swayTarget = 1; }, 3200); });

    const shadowMat = new THREE.MeshBasicMaterial({ map: ellipseShadow(), transparent: true, depthWrite: false });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), shadowMat);
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.62; scene.add(shadow);

    const group = new THREE.Group(); scene.add(group);
    const garment = new THREE.Group(); group.add(garment);

    // --- the t-shirt model ---
    let model: THREE.Object3D | null = null;
    let body: THREE.Mesh | null = null;
    let bodyBox = new THREE.Box3();
    const tintable: THREE.MeshPhysicalMaterial[] = [];
    const interior: THREE.MeshPhysicalMaterial[] = [];
    let extras: { dispose: () => void }[] = [];
    let extraObjs: THREE.Object3D[] = [];
    let tag: THREE.Group | null = null;
    let cur = { kind: -1, hex: "" };
    let want = { kind: first.current.kind, hex: first.current.color };

    const clearExtras = () => {
      extraObjs.forEach((o) => garment.remove(o)); extraObjs = [];
      extras.forEach((e) => e.dispose()); extras = []; tag = null;
    };

    const build = (k: number, hex: string) => {
      if (!model || !body) return;
      clearExtras();
      const c = new THREE.Color(hex);
      const sheen = c.clone().lerp(new THREE.Color("#ffffff"), 0.4);
      tintable.forEach((m) => { m.color.copy(c); m.sheenColor.copy(sheen); });
      interior.forEach((m) => { m.color.copy(c).multiplyScalar(0.8); m.sheenColor.copy(sheen).multiplyScalar(0.5); });
      const onImg = () => { if (cur.kind === k && cur.hex === hex && !disposed) build(k, hex); };

      // projected prints that follow the cloth surface
      const proxy = new THREE.Mesh(body.geometry); proxy.matrixWorld.copy(model.matrix);
      const bw = (bodyBox.max.x - bodyBox.min.x) * 0.6, bh = bodyBox.max.y - bodyBox.min.y; // bw = torso width (sleeves excluded)
      const zc = bodyBox.max.z, depth = zc * 0.7;
      decalsFor(k).forEach((d) => {
        const tex = decalTexture(d, hex, onImg);
        const pos = new THREE.Vector3(d.x * (bw / 2), bodyBox.min.y + d.y * bh, d.back ? -zc * 0.85 : zc * 0.85);
        const orient = new THREE.Euler(0, d.back ? Math.PI : 0, 0);
        const geo = new DecalGeometry(proxy, pos, orient, new THREE.Vector3(d.w * bw, d.h * bw, depth));
        const mat = new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.75, sheen: 0.6, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
        const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 2;
        garment.add(mesh); extraObjs.push(mesh); extras.push(geo, mat, tex);
      });

      if (k === 3) {
        tag = new THREE.Group();
        const tex = tagTexture();
        const card = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide }));
        card.position.set(0, -0.36, 0);
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6), new THREE.MeshBasicMaterial({ color: 0xc9a24b }));
        tag.add(card, str);
        tag.position.set(bodyBox.max.x * 0.98 + 0.04, bodyBox.min.y + 0.55, 0.12);
        garment.add(tag); extraObjs.push(tag);
        extras.push(tex, card.geometry, card.material as THREE.Material, str.geometry, str.material as THREE.Material);
      }
      cur = { kind: k, hex };
    };

    const prepare = (gltf: { scene: THREE.Object3D }) => {
      model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      const s = Math.min(TARGET_WIDTH / size.x, TARGET_HEIGHT / size.y);
      model.scale.setScalar(s);
      model.position.set(-center.x * s, -center.y * s, -center.z * s);
      model.updateMatrix(); model.updateMatrixWorld(true);
      model.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return;
        if (o.name === "TShirt") body = m;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mm) => {
          const p = mm as THREE.MeshPhysicalMaterial;
          if (p.name.startsWith("Interior")) { if (!interior.includes(p)) interior.push(p); }
          else if (!tintable.includes(p)) { p.roughness = Math.max(p.roughness, 0.92); p.specularIntensity = 0.35; tintable.push(p); }
        });
      });
      body = body ?? (model.getObjectByProperty("isMesh", true) as THREE.Mesh);
      bodyBox = new THREE.Box3().setFromObject(body); // in garment space (model already scaled/offset)
      garment.add(model);
    };

    // transition between garments: a quick spin while the print swaps at the midpoint
    let viewAngle = first.current.view, viewTarget = first.current.view;
    let trans: { t0: number; swapped: boolean; k: number; hex: string } | null = null;
    let intro = 0;
    api.current = {
      setView: (a) => { viewTarget = a; if (reduce) viewAngle = a; },
      setGarment: (k, hex) => {
        want = { kind: k, hex };
        if (!model) return;
        if (cur.kind === -1) { build(k, hex); return; }
        if (k === cur.kind) { if (hex !== cur.hex) build(k, hex); return; }
        trans = { t0: performance.now(), swapped: false, k, hex };
        if (reduce) { build(k, hex); trans = null; }
      },
    };

    new GLTFLoader().loadAsync(MODEL).then((gltf) => {
      if (disposed) return;
      prepare(gltf); build(want.kind, want.hex); intro = performance.now();
    }).catch(() => { /* leave the stage empty if the model fails to load */ });

    const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(size); ro.observe(el); size();

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }); io.observe(el);

    let raf = 0, spinY = 0; const t0 = performance.now();
    const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const now = performance.now(), t = (now - t0) / 1000;
      if (!reduce) group.position.y = Math.sin(t * 1.3) * 0.05;
      let scale = 1;
      if (intro) { const p = Math.min(1, (now - intro) / 900); scale = 0.88 + 0.12 * (1 - Math.pow(1 - p, 3)); if (p >= 1) intro = 0; }
      if (trans) {
        const p = Math.min(1, (now - trans.t0) / 950);
        spinY = ease(p) * Math.PI * 2;
        scale = 1 - Math.sin(p * Math.PI) * 0.16;
        if (!trans.swapped && p > 0.48) { build(trans.k, trans.hex); trans.swapped = true; }
        if (p >= 1) { trans = null; spinY = 0; }
      }
      group.scale.setScalar(scale);
      sway += (swayTarget - sway) * 0.04;
      viewAngle += (viewTarget - viewAngle) * 0.085;
      group.rotation.y = spinY + viewAngle + Math.sin(t * 0.7) * 0.42 * sway;
      if (tag) tag.rotation.z = Math.sin(t * 1.9) * 0.12 + 0.04;
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf); clearTimeout(resume); ro.disconnect(); io.disconnect(); controls.dispose();
      clearExtras();
      model?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach((x) => { Object.values(x).forEach((v) => { if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose(); }); x.dispose(); }); } });
      pmrem.dispose(); renderer.dispose();
      shadow.geometry.dispose(); shadowMat.map?.dispose(); shadowMat.dispose();
      el.removeChild(renderer.domElement); api.current = null;
    };
  }, []);

  useEffect(() => { api.current?.setGarment(kind, color); }, [kind, color]);
  useEffect(() => { api.current?.setView(view); }, [view]);

  return <div ref={host} className="gv" role="img" aria-label="Interactive 3D t-shirt. Drag to rotate." />;
}
