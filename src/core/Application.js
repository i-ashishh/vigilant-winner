import * as THREE from 'three';
import { SimulationClock } from './SimulationClock.js';
import { EventManager } from './EventManager.js';
import { VehicleRegistry } from '../vehicles/VehicleRegistry.js';
import { VehicleConfiguration } from '../vehicles/VehicleConfiguration.js';
import { createVehicleState } from '../vehicles/VehicleState.js';
import { VehicleBuilder } from '../vehicles/VehicleBuilder.js';
import { PowertrainBuilder } from '../vehicles/PowertrainBuilder.js';
import { PowertrainManager } from '../powertrain/PowertrainManager.js';
import { Transmission } from '../powertrain/Transmission.js';
import { VehiclePhysics } from '../physics/VehiclePhysics.js';
import { DamageSystem } from '../simulation/DamageSystem.js';
import { VehicleTelemetry } from '../simulation/VehicleTelemetry.js';
import { PerformanceCalculator } from '../simulation/PerformanceCalculator.js';
import { AudioManager } from '../audio/AudioManager.js';
import { SceneManager } from '../rendering/SceneManager.js';
import { Effects } from '../rendering/Effects.js';
import { Environments } from '../environments/Environments.js';
import { ModelExporter } from '../export/ModelExporter.js';

export class Application {
  constructor(viewportEl) {
    this.events = new EventManager();
    this.clock = new SimulationClock(1 / 60, 0.05);
    this.registry = new VehicleRegistry();
    this.audio = new AudioManager();
    this.telemetry = new VehicleTelemetry();
    this.perfCalc = new PerformanceCalculator();

    this.configs = new Map();
    this.states = new Map();
    for (const spec of this.registry.getAll()) {
      const cfg = new VehicleConfiguration(spec);
      this.configs.set(spec.id, cfg);
      this.states.set(spec.id, createVehicleState(spec, cfg));
    }

    this.activeVehicleId = this.registry.getAll()[0].id;
    this.activeEnv = 'garage'; // 'garage' | 'engine' | 'dyno' | 'drive' | 'proving' | 'tuning' | 'data'
    this.dynoMode = 'standard'; // 'standard' | 'wot' | 'redline' | 'thermal' | 'sweep'
    this.dynoActive = false;
    this.dynoTimer = 0;

    // Engine Lab inspection state
    this.explodeFactor = 0;
    this.cutawayMode = false;
    this.xrayMode = false;

    // Replay state
    this.replaying = false;
    this.replayIndex = 0;

    // Configurable desktop keybindings
    this.keyMap = {
      throttle: ['KeyW', 'ArrowUp'],
      brake: ['KeyS', 'ArrowDown'],
      left: ['KeyA', 'ArrowLeft'],
      right: ['KeyD', 'ArrowRight'],
      handbrake: ['Space'],
      shiftUp: ['ShiftLeft', 'ShiftRight'],
      shiftDown: ['ControlLeft', 'ControlRight'],
      reset: ['KeyR'],
      camera: ['KeyC'],
      pause: ['Escape']
    };
    this.keysPressed = new Set();
    this.touchInput = { throttle: 0, brake: 0, left: false, right: false, handbrake: false };

    this.sceneMgr = new SceneManager(viewportEl);
    this.effects = this.sceneMgr.webglSupported ? new Effects(this.sceneMgr.scene) : null;
    this.envGroup = null;
    this.vehicleRig = null;
    this.powertrainRig = null;
    this.raycaster = new THREE.Raycaster();

    this.bindInput();
    if (this.sceneMgr.webglSupported) {
      this.switchEnvironment('garage');
      this.selectVehicle(this.activeVehicleId);
      this.startLoop();
    }
  }

  get activeSpec() {
    return this.registry.getById(this.activeVehicleId);
  }

  get activeConfig() {
    return this.configs.get(this.activeVehicleId);
  }

