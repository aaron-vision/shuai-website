#!/usr/bin/env node
// 公开资源白名单校验；由 validate 与 build 前的 prebuild 执行，拦截多余素材进入部署。
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { ALLOWED_PUBLIC_FILES, PUBLIC_ASSET_MANIFEST } from './lib/assets.mjs';

const repoRoot = process.cwd();
const publicDir = path.resolve(repoRoot, 'public');
const errors = [];

function walk(dir, base = dir) {
  const result = [];
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).split(path.sep).join('/');
    if (entry.isSymbolicLink()) errors.push(`public/ 中不允许符号链接：${rel}`);
    else if (entry.isDirectory()) result.push(...walk(full, base));
    else if (entry.isFile()) result.push(rel);
  }
  return result.sort();
}

const actual = walk(publicDir);
for (const file of actual) {
  if (!ALLOWED_PUBLIC_FILES.has(file)) errors.push(`public/${file}: 未在资源清单中登记，禁止部署`);
}
for (const [file, purpose] of Object.entries(PUBLIC_ASSET_MANIFEST)) {
  const full = path.join(publicDir, file);
  if (!fs.existsSync(full)) errors.push(`缺少清单登记的公开资源：public/${file}（${purpose}）`);
  else if (fs.statSync(full).size === 0) errors.push(`公开资源为空文件：public/${file}`);
}

// 关于我头像路径必须与清单中的正式头像一致。
const aboutFile = path.join(repoRoot, 'content/固定内容/页面/关于我.md');
if (!fs.existsSync(aboutFile)) errors.push('找不到关于我内容，无法核对头像路径');
else {
  const portrait = matter(fs.readFileSync(aboutFile, 'utf8')).data.portrait;
  if (!ALLOWED_PUBLIC_FILES.has(String(portrait))) errors.push(`关于我头像未在资源清单中：${portrait}`);
}

if (errors.length) {
  console.error('公开资源校验未通过：');
  for (const message of [...new Set(errors)]) console.error('  ✗', message);
  process.exit(1);
}
console.log(`公开资源校验通过：${actual.length} 个文件，均在白名单内。`);
