// Thermal, Mechanical Stress & 9-Stage Progressive Failure + Repair Workshop
export const FAILURE_STAGES = [
  { stage: 1, name: 'Normal Operation', threshold: 0 },
  { stage: 2, name: 'Increasing Mechanical Stress', threshold: 18 },
  { stage: 3, name: 'Warning Indicators Active', threshold: 34 },
  { stage: 4, name: 'Audible Warning / Knock', threshold: 48 },
  { stage: 5, name: 'Performance Degradation', threshold: 60 },
  { stage: 6, name: 'Misfire & Limp Mode', threshold: 72 },
  { stage: 7, name: 'Critical Component Damage', threshold: 84 },
  { stage: 8, name: 'Mechanical Failure', threshold: 93 },
  { stage: 9, name: 'Powertrain Shutdown', threshold: 99 }
];

export class DamageSystem {
  static step(spec, state, config, dt) {
    const th = spec.thermal;
    const pt = spec.powertrain;
    const isEV = pt.type === 'quad-ev';
    const isHybrid = pt.type === 'hybrid-tt';
    const airCooling = Math.min(1.8, 0.45 + (state.speedKmh / 140));
    const coolEff = (state.coolingEfficiency / 100) * th.coolingCapacity * airCooling;

    if (!isEV) {
      // Combustion thermal accumulation
      const rpmRatio = state.rpm / Math.max(1000, pt.redlineRpm);
      const heatInput = (state.engineRunning && !state.engineShutdown)
        ? (0.25 + 1.15 * state.engineLoad * rpmRatio) * th.heatRejectionFactor * 14.0
        : 0;

      const coolantTarget = th.ambientTempC + (heatInput / Math.max(0.35, coolEff)) * 5.8;
      state.coolantTempC += (coolantTarget - state.coolantTempC) * Math.min(1, dt * 0.085);

      const oilTarget = state.coolantTempC + 8 + state.engineLoad * 15;
      state.oilTempC += (oilTarget - state.oilTempC) * Math.min(1, dt * 0.07);

      // Intake & exhaust temps
      state.intakeTempC += ((th.ambientTempC + 10 + state.boostBar * 20) - state.intakeTempC) * Math.min(1, dt * 0.35);
      const exhaustTarget = state.engineRunning ? (260 + state.engineLoad * 520 + rpmRatio * 160) : th.ambientTempC;
      state.exhaustTempC += (exhaustTarget - state.exhaustTempC) * Math.min(1, dt * 0.6);

      // Turbo thermal
      if (pt.turbo) {
        const turboTarget = state.engineRunning ? (230 + (state.boostBar / pt.turbo.maxBoostBar) * 620) : th.ambientTempC;
        state.turboTempC += (turboTarget - state.turboTempC) * Math.min(1, dt * 0.20);
      }

      // Oil pressure drops if oil overheats or engine health degrades
      const oilViscFactor = Math.max(0.25, 1 - Math.max(0, state.oilTempC - th.warningOilC) * 0.022);
      const healthOilFactor = 0.3 + 0.7 * (state.engineHealth / 100);
      state.oilPressureBar = th.baseOilPressureBar * (0.45 + 0.55 * rpmRatio) * oilViscFactor * healthOilFactor;

      // Over-revving stress
      if (state.rpm > pt.redlineRpm) {
        const overFrac = (state.rpm - pt.redlineRpm) / 500;
        state.stressLevel += dt * (4.5 + overFrac * 14);
        state.engineHealth = Math.max(0, state.engineHealth - dt * (1.2 + overFrac * 4.5));
      }

      // Overheating stress
      if (state.coolantTempC > th.warningCoolantC) {
        const overC = state.coolantTempC - th.warningCoolantC;
        state.stressLevel += dt * (1.5 + overC * 0.30);
        state.engineHealth = Math.max(0, state.engineHealth - dt * (0.35 + overC * 0.10));
        state.coolingEfficiency = Math.max(35, state.coolingEfficiency - dt * 0.20);
      }

      // Turbo over-boost / over-temp stress
      if (pt.turbo && (state.turboTempC > pt.turbo.maxTempC * 0.94 || state.boostBar > pt.turbo.maxBoostBar * 1.08)) {
        state.stressLevel += dt * 3.2;
        state.turboHealth = Math.max(0, state.turboHealth - dt * 1.4);
      }

      // Transmission stress under high torque & hard shifts
      if (state.totalTorqueNm > pt.peakTorqueNm * 0.95 && state.speedMs < 20) {
        state.transmissionTempC += dt * 1.6;
        if (state.transmissionTempC > 132) {
          state.transmissionHealth = Math.max(0, state.transmissionHealth - dt * 1.0);
          state.stressLevel += dt * 1.6;
        }
      } else {
        state.transmissionTempC += (72 - state.transmissionTempC) * Math.min(1, dt * 0.1);
      }
    }

    // Hybrid & EV Battery / Motor thermal stress
    if (isEV || isHybrid) {
      const eLoad = isEV ? state.engineLoad : Math.abs(state.electricTorqueNm / 700);
      const motorTarget = th.ambientTempC + 20 + eLoad * 78;
      state.motorTempC += (motorTarget - state.motorTempC) * Math.min(1, dt * 0.12 / Math.max(0.4, coolEff));
      const battTarget = th.ambientTempC + 10 + eLoad * 38;
      state.batteryTempC += (battTarget - state.batteryTempC) * Math.min(1, dt * 0.09 / Math.max(0.4, coolEff));

      if (state.motorTempC > (th.motorCriticalC || 115) * 0.90 || state.batteryTempC > (th.batteryCriticalC || 65) * 0.92) {
        state.stressLevel += dt * 3.0;
        state.batteryHealth = Math.max(0, state.batteryHealth - dt * 0.7);
      }
    }

    // Natural stress recovery when operating gently
    if (state.engineLoad < 0.45 && state.coolantTempC < th.warningCoolantC && state.rpm < pt.redlineRpm * 0.85) {
      state.stressLevel = Math.max(0, state.stressLevel - dt * 2.4);
    }
    state.stressLevel = Math.max(0, Math.min(100, state.stressLevel));

    // Combine stress + inverse health for progressive failure stage
    const minHealth = Math.min(state.engineHealth, state.turboHealth, state.transmissionHealth, state.batteryHealth);
    const damageIndex = Math.max(state.stressLevel, 100 - minHealth);

    let stageObj = FAILURE_STAGES[0];
    for (const s of FAILURE_STAGES) {
      if (damageIndex >= s.threshold) stageObj = s;
    }

    const prevStage = state.failureStage;
    state.failureStage = stageObj.stage;
    state.failureStageName = stageObj.name;
    state.limpMode = stageObj.stage >= 6;
    state.misfiring = !isEV && stageObj.stage >= 6 && stageObj.stage < 9;
    state.smokeIntensity = stageObj.stage >= 5 ? Math.min(1, (stageObj.stage - 4) * 0.22) : 0;
    state.vibrationIntensity = stageObj.stage >= 4 ? Math.min(1, (stageObj.stage - 3) * 0.18) : 0;

    if (stageObj.stage >= 9 && !state.engineShutdown) {
      state.engineShutdown = true;
      state.engineRunning = false;
      state.failureHistory.unshift({
        id: `fail-${Date.now()}`,
        timestamp: new Date().toISOString(),
        vehicleId: spec.id,
        vehicleName: spec.name,
        cause: state.coolantTempC > th.criticalCoolantC
          ? 'Severe Thermal Overheat & Head Gasket Failure'
          : state.turboHealth < 25
            ? 'Turbocharger Bearing Seizure'
            : isEV
              ? 'Inverter & Battery Thermal Shutdown'
              : 'Valvetrain Over-Rev Mechanical Failure',
        peakRpm: Math.round(state.rpm),
        peakCoolantC: Math.round(state.coolantTempC),
        engineHealthAtFailure: Math.round(state.engineHealth)
      });
    }

    // Build active warnings
    const warnings = [];
    if (!isEV && state.coolantTempC > th.warningCoolantC) warnings.push(`HIGH COOLANT (${Math.round(state.coolantTempC)}°C)`);
    if (!isEV && state.oilPressureBar < 2.1 && state.engineRunning) warnings.push(`LOW OIL PRESSURE (${state.oilPressureBar.toFixed(1)} bar)`);
    if (pt.turbo && state.turboTempC > pt.turbo.maxTempC * 0.88) warnings.push(`TURBO OVERHEAT (${Math.round(state.turboTempC)}°C)`);
    if ((isEV || isHybrid) && state.batteryTempC > (th.batteryCriticalC || 65) * 0.88) warnings.push(`BATTERY THERMAL (${Math.round(state.batteryTempC)}°C)`);
    if (state.limpMode) warnings.push('LIMP MODE ACTIVE');
    if (state.engineShutdown) warnings.push('POWERTRAIN SHUTDOWN');
    state.activeWarnings = warnings;

    return prevStage !== state.failureStage;
  }

  static repairAll(spec, state) {
    const isEV = spec.powertrain.type === 'quad-ev';
    state.engineHealth = 100;
    state.turboHealth = 100;
    state.transmissionHealth = 100;
    state.batteryHealth = 100;
    state.coolingEfficiency = 100;
    state.stressLevel = 0;
    state.failureStage = 1;
    state.failureStageName = 'Normal Operation';
    state.limpMode = false;
    state.engineShutdown = false;
    state.misfiring = false;
    state.smokeIntensity = 0;
    state.vibrationIntensity = 0;
    state.activeWarnings = [];
    state.coolantTempC = spec.thermal.optimalCoolantC * 0.85;
    state.oilTempC = spec.thermal.optimalOilC * 0.85;
    state.turboTempC = spec.powertrain.turbo ? 240 : 0;
    state.batteryTempC = isEV || spec.powertrain.hybrid ? 32 : 0;
    state.motorTempC = isEV || spec.powertrain.hybrid ? 44 : 0;
    state.engineRunning = true;
    state.rpm = isEV ? 0 : spec.powertrain.idleRpm;
  }
}
