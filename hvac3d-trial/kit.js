// 3D 舞台與零件庫。每個主題的 build(S) 用這裡的零件組場景，回傳每一格要跑的 tick(t, dt, v)。
const T = window.THREE;
const C = { hg: 0xe0342b, hl: 0xf28c1e, cm: 0x5bb9ec, cg: 0x1d63d8, cu: 0xc9764a, gl: 0xe9a988, al: 0xcfd6db, st: 0xaab3ba, dk: 0x515a62, wh: 0xf4f5f6, ye: 0xffd21f, n2: 0x12a37a, wa: 0x2a9fd6, bk: 0x26292c, br: 0xd9a441, ice: 0xe8f6ff, oil: 0xd8a200 };
const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const TAU = Math.PI * 2;
const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };

// 顏色漸層：G([0,紅],[1,藍]) 回傳 s => Color
function G(...stops) {
  const a = [], c1 = new T.Color(), c2 = new T.Color();
  for (let i = 0; i <= 64; i++) {
    const s = i / 64; let k = 0;
    while (k < stops.length - 2 && s > stops[k + 1][0]) k++;
    const [p, x] = stops[k], [q, y] = stops[k + 1];
    a.push(c1.set(x).clone().lerp(c2.set(y), clamp((s - p) / (q - p || 1), 0, 1)));
  }
  return s => a[clamp(Math.round(s * 64), 0, 64)];
}

// 折線加圓角
function path(pts, bend = .35) {
  const c = new T.CurvePath(), P = pts.map(p => new T.Vector3(...p));
  let a = P[0];
  for (let i = 1; i < P.length - 1; i++) {
    const p = P[i], d1 = P[i - 1].clone().sub(p), d2 = P[i + 1].clone().sub(p);
    const r = Math.min(bend, d1.length() / 2, d2.length() / 2);
    const s = p.clone().add(d1.setLength(r)), e = p.clone().add(d2.setLength(r));
    if (a.distanceTo(s) > 1e-4) c.add(new T.LineCurve3(a, s));
    c.add(new T.QuadraticBezierCurve3(s, p, e)); a = e;
  }
  c.add(new T.LineCurve3(a, P[P.length - 1]));
  c.arcLengthDivisions = 600;
  return c;
}
// 蛇形盤管的點：從左上進、往下折
function serp(w, h, rows, o = [0, 0, 0], flip = 1, up = 1) {
  const a = [];
  for (let i = 0; i < rows; i++) {
    const y = up * (h / 2 - i * h / (rows - 1)), l = [-w / 2 * flip, y, 0], r = [w / 2 * flip, y, 0];
    (i % 2 ? [r, l] : [l, r]).forEach(p => a.push([p[0] + o[0], p[1] + o[1], p[2] + o[2]]));
  }
  return a;
}
// 把幾段點接成一條，並回傳每段接點在全長的比例
function chain(segs) {
  const pts = [], b = [0]; let L = 0, last = null;
  segs.forEach(s => {
    s.forEach(p => {
      if (last) { const d = Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); if (d < 1e-4) return; L += d; }
      pts.push(p); last = p;
    }); b.push(L);
  });
  return { pts, b: b.map(x => x / L) };
}

const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, metalness: o.m ?? .15, roughness: o.r ?? .5, transparent: o.o != null, opacity: o.o ?? 1, depthWrite: o.o == null, side: o.two || o.o != null ? T.DoubleSide : T.FrontSide, emissive: o.e || 0 });

function rbGeo(w, h, d, r = .12) {
  r = Math.min(r, w / 2.01, h / 2.01); const s = new T.Shape(), x = w / 2, y = h / 2, b = Math.min(.05, d / 4, r / 2);
  const X = x - b, Y = y - b, q = r;
  s.moveTo(-X + q, -Y); s.lineTo(X - q, -Y); s.quadraticCurveTo(X, -Y, X, -Y + q); s.lineTo(X, Y - q); s.quadraticCurveTo(X, Y, X - q, Y);
  s.lineTo(-X + q, Y); s.quadraticCurveTo(-X, Y, -X, Y - q); s.lineTo(-X, -Y + q); s.quadraticCurveTo(-X, -Y, -X + q, -Y);
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(d - 2 * b) / 2); return g;
}

