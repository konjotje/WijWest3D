import * as THREE from 'three';
import { MaterialLibrary } from './materials';

// Shared geometry helper for tracking disposal
export class GeometryTracker {
  private geos: THREE.BufferGeometry[] = [];
  public track<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }
  public dispose() {
    for (const g of this.geos) g.dispose();
  }
}

export function addContactShadow(
  group: THREE.Group,
  mats: MaterialLibrary,
  geos: GeometryTracker,
  width: number,
  depth: number,
  yOffset = 0.004
) {
  const geo = geos.track(new THREE.PlaneGeometry(width, depth));
  geo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(geo, mats.contactShadowMat);
  shadow.position.y = yOffset;
  shadow.renderOrder = 1;
  group.add(shadow);
}

/**
 * Composite Potted Indoor Plant (Monstera / Ficus / Palm style)
 * Bottom-center pivot at y = 0.
 */
export function createPottedPlant(
  mats: MaterialLibrary,
  geos: GeometryTracker,
  variant: 'tall' | 'medium' | 'small' = 'medium'
): THREE.Group {
  const group = new THREE.Group();
  const scale = variant === 'tall' ? 1.25 : variant === 'small' ? 0.42 : 0.88;

  // 1. Ribbed ceramic pot via LatheGeometry
  const potPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.15 * scale, 0.0),
    new THREE.Vector2(0.19 * scale, 0.16 * scale),
    new THREE.Vector2(0.21 * scale, 0.36 * scale),
    new THREE.Vector2(0.19 * scale, 0.38 * scale),
    new THREE.Vector2(0.17 * scale, 0.34 * scale),
  ];
  const potGeo = geos.track(new THREE.LatheGeometry(potPts, 24));
  const pot = new THREE.Mesh(potGeo, mats.ceramicPot);
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  // 2. Dark soil disk
  const soilGeo = geos.track(new THREE.CylinderGeometry(0.185 * scale, 0.17 * scale, 0.03 * scale, 18));
  const soil = new THREE.Mesh(soilGeo, mats.soil);
  soil.position.y = 0.34 * scale;
  group.add(soil);

  // 3. Leaf silhouette shape (heart/monstera leaf)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.11, 0.06, 0.14, 0.2, 0.0, 0.32);
  leafShape.bezierCurveTo(-0.14, 0.2, -0.11, 0.06, 0, 0);
  const leafGeo = geos.track(new THREE.ShapeGeometry(leafShape, 8));

  const stemCount = variant === 'tall' ? 12 : variant === 'small' ? 7 : 9;
  for (let i = 0; i < stemCount; i++) {
    const angle = (i / stemCount) * Math.PI * 2 + (i % 2) * 0.22;
    const height = (0.48 + (i % 3) * 0.18) * scale;
    const spread = (0.18 + (i % 3) * 0.09) * scale;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.33 * scale, 0),
      new THREE.Vector3(Math.cos(angle) * spread * 0.45, 0.33 * scale + height * 0.55, Math.sin(angle) * spread * 0.45),
      new THREE.Vector3(Math.cos(angle) * spread, 0.33 * scale + height, Math.sin(angle) * spread),
    ]);
    const stemGeo = geos.track(new THREE.TubeGeometry(curve, 6, 0.008 * scale, 5, false));
    const stem = new THREE.Mesh(stemGeo, mats.leafGreen);
    stem.castShadow = variant !== 'small';
    group.add(stem);

    const leafMat = i % 2 === 0 ? mats.leafGreen : mats.leafLightGreen;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const tip = curve.getPoint(1);
    leaf.position.copy(tip);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -angle + Math.PI / 2;
    leaf.rotation.x = 0.65 + (i % 3) * 0.18;
    const lScale = (0.75 + (i % 3) * 0.16) * scale;
    leaf.scale.set(lScale, lScale, lScale);
    leaf.castShadow = variant !== 'small';
    group.add(leaf);
  }

  addContactShadow(group, mats, geos, 0.55 * scale, 0.55 * scale);
  return group;
}

/**
 * Composite Conference / Lounge Guest Chair (Upholstered seat shell + 4 tapered legs)
 * Bottom-center pivot at y = 0.
 */
