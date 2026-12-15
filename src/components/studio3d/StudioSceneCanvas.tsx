import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ArrowLeft, Monitor, Smartphone, Laptop } from 'lucide-react';
import { createStudioTextures } from './textures.ts';
import { buildWorkstationScene, type InteractiveDeviceId } from './workstationBuilder.ts';

export type CameraPresetId = 'overview' | 'monitor' | 'laptop' | 'phone' | 'cpu';

interface CameraPreset {
  id: CameraPresetId;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  overview: {
    id: 'overview',
    position: [0.06, 1.24, 3.16],
    target: [0, 0.24, -0.05],
  },
  monitor: {
    id: 'monitor',
    position: [-0.05, 0.51, 1.02],
    target: [-0.05, 0.48, -0.31],
  },
  laptop: {
    id: 'laptop',
    position: [-0.79, 0.58, 0.72],
    target: [-1.14, 0.28, -0.06],
  },
  phone: {
    id: 'phone',
    position: [0.42, 0.36, 0.64],
    target: [0.62, 0.19, 0.18],
  },
  cpu: {
    id: 'cpu',
    position: [0.68, 0.46, 0.68],
    target: [1.22, 0.36, -0.14],
  },
};

const DEVICE_HOVER_LABEL: Record<InteractiveDeviceId, string> = {
  monitor: 'Desktop Studio • Click to enter',
  laptop: 'Portable Edit Deck • Click to enter',
  phone: 'Mobile Studio • Click to enter',
  cpu: 'Workstation Rig • Click to inspect',
};

// Module-scoped scratch helpers (zero GC inside animation tick)
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _lightGoal = new THREE.Vector3(0.1, 1.25, 0.9);
const _overviewBaseCam = new THREE.Vector3(...CAMERA_PRESETS.overview.position);
const _overviewBaseTarget = new THREE.Vector3(...CAMERA_PRESETS.overview.target);

interface StudioSceneCanvasProps {
  onOpenDesktop: () => void;
  onOpenLaptop: () => void;
  onOpenPhone: () => void;
  overlayActive: boolean;
  returnOverviewSignal: number;
}

