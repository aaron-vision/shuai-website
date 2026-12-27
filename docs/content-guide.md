# 内容维护指南

## 1. 公开范围与授权

- 编辑源是 Obsidian 的 `个人网站/`。网站仓库中的 `content/` 由同步脚本生成，禁止直接修改。
- 只有 `固定内容/` 和 `随笔/` 中 frontmatter 为 `publish: true` 的 Markdown 才允许进入 `content/`。
- `publish: false`、缺少 `publish`、非布尔值、未知内容类型、错误文件夹、模板、管理文件、日志、私人备注都会被跳过或报错。
- 同步会拒绝 Obsidian 内部双链/嵌入、Dataview、`%%` 注释、本机绝对路径、危险 HTML/脚本和越界路径；发现错误时不写入任何文件。
- 公开副本只包含所选 Markdown 原文，网站可能只渲染其中部分字段，因此不要把私人备注写进公开笔记。

## 2. 内容类型与目录

| `type` | 目录 | 说明 |
|---|---|---|
| `home`、`research-index`、`publications-index`、`writing-index`、`about` | `固定内容/页面/` | 五个页面各恰好一份 |
| `research-topic` | `固定内容/研究/` | 正文必须包含 `## 中文` 与 `## English`；用 `paper_ids` 引用论文，`essay_slugs` 可选 |
| `publication-group` | `固定内容/论文/` | 在正文 `## 主要作者` / `## 其他合作` 下用 `### 标题` + `- 字段: 值` 维护论文记录（不用 YAML `papers`） |
| `project` | `固定内容/项目/` | `role: pi` 或 `participant` |
| `work`、`education` | `固定内容/工作经历/`、`固定内容/教育经历/` | 按 `order` 升序，当前为时间倒序 |
| `essay` | `随笔/` | 中文必需，英文可选；同一 `slug` 一对文件 |

所有公开笔记必须写 `type`、`publish: true`。双语字段使用 `_zh` / `_en` 成对填写（教育/工作经历的空 `description_*` 可留空字符串）。

## 3. 论文：单一数据源

论文只在 `固定内容/论文/*.md` 的**正文**中维护一次；frontmatter 只保留 `type`、`publish`、`order`、`slug`、`title_zh/en`、`subtitle_zh/en`，不再包含 `papers` 属性。每篇论文是一个 `### 论文标题` 小节，下面逐行写 `- 字段名: 内容`：

```markdown
## 主要作者

### Imageless imagery in aphantasia revealed by early visual cortex decoding

- id: chang-2025-aphantasia
- year: 2025
- role: 第一作者
- authors: Chang, S., Zhang, X., Cao, Y., Pearson, J., & Meng, M.
- journal: Current Biology
- volume: 35
- issue: 3
- pages: 591–599.e4
- doi: https://doi.org/10.1016/j.cub.2024.12.012
- featured_home: true
- featured_order: 1

## 其他合作

### 合作论文标题

- id: coauthor-2025-topic
- year: 2025
- role: 合作作者
- authors: Other, A., Chang, S., & Another, B.
- journal: Journal Name
- volume: 5
- issue: 1
- pages: 20–30
- doi: https://doi.org/10.1000/topic
- featured_home: false
```

正文解析器 `parsePublicationBody` 的规则：

- 只允许 `## 主要作者`、`## 其他合作`、`### 论文完整标题` 和 `- 字段名: 内容` 行；正文不写解释段落，避免编辑内容被漏读。没有某类时可省略该小节，但至少保留一篇论文。
- 必填字段：`id`、`year`、`role`、`authors`、`journal`、`volume`、`pages`、`doi`；`issue` 可省略或留空（`- issue:`）；`featured_home` 省略时为 `false`，若写必须为 `true`/`false`；`featured_order` 在首页论文上必须是整数。标题来自 `###`，不允许再写 `title` 字段。
- `id` 全局唯一，小写字母/数字/连字符；发布后不要改动。`doi` 全局唯一且必须为 `https://doi.org/...`。未知字段、重复字段、缺字段、格式错误会报告文件及行号并阻止同步/构建。
- `role` 只能是：第一作者、共同第一作者、通讯作者、共同通讯作者、合作作者。`合作作者` 自动归入折叠的“其他合作”，其他角色归入“主要作者”。
- `authors` 使用已核实顺序，必须包含 `Chang, S.`；完整引用由结构化字段组装，`Chang, S.` 会被加粗。
- `featured_home: true` 的论文进入首页代表论文，按 `featured_order` 排序，最多 4 篇；`featured_order` 在首页论文中唯一。
- 研究方向的 `paper_ids` 按顺序引用代表论文；同一论文在首页、研究页、论文页和随笔详情复用。
- 缺失 DOI、作者、年份，重复 ID/DOI，悬空引用均会阻止校验；新增论文不需要改 JavaScript 或固定数量。`content-baseline.json` 随安全同步更新，数量减少需要确认。
- 模板：`模板/论文录入模板.md` 与 `模板/论文分组模板.md`。

## 4. 随笔

文件名规则：

```text
随笔/001-解码出信息就等于看见了吗-zh.md
随笔/001-does-decoding-mean-seeing-en.md
```

