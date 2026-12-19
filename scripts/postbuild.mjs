#!/usr/bin/env node
// Astro 的 file 格式会把 en/index.astro 输出为 en.html；额外生成 en/index.html 支持 /en/ 稳定地址。
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.cwd(), 'dist');
const source = path.join(dist, 'en.html');
const targetDir = path.join(dist, 'en');
const target = path.join(targetDir, 'index.html');

if (!fs.existsSync(source)) {
  console.error('postbuild: 找不到 dist/en.html，无法生成 /en/ 首页');
  process.exit(1);
}
fs.mkdirSync(targetDir, { recursive: true });
fs.copyFileSync(source, target);
console.log('postbuild: 已生成 en/index.html（与 en.html 相同）');
