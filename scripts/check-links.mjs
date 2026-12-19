#!/usr/bin/env node
// 对 dist/ 做静态检查：站内链接和锚点、资源存在、部署白名单和关键分享元信息。
import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_PUBLIC_FILES } from './lib/assets.mjs';

const dist = path.resolve(process.cwd(), 'dist');
const base = `/${(process.env.BASE_PATH || '/shuai-website/').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');
const errors = [];
const warnings = [];

function walk(dir, root = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full).split(path.sep).join('/');
    if (entry.isDirectory()) out.push(...walk(full, root));
    else if (entry.isFile()) out.push(rel);
  }
  return out.sort();
}

if (!fs.existsSync(dist)) {
  console.error('找不到 dist/，请先运行 npm run build');
  process.exit(1);
}

const files = walk(dist);
const fileSet = new Set(files);
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const htmlCache = new Map();
const getHtml = (file) => {
  if (!htmlCache.has(file)) htmlCache.set(file, fs.readFileSync(path.join(dist, file), 'utf8'));
  return htmlCache.get(file);
};
const decode = (value) => value.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"');

function resolveTarget(fromFile, rawUrl) {
  const url = decode(rawUrl.trim());
  if (!url || /^(?:https?:|mailto:|tel:|data:)/i.test(url)) return null;
  if (/^javascript:/i.test(url)) return { error: '禁止 javascript: 链接' };
  let pathname = url;
  let hash = '';
  const hashIndex = url.indexOf('#');
  if (hashIndex >= 0) {
    pathname = url.slice(0, hashIndex);
    hash = url.slice(hashIndex + 1);
  }
  const queryIndex = pathname.indexOf('?');
  if (queryIndex >= 0) pathname = pathname.slice(0, queryIndex);

  if (!pathname) return hash ? { target: fromFile, hash } : null;

  let normalized;
  if (pathname.startsWith(base)) normalized = pathname.slice(base.length);
  else if (pathname.startsWith('/')) return { error: `站内地址不在部署子路径 ${base} 下：${rawUrl}` };
  else normalized = path.posix.join(path.posix.dirname(fromFile), pathname);

  normalized = normalized.replace(/^\/+/, '');
  let target = null;
  if (normalized === '' || normalized.endsWith('/')) target = `${normalized}index.html`;
  else if (fileSet.has(normalized)) target = normalized;
  else if (fileSet.has(`${normalized}.html`)) target = `${normalized}.html`;
  else if (fileSet.has(`${normalized}/index.html`)) target = `${normalized}/index.html`;
  else target = normalized;
  return { target, hash, pathname: target };
}

function checkReference(fromFile, rawUrl, attr) {
  const resolved = resolveTarget(fromFile, rawUrl);
  if (!resolved) return;
  if (resolved.error) {
    errors.push(`${fromFile}: ${attr}="${rawUrl}" ${resolved.error}`);
    return;
  }
  if (!fileSet.has(resolved.target)) {
    errors.push(`${fromFile}: ${attr}="${rawUrl}" 指向不存在的文件 ${resolved.target}`);
    return;
  }
  if (resolved.hash && resolved.target.endsWith('.html')) {
    const targetHtml = getHtml(resolved.target);
    const decodedHash = decodeURIComponent(resolved.hash);
    const idPattern = new RegExp(`\\bid=["']${decodedHash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`);
    if (!idPattern.test(targetHtml)) errors.push(`${fromFile}: ${attr}="${rawUrl}" 锚点 #${decodedHash} 不存在`);
  }
}

let checkedLinks = 0;
for (const file of htmlFiles) {
  const html = getHtml(file);
  if (!/<html[^>]+lang="(?:zh-CN|en)"/.test(html)) errors.push(`${file}: 缺少有效 html lang`);
  if (!/<meta name="site-build" content="[^"]+"/.test(html)) errors.push(`${file}: 缺少 site-build 版本标记`);
  if (!/<link rel="canonical" href="https:\/\/[^"]+"/.test(html)) errors.push(`${file}: 缺少 absolute canonical`);
  if (!/<meta property="og:image" content="https:\/\/[^"]+"/.test(html)) errors.push(`${file}: 缺少 absolute og:image`);
  if (!/<script type="application\/ld\+json">/.test(html)) errors.push(`${file}: 缺少 Person JSON-LD`);
  if (/<script[^>]+type="application\/ld\+json"[^>]*>/.test(html)) {
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    try {
      const json = JSON.parse(match[1]);
      if (json['@type'] !== 'Person') errors.push(`${file}: JSON-LD 不是 Person`);
    } catch {
      errors.push(`${file}: JSON-LD 解析失败`);
    }
  }
  for (const match of html.matchAll(/\b(href|src)="([^"]*)"/g)) {
    checkedLinks++;
    checkReference(file, match[2], match[1]);
  }
}

for (const file of files.filter((name) => name.endsWith('.css'))) {
  const css = fs.readFileSync(path.join(dist, file), 'utf8');
  for (const match of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
    checkedLinks++;
    checkReference(file, match[2], 'css-url');
  }
}

// 部署文件白名单：只允许网站页面/元信息、Astro 生成资源和登记过的公开图片。
for (const file of files) {
  if (file.startsWith('_astro/')) {
    if (!/\.(?:css|js)$/.test(file)) errors.push(`dist/${file}: _astro 中出现非预期文件类型`);
  } else if (file.startsWith('assets/')) {
    if (!ALLOWED_PUBLIC_FILES.has(file)) errors.push(`dist/${file}: 资源未在公开白名单中`);
  } else if (!/^[a-zA-Z0-9_./-]+\.(?:html|xml|txt)$/.test(file) && file !== '.nojekyll') {
    errors.push(`dist/${file}: 非预期部署文件`);
  }
}
const expectedAssets = [...ALLOWED_PUBLIC_FILES].filter((file) => file.startsWith('assets/'));
for (const file of expectedAssets) if (!fileSet.has(file)) errors.push(`dist/${file}: 清单内公开资源未进入构建产物`);
const expectedPages = [
  'index.html', 'research.html', 'publications.html', 'writing.html', 'about.html',
  'en/index.html', 'en/research.html', 'en/publications.html', 'en/writing.html', 'en/about.html',
  'sitemap.xml', 'robots.txt',
];
for (const file of expectedPages) if (!fileSet.has(file)) errors.push(`缺少构建产物：${file}`);
const nonEmptyHtml = htmlFiles.filter((file) => getHtml(file).length < 1000);
if (nonEmptyHtml.length) errors.push(`页面内容异常短：${nonEmptyHtml.join(', ')}`);

if (warnings.length) for (const message of warnings) console.warn('  !', message);
if (errors.length) {
  console.error('站内链接与资源检查未通过：');
  for (const message of [...new Set(errors)]) console.error('  ✗', message);
  process.exit(1);
}
console.log(`站内链接与资源检查通过：${htmlFiles.length} 个 HTML 页面，${checkedLinks} 处本地引用，${files.length} 个部署文件。`);
