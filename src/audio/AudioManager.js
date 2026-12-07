// Web Audio API Procedural Multi-Layer Automotive Sound Engine
// Respects browser autoplay restrictions, prevents clipping via DynamicsCompressorNode,
// and synthesizes distinct audio for all 6 powertrains + turbo, EV whine, wind, tyre & damage.
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.muted = false;
    this.volumes = {
      master: 0.65,
      engine: 0.75,
      turbo: 0.65,
      ev: 0.70,
      environment: 0.50
    };
    this.nodes = null;
    this.initialized = false;
    this.lastGear = 1;
    this.lastWastegate = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.12;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volumes.master;

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Engine harmonic oscillator bank (3 layered oscillators + wave shaper + lowpass filter)
    const engineGain = this.ctx.createGain();
    engineGain.gain.value = 0;

    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 500;
    engineFilter.Q.value = 2.2;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc3.type = 'sawtooth';

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    g1.gain.value = 0.55;
    g2.gain.value = 0.35;
    g3.gain.value = 0.25;

    osc1.connect(g1); g1.connect(engineFilter);
    osc2.connect(g2); g2.connect(engineFilter);
    osc3.connect(g3); g3.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(this.compressor);

    // Turbo spool whine
    const turboOsc = this.ctx.createOscillator();
    turboOsc.type = 'sine';
    const turboGain = this.ctx.createGain();
    turboGain.gain.value = 0;
    turboOsc.connect(turboGain);
    turboGain.connect(this.compressor);

    // EV / Hybrid motor + inverter whine
    const evOsc = this.ctx.createOscillator();
    evOsc.type = 'sine';
    const evInverter = this.ctx.createOscillator();
    evInverter.type = 'triangle';
    const evGain = this.ctx.createGain();
    const evInvGain = this.ctx.createGain();
    evGain.gain.value = 0;
    evInvGain.gain.value = 0.22;
    evOsc.connect(evGain);
    evInverter.connect(evInvGain);
    evInvGain.connect(evGain);
    evGain.connect(this.compressor);

    // Filtered noise generator for wind, tyre scrub & exhaust texture
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.9;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0;

    noiseSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.compressor);

    osc1.start();
    osc2.start();
    osc3.start();
    turboOsc.start();
    evOsc.start();
    evInverter.start();
    noiseSrc.start();

    this.nodes = {
      engineGain, engineFilter, osc1, osc2, osc3,
      turboOsc, turboGain,
      evOsc, evInverter, evGain,
      windFilter, windGain,
      noiseBuffer
    };
    this.initialized = true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volumes.master, this.ctx.currentTime, 0.04);
    }
  }

  setVolume(channel, val) {
    this.volumes[channel] = Math.max(0, Math.min(1, val));
    if (channel === 'master' && this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volumes.master, this.ctx.currentTime, 0.04);
    }
  }

  triggerGearShift() {
    if (!this.initialized || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.07);
    g.gain.setValueAtTime(0.18 * this.volumes.engine, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  triggerWastegate() {
    if (!this.initialized || this.muted || !this.ctx || !this.nodes) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.nodes.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(2600, now);
    filt.frequency.exponentialRampToValueAtTime(1100, now + 0.22);
    filt.Q.value = 3.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16 * this.volumes.turbo, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.compressor);
    src.start(now);
    src.stop(now + 0.25);
  }

  update(spec, state) {
    if (!this.initialized || !this.ctx || !this.nodes) return;
    const now = this.ctx.currentTime;
    const sp = spec.soundProfile;
    const isEV = spec.powertrain.type === 'quad-ev';

    if (state.gear !== this.lastGear) {
      if (!isEV) this.triggerGearShift();
      this.lastGear = state.gear;
    }
    if (state.wastegateActive && !this.lastWastegate && sp.wastegateGain > 0) {
      this.triggerWastegate();
    }
    this.lastWastegate = state.wastegateActive;

    // Combustion engine sound
    if (!isEV && state.engineRunning && !state.engineShutdown) {
      const firingHz = Math.max(24, (state.rpm / 60) * sp.fundamentalMult);
      const damageJitter = state.misfiring ? (Math.random() - 0.5) * 14 : 0;
      this.nodes.osc1.frequency.setTargetAtTime(firingHz + damageJitter, now, 0.025);
      this.nodes.osc2.frequency.setTargetAtTime(firingHz * 0.5, now, 0.025);
      this.nodes.osc3.frequency.setTargetAtTime(firingHz * 1.5, now, 0.025);

      const cutoff = sp.filterCutoffBase + (state.rpm / Math.max(1000, spec.powertrain.redlineRpm)) * 2200 + state.throttle * 950;
      this.nodes.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.03);

      const eVol = (0.08 + 0.22 * state.throttle + 0.08 * (state.rpm / spec.powertrain.redlineRpm)) * this.volumes.engine;
      this.nodes.engineGain.gain.setTargetAtTime(eVol, now, 0.03);
    } else {
      this.nodes.engineGain.gain.setTargetAtTime(0, now, 0.05);
    }

    // Turbocharger spool
    if (sp.turboWhistleGain > 0 && state.engineRunning && !state.engineShutdown) {
      const turboHz = 1200 + state.boostBar * 2400;
      this.nodes.turboOsc.frequency.setTargetAtTime(turboHz, now, 0.04);
      const tVol = Math.max(0, state.boostBar / 2.2) * 0.08 * sp.turboWhistleGain * this.volumes.turbo;
      this.nodes.turboGain.gain.setTargetAtTime(tVol, now, 0.04);
    } else {
      this.nodes.turboGain.gain.setTargetAtTime(0, now, 0.05);
    }

    // Electric motor + inverter whine (ION-4 & VOLT-R HYBRID)
    if (sp.evWhineGain > 0 && !state.engineShutdown) {
      const speedNorm = Math.min(1, state.speedKmh / 320);
      const motorHz = 180 + speedNorm * 1450 + Math.abs(state.electricTorqueNm) * 0.12;
      this.nodes.evOsc.frequency.setTargetAtTime(motorHz, now, 0.03);
      this.nodes.evInverter.frequency.setTargetAtTime((sp.evInverterFreq || 2000) + speedNorm * 650, now, 0.04);
      const evVol = (0.02 + speedNorm * 0.10 + (state.regenPowerKw > 10 ? 0.05 : 0)) * sp.evWhineGain * this.volumes.ev;
      this.nodes.evGain.gain.setTargetAtTime(evVol, now, 0.04);
    } else {
      this.nodes.evGain.gain.setTargetAtTime(0, now, 0.05);
    }

    // Wind & tyre road noise
    const speedFrac = Math.min(1, state.speedKmh / 350);
    const slipNoise = Math.min(1, Math.abs(state.lateralG) * 0.5);
    this.nodes.windFilter.frequency.setTargetAtTime(320 + speedFrac * 1400 + slipNoise * 600, now, 0.05);
    this.nodes.windGain.gain.setTargetAtTime((speedFrac * 0.12 + slipNoise * 0.08) * this.volumes.environment, now, 0.05);
  }
}