  get activeState() {
    return this.states.get(this.activeVehicleId);
  }

  selectVehicle(id) {
    this.activeVehicleId = id;
    this.telemetry.clearDynoCurve();
    this.rebuildActive3DModel();
    this.events.emit('vehicleChanged', { spec: this.activeSpec, config: this.activeConfig, state: this.activeState });
  }

  rebuildActive3DModel() {
    if (!this.sceneMgr.webglSupported) return;

    if (this.vehicleRig) {
      this.sceneMgr.scene.remove(this.vehicleRig.root);
      this.sceneMgr.disposeObject(this.vehicleRig.root);
      this.vehicleRig = null;
    }
    if (this.powertrainRig) {
      this.sceneMgr.scene.remove(this.powertrainRig.root);
      this.sceneMgr.disposeObject(this.powertrainRig.root);
      this.powertrainRig = null;
    }

    if (this.activeEnv === 'engine') {
      this.powertrainRig = PowertrainBuilder.build(this.activeSpec);
      this.sceneMgr.scene.add(this.powertrainRig.root);
      this.applyEngineLabModes();
    } else {
      this.vehicleRig = VehicleBuilder.build(this.activeSpec, this.activeConfig);
      this.sceneMgr.scene.add(this.vehicleRig.root);
    }
  }

  switchEnvironment(env) {
    this.activeEnv = env;
    this.replaying = false;
    this.dynoActive = false;
    this.activeState.throttle = 0;
    this.activeState.brake = 0;

    if (this.sceneMgr.webglSupported) {
      if (this.envGroup) {
        this.sceneMgr.scene.remove(this.envGroup);
        this.sceneMgr.disposeObject(this.envGroup);
      }

      if (env === 'engine') {
        this.envGroup = Environments.buildEngineLab();
        this.sceneMgr.setCameraPreset('threeQuarter');
        this.sceneMgr.camera.position.set(2.4, 1.5, 2.6);
      } else if (env === 'dyno') {
        this.envGroup = Environments.buildDynoLab();
        VehiclePhysics.resetPose(this.activeState, 0, 0, 0);
        this.sceneMgr.setCameraPreset('threeQuarter');
      } else if (env === 'drive') {
        this.envGroup = Environments.buildDrivingCircuit();
        VehiclePhysics.resetPose(this.activeState, 0, 0, 0);
      } else if (env === 'proving') {
        this.envGroup = Environments.buildProvingGround();
        VehiclePhysics.resetPose(this.activeState, 0, 0, 0);
      } else {
        this.envGroup = Environments.buildGarage();
        VehiclePhysics.resetPose(this.activeState, 0, 0, 0);
        this.sceneMgr.setCameraPreset('threeQuarter');
      }

      this.sceneMgr.scene.add(this.envGroup);
      this.rebuildActive3DModel();
    }

    this.events.emit('envChanged', { env });
  }

  applyEngineLabModes() {
    if (!this.powertrainRig) return;
    for (const p of this.powertrainRig.parts) {
      p.mesh.position.copy(p.basePos).addScaledVector(p.explodeOffset, this.explodeFactor);
      if (p.mesh.material) {
        p.mesh.material.transparent = this.xrayMode || (this.cutawayMode && p.category === 'block');
        p.mesh.material.opacity = this.xrayMode ? 0.35 : (this.cutawayMode && p.category === 'block') ? 0.22 : 1.0;
        p.mesh.material.wireframe = this.xrayMode;
      }
    }
  }