function makeScene(labelHost) {
  const g = new T.Group(), ticks = [], labels = [];
  const S = { g, ticks, labels, look: null };
  const put = (o, p) => { if (p) o.position.set(...p); (S.into || g).add(o); return o; };
  const mesh = (geo, m, p, sh = true) => { const o = new T.Mesh(geo, m); o.castShadow = sh && !m.transparent; o.receiveShadow = !m.transparent; return put(o, p); };
  S.put = put; S.mesh = mesh;
  S.group = (p, f) => { const o = new T.Group(), old = S.into; put(o, p); S.into = o; if (f) f(o); S.into = old; return o; };
  S.box = (w, h, d, c, p, o = {}) => mesh(o.sharp ? new T.BoxGeometry(w, h, d) : rbGeo(w, h, d, o.rad ?? .1), mat(c, o), p);
  S.cyl = (r, h, c, p, o = {}) => { const m = mesh(new T.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 36, 1, !!o.open), mat(c, o), p); if (o.ax === 'x') m.rotation.z = Math.PI / 2; if (o.ax === 'z') m.rotation.x = Math.PI / 2; return m; };
  S.ball = (r, c, p, o = {}) => mesh(new T.SphereGeometry(r, 28, 20), mat(c, o), p);
  S.ring = (r, t, c, p, o = {}) => { const m = mesh(new T.TorusGeometry(r, t, 12, 48), mat(c, o), p); if (o.ax === 'y') m.rotation.x = Math.PI / 2; if (o.ax === 'x') m.rotation.y = Math.PI / 2; return m; };
  S.lathe = (pts, c, p, o = {}) => { const m = mesh(new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), 48, o.ps ?? 0, o.pl ?? TAU), mat(c, { two: true, ...o }), p); if (o.ax === 'x') m.rotation.z = -Math.PI / 2; return m; };
  S.ex = (shape, d, c, p, o = {}) => { const e = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: !o.flat, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 48 }); e.translate(0, 0, -d / 2); return mesh(e, mat(c, o), p); };
  S.tube = (pts, r = .1, c = C.cu, o = {}) => {
    if (o.o != null && c === C.cu) { c = C.gl; o = { m: .2, ...o, o: Math.min(o.o, .34) }; }
    const cv = pts.getPoint ? pts : path(pts, o.bend), m = mesh(new T.TubeGeometry(cv, clamp(Math.round(cv.getLength() * 9), 20, 1100), r, 12), mat(c, { m: .55, r: .35, ...o }));
    m.curve = cv; return m;
  };
  S.floor = y => { const m = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .17 })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; g.add(m); return m; };
  S.tick = f => (ticks.push(f), f);
  S.spin = (o, ax, w) => S.tick((t, dt) => { o.rotation[ax] += dt * (typeof w === 'function' ? w() : w); });

  // 沿管線流動的粒子
  S.flow = (cv, o = {}) => {
    if (!cv.getPoint) cv = path(cv, o.bend);
    const N = o.n || 60, K = 500, L = []; for (let i = 0; i <= K; i++) L.push(cv.getPoint(i / K));
    const im = new T.InstancedMesh(new T.SphereGeometry(1, 9, 7), new T.MeshStandardMaterial({ roughness: .4, metalness: 0 }), N);
    im.frustumCulled = false; const M = new T.Matrix4(), col = new T.Color();
    const p = []; for (let i = 0; i < N; i++) p.push({ s: (i + rnd(i)) / N, a: rnd(i, 1) * TAU, q: Math.sqrt(rnd(i, 2)) });
    const f = { r: .06, spread: .05, spd: .08, on: true, im, ...o, tick(t, dt) {
      im.visible = !!f.on; if (!f.on) return;
      for (let i = 0; i < N; i++) {
        const q = p[i]; q.s += dt * f.spd * (f.vel ? f.vel(q.s) : 1); if (q.s >= 1) q.s -= 1; if (q.s < 0) q.s += 1;
        const x = q.s * K, k = Math.min(K - 1, x | 0), a = L[k], b = L[k + 1], w = x - k, sp = (typeof f.spread === 'function' ? f.spread(q.s) : f.spread) * q.q;
        const r = f.r * (f.size ? f.size(q.s, i) : 1);
        M.makeScale(r, r, r); M.setPosition(lerp(a.x, b.x, w) + Math.cos(q.a) * sp, lerp(a.y, b.y, w) + Math.sin(q.a) * sp, lerp(a.z, b.z, w) + Math.sin(q.a * 2 + 1) * sp);
        im.setMatrixAt(i, M); im.setColorAt(i, typeof f.color === 'function' ? f.color(q.s, i) : col.set(f.color ?? C.cg));
      }
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    } };
    delete f.n; f.tick(0, 0); ticks.push(f.tick); put(im); return f;
  };
  // 自由粒子：fn(i,t,o,dt) 設定 o.x o.y o.z o.s（大小） o.c（顏色）
  S.dots = (N, o, fn) => {
    const im = new T.InstancedMesh(o.geo || new T.SphereGeometry(1, 9, 7), new T.MeshStandardMaterial({ roughness: .4, metalness: 0, transparent: o.o != null, opacity: o.o ?? 1, depthWrite: o.o == null }), N);
    im.frustumCulled = false; const M = new T.Matrix4(), q = { x: 0, y: 0, z: 0, s: 1, c: o.c ?? C.cg }, col = new T.Color(), r = o.r || .06;
    const f = (t, dt, v) => {
      for (let i = 0; i < N; i++) {
        q.s = 1; q.sy = 0; q.c = o.c ?? C.cg; fn(i, t, q, dt, v);
        const s = Math.max(1e-5, q.s * r); M.makeScale(s, q.sy ? s * q.sy : s, s); M.setPosition(q.x, q.y, q.z); im.setMatrixAt(i, M);
        im.setColorAt(i, q.c.isColor ? q.c : col.set(q.c));
      }
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    };
    f.im = im; ticks.push(f); put(im); return f;
  };
  // 氣流：一束平行的長條
  S.air = o => {
    const N = o.n || 26, d = new T.Vector3(...o.dir), len = d.length(), im = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ roughness: .6, transparent: true, opacity: .85, depthWrite: false }), N); im.renderOrder = 3;
    im.frustumCulled = false; const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize()), M = new T.Matrix4(), pos = new T.Vector3(), sc = new T.Vector3();
    const U = o.u || [0, 1, 0], W = o.w || [0, 0, 1], f = { spd: .45, amt: 1, on: true, color: G([0, o.c0 ?? C.al], [1, o.c1 ?? C.al]), ...o };
    f.tick = (t, dt) => {
      im.visible = !!f.on; f.ph = (f.ph || 0) + dt * f.spd;
      for (let i = 0; i < N; i++) {
        const s = (f.ph + rnd(i, 3)) % 1, a = rnd(i) - .5, b = rnd(i, 1) - .5, e = Math.sin(Math.PI * s), curl = o.curl ? o.curl * s * s : 0;
        pos.set(o.from[0] + d.x * s + U[0] * a + W[0] * b, o.from[1] + d.y * s + U[1] * a + W[1] * b + curl, o.from[2] + d.z * s + U[2] * a + W[2] * b);
        const k = i / N < f.amt ? 1 : 0; sc.set(.34 * e * k + 1e-5, .05 * e * k + 1e-5, .05 * e * k + 1e-5); M.compose(pos, q, sc); im.setMatrixAt(i, M); im.setColorAt(i, f.color(s));
      }
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    };
    f.tick(0, 0); ticks.push(f.tick); put(im); return f;
  };
  S.arrow = (a, b, c = C.bk, r = .07) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(), o = new T.Group(), m = mat(c, { r: .6 });
    const s = new T.Mesh(new T.CylinderGeometry(r, r, L - r * 4, 14), m), h = new T.Mesh(new T.ConeGeometry(r * 2.6, r * 4.4, 20), m); s.position.y = (L - r * 4) / 2; h.position.y = L - r * 2.2;
    o.add(s, h); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); o.mat = m; return put(o, a);
  };
  // 文字標籤（HTML，跟著 3D 點走）
  S.label = (txt, at, kind = '', off) => {
    const el = document.createElement('div'); el.className = 'lb ' + kind; labelHost.append(el);
    const l = { el, par: S.into || null, at: Array.isArray(at) ? new T.Vector3(...at) : at, off: off ? new T.Vector3(...off) : null, on: true, w: 0, h: 0, txt: null, kind,
      set(s, k) { if (s !== l.txt) { l.txt = s; el.textContent = s; l.w = 0; } if (k != null && k !== l.kind) { l.kind = k; el.className = 'lb ' + k; } return l; },
      move(x, y, z) { l.at.set(x, y, z); return l; }, show(b) { l.on = !!b; return l; } };
    l.set(txt); labels.push(l); return l;
  };
  // 畫布看板
  S.board = (w, h, p, draw, o = {}) => {
    const cv = document.createElement('canvas'), k = o.k || 130; cv.width = w * k; cv.height = h * k; const x = cv.getContext('2d');
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    const gp = S.group(p, () => { if (!o.bare) S.box(w + .16, h + .16, .1, o.frame ?? C.dk, [0, 0, -.07]); mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, toneMapped: false }), [0, 0, 0], false); });
    const b = { g: gp, cv, x, W: cv.width, H: cv.height, k, paint(f) { x.save(); x.fillStyle = o.bg || '#fff'; x.fillRect(0, 0, cv.width, cv.height); f(x, cv.width, cv.height); x.restore(); tx.needsUpdate = true; }, at: (px, py, z = .06) => [px / k - w / 2, h / 2 - py / k, z] };
    if (draw) b.paint(draw); return b;
  };
  // 壓力錶
  S.gauge = (p, o = {}) => {
    const r = o.r || .8, max = o.max || 4, min = o.min || 0, A = f => (225 - 270 * f) * Math.PI / 180;
    const cv = document.createElement('canvas'); cv.width = cv.height = 320; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 320); x.translate(160, 160);
    const n = o.div || 8; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= n * 5; i++) { const a = A(i / n / 5), big = i % 5 === 0; x.lineWidth = big ? 5 : 2; x.strokeStyle = '#222'; x.beginPath(); x.moveTo(Math.cos(a) * 136, -Math.sin(a) * 136); x.lineTo(Math.cos(a) * (big ? 116 : 126), -Math.sin(a) * (big ? 116 : 126)); x.stroke(); if (big) { x.fillStyle = '#222'; x.font = '700 25px ' + FONT; x.fillText(+(min + (max - min) * i / n / 5).toFixed(2), Math.cos(a) * 92, -Math.sin(a) * 92); } }
    x.font = '700 26px ' + FONT; x.fillStyle = '#555'; x.fillText(o.unit || 'MPa', 0, 66);
    if (o.name) { x.font = '900 34px ' + FONT; x.fillStyle = '#' + new T.Color(o.c || C.bk).getHexString(); x.fillText(o.name, 0, 112); }
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; let nd;
    const gp = S.group(p, () => {
      S.cyl(r * 1.08, .26, o.c ?? C.dk, [0, 0, -.14], { ax: 'z', seg: 48 }); const f = mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: tx, toneMapped: false }), [0, 0, .005], false); S.ring(r * 1.02, .05, o.c ?? C.dk, [0, 0, .01], { m: .4 });
      nd = S.group([0, 0, .04], () => { S.box(r * .98, .05, .03, C.hg, [r * .3, 0, 0], { rad: .02 }); S.cyl(.07, .06, C.bk, [0, 0, .01], { ax: 'z' }); });
    });
    const q = { g: gp, v: o.v ?? min, cur: o.v ?? min, shake: 0, set(v) { q.v = v; return q; } };
    S.tick((t, dt) => { q.cur = lerp(q.cur, q.v, 1 - Math.exp(-dt * 5)); if (!dt) q.cur = lerp(q.cur, q.v, .12); const s = q.shake ? Math.sin(t * 17) * q.shake + Math.sin(t * 29) * q.shake * .5 : 0; nd.rotation.z = A(clamp((q.cur + s - min) / (max - min), -.02, 1.03)); });
    nd.rotation.z = A((q.v - min) / (max - min)); return q;
  };
  // 溫度計
  S.thermo = (p, h = 2, o = {}) => {
    let bar, b; const gp = S.group(p, () => { S.cyl(.14, h, C.wh, [0, h / 2, 0], { o: .35 }); S.ball(.24, C.wh, [0, -.08, 0], { o: .35 }); b = S.ball(.17, C.hg, [0, -.08, 0]); bar = S.cyl(.075, 1, C.hg, [0, .5, 0]); for (let i = 1; i < 6; i++) S.box(.1, .02, .02, C.dk, [.17, h * i / 6, 0], { sharp: true }); });
    return { g: gp, set(f, c) { f = clamp(f, .02, 1); bar.scale.y = f * h; bar.position.y = f * h / 2; if (c != null) { bar.material.color.set(c); b.material.color.set(c); } } };
  };
  // 風扇葉片
  S.fan = (p, r = 1, o = {}) => {
    const sh = new T.Shape(); sh.moveTo(.12, -.06); sh.quadraticCurveTo(r * .5, -r * .28, r * .95, -r * .18); sh.quadraticCurveTo(r * 1.02, r * .1, r * .82, r * .34); sh.quadraticCurveTo(r * .4, r * .2, .12, .1);
    return S.group(p, a => { const n = o.n || 3; for (let i = 0; i < n; i++) { const q = S.group([0, 0, 0], () => { const m = S.ex(sh, .03, o.c ?? C.dk, [0, 0, 0], { r: .5 }); m.rotation.x = -.42; }); q.rotation.z = i * TAU / n; } S.cyl(r * .17, .28, o.c ?? C.dk, [0, 0, 0], { ax: 'z' }); });
  };
  // 鰭片盤管；回傳冷媒走的點
  S.coil = (p, w, h, o = {}) => {
    const rows = o.rows || 6, d = o.d || .5, R = o.R || .085, pts = serp(w, h - .5, rows, p, o.flip || 1, o.up || 1);
    const n = Math.round(w / .17), im = new T.InstancedMesh(new T.BoxGeometry(.022, h, d), mat(o.fin ?? C.al, { o: o.fo ?? .34, m: .3, r: .4 }), n), M = new T.Matrix4();
    for (let i = 0; i < n; i++) { M.makeTranslation(p[0] - w / 2 + .22 + (w - .44) * i / (n - 1), p[1], p[2]); im.setMatrixAt(i, M); } im.renderOrder = 2; put(im);
    [-1, 1].forEach(s => S.box(.05, h + .06, d + .06, C.st, [p[0] + s * (w / 2 - .08), p[1], p[2]], { m: .5, sharp: true, o: .8 }));
    const t = o.tube === false ? null : S.tube(pts, R, C.gl, { o: .34, bend: .16, m: .2 }); return { pts, fins: im, tube: t, n };
  };
  // 壓縮機外殼（含儲液器）
  S.comp = (p, s = 1, o = {}) => S.group(p, a => {
    const c = o.c ?? C.dk, op = o.o != null ? { o: o.o } : {}; a.scale.setScalar(s);
    S.cyl(.72, 1.35, c, [0, 0, 0], { m: .4, r: .4, ...op }); const u = S.ball(.72, c, [0, .67, 0], { m: .4, r: .4, ...op }); u.scale.y = .42; const d = S.ball(.72, c, [0, -.67, 0], { m: .4, r: .4, ...op }); d.scale.y = .32;
    if (o.o == null) { S.ring(.73, .035, C.bk, [0, .62, 0], { ax: 'y' }); S.ring(.73, .035, C.bk, [0, -.62, 0], { ax: 'y' }); }
    for (let i = 0; i < 3; i++) { const q = i * TAU / 3 + .5; S.cyl(.13, .14, C.bk, [Math.cos(q) * .78, -.93, Math.sin(q) * .78]); S.box(.4, .06, .3, C.st, [Math.cos(q) * .66, -.84, Math.sin(q) * .66], { m: .5 }); }
    if (o.acc !== false) { S.cyl(.25, .8, c, [-1.08, .1, 0], { m: .4, r: .4 }); [.5, -.3].forEach((y, i) => { const q = S.ball(.25, c, [-1.08, y, 0], { m: .4, r: .4 }); q.scale.y = .6; }); S.tube([[-1.08, -.4, 0], [-1.08, -.62, 0], [-.6, -.62, 0]], .07, C.cu, { bend: .15 }); }
    S.box(.3, .22, .16, C.wh, [0, .3, .74], { rad: .04 });
  });
  // 室外機、室內機
  S.outdoor = (p, o = {}) => S.group(p, a => {
    const w = 2.7, h = 2, d = 1.05, op = o.open ? { o: .16 } : {};
    S.box(w, h, d, C.wh, [0, 0, 0], { r: .45, ...op }); [-.95, .95].forEach(x => S.box(.4, .12, 1.15, C.dk, [x, -1.06, 0]));
    for (let i = 1; i <= 5; i++) S.ring(.155 * i, .016, C.bk, [-.38, 0, d / 2 + .05]); for (let i = 0; i < 4; i++) { const b = S.box(1.56, .025, .025, C.bk, [-.38, 0, d / 2 + .05], { sharp: true }); b.rotation.z = i * Math.PI / 4; }
    if (!o.open) { S.cyl(.8, .02, C.bk, [-.38, 0, d / 2 + .005], { ax: 'z' }); S.box(.02, h - .2, .02, C.st, [.62, 0, d / 2 + .01], { sharp: true }); }
    a.fan = S.fan([-.38, 0, d / 2 - (o.open ? .15 : -.03)], .74, { c: C.dk }); S.spin(a.fan, 'z', () => -(a.w ?? 7));
  });
  S.indoor = (p, o = {}) => S.group(p, a => {
    const op = o.open ? { o: .2 } : {}; S.box(3.3, .95, .72, C.wh, [0, 0, 0], { rad: .22, r: .35, ...op });
    a.lv = S.box(2.7, .04, .3, C.st, [0, -.43, .3], { sharp: true }); a.lv.rotation.x = .6; S.box(2.7, .1, .05, C.bk, [0, -.38, .345], { sharp: true, ...(o.open ? { o: .5 } : {}) }); S.ball(.035, 0x2fc46b, [1.4, -.2, .37], { e: 0x1c8a48 });
  });
  // 鋼瓶
  S.tank = (p, o = {}) => S.group(p, a => {
    const r = o.r || .6, h = o.h || 2.2, c = o.c ?? C.st, op = o.o != null ? { o: o.o } : {};
    S.cyl(r, h, c, [0, 0, 0], { r: .45, ...op }); const u = S.ball(r, c, [0, h / 2, 0], { r: .45, ...op }); u.scale.y = .55; const d = S.ball(r, c, [0, -h / 2, 0], { r: .45, ...op }); d.scale.y = .3;
    S.cyl(.1, .36, C.br, [0, h / 2 + r * .55 + .12, 0], { m: .6 }); S.cyl(.17, .09, o.k ?? C.hg, [0, h / 2 + r * .55 + .35, 0]);
    if (!o.bare) S.ring(r * .8, .045, c, [0, h / 2 + r * .55 + .28, 0], { ax: 'y' });
  });
  // 手輪閥
  S.valve = (p, o = {}) => S.group(p, a => {
    S.box(.42, .34, .34, C.br, [0, 0, 0], { m: .6, r: .35 }); S.cyl(.06, .4, C.st, [0, .3, 0], { m: .6 }); a.k = S.group([0, .5, 0], () => { S.cyl(.24, .08, o.c ?? C.hg, [0, 0, 0], { seg: 8 }); S.box(.07, .1, .4, C.wh, [0, .01, 0], { rad: .02 }); });
  });
  // 真空泵
  S.pump = p => S.group(p, () => { S.box(1.9, .14, .95, C.bk, [0, -.62, 0]); S.cyl(.42, 1, C.ye, [-.4, -.1, 0], { ax: 'x', r: .4 }); for (let i = 0; i < 6; i++) S.ring(.43, .02, C.br, [-.8 + i * .15, -.1, 0], { ax: 'x' }); S.box(.8, .95, .8, C.dk, [.52, -.08, 0]); S.cyl(.17, .03, C.oil, [.52, -.2, .41], { ax: 'z', e: 0x3a2c00 }); S.cyl(.09, .3, C.br, [.3, .5, 0], { m: .6 }); S.tube([[-.75, .3, 0], [-.75, .72, 0], [.75, .72, 0], [.75, .35, 0]], .06, C.bk, { bend: .2, m: 0 }); });
  // 火焰
  S.flame = (p, s = 1, c1 = C.hl, c2 = C.ye) => { const a = S.group(p, () => { S.lathe([[0, 0], [.2, .1], [.26, .3], [.16, .62], [0, 1]], c1, [0, 0, 0], { o: .75, e: 0x883300 }); S.lathe([[0, .04], [.11, .12], [.13, .28], [.07, .46], [0, .64]], c2, [0, 0, 0], { o: .95, e: 0x886600 }).renderOrder = 4; }); a.k = s; S.tick(t => a.scale.set(a.k, a.k * (1 + .16 * Math.sin(t * 13) + .08 * Math.sin(t * 23)), a.k)); return a; };
  return S;
}

