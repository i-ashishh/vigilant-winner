import { auroraV12 } from './vehicles/auroraV12.js';
import { tempestTT } from './vehicles/tempestTT.js';
import { voltR } from './vehicles/voltR.js';
import { titanW16 } from './vehicles/titanW16.js';
import { scarabGT10 } from './vehicles/scarabGT10.js';
import { ion4 } from './vehicles/ion4.js';

export const VEHICLE_LIST = [
  auroraV12,
  tempestTT,
  voltR,
  titanW16,
  scarabGT10,
  ion4
];

export class VehicleRegistry {
  constructor() {
    this.vehicles = new Map();
    for (const v of VEHICLE_LIST) {
      this.vehicles.set(v.id, v);
    }
  }

  getAll() {
    return VEHICLE_LIST;
  }

  getById(id) {
    return this.vehicles.get(id) || VEHICLE_LIST[0];
  }
}
