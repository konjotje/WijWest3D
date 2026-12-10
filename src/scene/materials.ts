import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface MaterialLibrary {
  oakFloor: THREE.MeshStandardMaterial;
  oakTableTop: THREE.MeshStandardMaterial;
  oakSlat: THREE.MeshStandardMaterial;
  drywallWhite: THREE.MeshStandardMaterial;
  cubicleYellowWall: THREE.MeshStandardMaterial;
  cubiclePinkWall: THREE.MeshStandardMaterial;
  baseboard: THREE.MeshStandardMaterial;
  acousticCeiling: THREE.MeshStandardMaterial;
  accentWall: THREE.MeshStandardMaterial;
  blackAluminum: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  clearGlass: THREE.MeshPhysicalMaterial;
  frostedGlass: THREE.MeshPhysicalMaterial;
  receptionCounterTop: THREE.MeshStandardMaterial;
  warmLedStrip: THREE.MeshStandardMaterial;
  ceilingLedEmit: THREE.MeshStandardMaterial;
  fabricGrey: THREE.MeshPhysicalMaterial;
  fabricDarkCharcoal: THREE.MeshPhysicalMaterial;
  fabricBlushPink: THREE.MeshPhysicalMaterial;
  pillowYellow: THREE.MeshPhysicalMaterial;
  pillowCoral: THREE.MeshPhysicalMaterial;
  ceramicPot: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  leafGreen: THREE.MeshStandardMaterial;
  leafLightGreen: THREE.MeshStandardMaterial;
  plasticBlack: THREE.MeshStandardMaterial;
  monitorDisplay: THREE.MeshStandardMaterial;
  cabinetWhite: THREE.MeshStandardMaterial;
  cabinetDarkWood: THREE.MeshStandardMaterial;
  cardboardBox: THREE.MeshStandardMaterial;
  restroomTile: THREE.MeshStandardMaterial;
  vestibuleTile: THREE.MeshStandardMaterial;
  ceramicPorcelain: THREE.MeshPhysicalMaterial;
  mallFloor: THREE.MeshStandardMaterial;
  mallWall: THREE.MeshStandardMaterial;
  juteRug: THREE.MeshStandardMaterial;
  welcomeMat: THREE.MeshStandardMaterial;
  wijWestSignMat: THREE.MeshStandardMaterial;
  standeeMat: THREE.MeshStandardMaterial;
  posterSamenMat: THREE.MeshStandardMaterial;
  posterDichtbijMat: THREE.MeshStandardMaterial;
  brochureMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  signBlack3D: THREE.MeshStandardMaterial;
  chipboardWall: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): MaterialLibrary {
  const created: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    created.push(m);
    return m;
  };

  const oakFloor = track(
    new THREE.MeshStandardMaterial({
      map: textures.oakColor,
      normalMap: textures.oakNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.oakRoughness,
      roughness: 0.9,
      metalness: 0.04,
      envMapIntensity: 0.65,
    })
  );

  const oakTableTop = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6cda9,
      map: textures.oakColor,
      normalMap: textures.oakNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.48,
      metalness: 0.02,
      envMapIntensity: 0.55,
    })
  );

  const oakSlat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd19f6a,
      normalMap: textures.oakNormal,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughness: 0.54,
      metalness: 0.03,
    })
  );

  const drywallWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4efe8,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.35,
    })
  );

  // Exact WIJ WEST palette colors from the accent wall (#F5DA7F yellow, #F4B6C3 pink)
  const cubicleYellowWall = track(
    new THREE.MeshStandardMaterial({
      color: 0xf5da7f,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.35,
    })
  );

  const cubiclePinkWall = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4b6c3,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.35,
    })
  );

  const baseboard = track(
    new THREE.MeshStandardMaterial({
      color: 0xeae4dc,
      roughness: 0.55,
      metalness: 0.02,
    })
  );

  const acousticCeiling = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingColor,
      normalMap: textures.ceilingNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.92,
      metalness: 0.05,
      envMapIntensity: 0.25,
    })
  );

  const accentWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.accentWallColor,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.35,
    })
  );

  const blackAluminum = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b1d21,
      roughness: 0.32,
      metalness: 0.78,
      envMapIntensity: 0.95,
    })
  );

  const brushedSteel = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd0d5dc,
      roughness: 0.24,
      metalness: 0.92,
      anisotropy: 0.6,
      envMapIntensity: 1.15,
    })
  );

  // Optical architectural glass with software WebGL fallback
  const clearGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xecf5f8,
      roughness: 0.05,
      metalness: 0.02,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 1.0,
      ior: 1.52,
      thickness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.1,
      depthWrite: false,
    })
  );

  const frostedGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6eaee,
      roughness: 0.35,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.55,
      transparent: true,
      opacity: isSoftwareGl ? 0.45 : 0.92,
      ior: 1.48,
      thickness: 0.05,
      depthWrite: false,
    })
  );

  const receptionCounterTop = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7f5f2,
      roughness: 0.26,
      metalness: 0.04,
      envMapIntensity: 0.7,
    })
  );

  const warmLedStrip = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe0ad,
      emissive: 0xffa838,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.0,
    })
  );

  const ceilingLedEmit = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3df,
      emissive: 0xffc67c,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.0,
    })
  );

  const fabricGrey = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x6f6d6c,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.45,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x9a9795),
    })
  );

  const fabricDarkCharcoal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x2b2d33,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.3,
      sheenRoughness: 0.65,
    })
  );

  const fabricBlushPink = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9807c,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.85,
      metalness: 0.0,
      sheen: 0.55,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xf4b2ad),
    })
  );

  const pillowYellow = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xedc03e,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.82,
      sheen: 0.4,
    })
  );

  const pillowCoral = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe85a6f,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.82,
      sheen: 0.4,
    })
  );

  const ceramicPot = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9d2c7,
      roughness: 0.68,
      metalness: 0.02,
    })
  );

  const soil = track(
    new THREE.MeshStandardMaterial({
      color: 0x2e2319,
      roughness: 0.96,
      metalness: 0.0,
    })
  );

  const leafGreen = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b6e3c,
      roughness: 0.44,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const leafLightGreen = track(
    new THREE.MeshStandardMaterial({
      color: 0x4f8a47,
      roughness: 0.4,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const plasticBlack = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      roughness: 0.42,
      metalness: 0.12,
    })
  );

  const monitorDisplay = track(
    new THREE.MeshStandardMaterial({
      map: textures.monitorScreen,
      emissiveMap: textures.monitorScreen,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.22,
      metalness: 0.05,
    })
  );

  const cabinetWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xebe6df,
      roughness: 0.48,
      metalness: 0.02,
    })
  );

  const cabinetDarkWood = track(
    new THREE.MeshStandardMaterial({
      color: 0x342f2c,
      roughness: 0.62,
      metalness: 0.05,
    })
  );

  const cardboardBox = track(
    new THREE.MeshStandardMaterial({
      color: 0xb9966e,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const restroomTile = track(
    new THREE.MeshStandardMaterial({
      map: textures.restroomTile,
      roughness: 0.42,
      metalness: 0.04,
      envMapIntensity: 0.6,
    })
  );

  const vestibuleTile = track(
    new THREE.MeshStandardMaterial({
      map: textures.vestibuleTile,
      roughness: 0.36,
      metalness: 0.04,
      envMapIntensity: 0.65,
    })
  );

  const ceramicPorcelain = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9fafb,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    })
  );

  const mallFloor = track(
    new THREE.MeshStandardMaterial({
      map: textures.mallFloorColor,
      roughnessMap: textures.mallFloorRoughness,
      roughness: 0.42,
      metalness: 0.06,
      envMapIntensity: 0.85,
    })
  );

  const mallWall = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6e2dc,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  const juteRug = track(
    new THREE.MeshStandardMaterial({
      map: textures.juteRugColor,
      normalMap: textures.juteRugNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      alphaTest: 0.1,
    })
  );

  const welcomeMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.welcomeMat,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  const wijWestSignMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.wijWestLogo,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.35,
      metalness: 0.05,
    })
  );

  const standeeMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.standeeBanner,
      roughness: 0.5,
      metalness: 0.02,
    })
  );

  const posterSamenMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.posterSamenSterker,
      roughness: 0.62,
      metalness: 0.0,
    })
  );

  const posterDichtbijMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.posterDichtbij,
      roughness: 0.62,
      metalness: 0.0,
    })
  );

  const brochureMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.brochure,
      roughness: 0.45,
      metalness: 0.0,
    })
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );

  const signBlack3D = track(
    new THREE.MeshStandardMaterial({
      color: 0x111214,
      roughness: 0.28,
      metalness: 0.25,
    })
  );

  const chipboardWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.chipboardColor,
      normalMap: textures.chipboardNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.35,
    })
  );

  return {
    oakFloor,
    oakTableTop,
    oakSlat,
    drywallWhite,
    cubicleYellowWall,
    cubiclePinkWall,
    baseboard,
    acousticCeiling,
    accentWall,
    blackAluminum,
    brushedSteel,
    clearGlass,
    frostedGlass,
    receptionCounterTop,
    warmLedStrip,
    ceilingLedEmit,
    fabricGrey,
    fabricDarkCharcoal,
    fabricBlushPink,
    pillowYellow,
    pillowCoral,
    ceramicPot,
    soil,
    leafGreen,
    leafLightGreen,
    plasticBlack,
    monitorDisplay,
    cabinetWhite,
    cabinetDarkWood,
    cardboardBox,
    restroomTile,
    vestibuleTile,
    ceramicPorcelain: ceramicPorcelain,
    mallFloor,
    mallWall,
    juteRug,
    welcomeMat,
    wijWestSignMat,
    standeeMat,
    posterSamenMat,
    posterDichtbijMat,
    brochureMat,
    contactShadowMat,
    signBlack3D,
    chipboardWall,
    dispose: () => {
      for (const m of created) {
        m.dispose();
      }
    },
  };
}
