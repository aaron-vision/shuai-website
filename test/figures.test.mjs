import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { inlineEssayFigures } from '../src/lib/figures.js';
import { makeTempDir } from './helpers.mjs';

const svgPath = 'assets/images/essays/001-apple-zh.svg';

function withSvg(svg = '<svg xmlns="http://www.w3.org/2000/svg"><rect fill="var(--art-bg, #101829)"/></svg>') {
  const publicDir = makeTempDir('essay-art-');
  fs.mkdirSync(path.dirname(path.join(publicDir, svgPath)), { recursive: true });
  fs.writeFileSync(path.join(publicDir, svgPath), svg);
  return publicDir;
}

const linked = (url) => `<p><a href="${url}"><img src="${url}" alt="A &amp; B"></a></p>`;

test('已登记 SVG 内嵌并保留链接回退与替代文本', () => {
  const publicDir = withSvg();
  const html = inlineEssayFigures(linked(`../${svgPath}`), { publicDir });
  assert.match(html, /^<figure class="essay-art"><a class="essay-art-open" href="\.\.\//);
  assert.match(html, /aria-label="放大插图：A &amp; B"/);
  assert.match(html, /<svg xmlns=/);
  assert.doesNotMatch(html, /<img/);
  assert.match(inlineEssayFigures(linked(`../../${svgPath}`), { publicDir, lang: 'en' }), /aria-label="Enlarge illustration: A &amp; B"/);
});

test('未登记、路径不符或目标不同的图片保持原样', () => {
  const publicDir = withSvg();
  const unlisted = linked('../../assets/images/essays/other.svg');
  assert.equal(inlineEssayFigures(unlisted, { publicDir }), unlisted);
  const mismatched = '<p><a href="https://example.com"><img src="../assets/images/essays/001-apple-zh.svg" alt=""></a></p>';
  assert.equal(inlineEssayFigures(mismatched, { publicDir }), mismatched);
  assert.equal(inlineEssayFigures(linked('../assets/../secret.svg'), { publicDir }), linked('../assets/../secret.svg'));
});

test('内嵌前拒绝脚本和危险 SVG', () => {
  for (const svg of [
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/a.png"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"></svg><p>extra</p>',
  ]) {
    assert.throws(() => inlineEssayFigures(linked(`../${svgPath}`), { publicDir: withSvg(svg) }), /不安全|格式不符/);
  }
});
