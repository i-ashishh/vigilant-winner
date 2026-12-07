// Core Simulation Clock with fixed-timestep accumulator and interpolation alpha
export class SimulationClock {
  constructor(fixedStep = 1 / 60, maxFrameDelta = 0.05) {
    this.fixedStep = fixedStep;
    this.maxFrameDelta = maxFrameDelta;
    this.accumulator = 0;
    this.elapsed = 0;
    this.lastTime = null;
    this.paused = false;
    this.timeScale = 1.0;
  }

  reset() {
    this.accumulator = 0;
    this.lastTime = null;
  }

  tick(nowMs, stepCallback) {
    if (this.lastTime === null) {
      this.lastTime = nowMs;
      return { alpha: 0, dt: 0, steps: 0 };
    }
    let frameDt = (nowMs - this.lastTime) / 1000;
    this.lastTime = nowMs;
    if (frameDt < 0) frameDt = 0;
    if (frameDt > this.maxFrameDelta) frameDt = this.maxFrameDelta;
    if (this.paused) return { alpha: 0, dt: 0, steps: 0 };

    frameDt *= this.timeScale;
    this.accumulator += frameDt;
    let steps = 0;
    while (this.accumulator >= this.fixedStep && steps < 6) {
      stepCallback(this.fixedStep);
      this.elapsed += this.fixedStep;
      this.accumulator -= this.fixedStep;
      steps++;
    }
    return {
      alpha: this.accumulator / this.fixedStep,
      dt: frameDt,
      steps
    };
  }
}
