// Finitions premium : écran de chargement, curseur, étoiles au clic,
// bandeau réactif au défilement, partage du lien et easter egg.
(() => {
  const page = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ---------------------------------------------------------------
   * Notification discrète (réutilisée par le partage et l'easter egg)
   * ------------------------------------------------------------- */
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.append(toast);
  let toastTimer = 0;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2800);
  }

  /* ---------------------------------------------------------------
   * Écran de chargement
   * ------------------------------------------------------------- */
  const loader = document.querySelector(".loader");
  // Arrivée par le tourbillon de neige : pas d'écran de chargement en plus
  if (loader && page.classList.contains("vortex-opening")) {
    loader.remove();
    page.classList.remove("is-loading");
  } else if (loader) {
    const percent = loader.querySelector(".loader-percent");
    const bar = loader.querySelector(".loader-bar span");
    const started = performance.now();
    let shown = 0, target = 8, done = false;
    const pageLoaded = new Promise((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", r, { once: true })));
    const giftReady = new Promise((r) => {
      if (window.gift3d || page.classList.contains("no-webgl")) return r();
      window.addEventListener("gift3d:ready", r, { once: true });
      setTimeout(r, 6000);
    });
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    fonts.then(() => (target = Math.max(target, 35)));
    pageLoaded.then(() => (target = Math.max(target, 75)));
    Promise.all([pageLoaded, giftReady, fonts]).then(() => (target = 100));
    setTimeout(() => (target = 100), 3500); // jamais plus de 3,5 s d'attente

    const step = () => {
      // La jauge avance en douceur vers l'étape atteinte
      shown += (target - shown) * (reducedMotion.matches ? 1 : 0.08);
      if (target === 100 && shown > 99.4) shown = 100;
      const value = Math.round(shown);
      percent.textContent = String(value).padStart(2, "0");
      bar.style.transform = `scaleX(${shown / 100})`;
      if (shown >= 100 && !done) {
        done = true;
        const minimum = reducedMotion.matches ? 0 : Math.max(0, 900 - (performance.now() - started));
        setTimeout(() => {
          loader.classList.add("is-done");
          page.classList.remove("is-loading");
          setTimeout(() => loader.remove(), 1300);
        }, minimum);
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } else {
    page.classList.remove("is-loading");
  }

  /* ---------------------------------------------------------------
   * Curseur personnalisé (souris uniquement)
   * ------------------------------------------------------------- */
  if (finePointer.matches && !reducedMotion.matches) {
    const dot = document.createElement("div");
    const ring = document.createElement("div");
    dot.className = "cursor-dot";
    ring.className = "cursor-ring";
    ring.innerHTML = '<span class="cursor-label"></span>';
    dot.setAttribute("aria-hidden", "true");
    ring.setAttribute("aria-hidden", "true");
    document.body.append(dot, ring);
    page.classList.add("has-cursor");
    const label = ring.querySelector(".cursor-label");
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, frame = 0, visible = false;

    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      frame = Math.abs(x - rx) + Math.abs(y - ry) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    window.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      if (!visible) {
        visible = true;
        rx = x;
        ry = y;
        page.classList.add("cursor-visible");
      }
      if (!frame) frame = requestAnimationFrame(loop);
      // Ce que survole la souris
      const target = event.target.closest?.("[data-cursor], a, button, summary, label, input, select, .gift-canvas");
      let mode = "";
      let text = "";
      if (target) {
        if (target.matches("input, select")) mode = "hidden";
        else if (target.dataset.cursor) {
          mode = "label";
          text = target.dataset.cursor;
        } else if (target.matches(".gift-canvas")) {
          if (target.style.cursor === "pointer") {
            mode = "label";
            text = "Ouvrir";
          }
        } else mode = "hover";
      }
      ring.dataset.mode = mode;
      label.textContent = text;
    }, { passive: true });
    document.addEventListener("pointerleave", () => {
      visible = false;
      page.classList.remove("cursor-visible");
    });
    window.addEventListener("pointerdown", () => ring.classList.add("is-down"));
    window.addEventListener("pointerup", () => ring.classList.remove("is-down"));
  }

  /* ---------------------------------------------------------------
   * Étoiles qui jaillissent au clic
   * ------------------------------------------------------------- */
  const sparkColors = ["#f4d79b", "#ffffff", "#a9caff", "#ff9fd0"];
  function sparkle(cx, cy, count = 12, spread = 1) {
    if (reducedMotion.matches) return;
    for (let i = 0; i < count; i++) {
      const star = document.createElement("span");
      star.className = "spark";
      star.style.left = `${cx}px`;
      star.style.top = `${cy}px`;
      star.style.color = sparkColors[i % sparkColors.length];
      document.body.append(star);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = (40 + Math.random() * 50) * spread;
      const size = 0.5 + Math.random() * 0.8;
      star.animate([
        { transform: `translate(-50%, -50%) scale(${size}) rotate(0deg)`, opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist + 18}px)) scale(0) rotate(${180 + Math.random() * 180}deg)`, opacity: 0 },
      ], { duration: 700 + Math.random() * 500, easing: "cubic-bezier(.2, .8, .3, 1)" }).finished.then(() => star.remove());
    }
  }
  window.addEventListener("click", (event) => {
    if (event.target.closest("input, select, .island, dialog")) return;
    sparkle(event.clientX, event.clientY);
  });

  /* ---------------------------------------------------------------
   * Bandeau défilant : accélère et se penche avec la vitesse du défilement
   * ------------------------------------------------------------- */
  const marquee = document.querySelector(".marquee");
  const track = marquee?.querySelector(".marquee-track");
  if (track && !reducedMotion.matches) {
    page.classList.add("marquee-js");
    let offset = 0, lastY = scrollY, velocity = 0, running = false, onScreen = false, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      const dy = scrollY - lastY;
      lastY = scrollY;
      velocity += (dy - velocity) * 0.12;
      const half = track.scrollWidth / 2;
      offset -= (0.045 + Math.abs(velocity) * 0.012) * dt * (velocity < -0.5 ? -1 : 1);
      if (half) offset = ((offset % half) - half) % half;
      const skew = Math.max(-8, Math.min(8, velocity * -0.35));
      track.style.transform = `translate3d(${offset}px, 0, 0) skewX(${skew}deg)`;
      if (onScreen) requestAnimationFrame(tick);
      else running = false;
    };
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen && !running) {
        running = true;
        last = performance.now();
        lastY = scrollY;
        requestAnimationFrame(tick);
      }
    }).observe(marquee);
  }

  /* ---------------------------------------------------------------
   * Partager le lien
   * ------------------------------------------------------------- */
  const share = document.querySelector(".share-button");
  share?.addEventListener("click", async () => {
    const data = { title: document.title, text: "Ma liste de Noël 🎁", url: "https://tocalax.github.io/noel/" };
    try {
      if (navigator.share && !finePointer.matches) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(data.url);
      showToast("Lien copié, il n’y a plus qu’à l’envoyer 🎁");
      const r = share.getBoundingClientRect();
      sparkle(r.left + r.width / 2, r.top + r.height / 2, 16, 1.3);
    } catch (error) {
      if (error?.name !== "AbortError") showToast("Copie impossible : le lien est tocalax.github.io/noel");
    }
  });

  /* ---------------------------------------------------------------
   * Easter egg : ↑ ↑ ↓ ↓ ← → ← → B A (ou taper « neige »)
   * ------------------------------------------------------------- */
  const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let progress = 0;
  let typed = "";
  window.addEventListener("keydown", (event) => {
    if (event.target.closest?.("input, select, textarea")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    progress = key === konami[progress] ? progress + 1 : key === konami[0] ? 1 : 0;
    typed = (typed + (key.length === 1 ? key : "")).slice(-5);
    if (progress === konami.length || typed === "neige") {
      progress = 0;
      typed = "";
      blizzard();
    }
  });

  let storming = false;
  function blizzard() {
    if (storming) return;
    storming = true;
    showToast("Tempête de neige activée ❄️");
    if (reducedMotion.matches) {
      storming = false;
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.className = "blizzard";
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    const scale = Math.min(devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = innerWidth * scale;
      canvas.height = innerHeight * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    resize();
    const flakes = Array.from({ length: 320 }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * -innerHeight,
      r: 1 + Math.random() * 3.4,
      vy: 1.5 + Math.random() * 3.5,
      phase: Math.random() * 6.28,
    }));
    const start = performance.now();
    const DURATION = 9000;
    const draw = (now) => {
      const t = now - start;
      const fade = t < 800 ? t / 800 : t > DURATION - 1500 ? Math.max(0, (DURATION - t) / 1500) : 1;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.fillStyle = "#ffffff";
      for (const f of flakes) {
        f.y += f.vy;
        f.x += Math.sin(now / 600 + f.phase) * 0.9 + 1.2;
        if (f.y > innerHeight + 10) {
          f.y = -10;
          f.x = Math.random() * innerWidth;
        }
        if (f.x > innerWidth + 10) f.x = -10;
        ctx.globalAlpha = fade * (0.35 + f.r / 6);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (t < DURATION) requestAnimationFrame(draw);
      else {
        canvas.remove();
        storming = false;
      }
    };
    requestAnimationFrame(draw);
  }
})();
