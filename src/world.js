import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  mulberry32, makeSnowBumpTexture, makeWoodTexture, makeGlowTexture,
  makeSmokeTexture, makeWindowTexture, makePlaqueTexture,
} from './textures.js';

export const CFG = {
  globeY: 4.35,
  radius: 3.1,
  groundOffset: -1.45,       // interior group offset inside globeGroup
  groundY: 2.9,
  innerBound: 2.87,
  snowCenterLocalY: 1.45,    // globe centre in interior/ground coordinates
};

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  parent.add(m);
  return m;
}
const rbox = (w, h, d, r = 0.02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, Math.min(w, h, d) * 0.48));

/* ────────────────────────────────────────────────────────────────────────── */
/*  MAIN WORLD                                                                */
/* ────────────────────────────────────────────────────────────────────────── */
export function buildWorld(scene, renderer) {
  const rng = mulberry32(20261225);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = {
    snowBump: makeSnowBumpTexture(renderer),
    wood: makeWoodTexture(renderer),
    glow: makeGlowTexture(renderer, false),
    glowIcy: makeGlowTexture(renderer, true),
    smoke: makeSmokeTexture(renderer),
    window: makeWindowTexture(renderer),
    plaque: makePlaqueTexture(renderer),
  };
  tex.wood.repeat.set(3, 1.15);
  tex.wood.anisotropy = maxAniso;

  /* ── Materials ─────────────────────────────────────────────────────────── */
  const M = {
    snow: new THREE.MeshStandardMaterial({ color: 0xb9c9e0, roughness: 0.84, metalness: 0.0, bumpMap: tex.snowBump, bumpScale: 0.085 }),
    snowPure: new THREE.MeshStandardMaterial({ color: 0xd3deef, roughness: 0.86, bumpMap: tex.snowBump, bumpScale: 0.05 }),
    snowVC: new THREE.MeshStandardMaterial({ color: 0xcdd9ea, vertexColors: true, roughness: 0.84, bumpMap: tex.snowBump, bumpScale: 0.035 }),
    firVC: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
    wood: new THREE.MeshPhysicalMaterial({ map: tex.wood, color: 0xe2be9a, roughness: 0.32, metalness: 0.0, clearcoat: 0.88, clearcoatRoughness: 0.24, envMapIntensity: 0.95 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc49243, metalness: 1.0, roughness: 0.25, envMapIntensity: 1.35 }),
    goldWarm: new THREE.MeshStandardMaterial({ color: 0xd9b26b, metalness: 0.9, roughness: 0.28, emissive: 0x5c370c, emissiveIntensity: 0.3, envMapIntensity: 1.2 }),
    red: new THREE.MeshStandardMaterial({ color: 0x9f1421, roughness: 0.78 }),
    redDeep: new THREE.MeshStandardMaterial({ color: 0x64181a, roughness: 0.58 }),
    whiteFur: new THREE.MeshStandardMaterial({ color: 0xf0ebe1, roughness: 0.95 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xe7ae8e, roughness: 0.62 }),
    rosy: new THREE.MeshStandardMaterial({ color: 0xd87a6b, roughness: 0.58 }),
    nose: new THREE.MeshStandardMaterial({ color: 0xd76d5d, roughness: 0.48 }),
    brows: new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.92 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0d0b0b, roughness: 0.32 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.4 }),
    sheath: new THREE.MeshStandardMaterial({ color: 0x21140f, roughness: 0.46 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xe6d6bd, roughness: 0.92 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x4b2c1b, roughness: 0.74 }),
    timberLight: new THREE.MeshStandardMaterial({ color: 0x6d452a, roughness: 0.76 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x19283f, roughness: 0.82 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x566173, roughness: 0.94, bumpMap: tex.snowBump, bumpScale: 0.05 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x343d4d, roughness: 0.95, bumpMap: tex.snowBump, bumpScale: 0.05 }),
    shutter: new THREE.MeshStandardMaterial({ color: 0x163a2c, roughness: 0.8 }),
    pine: new THREE.MeshStandardMaterial({ color: 0x143f2f, roughness: 0.86 }),
    pineSnow: new THREE.MeshStandardMaterial({ color: 0xedf4ff, roughness: 0.86 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x4a2f20, roughness: 0.95 }),
    wreath: new THREE.MeshStandardMaterial({ color: 0x153d2a, roughness: 0.86 }),
    berry: new THREE.MeshStandardMaterial({ color: 0xb31824, roughness: 0.35 }),
    carrot: new THREE.MeshStandardMaterial({ color: 0xe07a26, roughness: 0.6, emissive: 0x5a2405, emissiveIntensity: 0.25 }),
    twig: new THREE.MeshStandardMaterial({ color: 0x4b2e1d, roughness: 0.95 }),
    scarf: new THREE.MeshStandardMaterial({ color: 0xb01b27, roughness: 0.95 }),
    ice: new THREE.MeshPhysicalMaterial({ color: 0xb9d9f2, roughness: 0.08, metalness: 0.0, transmission: 0.7, thickness: 0.2, ior: 1.32, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.25 }),
    ornament: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.6, clearcoat: 1.0, clearcoatRoughness: 0.07, envMapIntensity: 1.35 }),
    ribbonGold: new THREE.MeshPhysicalMaterial({ color: 0xc9a260, roughness: 0.32, metalness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.15 }),
    ribbonCream: new THREE.MeshStandardMaterial({ color: 0xece2cd, roughness: 0.55 }),
    giftRed: new THREE.MeshPhysicalMaterial({ color: 0x8f1420, roughness: 0.42, metalness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    giftGreen: new THREE.MeshPhysicalMaterial({ color: 0x104534, roughness: 0.46, metalness: 0.08, clearcoat: 0.55, clearcoatRoughness: 0.2 }),
    giftNavy: new THREE.MeshPhysicalMaterial({ color: 0x172d58, roughness: 0.38, metalness: 0.2, clearcoat: 0.65, clearcoatRoughness: 0.18 }),
    giftIvory: new THREE.MeshPhysicalMaterial({ color: 0xdfd3bc, roughness: 0.52, metalness: 0.04, clearcoat: 0.4, clearcoatRoughness: 0.25 }),
    giftGold: new THREE.MeshPhysicalMaterial({ color: 0xa67c37, roughness: 0.32, metalness: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    pathStone: new THREE.MeshStandardMaterial({ color: 0x7c879b, roughness: 0.9, bumpMap: tex.snowBump, bumpScale: 0.08 }),
  };
  const windowColorBase = new THREE.Color().setRGB(1.5, 1.08, 0.64);
  M.window = new THREE.MeshBasicMaterial({ map: tex.window, color: windowColorBase.clone() });
  M.lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.3, 1.45, 0.64) });
  M.eaveBulb = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.0, 1.25, 0.55) });
  M.star = new THREE.MeshStandardMaterial({ color: 0xffd482, metalness: 0.55, roughness: 0.22, emissive: 0xffae38, emissiveIntensity: 1.9, envMapIntensity: 1.2 });

  /* ── Sky dome ──────────────────────────────────────────────────────────── */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      uniform float uTime;
      float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 horizon = vec3(0.00182, 0.0056, 0.0203);
        vec3 mid = vec3(0.0036, 0.0095, 0.030);
        vec3 deep = vec3(0.0016, 0.0034, 0.012);
        vec3 col = mix(horizon, mid, smoothstep(0.02, 0.4, h));
        col = mix(col, deep, smoothstep(0.34, 0.92, h));
        float az = atan(d.z, d.x);
        float band = exp(-pow((h - 0.22) * 5.2, 2.0)) * (0.65 + 0.35 * sin(az * 2.0 + 0.8));
        band *= smoothstep(0.03, 0.22, h);
        col += vec3(0.006, 0.018, 0.044) * band;
        float neb = sin(d.x * 3.1 + sin(d.z * 2.3)) * sin(d.z * 2.7 + sin(d.y * 3.9));
        col += vec3(0.003, 0.009, 0.022) * smoothstep(0.2, 0.9, neb) * smoothstep(0.06, 0.5, h);
        // stars laid out on a spherical grid
        vec2 sp = vec2(atan(d.z, d.x), asin(clamp(h, -1.0, 1.0)));
        vec2 g = sp * vec2(46.0, 29.0);
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float rnd = hash21(id);
        vec2 off = (vec2(hash21(id + 1.37), hash21(id + 2.71)) - 0.5) * 0.62;
        float dist = length(f - off);
        float s = smoothstep(0.065, 0.0, dist) * step(0.978, rnd);
        s *= 0.55 + 0.45 * sin(uTime * (0.5 + rnd * 1.8) + rnd * 34.0);
        s *= smoothstep(0.02, 0.3, d.y);
        col += mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.82, 0.58), step(0.993, rnd)) * s * 1.25;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(72, 48, 28), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);

  /* ── Exterior stage ────────────────────────────────────────────────────── */
  const stage = new THREE.Group(); scene.add(stage);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(110, 128),
    new THREE.MeshPhysicalMaterial({ color: 0x02060f, roughness: 0.27, metalness: 0.5, clearcoat: 0.75, clearcoatRoughness: 0.22, envMapIntensity: 0.32 })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0; floor.receiveShadow = true;
  stage.add(floor);
  // subtle inlaid gold rings around the display
  for (const [r, tube, op] of [[2.26, 0.012, 0.6], [2.7, 0.006, 0.35], [3.5, 0.008, 0.22]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 160), M.gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.014;
    stage.add(ring);
  }
  // light pools on the floor (soft additive gradients)
  const poolMat = (col, op) => new THREE.MeshBasicMaterial({ map: tex.glow, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const warmPool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), poolMat(0xc98f52, 0.075));
  warmPool.rotation.x = -Math.PI / 2; warmPool.position.set(0.6, 0.018, 1.4); stage.add(warmPool);
  const coolPool = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), poolMat(0x2b63b8, 0.05));
  coolPool.rotation.x = -Math.PI / 2; coolPool.position.set(0, 0.02, -3.2); stage.add(coolPool);
  // round plinth with gold edge
  const plinth = addMesh(stage, new THREE.CylinderGeometry(2.17, 2.2, 0.09, 96), new THREE.MeshPhysicalMaterial({ color: 0x060d1c, roughness: 0.2, metalness: 0.5, clearcoat: 0.85, clearcoatRoughness: 0.16, envMapIntensity: 0.5 }), 0, 0.045, 0);
  const plinthRing = addMesh(stage, new THREE.TorusGeometry(2.185, 0.018, 10, 160), M.gold, 0, 0.085, 0);
  plinthRing.rotation.x = Math.PI / 2;

  /* ── Turned wooden pedestal + brass details ────────────────────────────── */
  const base = new THREE.Group(); stage.add(base);
  const profilePts = [
    [0.0, 0.09], [1.25, 0.09], [1.5, 0.1], [1.64, 0.13], [1.67, 0.17], [1.66, 0.21], [1.61, 0.265],
    [1.54, 0.33], [1.515, 0.42], [1.505, 0.56], [1.49, 0.72], [1.455, 0.86], [1.39, 0.99],
    [1.35, 1.07], [1.345, 1.16], [1.31, 1.24], [1.305, 1.31], [1.25, 1.335], [0.0, 1.335],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const baseGeo = new THREE.LatheGeometry(profilePts, 128);
  addMesh(base, baseGeo, M.wood, 0, 0, 0);
  // brass rings
  const ring = (radius, tube, y, mat = M.gold) => {
    const m = addMesh(base, new THREE.TorusGeometry(radius, tube, 12, 160), mat, 0, y, 0);
    m.rotation.x = Math.PI / 2; return m;
  };
  ring(1.668, 0.036, 0.16);
  ring(1.535, 0.02, 0.345);
  ring(1.503, 0.014, 0.56, M.goldWarm);
  ring(1.365, 0.042, 1.085);
  ring(1.31, 0.05, 1.295);
  // rivets on the collar
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    addMesh(base, new THREE.SphereGeometry(0.028, 12, 10), M.gold, Math.cos(a) * 1.39, 1.085, Math.sin(a) * 1.39, false, false);
  }
  // decorative filigree arcs below plaque: tiny gold spheres rows
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    addMesh(base, new THREE.SphereGeometry(0.014, 8, 8), M.goldWarm, Math.cos(a) * 1.532, 0.345, Math.sin(a) * 1.532, false, false);
  }
  // dark gasket where the globe meets the socket
  ring(0.675, 0.07, 1.322, new THREE.MeshStandardMaterial({ color: 0x0b111e, roughness: 0.5, metalness: 0.5 }));
  // engraved plaque on the front
  const plaque = new THREE.Group(); plaque.position.set(0, 0.665, 1.485); plaque.rotation.x = -0.135; base.add(plaque);
  addMesh(plaque, rbox(0.98, 0.29, 0.045, 0.035, 4), M.gold, 0, 0, -0.014);
  const plate = addMesh(plaque, new THREE.PlaneGeometry(0.91, 0.249), new THREE.MeshStandardMaterial({ map: tex.plaque, emissiveMap: tex.plaque, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.42, metalness: 0.3, envMapIntensity: 0.8 }), 0, 0, 0.018, false, false);

  /* ── The globe group ───────────────────────────────────────────────────── */
  const globeGroup = new THREE.Group(); globeGroup.position.y = CFG.globeY; scene.add(globeGroup);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.025, transmission: 1.0, thickness: 0.2, ior: 1.46,
    clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.25, specularIntensity: 1.0,
    attenuationColor: new THREE.Color(0xc4e0ff), attenuationDistance: 14.0, depthWrite: false,
  });
  var glass = new THREE.Mesh(new THREE.SphereGeometry(CFG.radius, 96, 64), glassMat);
  glass.castShadow = false; glass.receiveShadow = false; glass.renderOrder = 1;
  globeGroup.add(glass);

  // Fresnel / lacquer sheen layer — soft specular streaks and an icy rim
  const sheenMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vV; varying vec3 vObj;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vObj = normalize(position);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vN; varying vec3 vV; varying vec3 vObj; uniform float uTime;
      void main() {
        vec3 n = normalize(vN); vec3 v = normalize(vV);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 3.4);
        float rim = pow(1.0 - ndv, 6.0);
        float hl = pow(max(dot(n, normalize(vec3(-0.52, 0.62, 0.58))), 0.0), 26.0);
        float hl2 = pow(max(dot(n, normalize(vec3(0.72, 0.25, 0.64))), 0.0), 44.0);
        float hl3 = pow(max(dot(n, normalize(vec3(0.05, 0.9, 0.4))), 0.0), 110.0);
        float swirl = 0.5 + 0.5 * sin(vObj.y * 7.0 + vObj.x * 5.0 + uTime * 0.15);
        vec3 col = vec3(0.62, 0.82, 1.0) * fres * 0.3;
        col += vec3(0.86, 0.94, 1.0) * hl * 0.34;
        col += vec3(1.0, 0.76, 0.48) * hl2 * 0.3;
        col += vec3(1.0, 0.96, 0.9) * hl3 * 0.6;
        col += vec3(0.35, 0.65, 1.0) * rim * (0.11 + 0.04 * swirl);
        col += vec3(0.25, 0.5, 0.95) * fres * swirl * 0.075;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sheen = new THREE.Mesh(new THREE.SphereGeometry(CFG.radius + 0.012, 80, 52), sheenMat);
  sheen.renderOrder = 4; sheen.frustumCulled = false;
  globeGroup.add(sheen);

  const interior = new THREE.Group();
  interior.position.y = CFG.groundOffset;
  globeGroup.add(interior);

  /* ── Snow terrain and the bowl filling the globe's base ────────────────── */
  function snowTerrainGeo(radius = 2.5) {
    const rings = 28, segs = 128, pos = [], uv = [], idx = [];
    for (let i = 0; i <= rings; i++) {
      const f = i / rings, r = radius * Math.pow(f, 0.92);
      for (let j = 0; j < segs; j++) {
        const th = (j / segs) * Math.PI * 2;
        const edge = smooth((f - 0.84) / 0.16);
        let y = 0.018 + 0.01 * Math.sin(th * 6 + f * 9) * f + 0.006 * Math.sin(f * 21 + th * 3);
        y += edge * (0.065 + 0.045 * Math.sin(th * 7 + 0.8));
        // shallow drifts beneath the cottage and fir
        y += 0.05 * Math.exp(-((r * Math.cos(th) + 0.85) ** 2 + (r * Math.sin(th) + 0.48) ** 2) * 2.4);
        y += 0.04 * Math.exp(-((r * Math.cos(th) - 0.82) ** 2 + (r * Math.sin(th) + 0.55) ** 2) * 3.0);
        pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
        uv.push(0.5 + Math.cos(th) * f * 0.5, 0.5 + Math.sin(th) * f * 0.5);
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
      const a = i * segs + j, b = i * segs + (j + 1) % segs, c = (i + 1) * segs + (j + 1) % segs, d = (i + 1) * segs + j;
      idx.push(a, b, d, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const ground = addMesh(interior, snowTerrainGeo(2.5), M.snow, 0, 0, 0, false, true);
  const bowlProfile = [
    [0.0, -1.585], [0.55, -1.55], [1.1, -1.4], [1.65, -1.12], [2.08, -0.74], [2.38, -0.36], [2.54, -0.1], [2.5, 0.015],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const bowl = addMesh(interior, new THREE.LatheGeometry(bowlProfile, 96), M.snow, 0, 0, 0, false, true);

  /* ── Cottage ───────────────────────────────────────────────────────────── */
  const houseInfo = buildHouse(interior, M, tex, rbox);
  const house = houseInfo.group;
  house.position.set(-0.85, 0, -0.48);
  house.rotation.y = 0.28;

  /* ── Grand fir with twinkling lights ───────────────────────────────────── */
  const treeInfo = buildTree(interior, M, tex, rbox, rng);
  const tree = treeInfo.group;
  tree.position.set(0.82, 0, -0.55);

  /* ── Santa ─────────────────────────────────────────────────────────────── */
  const santaInfo = buildSanta(interior, M, rbox);
  const santa = santaInfo.group;
  santa.scale.setScalar(0.98);
  santa.position.set(-0.3, 0, 0.78);
  santa.rotation.y = 0.12;

  /* ── Snowman ───────────────────────────────────────────────────────────── */
  const snowman = buildSnowman(interior, M, rbox);
  snowman.position.set(1.38, 0, 0.5);
  snowman.rotation.y = -0.18;

  /* ── Gifts ─────────────────────────────────────────────────────────────── */
  const gifts = [
    [0.38, 0, 0.3, 0.26, 0.2, 0.24, M.giftRed, M.ribbonGold, 0.35],
    [0.63, 0, 0.02, 0.2, 0.26, 0.2, M.giftGreen, M.ribbonCream, -0.3],
    [0.2, 0, 0.07, 0.17, 0.14, 0.16, M.giftIvory, M.giftRed, 0.65],
    [-0.06, 0, 0.34, 0.18, 0.16, 0.18, M.giftNavy, M.ribbonGold, -0.5],
    [-0.78, 0, 0.36, 0.21, 0.17, 0.2, M.giftGold, M.giftRed, 0.2],
  ];
  for (const [x, y, z, w, h, d, bodyMat, ribMat, ry] of gifts) {
    const g = buildGift(w, h, d, bodyMat, ribMat, rbox);
    g.position.set(x, 0.015, z); g.rotation.y = ry; interior.add(g);
  }

  /* ── Stepping stones & snow drifts ─────────────────────────────────────── */
  const stones = [[-0.68, 0.06, 0.12, 0.16], [-0.52, 0.21, 0.1, 0.13], [-0.37, 0.34, 0.11, 0.14], [-0.17, 0.43, 0.09, 0.12], [0.02, 0.46, 0.1, 0.13], [0.14, 0.64, 0.075, 0.1]];
  for (const [x, z, rx, rz] of stones) {
    const s = addMesh(interior, new THREE.SphereGeometry(1, 20, 12), M.pathStone, x, 0.015, z, false, true);
    s.scale.set(rx, 0.024, rz); s.rotation.y = x * 3.1;
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rng() * 0.18;
    const rad = 2.12 + rng() * 0.3;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    const sx = 0.16 + rng() * 0.22, sz = 0.13 + rng() * 0.18;
    const d = addMesh(interior, new THREE.SphereGeometry(1, 18, 12), M.snowPure, x, 0.03 + rng() * 0.03, z, false, true);
    d.scale.set(sx, 0.05 + rng() * 0.045, sz); d.rotation.y = rng() * 3;
  }
  // soft snow caps on the cottage roof corners, chimney etc. are built in buildHouse.

  /* ── Small snow-laden pines (instanced) ────────────────────────────────── */
  const pineSpecs = [
    [-2.02, -0.38, 0.8], [-1.7, -1.16, 0.62], [-0.62, -1.86, 0.74], [0.45, -1.92, 0.58],
    [1.58, -1.36, 0.7], [2.08, -0.42, 0.64], [2.1, 0.4, 0.46], [-2.04, 0.62, 0.52],
    [-1.3, 1.72, 0.4], [1.66, 1.6, 0.42], [-1.2, -0.9, 0.55], [1.0, -1.55, 0.5],
  ];
  buildPines(interior, M, pineSpecs, rng);

  /* ── Lighting ──────────────────────────────────────────────────────────── */
  const hemi = new THREE.HemisphereLight(0x6f92ff, 0x1b1430, 0.22);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xaac6ff, 1.45);
  moon.position.set(6.5, 12.5, 8.5);
  moon.target.position.set(0, 3.9, 0);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -6.5; moon.shadow.camera.right = 6.5;
  moon.shadow.camera.top = 7.0; moon.shadow.camera.bottom = -6.0;
  moon.shadow.camera.near = 2; moon.shadow.camera.far = 32;
  moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.035; moon.shadow.radius = 4;
  scene.add(moon, moon.target);

  const rimLight = new THREE.DirectionalLight(0x4d7cff, 0.65);
  rimLight.position.set(-6, 7.5, -7);
  scene.add(rimLight);

  const warmKey = new THREE.SpotLight(0xffb15e, 32, 28, 0.34, 1.0, 2.0);
  warmKey.position.set(5.2, 7.5, 8.2); warmKey.target.position.set(0, 4.0, 0);
  scene.add(warmKey, warmKey.target);

  const coolRimSpot = new THREE.SpotLight(0x4f86ff, 46, 30, 0.48, 1.0, 2.0);
  coolRimSpot.position.set(-6.2, 10.0, 1.5); coolRimSpot.target.position.set(0, 4.5, 0);
  scene.add(coolRimSpot, coolRimSpot.target);

  const baseWarm = new THREE.PointLight(0xffb264, 2.8, 7, 2.0);
  baseWarm.position.set(1.4, 1.7, 4.0); scene.add(baseWarm);
  const baseKey = new THREE.SpotLight(0xffc38a, 62, 14, 0.46, 1.0, 2.0);
  baseKey.position.set(3.6, 3.6, 6.0); baseKey.target.position.set(0, 0.85, 0);
  scene.add(baseKey, baseKey.target);

  // interior practical lights (children of the globe so they wobble with it)
  const starLight = new THREE.PointLight(0xffc36a, 1.25, 2.6, 2.0);
  starLight.position.set(0.82, 2.03, -0.55); interior.add(starLight);
  const doorLight = new THREE.PointLight(0xffa952, 1.25, 2.4, 2.0);
  doorLight.position.set(-0.62, 0.58, 0.42); doorLight.castShadow = true;
  doorLight.shadow.mapSize.set(512, 512); doorLight.shadow.bias = -0.002; doorLight.shadow.camera.near = 0.1; doorLight.shadow.camera.far = 4;
  interior.add(doorLight);
  const windowFill = new THREE.PointLight(0xff9f57, 0.45, 2.0, 2.0);
  windowFill.position.set(-1.28, 0.55, 0.18); interior.add(windowFill);
  // gentle blue fill from above the miniature snow field
  const skyFill = new THREE.PointLight(0x7da7ff, 0.45, 4.0, 2.0);
  skyFill.position.set(0.2, 4.1, 0.6); interior.add(skyFill);

  /* ── Falling snow (volumetric, physics-driven) ─────────────────────────── */
  const snow = new SnowSystem(interior, tex.glowIcy, 3000, CFG);
  snow.mesh.frustumCulled = false;

  /* ── Chimney smoke (child of the house) ─────────────────────────────────── */
  const smoke = new SmokeSystem(house, tex.smoke, houseInfo.smokeOrigin, 30);

  /* ── Golden dust & bokeh in the room air ────────────────────────────────── */
  const goldParticles = buildGoldenDust(scene, tex.glow, rng);
  const bokeh = buildBokeh(scene, tex.glow, rng);

  /* ── Update loop ───────────────────────────────────────────────────────── */
  const clockState = { wobble: 0, storm: 0 };
  const tmpColor = new THREE.Color();
  const baseWindow = windowColorBase.clone();
  const starBase = 1.8;

  function triggerStorm() {
    clockState.wobble = 1;
    snow.trigger();
    clockState.storm = 1;
  }

  function update(time, dt) {
    // gently living glass globe
    clockState.wobble *= Math.exp(-dt * 1.65);
    const w = clockState.wobble;
    globeGroup.rotation.z = Math.sin(time * 0.55) * 0.006 + Math.sin(time * 21) * 0.017 * w;
    globeGroup.rotation.x = Math.sin(time * 0.4) * 0.004 + Math.sin(time * 17.3) * 0.009 * w;
    globeGroup.position.x = Math.sin(time * 24) * 0.007 * w;

    snow.update(time, dt);
    smoke.update(time, dt);
    goldParticles.update(time, dt);
    bokeh.update(time, dt);

    skyMat.uniforms.uTime.value = time;
    sheenMat.uniforms.uTime.value = time;

    // candle-like window flicker
    const flick = 0.9 + 0.07 * Math.sin(time * 6.7) + 0.035 * Math.sin(time * 13.3 + 1.1) + 0.02 * Math.sin(time * 21.7);
    M.window.color.copy(baseWindow).multiplyScalar(flick);
    doorLight.intensity = 1.25 * (0.86 + 0.16 * flick);
    windowFill.intensity = 0.45 * (0.86 + 0.16 * flick);

    // main tree sways, ornaments and lights breathe
    treeInfo.update(time, dt, tmpColor);
    starLight.intensity = 1.25 * (0.86 + 0.16 * Math.sin(time * 2.3) + 0.06 * Math.sin(time * 5.1));
    M.star.emissiveIntensity = starBase * (0.9 + 0.16 * Math.sin(time * 2.3));
    treeInfo.star.rotation.y = time * 0.55;
    const sp = 1 + 0.045 * Math.sin(time * 2.3 + 0.6);
    treeInfo.star.scale.setScalar(sp);
    treeInfo.starGlow.scale.setScalar(0.95 * sp + 0.05 * Math.sin(time * 3.1));

    // Santa waves and shifts his weight
    santaInfo.update(time, dt);
    // snowman rocks slightly
    snowman.rotation.z = Math.sin(time * 0.85) * 0.016;
    // wave of warmth across the pedestal lights
    baseWarm.intensity = 2.8 * (0.92 + 0.08 * Math.sin(time * 1.3));
    warmKey.intensity = 32 * (0.95 + 0.05 * Math.sin(time * 1.1 + 0.5));
  }

  return { CFG, M, tex, glass, sheen, globeGroup, interior, ground, base, house, tree, treeInfo, santa, santaInfo, snowman, snow, smoke, goldParticles, bokeh, lights: { moon, rimLight, warmKey, coolRimSpot, baseWarm, baseKey, starLight, doorLight, windowFill, skyFill, hemi }, triggerStorm, update, state: clockState };
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  COTTAGE                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */
function buildHouse(parent, M, tex, rbox) {
  const g = new THREE.Group(); parent.add(g);
  const W = 0.96, D = 0.78, baseH = 0.13, wallH = 0.64, rh = 0.48;
  const topY = baseH + wallH, ridgeY = topY + rh;
  const halfW = W / 2, halfD = D / 2;

  // foundation & stone step
  addMesh(g, rbox(W + 0.09, baseH, D + 0.09, 0.025, 3), M.stone, 0, baseH / 2, 0);
  // plaster walls
  addMesh(g, rbox(W, wallH, D, 0.02, 3), M.plaster, 0, baseH + wallH / 2, 0);
  // timber frame
  const beam = (w, h, d, x, y, z, mat = M.timber, rz = 0) => {
    const b = addMesh(g, rbox(w, h, d, Math.min(0.012, h * 0.3), 2), mat, x, y, z);
    b.rotation.z = rz; return b;
  };
  beam(W + 0.05, 0.058, D + 0.05, 0, baseH + 0.035, 0);
  beam(W + 0.05, 0.058, D + 0.05, 0, topY - 0.032, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beam(0.062, wallH, 0.062, sx * (halfW - 0.015), baseH + wallH / 2, sz * (halfD - 0.015));
  }
  // gabled ends
  const gShape = new THREE.Shape();
  gShape.moveTo(-halfW, 0); gShape.lineTo(halfW, 0); gShape.lineTo(0, rh); gShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: D, bevelEnabled: false, curveSegments: 1 });
  addMesh(g, gGeo, M.plaster, 0, topY, -halfD);
  const slopeLen = Math.hypot(halfW, rh), slopeAngle = Math.atan2(rh, halfW);
  // timber trims on front and back gables
  for (const zOff of [halfD + 0.014, -halfD - 0.014]) {
    for (const s of [-1, 1]) {
      const rake = addMesh(g, rbox(slopeLen + 0.04, 0.05, 0.04, 0.012, 2), M.timber, s * halfW * 0.5, topY + rh * 0.5, zOff);
      rake.rotation.z = -s * slopeAngle;
    }
    beam(0.05, rh * 0.86, 0.04, 0, topY + rh * 0.42, zOff);
    beam(halfW, 0.04, 0.04, 0, topY + 0.015, zOff, M.timber);
  }
  // roof panels and pillowy snow
  const L = slopeLen + 0.17, depthRoof = D + 0.25;
  const roof = new THREE.Group(); g.add(roof);
  for (const s of [-1, 1]) {
    const cx = s * Math.cos(slopeAngle) * L / 2;
    const cy = ridgeY - Math.sin(slopeAngle) * L / 2;
    const panel = addMesh(roof, new THREE.BoxGeometry(L, 0.062, depthRoof), M.roof, cx, cy, 0);
    panel.rotation.z = -s * slopeAngle;
    const nx = s * Math.sin(slopeAngle), ny = Math.cos(slopeAngle);
    const snowSlab = addMesh(roof, rbox(L * 0.94, 0.085, depthRoof + 0.04, 0.04, 4), M.snowPure, cx + nx * 0.072, cy + ny * 0.072 + 0.006, 0);
    snowSlab.rotation.z = -s * slopeAngle;
    // snow lumps along the eave
    for (let k = 0; k < 3; k++) {
      const lump = addMesh(roof, new THREE.SphereGeometry(0.09 + k * 0.012, 16, 10), M.snowPure, s * (halfW + 0.075 + k * 0.01), topY - 0.012 + 0.025 * Math.sin(k * 2.0), -0.3 + k * 0.3);
      lump.scale.set(1.25, 0.58, 1.15);
    }
  }
  const ridgeSnow = addMesh(roof, new THREE.CapsuleGeometry(0.082, depthRoof * 0.82, 6, 18), M.snowPure, 0, ridgeY + 0.1, 0);
  ridgeSnow.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const endLump = addMesh(roof, new THREE.SphereGeometry(0.1, 16, 12), M.snowPure, 0, ridgeY + 0.09, s * (depthRoof / 2 - 0.01));
    endLump.scale.set(1.15, 0.85, 0.8);
  }
  // icicles hanging from the front eave
  const iceGeo = new THREE.ConeGeometry(0.014, 1, 6);
  const iceMat = M.ice;
  const icicles = new THREE.InstancedMesh(iceGeo, iceMat, 15);
  const dummy = new THREE.Object3D();
  const irng = mulberry32(812);
  for (let i = 0; i < 15; i++) {
    const x = -0.49 + i * 0.07 + (irng() - 0.5) * 0.02;
    const len = 0.055 + irng() * 0.11;
    dummy.position.set(x, topY - 0.04 - len / 2, depthRoof / 2 + 0.005);
    dummy.rotation.set(Math.PI, 0, (irng() - 0.5) * 0.12);
    dummy.scale.set(0.7 + irng() * 0.5, len, 0.7 + irng() * 0.5);
    dummy.updateMatrix(); icicles.setMatrixAt(i, dummy.matrix);
  }
  icicles.castShadow = false; roof.add(icicles);
  // eave fairy lights
  const eaveGeo = new THREE.SphereGeometry(0.013, 10, 8);
  for (let i = 0; i < 11; i++) {
    const x = -0.5 + i * 0.1;
    addMesh(roof, eaveGeo, M.eaveBulb, x, topY - 0.025 - Math.sin(slopeAngle) * Math.abs(x) * 0.0 - 0.055, depthRoof / 2 + 0.035, false, false);
  }

  // chimney
  const cx = 0.285, cz = -0.11;
  const roofAtChimney = ridgeY - Math.tan(slopeAngle) * cx;
  const chimneyH = 0.52;
  const chimneyTop = roofAtChimney + chimneyH * 0.62;
  addMesh(g, rbox(0.21, chimneyH, 0.21, 0.022, 3), M.stone, cx, roofAtChimney + chimneyH / 2 - 0.1, cz);
  addMesh(g, rbox(0.225, 0.045, 0.225, 0.018, 2), M.stoneDark, cx, chimneyTop - 0.13, cz);
  addMesh(g, rbox(0.225, 0.045, 0.225, 0.018, 2), M.stoneDark, cx, chimneyTop - 0.32, cz);
  addMesh(g, rbox(0.275, 0.065, 0.275, 0.03, 4), M.snowPure, cx, chimneyTop + 0.025, cz);
  const chimneyHole = addMesh(g, new THREE.CylinderGeometry(0.062, 0.062, 0.012, 16), M.black, cx, chimneyTop + 0.062, cz, false, false);
  const smokeOrigin = new THREE.Vector3(cx, chimneyTop + 0.1, cz);

  // window maker
  function makeWindow(w, h) {
    const wg = new THREE.Group();
    const t = 0.034, d = 0.04;
    // casing
    addMesh(wg, rbox(w + t * 2, t, d, 0.008, 2), M.timberLight, 0, h / 2 + t / 2, 0);
    addMesh(wg, rbox(w + t * 2, t, d, 0.008, 2), M.timberLight, 0, -h / 2 - t / 2, 0);
    addMesh(wg, rbox(t, h + t * 2, d, 0.008, 2), M.timberLight, -w / 2 - t / 2, 0, 0);
    addMesh(wg, rbox(t, h + t * 2, d, 0.008, 2), M.timberLight, w / 2 + t / 2, 0, 0);
    // glowing pane
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.window);
    pane.position.z = -0.004; wg.add(pane);
    // mullions
    addMesh(wg, rbox(0.022, h, 0.024, 0.004, 1), M.timber, 0, 0, 0.022, false, false);
    addMesh(wg, rbox(w, 0.022, 0.024, 0.004, 1), M.timber, 0, 0, 0.022, false, false);
    // shutters
    for (const s of [-1, 1]) addMesh(wg, rbox(0.062, h + 0.03, 0.022, 0.008, 2), M.shutter, s * (w / 2 + t + 0.045), 0, -0.012);
    // snowy sill
    addMesh(wg, rbox(w + 0.18, 0.036, 0.085, 0.016, 3), M.snowPure, 0, -h / 2 - t - 0.012, 0.038);
    return wg;
  }
  // front windows (the facade looks along +Z)
  const winL = makeWindow(0.18, 0.23); winL.position.set(-0.3, baseH + 0.355, halfD + 0.028); g.add(winL);
  const winR = makeWindow(0.18, 0.23); winR.position.set(0.3, baseH + 0.355, halfD + 0.028); g.add(winR);
  // round gable window
  const attic = new THREE.Group(); attic.position.set(0, topY + 0.2, halfD + 0.03); g.add(attic);
  addMesh(attic, new THREE.TorusGeometry(0.095, 0.024, 10, 28), M.timberLight, 0, 0, 0, false, false);
  const atticPane = new THREE.Mesh(new THREE.CircleGeometry(0.09, 28), M.window); atticPane.position.z = -0.005; attic.add(atticPane);
  addMesh(attic, rbox(0.02, 0.18, 0.02, 0.004, 1), M.timber, 0, 0, 0.012, false, false);
  addMesh(attic, rbox(0.18, 0.02, 0.02, 0.004, 1), M.timber, 0, 0, 0.012, false, false);
  addMesh(attic, rbox(0.26, 0.035, 0.085, 0.015, 3), M.snowPure, 0, -0.118, 0.022);
  // side window on the +X wall
  const winSide = makeWindow(0.2, 0.22); winSide.position.set(halfW + 0.028, baseH + 0.36, -0.02); winSide.rotation.y = Math.PI / 2; g.add(winSide);
  // back window (for orbiting viewers)
  const winBack = makeWindow(0.2, 0.22); winBack.position.set(-0.02, baseH + 0.36, -halfD - 0.028); winBack.rotation.y = Math.PI; g.add(winBack);

  // the front door
  const door = new THREE.Group(); door.position.set(0, baseH + 0.19, halfD + 0.025); g.add(door);
  addMesh(door, rbox(0.25, 0.42, 0.03, 0.012, 2), M.timberLight, 0, 0, -0.006);
  addMesh(door, rbox(0.205, 0.375, 0.036, 0.022, 3), M.redDeep, 0, 0, 0.011);
  addMesh(door, rbox(0.135, 0.13, 0.012, 0.014, 2), M.timber, 0, 0.085, 0.031, false, false);
  addMesh(door, rbox(0.135, 0.12, 0.012, 0.014, 2), M.timber, 0, -0.075, 0.031, false, false);
  addMesh(door, new THREE.SphereGeometry(0.023, 14, 10), M.gold, 0.07, -0.02, 0.045, false, false);
  // wreath
  const wreath = addMesh(door, new THREE.TorusGeometry(0.07, 0.025, 10, 28), M.wreath, 0, 0.065, 0.052, false, false);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.2;
    addMesh(door, new THREE.SphereGeometry(0.013, 8, 6), M.berry, Math.cos(a) * 0.07, 0.065 + Math.sin(a) * 0.07, 0.073, false, false);
  }
  addMesh(door, rbox(0.055, 0.035, 0.03, 0.012, 2), M.berry, 0, -0.008, 0.072, false, false);
  // step
  addMesh(g, rbox(0.42, 0.055, 0.23, 0.026, 3), M.stone, 0, 0.03, halfD + 0.12);
  const stepSnowL = addMesh(g, new THREE.SphereGeometry(0.08, 14, 10), M.snowPure, -0.2, 0.05, halfD + 0.16); stepSnowL.scale.set(1.2, 0.5, 1);
  const stepSnowR = addMesh(g, new THREE.SphereGeometry(0.07, 14, 10), M.snowPure, 0.22, 0.05, halfD + 0.13); stepSnowR.scale.set(1.2, 0.5, 1);
  // wall lantern beside the door
  const lantern = new THREE.Group(); lantern.position.set(0.185, baseH + 0.4, halfD + 0.075); g.add(lantern);
  addMesh(lantern, rbox(0.022, 0.07, 0.05, 0.006, 1), M.black, 0, 0.055, -0.03, false, false);
  addMesh(lantern, rbox(0.06, 0.085, 0.06, 0.01, 2), M.black, 0, 0, 0.0, false, false);
  addMesh(lantern, rbox(0.036, 0.055, 0.036, 0.008, 1), M.lampGlow, 0, -0.002, 0.0, false, false);
  addMesh(lantern, new THREE.ConeGeometry(0.052, 0.04, 4), M.gold, 0, 0.062, 0, false, false).rotation.y = Math.PI / 4;

  // icicles on side eave too
  const sideIce = new THREE.InstancedMesh(iceGeo, iceMat, 8);
  for (let i = 0; i < 8; i++) {
    const z = -0.38 + i * 0.1, len = 0.05 + irng() * 0.09;
    dummy.position.set(halfW + 0.085, topY - 0.045 - len / 2, z);
    dummy.rotation.set(Math.PI, 0, (irng() - 0.5) * 0.1);
    dummy.scale.set(0.7, len, 0.7); dummy.updateMatrix(); sideIce.setMatrixAt(i, dummy.matrix);
  }
  roof.add(sideIce);

  return { group: g, smokeOrigin };
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  GRAND FIR                                                                 */
/* ────────────────────────────────────────────────────────────────────────── */
function firLayerGeometry(R, H, seed, lobes = 9, frost = false, radial = 44, rows = 8) {
  const pos = [], cols = [], uvs = [], idx = [];
  const dark = new THREE.Color(frost ? '#86a4c8' : '#0c2b21');
  const mid = new THREE.Color(frost ? '#c4d8ef' : '#1a4a36');
  const light = new THREE.Color(frost ? '#f4f8ff' : '#2f7152');
  const c = new THREE.Color();
  for (let i = 0; i < rows; i++) {
    const t = i / rows;
    for (let j = 0; j < radial; j++) {
      const th = (j / radial) * Math.PI * 2;
      const lc = Math.cos(lobes * th + seed);
      const wave = 1.0 + 0.15 * lc;
      const r = R * Math.pow(1 - t, 1.06) * wave;
      const droop = (1 - t) * (1 - t) * R * 0.095 * (0.5 + 0.5 * lc);
      const y = H * t - droop;
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uvs.push(j / radial, t);
      if (frost) {
        c.copy(dark).lerp(mid, Math.min(1, t * 1.9));
        c.lerp(light, smooth((lc * 0.5 + 0.5) * (0.35 + t * 0.65)) * 0.75);
      } else {
        const tip = (1 - t) * (lc * 0.5 + 0.5);
        c.copy(dark).lerp(mid, Math.min(1, t * 1.6 + 0.15));
        c.lerp(light, Math.pow(tip, 1.4) * 1.0);
      }
      cols.push(c.r, c.g, c.b);
    }
  }
  // apex
  pos.push(0, H, 0); uvs.push(0.5, 1);
  const apex = frost ? light : mid; cols.push(apex.r, apex.g, apex.b);
  const apexIdx = rows * radial;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + (j + 1) % radial;
      if (i < rows - 1) {
        const c2 = (i + 1) * radial + (j + 1) % radial, d = (i + 1) * radial + j;
        idx.push(a, d, b, b, d, c2);
      } else {
        idx.push(a, apexIdx, b);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

function buildTree(parent, M, tex, rbox, rng) {
  const g = new THREE.Group(); parent.add(g);
  const tiers = [
    { base: 0.27, R: 0.69, H: 0.98, seed: 0.3 },
    { base: 0.61, R: 0.57, H: 0.83, seed: 1.7 },
    { base: 0.93, R: 0.46, H: 0.69, seed: 3.1 },
    { base: 1.23, R: 0.35, H: 0.56, seed: 4.6 },
    { base: 1.5, R: 0.24, H: 0.45, seed: 5.7 },
  ];
  // trunk
  const trunk = addMesh(g, new THREE.CylinderGeometry(0.085, 0.12, 0.5, 14), M.trunk, 0, 0.23, 0);
  const snowBase = addMesh(g, new THREE.SphereGeometry(0.3, 22, 14), M.snowPure, 0, 0.035, 0);
  snowBase.scale.set(1.35, 0.42, 1.25);
  // merged foliage + snow layers
  const greenGeos = [], snowGeos = [];
  for (const t of tiers) {
    const gg = firLayerGeometry(t.R, t.H, t.seed, 9, false, 48, 9);
    gg.translate(0, t.base, 0); greenGeos.push(gg);
    const sg = firLayerGeometry(t.R * 0.76, t.H * 0.47, t.seed + 0.6, 9, true, 44, 7);
    sg.translate(0, t.base + t.H * 0.53 + 0.012, 0); snowGeos.push(sg);
  }
  const foliage = addMesh(g, mergeGeometries(greenGeos, false), M.firVC, 0, 0, 0);
  const snowWrap = addMesh(g, mergeGeometries(snowGeos, false), M.snowVC, 0, 0, 0);
  foliage.castShadow = true; snowWrap.castShadow = false;

  // ornaments
  const ornCount = 20;
  const ornGeo = new THREE.SphereGeometry(0.038, 18, 14);
  const ornaments = new THREE.InstancedMesh(ornGeo, M.ornament, ornCount);
  const palette = [0xd6a446, 0x9c1421, 0xead8b0, 0x114a36, 0x1b407f, 0xd6a446, 0xc2333d];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ornCount; i++) {
    const t = tiers[i % tiers.length];
    const tt = 0.08 + rng() * 0.38;
    const th = rng() * Math.PI * 2;
    const lc = Math.cos(9 * th + t.seed);
    const r = t.R * (1 - tt) * (1 + 0.15 * lc) + 0.02;
    const y = t.base + t.H * tt - (1 - tt) * (1 - tt) * t.R * 0.095 * (0.5 + 0.5 * lc) - 0.025;
    dummy.position.set(Math.cos(th) * r, y, Math.sin(th) * r);
    dummy.rotation.set(rng() * 3, rng() * 3, 0);
    const sc = 0.72 + rng() * 0.5; dummy.scale.setScalar(sc); dummy.updateMatrix();
    ornaments.setMatrixAt(i, dummy.matrix);
    ornaments.setColorAt(i, new THREE.Color(palette[i % palette.length]));
  }
  ornaments.castShadow = true; g.add(ornaments);

  // spiral fairy lights
  const lightCount = 78;
  const cores = new THREE.InstancedMesh(new THREE.SphereGeometry(0.027, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), lightCount);
  const lightPositions = new Float32Array(lightCount * 3);
  const lightColors = new Float32Array(lightCount * 3);
  const lightPhases = new Float32Array(lightCount);
  const lightSpeeds = new Float32Array(lightCount);
  const lightPalette = [[0.98, 0.68, 0.3], [1.0, 0.86, 0.58], [0.95, 0.36, 0.22], [0.4, 0.82, 0.68], [1.0, 0.74, 0.4]];
  const lightBase = [];
  const yStart = 0.42, yEnd = 1.9;
  for (let i = 0; i < lightCount; i++) {
    const u = i / (lightCount - 1);
    const y = yStart + u * (yEnd - yStart);
    let t = tiers[0];
    for (const tt of tiers) if (y >= tt.base && y <= tt.base + tt.H) t = tt;
    const tt = Math.max(0, Math.min(0.96, (y - t.base) / t.H));
    const th = u * Math.PI * 2 * 5.7 + 0.5;
    const lc = Math.cos(9 * th + t.seed);
    const r = t.R * Math.pow(1 - tt, 1.06) * (1 + 0.15 * lc) + 0.028;
    dummy.position.set(Math.cos(th) * r, y, Math.sin(th) * r);
    dummy.scale.setScalar(0.82 + rng() * 0.55); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    cores.setMatrixAt(i, dummy.matrix);
    const baseCol = lightPalette[i % lightPalette.length];
    lightBase.push(new THREE.Color(baseCol[0], baseCol[1], baseCol[2]));
    lightPositions.set([dummy.position.x, dummy.position.y, dummy.position.z], i * 3);
    lightColors.set(baseCol, i * 3);
    lightPhases[i] = rng() * Math.PI * 2;
    lightSpeeds[i] = 1.4 + rng() * 2.6;
    cores.setColorAt(i, lightBase[i]);
  }
  cores.castShadow = false; g.add(cores);

  // halo points around the bulbs (bloom boost)
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(lightPositions, 3));
  haloGeo.setAttribute('aColor', new THREE.BufferAttribute(lightColors, 3));
  haloGeo.setAttribute('aPhase', new THREE.BufferAttribute(lightPhases, 1));
  haloGeo.setAttribute('aSpeed', new THREE.BufferAttribute(lightSpeeds, 1));
  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uMap: { value: tex.glow }, uHeight: { value: 900 }, uPx: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec3 aColor; attribute float aPhase; attribute float aSpeed;
      uniform float uTime; uniform float uHeight;
      varying vec3 vColor; varying float vTw;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = 0.5 + 0.5 * sin(uTime * aSpeed + aPhase);
        vTw = 0.25 + 0.75 * s * s;
        vColor = aColor;
        gl_PointSize = (0.085 + 0.085 * vTw) * projectionMatrix[1][1] * uHeight * 0.5 / max(0.1, -mv.z);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; varying vec3 vColor; varying float vTw;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(vColor * (0.45 + 0.95 * vTw), t.a * vTw * 0.55);
      }`,
  });
  const halos = new THREE.Points(haloGeo, haloMat);
  halos.frustumCulled = false; halos.renderOrder = 3; g.add(halos);

  // star
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.175 : 0.07, a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.011, bevelSegments: 2, steps: 1 });
  starGeo.center();
  const star = addMesh(g, starGeo, M.star, 0, 2.06, 0);
  const starGlowMat = new THREE.SpriteMaterial({ map: tex.glow, color: 0xffc36a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const starGlow = new THREE.Sprite(starGlowMat); starGlow.position.set(0, 2.06, 0); starGlow.scale.setScalar(0.95); g.add(starGlow);

  function update(time, dt, tmpColor) {
    g.rotation.z = Math.sin(time * 0.62) * 0.011 + Math.sin(time * 1.13 + 0.4) * 0.004;
    g.rotation.x = Math.cos(time * 0.5) * 0.006;
    haloMat.uniforms.uTime.value = time;
    for (let i = 0; i < lightCount; i++) {
      const s = 0.5 + 0.5 * Math.sin(time * lightSpeeds[i] + lightPhases[i]);
      const tw = s * s;
      const b = 0.2 + 2.0 * tw;
      cores.setColorAt(i, tmpColor.copy(lightBase[i]).multiplyScalar(b));
    }
    cores.instanceColor.needsUpdate = true;
  }
  return { group: g, update, halos, haloMat, star, starGlow, cores, lightBase, lightPhases, lightSpeeds };
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  SANTA                                                                     */
/* ────────────────────────────────────────────────────────────────────────── */
function buildSanta(parent, M, rbox) {
  const g = new THREE.Group(); parent.add(g);

  // legs & boots
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.CapsuleGeometry(0.072, 0.1, 6, 14), M.red, s * 0.082, 0.28, 0);
    const boot = addMesh(g, rbox(0.148, 0.115, 0.235, 0.05, 3), M.leather, s * 0.085, 0.075, 0.025);
    addMesh(g, new THREE.TorusGeometry(0.062, 0.022, 8, 20), M.whiteFur, s * 0.082, 0.155, 0).rotation.x = Math.PI / 2;
  }
  // coat
  const body = addMesh(g, new THREE.CapsuleGeometry(0.205, 0.22, 8, 24), M.red, 0, 0.565, 0);
  body.scale.set(1, 1, 0.86);
  const hem = addMesh(g, new THREE.TorusGeometry(0.195, 0.04, 10, 32), M.whiteFur, 0, 0.285, 0);
  hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.86, 1);
  const belt = addMesh(g, new THREE.CylinderGeometry(0.212, 0.212, 0.078, 36, 1, true), M.leather, 0, 0.505, 0);
  belt.scale.set(1, 1, 0.87);
  addMesh(g, rbox(0.1, 0.095, 0.032, 0.018, 3), M.gold, 0, 0.505, 0.19);
  addMesh(g, rbox(0.05, 0.048, 0.034, 0.012, 2), M.leather, 0, 0.505, 0.198, false, false);
  // white fur placket + buttons
  addMesh(g, rbox(0.06, 0.35, 0.035, 0.025, 3), M.whiteFur, 0, 0.67, 0.166, true, false);
  for (const y of [0.61, 0.72, 0.8]) addMesh(g, new THREE.SphereGeometry(0.023, 12, 10), M.gold, 0, y, 0.188, false, false);
  // fur collar
  const collar = addMesh(g, new THREE.TorusGeometry(0.14, 0.058, 12, 36), M.whiteFur, 0, 0.86, 0.005);
  collar.rotation.x = Math.PI / 2; collar.scale.set(1.12, 1.0, 1.0);

  // head assembly
  const head = new THREE.Group(); head.position.set(0, 1.065, 0.012); g.add(head);
  addMesh(head, new THREE.SphereGeometry(0.17, 32, 24), M.skin, 0, 0, 0).scale.set(1, 0.98, 0.94);
  // ears
  for (const s of [-1, 1]) addMesh(head, new THREE.SphereGeometry(0.035, 12, 10), M.skin, s * 0.166, 0.0, 0.0).scale.set(0.7, 1.0, 0.8);
  // cheeks, nose, eyes
  for (const s of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(1, 16, 12), M.rosy, s * 0.088, -0.028, 0.122, false, false).scale.set(0.038, 0.03, 0.026);
    addMesh(head, new THREE.SphereGeometry(0.017, 14, 10), M.black, s * 0.058, 0.045, 0.142, false, false);
    addMesh(head, new THREE.SphereGeometry(0.0055, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.053, 0.051, 0.157, false, false);
    const brow = addMesh(head, new THREE.CapsuleGeometry(0.014, 0.05, 3, 8), M.brows, s * 0.062, 0.087, 0.14, false, false);
    brow.rotation.z = s * 1.18;
  }
  addMesh(head, new THREE.SphereGeometry(0.04, 18, 14), M.nose, 0, -0.002, 0.168, false, false).scale.set(1, 0.95, 1.05);
  // moustache
  for (const s of [-1, 1]) {
    const m = addMesh(head, new THREE.CapsuleGeometry(0.03, 0.085, 5, 12), M.whiteFur, s * 0.06, -0.05, 0.152, false, false);
    m.rotation.z = s * 1.12; m.scale.set(1, 1, 0.72);
  }
  // beard — clustered, tapered locks
  const beardParts = [
    [0, -0.115, 0.085, 0.16, 0.17, 0.105], [0, -0.225, 0.128, 0.078, 0.14, 0.07],
    [-0.068, -0.195, 0.113, 0.072, 0.12, 0.064], [0.068, -0.195, 0.113, 0.072, 0.12, 0.064],
    [-0.122, -0.14, 0.072, 0.062, 0.112, 0.062], [0.122, -0.14, 0.072, 0.062, 0.112, 0.062],
    [-0.152, -0.065, 0.032, 0.048, 0.088, 0.052], [0.152, -0.065, 0.032, 0.048, 0.088, 0.052],
    [0, -0.085, 0.16, 0.045, 0.065, 0.04],
  ];
  for (const [x, y, z, sx, sy, sz] of beardParts) {
    addMesh(head, new THREE.SphereGeometry(1, 20, 14), M.whiteFur, x, y, z).scale.set(sx, sy, sz);
  }
  // side hair
  for (const s of [-1, 1]) addMesh(head, new THREE.SphereGeometry(1, 16, 12), M.brows, s * 0.155, 0.015, 0.0).scale.set(0.048, 0.075, 0.07);

  // hat — lathed cone with a soft bend
  const hat = new THREE.Group(); hat.position.set(0, 0.145, 0); hat.rotation.z = -0.1; head.add(hat);
  const hatPts = [[0.167, 0], [0.16, 0.06], [0.14, 0.135], [0.108, 0.21], [0.072, 0.28], [0.038, 0.335], [0.012, 0.372]].map(([r, y]) => new THREE.Vector2(r, y));
  const hatGeo = new THREE.LatheGeometry(hatPts, 36);
  const hp = hatGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const y = hp.getY(i), k = Math.pow(Math.max(0, y) / 0.372, 2.1);
    hp.setX(i, hp.getX(i) + 0.155 * k);
    hp.setZ(i, hp.getZ(i) + 0.045 * k);
  }
  hatGeo.computeVertexNormals();
  addMesh(hat, hatGeo, M.red, 0, 0, 0);
  const brim = addMesh(hat, new THREE.TorusGeometry(0.156, 0.048, 12, 36), M.whiteFur, 0, 0.006, 0);
  brim.rotation.x = Math.PI / 2; brim.scale.set(1, 0.95, 1);
  addMesh(hat, new THREE.SphereGeometry(0.058, 18, 14), M.whiteFur, 0.172, 0.325, 0.048);

  // arms — the +X (screen right) one waves
  function makeArm(sx) {
    const shoulder = new THREE.Group(); shoulder.position.set(sx * 0.222, 0.79, 0.0); g.add(shoulder);
    addMesh(shoulder, new THREE.CapsuleGeometry(0.077, 0.14, 6, 14), M.red, 0, -0.1, 0);
    const forearm = new THREE.Group(); forearm.position.set(0, -0.2, 0); shoulder.add(forearm);
    addMesh(forearm, new THREE.CapsuleGeometry(0.07, 0.12, 6, 14), M.red, 0, -0.085, 0);
    const cuff = addMesh(forearm, new THREE.TorusGeometry(0.064, 0.025, 10, 24), M.whiteFur, 0, -0.16, 0);
    cuff.rotation.x = Math.PI / 2;
    addMesh(forearm, new THREE.SphereGeometry(1, 18, 14), M.skin, 0, -0.225, 0.01).scale.set(0.066, 0.075, 0.064);
    return { shoulder, forearm };
  }
  const leftArm = makeArm(-1);
  leftArm.shoulder.rotation.z = -0.27; leftArm.forearm.rotation.z = -0.16;
  const rightArm = makeArm(1);

  const update = (time, dt) => {
    g.position.y = 0.008 * Math.sin(time * 1.15);
    g.rotation.z = Math.sin(time * 0.7) * 0.008;
    g.rotation.y = 0.12 + Math.sin(time * 0.38) * 0.035;
    // waving arm
    rightArm.shoulder.rotation.z = 2.12 + 0.265 * Math.sin(time * 2.05) + 0.06 * Math.sin(time * 4.1);
    rightArm.shoulder.rotation.x = -0.08 + 0.04 * Math.sin(time * 2.05 + 0.6);
    rightArm.forearm.rotation.z = 0.24 + 0.44 * Math.sin(time * 4.1 + 0.5);
    rightArm.forearm.rotation.x = -0.05 + 0.07 * Math.sin(time * 4.1);
    // left arm carries a little swing
    leftArm.shoulder.rotation.z = -0.27 + 0.045 * Math.sin(time * 1.15 + 1.0);
    leftArm.forearm.rotation.z = -0.16 + 0.05 * Math.sin(time * 1.15 + 0.4);
    // head looks on
    head.rotation.z = Math.sin(time * 0.9 + 0.3) * 0.035 + 0.04;
    head.rotation.y = Math.sin(time * 0.5) * 0.09;
    head.rotation.x = Math.sin(time * 1.1) * 0.02;
  };
  return { group: g, update };
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  SNOWMAN                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */
function buildSnowman(parent, M, rbox) {
  const g = new THREE.Group(); parent.add(g);
  addMesh(g, new THREE.SphereGeometry(0.225, 28, 20), M.snowPure, 0, 0.215, 0).scale.set(1, 0.95, 0.96);
  addMesh(g, new THREE.SphereGeometry(0.165, 26, 18), M.snowPure, 0, 0.515, 0).scale.set(1, 0.96, 0.96);
  addMesh(g, new THREE.SphereGeometry(0.122, 24, 18), M.snowPure, 0, 0.74, 0.005).scale.set(1, 0.97, 0.95);
  // face
  for (const s of [-1, 1]) addMesh(g, new THREE.SphereGeometry(0.02, 12, 10), M.black, s * 0.045, 0.772, 0.108, false, false);
  const nose = addMesh(g, new THREE.ConeGeometry(0.027, 0.145, 12), M.carrot, 0, 0.738, 0.172, false, false);
  nose.rotation.x = Math.PI / 2;
  for (const y of [0.5, 0.42, 0.34]) {
    const r = y > 0.45 ? 0.163 : 0.21;
    addMesh(g, new THREE.SphereGeometry(0.022, 12, 10), M.black, 0, y, Math.sqrt(Math.max(0.001, r * r - 0.03)) - 0.02, false, false);
  }
  // smile of five tiny coals
  for (let i = 0; i < 5; i++) {
    const a = -0.6 + i * 0.3;
    addMesh(g, new THREE.SphereGeometry(0.011, 8, 8), M.black, Math.sin(a) * 0.07, 0.695 - Math.cos(a) * 0.02, 0.112, false, false);
  }
  // scarf
  const scarf = addMesh(g, new THREE.TorusGeometry(0.128, 0.038, 10, 30), M.scarf, 0, 0.623, 0);
  scarf.rotation.x = Math.PI / 2; scarf.scale.set(1, 0.94, 1);
  const tail = addMesh(g, rbox(0.075, 0.23, 0.035, 0.016, 3), M.scarf, 0.1, 0.51, 0.12);
  tail.rotation.z = 0.16; tail.rotation.x = -0.1;
  // hat
  const hatBrim = addMesh(g, new THREE.CylinderGeometry(0.145, 0.15, 0.03, 28), M.black, 0, 0.863, 0.0);
  addMesh(g, new THREE.CylinderGeometry(0.088, 0.094, 0.18, 28), M.black, 0, 0.958, 0.0);
  addMesh(g, new THREE.CylinderGeometry(0.096, 0.097, 0.038, 28), M.scarf, 0, 0.888, 0.0);
  // twig arms
  for (const s of [-1, 1]) {
    const arm = addMesh(g, new THREE.CylinderGeometry(0.012, 0.017, 0.38, 8), M.twig, s * 0.3, 0.535, 0.0);
    arm.rotation.z = s * 1.05; arm.rotation.x = 0.15;
    const fork = addMesh(g, new THREE.CylinderGeometry(0.009, 0.012, 0.14, 7), M.twig, s * 0.38, 0.6, 0.01);
    fork.rotation.z = s * 0.34; fork.rotation.x = 0.2;
  }
  return g;
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  GIFTS                                                                     */
/* ────────────────────────────────────────────────────────────────────────── */
function buildGift(w, h, d, bodyMat, ribMat, rbox) {
  const g = new THREE.Group();
  addMesh(g, rbox(w, h, d, 0.022, 3), bodyMat, 0, h / 2, 0);
  const lid = addMesh(g, rbox(w * 1.07, h * 0.19, d * 1.07, 0.018, 3), bodyMat, 0, h - h * 0.08, 0);
  // ribbons wrapping around
  addMesh(g, rbox(w * 0.17, h * 1.015, d * 1.045, 0.006, 1), ribMat, 0, h / 2, 0);
  addMesh(g, rbox(w * 1.045, h * 1.015, d * 0.17, 0.006, 1), ribMat, 0, h / 2, 0);
  // bow loops
  for (const s of [-1, 1]) {
    const loop = addMesh(g, new THREE.TorusGeometry(w * 0.19, 0.014, 8, 24), ribMat, s * w * 0.17, h + 0.055, 0, false, false);
    loop.rotation.set(Math.PI / 2, 0.35, s * 0.75); loop.scale.set(1, 0.65, 1);
  }
  addMesh(g, new THREE.SphereGeometry(0.025, 10, 8), ribMat, 0, h + 0.045, 0, false, false);
  return g;
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  SMALL PINES (instanced)                                                   */
/* ────────────────────────────────────────────────────────────────────────── */
function buildPines(parent, M, specs, rng) {
  const tiersPerTree = 4;
  const n = specs.length * tiersPerTree;
  const coneGeo = new THREE.ConeGeometry(1, 1, 14, 1);
  const green = new THREE.InstancedMesh(coneGeo, M.pine, n);
  const snow = new THREE.InstancedMesh(coneGeo, M.pineSnow, n);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), M.trunk, specs.length);
  const dummy = new THREE.Object3D();
  let gi = 0, si = 0, ti = 0;
  for (const [x, z, h] of specs) {
    // trunk
    dummy.position.set(x, h * 0.13, z); dummy.rotation.set(0, rng() * 3, 0);
    dummy.scale.set(h * 0.055, h * 0.26, h * 0.055); dummy.updateMatrix(); trunks.setMatrixAt(ti++, dummy.matrix);
    const leanX = (rng() - 0.5) * 0.05, leanZ = (rng() - 0.5) * 0.05;
    for (let k = 0; k < tiersPerTree; k++) {
      const f = k / (tiersPerTree - 1);
      const R = h * 0.31 * (1 - f * 0.63);
      const H = h * 0.46 * (1 - f * 0.22);
      const base = h * 0.17 + k * h * 0.185;
      const cy = base + H / 2;
      dummy.position.set(x + leanX * (k + 1) * 0.4, cy, z + leanZ * (k + 1) * 0.4);
      dummy.rotation.set(0, rng() * 3.0, 0);
      dummy.scale.set(R, H, R); dummy.updateMatrix(); green.setMatrixAt(gi++, dummy.matrix);
      // snow cap sits over the upper part of the tier
      const sR = R * 0.7, sH = H * 0.6;
      dummy.position.set(dummy.position.x, base + H * 0.5 + sH / 2 + 0.015, dummy.position.z);
      dummy.scale.set(sR, sH, sR); dummy.updateMatrix(); snow.setMatrixAt(si++, dummy.matrix);
    }
  }
  green.castShadow = true; green.receiveShadow = true; snow.castShadow = false; snow.receiveShadow = true; trunks.castShadow = true;
  parent.add(trunks, green, snow);
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  FALLING SNOW — CPU physics, GPU points                                    */
/* ────────────────────────────────────────────────────────────────────────── */
class SnowSystem {
  constructor(parent, glowTex, count, cfg) {
    this.count = count; this.cfg = cfg;
    const rng = mulberry32(13579);
    this.pos = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    this.size = new Float32Array(count);
    this.seed = new Float32Array(count);
    this.phase = new Float32Array(count);
    this.alpha = new Float32Array(count);
    this.color = new Float32Array(count * 3);
    this.rest = new Float32Array(count);
    this.storm = 0;
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      this.respawn(i, rng, true);
      this.size[i] = 0.022 + Math.pow(rng(), 2.4) * 0.085;
      this.seed[i] = rng();
      this.phase[i] = rng() * Math.PI * 2;
      this.alpha[i] = 0.55 + rng() * 0.45;
      // cool white with a few warm-gold glints
      const warm = rng() < 0.12;
      if (warm) col.setRGB(1.0, 0.86, 0.62); else col.setRGB(0.82 + rng() * 0.18, 0.9 + rng() * 0.1, 1.0);
      this.color.set([col.r, col.g, col.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3); this.posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(this.seed, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(this.phase, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.color, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.NormalBlending,
      uniforms: { uTime: { value: 0 }, uMap: { value: glowTex }, uHeight: { value: 900 }, uStorm: { value: 0 } },
      vertexShader: /* glsl */`
        attribute float aSize; attribute float aSeed; attribute float aPhase; attribute float aAlpha; attribute vec3 aColor;
        uniform float uTime; uniform float uHeight; uniform float uStorm;
        varying float vTw; varying float vAlpha; varying vec3 vColor;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vTw = 0.72 + 0.28 * sin(uTime * (1.4 + aSeed * 2.2) + aPhase);
          vAlpha = aAlpha;
          vColor = aColor;
          float ps = aSize * (1.0 + 0.5 * uStorm) * projectionMatrix[1][1] * uHeight * 0.5 / max(0.1, -mv.z);
          gl_PointSize = clamp(ps, 1.0, 64.0);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; varying float vTw; varying float vAlpha; varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float core = smoothstep(0.5, 0.04, d);
          vec4 g = texture2D(uMap, gl_PointCoord);
          float a = g.a * (0.35 + 0.65 * core) * vAlpha * vTw;
          gl_FragColor = vec4(vColor * (0.94 + 0.1 * core), a);
        }`,
    });
    this.mesh = new THREE.Points(geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    parent.add(this.mesh);
  }
  respawn(i, rng, initial = false) {
    const cy = this.cfg.snowCenterLocalY, Rb = this.cfg.innerBound;
    const yMin = initial ? 0.045 : 2.6, yMax = initial ? 4.15 : 4.15;
    let x = 0, y = 0, z = 0, tries = 0;
    do {
      const yy = yMin + Math.pow(rng(), initial ? 0.85 : 1.0) * (yMax - yMin);
      const maxR = Math.sqrt(Math.max(0.01, Rb * Rb - (yy - cy) * (yy - cy))) * 0.96;
      const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * maxR;
      x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = yy;
      tries++;
    } while (Math.hypot(x, y - cy, z) > Rb && tries < 12);
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = (rng() - 0.5) * 0.12; this.vel[i * 3 + 1] = -0.1 - rng() * 0.2; this.vel[i * 3 + 2] = (rng() - 0.5) * 0.12;
    this.rest[i] = 0;
  }
  trigger() {
    this.storm = 1;
    const n = this.count, c = this.cfg.snowCenterLocalY;
    for (let i = 0; i < n; i++) {
      const ix = i * 3, x = this.pos[ix], y = this.pos[ix + 1], z = this.pos[ix + 2];
      const len = Math.hypot(x, z) + 0.001;
      const tx = -z / len, tz = x / len, rx = x / len, rz = z / len;
      const r1 = Math.random(), r2 = Math.random(), r3 = Math.random();
      const kick = 3.0 + r1 * 4.2;
      this.vel[ix] += tx * kick + rx * (r2 - 0.35) * 2.8;
      this.vel[ix + 1] += 1.6 + r3 * 3.5 + Math.max(0, 1.0 - y) * 2.0;
      this.vel[ix + 2] += tz * kick + rz * (r2 - 0.35) * 2.8;
      this.rest[i] = 0;
    }
  }
  update(time, dt) {
    const n = this.count, p = this.pos, v = this.vel, Rb = this.cfg.innerBound, cy = this.cfg.snowCenterLocalY;
    const S = this.storm;
    const drag = 1.08 + S * 1.05;
    const dragK = Math.exp(-drag * dt);
    const gravity = 0.5 + S * 0.35;
    const rng = mulberry32(((time * 1000) | 0) + 7); // only used for respawns
    for (let i = 0; i < n; i++) {
      const ix = i * 3;
      let x = p[ix], y = p[ix + 1], z = p[ix + 2];
      const sd = this.seed[i];
      const len = Math.hypot(x, z) + 0.0001;
      const rx = x / len, rz = z / len, tx = -rz, tz = rx;
      // gentle zephyr
      const wind = Math.sin(time * 0.55 + y * 1.7 + sd * 11.0) * 0.15 * (0.6 + 0.4 * S);
      const windZ = Math.cos(time * 0.47 + x * 1.5 + sd * 8.0) * 0.14 * (0.6 + 0.4 * S);
      let ax = wind + tx * 0.06;
      let az = windZ + tz * 0.06;
      let ay = -gravity;
      if (S > 0.001) {
        const swirl = 6.2 + 1.8 * Math.sin(time * 2.1 + sd * 31.0 + y * 1.9);
        const radial = Math.sin(time * 2.7 + sd * 43.0 + y * 2.4) * 3.4;
        const turbY = Math.sin(time * 2.35 + sd * 57.0 + x * 2.2) * 3.6 + 1.9;
        ax += (tx * swirl + rx * radial) * S;
        az += (tz * swirl + rz * radial) * S;
        ay += turbY * S;
      }
      v[ix] = (v[ix] + ax * dt) * dragK;
      v[ix + 1] = (v[ix + 1] + ay * dt) * dragK;
      v[ix + 2] = (v[ix + 2] + az * dt) * dragK;
      x += v[ix] * dt; y += v[ix + 1] * dt; z += v[ix + 2] * dt;
      // floor collision: settle, then gently respawn to keep the fall endless
      if (y < 0.035) {
        y = 0.035; v[ix + 1] = Math.abs(v[ix + 1]) * 0.18; v[ix] *= 0.72; v[ix + 2] *= 0.72;
        this.rest[i] += dt * (0.45 + S * 1.8);
        if (this.rest[i] > 1.25 + sd * 3.2 && S < 0.22) this.respawn(i, rng, false);
      } else if (y > 0.08) {
        this.rest[i] = Math.max(0, this.rest[i] - dt * 0.2);
      }
      // inner glass wall
      let dx = x, dy = y - cy, dz = z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist > Rb) {
        const k = Rb / dist; x *= k; z *= k; y = cy + dy * k;
        const nx = dx / dist, ny = dy / dist, nz = dz / dist;
        const vn = v[ix] * nx + v[ix + 1] * ny + v[ix + 2] * nz;
        if (vn > 0) { v[ix] -= vn * nx * 1.4; v[ix + 1] -= vn * ny * 1.4; v[ix + 2] -= vn * nz * 1.4; }
      }
      p[ix] = x; p[ix + 1] = y; p[ix + 2] = z;
    }
    this.posAttr.needsUpdate = true;
    this.storm = Math.max(0, this.storm - dt * (0.13 + 0.2 * this.storm));
    if (this.storm < 0.004) this.storm = 0;
    this.mat.uniforms.uTime.value = time;
    this.mat.uniforms.uStorm.value = this.storm;
  }
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  CHIMNEY SMOKE                                                             */
/* ────────────────────────────────────────────────────────────────────────── */
class SmokeSystem {
  constructor(parent, smokeTex, origin, count) {
    this.count = count; this.origin = origin;
    const rng = mulberry32(555);
    this.rng = rng;
    this.pos = new Float32Array(count * 3);
    this.size = new Float32Array(count);
    this.alpha = new Float32Array(count);
    this.tint = new Float32Array(count);
    this.seed = new Float32Array(count);
    this.age = new Float32Array(count);
    this.life = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      this.seed[i] = rng(); this.age[i] = rng() * 4; this.life[i] = 2.8 + rng() * 1.8;
      this.tint[i] = rng();
    }
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3); this.posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    geo.setAttribute('aTint', new THREE.BufferAttribute(this.tint, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: smokeTex }, uHeight: { value: 900 }, uPx: { value: 1 } },
      vertexShader: /* glsl */`
        attribute float aSize; attribute float aAlpha; attribute vec3 aTint;
        uniform float uHeight; varying float vA; varying vec3 vTint;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vA = aAlpha; vTint = aTint;
          gl_PointSize = aSize * projectionMatrix[1][1] * uHeight * 0.5 / max(0.1, -mv.z);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; varying float vA; varying vec3 vTint;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(vTint, t.a * vA);
        }`,
    });
    this.mesh = new THREE.Points(geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    parent.add(this.mesh);
    this.update(0, 0.016);
  }
  update(time, dt) {
    const o = this.origin, n = this.count, rng = this.rng;
    for (let i = 0; i < n; i++) {
      this.age[i] += dt;
      if (this.age[i] > this.life[i]) {
        this.age[i] = 0; this.seed[i] = rng(); this.life[i] = 2.8 + rng() * 1.8;
      }
      const u = this.age[i] / this.life[i];
      const sd = this.seed[i];
      const rise = u * 0.78;
      const sway = u * (0.08 + 0.11 * u);
      const x = o.x + Math.sin(sd * 45 + this.age[i] * 1.35) * sway + u * 0.16 + (sd - 0.5) * 0.025;
      const z = o.z + Math.cos(sd * 33 + this.age[i] * 1.1) * sway * 0.8 - u * 0.06;
      const y = o.y + rise;
      this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
      this.size[i] = 0.11 + u * 0.34 + sd * 0.05;
      this.alpha[i] = smooth(Math.min(1, u * 7)) * (1 - smooth((u - 0.35) / 0.65)) * 0.62;
      const warm = (1 - smooth(u * 2.2));
      this.tint[i * 3] = 0.52 + warm * 0.3;
      this.tint[i * 3 + 1] = 0.59 + warm * 0.2;
      this.tint[i * 3 + 2] = 0.72 - warm * 0.08;
    }
    this.posAttr.needsUpdate = true;
    this.mesh.geometry.attributes.aSize.needsUpdate = true;
    this.mesh.geometry.attributes.aAlpha.needsUpdate = true;
    this.mesh.geometry.attributes.aTint.needsUpdate = true;
  }
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  GOLDEN DUST & BACKGROUND BOKEH                                            */
/* ────────────────────────────────────────────────────────────────────────── */
function buildGoldenDust(scene, glowTex, rng) {
  const count = 240;
  const pos = new Float32Array(count * 3), cols = new Float32Array(count * 3), sizes = new Float32Array(count), alphas = new Float32Array(count), seeds = new Float32Array(count), phases = new Float32Array(count);
  const palette = [[1.0, 0.78, 0.42], [1.0, 0.67, 0.3], [1.0, 0.88, 0.65], [0.95, 0.62, 0.28]];
  for (let i = 0; i < count; i++) {
    let x, y, z, tries = 0;
    do {
      x = (rng() - 0.5) * 15; y = 0.4 + rng() * 8.6; z = -6 + rng() * 10.8;
      tries++;
    } while (Math.hypot(x, y - CFG.globeY, z) < 3.6 && tries < 30);
    pos.set([x, y, z], i * 3); cols.set(palette[i % palette.length], i * 3);
    sizes[i] = 0.018 + Math.pow(rng(), 2.0) * 0.075;
    alphas[i] = 0.35 + rng() * 0.55; seeds[i] = rng(); phases[i] = rng() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(cols, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uMap: { value: glowTex }, uHeight: { value: 900 } },
    vertexShader: /* glsl */`
      attribute vec3 aColor; attribute float aSize; attribute float aAlpha; attribute float aSeed; attribute float aPhase;
      uniform float uTime; uniform float uHeight;
      varying vec3 vColor; varying float vA;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.21 + aSeed * 19.0 + position.y * 0.55) * 0.55;
        p.y += sin(uTime * 0.33 + aPhase) * 0.32 + mod(uTime * 0.055 + aSeed, 1.0) * 0.35;
        p.z += cos(uTime * 0.17 + aSeed * 13.0 + position.x * 0.4) * 0.42;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.45 + 0.55 * sin(uTime * (0.7 + aSeed * 1.9) + aPhase);
        vA = aAlpha * (0.35 + 0.65 * tw);
        vColor = aColor;
        gl_PointSize = aSize * (0.7 + 0.45 * tw) * projectionMatrix[1][1] * uHeight * 0.5 / max(0.1, -mv.z);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; varying vec3 vColor; varying float vA;
      void main() {
        vec4 g = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(vColor * (0.85 + 0.5 * g.a), g.a * vA);
      }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
  return { points: pts, mat, update(t) { mat.uniforms.uTime.value = t; } };
}

