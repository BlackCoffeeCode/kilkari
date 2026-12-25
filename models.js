/* Kilkari 3D models. Everything is built from code: no model files, no photos. */
/* phones get plainer materials, fewer polygons and no live shadows */
const LITE = matchMedia('(pointer:coarse)').matches || innerWidth < 820;
const Models = (() => {
  const q = (n, min = 8) => LITE ? Math.max(min, Math.round(n * .55)) : n;
  const T = THREE, V = (x, y, z = 0) => new T.Vector3(x, y, z);
  const C = { coral: '#f0647d', teal: '#1fa79f', sun: '#ffb81f', lav: '#9a78c9', ink: '#3a2420', white: '#ffffff', sky: '#6fc3ec', gold: '#e2a93b' };

  /* ---------- materials ---------- */
  const cache = {};
  const plain = ({ clearcoat, clearcoatRoughness, sheen, sheenRoughness, sheenColor, ...o }) => new T.MeshStandardMaterial(o);
  const mat = (color, kind = 'toy', extra) => {
    const key = color + kind;
    if (!extra && cache[key]) return cache[key];
    const o = {
      toy: { roughness: .34, clearcoat: .45, clearcoatRoughness: .2, envMapIntensity: .85 },
      cloth: { roughness: .9, sheen: .35, sheenRoughness: .5, sheenColor: new T.Color(color), envMapIntensity: .8, side: T.DoubleSide },
      plush: { roughness: .95, sheen: .6, sheenRoughness: .4, sheenColor: new T.Color(color).lerp(new T.Color('#fff'), .15), envMapIntensity: .8 },
      matte: { roughness: .8 },
      gold: { roughness: .35, metalness: .55, side: T.DoubleSide },
      glow: { emissive: new T.Color(color), emissiveIntensity: .75, roughness: .6 }
    }[kind];
    const m = LITE ? plain({ color, ...o, ...extra }) : new T.MeshPhysicalMaterial({ color, ...o, ...extra });
    if (!extra && kind !== 'glow') m.userData.kind = kind;
    return extra ? m : (cache[key] = m);
  };
  const mesh = (g, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
  };
  const group = (...kids) => { const g = new T.Group(); kids.flat().forEach(k => k && g.add(k)); return g; };
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(r < .13 ? new T.SphereGeometry(r, 14, 10) : new T.SphereGeometry(r, q(36), q(26)), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
  const cyl = (a, b, h, m, x, y, z, seg = q(48)) => mesh(new T.CylinderGeometry(a, b, h, seg), m, x, y, z);
  const tube = (pts, r, m, smooth = true, caps = true) => {
    const curve = smooth && pts.length > 2 ? new T.CatmullRomCurve3(pts) : new T.LineCurve3(pts[0], pts[pts.length - 1]);
    const g = group(mesh(new T.TubeGeometry(curve, smooth ? (r < .07 ? 20 : q(48)) : 1, r, r < .07 ? 8 : q(24, 12)), m));
    if (caps) [pts[0], pts[pts.length - 1]].forEach(p => g.add(ball(r, m, p.x, p.y, p.z)));
    return g;
  };
  const rbox = (w, h, d, r, m, x, y, z) => {
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI);
    s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const bv = Math.min(r * .6, d * .3), g = new T.ExtrudeGeometry(s, { depth: d - bv * 2, bevelSize: bv, bevelThickness: bv, bevelOffset: -bv, bevelSegments: q(4, 2), curveSegments: q(8, 4) });
    g.translate(0, 0, -(d - bv * 2) / 2);
    return mesh(g, m, x, y, z);
  };
  const heart = (size, m, x, y, z) => {
    const s = new T.Shape();
    s.moveTo(0, -.9); s.bezierCurveTo(-.5, -.45, -1, -.1, -1, .35); s.bezierCurveTo(-1, .85, -.3, 1, 0, .45);
    s.bezierCurveTo(.3, 1, 1, .85, 1, .35); s.bezierCurveTo(1, -.1, .5, -.45, 0, -.9);
    const g = new T.ExtrudeGeometry(s, { depth: .25, bevelSize: .22, bevelThickness: .28, bevelSegments: q(8, 4), curveSegments: q(20, 10) });
    g.translate(0, 0, -.12);
    const o = mesh(g, m, x, y, z); o.scale.setScalar(size); return o;
  };
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };

  /* ---------- the kilkari letters, as in the logo ---------- */
  const R = .3;
  const glyph = {
    k: [1.05, m => [tube([V(0, 0), V(0, 2.7)], R, m, false), tube([V(.1, .75), V(.98, 1.55)], R, m, false), tube([V(.4, 1), V(1.05, 0)], R, m, false)]],
    i: [0, m => [tube([V(0, 0), V(0, 1.45)], R, m, false), ball(R * 1.18, m, 0, 2.3, 0)]],
    l: [0, m => [tube([V(0, 0), V(0, 2.7)], R, m, false)]],
    a: [1.35, m => { const t = mesh(new T.TorusGeometry(.7, R, q(28), q(72)), m, .68, .72); t.scale.set(1, 1.02, 1); return [t, tube([V(1.36, 0), V(1.36, 1.45)], R, m, false)]; }],
    r: [.85, m => [tube([V(0, 0), V(0, 1.45)], R, m, false), tube([V(0, .75), V(.2, 1.2), V(.5, 1.42), V(.85, 1.42)], R, m)]],
    j: [0, m => [tube([V(0, 0), V(0, 1.45)], R, m, false), heart(.46, mat(C.coral), 0, 2.42, 0)]]
  };
  function word() {
    const g = group(), cols = [C.coral, C.teal, C.sun, C.lav, C.coral, C.teal, C.sun];
    let x = 0; const gap = .96;
    g.userData.letters = [...'kilkarj'].map((ch, i) => {
      const [w, make] = glyph[ch], l = group(make(mat(cols[i])));
      l.children.forEach(k => k.position.x -= w / 2);
      const holder = group(l); holder.position.x = x + w / 2; x += w + gap;
      holder.userData = { inner: l, s: 0, v: 0, i }; g.add(holder); return holder;
    });
    const half = (x - gap) / 2; g.userData.letters.forEach(l => l.position.x -= half);
    return g;
  }
  function face(asleep) {
    const m = mat(C.ink), g = group();
    [-1, 1].forEach(s => {
      g.add(asleep ? tube([V(s * .42 - .15, .08), V(s * .42, 0), V(s * .42 + .15, .08)], .035, m) : ball(.085, m, s * .4, .08, 0, 1, 1.25, .6));
      g.add(ball(.13, mat('#ff8f8f'), s * .68, -.16, -.06, 1.2, .8, .3));
    });
    g.add(tube([V(-.17, -.12), V(0, -.23), V(.17, -.12)], .035, m));
    return g;
  }
  const cloud = (s, x, y, z) => { const m = mat('#ffffff', 'matte'), g = group(ball(.8, m, 0, 0, 0), ball(.6, m, -.85, -.15, 0), ball(.65, m, .8, -.1, 0), ball(.45, m, 1.45, -.28, 0), ball(.4, m, -1.45, -.3, 0)); g.scale.set(s, s * .8, s * .7); g.position.set(x, y, z); return g; };
  const balloon = (color, x, y, z, s = 1) => {
    const pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; pts.push(new T.Vector2(Math.sin(a) * .7 * (1 + .12 * Math.cos(a)), Math.cos(a) * .85)); }
    const g = group(mesh(new T.LatheGeometry(pts.reverse(), 40), mat(color)), mesh(new T.ConeGeometry(.12, .16, 16), mat(color), 0, -.9, 0),
      tube([V(0, -.95), V(.1, -1.5), V(-.08, -2.1), V(.04, -2.7)], .014, mat('#ffffff', 'matte'), true, false));
    g.position.set(x, y, z); g.scale.setScalar(s); g.userData = { y, x }; return g;
  };

  function letters() {
    const root = group(), rock = group(), w = word(), k = .03;
    w.userData.letters.forEach(l => { l.position.y = k * l.position.x ** 2; l.rotation.z = Math.atan(2 * k * l.position.x) * .8; l.userData.y0 = l.position.y; });
    const arc = []; for (let x = -6.6; x <= 6.6; x += .55) arc.push(V(x, k * x * x - .58));
    rock.add(w, tube(arc, .24, mat(C.coral)));
    const sun = group(ball(1.5, mat('#ffcf3d'), 0, 0, 0, 1, 1, .6)), f = face(); f.scale.setScalar(1.25); f.position.set(0, 0, .86); sun.add(f);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; sun.add(ball(.24, mat('#ffb01f'), Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0, 1, 1, .7)); }
    sun.position.set(2.1, 3.7, -3.2);
    const bl = [balloon('#4fb4ea', -6.3, 3.4, -1.2, .95), balloon('#ffffff', -5.1, 4.2, -2.2, .85), balloon('#ffffff', 6.5, 3.2, -1.3, .85), balloon('#4fb4ea', 7.2, 4.2, -2.4, .95), balloon(C.coral, -7.4, 2.4, -2.4, .8)];
    const cl = [cloud(1, -3.4, 4.5, -4.5), cloud(.8, 5.6, 4.9, -5), cloud(.9, -8.6, 1.1, -5), cloud(1, 9, .8, -5)];
    root.add(rock, sun, ...bl, ...cl);
    Object.assign(root.userData, { size: [15.4, 7.5], cy: 2.25, letters: w.userData.letters, hits: w.userData.letters, rock, sun, bl, cl, tilt: .12 });
    return root;
  }

  /* ---------- cloth: lofted tubes with folds ---------- */
  function loft(keys, m, { folds = 0, amp = 0, from = 0, pow = 2.3, seg = 112, rows = 44, rep } = {}) {
    if (LITE) { seg = folds > 30 ? 120 : folds ? 84 : Math.min(seg, 48); rows = Math.min(rows, 20); }
    const cv = new T.CatmullRomCurve3(keys.map(k => V(...k)), false, 'centripetal'), P = cv.getPoints(rows), pos = [], uv = [], idx = [];
    P.forEach((p, r) => {
      const v = r / rows, a = v < from ? 0 : amp * ((v - from) / (1 - from)) ** 1.2;
      for (let s = 0; s <= seg; s++) {
        const th = s / seg * Math.PI * 2, c = Math.cos(th), n = Math.sin(th), f = 1 + a * Math.cos(folds * th);
        pos.push(Math.sign(c) * Math.abs(c) ** (2 / pow) * p.y * f, p.x, Math.sign(n) * Math.abs(n) ** (2 / pow) * p.z * f);
        uv.push(s / seg * (rep ? rep[0] : 1), (1 - v) * (rep ? rep[1] : 1));
        if (r < rows && s < seg) { const i = r * (seg + 1) + s, j = i + seg + 1; idx.push(i, i + 1, j, j, i + 1, j + 1); }
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = mesh(g, m);
    const at = y => { let i = 1; while (i < P.length - 1 && P[i].x > y) i++; const A = P[i - 1], B = P[i], t = Math.min(1, Math.max(0, (A.x - y) / (A.x - B.x || 1))); return [A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t]; };
    o.userData.z = (x, y) => { const [w, d] = at(y), c = Math.min(.999, Math.abs(x) / w); return d * (1 - c ** pow) ** (1 / pow); };
    return o;
  }
  /* a flat piece sewn on to the front of a loft; spans: [y, xLeft, xRight] */
  function patch(body, spans, m, off = .02) {
    const pos = [], idx = [], uv = [], nx = 10, sub = 8; let r = 0;
    for (let i = 0; i < spans.length - 1; i++) for (let k = 0; k <= sub; k++) {
      const t = k / sub, [y, a, b] = spans[i].map((q, n) => q + (spans[i + 1][n] - q) * t);
      for (let c = 0; c <= nx; c++) { const x = a + (b - a) * c / nx; pos.push(x, y, body.userData.z(x, y) + off); uv.push(x, y); if (r && c < nx) { const q = r * (nx + 1) + c; idx.push(q - nx - 1, q, q - nx, q - nx, q, q + 1); } }
      r++;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return mesh(g, m);
  }
  const mirror = s => s.map(([y, a, b]) => [y, -b, -a]);
  const stud = (b, x, y, r, m) => ball(r, m, x, y, b.userData.z(x, y) + .03, 1, 1, .5);
  const sleeves = (m, len, cuff, ang = .2, x = .72, y = -.72, r = .3) => [-1, 1].map(s => {
    const g = group(loft([[.08, .06, .06], [0, r * .8, r * .7], [-.25, r, r * .9], [-len * .6, r * .88, r * .85], [-len, r * .84, r * .84]], m, { seg: 40, pow: 2 }));
    if (cuff) g.add(cuff(len, r * .84));
    g.position.set(s * x, y, 0); g.rotation.z = s * ang; return g;
  });
  const cuffBand = (m, h = .16) => (len, r) => cyl(r * 1.08, r * 1.08, h, m, 0, -len + h / 2, 0);
  const hanger = color => { const m = mat(color); return group(tube([V(-.78, -.78), V(-.3, -.5), V(0, -.42), V(.3, -.5), V(.78, -.78)], .055, m), tube([V(0, -.42), V(0, -.18), V(.15, -.06), V(.12, .12), V(0, .16), V(-.1, .08)], .028, mat('#c9ced3', 'gold'))); };
  const fur = (pts, color, r = .13) => {
    const per = LITE ? 3 : 7, n = pts.length * per, im = new T.InstancedMesh(new T.IcosahedronGeometry(r, 1), mat(color, 'plush'), n), o = new T.Object3D(); let i = 0;
    pts.forEach(p => { for (let k = 0; k < per; k++) { o.position.set(p.x + (Math.random() - .5) * r * 1.9, p.y + (Math.random() - .5) * r * 1.9, p.z + (Math.random() - .5) * r * 1.9); o.rotation.set(Math.random() * 6, Math.random() * 6, 0); o.scale.set((.45 + Math.random() * .3) * (LITE ? 1.6 : 1), 1.1, (.45 + Math.random() * .3) * (LITE ? 1.6 : 1)); o.updateMatrix(); im.setMatrixAt(i++, o.matrix); } });
    im.castShadow = im.receiveShadow = true; return im;
  };
  const ring = (y, a, b, n, from = 0, to = Math.PI * 2) => Array.from({ length: n }, (_, i) => { const t = from + (to - from) * i / (n - 1); return V(Math.cos(t) * a, y, Math.sin(t) * b); });
  const paisley = (bg, fg, n = 1) => { const t = canvasTex(256, 256, (c, w) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, w); c.strokeStyle = c.fillStyle = fg; c.lineWidth = 5; c.lineCap = 'round';
    [[64, 74, 1], [192, 202, -1]].forEach(([x, y, s]) => { c.save(); c.translate(x, y); c.scale(s, 1);
      c.beginPath(); c.moveTo(0, 42); c.bezierCurveTo(-46, 34, -36, -26, 6, -30); c.bezierCurveTo(26, -34, 34, -50, 24, -58); c.bezierCurveTo(56, -40, 44, 40, 0, 42); c.stroke();
      c.beginPath(); c.arc(4, 8, 11, 0, 7); c.fill(); c.beginPath(); c.arc(4, 8, 20, 0, 7); c.stroke(); c.restore(); });
    [[192, 74], [64, 202]].forEach(([x, y]) => { for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.047) * 13, y + Math.sin(i * 1.047) * 13, 6, 0, 7); c.fill(); } });
  }); t.wrapS = t.wrapT = T.RepeatWrapping; const o = { map: t, roughness: .5, sheen: .6, sheenRoughness: .4, side: T.DoubleSide }; return LITE ? plain(o) : new T.MeshPhysicalMaterial(o); };

  const garments = {
    tux() {
      const m = mat('#23232b', 'cloth'), sat = mat('#3c3c48', 'cloth'), w = mat('#ffffff', 'cloth'), b = loft([[-.5, .3, .2], [-.58, .52, .3], [-.78, .84, .4], [-1.3, .84, .46], [-2, .8, .44], [-2.6, .9, .48], [-2.95, .93, .48]], m);
      const lap = [[-.6, .1, .3], [-.95, .16, .56], [-1.08, .13, .66], [-1.12, .12, .46], [-1.85, -.02, .06]];
      return [b, sleeves(m, 1.75), patch(b, [[-.56, -.24, .24], [-1, -.2, .2], [-1.8, -.02, .02]], w, .015), patch(b, lap, sat, .045), patch(b, mirror(lap), sat, .05),
        ball(.075, mat('#c2283c'), 0, -.72, b.userData.z(0, -.72) + .07), [-1, 1].map(s => { const c = mesh(new T.ConeGeometry(.12, .24, 20), mat('#c2283c'), s * .15, -.72, b.userData.z(0, -.72) + .06); c.rotation.z = s * Math.PI / 2; c.scale.z = .5; return c; }),
        [-1.75, -2.05, -2.35].flatMap((y, i) => [-1, 1].map(s => stud(b, s * (i ? .24 : .32), y, .06, mat('#c8ccd4', 'gold')))), [-1, 1].map(s => patch(b, [[-2.42, s * .56 - .2, s * .56 + .2], [-2.52, s * .56 - .2, s * .56 + .2]], sat, .03)), patch(b, [[-1.2, .46, .66], [-1.3, .46, .68]], w, .055)];
    },
    lehenga() {
      const silk = mat('#a765ad', 'cloth'), emb = paisley('#8d4c96', '#f0c869'), gold = mat('#eebf57', 'gold');
      const top = loft([[-.62, .5, .26], [-.8, .56, .34], [-1.1, .58, .38], [-1.42, .55, .36]], emb, { rep: [5, 1.6] });
      const sk = [[-1.4, .55, .36], [-1.6, .72, .5], [-2.2, 1.06, .82], [-3.0, 1.32, 1.06]], o = { folds: 18, amp: .07, from: .08, pow: 2 };
      const skirt = loft(sk, silk, o), hem = loft([[-2.78, 1.28, 1.02], [-3.03, 1.345, 1.085]], emb, { folds: 18, amp: .066, pow: 2, rows: 6, rep: [16, 1] });
      hem.scale.set(1.035, 1, 1.035);
      const sparkle = group(); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = Math.PI * (i + (r % 2) / 2) / 8.5, y = -1.75 - r * .27, w = skirt.userData.z(0, y); sparkle.add(ball(.032, gold, Math.cos(a) * w * 1.36, y, Math.sin(a) * w * 1.08)); }
      return [[-1, 1].map(s => tube([V(s * .4, -.62, .2), V(s * .42, -.42, 0), V(s * .4, -.62, -.2)], .05, emb)), top, skirt, hem, sparkle, cyl(.57, .57, .1, gold, 0, -1.43, 0).translateZ(0),
        [.12, .26].map(x => group(tube([V(x, -1.4, .42), V(x + .02, -1.9, .72), V(x + .02, -2.15, .88)], .018, gold), mesh(new T.ConeGeometry(.07, .28, 16), gold, x + .02, -2.25, .92)))].map((k, i) => { if (i === 5) k.scale.z = .68; return k; });
    },
    coat() {
      const m = mat('#7a1c36', 'cloth'), b = loft([[-.5, .3, .22], [-.6, .54, .32], [-.8, .82, .4], [-1.4, .74, .44], [-2, .92, .6], [-2.75, 1.22, .84]], m, { folds: 10, amp: .05, from: .5, pow: 2.1 }), dark = '#41414d';
      const cuff = (len, r) => fur([...ring(-len, r, r, 10), ...ring(-len + .16, r, r, 10)], dark, .12);
      const collar = [...ring(-.62, .42, .32, 16), ...ring(-.76, .6, .42, 20), ...Array.from({ length: 5 }, (_, i) => V(-.34 + i * .06, -.8 - i * .09, .44)), ...Array.from({ length: 5 }, (_, i) => V(.34 - i * .06, -.8 - i * .09, .44))];
      const bow = [-1, 1].map(s => { const c = mesh(new T.ConeGeometry(.17, .34, 24), mat('#33333d', 'cloth'), s * .17, -1.3, .62); c.rotation.z = s * Math.PI / 2; c.scale.z = .5; return c; });
      return [b, sleeves(m, 1.55, cuff, .26), fur(collar, dark, .105), bow, ball(.08, mat('#33333d'), 0, -1.3, .66), [-1.6, -1.95, -2.3].map(y => stud(b, 0, y, .075, mat('#ffffff'))),
        [-1, 1].map(s => patch(b, [[-1.78, s * .45 - .17, s * .45 + .17], [-1.95, s * .47 - .17, s * .47 + .17]], mat('#5d1228', 'cloth'), .05))];
    },
    jodhpuri() {
      const m = paisley('#7cc4e6', '#d6a340'), b = loft([[-.4, .25, .2], [-.56, .27, .22], [-.62, .5, .3], [-.8, .82, .4], [-1.4, .8, .46], [-2.1, .78, .44], [-2.95, .9, .5]], m, { rep: [6, 3] }), g = mat('#eebf57', 'gold');
      return [b, sleeves(mat('#7cc4e6', 'cloth'), 1.75, cuffBand(g, .1)), patch(b, [[-.44, -.02, .02], [-2.9, -.02, .02]], mat('#4d9cc4', 'cloth'), .02), [-.8, -1.15, -1.5, -1.85, -2.2].map(y => stud(b, .06, y, .06, g)), patch(b, [[-1.18, .34, .6], [-1.26, .34, .6]], g, .03), heart(.09, mat(C.coral), .47, -1.08, .5)];
    },
    cardigan() {
      const m = mat('#ffb3b8', 'cloth'), rib = mat('#ff98a2', 'cloth'), b = loft([[-.54, .34, .24], [-.62, .52, .34], [-.8, .82, .44], [-1.4, .86, .52], [-2.2, .88, .54], [-2.5, .84, .5]], m);
      const neck = mesh(new T.TorusGeometry(.36, .07, 16, 48), rib, 0, -.56, 0); neck.rotation.x = Math.PI / 2; neck.scale.y = .72;
      const hem = loft([[-2.38, .9, .55], [-2.62, .84, .51]], rib, { folds: 60, amp: .012, rows: 6, seg: 240 });
      const cl = cloud(.17, -.42, -1.2, b.userData.z(-.42, -1.2) + .02), z = b.userData.z(.42, -1.9), w = mat('#ffffff', 'plush');
      return [b, hem, neck, sleeves(m, 1.45, cuffBand(rib, .2), .28), patch(b, [[-.62, -.07, .07], [-2.4, -.07, .07]], rib, .03), [-.85, -1.25, -1.65, -2.05].map(y => stud(b, 0, y, .065, mat('#ffffff'))), cl,
        [-.55, -.42, -.29].map(x => ball(.035, mat(C.sky), x, -1.48, b.userData.z(x, -1.48) + .03, 1, 1.5, .6)),
        ball(.15, w, .42, -1.95, z, 1, .9, .5), [-1, 1].map(s => ball(.055, w, .42 + s * .07, -1.74, z + .02, 1, 2.2, .6)), [-1, 1].map(s => ball(.018, mat(C.ink), .42 + s * .05, -1.94, z + .08))];
    },
    romper() {
      const m = mat('#2fb0a6', 'cloth'), d = mat('#168a82', 'cloth'), b = loft([[-.54, .34, .24], [-.62, .54, .34], [-.8, .82, .44], [-1.4, .82, .52], [-2.0, .84, .56], [-2.35, .72, .46], [-2.5, .4, .3]], m);
      const legs = [-1, 1].map(s => { const g = group(loft([[.15, .3, .3], [-.1, .4, .4], [-.55, .35, .35], [-.8, .27, .27]], m, { seg: 48, pow: 2 }), cyl(.28, .28, .14, d, 0, -.8, 0), ball(.27, m, 0, -.92, .12, 1, .7, 1.4)); g.position.set(s * .43, -2.2, 0); g.rotation.z = s * .12; return g; });
      const neck = mesh(new T.TorusGeometry(.36, .06, 16, 48), d, 0, -.56, 0); neck.rotation.x = Math.PI / 2; neck.scale.y = .72;
      const z = b.userData.z(0, -1.45), t = mat('#ffd27a', 'plush'), bear = group(ball(.34, t, 0, 0, 0, 1, .9, .3), [-1, 1].map(s => ball(.13, t, s * .25, .25, 0, 1, 1, .4)), ball(.14, mat('#fff3da', 'plush'), 0, -.08, .07, 1, .8, .5), ball(.045, mat(C.ink), 0, -.03, .14), [-1, 1].map(s => ball(.035, mat(C.ink), s * .14, .06, .09))); bear.position.set(0, -1.45, z + .02);
      return [b, legs, neck, bear, sleeves(m, 1.2, cuffBand(d, .14), .34)];
    }
  };
  const order = ['tux', 'lehenga', 'coat', 'jodhpuri', 'cardigan', 'romper'];
  const garment = k => { const g = group(hanger(k === 'lehenga' ? '#ffd9e4' : '#ffffff'), garments[k]().flat(3)); return g; };

  /* clothes hang from a cot mobile */
  function mobile() {
    const root = group(), spin = group(), rad = 2.5, n = order.length;
    const wood = mat('#ffffff'), hoop = mesh(new T.TorusGeometry(rad, .1, 20, 96), wood); hoop.rotation.x = Math.PI / 2; spin.add(hoop);
    for (let i = 0; i < 3; i++) { const b = cyl(.07, .07, rad * 2, wood, 0, 0, 0, 16); b.rotation.set(Math.PI / 2, 0, i * Math.PI / 3); spin.add(b); }
    const caps = [C.coral, C.teal, C.lav, C.coral, C.teal, C.lav];
    const items = order.map((k, i) => {
      const a = i / n * Math.PI * 2, g = garment(k), pivot = group(tube([V(0, 0), V(0, -.55)], .018, wood, false), g);
      g.position.y = -.72; pivot.position.set(Math.sin(a) * rad, 0, Math.cos(a) * rad); pivot.userData = { a, g, i }; spin.add(pivot, ball(.2, mat(caps[i]), Math.sin(a) * rad, .04, Math.cos(a) * rad)); return pivot;
    });
    const cord = cyl(.04, .04, 1, wood, 0, 0, 0, 12); spin.position.y = 1.9; root.add(spin, ball(.34, mat(C.coral), 0, 2.05, 0), cord, heart(.36, mat(C.coral), 0, 2.7, 0));
    Object.assign(root.userData, { size: [6.9, 6.7], cy: -.2, cord, spin, items, hits: items, tilt: .1 });
    return root;
  }

  /* ---------- soft toys ---------- */
  const eyes = (x, y, z, r = .075) => [-1, 1].flatMap(s => [ball(r, mat(C.ink), s * x, y, z, 1, 1.25, .6), ball(r * .32, mat('#ffffff'), s * x + r * .3, y + r * .5, z + r * .55)]);
  const cheeks = (x, y, z, c = '#ff8d8d') => [-1, 1].map(s => ball(.12, mat(c, 'plush'), s * x, y, z, 1.2, .8, .35));
  const smile = (y, z, w = .13) => tube([V(-w, y, z), V(0, y - w * .6, z + .03), V(w, y, z)], .026, mat(C.ink));
  const crown = (y, s = 1) => { const g = mat('#ffc02e', 'gold'), c = group(cyl(.4, .5, .22, g, 0, 0, 0), mesh(new T.SphereGeometry(.4, 32, 20, 0, 7, 0, Math.PI / 2), g, 0, .1, 0), ball(.1, mat(C.coral), 0, .56, 0), ball(.09, mat(C.coral), 0, 0, .46)); c.children[1].scale.y = 1.1; for (let i = -2; i <= 2; i++) if (i) c.add(ball(.05, mat('#ffffff'), Math.sin(i * .5) * .46, 0, Math.cos(i * .5) * .46)); c.position.y = y; c.scale.setScalar(s); return c; };
  function ganesha() {
    const sk = mat('#ffc09a', 'plush'), y = mat('#ffc42e', 'plush'), r = mat('#e8472f', 'plush'), g = mat('#ffc02e', 'gold');
    const trunk = tube([V(0, 1.72, .72), V(.02, 1.42, .98), V(.06, 1.12, 1.0), V(.2, .92, .98), V(.36, .98, 1.02)], .15, sk);
    return group(ball(.82, y, 0, .5, 0, 1, .82, .88), ball(.66, sk, 0, .85, .08, 1, .9, .9), [-1, 1].map(s => ball(.34, y, s * .56, .2, .55, 1.25, .72, 1)), [-1, 1].map(s => ball(.17, sk, s * .3, .16, .92, 1.1, .8, 1)),
      ball(.78, sk, 0, 1.75, 0, 1, .92, .9), [-1, 1].map(s => { const e = group(ball(.56, sk, 0, 0, 0, 1, 1.05, .24), ball(.4, mat('#ff9f8a', 'plush'), 0, -.02, .08, 1, 1.05, .22)); e.position.set(s * 1.02, 1.8, -.08); e.rotation.y = s * -.35; e.userData.ear = s; return e; }),
      trunk, eyes(.34, 1.84, .64, .085), cheeks(.52, 1.58, .5), [-1, 1].map(s => { const t = mesh(new T.ConeGeometry(.06, .24, 16), mat('#ffffff'), s * .27, 1.42, .74); t.rotation.x = Math.PI * .85; return t; }),
      mesh(new T.TorusGeometry(.6, .07, 14, 40), r, 0, 1.12, .06).rotateX(Math.PI / 2), tube([V(-.1, 2.08, .64), V(0, 2.02, .69), V(.1, 2.08, .64)], .024, r), crown(2.5, 1.05),
      ball(.24, sk, -.72, .85, .36, .85, 1.3, .85), ball(.24, sk, .72, .85, .36, .85, 1.3, .85), ball(.17, y, .74, 1.02, .62), mesh(new T.ConeGeometry(.12, .16, 18), y, .74, 1.2, .62));
  }
  function krishna() {
    const sk = mat('#58b8ea', 'plush'), y = mat('#ffc42e', 'plush'), h = mat('#2c2a3d', 'plush'), r = mat('#e8472f', 'plush');
    const f = tube([V(-.55, 1.27, .84), V(.75, 1.2, .72)], .05, mat('#e2a93b'), false);
    const feather = group(ball(.2, mat('#1fa76a', 'plush'), 0, 0, 0, .8, 1.35, .25), ball(.12, mat('#2b62c9', 'plush'), 0, .06, .04, .8, 1, .25), ball(.06, mat('#ffc42e', 'plush'), 0, .06, .08, 1, 1, .3)); feather.position.set(.26, 2.82, .12); feather.rotation.z = -.25;
    return group(ball(.7, y, 0, .4, 0, 1, .72, .85), ball(.56, sk, 0, .78, .02, 1, .9, .85), [-1, 1].map(s => ball(.3, y, s * .48, .2, .45, 1.25, .7, 1)), [-1, 1].map(s => ball(.15, sk, s * .24, .16, .78)),
      ball(.8, h, 0, 1.72, -.12, 1.02, .98, .9), ball(.74, sk, 0, 1.68, .06, 1, .92, .88), eyes(.28, 1.72, .69, .09), cheeks(.46, 1.5, .56, '#ff9fb0'), smile(1.47, .7, .1), tube([V(0, 1.96, .68), V(0, 2.12, .62)], .03, r),
      crown(2.36, 1), feather, f, ball(.17, sk, -.5, 1.1, .78), ball(.17, sk, .52, 1.04, .7), [-1, 1].map(s => ball(.2, sk, s * .58, .82, .4, .8, 1.5, .9)), mesh(new T.TorusGeometry(.5, .06, 14, 40), r, 0, 1.06, .04).rotateX(Math.PI / 2));
  }
  function teddy() {
    const b = mat('#f3a63c', 'plush'), l = mat('#ffe6bd', 'plush');
    return group(ball(.78, b, 0, .66, 0, 1, .98, .88), ball(.5, l, 0, .64, .32, 1, 1, .8), [-1, 1].flatMap(s => [ball(.34, b, s * .55, .16, .5, 1, .9, 1.3), ball(.2, l, s * .56, .16, .9, 1, 1, .3), ball(.26, b, s * .78, .9, .2, .85, 1.5, .9), ball(.27, b, s * .54, 2.22, 0, 1, 1, .6), ball(.17, l, s * .54, 2.22, .11, 1, 1, .5)]),
      ball(.76, b, 0, 1.72, 0, 1.04, .94, .9), ball(.3, l, 0, 1.54, .56, 1.1, .8, .7), ball(.09, mat(C.ink), 0, 1.65, .78, 1.2, .8, .7), eyes(.29, 1.82, .62), smile(1.52, .76, .09), cheeks(.5, 1.58, .5), heart(.17, mat(C.coral), 0, .8, .74),
      mesh(new T.TorusGeometry(.5, .09, 14, 40), mat(C.teal, 'plush'), 0, 1.12, .02).rotateX(Math.PI / 2));
  }
  function plush() {
    const root = group(), toys = [teddy(), ganesha(), krishna()], px = [-2.55, 0, 2.55], hs = [.55, 1.05, .55], cs = ['#ffffff', C.sun, '#ffffff'];
    toys.forEach((t, i) => { const p = group(t); p.position.set(px[i], hs[i], i === 1 ? -.3 : .2); p.userData = { inner: t, s: 0, v: 0, i }; root.add(p, cyl(1.22, 1.22, hs[i], mat(cs[i]), px[i], hs[i] / 2, p.position.z, 72)); toys[i] = p; });
    const notes = Array.from({ length: 9 }, (_, i) => { const m = mat([C.sun, '#ffffff', C.teal][i % 3]), n = group(ball(.13, m, 0, 0, 0, 1.2, .9, .8), tube([V(.12, .02), V(.12, .55)], .03, m, false), tube([V(.12, .55), V(.26, .48), V(.32, .32)], .035, m)); n.visible = false; n.userData = { t: 9 }; root.add(n); return n; });
    Object.assign(root.userData, { size: [7.9, 4.7], cy: 2.05, toys, notes, hits: toys, tilt: .2 });
    return root;
  }

  /* ---------- essentials ---------- */
  const small = (g, w, h, cy) => { const r = group(g); Object.assign(r.userData, { size: [w, h], cy, spin1: g, tilt: .22 }); return r; };
  const bottle = () => {
    const pts = [[0, 0], [.7, 0], [.8, .1], [.8, .9], [.68, 1.2], [.8, 1.5], [.8, 2.1], [.6, 2.4]].map(p => new T.Vector2(...p)), lp = new T.SplineCurve(pts.slice(1)).getPoints(50); lp.unshift(new T.Vector2(0, 0));
    const milk = mat('#fff6e6'), g = group(mesh(new T.LatheGeometry(lp, 64), mat('#c9b3e6')), cyl(.7, .7, .42, mat(C.coral), 0, 2.55, 0), mesh(new T.LatheGeometry([[.5, 0], [.42, .16], [.2, .32], [.2, .55], [.1, .68], [0, .7]].map(p => new T.Vector2(...p)), 40), milk, 0, 2.76, 0), heart(.3, mat('#ffffff'), 0, 1.85, .78));
    for (let i = 0; i < 4; i++) g.add(rbox(.34, .05, .08, .02, mat('#ffffff'), 0, .35 + i * .22, .81)); return small(g, 3, 4.2, 1.75);
  };
  const gift = () => { const r = mat('#ffffff'), g = group(rbox(2, 1.6, 2, .12, mat(C.coral), 0, .8, 0), rbox(2.2, .45, 2.2, .1, mat(C.coral), 0, 1.7, 0), rbox(.36, 1.62, 2.04, .03, r, 0, .8, 0), rbox(2.04, 1.62, .36, .03, r, 0, .8, 0), rbox(.38, .48, 2.24, .03, r, 0, 1.7, 0), rbox(2.24, .48, .38, .03, r, 0, 1.7, 0));
    [-1, 1].forEach(s => g.add(tube([V(0, 1.95), V(s * .45, 2.5, .05), V(s * .85, 2.4, .1), V(s * .6, 2.02, .1), V(0, 1.98)], .12, mat(C.sun)))); g.add(ball(.2, mat(C.sun), 0, 2.02, .05)); return small(g, 3.4, 4.2, 1.3); };
  const shoes = () => { const one = s => { const m = mat(C.teal), w = mat('#ffffff'), g = group();
      g.add(ball(.62, w, 0, .16, .1, .92, .26, 1.75), ball(.56, m, 0, .42, .48, .95, .72, 1.15), cyl(.44, .52, .78, m, 0, .62, -.42), mesh(new T.TorusGeometry(.43, .1, 16, 40), mat('#d9f3f0', 'plush'), 0, 1.02, -.42).rotateX(Math.PI / 2), ball(.38, w, 0, .3, .92, 1, .6, .7));
      for (let i = 0; i < 3; i++) g.add(tube([V(-.24, .8 - i * .06, .02 + i * .2), V(0, .88 - i * .06, .06 + i * .2), V(.24, .8 - i * .06, .02 + i * .2)], .045, w)); g.position.set(s * .72, 0, s * .15); g.rotation.y = s * .14; return g; };
    return small(group(one(-1), one(1)), 3.2, 3.6, .8); };
  const pram = () => { const c = mat(C.coral), g = group(), hood = mesh(new T.SphereGeometry(1.1, 48, 24, 0, Math.PI, 0, Math.PI / 2), mat(C.lav, 'toy', { side: T.DoubleSide })), tub = mesh(new T.SphereGeometry(1.1, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(C.coral, 'toy', { side: T.DoubleSide }));
    tub.scale.set(1.15, .85, .75); hood.scale.set(1.15, 1.05, .75); hood.rotation.y = -Math.PI / 2; hood.scale.set(.75, 1.05, 1.15); hood.position.y = tub.position.y = 1.5; const rim = mesh(new T.TorusGeometry(1.1, .06, 14, 64), mat('#ffffff'), 0, 1.5, 0); rim.rotation.x = Math.PI / 2; rim.scale.set(1.15, .75, 1);
    g.add(tub, hood, rim, ball(.36, mat('#ffd3b5', 'plush'), .35, 1.8, .2), ...[-1, 1].map(s => ball(.04, mat(C.ink), .35 + s * .12, 1.86, .53)), tube([V(.28, 1.74, .54), V(.35, 1.7, .56), V(.42, 1.74, .54)], .015, mat(C.ink)), heart(.28, mat('#ffffff'), 0, 1.12, .74), tube([V(1.2, 1.55), V(1.75, 1.95), V(2, 2.3)], .06, mat('#ffffff')));
    [-1, 1].forEach(x => [-1, 1].forEach(z => { const w = group(mesh(new T.TorusGeometry(.36, .08, 16, 48), mat(C.ink)), ball(.1, mat(C.sun), 0, 0, 0)); for (let i = 0; i < 3; i++) { const s = cyl(.025, .025, .7, mat('#ffffff'), 0, 0, 0, 10); s.rotation.z = i * Math.PI / 3; w.add(s); } w.position.set(x * .75, .42, z * .6); g.add(w); }));
    return small(g, 3.9, 4.2, 1.35); };

  /* ---------- the shop at bedtime ---------- */
  function shop() {
    const root = group(), wall = mat('#f6d9cf', 'matte'), white = mat('#ffffff', 'matte'), dark = mat('#4b3a4a', 'matte');
    root.add(rbox(8.6, .3, 4, .1, mat('#2a6d70', 'matte'), 0, -.15, .6), rbox(5.4, .22, .7, .06, white, 0, .1, 1.55), rbox(5, .22, .5, .06, white, 0, .3, 1.3));
    root.add(rbox(.9, 3.4, 1.8, .06, wall, -3.25, 1.7, 0), rbox(.9, 3.4, 1.8, .06, wall, 3.25, 1.7, 0), rbox(7.4, 1.9, 1.8, .06, wall, 0, 4.1, 0), rbox(5.8, 3.4, .12, .03, mat('#ffe2a8', 'glow', { emissive: new T.Color('#ffb95a'), emissiveIntensity: .35 }), 0, 1.7, -.8), rbox(5.8, .2, 1.8, .03, white, 0, .32, 0));
    const cols = ['#f58fb0', '#ff6f91', '#7cc9ec', '#ffffff', '#ffd05a', '#b79be0', '#8edbd2'];
    for (let r = 0; r < 4; r++) { root.add(rbox(5.6, .05, .6, .01, white, 0, .95 + r * .55, -.5)); for (let i = 0; i < 9; i++) if ((r * 9 + i * 5) % 11 !== 3) root.add(rbox(.5, .2 + ((i * 7 + r * 3) % 3) * .08, .42, .03, mat(cols[(i * 3 + r * 2) % 7]), -2.45 + i * .61, 1.12 + r * .55, -.45)); }
    root.add(cyl(.2, .2, 5.7, dark, 0, 3.3, .75).rotateZ(Math.PI / 2)); [-.02, 2.7].forEach(x => root.add(rbox(.08, 3, .08, .02, white, x, 1.75, .8))); root.add(rbox(.08, 3, .08, .02, white, -2.7, 1.75, .8));
    const g1 = garment('lehenga'), g2 = garment('cardigan'), g3 = garment('jodhpuri'); [[g1, -2.05], [g2, -.75], [g3, 2]].forEach(([g, x]) => { g.scale.setScalar(.5); g.position.set(x, 3.05, .45); root.add(g); });
    const td = teddy(); td.scale.setScalar(.42); td.position.set(-1.35, .42, .5); root.add(td);
    /* sign, laid out like the real one */
    const sign = group(rbox(8, 1.55, .3, .1, mat('#ffffff', 'glow', { emissiveIntensity: .28 }), 0, 0, 0)), w = word(); w.scale.setScalar(.315); w.position.set(-.82, -.4, .3);
    const disc = cyl(.58, .58, .12, mat('#ffffff'), -3.3, 0, .2, 64); disc.rotation.x = Math.PI / 2; const rg = mesh(new T.TorusGeometry(.56, .045, 14, 64), mat(C.coral), -3.3, 0, .27); sign.add(disc, rg, heart(.3, mat(C.coral), -3.3, .02, .34));
    const txt = mesh(new T.PlaneGeometry(2.45, .62), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(790, 200, (c, W, H) => { c.font = '800 118px "Baloo 2","Arial Rounded MT Bold",sans-serif'; c.fillStyle = '#4a5560'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('The Baby Shop', W / 2, H / 2 + 8, W - 10); }) }), 2.52, -.02, .17); txt.castShadow = false;
    sign.add(w, txt); sign.position.set(0, 4.1, 1.08); root.add(sign);
    for (let i = 0; i < 13; i++) root.add(ball(.2, mat(i % 2 ? '#ffffff' : '#4fb4ea'), 3.62 + (i % 2) * .16, .15 + i * .24, 1.2 + (i % 3) * .1));
    const pot = group(cyl(.34, .25, .5, mat(C.sun), 0, .25, 0), ball(.55, mat('#3aa66a', 'plush'), 0, .95, 0), ball(.38, mat('#4dbd7c', 'plush'), .15, 1.45, .05)); pot.position.set(-3.75, 0, 1.6); root.add(pot);
    const moon = group(ball(.85, mat('#ffe9a8', 'glow', { emissiveIntensity: .35 }), 0, 0, 0, 1, 1, .7)), f = face(true); f.scale.setScalar(.75); f.position.z = .6; moon.add(f); moon.position.set(-2.9, 6.1, -1.2); root.add(moon);
    Array.from({ length: 14 }, (_, i) => { const s = ball(.05 + (i % 3) * .025, mat('#fff3c4', 'glow'), [-4.4, -1.4, -.7, .1, .6, 1.3, 1.9, 2.5, 3.1, 3.7, 4.2, -4.1, .9, 3.3][i], [6.9, 6.8, 5.9, 6.5, 7.1, 5.8, 6.7, 6.1, 7.0, 5.9, 6.6, 5.6, 6.2, 6.4][i], -2); s.castShadow = false; root.add(s); return s; });
    const lamp = new T.PointLight('#ffc87a', 14, 6, 1.6); const lampAt = new T.Object3D(); lampAt.position.set(0, 2.7, .6); root.add(lampAt);
    Object.assign(root.userData, { size: [9, 7.6], cy: 3.35, moon, lamp, lampAt, letters: w.userData.letters, hits: w.userData.letters, tilt: .12 });
    return root;
  }

  /* Join every rigid part into as few meshes as possible. Nodes that move on their own stay separate. */
  const joined = {};
  function join(root) {
    const d = root.userData, keep = new Set([root, d.rock, d.sun, d.spin, d.spin1, d.cord, d.moon, ...(d.bl || []), ...(d.cl || []), ...(d.notes || [])]);
    [...(d.letters || []), ...(d.toys || [])].forEach(l => keep.add(l).add(l.userData.inner));
    (d.items || []).forEach(i => keep.add(i).add(i.userData.g));
    root.traverse(o => o.userData.ear && keep.add(o));
    root.updateMatrixWorld(true);
    const sets = new Map(), gone = [];
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o === d.cord) return;
      let k = o; while (!keep.has(k)) k = k.parent;
      const kind = LITE && o.material.userData.kind, id = (kind || o.material.uuid) + o.castShadow;
      if (!sets.has(k)) sets.set(k, new Map());
      const m = sets.get(k); if (!m.has(id)) m.set(id, { kind, list: [] }); m.get(id).list.push(o); gone.push(o);
    });
    sets.forEach((groups, k) => {
      const inv = k.matrixWorld.clone().invert();
      groups.forEach(({ kind, list }) => {
        let nv = 0, ni = 0; list.forEach(o => { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
        const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = kind && new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
        let v = 0, i = 0;
        list.forEach(o => {
          const g = o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)), n = g.attributes.position.count, c = o.material.color;
          pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); uv.set(g.attributes.uv.array, v * 2);
          if (col) for (let a = 0; a < n; a++) { col[(v + a) * 3] = c.r; col[(v + a) * 3 + 1] = c.g; col[(v + a) * 3 + 2] = c.b; }
          if (g.index) for (let a = 0; a < g.index.count; a++) idx[i++] = g.index.array[a] + v; else for (let a = 0; a < n; a++) idx[i++] = v + a;
          v += n;
        });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1));
        let m = list[0].material;
        if (kind) { g.setAttribute('color', new T.BufferAttribute(col, 3)); m = joined[kind] ||= Object.assign(m.clone(), { color: new T.Color('#fff'), vertexColors: true }); }
        const o = mesh(g, m); o.castShadow = list[0].castShadow; k.add(o);
      });
    });
    gone.forEach(o => o.removeFromParent());
    return root;
  }
  const all = { letters, mobile, plush, bottle, gift, shoes, pram, shop };
  const build = k => join(all[k]());
  return { build, letters, mobile, plush, bottle, gift, shoes, pram, shop, order };
})();