export function createMeetingChair(
  mats: MaterialLibrary,
  geos: GeometryTracker,
  mat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // 4 tapered black aluminum legs
  const legGeo = geos.track(new THREE.CylinderGeometry(0.014, 0.01, 0.44, 10));
  const offsets: [number, number, number, number][] = [
    [-0.19, -0.18, 0.08, 0.06],
    [0.19, -0.18, -0.08, 0.06],
    [-0.19, 0.18, 0.08, -0.06],
    [0.19, 0.18, -0.08, -0.06],
  ];
  for (const [lx, lz, rz, rx] of offsets) {
    const leg = new THREE.Mesh(legGeo, mats.blackAluminum);
    leg.position.set(lx, 0.22, lz);
    leg.rotation.z = rz;
    leg.rotation.x = rx;
    leg.castShadow = true;
    group.add(leg);
  }

  // Seat cushion (beveled)
  const seatShape = new THREE.Shape();
  const sw = 0.23;
  const sd = 0.22;
  seatShape.moveTo(-sw + 0.04, -sd);
  seatShape.lineTo(sw - 0.04, -sd);
  seatShape.quadraticCurveTo(sw, -sd, sw, -sd + 0.04);
  seatShape.lineTo(sw, sd - 0.04);
  seatShape.quadraticCurveTo(sw, sd, sw - 0.04, sd);
  seatShape.lineTo(-sw + 0.04, sd);
  seatShape.quadraticCurveTo(-sw, sd, -sw, sd - 0.04);
  seatShape.lineTo(-sw, -sd + 0.04);
  seatShape.quadraticCurveTo(-sw, -sd, -sw + 0.04, -sd);

  const seatGeo = geos.track(
    new THREE.ExtrudeGeometry(seatShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  seatGeo.rotateX(Math.PI / 2);
  const seat = new THREE.Mesh(seatGeo, mat);
  seat.position.y = 0.47;
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // Curved backrest shell
  const backGeo = geos.track(new THREE.CylinderGeometry(0.24, 0.22, 0.36, 18, 1, false, Math.PI * 0.68, Math.PI * 0.64));
  const back = new THREE.Mesh(backGeo, mat);
  back.position.set(0, 0.66, -0.02);
  back.castShadow = true;
  back.receiveShadow = true;
  group.add(back);

  // Backrest inner thickness pad
  const backCapGeo = geos.track(new THREE.BoxGeometry(0.42, 0.33, 0.04));
  const backPad = new THREE.Mesh(backCapGeo, mat);
  backPad.position.set(0, 0.66, -0.2);
  backPad.castShadow = true;
  group.add(backPad);

  addContactShadow(group, mats, geos, 0.54, 0.54);
  return group;
}

/**
 * Composite Ergonomic Task Office Chair (5-star base, casters, piston, mesh back)
 */
export function createOfficeChair(mats: MaterialLibrary, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();

  // 5-star caster base
  const spokeGeo = geos.track(new THREE.BoxGeometry(0.035, 0.025, 0.28));
  const wheelGeo = geos.track(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12));
  wheelGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, mats.blackAluminum);
    spoke.position.set(Math.sin(a) * 0.14, 0.06, Math.cos(a) * 0.14);
    spoke.rotation.y = a;
    group.add(spoke);

    const wheel = new THREE.Mesh(wheelGeo, mats.plasticBlack);
    wheel.position.set(Math.sin(a) * 0.26, 0.025, Math.cos(a) * 0.26);
    wheel.rotation.y = a;
    group.add(wheel);
  }

  // Pneumatic cylinder
  const cylGeo = geos.track(new THREE.CylinderGeometry(0.026, 0.026, 0.36, 12));
  const cyl = new THREE.Mesh(cylGeo, mats.blackAluminum);
  cyl.position.y = 0.24;
  group.add(cyl);

  // Seat cushion
  const seatGeo = geos.track(new THREE.BoxGeometry(0.48, 0.07, 0.46));
  const seat = new THREE.Mesh(seatGeo, mats.fabricDarkCharcoal);
  seat.position.y = 0.45;
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // Armrests (L-shaped)
  const armPostGeo = geos.track(new THREE.BoxGeometry(0.03, 0.2, 0.04));
  const armPadGeo = geos.track(new THREE.BoxGeometry(0.05, 0.025, 0.25));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(armPostGeo, mats.plasticBlack);
    post.position.set(side * 0.26, 0.55, 0.0);
    group.add(post);

    const pad = new THREE.Mesh(armPadGeo, mats.plasticBlack);
    pad.position.set(side * 0.26, 0.66, 0.03);
    group.add(pad);
  }

  // Spine + Ergonomic backrest
  const spineGeo = geos.track(new THREE.BoxGeometry(0.07, 0.48, 0.035));
  const spine = new THREE.Mesh(spineGeo, mats.plasticBlack);
  spine.position.set(0, 0.65, -0.22);
  spine.rotation.x = -0.08;
  group.add(spine);

  const backGeo = geos.track(new THREE.BoxGeometry(0.44, 0.48, 0.045));
  const back = new THREE.Mesh(backGeo, mats.fabricDarkCharcoal);
  back.position.set(0, 0.78, -0.22);
  back.rotation.x = -0.1;
  back.castShadow = true;
  group.add(back);

  addContactShadow(group, mats, geos, 0.62, 0.62);
  return group;
}

/**
 * Desktop Computer Setup (Monitor + stand + keyboard + mouse)
 */
export function createDesktopPC(mats: MaterialLibrary, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();

  // Monitor base plate + neck
  const baseGeo = geos.track(new THREE.BoxGeometry(0.22, 0.012, 0.18));
  const base = new THREE.Mesh(baseGeo, mats.blackAluminum);
  base.position.set(0, 0.006, 0);
  group.add(base);

  const neckGeo = geos.track(new THREE.BoxGeometry(0.05, 0.22, 0.035));
  const neck = new THREE.Mesh(neckGeo, mats.blackAluminum);
  neck.position.set(0, 0.12, -0.04);
  neck.rotation.x = -0.08;
  group.add(neck);

  // Monitor frame + screen
  const frameGeo = geos.track(new THREE.BoxGeometry(0.56, 0.34, 0.022));
  const frame = new THREE.Mesh(frameGeo, mats.plasticBlack);
  frame.position.set(0, 0.29, -0.01);
  frame.castShadow = true;
  group.add(frame);

  const screenGeo = geos.track(new THREE.PlaneGeometry(0.53, 0.31));
  const screen = new THREE.Mesh(screenGeo, mats.monitorDisplay);
  screen.position.set(0, 0.29, 0.002);
  group.add(screen);

  // Keyboard + Mouse
  const kbGeo = geos.track(new THREE.BoxGeometry(0.36, 0.012, 0.13));
  const kb = new THREE.Mesh(kbGeo, mats.plasticBlack);
  kb.position.set(-0.04, 0.006, 0.22);
  group.add(kb);

  const mouseGeo = geos.track(new THREE.BoxGeometry(0.06, 0.02, 0.1));
  const mouse = new THREE.Mesh(mouseGeo, mats.plasticBlack);
  mouse.position.set(0.22, 0.01, 0.22);
  group.add(mouse);

  return group;
}

