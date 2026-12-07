# Test Report — APEX FORGE // HYPERCAR TEST LAB

## 1. Automated Simulation Suite (`node tests/run-tests.mjs`)
- **AURORA V12**: 5s WOT acceleration, progressive NA V12 curve, zero boost verified.
- **TEMPEST TT**: 5s WOT acceleration, twin-turbo spool & boost pressure verified.
- **VOLT-R HYBRID**: 5s WOT acceleration, combined ICE + tri-motor output verified.
- **TITAN W16**: 5s WOT acceleration, quad-turbo torque & high thermal load verified.
- **SCARAB GT10**: 5s WOT acceleration, 10,000 RPM V10 track dynamics verified.
- **ION-4**: 5s WOT acceleration, quad-motor EV delivery, battery SoC consumption, and 1/4-mile Proving Ground timing verified.
- **Failure & Repair**: 9-stage progressive failure triggered via sustained over-revving and restored to Stage 1 / 100% health via `DamageSystem.repairAll`.

## 2. Static & Browser Verification
- `check_web_app.py` passed with `OK: no issues found.`
- Headless Chromium / Selenium desktop and mobile viewport checks executed; see final session summary for exact runtime results.
- **Untested in Offline Sandbox**: `npm install` / `vite build` (requires outbound internet access; configured with `base: './'` for GitHub Pages).
