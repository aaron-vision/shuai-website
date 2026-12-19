import test from 'node:test';
import assert from 'node:assert/strict';
import matter from 'gray-matter';
import { createContentStore, essayDateKey } from '../src/lib/content.js';
import { compareStats, statsFromStore, summarizeStats, validateContentFiles } from '../scripts/lib/validate.mjs';
import { makePaper, makeRepoWithImage, validDocs } from './helpers.mjs';

// 避免直接修改 gray-matter 缓存里的对象，测试之间保持隔离。
const parseDoc = (raw) => structuredClone(matter(raw));

function makeFiles(extra = []) {
  const docs = validDocs();
  for (const [rel, raw] of extra) docs.set(rel, raw);
  return docs;
}

test('最小有效内容通过结构校验，数量来自数据而非固定常量', () => {
  const root = makeRepoWithImage();
  const first = validateContentFiles({ files: makeFiles(), root });
  assert.deepEqual(first.errors, []);
  assert.equal(first.stats.counts.papers, 1);
  assert.equal(first.stats.counts.researchTopics, 1);

  const addedPaper = makePaper({ id: 'extra-2020', year: 2020, doi: 'https://doi.org/10.1000/extra', featured_home: false });
  delete addedPaper.featured_order;
  const extraFiles = validDocs();
  const doc = parseDoc(extraFiles.get('固定内容/论文/01-示例.md'));
  doc.data.papers.push(addedPaper);
  extraFiles.set('固定内容/论文/01-示例.md', matter.stringify(doc.content, doc.data));
  const second = validateContentFiles({ files: extraFiles, root });
  assert.deepEqual(second.errors, []);
  assert.equal(second.stats.counts.papers, 2);
  assert.equal(second.stats.counts.primaryPapers, 2);
});

test('拒绝重复 DOI、未知论文关联和危险标题标签', () => {
  const root = makeRepoWithImage();
  const duplicate = validDocs();
  const pub = parseDoc(duplicate.get('固定内容/论文/01-示例.md'));
  pub.data.papers.push(makePaper({ id: 'dup-2024', year: 2024, featured_home: false }));
  delete pub.data.papers[1].featured_order;
  duplicate.set('固定内容/论文/01-示例.md', matter.stringify('', pub.data));
  const duplicateResult = validateContentFiles({ files: duplicate, root });
  assert.ok(duplicateResult.errors.some((e) => e.includes('DOI 重复')));

  const missing = validDocs();
  const topic = parseDoc(missing.get('固定内容/研究/01-示例.md'));
  topic.data.paper_ids = ['missing-id'];
  missing.set('固定内容/研究/01-示例.md', matter.stringify(topic.content, topic.data));
  const missingResult = validateContentFiles({ files: missing, root });
  assert.ok(missingResult.errors.some((e) => /不存在的论文/.test(e)));

  const unsafe = validDocs();
  const home = parseDoc(unsafe.get('固定内容/页面/首页.md'));
  home.data.headline_zh = '<img src=x onerror=alert(1)>';
  unsafe.set('固定内容/页面/首页.md', matter.stringify('', home.data));
  const unsafeResult = validateContentFiles({ files: unsafe, root });
  assert.ok(unsafeResult.errors.some((e) => /headline_zh|脚本/.test(e)));
});

test('章节正文渲染时转义原始 HTML', () => {
  const files = validDocs();
  const topic = parseDoc(files.get('固定内容/研究/01-示例.md'));
  files.set('固定内容/研究/01-示例.md', matter.stringify('## 中文\n\n安全<script>alert(1)</script>\n\n## English\n\nBody.', topic.data));
  const store = createContentStore({ files });
  const page = store.getResearchPage();
  assert.equal(page.topics[0].bodyZh.includes('<script>'), false);
  assert.match(page.topics[0].bodyZh, /&lt;script&gt;/);
});