/**
 * Sleek Open Laptop (Aluminum deck + angled screen + wireless mouse)
 */
export function createLaptop(mats: MaterialLibrary, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();

  // Aluminum base deck
  const baseGeo = geos.track(new THREE.BoxGeometry(0.36, 0.012, 0.24));
  const base = new THREE.Mesh(baseGeo, mats.brushedSteel);
  base.position.set(0, 0.006, 0);
  base.castShadow = true;
  group.add(base);

  // Recessed black keyboard + trackpad
  const kbGeo = geos.track(new THREE.BoxGeometry(0.3, 0.004, 0.11));
  const kb = new THREE.Mesh(kbGeo, mats.plasticBlack);
  kb.position.set(0, 0.013, -0.025);
  group.add(kb);

  const tpGeo = geos.track(new THREE.BoxGeometry(0.1, 0.003, 0.065));
  const tp = new THREE.Mesh(tpGeo, mats.blackAluminum);
  tp.position.set(0, 0.0125, 0.068);
  group.add(tp);

  // Hinged screen lid tilted open ~108 deg
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.012, -0.115);
  lidPivot.rotation.x = -0.32;

  const lidShell = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.36, 0.23, 0.008)),
    mats.brushedSteel
  );
  lidShell.position.set(0, 0.115, -0.004);
  lidShell.castShadow = true;
  lidPivot.add(lidShell);

  const bezel = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.348, 0.218, 0.004)),
    mats.plasticBlack
  );
  bezel.position.set(0, 0.115, 0.001);
  lidPivot.add(bezel);

  const screen = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(0.326, 0.198)),
    mats.monitorDisplay
  );
  screen.position.set(0, 0.115, 0.0035);
  lidPivot.add(screen);

  group.add(lidPivot);

  // Compact wireless mouse beside laptop
  const mouse = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.055, 0.018, 0.095)),
    mats.plasticBlack
  );
  mouse.position.set(0.24, 0.009, 0.02);
  group.add(mouse);

  return group;
}

/**
 * Keyboard, Mouse & Desk Pad for Meeting Table
 */
export function createKeyboardAndMouse(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();

  const pad = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.66, 0.004, 0.28)),
    mats.fabricDarkCharcoal
  );
  pad.position.set(0.04, 0.002, 0);
  group.add(pad);

  const kb = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.38, 0.014, 0.13)),
    mats.plasticBlack
  );
  kb.position.set(-0.04, 0.01, 0);
  kb.castShadow = true;
  group.add(kb);

  const mouse = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.06, 0.022, 0.1)),
    mats.plasticBlack
  );
  mouse.position.set(0.24, 0.014, 0);
  mouse.castShadow = true;
  group.add(mouse);

  return group;
}

/**
 * Wall-Mounted Widescreen Monitor with VESA Bracket
 */
export function createWallMonitor(mats: MaterialLibrary, geos: GeometryTracker): THREE.Group {
  const group = new THREE.Group();

  const bracket = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.24, 0.18, 0.045)),
    mats.blackAluminum
  );
  bracket.position.set(0, 0, 0.0225);
  group.add(bracket);

  const housing = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(1.06, 0.61, 0.032)),
    mats.plasticBlack
  );
  housing.position.set(0, 0, 0.054);
  housing.castShadow = true;
  group.add(housing);

  const screen = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(1.0, 0.55)),
    mats.monitorDisplay
  );
  screen.position.set(0, 0, 0.072);
  group.add(screen);

  return group;
}

/**
 * Brochure / Leaflet lying on table
 */
