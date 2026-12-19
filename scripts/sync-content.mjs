import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

// 从 Obsidian 根目录的公开内容文件夹同步到网站仓库的 content/。
// 只同步带受支持 type 且未标记 publish: false 的 Markdown 文件；私人规划笔记位于另一文件夹，不会进入这里。
const DEFAULT_SOURCE = '/Users/aaron/Documents/obsidian/个人网站';
const sourceDir = process.env.OBSIDIAN_WEBSITE_DIR || DEFAULT_SOURCE;
const targetDir = path.resolve(process.cwd(), 'content');

const folderByType = {
  home: '固定内容/页面',
  'research-index': '固定内容/页面',
  'publications-index': '固定内容/页面',
  'writing-index': '固定内容/页面',
  about: '固定内容/页面',
  'research-topic': '固定内容/研究',
  'publication-group': '固定内容/论文',
  project: '固定内容/项目',
  essay: '随笔',
  work: '固定内容/工作经历',
  education: '固定内容/教育经历',
};

function walkMarkdown(dir, base = dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkMarkdown(full, base));
    } else if (entry.name.endsWith('.md')) {
      files.push(path.relative(base, full));
    }
  }
  return files.sort();
}

if (!fs.existsSync(sourceDir)) {
  console.error(`找不到公开内容文件夹：${sourceDir}`);
  process.exit(1);
}

fs.rmSync(targetDir, { recursive: true, force: true });
fs.mkdirSync(targetDir, { recursive: true });

const sourceFiles = walkMarkdown(sourceDir);
const synced = [];
const skipped = [];
const errors = [];
const essayKeys = new Set();

for (const relPath of sourceFiles) {
  const raw = fs.readFileSync(path.join(sourceDir, relPath), 'utf8');
  let parsed;
  try {
    parsed = matter(raw);
  } catch (error) {
    errors.push(`${relPath}: frontmatter 解析失败：${error.message}`);
    continue;
  }
  const data = parsed.data || {};
  if (data.publish === false) {
    skipped.push(`${relPath}（publish: false）`);
    continue;
  }
  const expectedFolder = folderByType[data.type];
  if (!expectedFolder) {
    skipped.push(`${relPath}（非网站内容类型）`);
    continue;
  }
  const folder = path.dirname(relPath);
  if (folder !== expectedFolder) {
    errors.push(`${relPath}: 应放在「${expectedFolder}/」文件夹中`);
    continue;
  }
  if (data.type === 'essay') {
    if (!data.slug || !data.lang || !data.title) {
      errors.push(`${relPath}: 随笔需要 slug、lang 和 title`);
      continue;
    }
    const key = `${data.slug}:${data.lang}`;
    if (essayKeys.has(key)) {
      errors.push(`${relPath}: 存在重复的 slug/lang：${key}`);
      continue;
    }
    essayKeys.add(key);
  }
  if (data.type === 'publication-group' && !data.slug) {
    errors.push(`${relPath}: 论文分组需要 slug`);
    continue;
  }
  const target = path.join(targetDir, relPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, raw, 'utf8');
  synced.push(relPath);
}

console.log(`公开内容来源：${sourceDir}`);
console.log(`已同步 ${synced.length} 个文件到 content/`);
for (const name of synced) console.log('  ✓', name);
if (skipped.length) {
  console.log('已跳过：');
  for (const item of skipped) console.log('  -', item);
}
if (errors.length) {
  console.error('发现内容错误：');
  for (const message of errors) console.error('  ✗', message);
  process.exit(1);
}
