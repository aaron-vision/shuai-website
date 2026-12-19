import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';

const CONTENT_DIR = path.resolve(process.cwd(), 'content');

marked.setOptions({ gfm: true, breaks: false });

function walkMarkdown(dir, base = dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkMarkdown(full, base));
    else if (entry.name.endsWith('.md')) files.push(path.relative(base, full));
  }
  return files;
}

const entries = walkMarkdown(CONTENT_DIR)
  .sort()
  .map((file) => {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8');
    const parsed = matter(raw);
    return { file, data: parsed.data, body: parsed.content.trim() };
  });

const byType = (type) => entries.filter((item) => item.data.type === type);
const oneByType = (type) => {
  const list = byType(type);
  if (list.length !== 1) throw new Error(`Expected exactly one "${type}" content file, found ${list.length}`);
  return list[0];
};

export const html = (markdown = '') => marked.parse(markdown, { async: false });
export const inline = (markdown = '') => marked.parseInline(markdown, { async: false });

function splitBilingual(body, file) {
  const zh = body.match(/^##\s*中文\s*$/m);
  const en = body.match(/^##\s*English\s*$/m);
  if (!zh || !en) throw new Error(`${file}: 需要使用 "## 中文" 和 "## English" 两个小节`);
  const zhStart = zh.index + zh[0].length;
  const enStart = en.index + en[0].length;
  if (zh.index < en.index) {
    return { zh: body.slice(zhStart, en.index).trim(), en: body.slice(enStart).trim() };
  }
  return { zh: body.slice(zhStart).trim(), en: body.slice(enStart, zh.index).trim() };
}

export function getHome() {
  return oneByType('home').data;
}

export function getResearchPage() {
  const data = oneByType('research-index').data;
  const topics = byType('research-topic')
    .sort((a, b) => Number(a.data.order) - Number(b.data.order))
    .map(({ file, data, body }) => {
      const parts = splitBilingual(body, file);
      return {
        ...data,
        index: String(data.index ?? data.order).padStart(2, '0'),
        bodyZh: html(parts.zh),
        bodyEn: html(parts.en),
      };
    });
  const projects = getProjects().filter((project) => project.data.role === 'pi');
  return { data, topics, projects };
}

export function getProjects() {
  return byType('project').sort((a, b) => Number(a.data.order) - Number(b.data.order));
}

const ROLE_EN = {
  第一作者: 'First author',
  共同第一作者: 'Co-first author',
  通讯作者: 'Corresponding author',
  共同通讯作者: 'Co-corresponding author',
  合作作者: 'Co-author',
};

export function getPublicationsPage() {
  const page = oneByType('publications-index').data;
  const groups = byType('publication-group')
    .sort((a, b) => Number(a.data.order) - Number(b.data.order))
    .map(({ body, data }, groupIndex) => {
      let section = null;
      const primary = [];
      const coauthor = [];
      for (const line of body.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (/^##\s*主要作者/.test(trimmed)) { section = primary; continue; }
        if (/^##\s*其他合作/.test(trimmed)) { section = coauthor; continue; }
        if (!trimmed.startsWith('- ') || !section) continue;
        const fields = trimmed.slice(2).split('|').map((part) => part.trim());
        const [year = '', roleZh = '', citation = '', doi = '', flags = '', journal = ''] = fields;
        if (!year || !roleZh || !citation) throw new Error(`${data.slug || 'publication'}: 论文格式应为 year | role | citation | doi | home | journal`);
        const titleMatch = citation.match(/\(\d{4}\)\.\s*(.*?)\.\s*\*/);
        section.push({
          year,
          roleZh,
          roleEn: ROLE_EN[roleZh] || roleZh,
          citation,
          citationHtml: inline(citation),
          title: titleMatch ? titleMatch[1] : citation,
          doi,
          home: flags.split(/\s+/).includes('home'),
          journal,
        });
      }
      return { ...data, index: String(data.order ?? groupIndex + 1).padStart(2, '0'), primary, coauthor };
    });
  const projects = getProjects();
  return {
    page,
    groups,
    projects: {
      pi: projects.filter((p) => p.data.role === 'pi'),
      participant: projects.filter((p) => p.data.role === 'participant'),
    },
  };
}

export function getFeaturedPapers() {
  const { groups } = getPublicationsPage();
  return groups
    .flatMap((group) => [...group.primary, ...group.coauthor])
    .filter((paper) => paper.home)
    .sort((a, b) => Number(b.year) - Number(a.year));
}

function paragraphsHtml(md, max = null) {
  const rendered = html(md);
  if (!max) return rendered;
  const match = rendered.match(/<p>[\s\S]*?<\/p>/g) || [];
  return match.slice(0, max).join('');
}

export function getWritingPage() {
  const page = oneByType('writing-index').data;
  const grouped = new Map();
  for (const item of byType('essay')) {
    const { slug, lang } = item.data;
    if (!slug || !lang) throw new Error(`${item.file}: 随笔需要 slug 和 lang`);
    if (!grouped.has(slug)) grouped.set(slug, { slug });
    grouped.get(slug)[lang] = {
      data: item.data,
      html: html(item.body),
      excerptHtml: paragraphsHtml(item.body, 2),
    };
  }
  const essays = [...grouped.values()]
    .filter((essay) => essay.zh)
    .sort((a, b) => {
      const da = a.zh.data.date || '';
      const db = b.zh.data.date || '';
      if (da !== db) return db.localeCompare(da);
      return Number(a.zh.data.order || 999) - Number(b.zh.data.order || 999);
    })
    .map((essay, index) => ({
      ...essay,
      index: String(essay.zh.data.order || index + 1).padStart(2, '0'),
    }));
  const featured = essays.find((essay) => essay.zh.data.featured_home) || essays[0] || null;
  return { page, essays, featured };
}

export function getAboutPage() {
  const data = oneByType('about').data;
  const works = byType('work').sort((a, b) => Number(a.data.order) - Number(b.data.order)).map((item) => item.data);
  const education = byType('education').sort((a, b) => Number(a.data.order) - Number(b.data.order)).map((item) => item.data);
  return { data, works, education };
}
