// 4-Corner Suspension, Weight Transfer, Pitch & Body Roll Model
export class Suspension {
  static computeLoads(spec, state, config, aeroForces, dt) {
    const ch = spec.chassis;
    const g = 9.81;
    const totalWeightN = ch.massKg * g;
    const staticFrontN = totalWeightN * ch.weightDistFront;
    const staticRearN = totalWeightN * (1 - ch.weightDistFront);

    // Longitudinal weight transfer (pitch under accel/braking)
    const longTransferN = (ch.massKg * state.longitudinalG * g * ch.cgHeight) / Math.max(1.5, spec.dimensions.wheelbase);
    // Lateral weight transfer (roll in corners)
    const latTransferN = (ch.massKg * state.lateralG * g * ch.cgHeight) / Math.max(1.2, spec.dimensions.trackRear);

    const flLoad = Math.max(250, (staticFrontN + aeroForces.downforceFrontN - longTransferN) * 0.5 - latTransferN * 0.48);
    const frLoad = Math.max(250, (staticFrontN + aeroForces.downforceFrontN - longTransferN) * 0.5 + latTransferN * 0.48);
    const rlLoad = Math.max(250, (staticRearN + aeroForces.downforceRearN + longTransferN) * 0.5 - latTransferN * 0.52);
    const rrLoad = Math.max(250, (staticRearN + aeroForces.downforceRearN + longTransferN) * 0.5 + latTransferN * 0.52);

    const stiff = ch.suspensionStiffness * (config.tuning.suspensionStiffMult || 1.0);
    const loads = [flLoad, frLoad, rlLoad, rrLoad];
    const maxTravel = ch.suspensionTravel;

    for (let i = 0; i < 4; i++) {
      const targetComp = Math.min(maxTravel, Math.max(0, loads[i] / stiff));
      state.wheelCompression[i] += (targetComp - state.wheelCompression[i]) * Math.min(1, dt * 18);
    }

    // Visual pitch & roll angles (radians)
    const targetPitch = Math.max(-0.045, Math.min(0.045, -state.longitudinalG * 0.022 / (config.tuning.suspensionStiffMult || 1)));
    const targetRoll = Math.max(-0.06, Math.min(0.06, state.lateralG * 0.028 / (config.tuning.suspensionStiffMult || 1)));
    state.pitchRad += (targetPitch - state.pitchRad) * Math.min(1, dt * 12);
    state.rollRad += (targetRoll - state.rollRad) * Math.min(1, dt * 12);

    return loads;
  }
}
