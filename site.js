const root = document.documentElement;
const theme = document.querySelector('#theme');
const language = document.querySelector('#language');
const waves = document.querySelector('#waves');
const page = document.body.dataset.page || 'home';

// 主页右侧：红蓝两组重叠的静态环线。
if (waves) {
  const svgNS = waves.namespaceURI;
  for (const [cx, color, direction] of [[296, 'var(--wave)', -1], [410, 'var(--red)', 1]]) {
    for (let i = 0; i < 23; i++) {
      const ring = document.createElementNS(svgNS, 'circle');
      ring.setAttribute('cx', cx);
      ring.setAttribute('cy', 242);
      ring.setAttribute('r', 84 + i * 4.9);
      ring.setAttribute('stroke', color);
      ring.setAttribute('stroke-width', 1.5);
      ring.setAttribute('opacity', 0.72 - i * 0.022);
      ring.setAttribute('data-direction', direction);
      waves.append(ring);
    }
  }
}

const pageMeta = {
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
};

function updateMeta(name, property, value) {
  const el = document.querySelector(property ? `meta[property="${name}"]` : `meta[name="${name}"]`);
  if (el) el.setAttribute('content', value);
}

function updateLabels() {
  const en = root.lang === 'en';
  const light = root.classList.contains('light');
  const meta = pageMeta[page][en ? 'en' : 'zh'];
  language.textContent = en ? '中文' : 'English';
  language.setAttribute('aria-label', en ? 'Switch to Chinese' : '切换到英文');
  theme.title = en ? (light ? 'Switch to dark mode' : 'Switch to light mode') : (light ? '切换到深色' : '切换到浅色');
  theme.setAttribute('aria-label', theme.title);
  document.title = meta.title;
  updateMeta('description', false, meta.description);
  updateMeta('og:title', true, meta.title);
  updateMeta('og:description', true, meta.description);
  updateMeta('twitter:title', false, meta.title);
  updateMeta('twitter:description', false, meta.description);
  updateMeta('og:locale', true, en ? 'en_US' : 'zh_CN');
  updateMeta('og:locale:alternate', true, en ? 'zh_CN' : 'en_US');
}

// 新访客默认中文；手动选择的语言和外观在页面间保留。
try {
  if (localStorage.getItem('shuai-site-language') === 'en') root.lang = 'en';
} catch {}
language.onclick = () => {
  root.lang = root.lang === 'en' ? 'zh-CN' : 'en';
  try { localStorage.setItem('shuai-site-language', root.lang === 'en' ? 'en' : 'zh'); } catch {}
  updateLabels();
};

theme.onclick = () => {
  const light = root.classList.toggle('light');
  try { localStorage.setItem('homepage-appearance', light ? 'light' : 'dark'); } catch {}
  updateLabels();
};
try { root.classList.toggle('light', localStorage.getItem('homepage-appearance') === 'light'); } catch {}
updateLabels();
