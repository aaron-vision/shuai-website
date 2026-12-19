#!/usr/bin/env node
// 校验仓库中的公开副本及基线；云端与本地共用，不读取本机 Obsidian。
import path from 'node:path';
import { readBaseline, readContentDirectory } from './lib/sync.mjs';
import { summarizeStats, validateContentFiles } from './lib/validate.mjs';

const repoRoot = process.cwd();
const contentDir = path.resolve(repoRoot, 'content');
const files = readContentDirectory(contentDir);
const baseline = readBaseline(repoRoot);
const result = validateContentFiles({
  dir: contentDir,
  files,
  root: repoRoot,
  baseline,
});
const errors = [...result.errors];
if (!baseline) errors.unshift('缺少 content-baseline.json');
if (!files.size) errors.unshift('content/ 中没有公开 Markdown');

if (errors.length) {
  console.error('公开内容校验未通过：');
  for (const message of [...new Set(errors)]) console.error('  ✗', message);
  process.exit(1);
}
console.log(`仓库内容校验通过（${files.size} 个文件）：${summarizeStats(result.stats)}`);
