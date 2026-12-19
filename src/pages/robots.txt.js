import { withBase } from '../lib/url.js';

export function GET({ site }) {
  const origin = site ?? new URL('https://aaron-vision.github.io');
  const sitemap = new URL(withBase('sitemap.xml'), origin).href;
  // GitHub Pages 项目子路径下的 robots.txt 不是域名根目录规则；主要供检查与可发现性参考。
  const body = `User-agent: *\nAllow: /\nSitemap: ${sitemap}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
