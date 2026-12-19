const root = document.documentElement;
const theme = document.querySelector('#theme');
const waves = document.querySelector('#waves');
const isEnglish = () => root.lang === 'en';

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

function updateThemeLabel() {
  if (!theme) return;
  const light = root.classList.contains('light');
  const en = isEnglish();
  theme.title = en
    ? (light ? 'Switch to dark mode' : 'Switch to light mode')
    : (light ? '切换到深色' : '切换到浅色');
  theme.setAttribute('aria-label', theme.title);
}

if (theme) {
  theme.addEventListener('click', () => {
    const light = root.classList.toggle('light');
    try { localStorage.setItem('homepage-appearance', light ? 'light' : 'dark'); } catch {}
    updateThemeLabel();
  });
}
updateThemeLabel();
