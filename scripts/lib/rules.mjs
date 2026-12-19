// 内容类型、目录和字段的单一规则来源，供同步、校验和页面读取共用。
export const FOLDER_BY_TYPE = Object.freeze({
  home: '固定内容/页面',
  'research-index': '固定内容/页面',
  'publications-index': '固定内容/页面',
  'writing-index': '固定内容/页面',
  about: '固定内容/页面',
  'research-topic': '固定内容/研究',
  'publication-group': '固定内容/论文',
  project: '固定内容/项目',
  essay: '随笔',
  work: '固定内容/工作经历',
  education: '固定内容/教育经历',
});

// 这些文件属于私人管理资料，即使误标 publish: true 也不得导出。
export const PRIVATE_TYPES = new Set(['guide', 'changelog', 'dashboard', 'template']);
export const EXCLUDED_FOLDERS = ['模板'];

export const PAPER_FIELDS = [
  'id', 'year', 'role', 'authors', 'title', 'journal', 'volume', 'issue', 'pages',
  'doi', 'featured_home', 'featured_order',
];

const pair = (...names) => names.flatMap((name) => [`${name}_zh`, `${name}_en`]);

export const REQUIRED_FIELDS = Object.freeze({
  home: pair('role', 'headline', 'intro', 'cta'),
  'research-index': pair('title', 'headline', 'lead', 'projects_title'),
  'publications-index': pair(
    'title', 'headline', 'lead', 'scholar_note', 'primary', 'coauthor',
    'projects_title', 'pi', 'participant',
  ).concat('scholar_url'),
  'writing-index': pair('title', 'headline', 'lead'),
  'research-topic': pair('title', 'subtitle', 'question', 'summary', 'papers_label')
    .concat('order', 'index', 'slug', 'paper_ids'),
  'publication-group': pair('title', 'subtitle').concat('order', 'slug', 'papers'),
  project: pair('title', 'funder').concat('order', 'role', 'dates'),
  essay: ['slug', 'lang', 'title', 'category', 'order', 'featured_home', 'publish'],
  work: pair('dates', 'title', 'subtitle', 'description').concat('order'),
  education: pair('dates', 'title', 'subtitle', 'description').concat('order'),
  about: pair(
    'title', 'headline', 'intro', 'portrait_alt', 'work_title', 'education_title',
    'interests_title', 'interests', 'interests_note', 'honors_title', 'honors',
    'collaboration_title', 'collaboration',
  ).concat('portrait'),
});

export const OPTIONAL_FIELDS = Object.freeze({
  'research-topic': ['essay_slugs'],
  essay: ['date', 'link_url', 'link_label', 'featured_order', 'paper_ids'],
});

const pairs = Object.freeze({
  role: ['role_zh', 'role_en'],
  headline: ['headline_zh', 'headline_en'],
  intro: ['intro_zh', 'intro_en'],
  cta: ['cta_zh', 'cta_en'],
  title: ['title_zh', 'title_en'],
  lead: ['lead_zh', 'lead_en'],
  projects_title: ['projects_title_zh', 'projects_title_en'],
  scholar_note: ['scholar_note_zh', 'scholar_note_en'],
  primary: ['primary_zh', 'primary_en'],
  coauthor: ['coauthor_zh', 'coauthor_en'],
  pi: ['pi_zh', 'pi_en'],
  participant: ['participant_zh', 'participant_en'],
  subtitle: ['subtitle_zh', 'subtitle_en'],
  question: ['question_zh', 'question_en'],
  summary: ['summary_zh', 'summary_en'],
  papers_label: ['papers_label_zh', 'papers_label_en'],
  funder: ['funder_zh', 'funder_en'],
  dates: ['dates_zh', 'dates_en'],
  description: ['description_zh', 'description_en'],
  portrait_alt: ['portrait_alt_zh', 'portrait_alt_en'],
  work_title: ['work_title_zh', 'work_title_en'],
  education_title: ['education_title_zh', 'education_title_en'],
  interests_title: ['interests_title_zh', 'interests_title_en'],
  interests: ['interests_zh', 'interests_en'],
  interests_note: ['interests_note_zh', 'interests_note_en'],
  honors_title: ['honors_title_zh', 'honors_title_en'],
  honors: ['honors_zh', 'honors_en'],
  collaboration_title: ['collaboration_title_zh', 'collaboration_title_en'],
  collaboration: ['collaboration_zh', 'collaboration_en'],
});

export const ALLOWED_FIELDS = Object.freeze(Object.fromEntries(
  Object.entries(REQUIRED_FIELDS).map(([type, fields]) => [
    type,
    new Set(['type', 'publish', ...fields, ...(OPTIONAL_FIELDS[type] || [])]),
  ]),
));

export const BILINGUAL_GROUPS = pairs;
export const ROLE_EN = Object.freeze({
  第一作者: 'First author',
  共同第一作者: 'Co-first author',
  通讯作者: 'Corresponding author',
  共同通讯作者: 'Co-corresponding author',
  合作作者: 'Co-author',
});
export const PRIMARY_ROLES = new Set(Object.keys(ROLE_EN).filter((role) => role !== '合作作者'));
export const FEATURED_LIMIT = 4;

export function expectedFolderForType(type) {
  return FOLDER_BY_TYPE[type] || null;
}
