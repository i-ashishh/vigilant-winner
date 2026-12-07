// Transmission, Clutch, Gear Ratios, Auto/Manual Shifting & Rev-Matching
export class Transmission {
  static getCurrentRatio(spec, state, config) {
    const pt = spec.powertrain;
    if (state.gear === 0) return 0;
    const finalDrive = pt.finalDrive * (config.tuning.finalDriveMult || 1.0);
    if (state.gear === -1) return pt.reverseRatio * finalDrive;
    const idx = Math.max(0, Math.min(pt.gearRatios.length - 1, state.gear - 1));
    return pt.gearRatios[idx] * finalDrive;
  }

  static shiftUp(spec, state) {
    const pt = spec.powertrain;
    if (pt.type === 'quad-ev') {
      if (state.gear < 1) state.gear += 1;
      return;
    }
    if (state.gear < pt.gears && state.shiftingTimerMs <= 0) {
      state.gear += 1;
      state.shiftingTimerMs = pt.shiftTimeMs;
    }
  }

  static shiftDown(spec, state) {
    const pt = spec.powertrain;
    if (pt.type === 'quad-ev') {
      if (state.gear > -1) state.gear -= 1;
      return;
    }
    if (state.gear > -1 && state.shiftingTimerMs <= 0) {
      state.gear -= 1;
      state.shiftingTimerMs = pt.shiftTimeMs;
      // Rev-match blip on downshift into forward gear
      if (state.gear >= 1 && state.engineRunning) {
        state.rpm = Math.min(pt.redlineRpm * 0.96, state.rpm + 950);
      }
    }
  }

  static step(spec, state, config, dt, mode = 'drive') {
    const pt = spec.powertrain;
    if (state.shiftingTimerMs > 0) {
      state.shiftingTimerMs = Math.max(0, state.shiftingTimerMs - dt * 1000);
      state.clutchEngaged = 0.15;
    } else {
      state.clutchEngaged = 1.0;
    }

    if (pt.type === 'quad-ev') {
      if (state.gear === 0) state.gear = 1;
      return;
    }

    // Automatic shifting in drive / dyno modes when enabled
    if (config.tuning.autoShift && state.gear >= 1 && state.shiftingTimerMs <= 0) {
      const effectiveRedline = pt.redlineRpm + (config.tuning.rpmLimitOffset || 0);
      const upshiftRpm = effectiveRedline * (mode === 'dyno' ? 0.97 : 0.93);
      const downshiftRpm = pt.idleRpm + (effectiveRedline - pt.idleRpm) * 0.34;

      if (state.rpm >= upshiftRpm && state.gear < pt.gears && state.throttle > 0.25) {
        this.shiftUp(spec, state);
      } else if (state.rpm <= downshiftRpm && state.gear > 1 && state.speedMs > 4) {
        this.shiftDown(spec, state);
      }
    }
  }
}
