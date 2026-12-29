import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildWorld } from './world.js';

const loaderBar = document.getElementById('loaderBar');
const loaderSub = document.getElementById('loaderSub');
const setProgress = (p, label) => {
  if (loaderBar) loaderBar.style.width = `${p}%`;
  if (label && loaderSub) loaderSub.textContent = label;
};

async function init() {
  const canvas = document.getElementById('scene');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  } catch (err) {
    document.getElementById('fallback').hidden = false;
    document.getElementById('loader').style.display = 'none';
    return;
  }
  setProgress(24, 'Blowing the glass…');

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x061127, 16, 52);

  const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 160);

  /* ── Image-based lighting: hand-built night studio HDRI ────────────────── */
  const env = buildStudioEnvironment(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.3;

  const world = buildWorld(scene, renderer);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.72;
  controls.minPolarAngle = 0.58;
  controls.maxPolarAngle = 1.71;
  controls.target.set(0, 3.82, 0);

  const home = { distance: 16, polar: 1.455, azimuth: 0.16, intro: 1, userTouched: false };
  fitCamera();

  /* ── Post-processing: ACES output, bloom and fine film grade ───────────── */
  const renderTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, samples: 4, depthBuffer: true, colorSpace: THREE.LinearSRGBColorSpace,
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(window.innerWidth, window.innerHeight);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.48, 0.58, 0.82);
  composer.addPass(bloom);

  composer.addPass(new OutputPass());

  const gradePass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uResolution; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        vec2 q = vUv - 0.5;
        float vig = smoothstep(0.94, 0.3, length(q * vec2(1.05, 1.0)));
        c *= mix(0.76, 1.0, vig);
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(c, c * vec3(1.035, 0.995, 0.94), smoothstep(0.22, 0.9, l) * 0.55);
        c = mix(c, c * vec3(0.93, 0.99, 1.07), (1.0 - smoothstep(0.0, 0.38, l)) * 0.4);
        float n = hash(vUv * uResolution * 0.5 + fract(uTime) * 17.3) - 0.5;
        c += n * 0.022;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(gradePass);

  setProgress(66, 'Lighting the little windows…');
  await document.fonts.ready.catch(() => {});
  setProgress(86, 'Waking Santa…');

  /* ── Interaction: orbit, zoom, tap-the-globe storm ─────────────────────── */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointerState = { downX: 0, downY: 0, downTime: 0, moved: false, dragging: false };
  let lastInteraction = performance.now();
  let hasShaken = false;
  const hintText = document.querySelector('.hint span');

  const endDrag = () => {
    pointerState.dragging = false;
    canvas.classList.remove('is-dragging');
    lastInteraction = performance.now();
  };

  canvas.addEventListener('pointerdown', (e) => {
    pointerState.downX = e.clientX; pointerState.downY = e.clientY; pointerState.downTime = performance.now();
    pointerState.moved = false; pointerState.dragging = true;
    home.intro = 0; home.userTouched = true;
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    if (pointerState.dragging) {
      if (Math.hypot(e.clientX - pointerState.downX, e.clientY - pointerState.downY) > 6) pointerState.moved = true;
      return;
    }
    if (e.pointerType === 'mouse') {
      raycaster.setFromCamera(ndc, camera);
      canvas.classList.toggle('is-hovering', raycaster.intersectObject(world.glass, false).length > 0);
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    const wasTap = !pointerState.moved && performance.now() - pointerState.downTime < 500;
    endDrag();
    if (wasTap) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.intersectObject(world.glass, false).length > 0) shake();
    }
  });
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => { if (!pointerState.dragging) canvas.classList.remove('is-hovering'); });
  canvas.addEventListener('wheel', () => { home.intro = 0; home.userTouched = true; lastInteraction = performance.now(); }, { passive: true });

  const shakeBtn = document.getElementById('shakeBtn');
  shakeBtn?.addEventListener('click', () => { home.intro = 0; home.userTouched = true; shake(); });

  function shake() {
    world.triggerStorm();
    hasShaken = true;
    if (hintText) hintText.innerHTML = 'Lovely. Tap the globe again to stir another flurry';
    lastInteraction = performance.now();
  }

  /* ── Layout / responsive framing ────────────────────────────────────────── */
  function fitCamera() {
    const w = window.innerWidth, h = window.innerHeight, aspect = w / h;
    camera.aspect = aspect;
    // nudge the globe slightly to the right on wide screens so the headline has clean air
    const shift = aspect > 1.15 ? Math.min(96, w * 0.065) : 0;
    camera.setViewOffset(w, h, -shift, 0, w, h);
    const halfTanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const halfTanH = halfTanV * aspect;
    const dH = 3.25 / halfTanH;
    const dV = 4.75 / halfTanV;
    home.distance = Math.max(dV, dH) * (aspect < 0.8 ? 1.0 : 1.0);
    home.polar = aspect < 0.8 ? 1.42 : 1.455;
    home.azimuth = aspect < 0.8 ? 0.08 : 0.16;
    controls.minDistance = aspect < 0.8 ? 13 : 8.5;
    controls.maxDistance = Math.max(34, home.distance * 1.55);
    controls.update();
  }
  function placeCamera(dist, polar, azimuth) {
    const sp = Math.sin(polar);
    camera.position.set(
      controls.target.x + dist * sp * Math.sin(azimuth),
      controls.target.y + dist * Math.cos(polar),
      controls.target.z + dist * sp * Math.cos(azimuth)
    );
    camera.lookAt(controls.target);
  }
  placeCamera(home.distance, home.polar, home.azimuth);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    gradePass.uniforms.uResolution.value.set(w, h);
    fitCamera();
  }
  window.addEventListener('resize', resize);

  // start a little closer for the opening reveal
  placeCamera(home.distance * 1.16, home.polar - 0.045, home.azimuth - 0.25);

  /* ── Loader finish / reveal ─────────────────────────────────────────────── */
  setProgress(100, 'Your wonderland is ready');
  let elapsed = 0, last = performance.now(), fpsSmoothed = 60, dpr = renderer.getPixelRatio(), adaptTimer = 0, frames = 0;
  let started = false;

  function frame(now) {
    const rawDt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
    last = now;
    elapsed += rawDt;
    fpsSmoothed += (1 / rawDt - fpsSmoothed) * 0.05;
    frames++;
    adaptTimer += rawDt;

    // cinematic opening dolly
    if (home.intro > 0.0005) {
      home.intro *= Math.exp(-rawDt * 1.35);
      const k = home.intro;
      placeCamera(home.distance * (1 + 0.16 * k), home.polar - 0.045 * k, home.azimuth - 0.25 * k);
    }
    const idleFor = performance.now() - lastInteraction;
    controls.autoRotate = started && !pointerState.dragging && idleFor > 3200 && home.intro < 0.05;
    controls.autoRotateSpeed = 0.34;
    controls.update(rawDt);

    world.update(elapsed, rawDt);
    gradePass.uniforms.uTime.value = elapsed;
    composer.render(rawDt);

    // adaptive resolution: protect frame rate on modest GPUs
    if (adaptTimer > 3.2 && fpsSmoothed < 36 && dpr > 0.8) {
      dpr = Math.max(0.8, dpr - 0.2);
      renderer.setPixelRatio(dpr);
      composer.setPixelRatio(dpr);
      composer.setSize(window.innerWidth, window.innerHeight);
      adaptTimer = 0;
    } else if (adaptTimer > 3.2) adaptTimer = 0;
  }

  // first render, then reveal
  world.update(0, 0.016);
  composer.render(0.016);
  renderer.compile(scene, camera);
  started = true;
  last = performance.now();
  renderer.setAnimationLoop(frame);

  window.__WONDERLAND__ = {
    renderer, scene, camera, controls, world, composer, bloom,
    triggerStorm: shake,
    debug: () => ({
      ready: document.body.classList.contains('is-ready'),
      storm: world.snow.storm, wobble: world.state.wobble,
      fps: Number(fpsSmoothed.toFixed(1)), dpr: renderer.getPixelRatio(),
      camera: camera.position.toArray().map((v) => Number(v.toFixed(2))),
      target: controls.target.toArray(),
      snowParticles: world.snow.count,
      hint: hintText?.textContent,
    }),
  };

  await new Promise((r) => setTimeout(r, 650));
  document.body.classList.add('is-ready');
  window.__READY__ = true;
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Procedural HDR studio environment (PMREM source)                          */
/* ────────────────────────────────────────────────────────────────────────── */
function buildStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(24, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; void main(){ float h = vP.y * .5 + .5; vec3 c = mix(vec3(0.012,0.025,0.06), vec3(0.05,0.11,0.24), smoothstep(0.2, 0.9, h)); gl_FragColor = vec4(c, 1.0); }`,
    })
  );
  envScene.add(dome);
  const panel = (w, h, color, x, y, z, lookAt = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(...lookAt); envScene.add(m); return m;
  };
  // big softboxes, intentionally bright (HDR) so the glass picks up long highlights
  // tall, slender softboxes read as elegant streaks on the glass rather than flat white cards
  panel(1.5, 13.0, new THREE.Color().setRGB(4.2, 5.2, 6.8), -9.0, 4.0, 6.5, [0, 1, 0]);
  panel(1.0, 12.0, new THREE.Color().setRGB(1.2, 2.7, 6.2), 10.0, 2.5, 3.5, [0, 1, 0]);
  panel(8.5, 1.0, new THREE.Color().setRGB(2.8, 3.4, 4.5), 0, 13.0, 2.0, [0, 0, 0]);
  panel(1.4, 9.0, new THREE.Color().setRGB(6.8, 4.4, 2.0), 7.0, 2.0, -8.0, [0, 1, 0]);
  panel(1.1, 5.0, new THREE.Color().setRGB(4.8, 2.0, 1.0), -8.0, 0.0, -7.0, [0, 1, 0]);
  panel(16, 10, new THREE.Color().setRGB(0.18, 0.27, 0.42), 0, 3, -15, [0, 1, 0]);
  // little sparkle lights around the horizon
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(4.6, 3.7, 2.1) }));
    m.position.set(Math.cos(a) * 13, 1.2 + Math.sin(a * 3.0) * 2.2, Math.sin(a) * 13); envScene.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  envScene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return target.texture;
}

init().catch((err) => {
  console.error('[Wonderland] Failed to initialise', err);
  const fb = document.getElementById('fallback'); if (fb) fb.hidden = false;
  const ld = document.getElementById('loader'); if (ld) ld.style.display = 'none';
});
