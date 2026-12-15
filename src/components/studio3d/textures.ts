import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralStudioTextures {
  deskColor: THREE.CanvasTexture;
  deskBump: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
  deskMatColor: THREE.CanvasTexture;
  monitorScreen: THREE.CanvasTexture;
  laptopScreen: THREE.CanvasTexture;
  phoneScreen: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createStudioTextures(maxAnisotropy: number): ProceduralStudioTextures {
  const anisotropy = Math.max(1, Math.min(8, maxAnisotropy || 1));

  // 1. Dark Smoked Walnut / Matte Graphite Desk Wood Grain
  const [deskCanvas, dCtx] = createCanvas(512, 512);
  dCtx.fillStyle = '#191716';
  dCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.045) * 8 + Math.cos(y * 0.14) * 3;
    const tone = 22 + Math.floor((Math.sin(y * 0.09 + wave * 0.1) + 1) * 7);
    dCtx.fillStyle = `rgb(${tone + 5}, ${tone + 2}, ${tone})`;
    dCtx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 240; i++) {
    const y = (i * 19) % 512;
    const x = (i * 73) % 512;
    const len = 80 + ((i * 37) % 180);
    dCtx.strokeStyle = i % 2 === 0 ? 'rgba(214, 178, 124, 0.035)' : 'rgba(0, 0, 0, 0.22)';
    dCtx.lineWidth = 1;
    dCtx.beginPath();
    dCtx.moveTo(x, y);
    dCtx.bezierCurveTo(x + len * 0.3, y + 2, x + len * 0.7, y - 2, x + len, y);
    dCtx.stroke();
  }
  const deskColor = finalizeColorTexture(deskCanvas, anisotropy, 2, 1);

  // Desk micro-bump map
  const [deskBumpCanvas, dbCtx] = createCanvas(256, 256);
  dbCtx.fillStyle = '#808080';
  dbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 118 + Math.floor(Math.sin(y * 0.22) * 14);
    dbCtx.fillStyle = `rgb(${v},${v},${v})`;
    dbCtx.fillRect(0, y, 256, 1);
  }
  const deskBump = finalizeDataTexture(deskBumpCanvas, anisotropy, 2, 1);

  // 2. Anisotropic Brushed Metal Bump Map
  const [brushCanvas, bCtx] = createCanvas(256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 112 + ((y * 17) % 32);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(0, y, 256, 1);
  }
  const brushedBump = finalizeDataTexture(brushCanvas, anisotropy, 2, 2);

  // 3. Stitched Graphite Desk Mat Texture
  const [matCanvas, mCtx] = createCanvas(512, 256);
  mCtx.fillStyle = '#121318';
  mCtx.fillRect(0, 0, 512, 256);
  mCtx.fillStyle = 'rgba(255,255,255,0.02)';
  for (let x = 0; x < 512; x += 4) {
    for (let y = 0; y < 256; y += 4) {
      if ((x + y) % 8 === 0) mCtx.fillRect(x, y, 1, 1);
    }
  }
  // Subtle stitched border
  mCtx.strokeStyle = 'rgba(214, 178, 124, 0.32)';
  mCtx.lineWidth = 2;
  mCtx.setLineDash([6, 4]);
  mCtx.strokeRect(10, 10, 492, 236);
  mCtx.setLineDash([]);
  // Subtle Drishya mark bottom-right corner of mat
  mCtx.fillStyle = 'rgba(201, 205, 214, 0.38)';
  mCtx.font = '600 12px sans-serif';
  mCtx.fillText('DRISHYA STUDIO', 385, 230);
  const deskMatColor = finalizeColorTexture(matCanvas, anisotropy);

  // 4. Main Monitor Screen Texture (Pro Editing Workstation Preview)
  const [monCanvas, monCtx] = createCanvas(1024, 576);
  // Deep slate UI background
  const monBg = monCtx.createLinearGradient(0, 0, 0, 576);
  monBg.addColorStop(0, '#0D0E13');
  monBg.addColorStop(1, '#08090C');
  monCtx.fillStyle = monBg;
  monCtx.fillRect(0, 0, 1024, 576);

  // Top macOS/Pro toolbar
  monCtx.fillStyle = '#15171F';
  monCtx.fillRect(0, 0, 1024, 34);
  monCtx.fillStyle = '#D6B27C';
  monCtx.font = '700 13px sans-serif';
  monCtx.fillText('DRISHYA VIRTUAL STUDIO OS', 22, 22);
  monCtx.fillStyle = '#8A90A0';
  monCtx.font = '500 11px monospace';
  monCtx.fillText('4K PRO-RES  |  REC.709  |  24.00 FPS', 760, 22);

  // Left Bin / App Launcher Dock
  monCtx.fillStyle = '#111319';
  monCtx.fillRect(16, 48, 210, 310);
  monCtx.strokeStyle = 'rgba(255,255,255,0.08)';
  monCtx.strokeRect(16, 48, 210, 310);
  monCtx.fillStyle = '#C9CDD6';
  monCtx.font = '700 11px monospace';
  monCtx.fillText('CREATIVE SUITE', 32, 74);

  const suiteBadges = [
    ['Ae', 'After Effects', '#9FA8DA'],
    ['Pr', 'Premiere Pro', '#B6A8D9'],
    ['DR', 'DaVinci Resolve', '#D6B27C'],
    ['Ps', 'Photoshop', '#8FAFD6'],
    ['Lr', 'Lightroom', '#A7C4DA'],
    ['CC', 'CapCut Pro', '#C9CDD6'],
  ];
  suiteBadges.forEach(([code, name, color], idx) => {
    const y = 94 + idx * 42;
    monCtx.fillStyle = '#191C25';
    monCtx.fillRect(28, y, 186, 32);
    monCtx.fillStyle = color;
    monCtx.fillRect(34, y + 5, 24, 22);
    monCtx.fillStyle = '#0B0C10';
    monCtx.font = '800 11px sans-serif';
    monCtx.fillText(code, 38, y + 20);
    monCtx.fillStyle = '#E5E7EB';
    monCtx.font = '600 12px sans-serif';
    monCtx.fillText(name, 68, y + 20);
  });

  // Center Cinema Program Monitor Frame
  monCtx.fillStyle = '#07080B';
  monCtx.fillRect(242, 48, 520, 310);
  monCtx.strokeStyle = 'rgba(214, 178, 124, 0.25)';
  monCtx.strokeRect(242, 48, 520, 310);
  // Cinematic letterboxed frame art inside viewer
  const frameGrad = monCtx.createLinearGradient(258, 76, 746, 330);
  frameGrad.addColorStop(0, '#1B1F2A');
  frameGrad.addColorStop(0.55, '#2A231E');
  frameGrad.addColorStop(1, '#12151E');
  monCtx.fillStyle = frameGrad;
  monCtx.fillRect(258, 76, 488, 254);
  // Horizon glow accent inside frame
  const horizonGlow = monCtx.createRadialGradient(502, 210, 12, 502, 210, 190);
  horizonGlow.addColorStop(0, 'rgba(214, 178, 124, 0.42)');
  horizonGlow.addColorStop(1, 'rgba(214, 178, 124, 0)');
  monCtx.fillStyle = horizonGlow;
  monCtx.fillRect(258, 76, 488, 254);

  // Subtle rule-of-thirds & center reticle
  monCtx.strokeStyle = 'rgba(255,255,255,0.08)';
  monCtx.lineWidth = 1;
  monCtx.strokeRect(420, 76, 164, 254);
  monCtx.fillStyle = '#F3F4F6';
  monCtx.font = '700 22px sans-serif';
  monCtx.fillText('DRISHYA STUDIO', 402, 196);
  monCtx.fillStyle = '#D6B27C';
  monCtx.font = '600 12px monospace';
  monCtx.fillText('CLICK MONITOR TO LAUNCH WORKSPACE', 376, 224);

  // Right Color Scopes / Inspector
  monCtx.fillStyle = '#111319';
  monCtx.fillRect(778, 48, 230, 310);
  monCtx.strokeStyle = 'rgba(255,255,255,0.08)';
  monCtx.strokeRect(778, 48, 230, 310);
  monCtx.fillStyle = '#C9CDD6';
  monCtx.font = '700 11px monospace';
  monCtx.fillText('COLOR WHEELS & SCOPES', 794, 74);

  // Three color wheels
  [828, 893, 958].forEach((cx, idx) => {
    monCtx.strokeStyle = idx === 1 ? '#D6B27C' : 'rgba(201, 205, 214, 0.35)';
    monCtx.lineWidth = 2;
    monCtx.beginPath();
    monCtx.arc(cx, 134, 24, 0, Math.PI * 2);
    monCtx.stroke();
    monCtx.fillStyle = '#D6B27C';
    monCtx.beginPath();
    monCtx.arc(cx + (idx - 1) * 5, 132, 3, 0, Math.PI * 2);
    monCtx.fill();
  });

  // Waveform lines
  monCtx.strokeStyle = 'rgba(214, 178, 124, 0.65)';
  monCtx.lineWidth = 1.5;
  monCtx.beginPath();
  for (let x = 794; x <= 992; x += 6) {
    const wy = 265 - Math.sin((x - 794) * 0.05) * 28 - Math.cos((x - 794) * 0.13) * 14;
    if (x === 794) monCtx.moveTo(x, wy);
    else monCtx.lineTo(x, wy);
  }
  monCtx.stroke();

  // Bottom Multi-track Timeline
  monCtx.fillStyle = '#101218';
  monCtx.fillRect(16, 372, 992, 184);
  monCtx.strokeStyle = 'rgba(255,255,255,0.08)';
  monCtx.strokeRect(16, 372, 992, 184);

  const trackBars = [
    { y: 394, label: 'V3 FX', color: '#8FAFD6', segs: [[140, 210], [420, 260], [740, 180]] },
    { y: 432, label: 'V2 GRADE', color: '#D6B27C', segs: [[110, 480], [610, 320]] },
    { y: 470, label: 'V1 MASTER', color: '#5A6275', segs: [[110, 840]] },
    { y: 508, label: 'A1 SCORE', color: '#789C8A', segs: [[110, 840]] },
  ];
  trackBars.forEach((tr) => {
    monCtx.fillStyle = '#8A90A0';
    monCtx.font = '600 10px monospace';
    monCtx.fillText(tr.label, 28, tr.y + 16);
    monCtx.fillStyle = '#181B23';
    monCtx.fillRect(102, tr.y, 888, 24);
    tr.segs.forEach(([sx, sw]) => {
      monCtx.fillStyle = tr.color;
      monCtx.fillRect(sx, tr.y + 2, sw, 20);
    });
  });

  // Playhead vertical line
  monCtx.strokeStyle = '#D6B27C';
  monCtx.lineWidth = 2;
  monCtx.beginPath();
  monCtx.moveTo(490, 372);
  monCtx.lineTo(490, 556);
  monCtx.stroke();

  const monitorScreen = finalizeColorTexture(monCanvas, anisotropy);

  // 5. Laptop Secondary Reference Screen Texture
  const [lapCanvas, lCtx] = createCanvas(768, 480);
  lCtx.fillStyle = '#0D0E14';
  lCtx.fillRect(0, 0, 768, 480);
  lCtx.fillStyle = '#151821';
  lCtx.fillRect(0, 0, 768, 32);
  lCtx.fillStyle = '#C9CDD6';
  lCtx.font = '700 12px monospace';
  lCtx.fillText('COLOR & COMPOSITING NODE GRAPH', 20, 20);
  // Draw clean node tree boxes & Bezier cables
  const nodes = [
    [70, 120, 'RAW INGEST'],
    [250, 95, 'CST LOG->709'],
    [250, 225, 'DENOISE / MASK'],
    [450, 150, 'PRIMARY GRADE'],
    [620, 150, '4K MASTER'],
  ] as const;
  lCtx.strokeStyle = 'rgba(214, 178, 124, 0.65)';
  lCtx.lineWidth = 2.5;
  lCtx.beginPath();
  lCtx.moveTo(185, 145);
  lCtx.lineTo(250, 120);
  lCtx.moveTo(185, 145);
  lCtx.lineTo(250, 250);
  lCtx.moveTo(375, 120);
  lCtx.lineTo(450, 175);
  lCtx.moveTo(375, 250);
  lCtx.lineTo(450, 175);
  lCtx.moveTo(575, 175);
  lCtx.lineTo(620, 175);
  lCtx.stroke();
  nodes.forEach(([nx, ny, label]) => {
    lCtx.fillStyle = '#181B24';
    lCtx.fillRect(nx, ny, 124, 52);
    lCtx.strokeStyle = 'rgba(201, 205, 214, 0.35)';
    lCtx.lineWidth = 1.5;
    lCtx.strokeRect(nx, ny, 124, 52);
    lCtx.fillStyle = '#E5E7EB';
    lCtx.font = '600 10px monospace';
    lCtx.fillText(label, nx + 10, ny + 30);
  });
  // Bottom studio brief bars
  lCtx.fillStyle = '#13161F';
  lCtx.fillRect(40, 325, 688, 120);
  lCtx.fillStyle = '#D6B27C';
  lCtx.font = '700 13px sans-serif';
  lCtx.fillText('DRISHYA STUDIO — PORTABLE COLOR & EDIT DECK', 64, 365);
  lCtx.fillStyle = '#9AA0B8';
  lCtx.font = '500 12px sans-serif';
  lCtx.fillText('Click laptop to open Portable Suite  •  Click monitor for Desktop', 64, 398);
  const laptopScreen = finalizeColorTexture(lapCanvas, anisotropy);

  // 6. Smartphone Screen Texture
  const [phCanvas, pCtx] = createCanvas(360, 720);
  const phBg = pCtx.createLinearGradient(0, 0, 0, 720);
  phBg.addColorStop(0, '#14161D');
  phBg.addColorStop(1, '#090A0E');
  pCtx.fillStyle = phBg;
  pCtx.fillRect(0, 0, 360, 720);
  // Dynamic island pill
  pCtx.fillStyle = '#050507';
  pCtx.beginPath();
  pCtx.roundRect(126, 22, 108, 24, 12);
  pCtx.fill();

  pCtx.fillStyle = '#F3F4F6';
  pCtx.font = '700 20px sans-serif';
  pCtx.fillText('MOBILE STUDIO', 96, 110);
  pCtx.fillStyle = '#D6B27C';
  pCtx.font = '600 11px monospace';
  pCtx.fillText('TAP TO OPEN PHONE APPS', 92, 134);

  const mobileIcons = [
    ['Snapseed', '#93C5A3', 48, 185],
    ['PicsArt', '#D1A6C7', 194, 185],
    ['Lightroom', '#A7C4DA', 48, 345],
    ['CapCut', '#C9CDD6', 194, 345],
  ] as const;
  mobileIcons.forEach(([label, color, ix, iy]) => {
    pCtx.fillStyle = '#1D202A';
    pCtx.beginPath();
    pCtx.roundRect(ix, iy, 118, 118, 26);
    pCtx.fill();
    pCtx.strokeStyle = 'rgba(255,255,255,0.12)';
    pCtx.lineWidth = 2;
    pCtx.stroke();
    pCtx.fillStyle = color;
    pCtx.beginPath();
    pCtx.roundRect(ix + 29, iy + 22, 60, 48, 12);
    pCtx.fill();
    pCtx.fillStyle = '#F3F4F6';
    pCtx.font = '600 14px sans-serif';
    pCtx.fillText(label, ix + 24, iy + 96);
  });

  pCtx.fillStyle = '#1B1D25';
  pCtx.beginPath();
  pCtx.roundRect(42, 520, 276, 94, 20);
  pCtx.fill();
  pCtx.fillStyle = '#D6B27C';
  pCtx.font = '700 13px sans-serif';
  pCtx.fillText('REELS & PHOTO RETOUCH', 86, 560);
  pCtx.fillStyle = '#9AA0B8';
  pCtx.font = '500 12px sans-serif';
  pCtx.fillText('Book mobile workflow directly', 84, 586);
  const phoneScreen = finalizeColorTexture(phCanvas, anisotropy);

  // 7. Radial Contact Shadow Disc Texture
  const [shadCanvas, sCtx] = createCanvas(256, 256);
  const rad = sCtx.createRadialGradient(128, 128, 14, 128, 128, 124);
  rad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  rad.addColorStop(0.55, 'rgba(0, 0, 0, 0.38)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);
  contactShadow.needsUpdate = true;

  return {
    deskColor,
    deskBump,
    brushedBump,
    deskMatColor,
    monitorScreen,
    laptopScreen,
    phoneScreen,
    contactShadow,
    dispose: () => {
      deskColor.dispose();
      deskBump.dispose();
      brushedBump.dispose();
      deskMatColor.dispose();
      monitorScreen.dispose();
      laptopScreen.dispose();
      phoneScreen.dispose();
      contactShadow.dispose();
    },
  };
}
