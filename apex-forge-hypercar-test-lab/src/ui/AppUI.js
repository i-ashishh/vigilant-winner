import { TYRE_COMPOUNDS, TUNING_PRESETS } from '../vehicles/VehicleConfiguration.js';
import { DamageSystem } from '../simulation/DamageSystem.js';
import { Transmission } from '../powertrain/Transmission.js';
import { VehiclePhysics } from '../physics/VehiclePhysics.js';

// Responsive Automotive Engineering UI, Charts, Mobile Controls, Tuning & Workshop
export class AppUI {
  constructor(app) {
    this.app = app;
    this.charts = {};
    this.buildShell();
    this.bindEvents();
    this.renderEnvPanel();
    this.updateHUD({ spec: app.activeSpec, config: app.activeConfig, state: app.activeState });
  }

  buildShell() {
    document.body.innerHTML = `
      <div id="af-root" class="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 select-none flex flex-col font-sans">
        <!-- Top Navigation -->
        <header class="z-30 flex items-center justify-between px-3 py-2 bg-slate-950/90 border-b border-slate-800 backdrop-blur-md gap-2 overflow-x-auto">
          <div class="flex items-center gap-2 shrink-0">
            <div class="w-2.5 h-6 bg-amber-500 rounded-sm"></div>
            <div>
              <div class="text-xs font-black tracking-widest text-white">APEX FORGE</div>
              <div class="text-[9px] tracking-widest text-slate-400">ENGINEERED TO THE LIMIT</div>
            </div>
          </div>

          <nav id="af-nav" class="flex items-center gap-1 shrink-0">
            ${[
              ['garage', 'GARAGE'],
              ['engine', 'ENGINE LAB'],
              ['dyno', 'DYNO TEST'],
              ['drive', 'DRIVE SIM'],
              ['proving', 'PROVING GROUND'],
              ['tuning', 'TUNING'],
              ['data', 'PERFORMANCE DATA']
            ].map(([id, label]) => `
              <button data-env="${id}" class="nav-btn px-2.5 py-1.5 rounded text-[11px] font-bold tracking-wider transition ${id === 'garage' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}">${label}</button>
            `).join('')}
          </nav>

          <div class="flex items-center gap-1.5 shrink-0">
            <select id="af-quality" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200" title="Graphics Quality">
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH" selected>HIGH</option>
              <option value="ULTRA">ULTRA</option>
            </select>
            <select id="af-lighting" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200" title="Lighting">
              <option value="studio">STUDIO</option>
              <option value="day">DAY</option>
              <option value="night">NIGHT</option>
            </select>
            <button id="af-mute" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold">AUDIO ON</button>
            <button id="af-shot" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold">CAPTURE</button>
          </div>
        </header>

        <!-- Main 3D Viewport + Floating Panels -->
        <div class="relative flex-1 overflow-hidden">
          <div id="af-viewport" class="w-full h-full"></div>

          <!-- Global Vehicle HUD -->
          <div id="af-hud" class="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
            <div class="pointer-events-auto flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 backdrop-blur-md">
              <div>
                <div id="hud-car" class="text-xs font-black tracking-wider text-amber-400">AURORA V12</div>
                <div id="hud-arch" class="text-[10px] text-slate-400">6.5L NA V12</div>
              </div>
              <div class="h-6 w-px bg-slate-800"></div>
              <div class="text-center">
                <div class="text-[9px] text-slate-400">MODE</div>
                <div id="hud-mode" class="text-[11px] font-bold text-sky-400">SPORT</div>
              </div>
              <div class="text-center">
                <div class="text-[9px] text-slate-400">STAGE</div>
                <div id="hud-stage" class="text-[11px] font-bold text-emerald-400">1/9 OK</div>
              </div>
            </div>

            <div class="pointer-events-auto flex items-center gap-4 px-4 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 backdrop-blur-md font-mono">
              <div><span class="text-[9px] text-slate-400 block">SPEED</span><span id="hud-speed" class="text-sm font-bold">0 km/h</span></div>
              <div><span class="text-[9px] text-slate-400 block">RPM</span><span id="hud-rpm" class="text-sm font-bold text-amber-400">1050</span></div>
              <div><span class="text-[9px] text-slate-400 block">GEAR</span><span id="hud-gear" class="text-sm font-bold text-white">1</span></div>
              <div><span class="text-[9px] text-slate-400 block">THR / BRK</span><span id="hud-pedals" class="text-xs font-bold text-slate-200">0% / 0%</span></div>
              <div id="hud-test-wrap" class="hidden"><span class="text-[9px] text-amber-400 block">TEST</span><span id="hud-test" class="text-xs font-bold text-amber-300">0.00s</span></div>
            </div>
          </div>

          <!-- Warnings Banner -->
          <div id="af-warnings" class="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20 flex flex-wrap gap-1.5 justify-center"></div>

          <!-- Environment Side/Overlay Panel -->
          <aside id="af-panel" class="z-20 absolute bottom-3 left-3 w-[340px] max-w-[calc(100vw-24px)] max-h-[68vh] overflow-y-auto rounded-xl bg-slate-950/88 border border-slate-800 backdrop-blur-md p-3 text-xs shadow-2xl"></aside>

          <!-- Full-Screen Overlay for Tuning / Performance Data -->
          <section id="af-overlay" class="hidden z-25 absolute inset-0 bg-slate-950/95 backdrop-blur-md overflow-y-auto p-4 md:p-6"></section>

          <!-- Mobile Touch Controls (shown in Drive / Proving on touch or toggled) -->
          <div id="af-mobile-controls" class="hidden z-20 absolute bottom-3 right-3 left-3 pointer-events-none flex items-end justify-between">
            <div class="pointer-events-auto flex gap-2">
              <button id="mob-left" class="w-14 h-14 rounded-xl bg-slate-900/80 border border-slate-700 text-lg font-bold active:bg-amber-500 active:text-slate-950">◀</button>
              <button id="mob-right" class="w-14 h-14 rounded-xl bg-slate-900/80 border border-slate-700 text-lg font-bold active:bg-amber-500 active:text-slate-950">▶</button>
            </div>
            <div class="pointer-events-auto flex items-end gap-2">
              <div class="flex flex-col gap-1.5">
                <button id="mob-shift-up" class="px-3 py-2 rounded-lg bg-slate-900/85 border border-slate-700 text-[11px] font-bold">GEAR +</button>
                <button id="mob-shift-dn" class="px-3 py-2 rounded-lg bg-slate-900/85 border border-slate-700 text-[11px] font-bold">GEAR -</button>
                <button id="mob-cam" class="px-3 py-1.5 rounded-lg bg-slate-900/85 border border-slate-700 text-[10px]">CAM</button>
              </div>
              <button id="mob-hb" class="w-12 h-14 rounded-xl bg-slate-900/85 border border-slate-700 text-[10px] font-bold">HB</button>
              <button id="mob-brk" class="w-14 h-16 rounded-xl bg-red-950/85 border border-red-600 text-xs font-bold active:bg-red-500">BRK</button>
              <button id="mob-thr" class="w-14 h-20 rounded-xl bg-emerald-950/85 border border-emerald-500 text-xs font-bold active:bg-emerald-500">GAS</button>
            </div>
          </div>
        </div>

        <!-- Toast Notification -->
        <div id="af-toast" class="hidden fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg bg-slate-900 border border-amber-500/60 text-xs text-slate-100 shadow-xl"></div>
      </div>
    `;
  }