export function createBrochure(mats: MaterialLibrary, geos: GeometryTracker): THREE.Mesh {
  const geo = geos.track(new THREE.BoxGeometry(0.21, 0.006, 0.29));
  const mesh = new THREE.Mesh(geo, mats.brochureMat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Curved Wooden-Slat Reception Desk with Warm LED Under-Glow, WIJ WEST Logo, PC & Floral Bouquet
 */
export function createReceptionDesk(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();

  // Desk footprint: ~2.1m wide (X), ~0.9m deep (Z), 1.06m tall
  const w = 2.05;
  const d = 0.86;
  const r = 0.28;

  // Rounded front carcass profile
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -d / 2);
  shape.lineTo(w / 2, -d / 2);
  shape.lineTo(w / 2, d / 2 - r);
  shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  shape.lineTo(-w / 2 + r, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  shape.closePath();

  const bodyGeo = geos.track(
    new THREE.ExtrudeGeometry(shape, { depth: 0.94, bevelEnabled: false, curveSegments: 14 })
  );
  bodyGeo.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, mats.oakSlat);
  body.position.y = 0.04;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Vertical wooden slats wrapped along front and curved corners
  const slatGeo = geos.track(new THREE.BoxGeometry(0.026, 0.93, 0.024));
  const straightCount = 34;
  for (let i = 0; i < straightCount; i++) {
    const sx = -w / 2 + r + (i / (straightCount - 1)) * (w - 2 * r);
    const slat = new THREE.Mesh(slatGeo, mats.oakTableTop);
    slat.position.set(sx, 0.505, d / 2 + 0.012);
    slat.castShadow = true;
    group.add(slat);
  }
  // Curved corner slats
  for (const side of [-1, 1]) {
    for (let j = 1; j <= 8; j++) {
      const theta = (j / 9) * (Math.PI / 2);
      const cx = side * (w / 2 - r + Math.sin(theta) * (r + 0.012));
      const cz = d / 2 - r + Math.cos(theta) * (r + 0.012);
      const slat = new THREE.Mesh(slatGeo, mats.oakTableTop);
      slat.position.set(cx, 0.505, cz);
      slat.rotation.y = side * theta;
      slat.castShadow = true;
      group.add(slat);
    }
  }

  // White top overhang counter cap
  const topGeo = geos.track(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 14,
    })
  );
  topGeo.rotateX(-Math.PI / 2);
  const topCap = new THREE.Mesh(topGeo, mats.receptionCounterTop);
  topCap.position.y = 0.99;
  topCap.scale.set(1.03, 1, 1.04);
  topCap.castShadow = true;
  topCap.receiveShadow = true;
  group.add(topCap);

  // Countertop raised privacy gallery lip on left/front
  const lipGeo = geos.track(new THREE.BoxGeometry(w * 0.98, 0.14, 0.04));
  const lip = new THREE.Mesh(lipGeo, mats.receptionCounterTop);
  lip.position.set(0, 1.12, d / 2 - 0.02);
  lip.castShadow = true;
  group.add(lip);

  // Warm LED under-glow strips (top lip underside & bottom kickplate)
  const topLedGeo = geos.track(new THREE.BoxGeometry(w - 0.18, 0.018, 0.025));
  const topLed = new THREE.Mesh(topLedGeo, mats.warmLedStrip);
  topLed.position.set(0, 0.98, d / 2 + 0.018);
  group.add(topLed);

  const botLedGeo = geos.track(new THREE.BoxGeometry(w - 0.16, 0.022, 0.03));
  const botLed = new THREE.Mesh(botLedGeo, mats.warmLedStrip);
  botLed.position.set(0, 0.022, d / 2 + 0.012);
  group.add(botLed);

  // Warm PointLight emitting floor/slat glow right in front of the desk
  const deskGlow = new THREE.PointLight(0xffb252, 0.42, 2.8, 2);
  deskGlow.position.set(0, 0.52, d / 2 + 0.35);
  group.add(deskGlow);

  // WIJ WEST Branding Plaque on front face of slats
  const logoGeo = geos.track(new THREE.PlaneGeometry(1.18, 0.43));
  const logoMesh = new THREE.Mesh(logoGeo, mats.wijWestSignMat);
  logoMesh.position.set(0, 0.56, d / 2 + 0.032);
  group.add(logoMesh);

  // Reception Laptop (facing staff behind desk)
  const laptop = createLaptop(mats, geos);
  laptop.position.set(-0.08, 1.07, -0.06);
  laptop.rotation.y = Math.PI;
  group.add(laptop);

  // Colorful Flower Bouquet in Clear Glass Vase (on right corner of reception desk)
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(0.76, 1.075, 0.05);
  const vasePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.08, 0),
    new THREE.Vector2(0.095, 0.12),
    new THREE.Vector2(0.075, 0.24),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.082, 0.12),
    new THREE.Vector2(0, 0.015),
  ];
  const vaseGeo = geos.track(new THREE.LatheGeometry(vasePts, 20));
  const vase = new THREE.Mesh(vaseGeo, mats.clearGlass);
  vaseGroup.add(vase);

  const flowerPalette = [0xf43f5e, 0xf59e0b, 0xa855f7, 0xec4899, 0x3b82f6, 0xf97316];
  const stemGeo = geos.track(new THREE.CylinderGeometry(0.004, 0.004, 0.32, 6));
  const petalGeo = geos.track(new THREE.DodecahedronGeometry(0.038, 0));
  for (let f = 0; f < 14; f++) {
    const fa = (f / 14) * Math.PI * 2;
    const tilt = 0.18 + (f % 3) * 0.14;
    const stem = new THREE.Mesh(stemGeo, mats.leafGreen);
    stem.position.set(Math.cos(fa) * 0.04, 0.2, Math.sin(fa) * 0.04);
    stem.rotation.z = -Math.cos(fa) * tilt;
    stem.rotation.x = Math.sin(fa) * tilt;
    vaseGroup.add(stem);

    const flowerMat = new THREE.MeshStandardMaterial({
      color: flowerPalette[f % flowerPalette.length],
      roughness: 0.55,
    });
    const blossom = new THREE.Mesh(petalGeo, flowerMat);
    blossom.position.set(Math.cos(fa) * (0.08 + (f % 3) * 0.04), 0.34 + (f % 3) * 0.045, Math.sin(fa) * (0.08 + (f % 3) * 0.04));
    vaseGroup.add(blossom);
  }
  group.add(vaseGroup);

  addContactShadow(group, mats, geos, 2.35, 1.18);
  return group;
}

/**
 * Large Rectangular Conference Table with 10 Grey Chairs + Centerpiece Plant
 */
