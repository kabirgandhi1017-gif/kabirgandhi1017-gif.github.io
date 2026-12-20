// Scroll-driven particle intro: sphere -> clusters -> "KG" -> page.
(() => {
  const intro = document.getElementById("intro");
  const canvas = document.getElementById("field");
  if (!intro || !canvas) return;
  const ctx = canvas.getContext("2d");
  const lines = [...intro.querySelectorAll(".story p")];
  const hint = intro.querySelector(".scroll-hint");
  const pauseBtn = document.getElementById("pauseMotion");

  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0, N = 0, P = [];
  let mouse = { x: -9999, y: -9999 };
  let paused = false, rot = 0, raf = 0;

  const rand = (a, b) => a + Math.random() * (b - a);
  const smooth = (e0, e1, x) => { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); };

  function sampleText(str, count) {
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d");
    const size = Math.min(W * 0.42, H * 0.5, 380);
    o.fillStyle = "#fff";
    o.font = `600 ${size}px Inter, Helvetica Neue, Arial, sans-serif`;
    o.textAlign = "center"; o.textBaseline = "middle";
    o.fillText(str, W / 2, H / 2);
    const data = o.getImageData(0, 0, W, H).data;
    const pts = [];
    const step = 3;
    for (let y = 0; y < H; y += step)
      for (let x = 0; x < W; x += step)
        if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    const out = [];
    for (let i = 0; i < count; i++) {
      const p = pts[Math.floor(Math.random() * pts.length)] || [W / 2, H / 2];
      out.push([p[0] + rand(-1.2, 1.2), p[1] + rand(-1.2, 1.2)]);
    }
    return out;
  }

  function build() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    N = W < 700 ? 1400 : 2600;
    const R = Math.min(W, H) * 0.26;

    // cluster centres on a loose ring
    const C = 13, centres = [];
    for (let i = 0; i < C; i++) {
      const a = (i / C) * Math.PI * 2 + rand(-0.2, 0.2);
      const r = R * rand(0.9, 1.5);
      centres.push([W / 2 + Math.cos(a) * r * 1.35, H / 2 - H * 0.04 + Math.sin(a) * r * 0.82, rand(22, 52)]);
    }
    const text = sampleText("KG", N);
    const old = P;
    P = [];
    for (let i = 0; i < N; i++) {
      // fuzzy fibonacci sphere
      const k = i + 0.5;
      const phi = Math.acos(1 - (2 * k) / N);
      const th = Math.PI * (1 + Math.sqrt(5)) * k;
      const rr = R * (i % 7 === 0 ? rand(0.1, 0.5) : rand(0.82, 1.04));
      const c = centres[i % C];
      const ca = rand(0, Math.PI * 2), cr = c[2] * Math.sqrt(Math.random());
      P.push({
        sx: Math.sin(phi) * Math.cos(th) * rr,
        sy: Math.cos(phi) * rr,
        sz: Math.sin(phi) * Math.sin(th) * rr,
        cx: c[0] + Math.cos(ca) * cr, cy: c[1] + Math.sin(ca) * cr,
        tx: text[i][0], ty: text[i][1],
        x: old[i] ? old[i].x : W / 2 + rand(-40, 40),
        y: old[i] ? old[i].y : H / 2 + rand(-40, 40),
        vx: 0, vy: 0,
        s: rand(0.6, 1.7),
        tw: rand(0, Math.PI * 2),
      });
    }
  }

  function progress() {
    const r = intro.getBoundingClientRect();
    const total = intro.offsetHeight - innerHeight;
    return Math.min(Math.max(-r.top / total, 0), 1);
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const p = progress();
    if (p >= 1 && intro.getBoundingClientRect().bottom < 0) return; // off-screen

    // stage weights
    const toCluster = smooth(0.18, 0.42, p);
    const toText = smooth(0.5, 0.72, p);
    const fade = 1 - smooth(0.86, 1, p);

    if (!paused) rot += 0.0035;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const tilt = 0.35, ct = Math.cos(tilt), st = Math.sin(tilt);

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(5,6,8,0.34)"; // trails
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    for (const q of P) {
      // rotated sphere position
      const x1 = q.sx * cos - q.sz * sin;
      const z1 = q.sx * sin + q.sz * cos;
      const y1 = q.sy * ct - z1 * st;
      const z2 = q.sy * st + z1 * ct;
      const persp = 1 / (1 - z2 / 900);
      const spx = W / 2 + x1 * persp, spy = H / 2 + y1 * persp;

      // cluster swirl
      const sw = paused ? 0 : t * 0.0004;
      const dx = q.cx - W / 2, dy = q.cy - H / 2;
      const cpx = W / 2 + dx * Math.cos(sw * 0.3) - dy * Math.sin(sw * 0.3);
      const cpy = H / 2 + dx * Math.sin(sw * 0.3) + dy * Math.cos(sw * 0.3);

      let gx = spx + (cpx - spx) * toCluster;
      let gy = spy + (cpy - spy) * toCluster;
      gx += (q.tx - gx) * toText;
      gy += (q.ty - gy) * toText;

      // spring toward goal
      q.vx += (gx - q.x) * 0.06;
      q.vy += (gy - q.y) * 0.06;

      // cursor repulsion
      const mx = q.x - mouse.x, my = q.y - mouse.y;
      const d2 = mx * mx + my * my;
      if (d2 < 110 * 110 && !paused) {
        const f = (1 - Math.sqrt(d2) / 110) * 2.4;
        const d = Math.sqrt(d2) || 1;
        q.vx += (mx / d) * f; q.vy += (my / d) * f;
      }
      q.vx *= 0.82; q.vy *= 0.82;
      q.x += q.vx; q.y += q.vy;

      const depth = toCluster + toText > 0.5 ? 1 : 0.45 + 0.55 * (persp - 0.75) * 2;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 0.002 + q.tw);
      const a = Math.max(0.1, Math.min(1, depth)) * twinkle * fade;
      ctx.fillStyle = `rgba(110,190,255,${a * 0.10})`;
      ctx.fillRect(q.x - q.s * 1.5, q.y - q.s * 1.5, q.s * 4, q.s * 4);
      ctx.fillStyle = `rgba(200,235,255,${a * 0.8})`;
      ctx.fillRect(q.x, q.y, q.s, q.s);
    }

    // story lines
    lines.forEach((el) => {
      const a = +el.dataset.from, b = +el.dataset.to;
      const o = smooth(a, a + 0.05, p) * (1 - smooth(b - 0.05, b, p));
      el.style.opacity = o;
      el.style.transform = `translate(-50%, ${(1 - o) * 12}px)`;
    });
    if (hint) hint.style.opacity = 1 - smooth(0.02, 0.08, p);
    canvas.style.opacity = fade;
  }

  addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 150); });

  pauseBtn && pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.textContent = paused ? "Play motion" : "Pause motion";
  });

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    build();
    raf = requestAnimationFrame(frame);
  });
})();
