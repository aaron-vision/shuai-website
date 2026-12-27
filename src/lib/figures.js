// 将已登记随笔插图的 SVG 内嵌到详情页，让图形继承主题变量并可放大预览。
import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_PUBLIC_FILES } from '../../scripts/lib/assets.mjs';

const figurePattern = /<p><a href="([^"]+)"><img src="([^"]+)" alt="([^"]*)"><\/a><\/p>/g;
const unsafeSvg = /<script\b|<foreignObject\b|<style\b|<iframe\b|<object\b|<embed\b|<!DOCTYPE|<!ENTITY|\son[a-z]+\s*=|\b(?:href|src)\s*=\s*["'](?:https?:|data:|javascript:|file:)/i;

function decodeEntities(value) {
  return value
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&');
}

function escapeAttr(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function readPublicSvg(publicDir, url) {
  const raw = url.split(/[?#]/)[0];
  if (!/^(?:\.\.\/)+(?=[a-zA-Z0-9_./-]+$)/.test(raw) || raw.includes('\\')) return null;
  const rel = raw.replace(/^(?:\.\.\/)+/, '');
  if (!rel.endsWith('.svg') || !ALLOWED_PUBLIC_FILES.has(rel)) return null;
  const full = path.resolve(publicDir, rel);
  const root = path.resolve(publicDir) + path.sep;
  if (!full.startsWith(root)) return null;
  const svg = fs.readFileSync(full, 'utf8').trim();
  if (!/^<svg\b[^>]*>/.test(svg) || !/<\/svg>$/.test(svg) || unsafeSvg.test(svg)) {
    throw new Error(`插图 SVG 不安全或格式不符：${rel}`);
  }
  return svg;
}

export function inlineEssayFigures(html, { publicDir = path.resolve(process.cwd(), 'public'), lang = 'zh' } = {}) {
  return html.replace(figurePattern, (match, href, src, alt) => {
    if (href !== src) return match;
    const svg = readPublicSvg(publicDir, src);
    if (!svg) return match;
    const altText = decodeEntities(alt);
    const label = lang === 'en' ? `Enlarge illustration: ${altText}` : `放大插图：${altText}`;
    return `<figure class="essay-art"><a class="essay-art-open" href="${escapeAttr(href)}" aria-label="${escapeAttr(label)}">${svg}</a></figure>`;
  });
}