  showToast(msg) {
    const el = document.getElementById('af-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  bindEvents() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.audio.init();
        const env = btn.dataset.env;
        document.querySelectorAll('.nav-btn').forEach((b) => {
          b.className = `nav-btn px-2.5 py-1.5 rounded text-[11px] font-bold tracking-wider transition ${b === btn ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`;
        });
        this.app.switchEnvironment(env);
        this.renderEnvPanel();
      });
    });

    document.getElementById('af-quality').addEventListener('change', (e) => {
      this.app.sceneMgr.setQuality(e.target.value);
      this.showToast(`Graphics quality set to ${e.target.value}`);
    });

    document.getElementById('af-lighting').addEventListener('change', (e) => {
      this.app.sceneMgr.setLightingPreset(e.target.value);
    });

    document.getElementById('af-mute').addEventListener('click', (e) => {
      this.app.audio.init();
      const next = !this.app.audio.muted;
      this.app.audio.setMuted(next);
      e.target.textContent = next ? 'MUTED' : 'AUDIO ON';
    });

    document.getElementById('af-shot').addEventListener('click', () => {
      this.app.sceneMgr.captureScreenshot(`${this.app.activeSpec.id}-${this.app.activeEnv}.png`);
      this.showToast('Screenshot captured');
    });

    // Engine Lab raycast click
    document.getElementById('af-viewport').addEventListener('click', (e) => {
      this.app.audio.init();
      if (this.app.activeEnv === 'engine') {
        const part = this.app.pickEnginePart(e.clientX, e.clientY);
        const box = document.getElementById('engine-part-info');
        if (box && part) {
          box.innerHTML = `<div class="font-bold text-amber-400">${part.partName}</div><div class="text-slate-300 mt-1">${part.partDesc}</div>`;
        }
      }
    });

    // Mobile touch bindings
    const bindHold = (id, onDown, onUp) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.app.audio.init(); onDown(); });
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointerleave', onUp);
    };
    bindHold('mob-left', () => { this.app.touchInput.left = true; }, () => { this.app.touchInput.left = false; });
    bindHold('mob-right', () => { this.app.touchInput.right = true; }, () => { this.app.touchInput.right = false; });
    bindHold('mob-thr', () => { this.app.touchInput.throttle = 1; }, () => { this.app.touchInput.throttle = 0; });
    bindHold('mob-brk', () => { this.app.touchInput.brake = 1; }, () => { this.app.touchInput.brake = 0; });
    bindHold('mob-hb', () => { this.app.touchInput.handbrake = true; }, () => { this.app.touchInput.handbrake = false; });
    document.getElementById('mob-shift-up').addEventListener('click', () => Transmission.shiftUp(this.app.activeSpec, this.app.activeState));
    document.getElementById('mob-shift-dn').addEventListener('click', () => Transmission.shiftDown(this.app.activeSpec, this.app.activeState));
    document.getElementById('mob-cam').addEventListener('click', () => {
      const modes = ['chase', 'close', 'hood', 'cockpit', 'cinematic'];
      const next = modes[(modes.indexOf(this.app.sceneMgr.driveCameraMode) + 1) % modes.length];
      this.app.sceneMgr.driveCameraMode = next;
    });

    this.app.events.on('telemetryTick', (payload) => this.updateHUD(payload));
    this.app.events.on('testCompleted', (rec) => {
      this.showToast(`Test Complete: ${rec.vehicleName} (${rec.testType}) — Max ${rec.maxSpeedKmh} km/h`);
      if (this.app.activeEnv === 'proving') this.renderEnvPanel();
    });
  }

  updateHUD({ spec, config, state }) {
    document.getElementById('hud-car').textContent = spec.name;
    document.getElementById('hud-arch').textContent = spec.powertrain.architecture;
    document.getElementById('hud-mode').textContent = spec.powertrain.hybrid ? state.hybridMode : config.activePreset;
    const stageEl = document.getElementById('hud-stage');
    stageEl.textContent = `${state.failureStage}/9 ${state.failureStage >= 6 ? 'LIMP' : state.failureStage >= 3 ? 'WARN' : 'OK'}`;
    stageEl.className = `text-[11px] font-bold ${state.failureStage >= 7 ? 'text-red-400' : state.failureStage >= 3 ? 'text-amber-400' : 'text-emerald-400'}`;

    document.getElementById('hud-speed').textContent = `${Math.round(state.speedKmh)} km/h`;
    document.getElementById('hud-rpm').textContent = Math.round(state.rpm).toLocaleString();
    document.getElementById('hud-gear').textContent = state.gear === 0 ? 'N' : state.gear === -1 ? 'R' : state.gear;
    document.getElementById('hud-pedals').textContent = `${Math.round(state.throttle * 100)}% / ${Math.round(state.brake * 100)}%`;

    const testWrap = document.getElementById('hud-test-wrap');
    if (this.app.perfCalc.running) {
      testWrap.classList.remove('hidden');
      document.getElementById('hud-test').textContent = `${this.app.perfCalc.elapsed.toFixed(2)}s`;
    } else {
      testWrap.classList.add('hidden');
    }

    const warnEl = document.getElementById('af-warnings');
    warnEl.innerHTML = state.activeWarnings.map((w) => `<span class="px-2.5 py-0.5 rounded bg-red-600/90 text-white text-[10px] font-bold tracking-wider">${w}</span>`).join('');

    // Live update Dyno readouts if open
    if (this.app.activeEnv === 'dyno') {
      const hpEl = document.getElementById('dyno-hp');
      if (hpEl) {
        hpEl.textContent = `${Math.round(state.enginePowerHp)} hp`;
        document.getElementById('dyno-tq').textContent = `${Math.round(state.totalTorqueNm)} Nm`;
        document.getElementById('dyno-whp').textContent = `${Math.round(state.wheelPowerHp)} whp`;
        document.getElementById('dyno-boost').textContent = spec.powertrain.turbo ? `${state.boostBar.toFixed(2)} bar` : 'N/A';
        document.getElementById('dyno-coolant').textContent = `${Math.round(state.coolantTempC)}°C`;
        document.getElementById('dyno-oil').textContent = `${state.oilPressureBar.toFixed(1)} bar`;
        this.updateDynoChart();
      }
    }
  }

  renderEnvPanel() {
    const env = this.app.activeEnv;
    const panel = document.getElementById('af-panel');
    const overlay = document.getElementById('af-overlay');
    const mobileCtrls = document.getElementById('af-mobile-controls');

    mobileCtrls.classList.toggle('hidden', !(env === 'drive' || env === 'proving'));

    if (env === 'tuning' || env === 'data') {
      panel.classList.add('hidden');
      overlay.classList.remove('hidden');
      if (env === 'tuning') this.renderTuningOverlay(overlay);
      else this.renderDataOverlay(overlay);
      return;
    }

    overlay.classList.add('hidden');
    panel.classList.remove('hidden');

    if (env === 'garage') this.renderGaragePanel(panel);
    else if (env === 'engine') this.renderEnginePanel(panel);
    else if (env === 'dyno') this.renderDynoPanel(panel);
    else if (env === 'drive') this.renderDrivePanel(panel);
    else if (env === 'proving') this.renderProvingPanel(panel);
  }

  renderGaragePanel(panel) {
    const spec = this.app.activeSpec;
    const cfg = this.app.activeConfig;
    const cars = this.app.registry.getAll();

    panel.innerHTML = `
      <div class="font-black text-amber-400 tracking-wider mb-2">SELECT HYPERCAR PROTOTYPE</div>
      <div class="grid grid-cols-2 gap-1.5 mb-3">
        ${cars.map((c) => `
          <button data-car="${c.id}" class="car-sel p-2 rounded-lg border text-left transition ${c.id === spec.id ? 'bg-amber-500/20 border-amber-500 text-white' : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'}">
            <div class="text-[10px] text-slate-400">${c.number} · ${c.powertrain.drivetrain}</div>
            <div class="font-bold text-[11px]">${c.name}</div>
            <div class="text-[10px] text-amber-400">${c.powertrain.peakPowerHp} hp</div>
          </button>
        `).join('')}
      </div>

      <div class="border-t border-slate-800 pt-2.5 mb-2.5 space-y-2">
        <div class="font-bold text-slate-300">VISUAL CUSTOMISATION</div>
        <div class="flex items-center justify-between">
          <span>Body Paint</span>
          <input id="vis-paint" type="color" value="${cfg.visual.paint}" class="w-8 h-6 rounded bg-transparent cursor-pointer" />
        </div>
        <div class="flex items-center justify-between">
          <span>Finish</span>
          <select id="vis-finish" class="bg-slate-900 border border-slate-700 rounded px-2 py-1">
            ${['metallic', 'gloss', 'matte', 'carbon'].map((f) => `<option value="${f}" ${cfg.visual.finish === f ? 'selected' : ''}>${f.toUpperCase()}</option>`).join('')}
          </select>
        </div>
        <div class="flex items-center justify-between">
          <span>Aero Kit</span>
          <select id="vis-aero" class="bg-slate-900 border border-slate-700 rounded px-2 py-1">
            ${['low-drag', 'standard', 'track'].map((a) => `<option value="${a}" ${cfg.visual.aeroKit === a ? 'selected' : ''}>${a.toUpperCase()}</option>`).join('')}
          </select>
        </div>
        <div class="flex items-center justify-between">
          <span>Caliper</span>
          <input id="vis-caliper" type="color" value="${cfg.visual.caliperColor}" class="w-8 h-6 rounded bg-transparent cursor-pointer" />
        </div>
      </div>

      <div class="border-t border-slate-800 pt-2.5 mb-2.5">
        <div class="font-bold text-slate-300 mb-1.5">INSPECTION CAMERA</div>
        <div class="flex flex-wrap gap-1">
          ${['threeQuarter', 'front', 'rear', 'side', 'top'].map((p) => `
            <button data-cam="${p}" class="cam-preset px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px]">${p.toUpperCase()}</button>
          `).join('')}
          <button id="cam-autorotate" class="px-2 py-1 rounded ${this.app.sceneMgr.autoRotate ? 'bg-amber-500 text-slate-950' : 'bg-slate-800'} text-[10px] font-bold">AUTO-ROTATE</button>
        </div>
      </div>

      <button id="btn-export-glb" class="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black tracking-wider">EXPORT ${spec.name} (.GLB)</button>
    `;

    panel.querySelectorAll('.car-sel').forEach((b) => {
      b.addEventListener('click', () => {
        this.app.selectVehicle(b.dataset.car);
        this.renderGaragePanel(panel);
      });
    });

    panel.querySelector('#vis-paint').addEventListener('input', (e) => {
      cfg.visual.paint = e.target.value;
      this.app.rebuildActive3DModel();
    });
    panel.querySelector('#vis-finish').addEventListener('change', (e) => {
      cfg.visual.finish = e.target.value;
      this.app.rebuildActive3DModel();
    });
    panel.querySelector('#vis-aero').addEventListener('change', (e) => {
      cfg.visual.aeroKit = e.target.value;
      this.app.rebuildActive3DModel();
    });
    panel.querySelector('#vis-caliper').addEventListener('input', (e) => {
      cfg.visual.caliperColor = e.target.value;
      this.app.rebuildActive3DModel();
    });
    panel.querySelectorAll('.cam-preset').forEach((b) => {
      b.addEventListener('click', () => this.app.sceneMgr.setCameraPreset(b.dataset.cam));
    });
    panel.querySelector('#cam-autorotate').addEventListener('click', (e) => {
      this.app.sceneMgr.autoRotate = !this.app.sceneMgr.autoRotate;
      this.renderGaragePanel(panel);
    });
    panel.querySelector('#btn-export-glb').addEventListener('click', async () => {
      try {
        const res = await this.app.exportActiveGLB();
        this.showToast(`Exported ${res.filename} (${(res.byteLength / 1024).toFixed(1)} KB)`);
      } catch (err) {
        this.showToast(`Export failed: ${err.message}`);
      }
    });
  }

  renderEnginePanel(panel) {
    const state = this.app.activeState;
    panel.innerHTML = `
      <div class="font-black text-amber-400 tracking-wider mb-2">ENGINE LAB // ${this.app.activeSpec.name}</div>
      <div class="space-y-2.5">
        <div>
          <label class="flex justify-between mb-1"><span>Exploded View</span><span>${Math.round(this.app.explodeFactor * 100)}%</span></label>
          <input id="eng-explode" type="range" min="0" max="1" step="0.02" value="${this.app.explodeFactor}" class="w-full accent-amber-500" />
        </div>
        <div class="flex gap-2">
          <button id="eng-cutaway" class="flex-1 py-1.5 rounded ${this.app.cutawayMode ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800'}">CUTAWAY</button>
          <button id="eng-xray" class="flex-1 py-1.5 rounded ${this.app.xrayMode ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-slate-800'}">X-RAY</button>
        </div>
        <div>
          <label class="flex justify-between mb-1"><span>Bench Throttle</span><span>${Math.round(state.throttle * 100)}%</span></label>
          <input id="eng-thr" type="range" min="0" max="1" step="0.02" value="${state.throttle}" class="w-full accent-emerald-500" />
        </div>
        <div id="engine-part-info" class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
          <div class="text-slate-400">Click any 3D powertrain component in the viewport to inspect its engineering specifications.</div>
        </div>
      </div>
    `;
    panel.querySelector('#eng-explode').addEventListener('input', (e) => {
      this.app.explodeFactor = parseFloat(e.target.value);
      this.app.applyEngineLabModes();
    });
    panel.querySelector('#eng-cutaway').addEventListener('click', () => {
      this.app.cutawayMode = !this.app.cutawayMode;
      this.app.applyEngineLabModes();
      this.renderEnginePanel(panel);
    });
    panel.querySelector('#eng-xray').addEventListener('click', () => {
      this.app.xrayMode = !this.app.xrayMode;
      this.app.applyEngineLabModes();
      this.renderEnginePanel(panel);
    });
    panel.querySelector('#eng-thr').addEventListener('input', (e) => {
      this.app.audio.init();
      state.engineRunning = true;
      state.throttle = parseFloat(e.target.value);
    });
  }

  renderDynoPanel(panel) {
    const spec = this.app.activeSpec;
    const state = this.app.activeState;
    panel.innerHTML = `
      <div class="font-black text-amber-400 tracking-wider mb-2">DYNAMOMETER LAB</div>
      <div class="grid grid-cols-3 gap-1.5 mb-2 text-center">
        <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><div class="text-[9px] text-slate-400">POWER</div><div id="dyno-hp" class="font-bold text-amber-400">0 hp</div></div>
        <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><div class="text-[9px] text-slate-400">TORQUE</div><div id="dyno-tq" class="font-bold text-sky-400">0 Nm</div></div>
        <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><div class="text-[9px] text-slate-400">WHEEL</div><div id="dyno-whp" class="font-bold text-emerald-400">0 whp</div></div>
        <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><div class="text-[9px] text-slate-400">BOOST</div><div id="dyno-boost" class="font-bold">0 bar</div></div>
        <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><div class="text-[9px] text-slate-400">COOLANT</div><div id="dyno-coolant" class="font-bold">85°C</div></div>
        <div class="p-1.5 rounded bg-slate-900 border border-slate-800"><div class="text-[9px] text-slate-400">OIL P</div><div id="dyno-oil" class="font-bold">4.5 bar</div></div>
      </div>

      <div class="flex gap-1.5 mb-2">
        <button id="dyno-ignition" class="flex-1 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 font-bold text-white">${state.engineRunning ? 'STOP' : 'START'}</button>
        <button id="dyno-gdn" class="px-2.5 py-1.5 rounded bg-slate-800 font-bold">G-</button>
        <button id="dyno-gup" class="px-2.5 py-1.5 rounded bg-slate-800 font-bold">G+</button>
      </div>

      ${spec.powertrain.hybrid ? `
        <div class="flex gap-1 mb-2">
          ${['EV', 'HYBRID', 'PERFORMANCE'].map((m) => `
            <button data-hmode="${m}" class="hyb-btn flex-1 py-1 rounded text-[10px] font-bold ${state.hybridMode === m ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800'}">${m}</button>
          `).join('')}
        </div>
      ` : ''}

      <div class="mb-2">
        <label class="flex justify-between mb-0.5"><span>Manual Throttle</span></label>
        <input id="dyno-thr" type="range" min="0" max="1" step="0.02" value="${state.throttle}" class="w-full accent-amber-500" />
      </div>

      <div class="grid grid-cols-2 gap-1 mb-2">
        ${[
          ['standard', 'Standard Run'],
          ['wot', 'Full-Throttle'],
          ['redline', 'Redline Stress'],
          ['thermal', 'Thermal Endurance'],
          ['sweep', 'RPM Sweep']
        ].map(([m, lbl]) => `
          <button data-dmode="${m}" class="dyno-run px-2 py-1.5 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 font-semibold text-[10px]">${lbl}</button>
        `).join('')}
        <button id="dyno-stop-run" class="px-2 py-1.5 rounded bg-red-900/60 hover:bg-red-700 font-semibold text-[10px]">Stop Test</button>
      </div>

      <div class="relative h-40 bg-slate-900/90 rounded-lg p-1.5 border border-slate-800">
        <canvas id="dyno-chart"></canvas>
      </div>
    `;

    panel.querySelector('#dyno-ignition').addEventListener('click', () => {
      this.app.audio.init();
      state.engineRunning = !state.engineRunning;
      this.renderDynoPanel(panel);
    });
    panel.querySelector('#dyno-gup').addEventListener('click', () => Transmission.shiftUp(spec, state));
    panel.querySelector('#dyno-gdn').addEventListener('click', () => Transmission.shiftDown(spec, state));
    panel.querySelectorAll('.hyb-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.hybridMode = b.dataset.hmode;
        this.renderDynoPanel(panel);
      });
    });
    panel.querySelector('#dyno-thr').addEventListener('input', (e) => {
      this.app.audio.init();
      this.app.dynoActive = false;
      state.throttle = parseFloat(e.target.value);
    });
    panel.querySelectorAll('.dyno-run').forEach((b) => {
      b.addEventListener('click', () => {
        this.app.audio.init();
        this.app.startDynoRun(b.dataset.dmode);
        this.showToast(`Started Dyno: ${b.textContent}`);
      });
    });
    panel.querySelector('#dyno-stop-run').addEventListener('click', () => this.app.stopDynoRun());

    this.initDynoChart();
  }

  initDynoChart() {
    const canvas = document.getElementById('dyno-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (this.charts.dyno) this.charts.dyno.destroy();
    this.charts.dyno = new Chart(canvas, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          { label: 'HP', data: [], borderColor: '#f59e0b', borderWidth: 2, pointRadius: 0, tension: 0.25 },
          { label: 'Nm', data: [], borderColor: '#38bdf8', borderWidth: 2, pointRadius: 0, tension: 0.25 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { labels: { color: '#cbd5e1', boxWidth: 10, font: { size: 10 } } } },
        scales: {
          x: { ticks: { color: '#64748b', font: { size: 9 } }, grid: { color: '#1e293b' } },
          y: { ticks: { color: '#64748b', font: { size: 9 } }, grid: { color: '#1e293b' } }
        }
      }
    });
  }

  updateDynoChart() {
    const chart = this.charts.dyno;
    if (!chart) return;
    const pts = this.app.telemetry.dynoCurve.slice(-60);
    chart.data.labels = pts.map((p) => p.rpm);
    chart.data.datasets[0].data = pts.map((p) => p.hp);
    chart.data.datasets[1].data = pts.map((p) => p.torqueNm);
    chart.update('none');
  }

  renderDrivePanel(panel) {
    const cfg = this.app.activeConfig;
    const t = cfg.tuning;
    panel.innerHTML = `
      <div class="font-black text-amber-400 tracking-wider mb-2">DRIVING SIMULATOR</div>
      <div class="text-[11px] text-slate-300 mb-2">Controls: <b>W/S</b> Throttle/Brake · <b>A/D</b> Steer · <b>Shift/Ctrl</b> Gears · <b>Space</b> Handbrake · <b>C</b> Camera · <b>R</b> Reset</div>
      <div class="flex flex-wrap gap-1 mb-2.5">
        ${['chase', 'close', 'hood', 'cockpit', 'cinematic'].map((cm) => `
          <button data-dcm="${cm}" class="dcm-btn px-2 py-1 rounded text-[10px] font-bold ${this.app.sceneMgr.driveCameraMode === cm ? 'bg-amber-500 text-slate-950' : 'bg-slate-800'}">${cm.toUpperCase()}</button>
        `).join('')}
      </div>
      <div class="font-bold text-slate-300 mb-1">DRIVING ASSISTS</div>
      <div class="grid grid-cols-2 gap-1.5">
        ${[
          ['absEnabled', 'ABS'],
          ['escEnabled', 'ESC'],
          ['launchControl', 'LAUNCH CTRL'],
          ['autoShift', 'AUTO SHIFT']
        ].map(([k, lbl]) => `
          <button data-assist="${k}" class="assist-btn py-1.5 rounded text-[10px] font-bold ${t[k] ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'}">${lbl}: ${t[k] ? 'ON' : 'OFF'}</button>
        `).join('')}
      </div>
    `;
    panel.querySelectorAll('.dcm-btn').forEach((b) => {
      b.addEventListener('click', () => {
        this.app.sceneMgr.driveCameraMode = b.dataset.dcm;
        this.renderDrivePanel(panel);
      });
    });
    panel.querySelectorAll('.assist-btn').forEach((b) => {
      b.addEventListener('click', () => {
        t[b.dataset.assist] = !t[b.dataset.assist];
        this.renderDrivePanel(panel);
      });
    });
  }

  renderProvingPanel(panel) {
    const pc = this.app.perfCalc;
    const latest = pc.history[0];
    panel.innerHTML = `
      <div class="font-black text-amber-400 tracking-wider mb-2">PROVING GROUND FACILITY</div>
      <div class="grid grid-cols-2 gap-1.5 mb-2.5">
        ${[
          ['drag', '1/4 Mile Drag Strip'],
          ['top-speed', 'High-Speed Runway'],
          ['braking', 'Braking Test Zone'],
          ['skidpad', 'Lateral Skid Pad'],
          ['circuit', 'Handling Circuit']
        ].map(([id, lbl]) => `
          <button data-test="${id}" class="pg-start px-2 py-1.5 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 font-semibold text-[10px]">${lbl}</button>
        `).join('')}
        <button id="pg-finish" class="px-2 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 font-semibold text-[10px]">Finish & Log</button>
      </div>

      ${pc.lastRunReplay.length > 0 ? `<button id="pg-replay" class="w-full mb-2 py-1.5 rounded bg-sky-600 hover:bg-sky-500 font-bold text-[11px]">REPLAY LAST RUN (${pc.lastRunReplay.length} frames)</button>` : ''}

      <div class="p-2 rounded bg-slate-900 border border-slate-800 space-y-1 text-[11px]">
        <div class="font-bold text-slate-300">LATEST SIMULATED RESULT</div>
        ${latest ? `
          <div class="grid grid-cols-2 gap-1">
            <span>0–60 mph: <b>${latest.t0to60mph ?? '—'}s</b></span>
            <span>0–100 km/h: <b>${latest.t0to100kmh ?? '—'}s</b></span>
            <span>0–200 km/h: <b>${latest.t0to200kmh ?? '—'}s</b></span>
            <span>1/4 Mile: <b>${latest.quarterMileTime ?? '—'}s</b></span>
            <span>Max Speed: <b>${latest.maxSpeedKmh} km/h</b></span>
            <span>Peak Lat G: <b>${latest.peakLatG} G</b></span>
          </div>
        ` : `<div class="text-slate-400">Start a test and drive through the proving ground to record real simulated metrics.</div>`}
      </div>
    `;

    panel.querySelectorAll('.pg-start').forEach((b) => {
      b.addEventListener('click', () => {
        this.app.audio.init();
        VehiclePhysics.resetPose(this.app.activeState, 0, 0, 0);
        pc.startTest(b.dataset.test, this.app.activeState);
        this.showToast(`Proving Ground active: ${b.textContent} — Drive!`);
      });
    });
    panel.querySelector('#pg-finish').addEventListener('click', () => {
      const rec = pc.finishTest(this.app.activeSpec, this.app.activeState, this.app.activeConfig);
      if (rec) this.renderProvingPanel(panel);
    });
    const repBtn = panel.querySelector('#pg-replay');
    if (repBtn) {
      repBtn.addEventListener('click', () => {
        this.app.replayIndex = 0;
        this.app.replaying = true;
        this.showToast('Replaying recorded telemetry...');
      });
    }
  }

  renderTuningOverlay(overlay) {
    const spec = this.app.activeSpec;
    const cfg = this.app.activeConfig;
    const t = cfg.tuning;
    overlay.innerHTML = `
      <div class="max-w-5xl mx-auto">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 class="text-lg font-black tracking-wider text-amber-400">POWERTRAIN & CHASSIS TUNING // ${spec.name}</h2>
            <p class="text-xs text-slate-400">Simulation configuration only — physically plausible ranges for virtual testing.</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${Object.keys(TUNING_PRESETS).map((p) => `
              <button data-preset="${p}" class="preset-btn px-3 py-1.5 rounded text-xs font-bold ${cfg.activePreset === p ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'}">${p}</button>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          ${[
            ['engineMap', 'Engine Mapping', 0.75, 1.20, 0.01],
            ['throttleResponse', 'Throttle Response', 0.50, 1.30, 0.05],
            ['rpmLimitOffset', 'RPM Limit Offset', -800, 500, 50],
            ['finalDriveMult', 'Final Drive Ratio Mult', 0.85, 1.20, 0.01],
            ['boostTargetMult', 'Turbo Boost Target Mult', 0.70, 1.25, 0.02],
            ['suspensionStiffMult', 'Suspension Stiffness', 0.70, 1.45, 0.02],
            ['aeroWingAngle', 'Rear Wing Aero Angle', 0.0, 1.0, 0.05],
            ['brakeBiasFront', 'Front Brake Bias', 0.48, 0.70, 0.01],
            ['tcLevel', 'Traction Control Level', 0.0, 1.0, 0.05],
            ['regenStrength', 'Regenerative Braking', 0.0, 1.0, 0.05]
          ].map(([key, label, min, max, step]) => `
            <div class="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <div class="flex justify-between mb-1"><span class="font-semibold">${label}</span><span class="font-mono text-amber-400" id="val-${key}">${t[key]}</span></div>
              <input data-tkey="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${t[key]}" class="tune-slider w-full accent-amber-500" />
            </div>
          `).join('')}
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-3 p-3 rounded-lg bg-slate-900 border border-slate-800">
          <span class="font-bold">Tyre Compound:</span>
          <select id="tune-tyre" class="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs">
            ${Object.entries(TYRE_COMPOUNDS).map(([k, v]) => `<option value="${k}" ${t.tyreCompound === k ? 'selected' : ''}>${v.name}</option>`).join('')}
          </select>
          <input id="custom-setup-name" type="text" placeholder="Custom setup name..." class="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs flex-1 min-w-[160px]" />
          <button id="save-setup-btn" class="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 font-bold text-xs">SAVE SETUP</button>
        </div>
      </div>
    `;

    overlay.querySelectorAll('.preset-btn').forEach((b) => {
      b.addEventListener('click', () => {
        cfg.applyPreset(b.dataset.preset);
        this.renderTuningOverlay(overlay);
      });
    });
    overlay.querySelectorAll('.tune-slider').forEach((s) => {
      s.addEventListener('input', (e) => {
        const k = s.dataset.tkey;
        t[k] = parseFloat(e.target.value);
        cfg.activePreset = 'CUSTOM';
        overlay.querySelector(`#val-${k}`).textContent = t[k];
      });
    });
    overlay.querySelector('#tune-tyre').addEventListener('change', (e) => {
      t.tyreCompound = e.target.value;
    });
    overlay.querySelector('#save-setup-btn').addEventListener('click', () => {
      const name = overlay.querySelector('#custom-setup-name').value;
      cfg.saveCustomSetup(name);
      this.showToast(`Saved custom setup "${name || 'Custom'}"`);
    });
  }

  renderDataOverlay(overlay) {
    const spec = this.app.activeSpec;
    const state = this.app.activeState;
    const history = this.app.perfCalc.history;

    overlay.innerHTML = `
      <div class="max-w-6xl mx-auto space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-black tracking-wider text-amber-400">PERFORMANCE DATA, DIAGNOSTICS & REPAIR WORKSHOP</h2>
          <div class="flex gap-2">
            <button id="btn-export-csv" class="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 font-bold text-xs">DOWNLOAD CSV TELEMETRY</button>
            <button id="btn-repair-all" class="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 font-bold text-xs">REPAIR WORKSHOP (RESTORE 100%)</button>
          </div>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div class="p-3 rounded-lg bg-slate-900 border border-slate-800"><div class="text-slate-400">Engine Health</div><div class="text-lg font-black text-emerald-400">${Math.round(state.engineHealth)}%</div></div>
          <div class="p-3 rounded-lg bg-slate-900 border border-slate-800"><div class="text-slate-400">Turbo Health</div><div class="text-lg font-black text-sky-400">${Math.round(state.turboHealth)}%</div></div>
          <div class="p-3 rounded-lg bg-slate-900 border border-slate-800"><div class="text-slate-400">Transmission</div><div class="text-lg font-black text-amber-400">${Math.round(state.transmissionHealth)}%</div></div>
          <div class="p-3 rounded-lg bg-slate-900 border border-slate-800"><div class="text-slate-400">Cooling Eff.</div><div class="text-lg font-black text-cyan-400">${Math.round(state.coolingEfficiency)}%</div></div>
          <div class="p-3 rounded-lg bg-slate-900 border border-slate-800"><div class="text-slate-400">Failure Stage</div><div class="text-sm font-black text-white">${state.failureStage}/9: ${state.failureStageName}</div></div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div class="font-bold text-slate-200 mb-2">SIMULATED PERFORMANCE TEST HISTORY (ALL VEHICLES)</div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="border-b border-slate-800 text-slate-400">
                  <th class="py-2 pr-3">Vehicle</th><th class="py-2 pr-3">Test</th><th class="py-2 pr-3">0–100</th><th class="py-2 pr-3">0–200</th><th class="py-2 pr-3">1/4 Mile</th><th class="py-2 pr-3">Max Speed</th><th class="py-2 pr-3">Health</th>
                </tr>
              </thead>
              <tbody>
                ${history.length === 0 ? `<tr><td colspan="7" class="py-4 text-slate-500">No simulated runs recorded yet. Run a test in the Proving Ground!</td></tr>` : history.map((h) => `
                  <tr class="border-b border-slate-800/60">
                    <td class="py-2 pr-3 font-bold text-amber-400">${h.vehicleName}</td>
                    <td class="py-2 pr-3">${h.testType}</td>
                    <td class="py-2 pr-3">${h.t0to100kmh ?? '—'}s</td>
                    <td class="py-2 pr-3">${h.t0to200kmh ?? '—'}s</td>
                    <td class="py-2 pr-3">${h.quarterMileTime ?? '—'}s</td>
                    <td class="py-2 pr-3">${h.maxSpeedKmh} km/h</td>
                    <td class="py-2 pr-3">${h.engineHealth}%</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div class="font-bold text-slate-200 mb-2">FAILURE & DIAGNOSTIC HISTORY</div>
          ${state.failureHistory.length === 0 ? `<div class="text-xs text-slate-500">No mechanical failures recorded on ${spec.name}.</div>` : `
            <ul class="space-y-1.5 text-xs">
              ${state.failureHistory.map((f) => `<li class="p-2 rounded bg-red-950/40 border border-red-900/60"><b>${f.vehicleName}</b> — ${f.cause} (Peak ${f.peakRpm} RPM, ${f.peakCoolantC}°C)</li>`).join('')}
            </ul>
          `}
        </div>
      </div>
    `;

    overlay.querySelector('#btn-export-csv').addEventListener('click', () => {
      const csv = this.app.telemetry.toCSV();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${spec.id}-telemetry.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.showToast('Telemetry CSV downloaded');
    });

    overlay.querySelector('#btn-repair-all').addEventListener('click', () => {
      DamageSystem.repairAll(spec, state);
      this.showToast(`${spec.name} repaired to 100% condition`);
      this.renderDataOverlay(overlay);
    });
  }
}
