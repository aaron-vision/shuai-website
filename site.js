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

const headings = {
  home: {
    zh: '常帅 · 视觉、想象与意识',
    en: 'Shuai Chang · Vision, Imagination & Consciousness',
  },
  about: {
    zh: '关于我 · 常帅',
    en: 'About · Shuai Chang',
  },
  research: {
    zh: '研究 · 常帅',
    en: 'Research · Shuai Chang',
  },
  publications: {
    zh: '论文 · 常帅',
    en: 'Publications · Shuai Chang',
  },
  writing: {
    zh: '随笔 · 常帅',
    en: 'Writing · Shuai Chang',
  },
};

function updateLabels() {
  const en = root.lang === 'en';
  const light = root.classList.contains('light');
  language.textContent = en ? '中文' : 'English';
  language.setAttribute('aria-label', en ? 'Switch to Chinese' : '切换到英文');
  theme.title = en ? (light ? 'Switch to dark mode' : 'Switch to light mode') : (light ? '切换到深色' : '切换到浅色');
  theme.setAttribute('aria-label', theme.title);
  document.title = headings[page][en ? 'en' : 'zh'];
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

// 头像备选临时预览，确定后再移除。
const portraitImg = document.querySelector('#portrait-img');
if (portraitImg) {
  const choices = [...document.querySelectorAll('.portrait-choices button')];
  const choose = (src) => {
    const option = choices.find((b) => b.dataset.src === src) || choices[0];
    portraitImg.src = option.dataset.src;
    choices.forEach((b) => b.setAttribute('aria-pressed', b === option));
  };
  choices.forEach((b) => { b.onclick = () => choose(b.dataset.src); });
  const selected = new URLSearchParams(location.search).get('portrait');
  if (selected) choose(`portrait-candidates/${selected}.jpg`);
}
