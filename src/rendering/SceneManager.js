import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Central Three.js Scene, Lighting, Quality Presets, Camera Modes, Disposal & Screenshot Capture
export class SceneManager {
  constructor(container) {
    this.container = container;
    this.webglSupported = this.checkWebGL();
    if (!this.webglSupported) return;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070a10);
    this.scene.fog = new THREE.FogExp2(0x070a10, 0.0028);

    const w = container.clientWidth || 1280;
    const h = container.clientHeight || 720;
    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 1000);
    this.camera.position.set(4.8, 2.0, 5.2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true, // Enables clean screenshot capture
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    const ControlsClass = (typeof OrbitControls !== 'undefined' ? OrbitControls : THREE.OrbitControls);
    this.orbit = ControlsClass ? new ControlsClass(this.camera, this.renderer.domElement) : null;
    if (this.orbit) {
      this.orbit.enableDamping = true;
      this.orbit.dampingFactor = 0.07;
      this.orbit.maxPolarAngle = Math.PI * 0.49;
      this.orbit.minDistance = 1.8;
      this.orbit.maxDistance = 24;
    }

    this.quality = 'HIGH';
    this.lightingPreset = 'studio';
    this.autoRotate = false;
    this.driveCameraMode = 'chase'; // 'chase' | 'close' | 'hood' | 'cockpit' | 'cinematic'
    this.introTimer = 0;

    this.setupLights();
    window.addEventListener('resize', () => this.handleResize());
  }

  checkWebGL() {
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch {
      return false;
    }
  }

  setupLights() {
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.55);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    this.keyLight.position.set(6, 10, 6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 45;
    this.keyLight.shadow.camera.left = -12;
    this.keyLight.shadow.camera.right = 12;
    this.keyLight.shadow.camera.top = 12;
    this.keyLight.shadow.camera.bottom = -12;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    this.rimLight.position.set(-7, 4, -6);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.PointLight(0xf59e0b, 0.45, 22);
    this.fillLight.position.set(4, 2.5, -5);
    this.scene.add(this.fillLight);
  }

  setLightingPreset(preset) {
    this.lightingPreset = preset;
    if (!this.scene) return;
    if (preset === 'day') {
      this.scene.background.setHex(0x87a4c0);
      this.scene.fog.color.setHex(0x87a4c0);
      this.ambientLight.intensity = 0.9;
      this.keyLight.intensity = 2.2;
      this.rimLight.intensity = 0.4;
    } else if (preset === 'night') {
      this.scene.background.setHex(0x030508);
      this.scene.fog.color.setHex(0x030508);
      this.ambientLight.intensity = 0.25;
      this.keyLight.intensity = 1.1;
      this.rimLight.intensity = 1.4;
    } else {
      // studio
      this.scene.background.setHex(0x070a10);
      this.scene.fog.color.setHex(0x070a10);
      this.ambientLight.intensity = 0.55;
      this.keyLight.intensity = 1.85;
      this.rimLight.intensity = 0.95;
    }
  }

  setQuality(level) {
    this.quality = level;
    if (!this.renderer) return;
    const dpr = window.devicePixelRatio || 1;
    if (level === 'LOW') {
      this.renderer.setPixelRatio(Math.min(1.0, dpr));
      this.renderer.shadowMap.enabled = false;
    } else if (level === 'MEDIUM') {
      this.renderer.setPixelRatio(Math.min(1.25, dpr));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.shadow.mapSize.set(512, 512);
    } else if (level === 'HIGH') {
      this.renderer.setPixelRatio(Math.min(1.75, dpr));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
    } else {
      // ULTRA
      this.renderer.setPixelRatio(Math.min(2.0, dpr));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
    }
  }

  setCameraPreset(preset) {
    if (!this.camera || !this.orbit) return;
    this.orbit.target.set(0, 0.55, 0);
    const map = {
      front: [0, 1.1, -4.6],
      rear: [0, 1.2, 4.6],
      side: [4.8, 1.0, 0],
      top: [0, 6.2, 0.01],
      threeQuarter: [4.4, 1.8, 4.6]
    };
    const pos = map[preset] || map.threeQuarter;
    this.camera.position.set(pos[0], pos[1], pos[2]);
    this.orbit.update();
  }

  updateDriveCamera(vehiclePos, heading, dt, isDrivingEnv) {
    if (!isDrivingEnv) {
      if (this.orbit) {
        this.orbit.enabled = true;
        this.orbit.autoRotate = this.autoRotate;
        this.orbit.autoRotateSpeed = 1.4;
        this.orbit.update();
      }
      return;
    }
    if (this.orbit) this.orbit.enabled = false;

    const sinH = Math.sin(heading);
    const cosH = Math.cos(heading);
    let offsetBack = 6.2;
    let offsetUp = 2.1;
    let lookAhead = 6.0;

    if (this.driveCameraMode === 'close') {
      offsetBack = 4.2;
      offsetUp = 1.45;
    } else if (this.driveCameraMode === 'hood') {
      offsetBack = -0.35;
      offsetUp = 0.92;
      lookAhead = 18.0;
    } else if (this.driveCameraMode === 'cockpit') {
      offsetBack = 0.15;
      offsetUp = 0.88;
      lookAhead = 20.0;
    } else if (this.driveCameraMode === 'cinematic') {
      const t = performance.now() * 0.0004;
      offsetBack = Math.cos(t) * 6.5;
      offsetUp = 2.4;
      this.camera.position.set(vehiclePos.x + offsetBack, offsetUp, vehiclePos.z + Math.sin(t) * 6.5);
      this.camera.lookAt(vehiclePos.x, vehiclePos.y + 0.6, vehiclePos.z);
      return;
    }

    const targetCamPos = new THREE.Vector3(
      vehiclePos.x - sinH * offsetBack,
      vehiclePos.y + offsetUp,
      vehiclePos.z - cosH * offsetBack
    );
    this.camera.position.lerp(targetCamPos, Math.min(1, dt * 9));
    this.camera.lookAt(
      vehiclePos.x + sinH * lookAhead,
      vehiclePos.y + 0.65,
      vehiclePos.z + cosH * lookAhead
    );
  }

  captureScreenshot(filename = 'apex-forge-capture.png') {
    if (!this.renderer) return;
    const url = this.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  handleResize() {
    if (!this.renderer || !this.camera || !this.container) return;
    const w = this.container.clientWidth || 1280;
    const h = this.container.clientHeight || 720;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  disposeObject(obj) {
    if (!obj) return;
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
  }

  render() {
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
