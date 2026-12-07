// Multi-Turbocharger Spool, Boost Pressure, Lag & Wastegate Simulation
export class Turbocharger {
  static step(spec, state, config, dt) {
    const turbo = spec.powertrain.turbo;
    if (!turbo || !state.engineRunning || state.engineShutdown) {
      state.boostBar = Math.max(0, state.boostBar - dt * 2.5);
      state.wastegateActive = false;
      return 1.0;
    }

    const rpmNorm = Math.max(0, Math.min(1, (state.rpm - spec.powertrain.idleRpm) / (spec.powertrain.redlineRpm - spec.powertrain.idleRpm)));
    const targetBoostMax = turbo.maxBoostBar * (config.tuning.boostTargetMult || 1.0) * (state.limpMode ? 0.35 : 1.0);
    const healthScale = 0.5 + 0.5 * (state.turboHealth / 100);

    // Exhaust gas flow drives spool: needs both RPM (>0.22) and throttle
    const exhaustEnergy = Math.max(0, (rpmNorm - 0.14) / 0.86) * (0.15 + 0.85 * state.throttle);
    const desiredBoost = targetBoostMax * Math.min(1, exhaustEnergy * 1.15) * healthScale;

    const tau = turbo.lagTimeConstant / Math.max(0.5, turbo.spoolRate * 0.45);
    const prevBoost = state.boostBar;
    state.boostBar += (desiredBoost - state.boostBar) * Math.min(1, dt / Math.max(0.05, tau));

    // Wastegate blow-off when throttle snaps shut under boost or exceeds threshold
    const throttleDrop = prevBoost > 0.65 && state.throttle < 0.15;
    state.wastegateActive = throttleDrop || state.boostBar > turbo.wastegateThresholdBar;
    if (state.wastegateActive && throttleDrop) {
      state.boostBar = Math.max(0, state.boostBar - dt * 4.5);
    }

    // Boost multiplier relative to NA baseline (0.54 -> 1.0 at maxBoostBar)
    const boostFraction = Math.max(0, state.boostBar / Math.max(0.1, turbo.maxBoostBar));
    return 1.0 + boostFraction * 0.86;
  }
}
