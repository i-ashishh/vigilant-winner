import * as THREE from 'three';

// Interactive 3D Engine Lab Assembly Builder (Combustion V8/V10/V12/W16, Hybrid, and Quad-EV)
// Supports animated pistons/crankshaft/turbos/rotors, Exploded View, Cutaway, X-Ray, and Component Picking.
export class PowertrainBuilder {
  static build(spec) {
    const root = new THREE.Group();
    root.name = `Powertrain_${spec.id}`;
    const pt = spec.powertrain;
    const parts = []; // { mesh, basePos, explodeOffset, partName, partDesc, category }
    const moving = { pistons: [], turbos: [], rotors: [], crankshaft: null };

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.28 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.8, roughness: 0.35 });
    const evMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, metalness: 0.65, roughness: 0.28, emissive: 0x581c87, emissiveIntensity: 0.35 });
    const battMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.5, roughness: 0.4 });

    const registerPart = (mesh, explodeVec, partName, partDesc, category = 'core') => {
      mesh.userData = { partName, partDesc, category };
      parts.push({
        mesh,
        basePos: mesh.position.clone(),
        explodeOffset: new THREE.Vector3(...explodeVec),
        partName,
        partDesc,
        category
      });
      root.add(mesh);
    };

    if (pt.type === 'quad-ev') {
      // ION-4 Skateboard Battery Pack + 4 Wheel Motors + Reduction Gears + Inverter
      const batt = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 2.5), battMat);
      batt.position.set(0, 0.25, 0);
      registerPart(batt, [0, -0.55, 0], '110 kWh Structural Battery Pack', 'High-discharge 800V lithium-silicon pack with dual-plate liquid cooling.', 'battery');

      const inverter = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.65), copperMat);
      inverter.position.set(0, 0.50, 0);
      registerPart(inverter, [0, 0.65, 0], 'SiC Power Electronics & Inverter', 'Silicon-carbide 4-channel inverter managing up to 1,220 kW discharge.', 'electronics');

      const motorPositions = [
        [-0.85, 0.32, -1.15, 'Front-Left'],
        [0.85, 0.32, -1.15, 'Front-Right'],
        [-0.85, 0.32, 1.15, 'Rear-Left'],
        [0.85, 0.32, 1.15, 'Rear-Right']
      ];
      motorPositions.forEach(([mx, my, mz, label]) => {
        const motorHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.30, 20), evMat);
        motorHousing.rotation.z = Math.PI * 0.5;
        motorHousing.position.set(mx, my, mz);
        registerPart(motorHousing, [Math.sign(mx) * 0.55, 0.2, Math.sign(mz) * 0.3], `${label} Wheel-Hub Motor`, '500 Nm axial-flux permanent magnet motor with independent torque vectoring.', 'motor');

        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 12), metalMat);
        rotor.rotation.z = Math.PI * 0.5;
        rotor.position.set(mx, my, mz);
        root.add(rotor);
        moving.rotors.push(rotor);
      });

      return { root, parts, moving };
    }

    // Combustion Engine Core (V8 / V10 / V12 / W16)
    const cylPerBank = Math.max(4, Math.floor(pt.cylinders / 2));
    const blockLen = 0.26 * cylPerBank;

    const block = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, blockLen), darkMetalMat);
    block.position.set(0, 0.45, 0);
    registerPart(block, [0, -0.35, 0], `${pt.architecture} Engine Block`, 'CNC-machined billet aluminum crankcase with dry-sump lubrication.', 'block');

    const oilSump = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, blockLen * 0.94), copperMat);
    oilSump.position.set(0, 0.18, 0);
    registerPart(oilSump, [0, -0.75, 0], 'Dry-Sump Oil System', `Maintains ${spec.thermal.baseOilPressureBar} bar target oil pressure under high lateral G.`, 'oil');

    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, blockLen * 1.05, 16), metalMat);
    crank.rotation.x = Math.PI * 0.5;
    crank.position.set(0, 0.34, 0);
    root.add(crank);
    moving.crankshaft = crank;

    // Cylinder Banks, Heads, Camshafts, Pistons & Exhaust Headers
    [-1, 1].forEach((bank) => {
      const bankGroup = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, blockLen * 0.96), metalMat);
      bankGroup.position.set(bank * 0.26, 0.72, 0);
      bankGroup.rotation.z = -bank * 0.45;
      registerPart(bankGroup, [bank * 0.65, 0.45, 0], `Cylinder Head Bank (${bank < 0 ? 'Left' : 'Right'})`, 'DOHC 4-valve-per-cylinder head with titanium valves & high-flow ports.', 'head');

      const header = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, blockLen * 0.95, 12), exhaustMat);
      header.rotation.x = Math.PI * 0.5;
      header.position.set(bank * 0.48, 0.58, 0);
      registerPart(header, [bank * 0.95, 0.1, 0], 'Inconel Exhaust Headers', 'Equal-length thin-wall headers tuned for scavenging & thermal durability.', 'exhaust');

      // Animated Pistons
      for (let c = 0; c < Math.min(8, cylPerBank); c++) {
        const z = ((c / Math.max(1, Math.min(8, cylPerBank) - 1)) - 0.5) * (blockLen * 0.78);
        const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 12), metalMat);
        piston.position.set(bank * 0.18, 0.56, z);
        piston.rotation.z = -bank * 0.45;
        root.add(piston);
        moving.pistons.push({ mesh: piston, bank, phase: (c + (bank > 0 ? 0.5 : 0)) * 1.2, baseY: 0.56, baseX: bank * 0.18 });
      }
    });

    // Intake Manifold
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, blockLen * 0.85), copperMat);
    intake.position.set(0, 0.94, 0);
    registerPart(intake, [0, 0.85, 0], 'Carbon Plenum Intake Manifold', 'Resonance-tuned plenum feeding individual velocity stacks and fuel injectors.', 'intake');

    // Turbochargers & Intercoolers (Tempest TT, Volt-R, Titan W16)
    if (pt.turbo) {
      const tCount = pt.turbo.count;
      for (let t = 0; t < tCount; t++) {
        const side = t % 2 === 0 ? -1 : 1;
        const zOff = tCount === 4 ? (t < 2 ? -0.35 : 0.35) : 0.25;
        const turboMesh = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 10, 18), metalMat);
        turboMesh.position.set(side * 0.54, 0.68, zOff);
        registerPart(turboMesh, [side * 1.0, 0.4, zOff * 0.6], `Turbocharger #${t + 1}`, `Variable-geometry unit rated to ${pt.turbo.maxBoostBar} bar boost.`, 'turbo');
        moving.turbos.push(turboMesh);
      }
      const intercooler = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.22, 0.12), metalMat);
      intercooler.position.set(0, 0.62, -blockLen * 0.68);
      registerPart(intercooler, [0, 0.2, -0.75], 'Charge-Air Intercooler', 'Bar-and-plate air-to-liquid heat exchanger reducing intake charge temp.', 'cooling');
    }

    // Hybrid Electric Motors & Battery (VOLT-R HYBRID)
    if (pt.hybrid) {
      const hybMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 18), evMat);
      hybMotor.rotation.x = Math.PI * 0.5;
      hybMotor.position.set(0, 0.45, -blockLen * 0.72);
      registerPart(hybMotor, [0, 0.3, -0.9], 'Tri-Motor Hybrid Drive Unit', '470 hp combined electric torque-fill & regenerative braking system.', 'hybrid');

      const hybBatt = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.55), battMat);
      hybBatt.position.set(0, 0.22, -blockLen * 0.72);
      registerPart(hybBatt, [0, -0.6, -0.6], '8.2 kWh High-Power Hybrid Battery', 'Ultra-high C-rate pack for rapid discharge and 240 kW regen.', 'battery');
    }

    return { root, parts, moving };
  }
}
