import React from "https://cdn.jsdelivr.net/npm/react@18.3.1/+esm";
import { createRoot } from "https://cdn.jsdelivr.net/npm/react-dom@18.3.1/client/+esm";
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm";

const h = React.createElement;
const { useState, useEffect, useRef } = React;
const MIN = 20, MAX = 55, G = 9.81, STAGES = 2;
const rad = THREE.MathUtils.degToRad;
const XF = 110, Y0 = 20; // fixed-end position and bottom pivot height (mm)
const VIEWS = { Isometric: [230, 260, 450], Front: [0, 110, 560], Top: [0, 640, 1], Side: [560, 110, 0] };
const INFO = {
  "Base board": "Fixed frame of the machine.",
  "Pinion (input gear)": "Turned by hand. Converts rotation into straight motion of the rack.",
  "Pinion supports": "Hold the pinion axle. The axle only rotates.",
  "Rack": "Slides straight and moves the free bottom end of the scissor.",
  "Stage 1 arms": "Lower crossed pairs, pinned at their midpoints.",
  "Stage 2 arms": "Upper crossed pairs, pinned to stage 1.",
  "Pivot rods": "Dowel rods acting as turning joints.",
  "Fixed pivot blocks": "Anchor one bottom end of the scissor to the base.",
  "Platform": "Rises vertically and carries the load.",
  "Load": "Set with the load slider. Size is illustrative.",
};
const EXPLODE = [[0,-40,0], [-60,40,0], [-60,0,90], [0,0,-90], [40,10,70], [40,50,-70], [110,20,0], [80,-10,0], [0,90,0], [0,150,0]];