export function createConferenceEnsemble(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();
  const tw = 3.2;
  const td = 1.28;
  const th = 0.75;

  // Tabletop with slight chamfer
  const topGeo = geos.track(new THREE.BoxGeometry(tw, 0.045, td));
  const top = new THREE.Mesh(topGeo, mats.oakTableTop);
  top.position.y = th - 0.0225;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Black steel perimeter apron + 6 legs
  const legGeo = geos.track(new THREE.BoxGeometry(0.045, th - 0.045, 0.045));
  const legXs = [-tw / 2 + 0.12, 0, tw / 2 - 0.12];
  const legZs = [-td / 2 + 0.1, td / 2 - 0.1];
  for (const lx of legXs) {
    for (const lz of legZs) {
      const leg = new THREE.Mesh(legGeo, mats.blackAluminum);
      leg.position.set(lx, (th - 0.045) / 2, lz);
      leg.castShadow = true;
      group.add(leg);
    }
  }

  // 4 chairs back, 4 chairs front, 1 at each end
  const rowXs = [-1.08, -0.36, 0.36, 1.08];
  for (const cx of rowXs) {
    const cBack = createMeetingChair(mats, geos, mats.fabricGrey);
    cBack.position.set(cx, 0, -td / 2 - 0.24);
    group.add(cBack);

    const cFront = createMeetingChair(mats, geos, mats.fabricGrey);
    cFront.position.set(cx, 0, td / 2 + 0.24);
    cFront.rotation.y = Math.PI;
    group.add(cFront);
  }

  const cLeft = createMeetingChair(mats, geos, mats.fabricGrey);
  cLeft.position.set(-tw / 2 - 0.24, 0, 0);
  cLeft.rotation.y = Math.PI / 2;
  group.add(cLeft);

  const cRight = createMeetingChair(mats, geos, mats.fabricGrey);
  cRight.position.set(tw / 2 + 0.24, 0, 0);
  cRight.rotation.y = -Math.PI / 2;
  group.add(cRight);

  // Centerpiece potted plant + brochure
  const plant = createPottedPlant(mats, geos, 'small');
  plant.position.set(-0.25, th, 0);
  group.add(plant);

  const brochure = createBrochure(mats, geos);
  brochure.position.set(0.55, th + 0.003, 0.22);
  brochure.rotation.y = 0.25;
  group.add(brochure);

  addContactShadow(group, mats, geos, 3.6, 1.7);
  return group;
}

/**
 * Double Back-to-Back Computer Workstation Cluster (4 seats)
 */
export function createWorkstationCluster(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();
  const dw = 1.65; // across X (two 0.82m desks back-to-back)
  const dd = 2.6; // along Z (two stations long)
  const dh = 0.74;

  // Desk tops
  const topGeo = geos.track(new THREE.BoxGeometry(dw, 0.036, dd));
  const top = new THREE.Mesh(topGeo, mats.oakTableTop);
  top.position.y = dh - 0.018;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Central acoustic/cable divider spine
  const spineGeo = geos.track(new THREE.BoxGeometry(0.04, 0.14, dd - 0.1));
  const spine = new THREE.Mesh(spineGeo, mats.cabinetWhite);
  spine.position.y = dh + 0.05;
  group.add(spine);

  // Slab legs at ends & center
  const panelGeo = geos.track(new THREE.BoxGeometry(dw - 0.16, dh - 0.036, 0.04));
  for (const pz of [-dd / 2 + 0.08, 0, dd / 2 - 0.08]) {
    const panel = new THREE.Mesh(panelGeo, mats.oakTableTop);
    panel.position.set(0, (dh - 0.036) / 2, pz);
    panel.castShadow = true;
    panel.receiveShadow = true;
    group.add(panel);
  }

  // Under-desk black drawer pedestals
  const pedGeo = geos.track(new THREE.BoxGeometry(0.42, 0.56, 0.52));
  const pedPositions: [number, number][] = [
    [-0.48, -dd / 2 + 0.36],
    [0.48, dd / 2 - 0.36],
  ];
  for (const [px, pz] of pedPositions) {
    const ped = new THREE.Mesh(pedGeo, mats.plasticBlack);
    ped.position.set(px, 0.28, pz);
    ped.castShadow = true;
    group.add(ped);
  }

  // 4 PCs + 4 Ergonomic Office Chairs (2 facing -X, 2 facing +X)
  const stationZs = [-0.65, 0.65];
  for (const sz of stationZs) {
    // Left side (facing +X toward monitor)
    const pcL = createDesktopPC(mats, geos);
    pcL.position.set(-0.22, dh, sz);
    pcL.rotation.y = -Math.PI / 2;
    group.add(pcL);

    const chL = createOfficeChair(mats, geos);
    chL.position.set(-dw / 2 - 0.32, 0, sz);
    chL.rotation.y = Math.PI / 2;
    group.add(chL);

    // Right side (facing -X toward monitor)
    const pcR = createDesktopPC(mats, geos);
    pcR.position.set(0.22, dh, sz);
    pcR.rotation.y = Math.PI / 2;
    group.add(pcR);

    const chR = createOfficeChair(mats, geos);
    chR.position.set(dw / 2 + 0.32, 0, sz);
    chR.rotation.y = -Math.PI / 2;
    group.add(chR);
  }

  // Desk plant & brochures
  const plant = createPottedPlant(mats, geos, 'small');
  plant.position.set(0, dh, 0.05);
  group.add(plant);

  const br1 = createBrochure(mats, geos);
  br1.position.set(-0.46, dh + 0.003, 0.95);
  br1.rotation.y = -0.3;
  group.add(br1);

  const br2 = createBrochure(mats, geos);
  br2.position.set(0.46, dh + 0.003, -0.95);
  br2.rotation.y = 0.4;
  group.add(br2);

  addContactShadow(group, mats, geos, 2.0, 2.9);
  return group;
}

/**
 * Single Coordinator Workstation Desk
 */
