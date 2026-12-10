import * as THREE from 'three';

export interface ProceduralTextureSet {
  oakColor: THREE.CanvasTexture;
  oakNormal: THREE.CanvasTexture;
  oakRoughness: THREE.CanvasTexture;
  ceilingColor: THREE.CanvasTexture;
  ceilingNormal: THREE.CanvasTexture;
  accentWallColor: THREE.CanvasTexture;
  wijWestLogo: THREE.CanvasTexture;
  standeeBanner: THREE.CanvasTexture;
  posterSamenSterker: THREE.CanvasTexture;
  posterDichtbij: THREE.CanvasTexture;
  welcomeMat: THREE.CanvasTexture;
  juteRugColor: THREE.CanvasTexture;
  juteRugNormal: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  mallFloorColor: THREE.CanvasTexture;
  mallFloorRoughness: THREE.CanvasTexture;
  monitorScreen: THREE.CanvasTexture;
  restroomTile: THREE.CanvasTexture;
  vestibuleTile: THREE.CanvasTexture;
  brochure: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  chipboardColor: THREE.CanvasTexture;
  chipboardNormal: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context');
  return [canvas, ctx];
}

// Deterministic pseudo-random helper so textures are repeatable & crisp
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isSRGB: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function drawWijWestGraphic(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  transparentBg: boolean
) {
  if (!transparentBg) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, width, height);
  }
  ctx.save();
  ctx.translate(x, y);
  const sx = width / 1000;
  const sy = height / 360;
  ctx.scale(sx, sy);

  // Pastel geometric backing blocks matching WWD261126__1__1e3f253f.png
  // 1. Yellow trapezoid behind first W
  ctx.fillStyle = '#F7EB97';
  ctx.beginPath();
  ctx.moveTo(42, 72);
  ctx.lineTo(245, 72);
  ctx.lineTo(212, 232);
  ctx.lineTo(74, 232);
  ctx.closePath();
  ctx.fill();

  // 2. Coral pink block behind I
  ctx.fillStyle = '#F0AAA6';
  ctx.fillRect(242, 72, 74, 160);

  // 3. Lavender block behind J
  ctx.fillStyle = '#ACA5D4';
  ctx.fillRect(320, 42, 74, 154);

  // 4. Rose pink trapezoid behind second W
  ctx.fillStyle = '#EEA4C4';
  ctx.beginPath();
  ctx.moveTo(436, 60);
  ctx.lineTo(638, 60);
  ctx.lineTo(605, 220);
  ctx.lineTo(468, 220);
  ctx.closePath();
  ctx.fill();

  // 5. Sky blue striped block behind E
  ctx.fillStyle = '#BCE2FA';
  ctx.fillRect(646, 60, 96, 162);

  // 6. Sage green block behind S
  ctx.fillStyle = '#C9DAB1';
  ctx.fillRect(748, 102, 86, 152);

  // 7. Warm peach block behind T
  ctx.fillStyle = '#F7BA81';
  ctx.fillRect(840, 82, 114, 178);

  // Crisp bold geometric black lettering
  ctx.fillStyle = '#111214';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // W1
  ctx.beginPath();
  ctx.moveTo(64, 128);
  ctx.lineTo(94, 212);
  ctx.lineTo(118, 212);
  ctx.lineTo(144, 134);
  ctx.lineTo(170, 212);
  ctx.lineTo(194, 212);
  ctx.lineTo(228, 72);
  ctx.lineTo(196, 72);
  ctx.lineTo(176, 160);
  ctx.lineTo(154, 92);
  ctx.lineTo(132, 92);
  ctx.lineTo(110, 160);
  ctx.lineTo(92, 114);
  ctx.closePath();
  ctx.fill();

  // I
  ctx.fillRect(262, 72, 34, 144);

  // J
  ctx.beginPath();
  ctx.moveTo(356, 42);
  ctx.lineTo(392, 42);
  ctx.lineTo(392, 148);
  ctx.quadraticCurveTo(392, 198, 342, 198);
  ctx.lineTo(320, 198);
  ctx.lineTo(320, 166);
  ctx.lineTo(338, 166);
  ctx.quadraticCurveTo(356, 166, 356, 146);
  ctx.closePath();
  ctx.fill();

  // W2
  ctx.beginPath();
  ctx.moveTo(458, 116);
  ctx.lineTo(486, 200);
  ctx.lineTo(510, 200);
  ctx.lineTo(536, 122);
  ctx.lineTo(562, 200);
  ctx.lineTo(586, 200);
  ctx.lineTo(620, 60);
  ctx.lineTo(588, 60);
  ctx.lineTo(568, 148);
  ctx.lineTo(546, 80);
  ctx.lineTo(524, 80);
  ctx.lineTo(502, 148);
  ctx.lineTo(484, 102);
  ctx.closePath();
  ctx.fill();

  // E (3 black bars on sky blue)
  ctx.fillRect(646, 60, 96, 32);
  ctx.fillRect(646, 125, 86, 30);
  ctx.fillRect(646, 190, 96, 32);

  // S (bold geometric)
  ctx.font = '800 185px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('S', 736, 260);

  // T (top black bar + vertical stem)
  ctx.fillRect(840, 82, 114, 34);
  ctx.fillRect(880, 132, 34, 112);

  // Subtitle: GELIJKE KANSEN IN DELFT
  ctx.font = '600 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#141517';
  ctx.textAlign = 'center';
  ctx.fillText('GELIJKE KANSEN IN DELFT', 506, 312);

  ctx.restore();
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const created: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    created.push(t);
    return t;
  };

  // 1. Warm Oak Laminate Flooring (Albedo + Normal + Roughness)
  const oakSize = 1024;
  const [oakC, oakCtx] = makeCanvas(oakSize, oakSize);
  const [oakNC, oakNCtx] = makeCanvas(oakSize, oakSize);
  const [oakRC, oakRCtx] = makeCanvas(oakSize, oakSize);

  const rand = mulberry32(4207);
  const rows = 8;
  const cols = 2;
  const plankH = oakSize / rows;
  const plankW = oakSize / cols;

  // Base normal neutral
  oakNCtx.fillStyle = 'rgb(128,128,255)';
  oakNCtx.fillRect(0, 0, oakSize, oakSize);
  oakRCtx.fillStyle = 'rgb(112,112,112)';
  oakRCtx.fillRect(0, 0, oakSize, oakSize);

  for (let r = 0; r < rows; r++) {
    const rowOffset = (r % 2) * (plankW * 0.5) + (r % 3) * 90;
    for (let c = -1; c <= cols; c++) {
      const px = c * plankW + rowOffset;
      const py = r * plankH;

      const baseHue = 31 + (rand() - 0.5) * 4;
      const baseSat = 46 + (rand() - 0.5) * 8;
      const baseLight = 61 + (rand() - 0.5) * 9;
      oakCtx.fillStyle = `hsl(${baseHue}, ${baseSat}%, ${baseLight}%)`;
      oakCtx.fillRect(px, py, plankW, plankH);

      const roughVal = Math.round(98 + rand() * 34); // ~0.38 - 0.51
      oakRCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      oakRCtx.fillRect(px, py, plankW, plankH);

      // Longitudinal oak grain fibers
      for (let g = 0; g < 44; g++) {
        const gy = py + rand() * plankH;
        const gh = 1 + rand() * 2.5;
        const dark = rand() > 0.45;
        oakCtx.fillStyle = dark
          ? `rgba(118, 76, 38, ${0.06 + rand() * 0.1})`
          : `rgba(245, 214, 174, ${0.05 + rand() * 0.08})`;
        oakCtx.fillRect(px, gy, plankW, gh);

        // Subtle grain bump in normal map
        oakNCtx.fillStyle = dark ? 'rgb(128, 122, 255)' : 'rgb(128, 134, 255)';
        oakNCtx.fillRect(px, gy, plankW, 1);
      }

      // Occasional subtle knot
      if (rand() > 0.62) {
        const kx = px + 60 + rand() * (plankW - 120);
        const ky = py + 24 + rand() * (plankH - 48);
        const grad = oakCtx.createRadialGradient(kx, ky, 1, kx, ky, 14);
        grad.addColorStop(0, 'rgba(92, 56, 24, 0.35)');
        grad.addColorStop(0.5, 'rgba(110, 68, 30, 0.14)');
        grad.addColorStop(1, 'rgba(110, 68, 30, 0)');
        oakCtx.fillStyle = grad;
        oakCtx.beginPath();
        oakCtx.ellipse(kx, ky, 16, 7, 0, 0, Math.PI * 2);
        oakCtx.fill();
      }

      // Plank seams (dark micro-bevel)
      oakCtx.fillStyle = 'rgba(72, 46, 22, 0.52)';
      oakCtx.fillRect(px, py, plankW, 2);
      oakCtx.fillRect(px, py, 2, plankH);

      // Normal map seam bevel
      oakNCtx.fillStyle = 'rgb(128, 86, 240)';
      oakNCtx.fillRect(px, py, plankW, 3);
      oakNCtx.fillStyle = 'rgb(86, 128, 240)';
      oakNCtx.fillRect(px, py, 3, plankH);

      oakRCtx.fillStyle = 'rgb(195,195,195)';
      oakRCtx.fillRect(px, py, plankW, 2);
      oakRCtx.fillRect(px, py, 2, plankH);
    }
  }

  const oakColor = track(
    configureTexture(new THREE.CanvasTexture(oakC), true, maxAnisotropy, 4.5, 2.5)
  );
  const oakNormal = track(
    configureTexture(new THREE.CanvasTexture(oakNC), false, maxAnisotropy, 4.5, 2.5)
  );
  const oakRoughness = track(
    configureTexture(new THREE.CanvasTexture(oakRC), false, maxAnisotropy, 4.5, 2.5)
  );

  // 2. Dark Acoustic Ceiling Grid (0.6m x 0.6m tiles)
  const ceilSize = 512;
  const [ceilC, ceilCtx] = makeCanvas(ceilSize, ceilSize);
  const [ceilNC, ceilNCtx] = makeCanvas(ceilSize, ceilSize);
  ceilCtx.fillStyle = '#1a1c20';
  ceilCtx.fillRect(0, 0, ceilSize, ceilSize);
  ceilNCtx.fillStyle = 'rgb(128,128,255)';
  ceilNCtx.fillRect(0, 0, ceilSize, ceilSize);

  const cRand = mulberry32(911);
  for (let i = 0; i < 4500; i++) {
    const sx = cRand() * ceilSize;
    const sy = cRand() * ceilSize;
    const v = 22 + Math.floor(cRand() * 16);
    ceilCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ceilCtx.fillRect(sx, sy, 2, 2);
  }
  // 2x2 tiles per repeat
  const half = ceilSize / 2;
  ceilCtx.strokeStyle = '#0f1013';
  ceilCtx.lineWidth = 8;
  ceilCtx.strokeRect(0, 0, half, half);
  ceilCtx.strokeRect(half, 0, half, half);
  ceilCtx.strokeRect(0, half, half, half);
  ceilCtx.strokeRect(half, half, half, half);

  ceilNCtx.strokeStyle = 'rgb(110, 110, 230)';
  ceilNCtx.lineWidth = 8;
  ceilNCtx.strokeRect(0, 0, half, half);
  ceilNCtx.strokeRect(half, 0, half, half);
  ceilNCtx.strokeRect(0, half, half, half);
  ceilNCtx.strokeRect(half, half, half, half);

  const ceilingColor = track(
    configureTexture(new THREE.CanvasTexture(ceilC), true, maxAnisotropy, 15, 7)
  );
  const ceilingNormal = track(
    configureTexture(new THREE.CanvasTexture(ceilNC), false, maxAnisotropy, 15, 7)
  );

  // 3. Lounge Pastel Vertical Striped Accent Wall
  const [awC, awCtx] = makeCanvas(1024, 512);
  const stripes = [
    { w: 0.08, color: '#BFB3DC' }, // soft lavender
    { w: 0.11, color: '#F5DA7F' }, // warm pastel yellow
    { w: 0.16, color: '#F4EDE4' }, // soft warm cream
    { w: 0.13, color: '#F4B6C3' }, // pastel blush pink
    { w: 0.14, color: '#F5EDE6' }, // light warm off-white
    { w: 0.12, color: '#F5C496' }, // soft apricot
    { w: 0.14, color: '#F2E7D8' }, // warm beige-cream
    { w: 0.12, color: '#F4B97B' }, // warm peach
  ];
  let curX = 0;
  for (const s of stripes) {
    const sw = s.w * 1024;
    awCtx.fillStyle = s.color;
    awCtx.fillRect(curX, 0, sw + 1, 512);
    curX += sw;
  }
  // Subtle matte drywall grain
  const awRand = mulberry32(303);
  for (let i = 0; i < 6000; i++) {
    awCtx.fillStyle = awRand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)';
    awCtx.fillRect(awRand() * 1024, awRand() * 512, 2, 2);
  }
  const accentWallColor = track(
    configureTexture(new THREE.CanvasTexture(awC), true, maxAnisotropy)
  );

  // 4. WIJ WEST Logo Texture (Transparent background for reception / signage)
  const [logoC, logoCtx] = makeCanvas(1024, 368);
  drawWijWestGraphic(logoCtx, 0, 0, 1024, 368, true);
  const wijWestLogo = track(configureTexture(new THREE.CanvasTexture(logoC), true, maxAnisotropy));

  // 5. Standee Banner Texture (front-left floor banner)
  const [banC, banCtx] = makeCanvas(512, 1024);
  banCtx.fillStyle = '#FAF5EE';
  banCtx.fillRect(0, 0, 512, 1024);
  // Top yellow curve
  banCtx.fillStyle = '#F7D259';
  banCtx.beginPath();
  banCtx.moveTo(0, 0);
  banCtx.lineTo(512, 0);
  banCtx.lineTo(512, 260);
  banCtx.bezierCurveTo(340, 320, 180, 190, 0, 270);
  banCtx.closePath();
  banCtx.fill();
  // Bottom coral/pink & lavender organic shapes
  banCtx.fillStyle = '#F3A6B8';
  banCtx.beginPath();
  banCtx.moveTo(0, 740);
  banCtx.bezierCurveTo(180, 680, 320, 810, 512, 730);
  banCtx.lineTo(512, 1024);
  banCtx.lineTo(0, 1024);
  banCtx.closePath();
  banCtx.fill();
  banCtx.fillStyle = '#AEA3D6';
  banCtx.beginPath();
  banCtx.moveTo(120, 1024);
  banCtx.bezierCurveTo(220, 860, 410, 870, 512, 820);
  banCtx.lineTo(512, 1024);
  banCtx.closePath();
  banCtx.fill();
  drawWijWestGraphic(banCtx, 36, 360, 440, 160, true);
  banCtx.fillStyle = '#1D1E22';
  banCtx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  banCtx.textAlign = 'center';
  banCtx.fillText('GELIJKE KANSEN', 256, 590);
  banCtx.fillText('IN DELFT', 256, 634);
  const standeeBanner = track(
    configureTexture(new THREE.CanvasTexture(banC), true, maxAnisotropy)
  );

  // 6. Meeting Cubicle Posters
  function makePoster(title1: string, title2: string, waveColor1: string, waveColor2: string) {
    const [pC, pCtx] = makeCanvas(512, 680);
    pCtx.fillStyle = '#FAF7F2';
    pCtx.fillRect(0, 0, 512, 680);
    // Subtle top border accent
    pCtx.fillStyle = waveColor1;
    pCtx.beginPath();
    pCtx.moveTo(0, 510);
    pCtx.bezierCurveTo(160, 460, 340, 560, 512, 485);
    pCtx.lineTo(512, 680);
    pCtx.lineTo(0, 680);
    pCtx.closePath();
    pCtx.fill();

    pCtx.fillStyle = waveColor2;
    pCtx.beginPath();
    pCtx.moveTo(0, 580);
    pCtx.bezierCurveTo(200, 540, 360, 610, 512, 555);
    pCtx.lineTo(512, 680);
    pCtx.lineTo(0, 680);
    pCtx.closePath();
    pCtx.fill();

    pCtx.fillStyle = '#1E2024';
    pCtx.textAlign = 'center';
    pCtx.font = '700 58px "Plus Jakarta Sans", sans-serif';
    pCtx.fillText(title1, 256, 265);
    pCtx.fillText(title2, 256, 336);
    return track(configureTexture(new THREE.CanvasTexture(pC), true, maxAnisotropy));
  }

  const posterSamenSterker = makePoster('Samen', 'sterker', '#F9DA78', '#F2B548');
  const posterDichtbij = makePoster('Dichtbij', 'voor jou', '#F8B9C7', '#EE92A8');

  // 7. "Welkom" Doormat Texture
  const [matC, matCtx] = makeCanvas(512, 320);
  matCtx.fillStyle = '#26282C';
  matCtx.fillRect(0, 0, 512, 320);
  const mRand = mulberry32(808);
  for (let i = 0; i < 9000; i++) {
    const shade = 30 + Math.floor(mRand() * 20);
    matCtx.fillStyle = `rgb(${shade},${shade + 1},${shade + 3})`;
    matCtx.fillRect(mRand() * 512, mRand() * 320, 2, 2);
  }
  matCtx.strokeStyle = '#36393F';
  matCtx.lineWidth = 10;
  matCtx.strokeRect(5, 5, 502, 310);

  matCtx.fillStyle = '#F5F2EC';
  matCtx.textAlign = 'center';
  matCtx.font = 'italic 600 84px "Plus Jakarta Sans", sans-serif';
  matCtx.fillText('Welkom', 256, 174);
  // Warm amber swoosh beneath
  matCtx.strokeStyle = '#E5A23E';
  matCtx.lineWidth = 8;
  matCtx.lineCap = 'round';
  matCtx.beginPath();
  matCtx.moveTo(135, 208);
  matCtx.quadraticCurveTo(260, 192, 382, 212);
  matCtx.stroke();
  const welcomeMat = track(configureTexture(new THREE.CanvasTexture(matC), true, maxAnisotropy));

  // 8. Woven Jute Round Rug (Albedo + Normal)
  const rugSize = 512;
  const [rugC, rugCtx] = makeCanvas(rugSize, rugSize);
  const [rugNC, rugNCtx] = makeCanvas(rugSize, rugSize);
  rugCtx.clearRect(0, 0, rugSize, rugSize);
  rugNCtx.fillStyle = 'rgb(128,128,255)';
  rugNCtx.fillRect(0, 0, rugSize, rugSize);

  const cx = rugSize / 2;
  const cy = rugSize / 2;
  const rRand = mulberry32(551);
  for (let rad = rugSize * 0.48; rad > 4; rad -= 4) {
    const tone = 175 + Math.floor((rRand() - 0.5) * 28);
    rugCtx.strokeStyle = `rgb(${tone + 18}, ${tone - 4}, ${tone - 36})`;
    rugCtx.lineWidth = 4.2;
    rugCtx.beginPath();
    rugCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rugCtx.stroke();

    const nVal = rad % 8 === 0 ? 152 : 104;
    rugNCtx.strokeStyle = `rgb(128, ${nVal}, 245)`;
    rugNCtx.lineWidth = 2.5;
    rugNCtx.beginPath();
    rugNCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rugNCtx.stroke();
  }
  const juteRugColor = track(configureTexture(new THREE.CanvasTexture(rugC), true, maxAnisotropy));
  const juteRugNormal = track(
    configureTexture(new THREE.CanvasTexture(rugNC), false, maxAnisotropy)
  );

  // 9. Woven Fabric Normal Map
  const [fabNC, fabNCtx] = makeCanvas(256, 256);
  fabNCtx.fillStyle = 'rgb(128,128,255)';
  fabNCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const parity = ((x + y) / 4) % 2 === 0;
      fabNCtx.fillStyle = parity ? 'rgb(142,128,255)' : 'rgb(128,142,255)';
      fabNCtx.fillRect(x, y, 3, 3);
    }
  }
  const fabricNormal = track(
    configureTexture(new THREE.CanvasTexture(fabNC), false, maxAnisotropy, 10, 10)
  );

  // 10. Mall Terrazzo / Concrete Concourse Floor
  const [mallC, mallCtx] = makeCanvas(512, 512);
  const [mallRC, mallRCtx] = makeCanvas(512, 512);
  mallCtx.fillStyle = '#9D9993';
  mallCtx.fillRect(0, 0, 512, 512);
  mallRCtx.fillStyle = 'rgb(90,90,90)';
  mallRCtx.fillRect(0, 0, 512, 512);

  const tRand = mulberry32(2026);
  for (let i = 0; i < 3200; i++) {
    const tx = tRand() * 512;
    const ty = tRand() * 512;
    const sz = 1 + tRand() * 3;
    const shade = 115 + Math.floor(tRand() * 85);
    mallCtx.fillStyle = `rgba(${shade},${shade - 2},${shade - 5},0.55)`;
    mallCtx.fillRect(tx, ty, sz, sz);
  }
  mallCtx.strokeStyle = 'rgba(72, 70, 66, 0.35)';
  mallCtx.lineWidth = 3;
  mallCtx.strokeRect(0, 0, 256, 256);
  mallCtx.strokeRect(256, 0, 256, 256);
  mallCtx.strokeRect(0, 256, 256, 256);
  mallCtx.strokeRect(256, 256, 256, 256);

  const mallFloorColor = track(
    configureTexture(new THREE.CanvasTexture(mallC), true, maxAnisotropy, 6, 8)
  );
  const mallFloorRoughness = track(
    configureTexture(new THREE.CanvasTexture(mallRC), false, maxAnisotropy, 6, 8)
  );

  // 11. Desktop Computer Monitor UI Texture
  const [monC, monCtx] = makeCanvas(512, 320);
  monCtx.fillStyle = '#F7F8FA';
  monCtx.fillRect(0, 0, 512, 320);
  monCtx.fillStyle = '#1E2430';
  monCtx.fillRect(0, 0, 512, 38);
  monCtx.fillStyle = '#F7D259';
  monCtx.fillRect(14, 11, 18, 16);
  monCtx.fillStyle = '#FFFFFF';
  monCtx.font = '600 14px "Plus Jakarta Sans", sans-serif';
  monCtx.fillText('WIJ WEST · Delft Portaal', 42, 24);
  // Cards
  const cardColors = ['#F7EB97', '#F4B6C3', '#BCE2FA', '#C9DAB1'];
  for (let i = 0; i < 4; i++) {
    const cx0 = 20 + (i % 2) * 240;
    const cy0 = 56 + Math.floor(i / 2) * 120;
    monCtx.fillStyle = '#FFFFFF';
    monCtx.fillRect(cx0, cy0, 226, 104);
    monCtx.fillStyle = cardColors[i];
    monCtx.fillRect(cx0, cy0, 226, 18);
    monCtx.fillStyle = '#CBD5E1';
    monCtx.fillRect(cx0 + 14, cy0 + 34, 140, 10);
    monCtx.fillRect(cx0 + 14, cy0 + 54, 180, 8);
    monCtx.fillRect(cx0 + 14, cy0 + 70, 110, 8);
  }
  const monitorScreen = track(
    configureTexture(new THREE.CanvasTexture(monC), true, maxAnisotropy)
  );

  // 12. Restroom Wall Tile Texture
  const [tileC, tileCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#706D68';
  tileCtx.fillRect(0, 0, 512, 512);
  tileCtx.strokeStyle = '#53504C';
  tileCtx.lineWidth = 4;
  for (let x = 0; x <= 512; x += 128) {
    tileCtx.beginPath();
    tileCtx.moveTo(x, 0);
    tileCtx.lineTo(x, 512);
    tileCtx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    tileCtx.beginPath();
    tileCtx.moveTo(0, y);
    tileCtx.lineTo(512, y);
    tileCtx.stroke();
  }
  const restroomTile = track(
    configureTexture(new THREE.CanvasTexture(tileC), true, maxAnisotropy, 3, 2)
  );

  // 12b. Restroom Vestibule (Voorportaaltje) Light Grey Square Tile Texture
  const [vTileC, vTileCtx] = makeCanvas(512, 512);
  vTileCtx.fillStyle = '#C6CBD2';
  vTileCtx.fillRect(0, 0, 512, 512);
  vTileCtx.strokeStyle = '#9EA4AD';
  vTileCtx.lineWidth = 4;
  for (let x = 0; x <= 512; x += 128) {
    vTileCtx.beginPath();
    vTileCtx.moveTo(x, 0);
    vTileCtx.lineTo(x, 512);
    vTileCtx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    vTileCtx.beginPath();
    vTileCtx.moveTo(0, y);
    vTileCtx.lineTo(512, y);
    vTileCtx.stroke();
  }
  const vestibuleTile = track(
    configureTexture(new THREE.CanvasTexture(vTileC), true, maxAnisotropy, 2.5, 3)
  );

  // 13. Brochure / Flyer Texture
  const [brC, brCtx] = makeCanvas(256, 340);
  brCtx.fillStyle = '#FFFFFF';
  brCtx.fillRect(0, 0, 256, 340);
  brCtx.fillStyle = '#60A5FA';
  brCtx.fillRect(0, 0, 256, 150);
  brCtx.fillStyle = '#F7D259';
  brCtx.beginPath();
  brCtx.arc(195, 130, 56, 0, Math.PI * 2);
  brCtx.fill();
  brCtx.fillStyle = '#1E293B';
  brCtx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  brCtx.fillText('WIJ WEST', 24, 200);
  brCtx.fillStyle = '#94A3B8';
  brCtx.fillRect(24, 224, 180, 10);
  brCtx.fillRect(24, 246, 200, 10);
  brCtx.fillRect(24, 268, 140, 10);
  const brochure = track(configureTexture(new THREE.CanvasTexture(brC), true, maxAnisotropy));

  // 14. Soft Radial Contact Shadow Texture
  const [csC, csCtx] = makeCanvas(128, 128);
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(15, 12, 8, 0.55)');
  csGrad.addColorStop(0.55, 'rgba(15, 12, 8, 0.22)');
  csGrad.addColorStop(1, 'rgba(15, 12, 8, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(
    configureTexture(new THREE.CanvasTexture(csC), true, maxAnisotropy)
  );

  // 15. Spaanplaat (Raw Chipboard / Particleboard) Albedo + Normal
  const cbSize = 512;
  const [cbC, cbCtx] = makeCanvas(cbSize, cbSize);
  const [cbNC, cbNCtx] = makeCanvas(cbSize, cbSize);

  cbCtx.fillStyle = '#C5A982';
  cbCtx.fillRect(0, 0, cbSize, cbSize);
  cbNCtx.fillStyle = 'rgb(128,128,255)';
  cbNCtx.fillRect(0, 0, cbSize, cbSize);

  const cbRand = mulberry32(7331);
  const chipPalette = [
    '#DEC8A4',
    '#B8956A',
    '#D2B892',
    '#9E7D54',
    '#E4D3B7',
    '#AD895E',
    '#876841',
  ];
  for (let i = 0; i < 9500; i++) {
    const cx0 = cbRand() * cbSize;
    const cy0 = cbRand() * cbSize;
    const w = 2 + cbRand() * 9;
    const h = 1.5 + cbRand() * 4.5;
    const rot = cbRand() * Math.PI;
    const col = chipPalette[Math.floor(cbRand() * chipPalette.length)];
    cbCtx.save();
    cbCtx.translate(cx0, cy0);
    cbCtx.rotate(rot);
    cbCtx.fillStyle = col;
    cbCtx.globalAlpha = 0.55 + cbRand() * 0.4;
    cbCtx.fillRect(-w / 2, -h / 2, w, h);
    cbCtx.restore();

    // Matching normal bump for pressed wood flakes
    const nx = Math.round(108 + cbRand() * 40);
    const ny = Math.round(108 + cbRand() * 40);
    cbNCtx.save();
    cbNCtx.translate(cx0, cy0);
    cbNCtx.rotate(rot);
    cbNCtx.fillStyle = `rgb(${nx},${ny},248)`;
    cbNCtx.fillRect(-w / 2, -h / 2, w, h);
    cbNCtx.restore();
  }
  // Subtle vertical sheet seam every tile
  cbCtx.fillStyle = 'rgba(72, 54, 34, 0.32)';
  cbCtx.fillRect(0, 0, 2, cbSize);
  cbNCtx.fillStyle = 'rgb(92,128,240)';
  cbNCtx.fillRect(0, 0, 2, cbSize);

  const chipboardColor = track(
    configureTexture(new THREE.CanvasTexture(cbC), true, maxAnisotropy, 9, 1.8)
  );
  const chipboardNormal = track(
    configureTexture(new THREE.CanvasTexture(cbNC), false, maxAnisotropy, 9, 1.8)
  );

  return {
    oakColor,
    oakNormal,
    oakRoughness,
    ceilingColor,
    ceilingNormal,
    accentWallColor,
    wijWestLogo,
    standeeBanner,
    posterSamenSterker,
    posterDichtbij,
    welcomeMat,
    juteRugColor,
    juteRugNormal,
    fabricNormal,
    mallFloorColor,
    mallFloorRoughness,
    monitorScreen,
    restroomTile,
    vestibuleTile,
    brochure,
    contactShadow,
    chipboardColor,
    chipboardNormal,
    dispose: () => {
      for (const tex of created) {
        tex.dispose();
      }
    },
  };
}
