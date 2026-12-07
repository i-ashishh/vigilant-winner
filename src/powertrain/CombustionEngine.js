// Naturally Aspirated & Forced-Induction Combustion Engine Model
export class CombustionEngine {
  static interpolateTorqueCurve(curve, rpmFrac) {
    if (!curve || curve.length === 0) return 0.7;
    const f = Math.max(0, Math.min(1, rpmFrac));
    if (f <= curve[0][0]) return curve[0][1];
    for (let i = 1; i < curve.length; i++) {
      if (f <= curve[i][0]) {
        const [x0, y0] = curve[i - 1];
        const [x1, y1] = curve[i];
        const t = (f - x0) / Math.max(1e-5, x1 - x0);
        return y0 + t * (y1 - y0);
      }
    }
    return curve[curve.length - 1][1];
  }

  static compute(spec, state, config, dt, boostMultiplier = 1.0) {
    const pt = spec.powertrain;
    if (pt.type === 'quad-ev' || !state.engineRunning || state.engineShutdown) {
      return { torqueNm: 0, powerHp: 0, load: 0, revLimited: false };
    }

    const effectiveRedline = Math.max(
      pt.idleRpm + 1000,
      pt.redlineRpm + (config.tuning.rpmLimitOffset || 0)
    );
    const rpmFrac = Math.min(1.1, Math.max(0, state.rpm / pt.redlineRpm));
    const baseCurveFactor = this.interpolateTorqueCurve(pt.torqueCurve, rpmFrac);

    // Throttle response curve
    const thrResp = config.tuning.throttleResponse || 1.0;
    const effectiveThrottle = Math.pow(Math.max(0, Math.min(1, state.throttle)), 1 / Math.max(0.4, thrResp));

    // Base NA torque (for turbo engines, peakTorqueNm includes full boost, so scale off-boost base)
    const hasTurbo = Boolean(pt.turbo);
    const baseFraction = hasTurbo ? 0.54 : 1.0;
    let maxTorqueAtRpm = pt.peakTorqueNm * baseFraction * baseCurveFactor * boostMultiplier;

    // Engine mapping & health/limp-mode scaling
    maxTorqueAtRpm *= (config.tuning.engineMap || 1.0);
    const healthFactor = state.limpMode ? 0.42 : (0.45 + 0.55 * (state.engineHealth / 100));
    maxTorqueAtRpm *= healthFactor;

    // Misfire stutter in stage 6+
    let misfireFactor = 1.0;
    if (state.misfiring && Math.sin(performance.now() * 0.045) > 0.25) {
      misfireFactor = 0.35;
    }

    // Rev limiter cut
    let revLimited = false;
    let limiterFactor = 1.0;
    if (state.rpm >= effectiveRedline) {
      revLimited = true;
      limiterFactor = Math.sin(performance.now() * 0.09) > 0 ? 0.0 : 0.25;
    }

    // Engine braking when throttle is near 0
    const engineBrakeNm = (1 - effectiveThrottle) * (pt.type === 'na-track' ? 145 : 95) * (state.rpm / pt.redlineRpm);
    const netTorque = (maxTorqueAtRpm * effectiveThrottle * misfireFactor * limiterFactor) - engineBrakeNm;

    const powerHp = (Math.max(0, netTorque) * state.rpm) / 7127;
    const load = Math.min(1, Math.max(0, effectiveThrottle * (0.4 + 0.6 * baseCurveFactor)));

    return {
      torqueNm: netTorque,
      powerHp,
      load,
      revLimited,
      effectiveRedline
    };
  }
}
