import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { EXCLUDED_FOLDERS, FOLDER_BY_TYPE, PRIVATE_TYPES } from './rules.mjs';

const toPosix = (value) => value.split(path.sep).join('/');
const inside = (parent, child) => {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};
const isMarkdown = (rel) => rel.endsWith('.md') && !rel.split('/').some((part) => part.startsWith('.') || part === '优化备份');

function resolveThroughExistingAncestor(input) {
  const absolute = path.resolve(input);
  const missing = [];
  let current = absolute;
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    missing.unshift(path.basename(current));
    current = parent;
  }
  return path.join(fs.realpathSync(current), ...missing);
}

export function validatePaths({ sourceDir, targetDir = null, repoRoot = process.cwd() }) {
  const errors = [];
  if (!fs.existsSync(sourceDir)) return { errors: [`找不到 Obsidian 网站目录：${sourceDir}`], sourceDir: null, targetDir: null, repoRoot: null };
  const realSource = fs.realpathSync(sourceDir);
  const realRoot = fs.realpathSync(repoRoot);
  let realTarget = targetDir ? resolveThroughExistingAncestor(targetDir) : null;
  if (realTarget) {
    if (fs.existsSync(realTarget) && fs.lstatSync(realTarget).isSymbolicLink()) {
      errors.push('content 目标目录不能是符号链接');
    }
    if (!inside(realRoot, realTarget) || realTarget === realRoot) errors.push('content 目标必须位于网站仓库内部');
    if (inside(realSource, realRoot) || inside(realRoot, realSource)) errors.push('Obsidian 网站目录不能与网站仓库互相包含');
    if (inside(realSource, realTarget) || inside(realTarget, realSource)) errors.push('来源目录与公开副本目录不能重叠');
  }
  return { errors, sourceDir: realSource, targetDir: realTarget, repoRoot: realRoot };
}

function walk(dir, base = dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`不允许符号链接：${toPosix(path.relative(base, full))}`);
    if (entry.isDirectory()) files.push(...walk(full, base));
    else if (entry.isFile() && isMarkdown(toPosix(path.relative(base, full)))) {
      files.push(toPosix(path.relative(base, full)));
    }
  }
  return files.sort();
}

