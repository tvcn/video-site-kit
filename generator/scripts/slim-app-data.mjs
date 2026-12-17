// V4-07: keep only bindings referenced by the app core and apply count/copy fixes.
// Run: node generator/scripts/slim-app-data.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const file = 'app/tvcn-ui-v2-data.js';
const source = fs.readFileSync(file, 'utf8');
const core = fs.readFileSync('app/tvcn-ui-v2-core.js', 'utf8');
const names = [...source.matchAll(/^const ([A-Za-z0-9_]+)\s*=/gm)].map((m) => m[1]);
const ctx = {};
vm.createContext(ctx);
vm.runInContext(source + '\n;globalThis.__all={' + names.join(',') + '};', ctx);
const all = ctx.__all;

function walk(v, fn) {
  if (typeof v === 'string') return fn(v);
  if (Array.isArray(v)) return v.map((x) => walk(x, fn));
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) v[k] = walk(v[k], fn);
  }
  return v;
}
const fix = (s) => s
  .replaceAll('9 条路径', '20 条路径')
  .replaceAll('9 PATHS', '20 PATHS')
  .replaceAll('9 paths', '20 paths')
  .replaceAll('Nine learning paths', 'Twenty learning paths');

const kept = [];
for (const n of names) {
  const refs = (core.match(new RegExp('\\b' + n + '\\b', 'g')) || []).length;
  if (!refs) continue;
  let value = all[n];
  if (n === 'COPY') {
    value.zh.pathsKicker = '20 PATHS';
    value.en.pathsKicker = '20 PATHS';
    value.zh.pagePathsTitle = '20 条路径 · TVCN';
    value.en.pagePathsTitle = '20 paths · TVCN';
    value.zh.articlesLead = '{n} 对双语稿与 AI 专题，覆盖故事、拍摄、后期、AI、动画、片型、工具和影像史。先看结构，再看写法；配图含 TVCN 原创图解与授权实拍，逐张标注来源。';
    value.en.articlesLead = '{n} bilingual guides and AI field notes across story, shooting, post, AI, animation, formats, tools and history. Read the structure first; diagrams are original TVCN work and licensed photos are credited.';
    value.zh.heroArtTag = 'TVCN 原创视觉 · 01—09';
    value.en.heroArtTag = 'Original TVCN visual · 01—09';
    value.zh.heroArtCaption = '从想法到交付，先走一条能完成的路。';
    value.en.heroArtCaption = 'From idea to delivery, take a route that can finish.';
  }
  value = walk(value, fix);
  kept.push(`const ${n} = ${JSON.stringify(value)};`);
}
fs.writeFileSync(file, '// V4 slim data: generated from the original catalog, keeping only core-referenced bindings.\n' + kept.join('\n') + '\n', 'utf8');
console.log(`slim data: ${names.length} -> ${kept.length} bindings, ${source.length} -> ${fs.statSync(file).size} bytes`);
