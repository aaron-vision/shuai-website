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

const artDialog = document.querySelector('#essay-art-dialog');
if (artDialog) {
  const artBody = artDialog.querySelector('.essay-art-dialog-body');
  const closeArt = artDialog.querySelector('.essay-art-close');
  let activeArt = null;

  for (const link of document.querySelectorAll('.essay-art-open')) {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const svg = link.querySelector('svg');
      if (!svg || typeof artDialog.showModal !== 'function') return;
      event.preventDefault();
      activeArt = { link, svg };
      artBody.replaceChildren(svg);
      artDialog.showModal();
      closeArt?.focus();
    });
  }

  closeArt?.addEventListener('click', () => artDialog.close());
  artDialog.addEventListener('click', (event) => {
    if (event.target === artDialog) artDialog.close();
  });
  artDialog.addEventListener('close', () => {
    if (!activeArt) return;
    activeArt.link.append(activeArt.svg);
    activeArt.link.focus({ preventScroll: true });
    activeArt = null;
  });
}
