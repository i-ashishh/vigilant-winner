// Vehicle 02: TEMPEST TT — Extreme twin-turbo acceleration machine
export const tempestTT = {
  id: 'tempest-tt',
  number: '02',
  name: 'TEMPEST TT',
  tagline: 'Extreme twin-turbo acceleration machine',
  category: 'Twin-Turbo V8',
  accentColor: '#38bdf8',
  defaultPaint: '#0f172a',
  defaultFinish: 'matte',
  defaultWheels: 'aero-turbine',
  defaultCaliper: '#38bdf8',
  defaultAero: 'standard',
  dimensions: {
    length: 4.62,
    width: 2.04,
    height: 1.14,
    wheelbase: 2.68,
    trackFront: 1.68,
    trackRear: 1.70,
    groundClearance: 0.11,
    wheelRadiusFront: 0.34,
    wheelRadiusRear: 0.355,
    wheelWidthFront: 0.28,
    wheelWidthRear: 0.34
  },
  bodyStyle: {
    noseDrop: 0.20,
    cabinOffsetZ: -0.10,
    cabinLength: 1.60,
    cabinWidth: 1.28,
    rearDeckSlope: 0.15,
    wingStyle: 'split-active',
    wingHeight: 0.20,
    wingWidth: 1.84,
    exhaustLayout: 'dual-wide',
    intakeStyle: 'twin-scoop',
    splitterSize: 0.18,
    diffuserFins: 5,
    glassEngineCover: false,
    lightSignature: 'twin-fang'
  },
  chassis: {
    massKg: 1440,
    cgHeight: 0.43,
    weightDistFront: 0.45,
    suspensionStiffness: 72000,
    suspensionDamping: 5600,
    suspensionTravel: 0.115,
    antiRollFront: 26000,
    antiRollRear: 26000
  },
  aero: {
    dragCoeff: 0.34,
    frontalArea: 1.98,
    downforceFront: 0.50,
    downforceRear: 0.95,
    activeAeroMaxDownforce: 0.40,
    activeAeroDragDelta: 0.05
  },
  powertrain: {
    type: 'twin-turbo',
    architecture: '4.0L Twin-Turbocharged V8',
    cylinders: 8,
    displacementL: 4.0,
    layout: 'Rear-Mid Engine',
    drivetrain: 'AWD',
    transmissionName: '8-Speed Dual-Clutch',
    gears: 8,
    gearRatios: [3.45, 2.40, 1.78, 1.38, 1.10, 0.91, 0.76, 0.64],
    reverseRatio: -3.20,
    finalDrive: 3.42,
    shiftTimeMs: 55,
    clutchEfficiency: 0.90,
    idleRpm: 880,
    redlineRpm: 7800,
    maxSafeRpm: 7950,
    peakPowerHp: 1100,
    peakPowerRpm: 7200,
    peakTorqueNm: 1150,
    peakTorqueRpm: 4800,
    // Base off-boost NA curve; boost adds up to +85% torque
    torqueCurve: [
      [0.10, 0.52], [0.22, 0.66], [0.35, 0.80], [0.50, 0.95],
      [0.62, 1.00], [0.76, 0.98], [0.90, 0.90], [1.00, 0.80]
    ],
    turbo: {
      count: 2,
      maxBoostBar: 2.1,
      spoolRate: 2.4,
      lagTimeConstant: 0.42,
      wastegateThresholdBar: 2.05,
      maxTempC: 920
    }
  },
  thermal: {
    ambientTempC: 24,
    optimalCoolantC: 90,
    warningCoolantC: 108,
    criticalCoolantC: 120,
    optimalOilC: 98,
    warningOilC: 124,
    criticalOilC: 140,
    baseOilPressureBar: 4.5,
    coolingCapacity: 0.94,
    heatRejectionFactor: 1.22
  },
  soundProfile: {
    fundamentalMult: 4.0, // 8-cyl 4-stroke = 4 firings/rev
    harmonics: [1.0, 0.85, 0.48, 0.35, 0.22, 0.14],
    filterCutoffBase: 440,
    exhaustGrowl: 0.88,
    intakeResonance: 0.55,
    turboWhistleGain: 0.65,
    wastegateGain: 0.75,
    evWhineGain: 0.0
  }
};
