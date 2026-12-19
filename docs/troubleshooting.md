# 故障排查

## 内容同步

| 报错 | 原因 | 处理 |
|---|---|---|
| `缺少布尔值 publish: true` | 公开内容未写授权或写成字符串 | 在该笔记 frontmatter 显式添加 `publish: true`；草稿写 `false` |
| `应放在「…」中` | `type` 与文件夹不匹配 | 按 `scripts/lib/rules.mjs` 的映射移动到正确目录 |
| `包含 Obsidian 内部双链/嵌入` | 公开笔记里出现 `[[...]]` 或 `![[...]]` | 改为普通链接或删除，私下关联放在私人笔记 |
| `随笔文件名需为…` | 编号不是三位或缺少语言后缀 | 改为 `三位编号-标题-zh.md` / `-en.md`，中英文编号相同 |
| `检测到待撤回或改名的公开文件` | 同步会移除旧 `content/` 路径 | 查看列出的清单，确认后用 `npm run sync -- --allow-removals` |
| `检测到内容减少` | 与 `content-baseline.json` 相比条目变少 | 核对是否误删；确认撤回用 `npm run sync -- --allow-reductions` |
| `content 中不允许符号链接` | 目标目录含符号链接 | 改用普通文件/目录，不要把仓库外私人文件链接进来 |
| `写入中途失败` | 模拟或真实磁盘写入异常 | 脚本会恢复旧 `content/`，保留原内容不完整时不要重复手工覆盖 |

`npm run check:content` 是只读的；它发现差异不会写文件。若 `sync` 在校验阶段失败，原有公开副本保持不变。

## 构建与页面

- **英文首页 `/en/` 404**：`npm run build` 必须包含 `scripts/postbuild.mjs`，确认 `dist/en/index.html` 存在。不要只运行 `astro build` 而绕过 `npm run build`。
- **`npm run validate` 报 baseline 不一致**：说明有人绕过同步改了 `content/`，或同步失败；在 Obsidian 原稿上运行 `npm run check:content` → `npm run sync` 重新生成，不要手改基线。
- **`public/` 未登记资源**：把图片从公开目录移到私人素材归档；只有网站实际使用的资源才在 `scripts/lib/assets.mjs` 登记并更新 `about.portrait` 或分享引用。
- **链接检查失败**：`check:links` 会给出源 HTML、链接/锚点和原因。动态页面从 `src/lib/routes.js` 生成路径，随笔锚点为 `id={slug}`，研究/论文锚点为 `slug`；改路由后重跑所有检查。
- **JSON-LD/canonical 检查失败**：确认 `BaseLayout` head 未删除对应标签，`site` / `BASE_PATH` 正确。
- **主题或语言**：每页 `html lang` 由 URL 决定；语言切换是普通链接，不依赖 localStorage。深浅偏好存于 `homepage-appearance`。关掉 JS 后正文与语言仍可读。
- **旧 `writing.html#slug` 找不到**：确认列表文章根元素保留 `id={essay.slug}`，旧锚点由列表承接；详情页地址为 `writing/<slug>.html`。

## 线上与网络

- **推送连接失败**：用 `scutil --proxy` 查看当前系统代理端口，`HTTPS_PROXY` 指向当前端口后重试；不要硬编码历史端口（如 7897/7890）或输出 token。
- **HTTP 401 / HTTP2 framing**：检查 `gh auth status`、仓库本地 `core.askPass` 和 `http.version=HTTP/1.1`，不要把 token 写进日志或文档。
- **Actions 成功但线上旧版**：检查 Pages Source 是否为 GitHub Actions、部署任务的 `headSha` 是否为最新提交、`site-build` 是否与本次 SHA 一致；Pages 传播可能需要几秒，`verify` 已做有限重试。
- **`verify:live` 网络错误**：这是传输失败不是 HTTP 404；检查网络/代理后再重跑。网络异常与页面 404/410 要分开报告。
- **旧备用图片仍可访问**：确认部署的是新构建版本，检查 `dist/assets` 和 Pages artifact，必要时重跑部署；不要只在本地 `public/` 删除而忘记已跟踪历史。
- **`npm run test` 失败**：测试使用临时目录，不会动真实 Obsidian 或公开内容；按失败断言定位规则，不要通过放宽真实发布授权来让测试通过。
