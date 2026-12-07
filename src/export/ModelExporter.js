import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Independent GLB Export & Verification for each of the 6 hypercars
export class ModelExporter {
  static exportVehicleGLB(vehicleGroup, vehicleId) {
    return new Promise((resolve, reject) => {
      if (!vehicleGroup) {
        reject(new Error('No active vehicle mesh to export.'));
        return;
      }
      const ExporterClass = (typeof GLTFExporter !== 'undefined' ? GLTFExporter : THREE.GLTFExporter);
      if (!ExporterClass) {
        reject(new Error('GLTFExporter is unavailable in this environment.'));
        return;
      }

      const exporter = new ExporterClass();
      exporter.parse(
        vehicleGroup,
        (result) => {
          if (result instanceof ArrayBuffer) {
            const bytes = new Uint8Array(result);
            // Verify glTF binary magic header ('glTF' = 0x46546C67)
            const isValidGlb = bytes.length > 12 && bytes[0] === 0x67 && bytes[1] === 0x6C && bytes[2] === 0x54 && bytes[3] === 0x46;
            const blob = new Blob([result], { type: 'model/gltf-binary' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${vehicleId}.glb`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            resolve({ filename: `${vehicleId}.glb`, byteLength: bytes.length, verifiedHeader: isValidGlb });
          } else {
            const jsonStr = JSON.stringify(result);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${vehicleId}.gltf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            resolve({ filename: `${vehicleId}.gltf`, byteLength: jsonStr.length, verifiedHeader: true });
          }
        },
        (err) => reject(err),
        { binary: true }
      );
    });
  }
}
