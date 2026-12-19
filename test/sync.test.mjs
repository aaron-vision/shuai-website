import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { applyContent, diffFiles, readContentDirectory, scanPublicSource, validatePaths } from '../scripts/lib/sync.mjs';
import { makeTempDir, writeDoc } from './helpers.mjs';

function write(base, rel, data, body = '') {
  writeDoc(base, rel, data, body);
}

test('只导出明确公开且位于正确目录的笔记', () => {
  const src = makeTempDir();
  write(src, '固定内容/项目/01-项目.md', { type: 'project', publish: true, order: 1 });
  write(src, '固定内容/项目/02-草稿.md', { type: 'project', publish: false, order: 2 });
  write(src, '固定内容/项目/03-漏标记.md', { type: 'project', order: 3 });
  write(src, '固定内容/项目/04-错误布尔.md', { type: 'project', publish: 'true', order: 4 });
  write(src, '固定内容/研究/05-错目录.md', { type: 'project', publish: true, order: 5 });
  write(src, '00_网站管理.md', { type: 'dashboard', publish: true });
  write(src, '使用说明.md', { type: 'guide' });
  write(src, '模板/项目模板.md', { type: 'project', publish: false });
  write(src, '私人/备注.md', { type: 'plan', publish: true });
  const result = scanPublicSource({ sourceDir: src });
  assert.deepEqual([...result.files.keys()], ['固定内容/项目/01-项目.md']);
  assert.match(result.errors.join('\n'), /缺少布尔值 publish: true/);
  assert.match(result.errors.join('\n'), /类型 "project"|错误布尔/);
  assert.equal(result.errors.some((e) => e.includes('01-项目')), false);
  assert.ok(result.skipped.some((x) => x.path === '00_网站管理.md'));
  assert.ok(result.skipped.some((x) => x.path === '固定内容/项目/02-草稿.md'));
});

test('拒绝内部链接、Dataview、本机路径和危险 HTML', () => {
  const src = makeTempDir();
  write(src, '固定内容/项目/01-链接.md', { type: 'project', publish: true }, '[[私人笔记]]');
  write(src, '固定内容/项目/02-查询.md', { type: 'project', publish: true }, '```dataview\nLIST\n```');
  write(src, '固定内容/项目/03-路径.md', { type: 'project', publish: true }, '/Users/example/secret');
  write(src, '固定内容/项目/04-脚本.md', { type: 'project', publish: true }, '<script>alert(1)</script>');
  write(src, '固定内容/项目/05-注释.md', { type: 'project', publish: true }, '%%私人备注%%');
  const result = scanPublicSource({ sourceDir: src });
  assert.equal(result.files.size, 0);
  assert.equal(result.errors.length, 5);
});

test('随笔必须使用三位编号并与中英文后缀一致', () => {
  const src = makeTempDir();
  write(src, '随笔/001-example-zh.md', { type: 'essay', publish: true, slug: 'example', lang: 'zh', title: '示例' });
  write(src, '随笔/002-example-en.md', { type: 'essay', publish: true, slug: 'example', lang: 'en', title: 'Example' });
  write(src, '随笔/01-old-zh.md', { type: 'essay', publish: true, slug: 'old', lang: 'zh', title: '旧命名' });
  write(src, '随笔/003-only-en.md', { type: 'essay', publish: true, slug: 'only', lang: 'en', title: 'Only' });
  const result = scanPublicSource({ sourceDir: src });
  assert.ok(result.errors.some((x) => x.includes('三位编号')));
  assert.ok(result.errors.some((x) => x.includes('编号不一致')));
  assert.ok(result.errors.some((x) => x.includes('缺少中文原稿')));
});

test('目标目录校验拒绝与仓库或来源重叠', () => {
  const src = makeTempDir();
  const repo = path.join(src, 'repo');
  fs.mkdirSync(repo);
  assert.ok(validatePaths({ sourceDir: src, targetDir: path.join(repo, 'content'), repoRoot: repo }).errors.length > 0);
  const outside = validatePaths({ sourceDir: makeTempDir(), targetDir: path.join(repo, 'content'), repoRoot: repo });
  assert.equal(outside.errors.length, 0);
});