export const StudioSceneCanvas: React.FC<StudioSceneCanvasProps> = ({
  onOpenDesktop,
  onOpenLaptop,
  onOpenPhone,
  overlayActive,
  returnOverviewSignal,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [hoveredDevice, setHoveredDevice] = useState<InteractiveDeviceId | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  const onOpenDesktopRef = useRef(onOpenDesktop);
  const onOpenLaptopRef = useRef(onOpenLaptop);
  const onOpenPhoneRef = useRef(onOpenPhone);
  const overlayActiveRef = useRef(overlayActive);

  useEffect(() => {
    onOpenDesktopRef.current = onOpenDesktop;
  }, [onOpenDesktop]);

  useEffect(() => {
    onOpenLaptopRef.current = onOpenLaptop;
  }, [onOpenLaptop]);

  useEffect(() => {
    onOpenPhoneRef.current = onOpenPhone;
  }, [onOpenPhone]);

  useEffect(() => {
    overlayActiveRef.current = overlayActive;
  }, [overlayActive]);

  const goToPresetRef = useRef<
    ((id: CameraPresetId, onArrive?: () => void) => void) | null
  >(null);

  // Smooth zoom back out to Studio overview when device overlay closes
  useEffect(() => {
    if (returnOverviewSignal === 0) return;
    goToPresetRef.current?.('overview');
  }, [returnOverviewSignal]);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const initWidth = Math.max(300, mountEl.clientWidth || window.innerWidth);
    const initHeight = Math.max(320, mountEl.clientHeight || window.innerHeight);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initWidth, initHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.display = 'block';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08090d);
    scene.fog = new THREE.FogExp2(0x08090d, 0.075);

    const aspect = initWidth / initHeight;
    const camera = new THREE.PerspectiveCamera(aspect < 1 ? 54 : 38, aspect, 0.1, 40);
    const mobileZOffset = aspect < 1 ? 1.56 : 0;
    const mobileYOffset = aspect < 1 ? 0.30 : 0;
    _overviewBaseCam.set(
      CAMERA_PRESETS.overview.position[0],
      CAMERA_PRESETS.overview.position[1] + mobileYOffset,
      CAMERA_PRESETS.overview.position[2] + mobileZOffset
    );
    _overviewBaseTarget.set(...CAMERA_PRESETS.overview.target);
    camera.position.copy(_overviewBaseCam);

    // Calibrated environment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Multi-layered studio lighting rig
    const hemiFill = new THREE.HemisphereLight(0x8fa8cc, 0x12131a, 0.65);
    scene.add(hemiFill);

    const keyLight = new THREE.DirectionalLight(0xffe6c4, 1.85);
    keyLight.position.set(-2.6, 3.6, 2.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9fb5d6, 0.95);
    rimLight.position.set(2.8, 2.2, -2.5);
    scene.add(rimLight);

    const deskLampLight = new THREE.PointLight(0xffcf99, 1.35, 3.8, 2);
    deskLampLight.position.set(-1.15, 0.56, -0.32);
    scene.add(deskLampLight);

    const rigInteriorLight = new THREE.PointLight(0xd6b27c, 0.78, 1.7, 2);
    rigInteriorLight.position.set(1.1, 0.36, -0.14);
    scene.add(rigInteriorLight);

    // Interactive pointer-tracking specular fill light for subtle reflections
    const pointerStudioLight = new THREE.PointLight(0xf6dfb8, 0.85, 4.4, 2);
    pointerStudioLight.position.copy(_lightGoal);
    scene.add(pointerStudioLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const overheadSoftbox = new THREE.RectAreaLight(0xfff2e0, 2.2, 2.2, 0.7);
      overheadSoftbox.position.set(0, 2.1, 0.4);
      overheadSoftbox.lookAt(0, 0.2, -0.1);
      scene.add(overheadSoftbox);
    }

    const textures = createStudioTextures(renderer.capabilities.getMaxAnisotropy());
    const workstation = buildWorkstationScene(textures, isSoftwareGl);
    scene.add(workstation.root);

    // 360-degree unrestricted horizontal orbit + floor-safe polar bounds + touch drag/pinch
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_overviewBaseTarget);
    controls.enableDamping = !isSoftwareGl && !prefersReducedMotion;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 0.35;
    controls.maxDistance = 5.6;
    controls.minPolarAngle = 0.24;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let transitionActive = false;
    let currentPresetLocal: CameraPresetId = 'overview';
    let onArriveCallback: (() => void) | null = null;
    let hasUserManualOrbit = false;
    let isPointerDown = false;
    let currentHover: InteractiveDeviceId | null = null;
    let lastHoverCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();

    const setHighlightState = (id: InteractiveDeviceId | null) => {
      (Object.keys(workstation.highlightMeshes) as InteractiveDeviceId[]).forEach((key) => {
        const active = key === id;
        workstation.highlightMeshes[key].forEach((mesh) => {
          mesh.visible = active;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = active ? 0.9 : 0;
        });
      });
    };

    const pickDevice = (clientX: number, clientY: number): InteractiveDeviceId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      _mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouseNdc, camera);
      const hits = raycaster.intersectObjects(workstation.interactiveProxies, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.interactiveId as InteractiveDeviceId) || null;
    };

    const raycaster = new THREE.Raycaster();

    const triggerPresetTransition = (id: CameraPresetId, onArrive?: () => void) => {
      currentHover = null;
      setHoveredDevice(null);
      setHighlightState(null);
      renderer.domElement.style.cursor = 'grab';

      const preset = CAMERA_PRESETS[id];
      const currW = mountEl.clientWidth || initWidth;
      const currH = Math.max(1, mountEl.clientHeight || initHeight);
      const currAspect = currW / currH;
      const zExtra = id === 'overview' && currAspect < 1 ? 1.56 : 0;
      const yExtra = id === 'overview' && currAspect < 1 ? 0.30 : 0;
      _camGoal.set(preset.position[0], preset.position[1] + yExtra, preset.position[2] + zExtra);
      _targetGoal.set(...preset.target);

      currentPresetLocal = id;
      setActivePreset(id);
      if (id === 'overview') {
        hasUserManualOrbit = false;
      }

      onArriveCallback = onArrive || null;
      transitionActive = true;
    };

    goToPresetRef.current = triggerPresetTransition;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const renderFrame = (dt: number) => {
      elapsed += dt;

      // 1. Camera zoom transition (when user clicks a device or returns to overview)
      if (transitionActive) {
        if (prefersReducedMotion) {
          camera.position.copy(_camGoal);
          controls.target.copy(_targetGoal);
          transitionActive = false;
          const cb = onArriveCallback;
          onArriveCallback = null;
          cb?.();
        } else {
          const dampSpeed = isSoftwareGl ? 10 : 6.8;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, dampSpeed, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, dampSpeed, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, dampSpeed, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, dampSpeed, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, dampSpeed, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, dampSpeed, dt);

          if (
            camera.position.distanceTo(_camGoal) < 0.035 &&
            controls.target.distanceTo(_targetGoal) < 0.035
          ) {
            camera.position.copy(_camGoal);
            controls.target.copy(_targetGoal);
            transitionActive = false;
            const cb = onArriveCallback;
            onArriveCallback = null;
            cb?.();
          }
        }
      } else if (
        !prefersReducedMotion &&
        !isPointerDown &&
        !hasUserManualOrbit &&
        !overlayActiveRef.current &&
        currentPresetLocal === 'overview'
      ) {
        // 2. Subtle continuous studio camera breathing in overview when idle
        const breathX = Math.sin(elapsed * 0.38) * 0.055;
        const breathY = Math.cos(elapsed * 0.52) * 0.025;
        const breathZ = Math.sin(elapsed * 0.28) * 0.04;
        camera.position.set(
          _overviewBaseCam.x + breathX,
          _overviewBaseCam.y + breathY,
          _overviewBaseCam.z + breathZ
        );
      }

      // 3. Subtle continuous environmental & hardware motion
      if (!prefersReducedMotion) {
        workstation.animatedFans.forEach((fan) => {
          fan.rotation.z -= dt * 3.1;
        });

        deskLampLight.intensity = 1.32 + Math.sin(elapsed * 1.4) * 0.06;
        rigInteriorLight.intensity = 0.76 + Math.cos(elapsed * 1.1) * 0.05;

        pointerStudioLight.position.x = THREE.MathUtils.damp(
          pointerStudioLight.position.x,
          _lightGoal.x,
          4.5,
          dt
        );
        pointerStudioLight.position.y = THREE.MathUtils.damp(
          pointerStudioLight.position.y,
          _lightGoal.y,
          4.5,
          dt
        );
        pointerStudioLight.position.z = THREE.MathUtils.damp(
          pointerStudioLight.position.z,
          _lightGoal.z,
          4.5,
          dt
        );
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const scheduleNextTick = () => {
      if (disposed) return;
      if (prefersReducedMotion) return;

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.08, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;

        renderFrame(dt);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const onControlStart = () => {
      isPointerDown = true;
      transitionActive = false;
      onArriveCallback = null;
      hasUserManualOrbit = true;
    };
    const onControlEnd = () => {
      isPointerDown = false;
    };
    const onControlChange = () => {
      if (prefersReducedMotion && !disposed) {
        renderer.render(scene, camera);
      }
    };

    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);
    controls.addEventListener('change', onControlChange);

    const onPointerMove = (e: PointerEvent) => {
      if (overlayActiveRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _lightGoal.set(nx * 1.4, 1.15 + ny * 0.45, 0.95);
      }

      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      const hit = pickDevice(e.clientX, e.clientY);
      if (hit !== currentHover) {
        currentHover = hit;
        setHoveredDevice(hit);
        setHighlightState(hit);
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        if (prefersReducedMotion && !disposed) {
          renderer.render(scene, camera);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (overlayActiveRef.current) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 7) return;

      const hit = pickDevice(e.clientX, e.clientY);
      if (!hit) return;

      if (hit === 'monitor') {
        triggerPresetTransition('monitor', () => onOpenDesktopRef.current());
        if (prefersReducedMotion) renderFrame(0.016);
      } else if (hit === 'laptop') {
        triggerPresetTransition('laptop', () => onOpenLaptopRef.current());
        if (prefersReducedMotion) renderFrame(0.016);
      } else if (hit === 'phone') {
        triggerPresetTransition('phone', () => onOpenPhoneRef.current());
        if (prefersReducedMotion) renderFrame(0.016);
      } else if (hit === 'cpu') {
        triggerPresetTransition('cpu');
        if (prefersReducedMotion) renderFrame(0.016);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.style.cursor = 'grab';

    const handleResize = () => {
      if (!mountEl || disposed) return;
      const w = Math.max(300, mountEl.clientWidth);
      const h = Math.max(320, mountEl.clientHeight);
      const nextAspect = w / h;
      camera.fov = nextAspect < 1 ? 54 : 38;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();

      const zExtra = nextAspect < 1 ? 1.56 : 0;
      const yExtra = nextAspect < 1 ? 0.30 : 0;
      _overviewBaseCam.set(
        CAMERA_PRESETS.overview.position[0],
        CAMERA_PRESETS.overview.position[1] + yExtra,
        CAMERA_PRESETS.overview.position[2] + zExtra
      );
      currentHover = null;
      setHoveredDevice(null);
      setHighlightState(null);

      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      if (prefersReducedMotion) renderer.render(scene, camera);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mountEl);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    const onContextRestored = () => {
      renderFrame(0.016);
      scheduleNextTick();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Initial synchronous draw + start continuous subtle studio animation
    renderFrame(0.016);
    setSceneReady(true);
    scheduleNextTick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      workstation.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="relative w-full h-full min-h-[540px] rounded-2xl border border-white/10 bg-[#0D0E14] flex flex-col items-center justify-center p-8 text-center">
        <Monitor className="w-12 h-12 text-[#D6B27C] mb-4" />
        <h2 className="text-xl font-display font-bold text-white mb-2">
          Drishya Virtual Studio
        </h2>
        <p className="text-xs sm:text-sm text-[#9CA3B2] max-w-md mb-6">
          Your device is running in compatibility mode. Open any of Harsha’s studio workstations below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenDesktop}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D6B27C] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider hover:bg-[#E2C290] transition-colors"
          >
            <Monitor className="w-4 h-4" />
            <span>Desktop Suite</span>
          </button>
          <button
            type="button"
            onClick={onOpenLaptop}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 bg-[#161822] text-white text-xs font-semibold hover:border-[#D6B27C]/50 transition-colors"
          >
            <Laptop className="w-4 h-4 text-[#D6B27C]" />
            <span>Laptop Deck</span>
          </button>
          <button
            type="button"
            onClick={onOpenPhone}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 bg-[#161822] text-white text-xs font-semibold hover:border-[#D6B27C]/50 transition-colors"
          >
            <Smartphone className="w-4 h-4 text-[#D6B27C]" />
            <span>Mobile Apps</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="studio-3d-viewport"
      data-scene-ready={sceneReady ? 'true' : 'false'}
      data-active-preset={activePreset}
      className="relative w-full h-full min-h-[460px] rounded-2xl overflow-hidden border border-white/10 bg-[#08090D] shadow-2xl select-none"
    >
      {/* Clean, unobstructed 3D WebGL stage */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal hover device cue (appears only when hovering a clickable device) */}
      {hoveredDevice && !overlayActive && (
        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-xl border border-[#D6B27C]/40 bg-[#0D0F16]/95 text-xs font-medium text-[#E8CFA6] shadow-lg whitespace-nowrap">
          {DEVICE_HOVER_LABEL[hoveredDevice]}
        </div>
      )}

      {/* Minimal Back to Studio button shown only when zoomed into CPU or waiting on focus */}
      {activePreset !== 'overview' && !overlayActive && (
        <button
          type="button"
          onClick={() => goToPresetRef.current?.('overview')}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-[#0F1118]/95 text-xs font-semibold text-white hover:border-[#D6B27C]/60 transition-colors shadow-xl"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#D6B27C]" />
          <span>Back to Studio</span>
        </button>
      )}
    </div>
  );
};
