# Changelog

## [1.0.0] - 2026-11-28
### Added
- Complete modular Three.js + Vite architecture (`src/core`, `src/vehicles`, `src/powertrain`, `src/physics`, `src/simulation`, `src/audio`, `src/rendering`, `src/environments`, `src/ui`, `src/export`).
- Six original hypercar prototypes (`AURORA V12`, `TEMPEST TT`, `VOLT-R HYBRID`, `TITAN W16`, `SCARAB GT10`, `ION-4`) with distinct procedural 3D geometry, powertrain physics, thermal envelopes, and Web Audio synthesis.
- Five connected 3D simulation environments (`Garage`, `Engine Lab`, `Dyno Test`, `Drive Sim`, `Proving Ground`) plus `Tuning` and `Performance Data` overlays.
- 9-stage progressive mechanical failure system with smoke/vibration effects and Repair Workshop recovery.
- Independent `.glb` model export via `GLTFExporter` and downloadable CSV telemetry.
- Desktop keyboard + mobile touch controls and `LOW`–`ULTRA` quality presets.
