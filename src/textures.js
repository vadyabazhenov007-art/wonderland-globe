import * as THREE from 'three';

/* ── Deterministic randomness & tileable value noise ─────────────────────── */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smooth(t) { return t * t * (3 - 2 * t); }

function valueNoiseField(size, cells, seed) {
  const rng = mulberry32(seed);
  const grid = new Float32Array(cells * cells);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells, y0 = Math.floor(fy), ty = smooth(fy - y0);
    const ya = ((y0 % cells) + cells) % cells, yb = (ya + 1) % cells;
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells, x0 = Math.floor(fx), tx = smooth(fx - x0);
      const xa = ((x0 % cells) + cells) % cells, xb = (xa + 1) % cells;
      const a = grid[ya * cells + xa], b = grid[ya * cells + xb];
      const c = grid[yb * cells + xa], d = grid[yb * cells + xb];
      out[y * size + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    }
  }
  return out;
}

function fbmField(size, seed, baseCells = 4, octaves = 5, gain = 0.5) {
  const out = new Float32Array(size * size);
  let amp = 1, total = 0, cells = baseCells;
  for (let o = 0; o < octaves; o++) {
    const f = valueNoiseField(size, cells, seed + o * 131);
    for (let i = 0; i < out.length; i++) out[i] += f[i] * amp;
    total += amp; amp *= gain; cells *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function fieldToCanvas(field, size, map) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < field.length; i++) {
    const [r, g, b] = map(field[i], i);
    img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/* ── Snow relief (bump map) ──────────────────────────────────────────────── */
export function makeSnowBumpTexture(renderer) {
  const S = 512;
  const f = fbmField(S, 90210, 5, 5, 0.52);
  const fine = fbmField(S, 1337, 48, 2, 0.5);
  const canvas = fieldToCanvas(f, S, (v, i) => {
    const n = Math.max(0, Math.min(255, 128 + (v - 0.5) * 240 + (fine[i] - 0.5) * 46));
    return [n, n, n];
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/* ── Turned walnut wood for the pedestal ─────────────────────────────────── */
export function makeWoodTexture(renderer) {
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rng = mulberry32(4242);
  const base = ctx.createLinearGradient(0, 0, W, 0);
  base.addColorStop(0, '#3b2014'); base.addColorStop(.22, '#5a3220'); base.addColorStop(.46, '#452617');
  base.addColorStop(.68, '#613823'); base.addColorStop(.86, '#4a2919'); base.addColorStop(1, '#3b2014');
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
  // broad tonal clouds, wrapping horizontally
  for (let i = 0; i < 70; i++) {
    const x = rng() * W, y = rng() * H, w = 60 + rng() * 240, h = 20 + rng() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w);
    const light = rng() > .48;
    g.addColorStop(0, light ? 'rgba(160,102,60,0.14)' : 'rgba(18,8,5,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, h / w); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, w, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // long flowing grain lines
  ctx.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x0 = rng() * W, y0 = rng() * H;
    const amp = 4 + rng() * 16, len = 160 + rng() * 420, freq = .006 + rng() * .014;
    const light = rng() > .5;
    ctx.strokeStyle = light ? `rgba(178,118,72,${.045 + rng() * .11})` : `rgba(16,7,4,${.06 + rng() * .16})`;
    ctx.lineWidth = .6 + rng() * 1.7;
    ctx.beginPath();
    for (let x = -20; x <= len; x += 6) {
      const y = y0 + Math.sin(x * freq + i * 1.7) * amp + Math.sin(x * freq * 3.1 + i) * amp * .24;
      if (x === -20) ctx.moveTo(x0 + x, y); else ctx.lineTo(x0 + x, y);
    }
    ctx.stroke();
  }
  // knots
  for (let k = 0; k < 3; k++) {
    const kx = 180 + rng() * (W - 360), ky = 90 + rng() * (H - 180), R = 16 + rng() * 16;
    for (let r = R * 2.6; r > 2; r -= 3.5) {
      ctx.strokeStyle = `rgba(24,10,6,${.08 + (1 - r / (R * 2.6)) * .2})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(kx, ky, r * .55, r, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,9,5,0.6)'; ctx.beginPath(); ctx.ellipse(kx, ky, R * .34, R * .58, 0, 0, Math.PI * 2); ctx.fill();
  }
  // satin varnish sheen highlights
  const sheen = ctx.createLinearGradient(0, 0, 0, H);
  sheen.addColorStop(0, 'rgba(255,214,160,0.10)'); sheen.addColorStop(.25, 'rgba(255,214,160,0)');
  sheen.addColorStop(.8, 'rgba(0,0,0,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = sheen; ctx.fillRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/* ── Soft radial glow (for sprites & halo points) ────────────────────────── */
export function makeGlowTexture(renderer, icy = false) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  if (icy) {
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.16, 'rgba(235,246,255,.95)');
    g.addColorStop(.42, 'rgba(185,220,255,.40)'); g.addColorStop(.72, 'rgba(130,180,255,.10)'); g.addColorStop(1, 'rgba(100,150,255,0)');
  } else {
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(255,246,224,.92)');
    g.addColorStop(.46, 'rgba(255,214,150,.38)'); g.addColorStop(.75, 'rgba(255,190,110,.08)'); g.addColorStop(1, 'rgba(255,180,90,0)');
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

/* ── Billowing chimney smoke sprite ──────────────────────────────────────── */
export function makeSmokeTexture(renderer) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const rng = mulberry32(77);
  ctx.clearRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2, rr = Math.pow(rng(), .65) * S * .25;
    const x = S / 2 + Math.cos(a) * rr, y = S / 2 + Math.sin(a) * rr * .9;
    const rad = S * (.08 + rng() * .16);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(255,255,255,${.10 + rng() * .12})`);
    g.addColorStop(.55, `rgba(245,247,255,${.05 + rng() * .06})`);
    g.addColorStop(1, 'rgba(240,245,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ── Warm cottage window pane ────────────────────────────────────────────── */
export function makeWindowTexture(renderer) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S * .48, S * .42, 6, S * .5, S * .5, S * .72);
  g.addColorStop(0, '#fff3cf'); g.addColorStop(.28, '#ffd58a'); g.addColorStop(.62, '#f6a34a'); g.addColorStop(1, '#b95c22');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  // warm interior bokeh: a little tree and lantern silhouettes
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = 'rgba(255,244,205,.6)';
  ctx.beginPath(); ctx.arc(S * .68, S * .34, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(97,36,10,.5)';
  ctx.beginPath(); ctx.moveTo(S * .28, S * .76); ctx.lineTo(S * .4, S * .38); ctx.lineTo(S * .52, S * .76); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(70,28,12,.55)';
  ctx.beginPath(); ctx.moveTo(S * .69, S * .78); ctx.lineTo(S * .73, S * .56); ctx.lineTo(S * .77, S * .78); ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  // soft edge vignette like old leaded glass
  const v = ctx.createRadialGradient(S / 2, S / 2, S * .25, S / 2, S / 2, S * .72);
  v.addColorStop(0, 'rgba(80,30,5,0)'); v.addColorStop(1, 'rgba(70,25,5,.6)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ── Engraved brass plaque for the pedestal ──────────────────────────────── */
export function makePlaqueTexture(renderer) {
  const W = 1024, H = 280, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#8c682f'); g.addColorStop(.24, '#e4c17b'); g.addColorStop(.5, '#b58a45'); g.addColorStop(.78, '#efd493'); g.addColorStop(1, '#8e692f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // brushed micro-lines
  const rng = mulberry32(99);
  for (let i = 0; i < 240; i++) {
    ctx.strokeStyle = `rgba(${rng() > .5 ? '255,240,200' : '50,30,8'},${.03 + rng() * .05})`;
    ctx.beginPath(); const y = rng() * H; ctx.moveTo(0, y); ctx.lineTo(W, y + (rng() - .5) * 5); ctx.stroke();
  }
  // inset dark enamel panel
  const pad = 20;
  ctx.fillStyle = 'rgba(11,20,38,0.93)';
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(245,220,165,.66)'; ctx.lineWidth = 2.2;
  roundRect(ctx, pad + 9, pad + 9, W - pad * 2 - 18, H - pad * 2 - 18, 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(245,220,165,.22)'; ctx.lineWidth = 1;
  roundRect(ctx, pad + 16, pad + 16, W - pad * 2 - 32, H - pad * 2 - 32, 9); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2d79f';
  ctx.font = '500 66px "Cormorant Garamond", Georgia, serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
  ctx.fillText("SANTA'S WONDERLAND", W / 2 + 3, H * .43);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '7px';
  ctx.fillStyle = 'rgba(231,204,152,.82)';
  ctx.font = '500 21px "Manrope", Arial, sans-serif';
  ctx.fillText('THE NORTH POLE EDITION  ·  MMXXVI', W / 2 + 3, H * .69);
  // tiny stars flanking the subtitle
  for (const sx of [W * .16, W * .84]) {
    ctx.fillStyle = '#ecd196'; drawStar(ctx, sx, H * .43, 13, 5, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawStar(ctx, cx, cy, outer, inner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner, a = -Math.PI / 2 + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
}
