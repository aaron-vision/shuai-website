#!/usr/bin/env node
// 只读检查 Obsidian 公开内容与网站副本，不写入 content/ 或 baseline。
import os from 'node:os';
import path from 'node:path';
import {
  diffFiles,
  readBaseline,
  readContentDirectory,
  scanPublicSource,
  validatePaths,
} from './lib/sync.mjs';
import { compareStats, summarizeStats, validateContentFiles } from './lib/validate.mjs';

const repoRoot = process.cwd();
const sourceInput = process.env.OBSIDIAN_WEBSITE_DIR || path.join(os.homedir(), 'Documents', 'obsidian', '个人网站');
const targetDir = path.resolve(repoRoot, 'content');
const paths = validatePaths({ sourceDir: path.resolve(sourceInput), targetDir, repoRoot });
const errors = [...paths.errors];

if (!errors.length) {
  const scanned = scanPublicSource({ sourceDir: paths.sourceDir });
  errors.push(...scanned.errors);
  if (!scanned.errors.length) {
    const validation = validateContentFiles({ files: scanned.files, root: paths.repoRoot });
    errors.push(...validation.errors);
    if (validation.stats) {
      const existing = readContentDirectory(paths.targetDir);
      const diff = diffFiles(existing, scanned.files);
      const baseline = readBaseline(paths.repoRoot);
      const comparison = compareStats(validation.stats, baseline);
      const pending = diff.additions.length + diff.modifications.length + diff.removals.length;
      console.log(`公开内容来源：${paths.sourceDir}`);
      console.log(`统计：${summarizeStats(validation.stats)}`);
      console.log(`与 content/ 比较：新增 ${diff.additions.length}，修改 ${diff.modifications.length}，撤回 ${diff.removals.length}，未变 ${diff.unchanged.length}`);
      for (const file of diff.additions) console.log('  ＋（待同步）', file);
      for (const file of diff.modifications) console.log('  ～（待同步）', file);
      for (const file of diff.removals) console.log('  －（待撤回）', file);
      if (scanned.skipped.length) {
        console.log('未进入公开范围：');
        for (const item of scanned.skipped) console.log(`  - ${item.path}（${item.reason}）`);
      }
      if (!baseline) errors.push('缺少 content-baseline.json，请运行安全同步生成');
      if (comparison.reductions.length) {
        errors.push('相对上次基线存在内容减少（需确认后使用 sync --allow-reductions）：');
        for (const item of comparison.reductions) errors.push(item);
      }
      if (pending > 0) errors.push('Obsidian 原稿与 content/ 不一致，请运行 npm run sync');
      else if (!errors.length) console.log('内容检查通过：Obsidian 原稿与公开副本一致。');
    }
  }
}

if (errors.length) {
  console.error('内容检查未通过（未修改任何文件）：');
  for (const message of [...new Set(errors)]) console.error('  ✗', message);
  process.exit(1);
}
