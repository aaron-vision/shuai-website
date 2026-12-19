# 常帅个人学术网站

Astro 静态网站，部署在 GitHub Pages：

<https://aaron-vision.github.io/shuai-website/>

## 内容维护

网站公开内容的编辑源在 Obsidian 根目录：

```text
~/Documents/obsidian/个人网站/
├── 使用说明.md
├── 固定内容/              # 不常变化的页面内容
│   ├── 页面/              # 首页、研究、论文、随笔、关于我
│   ├── 研究/              # 研究方向
│   ├── 论文/              # 论文分组
│   ├── 项目/              # 科研项目
│   ├── 工作经历/
│   └── 教育经历/
└── 随笔/                  # 经常更新的随笔（文件名编号用于快速查找；网页顺序与编号标签来自 date/order 属性）
    ├── 01-does-decoding-mean-seeing-zh.md
    └── 01-does-decoding-mean-seeing-en.md
```

在该文件夹中编辑 Markdown 后，运行同步和检查：

```bash
cd ~/Documents/GitHub/shuai-website
npm run check:content
```

`npm run check:content` 会把通过校验的公开内容按目录结构同步到 `content/`，并检查首页、研究、论文、随笔和关于我所需的字段。私人规划笔记位于 Obsidian 的 `04_日常工作/个人网站/`，不会进入本仓库。

## 本地开发

```bash
npm install
npm run sync
npm run dev
```

本地地址由 Astro 输出；默认部署路径为 `/shuai-website/`。

```bash
npm run build
npm run preview
```

## 发布

推送 `main` 分支后，`.github/workflows/deploy.yml` 会运行 `npm run build` 并将 `dist/` 发布到 GitHub Pages。首次迁移时需要在 GitHub 仓库的 `Settings → Pages` 把 Source 改为 **GitHub Actions**。

`main` 分支上的旧版静态 HTML 仍作为回退保留；迁移验证完成后再决定是否移入归档文件夹。
