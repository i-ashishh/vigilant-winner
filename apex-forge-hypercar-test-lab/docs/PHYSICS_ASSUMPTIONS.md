# Physics Assumptions & Approximations

**Honest Engineering Disclosure**: APEX FORGE uses a custom real-time game/simulation dynamics solver (`1/60s` fixed timestep in `SimulationClock.js`), not an industrial-grade multi-body finite-element or Pacejka-MF6.2 tyre solver.

1. **Rigid-Body & Suspension (`VehiclePhysics.js`, `Suspension.js`)**:
   - Models longitudinal and lateral weight transfer (`m * a * h_cg / wheelbase` and `m * a_lat * h_cg / track`) to compute dynamic 4-corner vertical loads, suspension compression, pitch, and body roll.
   - Collisions use axis-aligned circuit/proving-ground boundary restitution rather than full mesh-to-mesh rigid-body contact.
2. **Tyre Model (`TyreModel.js`)**:
   - Uses a simplified `sin(C * atan(B * slip))` saturation curve with per-tyre load sensitivity, compound grip multipliers (`sport`, `semi-slick`, `slick`), temperature window, and wear degradation.
3. **Aerodynamics (`Aerodynamics.js`)**:
   - Quadratic drag (`0.5 * rho * Cd * A * v^2`) and downforce (`0.5 * rho * Cl * A * v^2`) split between front and rear axles, modulated by active rear wing airbrake deployment.
4. **Known Limitations**:
   - `vite build` was not executed inside the offline sandbox because `npm install` requires network access; all ES modules were verified via Node.js (`tests/run-tests.mjs`) and bundled into the standalone Canvas application.
