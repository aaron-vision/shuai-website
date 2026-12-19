import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import { FOLDER_BY_TYPE, ROLE_EN } from '../../scripts/lib/rules.mjs';

const CONTENT_DIR = path.resolve(process.cwd(), 'content');

marked.setOptions({ gfm: true, breaks: false });

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// 正文只解释 Markdown，原始 HTML 一律转义；标题高亮由受控模板单独处理。
export const html = (markdown = '') => marked.parse(String(markdown).replace(/</g, '&lt;'), { async: false });
export const inline = (markdown = '') => marked.parseInline(String(markdown).replace(/</g, '&lt;'), { async: false });

function walkMarkdown(dir, base = dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`content/ 中不允许符号链接：${entry.name}`);
    if (entry.isDirectory()) files.push(...walkMarkdown(full, base));
    else if (entry.name.endsWith('.md')) files.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return files.sort();
}

function paragraphsHtml(md, max = null) {
  const rendered = html(md);
  if (!max) return rendered;
  const match = rendered.match(/<p>[\s\S]*?<\/p>/g) || [];
  return match.slice(0, max).join('');
}

export function essayDateKey(value, file = '') {
  if (value === '' || value === null || value === undefined) return null;
  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) return value;
  }
  throw new Error(`${file}: date 需为 YYYY-MM-DD 或留空字符串`);
}

function formatJournal(paper) {
  const volume = String(paper.volume ?? '').trim();
  const issue = String(paper.issue ?? '').trim();
  const pages = String(paper.pages ?? '').trim();
  let details = String(paper.journal ?? '').trim();
  if (volume) details += `, ${volume}`;
  if (issue) details += `(${issue})`;
  if (pages) details += `, ${pages}`;
  return details;
}

export function normalizePaper(raw, group = {}) {
  const paper = {
    id: String(raw.id ?? '').trim(),
    year: String(raw.year ?? '').trim(),
    roleZh: String(raw.role ?? '').trim(),
    roleEn: ROLE_EN[raw.role] || String(raw.role ?? '').trim(),
    authors: String(raw.authors ?? '').trim(),
    title: String(raw.title ?? '').trim(),
    journal: String(raw.journal ?? '').trim(),
    volume: String(raw.volume ?? '').trim(),
    issue: String(raw.issue ?? '').trim(),
    pages: String(raw.pages ?? '').trim(),
    doi: String(raw.doi ?? '').trim(),
    featuredHome: raw.featured_home === true,
    featuredOrder: raw.featured_order === undefined ? null : Number(raw.featured_order),
    groupSlug: group.slug || '',
    groupTitleZh: group.title_zh || '',
    groupTitleEn: group.title_en || '',
  };
  const journalText = formatJournal(paper);
  paper.citation = `${paper.authors} (${paper.year}). ${paper.title}. ${journalText}.`.trim();
  const safeAuthors = escapeHtml(paper.authors).replace(
    /Chang,\s*S\.(?![\w])/g,
    '<strong class="self-author">Chang, S.</strong>',
  );
  paper.citationHtml = `${safeAuthors} (${escapeHtml(paper.year)}). ${escapeHtml(paper.title)}. <em>${escapeHtml(journalText)}</em>.`;
  return paper;
}

// 论文分组正文格式：## 主要作者 / ## 其他合作 下的 ### 标题 + 字段列表。
// 不使用 YAML 对象数组，便于在 Obsidian 正文中直接阅读和编辑。
const PAPER_BODY_FIELDS = new Set([
  'id', 'year', 'role', 'authors', 'journal', 'volume', 'issue', 'pages',
  'doi', 'featured_home', 'featured_order',
]);
const PAPER_REQUIRED_BODY_FIELDS = ['id', 'year', 'role', 'authors', 'journal', 'volume', 'pages', 'doi'];

