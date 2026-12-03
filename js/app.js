(() => {
  const page = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const plainClick = (event) => !(event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

  /* ---------------------------------------------------------------
   * Musique (repris de la version d'origine)
   * ------------------------------------------------------------- */
  const themeAudio = document.getElementById("theme-audio");
  const themeToggle = document.querySelector(".theme-toggle");
  const themePlayer = document.querySelector(".theme-player");
  const themeSelect = document.getElementById("theme-track");
  const themeMute = document.querySelector(".theme-mute");
  const themeVolume = document.getElementById("theme-volume");
  const themeVolumeValue = document.getElementById("theme-volume-value");
  const themeStatus = document.querySelector(".theme-status");
  const themeTracks = ["assets/gta-theme.mp3", "assets/gta-iv-theme.mp3", "assets/gta-san-andreas-theme.mp3"];
  let themeTrackIndex = 0;
  let themeEnabled = true;
  themeAudio.src = themeTracks[themeTrackIndex];
  themeAudio.volume = 0.25;
  themePlayer.hidden = false;

  function syncThemeToggle() {
    themeToggle.textContent = themeAudio.paused ? "Lecture" : "Pause";
    page.classList.toggle("is-playing", !themeAudio.paused);
  }
  function playTheme() {
    themeStatus.textContent = "";
    themeAudio.play().catch((error) => {
      if (error.name === "AbortError") return;
      syncThemeToggle();
      themeStatus.textContent = themeAudio.error
        ? "Musique indisponible. Essayez un autre thème."
        : "Appuyez sur Lecture pour lancer la musique.";
    });
  }
  themeAudio.addEventListener("play", syncThemeToggle);
  themeAudio.addEventListener("pause", syncThemeToggle);
  themeAudio.addEventListener("ended", () => {
    themeTrackIndex = (themeTrackIndex + 1) % themeTracks.length;
    themeSelect.value = String(themeTrackIndex);
    themeAudio.src = themeTracks[themeTrackIndex];
    if (themeEnabled) playTheme();
  });
  themeAudio.addEventListener("error", () => {
    syncThemeToggle();
    themeStatus.textContent = "Musique indisponible. Essayez un autre thème.";
  });
  themeToggle.addEventListener("click", () => {
    themeEnabled = themeAudio.paused;
    if (themeEnabled) playTheme();
    else themeAudio.pause();
  });
  themeSelect.addEventListener("change", () => {
    const wasPlaying = !themeAudio.paused;
    themeTrackIndex = Number(themeSelect.value);
    themeAudio.src = themeTracks[themeTrackIndex];
    themeStatus.textContent = "";
    syncThemeToggle();
    if (wasPlaying) playTheme();
  });
  function syncThemeVolume() {
    const silent = themeAudio.muted || themeAudio.volume === 0;
    themeMute.setAttribute("aria-pressed", String(silent));
    themeMute.textContent = silent ? "Activer le son" : "Couper le son";
    themeVolumeValue.textContent = `${Math.round(themeAudio.volume * 100)} %`;
    themeVolume.style.setProperty("--v", `${themeAudio.muted ? 0 : themeAudio.volume * 100}%`);
  }
  themeMute.addEventListener("click", () => {
    if (themeAudio.muted || themeAudio.volume === 0) {
      themeAudio.muted = false;
      if (themeAudio.volume === 0) {
        themeAudio.volume = 0.25;
        themeVolume.value = "25";
      }
    } else {
      themeAudio.muted = true;
    }
    syncThemeVolume();
  });
  themeVolume.addEventListener("input", () => {
    themeAudio.volume = Number(themeVolume.value) / 100;
    themeAudio.muted = false;
    syncThemeVolume();
  });
  themeAudio.addEventListener("volumechange", syncThemeVolume);
  syncThemeVolume();

  /* ---------------------------------------------------------------
   * Titres découpés mot par mot
   * ------------------------------------------------------------- */
  for (const heading of document.querySelectorAll(".split")) {
    let index = 0;
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const fragment = document.createDocumentFragment();
          for (const part of parts) {
            if (!part) continue;
            if (/^\s+$/.test(part)) {
              fragment.append(" ");
              continue;
            }
            const outer = document.createElement("span");
            outer.className = "w";
            const inner = document.createElement("span");
            inner.className = "wi";
            inner.style.setProperty("--i", index++);
            inner.textContent = part;
            outer.append(inner);
            fragment.append(outer);
          }
          child.replaceWith(fragment);
        } else if (child.nodeType === Node.ELEMENT_NODE && !child.classList.contains("w")) {
          walk(child);
        }
      }
    };
    walk(heading);
  }

  /* ---------------------------------------------------------------
   * Apparitions au défilement
   * ------------------------------------------------------------- */
  for (const element of document.querySelectorAll("[data-reveal-delay]")) {
    element.style.setProperty("--d", element.dataset.revealDelay);
  }
  const revealTargets = document.querySelectorAll("[data-reveal], .split");
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
      for (const counter of entry.target.querySelectorAll(".count")) countUp(counter);
    }
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  revealTargets.forEach((element) => revealObserver.observe(element));

  function countUp(element) {
    if (element.dataset.done) return;
    element.dataset.done = "1";
    const target = Number(element.dataset.count);
    const decimals = Number(element.dataset.decimals || 0);
    const format = (value) => value.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    if (reducedMotion.matches) return;
    const start = performance.now();
    const duration = 1400;
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      element.textContent = format(target * eased);
      if (p < 1) requestAnimationFrame(step);
      else element.textContent = format(target);
    };
    requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------------
   * Ouverture du cadeau
   * ------------------------------------------------------------- */
  const intro = document.querySelector(".intro");
  const discover = intro.querySelector(".intro-cta");
  const gift = document.getElementById("ps5");
  const flash = document.querySelector(".gift-flash");
  let openingGift = false;

  function landOnGift() {
    if (location.hash !== discover.hash) history.pushState(null, "", discover.hash);
    gift.scrollIntoView({ block: "start", behavior: "instant" });
    gift.focus({ preventScroll: true });
  }

  discover.addEventListener("click", (event) => {
    if (!plainClick(event)) return;
    if (themeEnabled && themeAudio.paused && !themeAudio.error) playTheme();
    const scene = window.gift3d;
    event.preventDefault();
    if (openingGift) return;

    if (!scene || reducedMotion.matches) {
      if (reducedMotion.matches) landOnGift();
      else {
        history.pushState(null, "", discover.hash);
        gift.scrollIntoView({ behavior: "smooth", block: "start" });
        gift.focus({ preventScroll: true });
      }
      return;
    }

    openingGift = true;
    page.classList.add("is-opening-gift");
    const flashTimer = setTimeout(() => flash.classList.add("is-on"), 1750);
    scene.open().then(() => {
      clearTimeout(flashTimer);
      flash.classList.add("is-on");
      setTimeout(() => {
        page.classList.remove("is-opening-gift");
        page.classList.add("gift-landed");
        landOnGift();
        requestAnimationFrame(() => {
          flash.classList.remove("is-on");
          flash.classList.add("is-out");
          setTimeout(() => flash.classList.remove("is-out"), 1100);
          openingGift = false;
        });
      }, 140);
    });
  });

  /* ---------------------------------------------------------------
   * Liens internes fluides (repris de l'original)
   * ------------------------------------------------------------- */
  const scrollLinks = document.querySelectorAll('a[href^="#"]:not(.intro-cta)');
  let returnAnimation;
  for (const link of scrollLinks) {
    link.addEventListener("click", (event) => {
      if (!plainClick(event) || reducedMotion.matches) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      const focusTarget = document.getElementById(link.dataset.returnFocus) ?? target;
      focusTarget.focus({ preventScroll: true });
      const highlight = document.getElementById(link.dataset.scrollHighlight ?? link.dataset.returnFocus);
      if (highlight) animateScrollLink(link, highlight);
    });
  }
  function animateScrollLink(link, destination) {
    returnAnimation?.abort();
    const pending = new AbortController();
    returnAnimation = pending;
    link.querySelector("span")?.animate([
      { transform: "translateY(0)" },
      { transform: link.dataset.returnFocus ? "translateY(-7px)" : "translateY(7px)", offset: 0.48 },
      { transform: "translateY(0)" },
    ], { duration: 360, easing: "ease-out" });

    function highlightDestination() {
      if (pending.signal.aborted) return;
      pending.abort();
      if (reducedMotion.matches || location.hash !== link.hash) return;
      const bounds = destination.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > window.innerHeight) return;
      if (link.dataset.scrollHighlight) {
        const title = destination.querySelector(".vice-text") ?? destination;
        title.animate([{ filter: "drop-shadow(0 0 22px #ff6fb0)" }, { filter: "drop-shadow(0 0 0 #ff6fb000)" }], { duration: 900, easing: "ease-out" });
        return;
      }
      destination.animate([{ boxShadow: "0 0 0 0 #a9caffb0" }, { boxShadow: "0 0 0 14px #a9caff00" }], { duration: 760, easing: "ease-out" });
    }
    document.addEventListener("scrollend", highlightDestination, { once: true, signal: pending.signal });
    setTimeout(highlightDestination, 900);
  }

  /* ---------------------------------------------------------------
   * Navigation : pastille active + barre de progression
   * ------------------------------------------------------------- */
  const navLinks = [...document.querySelectorAll("[data-nav]")];
  const pill = document.querySelector(".nav-pill");
  const progress = document.querySelector(".scroll-progress span");
  let activeNav = null;

  function movePill(link) {
    if (!link) {
      pill.style.opacity = "0";
      navLinks.forEach((a) => a.removeAttribute("aria-current"));
      activeNav = null;
      return;
    }
    activeNav = link;
    navLinks.forEach((a) => (a === link ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    pill.style.opacity = "1";
    pill.style.width = `${link.offsetWidth + 22}px`;
    pill.style.transform = `translateX(${link.offsetLeft - 11}px)`;
  }
  const sections = navLinks.map((a) => document.getElementById(a.dataset.nav));
  function updateNav() {
    const line = window.innerHeight * 0.4;
    let current = null;
    sections.forEach((section, i) => {
      const r = section.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) current = navLinks[i];
    });
    if (current !== activeNav) movePill(current);
  }
  window.addEventListener("resize", () => activeNav && movePill(activeNav));

  /* ---------------------------------------------------------------
   * Effets liés au défilement
   * ------------------------------------------------------------- */
  const gtaSection = document.querySelector(".gta");
  const hero = document.querySelector(".hero");
  let scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      updateNav();
      if (reducedMotion.matches) return;
      const vh = window.innerHeight;
      const g = gtaSection.getBoundingClientRect();
      const gp = Math.min(1, Math.max(0, (vh - g.top) / (vh + g.height)));
      gtaSection.style.setProperty("--p", gp.toFixed(4));
      const h = hero.getBoundingClientRect();
      const hp = Math.min(1, Math.max(-1, -h.top / h.height));
      hero.style.setProperty("--hp", hp.toFixed(4));
      const i = intro.getBoundingClientRect();
      intro.style.setProperty("--ip", Math.min(1, Math.max(0, -i.top / i.height)).toFixed(4));
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------------------------------------------------------------
   * Inclinaison 3D, boutons magnétiques, halo du curseur
   * ------------------------------------------------------------- */
  function bindTilt(element) {
    const max = Number(element.dataset.tilt || 10);
    let frame = 0;
    element.addEventListener("pointermove", (event) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = element.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width;
        const y = (event.clientY - r.top) / r.height;
        element.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
        element.style.setProperty("--rx", `${(0.5 - y) * max}deg`);
        element.style.setProperty("--gx", `${x * 100}%`);
        element.style.setProperty("--gy", `${y * 100}%`);
        element.classList.add("is-tilting");
      });
    });
    element.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      element.classList.remove("is-tilting");
      element.style.setProperty("--ry", "0deg");
      element.style.setProperty("--rx", "0deg");
    });
  }
  document.querySelectorAll(".tilt").forEach(bindTilt);

  for (const offer of document.querySelectorAll(".offer")) {
    offer.addEventListener("pointermove", (event) => {
      const r = offer.getBoundingClientRect();
      offer.style.setProperty("--mx", `${event.clientX - r.left}px`);
      offer.style.setProperty("--my", `${event.clientY - r.top}px`);
    });
  }

  for (const button of document.querySelectorAll(".magnetic")) {
    button.addEventListener("pointermove", (event) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      const r = button.getBoundingClientRect();
      const x = event.clientX - r.left - r.width / 2;
      const y = event.clientY - r.top - r.height / 2;
      button.style.transform = `translate(${x * 0.18}px, ${y * 0.28}px)`;
    });
    button.addEventListener("pointerleave", () => (button.style.transform = ""));
  }

  const glow = document.querySelector(".cursor-glow");
  if (finePointer.matches && !reducedMotion.matches) {
    let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, glowFrame = 0;
    const follow = () => {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      glowFrame = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(follow) : 0;
    };
    window.addEventListener("pointermove", (event) => {
      tx = event.clientX;
      ty = event.clientY;
      glow.classList.add("is-on");
      if (!glowFrame) glowFrame = requestAnimationFrame(follow);
    }, { passive: true });
    document.addEventListener("pointerleave", () => glow.classList.remove("is-on"));
  }

  // La boîte de jeu suit aussi la souris
  const scene = document.querySelector("[data-scroll-scene]");
  scene.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || reducedMotion.matches) return;
    const r = scene.getBoundingClientRect();
    scene.style.setProperty("--sx", ((event.clientX - r.left) / r.width - 0.5).toFixed(3));
    scene.style.setProperty("--sy", ((event.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  scene.addEventListener("pointerleave", () => {
    scene.style.setProperty("--sx", "0");
    scene.style.setProperty("--sy", "0");
  });

  /* ---------------------------------------------------------------
   * Compte à rebours jusqu'à Noël
   * ------------------------------------------------------------- */
  const cells = {
    d: document.querySelector('[data-cd="d"]'),
    h: document.querySelector('[data-cd="h"]'),
    m: document.querySelector('[data-cd="m"]'),
    s: document.querySelector('[data-cd="s"]'),
  };
  const navCountdown = document.querySelector('[data-nav="noel"]');
  const countdownTitle = document.getElementById("noel-titre");
  function christmasTarget(now) {
    const year = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
    return new Date(year, 11, 25, 0, 0, 0);
  }
  function tickCountdown() {
    const now = new Date();
    if (now.getMonth() === 11 && now.getDate() === 25) {
      page.classList.add("is-christmas");
      navCountdown.textContent = "Noël !";
      countdownTitle.setAttribute("aria-label", "Joyeux Noël !");
      Object.values(cells).forEach((c) => (c.textContent = "00"));
      return;
    }
    let diff = Math.max(0, christmasTarget(now) - now);
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    const set = (cell, value) => {
      const text = String(value).padStart(2, "0");
      if (cell.textContent !== text) {
        cell.textContent = text;
        if (!reducedMotion.matches) cell.animate([{ transform: "translateY(-30%)", opacity: 0, filter: "blur(4px)" }, { transform: "none", opacity: 1, filter: "blur(0)" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
      }
    };
    set(cells.d, d); set(cells.h, h); set(cells.m, m); set(cells.s, s);
    navCountdown.textContent = `J-${d + (h || m || s ? 1 : 0)}`;
  }
  tickCountdown();
  setInterval(tickCountdown, 1000);

  /* ---------------------------------------------------------------
   * Visionneuse
   * ------------------------------------------------------------- */
  const consoleLightbox = document.querySelector(".console-lightbox");
  const enlargedConsole = consoleLightbox.querySelector("img");
  for (const link of document.querySelectorAll(".console-zoom")) {
    link.addEventListener("click", (event) => {
      if (!plainClick(event) || typeof consoleLightbox.showModal !== "function") return;
      event.preventDefault();
      enlargedConsole.src = link.href;
      enlargedConsole.alt = link.querySelector("img").alt;
      consoleLightbox.showModal();
    });
  }
  consoleLightbox.addEventListener("click", (event) => {
    if (event.target === consoleLightbox) consoleLightbox.close();
  });
})();
