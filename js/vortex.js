// Transition « tourbillon de neige » entre les pages.
// Départ : la neige arrive de l'extérieur en spirale, comme une tornade, et recouvre l'écran.
// Arrivée : une fois la page chargée, le tourbillon s'ouvre depuis le centre et la révèle.
(() => {
  const page = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const KEY = "noel-vortex";
  const COVER = "#e9effc";

  function makeCanvas() {
    const canvas = document.createElement("canvas");
    canvas.className = "vortex";
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      canvas.width = innerWidth * scale;
      canvas.height = innerHeight * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    size();
    window.addEventListener("resize", size);
    return { canvas, ctx };
  }

  const ease = {
    inCubic: (t) => t * t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  };

  // Voile de neige : opaque au-delà du rayon `hole`, transparent à l'intérieur
  function drawFog(ctx, cx, cy, hole, softness, alpha = 1) {
    const w = innerWidth, h = innerHeight;
    const g = ctx.createRadialGradient(cx, cy, Math.max(0, hole), cx, cy, Math.max(1, hole + softness));
    g.addColorStop(0, "rgba(233,239,252,0)");
    g.addColorStop(0.55, `rgba(222,231,250,${0.75 * alpha})`);
    g.addColorStop(1, `rgba(233,239,252,${alpha})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Une particule de neige en spirale
  function flake(diag, inward) {
    const r0 = inward ? diag * (0.55 + Math.random() * 0.55) : Math.random() * diag * 0.08;
    return {
      a: Math.random() * Math.PI * 2,
      r: r0,
      r0,
      spin: (1.6 + Math.random() * 2.4) * (Math.random() < 0.85 ? 1 : 0.6),
      size: 0.8 + Math.random() * 3.4,
      speed: 0.55 + Math.random() * 0.9,
      delay: Math.random() * 0.55,
      px: null,
      py: null,
    };
  }

  function drawFlakes(ctx, flakes, cx, cy, alpha) {
    ctx.lineCap = "round";
    for (const f of flakes) {
      const x = cx + Math.cos(f.a) * f.r;
      const y = cy + Math.sin(f.a) * f.r * 0.82;
      if (f.px !== null && f.visible) {
        // petite traînée pour l'effet de vitesse
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * alpha})`;
        ctx.lineWidth = f.size;
        ctx.beginPath();
        ctx.moveTo(f.px, f.py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      f.px = x;
      f.py = y;
    }
  }

  /* ---------------------------------------------------------------
   * Départ : la tornade recouvre l'écran, puis on change de page
   * ------------------------------------------------------------- */
  let leaving = false;
  function leave(url) {
    if (leaving) return;
    if (reducedMotion.matches) {
      location.href = url;
      return;
    }
    leaving = true;
    page.classList.add("is-vortexing");
    const { ctx } = makeCanvas();
    const cx = innerWidth / 2, cy = innerHeight / 2;
    const diag = Math.hypot(innerWidth, innerHeight) / 2;
    const count = innerWidth < 700 ? 420 : 900;
    const flakes = Array.from({ length: count }, () => flake(diag, true));
    const DURATION = 1700;
    const start = performance.now();
    let last = start;

    // On précharge la page suivante pendant le tourbillon
    const prefetch = document.createElement("link");
    prefetch.rel = "prefetch";
    prefetch.href = url;
    document.head.append(prefetch);

    const frame = (now) => {
      const t = Math.min(1, (now - start) / DURATION);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);

      // La neige tourne et se resserre vers le centre, de plus en plus vite
      for (const f of flakes) {
        const local = Math.max(0, (t - f.delay * 0.6) / (1 - f.delay * 0.6));
        f.visible = local > 0;
        f.a += f.spin * dt * (1 + local * 3);
        f.r = f.r0 * (1 - ease.inCubic(local) * 0.92 * f.speed);
      }
      // Le voile arrive des bords et se referme sur le centre
      const hole = diag * (1.15 - ease.inOut(t) * 1.3);
      drawFog(ctx, cx, cy, hole, diag * 0.45, Math.min(1, t * 1.6));
      drawFlakes(ctx, flakes, cx, cy, 1 - Math.max(0, t - 0.85) / 0.15);
      if (t > 0.82) {
        ctx.fillStyle = `rgba(233,239,252,${(t - 0.82) / 0.18})`;
        ctx.fillRect(0, 0, innerWidth, innerHeight);
      }

      if (t < 1) requestAnimationFrame(frame);
      else {
        try {
          sessionStorage.setItem(KEY, "1");
        } catch {}
        location.href = url;
      }
    };
    requestAnimationFrame(frame);
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-vortex]");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    leave(link.href);
  });

  // Retour arrière depuis le cache du navigateur : on retire le voile
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    leaving = false;
    page.classList.remove("is-vortexing", "vortex-arriving");
    document.querySelectorAll(".vortex").forEach((c) => c.remove());
  });

  /* ---------------------------------------------------------------
   * Arrivée : le tourbillon s'ouvre depuis le centre
   * ------------------------------------------------------------- */
  let arriving = false;
  try {
    arriving = sessionStorage.getItem(KEY) === "1";
    sessionStorage.removeItem(KEY);
  } catch {}
  if (!arriving) {
    page.classList.remove("vortex-arriving");
    return;
  }

  const { canvas, ctx } = makeCanvas();
  ctx.fillStyle = COVER;
  ctx.fillRect(0, 0, innerWidth, innerHeight);
  page.classList.remove("vortex-arriving");
  page.classList.add("vortex-opening");

  // Petit flocon qui tourne au centre pendant le chargement
  const spinner = document.createElement("div");
  spinner.className = "vortex-spinner";
  spinner.setAttribute("aria-hidden", "true");
  spinner.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2 2.5M12 2l2 2.5M12 22l-2-2.5M12 22l2-2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  document.body.append(spinner);

  const loaded = new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve, { once: true });
    setTimeout(resolve, 3000);
  });
  const minimum = new Promise((resolve) => setTimeout(resolve, 450));

  Promise.all([loaded, minimum, document.fonts ? document.fonts.ready : null]).then(() => {
    spinner.classList.add("is-out");
    setTimeout(() => spinner.remove(), 500);
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant", block: "start" });

    const cx = innerWidth / 2, cy = innerHeight / 2;
    const diag = Math.hypot(innerWidth, innerHeight) / 2;
    const count = innerWidth < 700 ? 380 : 800;
    const flakes = Array.from({ length: count }, () => flake(diag, false));
    const DURATION = 1500;
    const start = performance.now();
    let last = start;
    window.dispatchEvent(new Event("vortex:open"));

    const frame = (now) => {
      const t = Math.min(1, (now - start) / DURATION);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      // Le trou s'ouvre depuis le centre…
      const hole = diag * 1.35 * ease.outCubic(t) - diag * 0.05;
      drawFog(ctx, cx, cy, hole, diag * 0.5 * (1 - t * 0.4), 1 - Math.max(0, t - 0.75) / 0.25);
      // …et la neige est projetée vers l'extérieur en tournant
      for (const f of flakes) {
        const local = Math.max(0, (t - f.delay * 0.4) / (1 - f.delay * 0.4));
        f.visible = local > 0;
        f.a -= f.spin * dt * (2.5 - local * 1.5);
        f.r = f.r0 + ease.outCubic(local) * diag * 1.3 * f.speed;
      }
      drawFlakes(ctx, flakes, cx, cy, 1 - t);
      if (t < 1) requestAnimationFrame(frame);
      else {
        canvas.remove();
        page.classList.remove("vortex-opening");
      }
    };
    requestAnimationFrame(frame);
  });
})();