export function createSingleWorkstation(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();
  const dw = 1.65;
  const dd = 0.85;
  const dh = 0.74;

  const topGeo = geos.track(new THREE.BoxGeometry(dw, 0.036, dd));
  const top = new THREE.Mesh(topGeo, mats.oakTableTop);
  top.position.y = dh - 0.018;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const legGeo = geos.track(new THREE.BoxGeometry(0.05, dh - 0.036, dd - 0.08));
  for (const sx of [-dw / 2 + 0.06, dw / 2 - 0.06]) {
    const leg = new THREE.Mesh(legGeo, mats.cabinetWhite);
    leg.position.set(sx, (dh - 0.036) / 2, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  const pc = createDesktopPC(mats, geos);
  pc.position.set(0, dh, -0.14);
  group.add(pc);

  const chair = createOfficeChair(mats, geos);
  chair.position.set(0, 0, 0.56);
  chair.rotation.y = Math.PI;
  group.add(chair);

  const guestChair = createMeetingChair(mats, geos, mats.fabricDarkCharcoal);
  guestChair.position.set(0.55, 0, -0.62);
  group.add(guestChair);

  const br = createBrochure(mats, geos);
  br.position.set(-0.5, dh + 0.003, 0.14);
  br.rotation.y = 0.2;
  group.add(br);

  addContactShadow(group, mats, geos, 1.9, 1.1);
  return group;
}

/**
 * Lounge Sofa + Cushions + 2 Blush Pink Armchairs + Jute Rug + Coffee Table
 */
export function createLoungeEnsemble(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();

  // 1. Woven Round Jute Rug (y = 0.008)
  const rugGeo = geos.track(new THREE.CircleGeometry(1.55, 48));
  rugGeo.rotateX(-Math.PI / 2);
  const rug = new THREE.Mesh(rugGeo, mats.juteRug);
  rug.position.set(0, 0.008, 0.55);
  rug.receiveShadow = true;
  group.add(rug);

  // 2. 3-Seater Grey Fabric Sofa against back wall (z = -0.8)
  const sofa = new THREE.Group();
  sofa.position.set(0, 0, -0.78);
  const legGeo = geos.track(new THREE.CylinderGeometry(0.022, 0.015, 0.16, 10));
  for (const lx of [-1.02, 1.02]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(legGeo, mats.blackAluminum);
      leg.position.set(lx, 0.08, lz);
      sofa.add(leg);
    }
  }
  const baseGeo = geos.track(new THREE.BoxGeometry(2.24, 0.18, 0.82));
  const sofaBase = new THREE.Mesh(baseGeo, mats.fabricGrey);
  sofaBase.position.y = 0.24;
  sofaBase.castShadow = true;
  sofaBase.receiveShadow = true;
  sofa.add(sofaBase);

  const cushGeo = geos.track(new THREE.BoxGeometry(0.66, 0.13, 0.72));
  for (const cx of [-0.68, 0, 0.68]) {
    const cush = new THREE.Mesh(cushGeo, mats.fabricGrey);
    cush.position.set(cx, 0.39, 0.04);
    cush.castShadow = true;
    sofa.add(cush);
  }

  const backGeo = geos.track(new THREE.BoxGeometry(2.24, 0.48, 0.16));
  const sofaBack = new THREE.Mesh(backGeo, mats.fabricGrey);
  sofaBack.position.set(0, 0.56, -0.33);
  sofaBack.castShadow = true;
  sofa.add(sofaBack);

  const armGeo = geos.track(new THREE.BoxGeometry(0.14, 0.36, 0.82));
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, mats.fabricGrey);
    arm.position.set(side * 1.05, 0.44, 0);
    arm.castShadow = true;
    sofa.add(arm);
  }

  // Yellow & Coral Throw Pillows
  const pilGeo = geos.track(new THREE.BoxGeometry(0.36, 0.34, 0.12));
  const pilY = new THREE.Mesh(pilGeo, mats.pillowYellow);
  pilY.position.set(-0.78, 0.57, -0.14);
  pilY.rotation.set(-0.18, 0.22, 0.08);
  pilY.castShadow = true;
  sofa.add(pilY);

  const pilC = new THREE.Mesh(pilGeo, mats.pillowCoral);
  pilC.position.set(0.76, 0.57, -0.14);
  pilC.rotation.set(-0.18, -0.25, -0.06);
  pilC.castShadow = true;
  sofa.add(pilC);

  addContactShadow(sofa, mats, geos, 2.45, 1.05);
  group.add(sofa);

  // 3. Two Blush Pink Lounge Armchairs
  function createPinkArmchair() {
    const ac = new THREE.Group();
    const lGeo = geos.track(new THREE.CylinderGeometry(0.016, 0.012, 0.22, 10));
    for (const lx of [-0.26, 0.26]) {
      for (const lz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(lGeo, mats.blackAluminum);
        leg.position.set(lx, 0.11, lz);
        ac.add(leg);
      }
    }
    const sGeo = geos.track(new THREE.CylinderGeometry(0.34, 0.32, 0.14, 24));
    const seat = new THREE.Mesh(sGeo, mats.fabricBlushPink);
    seat.position.y = 0.29;
    seat.castShadow = true;
    ac.add(seat);

    const bGeo = geos.track(new THREE.CylinderGeometry(0.36, 0.34, 0.42, 24, 1, false, Math.PI * 0.55, Math.PI * 0.9));
    const back = new THREE.Mesh(bGeo, mats.fabricBlushPink);
    back.position.set(0, 0.5, 0);
    back.castShadow = true;
    ac.add(back);

    addContactShadow(ac, mats, geos, 0.78, 0.78);
    return ac;
  }

  const chairL = createPinkArmchair();
  chairL.position.set(-1.35, 0, 0.36);
  chairL.rotation.y = Math.PI * 0.65;
  group.add(chairL);

  const chairR = createPinkArmchair();
  chairR.position.set(1.35, 0, 0.36);
  chairR.rotation.y = -Math.PI * 0.65;
  group.add(chairR);

  // 4. Round Oak & Black-Metal Coffee Table on Jute Rug
  const coffee = new THREE.Group();
  coffee.position.set(0, 0, 0.48);
  const cTopGeo = geos.track(new THREE.CylinderGeometry(0.42, 0.42, 0.032, 28));
  const cTop = new THREE.Mesh(cTopGeo, mats.oakTableTop);
  cTop.position.y = 0.42;
  cTop.castShadow = true;
  cTop.receiveShadow = true;
  coffee.add(cTop);

  const cLegGeo = geos.track(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(cLegGeo, mats.blackAluminum);
    leg.position.set(Math.cos(a) * 0.24, 0.21, Math.sin(a) * 0.24);
    leg.castShadow = true;
    coffee.add(leg);
  }
  const smallPlant = createPottedPlant(mats, geos, 'small');
  smallPlant.position.set(-0.08, 0.436, 0.02);
  coffee.add(smallPlant);

  group.add(coffee);

  return group;
}

