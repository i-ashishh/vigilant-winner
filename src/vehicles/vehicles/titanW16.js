// Vehicle 04: TITAN W16 — Extreme quad-turbo luxury hypercar
export const titanW16 = {
  id: 'titan-w16',
  number: '04',
  name: 'TITAN W16',
  tagline: 'Extreme quad-turbo luxury hypercar',
  category: 'Quad-Turbo W16 GT',
  accentColor: '#d97706',
  defaultPaint: '#1e293b',
  defaultFinish: 'carbon',
  defaultWheels: 'monoblock-aero',
  defaultCaliper: '#d97706',
  defaultAero: 'low-drag',
  dimensions: {
    length: 4.82,
    width: 2.08,
    height: 1.16,
    wheelbase: 2.79,
    trackFront: 1.71,
    trackRear: 1.73,
    groundClearance: 0.115,
    wheelRadiusFront: 0.35,
    wheelRadiusRear: 0.37,
    wheelWidthFront: 0.285,
    wheelWidthRear: 0.355
  },
  bodyStyle: {
    noseDrop: 0.17,
    cabinOffsetZ: -0.06,
    cabinLength: 1.72,
    cabinWidth: 1.34,
    rearDeckSlope: 0.12,
    wingStyle: 'adaptive-gt',
    wingHeight: 0.16,
    wingWidth: 1.82,
    exhaustLayout: 'quad-wide',
    intakeStyle: 'c-horseshoe',
    splitterSize: 0.14,
    diffuserFins: 4,
    glassEngineCover: false,
    lightSignature: 'quad-pixel'
  },
  chassis: {
    massKg: 1890,
    cgHeight: 0.44,
    weightDistFront: 0.44,
    suspensionStiffness: 82000,
    suspensionDamping: 6400,
    suspensionTravel: 0.12,
    antiRollFront: 29000,
    antiRollRear: 30000
  },
  aero: {
    dragCoeff: 0.30,
    frontalArea: 2.06,
    downforceFront: 0.48,
    downforceRear: 0.92,
    activeAeroMaxDownforce: 0.50,
    activeAeroDragDelta: 0.06
  },
  powertrain: {
    type: 'quad-turbo',
    architecture: '8.0L Quad-Turbocharged W16',
    cylinders: 16,
    displacementL: 8.0,
    layout: 'Rear-Mid W16',
    drivetrain: 'AWD',
    transmissionName: '8-Speed Heavy-Duty DCT',
    gears: 8,
    gearRatios: [3.20, 2.25, 1.68, 1.31, 1.06, 0.87, 0.72, 0.59],
    reverseRatio: -3.05,
    finalDrive: 3.18,
    shiftTimeMs: 72,
    clutchEfficiency: 0.90,
    idleRpm: 750,
    redlineRpm: 7200,
    maxSafeRpm: 7350,
    peakPowerHp: 1500,
    peakPowerRpm: 6750,
    peakTorqueNm: 1600,
    peakTorqueRpm: 3600,
    torqueCurve: [
      [0.10, 0.64], [0.22, 0.84], [0.38, 0.96], [0.50, 1.00],
      [0.65, 0.99], [0.80, 0.95], [0.92, 0.88], [1.00, 0.78]
    ],
    turbo: {
      count: 4,
      maxBoostBar: 1.95,
      spoolRate: 2.1,
      lagTimeConstant: 0.36,
      wastegateThresholdBar: 1.90,
      maxTempC: 940
    }
  },
  thermal: {
    ambientTempC: 24,
    optimalCoolantC: 92,
    warningCoolantC: 110,
    criticalCoolantC: 122,
    optimalOilC: 102,
    warningOilC: 126,
    criticalOilC: 142,
    baseOilPressureBar: 5.0,
    coolingCapacity: 0.88, // high thermal stress under sustained load
    heatRejectionFactor: 1.38
  },
  soundProfile: {
    fundamentalMult: 8.0, // 16-cyl dense multi-cylinder firing
    harmonics: [1.0, 0.92, 0.60, 0.44, 0.28, 0.16],
    filterCutoffBase: 360,
    exhaustGrowl: 0.95,
    intakeResonance: 0.45,
    turboWhistleGain: 0.72,
    wastegateGain: 0.62,
    evWhineGain: 0.0
  }
};
