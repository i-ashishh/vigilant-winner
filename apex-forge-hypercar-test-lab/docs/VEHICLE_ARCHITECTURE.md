# Vehicle Architecture & Procedural 3D Modelling

- Every vehicle is defined declaratively in `src/vehicles/vehicles/<id>.js` and instantiated into a shared persistent state (`VehicleState.js`) and configuration (`VehicleConfiguration.js`).
- Switching vehicles or environments (`Garage`, `Engine Lab`, `Dyno Test`, `Drive Sim`, `Proving Ground`) preserves upgrades, visual customisation, mechanical health, and failure history.
- `VehicleBuilder.js` constructs each car from sculpted extruded side silhouettes (`THREE.ExtrudeGeometry` with bevels), flared fenders, teardrop glass canopies, cockpit interiors, front splitters, multi-fin diffusers, active rear wings, distinct light signatures, and 4 independent wheel/brake assemblies.
- `ModelExporter.js` exports the active vehicle group to a binary `.glb` file via `GLTFExporter` and verifies the `glTF` binary header (`0x676C5446`).
