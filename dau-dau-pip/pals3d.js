/* Đậu Đậu & Pip: real-time 3D rigs built from soft primitives (three.js r149, classic build).
   Exposes window.Pal3D with the same small interface the game uses for its friends:
   el, classList (states), getBoundingClientRect, isConnected, setMouth, look, partAt, glow, mouthPoint, dispose. */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;

  const C = x => new T.Color(x);
  const GEO = {
    sph: new T.SphereGeometry(1, 48, 32),
    sphL: new T.SphereGeometry(1, 20, 14),
    lid: new T.SphereGeometry(1.13, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.5),
    cone: new T.ConeGeometry(1, 1, 40, 1),
    cyl: new T.CylinderGeometry(1, 1, 1, 6),
    torus: new T.TorusGeometry(1, 0.17, 22, 56)
  };
  const fur = (c, s) => new T.MeshPhysicalMaterial({ color: C(c), roughness: 0.78, sheen: 0.55, sheenRoughness: 0.45, sheenColor: s ? C(s) : C(c).lerp(C('#ffffff'), 0.35) });
  const gloss = (c, r) => new T.MeshPhysicalMaterial({ color: C(c), roughness: r == null ? 0.18 : r, clearcoat: 1, clearcoatRoughness: 0.06 });
  const flat = (c, r) => new T.MeshStandardMaterial({ color: C(c), roughness: r == null ? 0.6 : r });
  const HIT = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const HL = new T.MeshBasicMaterial({ color: C('#ffffff'), toneMapped: false });

  function E(parent, geo, mat, s, p, part, rot) {
    const m = new T.Mesh(geo, mat);
    m.scale.set(s[0], s[1], s[2]); m.position.set(p[0], p[1], p[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = mat !== HIT && mat !== HL; m.receiveShadow = mat !== HIT;
    if (part) m.userData.part = part;
    parent.add(m); return m;
  }
  const zOn = (c, r, x, y) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1]; return c[2] + r[2] * Math.sqrt(Math.max(0, 1 - a * a - b * b)); };
  function tube(parent, pts, r, mat, part) {
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
    const m = new T.Mesh(new T.TubeGeometry(curve, 32, r, 8, false), mat); m.castShadow = true;
    if (part) m.userData.part = part; m.userData.own = true; parent.add(m); return m;
  }
  function paw(parent, pos, fur1, pad) {
    const g = new T.Group(); g.position.set(pos[0], pos[1], pos[2]); parent.add(g);
    E(g, GEO.sph, fur1, [0.2, 0.17, 0.13], [0, 0, 0]);
    E(g, GEO.sphL, pad, [0.075, 0.058, 0.03], [0, -0.035, 0.12]);
    for (const t of [-1, 0, 1]) E(g, GEO.sphL, pad, [0.032, 0.032, 0.02], [t * 0.075, 0.075, 0.11]);
    return g;
  }
  function eye(parent, pos, scale, M, lidMat, cat) {
    const g = new T.Group(); g.position.set(pos[0], pos[1], pos[2]); g.scale.set(scale[0], scale[1], scale[2]); parent.add(g);
    const ball = new T.Group(); g.add(ball);
    E(ball, GEO.sph, M.sclera, [1, 1, 1], [0, 0, 0], 'eyes');
    E(ball, GEO.sph, M.iris, [0.84, 0.86, 0.38], [0, 0, 0.72], 'eyes');
    E(ball, GEO.sph, M.pupil, cat ? [0.32, 0.64, 0.2] : [0.52, 0.54, 0.2], [0, 0, 0.92], 'eyes');
    const hl = new T.Group(); g.add(hl);
    E(hl, GEO.sphL, HL, [0.25, 0.25, 0.1], [0.24, 0.3, 1.07]);
    E(hl, GEO.sphL, HL, [0.12, 0.12, 0.06], [-0.22, -0.27, 1.06]);
    const lidG = new T.Group(); g.add(lidG); E(lidG, GEO.lid, lidMat, [1, 1, 1], [0, 0, 0], 'eyes');
    lidG.rotation.x = -0.62;
    return { g, ball, hl, lidG };
  }

  function buildDog() {
    const M = {
      fur: fur('#efcd9c'), light: fur('#fff3e0'), brown: fur('#a4612c'), patch: fur('#c7843f'),
      nose: gloss('#2b190f', 0.22), dark: flat('#4a1d15', 0.5), tongue: gloss('#ff7d88', 0.35), pad: fur('#f28e9b'),
      red: gloss('#e3392b', 0.32), gold: new T.MeshStandardMaterial({ color: C('#f3b62a'), metalness: 0.85, roughness: 0.25 }),
      sclera: gloss('#ffffff', 0.08), iris: gloss('#7c4b1f', 0.1), pupil: gloss('#110904', 0.06),
      blush: new T.MeshStandardMaterial({ color: C('#ff8b98'), transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false })
    };
    const R = {}; const rig = R.rig = new T.Group();
    const body = R.body = new T.Group(); rig.add(body);
    E(body, GEO.sph, M.fur, [0.78, 0.84, 0.72], [0, 0.86, 0], 'tummy');
    E(body, GEO.sph, M.light, [0.5, 0.56, 0.34], [0, 0.8, 0.42], 'tummy');
    for (const s of [-1, 1]) {
      E(body, GEO.sph, M.light, [0.27, 0.17, 0.35], [s * 0.37, 0.13, 0.3], 'feet');
      for (const t of [-1, 0, 1]) E(body, GEO.sphL, M.pad, [0.04, 0.025, 0.02], [s * 0.37 + t * 0.085, 0.19, 0.6]);
    }
    const tail = R.tail = new T.Group(); tail.position.set(0.42, 0.55, -0.45); tail.rotation.y = -0.5; body.add(tail);
    E(tail, GEO.sph, M.fur, [0.14, 0.38, 0.14], [0.12, 0.3, -0.1], 'tail', [-0.45, 0, -0.45]);
    E(tail, GEO.sph, M.brown, [0.125, 0.15, 0.125], [0.3, 0.62, -0.26], 'tail');
    E(tail, GEO.sphL, HIT, [0.45, 0.62, 0.45], [0.15, 0.36, -0.12], 'tail');
    E(rig, GEO.torus, M.red, [0.53, 0.53, 0.5], [0, 1.5, 0], null, [Math.PI / 2, 0, 0]);
    E(rig, GEO.sph, M.gold, [0.12, 0.12, 0.12], [0, 1.36, 0.52]);
    const head = R.head = new T.Group(); head.position.set(0, 1.52, 0); rig.add(head);
    const hc = [0, 0.7, 0], hr = [0.94, 0.86, 0.86];
    E(head, GEO.sph, M.fur, hr, hc, 'head');
    [[-0.12, 1.5, 0.14, 0.17], [0.09, 1.54, 0.1, 0.16], [0, 1.48, -0.1, 0.16], [0.22, 1.46, 0, 0.12], [-0.25, 1.44, 0, 0.11]].forEach(([x, y, z, s]) => E(head, GEO.sph, M.fur, [s, s, s], [x, y, z], 'head'));
    E(head, GEO.sph, M.patch, [0.37, 0.37, 0.26], [0.33, 0.8, zOn(hc, hr, 0.33, 0.8) - 0.2], 'head');
    const mc = [0, 0.43, 0.6], mr = [0.44, 0.31, 0.32];
    E(head, GEO.sph, M.light, mr, mc, 'mouth');
    const nc = [0, 0.585, zOn(mc, mr, 0, 0.585) + 0.03], nr = [0.16, 0.11, 0.11];
    E(head, GEO.sph, M.nose, nr, nc, 'nose');
    E(head, GEO.sphL, HL, [0.045, 0.022, 0.02], [-0.05, 0.63, zOn(nc, nr, -0.05, 0.63)]);
    const zm = (x, y) => zOn(mc, mr, x, y) + 0.012;
    R.smile = new T.Group(); head.add(R.smile);
    tube(R.smile, [[-0.16, 0.38], [-0.08, 0.315], [0, 0.365], [0.08, 0.315], [0.16, 0.38]].map(([x, y]) => [x, y, zm(x, y)]), 0.018, M.dark);
    tube(R.smile, [[0, 0.48], [0, 0.42], [0, 0.365]].map(([x, y]) => [x, y, zm(x, y)]), 0.016, M.dark);
    const mouth = R.mouth = new T.Group(); mouth.position.set(0, 0.35, zm(0, 0.35) - 0.03); head.add(mouth);
    E(mouth, GEO.sph, M.dark, [0.12, 0.11, 0.07], [0, -0.09, 0], 'mouth');
    E(mouth, GEO.sph, M.tongue, [0.08, 0.05, 0.05], [0, -0.14, 0.03], 'mouth');
    R.cheeks = [-1, 1].map(s => E(head, GEO.sphL, M.blush, [0.14, 0.085, 0.04], [s * 0.57, 0.5, zOn(hc, hr, s * 0.57, 0.5) - 0.012]));
    R.eyes = [-1, 1].map(s => eye(head, [s * 0.33, 0.82, zOn(hc, hr, s * 0.33, 0.82) - 0.085], [0.215, 0.245, 0.21], M, s > 0 ? M.patch : M.fur, false));
    R.ears = [-1, 1].map(s => {
      const g = new T.Group(); g.position.set(s * 0.66, 1.2, 0.02); head.add(g);
      E(g, GEO.sph, M.brown, [0.27, 0.56, 0.16], [s * 0.1, -0.43, 0.05], 'ears', [0.08, 0, s * 0.2]);
      g.userData.base = 0; return g;
    });
    R.cover = new T.Group(); head.add(R.cover); R.cover.visible = false;
    for (const s of [-1, 1]) paw(R.cover, [s * 0.33, 0.8, zOn(hc, hr, s * 0.33, 0.8) + 0.13], M.light, M.pad);
    R.npaw = new T.Group(); head.add(R.npaw); R.npaw.visible = false; paw(R.npaw, [0.14, 0.47, 1.0], M.light, M.pad);
    R.arms = [-1, 1].map(s => {
      const g = new T.Group(); g.position.set(s * 0.6, 1.28, 0.32); rig.add(g);
      E(g, GEO.sph, M.fur, [0.16, 0.38, 0.16], [0, -0.3, 0], 'hands');
      E(g, GEO.sph, M.light, [0.15, 0.13, 0.15], [0, -0.6, 0.02], 'hands');
      E(g, GEO.sphL, M.pad, [0.075, 0.055, 0.03], [0, -0.63, 0.15], 'hands');
      return g;
    });
    return { R, M, H: 3.3, W: 2.3 };
  }

  function buildCat() {
    const M = {
      fur: fur('#ff963a'), light: fur('#fff0da'), stripe: fur('#d4620c'), inner: fur('#ffaabb'),
      nose: gloss('#f27396', 0.28), dark: flat('#4a1d15', 0.5), tongue: gloss('#ff7d88', 0.35), pad: fur('#ffb3c2'),
      blue: fur('#2a66da'), blue2: fur('#1f4fb0'), yellow: fur('#ffcc4d'), whisk: flat('#9a5a26', 0.7),
      sclera: gloss('#ffffff', 0.08), iris: gloss('#3d8ae8', 0.08), pupil: gloss('#0b1630', 0.06),
      blush: new T.MeshStandardMaterial({ color: C('#ff7f93'), transparent: true, opacity: 0.5, roughness: 0.9, depthWrite: false })
    };
    const R = {}; const rig = R.rig = new T.Group();
    const body = R.body = new T.Group(); rig.add(body);
    E(body, GEO.sph, M.fur, [0.76, 0.82, 0.7], [0, 0.84, 0], 'tummy');
    E(body, GEO.sph, M.light, [0.48, 0.54, 0.32], [0, 0.78, 0.42], 'tummy');
    for (const s of [-1, 1]) {
      E(body, GEO.sph, M.stripe, [0.05, 0.22, 0.2], [s * 0.72, 1.0, -0.05], null, [0, 0, s * 0.15]);
      E(body, GEO.sph, M.stripe, [0.05, 0.2, 0.18], [s * 0.72, 0.68, -0.12], null, [0, 0, s * 0.12]);
      E(body, GEO.sph, M.fur, [0.26, 0.16, 0.33], [s * 0.36, 0.13, 0.3], 'feet');
      E(body, GEO.sph, M.light, [0.2, 0.11, 0.13], [s * 0.36, 0.13, 0.52], 'feet');
    }
    for (const y of [1.18, 0.92]) E(body, GEO.sph, M.stripe, [0.34, 0.05, 0.06], [0, y, -0.7 * Math.sqrt(1 - ((y - 0.84) / 0.82) ** 2) + 0.03], null, [0.25, 0, 0]);
    const tail = R.tail = new T.Group(); tail.position.set(0.3, 0.4, -0.5); tail.rotation.y = -0.9; body.add(tail); R.tailSeg = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, g = new T.Group();
      g.position.set(0.18 * Math.sin(t * 2.4), 0.08 + t * 1.3, -0.1 - 0.38 * Math.sin(t * 1.9) + (t > 0.7 ? (t - 0.7) * 1.2 : 0));
      tail.add(g); E(g, GEO.sph, i % 3 === 2 ? M.stripe : M.fur, [0.12, 0.12, 0.12].map(v => v - t * 0.02), [0, 0, 0], 'tail');
      g.userData.base = g.position.clone(); R.tailSeg.push(g);
    }
    E(tail, GEO.sphL, HIT, [0.45, 0.85, 0.45], [0.1, 0.7, -0.3], 'tail');
    E(rig, GEO.torus, M.blue, [0.53, 0.53, 0.55], [0, 1.5, 0], null, [Math.PI / 2, 0, 0]);
    const sc = new T.Group(); sc.position.set(0.24, 1.38, 0.5); sc.rotation.set(0.25, 0, -0.28); rig.add(sc);
    E(sc, GEO.sph, M.blue2, [0.13, 0.3, 0.07], [0, -0.2, 0]);
    for (const y of [-0.12, -0.28]) E(sc, GEO.sph, M.yellow, [0.13, 0.03, 0.075], [0, y, 0.005]);
    const head = R.head = new T.Group(); head.position.set(0, 1.52, 0); rig.add(head);
    const hc = [0, 0.7, 0], hr = [0.98, 0.84, 0.86];
    E(head, GEO.sph, M.fur, hr, hc, 'head');
    for (const s of [-1, 1]) for (const [y, r] of [[0.5, 1.85], [0.36, 2.15]]) E(head, GEO.cone, M.fur, [0.15, 0.3, 0.12], [s * 0.94, y, 0.1], 'head', [0, 0, -s * r]);
    [[-0.17, 0.15], [0, 0.19], [0.17, 0.15]].forEach(([x, l]) => E(head, GEO.sph, M.stripe, [0.045, l, 0.05], [x, 1.27, zOn(hc, hr, x, 1.27) - 0.02], 'head', [-0.55, 0, 0]));
    for (const s of [-1, 1]) for (const y of [0.84, 0.68]) E(head, GEO.sph, M.stripe, [0.15, 0.035, 0.05], [s * 0.85, y, zOn(hc, hr, s * 0.85, y) - 0.025], 'head', [0, s * 0.62, 0]);
    R.ears = [-1, 1].map(s => {
      const g = new T.Group(); g.position.set(s * 0.52, 1.3, 0); g.rotation.z = -s * 0.32; head.add(g);
      E(g, GEO.cone, M.fur, [0.33, 0.64, 0.25], [0, 0.22, 0], 'ears');
      E(g, GEO.cone, M.inner, [0.2, 0.44, 0.1], [0, 0.17, 0.15], 'ears');
      g.userData.base = -s * 0.32; return g;
    });
    const m1 = [-0.13, 0.42, zOn(hc, hr, -0.13, 0.42) - 0.08], m2 = [0.13, 0.42, zOn(hc, hr, 0.13, 0.42) - 0.08], mr = [0.22, 0.17, 0.17];
    E(head, GEO.sph, M.light, mr, m1, 'mouth'); E(head, GEO.sph, M.light, mr, m2, 'mouth');
    E(head, GEO.sph, M.light, [0.14, 0.09, 0.1], [0, 0.27, zOn(hc, hr, 0, 0.27) - 0.05], 'mouth');
    const zm = (x, y) => Math.max(zOn(m1, mr, x, y), zOn(m2, mr, x, y), zOn(hc, hr, x, y)) + 0.012;
    E(head, GEO.sph, M.nose, [0.09, 0.06, 0.05], [0, 0.55, zm(0, 0.55) + 0.01], 'nose');
    E(head, GEO.sphL, HL, [0.028, 0.014, 0.01], [-0.025, 0.575, zm(0, 0.55) + 0.06]);
    R.smile = new T.Group(); head.add(R.smile);
    tube(R.smile, [[-0.13, 0.36], [-0.065, 0.305], [0, 0.35], [0.065, 0.305], [0.13, 0.36]].map(([x, y]) => [x, y, zm(x, y)]), 0.016, M.dark);
    tube(R.smile, [[0, 0.5], [0, 0.43], [0, 0.35]].map(([x, y]) => [x, y, zm(x, y)]), 0.014, M.dark);
    const mouth = R.mouth = new T.Group(); mouth.position.set(0, 0.34, zm(0, 0.34) - 0.03); head.add(mouth);
    E(mouth, GEO.sph, M.dark, [0.11, 0.1, 0.07], [0, -0.085, 0], 'mouth');
    E(mouth, GEO.sph, M.tongue, [0.075, 0.045, 0.05], [0, -0.13, 0.03], 'mouth');
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const w = E(head, GEO.cyl, M.whisk, [0.008, 0.5, 0.008], [s * 0.55, 0.44 + (k - 1) * 0.055, zm(s * 0.3, 0.44) - 0.04], null, [0, 0, Math.PI / 2 + s * (k - 1) * 0.16]);
      w.castShadow = false;
    }
    R.cheeks = [-1, 1].map(s => E(head, GEO.sphL, M.blush, [0.14, 0.085, 0.04], [s * 0.6, 0.52, zOn(hc, hr, s * 0.6, 0.52) - 0.012]));
    R.eyes = [-1, 1].map(s => eye(head, [s * 0.35, 0.83, zOn(hc, hr, s * 0.35, 0.83) - 0.095], [0.23, 0.255, 0.22], M, M.fur, true));
    R.cover = new T.Group(); head.add(R.cover); R.cover.visible = false;
    for (const s of [-1, 1]) paw(R.cover, [s * 0.35, 0.8, zOn(hc, hr, s * 0.35, 0.8) + 0.14], M.fur, M.light);
    R.npaw = new T.Group(); head.add(R.npaw); R.npaw.visible = false; paw(R.npaw, [0.14, 0.48, 1.0], M.fur, M.light);
    R.arms = [-1, 1].map(s => {
      const g = new T.Group(); g.position.set(s * 0.58, 1.28, 0.32); rig.add(g);
      E(g, GEO.sph, M.fur, [0.155, 0.38, 0.155], [0, -0.3, 0], 'hands');
      E(g, GEO.sph, M.light, [0.15, 0.13, 0.15], [0, -0.6, 0.02], 'hands');
      return g;
    });
    return { R, M, H: 3.45, W: 2.4 };
  }

  let SHADOW_TEX = null;
  function blobTex() {
    if (SHADOW_TEX) return SHADOW_TEX;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.55, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (SHADOW_TEX = new T.CanvasTexture(c));
  }
  function envFor(r) {
    const pm = new T.PMREMGenerator(r), s = new T.Scene(), g = new T.SphereGeometry(10, 32, 16), col = [], pos = g.attributes.position;
    const lo = C('#8a6a4e'), hi = C('#e9e4dc');
    for (let i = 0; i < pos.count; i++) { const k = (pos.getY(i) / 10 + 1) / 2, c = new T.Color().lerpColors(lo, hi, k); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const box = new T.Mesh(new T.PlaneGeometry(7, 5), new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.2, 2.2), side: T.DoubleSide }));
    box.position.set(4, 6, 5); box.lookAt(0, 0, 0); s.add(box);
    const tex = pm.fromScene(s, 0.04).texture; pm.dispose(); g.dispose(); return tex;
  }

  const LIVE = new Set();
  const RC = new T.Raycaster(), V2 = new T.Vector2(), V3 = new T.Vector3(), PLANE = new T.Plane(new T.Vector3(0, 0, 1), -1.8);
  const visible = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const clamp = (v, a) => Math.max(-a, Math.min(a, v));

  class Pal3D {
    constructor(kind) {
      this.kind = kind;
      const el = this.el = document.createElement('div'); el.className = 'pal3 ' + kind;
      const cv = document.createElement('canvas'); el.appendChild(cv);
      this.zz = document.createElement('span'); this.zz.className = 'zzz'; this.zz.textContent = 'z z Z'; el.appendChild(this.zz);
      const r = this.renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.outputEncoding = T.sRGBEncoding;
      r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.92;
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0x000000, 0);
      const sc = this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(28, 1, 0.1, 60);
      sc.environment = envFor(r);
      sc.add(new T.HemisphereLight(C('#fff6e8'), C(kind === 'dog' ? '#e7a86f' : '#86b9ee'), 0.4));
      const key = new T.DirectionalLight(C('#fff1de'), 1.55); key.position.set(2.4, 5, 4.2); key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2.3, right: 2.3, top: 4, bottom: -0.6, near: 1, far: 15 });
      key.shadow.radius = 4; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; sc.add(key);
      const fill = new T.DirectionalLight(C('#dbe9ff'), 0.4); fill.position.set(-3.5, 2.2, 3); sc.add(fill);
      const rim = new T.DirectionalLight(C('#ffffff'), 0.95); rim.position.set(-1.5, 3.6, -4); sc.add(rim);
      const ground = new T.Mesh(new T.PlaneGeometry(7, 7), new T.ShadowMaterial({ opacity: 0.14 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
      this.blob = new T.Mesh(new T.PlaneGeometry(2.5, 1.7), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.6 }));
      this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.004; sc.add(this.blob);
      const b = kind === 'dog' ? buildDog() : buildCat(); this.R = b.R; this.M = b.M; this.H = b.H; this.W = b.W; sc.add(this.R.rig);
      this.meshes = []; this.R.rig.traverse(o => { if (o.isMesh) this.meshes.push(o); });
      this.states = new Map(); const self = this;
      this.classList = {
        add(...c) { const n = performance.now(); c.forEach(x => self.states.set(x, n)); },
        remove(...c) { c.forEach(x => self.states.delete(x)); },
        contains(c) { return self.states.has(c); },
        toggle(c, v) { if (v === undefined ? !self.states.has(c) : v) this.add(c); else this.remove(c); }
      };
      this.m = 0; this.target = null; this.hy = 0; this.hx = 0; this.glowUntil = {}; this.glowMesh = {};
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
      LIVE.add(this);
    }
    get isConnected() { return this.el.isConnected; }
    getBoundingClientRect() { return this.el.getBoundingClientRect(); }
    resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
      this.renderer.setSize(w, h, false); this.sized = true;
      const c = this.camera; c.aspect = w / h; const tf = Math.tan(T.MathUtils.degToRad(c.fov / 2));
      const d = Math.max((this.H / 2 + 0.1) / tf, (this.W / 2 + 0.1) / (tf * c.aspect)), ty = d * tf - 0.08;
      c.position.set(0, ty + d * 0.07, d); c.lookAt(0, ty, 0); c.updateProjectionMatrix();
    }
    setMouth(m) { this.m = m; }
    ndc(x, y) { const r = this.el.getBoundingClientRect(); if (!r.width) return null; V2.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); return V2; }
    look(x, y) {
      if (x == null) { this.target = null; return; }
      const n = this.ndc(x, y); if (!n) return; RC.setFromCamera(n, this.camera);
      const p = new T.Vector3(); if (RC.ray.intersectPlane(PLANE, p)) { p.x = clamp(p.x, 4); p.y = Math.max(-1, Math.min(6, p.y)); this.target = p; }
    }
    partAt(x, y) {
      const n = this.ndc(x, y); if (!n) return null; RC.setFromCamera(n, this.camera);
      for (const h of RC.intersectObjects(this.meshes, false)) {
        if (!visible(h.object) && h.object.material !== HIT) continue;
        let o = h.object; while (o && !o.userData.part) o = o.parent;
        if (o && o.userData.part && (visible(h.object) || h.object.material === HIT)) return o.userData.part;
      }
      return null;
    }
    partPoint(part) {
      const R = this.R, cat = this.kind === 'cat', A = {
        head: [R.head, [0, 1.3, 0.55]], ears: [R.ears[1], cat ? [0, 0.2, 0.16] : [0.12, -0.45, 0.2]], tummy: [R.body, [0, 0.72, 0.76]],
        hands: [R.arms[1], [0, -0.58, 0.17]], feet: [R.body, [0.37, 0.16, 0.66]] }[part];
      if (!A) return null; this.R.rig.updateMatrixWorld(true);
      const v = new T.Vector3(...A[1]); A[0].localToWorld(v); v.project(this.camera);
      const r = this.el.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    }
    mouthPoint() {
      const v = new T.Vector3(); this.R.mouth.getWorldPosition(v); v.project(this.camera);
      const r = this.el.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    }
    glow(part) {
      if (!this.glowMesh[part]) {
        const mat = new T.MeshBasicMaterial({ color: C('#ffffff'), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
        this.glowMesh[part] = { mat, list: this.meshes.filter(m => m.userData.part === part && m.material !== HIT && !m.userData.own).map(m => {
          const g = new T.Mesh(m.geometry, mat); g.position.copy(m.position); g.rotation.copy(m.rotation); g.scale.copy(m.scale).multiplyScalar(1.07); m.parent.add(g); return g; }) };
      }
      this.glowUntil[part] = performance.now() + 3200;
    }
    update(t, dt) {
      const R = this.R, S = this.states, has = k => S.has(k), age = k => (performance.now() - S.get(k)) / 1000, k = Math.min(1, dt * 12);
      const sleep = has('sleep'), joy = has('joy');
      R.body.scale.set(1, 1 + 0.018 * Math.sin(t * (sleep ? 1.3 : 2.2)), 1);
      let py = 0, sx = 1, sy = 1, ry = 0, rz = 0;
      if (has('hop')) {
        const a = (age('hop') % 0.55) / 0.55;
        if (a < 0.14) { sy = 1 - Math.sin(a / 0.14 * Math.PI) * 0.13; }
        else { const u = (a - 0.14) / 0.86; py = Math.sin(u * Math.PI) * 0.6; sy = 1 + 0.06 * Math.sin(u * Math.PI); }
        sx = 1 / Math.sqrt(sy);
      }
      if (has('showtail')) ry = -0.85 * Math.min(1, age('showtail') * 3);
      if (has('spin')) ry = ((age('spin') % 1) / 1) * Math.PI * 2;
      if (has('giggle')) rz = 0.07 * Math.sin(t * 42);
      if (has('dance')) { rz += 0.11 * Math.sin(t * 9); py += 0.09 * Math.abs(Math.sin(t * 9)); }
      R.rig.position.y = py; R.rig.rotation.set(0, ry, rz); R.rig.scale.set(sx, sy, sx);
      const bs = 1 - py * 0.5; this.blob.scale.set(bs, bs, 1); this.blob.material.opacity = 0.6 * bs;

      const tgt = this.target || this.camera.position;
      const hp = new T.Vector3(); R.head.getWorldPosition(hp);
      let wantY = clamp(Math.atan2(tgt.x - hp.x, tgt.z - hp.z) * 0.5, 0.42), wantX = clamp(-Math.atan2(tgt.y - hp.y - 0.7, Math.hypot(tgt.x - hp.x, tgt.z - hp.z)) * 0.4, 0.28);
      if (sleep || has('spin') || has('still')) { wantY = 0; wantX = 0; }
      this.hy += (wantY - this.hy) * k * 0.6; this.hx += (wantX - this.hx) * k * 0.6;
      let hx = this.hx, hy = this.hy, hz = has('still') ? 0 : 0.045 * Math.sin(t * 1.3);
      if (has('dance')) hz += 0.12 * Math.sin(t * 9 + 1);
      if (sleep) { hx = 0.28; hz = 0.12 + 0.03 * Math.sin(t * 1.3); }
      if (has('listen')) hz = 0.24;
      if (has('nod')) hx += 0.24 * Math.max(0, Math.sin(age('nod') * Math.PI * 4));
      if (has('shake')) hy += 0.4 * Math.sin(age('shake') * Math.PI * 4);
      R.head.rotation.set(hx, hy, hz);

      R.head.updateMatrixWorld(true);
      const lt = R.head.worldToLocal(tgt.clone());
      for (const e of R.eyes) {
        const dx = lt.x - e.g.position.x, dy = lt.y - e.g.position.y, dz = Math.max(0.3, lt.z - e.g.position.z);
        const ey = clamp(Math.atan2(dx, dz), 0.5), ex = clamp(Math.atan2(dy, Math.hypot(dx, dz)), 0.4);
        e.ball.rotation.y += (ey - e.ball.rotation.y) * Math.min(1, dt * 18); e.ball.rotation.x += (-ex - e.ball.rotation.x) * Math.min(1, dt * 18);
      }
      let lid = -0.62;
      if (has('listen')) lid = -0.72;
      if (joy) lid = 1.05;
      if (sleep || has('blink') || (has('blink2') && age('blink2') % 0.3 < 0.15)) lid = 1.62;
      for (const e of R.eyes) { e.lidG.rotation.x += (lid - e.lidG.rotation.x) * Math.min(1, dt * 26); e.hl.visible = e.lidG.rotation.x < 0.55; }

      const ears = R.ears;
      ears.forEach((g, i) => {
        const s = i ? 1 : -1; let z = g.userData.base + s * 0.04 * Math.sin(t * 1.8 + i), x = 0;
        if (has('earwig')) z += s * 0.35 * Math.sin(age('earwig') * 32);
        if (has('twitch') && i === 1) z += 0.25 * Math.sin(age('twitch') * 40);
        if (has('listen') && i === 1) { z += this.kind === 'dog' ? -0.55 : 0.12; x = this.kind === 'dog' ? -0.3 : 0; }
        if (joy) z += s * (this.kind === 'dog' ? -0.12 : 0.06);
        g.rotation.z += (z - g.rotation.z) * k; g.rotation.x += (x - g.rotation.x) * k;
      });
      if (this.kind === 'dog') R.tail.rotation.z = -0.35 + (sleep ? 0.05 : 0.45 * Math.sin(t * (has('wagfast') ? 30 : joy ? 20 : 12)));
      else {
        const sp = has('wagfast') ? 9 : 2.2, amp = sleep ? 0.03 : has('wagfast') ? 0.22 : 0.12;
        R.tailSeg.forEach((g, i) => { g.position.x = g.userData.base.x + Math.sin(t * sp - i * 0.55) * amp * (i / 8 + 0.2); });
      }

      const arms = R.arms;
      arms.forEach((g, i) => {
        const s = i ? 1 : -1; let z = s * 0.22 + 0.03 * Math.sin(t * 2 + i), x = -0.12;
        if (has('clap')) { const c = 0.5 + 0.5 * Math.sin(age('clap') * 22); z = s * 0.22 - s * 0.95 * c; x = -0.75; }
        if (has('wave') && i === 1) { z = 2.45 + 0.3 * Math.sin(age('wave') * 15); x = -0.2; }
        if (joy && !has('clap') && !has('wave')) { z = s * 0.7; x = -0.3; }
        if (has('dance')) { z = s * (1.1 + 0.45 * Math.sin(t * 9 + i * Math.PI)); x = -0.25; }
        g.rotation.z += (z - g.rotation.z) * Math.min(1, dt * 16); g.rotation.x += (x - g.rotation.x) * Math.min(1, dt * 16);
        g.visible = !has('peek') && !(has('nose') && i === 1);
      });
      R.cover.visible = has('peek'); if (R.cover.visible) R.cover.position.y = -0.25 * Math.max(0, 1 - age('peek') * 4);
      R.npaw.visible = has('nose'); if (R.npaw.visible) R.npaw.position.set(-0.03 * Math.sin(t * 20), -0.02 * Math.sin(t * 20), 0);

      let m = this.m; if (joy) m = Math.max(m, 0.42); if (has('ahh')) m = 0.95;
      R.mouth.visible = m > 0.03; R.mouth.scale.set(1 + m * 0.2, Math.max(0.01, m), 1); R.smile.visible = m < 0.3;
      const cs = joy ? 1.3 : 1; R.cheeks.forEach(c => { c.scale.x += (0.14 * cs - c.scale.x) * k; c.scale.y += (0.085 * cs - c.scale.y) * k; });
      this.zz.style.display = sleep ? 'block' : 'none';

      const now = performance.now();
      for (const p in this.glowMesh) { const on = now < (this.glowUntil[p] || 0), gm = this.glowMesh[p]; gm.mat.opacity = on ? 0.32 * (0.5 + 0.5 * Math.sin(t * 9)) : 0; gm.list.forEach(g => g.visible = on); }
    }
    dispose() {
      LIVE.delete(this); try { this.ro.disconnect(); } catch (e) {}
      this.scene.traverse(o => { if (o.isMesh && o.material && o.material !== HIT && o.material !== HL) o.material.dispose(); if (o.isMesh && o.userData.own) o.geometry.dispose(); });
      if (this.scene.environment) this.scene.environment.dispose();
      this.renderer.dispose(); try { this.renderer.forceContextLoss(); } catch (e) {}
      this.el.remove();
    }
  }

  let last = performance.now();
  (function loop() {
    requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
    for (const p of LIVE) {
      if (!p.el.isConnected || !p.el.offsetParent) continue;
      if (!p.sized) p.resize(); if (!p.sized) continue;
      p.update(t, dt); p.renderer.render(p.scene, p.camera);
    }
  })();
  window.Pal3D = Pal3D;
})();
