import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

// 从 Obsidian 根目录的公开内容文件夹同步到网站仓库的 content/。
// 只同步带受支持 type 且未标记 publish: false 的 Markdown 文件；私人规划笔记位于另一文件夹，不会进入这里。
const DEFAULT_SOURCE = '/Users/aaron/Documents/obsidian/个人网站';
const sourceDir = process.env.OBSIDIAN_WEBSITE_DIR || DEFAULT_SOURCE;
const targetDir = path.resolve(process.cwd(), 'content');

const allowedTypes = new Set([
  'home',
  'research-index',
  'research-topic',
  'publications-index',
  'publication-group',
  'project',
  'writing-index',
  'essay',
  'about',
  'work',
  'education',
]);

if (!fs.existsSync(sourceDir)) {
  console.error(`找不到公开内容文件夹：${sourceDir}`);
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });

const sourceFiles = fs.readdirSync(sourceDir).filter((name) => name.endsWith('.md')).sort();
const synced = [];
const skipped = [];
const errors = [];
const essayKeys = new Set();

for (const name of sourceFiles) {
  const raw = fs.readFileSync(path.join(sourceDir, name), 'utf8');
  let parsed;
  try {
    parsed = matter(raw);
  } catch (error) {
    errors.push(`${name}: frontmatter 解析失败：${error.message}`);
    continue;
  }
  const data = parsed.data || {};
  if (data.publish === false) {
    skipped.push(`${name}（publish: false）`);
    continue;
  }
  if (!allowedTypes.has(data.type)) {
    skipped.push(`${name}（非网站内容类型）`);
    continue;
  }
  if (data.type === 'essay') {
    if (!data.slug || !data.lang || !data.title) {
      errors.push(`${name}: 随笔需要 slug、lang 和 title`);
      continue;
    }
    const key = `${data.slug}:${data.lang}`;
    if (essayKeys.has(key)) {
      errors.push(`${name}: 存在重复的 slug/lang：${key}`);
      continue;
    }
    essayKeys.add(key);
  }
  if (data.type === 'publication-group' && !data.slug) {
    errors.push(`${name}: 论文分组需要 slug`);
    continue;
  }
  fs.writeFileSync(path.join(targetDir, name), raw, 'utf8');
  synced.push(name);
}

for (const name of fs.readdirSync(targetDir).filter((file) => file.endsWith('.md'))) {
  if (!synced.includes(name)) fs.unlinkSync(path.join(targetDir, name));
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
