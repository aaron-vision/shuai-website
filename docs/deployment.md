# 部署与验证

## GitHub Actions 工作流

`.github/workflows/deploy.yml`：

| 触发 | 行为 |
|---|---|
| `pull_request` 到 `main` | 运行 `build`：测试、校验、构建、链接检查；不上传/不部署 |
| `push` 到 `main` | `build` 成功后上传 Pages artifact → `deploy` → `verify` 线上验证 |
| `workflow_dispatch` | 在 `main` 上手动执行完整构建、部署和验证 |

权限按任务最小化：顶层仅 `contents: read`；`deploy` 任务单独需要 `pages: write` 和 `id-token: write`；`build`/`verify` 只读。PR 或非 `main` 不部署。页面的 `<meta name="site-build">` 在构建时取 `GITHUB_SHA`（本地取 `local`）。

## GitHub Pages 设置

- 仓库 **Settings → Pages → Build and deployment → Source** 必须为 **GitHub Actions**，不要使用分支根目录部署。
- 首次切换到工作流后检查 `/actions` 中 `Deploy Astro site to GitHub Pages` 的 `headSha`、`conclusion` 和发布环境 URL。
- GitHub Pages 项目地址为 `/shuai-website/`；英文 `/en/` 由 `postbuild.mjs` 生成 `en/index.html` 支撑，`verify` 会按 sitemap 检查实际 URL。
- 旧根目录 HTML/CSS/JS 是历史回退文件，不再进入 Astro 构建/部署。若旧版本依赖已移出的 `assets/` 资源，切换分支根目录前必须先修复，不能直接切回。

## 本地检查与发布步骤

1. `npm run check:content`
2. `npm run sync`（有撤回/数量减少时需要确认和 `--allow-removals` / `--allow-reductions`）
3. `npm test`
4. `npm run validate`
5. `npm run build`
6. `npm run check:links`
7. `npm run preview` 人工检查（中英文、主题、手机宽度、随笔、头像、控制台）
8. **经用户明确确认**后提交并推送 `main`
9. 检查 Actions 结果和 Pages URL；查看 `verify` 是否通过
10. 在私人 `网站推送更新日志.md` 追加本次提交、工作流链接、部署与线上检查结果

## 线上验证

`npm run verify:live` 默认访问 `https://aaron-vision.github.io/shuai-website/`，可用 `SITE_URL` 或 `--url` 覆盖；`--expected` 指定构建版本，否则取 `GITHUB_SHA` / `BUILD_ID` / 本地 dist 的 `site-build`。

验证内容：

- 首页可访问且 `site-build` 等于本次提交。
- `sitemap.xml` 中所有页面为当前路径下的 HTTP 200，且版本标记一致。
- 公开资源白名单全部 HTTP 200 且非空；非 WebP 资源在本地有 dist 时额外比较内容一致。
- `robots.txt` 存在并指向 sitemap。
- 迁移前的备用肖像/素材 README 返回 404 或 410，确认旧资源不再随当前版本提供。
- 连接失败/超时与 HTTP 状态错误分开报告，并有限重试。

网络需要代理时，用 `scutil --proxy` 查看当前 Clash 端口，再把系统当前端口临时赋给 `HTTPS_PROXY` 运行 curl/verify；不要在仓库里写死代理端口、输出 token 或保存 `.git/askpass-gh.sh` 的凭据内容。

## 失败、回退与历史

- `build` 或 `check:links` 失败不会部署；`deploy` 失败不会执行 `verify`。
- 部署成功但 `verify` 失败时，报告必须写清“已部署、验证未通过”及错误，不能报为全部通过。
- 需要回退已上线版本时，用 `git revert <提交>`（或恢复已验证提交）生成新提交，走完整测试/构建/部署/验证流程；不要强推、不要重写公共历史。
- 若回退旧版本会恢复已移出的公开备用肖像，应先保留资源白名单限制再部署，避免重新公开不需要的图片。
- 旧版图片和旧提交仍可能存在于 Git 历史及平台缓存中，仓库清理不等于历史清除。没有明确需要和用户确认时不要重写历史。
