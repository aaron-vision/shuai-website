// 中英文静态路由的唯一来源。中文保留原有 .html 地址，英文放在 /en/ 下。
export const PAGE_FILES = Object.freeze({
  home: 'index.html',
  research: 'research.html',
  publications: 'publications.html',
  writing: 'writing.html',
  about: 'about.html',
});

export const CORE_PAGES = Object.keys(PAGE_FILES);
export const otherLang = (lang) => (lang === 'en' ? 'zh' : 'en');
export const langAttr = (lang) => (lang === 'en' ? 'en' : 'zh-CN');

export function pagePath(page, lang = 'zh') {
  const file = PAGE_FILES[page];
  if (!file) throw new Error(`Unknown page route: ${page}`);
  const prefix = lang === 'en' ? 'en/' : '';
  if (page === 'home') return prefix;
  return `${prefix}${file}`;
}

export function essayPath(slug, lang = 'zh', hasTranslation = true) {
  if (lang === 'en' && !hasTranslation) return `writing/${slug}.html`;
  return lang === 'en' ? `en/writing/${slug}.html` : `writing/${slug}.html`;
}

export function writingListPath(lang = 'zh') {
  return pagePath('writing', lang);
}

export function essaySwitchPath(essay, lang = 'zh') {
  if (lang === 'zh') return essay.hasEn ? essayPath(essay.slug, 'en', true) : writingListPath('en');
  return essayPath(essay.slug, 'zh', true);
}
