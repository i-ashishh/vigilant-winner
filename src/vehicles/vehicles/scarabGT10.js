// Vehicle 05: SCARAB GT10 — Lightweight track-focused V10 hypercar
export const scarabGT10 = {
  id: 'scarab-gt10',
  number: '05',
  name: 'SCARAB GT10',
  tagline: 'Lightweight track-focused V10 hypercar',
  category: 'Track NA V10',
  accentColor: '#eab308',
  defaultPaint: '#ca8a04',
  defaultFinish: 'gloss',
  defaultWheels: 'centerlock-track',
  defaultCaliper: '#ef4444',
  defaultAero: 'track',
  dimensions: {
    length: 4.58,
    width: 2.05,
    height: 1.09,
    wheelbase: 2.66,
    trackFront: 1.69,
    trackRear: 1.71,
    groundClearance: 0.088,
    wheelRadiusFront: 0.335,
    wheelRadiusRear: 0.355,
    wheelWidthFront: 0.295,
    wheelWidthRear: 0.355
  },
  bodyStyle: {
    noseDrop: 0.25,
    cabinOffsetZ: -0.18,
    cabinLength: 1.54,
    cabinWidth: 1.20,
    rearDeckSlope: 0.20,
    wingStyle: 'gt-high-swan',
    wingHeight: 0.34,
    wingWidth: 1.98,
    exhaustLayout: 'twin-high',
    intakeStyle: 'roof-snorkel',
    splitterSize: 0.24,
    diffuserFins: 8,
    glassEngineCover: true,
    lightSignature: 'endurance-pod'
  },
  chassis: {
    massKg: 1185,
    cgHeight: 0.38,
    weightDistFront: 0.42,
    suspensionStiffness: 88000,
    suspensionDamping: 6800,
    suspensionTravel: 0.09,
    antiRollFront: 32000,
    antiRollRear: 34000
  },
  aero: {
    dragCoeff: 0.39,
    frontalArea: 1.88,
    downforceFront: 0.85,
    downforceRear: 1.55,
    activeAeroMaxDownforce: 0.30,
    activeAeroDragDelta: 0.03
  },
  powertrain: {
    type: 'na-track',
    architecture: '5.2L Naturally Aspirated V10',
    cylinders: 10,
    displacementL: 5.2,
    layout: 'Mid-Engine Track',
    drivetrain: 'RWD',
    transmissionName: '6-Speed Sequential',
    gears: 6,
    gearRatios: [2.95, 2.12, 1.60, 1.27, 1.03, 0.86],
    reverseRatio: -2.95,
    finalDrive: 3.92,
    shiftTimeMs: 42,
    clutchEfficiency: 0.93,
    idleRpm: 1200,
    redlineRpm: 10000,
    maxSafeRpm: 10150,
    peakPowerHp: 950,
    peakPowerRpm: 9400,
    peakTorqueNm: 650,
    peakTorqueRpm: 7600,
    torqueCurve: [
      [0.08, 0.44], [0.18, 0.56], [0.32, 0.69], [0.48, 0.81],
      [0.64, 0.92], [0.76, 1.00], [0.88, 0.98], [0.95, 0.93], [1.00, 0.86]
    ]
  },
  thermal: {
    ambientTempC: 24,
    optimalCoolantC: 87,
    warningCoolantC: 105,
    criticalCoolantC: 117,
    optimalOilC: 95,
    warningOilC: 120,
    criticalOilC: 136,
    baseOilPressureBar: 4.9,
    coolingCapacity: 1.05,
    heatRejectionFactor: 1.08
  },
  soundProfile: {
    fundamentalMult: 5.0, // 10-cyl 4-stroke = 5 firings/rev
    harmonics: [1.0, 0.82, 0.68, 0.50, 0.38, 0.26],
    filterCutoffBase: 700,
    exhaustGrowl: 0.62,
    intakeResonance: 0.90,
    turboWhistleGain: 0.0,
    wastegateGain: 0.0,
    evWhineGain: 0.0
  }
};
