import { TYRE_COMPOUNDS } from '../vehicles/VehicleConfiguration.js';

// Coherent Simplified Tyre-Force Model (longitudinal/lateral slip, load, temp, wear)
export class TyreModel {
  static computeCornerForces(axleLoadN, slipLong, slipLat, tempC, wearPct, compoundKey = 'semi-slick') {
    const compound = TYRE_COMPOUNDS[compoundKey] || TYRE_COMPOUNDS['semi-slick'];
    const perTyreLoad = Math.max(200, axleLoadN * 0.5);

    // Load sensitivity per tyre (~3500 N nominal hypercar corner load)
    const loadRatio = perTyreLoad / 3500;
    const loadSensitivity = Math.max(0.84, 1.05 - 0.08 * loadRatio);

    // Temperature window bell curve (cold tyres retain 90% grip, warm tyres 100%)
    const tempDelta = Math.abs(tempC - compound.optimalTempC);
    const tempFactor = Math.max(0.90, 1.0 - (tempDelta / 220));

    // Wear factor
    const wearFactor = 0.72 + 0.28 * (wearPct / 100);

    const muPeak = 1.42 * compound.gripMult * loadSensitivity * tempFactor * wearFactor;
    const maxForce = axleLoadN * muPeak;

    // Simplified Magic-Formula-like saturation curve: F = mu * N * sin(C * atan(B * slip))
    const combinedSlip = Math.hypot(slipLong * 1.1, slipLat);
    if (combinedSlip < 1e-4) {
      return { fx: 0, fy: 0, muPeak, saturation: 0 };
    }

    const B = 8.5;
    const C = 1.45;
    const normForce = Math.sin(C * Math.atan(B * combinedSlip));
    const totalForce = maxForce * Math.min(1.05, normForce);

    const fx = totalForce * (slipLong / combinedSlip);
    const fy = totalForce * (slipLat / combinedSlip);

    return {
      fx,
      fy,
      muPeak,
      saturation: Math.min(1, combinedSlip / 0.25)
    };
  }
}