// 舞台：相機、燈光、標籤排版
function makeStage(host, canvas, labelHost) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 200);
  { // 簡單的攝影棚環境，讓金屬有反光
    const e = new T.Scene(), b = new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x9aa0a5, side: T.BackSide })); e.add(b);
    [[0, 9, 0, 12, .2, 12, 3], [-9, 2, 0, .2, 8, 10, 2.2], [9, 1, 4, .2, 6, 5, 1.4], [0, 2, 9, 8, 5, .2, 1.5]].forEach(q => { const m = new T.Mesh(new T.BoxGeometry(q[3], q[4], q[5]), new T.MeshBasicMaterial({ color: new T.Color(q[6], q[6], q[6]) })); m.position.set(q[0], q[1], q[2]); e.add(m); });
    const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(e, .03).texture; pm.dispose();
  }
  sc.add(new T.HemisphereLight(0xffffff, 0xb8b0a4, .6)); const sun = new T.DirectionalLight(0xffffff, 1.55); sun.position.set(-5, 11, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sc.add(sun);
  const st = { S: null, tp: null, t: 0, speed: 1, play: true, names: true, v: {}, az: 0, el: 0, z: 1, sway: 1, pad: [4, 4], air: 1.03 };
  const c = { at: new T.Vector3(), z: 1 }; let W = 1, H = 1; const p3 = new T.Vector3();
  const size = () => { W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (st.S) { place(); R.render(sc, cam); names(); } };
  
  st.load = tp => {
    if (st.S) { sc.remove(st.S.g); st.S.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
    labelHost.textContent = ''; const S = makeScene(labelHost); st.S = S; st.tp = tp; st.t = 0; st.reset(); st.v = {}; (tp.ctl || []).forEach(k => st.v[k.id] = k.v);
    const f = tp.build(S, st.v); if (f) S.tick(f); sc.add(S.g); const a = tp.at || [0, 0, 0]; c.at.set(...a); c.z = 1; for (let i = 0; i < 2; i++) S.ticks.forEach(k => k(st.t, 0, st.v));
  };
  st.reset = () => { const k = st.tp?.cam || [-18, 14]; st.az = k[0]; st.el = k[1]; st.z = 1; st.sway = 1; st.goal = null; };
  const place = () => {
    const tp = st.tp, S = st.S, L = st.focus || S.look, ft = tp.fit || [10, 6.4], at = L ? L : (tp.at || [0, 0, 0]);
    c.at.lerp(p3.set(at[0], at[1], at[2]), .09); c.z = lerp(c.z, L ? (st.focus && W < H ? L[4] || L[3] * 1.15 : L[3]) : 1, .09);
    const th = Math.tan(cam.fov * Math.PI / 360), d = Math.max(ft[1] / 2 / th * H / Math.max(60, H - st.pad[0] - st.pad[1]), ft[0] / 2 / th / cam.aspect) * st.air / (st.z * c.z) + (tp.dep ?? 1);
    if (st.goal) { st.az = lerp(st.az, st.goal[0], .07); st.el = lerp(st.el, st.goal[1], .07); }
    const a = (st.az + (st.play && st.sway ? Math.sin(st.t * .35) * 7 : 0)) * Math.PI / 180, e = st.el * Math.PI / 180;
    cam.position.set(c.at.x + Math.sin(a) * Math.cos(e) * d, c.at.y + Math.sin(e) * d, c.at.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(c.at); cam.setViewOffset(W, H, 0, (st.pad[1] - st.pad[0]) / 2, W, H); cam.updateMatrixWorld();
  };
  const names = () => {
    const done = [];
    st.S.labels.forEach(l => {
      let par = true, o = l.at.isObject3D ? l.at : l.par; while (o) { if (!o.visible) par = false; o = o.parent; }
      const on = st.names && l.on && par; l.el.style.display = on ? '' : 'none'; if (!on) return;
      if (l.at.isObject3D) { l.at.getWorldPosition(p3); if (l.off) p3.add(l.off); } else { p3.copy(l.at); if (l.par) l.par.localToWorld(p3); }
      p3.project(cam); if (st.focus && (Math.abs(p3.x) > .98 || Math.abs(p3.y) > 1)) { l.el.style.display = 'none'; return; } if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
      let x = (p3.x + 1) / 2 * W - l.w / 2, y = (1 - p3.y) / 2 * H - l.h - 7; x = clamp(x, 4, Math.max(4, W - l.w - 4));
      for (let k = 0; k < 6; k++) { const h = done.find(q => x < q.x + q.w + 3 && x + l.w + 3 > q.x && y < q.y + q.h + 2 && y + l.h + 2 > q.y); if (!h) break; y = (l.dirn ?? (y + l.h / 2 < h.y + h.h / 2 ? -1 : 1)) < 0 ? h.y - l.h - 3 : h.y + h.h + 3; }
      y = clamp(y, st.pad[0], H - l.h - st.pad[1]); done.push({ x, y, w: l.w, h: l.h }); l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    });
  };
  let last = 0; st.frame = now => {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (!st.S) return; const d = st.play ? dt * st.speed : 0; st.t += d;
    st.S.ticks.forEach(k => k(st.t, d, st.v)); place(); R.render(sc, cam); names();
  };
  const loop = n => { requestAnimationFrame(loop); if (!document.hidden && !st.hold) st.frame(n); }; st.run = () => requestAnimationFrame(loop);
  // 拖曳旋轉、滾輪與兩指縮放
  const pt = new Map(); let pin = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('button,input')) return; pt.set(e.pointerId, [e.clientX, e.clientY]); host.setPointerCapture(e.pointerId); st.sway = 0; st.goal = null; pin = 0; });
  host.addEventListener('pointermove', e => {
    const q = pt.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY;
    if (pt.size === 1) { st.az -= dx * .35; st.el = clamp(st.el + dy * .3, -12, 80); } else { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) st.z = clamp(st.z * d / pin, .6, 4); pin = d; }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => host.addEventListener(k, e => { pt.delete(e.pointerId); pin = 0; }));
  host.addEventListener('wheel', e => { e.preventDefault(); st.z = clamp(st.z * Math.exp(-e.deltaY * .0012), .6, 4); }, { passive: false });
  size(); const ro = new ResizeObserver(size); ro.observe(host); return st;
}

