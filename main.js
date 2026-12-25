/* ===== Shop details: edit these when stock changes ===== */
const PHONE = '916264057991';
const OUTFITS = [ // same order as Models.order
  { name: 'Double-breasted tuxedo', size: '2 to 6 years', dot: '#23232b', reel: 'DhXI5z4hYFH', text: 'Suits for weddings, parties and special occasions.' },
  { name: 'Embroidered ethnic set', size: '6 months to 3 years', dot: '#a765ad', reel: 'DgrSIsihjKh', text: 'Festive wear for girls, with fine embroidery on comfortable fabric.' },
  { name: 'Wine winter coat', size: 'Ask us', dot: '#7a1c36', reel: 'DghvHrYByQj', text: 'A warm coat for girls with a fluffy collar and cuffs.' },
  { name: 'Jodhpuri jacket', size: 'Ask us', dot: '#7cc4e6', reel: 'DgNKaf6BtkR', text: 'A bandhgala for boys with a gold motif, in blue or pink.' },
  { name: 'Winter cardigan', size: '6 months to 3 years', dot: '#ffb3b8', reel: 'DgJyPEEBe5G', text: 'Soft winter layers with a little cloud and a bunny.' },
  { name: 'Newborn romper set', size: 'Newborn', dot: '#2fb0a6', reel: 'DfCVCxdh44v', text: 'Soft cotton layers, gentle and breathable for the first winter.' }
];

