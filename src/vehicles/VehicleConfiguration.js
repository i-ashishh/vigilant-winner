// Persistent per-vehicle tuning, visual customisation & preset configurations
export const TUNING_PRESETS = {
  COMFORT: {
    label: 'COMFORT',
    engineMap: 0.85,
    throttleResponse: 0.72,
    rpmLimitOffset: -500,
    finalDriveMult: 0.94,
    boostTargetMult: 0.82,
    diffLock: 0.25,
    tcLevel: 0.9,
    absEnabled: true,
    escEnabled: true,
    launchControl: false,
    autoShift: true,
    suspensionStiffMult: 0.82,
    suspensionDampMult: 0.85,
    rideHeightOffsetM: 0.015,
    aeroWingAngle: 0.25,
    brakeBiasFront: 0.62,
    tyreCompound: 'sport',
    hybridMode: 'HYBRID',
    hybridDeploy: 0.55,
    regenStrength: 0.65,
    evTorqueBiasFront: 0.45,
    evThermalLimitMult: 0.90
  },
  SPORT: {
    label: 'SPORT',
    engineMap: 1.0,
    throttleResponse: 0.90,
    rpmLimitOffset: 0,
    finalDriveMult: 1.0,
    boostTargetMult: 1.0,
    diffLock: 0.45,
    tcLevel: 0.6,
    absEnabled: true,
    escEnabled: true,
    launchControl: false,
    autoShift: true,
    suspensionStiffMult: 1.0,
    suspensionDampMult: 1.0,
    rideHeightOffsetM: 0,
    aeroWingAngle: 0.50,
    brakeBiasFront: 0.60,
    tyreCompound: 'semi-slick',
    hybridMode: 'HYBRID',
    hybridDeploy: 0.75,
    regenStrength: 0.55,
    evTorqueBiasFront: 0.42,
    evThermalLimitMult: 1.0
  },
  TRACK: {
    label: 'TRACK',
    engineMap: 1.04,
    throttleResponse: 1.0,
    rpmLimitOffset: 100,
    finalDriveMult: 1.05,
    boostTargetMult: 1.06,
    diffLock: 0.70,
    tcLevel: 0.35,
    absEnabled: true,
    escEnabled: false,
    launchControl: true,
    autoShift: true,
    suspensionStiffMult: 1.22,
    suspensionDampMult: 1.18,
    rideHeightOffsetM: -0.012,
    aeroWingAngle: 0.82,
    brakeBiasFront: 0.58,
    tyreCompound: 'slick',
    hybridMode: 'PERFORMANCE',
    hybridDeploy: 0.92,
    regenStrength: 0.75,
    evTorqueBiasFront: 0.38,
    evThermalLimitMult: 1.05
  },
  QUALIFYING: {
    label: 'QUALIFYING',
    engineMap: 1.08,
    throttleResponse: 1.08,
    rpmLimitOffset: 250,
    finalDriveMult: 1.08,
    boostTargetMult: 1.12,
    diffLock: 0.80,
    tcLevel: 0.20,
    absEnabled: true,
    escEnabled: false,
    launchControl: true,
    autoShift: true,
    suspensionStiffMult: 1.30,
    suspensionDampMult: 1.24,
    rideHeightOffsetM: -0.015,
    aeroWingAngle: 0.90,
    brakeBiasFront: 0.57,
    tyreCompound: 'slick',
    hybridMode: 'PERFORMANCE',
    hybridDeploy: 1.0,
    regenStrength: 0.45,
    evTorqueBiasFront: 0.40,
    evThermalLimitMult: 1.12
  },
  EXTREME: {
    label: 'EXTREME',
    engineMap: 1.15,
    throttleResponse: 1.15,
    rpmLimitOffset: 450,
    finalDriveMult: 1.12,
    boostTargetMult: 1.22,
    diffLock: 0.92,
    tcLevel: 0.0,
    absEnabled: false,
    escEnabled: false,
    launchControl: true,
    autoShift: false,
    suspensionStiffMult: 1.38,
    suspensionDampMult: 1.30,
    rideHeightOffsetM: -0.018,
    aeroWingAngle: 1.0,
    brakeBiasFront: 0.55,
    tyreCompound: 'slick',
    hybridMode: 'PERFORMANCE',
    hybridDeploy: 1.0,
    regenStrength: 0.30,
    evTorqueBiasFront: 0.35,
    evThermalLimitMult: 1.20
  }
};

export const TYRE_COMPOUNDS = {
  sport: { name: 'Street Sport', gripMult: 1.00, wearRate: 0.6, optimalTempC: 72 },
  'semi-slick': { name: 'Track Semi-Slick', gripMult: 1.16, wearRate: 1.0, optimalTempC: 85 },
  slick: { name: 'Racing Slick', gripMult: 1.30, wearRate: 1.6, optimalTempC: 96 }
};

export class VehicleConfiguration {
  constructor(spec) {
    this.spec = spec;
    this.visual = {
      paint: spec.defaultPaint,
      finish: spec.defaultFinish, // 'gloss' | 'metallic' | 'matte' | 'carbon'
      wheels: spec.defaultWheels,
      caliperColor: spec.defaultCaliper,
      aeroKit: spec.defaultAero, // 'low-drag' | 'standard' | 'track'
      lightMode: 'daytime' // 'daytime' | 'full' | 'track-strobe'
    };
    this.tuning = { ...TUNING_PRESETS.SPORT };
    this.activePreset = 'SPORT';
    this.customSetups = [];
  }

  applyPreset(presetName) {
    const p = TUNING_PRESETS[presetName];
    if (!p) return;
    this.tuning = { ...p };
    this.activePreset = presetName;
  }

  saveCustomSetup(name) {
    const cleanName = (name || `Setup ${this.customSetups.length + 1}`).trim();
    this.customSetups.push({
      id: `setup-${Date.now()}`,
      name: cleanName,
      tuning: { ...this.tuning },
      savedAt: new Date().toISOString()
    });
  }
}
