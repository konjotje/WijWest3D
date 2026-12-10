import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CollisionWorld } from './collision';
import { createProceduralTextures } from './textures';
import { createMaterialLibrary } from './materials';
import { buildWijWestEnvironment, InteractiveDoor } from './environment';

export interface ViewpointPreset {
  id: string;
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
}

export const VIEWPOINT_PRESETS: ViewpointPreset[] = [
  {
    id: 'entrance',
    label: 'Entrance',
    position: [8.1, 1.65, 0.0],
    lookAt: [1.5, 1.4, 0.0],
  },
  {
    id: 'reception',
    label: 'Reception',
    position: [6.45, 1.65, 1.05],
    lookAt: [6.55, 1.05, 2.76],
  },
  {
    id: 'conference',
    label: 'Conference',
    position: [1.3, 1.65, 2.85],
    lookAt: [-1.65, 1.1, 1.3],
  },
  {
    id: 'workstations',
    label: 'Workstations',
    position: [-3.5, 1.65, 3.1],
    lookAt: [-5.6, 1.15, 1.3],
  },
  {
    id: 'cubicles',
    label: 'Cubicles',
    position: [-0.3, 1.65, 0.2],
    lookAt: [-0.3, 1.4, -3.2],
  },
  {
    id: 'lounge',
    label: 'Lounge',
    position: [4.1, 1.65, -0.45],
    lookAt: [6.05, 1.45, -3.6],
  },
  {
    id: 'kitchen',
    label: 'Kitchenette',
    position: [-4.45, 1.65, -0.5],
    lookAt: [-6.1, 1.25, -2.9],
  },
  {
    id: 'mall',
    label: 'Mall Concourse',
    position: [12.4, 1.65, 0.0],
    lookAt: [5.5, 1.5, 0.0],
  },
];

export interface WalkthroughCallbacks {
  onLockChange: (locked: boolean) => void;
  onZoneChange: (zone: string) => void;
  onNearDoorChange: (doorLabel: string | null) => void;
  onContextLostChange: (lost: boolean) => void;
}

const EYE_HEIGHT = 1.65;

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _velocity = new THREE.Vector3();
const _prevPos = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function getZoneForPosition(x: number, z: number): string {
  if (x > 9.0) return 'Shopping Mall Concourse';
  if (x >= 7.0 && z >= -1.25 && z <= 1.25) return 'Entrance · Welkom';
  if (x >= 4.7 && z >= 1.25) return 'Reception Desk';
  if (x >= 3.2 && z < -0.5) return 'Lounge · WIJ WEST Wall';
  if (x >= -0.3 && x <= 3.15 && z <= -1.1) return 'Meeting Room · Dichtbij voor jou';
  if (x >= -3.7 && x < -0.3 && z <= -1.1) return 'Meeting Room · Samen sterker';
  if (x < -7.45 && z <= -1.9) return 'WC';
  if (x >= -7.45 && x < -5.75 && z <= -1.9) return 'WC Voorportaal';
  if (x >= -5.75 && x < -3.7 && z <= -1.9) return 'Keukentje';
  if (x >= -3.65 && x <= 0.45 && z > -1.1) return 'Conference Table';
  if (x > 0.45 && x < 4.7 && z > -1.1) return 'Coordinator Desk';
  if (x < -3.65 && z > -1.9) return 'Workstations & Storage';
  return 'Open Workspace';
}

export class WalkthroughEngine {
  private container: HTMLElement;
  private callbacks: WalkthroughCallbacks;
  private isSoftwareGl: boolean;
  private prefersReducedMotion: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: PointerLockControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private textures: ReturnType<typeof createProceduralTextures>;
  private materials: ReturnType<typeof createMaterialLibrary>;
  private collisions: CollisionWorld;
  private builtScene: ReturnType<typeof buildWijWestEnvironment>;

  private keys: Record<string, boolean> = {};
  private virtualStrafe = 0;
  private virtualForward = 0;
  private lookPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private frameId = 0;
  private lastTime = performance.now();
  private bobPhase = 0;
  private currentZone = '';
  private currentDoorPrompt: string | null = null;
  private disposed = false;