{
  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)');
  let current = 0, target = 0, spinVel = 0, dragging = false;

  /* ---------- outfit panel (works without 3D too) ---------- */
  function describe() {
    const o = OUTFITS[current], age = $('#age').value;
    $('#gname').textContent = o.name; $('#gtext').textContent = o.text; $('#gsize').textContent = o.size;
    $('#reel').href = `https://www.instagram.com/kilkari.mandsaur/reel/${o.reel}/`;
    $('#ask').href = `https://wa.me/${PHONE}?text=` + encodeURIComponent(`Hi Kilkari, what is the price of the ${o.name.toLowerCase()}?` + (age ? ` It is for this age: ${age.toLowerCase()}.` : ''));
    document.querySelectorAll('#dots button').forEach((b, i) => b.setAttribute('aria-pressed', i === current));
  }
  function pick(i) {
    const n = OUTFITS.length; let d = ((i - current) % n + n) % n; if (d > n / 2) d -= n;
    target -= d * Math.PI * 2 / n; current = (i % n + n) % n; describe();
  }
  OUTFITS.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', o.name); b.style.setProperty('--d', o.dot); b.onclick = () => pick(i); $('#dots').append(b); });
  $('#age').onchange = describe; describe();

  /* ---------- sound: only ever after a tap ---------- */
  let ac;
  const audio = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; };
  function giggle(i) {
    const a = audio(), base = 520 * 2 ** ([0, 2, 4, 7, 9, 12, 14][i % 7] / 12), out = a.createBiquadFilter();
    out.type = 'bandpass'; out.frequency.value = 1500; out.Q.value = .8; out.connect(a.destination);
    for (let k = 0; k < 5; k++) {
      const t = a.currentTime + k * .105, o = a.createOscillator(), g = a.createGain(), f = base * (1 + .1 * Math.sin(k * 1.9));
      o.type = 'triangle'; o.frequency.setValueAtTime(f * .82, t); o.frequency.exponentialRampToValueAtTime(f * 1.25, t + .035); o.frequency.exponentialRampToValueAtTime(f * .9, t + .09);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3 - k * .04, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .095);
      o.connect(g).connect(out); o.start(t); o.stop(t + .11);
    }
  }
  function bell(i) {
    const a = audio(), f = [440, 523, 659][i];
    [[1, .16, 2.4], [2.76, .06, 1.3], [5.4, .03, .7]].forEach(([m, v, d]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d); });
  }

  /* ---------- 3D ---------- */
  function start() {
    const T = THREE, canvas = $('#gl'), renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 100); cam.position.z = 22;
    const worldH = 2 * 22 * Math.tan(Math.PI / 12), OVER = 60; // OVER: spare canvas above and below the screen

    /* soft studio reflections */
    const env = new T.Scene(); env.background = new T.Color('#b6bac2');
    [[0, 9, 3, 12, 6, 5], [-9, 3, 5, 5, 8, 2.4], [9, 2, 4, 3, 8, 1.6]].forEach(([x, y, z, w, h, k]) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p); });
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .03).texture; pm.dispose();
    const key = new T.DirectionalLight('#fff4e2', 2.1); key.position.set(-6, 11, 14); key.castShadow = !LITE;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 5; scene.add(key);

    const stages = [...document.querySelectorAll('.stage')].map(el => {
      return { el, kind: el.dataset.stage, turn: 0 };
    });
    function build(s) {
      const model = Models.build(s.kind), holder = new T.Group(), body = new T.Group();
      model.position.y = -model.userData.cy; body.add(model); holder.add(body); scene.add(holder);
      Object.assign(s, { holder, body, d: model.userData });
      if (s.d.lamp && !LITE) { s.d.lamp.intensity = 0; lamp = s.d.lamp; scene.add(lamp); }
      renderer.compile(holder, cam, scene);
    }
    let lamp;
    const by = k => stages.find(s => s.kind === k), shown = k => { const s = by(k); return s.d && s.holder.visible ? s.d : null; };

    let W = 0, H = 0, VH = 0, aspect = 1, dpr = Math.min(devicePixelRatio, LITE ? 1.5 : 2);
    function resize() {
      const w = document.documentElement.clientWidth, h = canvas.clientHeight; if (w === W && h === H) return; // the phone's address bar sliding away is not a resize
      W = w; H = h; VH = h - OVER * 2; aspect = W / H;
      renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
      cam.aspect = aspect; cam.updateProjectionMatrix();
      const c = key.shadow.camera; c.left = -(c.right = worldH * aspect / 2 + 2); c.bottom = -(c.top = worldH / 2 + 3); c.near = 1; c.far = 45; c.updateProjectionMatrix();
    }
    addEventListener('resize', resize); resize();

    /* pointer */
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 }, ray = new T.Raycaster(), nd = new T.Vector2();
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / VH * 2 - 1; } }, { passive: true });
    const hit = (s, e) => {
      nd.set(e.clientX / W * 2 - 1, 1 - (e.clientY + OVER) / H * 2); ray.setFromCamera(nd, cam);
      const h = s.d && s.d.hits && ray.intersectObjects(s.d.hits, true)[0]; if (!h) return null;
      let o = h.object; while (o && !s.d.hits.includes(o)) o = o.parent; return o;
    };
    stages.forEach(s => {
      let x0 = 0, last = 0, moved = 0, down = false;
      s.el.addEventListener('pointerdown', e => { down = true; x0 = last = e.clientX; moved = 0; if (s.kind === 'mobile') { dragging = true; s.el.setPointerCapture(e.pointerId); } });
      s.el.addEventListener('pointermove', e => {
        if (!down) { if (s.kind === 'letters' && e.pointerType === 'mouse') { const o = hit(s, e); if (o && !o.userData.over) o.userData.v += calm.matches ? 0 : 1.6; s.d.hits.forEach(l => l.userData.over = l === o); } return; }
        const dx = e.clientX - last; last = e.clientX; moved += Math.abs(dx); if (s.kind === 'mobile') target += dx * .008;
      });
      const up = e => {
        if (!down) return; down = false;
        if (s.kind === 'mobile') {
          dragging = false; const n = OUTFITS.length, st = Math.PI * 2 / n;
          if (moved > 8) { const k = Math.round(-target / st); target = -k * st; current = (k % n + n) % n; describe(); return; }
        }
        if (moved > 10 || e.type === 'pointercancel') return;
        const o = hit(s, e);
        if (s.kind === 'mobile') { if (o) pick(o.userData.i); return; }
        if (!o) { s.turn += Math.PI * 2 * (s.d.spin1 && !calm.matches ? 1 : 0); return; }
        o.userData.v -= calm.matches ? 2 : 7;
        if (s.kind === 'plush') { bell(o.userData.i); ringNotes(o); } else giggle(o.userData.i);
      };
      s.el.addEventListener('pointerup', up); s.el.addEventListener('pointercancel', up);
    });
    let nn = 0;
    const ringNotes = o => { for (let k = 0; k < 3; k++) { const N = by('plush').d.notes, n = N[nn++ % N.length]; n.userData = { t: -k * .22, x: o.position.x + (k - 1) * .5, y: o.position.y + 2.4 }; } };

    const spring = (o, dt) => { const u = o.userData; u.v += (-190 * u.s - 9 * u.v) * dt; u.s = Math.max(-.5, Math.min(.5, u.s + u.v * dt)); u.inner.scale.set(1 - u.s * .55, 1 + u.s, 1 - u.s * .55); };

    /* ---------- frame ---------- */
    const shadeDay = new T.Color('#fff4e2'), shadeNight = new T.Color('#9fc4e8');
    let drawn = false, t0 = performance.now(), t1 = 0, slow = 16, seen = 0, t = 0, sy = scrollY, sv = 0, spin = 0, intro = 0;
    let last = 0;
    function frame(now) {
      const dt = Math.min(.033, (now - t0) / 1000); t0 = now; const still = calm.matches; if (!still) t += dt; if (!t1) t1 = now; intro = still ? 9 : (now - t1) / 1000;
      sv += ((scrollY - sy) / Math.max(dt, .008) * .00004 - sv) * .12; sy = scrollY;
      mouse.sx += (mouse.x - mouse.sx) * .06; mouse.sy += (mouse.y - mouse.sy) * .06;
      /* struggling phone: draw fewer pixels rather than fewer frames */
      if (now - last < 200) { slow += (now - last - slow) * .05; if (++seen > 60 && slow > 24 && dpr > .85) { dpr = Math.max(.85, dpr - .2); renderer.setPixelRatio(dpr); seen = 0; slow = 16; } } last = now;
      /* the canvas rides on the page, so the browser scrolls models and words together */
      canvas.style.transform = `translate3d(0,${scrollY - OVER}px,0)`;
      const per = worldH / H; let night = 0, any = false;

      /* each model sits exactly where its empty box is on the page */
      stages.forEach(s => {
        if (!s.d) return;
        const r = s.el.getBoundingClientRect(), vis = r.bottom > -140 && r.top < H + 140; s.holder.visible = vis; if (!vis) return; any = true;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, p = still ? 0 : (cy - VH / 2) / VH, k = Math.min(r.width / s.d.size[0], r.height / s.d.size[1]) * per;
        s.holder.position.set((cx - W / 2) * per, -(cy + OVER - H / 2) * per, 0); s.holder.scale.setScalar(k);
        s.body.rotation.x = s.d.tilt + (still ? 0 : mouse.sy * .06) + p * .25;
        s.body.rotation.y = still ? 0 : mouse.sx * .16 + p * (s.kind === 'shop' ? .7 : .35);
        if (s.kind === 'shop') night = Math.max(0, Math.min(1, 1.15 - Math.max(0, p) * 1.5));
        if (s.d.spin1) { s.turn *= Math.exp(-3 * dt); s.d.spin1.rotation.y = s.turn + (still ? -.4 : -.4 + Math.sin(t * .7 + cx) * .35 - p * 1.6); s.d.spin1.position.y = still ? 0 : Math.sin(t * 1.4 + cx) * .07; }
      });
      key.color.lerpColors(shadeDay, shadeNight, night); key.intensity = 2.1 - night * 1.1;

      const L = shown('letters'), M = shown('mobile'), P = shown('plush'), S = shown('shop');
      if (lamp) { lamp.intensity = S ? 14 : 0; if (S) S.lampAt.getWorldPosition(lamp.position); }
      if (!any) { if (drawn) renderer.render(scene, cam); drawn = false; return; } drawn = true;
      if (L) {
        const a = still ? 0 : Math.sin(t * 1.1) * .035 + sv * .8; L.rock.rotation.z = Math.max(-.14, Math.min(.14, a)); L.rock.position.x = -L.rock.rotation.z * 6;
        L.letters.forEach((l, i) => {
          const q = intro - .15 - i * .09;
          if (q < .5) { l.position.y = l.userData.y0 + Math.max(0, 9 * (1 - (Math.max(0, q) / .5) ** 2)); } else { if (!l.userData.landed) { l.userData.landed = 1; if (!still) l.userData.v = -5; } l.position.y = l.userData.y0; }
          spring(l, dt);
        });
        L.sun.rotation.z = Math.sin(t * .5) * .12; L.bl.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * .9 + i * 1.7) * .18; b.rotation.z = Math.sin(t * .7 + i) * .07; }); L.cl.forEach((c, i) => c.position.x += still ? 0 : Math.sin(t * .2 + i) * .0015);
      }
      spin += (target - spin) * (still ? 1 : 1 - Math.exp(-(dragging ? 18 : 5) * dt)); spinVel = target - spin;
      if (M) {
      M.spin.rotation.y = spin;
      { /* the cord hangs from the scalloped edge */ const s = by('mobile'), top = (H / 2 - OVER - $('#clothes').getBoundingClientRect().top) * per, len = Math.max(.1, (top - s.holder.position.y) / s.holder.scale.x + M.cy - 2.1); M.cord.scale.y = len; M.cord.position.y = 2.1 + len / 2; }
      M.items.forEach((it, i) => {
        const a = Math.atan2(Math.sin(it.userData.a + spin), Math.cos(it.userData.a + spin)), front = Math.max(0, Math.cos(a));
        it.rotation.y = -spin + a * .45; it.rotation.z = still ? 0 : Math.sin(t * 1.2 + i) * .025 - spinVel * .1;
        it.userData.g.scale.setScalar(.8 + front ** 3 * .42); if (!still) it.userData.g.rotation.y = Math.sin(t * .8 + i * 2) * .16;
      });
      }
      if (P) {
        P.toys.forEach((o, i) => { spring(o, dt); o.userData.inner.rotation.z = Math.sin(t * 1.3 + i * 1.4) * .035; o.userData.inner.rotation.y = Math.sin(t * .6 + i) * .18; o.userData.inner.children.forEach(c => { if (c.userData.ear) c.rotation.y = c.userData.ear * (-.35 + Math.sin(t * 2) * .12); }); });
        P.notes.forEach((n, i) => { const u = n.userData; u.t += dt; n.visible = u.t > 0 && u.t < 1.8; if (n.visible) { n.position.set(u.x + Math.sin(u.t * 4 + i) * .2, u.y + u.t * .9, .9); n.scale.setScalar(Math.sin(Math.min(1, u.t / 1.8) * Math.PI) * 1.3 + .01); n.rotation.z = Math.sin(u.t * 5) * .25; } });
      }
      if (S) { S.letters.forEach(l => spring(l, dt)); S.moon.rotation.z = Math.sin(t * .5) * .1; }

      renderer.render(scene, cam);
    }
    /* letters first, then the other scenes one at a time so the page never freezes */
    build(stages[0]); renderer.setAnimationLoop(frame);
    const rest = stages.slice(1), next = () => { const s = rest.shift(); if (s) { build(s); setTimeout(next, 30); } };
    setTimeout(next, 60);
  }

  const fonts = document.fonts ? Promise.race([document.fonts.load('800 40px "Baloo 2"'), new Promise(r => setTimeout(r, 1500))]).catch(() => { }) : Promise.resolve();
  fonts.then(start).catch(err => { console.error(err); $('#gl').remove(); document.body.classList.add('flat'); });
}