// 飽和壓力表（表壓 MPa，-40～60°C 每 5°C 一筆，露點側）。數值由 CoolProp 計算。
const PT = { R32: [.076, .120, .172, .233, .304, .387, .481, .589, .712, .850, 1.006, 1.179, 1.373, 1.588, 1.826, 2.089, 2.377, 2.693, 3.040, 3.419, 3.832], R410A: [.074, .117, .168, .228, .298, .379, .471, .577, .697, .832, .983, 1.153, 1.342, 1.551, 1.782, 2.037, 2.317, 2.625, 2.962, 3.330, 3.734], R22: [.004, .031, .063, .100, .144, .195, .253, .320, .397, .483, .580, .688, .809, .943, 1.091, 1.253, 1.432, 1.628, 1.841, 2.074, 2.326], R134a: [-.050, -.035, -.017, .005, .031, .063, .099, .142, .191, .248, .313, .387, .470, .564, .669, .786, .915, 1.059, 1.217, 1.390, 1.580], R404A: [.030, .062, .101, .146, .199, .260, .329, .409, .499, .600, .714, .842, .983, 1.140, 1.313, 1.504, 1.714, 1.943, 2.195, 2.470, 2.770] };
const psat = (r, c) => { const a = PT[r], x = clamp((c + 40) / 5, 0, 20), i = Math.min(19, x | 0), k = x - i, L = v => Math.log(v + .101325); return Math.exp(lerp(L(a[i]), L(a[i + 1]), k)) - .101325; };

// 線圈
const helix = (a, b, r, turns, n = 26) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(), z = d.clone().normalize(), u = new T.Vector3(0, 0, 1).cross(z).normalize(), w = z.clone().cross(u), p = [a]; for (let i = 0; i <= turns * n; i++) { const q = i / n * TAU, c = A.clone().addScaledVector(z, L * (.12 + .76 * i / (turns * n))).addScaledVector(u, Math.cos(q) * r).addScaledVector(w, Math.sin(q) * r); p.push([c.x, c.y, c.z]); } p.push(b); return p; };

const CH = [], BOOK = [];
const chapter = name => CH.push(name);
const topic = o => { o.ch = CH.length - 1; BOOK.push(o); };
