import * as THREE from 'three';

// Sculpted Procedural 3D Hypercar Builder (Extruded profiles, aero wings, diffusers, wheels, brakes, cockpit)
// Produces distinct silhouettes for all 6 vehicles with named independent meshes for GLB export & animation.
export class VehicleBuilder {
  static build(spec, config) {
    const root = new THREE.Group();
    root.name = `Vehicle_${spec.id}`;

    const dim = spec.dimensions;
    const style = spec.bodyStyle;
    const vis = config.visual;

    const bodyMat = this.createBodyMaterial(vis);
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.34,
      metalness: 0.45,
      name: 'CarbonFibre'
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72,
      name: 'CanopyGlass'
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.accentColor),
      roughness: 0.25,
      metalness: 0.7,
      name: 'AccentTrim'
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: vis.lightMode === 'track-strobe' ? 0x38bdf8 : 0xe0f2fe,
      emissiveIntensity: vis.lightMode === 'full' ? 2.4 : 1.3,
      roughness: 0.1,
      name: 'Headlights'
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xff1e1e,
      emissive: 0xdc2626,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      name: 'Taillights'
    });

    const chassisGroup = new THREE.Group();
    chassisGroup.name = 'ChassisBody';
    root.add(chassisGroup);

    // 1. Sculpted Main Body Profile (Extruded 2D aerodynamic side silhouette)
    const halfL = dim.length * 0.5;
    const halfW = dim.width * 0.5;
    const bodyShape = new THREE.Shape();
    const noseY = dim.groundClearance + 0.06;
    const beltY = dim.groundClearance + style.noseDrop + 0.28;
    const roofY = dim.height;

    bodyShape.moveTo(-halfL, noseY); // Front splitter tip
    bodyShape.quadraticCurveTo(-halfL * 0.85, noseY + style.noseDrop, -halfL * 0.38, beltY);
    bodyShape.quadraticCurveTo(style.cabinOffsetZ, roofY + 0.04, halfL * 0.28 + style.cabinOffsetZ, beltY + 0.04);
    bodyShape.lineTo(halfL * 0.92, beltY - style.rearDeckSlope);
    bodyShape.lineTo(halfL, noseY + 0.18);
    bodyShape.lineTo(halfL * 0.94, dim.groundClearance);
    bodyShape.lineTo(-halfL * 0.96, dim.groundClearance);
    bodyShape.closePath();

    const bodyWidth = dim.width * 0.78;
    const extrudeSettings = {
      depth: bodyWidth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 16
    };
    const mainBodyGeo = new THREE.ExtrudeGeometry(bodyShape, extrudeSettings);
    mainBodyGeo.translate(0, 0, -bodyWidth * 0.5);
    mainBodyGeo.rotateY(-Math.PI * 0.5); // Align length along Z (-Z front, +Z rear)
    const mainBodyMesh = new THREE.Mesh(mainBodyGeo, bodyMat);
    mainBodyMesh.name = 'SculptedMonocoque';
    mainBodyMesh.castShadow = true;
    mainBodyMesh.receiveShadow = true;
    chassisGroup.add(mainBodyMesh);

    // 2. Flared Front & Rear Fenders
    const fenderGeo = new THREE.CylinderGeometry(dim.wheelRadiusRear * 1.15, dim.wheelRadiusRear * 1.22, 0.38, 18, 1, false, 0, Math.PI);
    fenderGeo.rotateZ(Math.PI * 0.5);
    const zFront = -dim.wheelbase * 0.5;
    const zRear = dim.wheelbase * 0.5;
    const fenderPositions = [
      [-halfW * 0.82, dim.wheelRadiusFront * 0.95, zFront],
      [halfW * 0.82, dim.wheelRadiusFront * 0.95, zFront],
      [-halfW * 0.85, dim.wheelRadiusRear * 0.98, zRear],
      [halfW * 0.85, dim.wheelRadiusRear * 0.98, zRear]
    ];
    fenderPositions.forEach((pos, idx) => {
      const f = new THREE.Mesh(fenderGeo, bodyMat);
      f.name = `Fender_${idx}`;
      f.position.set(pos[0], pos[1], pos[2]);
      f.scale.set(0.85, 0.72, 1.15);
      f.castShadow = true;
      chassisGroup.add(f);
    });

    // 3. Teardrop Glass Canopy & Roof
    const canopyShape = new THREE.Shape();
    const cabHalf = style.cabinLength * 0.5;
    canopyShape.moveTo(-cabHalf, 0);
    canopyShape.quadraticCurveTo(-cabHalf * 0.35, 0.34, cabHalf * 0.25, 0.30);
    canopyShape.quadraticCurveTo(cabHalf * 0.85, 0.14, cabHalf, 0);
    canopyShape.closePath();

    const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
      depth: style.cabinWidth,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 3
    });
    canopyGeo.translate(0, 0, -style.cabinWidth * 0.5);
    canopyGeo.rotateY(-Math.PI * 0.5);
    const canopyMesh = new THREE.Mesh(canopyGeo, glassMat);
    canopyMesh.name = 'CanopyGlass';
    canopyMesh.position.set(0, beltY - 0.06, style.cabinOffsetZ);
    chassisGroup.add(canopyMesh);

    // 4. Detailed Cockpit Interior (Dashboard, Steering Wheel, Seats, Console)
    const interior = new THREE.Group();
    interior.name = 'CockpitInterior';
    const seatGeo = new THREE.BoxGeometry(0.36, 0.36, 0.42);
    [-0.28, 0.28].forEach((sx, i) => {
      const seat = new THREE.Mesh(seatGeo, carbonMat);
      seat.name = `BucketSeat_${i}`;
      seat.position.set(sx, dim.groundClearance + 0.28, style.cabinOffsetZ + 0.1);
      interior.add(seat);
    });
    const dash = new THREE.Mesh(new THREE.BoxGeometry(style.cabinWidth * 0.86, 0.14, 0.32), carbonMat);
    dash.name = 'Dashboard';
    dash.position.set(0, dim.groundClearance + 0.46, style.cabinOffsetZ - 0.45);
    interior.add(dash);

    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 18), accentMat);
    steerWheel.name = 'SteeringWheel';
    steerWheel.position.set(-0.28, dim.groundClearance + 0.50, style.cabinOffsetZ - 0.32);
    steerWheel.rotation.x = -0.35;
    interior.add(steerWheel);
    chassisGroup.add(interior);

    // 5. Front Splitter, Side Skirts & Rear Diffuser
    const splitterMult = vis.aeroKit === 'track' ? 1.35 : vis.aeroKit === 'low-drag' ? 0.75 : 1.0;
    const splitter = new THREE.Mesh(
      new THREE.BoxGeometry(dim.width * 0.96, 0.035, style.splitterSize * 2.2 * splitterMult),
      carbonMat
    );
    splitter.name = 'FrontSplitter';
    splitter.position.set(0, dim.groundClearance + 0.015, -halfL - style.splitterSize * 0.35);
    chassisGroup.add(splitter);

    [-1, 1].forEach((side) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, dim.wheelbase * 0.72), carbonMat);
      skirt.name = side < 0 ? 'SideSkirt_L' : 'SideSkirt_R';
      skirt.position.set(side * (halfW * 0.88), dim.groundClearance + 0.02, 0);
      chassisGroup.add(skirt);

      // Wing mirrors
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.11), carbonMat);
      mirror.name = side < 0 ? 'Mirror_L' : 'Mirror_R';
      mirror.position.set(side * (halfW * 0.82), beltY + 0.06, style.cabinOffsetZ - 0.35);
      chassisGroup.add(mirror);
    });

    // Rear Diffuser + Fins
    const diffuserBase = new THREE.Mesh(new THREE.BoxGeometry(dim.width * 0.82, 0.12, 0.36), carbonMat);
    diffuserBase.name = 'RearDiffuser';
    diffuserBase.position.set(0, dim.groundClearance + 0.06, halfL - 0.10);
    chassisGroup.add(diffuserBase);
    for (let f = 0; f < style.diffuserFins; f++) {
      const fx = ((f / Math.max(1, style.diffuserFins - 1)) - 0.5) * dim.width * 0.72;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.40), carbonMat);
      fin.name = `DiffuserFin_${f}`;
      fin.position.set(fx, dim.groundClearance + 0.07, halfL - 0.08);
      chassisGroup.add(fin);
    }

    // 6. Active Rear Wing Assembly
    const wingGroup = new THREE.Group();
    wingGroup.name = 'RearWingAssembly';
    const wingY = beltY - style.rearDeckSlope + style.wingHeight * (vis.aeroKit === 'track' ? 1.2 : 1.0);
    wingGroup.position.set(0, wingY, halfL - 0.25);

    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(style.wingWidth, 0.035, 0.28), carbonMat);
    wingBlade.name = 'ActiveRearWingBlade';
    wingBlade.castShadow = true;
    wingGroup.add(wingBlade);

    [-0.42, 0.42].forEach((px, i) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.03, style.wingHeight + 0.08, 0.14), carbonMat);
      pylon.name = `WingPylon_${i}`;
      pylon.position.set(px, -style.wingHeight * 0.5, 0.02);
      wingGroup.add(pylon);
    });
    chassisGroup.add(wingGroup);

    // 7. Distinct Headlights, Taillights & Exhausts
    [-0.64, 0.64].forEach((lx, i) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.12), headlightMat);
      hl.name = `Headlight_${i}`;
      hl.position.set(lx, dim.groundClearance + 0.28, -halfL + 0.18);
      hl.rotation.y = i === 0 ? 0.22 : -0.22;
      chassisGroup.add(hl);
    });

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(dim.width * 0.78, 0.04, 0.05), taillightMat);
    tailBar.name = 'TaillightBar';
    tailBar.position.set(0, beltY - style.rearDeckSlope - 0.06, halfL - 0.02);
    chassisGroup.add(tailBar);

    if (style.exhaustLayout !== 'none') {
      const pipeGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 14);
      pipeGeo.rotateX(Math.PI * 0.5);
      const offsets = style.exhaustLayout.includes('quad')
        ? [-0.22, -0.08, 0.08, 0.22]
        : [-0.36, 0.36];
      offsets.forEach((ex, i) => {
        const pipe = new THREE.Mesh(pipeGeo, accentMat);
        pipe.name = `ExhaustOutlet_${i}`;
        pipe.position.set(ex, dim.groundClearance + 0.24, halfL - 0.02);
        chassisGroup.add(pipe);
      });
    }

    // 8. Four Independent Wheel + Brake Assemblies
    const wheels = [];
    const wheelOffsets = [
      { name: 'Wheel_FL', x: -dim.trackFront * 0.5, z: zFront, r: dim.wheelRadiusFront, w: dim.wheelWidthFront },
      { name: 'Wheel_FR', x: dim.trackFront * 0.5, z: zFront, r: dim.wheelRadiusFront, w: dim.wheelWidthFront },
      { name: 'Wheel_RL', x: -dim.trackRear * 0.5, z: zRear, r: dim.wheelRadiusRear, w: dim.wheelWidthRear },
      { name: 'Wheel_RR', x: dim.trackRear * 0.5, z: zRear, r: dim.wheelRadiusRear, w: dim.wheelWidthRear }
    ];

    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.22, name: 'AlloyRim' });
    const tyreMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.86, metalness: 0.05, name: 'TyreRubber' });
    const caliperMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(vis.caliperColor), roughness: 0.3, metalness: 0.5, name: 'BrakeCaliper' });
    const discMat = new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.4, metalness: 0.8, name: 'BrakeDisc' });

    wheelOffsets.forEach((wo, idx) => {
      const steerPivot = new THREE.Group();
      steerPivot.name = `SteerPivot_${idx}`;
      steerPivot.position.set(wo.x, wo.r, wo.z);

      const spinGroup = new THREE.Group();
      spinGroup.name = wo.name;

      const tyreGeo = new THREE.CylinderGeometry(wo.r, wo.r, wo.w, 28);
      tyreGeo.rotateZ(Math.PI * 0.5);
      const tyre = new THREE.Mesh(tyreGeo, tyreMat);
      tyre.castShadow = true;
      spinGroup.add(tyre);

      const rimGeo = new THREE.CylinderGeometry(wo.r * 0.68, wo.r * 0.68, wo.w + 0.01, 20);
      rimGeo.rotateZ(Math.PI * 0.5);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      spinGroup.add(rim);

      // Spokes
      const spokeCount = vis.wheels === 'aero-disc' ? 4 : vis.wheels === 'forged-10spoke' ? 10 : 6;
      for (let s = 0; s < spokeCount; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, wo.r * 1.24, 0.032), rimMat);
        spoke.position.x = wo.x < 0 ? -wo.w * 0.48 : wo.w * 0.48;
        spoke.rotation.x = (s / spokeCount) * Math.PI;
        spinGroup.add(spoke);
      }

      // Brake disc & caliper (non-spinning caliper)
      const discGeo = new THREE.CylinderGeometry(wo.r * 0.54, wo.r * 0.54, 0.03, 20);
      discGeo.rotateZ(Math.PI * 0.5);
      const disc = new THREE.Mesh(discGeo, discMat);
      spinGroup.add(disc);

      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.12), caliperMat);
      caliper.name = `Caliper_${idx}`;
      caliper.position.set(wo.x < 0 ? -0.05 : 0.05, 0.06, -0.10);
      steerPivot.add(caliper);
      steerPivot.add(spinGroup);

      root.add(steerPivot);
      wheels.push({ steerPivot, spinGroup, baseY: wo.r, isFront: idx < 2 });
    });

    return {
      root,
      chassisGroup,
      wingBlade,
      wheels,
      materials: { bodyMat, caliperMat, headlightMat }
    };
  }

  static createBodyMaterial(vis) {
    const base = {
      color: new THREE.Color(vis.paint),
      name: 'BodyPaint'
    };
    if (vis.finish === 'matte') {
      return new THREE.MeshStandardMaterial({ ...base, roughness: 0.72, metalness: 0.18 });
    }
    if (vis.finish === 'carbon') {
      return new THREE.MeshStandardMaterial({ color: 0x1c1c21, roughness: 0.30, metalness: 0.55, name: 'CarbonBody' });
    }
    if (vis.finish === 'gloss') {
      return new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.12, metalness: 0.25, clearcoat: 1.0, clearcoatRoughness: 0.06 });
    }
    // metallic default
    return new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.18, metalness: 0.78, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  }
}
