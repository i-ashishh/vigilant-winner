// Rolling Live Telemetry Buffer & CSV Export
export class VehicleTelemetry {
  constructor(maxSamples = 360) {
    this.maxSamples = maxSamples;
    this.samples = [];
    this.dynoCurve = [];
    this.elapsed = 0;
    this._sampleTimer = 0;
  }

  reset() {
    this.samples = [];
    this.elapsed = 0;
    this._sampleTimer = 0;
  }

  clearDynoCurve() {
    this.dynoCurve = [];
  }

  record(state, dt, isDyno = false) {
    this.elapsed += dt;
    this._sampleTimer += dt;
    if (this._sampleTimer < 0.08) return;
    this._sampleTimer = 0;

    const point = {
      t: Number(this.elapsed.toFixed(2)),
      rpm: Math.round(state.rpm),
      speedKmh: Number(state.speedKmh.toFixed(1)),
      throttlePct: Math.round(state.throttle * 100),
      hp: Number(state.enginePowerHp.toFixed(1)),
      wheelHp: Number(state.wheelPowerHp.toFixed(1)),
      torqueNm: Math.round(state.totalTorqueNm),
      boostBar: Number(state.boostBar.toFixed(2)),
      coolantC: Number(state.coolantTempC.toFixed(1)),
      oilC: Number(state.oilTempC.toFixed(1)),
      batterySocPct: Number((state.batterySoc * 100).toFixed(1)),
      motorC: Number(state.motorTempC.toFixed(1)),
      healthPct: Math.round(state.engineHealth)
    };

    this.samples.push(point);
    if (this.samples.length > this.maxSamples) this.samples.shift();

    if (isDyno && state.throttle > 0.25 && state.rpm > 500) {
      this.dynoCurve.push({
        rpm: point.rpm,
        hp: point.hp,
        torqueNm: point.torqueNm,
        boostBar: point.boostBar
      });
      if (this.dynoCurve.length > 240) this.dynoCurve.shift();
    }
  }

  toCSV() {
    if (this.samples.length === 0) return 't,rpm,speedKmh,throttlePct,hp,wheelHp,torqueNm,boostBar,coolantC,oilC,batterySocPct,motorC,healthPct\n';
    const headers = Object.keys(this.samples[0]);
    const rows = this.samples.map((s) => headers.map((h) => s[h]).join(','));
    return [headers.join(','), ...rows].join('\n');
  }
}
