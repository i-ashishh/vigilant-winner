// Electric Motor & Battery Power Delivery + Regenerative Braking Model
export class ElectricMotor {
  static computeEV(spec, state, config, dt) {
    const ev = spec.powertrain.ev;
    if (!ev || state.engineShutdown) {
      return { torqueNm: 0, powerHp: 0, regenKw: 0 };
    }

    // Motor RPM coupled directly to wheel speed via reduction ratio
    const wheelRpm = (Math.abs(state.speedMs) / (2 * Math.PI * spec.dimensions.wheelRadiusRear)) * 60;
    const motorRpm = Math.min(ev.maxMotorRpm, wheelRpm * ev.reductionRatio);
    state.rpm = motorRpm;

    // Thermal / SoC derating
    const socFactor = state.batterySoc > 0.08 ? 1.0 : Math.max(0.15, state.batterySoc / 0.08);
    const thermalFactor = state.limpMode ? 0.45 : (state.motorTempC > spec.thermal.motorCriticalC * 0.9 ? 0.68 : 1.0);
    const limitMult = config.tuning.evThermalLimitMult || 1.0;

    // Constant torque up to base speed (~4200 motor RPM), constant power above
    const baseMotorRpm = 4200;
    let maxAvailTorque = ev.peakTorqueNm * socFactor * thermalFactor * Math.min(1.15, limitMult);
    if (motorRpm > baseMotorRpm) {
      const maxPowerW = ev.peakPowerHp * 745.7 * socFactor * thermalFactor;
      const omega = (motorRpm * 2 * Math.PI) / 60;
      maxAvailTorque = Math.min(maxAvailTorque, maxPowerW / Math.max(1, omega));
    }

    const thrResp = config.tuning.throttleResponse || 1.0;
    const effThrottle = Math.pow(Math.max(0, Math.min(1, state.throttle)), 1 / Math.max(0.5, thrResp));
    let driveTorque = maxAvailTorque * effThrottle;

    // Regenerative braking
    let regenKw = 0;
    if (state.brake > 0.05 && state.speedMs > 1.5 && state.batterySoc < 0.99) {
      const regenStrength = config.tuning.regenStrength ?? 0.65;
      regenKw = Math.min(ev.maxRegenKw, ev.maxRegenKw * state.brake * regenStrength * Math.min(1, state.speedMs / 18));
      const regenTorque = (regenKw * 1000) / Math.max(10, (motorRpm * 2 * Math.PI) / 60 || 50);
      driveTorque -= Math.min(600, regenTorque);
    }

    const omega = (Math.max(500, motorRpm) * 2 * Math.PI) / 60;
    const mechPowerW = Math.max(0, driveTorque) * omega;
    const powerHp = mechPowerW / 745.7;

    // Battery SoC update
    const netKw = (mechPowerW / 1000) - regenKw;
    const kwhDelta = (netKw * dt) / 3600;
    state.batterySoc = Math.max(0.01, Math.min(1.0, state.batterySoc - kwhDelta / ev.batteryCapacityKwh));
    state.regenPowerKw = regenKw;

    return {
      torqueNm: driveTorque,
      powerHp,
      regenKw
    };
  }
}