function findUnsafe({ data, body, file }) {
  const reasons = [];
  const allText = `${JSON.stringify(data)}\n${body}`;
  if (/\[\[|\!\[\[/.test(allText)) reasons.push('包含 Obsidian 内部双链或嵌入');
  if (/%%/.test(allText)) reasons.push('包含 Obsidian 注释 %%');
  if (/```\s*dataview|dataviewjs|<%/.test(allText)) reasons.push('包含 Dataview 或模板查询');
  if (/\/Users\/|\/private\/|\/var\/folders\/|[A-Za-z]:\\\\/.test(allText)) reasons.push('包含本机绝对路径');
  if (/(?:javascript:|data:text\/html|<script|<iframe|<object|<embed|\son\w+\s*=)/i.test(allText)) reasons.push('包含不安全的 HTML/链接');
  if (/(?:href|src)\s*=\s*["'](?:file:|obsidian:)/i.test(allText)) reasons.push('包含本地附件链接');
  return reasons.map((reason) => `${file}: ${reason}`);
}

export function scanPublicSource({ sourceDir }) {
  const files = new Map();
  const skipped = [];
  const errors = [];
  const essayPrefixes = new Map();
  let markdownFiles = [];
  try {
    markdownFiles = walk(sourceDir);
  } catch (error) {
    errors.push(error.message);
    return { files, skipped, errors };
  }

  for (const rel of markdownFiles) {
    const segments = rel.split('/');
    if (segments.some((segment) => EXCLUDED_FOLDERS.includes(segment))) {
      skipped.push({ path: rel, reason: '模板目录不参与发布' });
      continue;
    }
    const raw = fs.readFileSync(path.join(sourceDir, rel), 'utf8');
    let parsed;
    try {
      parsed = matter(raw);
    } catch (error) {
      errors.push(`${rel}: frontmatter 解析失败：${error.message}`);
      continue;
    }
    const data = parsed.data || {};
    const body = parsed.content.trim();
    const type = data.type;
    const expectedDir = FOLDER_BY_TYPE[type];
    const folder = path.posix.dirname(rel);
    const isRootFile = !rel.includes('/');

    if (PRIVATE_TYPES.has(type) && (isRootFile || folder === '')) {
      skipped.push({ path: rel, reason: `私人管理文件（${type}）` });
      continue;
    }
    if (!expectedDir) {
      if (data.publish === true) errors.push(`${rel}: 类型 "${type ?? ''}" 不在公开白名单中`);
      else skipped.push({ path: rel, reason: '非公开网站内容' });
      continue;
    }
    if (folder !== expectedDir) {
      if (data.publish === false) skipped.push({ path: rel, reason: '草稿（publish: false）' });
      else errors.push(`${rel}: 应放在「${expectedDir}/」中`);
      continue;
    }
    if (data.publish === false) {
      skipped.push({ path: rel, reason: '草稿（publish: false）' });
      continue;
    }
    if (data.publish !== true) {
      errors.push(`${rel}: 缺少布尔值 publish: true，禁止导出`);
      continue;
    }
    if (type === 'essay') {
      const match = path.posix.basename(rel).match(/^(\d{3})-.+-(zh|en)\.md$/);
      if (!match) {
        errors.push(`${rel}: 随笔文件名需为「三位编号-标题-zh.md」或「三位编号-标题-en.md」`);
        continue;
      }
      if (match[2] !== data.lang) {
        errors.push(`${rel}: 文件名语言后缀与 lang: ${data.lang ?? ''} 不一致`);
        continue;
      }
      const prefix = match[1];
      const key = `${data.slug}:${data.lang}`;
      if (!essayPrefixes.has(prefix)) essayPrefixes.set(prefix, new Map());
      if (essayPrefixes.get(prefix).has(key)) errors.push(`${rel}: 同一编号重复的 slug/lang：${key}`);
      essayPrefixes.get(prefix).set(key, data.slug);
    }
    const unsafe = findUnsafe({ data, body, file: rel });
    if (unsafe.length) {
      errors.push(...unsafe);
      continue;
    }
    files.set(rel, raw);
  }

  const prefixBySlug = new Map();
  for (const [prefix, items] of essayPrefixes) {
    for (const key of items.keys()) {
      const [slug, lang] = key.split(':');
      if (!prefixBySlug.has(slug)) prefixBySlug.set(slug, { prefix, langs: new Set() });
      const item = prefixBySlug.get(slug);
      if (item.prefix !== prefix) errors.push(`随笔 ${slug} 的中英文文件名编号不一致`);
      if (item.langs.has(lang)) errors.push(`随笔 ${slug} 存在重复的 ${lang} 文件`);
      item.langs.add(lang);
    }
  }
  for (const [slug, item] of prefixBySlug) {
    if (!item.langs.has('zh')) errors.push(`随笔 ${slug} 缺少中文原稿`);
  }
  return { files, skipped, errors };
}

export function readContentDirectory(targetDir) {
  const files = new Map();
  if (!targetDir || !fs.existsSync(targetDir)) return files;
  const walkTarget = (dir, base = dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      const rel = toPosix(path.relative(base, full));
      if (entry.isSymbolicLink()) throw new Error(`content/ 中不允许符号链接：${rel}`);
      if (entry.isDirectory()) walkTarget(full, base);
      else if (entry.isFile() && rel.endsWith('.md')) files.set(rel, fs.readFileSync(full, 'utf8'));
    }
  };
  walkTarget(targetDir);
  return new Map([...files.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

export function diffFiles(existing, next) {
  const additions = [];
  const modifications = [];
  const removals = [];
  const unchanged = [];
  for (const [file, raw] of next) {
    if (!existing.has(file)) additions.push(file);
    else if (existing.get(file) !== raw) modifications.push(file);
    else unchanged.push(file);
  }
  for (const file of existing.keys()) if (!next.has(file)) removals.push(file);
  return { additions, modifications, removals, unchanged };
}

function checkRelativeFile(rel) {
  if (!rel || path.posix.isAbsolute(rel) || rel.split('/').some((part) => part === '..' || part === '.' || part === '')) {
    throw new Error(`非法内容路径：${rel}`);
  }
}

// 只写入校验后的变更；写入失败时恢复所有已经改动的文件。删除仅限公开副本中待撤回的 Markdown。
export function applyContent({ targetDir, existing, files, allowRemovals = false, hooks = {} }) {
  const diff = diffFiles(existing, files);
  if (diff.removals.length && !allowRemovals) {
    const error = new Error(`存在 ${diff.removals.length} 个待撤回文件，需要用户确认后传入 allowRemovals`);
    error.code = 'REMOVALS_REQUIRED';
    error.removals = diff.removals;
    throw error;
  }
  const applied = [];
  try {
    for (const rel of [...diff.additions, ...diff.modifications]) {
      checkRelativeFile(rel);
      hooks.beforeWrite?.(rel);
      const dest = path.join(targetDir, rel);
      const tmp = `${dest}.tmp-${process.pid}-${Date.now()}`;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(tmp, files.get(rel), 'utf8');
      fs.renameSync(tmp, dest);
      applied.push({ rel, kind: 'write' });
    }
    for (const rel of diff.removals) {
      checkRelativeFile(rel);
      hooks.beforeRemove?.(rel);
      const dest = path.join(targetDir, rel);
      fs.unlinkSync(dest);
      applied.push({ rel, kind: 'remove' });
    }
  } catch (error) {
    for (const item of applied.reverse()) {
      const dest = path.join(targetDir, item.rel);
      try {
        if (existing.has(item.rel)) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, existing.get(item.rel), 'utf8');
        } else if (fs.existsSync(dest)) {
          fs.unlinkSync(dest);
        }
      } catch {
        // 保留原始错误；已恢复的错误不覆盖原始原因。
      }
    }
    throw error;
  }
  return diff;
}

export function readBaseline(repoRoot) {
  const file = path.join(repoRoot, 'content-baseline.json');
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function writeBaseline(repoRoot, stats) {
  const file = path.join(repoRoot, 'content-baseline.json');
  const next = `${JSON.stringify(stats, null, 2)}\n`;
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === next) return false;
  fs.writeFileSync(file, next, 'utf8');
  return true;
}
