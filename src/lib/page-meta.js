// 每页中英文 title / description。随笔详情在页面组件中从文章内容生成。
export const SITE_NAME = '常帅 Shuai Chang';
export const PUBLIC_EMAIL = 'aaronchangshuai@outlook.com';
export const SCHOLAR_URL = 'https://scholar.google.com/citations?user=jiMQmAkAAAAJ&hl=en';

export const META = Object.freeze({
  home: {
    zh: {
      title: '常帅 · 视觉、想象与意识',
      description: '常帅，认知神经科学家，研究视觉、想象与意识。现任职于中山大学中山眼科中心，关注视觉想象、心盲、双眼视觉与斜视的神经机制。',
    },
    en: {
      title: 'Shuai Chang · Vision, Imagination & Consciousness',
      description: 'Shuai Chang is a cognitive neuroscientist studying vision, imagination and consciousness at Zhongshan Ophthalmic Center, Sun Yat-sen University.',
    },
  },
  research: {
    zh: {
      title: '研究 · 常帅',
      description: '常帅的研究方向：视觉想象与心盲、双眼视觉与斜视、视觉意识。了解代表性论文与主持科研项目。',
    },
    en: {
      title: 'Research · Shuai Chang',
      description: 'Research by Shuai Chang: mental imagery and aphantasia, binocular vision and strabismus, and visual awareness.',
    },
  },
  publications: {
    zh: {
      title: '论文 · 常帅',
      description: '常帅发表的期刊论文，按心灵之眼、双眼视觉、视觉意识、临床视觉和合作研究分类，并列出主持与参与科研项目。',
    },
    en: {
      title: 'Publications · Shuai Chang',
      description: 'Journal articles and research projects by Shuai Chang, grouped by research direction and authorship.',
    },
  },
  writing: {
    zh: {
      title: '随笔 · 常帅',
      description: '常帅的科学随笔：关于视觉、想象、意识与心盲，以及我们在日常生活中习以为常的知觉。',
    },
    en: {
      title: 'Writing · Shuai Chang',
      description: 'Essays by Shuai Chang on vision, imagination, consciousness and the everyday perceptions we take for granted.',
    },
  },
  about: {
    zh: {
      title: '关于我 · 常帅',
      description: '关于常帅：认知神经科学家、中山大学中山眼科中心副研究员。学术经历、研究兴趣、荣誉与联系方式。',
    },
    en: {
      title: 'About · Shuai Chang',
      description: 'About Shuai Chang, cognitive neuroscientist and Associate Research Fellow at Zhongshan Ophthalmic Center, Sun Yat-sen University.',
    },
  },
});

export function getPageMeta(page, lang = 'zh') {
  return META[page][lang === 'en' ? 'en' : 'zh'];
}

export function stripHtml(value = '') {
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-zA-Z#0-9]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(value, max = 160) {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}
