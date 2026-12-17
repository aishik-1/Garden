import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMERA_PRESETS, SPECIES_CATALOG } from '../garden/catalog';
import { getAtmosphereConfig } from '../garden/simulation';
import {
  bridgeHeightAt,
  groundHeightAt,
  isInPlanterBed,
  isOnBridge,
  SANCTUARY_RADIUS,
  validatePlantPlacement,
  WATER_LEVEL,
} from '../garden/terrain';
import type {
  CameraPresetId,
  GardenPlant,
  GardenTool,
  SpeciesId,
  TimeOfDay,
  WeatherMode,
} from '../garden/types';
import { buildGardenEnvironment } from './environmentBuilder';
import { createFloraAssets, createPlantGroup } from './floraBuilder';
import { createGardenTextures } from './proceduralTextures';
import { createWildlifeAndParticles } from './wildlifeAndParticles';

interface GardenViewportProps {
  plants: GardenPlant[];
  activeTool: GardenTool;
  selectedSpecies: SpeciesId;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  cameraPreset: CameraPresetId;
  presetTrigger: number;
  selectedPlantId: string | null;
  onSelectPlant: (plantId: string | null) => void;
  onPlantAt: (x: number, z: number) => void;
  onWaterPlant: (plantId: string) => void;
  onPrunePlant: (plantId: string) => void;
  onPlacementHint: (hint: { valid: boolean; reason?: string } | null) => void;
}

// Pre-allocated scratch helpers (zero GC inside render loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _colA = new THREE.Color();
const _colB = new THREE.Color();

