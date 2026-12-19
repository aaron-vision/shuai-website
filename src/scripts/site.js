const root = document.documentElement;
const theme = document.querySelector('#theme');
const isEnglish = () => root.lang === 'en';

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
