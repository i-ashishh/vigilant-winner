# Procedural Web Audio Sound Design

`AudioManager.js` uses the browser's Web Audio API with a `DynamicsCompressorNode` master limiter to prevent clipping and respects browser autoplay policies by initializing on the first user gesture:

- **Firing-Order Harmonic Synthesis**: Scales fundamental frequency by `(RPM / 60) * fundamentalMult` (`6.0` for V12, `4.0` for V8, `8.0` for W16, `5.0` for V10) with vehicle-specific lowpass filter cutoffs.
- **Turbo & Wastegate**: Dedicated sine spool oscillator (`1200 Hz + boost * 2400 Hz`) and bandpass-filtered noise burst on wastegate blow-off.
- **EV & Hybrid Whine**: Speed- and torque-modulated motor oscillator + high-frequency SiC inverter tone (`ION-4` has zero combustion exhaust synthesis).
- **Environment & Shifting**: Filtered wind/tyre scrub noise and transient gear-shift thump.
