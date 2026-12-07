import * as THREE from 'three';

// Engine Damage Smoke/Steam Particle System & Cinematic Breakdown Visuals
export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    const geo = new THREE.SphereGeometry(0.14, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd4d4d8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });

    this.group = new THREE.Group();
    this.group.name = 'ParticleEffects';
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.visible = false;
      this.group.add(m);
      this.particles.push({
        mesh: m,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0
      });
    }
    this.scene.add(this.group);
    this._spawnTimer = 0;
  }

  update(state, vehicleWorldPos, dt) {
    this._spawnTimer += dt;
    if (state.smokeIntensity > 0.05 && this._spawnTimer > (0.14 - state.smokeIntensity * 0.09)) {
      this._spawnTimer = 0;
      const p = this.particles.find((item) => item.life <= 0);
      if (p) {
        p.life = 1.0;
        p.maxLife = 1.0 + Math.random() * 0.6;
        p.mesh.position.set(
          vehicleWorldPos.x + (Math.random() - 0.5) * 0.4,
          vehicleWorldPos.y + 0.65,
          vehicleWorldPos.z + (Math.random() - 0.5) * 0.5
        );
        p.vx = (Math.random() - 0.5) * 0.6;
        p.vy = 1.2 + Math.random() * 1.1;
        p.vz = (Math.random() - 0.5) * 0.6;
        p.mesh.scale.setScalar(0.5 + state.smokeIntensity * 0.8);
        p.mesh.material.color.setHex(state.failureStage >= 8 ? 0x3f3f46 : 0xe4e4e7);
        p.mesh.visible = true;
      }
    }

    for (const p of this.particles) {
      if (p.life > 0) {
        p.life -= dt / p.maxLife;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.addScalar(dt * 1.4);
        p.mesh.material.opacity = Math.max(0, p.life * 0.48);
        if (p.life <= 0) p.mesh.visible = false;
      }
    }
  }
}
