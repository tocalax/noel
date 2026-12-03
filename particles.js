// Fond animé : des « svp » qui flottent (clin d'œil de la version d'origine)
// mêlés à des flocons, avec un léger effet de profondeur qui suit la souris.
(() => {
  const canvas = document.querySelector(".svp-particles");
  const context = canvas?.getContext("2d");
  if (!context) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const particles = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastFrame = 0;
  let px = 0, py = 0, tx = 0, ty = 0;

  function createParticle(initialProgress = 0) {
    const snow = Math.random() < .45;
    const depth = .3 + Math.random() * .7;
    const lifetime = 7 + Math.random() * 9;
    const angle = snow ? Math.PI / 2 + (Math.random() - .5) * .8 : Math.random() * Math.PI * 2;
    const speed = snow ? 10 + Math.random() * 16 : 4 + Math.random() * 9;
    const size = snow ? 1 + depth * 2.2 : 8 + Math.floor(depth * 5);
    return {
      snow,
      depth,
      x: Math.random(),
      y: Math.random(),
      velocityX: Math.cos(angle) * speed * depth,
      velocityY: Math.sin(angle) * speed * depth,
      size,
      sway: Math.random() * Math.PI * 2,
      font: `500 ${size}px Geist, system-ui, sans-serif`,
      opacity: snow ? .25 + depth * .45 : .16 + depth * .2,
      lifetime,
      age: initialProgress * lifetime,
    };
  }

  function draw(elapsed) {
    context.clearRect(0, 0, width, height);
    px += (tx - px) * .06;
    py += (ty - py) * .06;
    for (let index = 0; index < particles.length; index++) {
      let p = particles[index];
      p.age += elapsed;
      if (p.age >= p.lifetime) {
        p = createParticle();
        particles[index] = p;
      }
      const progress = p.age / p.lifetime;
      const alpha = p.opacity * Math.sin(Math.PI * progress);
      const x = p.x * width + p.velocityX * p.age + (p.snow ? Math.sin(p.age * .9 + p.sway) * 10 * p.depth : 0) - px * 30 * p.depth;
      const y = p.y * height + p.velocityY * p.age - py * 20 * p.depth;
      context.globalAlpha = alpha;
      if (p.snow) {
        context.beginPath();
        context.arc(x, y, p.size, 0, Math.PI * 2);
        context.fill();
      } else {
        context.font = p.font;
        context.fillText("svp", x, y);
      }
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#e4e9f4";
    const count = Math.min(170, Math.max(24, Math.round(width * height / 8200)));
    particles.length = Math.min(particles.length, count);
    while (particles.length < count) particles.push(createParticle(Math.random()));
    draw(0);
  }

  function animate(now) {
    const elapsed = now - lastFrame;
    if (elapsed >= 30) {
      draw(Math.min(elapsed / 1000, .08));
      lastFrame = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function syncAnimation() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches || document.hidden) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(animate);
  }

  window.addEventListener("pointermove", (event) => {
    tx = event.clientX / width - .5;
    ty = event.clientY / height - .5;
  }, { passive: true });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", syncAnimation);
  reducedMotion.addEventListener("change", syncAnimation);
  resize();
  syncAnimation();
})();
