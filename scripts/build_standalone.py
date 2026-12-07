import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
OUT_HTML = ROOT.parent.parent / 'output' / 'apex-forge-hypercar-test-lab.html'

# Dependency-ordered list of modules to inline into the self-contained Canvas HTML
MODULE_ORDER = [
    'core/SimulationClock.js',
    'core/EventManager.js',
    'vehicles/vehicles/auroraV12.js',
    'vehicles/vehicles/tempestTT.js',
    'vehicles/vehicles/voltR.js',
    'vehicles/vehicles/titanW16.js',
    'vehicles/vehicles/scarabGT10.js',
    'vehicles/vehicles/ion4.js',
    'vehicles/VehicleRegistry.js',
    'vehicles/VehicleConfiguration.js',
    'vehicles/VehicleState.js',
    'powertrain/CombustionEngine.js',
    'powertrain/Turbocharger.js',
    'powertrain/ElectricMotor.js',
    'powertrain/HybridController.js',
    'powertrain/Transmission.js',
    'powertrain/PowertrainManager.js',
    'physics/Aerodynamics.js',
    'physics/TyreModel.js',
    'physics/Suspension.js',
    'physics/VehiclePhysics.js',
    'simulation/DamageSystem.js',
    'simulation/VehicleTelemetry.js',
    'simulation/PerformanceCalculator.js',
    'audio/AudioManager.js',
    'vehicles/VehicleBuilder.js',
    'vehicles/PowertrainBuilder.js',
    'export/ModelExporter.js',
    'rendering/Effects.js',
    'environments/Environments.js',
    'rendering/SceneManager.js',
    'core/Application.js',
    'ui/AppUI.js',
    'main.js',
]

def strip_module_syntax(code: str) -> str:
    # Remove ES module import lines and export keywords so all modules share one clean scope
    lines = []
    for line in code.splitlines():
        if re.match(r'^\s*import\s+.*from\s+[\'"].*[\'"];?\s*$', line):
            continue
        line = re.sub(r'^(\s*)export\s+(default\s+)?', r'\1', line)
        lines.append(line)
    return '\n'.join(lines)

def main():
    chunks = []
    for rel in MODULE_ORDER:
        p = SRC / rel
        if not p.exists():
            raise FileNotFoundError(f'Missing module: {p}')
        chunks.append(f'// === {rel} ===\n' + strip_module_syntax(p.read_text(encoding='utf-8')))

    bundle_js = '\n\n'.join(chunks)

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>APEX FORGE // HYPERCAR TEST LAB</title>
  <script src="https://cdn.tailwindcss.com/3.4.17"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
</head>
<body class="bg-slate-950 text-slate-100 overflow-hidden">
  <div id="app"></div>
  <script>
(function() {{
  'use strict';
{bundle_js}
}})();
  </script>
</body>
</html>
"""
    OUT_HTML.parent.mkdir(parents=True, exist_ok=True)
    OUT_HTML.write_text(html, encoding='utf-8')
    print(f'Built standalone Canvas app: {OUT_HTML} ({len(html) / 1024:.1f} KB)')

if __name__ == '__main__':
    main()