function buildBokeh(scene, glowTex, rng) {
  const count = 34;
  const pos = new Float32Array(count * 3), cols = new Float32Array(count * 3), sizes = new Float32Array(count), alphas = new Float32Array(count), seeds = new Float32Array(count), phases = new Float32Array(count);
  const palette = [[1.0, 0.66, 0.28], [0.98, 0.78, 0.46], [0.32, 0.54, 1.0], [1.0, 0.87, 0.64], [0.9, 0.58, 0.24]];
  for (let i = 0; i < count; i++) {
    pos.set([(rng() - 0.5) * 22, 1.4 + rng() * 8.4, -9.5 + rng() * 3.2], i * 3);
    cols.set(palette[i % palette.length], i * 3);
    sizes[i] = 0.28 + Math.pow(rng(), 1.6) * 0.95; alphas[i] = 0.055 + rng() * 0.115; seeds[i] = rng(); phases[i] = rng() * 6.28;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(cols, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uMap: { value: glowTex }, uHeight: { value: 900 } },
    vertexShader: /* glsl */`
      attribute vec3 aColor; attribute float aSize; attribute float aAlpha; attribute float aSeed; attribute float aPhase;
      uniform float uTime; uniform float uHeight; varying vec3 vColor; varying float vA;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.11 + aSeed * 23.0) * 1.1;
        p.y += sin(uTime * 0.17 + aPhase) * 0.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vA = aAlpha * (0.7 + 0.3 * sin(uTime * 0.5 + aSeed * 12.0));
        vColor = aColor;
        gl_PointSize = min(320.0, aSize * projectionMatrix[1][1] * uHeight * 0.5 / max(0.1, -mv.z));
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; varying vec3 vColor; varying float vA;
      void main() {
        vec4 g = texture2D(uMap, gl_PointCoord);
        float a = smoothstep(0.5, 0.24, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vColor, a * vA * (0.55 + 0.45 * g.a));
      }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = -1; scene.add(pts);
  return { points: pts, mat, update(t) { mat.uniforms.uTime.value = t; } };
}