- 中文文件必需，英文可选；必须使用三位编号、连字符、`-zh.md` / `-en.md` 后缀，中英文编号相同。
- frontmatter：`type: essay`、`publish`、`slug`、`lang`、`title`、`category`、`order`、`date`、`featured_home`；可选 `link_url`、`link_label`、`paper_ids`。
- 文件名仅用于 Obsidian 查找和排序，并且编号固定；网页顺序按日期倒序、同日 `order` 升序、再按 `slug`。`date` 可为 YAML 日期或 `YYYY-MM-DD` 字符串，也可写 `date: ''`（排在最后）。不支持其他日期格式。
- 网页编号标签来自 `order` 并至少两位补零；首页展示标记为 `featured_home: true` 的第一篇，否则取列表第一篇。
- 没有英文版本时，中文列表和中文详情正常生成；英文列表显示中文原文并带 `Chinese original · 中文原文` 标注，链接到中文详情，不生成 `/en/writing/<slug>.html`。英文列表可链接中文原稿，英文导航切换回中文随笔列表。
- 每篇中文随笔生成 `writing/<slug>.html`，有英文译文再生成 `en/writing/<slug>.html`；列表保留 `writing.html#<slug>` 锚点兼容旧链接。
- 详情页读取 `paper_ids` 显示相关论文与 DOI 链接。

## 5. 页面文案与关于我

- 页面字段保持扁平 frontmatter（如 `title_zh/en`、`headline_zh/en`、`lead_zh/en`），不要改成嵌套对象。
- `headline_zh/en` 只允许纯文本以及 `<br>`、`<span class="blue">…</span>`、`<i>…</i>`，其他 HTML 会在校验时报错。
- 关于我：`portrait` 必须是 `assets/images/portraits/` 中的正式头像且在 `scripts/lib/assets.mjs` 白名单中；`portrait_alt_zh/en` 为对应替代文本；`honors_zh/en` 必须数量一致、至少一项；`collaboration_*` 用于“交流与合作”栏目。
- 其他字段见 `scripts/lib/rules.mjs` 的 `ALLOWED_FIELDS` / `REQUIRED_FIELDS`，新增类型或字段需同步更新读取逻辑、模板和校验。

## 6. 同步、基线与撤回

```bash
npm run check:content
npm run sync
npm run sync -- --allow-removals
npm run sync -- --allow-reductions
```

- `check:content` 为只读检查；存在待同步差异、校验错误或基线减少时以非零状态退出。
- `sync` 先完整校验候选集，再比较 `content/`；无移除时以临时文件替换并保留最后文件；写入失败会把已写入文件恢复为旧内容并移除本次新增文件。
- 有旧路径待撤回/改名时，未传 `--allow-removals` 不写任何文件。
- 相对 `content-baseline.json` 出现数量或论文 ID/随笔 slug 减少时，需要 `--allow-reductions`；正常新增（数量增加）直接通过并更新基线。
- `validate` 校验 `content/` 和基线的精确一致，并核对资源白名单。`content/` 必须来自同步，不能手工改。
- `test/` 使用临时目录测试漏标、草稿、越界、写入失败回滚、日期对象/字符串、缺译文、论文复用等，不会接触真实 Obsidian 笔记。

## 7. 公开资源与素材归档

- 允许部署的资源只有 `scripts/lib/assets.mjs` 的 `PUBLIC_ASSET_MANIFEST`：当前 9 个（3 个站点图标、手绘头像、社交分享封面、001 的苹果与解码中英文 SVG 共 4 张）。
- 文章插图按详情页位置引用：中文 `../assets/images/essays/`，英文 `../../assets/images/essays/`。使用 `[![替代文本](路径)](路径)` 单独成段，下一段用斜体图注，首两段留给首页摘要。构建时只把白名单内的 SVG 内嵌并继承主题变量，点击用原生对话框放大，关闭后恢复原位；外链或未登记的图片保持普通 `<img>`。SVG 可保留 `var(--art-…, 深色默认值)` 回退，不要写死浅色背景或嵌入 `<style>`。独立访问 SVG 时使用深色默认值。
- `public/` 不允许未登记文件；`npm run validate` 和 `prebuild` 均会校验，`check:links` 再次检查最终 `dist/` 只能包含白名单图片和页面/元信息/`_astro` 资源。
- 正式头像为原透明 PNG 的 900×1125 WebP 优化版本（保留透明与肩部淡出），原始 PNG、备选与原始肖像存私人 `04_日常工作/个人网站/网站素材/头像原图与备选/`，不进入仓库。历史已提交旧图不会从 Git 历史自动消失，非必要不要重写历史。
- 分享封面源 SVG 在 `docs/assets/og-cover.svg`，输出 `public/assets/images/sharing/og-cover.png`（1200×630）。

## 8. 本地预览检查

`npm run preview` 后至少检查：中文和英文首页/五个固定页/随笔详情、导航与语言切换、深浅主题、320/390/821/1280px 无横向溢出、论文折叠、随笔编号与时间、头像与分享图、键盘焦点、控制台错误、旧锚点 `writing.html#does-decoding-mean-seeing`。当前 Visual Lab 不制作、不生成入口。