  // Smooth scripted glide target (cancelled on manual movement)
  private glideActive = false;
  private glideTargetPos = new THREE.Vector3();
  private glideTargetLook = new THREE.Vector3();

  constructor(container: HTMLElement, callbacks: WalkthroughCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const maxDpr = isCoarsePointer ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 2. Scene (dark neutral exterior background, no hazy indoor fog)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x23252a);
    this.scene.environmentIntensity = 0.24;

    // 3. Studio Environment Reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    // 4. Camera (Initial POV inside entrance on right at human height ~1.65m)
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 65);
    const startPreset = VIEWPOINT_PRESETS[0];
    this.camera.position.set(...startPreset.position);
    this.camera.lookAt(...startPreset.lookAt);

    // 5. PointerLockControls
    this.controls = new PointerLockControls(this.camera, this.renderer.domElement);

    // 6. Textures, Materials, Collisions & Architecture
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.materials = createMaterialLibrary(this.textures, this.isSoftwareGl);
    this.collisions = new CollisionWorld();
    this.builtScene = buildWijWestEnvironment(this.scene, this.materials, this.collisions);

    // 7. Post-processing (Subtle Bloom on GPU)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.1, 0.35, 1.15);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.updateZoneAndPrompt();
    this.startLoop();
  }

  public lockPointer(): void {
    try {
      this.controls.lock();
    } catch {
      // Fallback gracefully if sandbox denies pointer lock; drag-look remains active
    }
  }

  public unlockPointer(): void {
    if (this.controls.isLocked) {
      this.controls.unlock();
    }
  }

  public teleportTo(presetId: string): void {
    const preset = VIEWPOINT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    this.glideTargetPos.set(...preset.position);
    this.glideTargetLook.set(...preset.lookAt);
    this.glideActive = true;
    _velocity.set(0, 0, 0);
  }

  public toggleNearestDoor(): void {
    const door = this.findNearestDoor(2.3);
    if (!door) return;
    door.isOpen = !door.isOpen;
    door.collider.active = !door.isOpen;
    this.updateZoneAndPrompt();
  }

  public setVirtualMove(strafe: number, forward: number): void {
    this.virtualStrafe = Math.max(-1, Math.min(1, strafe));
    this.virtualForward = Math.max(-1, Math.min(1, forward));
    if (Math.abs(this.virtualStrafe) > 0.02 || Math.abs(this.virtualForward) > 0.02) {
      this.glideActive = false;
    }
  }

  private findNearestDoor(maxDist: number): InteractiveDoor | null {
    let best: InteractiveDoor | null = null;
    let bestDist = maxDist;
    for (const d of this.builtScene.doors) {
      const dist = Math.hypot(
        this.camera.position.x - d.mesh.position.x,
        this.camera.position.z - d.mesh.position.z
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    return best;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
        e.code
      )
    ) {
      this.glideActive = false;
    }
    if (e.code === 'KeyE') {
      this.toggleNearestDoor();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onLock = () => {
    this.callbacks.onLockChange(true);
  };

  private onUnlock = () => {
    this.callbacks.onLockChange(false);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.lookPointerId !== null) return;
    this.lookPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.glideActive = false;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.lookPointerId !== e.pointerId || this.controls.isLocked) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const sens = e.pointerType === 'touch' ? 0.0044 : 0.0028;
    _euler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    _euler.y -= dx * sens;
    _euler.x -= dy * sens;
    _euler.x = Math.max(-Math.PI * 0.46, Math.min(Math.PI * 0.46, _euler.x));
    this.camera.quaternion.setFromEuler(_euler);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.lookPointerId === e.pointerId) {
      this.lookPointerId = null;
    }
  };

  private onResize = () => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLostChange(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLostChange(false);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);

    this.controls.addEventListener('lock', this.onLock);
    this.controls.addEventListener('unlock', this.onUnlock);
  }

  private updateZoneAndPrompt(): void {
    const zone = getZoneForPosition(this.camera.position.x, this.camera.position.z);
    if (zone !== this.currentZone) {
      this.currentZone = zone;
      this.callbacks.onZoneChange(zone);
    }

    const door = this.findNearestDoor(2.1);
    const prompt = door
      ? `${door.label} · Press E to ${door.isOpen ? 'Close' : 'Open'}`
      : null;
    if (prompt !== this.currentDoorPrompt) {
      this.currentDoorPrompt = prompt;
      this.callbacks.onNearDoorChange(prompt);
    }
  }

  private updateMovement(dt: number): void {
    // Animate sliding doors smoothly
    for (const door of this.builtScene.doors) {
      const targetX = door.isOpen ? door.openX : door.closedX;
      door.mesh.position.x = THREE.MathUtils.damp(door.mesh.position.x, targetX, 8, dt);
    }

    // Handle smooth viewpoint glide
    if (this.glideActive) {
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.glideTargetPos.x,
        6.5,
        dt
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.glideTargetPos.y,
        6.5,
        dt
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.glideTargetPos.z,
        6.5,
        dt
      );

      _lookMat.lookAt(this.camera.position, this.glideTargetLook, _up);
      _targetQuat.setFromRotationMatrix(_lookMat);
      this.camera.quaternion.slerp(_targetQuat, 1 - Math.exp(-6.5 * dt));

      if (this.camera.position.distanceToSquared(this.glideTargetPos) < 0.0004) {
        this.glideActive = false;
      }
      this.updateZoneAndPrompt();
      return;
    }

    // First-person WASD / Arrow + Virtual Mobile Joystick movement
    const keyForward =
      Number(Boolean(this.keys['KeyW'] || this.keys['ArrowUp'])) -
      Number(Boolean(this.keys['KeyS'] || this.keys['ArrowDown']));
    const keyStrafe =
      Number(Boolean(this.keys['KeyD'] || this.keys['ArrowRight'])) -
      Number(Boolean(this.keys['KeyA'] || this.keys['ArrowLeft']));

    const forwardInput = keyForward !== 0 ? keyForward : this.virtualForward;
    const strafeInput = keyStrafe !== 0 ? keyStrafe : this.virtualStrafe;

    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() > 1e-6) _forward.normalize();
    _right.crossVectors(_forward, _up).normalize();

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_forward, forwardInput);
    _moveDir.addScaledVector(_right, strafeInput);
    const inputMag = _moveDir.length();
    if (inputMag > 1) _moveDir.divideScalar(inputMag);

    const speed = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 3.8 : 2.35;
    const targetVx = _moveDir.x * speed;
    const targetVz = _moveDir.z * speed;

    const dampFactor = 1 - Math.exp(-12 * dt);
    _velocity.x += (targetVx - _velocity.x) * dampFactor;
    _velocity.z += (targetVz - _velocity.z) * dampFactor;

    _prevPos.copy(this.camera.position);
    this.camera.position.x += _velocity.x * dt;
    this.camera.position.z += _velocity.z * dt;

    // Resolve sliding collisions against walls, glass, and furniture
    this.collisions.resolvePosition(this.camera.position);

    // Subtle human walking head-bob at 1.65m eye height
    const actualSpeed = Math.hypot(
      (this.camera.position.x - _prevPos.x) / Math.max(dt, 0.001),
      (this.camera.position.z - _prevPos.z) / Math.max(dt, 0.001)
    );
    let targetEyeY = EYE_HEIGHT;
    if (!this.prefersReducedMotion && actualSpeed > 0.15) {
      this.bobPhase += dt * (actualSpeed * 3.6);
      targetEyeY = EYE_HEIGHT + Math.sin(this.bobPhase) * 0.022 * Math.min(1, actualSpeed / 2.2);
    } else {
      this.bobPhase = 0;
    }
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetEyeY, 14, dt);

    this.updateZoneAndPrompt();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.updateMovement(dt);

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private startLoop(): void {
    this.lastTime = performance.now();
    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.controls.removeEventListener('lock', this.onLock);
    this.controls.removeEventListener('unlock', this.onUnlock);
    this.controls.dispose();

    this.builtScene.dispose();
    this.materials.dispose();
    this.textures.dispose();
    this.envRenderTarget.dispose();
    this.composer?.dispose();
    this.renderer.dispose();

    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