  pickEnginePart(clientX, clientY) {
    if (!this.powertrainRig || !this.sceneMgr.renderer) return null;
    const rect = this.sceneMgr.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.sceneMgr.camera);
    const hits = this.raycaster.intersectObjects(this.powertrainRig.parts.map((p) => p.mesh), false);
    if (hits.length > 0) {
      return hits[0].object.userData;
    }
    return null;
  }

  startDynoRun(mode) {
    this.dynoMode = mode;
    this.dynoActive = true;
    this.dynoTimer = 0;
    this.activeState.engineRunning = true;
    this.activeState.engineShutdown = false;
    this.telemetry.clearDynoCurve();
  }

  stopDynoRun() {
    this.dynoActive = false;
    this.activeState.throttle = 0;
  }

  async exportActiveGLB() {
    if (this.activeEnv === 'engine') {
      this.switchEnvironment('garage');
    }
    return ModelExporter.exportVehicleGLB(this.vehicleRig?.root, this.activeSpec.id);
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      this.keysPressed.add(e.code);
      this.audio.init();

      if (this.keyMap.shiftUp.includes(e.code)) Transmission.shiftUp(this.activeSpec, this.activeState);
      if (this.keyMap.shiftDown.includes(e.code)) Transmission.shiftDown(this.activeSpec, this.activeState);
      if (this.keyMap.reset.includes(e.code)) VehiclePhysics.resetPose(this.activeState, 0, 0, 0);
      if (this.keyMap.camera.includes(e.code)) {
        const modes = ['chase', 'close', 'hood', 'cockpit', 'cinematic'];
        const next = modes[(modes.indexOf(this.sceneMgr.driveCameraMode) + 1) % modes.length];
        this.sceneMgr.driveCameraMode = next;
        this.events.emit('cameraModeChanged', next);
      }
      if (this.keyMap.pause.includes(e.code)) {
        this.clock.paused = !this.clock.paused;
        this.events.emit('pauseChanged', this.clock.paused);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysPressed.delete(e.code);
    });
  }

  processDriveInputs(dt) {
    const state = this.activeState;
    const isPressed = (codes) => codes.some((c) => this.keysPressed.has(c));

    const thr = isPressed(this.keyMap.throttle) ? 1 : this.touchInput.throttle;
    const brk = isPressed(this.keyMap.brake) ? 1 : this.touchInput.brake;
    const left = isPressed(this.keyMap.left) || this.touchInput.left;
    const right = isPressed(this.keyMap.right) || this.touchInput.right;
    const hb = isPressed(this.keyMap.handbrake) || this.touchInput.handbrake;

    state.throttle += (thr - state.throttle) * Math.min(1, dt * 12);
    state.brake += (brk - state.brake) * Math.min(1, dt * 14);
    state.handbrake = hb;

    const targetSteer = (left ? 1 : 0) - (right ? 1 : 0);
    state.steerInput += (targetSteer - state.steerInput) * Math.min(1, dt * 10);

    if (thr > 0.05 && !state.engineRunning && !state.engineShutdown) {
      state.engineRunning = true;
    }
  }

  stepSimulation(dt) {
    const spec = this.activeSpec;
    const config = this.activeConfig;
    const state = this.activeState;
    const isDrivingEnv = this.activeEnv === 'drive' || this.activeEnv === 'proving';

    if (this.replaying && this.perfCalc.lastRunReplay.length > 0) {
      const frame = this.perfCalc.lastRunReplay[this.replayIndex];
      if (frame) {
        state.position.x = frame.x;
        state.position.z = frame.z;
        state.heading = frame.heading;
        state.speedKmh = frame.speedKmh;
        state.rpm = frame.rpm;
        state.gear = frame.gear;
        this.replayIndex++;
      } else {
        this.replaying = false;
      }
      return;
    }

    if (isDrivingEnv) {
      this.processDriveInputs(dt);
      PowertrainManager.step(spec, state, config, dt, 'drive');
      const bounds = this.activeEnv === 'proving' ? { halfW: 330, halfL: 330 } : { halfW: 235, halfL: 235 };
      VehiclePhysics.step(spec, state, config, dt, bounds);
      const finishedRecord = this.perfCalc.step(spec, state, config, dt);
      if (finishedRecord) {
        this.events.emit('testCompleted', finishedRecord);
      }
    } else if (this.activeEnv === 'dyno') {
      if (this.dynoActive) {
        this.dynoTimer += dt;
        if (this.dynoMode === 'wot' || this.dynoMode === 'redline') {
          state.throttle = 1.0;
        } else if (this.dynoMode === 'thermal') {
          state.throttle = 0.92;
        } else if (this.dynoMode === 'sweep') {
          state.throttle = Math.min(1, 0.25 + (this.dynoTimer / 7) * 0.75);
        } else {
          state.throttle = 0.75;
        }
      }
      PowertrainManager.step(spec, state, config, dt, 'dyno');
    } else {
      PowertrainManager.step(spec, state, config, dt, 'dyno');
    }

    const stageChanged = DamageSystem.step(spec, state, config, dt);
    if (stageChanged) {
      this.events.emit('failureStageChanged', state);
    }

    this.telemetry.record(state, dt, this.activeEnv === 'dyno');
    this.audio.update(spec, state);
  }

  updateVisuals(dt) {
    const state = this.activeState;
    const isDrivingEnv = this.activeEnv === 'drive' || this.activeEnv === 'proving';

    if (this.vehicleRig) {
      const vib = state.vibrationIntensity * 0.008;
      const vx = vib ? (Math.random() - 0.5) * vib : 0;
      const vy = vib ? (Math.random() - 0.5) * vib : 0;

      this.vehicleRig.root.position.set(state.position.x + vx, state.position.y + vy, state.position.z);
      this.vehicleRig.root.rotation.y = state.heading;

      this.vehicleRig.chassisGroup.rotation.x = state.pitchRad;
      this.vehicleRig.chassisGroup.rotation.z = state.rollRad;
      if (this.vehicleRig.wingBlade) {
        this.vehicleRig.wingBlade.rotation.x = state.activeAeroDeploy * 0.35;
      }

      this.vehicleRig.wheels.forEach((w, idx) => {
        if (w.isFront) w.steerPivot.rotation.y = state.steerInput * 0.42;
        w.spinGroup.rotation.x = state.wheelSpinRad[idx];
        w.steerPivot.position.y = w.baseY - state.wheelCompression[idx] * 0.35;
      });
    }

    if (this.powertrainRig && state.engineRunning && !state.engineShutdown) {
      const angVel = (state.rpm / 60) * Math.PI * 2 * 0.08;
      if (this.powertrainRig.moving.crankshaft) {
        this.powertrainRig.moving.crankshaft.rotation.y += angVel * dt;
      }
      const t = performance.now() * 0.001 * Math.max(4, state.rpm / 120);
      for (const p of this.powertrainRig.moving.pistons) {
        const stroke = Math.sin(t + p.phase) * 0.045;
        p.mesh.position.y = p.baseY + stroke;
      }
      for (const turbo of this.powertrainRig.moving.turbos) {
        turbo.rotation.z += dt * (2 + state.boostBar * 18);
      }
      for (const rotor of this.powertrainRig.moving.rotors) {
        rotor.rotation.x += dt * (4 + state.speedMs * 1.2);
      }
    }

    if (this.effects) {
      this.effects.update(state, state.position, dt);
    }

    this.sceneMgr.updateDriveCamera(state.position, state.heading, dt, isDrivingEnv);
  }

  startLoop() {
    let uiTimer = 0;
    const frame = (now) => {
      requestAnimationFrame(frame);
      const { dt } = this.clock.tick(now, (fixedDt) => this.stepSimulation(fixedDt));
      this.updateVisuals(dt || 1 / 60);
      this.sceneMgr.render();

      uiTimer += dt || 0.016;
      if (uiTimer >= 0.05) {
        uiTimer = 0;
        this.events.emit('telemetryTick', {
          spec: this.activeSpec,
          config: this.activeConfig,
          state: this.activeState
        });
      }
    };
    requestAnimationFrame(frame);
  }
}
