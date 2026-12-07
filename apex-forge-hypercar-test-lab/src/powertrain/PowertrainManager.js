import { CombustionEngine } from './CombustionEngine.js';
import { Turbocharger } from './Turbocharger.js';
import { ElectricMotor } from './ElectricMotor.js';
import { HybridController } from './HybridController.js';
import { Transmission } from './Transmission.js';

// Unified Powertrain Coordinator for all 6 vehicle architectures
export class PowertrainManager {
  static step(spec, state, config, dt, mode = 'drive') {
    const pt = spec.powertrain;
    Transmission.step(spec, state, config, dt, mode);

    if (pt.type === 'quad-ev') {
      const evRes = ElectricMotor.computeEV(spec, state, config, dt);
      state.engineTorqueNm = 0;
      state.electricTorqueNm = evRes.torqueNm;
      state.totalTorqueNm = evRes.torqueNm;
      state.enginePowerHp = evRes.powerHp;
      state.wheelPowerHp = evRes.powerHp * pt.clutchEfficiency;
      state.engineLoad = Math.abs(state.throttle);
      return;
    }

    // Combustion & Hybrid paths
    const boostMult = pt.turbo ? Turbocharger.step(spec, state, config, dt) : 1.0;
    const iceRes = CombustionEngine.compute(spec, state, config, dt, boostMult);

    let elecTorque = 0;
    let elecHp = 0;
    if (pt.hybrid) {
      const hybRes = HybridController.compute(spec, state, config, dt, iceRes);
      elecTorque = hybRes.electricTorqueNm;
      elecHp = hybRes.electricPowerHp;
      if (!hybRes.iceAllowed && state.engineRunning) {
        iceRes.torqueNm = 0;
        iceRes.powerHp = 0;
        iceRes.load = 0;
      }
    }

    // Couple RPM to wheels when in gear & driving, or free-rev in Neutral / Dyno
    const ratio = Transmission.getCurrentRatio(spec, state, config);
    if (mode === 'dyno' || state.gear === 0 || !state.engineRunning) {
      if (!state.engineRunning || state.engineShutdown) {
        state.rpm = Math.max(0, state.rpm - dt * 1800);
      } else {
        const targetFreeRpm = pt.idleRpm + state.throttle * ((pt.redlineRpm + (config.tuning.rpmLimitOffset || 0)) - pt.idleRpm);
        const revSpeed = state.throttle > 0.1 ? 6500 : 3200;
        const diff = targetFreeRpm - state.rpm;
        state.rpm += Math.sign(diff) * Math.min(Math.abs(diff), revSpeed * dt);
      }
    } else {
      // Coupled to wheel angular velocity + launch slip allowance
      const wheelRadius = spec.dimensions.wheelRadiusRear;
      const wheelRpm = (Math.abs(state.speedMs) / (2 * Math.PI * wheelRadius)) * 60;
      const coupledRpm = wheelRpm * Math.abs(ratio);
      const launchFloor = state.throttle > 0.1 ? pt.idleRpm + state.throttle * 2600 : pt.idleRpm;
      const targetRpm = Math.max(launchFloor, coupledRpm);
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 14);
    }

    state.rpm = Math.max(0, Math.min(pt.maxSafeRpm + 800, state.rpm));

    const shiftCut = state.shiftingTimerMs > 0 ? 0.2 : 1.0;
    state.engineTorqueNm = iceRes.torqueNm * shiftCut;
    state.electricTorqueNm = elecTorque;
    state.totalTorqueNm = state.engineTorqueNm + state.electricTorqueNm;
    state.enginePowerHp = Math.max(0, iceRes.powerHp * shiftCut + elecHp);
    const transHealthScale = 0.65 + 0.35 * (state.transmissionHealth / 100);
    state.wheelPowerHp = state.enginePowerHp * pt.clutchEfficiency * transHealthScale;
    state.engineLoad = iceRes.load;
  }
}