test('随笔排序：Date 与字符串日期都可用，日期倒序、同日 order 升序、空日期置后', () => {
  const files = validDocs({
    extraEssay: [
      ['随笔/002-newer-zh.md', {
        type: 'essay', publish: true, slug: 'newer-zh', lang: 'zh', title: '新文章', category: '视觉',
        order: 2, featured_home: false, date: new Date('2026-12-20T00:00:00Z'),
      }, '正文。\n'],
      ['随笔/004-newer-string-zh.md', {
        type: 'essay', publish: true, slug: 'newer-string', lang: 'zh', title: '较新文章', category: '视觉',
        order: 4, featured_home: false, date: '2026-12-19',
      }, '正文。\n'],
      ['随笔/003-same-a-zh.md', {
        type: 'essay', publish: true, slug: 'same-a', lang: 'zh', title: '同日 A', category: '视觉',
        order: 3, featured_home: false, date: '2026-12-19',
      }, '正文。\n'],
      ['随笔/005-undated-zh.md', {
        type: 'essay', publish: true, slug: 'undated', lang: 'zh', title: '无日期', category: '视觉',
        order: 5, featured_home: false, date: '',
      }, '正文。\n'],
    ],
  });
  const store = createContentStore({ files });
  const slugs = store.getAllEssays().map((x) => x.slug);
  assert.deepEqual(slugs, ['newer-zh', 'same-a', 'newer-string', 'example', 'undated']);
  assert.equal(store.getFeaturedPapers().length, 1);
  assert.equal(store.getAllEssays().find((x) => x.slug === 'newer-zh').hasEn, false);
});

test('非法日期与孤立英文篇被拒绝', () => {
  assert.equal(essayDateKey(new Date(Date.UTC(2026, 11, 20))), '2026-12-20');
  assert.equal(essayDateKey('2026-12-20'), '2026-12-20');
  assert.equal(essayDateKey(''), null);
  assert.throws(() => essayDateKey('2026-02-30'), /date/);
  assert.throws(() => essayDateKey('2026/12/20'), /date/);

  const files = validDocs();
  files.delete('随笔/001-example-zh.md');
  assert.throws(() => createContentStore({ files }), /缺少中文原稿/);
});

test('缺少英文不生成英文内容，中文仍可读取', () => {
  const files = validDocs();
  files.delete('随笔/001-example-en.md');
  const store = createContentStore({ files });
  const essay = store.getAllEssays()[0];
  assert.equal(essay.hasEn, false);
  assert.equal(essay.en, undefined);
  assert.equal(store.getWritingPage().featured.hasEn, false);
});

test('基线检测数量与论文 ID 的意外减少，但允许新增', () => {
  const root = makeRepoWithImage();
  const small = validateContentFiles({ files: validDocs(), root });
  const baseline = statsFromStore(small.store);
  const files = validDocs();
  const pub = parseDoc(files.get('固定内容/论文/01-示例.md'));
  const added = makePaper({ id: 'new-2024', year: 2024, doi: 'https://doi.org/10.1000/new', featured_home: false });
  delete added.featured_order;
  pub.data.papers.push(added);
  files.set('固定内容/论文/01-示例.md', matter.stringify('', pub.data));
  const grown = validateContentFiles({ files, root });
  const addition = compareStats(grown.stats, baseline);
  assert.equal(addition.reductions.length, 0);
  assert.ok(addition.additions.some((x) => x.startsWith('papers:')));

  const baselineFail = validateContentFiles({ files: validDocs(), root, baseline: grown.stats });
  assert.ok(baselineFail.errors.some((e) => e.includes('基线') || e.includes('baseline')));
  const reduction = compareStats(small.stats, grown.stats);
  assert.ok(reduction.reductions.some((x) => x.startsWith('papers:')));
  assert.ok(reduction.reductions.some((x) => x.includes('new-2024')));
});

test('同一论文来源复用到研究和首页，缺失 DOI 与非本人作者会报错', () => {
  const files = validDocs();
  const pub = parseDoc(files.get('固定内容/论文/01-示例.md'));
  pub.data.papers[0].doi = '';
  pub.data.papers[0].authors = 'Other, A.';
  files.set('固定内容/论文/01-示例.md', matter.stringify('', pub.data));
  const result = validateContentFiles({ files, root: makeRepoWithImage() });
  assert.ok(result.errors.some((e) => e.includes('DOI')));
  assert.ok(result.errors.some((e) => e.includes('Chang, S.')));
});

test('统计摘要包含各内容类型', () => {
  const result = validateContentFiles({ files: validDocs(), root: makeRepoWithImage() });
  const summary = summarizeStats(result.stats);
  assert.match(summary, /研究方向 1/);
  assert.match(summary, /论文 1/);
  assert.match(summary, /随笔 1/);
});