export function GardenViewport({
  plants,
  activeTool,
  selectedSpecies,
  timeOfDay,
  weather,
  cameraPreset,
  presetTrigger,
  selectedPlantId,
  onSelectPlant,
  onPlantAt,
  onWaterPlant,
  onPrunePlant,
  onPlacementHint,
}: GardenViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Store latest props in refs so WebGLRenderer mounts once and never tears down on HUD state changes
  const propsRef = useRef({
    plants,
    activeTool,
    selectedSpecies,
    timeOfDay,
    weather,
    cameraPreset,
    selectedPlantId,
    onSelectPlant,
    onPlantAt,
    onWaterPlant,
    onPrunePlant,
    onPlacementHint,
  });
  propsRef.current = {
    plants,
    activeTool,
    selectedSpecies,
    timeOfDay,
    weather,
    cameraPreset,
    selectedPlantId,
    onSelectPlant,
    onPlantAt,
    onWaterPlant,
    onPrunePlant,
    onPlacementHint,
  };

  // Camera transition trigger tracking
  const camTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
    mode: CameraPresetId;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
    mode: 'overview',
  });

  // Sync plant list handle for imperative diffing inside scene
  const syncPlantsRef = useRef<((list: GardenPlant[]) => void) | null>(null);
  const triggerSplashRef = useRef<((x: number, y: number, z: number) => void) | null>(null);

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === cameraPreset) ?? CAMERA_PRESETS[0];
    camTransitionRef.current = {
      active: true,
      pos: new THREE.Vector3(...preset.position),
      target: new THREE.Vector3(...preset.target),
      mode: cameraPreset,
    };
  }, [cameraPreset, presetTrigger]);

  useEffect(() => {
    syncPlantsRef.current?.(plants);
  }, [plants]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection from GPU renderer string
    const isSoftwareGl = (() => {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL rendering is unavailable in this browser context.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context paused. Reload to restore.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Scene + Studio PMREM Environment Reflection
    const scene = new THREE.Scene();
    const initialAtmo = getAtmosphereConfig(propsRef.current.timeOfDay, propsRef.current.weather);
    scene.fog = new THREE.FogExp2(initialAtmo.fogColor, initialAtmo.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Camera & Controls
    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(48, aspect, 0.15, 220);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.5;
    controls.maxDistance = 48;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.update();

    controls.addEventListener('start', () => {
      // Cancel preset glide when user manually grabs camera
      if (propsRef.current.cameraPreset !== 'stroll') {
        camTransitionRef.current.active = false;
      }
    });

    // Warm/Cool Lighting Rig (1 shadow-casting directional sun + hemisphere + ambient fill)
    const sunLight = new THREE.DirectionalLight(initialAtmo.sunColor, initialAtmo.sunIntensity);
    sunLight.position.set(...initialAtmo.sunPosition);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    const d = 28;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(
      initialAtmo.hemiSkyColor,
      initialAtmo.hemiGroundColor,
      initialAtmo.hemiIntensity,
    );
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight('#ffffff', initialAtmo.ambientIntensity);
    scene.add(ambientLight);

    // Procedural Textures, Environment & Flora
    const textures = createGardenTextures(renderer.capabilities.getMaxAnisotropy());
    const env = buildGardenEnvironment(textures, isSoftwareGl);
    scene.add(env.root);

    const floraAssets = createFloraAssets(textures);
    const floraRoot = new THREE.Group();
    scene.add(floraRoot);

    const wildlife = createWildlifeAndParticles(scene, isSoftwareGl);
    triggerSplashRef.current = (x: number, y: number, z: number) => {
      wildlife.spawnWaterSplash(x, y, z);
    };

    // Selection & Placement Indicator Rings
    const selectionRingGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    selectionRingGeo.rotateX(-Math.PI / 2);
    const selectionRingMat = new THREE.MeshBasicMaterial({
      color: '#ffe082',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(selectionRingGeo, selectionRingMat);
    selectionRing.visible = false;
    scene.add(selectionRing);

    const placementRingGeo = new THREE.RingGeometry(0.36, 0.5, 24);
    placementRingGeo.rotateX(-Math.PI / 2);
    const placementRingMat = new THREE.MeshBasicMaterial({
      color: '#6ee7b7',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const placementRing = new THREE.Mesh(placementRingGeo, placementRingMat);
    placementRing.visible = false;
    scene.add(placementRing);

    // Plant Mesh Registry for imperative diffing
    const plantEntries = new Map<
      string,
      { group: THREE.Group; hitMesh: THREE.Mesh; visualGroup: THREE.Group; plant: GardenPlant }
    >();
    let hitMeshesCache: THREE.Mesh[] = [];

    function syncPlants(list: GardenPlant[]) {
      const nextIds = new Set(list.map((p) => p.id));

      // Remove deleted plants
      for (const [id, entry] of plantEntries.entries()) {
        if (!nextIds.has(id)) {
          floraRoot.remove(entry.group);
          plantEntries.delete(id);
        }
      }

      // Add or update existing plants
      for (const p of list) {
        const existing = plantEntries.get(p.id);
        if (!existing) {
          const created = createPlantGroup(p, floraAssets, isSoftwareGl);
          // Start slightly smaller for smooth sprout animation if newly planted
          if (!p.isOriginal) {
            created.group.userData.currentGrowth = 0.08;
            created.visualGroup.scale.setScalar(0.15);
          }
          floraRoot.add(created.group);
          plantEntries.set(p.id, { ...created, plant: p });
        } else {
          existing.plant = p;
          existing.group.userData.targetGrowth = p.growth;
        }
      }

      hitMeshesCache = Array.from(plantEntries.values()).map((e) => e.hitMesh);
    }

    syncPlantsRef.current = syncPlants;
    syncPlants(propsRef.current.plants);

    // Pre-compile shaders on GPU to eliminate first-frame stutter
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Stroll Mode Keyboard + Drag Look State
    const keysPressed = new Set<string>();
    const strollState = { yaw: Math.PI, pitch: -0.05 };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysPressed.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.delete(e.code);
    };
    const onBlur = () => {
      keysPressed.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Pointer Raycasting (Click vs Drag)
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverTime = 0;
    let strollDragging = false;
    let strollPrevX = 0;
    let strollPrevY = 0;

    const updateNDC = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const groundTargets = [env.terrainMesh, env.pondHitMesh, ...env.planterHitMeshes];

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      if (propsRef.current.cameraPreset === 'stroll') {
        strollDragging = true;
        strollPrevX = e.clientX;
        strollPrevY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (strollDragging && propsRef.current.cameraPreset === 'stroll') {
        const dx = e.clientX - strollPrevX;
        const dy = e.clientY - strollPrevY;
        strollPrevX = e.clientX;
        strollPrevY = e.clientY;
        strollState.yaw -= dx * 0.004;
        strollState.pitch = THREE.MathUtils.clamp(strollState.pitch - dy * 0.003, -0.5, 0.55);
      }

      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      if (propsRef.current.activeTool !== 'plant') {
        placementRing.visible = false;
        propsRef.current.onPlacementHint(null);
        return;
      }

      updateNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(groundTargets, false);
      if (hits.length === 0) {
        placementRing.visible = false;
        propsRef.current.onPlacementHint(null);
        return;
      }

      const pt = hits[0].point;
      const def = SPECIES_CATALOG[propsRef.current.selectedSpecies];
      const check = validatePlantPlacement(
        def.id,
        pt.x,
        pt.z,
        def.minSpacing,
        propsRef.current.plants,
        Boolean(def.aquaticOnly),
      );

      let ringY = pt.y + 0.04;
      if (def.aquaticOnly) {
        ringY = WATER_LEVEL + 0.04;
      } else if (isInPlanterBed(pt.x, pt.z)) {
        ringY = groundHeightAt(pt.x, pt.z) + 0.53;
      }

      placementRing.position.set(pt.x, ringY, pt.z);
      placementRingMat.color.set(check.valid ? '#6ee7b7' : '#f87171');
      placementRing.visible = true;
      propsRef.current.onPlacementHint(check);
    };

    const onPointerUp = (e: PointerEvent) => {
      strollDragging = false;
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved > 6) return;

      updateNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const tool = propsRef.current.activeTool;

      if (tool === 'plant') {
        const hits = raycaster.intersectObjects(groundTargets, false);
        if (hits.length > 0) {
          const pt = hits[0].point;
          propsRef.current.onPlantAt(pt.x, pt.z);
        }
        return;
      }

      // Inspect / Water / Prune target plants
      const plantHits = raycaster.intersectObjects(hitMeshesCache, false);
      if (plantHits.length > 0) {
        const plantId = plantHits[0].object.userData.plantId as string | undefined;
        if (!plantId) return;
        const entry = plantEntries.get(plantId);
        if (tool === 'inspect') {
          propsRef.current.onSelectPlant(plantId);
        } else if (tool === 'water') {
          propsRef.current.onWaterPlant(plantId);
          if (entry) {
            wildlife.spawnWaterSplash(entry.plant.x, entry.group.position.y, entry.plant.z);
          }
        } else if (tool === 'prune') {
          propsRef.current.onPrunePlant(plantId);
        }
      } else if (tool === 'inspect') {
        propsRef.current.onSelectPlant(null);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Main Render Loop (Software WebGL paced via afterDraw, GPU via rAF)
    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let elapsed = 0;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - prevTime) / 1000;
      prevTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += prefersReducedMotion ? 0 : dt;

      const cur = propsRef.current;
      const targetAtmo = getAtmosphereConfig(cur.timeOfDay, cur.weather);

      // Smoothly interpolate sky, fog, and lighting atmosphere
      const atmoBlend = 1 - Math.exp(-6.5 * dt);
      const targetEnvInt = cur.timeOfDay === 'night' ? 0.22 : cur.weather === 'rain' ? 0.55 : 0.78;
      scene.environmentIntensity = THREE.MathUtils.lerp(
        scene.environmentIntensity,
        targetEnvInt,
        atmoBlend,
      );
      _colA.set(targetAtmo.skyTop);
      (env.skyMaterial.uniforms.uTopColor.value as THREE.Color).lerp(_colA, atmoBlend);
      _colB.set(targetAtmo.skyHorizon);
      (env.skyMaterial.uniforms.uHorizonColor.value as THREE.Color).lerp(_colB, atmoBlend);
      _vecA.set(...targetAtmo.sunPosition).normalize();
      (env.skyMaterial.uniforms.uSunDir.value as THREE.Vector3).lerp(_vecA, atmoBlend);
      _colA.set(targetAtmo.sunColor);
      (env.skyMaterial.uniforms.uSunColor.value as THREE.Color).lerp(_colA, atmoBlend);
      env.skyMaterial.uniforms.uSunGlow.value = THREE.MathUtils.lerp(
        env.skyMaterial.uniforms.uSunGlow.value as number,
        cur.timeOfDay === 'night' ? 0.35 : cur.weather === 'rain' ? 0.15 : 0.85,
        atmoBlend,
      );

      if (scene.fog instanceof THREE.FogExp2) {
        _colA.set(targetAtmo.fogColor);
        scene.fog.color.lerp(_colA, atmoBlend);
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, targetAtmo.fogDensity, atmoBlend);
      }

      sunLight.position.lerp(_vecB.set(...targetAtmo.sunPosition), atmoBlend);
      _colA.set(targetAtmo.sunColor);
      sunLight.color.lerp(_colA, atmoBlend);
      sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, targetAtmo.sunIntensity, atmoBlend);

      _colA.set(targetAtmo.hemiSkyColor);
      hemiLight.color.lerp(_colA, atmoBlend);
      _colB.set(targetAtmo.hemiGroundColor);
      hemiLight.groundColor.lerp(_colB, atmoBlend);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, targetAtmo.hemiIntensity, atmoBlend);
      ambientLight.intensity = THREE.MathUtils.lerp(
        ambientLight.intensity,
        targetAtmo.ambientIntensity,
        atmoBlend,
      );
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        renderer.toneMappingExposure,
        targetAtmo.exposure,
        atmoBlend,
      );

      const starMat = env.starsPoints.material as THREE.PointsMaterial;
      starMat.opacity = THREE.MathUtils.lerp(starMat.opacity, targetAtmo.starsOpacity, atmoBlend);

      for (const rig of env.lanternRigs) {
        if (rig.light) {
          rig.light.intensity = THREE.MathUtils.lerp(
            rig.light.intensity,
            targetAtmo.lanternIntensity,
            atmoBlend,
          );
        }
        rig.emissiveMat.emissiveIntensity = THREE.MathUtils.lerp(
          rig.emissiveMat.emissiveIntensity,
          targetAtmo.lanternIntensity > 0.2 ? 1.5 : 0.15,
          atmoBlend,
        );
      }

      // Water subtle shimmer
      textures.waterNormal.offset.x = (elapsed * 0.025) % 1;
      textures.waterNormal.offset.y = (elapsed * 0.018) % 1;

      // Koi swimming animation
      for (const koi of env.koiActors) {
        const kt = elapsed * koi.speed + koi.phase;
        const kx = Math.sin(kt) * koi.radiusX;
        const kz = -2 + Math.sin(kt * 2) * koi.radiusZ * 0.55;
        const dx = Math.cos(kt) * koi.radiusX * koi.speed;
        const dz = Math.cos(kt * 2) * koi.radiusZ * koi.speed;
        koi.group.position.set(kx, koi.depth, kz);
        koi.group.rotation.y = Math.atan2(-dz, dx);
        koi.group.children[1].rotation.y = Math.sin(elapsed * 8 + koi.phase) * 0.28;
      }

      // Breeze sway + sprout growth damping on all plants
      const windAmp = cur.weather === 'breeze' ? 0.045 : cur.weather === 'rain' ? 0.032 : 0.016;
      for (const entry of plantEntries.values()) {
        const ud = entry.group.userData;
        const targetG = ud.targetGrowth as number;
        let curG = ud.currentGrowth as number;
        if (Math.abs(curG - targetG) > 0.002) {
          curG = THREE.MathUtils.damp(curG, targetG, 4.5, dt);
          ud.currentGrowth = curG;
          entry.visualGroup.scale.setScalar(0.35 + 0.65 * curG);
        }

        if (!prefersReducedMotion) {
          const phase = ud.swayPhase as number;
          const isTree =
            cur.plants.length > 0 &&
            (entry.plant.speciesId === 'cherry_blossom' ||
              entry.plant.speciesId === 'weeping_willow' ||
              entry.plant.speciesId === 'cypress');
          const amp = isTree ? windAmp * 0.35 : windAmp;
          entry.visualGroup.rotation.z = Math.sin(elapsed * 1.6 + phase) * amp;
          entry.visualGroup.rotation.x = Math.cos(elapsed * 1.2 + phase) * amp * 0.6;
        }
      }

      // Selection highlight ring
      if (cur.selectedPlantId && plantEntries.has(cur.selectedPlantId)) {
        const sel = plantEntries.get(cur.selectedPlantId)!;
        selectionRing.visible = true;
        selectionRing.position.set(
          sel.plant.x,
          sel.group.position.y + 0.05,
          sel.plant.z,
        );
        const pulseScale = 1 + 0.08 * Math.sin(elapsed * 3.5);
        selectionRing.scale.setScalar(pulseScale);
      } else {
        selectionRing.visible = false;
      }

      // Wildlife & Particles
      const dayVis = cur.timeOfDay === 'night' ? 0 : cur.timeOfDay === 'dawn' ? 0.6 : 1;
      wildlife.update(dt, elapsed, cur.weather, targetAtmo.fireflyOpacity, dayVis);

      // Camera Mode: Stroll vs Orbit Presets
      if (cur.cameraPreset === 'stroll') {
        controls.enabled = false;
        if (camTransitionRef.current.active) {
          camera.position.lerp(camTransitionRef.current.pos, 1 - Math.exp(-5 * dt));
          strollState.yaw = Math.PI;
          strollState.pitch = -0.06;
          if (camera.position.distanceTo(camTransitionRef.current.pos) < 0.25) {
            camTransitionRef.current.active = false;
          }
        }

        // WASD / Arrow keys movement
        let moveForward = 0;
        let moveSide = 0;
        if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) moveForward += 1;
        if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) moveForward -= 1;
        if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) moveSide += 1;
        if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) moveSide -= 1;

        _forward.set(Math.sin(strollState.yaw), 0, Math.cos(strollState.yaw)).normalize();
        _right.crossVectors(_forward, _up).normalize();

        if (moveForward !== 0 || moveSide !== 0) {
          const speed = 5.4 * dt;
          let nx = camera.position.x + (_forward.x * moveForward + _right.x * moveSide) * speed;
          let nz = camera.position.z + (_forward.z * moveForward + _right.z * moveSide) * speed;

          // Keep walker inside sanctuary boundary
          const dist = Math.hypot(nx, nz);
          if (dist > SANCTUARY_RADIUS - 2) {
            const s = (SANCTUARY_RADIUS - 2) / dist;
            nx *= s;
            nz *= s;
          }
          camera.position.x = nx;
          camera.position.z = nz;
        }

        // Follow terrain or bridge deck height
        const groundY = isOnBridge(camera.position.x, camera.position.z)
          ? bridgeHeightAt(camera.position.x)
          : Math.max(WATER_LEVEL + 0.1, groundHeightAt(camera.position.x, camera.position.z));
        camera.position.y = THREE.MathUtils.damp(camera.position.y, groundY + 1.68, 8, dt);

        _vecA.set(
          camera.position.x + Math.sin(strollState.yaw) * Math.cos(strollState.pitch),
          camera.position.y + Math.sin(strollState.pitch),
          camera.position.z + Math.cos(strollState.yaw) * Math.cos(strollState.pitch),
        );
        camera.lookAt(_vecA);
      } else {
        controls.enabled = true;
        if (camTransitionRef.current.active) {
          const blend = 1 - Math.exp(-4.5 * dt);
          camera.position.lerp(camTransitionRef.current.pos, blend);
          controls.target.lerp(camTransitionRef.current.target, blend);
          if (
            camera.position.distanceTo(camTransitionRef.current.pos) < 0.08 &&
            controls.target.distanceTo(camTransitionRef.current.target) < 0.08
          ) {
            camTransitionRef.current.active = false;
          }
        }
        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      wildlife.dispose();
      floraAssets.dispose();
      env.dispose();
      textures.dispose();
      envTex.dispose();
      selectionRingGeo.dispose();
      selectionRingMat.dispose();
      placementRingGeo.dispose();
      placementRingMat.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#131d17] text-[#f4f1ea] p-6">
        <div className="max-w-md rounded-xl border border-[#2f4538] bg-[#19261f] p-6 text-center">
          <h2 className="font-display text-2xl font-semibold mb-2">Verdant Sanctuary</h2>
          <p className="text-sm text-[#c7d2c9]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="garden-canvas-container"
      className="fixed inset-0 w-full h-full cursor-grab active:cursor-grabbing"
    />
  );
}
