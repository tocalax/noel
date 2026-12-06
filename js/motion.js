/* =================================================================
 * Animations GSAP (ScrollTrigger + SplitText)
 * S'ajoutent aux effets existants sans les remplacer.
 * Si GSAP ne charge pas, la page reste telle quelle.
 * ================================================================= */
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, window.SplitText);

  const mm = gsap.matchMedia();

  // Rien de tout ça pour ceux qui ont demandé moins d'animations.
  ScrollTrigger.config({ ignoreMobileResize: true });

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const root = document.documentElement;
    root.classList.add("has-gsap");

    /* -------------------------------------------------------------
     * PS5 : la console arrive en tournant pendant qu'on descend
     * ----------------------------------------------------------- */
    const consoleImg = document.querySelector(".hero-console");
    if (consoleImg) {
      gsap.fromTo(consoleImg,
        { scale: 0.55, rotation: -16, xPercent: 18, autoAlpha: 0.2 },
        {
          scale: 1, rotation: 0, xPercent: 0, autoAlpha: 1, ease: "power2.out",
          scrollTrigger: { trigger: ".hero", start: "top bottom", end: "top 15%", scrub: 0.8 },
        });
    }

    /* -------------------------------------------------------------
     * Transition « VI » : la page s'arrête, le V s'en va,
     * et on plonge dans le I jusqu'à la section GTA VI
     * ----------------------------------------------------------- */
    const interlude = document.querySelector(".zoom-interlude");
    if (interlude) {
      const big = interlude.querySelector(".zi-big");
      const v = interlude.querySelector(".zi-v");
      const i = interlude.querySelector(".zi-i");
      // On vise le centre réel du trait du I (mesuré sur la police, pas sur la boîte)
      const ctx = document.createElement("canvas").getContext("2d");
      const setOrigin = () => {
        const cs = getComputedStyle(i);
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const m = ctx.measureText("I");
        const inkCenter = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
        const x = i.offsetLeft + (Number.isFinite(inkCenter) && inkCenter > 0 ? inkCenter : i.offsetWidth / 2);
        gsap.set(big, { transformOrigin: `${x}px ${i.offsetTop + i.offsetHeight * 0.52}px` });
      };
      if (document.fonts) document.fonts.ready.then(setOrigin);
      // Assez gros pour que le trait du I recouvre tout l'écran
      const zoom = () => {
        const stroke = parseFloat(getComputedStyle(big).fontSize) * 0.07;
        return Math.max(20, (Math.max(innerWidth, innerHeight) * 1.4) / stroke);
      };
      setOrigin();
      ScrollTrigger.addEventListener("refreshInit", setOrigin);

      // Approche : les lettres montent et grandissent avant l'arrêt
      gsap.fromTo(big, { scale: 0.5, y: 120, autoAlpha: 0 }, {
        scale: 1, y: 0, autoAlpha: 1, ease: "power2.out", immediateRender: true,
        scrollTrigger: { trigger: interlude, start: "top bottom", end: "top top", scrub: 0.6 },
      });
      gsap.from(".zi-kicker", {
        y: 60, autoAlpha: 0, ease: "power2.out",
        scrollTrigger: { trigger: interlude, start: "top 80%", end: "top 20%", scrub: 0.6 },
      });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: interlude,
          start: "top top",
          end: "+=170%",
          pin: ".zi-stage",
          scrub: 0.7,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      tl.to(".zi-kicker", { y: -80, autoAlpha: 0, duration: 0.2 }, 0)
        .to(".zi-hint", { autoAlpha: 0, duration: 0.1 }, 0)
        .to(v, { xPercent: -160, rotation: -25, autoAlpha: 0, duration: 0.45, ease: "power2.in" }, 0.05)
        .to(big, { scale: zoom, duration: 0.8, ease: "power3.in" }, 0.12)
        .to(".zi-glow", { scale: 3, autoAlpha: 0, duration: 0.6 }, 0.12)
        .to(".zi-flood", { autoAlpha: 1, duration: 0.16 }, 0.5)
        .to(".zi-fade", { autoAlpha: 1, duration: 0.2 }, 0.8);
    }

    /* -------------------------------------------------------------
     * GTA VI : le boîtier pivote un peu en défilant
     * (sans jamais montrer le dos, qui n'est qu'un aplat bleu)
     * ----------------------------------------------------------- */
    const caseBody = document.querySelector(".case3d-body");
    if (caseBody) {
      gsap.fromTo(caseBody, { "--spin": "25deg" }, {
        "--spin": "0deg", ease: "power1.out",
        scrollTrigger: { trigger: ".gta-scene", start: "top bottom", end: "bottom 40%", scrub: 1 },
      });
    }

    /* -------------------------------------------------------------
     * Offres : les cartes arrivent de chaque côté, de biais
     * ----------------------------------------------------------- */
    const offers = gsap.utils.toArray(".offer-list > li");
    offers.forEach((li, n) => {
      li.removeAttribute("data-reveal");
      gsap.from(li, {
        xPercent: n % 2 ? 70 : -70,
        rotation: n % 2 ? 7 : -7,
        autoAlpha: 0,
        duration: 1,
        ease: "power4.out",
        scrollTrigger: { trigger: li, start: "top 92%", once: true },
        onComplete() { gsap.set(li, { clearProps: "transform,opacity,visibility" }); },
      });
    });
    const offersWrap = document.querySelector(".offers");
    if (offersWrap) offersWrap.style.overflowX = "clip";

    /* -------------------------------------------------------------
     * PS5 : les trois atouts arrivent l'un après l'autre
     * ----------------------------------------------------------- */
    const chips = gsap.utils.toArray(".spec-chips li");
    if (chips.length) {
      // Le survol CSS anime aussi transform : on le coupe le temps de l'entrée.
      chips.forEach((chip) => (chip.style.transition = "none"));
      gsap.from(chips, {
        y: 26,
        scale: 0.86,
        autoAlpha: 0,
        duration: 0.8,
        ease: "back.out(1.8)",
        stagger: 0.12,
        delay: 0.35,
        scrollTrigger: { trigger: ".spec-chips", start: "top 88%", once: true },
        onComplete() {
          gsap.set(chips, { clearProps: "transform,opacity,visibility,transition" });
        },
      });
    }

    /* -------------------------------------------------------------
     * Compte à rebours : les cases se retournent comme un panneau
     * d'affichage, puis le halo grossit pendant le défilement
     * ----------------------------------------------------------- */
    const cells = gsap.utils.toArray(".cd-cell");
    if (cells.length) {
      gsap.from(cells, {
        rotationX: -100,
        y: 40,
        autoAlpha: 0,
        transformPerspective: 900,
        transformOrigin: "50% 0%",
        duration: 1.1,
        ease: "elastic.out(1, 0.75)",
        stagger: 0.14,
        delay: 0.25,
        scrollTrigger: { trigger: ".countdown-grid", start: "top 85%", once: true },
        onComplete() {
          gsap.set(cells, { clearProps: "transform,opacity,visibility" });
        },
      });
    }

    const glow = document.querySelector(".countdown-glow");
    if (glow) {
      gsap.fromTo(glow,
        { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.55, opacity: 0.35 },
        {
          scale: 1.3,
          opacity: 1,
          ease: "none",
          scrollTrigger: { trigger: ".countdown", start: "top bottom", end: "center center", scrub: 1.2 },
        });
    }

    /* -------------------------------------------------------------
     * Signature : « Axel » s'écrit lettre par lettre
     * ----------------------------------------------------------- */
    const name = document.querySelector(".signoff-name");
    if (name && window.SplitText) {
      // Les lettres sont masquées aux lecteurs d'écran, qui lisent « Axel » d'un bloc.
      const label = name.textContent.trim();
      const split = SplitText.create(name, { type: "chars", aria: "hidden" });
      const spoken = document.createElement("span");
      spoken.className = "visually-hidden";
      spoken.textContent = label;
      name.append(spoken);
      gsap.from(split.chars, {
        y: "0.6em",
        rotation: -14,
        autoAlpha: 0,
        duration: 0.6,
        ease: "back.out(2.4)",
        stagger: 0.09,
        delay: 0.6,
        scrollTrigger: { trigger: name, start: "top 92%", once: true },
      });
    }

    /* -------------------------------------------------------------
     * Bouton « Partager » : petit rebond une fois la signature écrite
     * ----------------------------------------------------------- */
    const share = document.querySelector(".share-button");
    if (share) {
      gsap.from(share, {
        scale: 0.7,
        autoAlpha: 0,
        duration: 0.7,
        ease: "elastic.out(1, 0.6)",
        delay: 1.1,
        scrollTrigger: { trigger: share, start: "top 95%", once: true },
        onComplete() {
          gsap.set(share, { clearProps: "transform,opacity,visibility" });
        },
      });
    }

    return () => {
      root.classList.remove("has-gsap");
    };
  });

  // Les polices et le chargeur changent la hauteur de la page : on recalcule.
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
