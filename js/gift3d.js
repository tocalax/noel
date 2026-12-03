// Cadeau 3D de l'intro : un paquet bleu nuit au ruban argenté qui s'ouvre
// pour révéler la suite de la page. Three.js, aucune ressource externe.
import * as THREE from "three";
import { RoundedBoxGeometry } from "../vendor/RoundedBoxGeometry.js";
import { RoomEnvironment } from "../vendor/RoomEnvironment.js";

const canvas = document.querySelector(".gift-canvas");
const intro = document.querySelector(".intro");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function webglAvailable() {
  try {
    const test = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (test.getContext("webgl2") || test.getContext("webgl")));
  } catch {
    return false;
  }
}

if (canvas && intro && webglAvailable()) {
  try {
    init();
  } catch (error) {
    console.warn("Cadeau 3D indisponible :", error);
    document.documentElement.classList.add("no-webgl");
  }
} else {
  document.documentElement.classList.add("no-webgl");
}

function init() {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
  const cameraHome = new THREE.Vector3(0, 3.9, 10.2);
  const lookHome = new THREE.Vector3(0, 0.95, 0);
  camera.position.copy(cameraHome);

  // ---------- Lumières ----------
  scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x0b1220, 0.35));
  const key = new THREE.SpotLight(0xf4f1ff, 140, 30, Math.PI / 6, 0.6, 1.6);
  key.position.set(-4.5, 8.5, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.radius = 10;
  key.shadow.blurSamples = 16;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x5f86ff, 2.4);
  rim.position.set(5, 3, -5);
  scene.add(rim);
  const warm = new THREE.PointLight(0xffc9a8, 6, 12, 2);
  warm.position.set(3.5, 1.2, 3.5);
  scene.add(warm);

  // ---------- Matières ----------
  const paperTexture = makePaperTexture();
  const paper = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: paperTexture,
    roughness: 0.62,
    metalness: 0.0,
    sheen: 0.45,
    sheenColor: new THREE.Color(0x4a66b0),
    sheenRoughness: 0.5,
    clearcoat: 0.15,
    clearcoatRoughness: 0.6,
  });
  const satin = new THREE.MeshPhysicalMaterial({
    color: 0xe2e6ee,
    roughness: 0.3,
    metalness: 0.42,
    sheen: 1,
    sheenColor: new THREE.Color(0xffffff),
    sheenRoughness: 0.35,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
    side: THREE.DoubleSide,
  });
  const inside = new THREE.MeshStandardMaterial({
    color: 0x2a3d6e,
    roughness: 0.9,
    emissive: new THREE.Color(0xbcd4ff),
    emissiveIntensity: 0,
  });

  // ---------- Le paquet ----------
  const gift = new THREE.Group();
  scene.add(gift);
  const body = new THREE.Group();
  gift.add(body);

  const W = 2, H = 1.55, D = 2, T = 0.045;
  const wall = (w, h, d, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paper);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    body.add(mesh);
    return mesh;
  };
  wall(W, H, T, 0, H / 2, D / 2 - T / 2);
  wall(W, H, T, 0, H / 2, -D / 2 + T / 2);
  wall(T, H, D - 2 * T, W / 2 - T / 2, H / 2, 0);
  wall(T, H, D - 2 * T, -W / 2 + T / 2, H / 2, 0);
  wall(W, T, D, 0, T / 2, 0);

  // Intérieur clair, qui s'illumine à l'ouverture
  const innerBox = new THREE.Mesh(removeTopFace(new THREE.BoxGeometry(W - 2 * T - 0.004, H - T, D - 2 * T - 0.004)), inside);
  inside.side = THREE.BackSide;
  innerBox.position.y = (H + T) / 2;
  body.add(innerBox);

  const band = 0.3;
  const strip = (w, h, d, x, y, z, parent = body) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), satin);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const e = 0.009;
  strip(band, H, 0.012, 0, H / 2, D / 2 + e);
  strip(band, H, 0.012, 0, H / 2, -D / 2 - e);
  strip(0.012, H, band, W / 2 + e, H / 2, 0);
  strip(0.012, H, band, -W / 2 - e, H / 2, 0);

  // Couvercle
  const lid = new THREE.Group();
  const LW = W + 0.13, LH = 0.42;
  const lidHomeY = H - 0.2 + LH / 2;
  lid.position.y = lidHomeY;
  gift.add(lid);
  const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(LW, LH, LW, 5, 0.035), paper);
  lidMesh.castShadow = lidMesh.receiveShadow = true;
  lid.add(lidMesh);
  const le = LW / 2 + 0.007;
  strip(band, 0.014, LW + 0.012, 0, LH / 2 + 0.006, 0, lid);
  strip(LW + 0.012, 0.014, band, 0, LH / 2 + 0.006, 0, lid);
  strip(band, LH, 0.012, 0, 0, le, lid);
  strip(band, LH, 0.012, 0, 0, -le, lid);
  strip(0.012, LH, band, le, 0, 0, lid);
  strip(0.012, LH, band, -le, 0, 0, lid);

  // Nœud
  const bow = new THREE.Group();
  bow.position.y = LH / 2 + 0.012;
  lid.add(bow);
  const loopPoints = [
    [0.02, 0.06], [0.28, 0.3], [0.62, 0.5], [0.92, 0.45], [0.98, 0.22], [0.72, 0.08], [0.32, 0.04],
  ];
  for (const side of [1, -1]) {
    const pts = loopPoints.map(([x, y]) => new THREE.Vector3(x * side, y, 0));
    const loop = new THREE.Mesh(makeRibbon(pts, { closed: true, width: 0.4, widthDir: new THREE.Vector3(0, 0, 1) }), satin);
    loop.rotation.order = "YXZ";
    loop.rotation.y = side * 0.32;
    loop.rotation.x = -0.72;
    loop.rotation.z = side * 0.1;
    loop.scale.setScalar(1.12);
    loop.castShadow = true;
    bow.add(loop);

    // Pans du ruban qui retombent sur le couvercle
    const tail = [
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(0.18 * side, 0.02, 0.22),
      new THREE.Vector3(0.36 * side, 0.008, 0.5),
      new THREE.Vector3(0.48 * side, 0.006, 0.82),
    ];
    const tailMesh = new THREE.Mesh(makeRibbon(tail, { width: 0.25, widthUp: true, vCut: true }), satin);
    tailMesh.castShadow = true;
    bow.add(tailMesh);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 24), satin);
  knot.scale.set(1, 0.72, 1.15);
  knot.position.y = 0.09;
  knot.castShadow = true;
  bow.add(knot);

  // Sol : ombre douce
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.38 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({ map: makeRadialTexture("rgba(0,0,0,.75)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.002;
  scene.add(blob);

  // Lumière intérieure + faisceau
  const innerLight = new THREE.PointLight(0xcfe0ff, 0, 14, 1.6);
  innerLight.position.y = 0.9;
  gift.add(innerLight);

  const beamMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform float uOpacity;
      void main(){
        float rays = 0.55 + 0.45 * sin(vUv.x * 62.83 + uTime * 1.7) * sin(vUv.x * 25.13 - uTime * 1.1);
        float fade = pow(1.0 - vUv.y, 1.6) * smoothstep(0.0, 0.08, vUv.y + 0.02);
        vec3 col = mix(vec3(0.55,0.7,1.0), vec3(1.0), 1.0 - vUv.y);
        gl_FragColor = vec4(col, fade * rays * uOpacity * 0.55);
      }`,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.85, 7, 64, 1, true), beamMaterial);
  beam.position.y = H + 3.5 - 0.15;
  beam.visible = false;
  gift.add(beam);

  // ---------- Particules ----------
  const sprite = makeRadialTexture("rgba(255,255,255,1)", "rgba(255,255,255,0)");
  const bokeh = makePoints({
    count: small ? 40 : 70,
    spread: [22, 12, 8],
    center: [0, 4, -9],
    size: [60, 200],
    colors: [0x6f8fe0, 0x9fb7f0, 0xdce6ff, 0x4a63b8],
    opacity: 0.32,
    mode: 0,
  });
  scene.add(bokeh.points);
  const snow = makePoints({
    count: small ? 260 : 520,
    spread: [16, 10, 10],
    center: [0, 4.5, 0],
    size: [6, 22],
    colors: [0xffffff, 0xe6eeff],
    opacity: 0.85,
    mode: 1,
  });
  scene.add(snow.points);

  const SPARKS = small ? 260 : 480;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(SPARKS * 3);
  const sparkVel = new Float32Array(SPARKS * 3);
  const sparkSize = new Float32Array(SPARKS);
  for (let i = 0; i < SPARKS; i++) sparkSize[i] = 6 + Math.random() * 22;
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute("size", new THREE.BufferAttribute(sparkSize, 1));
  const sparkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uMap: { value: sprite }, uOpacity: { value: 0 }, uScale: { value: 1 } },
    vertexShader: `attribute float size; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * uScale / -mv.z * 0.01; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uOpacity; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(mix(vec3(0.7,0.82,1.0), vec3(1.0), t.a), t.a * uOpacity); }`,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.visible = false;
  sparks.frustumCulled = false;
  gift.add(sparks);

  function burst() {
    for (let i = 0; i < SPARKS; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.8;
      sparkPos[i * 3] = Math.cos(a) * r;
      sparkPos[i * 3 + 1] = H * 0.7;
      sparkPos[i * 3 + 2] = Math.sin(a) * r;
      const s = 1.5 + Math.random() * 5.5;
      sparkVel[i * 3] = Math.cos(a) * s * 0.42;
      sparkVel[i * 3 + 1] = 3 + Math.random() * 7;
      sparkVel[i * 3 + 2] = Math.sin(a) * s * 0.42;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparks.visible = true;
  }

  // ---------- Mise en page ----------
  let width = 1, height = 1, viewShift = { x: 0, y: 0 }, shiftTarget = { x: 0, y: 0 };
  function layout() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const wide = width / height > 1.05;
    // Décale le cadeau à droite (desktop) ou en bas (mobile) sans le voir de biais.
    shiftTarget = wide ? { x: -0.2, y: 0.02 } : { x: 0, y: -0.13 };
    if (!opening) viewShift = { ...shiftTarget };
    camera.fov = wide ? 30 : 38;
    applyView();
    const scale = wide ? 1 : Math.min(1, (width / height) * 1.38);
    gift.scale.setScalar(scale);
    sparkMat.uniforms.uScale.value = height * 0.55;
    bokeh.material.uniforms.uScale.value = height * 0.55;
    snow.material.uniforms.uScale.value = height * 0.55;
  }
  function applyView() {
    camera.setViewOffset(width, height, viewShift.x * width, viewShift.y * height, width, height);
    camera.updateProjectionMatrix();
  }

  // ---------- Interaction ----------
  const pointer = new THREE.Vector2(0, 0);
  const pointerSmooth = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hover = 0, hovering = false;

  intro.addEventListener("pointermove", (event) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - r.left) / r.width) * 2 - 1, -(((event.clientY - r.top) / r.height) * 2 - 1));
    ndc.copy(pointer);
  });
  intro.addEventListener("pointerleave", () => {
    pointer.set(0, 0);
    ndc.set(9, 9);
  });
  // Clic ou toucher : on vérifie directement si le paquet est sous le doigt
  // (sur téléphone il n'y a pas de survol avant le toucher).
  canvas.addEventListener("click", (event) => {
    if (opening) return;
    const r = canvas.getBoundingClientRect();
    const tap = new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, -(((event.clientY - r.top) / r.height) * 2 - 1));
    raycaster.setFromCamera(tap, camera);
    if (raycaster.intersectObject(gift, true).length > 0) document.querySelector(".intro-cta")?.click();
  });

  // ---------- Ouverture ----------
  let opening = false, openStart = 0, resolveOpen = null, opened = false;
  const camPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(),
    new THREE.Vector3(0, 4.6, 5.6),
    new THREE.Vector3(0, 5.2, 1.6),
    new THREE.Vector3(0, 2.1, 0.12),
    new THREE.Vector3(0, 0.6, 0.02),
  ]);
  const lookFrom = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const OPEN_DURATION = 2.55;

  function open() {
    if (opening) return Promise.resolve();
    if (reducedMotion.matches) return Promise.resolve();
    opening = true;
    openStart = clock.elapsedTime;
    camPath.points[0].copy(camera.position);
    lookFrom.copy(currentLook);
    intro.classList.add("is-opening");
    start();
    return new Promise((resolve) => (resolveOpen = resolve));
  }

  function reset() {
    opening = false;
    opened = false;
    lid.position.set(0, lidHomeY, 0);
    lid.rotation.set(0, 0, 0);
    innerLight.intensity = 0;
    inside.emissiveIntensity = 0;
    beam.visible = false;
    sparks.visible = false;
    camera.position.copy(cameraHome);
    camera.fov = width / height > 1.05 ? 30 : 38;
    viewShift = { ...shiftTarget };
    applyView();
    gift.position.set(0, 0, 0);
    body.scale.set(1, 1, 1);
    intro.classList.remove("is-opening");
    renderOnce();
  }

  // ---------- Boucle ----------
  const clock = new THREE.Clock();
  const currentLook = lookHome.clone();
  let running = false, visible = true, frame = 0;

  function update(dt, t) {
    pointerSmooth.lerp(pointer, 1 - Math.pow(0.001, dt));
    const still = reducedMotion.matches;

    // Survol du paquet
    raycaster.setFromCamera(ndc, camera);
    hovering = !opening && raycaster.intersectObject(gift, true).length > 0;
    canvas.style.cursor = hovering ? "pointer" : "";
    hover += ((hovering ? 1 : 0) - hover) * (1 - Math.pow(0.002, dt));

    if (!opening) {
      // Flottement, petite rotation, et un « saut » de temps en temps comme s'il voulait être ouvert
      const cycle = t % 5.2;
      const hop = cycle > 4.3 ? Math.sin(((cycle - 4.3) / 0.9) * Math.PI * 2) * Math.exp(-(cycle - 4.3) * 2.2) : 0;
      gift.position.y = still ? 0 : 0.12 + Math.sin(t * 1.1) * 0.08 + Math.max(0, hop) * 0.22;
      gift.rotation.y = (still ? -0.5 : -0.5 + Math.sin(t * 0.35) * 0.22) + pointerSmooth.x * 0.35;
      gift.rotation.x = -pointerSmooth.y * 0.08;
      gift.rotation.z = still ? 0 : hop * 0.04;
      lid.position.y = lidHomeY + hover * 0.09 + Math.abs(hop) * 0.06;
      lid.rotation.z = still ? 0 : hop * 0.05;
      innerLight.intensity = hover * 4;
      camera.position.x = cameraHome.x + pointerSmooth.x * 0.6;
      camera.position.y = cameraHome.y + pointerSmooth.y * 0.35;
      camera.position.z = cameraHome.z;
      currentLook.copy(lookHome);
      camera.lookAt(currentLook);
      const blobScale = 1 - (gift.position.y - 0.12) * 0.6;
      blob.scale.setScalar(blobScale * gift.scale.x);
    } else {
      const p = Math.min(1, (t - openStart) / OPEN_DURATION);
      const s = t - openStart;

      // 1. Anticipation
      const squash = s < 0.32 ? Math.sin((s / 0.32) * Math.PI) : 0;
      body.scale.set(1 + squash * 0.04, 1 - squash * 0.07, 1 + squash * 0.04);
      gift.rotation.z = s < 0.32 ? Math.sin(s * 60) * 0.015 : gift.rotation.z * 0.9;

      // 2. Le couvercle s'envole
      const lp = clamp01((s - 0.28) / 0.85);
      const le = easeOutCubic(lp);
      lid.position.set(le * 2.6, lidHomeY + le * 6.2, -le * 1.8);
      lid.rotation.set(-le * 0.9, le * 0.8, -le * 1.4);

      // 3. Lumière
      const glow = clamp01((s - 0.3) / 0.5);
      innerLight.intensity = 4 + glow * 70;
      inside.emissiveIntensity = glow * 2.4;
      beam.visible = s > 0.3;
      beamMaterial.uniforms.uOpacity.value = glow * (1 - clamp01((s - 2.1) / 0.4));
      if (s > 0.34 && !sparks.visible && !opened) {
        burst();
        opened = true;
      }

      // 4. La caméra plonge dans le paquet
      const cp = easeInOutCubic(clamp01((s - 0.55) / 1.95));
      if (s > 0.55) {
        camera.position.copy(camPath.getPoint(cp));
        lookTarget.set(0, THREE.MathUtils.lerp(1.05, 0.0, cp), 0);
        currentLook.lerpVectors(lookFrom, lookTarget, Math.min(1, cp * 1.4));
        camera.lookAt(currentLook);
        viewShift.x = THREE.MathUtils.lerp(shiftTarget.x, 0, Math.min(1, cp * 1.6));
        viewShift.y = THREE.MathUtils.lerp(shiftTarget.y, 0, Math.min(1, cp * 1.6));
        camera.fov = THREE.MathUtils.lerp(width / height > 1.05 ? 30 : 38, 62, cp);
        applyView();
      }

      if (p >= 1 && resolveOpen) {
        const done = resolveOpen;
        resolveOpen = null;
        done();
      }
    }

    // Étincelles
    if (sparks.visible) {
      for (let i = 0; i < SPARKS; i++) {
        sparkVel[i * 3 + 1] -= 4.2 * dt;
        sparkPos[i * 3] += sparkVel[i * 3] * dt;
        sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
        sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      const s = t - openStart;
      sparkMat.uniforms.uOpacity.value = clamp01(1 - (s - 1.4) / 1.2);
    }

    beamMaterial.uniforms.uTime.value = t;
    bokeh.material.uniforms.uTime.value = still ? 0 : t;
    snow.material.uniforms.uTime.value = still ? 0 : t;
  }

  function tick() {
    frame = 0;
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    update(dt, clock.elapsedTime);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    frame = requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(frame);
  }
  function renderOnce() {
    update(0, clock.elapsedTime);
    renderer.render(scene, camera);
  }
  function sync() {
    if (opening) return start();
    if (visible && !document.hidden && !reducedMotion.matches) start();
    else {
      stop();
      renderOnce();
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    // Quand on remonte vers l'intro après l'ouverture, le cadeau se referme.
    if (visible && opened && !resolveOpen) reset();
    sync();
  }, { threshold: 0.02 }).observe(intro);

  document.addEventListener("visibilitychange", sync);
  reducedMotion.addEventListener("change", sync);
  window.addEventListener("resize", () => {
    layout();
    if (!running) renderOnce();
  });

  layout();
  renderOnce();
  sync();
  document.documentElement.classList.add("has-gift3d");

  window.gift3d = {
    open,
    reset,
    get ready() {
      return true;
    },
  };
  window.dispatchEvent(new Event("gift3d:ready"));
}

// ---------- Outils ----------
function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}
function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}
function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function removeTopFace(geo) {
  // BoxGeometry range ses faces par groupes : +x, -x, +y, -y, +z, -z. On retire +y.
  const index = geo.index.array;
  const keep = [];
  for (const g of geo.groups) {
    if (g.materialIndex === 2) continue;
    for (let i = g.start; i < g.start + g.count; i++) keep.push(index[i]);
  }
  const out = geo.clone();
  out.setIndex(keep);
  out.clearGroups();
  return out;
}

function makeRibbon(points, { closed = false, width = 0.25, widthDir = null, widthUp = false, vCut = false }) {
  const curve = new THREE.CatmullRomCurve3(points, closed, "centripetal");
  const steps = closed ? 120 : 60;
  const positions = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const p = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    let dir;
    if (widthDir) dir = widthDir.clone();
    else if (widthUp) dir = new THREE.Vector3().crossVectors(tangent, up).normalize();
    else dir = new THREE.Vector3(0, 0, 1);
    // Le ruban se resserre au niveau du nœud
    let w = width * (closed ? 0.55 + 0.45 * Math.sin(u * Math.PI) : 0.75 + 0.25 * Math.min(1, u * 3));
    let cut = 0;
    if (vCut && i === steps) cut = width * 0.35;
    const a = p.clone().addScaledVector(dir, w / 2);
    const b = p.clone().addScaledVector(dir, -w / 2);
    if (cut) {
      a.addScaledVector(tangent, -cut);
      b.addScaledVector(tangent, -cut);
      // pointe en V : le centre dépasse
    }
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    uvs.push(u, 0, u, 1);
    if (i < steps) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makePaperTexture() {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "#10204f");
  grad.addColorStop(1, "#0b1840");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  // grain du papier
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 10;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  // petites étoiles argentées
  g.fillStyle = "rgba(205,218,245,.5)";
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const x = rand() * size, y = rand() * size, r = 7 + rand() * 9;
    star(g, x, y, r);
  }
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.25 + rand() * 0.35;
    g.beginPath();
    g.arc(rand() * size, rand() * size, 1 + rand() * 1.6, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.28 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

function makeRadialTexture(inner, outer) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function makePoints({ count, spread, center, size, colors, opacity, mode }) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phase = new Float32Array(count);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    pos[i * 3] = center[0] + (Math.random() - 0.5) * spread[0];
    pos[i * 3 + 1] = center[1] + (Math.random() - 0.5) * spread[1];
    pos[i * 3 + 2] = center[2] + (Math.random() - 0.5) * spread[2];
    color.set(colors[(Math.random() * colors.length) | 0]);
    col.set([color.r, color.g, color.b], i * 3);
    sizes[i] = size[0] + Math.random() * (size[1] - size[0]);
    phase[i] = Math.random() * 100;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 500 },
      uOpacity: { value: opacity },
      uMode: { value: mode },
      uHeight: { value: spread[1] },
      uBase: { value: center[1] - spread[1] / 2 },
    },
    vertexShader: `
      attribute float size; attribute float phase; attribute vec3 color;
      uniform float uTime, uScale, uMode, uHeight, uBase;
      varying vec3 vColor; varying float vTw;
      void main(){
        vec3 p = position;
        if (uMode > 0.5) {
          // neige : chute continue avec léger balancement
          p.y = uBase + mod(p.y - uBase - uTime * (0.35 + fract(phase) * 0.5), uHeight);
          p.x += sin(uTime * 0.6 + phase) * 0.35;
          p.z += cos(uTime * 0.5 + phase * 1.3) * 0.25;
        } else {
          p.x += sin(uTime * 0.08 + phase) * 0.6;
          p.y += cos(uTime * 0.1 + phase) * 0.4;
        }
        vTw = 0.55 + 0.45 * sin(uTime * (0.6 + fract(phase * 3.1)) + phase);
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = size * uScale / -mv.z * 0.01;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uOpacity, uMode; varying vec3 vColor; varying float vTw;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = uMode > 0.5 ? smoothstep(1.0, 0.0, d) : smoothstep(1.0, 0.55, d) * 0.6 + smoothstep(1.0, 0.0, d) * 0.4;
        gl_FragColor = vec4(vColor, a * uOpacity * vTw);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return { points, material };
}
