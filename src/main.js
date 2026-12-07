import { Application } from './core/Application.js';
import { AppUI } from './ui/AppUI.js';

function bootstrap() {
  const placeholder = document.getElementById('app') || document.body;
  // AppUI builds the full shell into document.body; pass #af-viewport to Application
  const uiTemp = {
    activeSpec: { name: 'AURORA V12', powertrain: { architecture: '6.5L NA V12' } },
    activeConfig: { activePreset: 'SPORT', visual: {} },
    activeState: { failureStage: 1, speedKmh: 0, rpm: 1050, gear: 1, throttle: 0, brake: 0, activeWarnings: [] },
    perfCalc: { running: false, elapsed: 0, history: [], lastRunReplay: [] },
    events: { on: () => {} },
    audio: { init: () => {}, muted: false, setMuted: () => {} },
    sceneMgr: { setQuality: () => {}, setLightingPreset: () => {}, captureScreenshot: () => {}, driveCameraMode: 'chase', autoRotate: false },
    registry: { getAll: () => [] }
  };
  void placeholder;
  void uiTemp;

  // Create viewport container first, then initialize Application and AppUI
  const tempRoot = document.createElement('div');
  tempRoot.id = 'af-boot-viewport';
  document.body.appendChild(tempRoot);

  const app = new Application(tempRoot);
  const ui = new AppUI(app);

  // Move renderer canvas into #af-viewport created by AppUI
  const viewportEl = document.getElementById('af-viewport');
  if (app.sceneMgr.webglSupported && app.sceneMgr.renderer) {
    viewportEl.appendChild(app.sceneMgr.renderer.domElement);
    app.sceneMgr.container = viewportEl;
    app.sceneMgr.handleResize();
  } else {
    viewportEl.innerHTML = `
      <div class="w-full h-full flex items-center justify-center p-6 text-center bg-slate-950">
        <div class="max-w-md p-6 rounded-xl bg-slate-900 border border-slate-800">
          <h2 class="text-base font-black text-amber-400 mb-2">WebGL Unavailable</h2>
          <p class="text-xs text-slate-300">Your browser or hardware does not currently support WebGL rendering. All simulation telemetry, tuning, and performance data modules remain active.</p>
        </div>
      </div>
    `;
  }

  window.APEX_FORGE = { app, ui };
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
