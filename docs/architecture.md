# 架构说明

## 构建与路由

- Astro 7 静态构建，`output: 'static'`、`build.format: 'file'`；`base` 默认 `/shuai-website/`，可由 `BASE_PATH` 在构建时覆盖，`site` 目前为 `https://aaron-vision.github.io`。
- 中文地址保持旧路径：`index.html`、`research.html`、`publications.html`、`writing.html`、`about.html`。
- 英文地址：`en/`、`en/research.html`、`en/publications.html`、`en/writing.html`、`en/about.html`。
- 随笔动态路由：`writing/[slug].html` 与有译文时的 `en/writing/[slug].html`。
- Astro 在 `file` 格式下把 `src/pages/en/index.astro` 输出为 `dist/en.html`；`scripts/postbuild.mjs` 复制为 `dist/en/index.html`，使 canonical/nav 的 `/en/` 可直接访问。`en.html` 也保留。
- `src/lib/routes.js` 集中管理所有内部路径和语言切换路径；`withBase` 处理子路径前缀。不要在其他组件里硬编码 `/shuai-website/` 或英文页面地址。
- `sitemap.xml.js` 与 `robots.txt.js` 是静态端点，列出 10 个固定页面及全部可用随笔语言版本。GitHub Pages 项目子路径下的 `robots.txt` 不是域名根目录规则，应在独立域名后再配置根规则。

## 语言、主题与无障碍

- 每页只输出一种 `html lang`（`zh-CN` 或 `en`），由 URL 决定；模板中的 `_zh`/`_en` 配对文本由 CSS 根据 `html[lang]` 显示对应一种，关闭 JavaScript 仍可读。
- 无英文译文的随笔在英文列表以 `.content-fallback[lang="zh-CN"]` 单独显示中文标题/摘要，并标注中文原文；CSS 仅对该类回退内容放行，不改变普通双语配对隐藏规则。
- 语言按钮是普通 `<a id="language">`，链接到当前页面另一语言的对应地址或另一语言列表/原文；不依赖 JS，也不因本地存储把显式访问的语言 URL 强制跳转。默认访客访问中文根路径看到中文，访问 `/en/` 看到英文。
- 深浅模式使用 `localStorage['homepage-appearance']`，head 内联脚本避免闪烁，`site.js` 切换与更新 aria-label。
- 首页双眼图由 `HomePage.astro` 在构建时生成。`BrandMark.astro` 用于页头和页脚，`TopicArt.astro` 依据研究方向或论文分组的 slug 选择图形。三者均不依赖浏览器脚本。
- 所有页面提供键盘焦点轮廓、语义化 landmark、`prefers-reduced-motion` 降级。

## 共享页面组件

```text
src/layouts/BaseLayout.astro
src/components/{HomePage,ResearchPage,PublicationsPage,WritingPage,EssayPage,AboutPage}.astro
src/pages/*.astro                 # 中文薄包装
src/pages/en/*.astro              # 英文薄包装
src/pages/{writing,en/writing}/[slug].astro
```

`BaseLayout` 统一输出 `<title>`、description、canonical、`alternate hreflang`（`zh-CN`、`en`、`x-default`，仅真实对应页面）、Open Graph、Twitter Card、分享图、`Person` JSON-LD、`meta[name=site-build]`、导航和页脚。首页不回头像；品牌“常帅 Shuai Chang”链接关于我；页脚保留 Google Scholar 与公开邮箱，不加入 ORCID。

`src/lib/page-meta.js` 保存固定页中英文 SEO 文案、公开姓名/邮箱/Scholar 地址及文本截断工具；随笔详情标题、摘要由文章内容生成。`src/lib/content.js` 读取 `content/` 并为页面提供结构化数据、引用 HTML、排序与关联解析；正文 Markdown 中的原始 HTML 会转义。

## 内容读取与安全边界

`scripts/lib/rules.mjs` 定义类型、目录、必填/允许字段、作者角色；`scripts/lib/sync.mjs` 实现递归扫描、路径校验、危险内容检测、差异计算、带回滚的写入事务；`scripts/lib/validate.mjs` 检查结构、唯一性、引用、基线并统计；`src/lib/content.js` 的 `createContentStore` 负责解析复用。脚本、测试、页面共用的规则不会在多个地方散落。

`content-baseline.json` 是动态内容统计和论文 ID/随笔 slug 列表，不是固定预期数量；它随安全同步更新，用于阻止意外减少并在 `validate` 中防止绕过同步直接改副本。

## 静态资源

- `scripts/lib/assets.mjs` 是唯一公开资源清单：3 个 favicon/touch icon、正式头像 WebP、分享封面 PNG。
- `scripts/validate-assets.mjs` 在 `prebuild` 和 `validate` 时扫描 `public/`，阻止未登记或缺失资源。
- `scripts/check-links.mjs` 解析 `dist/` HTML/CSS，核对站内路径、锚点、canonical/OG/JSON-LD/版本标记，并限制 dist 文件类型和资源清单。
- `scripts/verify-live.mjs` 用 curl 检查部署后的首页、sitemap、页面版本标记、公开资源、robots 和已下架备用资源返回 404/410。网络错误与 HTTP 错误分开报告。必要时通过环境变量配置系统代理，不写死端口或令牌。

## 有意暂缓的部分

Visual Lab 本轮不制作，不创建页面、入口、内容类型或占位说明。后续加入时需新增类型映射、校验和测试、组件/路由、资源清单、sitemap 与文档，并保证演示无数据收集、安全提示和减少动态效果支持。
