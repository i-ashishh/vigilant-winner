# APEX FORGE // HYPERCAR TEST LAB

**ENGINEERED TO THE LIMIT.**

An interactive Three.js hypercar engineering and driving laboratory featuring six original prototype vehicles, custom vehicle dynamics, engine simulation, dyno testing, real-time telemetry, progressive mechanical failure & repair, GLB model export, and procedural Web Audio sound design.

## Six Original Hypercar Prototypes

| # | Vehicle | Powertrain | Drivetrain | Target Output | Target Redline |
|---|---|---|---|---|---|
| 01 | **AURORA V12** | 6.5L NA 60° V12 | RWD · 7-Speed DCT | ~880 hp / 780 Nm | 9,500 RPM |
| 02 | **TEMPEST TT** | 4.0L Twin-Turbo V8 | AWD · 8-Speed DCT | ~1,100 hp / 1,150 Nm | 7,800 RPM |
| 03 | **VOLT-R HYBRID** | TT V8 + 3 Electric Motors | AWD · 8-Speed Hybrid | ~1,450 hp / 1,700 Nm | 8,200 RPM |
| 04 | **TITAN W16** | 8.0L Quad-Turbo W16 | AWD · 8-Speed DCT | ~1,500 hp / 1,600 Nm | 7,200 RPM |
| 05 | **SCARAB GT10** | 5.2L NA V10 | RWD · 6-Speed Seq. | ~950 hp / 650 Nm | 10,000 RPM |
| 06 | **ION-4** | 4 Wheel-Hub E-Motors | AWD · Direct Reduction | ~1,600 hp / 2,000 Nm | 19,500 RPM |

*Note: All numerical specifications are illustrative simulation targets, not real-world certified performance figures.*

## Environments

- **Garage**: 3D configuration studio with visual customisation (paint, metallic/matte/gloss/carbon finishes, aero kits, caliper colours), inspection camera presets, lighting modes, screenshot capture, and independent `.glb` export via `GLTFExporter`.
- **Engine Lab**: Interactive 3D powertrain inspection with animated pistons/crankshaft/turbos/rotors, exploded view, cutaway, X-ray mode, and click-to-inspect component telemetry.
- **Dyno Test**: Real-time dynamometer with live Chart.js HP/Torque/RPM curves and 5 test modes (`Standard`, `Full-Throttle`, `Redline Stress`, `Thermal Endurance`, `RPM Sweep`).
- **Drive Sim**: Closed virtual circuit with fixed-timestep vehicle dynamics, 5 camera modes (`Chase`, `Close`, `Hood`, `Cockpit`, `Cinematic`), ABS/TC/ESC/Launch Control, desktop keyboard & mobile touch controls.
- **Proving Ground**: Dedicated 1/4-mile drag strip, high-speed runway, braking zone, skid pad, and handling circuit with real-time timing and telemetry replay.
- **Tuning & Performance Data**: Full simulation tuning with 5 presets (`COMFORT`–`EXTREME`), CSV telemetry export, 9-stage progressive failure diagnostics, and Repair Workshop.

## Development & Build

```bash
npm install
npm run dev
npm run build
npm test
```

See `GITHUB_SETUP.md` for GitHub Pages deployment (`base: './'` is pre-configured in `vite.config.js`), and `docs/` for architecture, physics assumptions, powertrain models, sound design, and testing documentation.