/**
 * Multi-tier Black Metal Plant Shelf Unit (Back-Right Corner)
 */
export function createPlantShelf(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();
  const w = 0.92;
  const d = 0.36;
  const h = 1.72;

  const postGeo = geos.track(new THREE.BoxGeometry(0.026, h, 0.026));
  for (const px of [-w / 2, w / 2]) {
    for (const pz of [-d / 2, d / 2]) {
      const post = new THREE.Mesh(postGeo, mats.blackAluminum);
      post.position.set(px, h / 2, pz);
      post.castShadow = true;
      group.add(post);
    }
  }

  const shelfGeo = geos.track(new THREE.BoxGeometry(w, 0.024, d));
  const heights = [0.22, 0.68, 1.14, 1.62];
  for (let i = 0; i < heights.length; i++) {
    const shelf = new THREE.Mesh(shelfGeo, mats.oakTableTop);
    shelf.position.y = heights[i];
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);

    // Small plants on each tier
    const p1 = createPottedPlant(mats, geos, 'small');
    p1.position.set(-0.22, heights[i] + 0.012, 0);
    group.add(p1);

    const p2 = createPottedPlant(mats, geos, 'small');
    p2.position.set(0.22, heights[i] + 0.012, 0);
    p2.rotation.y = 1.2;
    group.add(p2);
  }

  const topPlant = createPottedPlant(mats, geos, 'medium');
  topPlant.position.set(0, 1.632, 0);
  group.add(topPlant);

  addContactShadow(group, mats, geos, 1.05, 0.5);
  return group;
}

/**
 * 3D Extruded & Backlit "WIJ WEST - GELIJKE KANSEN IN DELFT" Wall Sign
 */
export function create3DWallSign(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();

  // Subtle warm PointLight softly illuminating the pastel accent wall
  const wallLight = new THREE.PointLight(0xffcb80, 0.22, 3.5, 2);
  wallLight.position.set(0, 0.3, 0.65);
  group.add(wallLight);

  // Crisp 3D extruded colored backing blocks matching the logo geometry
  const blocks: { x: number; y: number; w: number; h: number; color: number }[] = [
    { x: -1.16, y: 0.14, w: 0.54, h: 0.44, color: 0xf7eb97 }, // W1 yellow
    { x: -0.76, y: 0.14, w: 0.2, h: 0.44, color: 0xf0aaa6 }, // I coral
    { x: -0.52, y: 0.21, w: 0.2, h: 0.42, color: 0xaca5d4 }, // J lavender
    { x: -0.02, y: 0.17, w: 0.52, h: 0.44, color: 0xeea4c4 }, // W2 rose
    { x: 0.44, y: 0.17, w: 0.26, h: 0.44, color: 0xbce2fa }, // E sky
    { x: 0.74, y: 0.07, w: 0.24, h: 0.42, color: 0xc9dab1 }, // S sage
    { x: 1.06, y: 0.1, w: 0.3, h: 0.48, color: 0xf7ba81 }, // T peach
  ];
  for (const b of blocks) {
    const bGeo = geos.track(new THREE.BoxGeometry(b.w, b.h, 0.028));
    const bMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.45 });
    const mesh = new THREE.Mesh(bGeo, bMat);
    mesh.position.set(b.x, b.y, 0.024);
    mesh.castShadow = true;
    group.add(mesh);
  }

  // Forward crisp high-res WIJ WEST logo plane slightly extruded forward for crisp edges + depth
  const logoGeo = geos.track(new THREE.PlaneGeometry(3.1, 1.14));
  const logoMesh = new THREE.Mesh(logoGeo, mats.wijWestSignMat);
  logoMesh.position.set(0.02, 0.02, 0.048);
  group.add(logoMesh);

  return group;
}

/**
 * Kitchenette / Pantry Counter + Coffee Corner (Rear Left)
 */
