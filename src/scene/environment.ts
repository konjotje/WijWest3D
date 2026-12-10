import * as THREE from 'three';
import { CollisionWorld, ColliderBox2D } from './collision';
import { MaterialLibrary } from './materials';
import {
  GeometryTracker,
  create3DWallSign,
  createConferenceEnsemble,
  createKeyboardAndMouse,
  createKitchenette,
  createLoungeEnsemble,
  createMeetingChair,
  createPlantShelf,
  createPottedPlant,
  createReceptionDesk,
  createSingleWorkstation,
  createStandeeBanner,
  createStorageRack,
  createWallMonitor,
  createWorkstationCluster,
} from './furniture';

export interface InteractiveDoor {
  id: string;
  label: string;
  mesh: THREE.Group;
  closedX: number;
  openX: number;
  isOpen: boolean;
  collider: ColliderBox2D;
}

export interface BuiltScene {
  doors: InteractiveDoor[];
  dispose: () => void;
}

export function buildWijWestEnvironment(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  collisions: CollisionWorld
): BuiltScene {
  const geos = new GeometryTracker();
  const doors: InteractiveDoor[] = [];

  const ROOM_W = 18.0; // X: -9.0 to +9.0
  const ROOM_D = 8.4; // Z: -4.2 to +4.2
  const ROOM_H = 3.2; // Y: 0.0 to 3.2

  // ============================================================================
  // 1. INTERIOR FLOOR, CEILING & RECESSED SPOTLIGHTS
  // ============================================================================
  const floorGeo = geos.track(new THREE.PlaneGeometry(ROOM_W, ROOM_D));
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, mats.oakFloor);
  floor.receiveShadow = true;
  scene.add(floor);

  const ceilingGeo = geos.track(new THREE.PlaneGeometry(ROOM_W, ROOM_D));
  ceilingGeo.rotateX(Math.PI / 2);
  const ceiling = new THREE.Mesh(ceilingGeo, mats.acousticCeiling);
  ceiling.position.y = ROOM_H;
  scene.add(ceiling);

  // Solid roof slab above acoustic ceiling so exterior directional light never leaks through the roof
  const roofSlab = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(ROOM_W + 0.3, 0.18, ROOM_D + 0.3)),
    mats.blackAluminum
  );
  roofSlab.position.set(0, ROOM_H + 0.1, 0);
  roofSlab.castShadow = true;
  scene.add(roofSlab);

  // Recessed LED ceiling downlight fixtures (5x3 grid)
  const bezelGeo = geos.track(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 18));
  const lensGeo = geos.track(new THREE.CircleGeometry(0.085, 18));
  lensGeo.rotateX(Math.PI / 2);

  const lightXs = [-7.2, -3.6, 0.0, 3.6, 7.2];
  const lightZs = [-2.6, 0.0, 2.6];
  for (const lx of lightXs) {
    for (const lz of lightZs) {
      const bezel = new THREE.Mesh(bezelGeo, mats.blackAluminum);
      bezel.position.set(lx, ROOM_H - 0.01, lz);
      scene.add(bezel);

      const lens = new THREE.Mesh(lensGeo, mats.ceilingLedEmit);
      lens.position.set(lx, ROOM_H - 0.022, lz);
      scene.add(lens);
    }
  }

  // Warm interior PointLights (non-shadow casting for natural room balance)
  const fillLightCoords: [number, number, number, number][] = [
    [-6.2, 2.85, 0.4, 0.68],
    [-2.0, 2.85, -2.5, 0.62],
    [1.4, 2.85, -2.5, 0.62],
    [1.8, 2.85, 1.0, 0.75],
    [6.1, 2.85, -2.2, 0.68],
    [6.6, 2.85, 1.5, 0.65],
  ];
  for (const [fx, fy, fz, intensity] of fillLightCoords) {
    const pl = new THREE.PointLight(0xffd9ad, intensity, 6.8, 2.0);
    pl.position.set(fx, fy, fz);
    scene.add(pl);
  }

  // ============================================================================
  // 2. LIGHTING RIG (<= 3 SHADOW CASTERS + ROOM ENVIRONMENT)
  // ============================================================================
  const hemiLight = new THREE.HemisphereLight(0xfff1e0, 0x3a2e22, 0.28);
  hemiLight.position.set(0, 6, 0);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xfff5e8, 0.14);
  scene.add(ambientLight);

  // Shadow Caster 1: Soft mall daylight entering through the right-side glass facade
  const mallDaylight = new THREE.DirectionalLight(0xfff3e2, 0.68);
  mallDaylight.position.set(15.5, 3.1, 1.8);
  mallDaylight.target.position.set(4.0, 0.2, 0.0);
  mallDaylight.castShadow = true;
  mallDaylight.shadow.mapSize.set(2048, 2048);
  mallDaylight.shadow.camera.near = 1;
  mallDaylight.shadow.camera.far = 32;
  mallDaylight.shadow.camera.left = -11;
  mallDaylight.shadow.camera.right = 11;
  mallDaylight.shadow.camera.top = 7;
  mallDaylight.shadow.camera.bottom = -7;
  mallDaylight.shadow.bias = -0.0005;
  mallDaylight.shadow.normalBias = 0.02;
  scene.add(mallDaylight);
  scene.add(mallDaylight.target);

  // Shadow Caster 2: Overhead warm SpotLight on conference & reception zone
  const spotRight = new THREE.SpotLight(0xffdfb4, 5.2, 11, Math.PI * 0.42, 0.85, 1.6);
  spotRight.position.set(3.4, 3.12, 0.8);
  spotRight.target.position.set(3.4, 0, 0.8);
  spotRight.castShadow = true;
  spotRight.shadow.mapSize.set(1024, 1024);
  spotRight.shadow.bias = -0.0003;
  scene.add(spotRight);
  scene.add(spotRight.target);

  // Shadow Caster 3: Overhead warm SpotLight on workstations & cubicles
  const spotLeft = new THREE.SpotLight(0xffdfb4, 4.8, 11, Math.PI * 0.42, 0.85, 1.6);
  spotLeft.position.set(-4.2, 3.12, 0.4);
  spotLeft.target.position.set(-4.2, 0, 0.4);
  spotLeft.castShadow = true;
  spotLeft.shadow.mapSize.set(1024, 1024);
  spotLeft.shadow.bias = -0.0003;
  scene.add(spotLeft);
  scene.add(spotLeft.target);

  // ============================================================================
  // 3. PERIMETER WALLS, BASEBOARDS & ACCENT WALL
  // ============================================================================
  // Back wall left & center (x: -9.0 to +3.2, z = -4.2)
  const backWhiteGeo = geos.track(new THREE.BoxGeometry(12.2, ROOM_H, 0.14));
  const backWhite = new THREE.Mesh(backWhiteGeo, mats.drywallWhite);
  backWhite.position.set(-2.9, ROOM_H / 2, -4.27);
  backWhite.castShadow = true;
  backWhite.receiveShadow = true;
  scene.add(backWhite);

  // Back wall right: Pastel vertical striped accent wall (x: +3.2 to +9.0, z = -4.2)
  const accentGeo = geos.track(new THREE.PlaneGeometry(5.8, ROOM_H));
  const accentWall = new THREE.Mesh(accentGeo, mats.accentWall);
  accentWall.position.set(6.1, ROOM_H / 2, -4.19);
  accentWall.receiveShadow = true;
  scene.add(accentWall);

  const backRightBackingGeo = geos.track(new THREE.BoxGeometry(5.8, ROOM_H, 0.14));
  const backRightBacking = new THREE.Mesh(backRightBackingGeo, mats.drywallWhite);
  backRightBacking.position.set(6.1, ROOM_H / 2, -4.27);
  backRightBacking.castShadow = true;
  scene.add(backRightBacking);

  // 3D Illuminated WIJ WEST Sign mounted on the pastel accent wall
  const wallSign = create3DWallSign(mats, geos);
  wallSign.position.set(6.05, 2.08, -4.18);
  scene.add(wallSign);

  // Left wall (x = -9.0, z: -4.2 to +4.2)
  const leftWallGeo = geos.track(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D + 0.28));
  const leftWall = new THREE.Mesh(leftWallGeo, mats.drywallWhite);
  leftWall.position.set(-9.07, ROOM_H / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  // Baseboards along back and left walls
  const backBaseGeo = geos.track(new THREE.BoxGeometry(ROOM_W, 0.1, 0.02));
  const backBase = new THREE.Mesh(backBaseGeo, mats.baseboard);
  backBase.position.set(0, 0.05, -4.18);
  scene.add(backBase);

  const leftBaseGeo = geos.track(new THREE.BoxGeometry(0.02, 0.1, ROOM_D));
  const leftBase = new THREE.Mesh(leftBaseGeo, mats.baseboard);
  leftBase.position.set(-8.98, 0.05, 0);
  scene.add(leftBase);

  // Perimeter collisions for Back & Left walls
  collisions.addBox('wall-back', -9.2, 9.2, -4.4, -4.16);
  collisions.addBox('wall-left', -9.2, -8.96, -4.3, 4.3);

  // Left-side wall from entrance POV (z = +4.2): Solid Spaanplaat (Chipboard), NO windows
  const chipboardWallGeo = geos.track(new THREE.BoxGeometry(ROOM_W + 0.14, ROOM_H, 0.14));
  const chipboardWall = new THREE.Mesh(chipboardWallGeo, mats.chipboardWall);
  chipboardWall.position.set(0, ROOM_H / 2, 4.27);
  chipboardWall.castShadow = true;
  chipboardWall.receiveShadow = true;
  scene.add(chipboardWall);

  const frontBaseGeo = geos.track(new THREE.BoxGeometry(ROOM_W, 0.1, 0.02));
  const frontBase = new THREE.Mesh(frontBaseGeo, mats.baseboard);
  frontBase.position.set(0, 0.05, 4.18);
  scene.add(frontBase);

  collisions.addBox('wall-front', -9.2, 9.2, 4.16, 4.4);

  // ============================================================================
  // 4. RIGHT SIDE MALL-FACING GLASS FACADE & CENTERED DOUBLE ENTRANCE DOORS (x = +9.0)
  // ============================================================================
  // Bay 1: Back-right storefront glass (z: -4.2 to -1.2, width 3.0m)
  const rightGlass1 = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.025, 2.76, 3.0)),
    mats.clearGlass
  );
  rightGlass1.position.set(9.0, 1.4, -2.7);
  scene.add(rightGlass1);

  // Bay 2: Front-right storefront glass (z: +1.2 to +4.2, width 3.0m)
  const rightGlass2 = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.025, 2.76, 3.0)),
    mats.clearGlass
  );
  rightGlass2.position.set(9.0, 1.4, 2.7);
  scene.add(rightGlass2);

  // Top header & transom glass over centered doorway (z: -1.2 to +1.2, y: 2.45..3.2)
  const doorTransom = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.025, 0.65, 2.4)),
    mats.clearGlass
  );
  doorTransom.position.set(9.0, 2.78, 0.0);
  scene.add(doorTransom);

  const rightHeaderBeam = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.12, 0.1, ROOM_D + 0.1)),
    mats.blackAluminum
  );
  rightHeaderBeam.position.set(9.0, 3.15, 0);
  scene.add(rightHeaderBeam);

  const doorCrossbar = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.08, 0.08, 2.4)),
    mats.blackAluminum
  );
  doorCrossbar.position.set(9.0, 2.46, 0.0);
  scene.add(doorCrossbar);

  // Symmetrical vertical mullions along right glass facade
  const rightMullionGeo = geos.track(new THREE.BoxGeometry(0.08, ROOM_H, 0.065));
  for (const mz of [-4.16, -2.7, -1.2, 1.2, 2.7, 4.18]) {
    const m = new THREE.Mesh(rightMullionGeo, mats.blackAluminum);
    m.position.set(9.0, ROOM_H / 2, mz);
    m.castShadow = true;
    scene.add(m);
  }

  // Bottom aluminum kickplates on fixed glass bays
  for (const sillZ of [-2.7, 2.7]) {
    const sill = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.08, 0.08, 3.0)),
      mats.blackAluminum
    );
    sill.position.set(9.0, 0.04, sillZ);
    scene.add(sill);
  }

  // Double Commercial Glass Entrance Doors (centered at z = 0, swung open outward into mall concourse)
  function createCommercialGlassDoor(hingeZ: number, swingDir: number) {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(9.0, 0, hingeZ);
    // Open outward ~82 deg into the mall concourse
    doorPivot.rotation.y = swingDir * (Math.PI * 0.45);

    const dw = 1.15;
    const dh = 2.42;
    // Aluminum perimeter rails
    const stileGeo = geos.track(new THREE.BoxGeometry(0.045, dh, 0.05));
    const hingeStile = new THREE.Mesh(stileGeo, mats.blackAluminum);
    hingeStile.position.set(0, dh / 2, swingDir * -0.025);
    doorPivot.add(hingeStile);

    const latchStile = new THREE.Mesh(stileGeo, mats.blackAluminum);
    latchStile.position.set(0, dh / 2, swingDir * -(dw - 0.025));
    doorPivot.add(latchStile);

    const railGeo = geos.track(new THREE.BoxGeometry(0.045, 0.08, dw));
    const botRail = new THREE.Mesh(railGeo, mats.blackAluminum);
    botRail.position.set(0, 0.04, swingDir * -(dw / 2));
    doorPivot.add(botRail);

    const topRail = new THREE.Mesh(railGeo, mats.blackAluminum);
    topRail.position.set(0, dh - 0.04, swingDir * -(dw / 2));
    doorPivot.add(topRail);

    // Glass pane
    const pane = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.018, dh - 0.16, dw - 0.1)),
      mats.clearGlass
    );
    pane.position.set(0, dh / 2, swingDir * -(dw / 2));
    doorPivot.add(pane);

    // Brushed steel pull handles (both sides)
    const handleGeo = geos.track(new THREE.CylinderGeometry(0.016, 0.016, 0.65, 12));
    for (const side of [-0.06, 0.06]) {
      const h = new THREE.Mesh(handleGeo, mats.brushedSteel);
      h.position.set(side, 1.12, swingDir * -(dw - 0.14));
      doorPivot.add(h);
    }
    scene.add(doorPivot);
  }
  createCommercialGlassDoor(-1.18, -1); // swings toward -Z outward
  createCommercialGlassDoor(1.18, 1); // swings toward +Z outward

  // Colliders for fixed glass bays (leaving centered doorway z: -1.18..+1.18 completely passable!)
  collisions.addBox('facade-right-north', 8.92, 9.12, -4.3, -1.18);
  collisions.addBox('facade-right-south', 8.92, 9.12, 1.18, 4.3);

  // "Welkom" Entry Mat right inside centered entrance
  const matGeo = geos.track(new THREE.BoxGeometry(1.35, 0.014, 1.9));
  const welcomeMatMesh = new THREE.Mesh(matGeo, mats.welcomeMat);
  welcomeMatMesh.position.set(8.22, 0.007, 0.0);
  welcomeMatMesh.receiveShadow = true;
  scene.add(welcomeMatMesh);

  // ============================================================================
  // 5. SHOPPING MALL CONCOURSE OUTSIDE RIGHT & FRONT-RIGHT GLASS FACADE
  // ============================================================================
  const mallGroup = new THREE.Group();
  const mallFloorGeo = geos.track(new THREE.PlaneGeometry(14, 22));
  mallFloorGeo.rotateX(-Math.PI / 2);
  const mallFloor = new THREE.Mesh(mallFloorGeo, mats.mallFloor);
  mallFloor.position.set(16.0, -0.005, 1.0);
  mallFloor.receiveShadow = true;
  mallGroup.add(mallFloor);

  // Front-right exterior mall apron
  const mallApronGeo = geos.track(new THREE.PlaneGeometry(12, 8));
  mallApronGeo.rotateX(-Math.PI / 2);
  const mallApron = new THREE.Mesh(mallApronGeo, mats.mallFloor);
  mallApron.position.set(4.0, -0.005, 8.2);
  mallApron.receiveShadow = true;
  mallGroup.add(mallApron);

  // High shopping mall ceiling (y = 5.4m) with architectural skylight coffers & acoustic ribs
  const mallCeilingGeo = geos.track(new THREE.PlaneGeometry(24, 26));
  mallCeilingGeo.rotateX(Math.PI / 2);
  const mallCeiling = new THREE.Mesh(mallCeilingGeo, mats.mallWall);
  mallCeiling.position.set(14.0, 5.4, 2.0);
  mallGroup.add(mallCeiling);

  const ribGeo = geos.track(new THREE.BoxGeometry(0.18, 0.45, 22));
  const ledCoveGeo = geos.track(new THREE.BoxGeometry(0.12, 0.06, 20));
  for (let rx = 10.5; rx <= 20.5; rx += 2.5) {
    const rib = new THREE.Mesh(ribGeo, mats.oakSlat);
    rib.position.set(rx, 5.18, 1.0);
    mallGroup.add(rib);

    const cove = new THREE.Mesh(ledCoveGeo, mats.ceilingLedEmit);
    cove.position.set(rx + 1.25, 5.36, 1.0);
    mallGroup.add(cove);
  }

  // Opposite mall storefronts (at x = +18.5) visible through the glass facade
  const oppWall = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.4, 5.4, 22)),
    mats.mallWall
  );
  oppWall.position.set(18.6, 2.7, 1.0);
  mallGroup.add(oppWall);

  // Opposite shop window displays with warm glow & wood trim
  const shopColors = [0xfef3c7, 0xe0f2fe, 0xfce7f3];
  for (let s = 0; s < 3; s++) {
    const sz = -4.5 + s * 5.5;
    const dispBg = new THREE.Mesh(
      geos.track(new THREE.PlaneGeometry(0.1, 2.8)),
      new THREE.MeshStandardMaterial({
        color: shopColors[s],
        emissive: shopColors[s],
        emissiveIntensity: 0.35,
      })
    );
    dispBg.rotation.y = -Math.PI / 2;
    dispBg.scale.set(42, 1, 1);
    dispBg.position.set(18.35, 1.5, sz);
    mallGroup.add(dispBg);

    const shopFascia = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.35, 1.2, 4.8)),
      mats.cabinetDarkWood
    );
    shopFascia.position.set(18.25, 3.6, sz);
    mallGroup.add(shopFascia);
  }

  // Mall concourse lighting (softened)
  const mallLight1 = new THREE.PointLight(0xfff5e6, 2.2, 18, 1.4);
  mallLight1.position.set(13.5, 4.8, -1.5);
  mallGroup.add(mallLight1);

  const mallLight2 = new THREE.PointLight(0xfff5e6, 2.2, 18, 1.4);
  mallLight2.position.set(13.5, 4.8, 4.5);
  mallGroup.add(mallLight2);

  // Mall pedestrian bench & large planter outside entrance
  for (const bz of [-2.4, 4.4]) {
    const bench = new THREE.Group();
    bench.position.set(13.6, 0, bz);
    const seat = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.65, 0.08, 1.9)),
      mats.oakTableTop
    );
    seat.position.y = 0.44;
    seat.castShadow = true;
    bench.add(seat);
    for (const lz of [-0.7, 0.7]) {
      const leg = new THREE.Mesh(
        geos.track(new THREE.BoxGeometry(0.55, 0.4, 0.08)),
        mats.blackAluminum
      );
      leg.position.set(0, 0.2, lz);
      bench.add(leg);
    }
    mallGroup.add(bench);
    collisions.addCentered(`mall-bench-${bz}`, 13.6, bz, 0.7, 1.95);
  }

  const mallPlant = createPottedPlant(mats, geos, 'tall');
  mallPlant.position.set(10.6, 0, 4.6);
  mallGroup.add(mallPlant);
  collisions.addCentered('mall-plant', 10.6, 4.6, 0.65, 0.65);

  // Mall perimeter colliders (so user can walk outside onto concourse without falling off world)
  collisions.addBox('mall-bound-east', 15.8, 16.5, -6.5, 8.5);
  collisions.addBox('mall-bound-north', 9.0, 16.5, -5.8, -5.2);
  collisions.addBox('mall-bound-south', 9.0, 16.5, 6.2, 6.8);

  scene.add(mallGroup);

  // ============================================================================
  // 6. REAR-LEFT WC, VOORPORTAALTJE, OPEN KEUKENTJE & STORAGE (x: -9.0 to -3.7)
  // ============================================================================
  const rrGroup = new THREE.Group();

  // --- 6A. WC Room (x: -9.0 to -7.45, z: -4.2 to -1.95) ---
  const wcFloor = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(1.55, 2.25)),
    mats.restroomTile
  );
  wcFloor.rotation.x = -Math.PI / 2;
  wcFloor.position.set(-8.225, 0.004, -3.075);
  wcFloor.receiveShadow = true;
  rrGroup.add(wcFloor);

  // Dark grey tiled interior walls inside WC (back, left, inner front)
  const wcBackTile = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(1.55, 2.4)),
    mats.restroomTile
  );
  wcBackTile.position.set(-8.225, 1.2, -4.185);
  rrGroup.add(wcBackTile);

  const wcLeftTile = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(2.25, 2.4)),
    mats.restroomTile
  );
  wcLeftTile.rotation.y = Math.PI / 2;
  wcLeftTile.position.set(-8.985, 1.2, -3.075);
  rrGroup.add(wcLeftTile);

  const wcFrontTile = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(1.55, 2.4)),
    mats.restroomTile
  );
  wcFrontTile.rotation.y = Math.PI;
  wcFrontTile.position.set(-8.225, 1.2, -2.015);
  rrGroup.add(wcFrontTile);

  // Solid white drywall front wall of WC (full height 3.2m, NO glass)
  const wcFrontWall = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(1.6, ROOM_H, 0.12)),
    mats.drywallWhite
  );
  wcFrontWall.position.set(-8.2, ROOM_H / 2, -1.95);
  wcFrontWall.castShadow = true;
  wcFrontWall.receiveShadow = true;
  rrGroup.add(wcFrontWall);

  // Exterior baseboard along WC & Voorportaaltje front
  const wcFrontBase = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(1.6, 0.1, 0.02)),
    mats.baseboard
  );
  wcFrontBase.position.set(-8.2, 0.05, -1.88);
  rrGroup.add(wcFrontBase);

  // Partition wall between WC & Voorportaaltje (x = -7.45) with interior doorway (z: -3.52..-2.60)
  const wcPartBack = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.1, ROOM_H, 0.68)),
    mats.drywallWhite
  );
  wcPartBack.position.set(-7.45, ROOM_H / 2, -3.86);
  wcPartBack.castShadow = true;
  wcPartBack.receiveShadow = true;
  rrGroup.add(wcPartBack);

  const wcPartFront = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.1, ROOM_H, 0.65)),
    mats.drywallWhite
  );
  wcPartFront.position.set(-7.45, ROOM_H / 2, -2.275);
  wcPartFront.castShadow = true;
  wcPartFront.receiveShadow = true;
  rrGroup.add(wcPartFront);

  const wcDoorHeader = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.1, 1.02, 0.92)),
    mats.drywallWhite
  );
  wcDoorHeader.position.set(-7.45, 2.69, -3.06);
  wcDoorHeader.castShadow = true;
  rrGroup.add(wcDoorHeader);

  // Open interior white door between WC and Voorportaaltje (hinged at z = -2.60, swung into WC)
  const wcDoorPivot = new THREE.Group();
  wcDoorPivot.position.set(-7.48, 0, -2.62);
  wcDoorPivot.rotation.y = Math.PI * 0.45;
  const wcDoorLeaf = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.04, 2.14, 0.86)),
    mats.cabinetWhite
  );
  wcDoorLeaf.position.set(0, 1.07, -0.43);
  wcDoorLeaf.castShadow = true;
  wcDoorPivot.add(wcDoorLeaf);
  for (const hx of [-0.032, 0.032]) {
    const handle = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.025, 0.025, 0.12)),
      mats.brushedSteel
    );
    handle.position.set(hx, 1.04, -0.76);
    wcDoorPivot.add(handle);
  }
  rrGroup.add(wcDoorPivot);

  // Wall-mounted white porcelain toilet on far-left wall (x = -8.98, z = -3.08, facing +X)
  const cisternBox = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.16, 1.15, 0.58)),
    mats.drywallWhite
  );
  cisternBox.position.set(-8.9, 0.575, -3.08);
  cisternBox.castShadow = true;
  rrGroup.add(cisternBox);

  const flushPlate = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.015, 0.14, 0.22)),
    mats.brushedSteel
  );
  flushPlate.position.set(-8.815, 1.02, -3.08);
  rrGroup.add(flushPlate);

  const toiletBase = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.18, 0.13, 0.34, 18)),
    mats.ceramicPorcelain
  );
  toiletBase.position.set(-8.63, 0.25, -3.08);
  toiletBase.castShadow = true;
  rrGroup.add(toiletBase);

  const toiletRim = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.2, 0.18, 0.06, 18)),
    mats.ceramicPorcelain
  );
  toiletRim.scale.set(1.22, 1, 0.94);
  toiletRim.position.set(-8.62, 0.43, -3.08);
  toiletRim.castShadow = true;
  rrGroup.add(toiletRim);

  const toiletLid = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 18)),
    mats.ceramicPorcelain
  );
  toiletLid.scale.set(1.18, 1, 0.92);
  toiletLid.position.set(-8.62, 0.475, -3.08);
  rrGroup.add(toiletLid);

  const wcLight = new THREE.PointLight(0xffebd2, 0.55, 4.5, 2.0);
  wcLight.position.set(-8.22, 2.85, -3.08);
  rrGroup.add(wcLight);

  // --- 6B. Voorportaaltje van de WC (x: -7.45 to -5.75, z: -4.2 to -1.95) ---
  const vpFloor = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(1.7, 2.25)),
    mats.vestibuleTile
  );
  vpFloor.rotation.x = -Math.PI / 2;
  vpFloor.position.set(-6.6, 0.004, -3.075);
  vpFloor.receiveShadow = true;
  rrGroup.add(vpFloor);

  // Right partition wall separating Voorportaaltje and Keukentje (x = -5.75)
  const vpRightWall = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.1, ROOM_H, 2.3)),
    mats.drywallWhite
  );
  vpRightWall.position.set(-5.75, ROOM_H / 2, -3.05);
  vpRightWall.castShadow = true;
  vpRightWall.receiveShadow = true;
  rrGroup.add(vpRightWall);

  // Front drywall of Voorportaaltje (z = -1.95) with doorway (x: -7.06 to -6.14)
  const vpFrontL = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.39, ROOM_H, 0.12)),
    mats.drywallWhite
  );
  vpFrontL.position.set(-7.255, ROOM_H / 2, -1.95);
  vpFrontL.castShadow = true;
  vpFrontL.receiveShadow = true;
  rrGroup.add(vpFrontL);

  const vpFrontR = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.44, ROOM_H, 0.12)),
    mats.drywallWhite
  );
  vpFrontR.position.set(-5.92, ROOM_H / 2, -1.95);
  vpFrontR.castShadow = true;
  vpFrontR.receiveShadow = true;
  rrGroup.add(vpFrontR);

  const vpDoorHeader = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.92, 1.02, 0.12)),
    mats.drywallWhite
  );
  vpDoorHeader.position.set(-6.6, 2.69, -1.95);
  vpDoorHeader.castShadow = true;
  rrGroup.add(vpDoorHeader);

  const vpFrontBaseR = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.44, 0.1, 0.02)),
    mats.baseboard
  );
  vpFrontBaseR.position.set(-5.92, 0.05, -1.88);
  rrGroup.add(vpFrontBaseR);

  const vpFrontBaseL = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.39, 0.1, 0.02)),
    mats.baseboard
  );
  vpFrontBaseL.position.set(-7.255, 0.05, -1.88);
  rrGroup.add(vpFrontBaseL);

  // Door frame trim & open white entrance door to Voorportaaltje (hinged at left jamb -7.05)
  const vpFrameL = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.04, 2.18, 0.14)),
    mats.cabinetWhite
  );
  vpFrameL.position.set(-7.05, 1.09, -1.95);
  rrGroup.add(vpFrameL);

  const vpFrameR = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.04, 2.18, 0.14)),
    mats.cabinetWhite
  );
  vpFrameR.position.set(-6.15, 1.09, -1.95);
  rrGroup.add(vpFrameR);

  const vpFrameTop = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.94, 0.04, 0.14)),
    mats.cabinetWhite
  );
  vpFrameTop.position.set(-6.6, 2.18, -1.95);
  rrGroup.add(vpFrameTop);

  const vpDoorPivot = new THREE.Group();
  vpDoorPivot.position.set(-7.03, 0, -1.98);
  vpDoorPivot.rotation.y = Math.PI * 0.44;
  const vpDoorLeaf = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.86, 2.14, 0.04)),
    mats.cabinetWhite
  );
  vpDoorLeaf.position.set(0.43, 1.07, 0);
  vpDoorLeaf.castShadow = true;
  vpDoorPivot.add(vpDoorLeaf);
  for (const hz of [-0.032, 0.032]) {
    const handle = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.12, 0.025, 0.025)),
      mats.brushedSteel
    );
    handle.position.set(0.76, 1.04, hz);
    vpDoorPivot.add(handle);
  }
  rrGroup.add(vpDoorPivot);

  // Small sleek sign plaque beside Voorportaaltje door
  const wcPlaque = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.14, 0.14, 0.012)),
    mats.blackAluminum
  );
  wcPlaque.position.set(-5.92, 1.54, -1.885);
  rrGroup.add(wcPlaque);

  // Vanity cabinet + hand sink + faucet + mirror along right wall (x = -6.01, z = -2.65)
  const vanityCab = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.42, 0.78, 1.12)),
    mats.cabinetWhite
  );
  vanityCab.position.set(-6.01, 0.39, -2.66);
  vanityCab.castShadow = true;
  vanityCab.receiveShadow = true;
  rrGroup.add(vanityCab);

  const vanityTop = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.44, 0.035, 1.14)),
    mats.receptionCounterTop
  );
  vanityTop.position.set(-6.01, 0.798, -2.66);
  rrGroup.add(vanityTop);

  const vpSinkBasin = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.32, 0.08, 0.44)),
    mats.ceramicPorcelain
  );
  vpSinkBasin.position.set(-6.02, 0.835, -2.4);
  rrGroup.add(vpSinkBasin);

  const vpFaucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.86, 0.82, -2.4),
    new THREE.Vector3(-5.86, 1.01, -2.4),
    new THREE.Vector3(-5.97, 1.02, -2.4),
  ]);
  const vpFaucet = new THREE.Mesh(
    geos.track(new THREE.TubeGeometry(vpFaucetCurve, 10, 0.01, 8, false)),
    mats.brushedSteel
  );
  rrGroup.add(vpFaucet);

  // Wall mirror above sink on right wall
  const mirrorFrame = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.02, 0.85, 0.58)),
    mats.blackAluminum
  );
  mirrorFrame.position.set(-5.81, 1.48, -2.4);
  rrGroup.add(mirrorFrame);

  const mirrorGlass = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.015, 0.79, 0.52)),
    mats.brushedSteel
  );
  mirrorGlass.position.set(-5.822, 1.48, -2.4);
  rrGroup.add(mirrorGlass);

  // Compact towel/water dispenser unit along right wall behind vanity (z = -3.62)
  const vpPedestal = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.42, 0.82, 0.54)),
    mats.cabinetWhite
  );
  vpPedestal.position.set(-6.01, 0.41, -3.62);
  vpPedestal.castShadow = true;
  rrGroup.add(vpPedestal);

  const vpDispenser = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.24, 0.28, 0.26)),
    mats.blackAluminum
  );
  vpDispenser.position.set(-5.98, 0.96, -3.62);
  rrGroup.add(vpDispenser);

  const vpLight = new THREE.PointLight(0xffebd2, 0.62, 4.5, 2.0);
  vpLight.position.set(-6.6, 2.85, -3.08);
  rrGroup.add(vpLight);

  scene.add(rrGroup);

  // WC & Voorportaaltje Colliders (both doorways remain passable!)
  collisions.addBox('wc-front-wall', -9.05, -7.4, -2.02, -1.88);
  collisions.addBox('wc-part-back', -7.51, -7.39, -4.25, -3.5);
  collisions.addBox('wc-part-front', -7.51, -7.39, -2.62, -1.88);
  collisions.addCentered('wc-toilet', -8.68, -3.08, 0.56, 0.46);
  collisions.addBox('vp-front-l', -7.5, -7.04, -2.02, -1.88);
  collisions.addBox('vp-front-r', -6.16, -5.7, -2.02, -1.88);
  collisions.addBox('vp-right-wall', -5.82, -5.68, -4.25, -1.88);
  collisions.addCentered('vp-vanity', -6.01, -3.02, 0.46, 1.82);

  // --- 6C. Open-Front Keukentje Alcove (x: -5.75 to -3.74, z: -4.2 to -1.95) ---
  // Counter runs along the left kitchen wall (x = -5.36) facing +X, sink at back, grey fridge at front
  const kitchenette = createKitchenette(mats, geos);
  kitchenette.position.set(-5.36, 0, -3.08);
  kitchenette.rotation.y = Math.PI / 2;
  scene.add(kitchenette);
  collisions.addCentered('kitchenette', -5.36, -3.08, 0.72, 2.2);

  const kitchenLight = new THREE.PointLight(0xffebd2, 0.65, 4.8, 2.0);
  kitchenLight.position.set(-4.65, 2.85, -3.05);
  scene.add(kitchenLight);

  // Far-left Storage Rack & Archive Cabinets (in front of WC solid wall, leaving doorway clear)
  const rack1 = createStorageRack(mats, geos);
  rack1.position.set(-8.45, 0, -1.16);
  rack1.rotation.y = Math.PI / 2;
  scene.add(rack1);
  collisions.addCentered('storage-rack', -8.45, -1.16, 0.65, 1.28);

  const fileCab = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.6, 1.25, 0.95)),
    mats.cabinetWhite
  );
  fileCab.position.set(-8.55, 0.625, 0.25);
  fileCab.castShadow = true;
  fileCab.receiveShadow = true;
  scene.add(fileCab);
  collisions.addCentered('file-cabinet', -8.55, 0.25, 0.66, 1.0);

  const tallLocker = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.6, 1.95, 1.1)),
    mats.oakTableTop
  );
  tallLocker.position.set(-8.55, 0.975, 1.45);
  tallLocker.castShadow = true;
  tallLocker.receiveShadow = true;
  scene.add(tallLocker);
  collisions.addCentered('tall-locker', -8.55, 1.45, 0.66, 1.15);

  // Front-left Standee Banner + Plant
  const standee = createStandeeBanner(mats, geos);
  standee.position.set(-8.1, 0, 3.25);
  standee.rotation.y = 0.42;
  scene.add(standee);
  collisions.addCentered('standee-banner', -8.1, 3.25, 0.9, 0.6);

  const frontLeftPlant = createPottedPlant(mats, geos, 'tall');
  frontLeftPlant.position.set(-7.15, 0, 3.55);
  scene.add(frontLeftPlant);
  collisions.addCentered('plant-front-left', -7.15, 3.55, 0.6, 0.6);

  // ============================================================================
  // 7. TWO GLASS-ENCLOSED MEETING CUBICLES (Rear Center: x = -3.7 to +3.1)
  // ============================================================================
  function buildMeetingCubicle(
    id: string,
    label: string,
    xMin: number,
    xMax: number,
    posterMat: THREE.Material,
    wallMat: THREE.Material
  ) {
    const zBack = -4.18;
    const zFront = -1.1;
    const cH = 2.65;
    const width = xMax - xMin;
    const cx = (xMin + xMax) / 2;

    // Crisp white structural outer shell (header fascia & exterior side walls)
    const headerFront = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(width + 0.14, 0.55, 0.14)),
      mats.drywallWhite
    );
    headerFront.position.set(cx, 2.925, zFront);
    headerFront.castShadow = true;
    headerFront.receiveShadow = true;
    scene.add(headerFront);

    // Black aluminum perimeter posts framing the glass front
    const postGeo = geos.track(new THREE.BoxGeometry(0.06, cH, 0.07));
    for (const px of [xMin + 0.07, xMax - 0.07]) {
      const post = new THREE.Mesh(postGeo, mats.blackAluminum);
      post.position.set(px, cH / 2, zFront);
      post.castShadow = true;
      scene.add(post);
    }
    const topRail = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(width - 0.08, 0.06, 0.08)),
      mats.blackAluminum
    );
    topRail.position.set(cx, cH - 0.03, zFront);
    scene.add(topRail);

    // Solid white drywall outer side walls & center divider (full height 3.2m)
    const wallDepth = zFront - zBack + 0.08;
    const wallCenterZ = (zBack + zFront) / 2 + 0.02;
    const sideWallGeo = geos.track(new THREE.BoxGeometry(0.12, ROOM_H, wallDepth));

    const leftSideWall = new THREE.Mesh(sideWallGeo, mats.drywallWhite);
    leftSideWall.position.set(xMin, ROOM_H / 2, wallCenterZ);
    leftSideWall.castShadow = true;
    leftSideWall.receiveShadow = true;
    scene.add(leftSideWall);

    if (id === 'cubicle-2') {
      const rightSideWall = new THREE.Mesh(sideWallGeo, mats.drywallWhite);
      rightSideWall.position.set(xMax, ROOM_H / 2, wallCenterZ);
      rightSideWall.castShadow = true;
      rightSideWall.receiveShadow = true;
      scene.add(rightSideWall);
      collisions.addBox('cubicle-right-wall', xMax - 0.08, xMax + 0.08, zBack, zFront + 0.04);
    }
    collisions.addBox(`${id}-left-wall`, xMin - 0.08, xMin + 0.08, zBack, zFront + 0.04);

    // Interior-only colored wall lining panels (back, inner left, inner right)
    const backWallPanel = new THREE.Mesh(
      geos.track(new THREE.PlaneGeometry(width - 0.12, ROOM_H)),
      wallMat
    );
    backWallPanel.position.set(cx, ROOM_H / 2, zBack - 0.005);
    backWallPanel.receiveShadow = true;
    scene.add(backWallPanel);

    const innerSideGeo = geos.track(new THREE.PlaneGeometry(wallDepth - 0.1, ROOM_H));
    const innerLeftPanel = new THREE.Mesh(innerSideGeo, wallMat);
    innerLeftPanel.rotation.y = Math.PI / 2;
    innerLeftPanel.position.set(xMin + 0.064, ROOM_H / 2, wallCenterZ - 0.02);
    innerLeftPanel.receiveShadow = true;
    scene.add(innerLeftPanel);

    const innerRightPanel = new THREE.Mesh(innerSideGeo, wallMat);
    innerRightPanel.rotation.y = -Math.PI / 2;
    innerRightPanel.position.set(xMax - 0.064, ROOM_H / 2, wallCenterZ - 0.02);
    innerRightPanel.receiveShadow = true;
    scene.add(innerRightPanel);

    // Front glass fixed panel (left half) + Sliding glass door (right half)
    const innerLeft = xMin + 0.08;
    const innerRight = xMax - 0.08;
    const innerW = innerRight - innerLeft;
    const fixedW = innerW * 0.54;
    const fixedGlass = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(fixedW, cH - 0.06, 0.02)),
      mats.clearGlass
    );
    fixedGlass.position.set(innerLeft + fixedW / 2, (cH - 0.06) / 2, zFront);
    scene.add(fixedGlass);

    const midPost = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.055, cH, 0.06)),
      mats.blackAluminum
    );
    midPost.position.set(innerLeft + fixedW, cH / 2, zFront);
    scene.add(midPost);

    collisions.addBox(`${id}-front-fixed`, xMin, innerLeft + fixedW + 0.05, zFront - 0.06, zFront + 0.06);

    // Sliding Door (leaves ~1.4m wide doorway open by default!)
    const doorW = innerW - fixedW;
    const doorGroup = new THREE.Group();
    const closedX = innerLeft + fixedW + doorW / 2;
    const openX = innerLeft + fixedW - doorW * 0.42; // slid left behind fixed glass
    doorGroup.position.set(openX, 0, zFront + 0.045);

    const doorFrame = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(doorW, cH - 0.08, 0.025)),
      mats.clearGlass
    );
    doorFrame.position.y = (cH - 0.08) / 2;
    doorGroup.add(doorFrame);

    const doorEdgeL = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.04, cH - 0.08, 0.04)),
      mats.blackAluminum
    );
    doorEdgeL.position.set(-doorW / 2 + 0.02, (cH - 0.08) / 2, 0);
    doorGroup.add(doorEdgeL);

    const doorEdgeR = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.04, cH - 0.08, 0.04)),
      mats.blackAluminum
    );
    doorEdgeR.position.set(doorW / 2 - 0.02, (cH - 0.08) / 2, 0);
    doorGroup.add(doorEdgeR);

    const doorHandle = new THREE.Mesh(
      geos.track(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 10)),
      mats.blackAluminum
    );
    doorHandle.position.set(doorW / 2 - 0.1, 1.08, 0.03);
    doorGroup.add(doorHandle);

    scene.add(doorGroup);
    const doorCollider = collisions.addBox(
      `${id}-door`,
      xMin + fixedW,
      xMax,
      zFront - 0.05,
      zFront + 0.05
    );
    doorCollider.active = false; // Open by default so user can walk inside!

    doors.push({
      id,
      label,
      mesh: doorGroup,
      closedX,
      openX,
      isOpen: true,
      collider: doorCollider,
    });

    // Framed Poster centered on Rear Wall
    const frameMesh = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.96, 1.24, 0.03)),
      mats.blackAluminum
    );
    frameMesh.position.set(cx, 1.86, zBack + 0.02);
    scene.add(frameMesh);

    const posterMesh = new THREE.Mesh(
      geos.track(new THREE.PlaneGeometry(0.9, 1.18)),
      posterMat
    );
    posterMesh.position.set(cx, 1.86, zBack + 0.038);
    scene.add(posterMesh);

    // Room Z-center (middle between rear wall and glass front)
    const cz = (zBack + zFront) / 2; // -2.64

    // Wall-mounted Monitor on the LEFT wall (x = xMin + 0.066), centered in Z above the table
    const wallMonitor = createWallMonitor(mats, geos);
    wallMonitor.position.set(xMin + 0.066, 1.48, cz);
    wallMonitor.rotation.y = Math.PI / 2;
    scene.add(wallMonitor);

    // Interior Meeting Table in the middle of the room (Z = cz), pushed flush against the LEFT wall
    const tblW = 1.75; // extends along X into the center of the room
    const tblD = 0.85; // width along Z
    const tblX = xMin + 0.064 + tblW / 2 + 0.01;
    const tblTop = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(tblW, 0.036, tblD)),
      mats.oakTableTop
    );
    tblTop.position.set(tblX, 0.73, cz);
    tblTop.castShadow = true;
    tblTop.receiveShadow = true;
    scene.add(tblTop);

    const tblLegGeo = geos.track(new THREE.BoxGeometry(0.04, 0.71, tblD - 0.1));
    for (const sx of [-tblW / 2 + 0.08, tblW / 2 - 0.08]) {
      const leg = new THREE.Mesh(tblLegGeo, mats.cabinetWhite);
      leg.position.set(tblX + sx, 0.355, cz);
      leg.castShadow = true;
      scene.add(leg);
    }

    // Keyboard & Mouse on the table facing the left-wall monitor (-X)
    const kbMouse = createKeyboardAndMouse(mats, geos);
    kbMouse.position.set(xMin + 0.56, 0.748, cz);
    kbMouse.rotation.y = Math.PI / 2;
    scene.add(kbMouse);

    // 4 Grey Chairs along both long sides of the table (2 back/north, 2 front/south)
    for (const chx of [-0.42, 0.42]) {
      const cNorth = createMeetingChair(mats, geos, mats.fabricGrey);
      cNorth.position.set(tblX + chx, 0, cz - tblD / 2 - 0.22);
      scene.add(cNorth);

      const cSouth = createMeetingChair(mats, geos, mats.fabricGrey);
      cSouth.position.set(tblX + chx, 0, cz + tblD / 2 + 0.22);
      cSouth.rotation.y = Math.PI;
      scene.add(cSouth);
    }

    collisions.addCentered(`${id}-table`, tblX, cz, tblW + 0.16, tblD + 0.62);

    // Corner floor plant in rear-right corner + small plant on table
    const pCorner = createPottedPlant(mats, geos, 'tall');
    pCorner.position.set(xMax - 0.42, 0, -3.74);
    scene.add(pCorner);

    const pDesk = createPottedPlant(mats, geos, 'small');
    pDesk.position.set(tblX + 0.64, 0.748, cz - 0.22);
    scene.add(pDesk);
  }

  buildMeetingCubicle(
    'cubicle-1',
    'Meeting Room: Samen sterker',
    -3.68,
    -0.3,
    mats.posterSamenMat,
    mats.cubicleYellowWall
  );
  buildMeetingCubicle(
    'cubicle-2',
    'Meeting Room: Dichtbij voor jou',
    -0.3,
    3.08,
    mats.posterDichtbijMat,
    mats.cubiclePinkWall
  );

  // ============================================================================
  // 8. OPEN-PLAN MAIN INTERIOR FURNISHINGS (NO CENTRAL WALL!)
  // ============================================================================
  // Center-Left: Double Row Computer Workstations (4 seats)
  const workstations = createWorkstationCluster(mats, geos);
  workstations.position.set(-5.7, 0, 1.55);
  scene.add(workstations);
  collisions.addCentered('workstations-cluster', -5.7, 1.55, 2.35, 2.75);

  // Center-Left: Large Rectangular Conference Table with 10 Grey Chairs (swapped with small table)
  const conference = createConferenceEnsemble(mats, geos);
  conference.position.set(-1.65, 0, 1.3);
  scene.add(conference);
  collisions.addCentered('conference-table', -1.65, 1.3, 3.85, 2.05);

  // Center-Right: Small Single Coordinator Table / Desk
  const singleWs = createSingleWorkstation(mats, geos);
  singleWs.position.set(2.35, 0, 1.3);
  scene.add(singleWs);
  collisions.addCentered('workstation-single', 2.35, 1.3, 1.75, 1.45);

  // Front-Right (shifted forward from spaanplaat wall so visitor can walk & stand behind it): Curved Wooden-Slat Reception Desk
  const reception = createReceptionDesk(mats, geos);
  reception.position.set(6.55, 0, 2.76);
  reception.rotation.y = Math.PI; // slatted front + WIJ WEST logo face into the open space
  scene.add(reception);
  collisions.addCentered('reception-desk', 6.55, 2.76, 2.12, 0.9);

  // Back-Right: Lounge Ensemble (Sofa, Pink Armchairs, Rug, Coffee Table)
  const lounge = createLoungeEnsemble(mats, geos);
  lounge.position.set(6.05, 0, -2.95);
  scene.add(lounge);
  collisions.addCentered('lounge-sofa', 6.05, -3.73, 2.3, 0.9);
  collisions.addCentered('lounge-chair-l', 4.7, -2.59, 0.72, 0.72);
  collisions.addCentered('lounge-chair-r', 7.4, -2.59, 0.72, 0.72);
  collisions.addCentered('lounge-coffee', 6.05, -2.47, 0.85, 0.85);

  // Lounge Tall Plant & Corner Plant Shelf
  const loungePlant = createPottedPlant(mats, geos, 'tall');
  loungePlant.position.set(3.68, 0, -3.65);
  scene.add(loungePlant);
  collisions.addCentered('lounge-tall-plant', 3.68, -3.65, 0.6, 0.6);

  const plantShelf = createPlantShelf(mats, geos);
  plantShelf.position.set(8.36, 0, -3.78);
  scene.add(plantShelf);
  collisions.addCentered('plant-shelf', 8.36, -3.78, 1.0, 0.45);

  return {
    doors,
    dispose: () => {
      geos.dispose();
    },
  };
}
