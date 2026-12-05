import fs from 'fs';
import path from 'path';

const s = fs.readFileSync(new URL('./DqsoFrtL2.js', import.meta.url), 'utf8');
const start = s.indexOf('$e=Object.assign({');
const end = s.indexOf('}),et=Object.fromEntries');
const block = s.slice(start + '$e=Object.assign({'.length, end + 1);

const re = /"\.\/glyphs\/([^"]+\.svg)":`([\s\S]*?)`/g;
const ids = new Set([
  'claude', 'grok', 'node', 'terminal', 'docker', 'terraform', 'vercel', 'zig',
  'github', 'gitlab', 'kube', 'codex', 'neovim',
]);

const outDir = new URL('../public/glyphs/', import.meta.url);
fs.mkdirSync(outDir, { recursive: true });

let count = 0;
for (const m of block.matchAll(re)) {
  const file = m[1];
  const id = file.replace('.svg', '');
  if (!ids.has(id)) continue;
  fs.writeFileSync(path.join(outDir.pathname.replace(/^\/([A-Z]:)/, '$1'), file), m[2].trim());
  count++;
}
console.log('wrote', count, 'glyphs to public/glyphs/');