function buildScene(box, onPick) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 3000);
  camera.position.set(...VIEWS.Isometric);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.appendChild(renderer.domElement);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.target.set(-20, 100, 0);
  orbit.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x223355, 2));
  [[0xffffff, 2, 150, 300, 200], [0x35e0ff, 2.5, -200, 80, -200]].forEach(([c, i, x, y, z]) => {
    const light = new THREE.DirectionalLight(c, i);
    light.position.set(x, y, z);
    scene.add(light);
  });
  const grid = new THREE.GridHelper(1200, 30, 0x1d5fd0, 0x12356f);
  grid.position.y = -40;
  scene.add(grid);

  const parts = Object.keys(INFO).map((name) => {
    const g = new THREE.Group();
    g.name = name;
    scene.add(g);
    return g;
  });
  const [base, pinionG, posts, rackG, stage1, stage2, rods, blocks, platform, loadG] = parts;

  const add = (parent, geo, color = 0x3d6fc4, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color, metalness: 0.7, roughness: 0.25, transparent: true, opacity: 0.84, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30),
      new THREE.LineBasicMaterial({ color: 0x35e0ff, transparent: true, opacity: 0.55 })));
    parent.add(m);
    return m;
  };
  const cube = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cyl = (r, len) => new THREE.CylinderGeometry(r, r, len, 24).rotateX(Math.PI / 2);

  add(base, cube(430, 10, 170), 0x14366f, -30, -8, 0);
  [-32, 32].forEach((z) => add(posts, cube(46, 105, 18), 0x6f9fe0, -140, 49, z));

  const wheel = new THREE.Group();
  pinionG.add(wheel);
  add(wheel, cyl(32, 42), 0x14366f);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    add(wheel, cyl(3, 42), 0x3d6fc4, 33 * Math.cos(a), 33 * Math.sin(a), 0);
  }
  add(wheel, cyl(4, 90), 0x6fdcff);

  const rack = new THREE.Group();
  rackG.add(rack);
  add(rack, cube(240, 10, 42), 0x14366f, -120, Y0 - 1, 0);
  for (let x = -236; x < -8; x += 9.2) add(rack, cyl(2.6, 42), 0x3d6fc4, x, Y0 + 4, 0);

  // Arms: two side frames, each with two crossed arms per stage
  const arms = [];
  [stage1, stage2].forEach((group, stage) => [-1, 1].forEach((side) => [1, -1].forEach((slope) => {
    const mesh = add(group, cube(1, 18, 4), 0x2f80ff, 0, 0, side * (slope > 0 ? 39 : 33));
    arms.push({ mesh, stage, slope });
  })));

  // Rods at every joint level: two at the ends, one at each centre pivot
  const pins = [];
  for (let level = 0; level <= STAGES * 2; level++)
    (level % 2 ? [0.5] : [0, 1]).forEach((across) =>
      pins.push({ mesh: add(rods, cyl(3, 100), 0x9fd8ff), level, across }));

  const fixed = [-52, 52].map((z) => add(blocks, cube(40, 34, 14), 0x6f9fe0, XF, Y0 - 6, z));
  const deck = add(platform, cube(128, 18, 96), 0x2f80ff);
  const lid = add(platform, cube(140, 9, 108), 0x6fdcff);
  const weight = new THREE.Group();
  loadG.add(weight);
  // One glass-like block, matching the grid colours
  const loadBlock = add(weight, cube(70, 36, 54), 0x1d5fd0, 0, 18, 0);
  loadBlock.material.opacity = 0.35;
  loadBlock.material.emissive.set(0x0a2458);
  const canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 80 });
  const texture = new THREE.CanvasTexture(canvas);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
  tag.scale.set(64, 20, 1);
  tag.position.set(0, 18, 30);
  weight.add(tag);

  let lastLoad = -1;
  function update(angle, load, L, r) {
    const X = L * Math.cos(rad(angle)), rise = L * Math.sin(rad(angle));
    const xm = XF - X, mid = XF - X / 2;
    arms.forEach(({ mesh, stage, slope }) => {
      mesh.scale.x = L + 14;
      mesh.position.x = mid;
      mesh.position.y = Y0 + (stage + 0.5) * rise;
      mesh.rotation.z = slope * rad(angle);
    });
    pins.forEach(({ mesh, level, across }) => mesh.position.set(xm + across * X, Y0 + (level * rise) / 2, 0));
    fixed.forEach((m) => (m.position.x = XF));
    const travel = L * (Math.cos(rad(MIN)) - Math.cos(rad(angle)));
    rack.position.x = xm;
    wheel.scale.set(r / 35, r / 35, 1);
    wheel.position.set(-140, Y0 + 6 + r, 0);
    wheel.rotation.z = travel / r; // rolling without slip: s = r × phi
    const top = Y0 + STAGES * rise, centre = XF - (L * Math.cos(rad(MIN))) / 2;
    deck.position.set(centre, top + 12, 0);
    lid.position.set(centre, top + 26, 0);
    weight.position.set(centre, top + 31, 0);
    loadG.visible = load > 0;
    weight.scale.setScalar(0.6 + 0.6 * Math.cbrt(load / 100));
    if (load !== lastLoad) {
      lastLoad = load;
      const c = canvas.getContext("2d");
      c.clearRect(0, 0, 256, 80);
      c.font = "600 44px sans-serif";
      c.fillStyle = "#ffffff";
      c.textAlign = "center";
      c.fillText(`${load.toFixed(2)} kg`, 128, 55);
      texture.needsUpdate = true;
    }
  }

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let down = [0, 0];
  renderer.domElement.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const b = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    let o = ray.intersectObjects(parts.filter((p) => p.visible), true)[0]?.object;
    while (o && !INFO[o.name]) o = o.parent;
    onPick(o ? o.name : null);
  });

  const resize = new ResizeObserver(() => {
    renderer.setSize(box.clientWidth, box.clientHeight);
    camera.aspect = box.clientWidth / box.clientHeight;
    camera.updateProjectionMatrix();
  });
  resize.observe(box);

  return {
    update, parts, renderer,
    view(name) { camera.position.set(...VIEWS[name]); orbit.target.set(-20, 100, 0); },
    highlight(name) {
      parts.forEach((p) => p.traverse((o) => o.material?.emissive?.set(p.name === name ? 0x0b6a80 : p.name === "Load" ? 0x0a2458 : 0)));
    },
    frame(tick) { renderer.setAnimationLoop(() => { tick(); orbit.update(); renderer.render(scene, camera); }); },
    dispose() { renderer.setAnimationLoop(null); resize.disconnect(); renderer.dispose(); box.innerHTML = ""; },
  };
}

