// Vehicle 01: AURORA V12 — High-revving naturally aspirated flagship hypercar
export const auroraV12 = {
  id: 'aurora-v12',
  number: '01',
  name: 'AURORA V12',
  tagline: 'High-revving naturally aspirated flagship hypercar',
  category: 'NA V12 Flagship',
  accentColor: '#f59e0b',
  defaultPaint: '#b91c1c',
  defaultFinish: 'metallic',
  defaultWheels: 'forged-10spoke',
  defaultCaliper: '#f59e0b',
  defaultAero: 'standard',
  dimensions: {
    length: 4.68,
    width: 2.02,
    height: 1.12,
    wheelbase: 2.72,
    trackFront: 1.66,
    trackRear: 1.68,
    groundClearance: 0.105,
    wheelRadiusFront: 0.34,
    wheelRadiusRear: 0.36,
    wheelWidthFront: 0.27,
    wheelWidthRear: 0.34
  },
  bodyStyle: {
    noseDrop: 0.22,
    cabinOffsetZ: -0.15,
    cabinLength: 1.65,
    cabinWidth: 1.24,
    rearDeckSlope: 0.18,
    wingStyle: 'swan-neck',
    wingHeight: 0.24,
    wingWidth: 1.88,
    exhaustLayout: 'quad-center',
    intakeStyle: 'hex-side',
    splitterSize: 0.16,
    diffuserFins: 6,
    glassEngineCover: true,
    lightSignature: 'blade-v'
  },
  chassis: {
    massKg: 1365,
    cgHeight: 0.41,
    weightDistFront: 0.43,
    suspensionStiffness: 68000,
    suspensionDamping: 5200,
    suspensionTravel: 0.11,
    antiRollFront: 24000,
    antiRollRear: 27000
  },
  aero: {
    dragCoeff: 0.33,
    frontalArea: 1.94,
    downforceFront: 0.55,
    downforceRear: 1.05,
    activeAeroMaxDownforce: 0.35,
    activeAeroDragDelta: 0.04
  },
  powertrain: {
    type: 'na-combustion',
    architecture: '6.5L Naturally Aspirated 60° V12',
    cylinders: 12,
    displacementL: 6.5,
    layout: 'Rear-Mid Engine',
    drivetrain: 'RWD',
    transmissionName: '7-Speed Dual-Clutch',
    gears: 7,
    gearRatios: [3.18, 2.19, 1.63, 1.29, 1.04, 0.87, 0.72],
    reverseRatio: -3.10,
    finalDrive: 3.68,
    shiftTimeMs: 65,
    clutchEfficiency: 0.91,
    idleRpm: 1050,
    redlineRpm: 9500,
    maxSafeRpm: 9650,
    peakPowerHp: 880,
    peakPowerRpm: 8900,
    peakTorqueNm: 780,
    peakTorqueRpm: 6900,
    // [rpmFraction, torqueFraction]
    torqueCurve: [
      [0.08, 0.48], [0.18, 0.62], [0.30, 0.74], [0.45, 0.85],
      [0.60, 0.94], [0.73, 1.00], [0.85, 0.96], [0.94, 0.90], [1.00, 0.82]
    ]
  },
  thermal: {
    ambientTempC: 24,
    optimalCoolantC: 88,
    warningCoolantC: 106,
    criticalCoolantC: 118,
    optimalOilC: 96,
    warningOilC: 122,
    criticalOilC: 138,
    baseOilPressureBar: 4.8,
    coolingCapacity: 1.0,
    heatRejectionFactor: 1.05
  },
  soundProfile: {
    fundamentalMult: 6.0, // 12-cyl 4-stroke = 6 firings/rev
    harmonics: [1.0, 0.72, 0.55, 0.42, 0.30, 0.20],
    filterCutoffBase: 620,
    exhaustGrowl: 0.68,
    intakeResonance: 0.78,
    turboWhistleGain: 0.0,
    wastegateGain: 0.0,
    evWhineGain: 0.0
  }
};