export function parsePublicationBody(markdown, file = '') {
  const lines = String(markdown || '').split(/\r?\n/);
  const papers = [];
  let section = null;
  let current = null;

  const finish = () => {
    if (!current) return;
    const missing = PAPER_REQUIRED_BODY_FIELDS.filter((key) => !Object.hasOwn(current.fields, key) || !String(current.fields[key]).trim());
    if (missing.length) {
      throw new Error(`${file}:${current.line} 论文「${current.title || '未命名'}」缺少字段：${missing.map((key) => (key === 'doi' ? 'DOI' : key)).join('、')}`);
    }
    if (typeof current.fields.featured_home === 'string') {
      if (!['true', 'false'].includes(current.fields.featured_home)) {
        throw new Error(`${file}:${current.line} 论文 ${current.fields.id} 的 featured_home 只能是 true 或 false`);
      }
      current.fields.featured_home = current.fields.featured_home === 'true';
    } else {
      current.fields.featured_home = current.fields.featured_home === true;
    }
    if (current.fields.featured_order !== undefined) {
      if (!/^\d+$/.test(String(current.fields.featured_order))) {
        throw new Error(`${file}:${current.line} 论文 ${current.fields.id} 的 featured_order 必须是整数`);
      }
      current.fields.featured_order = Number(current.fields.featured_order);
    }
    papers.push({ ...current.fields, title: current.title });
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    if (/^##\s+主要作者\s*$/.test(trimmed)) {
      finish();
      section = 'primary';
      continue;
    }
    if (/^##\s+其他合作\s*$/.test(trimmed)) {
      finish();
      section = 'coauthor';
      continue;
    }
    if (/^###\s+/.test(trimmed)) {
      if (!section) throw new Error(`${file}:${lineNumber} 论文标题必须放在「## 主要作者」或「## 其他合作」小节下`);
      finish();
      const title = trimmed.replace(/^###\s+/, '').trim();
      if (!title) throw new Error(`${file}:${lineNumber} 论文标题不能为空`);
      current = { title, fields: {}, line: lineNumber };
      continue;
    }
    if (/^#{1,6}\s+/.test(trimmed)) {
      throw new Error(`${file}:${lineNumber} 无法识别的小节标题；只允许「## 主要作者」「## 其他合作」和「### 论文标题」`);
    }
    if (trimmed.startsWith('- ')) {
      if (!current) throw new Error(`${file}:${lineNumber} 字段列表必须写在论文「### 标题」下面`);
      const match = trimmed.match(/^-\s+([a-z_]+):\s*(.*)$/);
      if (!match) throw new Error(`${file}:${lineNumber} 字段格式应为「- 字段名: 内容」`);
      const [, key, rawValue] = match;
      if (key === 'title') throw new Error(`${file}:${lineNumber} 论文标题请直接写在「### 标题」中，不要重复写 title 字段`);
      if (!PAPER_BODY_FIELDS.has(key)) throw new Error(`${file}:${lineNumber} 未知论文字段 "${key}"`);
      if (Object.hasOwn(current.fields, key)) throw new Error(`${file}:${lineNumber} 重复的论文字段 "${key}"`);
      current.fields[key] = rawValue.trim();
      continue;
    }
    throw new Error(`${file}:${lineNumber} 论文正文只允许标题和「- 字段名: 内容」列表，请检查这一行`);
  }
  finish();
  if (papers.length === 0) throw new Error(`${file}: 论文分组正文至少需要一条「### 标题」论文记录`);
  return papers;
}

function sortEssays(a, b) {
  const da = a.dateKey || '';
  const db = b.dateKey || '';
  if (da !== db) {
    if (!da) return 1;
    if (!db) return -1;
    return db.localeCompare(da);
  }
  const orderDiff = Number(a.data.order) - Number(b.data.order);
  if (orderDiff !== 0) return orderDiff;
  return String(a.slug).localeCompare(String(b.slug));
}

export function createContentStore({ dir = CONTENT_DIR, files = null } = {}) {
  const rawFiles = files
    ? [...files.entries()]
    : walkMarkdown(dir).map((file) => [file, fs.readFileSync(path.join(dir, file), 'utf8')]);

  const entries = rawFiles
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([file, raw]) => {
      const parsed = matter(raw);
      const data = parsed.data || {};
      if (data.publish !== true) throw new Error(`${file}: 公开副本必须显式包含 publish: true`);
      const expected = FOLDER_BY_TYPE[data.type];
      if (!expected) throw new Error(`${file}: 不支持的内容类型 "${data.type ?? ''}"`);
      const folder = path.posix.dirname(file);
      if (folder !== expected) throw new Error(`${file}: 应放在「${expected}/」中`);
      return { file, data, body: parsed.content.trim() };
    });

  const byType = (type) => entries.filter((item) => item.data.type === type);
  const oneByType = (type) => {
    const list = byType(type);
    if (list.length !== 1) throw new Error(`Expected exactly one "${type}" content file, found ${list.length}`);
    return list[0];
  };
  const sortByOrder = (a, b) => Number(a.data.order) - Number(b.data.order);

  const home = oneByType('home').data;
  const researchPage = oneByType('research-index').data;
  const publicationsPage = oneByType('publications-index').data;
  const writingPage = oneByType('writing-index').data;
  const aboutPage = oneByType('about').data;

  const projects = byType('project').sort(sortByOrder);

  const papersById = new Map();
  const groups = byType('publication-group')
    .sort(sortByOrder)
    .map(({ data, body, file }, groupIndex) => {
      const primary = [];
      const coauthor = [];
      for (const rawPaper of parsePublicationBody(body, file)) {
        const paper = normalizePaper(rawPaper, data);
        if (papersById.has(paper.id)) throw new Error(`重复的论文 id：${paper.id}`);
        papersById.set(paper.id, paper);
        if (paper.roleZh === '合作作者') coauthor.push(paper);
        else primary.push(paper);
      }
      return {
        ...data,
        index: String(data.order ?? groupIndex + 1).padStart(2, '0'),
        primary,
        coauthor,
      };
    });

  const allPapers = groups.flatMap((group) => [...group.primary, ...group.coauthor]);

  const groupedEssays = new Map();
  for (const item of byType('essay')) {
    const { slug, lang } = item.data;
    if (!slug || !['zh', 'en'].includes(lang)) throw new Error(`${item.file}: 随笔需要合法 slug 和 lang`);
    if (!groupedEssays.has(slug)) groupedEssays.set(slug, { slug });
    const group = groupedEssays.get(slug);
    if (group[lang]) throw new Error(`${item.file}: 重复的 slug/lang：${slug}/${lang}`);
    group[lang] = {
      data: item.data,
      file: item.file,
      dateKey: essayDateKey(item.data.date, item.file),
      html: html(item.body),
      excerptHtml: paragraphsHtml(item.body, 2),
    };
  }
  for (const essay of groupedEssays.values()) {
    if (!essay.zh) throw new Error(`随笔 ${essay.slug} 缺少中文原稿`);
  }

  const essays = [...groupedEssays.values()]
    .sort((a, b) => sortEssays(a.zh, b.zh))
    .map((essay, index) => ({
      ...essay,
      hasEn: Boolean(essay.en),
      index: String(essay.zh.data.order || index + 1).padStart(2, '0'),
    }));

  const featured = essays.find((essay) => essay.zh.data.featured_home) || essays[0] || null;

  const topics = byType('research-topic').sort(sortByOrder).map(({ file, data, body }) => {
    const zh = body.match(/^##\s*中文\s*$/m);
    const en = body.match(/^##\s*English\s*$/m);
    if (!zh || !en) throw new Error(`${file}: 需要使用 "## 中文" 和 "## English" 两个小节`);
    const zhStart = zh.index + zh[0].length;
    const enStart = en.index + en[0].length;
    const parts = zh.index < en.index
      ? { zh: body.slice(zhStart, en.index).trim(), en: body.slice(enStart).trim() }
      : { zh: body.slice(zhStart).trim(), en: body.slice(enStart, zh.index).trim() };
    const paperIds = Array.isArray(data.paper_ids) ? data.paper_ids.map(String) : [];
    const papers = paperIds.map((id) => {
      if (!papersById.has(id)) throw new Error(`${file}: 引用了不存在的论文 id "${id}"`);
      return papersById.get(id);
    });
    const listedEssays = (Array.isArray(data.essay_slugs) ? data.essay_slugs : []).map(String).map((slug) => {
      const essay = groupedEssays.get(slug);
      if (!essay?.zh) throw new Error(`${file}: 引用了不存在的随笔 slug "${slug}"`);
      return essay;
    });
    return {
      ...data,
      index: String(data.index ?? data.order).padStart(2, '0'),
      paperIds,
      papers,
      listedEssays,
      bodyZh: html(parts.zh),
      bodyEn: html(parts.en),
    };
  });

  const works = byType('work').sort(sortByOrder).map((item) => item.data);
  const education = byType('education').sort(sortByOrder).map((item) => item.data);

  const store = {
    entries,
    essays,
    getHome: () => home,
    getProjects: () => projects,
    getResearchPage: () => ({
      data: researchPage,
      topics,
      projects: projects.filter((project) => project.data.role === 'pi'),
    }),
    getPublicationsPage: () => ({
      page: publicationsPage,
      groups,
      projects: {
        pi: projects.filter((project) => project.data.role === 'pi'),
        participant: projects.filter((project) => project.data.role === 'participant'),
      },
    }),
    getFeaturedPapers: () => allPapers
      .filter((paper) => paper.featuredHome)
      .sort((a, b) => {
        const ao = Number.isFinite(a.featuredOrder) ? a.featuredOrder : 999;
        const bo = Number.isFinite(b.featuredOrder) ? b.featuredOrder : 999;
        if (ao !== bo) return ao - bo;
        return Number(b.year) - Number(a.year);
      }),
    getWritingPage: () => ({ page: writingPage, essays, featured }),
    getAboutPage: () => ({ data: aboutPage, works, education }),
    getAllPapers: () => allPapers,
    getAllEssays: () => essays,
  };
  return store;
}

let defaultStore = null;
const fallback = () => {
  if (!defaultStore) defaultStore = createContentStore();
  return defaultStore;
};

export const getHome = () => fallback().getHome();
export const getProjects = () => fallback().getProjects();
export const getResearchPage = () => fallback().getResearchPage();
export const getPublicationsPage = () => fallback().getPublicationsPage();
export const getFeaturedPapers = () => fallback().getFeaturedPapers();
export const getWritingPage = () => fallback().getWritingPage();
export const getAboutPage = () => fallback().getAboutPage();
export const getAllPapers = () => fallback().getAllPapers();
export const getAllEssays = () => fallback().getAllEssays();