export function createKitchenette(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();

  // Base white cabinetry along back/center section (local X: -0.34 to +1.08, length 1.42m)
  const cabW = 1.42;
  const baseGeo = geos.track(new THREE.BoxGeometry(cabW, 0.86, 0.64));
  const base = new THREE.Mesh(baseGeo, mats.cabinetWhite);
  base.position.set(0.37, 0.43, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Under-counter / freestanding compact grey refrigerator at front (local X: -0.72)
  const fridgeMat = new THREE.MeshStandardMaterial({
    color: 0x8d9298,
    roughness: 0.36,
    metalness: 0.55,
  });
  const fridgeGeo = geos.track(new THREE.BoxGeometry(0.64, 0.85, 0.64));
  const fridge = new THREE.Mesh(fridgeGeo, fridgeMat);
  fridge.position.set(-0.72, 0.425, 0.01);
  fridge.castShadow = true;
  fridge.receiveShadow = true;
  group.add(fridge);

  const fridgeHandle = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.02, 0.28, 0.025)),
    mats.blackAluminum
  );
  fridgeHandle.position.set(-0.46, 0.62, 0.34);
  group.add(fridgeHandle);

  // Cabinet handles on white doors
  const handleGeo = geos.track(new THREE.BoxGeometry(0.016, 0.14, 0.02));
  for (const hx of [-0.05, 0.45, 0.88]) {
    const handle = new THREE.Mesh(handleGeo, mats.blackAluminum);
    handle.position.set(hx, 0.64, 0.33);
    group.add(handle);
  }

  // Continuous warm beige/oak countertop slab spanning full 2.16m
  const topGeo = geos.track(new THREE.BoxGeometry(2.16, 0.045, 0.68));
  const top = new THREE.Mesh(topGeo, mats.oakTableTop);
  top.position.set(0, 0.885, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Stainless steel sink basin + gooseneck faucet at back (local X: +0.64 -> world z = -3.72)
  const sinkRimGeo = geos.track(new THREE.BoxGeometry(0.52, 0.015, 0.44));
  const sink = new THREE.Mesh(sinkRimGeo, mats.brushedSteel);
  sink.position.set(0.64, 0.912, 0);
  group.add(sink);

  const sinkBasinGeo = geos.track(new THREE.BoxGeometry(0.42, 0.01, 0.34));
  const sinkBasin = new THREE.Mesh(sinkBasinGeo, mats.blackAluminum);
  sinkBasin.position.set(0.64, 0.916, 0.02);
  group.add(sinkBasin);

  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.64, 0.91, -0.22),
    new THREE.Vector3(0.64, 1.14, -0.22),
    new THREE.Vector3(0.64, 1.18, -0.11),
    new THREE.Vector3(0.64, 1.09, -0.04),
  ]);
  const faucetGeo = geos.track(new THREE.TubeGeometry(faucetCurve, 12, 0.012, 8, false));
  const faucet = new THREE.Mesh(faucetGeo, mats.brushedSteel);
  group.add(faucet);

  // Coffee Machine on countertop above fridge section (local X: -0.72)
  const cmBodyGeo = geos.track(new THREE.BoxGeometry(0.32, 0.38, 0.34));
  const cmBody = new THREE.Mesh(cmBodyGeo, mats.blackAluminum);
  cmBody.position.set(-0.72, 1.1, -0.06);
  cmBody.castShadow = true;
  group.add(cmBody);

  const cmTrimGeo = geos.track(new THREE.BoxGeometry(0.28, 0.08, 0.02));
  const cmTrim = new THREE.Mesh(cmTrimGeo, mats.brushedSteel);
  cmTrim.position.set(-0.72, 1.2, 0.115);
  group.add(cmTrim);

  // Small countertop plant in middle
  const plant = createPottedPlant(mats, geos, 'small');
  plant.position.set(-0.02, 0.91, -0.06);
  group.add(plant);

  return group;
}

/**
 * Storage Shelving Rack with Cardboard Archive Boxes (Far Left)
 */
export function createStorageRack(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();
  const w = 1.2;
  const d = 0.56;
  const h = 1.9;

  const postGeo = geos.track(new THREE.BoxGeometry(0.035, h, 0.035));
  for (const px of [-w / 2, w / 2]) {
    for (const pz of [-d / 2, d / 2]) {
      const post = new THREE.Mesh(postGeo, mats.blackAluminum);
      post.position.set(px, h / 2, pz);
      post.castShadow = true;
      group.add(post);
    }
  }

  const shelfGeo = geos.track(new THREE.BoxGeometry(w, 0.03, d));
  const boxGeo = geos.track(new THREE.BoxGeometry(0.46, 0.34, 0.44));
  const heights = [0.18, 0.72, 1.26, 1.78];

  for (let i = 0; i < heights.length; i++) {
    const shelf = new THREE.Mesh(shelfGeo, mats.oakTableTop);
    shelf.position.y = heights[i];
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);

    if (i < 3) {
      for (const bx of [-0.28, 0.28]) {
        const box = new THREE.Mesh(boxGeo, mats.cardboardBox);
        box.position.set(bx, heights[i] + 0.185, 0);
        box.castShadow = true;
        box.receiveShadow = true;
        group.add(box);
      }
    }
  }

  addContactShadow(group, mats, geos, 1.35, 0.72);
  return group;
}

/**
 * Standee Display Banner ("WIJ WEST - GELIJKE KANSEN IN DELFT")
 */
export function createStandeeBanner(
  mats: MaterialLibrary,
  geos: GeometryTracker
): THREE.Group {
  const group = new THREE.Group();
  const panelGeo = geos.track(new THREE.BoxGeometry(0.95, 1.95, 0.035));
  const frame = new THREE.Mesh(panelGeo, mats.cabinetWhite);
  frame.position.y = 0.99;
  frame.castShadow = true;
  group.add(frame);

  const faceGeo = geos.track(new THREE.PlaneGeometry(0.92, 1.92));
  const front = new THREE.Mesh(faceGeo, mats.standeeMat);
  front.position.set(0, 0.99, 0.019);
  group.add(front);

  const back = new THREE.Mesh(faceGeo, mats.standeeMat);
  back.position.set(0, 0.99, -0.019);
  back.rotation.y = Math.PI;
  group.add(back);

  // Metal foot stabilizers
  const footGeo = geos.track(new THREE.BoxGeometry(0.14, 0.025, 0.42));
  for (const fx of [-0.34, 0.34]) {
    const foot = new THREE.Mesh(footGeo, mats.blackAluminum);
    foot.position.set(fx, 0.0125, 0);
    group.add(foot);
  }

  addContactShadow(group, mats, geos, 1.15, 0.56);
  return group;
}
