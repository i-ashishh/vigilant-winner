// Hybrid Controller for VOLT-R HYBRID (EV, HYBRID, PERFORMANCE modes + torque fill)
export class HybridController {
  static compute(spec, state, config, dt, iceResult) {
    const hyb = spec.powertrain.hybrid;
    if (!hyb || state.engineShutdown) {
      return { electricTorqueNm: 0, electricPowerHp: 0, regenKw: 0, iceAllowed: true };
    }

    const mode = state.hybridMode || config.tuning.hybridMode || 'HYBRID';
    const deploy = config.tuning.hybridDeploy ?? 0.75;
    const socOk = state.batterySoc > 0.05;

    let iceAllowed = true;
    let electricShare = 0;

    if (mode === 'EV') {
      if (state.speedKmh <= hyb.evMaxSpeedKmh && state.throttle < 0.85 && socOk) {
        iceAllowed = false;
        electricShare = 0.85;
      } else {
        // Kick in ICE above EV envelope
        iceAllowed = true;
        electricShare = socOk ? 0.65 : 0;
      }
    } else if (mode === 'HYBRID') {
      iceAllowed = true;
      // Torque fill during low RPM / turbo lag
      const lagFill = Math.max(0, 1 - state.boostBar / 1.4) * 0.45;
      electricShare = socOk ? Math.min(1, (0.45 + lagFill) * deploy) : 0;
    } else {
      // PERFORMANCE mode: full combined deployment
      iceAllowed = true;
      electricShare = socOk ? Math.min(1.05, 0.95 * deploy) : 0;
    }

    const thermalFactor = state.limpMode ? 0.4 : (state.batteryTempC > spec.thermal.batteryCriticalC * 0.9 ? 0.6 : 1.0);
    const electricTorqueNm = hyb.electricTorqueNm * state.throttle * electricShare * thermalFactor;
    const electricPowerHp = hyb.electricPowerHp * state.throttle * electricShare * thermalFactor;

    // Regenerative braking
    let regenKw = 0;
    if (state.brake > 0.05 && state.speedMs > 1.5 && state.batterySoc < 0.99) {
      const regenStrength = config.tuning.regenStrength ?? 0.55;
      regenKw = hyb.maxRegenKw * state.brake * regenStrength * Math.min(1, state.speedMs / 20);
    }

    const dischargeKw = (electricPowerHp * 0.7457);
    const netKw = dischargeKw - regenKw;
    state.batterySoc = Math.max(0.02, Math.min(1.0, state.batterySoc - ((netKw * dt) / 3600) / hyb.batteryCapacityKwh));
    state.regenPowerKw = regenKw;

    return {
      electricTorqueNm,
      electricPowerHp,
      regenKw,
      iceAllowed
    };
  }
}
