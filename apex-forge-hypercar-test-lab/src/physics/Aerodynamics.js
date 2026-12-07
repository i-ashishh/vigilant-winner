// Simplified Aerodynamics: Drag, Front/Rear Downforce, Active Wing & Underbody Venturi
export class Aerodynamics {
  static compute(spec, state, config) {
    const airDensity = 1.225; // kg/m^3 at sea level
    const v = state.speedMs;
    const v2 = v * Math.abs(v);
    const aero = spec.aero;

    const wingSetting = config.tuning.aeroWingAngle ?? 0.5;
    const kitMult = config.visual.aeroKit === 'track' ? 1.24 : config.visual.aeroKit === 'low-drag' ? 0.82 : 1.0;

    // Active aero deploys under heavy braking (airbrake) or high-speed cornering
    const airbrake = state.brake > 0.35 && v > 25 ? 1.0 : 0.0;
    state.activeAeroDeploy += ((airbrake > 0 ? 1.0 : Math.min(0.85, wingSetting)) - state.activeAeroDeploy) * 0.15;

    const cd = (aero.dragCoeff + aero.activeAeroDragDelta * state.activeAeroDeploy) * (config.visual.aeroKit === 'low-drag' ? 0.91 : config.visual.aeroKit === 'track' ? 1.12 : 1.0);
    const dragN = 0.5 * airDensity * cd * aero.frontalArea * v2;

    const clTotal = (aero.downforceFront + aero.downforceRear + aero.activeAeroMaxDownforce * state.activeAeroDeploy) * kitMult;
    const downforceN = 0.5 * airDensity * clTotal * aero.frontalArea * (v * v);

    const frontShare = aero.downforceFront / Math.max(0.1, aero.downforceFront + aero.downforceRear);
    state.dragN = dragN;
    state.downforceN = downforceN;

    return {
      dragN,
      downforceFrontN: downforceN * frontShare,
      downforceRearN: downforceN * (1 - frontShare)
    };
  }
}
