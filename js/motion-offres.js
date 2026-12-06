/* =================================================================
 * Animations GSAP de la page « Plus d'offres »
 * Si GSAP ne charge pas, les apparitions CSS d'origine restent.
 * ================================================================= */
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const root = document.documentElement;
    root.classList.add("has-gsap");

    const cards = gsap.utils.toArray(".deal-card");
    gsap.set(cards, { autoAlpha: 0 });

    const done = (card) => {
      card.classList.add("gsap-done");
      gsap.set(card, { clearProps: "transform,opacity,visibility" });
    };

    /* -------------------------------------------------------------
     * Les cartes basculent vers l'avant, par vagues
     * ----------------------------------------------------------- */
    const start = () => {
      ScrollTrigger.batch(cards, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => gsap.fromTo(batch,
          { autoAlpha: 0, y: 90, rotationX: -38, scale: 0.9, transformPerspective: 1000, transformOrigin: "50% 100%" },
          {
            autoAlpha: 1, y: 0, rotationX: 0, scale: 1,
            duration: 1.1, ease: "expo.out", stagger: 0.12, overwrite: true,
            onComplete: () => batch.forEach(done),
          }),
      });
    };
    if (root.classList.contains("vortex-opening")) {
      let started = false;
      const go = () => { if (!started) { started = true; start(); } };
      window.addEventListener("vortex:open", () => setTimeout(go, 250), { once: true });
      setTimeout(go, 4000);
    } else start();

    /* -------------------------------------------------------------
     * Filtre ou tri : le compteur rebondit, et les cartes qui
     * réapparaissent sont affichées tout de suite
     * ----------------------------------------------------------- */
    const counter = document.querySelector("[data-count-visible]");
    let observer;
    if (counter) {
      observer = new MutationObserver(() => {
        gsap.fromTo(counter, { scale: 1.7, color: "#ff7ab6" }, {
          scale: 1, color: "", duration: 0.6, ease: "back.out(3)",
          onComplete: () => gsap.set(counter, { clearProps: "transform,color" }),
        });
        for (const card of cards) {
          if (!card.classList.contains("gsap-done") && !card.closest(".deal").hidden) {
            gsap.to(card, { autoAlpha: 1, duration: 0.4, onComplete: () => done(card) });
          }
        }
        ScrollTrigger.refresh();
      });
      observer.observe(counter, { childList: true, characterData: true, subtree: true });
      gsap.set(counter, { display: "inline-block" });
    }

    /* -------------------------------------------------------------
     * Le halo du haut descend et s'éteint pendant le défilement
     * ----------------------------------------------------------- */
    const aurora = document.querySelector(".more-aurora");
    if (aurora) {
      gsap.to(aurora, {
        yPercent: 35, opacity: 0.2, ease: "none",
        scrollTrigger: { trigger: ".more-hero", start: "top top", end: "bottom top", scrub: 1 },
      });
    }

    return () => {
      observer?.disconnect();
      root.classList.remove("has-gsap");
      gsap.set(cards, { clearProps: "all" });
    };
  });

  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
