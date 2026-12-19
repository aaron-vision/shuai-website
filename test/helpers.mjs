import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';

export function makeTempDir(prefix = 'shuai-site-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function writeDoc(base, rel, data, body = '') {
  const full = path.join(base, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, matter.stringify(body, data), 'utf8');
}

export function makePaper(overrides = {}) {
  return {
    id: 'chang-2025-example',
    year: 2025,
    role: '第一作者',
    authors: 'Chang, S., & Pearson, J.',
    title: 'An example paper',
    journal: 'Current Biology',
    volume: '35',
    issue: '3',
    pages: '1–10',
    doi: 'https://doi.org/10.1016/j.cub.2024.12.012',
    featured_home: true,
    featured_order: 1,
    ...overrides,
  };
}

export function paperBlock(paper) {
  const lines = [
    `### ${paper.title}`,
    '',
    `- id: ${paper.id}`,
    `- year: ${paper.year}`,
    `- role: ${paper.role}`,
    `- authors: ${paper.authors}`,
    `- journal: ${paper.journal}`,
    `- volume: ${paper.volume}`,
    `- issue: ${paper.issue ?? ''}`,
    `- pages: ${paper.pages}`,
    `- doi: ${paper.doi}`,
    `- featured_home: ${Boolean(paper.featured_home)}`,
  ];
  if (paper.featured_home && paper.featured_order !== undefined) lines.push(`- featured_order: ${paper.featured_order}`);
  return lines.join('\n');
}

export function publicationBody(papers = [], coauthors = []) {
  const sections = [];
  if (papers.length) sections.push(`## 主要作者\n\n${papers.map(paperBlock).join('\n\n')}`);
  if (coauthors.length) sections.push(`## 其他合作\n\n${coauthors.map(paperBlock).join('\n\n')}`);
  return `${sections.join('\n\n')}\n`;
}

export function publicationDoc({ frontmatter = {}, papers = [makePaper()], coauthors = [] } = {}) {
  const data = {
    type: 'publication-group',
    publish: true,
    order: 1,
    slug: 'example',
    title_zh: '示例',
    title_en: 'Example',
    subtitle_zh: '副题',
    subtitle_en: 'Subtitle',
    ...frontmatter,
  };
  return matter.stringify(publicationBody(papers, coauthors), data);
}

export function validDocs({ extraEssay = null } = {}) {
  const docs = new Map();
  const add = (rel, data, body = '') => docs.set(rel, matter.stringify(body, data));
  const pair = (prefix, zh, en) => ({ [`${prefix}_zh`]: zh, [`${prefix}_en`]: en });
  add('固定内容/页面/首页.md', {
    type: 'home', publish: true,
    ...pair('role', '研究者', 'Researcher'),
    ...pair('headline', '视觉<i>。</i>', 'Vision<i>.</i>'),
    ...pair('intro', '简介', 'Intro'),
    ...pair('cta', '探索', 'Explore'),
  });
  add('固定内容/页面/研究.md', {
    type: 'research-index', publish: true,
    ...pair('title', '研究', 'Research'),
    ...pair('headline', '研究', 'Research'),
    ...pair('lead', '页首', 'Lead'),
    ...pair('projects_title', '项目', 'Projects'),
  });
  add('固定内容/页面/论文.md', {
    type: 'publications-index', publish: true,
    ...pair('title', '论文', 'Publications'),
    ...pair('headline', '论文', 'Papers'),
    ...pair('lead', '页首', 'Lead'),
    scholar_url: 'https://scholar.google.com/',
    ...pair('scholar_note', '说明', 'Note'),
    ...pair('primary', '主要作者', 'Primary'),
    ...pair('coauthor', '其他合作', 'Co-authored'),
    ...pair('projects_title', '项目', 'Projects'),
    ...pair('pi', '主持', 'PI'),
    ...pair('participant', '参与', 'Participant'),
  });
  add('固定内容/页面/随笔.md', {
    type: 'writing-index', publish: true,
    ...pair('title', '随笔', 'Writing'),
    ...pair('headline', '随笔', 'Writing'),
    ...pair('lead', '页首', 'Lead'),
  });
  add('固定内容/页面/关于我.md', {
    type: 'about', publish: true,
    ...pair('title', '关于我', 'About'),
    ...pair('headline', '关于我', 'About'),
    ...pair('intro', '简介', 'Intro'),
    portrait: 'assets/images/portraits/test.webp',
    ...pair('portrait_alt', '头像', 'Portrait'),
    ...pair('work_title', '工作', 'Work'),
    ...pair('education_title', '教育', 'Education'),
    ...pair('interests_title', '兴趣', 'Interests'),
    ...pair('interests', '兴趣', 'Interests'),
    ...pair('interests_note', '说明', 'Note'),
    ...pair('honors_title', '荣誉', 'Honors'),
    honors_zh: ['2021 · 奖励'],
    honors_en: ['2021 · Award'],
    ...pair('collaboration_title', '合作', 'Collaboration'),
    ...pair('collaboration', '欢迎交流', 'Welcome'),
  });
  add('固定内容/研究/01-示例.md', {
    type: 'research-topic', publish: true, order: 1, index: '01', slug: 'example',
    ...pair('title', '示例', 'Example'),
    ...pair('subtitle', '副题', 'Subtitle'),
    ...pair('question', '问题', 'Question'),
    ...pair('summary', '摘要', 'Summary'),
    ...pair('papers_label', '论文', 'Papers'),
    paper_ids: ['chang-2025-example'],
  }, '## 中文\n\n正文。\n\n## English\n\nBody.\n');
  docs.set('固定内容/论文/01-示例.md', publicationDoc());
  add('固定内容/项目/01-示例.md', {
    type: 'project', publish: true, order: 1, role: 'pi', dates: '2025–2026',
    ...pair('funder', '基金', 'Funder'),
    ...pair('title', '项目', 'Project'),
  });
  add('固定内容/工作经历/01-示例.md', {
    type: 'work', publish: true, order: 1,
    ...pair('dates', '2022–至今', '2022–Present'),
    ...pair('title', '单位', 'Institution'),
    ...pair('subtitle', '职位', 'Role'),
    ...pair('description', '工作。', 'Work.'),
  });
  add('固定内容/教育经历/01-示例.md', {
    type: 'education', publish: true, order: 1,
    ...pair('dates', '2012–2019', '2012–2019'),
    ...pair('title', '博士', 'PhD'),
    ...pair('subtitle', '学校', 'University'),
    ...pair('description', '', ''),
  });
  add('随笔/001-example-zh.md', {
    type: 'essay', publish: true, slug: 'example', lang: 'zh', title: '示例随笔', category: '视觉',
    order: 1, date: '', featured_home: true,
  }, '中文正文。\n');
  add('随笔/001-example-en.md', {
    type: 'essay', publish: true, slug: 'example', lang: 'en', title: 'Example essay', category: 'Vision',
    order: 1, date: '', featured_home: true,
  }, 'English body.\n');
  if (extraEssay) {
    for (const [rel, data, body] of extraEssay) add(rel, data, body);
  }
  return docs;
}

export function makeRepoWithImage() {
  const root = makeTempDir();
  const image = path.join(root, 'public/assets/images/portraits/test.webp');
  fs.mkdirSync(path.dirname(image), { recursive: true });
  fs.writeFileSync(image, '');
  return root;
}
