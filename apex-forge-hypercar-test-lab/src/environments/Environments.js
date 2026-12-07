import * as THREE from 'three';

// Builds the 3D scenery for each of the 5 connected environments
export class Environments {
  static buildGarage() {
    const group = new THREE.Group();
    group.name = 'Env_Garage';

    // Dark graphite turntable & studio floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.35, metalness: 0.45 })
    );
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    group.add(floor);

    const turntable = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.6, 0.08, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.75 })
    );
    turntable.position.y = 0.04;
    turntable.receiveShadow = true;
    group.add(turntable);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.45, 3.55, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.085;
    group.add(ring);

    // Overhead studio light trusses
    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(8, 0.08, 0.14),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
      );
      bar.position.set(0, 4.8, i * 2.4);
      group.add(bar);
    }
    return group;
  }

  static buildEngineLab() {
    const group = new THREE.Group();
    group.name = 'Env_EngineLab';

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4, metalness: 0.5 })
    );
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    group.add(floor);

    const grid = new THREE.GridHelper(24, 24, 0x334155, 0x1e293b);
    grid.position.y = 0.01;
    group.add(grid);

    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.3, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.25 })
    );
    stand.position.y = 0.07;
    group.add(stand);
    return group;
  }

  static buildDynoLab() {
    const group = new THREE.Group();
    group.name = 'Env_DynoLab';

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 50),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.35 })
    );
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    group.add(floor);

    // Dyno rollers (front & rear)
    const rollerMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.88, roughness: 0.22 });
    [-1.36, 1.36].forEach((zPos) => {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.3, 24), rollerMat);
      roller.rotation.z = Math.PI * 0.5;
      roller.position.set(0, -0.14, zPos);
      group.add(roller);
    });

    // Safety yellow bay borders
    const borderMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
    [-1.6, 1.6].forEach((x) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 6.2), borderMat);
      strip.position.set(x, 0.01, 0);
      group.add(strip);
    });

    // Cooling blower fan unit in front of vehicle
    const blower = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.9, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
    );
    blower.position.set(0, 0.45, -3.4);
    group.add(blower);

    return group;
  }

  static buildDrivingCircuit() {
    const group = new THREE.Group();
    group.name = 'Env_DrivingSim';

    // Ground & Asphalt Track
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 600),
      new THREE.MeshStandardMaterial({ color: 0x14261c, roughness: 0.92 })
    );
    grass.rotation.x = -Math.PI * 0.5;
    grass.receiveShadow = true;
    group.add(grass);

    // Closed oval/road-course asphalt ribbon using Ring/Plane segments
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.78 });
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), trackMat);
    asphalt.rotation.x = -Math.PI * 0.5;
    asphalt.position.y = 0.01;
    asphalt.receiveShadow = true;
    group.add(asphalt);

    // Circuit loop markers & kerbs
    const curbMatRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const curbMatWhite = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const numMarkers = 48;
    for (let i = 0; i < numMarkers; i++) {
      const angle = (i / numMarkers) * Math.PI * 2;
      const rx = 140 + Math.sin(angle * 2) * 28;
      const rz = 165;
      const x = Math.sin(angle) * rx;
      const z = Math.cos(angle) * rz;
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.35, 2.2),
        i % 2 === 0 ? curbMatRed : curbMatWhite
      );
      post.position.set(x, 0.18, z);
      group.add(post);
    }

    // Start/Finish Gantry
    const gantry = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.6, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 })
    );
    gantry.position.set(0, 5.2, 0);
    group.add(gantry);
    [-8, 8].forEach((gx) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      pillar.position.set(gx, 2.6, 0);
      group.add(pillar);
    });

    // Perimeter Barriers
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const wallPositions = [
      [0, 1.2, -245, 490, 2.4, 2],
      [0, 1.2, 245, 490, 2.4, 2],
      [-245, 1.2, 0, 2, 2.4, 490],
      [245, 1.2, 0, 2, 2.4, 490]
    ];
    wallPositions.forEach(([x, y, z, w, h, d]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      wall.position.set(x, y, z);
      group.add(wall);
    });

    return group;
  }

  static buildProvingGround() {
    const group = new THREE.Group();
    group.name = 'Env_ProvingGround';

    const tarmac = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 700),
      new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.8 })
    );
    tarmac.rotation.x = -Math.PI * 0.5;
    tarmac.receiveShadow = true;
    group.add(tarmac);

    // Drag strip & high-speed runway lane lines
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let z = -300; z <= 300; z += 18) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 9), lineMat);
      dash.rotation.x = -Math.PI * 0.5;
      dash.position.set(0, 0.02, z);
      group.add(dash);
    }

    // 402m Quarter-mile finish gantry
    const qmLine = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    qmLine.rotation.x = -Math.PI * 0.5;
    qmLine.position.set(0, 0.025, 402.336);
    group.add(qmLine);

    // Skid pad circle (at x = 80, z = 0)
    const skidRing = new THREE.Mesh(
      new THREE.RingGeometry(28, 30, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    skidRing.rotation.x = -Math.PI * 0.5;
    skidRing.position.set(80, 0.025, 0);
    group.add(skidRing);

    return group;
  }
}
