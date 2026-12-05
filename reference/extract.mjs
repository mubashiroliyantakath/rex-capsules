import fs from 'fs';
const s = fs.readFileSync(new URL('./DqsoFrtL2.js', import.meta.url), 'utf8');
const ids = [...s.matchAll(/id:`([^`]+)`/g)].map((x) => x[1]);
const titles = [...s.matchAll(/title:`([^`]+)`/g)].map((x) => x[1]);
const backgrounds = [...s.matchAll(/background:`([^`]+)`/g)].map((x) => x[1]);
const foregrounds = [...s.matchAll(/foreground:`([^`]+)`/g)].map((x) => x[1]);
const unique = {};
for (let i = 0; i < ids.length; i++) {
  if (!unique[ids[i]]) unique[ids[i]] = { id: ids[i], title: titles[i], background: backgrounds[i], foreground: foregrounds[i] };
}
console.log(JSON.stringify(Object.values(unique), null, 2));
console.error('lt', s.match(/lt=\[\[[^\]]+\]\]/)?.[0]?.slice(0, 500));