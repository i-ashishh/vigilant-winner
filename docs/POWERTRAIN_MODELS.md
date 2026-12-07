# Powertrain & Thermal Failure Models

- **Combustion (`CombustionEngine.js`)**: Piecewise-linear torque curve interpolation scaled by throttle response, engine mapping, rev-limiter cut, misfire stutter, and health degradation.
- **Forced Induction (`Turbocharger.js`)**: First-order lag differential spooling driven by RPM and exhaust load, with wastegate blow-off events on throttle lift or over-boost.
- **Electric & Hybrid (`ElectricMotor.js`, `HybridController.js`)**: Constant-torque-to-base-speed / constant-power-above-base-speed curve for `ION-4` (with zero combustion mechanics) and `EV` / `HYBRID` / `PERFORMANCE` mode coordination + torque fill for `VOLT-R HYBRID`.
- **9-Stage Progressive Failure (`DamageSystem.js`)**: Tracks coolant, oil, intake, exhaust, turbo, transmission, battery, and motor temperatures plus oil pressure, progressing through 9 stages from `Normal Operation` to `Limp Mode` (Stage 6) and `Powertrain Shutdown` (Stage 9).
