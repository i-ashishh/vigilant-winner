# Testing Strategy

1. **Automated Simulation Verification (`tests/run-tests.mjs`)**:
   - Exercises all 6 vehicles through 5-second full-throttle runs, verifying distinct acceleration, turbo spooling, EV battery discharge, 9-stage progressive failure, Repair Workshop recovery, and Proving Ground 1/4-mile timing.
2. **Static & Bundle Validation (`check_web_app.py`)**:
   - Verifies zero syntax errors, dead handlers, duplicate IDs, or blocked APIs in the standalone HTML deliverable.
3. **Headless Browser Verification (Chromium + Selenium)**:
   - Verifies zero runtime console errors across desktop (`1280x800`) and mobile (`390x844`) viewports, environment switching, and vehicle selection.
