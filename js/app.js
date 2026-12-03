(() => {
  const page = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const plainClick = (event) => !(event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

  /* ---------------------------------------------------------------
   * Musique : lecteur façon Dynamic Island
   * Pour afficher les vraies pochettes, dépose tes images dans
   * assets/covers/ avec ces noms (carrées, 300 × 300 px suffisent).
   * ------------------------------------------------------------- */
  const themeTracks = [
    { src: "assets/gta-theme.mp3", title: "Welcome to Los Santos", game: "Grand Theft Auto V", short: "V", cover: "assets/covers/gta-v.jpg", tint: "#7fd08a", tint2: "#2f6d3a" },
    { src: "assets/gta-iv-theme.mp3", title: "Theme Song", game: "Grand Theft Auto IV", short: "IV", cover: "assets/covers/gta-iv.jpg", tint: "#d9b77a", tint2: "#5c4a2c" },
    { src: "assets/gta-san-andreas-theme.mp3", title: "Official Theme", game: "Grand Theft Auto: San Andreas", short: "SA", cover: "assets/covers/gta-san-andreas.jpg", tint: "#ffb066", tint2: "#7a3b1c" },
  ];
  const island = document.querySelector(".island");
  const shell = island.querySelector(".island-shell");
  const islandPill = island.querySelector(".island-pill");
  const pillLabel = island.querySelector(".island-pill-label");
  const panel = island.querySelector(".island-panel");
  const themeAudio = document.getElementById("theme-audio");
  const themeToggle = island.querySelector(".theme-toggle");
  const themeMute = island.querySelector(".theme-mute");
  const themeVolume = document.getElementById("theme-volume");
  const themeVolumeValue = document.getElementById("theme-volume-value");
  const themeStatus = island.querySelector(".theme-status");
  const seek = island.querySelector(".island-seek");
  const timeCurrent = island.querySelector('[data-time="current"]');
  const timeTotal = island.querySelector('[data-time="total"]');
  const trackList = island.querySelector(".island-tracks");
  let themeTrackIndex = 0;
  let themeEnabled = true;
  let peekTimer = 0;
  let seeking = false;

  // Pochettes : l'image si elle existe, sinon une vignette provisoire aux couleurs du jeu.
  function fillCover(cover, track) {
    cover.style.setProperty("--tint", track.tint);
    cover.style.setProperty("--tint2", track.tint2);
    cover.querySelector(".cover-fallback").textContent = track.short;
    const img = cover.querySelector("img");
    cover.classList.remove("has-image");
    img.onload = () => cover.classList.add("has-image");
    img.onerror = () => cover.classList.remove("has-image");
    if (img.getAttribute("src") !== track.cover) img.src = track.cover;
    else if (img.complete && img.naturalWidth) cover.classList.add("has-image");
  }

  trackList.innerHTML = themeTracks.map((track, i) => `
    <li><button class="island-track" type="button" data-index="${i}">
      <span class="island-cover island-cover--list" aria-hidden="true"><span class="cover-fallback"></span><img alt=""></span>
      <span class="island-track-text"><b>${track.title}</b><small>${track.game}</small></span>
      <span class="island-track-eq" aria-hidden="true"><i></i><i></i><i></i></span>
    </button></li>`).join("");
  trackList.querySelectorAll(".island-track").forEach((button, i) => fillCover(button.querySelector(".island-cover"), themeTracks[i]));

  function syncTrack() {
    const track = themeTracks[themeTrackIndex];
    island.style.setProperty("--tint", track.tint);
    island.querySelectorAll(".island-cover--mini, .island-cover--big").forEach((cover) => fillCover(cover, track));
    island.querySelector(".island-game").textContent = track.game;
    island.querySelector(".island-title").textContent = track.title;
    island.querySelector(".island-peek-title").textContent = track.title;
    trackList.querySelectorAll(".island-track").forEach((button, i) => {
      button.classList.toggle("is-current", i === themeTrackIndex);
      if (i === themeTrackIndex) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    pillLabel.textContent = `${islandPill.getAttribute("aria-expanded") === "true" ? "Fermer" : "Ouvrir"} le lecteur de musique, ${track.game} : ${track.title}`;
  }

  function loadTrack(index, autoplay) {
    themeTrackIndex = (index + themeTracks.length) % themeTracks.length;
    themeAudio.src = themeTracks[themeTrackIndex].src;
    themeStatus.textContent = "";
    seek.value = "0";
    timeCurrent.textContent = "0:00";
    timeTotal.textContent = "--:--";
    syncTrack();
    syncThemeToggle();
    if (autoplay) playTheme();
  }

  function syncThemeToggle() {
    const playing = !themeAudio.paused;
    themeToggle.setAttribute("aria-label", playing ? "Pause" : "Lecture");
    island.classList.toggle("is-playing", playing);
    page.classList.toggle("is-playing", playing);
  }

  function playTheme() {
    themeStatus.textContent = "";
    startAnalyser();
    themeAudio.play().catch((error) => {
      if (error.name === "AbortError") return;
      syncThemeToggle();
      themeStatus.textContent = themeAudio.error
        ? "Musique indisponible. Essayez un autre thème."
        : "Appuyez sur Lecture pour lancer la musique.";
    });
  }

  // Taille animée de l'île : on mesure le contenu de l'état visé et on interpole.
  function sizeIsland() {
    const state = island.dataset.state;
    const target = state === "expanded" ? panel : islandPill;
    shell.style.width = `${target.scrollWidth}px`;
    shell.style.height = `${target.scrollHeight}px`;
  }

  function setState(state) {
    island.dataset.state = state;
    islandPill.setAttribute("aria-expanded", String(state === "expanded"));
    panel.inert = state !== "expanded";
    syncTrack();
    requestAnimationFrame(sizeIsland);
  }

  // Petite notification « En lecture » quand un morceau démarre, comme une activité en direct.
  function peek() {
    if (island.dataset.state === "expanded") return;
    clearTimeout(peekTimer);
    setState("peek");
    peekTimer = setTimeout(() => island.dataset.state === "peek" && setState("compact"), 3200);
  }

  islandPill.addEventListener("click", () => {
    clearTimeout(peekTimer);
    setState("expanded");
    island.querySelector(".island-collapse").focus({ preventScroll: true });
  });
  island.querySelector(".island-collapse").addEventListener("click", () => {
    setState("compact");
    islandPill.focus({ preventScroll: true });
  });
  document.addEventListener("pointerdown", (event) => {
    if (island.dataset.state === "expanded" && !island.contains(event.target)) setState("compact");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && island.dataset.state === "expanded") {
      setState("compact");
      islandPill.focus();
    }
  });
  window.addEventListener("resize", sizeIsland);

  themeToggle.addEventListener("click", () => {
    themeEnabled = themeAudio.paused;
    if (themeEnabled) playTheme();
    else themeAudio.pause();
  });
  island.querySelector('[data-action="prev"]').addEventListener("click", () => {
    if (themeAudio.currentTime > 3) {
      themeAudio.currentTime = 0;
      return;
    }
    loadTrack(themeTrackIndex - 1, themeEnabled);
  });
  island.querySelector('[data-action="next"]').addEventListener("click", () => loadTrack(themeTrackIndex + 1, themeEnabled));
  trackList.addEventListener("click", (event) => {
    const button = event.target.closest(".island-track");
    if (!button) return;
    const index = Number(button.dataset.index);
    if (index === themeTrackIndex) {
      if (themeAudio.paused) {
        themeEnabled = true;
        playTheme();
      }
      return;
    }
    themeEnabled = true;
    loadTrack(index, true);
  });

  themeAudio.addEventListener("play", () => {
    syncThemeToggle();
    peek();
  });
  themeAudio.addEventListener("pause", syncThemeToggle);
  themeAudio.addEventListener("ended", () => loadTrack(themeTrackIndex + 1, themeEnabled));
  themeAudio.addEventListener("error", () => {
    syncThemeToggle();
    themeStatus.textContent = "Musique indisponible. Essayez un autre thème.";
  });

  const formatTime = (t) => (Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "--:--");
  themeAudio.addEventListener("loadedmetadata", () => (timeTotal.textContent = formatTime(themeAudio.duration)));
  themeAudio.addEventListener("timeupdate", () => {
    if (seeking || !themeAudio.duration) return;
    const ratio = themeAudio.currentTime / themeAudio.duration;
    seek.value = String(Math.round(ratio * 1000));
    seek.style.setProperty("--v", `${ratio * 100}%`);
    timeCurrent.textContent = formatTime(themeAudio.currentTime);
  });
  seek.addEventListener("input", () => {
    seeking = true;
    seek.style.setProperty("--v", `${seek.value / 10}%`);
    if (themeAudio.duration) timeCurrent.textContent = formatTime((seek.value / 1000) * themeAudio.duration);
  });
  seek.addEventListener("change", () => {
    if (themeAudio.duration) themeAudio.currentTime = (seek.value / 1000) * themeAudio.duration;
    seeking = false;
  });

  function syncThemeVolume() {
    const silent = themeAudio.muted || themeAudio.volume === 0;
    themeMute.setAttribute("aria-pressed", String(silent));
    themeMute.setAttribute("aria-label", silent ? "Activer le son" : "Couper le son");
    themeVolumeValue.textContent = `${Math.round(themeAudio.volume * 100)} %`;
    themeVolume.style.setProperty("--v", `${themeAudio.muted ? 0 : themeAudio.volume * 100}%`);
  }
  themeMute.addEventListener("click", () => {
    if (themeAudio.muted || themeAudio.volume === 0) {
      themeAudio.muted = false;
      if (themeAudio.volume === 0) {
        themeAudio.volume = 0.1;
        themeVolume.value = "10";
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

  // Égaliseur branché sur le vrai son (sur un site en http/https seulement).
  const waveBars = [...island.querySelectorAll(".island-wave i")];
  let analyser = null, freq = null, waveFrame = 0;
  function startAnalyser() {
    if (analyser || !/^https?:$/.test(location.protocol) || reducedMotion.matches) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(themeAudio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
      island.classList.add("has-analyser");
      if (ctx.state === "suspended") ctx.resume();
      const draw = () => {
        waveFrame = requestAnimationFrame(draw);
        if (themeAudio.paused || document.hidden) {
          waveBars.forEach((bar) => (bar.style.transform = "scaleY(.25)"));
          return;
        }
        analyser.getByteFrequencyData(freq);
        const bands = [1, 3, 5, 8, 12];
        waveBars.forEach((bar, i) => {
          const v = freq[bands[i % 5]] / 255;
          bar.style.transform = `scaleY(${(0.22 + v * 0.95).toFixed(3)})`;
        });
      };
      waveFrame = requestAnimationFrame(draw);
    } catch {
      analyser = null;
    }
  }

  themeAudio.volume = 0.1;
  loadTrack(0, false);
  syncThemeVolume();
  island.hidden = false;
  setState("compact");
  if (document.fonts) document.fonts.ready.then(sizeIsland);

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
      // Bouton flottant « PS5 ↑ » : visible une fois la section PS5 dépassée
      page.classList.toggle("show-fab", hero.getBoundingClientRect().bottom < window.innerHeight * 0.35);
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
   * GTA VI : les cases tombent une par une, puis le V, le I et le titre
   * ------------------------------------------------------------- */
  (() => {
    const artWrap = document.querySelector(".gta-art-wrap");
    const art = artWrap?.querySelector(".gta-art");
    if (!artWrap || !art) return;
    const supportsMask = CSS.supports("mask-image", "url(x.png)") || CSS.supports("-webkit-mask-image", "url(x.png)");
    if (reducedMotion.matches || !supportsMask || !("animate" in Element.prototype)) {
      artWrap.classList.add("is-built");
      return;
    }

    const W = 1194, H = 674;
    const pct = (v, total) => `${((v / total) * 100).toFixed(3)}%`;
    // Cases de l'illustration (polygones en pixels), dans l'ordre de chute choisi par Axel.
    // Les cases portent le logo en filigrane (sombre et discret) ; le vrai logo s'allume ensuite par-dessus.
    const panels = [
      [[0, 0], [246, 0], [246, 301], [0, 301]],                                     // 1 hélicoptère
      [[947, 356], [1194, 356], [1194, 674], [947, 674]],                           // 2 la moto
      [[246, 0], [606, 0], [606, 384], [246, 384]],                                 // 3 le couple
      [[246, 384], [507, 384], [507, 674], [246, 674]],                             // 4 la voiture
      [[0, 301], [246, 301], [246, 674], [0, 674]],                                 // 5 la plage
      [[947, 0], [1194, 0], [1194, 356], [947, 356]],                               // 6 l'homme au fusil
      [[606, 0], [947, 0], [947, 268], [606, 268]],                                 // 7 le bateau
      [[606, 268], [947, 268], [947, 674], [742, 674], [742, 384], [606, 384]],     // 8 l'homme aux lunettes
      [[507, 384], [742, 384], [742, 674], [507, 674]],                             // 9 l'alligator
    ];
    // Le V, puis le I, puis « grand theft auto » : [masque, haut, bas]
    const logo = [["mask-v", 213, 519], ["mask-i", 213, 525], ["mask-titre", 238, 470]];

    const build = document.createElement("div");
    build.className = "gta-build";
    build.setAttribute("aria-hidden", "true");
    build.style.setProperty("--art", `url("${art.getAttribute("src")}")`);
    build.style.setProperty("--cases", 'url("assets/gta-build/cases-filigrane.webp")');
    const logoBox = document.createElement("div");
    logoBox.className = "gta-logo";

    const panelEls = panels.map((poly) => {
      const el = document.createElement("div");
      el.className = "gta-layer gta-layer--panel";
      el.style.clipPath = `polygon(${poly.map(([x, y]) => `${pct(x, W)} ${pct(y, H)}`).join(", ")})`;
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      el.style.transformOrigin = `${pct((Math.min(...xs) + Math.max(...xs)) / 2, W)} ${pct((Math.min(...ys) + Math.max(...ys)) / 2, H)}`;
      build.append(el);
      return el;
    });
    const logoEls = logo.map(([mask, top, bottom]) => {
      const el = document.createElement("div");
      el.className = "gta-layer gta-layer--logo";
      el.style.setProperty("--mask", `url("assets/gta-build/${mask}.png")`);
      el.style.clipPath = `inset(${pct(bottom, H)} 0 0 0)`;
      logoBox.append(el);
      return { el, top, bottom };
    });
    build.append(logoBox);

    artWrap.append(build);
    artWrap.classList.add("is-armed");
    // Précharge l'image des cases pour qu'elle soit prête au moment de la chute.
    new Image().src = "assets/gta-build/cases-filigrane.webp";

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    async function run() {
      artWrap.classList.add("is-building");
      const STEP = 650, FALL = 1300;
      const falls = panelEls.map((el, i) => {
        const side = i % 2 ? 1 : -1;
        const anim = el.animate([
          // La case arrive de devant l'écran, grossie et penchée…
          { transform: `perspective(1000px) translate3d(${side * 40}px, -50px, 760px) rotateX(-22deg) rotateZ(${side * 9}deg)`, opacity: 0, filter: "blur(5px) brightness(1.5)", easing: "cubic-bezier(.55, 0, .95, .45)" },
          { opacity: 1, offset: 0.12, easing: "cubic-bezier(.55, 0, .95, .45)" },
          // …tombe et s'écrase sur l'image…
          { transform: "perspective(1000px) translate3d(0, 0, -24px) rotateX(0) rotateZ(0)", filter: "blur(0) brightness(1.25)", offset: 0.72, easing: "cubic-bezier(.2, .8, .3, 1)" },
          // …puis rebondit légèrement en place.
          { transform: "perspective(1000px) translate3d(0, 0, 6px)", offset: 0.86 },
          { transform: "perspective(1000px) translate3d(0, 0, 0)", opacity: 1, filter: "blur(0) brightness(1)" },
        ], { duration: FALL, delay: i * STEP, fill: "both" });
        // Petite secousse à chaque impact
        setTimeout(() => build.animate(
          [{ translate: "0 0" }, { translate: "0 5px" }, { translate: "0 -2px" }, { translate: "0 0" }],
          { duration: 320, easing: "ease-out" }
        ), i * STEP + FALL * 0.72);
        return anim.finished;
      });
      await Promise.all(falls);
      await wait(500);

      const rises = logoEls.map(({ el, top, bottom }, i) => el.animate([
        { clipPath: `inset(${pct(bottom, H)} 0 0 0)`, filter: "brightness(2.1) saturate(1.3)" },
        { clipPath: `inset(${pct(top - 8, H)} 0 0 0)`, filter: "brightness(1) saturate(1)" },
      ], { duration: 1500, delay: i * 1000, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "both" }).finished);
      await Promise.all(rises);

      // L'image d'origine reprend la main, sans raccord visible.
      art.style.transition = "opacity .5s ease";
      artWrap.classList.remove("is-armed");
      artWrap.classList.add("is-built");
      await wait(520);
      build.remove();
      artWrap.classList.remove("is-building");
    }

    // On attend que l'illustration soit bien à l'écran (et le cadre apparu) avant de lancer la chute.
    const trigger = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      trigger.disconnect();
      setTimeout(run, 450);
    }, { threshold: 0.6 });
    trigger.observe(artWrap);
  })();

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
   * Guirlande lumineuse au-dessus du compte à rebours
   * ------------------------------------------------------------- */
  const garland = document.querySelector(".garland");
  const bulbColors = ["#f4d79b", "#ff5a6a", "#6f95ff", "#5fd08f", "#fff3d6"];
  function drawGarland() {
    const w = garland.clientWidth;
    if (!w) return;
    const hooks = Math.max(3, Math.round(w / 260));
    const span = w / hooks;
    const sag = Math.min(46, span * 0.2);
    const top = 6;
    let wire = "";
    let bulbs = "";
    let n = 0;
    for (let h = 0; h < hooks; h++) {
      const x0 = h * span, x1 = x0 + span;
      wire += `M${x0},${top} Q${x0 + span / 2},${top + sag * 2} ${x1},${top}`;
      const count = Math.max(3, Math.round(span / 52));
      for (let k = 1; k <= count; k++) {
        const t = k / (count + 1);
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + span / 2) + t * t * x1;
        const y = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * (top + sag * 2) + t * t * top;
        const color = bulbColors[n % bulbColors.length];
        const delay = `${((n * 0.37) % 3.2).toFixed(2)}s`;
        bulbs += `<g class="bulb" style="--delay:-${delay}">
          <ellipse class="bulb-glow" cx="${x}" cy="${y + 13}" rx="11" ry="13" fill="${color}"/>
          <rect x="${x - 3}" y="${y}" width="6" height="5" rx="1" fill="#3a4560"/>
          <ellipse cx="${x}" cy="${y + 12}" rx="5" ry="7.5" fill="${color}"/>
          <ellipse cx="${x - 1.6}" cy="${y + 9.5}" rx="1.4" ry="2.4" fill="#fff" opacity=".7"/>
        </g>`;
        n++;
      }
    }
    garland.innerHTML = `<svg viewBox="0 0 ${w} 110" preserveAspectRatio="none"><path class="wire" d="${wire}"/>${bulbs}</svg>`;
  }
  drawGarland();
  let garlandTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(garlandTimer);
    garlandTimer = setTimeout(drawGarland, 150);
  });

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
