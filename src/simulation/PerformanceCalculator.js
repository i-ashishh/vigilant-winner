// Real-Time Proving Ground Performance Test Runner & Replay Recorder
export class PerformanceCalculator {
  constructor() {
    this.activeTest = null; // 'drag' | 'top-speed' | 'braking' | 'skidpad' | 'circuit'
    this.running = false;
    this.elapsed = 0;
    this.startPos = { x: 0, z: 0 };
    this.metrics = {};
    this.history = [];
    this.replayFrames = [];
    this.lastRunReplay = [];
  }

  startTest(testType, state) {
    this.activeTest = testType;
    this.running = true;
    this.elapsed = 0;
    this.startPos = { x: state.position.x, z: state.position.z };
    this.metrics = {
      testType,
      t0to60mph: null,
      t0to100kmh: null,
      t0to200kmh: null,
      t100to200kmh: null,
      quarterMileTime: null,
      quarterMileTrapKmh: null,
      brakingDistM: null,
      maxSpeedKmh: 0,
      peakLatG: 0,
      lapTime: null
    };
    this.replayFrames = [];
    this._brakingStartPos = null;
    this._t100 = null;
  }

  step(spec, state, config, dt) {
    if (!this.running) return null;
    this.elapsed += dt;

    // Record replay frame at ~30 Hz
    if (this.replayFrames.length < 3600 && Math.floor(this.elapsed * 30) > this.replayFrames.length) {
      this.replayFrames.push({
        t: this.elapsed,
        x: state.position.x,
        z: state.position.z,
        heading: state.heading,
        speedKmh: state.speedKmh,
        rpm: state.rpm,
        gear: state.gear
      });
    }

    if (state.speedKmh > this.metrics.maxSpeedKmh) {
      this.metrics.maxSpeedKmh = Number(state.speedKmh.toFixed(1));
    }
    if (Math.abs(state.lateralG) > this.metrics.peakLatG) {
      this.metrics.peakLatG = Number(Math.abs(state.lateralG).toFixed(2));
    }

    if (this.metrics.t0to60mph === null && state.speedMph >= 60) {
      this.metrics.t0to60mph = Number(this.elapsed.toFixed(2));
    }
    if (this.metrics.t0to100kmh === null && state.speedKmh >= 100) {
      this.metrics.t0to100kmh = Number(this.elapsed.toFixed(2));
      this._t100 = this.elapsed;
    }
    if (this.metrics.t0to200kmh === null && state.speedKmh >= 200) {
      this.metrics.t0to200kmh = Number(this.elapsed.toFixed(2));
      if (this._t100 !== null) {
        this.metrics.t100to200kmh = Number((this.elapsed - this._t100).toFixed(2));
      }
    }

    const distFromStart = Math.hypot(state.position.x - this.startPos.x, state.position.z - this.startPos.z);
    if (this.activeTest === 'drag' && this.metrics.quarterMileTime === null && distFromStart >= 402.336) {
      this.metrics.quarterMileTime = Number(this.elapsed.toFixed(2));
      this.metrics.quarterMileTrapKmh = Number(state.speedKmh.toFixed(1));
      return this.finishTest(spec, state, config);
    }

    if (this.activeTest === 'braking') {
      if (!this._brakingStartPos && state.brake > 0.5 && state.speedKmh >= 95) {
        this._brakingStartPos = { x: state.position.x, z: state.position.z };
      }
      if (this._brakingStartPos && state.speedKmh < 1.0) {
        this.metrics.brakingDistM = Number(
          Math.hypot(state.position.x - this._brakingStartPos.x, state.position.z - this._brakingStartPos.z).toFixed(1)
        );
        return this.finishTest(spec, state, config);
      }
    }

    if (this.activeTest === 'circuit' && this.elapsed > 8 && distFromStart < 14) {
      this.metrics.lapTime = Number(this.elapsed.toFixed(2));
      return this.finishTest(spec, state, config);
    }

    return null;
  }

  finishTest(spec, state, config) {
    if (!this.running) return null;
    this.running = false;
    this.lastRunReplay = [...this.replayFrames];
    const record = {
      id: `run-${Date.now()}`,
      vehicleId: spec.id,
      vehicleName: spec.name,
      testType: this.activeTest,
      t0to60mph: this.metrics.t0to60mph,
      t0to100kmh: this.metrics.t0to100kmh,
      t0to200kmh: this.metrics.t0to200kmh,
      t100to200kmh: this.metrics.t100to200kmh,
      quarterMileTime: this.metrics.quarterMileTime,
      quarterMileTrapKmh: this.metrics.quarterMileTrapKmh,
      brakingDistM: this.metrics.brakingDistM,
      maxSpeedKmh: this.metrics.maxSpeedKmh,
      peakLatG: this.metrics.peakLatG,
      lapTime: this.metrics.lapTime,
      engineHealth: Math.round(state.engineHealth),
      configuration: config.activePreset,
      date: new Date().toLocaleString()
    };
    this.history.unshift(record);
    return record;
  }
}
