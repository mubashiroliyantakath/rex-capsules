import fs from 'fs';
const s = fs.readFileSync('node_modules/@react-three/drei/core/MeshTransmissionMaterial.js', 'utf8');
const start = s.indexOf('class MeshTransmissionMaterialImpl');
const end = s.indexOf('const MeshTransmissionMaterial', start);
let body = s.slice(start, end);
body = `import * as THREE from 'three';\n\nexport ${body}`;
body = body.replaceAll('MeshTransmissionMaterialImpl', 'MeshTransmissionMaterial');
fs.writeFileSync('src/mesh-transmission-material.js', body);