test('无确认时不撤回旧文件，确认后仅移除旧 Markdown', () => {
  const target = makeTempDir();
  const old = new Map([
    ['固定内容/项目/01-旧.md', 'old-1'],
    ['固定内容/项目/02-保留.md', 'old-2'],
  ]);
  for (const [rel, raw] of old) {
    fs.mkdirSync(path.dirname(path.join(target, rel)), { recursive: true });
    fs.writeFileSync(path.join(target, rel), raw, 'utf8');
  }
  fs.writeFileSync(path.join(target, 'keep.txt'), 'keep', 'utf8');
  const next = new Map([
    ['固定内容/项目/02-保留.md', 'old-2'],
    ['固定内容/项目/03-新增.md', 'new-3'],
  ]);
  assert.throws(() => applyContent({ targetDir: target, existing: old, files: next, allowRemovals: false }), /REMOVALS_REQUIRED|待撤回/);
  assert.equal(fs.readFileSync(path.join(target, '固定内容/项目/01-旧.md'), 'utf8'), 'old-1');
  assert.equal(fs.existsSync(path.join(target, '固定内容/项目/03-新增.md')), false);

  const diff = applyContent({ targetDir: target, existing: old, files: next, allowRemovals: true });
  assert.deepEqual(diff.removals, ['固定内容/项目/01-旧.md']);
  assert.equal(fs.existsSync(path.join(target, '固定内容/项目/01-旧.md')), false);
  assert.equal(fs.readFileSync(path.join(target, '固定内容/项目/03-新增.md'), 'utf8'), 'new-3');
  assert.equal(fs.readFileSync(path.join(target, 'keep.txt'), 'utf8'), 'keep');
});

test('写入中途失败时恢复全部旧文件并删除本次新写入文件', () => {
  const target = makeTempDir();
  const existing = new Map([
    ['a.md', 'old-a'],
    ['b.md', 'old-b'],
    ['remove.md', 'old-remove'],
  ]);
  for (const [rel, raw] of existing) fs.writeFileSync(path.join(target, rel), raw, 'utf8');
  const next = new Map([
    ['a.md', 'new-a'],
    ['b.md', 'new-b'],
    ['added.md', 'new-added'],
  ]);
  const hooks = {
    beforeWrite(rel) { if (rel === 'b.md') throw new Error('模拟磁盘写入失败'); },
  };
  assert.throws(() => applyContent({ targetDir: target, existing, files: next, allowRemovals: true, hooks }), /模拟磁盘写入失败/);
  for (const [rel, raw] of existing) assert.equal(fs.readFileSync(path.join(target, rel), 'utf8'), raw);
  assert.equal(fs.existsSync(path.join(target, 'added.md')), false);
});

test('读取目标目录忽略隐藏文件并拒绝符号链接', () => {
  const target = makeTempDir();
  write(target, '固定内容/项目/01-项目.md', { type: 'project', publish: true });
  fs.writeFileSync(path.join(target, '.DS_Store'), 'ignored');
  assert.deepEqual([...readContentDirectory(target).keys()], ['固定内容/项目/01-项目.md']);
  fs.symlinkSync(path.join(target, '固定内容'), path.join(target, '链接目录'));
  assert.throws(() => readContentDirectory(target), /符号链接/);
});

test('diffFiles 区分新增、修改、撤回和未变', () => {
  const existing = new Map([['a', '1'], ['b', '2']]);
  const next = new Map([['b', '2'], ['c', '3']]);
  assert.deepEqual(diffFiles(existing, next), { additions: ['c'], modifications: [], removals: ['a'], unchanged: ['b'] });
});

test('日期对象与字符串的日期键一致', () => {
  const parsed = matter('---\ndate: 2026-12-20\n---\n').data.date;
  assert.ok(parsed instanceof Date);
});
