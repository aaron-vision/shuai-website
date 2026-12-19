import { getAllEssays } from '../lib/content.js';
import { CORE_PAGES, essayPath, pagePath } from '../lib/routes.js';
import { withBase } from '../lib/url.js';

export function GET({ site }) {
  const origin = site ?? new URL('https://aaron-vision.github.io');
  const paths = new Set();
  for (const page of CORE_PAGES) {
    paths.add(pagePath(page, 'zh'));
    paths.add(pagePath(page, 'en'));
  }
  for (const essay of getAllEssays()) {
    paths.add(essayPath(essay.slug, 'zh', true));
    if (essay.hasEn) paths.add(essayPath(essay.slug, 'en', true));
  }
  const urls = [...paths]
    .map((path) => `  <url><loc>${new URL(withBase(path), origin).href}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
