import fs from 'fs';
const s = fs.readFileSync(new URL('./DqsoFrtL2.js', import.meta.url), 'utf8');

const slice = (start, len) => s.slice(start, start + len);

console.log('=== St geometry ===');
console.log(slice(s.indexOf('function St('), 2200));

console.log('\n=== Nt table/contact ===');
console.log(slice(s.indexOf('function Nt('), 2800));

console.log('\n=== Shader inject (glass) ===');
const glStart = s.indexOf('vWorldNormal = normalize(mat3(modelMatrix)');
console.log(slice(glStart - 800, 4500));

console.log('\n=== SVG keys sample ===');
const svgBlock = s.match(/\{id:`claude`[\s\S]{0,200}/);
console.log(svgBlock?.[0]);