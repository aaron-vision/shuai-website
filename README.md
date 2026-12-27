# 常帅个人学术网站

常帅（Shuai Chang）个人学术网站，使用 Astro 构建静态页面，通过 GitHub Actions 发布到 GitHub Pages。

- 线上网站：<https://aaron-vision.github.io/shuai-website/>
- 英文首页：<https://aaron-vision.github.io/shuai-website/en/>
- 公共仓库：<https://github.com/aaron-vision/shuai-website>

## 快速开始

需要 Node.js `22.23.4` 或兼容版本。

```bash
npm ci
npm run check:content   # 只读检查 Obsidian 公开原稿与 content/ 的差异
npm run sync            # 安全同步公开原稿到 content/（需要本机 Obsidian 公开目录）
npm test                # 自动测试：同步安全、随笔排序、论文复用
npm run validate        # 仅校验仓库里的 content/ 和公开资源白名单
npm run build           # 构建 dist/，并生成 en/index.html
npm run check:links     # 检查站内链接、锚点、SEO 标记和部署文件白名单
npm run preview         # 本地预览，默认 http://127.0.0.1:4321/shuai-website/
npm run verify:live     # 只读检查已部署的线上版本
```

`npm run check:content` 和 `npm run sync` 默认读取 `~/Documents/obsidian/个人网站`，可用环境变量 `OBSIDIAN_WEBSITE_DIR` 覆盖。`npm run validate`、测试和构建不读取本机 Obsidian，云端工作流只使用仓库的 `content/` 副本。

`npm run build` 前会自动运行资源白名单校验，未登记的公开图片或私人文件会阻止构建。

已登记的随笔 SVG 会在构建时内嵌，随深浅主题自动配色，内容保留链接回退。双语插图的路径、配色与登记规则见 [内容指南](docs/content-guide.md)。

## 内容维护

公开内容编辑源在 Obsidian 的 `个人网站/` 文件夹：

```text
个人网站/
├── 00_网站管理.md          # 私人管理入口（不发布）
├── 使用说明.md             # 私人使用说明（不发布）
├── 网站推送更新日志.md      # 私人发布日志（不发布）
├── 模板/                   # 私人模板（不发布）
├── 固定内容/
│   ├── 页面/               # 五个固定页面文案
│   ├── 研究/               # 研究方向（paper_ids 复用论文）
│   ├── 论文/               # 五个论文分组；正文 ### 标题 + - 字段: 值是唯一论文数据源
│   ├── 项目/
│   ├── 工作经历/
│   └── 教育经历/
└── 随笔/                   # 三位编号的中英文随笔
```

- 每个公开笔记必须显式包含 `publish: true`；`publish: false`、缺少标记或放错文件夹都不会导出。
- `content/` 是同步生成的公开副本，不要直接手改。
- 论文只在分组笔记正文中录入一次（`### 论文标题` 开头的 Markdown 小节，不再使用 frontmatter `papers`），首页、研究页和随笔通过论文 `id` 引用。
- 随笔文件名使用 `001-标题-zh.md`、`001-english-title-en.md`；网站顺序由 `date`、`order` 决定，网页编号标签来自 `order`。
- `content-baseline.json` 由同步脚本维护。内容数量减少或需要移除旧公开路径时，同步会停止并列出清单，确认后才带参数执行。
- 网站公开资源必须在 `scripts/lib/assets.mjs` 白名单登记；备用肖像和原始素材只保存在私人知识库，不进入仓库或部署。

更细的字段和流程见 [内容维护指南](docs/content-guide.md)。

## 架构与文档

```text
astro.config.mjs             # base = BASE_PATH || '/shuai-website/'，静态 file 格式
scripts/
├── sync-content.mjs         # 安全同步 CLI（先校验后写入，失败可回滚）
├── check-content.mjs        # 只读差异与校验
├── validate-content.mjs     # 不依赖 Obsidian 的内容校验
├── validate-assets.mjs      # public/ 资源白名单校验
├── check-links.mjs          # dist/ 链接、锚点、SEO 与文件白名单
├── verify-live.mjs          # 部署后版本与线上检查
├── postbuild.mjs            # 生成 /en/ 对应的 en/index.html
└── lib/                     # 内容规则、同步事务、校验与资源清单
src/
├── layouts/BaseLayout.astro # 语义化 head、双语路由、canonical/hreflang、JSON-LD
├── components/              # 五个页面及随笔详情的共享模板
├── pages/                   # 中文根路径、/en/ 英文路径和随笔动态路由
├── lib/                     # 内容读取、路由、页面元信息
├── scripts/site.js          # 主题切换
└── styles/global.css
content/                     # Obsidian 公开内容的生成副本
public/assets/               # 仅登记过的公开图片和图标
test/                        # Node 内置测试框架的自动测试
docs/                        # 架构、内容、部署、排障、决策和优化记录
```

首页双眼主图、三圆彩弧标志与主题图形分别在 `HomePage.astro`、`BrandMark.astro`、`TopicArt.astro` 中生成静态 SVG。深浅主题颜色和线宽见 `global.css`。

- [架构说明](docs/architecture.md)
- [内容维护指南](docs/content-guide.md)
- [部署与验证](docs/deployment.md)
- [故障排查](docs/troubleshooting.md)
- [技术决策记录](docs/decisions.md)
- [V2 优化方案与执行记录](docs/optimization-v2.md)

Visual Lab 视觉实验室本轮暂不制作，页面中没有入口或占位内容；后续增加时需同时扩展内容白名单、校验、页面和测试。

## 发布流程

1. 在 Obsidian 修改内容，运行 `npm run check:content`，再运行 `npm run sync`。
2. 本地验证：`npm test && npm run validate && npm run build && npm run check:links && npm run preview`。
3. 经用户明确确认后，提交并推送 `main`。
4. GitHub Actions 运行测试、校验、构建和链接检查，部署 Pages，再由 `verify` 任务检查线上版本标记、页面、资源和已下架的备用肖像。
5. 部署和线上验证完成后，把提交号、工作流链接、部署和验证结果追加到私人 `网站推送更新日志.md`。本地日志不进入本仓库。

GitHub Pages 的 Source 必须为 **GitHub Actions**。旧版静态 HTML/CSS/JS 仍在仓库根目录作为历史回退文件保留，不参与 Astro 构建；不要再用分支根目录作为生产发布方式。

本项目不使用 cookie、统计脚本或追踪代码。已有公开身份信息仅包括网站展示的学术资料、Google Scholar 和已确认公开邮箱。
