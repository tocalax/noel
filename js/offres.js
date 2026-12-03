// Page « Plus d'offres » : apparitions, filtres, tri et compteurs de prix.
(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Titres découpés mot par mot (même effet que sur la page d'accueil)
  for (const heading of document.querySelectorAll(".split")) {
    let index = 0;
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === Node.TEXT_NODE) {
          const fragment = document.createDocumentFragment();
          for (const part of child.textContent.split(/(\s+)/)) {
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
        } else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
      }
    };
    walk(heading);
  }

  for (const el of document.querySelectorAll("[data-reveal-delay]")) el.style.setProperty("--d", el.dataset.revealDelay);

  function countUp(element) {
    if (element.dataset.done) return;
    element.dataset.done = "1";
    const target = Number(element.dataset.count);
    const decimals = Number(element.dataset.decimals || 0);
    const format = (v) => v.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    if (reducedMotion.matches) return;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / 1300);
      element.textContent = format(target * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
      else element.textContent = format(target);
    };
    requestAnimationFrame(step);
  }

  // Les apparitions attendent que le tourbillon s'ouvre, si on arrive par lui
  const startReveals = () => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
        entry.target.querySelectorAll(".count").forEach(countUp);
      }
    }, { threshold: 0.15 });
    document.querySelectorAll("[data-reveal], .split, .deal").forEach((el) => observer.observe(el));
  };
  if (document.documentElement.classList.contains("vortex-opening")) {
    window.addEventListener("vortex:open", () => setTimeout(startReveals, 250), { once: true });
    setTimeout(startReveals, 4000);
  } else startReveals();

  // Filtres et tri
  const grid = document.querySelector(".deal-grid");
  const deals = [...grid.querySelectorAll(".deal")];
  const chips = [...document.querySelectorAll(".chip")];
  const sort = document.querySelector(".sort");
  const empty = document.querySelector(".deal-empty");
  const counter = document.querySelector("[data-count-visible]");
  let filter = "all";
  let order = "asc";

  function apply(animate) {
    const sorted = [...deals].sort((a, b) => (Number(a.dataset.price) - Number(b.dataset.price)) * (order === "asc" ? 1 : -1));
    // Animation FLIP : chaque carte glisse vers sa nouvelle place
    const before = new Map(deals.map((d) => [d, d.getBoundingClientRect()]));
    let visible = 0;
    sorted.forEach((deal, i) => {
      const show = filter === "all" || deal.dataset.tags.split(" ").includes(filter);
      deal.hidden = !show;
      if (show) {
        visible++;
        deal.style.setProperty("--n", i);
      }
      grid.append(deal);
    });
    empty.hidden = visible > 0;
    counter.textContent = String(visible);
    if (!animate || reducedMotion.matches) return;
    for (const deal of deals) {
      if (deal.hidden) continue;
      const a = before.get(deal);
      const b = deal.getBoundingClientRect();
      if (!a.width) {
        deal.animate([{ opacity: 0, transform: "scale(.92) translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(.16,1,.3,1)" });
        continue;
      }
      const dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) deal.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.16,1,.3,1)" });
    }
  }

  for (const chip of chips) {
    chip.addEventListener("click", () => {
      filter = chip.dataset.filter;
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      apply(true);
    });
  }
  sort.addEventListener("click", () => {
    order = order === "asc" ? "desc" : "asc";
    sort.dataset.order = order;
    sort.setAttribute("aria-label", order === "asc" ? "Trier par prix décroissant" : "Trier par prix croissant");
    apply(true);
  });
  apply(false);

  // Halo qui suit la souris sur les cartes
  for (const card of document.querySelectorAll(".deal-card")) {
    card.addEventListener("pointermove", (event) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - r.left}px`);
      card.style.setProperty("--my", `${event.clientY - r.top}px`);
    });
  }
})();
