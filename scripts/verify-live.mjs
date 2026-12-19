#!/usr/bin/env node
// 只读验证已部署网站：HTTP 状态、构建标记、站内页面、公开资源与已下架素材。
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ALLOWED_PUBLIC_FILES } from './lib/assets.mjs';

const args = process.argv.slice(2);
const argValue = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
};
const siteUrl = (argValue('--url') || process.env.SITE_URL || 'https://aaron-vision.github.io/shuai-website/').replace(/\/?$/, '/');
let expected = argValue('--expected') || process.env.GITHUB_SHA || process.env.BUILD_ID || null;
if (!expected) {
  const localIndex = path.resolve(process.cwd(), 'dist/index.html');
  if (fs.existsSync(localIndex)) {
    const match = fs.readFileSync(localIndex, 'utf8').match(/<meta name="site-build" content="([^"]+)"/);
    expected = match ? match[1] : 'local';
  } else expected = 'local';
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function curl(url, { method = 'GET', timeout = 20 } = {}) {
  const binary = process.platform === 'win32' ? 'curl.exe' : '/usr/bin/curl';
  const result = spawnSync(binary, [
    '-sS', '-L', '--compressed', '--http1.1', '-X', method,
    '--connect-timeout', '8', '--max-time', String(timeout),
    '-w', '\n__SHUAI_HTTP__%{http_code}',
    url,
  ], { encoding: 'buffer', maxBuffer: 20000000 });
  if (result.status !== 0) {
    return { networkError: (result.stderr || Buffer.from(String(result.error || 'curl failed'))).toString().trim().slice(0, 220), status: 0, body: '' };
  }
  const marker = Buffer.from('\n__SHUAI_HTTP__');
  const last = result.stdout.lastIndexOf(marker);
  if (last < 0) return { networkError: 'curl 输出缺少 HTTP 状态码', status: 0, body: '' };
  return { status: Number(result.stdout.subarray(last + marker.length).toString().trim()), body: result.stdout.subarray(0, last).toString('utf8') };
}

async function fetchWithRetry(url, { allowStatuses = [200], attempts = 4 } = {}) {
  let last = null;
  for (let i = 0; i < attempts; i++) {
    last = curl(url);
    if (last.networkError) {
      console.error(`  网络错误（第 ${i + 1}/${attempts} 次）：${url} — ${last.networkError}`);
    } else if (allowStatuses.includes(last.status)) return last;
    else console.error(`  状态 ${last.status}（第 ${i + 1}/${attempts} 次）：${url}`);
    if (i < attempts - 1) await sleep(3000);
  }
  return last;
}

const errors = [];
const count = { pages: 0, assets: 0, retired: 0 };
const root = await fetchWithRetry(siteUrl);
if (!root || root.networkError || root.status !== 200) {
  console.error('线上验证中止：首页无法访问');
  process.exit(1);
}
const rootMarker = root.body.match(/<meta name="site-build" content="([^"]+)"/)?.[1];
if (rootMarker !== expected) errors.push(`首页 site-build="${rootMarker}"，期望 "${expected}"（可能部署尚未完成或线上是旧版本）`);

const sitemapUrl = new URL('sitemap.xml', siteUrl).href;
const sitemap = await fetchWithRetry(sitemapUrl);
if (!sitemap || sitemap.networkError || sitemap.status !== 200) errors.push(`sitemap.xml 无法访问：${sitemap?.status || 'network error'}`);
const urls = [];
if (sitemap?.status === 200) {
  for (const match of sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)) urls.push(match[1].replace(/&amp;/g, '&'));
  if (urls.length === 0) errors.push('sitemap.xml 未列出任何页面');
  if (!urls.some((url) => url === siteUrl || url === `${siteUrl}index.html`)) errors.push('sitemap.xml 缺少首页');
  for (const url of urls) if (!url.startsWith(siteUrl)) errors.push(`sitemap 包含当前站点路径之外的地址：${url}`);
}
for (const url of urls) {
  const page = await fetchWithRetry(url);
  if (!page || page.networkError || page.status !== 200) {
    errors.push(`页面无法访问或状态错误：${url} (${page?.status || 'network error'})`);
    continue;
  }
  count.pages++;
  const marker = page.body.match(/<meta name="site-build" content="([^"]+)"/)?.[1];
  if (marker !== expected) errors.push(`${url}: site-build="${marker}"，期望 "${expected}"`);
  if (!page.body.includes('<link rel="canonical"')) errors.push(`${url}: 缺少 canonical`);
}

for (const asset of ALLOWED_PUBLIC_FILES.keys()) {
  const url = new URL(asset, siteUrl).href;
  const response = await fetchWithRetry(url, { attempts: 3 });
  if (!response || response.networkError || response.status !== 200) {
    errors.push(`公开资源状态错误：${asset} (${response?.status || 'network error'})`);
    continue;
  }
  if (response.body.length === 0) errors.push(`公开资源为空：${asset}`);
  if (!asset.endsWith('.webp')) {
    const local = path.resolve(process.cwd(), 'dist', asset);
    if (fs.existsSync(local) && expected !== 'local') {
      const localText = fs.readFileSync(local, 'utf8');
      if (localText !== response.body) errors.push(`线上资源与本地构建不同（可能仍是旧版本）：${asset}`);
    }
  }
  count.assets++;
}

const robotsUrl = new URL('robots.txt', siteUrl).href;
const robots = await fetchWithRetry(robotsUrl, { attempts: 2 });
if (!robots || robots.networkError || robots.status !== 200) errors.push(`robots.txt 状态错误：${robots?.status || 'network error'}`);
else if (!robots.body.includes(`Sitemap: ${sitemapUrl}`)) errors.push('robots.txt 未指向当前 sitemap.xml');

// 迁移前公开的备用肖像不应再随当前 Pages 版本提供。
const retired = [
  'assets/images/portraits/shuai-original.jpg',
  'assets/images/portraits/shuai-hand-drawn-cutout.png',
  'assets/images/portraits/originals/shuai-hand-drawn.png',
  'assets/images/portraits/README.md',
];
for (const asset of retired) {
  const url = new URL(asset, siteUrl).href;
  const response = await fetchWithRetry(url, { allowStatuses: [404, 410], attempts: 3 });
  if (!response || response.networkError || ![404, 410].includes(response.status)) {
    errors.push(`已下架的备用资源仍可访问或状态异常：${asset} (${response?.status || 'network error'})`);
  } else count.retired++;
}

if (errors.length) {
  console.error('线上验证未通过：');
  for (const message of [...new Set(errors)]) console.error('  ✗', message);
  process.exit(1);
}
console.log(`线上验证通过：build=${expected}，页面 ${count.pages}，公开资源 ${count.assets}，已下架备用素材确认 ${count.retired} 项不可访问。`);
