#!/usr/bin/env node
import os from 'node:os';
import path from 'node:path';
import {
  applyContent,
  diffFiles,
  readBaseline,
  readContentDirectory,
  scanPublicSource,
  validatePaths,
  writeBaseline,
} from './lib/sync.mjs';
import { compareStats, summarizeStats, validateContentFiles } from './lib/validate.mjs';

const args = new Set(process.argv.slice(2));
const allowRemovals = args.has('--allow-removals') || args.has('--allow-reductions');
const allowReductions = args.has('--allow-reductions');
const repoRoot = process.cwd();
const sourceInput = process.env.OBSIDIAN_WEBSITE_DIR || path.join(os.homedir(), 'Documents', 'obsidian', '个人网站');
const targetDir = path.resolve(repoRoot, 'content');

const paths = validatePaths({ sourceDir: path.resolve(sourceInput), targetDir, repoRoot });
if (paths.errors.length) {
  console.error('路径检查未通过：');
  for (const message of paths.errors) console.error('  ✗', message);
  process.exit(1);
}

const scanned = scanPublicSource({ sourceDir: paths.sourceDir });
if (scanned.errors.length) {
  console.error('公开内容检查未通过，未修改 content/：');
  for (const message of scanned.errors) console.error('  ✗', message);
  process.exit(1);
}

const validation = validateContentFiles({ files: scanned.files, root: paths.repoRoot });
if (validation.errors.length) {
  console.error('内容校验未通过，未修改 content/：');
  for (const message of validation.errors) console.error('  ✗', message);
  process.exit(1);
}

const existing = readContentDirectory(paths.targetDir);
const diff = diffFiles(existing, scanned.files);
const baseline = readBaseline(paths.repoRoot);
const comparison = compareStats(validation.stats, baseline);

if (comparison.reductions.length && !allowReductions) {
  console.error('检测到内容减少，需要确认后使用 --allow-reductions：');
  for (const item of comparison.reductions) console.error('  ✗', item);
  process.exit(1);
}
if (diff.removals.length && !allowRemovals) {
  console.error('检测到待撤回或改名的公开文件，需要确认后使用 --allow-removals：');
  for (const file of diff.removals) console.error('  ✗', file);
  process.exit(1);
}

try {
  applyContent({ targetDir: paths.targetDir, existing, files: scanned.files, allowRemovals });
  const baselineUpdated = writeBaseline(paths.repoRoot, validation.stats);
  console.log(`公开内容来源：${paths.sourceDir}`);
  console.log(`已同步 ${scanned.files.size} 个文件到 content/`);
  console.log(`新增 ${diff.additions.length}，修改 ${diff.modifications.length}，撤回 ${diff.removals.length}，未变 ${diff.unchanged.length}`);
  for (const file of diff.additions) console.log('  ＋', file);
  for (const file of diff.modifications) console.log('  ～', file);
  for (const file of diff.removals) console.log('  －', file);
  if (baselineUpdated) console.log('已更新 content-baseline.json');
  if (scanned.skipped.length) {
    console.log('未公开文件：');
    for (const item of scanned.skipped) console.log(`  - ${item.path}（${item.reason}）`);
  }
  console.log(`内容统计：${summarizeStats(validation.stats)}`);
} catch (error) {
  console.error('同步未完成，已恢复原有公开副本：', error.message);
  if (error.removals) for (const file of error.removals) console.error('  -', file);
  process.exit(1);
}
