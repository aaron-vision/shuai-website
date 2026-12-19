const root = document.documentElement;
const theme = document.querySelector('#theme');
const language = document.querySelector('#language');
const waves = document.querySelector('#waves');

// 两组静态圆弧，颜色跟随页面外观。
for (const side of [-1, 1]) {
  for (let i = 0; i < 22; i++) {
    const ring = document.createElementNS(waves.namespaceURI, 'circle');
    ring.setAttribute('cx', 320 + side * 66);
    ring.setAttribute('cy', 246);
    ring.setAttribute('r', 115 + i * 5.7);
    ring.setAttribute('stroke', side < 0 ? 'var(--wave)' : 'var(--red)');
    ring.setAttribute('stroke-width', 1.6);
    ring.setAttribute('opacity', 0.95 - i * 0.032);
    waves.append(ring);
  }
}

function updateLabels() {
  const en = root.lang === 'en';
  const light = root.classList.contains('light');
  language.textContent = en ? '中文' : 'English';
  theme.title = en ? (light ? 'Dark mode' : 'Light mode') : (light ? '切换到深色' : '切换到浅色');
  theme.setAttribute('aria-label', theme.title);
  document.title = en ? 'Shuai Chang · Vision, Imagination & Consciousness' : '常帅 · 视觉、想象与意识';
}
language.onclick = () => {
  root.lang = root.lang === 'en' ? 'zh-CN' : 'en';
  updateLabels();
};
theme.onclick = () => {
  const light = root.classList.toggle('light');
  try { localStorage.setItem('homepage-appearance', light ? 'light' : 'dark'); } catch {}
  updateLabels();
};
try { root.classList.toggle('light', localStorage.getItem('homepage-appearance') === 'light'); } catch {}
updateLabels();