function App() {
  const [angle, setAngle] = useState(MIN);
  const [load, setLoad] = useState(0.2);
  const [p, setP] = useState({ L: 120, r: 35, mp: 0.05, ms: 0.08, eff: 0.6 });
  const [exploded, setExploded] = useState(false);
  const [section, setSection] = useState(false);
  const [selected, setSelected] = useState(null);
  const box = useRef(), api = useRef(), live = useRef({ angle: MIN, target: MIN, e: 0, last: 0 });

  // Safe limits so that typed values can never break the maths
  const clip = THREE.MathUtils.clamp;
  const L = clip(+p.L || 120, 80, 150), r = clip(+p.r || 35, 15, 42);
  const eff = clip(+p.eff || 0.6, 0.05, 1), mp = Math.max(0, +p.mp || 0), ms = Math.max(0, +p.ms || 0);
  Object.assign(live.current, { load, L, r, exploded });

  useEffect(() => {
    const s = (api.current = buildScene(box.current, setSelected));
    s.frame(() => {
      const c = live.current, now = performance.now();
      const dt = Math.min((now - c.last) / 1000, 0.05);
      c.last = now;
      if (c.angle !== c.target) {
        const step = 8 * dt;
        c.angle = Math.abs(c.target - c.angle) <= step ? c.target : c.angle + Math.sign(c.target - c.angle) * step;
        setAngle(c.angle);
      }
      c.e += ((c.exploded ? 1 : 0) - c.e) * Math.min(1, 6 * dt);
      s.update(c.angle, c.load, c.L, c.r);
      s.parts.forEach((g, i) => g.position.set(...EXPLODE[i]).multiplyScalar(c.e));
    });
    return () => s.dispose();
  }, []);
  useEffect(() => api.current.highlight(selected), [selected]);
  useEffect(() => {
    api.current.renderer.clippingPlanes = section ? [new THREE.Plane(new THREE.Vector3(0, 0, -1), 20)] : [];
  }, [section]);

  const go = (a) => (live.current.target = clip(a, MIN, MAX));
  const set = (a) => { live.current.angle = live.current.target = a; setAngle(a); };
  // Turn the pinion by 15 degrees: rack moves r × phi, then solve for the new angle
  const turn = (dir) => {
    const c = Math.cos(rad(live.current.target)) - (dir * r * rad(15)) / L;
    go(THREE.MathUtils.radToDeg(Math.acos(clip(c, -1, 1))));
  };
  const reset = () => {
    set(MIN); setLoad(0.2); setExploded(false); setSection(false); setSelected(null);
    api.current.view("Isometric");
  };

  const t = rad(angle);
  const X = L * Math.cos(t), H = STAGES * L * Math.sin(t);
  const travel = L * (Math.cos(rad(MIN)) - Math.cos(t));
  const phi = THREE.MathUtils.radToDeg(travel / r);
  const W = (load + mp + ms / 2) * G;
  const F = STAGES * W / Math.tan(t);
  const torque = (F * r) / 1000 / eff;
  const MA = (load * G) / (F / eff);

  const button = (text, onClick, active) =>
    h("button", { key: text, onClick, className: active ? "active" : "" }, text);
  const section_ = (title, ...children) =>
    h("div", { className: "control-section" }, h("label", null, title), ...children);
  const value = (v, unit) => h("div", { className: "value-line" }, h("strong", null, v), h("span", null, unit));
  const slider = (v, min, max, step, onChange) =>
    h("input", { type: "range", min, max, step, value: v, onChange: (e) => onChange(+e.target.value) });
  const metric = (title, v, unit, formula) =>
    h("div", { className: "metric-card" }, h("span", null, title),
      h("strong", null, v + " ", h("small", null, unit)), h("p", null, formula));

  const rows = [
    ["Bottom pivot spacing: X = L cos θ", `${X.toFixed(1)} mm`],
    ["Height between pivots: H = n L sin θ (n = 2)", `${H.toFixed(1)} mm`],
    ["Rack travel: s = L (cos θ₀ − cos θ)", `${travel.toFixed(1)} mm`],
    ["Pinion rotation: φ = s / r", `${phi.toFixed(1)}°`],
    ["Speed ratio: v(platform) / v(rack) = n cot θ", (STAGES / Math.tan(t)).toFixed(2)],
    ["Effective weight: W = (m + mₚ + mₛ/2) g", `${W.toFixed(2)} N`],
    ["Ideal rack force: F = n W cot θ", `${F.toFixed(2)} N`],
    ["Pinion torque: T = F r / η", `${torque.toFixed(3)} N·m`],
    ["Hand force at pinion rim: Fₕ = F / η", `${(F / eff).toFixed(2)} N`],
    ["Actual mechanical advantage: m g / Fₕ", MA.toFixed(3)],
    ["Mobility: M = 3(N − 1) − 2j₁ − j₂ = 3(9 − 1) − 2(11) − 1", "1"],
  ];
  const fields = [["L", "Arm length L (mm)"], ["r", "Pinion pitch radius r (mm)"], ["mp", "Platform mass (kg)"],
    ["ms", "All arms + rods mass (kg)"], ["eff", "Efficiency η (0 to 1)"]];

  return h(React.Fragment, null,
    h("header", { className: "topbar" },
      h("div", { className: "brand" }, h("span", { className: "brand-icon" }, "✣"),
        h("div", null, h("h1", null, "SCISSOR LAB ", h("span", null, "3D")), h("p", null, "MECHANICAL SYSTEMS SIMULATOR"))),
      h("div", { className: "status" }, h("span", { className: "status-dot" }), "SIMULATION READY")),
    h("main", null,
      h("section", { className: "heading" },
        h("h2", null, "Rack-and-Pinion ", h("span", null, "Scissor Lift")),
        h("div", { className: "model-tag" }, "TWO-STAGE LINKAGE")),
      h("section", { className: "workspace" },
        h("aside", { className: "browser" }, h("div", { className: "panel-heading" }, "MODEL BROWSER"),
          h("div", { id: "tree" }, Object.keys(INFO).map((n) => button("⬢ " + n, () => setSelected(n), n === selected)))),
        h("div", { className: "viewport-panel" },
          h("div", { className: "panel-heading" }, h("span", null, "3D MECHANISM VIEW"), h("span", { className: "live" }, "● LIVE MODEL")),
          h("div", { id: "views" }, Object.keys(VIEWS).map((n) => button(n, () => api.current.view(n)))),
          h("div", { id: "scene-container" },
            h("div", { className: "canvas", ref: box }),
            h("div", { id: "hud" },
              h("div", null, "ARM ANGLE", h("b", null, angle.toFixed(1) + "°")),
              h("div", null, "HEIGHT", h("b", null, H.toFixed(1) + " mm"))),
            h("div", { className: "scene-help" }, "DRAG TO ROTATE · SCROLL TO ZOOM"))),
        h("aside", { className: "control-panel" }, h("div", { className: "panel-heading" }, "CONTROL SYSTEM"),
          section_("LINKAGE ANGLE", value(angle.toFixed(1) + "°", "DEGREES"), slider(angle, MIN, MAX, 0.5, set)),
          section_("LOAD ON PLATFORM", value(load.toFixed(2), "KILOGRAMS"), slider(load, 0, 100, 0.1, setLoad)),
          section_("MECHANISM", h("div", { className: "buttons" },
            button("↓ Lower", () => go(MIN)), button("↑ Raise", () => go(MAX)),
            button("↻ Pinion 15°", () => turn(-1)), button("↺ Pinion 15°", () => turn(1)))),
          section_("INSPECTION", h("div", { className: "buttons" },
            button("Exploded view", () => setExploded(!exploded), exploded),
            button("Cross-section", () => setSection(!section), section)),
            h("button", { className: "reset", onClick: reset }, "↺ Reset model")),
          h("div", { className: "control-section", id: "part-info" }, h("label", null, "COMPONENT"),
            selected ? [h("b", { key: 1 }, selected), h("p", { key: 2 }, INFO[selected])] : "Click a part."))),
      h("section", { className: "metrics" },
        metric("PLATFORM RISE", (H - STAGES * L * Math.sin(rad(MIN))).toFixed(1), "mm", "From lowest position"),
        metric("RACK TRAVEL", travel.toFixed(1), "mm", "s = r φ"),
        metric("HAND FORCE", (F / eff).toFixed(2), "N", "At pinion rim")),
      h("section", { className: "dashboard" }, h("h3", null, "Physics dashboard"),
        h("div", { className: "inputs" }, fields.map(([k, label]) =>
          h("label", { key: k }, label, h("input", { type: "number", step: "any", value: p[k],
            onChange: (e) => setP({ ...p, [k]: e.target.value }) })))),
        h("table", null, h("tbody", null, rows.map(([a, b]) => h("tr", { key: a }, h("td", null, a), h("td", null, b))))),
        h("p", null, "Assumes quasi-static motion, rigid links, no slip at the gear, one top pivot free to slide, and friction lumped into η (assumed until measured). Rack and pinion is not self-locking."))));
}

createRoot(document.getElementById("root")).render(h(App));