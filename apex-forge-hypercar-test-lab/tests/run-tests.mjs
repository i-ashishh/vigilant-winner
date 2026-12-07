import assert from 'node:assert/strict';
import { VehicleRegistry } from '../src/vehicles/VehicleRegistry.js';
import { VehicleConfiguration } from '../src/vehicles/VehicleConfiguration.js';
import { createVehicleState } from '../src/vehicles/VehicleState.js';
import { PowertrainManager } from '../src/powertrain/PowertrainManager.js';
import { VehiclePhysics } from '../src/physics/VehiclePhysics.js';
import { DamageSystem } from '../src/simulation/DamageSystem.js';
import { PerformanceCalculator } from '../src/simulation/PerformanceCalculator.js';

// Polyfill performance.now for Node if needed
if (typeof globalThis.performance === 'undefined') {
  globalThis.performance = { now: () => Date.now() };
}

const registry = new VehicleRegistry();
const vehicles = registry.getAll();
assert.equal(vehicles.length, 6, 'Must have exactly 6 original hypercars');

console.log('Running APEX FORGE Simulation & Physics Verification...');

for (const spec of vehicles) {
  const cfg = new VehicleConfiguration(spec);
  const state = createVehicleState(spec, cfg);
  state.engineRunning = true;
  state.throttle = 1.0;

  // Simulate 5 seconds of full-throttle acceleration
  for (let i = 0; i < 300; i++) {
    PowertrainManager.step(spec, state, cfg, 1 / 60, 'drive');
    VehiclePhysics.step(spec, state, cfg, 1 / 60);
    DamageSystem.step(spec, state, cfg, 1 / 60);
  }

  assert.ok(state.speedKmh > 120, `${spec.name} should accelerate past 120 km/h in 5s (got ${state.speedKmh.toFixed(1)})`);
  assert.ok(state.enginePowerHp > 100, `${spec.name} should produce positive power`);

  if (spec.id === 'ion-4') {
    assert.equal(state.boostBar, 0, 'ION-4 EV must have 0 turbo boost');
    assert.ok(state.batterySoc < 0.94, 'ION-4 EV must consume battery SoC under WOT');
  }

  if (spec.powertrain.turbo) {
    assert.ok(state.boostBar > 0.3, `${spec.name} turbo must spool under WOT`);
  }

  console.log(`  [PASS] ${spec.name}: 5s WOT -> ${state.speedKmh.toFixed(1)} km/h, ${Math.round(state.enginePowerHp)} hp, Stage ${state.failureStage}/9`);
}

// Verify 9-stage progressive failure & repair workshop on AURORA V12
const aurora = registry.getById('aurora-v12');
const aCfg = new VehicleConfiguration(aurora);
const aState = createVehicleState(aurora, aCfg);
aState.engineRunning = true;
aState.rpm = aurora.powertrain.redlineRpm + 750;
aState.throttle = 1.0;

for (let i = 0; i < 1200; i++) {
  DamageSystem.step(aurora, aState, aCfg, 1 / 60);
}
assert.ok(aState.failureStage >= 6, `Over-revving should progress failure stage >= 6 (got ${aState.failureStage})`);
DamageSystem.repairAll(aurora, aState);
assert.equal(aState.failureStage, 1, 'Repair workshop must restore Stage 1');
assert.equal(aState.engineHealth, 100, 'Repair workshop must restore 100% engine health');
console.log('  [PASS] 9-Stage Progressive Failure & Repair Workshop verified');

// Verify PerformanceCalculator records real simulated run
const perf = new PerformanceCalculator();
const ion = registry.getById('ion-4');
const iCfg = new VehicleConfiguration(ion);
const iState = createVehicleState(ion, iCfg);
iState.throttle = 1.0;
perf.startTest('drag', iState);
for (let i = 0; i < 600; i++) {
  PowertrainManager.step(ion, iState, iCfg, 1 / 60, 'drive');
  VehiclePhysics.step(ion, iState, iCfg, 1 / 60, { halfW: 600, halfL: 600 });
  const done = perf.step(ion, iState, iCfg, 1 / 60);
  if (done) break;
}
assert.ok(perf.history.length === 1, 'Quarter-mile drag test should complete and log 1 record');
console.log(`  [PASS] Proving Ground 1/4 Mile (ION-4): ${perf.history[0].quarterMileTime}s @ ${perf.history[0].quarterMileTrapKmh} km/h`);
console.log('ALL SIMULATION TESTS PASSED.');
