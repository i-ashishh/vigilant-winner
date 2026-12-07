// Shared mutable simulation state for the active vehicle across all 5 environments
export function createVehicleState(spec, config) {
  const isEV = spec.powertrain.type === 'quad-ev';
  const isHybrid = spec.powertrain.type === 'hybrid-tt';
  return {
    vehicleId: spec.id,
    engineRunning: isEV, // EV is ready on ignition; ICE starts via button or throttle
    ignitionOn: true,
    rpm: isEV ? 0 : spec.powertrain.idleRpm,
    targetRpm: isEV ? 0 : spec.powertrain.idleRpm,
    gear: 1, // 0 = N, -1 = R, 1..N = forward
    shiftingTimerMs: 0,
    clutchEngaged: 1.0,
    throttle: 0,
    brake: 0,
    handbrake: false,
    steerInput: 0,

    // Powertrain outputs
    engineTorqueNm: 0,
    electricTorqueNm: 0,
    totalTorqueNm: 0,
    enginePowerHp: 0,
    wheelPowerHp: 0,
    engineLoad: 0,
    boostBar: 0,
    wastegateActive: false,
    batterySoc: isEV || isHybrid ? 0.94 : 0,
    regenPowerKw: 0,
    hybridMode: config.tuning.hybridMode || 'HYBRID',

    // Kinematics & Dynamics
    speedMs: 0,
    speedKmh: 0,
    speedMph: 0,
    position: { x: 0, y: 0, z: 0 },
    heading: 0,
    velX: 0,
    velZ: 0,
    yawRate: 0,
    pitchRad: 0,
    rollRad: 0,
    lateralG: 0,
    longitudinalG: 0,
    downforceN: 0,
    dragN: 0,
    activeAeroDeploy: 0,

    // Wheel & Suspension state [FL, FR, RL, RR]
    wheelCompression: [0, 0, 0, 0],
    wheelSlipLong: [0, 0, 0, 0],
    wheelSlipLat: [0, 0, 0, 0],
    wheelSpinRad: [0, 0, 0, 0],
    wheelTempC: [42, 42, 44, 44],
    wheelWear: [100, 100, 100, 100],
    brakeTempC: [55, 55, 50, 50],

    // Assists active indicators
    absActive: false,
    tcActive: false,
    escActive: false,

    // Thermal & Mechanical Health
    coolantTempC: spec.thermal.optimalCoolantC * 0.75,
    oilTempC: spec.thermal.optimalOilC * 0.72,
    oilPressureBar: spec.thermal.baseOilPressureBar,
    intakeTempC: 34,
    exhaustTempC: isEV ? 0 : 280,
    turboTempC: spec.powertrain.turbo ? 240 : 0,
    transmissionTempC: 68,
    batteryTempC: isEV || isHybrid ? 30 : 0,
    motorTempC: isEV || isHybrid ? 42 : 0,
    fuelPct: isEV ? 0 : 100,

    // Health & 9-Stage Failure Progression
    engineHealth: 100,
    turboHealth: 100,
    transmissionHealth: 100,
    batteryHealth: 100,
    coolingEfficiency: 100,
    stressLevel: 0, // 0..100
    failureStage: 1, // 1..9
    failureStageName: 'Normal Operation',
    limpMode: false,
    engineShutdown: false,
    misfiring: false,
    smokeIntensity: 0,
    vibrationIntensity: 0,
    activeWarnings: [],
    failureHistory: []
  };
}
