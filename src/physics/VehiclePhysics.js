import { Aerodynamics } from './Aerodynamics.js';
import { Suspension } from './Suspension.js';
import { TyreModel } from './TyreModel.js';
import { Transmission } from '../powertrain/Transmission.js';

// Fixed-timestep Rigid-Body + Custom Vehicle Dynamics Solver + Boundary Collisions
export class VehiclePhysics {
  static step(spec, state, config, dt, bounds = { halfW: 240, halfL: 240 }) {
    const ch = spec.chassis;
    const pt = spec.powertrain;
    const dim = spec.dimensions;

    const aeroForces = Aerodynamics.compute(spec, state, config);
    const cornerLoads = Suspension.computeLoads(spec, state, config, aeroForces, dt);

    const cosH = Math.cos(state.heading);
    const sinH = Math.sin(state.heading);

    // Transform world velocity to local vehicle frame (forward = +Z, right = +X)
    const vForward = state.velX * sinH + state.velZ * cosH;
    const vRight = state.velX * cosH - state.velZ * sinH;
    const speed = Math.hypot(state.velX, state.velZ);

    // Steering angle (speed-sensitive damping so high-speed driving stays controllable)
    const maxSteer = 0.56 / (1 + speed * 0.028);
    const steerAngle = state.steerInput * maxSteer;

    // Drive torque at wheels
    const gearRatio = Transmission.getCurrentRatio(spec, state, config);
    const wheelTorqueTotal = state.totalTorqueNm * gearRatio * pt.clutchEfficiency * state.clutchEngaged;

    // AWD vs RWD distribution
    let frontDriveShare = 0;
    if (pt.drivetrain === 'AWD') {
      frontDriveShare = pt.type === 'quad-ev' ? (config.tuning.evTorqueBiasFront ?? 0.42) : 0.35;
    }
    const rearDriveShare = 1 - frontDriveShare;

    // Brake force with ABS & brake bias
    const maxBrakeTorque = 9200;
    const brakeBiasF = config.tuning.brakeBiasFront ?? 0.58;
    let absCut = 1.0;
    state.absActive = false;
    if (config.tuning.absEnabled && state.brake > 0.7 && speed > 4) {
      absCut = 0.88 + 0.12 * Math.sin(performance.now() * 0.06);
      state.absActive = true;
    }
    const brakeForceF = state.brake * maxBrakeTorque * brakeBiasF * absCut / dim.wheelRadiusFront;
    const brakeForceR = (state.brake * maxBrakeTorque * (1 - brakeBiasF) * absCut + (state.handbrake ? 6500 : 0)) / dim.wheelRadiusRear;

    // Longitudinal drive force per axle
    let driveForceF = (wheelTorqueTotal * frontDriveShare) / dim.wheelRadiusFront;
    let driveForceR = (wheelTorqueTotal * rearDriveShare) / dim.wheelRadiusRear;

    // Traction Control & Launch Control
    state.tcActive = false;
    const avgLoadF = (cornerLoads[0] + cornerLoads[1]);
    const avgLoadR = (cornerLoads[2] + cornerLoads[3]);
    const tcLevel = config.tuning.tcLevel ?? 0.5;
    if (tcLevel > 0.05) {
      const maxTractionR = avgLoadR * 1.38;
      if (Math.abs(driveForceR) > maxTractionR && state.throttle > 0.2) {
        driveForceR = Math.sign(driveForceR) * (maxTractionR + (Math.abs(driveForceR) - maxTractionR) * (1 - tcLevel));
        state.tcActive = true;
      }
    }

    // Compute tyre slip & forces
    const rollingResist = 0.014 * ch.massKg * 9.81 * Math.sign(vForward || 0);
    const slipAngleF = Math.abs(vForward) > 1.0 ? Math.atan2(vRight + state.yawRate * (dim.wheelbase * 0.5), Math.abs(vForward)) - steerAngle * Math.sign(vForward) : 0;
    const slipAngleR = Math.abs(vForward) > 1.0 ? Math.atan2(vRight - state.yawRate * (dim.wheelbase * 0.5), Math.abs(vForward)) : 0;

    const compound = config.tuning.tyreCompound || 'semi-slick';
    const fTyreF = TyreModel.computeCornerForces(avgLoadF, 0.04 * Math.sign(driveForceF), -slipAngleF, state.wheelTempC[0], state.wheelWear[0], compound);
    const fTyreR = TyreModel.computeCornerForces(avgLoadR, 0.04 * Math.sign(driveForceR), -slipAngleR, state.wheelTempC[2], state.wheelWear[2], compound);

    // Clamp longitudinal drive/brake to tyre grip envelope
    const maxLongF = avgLoadF * fTyreF.muPeak;
    const maxLongR = avgLoadR * fTyreR.muPeak * (state.handbrake ? 0.55 : 1.0);
    const netLongF = Math.max(-maxLongF, Math.min(maxLongF, driveForceF - Math.sign(vForward || 1) * brakeForceF));
    const netLongR = Math.max(-maxLongR, Math.min(maxLongR, driveForceR - Math.sign(vForward || 1) * brakeForceR));

    const totalForwardForce = netLongF + netLongR - aeroForces.dragN - rollingResist;
    const totalLateralForce = fTyreF.fy + fTyreR.fy;

    // ESC yaw stabilization
    state.escActive = false;
    let escYawDamping = 0;
    if (config.tuning.escEnabled && Math.abs(slipAngleR) > 0.14 && speed > 10) {
      escYawDamping = -state.yawRate * 18000;
      state.escActive = true;
    }

    // Integrate linear acceleration in local frame
    const accelForward = totalForwardForce / ch.massKg;
    const accelRight = totalLateralForce / ch.massKg;

    state.longitudinalG = accelForward / 9.81;
    state.lateralG = accelRight / 9.81;

    let newVForward = vForward + accelForward * dt;
    let newVRight = vRight + accelRight * dt;

    // Prevent micro-creeping at standstill
    if (Math.abs(newVForward) < 0.06 && state.throttle < 0.02 && (state.brake > 0.05 || state.handbrake)) {
      newVForward = 0;
      newVRight = 0;
    }

    // Yaw moment from front/rear lateral forces + steering kinematics
    const yawMoment = fTyreF.fy * (dim.wheelbase * 0.5) - fTyreR.fy * (dim.wheelbase * 0.5) + escYawDamping;
    const inertiaYaw = ch.massKg * (dim.wheelbase * dim.wheelbase) * 0.36;
    state.yawRate += (yawMoment / inertiaYaw) * dt;
    state.yawRate *= Math.max(0, 1 - dt * 1.4);
    if (Math.abs(newVForward) < 0.25) state.yawRate = 0;

    state.heading += state.yawRate * dt;

    // Transform back to world velocity
    const nCos = Math.cos(state.heading);
    const nSin = Math.sin(state.heading);
    state.velX = newVForward * nSin + newVRight * nCos;
    state.velZ = newVForward * nCos - newVRight * nSin;

    state.position.x += state.velX * dt;
    state.position.z += state.velZ * dt;

    // Boundary collision response
    if (Math.abs(state.position.x) > bounds.halfW) {
      state.position.x = Math.sign(state.position.x) * bounds.halfW;
      state.velX *= -0.45;
      state.velZ *= 0.78;
    }
    if (Math.abs(state.position.z) > bounds.halfL) {
      state.position.z = Math.sign(state.position.z) * bounds.halfL;
      state.velZ *= -0.45;
      state.velX *= 0.78;
    }

    state.speedMs = Math.hypot(state.velX, state.velZ);
    state.speedKmh = state.speedMs * 3.6;
    state.speedMph = state.speedMs * 2.23694;

    // Wheel spin & tyre/brake thermal updates
    for (let i = 0; i < 4; i++) {
      const r = i < 2 ? dim.wheelRadiusFront : dim.wheelRadiusRear;
      state.wheelSpinRad[i] = (state.wheelSpinRad[i] + (newVForward / r) * dt) % (Math.PI * 2);
      const slipMag = i < 2 ? Math.abs(slipAngleF) : Math.abs(slipAngleR);
      state.wheelTempC[i] += ((42 + slipMag * 180 + state.speedKmh * 0.14) - state.wheelTempC[i]) * Math.min(1, dt * 0.25);
      state.wheelWear[i] = Math.max(15, state.wheelWear[i] - slipMag * dt * 0.35);
      const brakeHeat = state.brake > 0.1 ? state.brake * state.speedKmh * 2.2 : 0;
      state.brakeTempC[i] += ((45 + brakeHeat) - state.brakeTempC[i]) * Math.min(1, dt * 0.45);
    }
  }

  static resetPose(state, x = 0, z = 0, heading = 0) {
    state.position.x = x;
    state.position.z = z;
    state.heading = heading;
    state.velX = 0;
    state.velZ = 0;
    state.yawRate = 0;
    state.speedMs = 0;
    state.speedKmh = 0;
    state.speedMph = 0;
    state.longitudinalG = 0;
    state.lateralG = 0;
    state.pitchRad = 0;
    state.rollRad = 0;
  }
}
