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
  mm.add("(prefers-reduced-motion: no-preference)", () => {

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
      const split = SplitText.create(name, { type: "chars", aria: "auto" });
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
  });

  // Les polices et le chargeur changent la hauteur de la page : on recalcule.
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
