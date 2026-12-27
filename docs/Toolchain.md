# 工具链、插件与环境配置

> 配套：[`Workflow.md`](Workflow.md) · [`Design.md`](Design.md) · [`Deployment.md`](Deployment.md)  
> 仓库：<https://github.com/zandwouk/captionfit-personal>  
> 说明：下表只列本次实际使用或实际提交了配置的工具；兼容入口不代表实际运行过对应产品。

## 1. 工具与插件清单

| 环节 | 工具 / 插件 | 版本或来源 | 实际用途 | 证据 |
|---|---|---|---|---|
| 任务与契约 | GitHub Issues、Labels、Milestone、`gh` CLI | `gh 2.102.0` | 建立 Issue #1–#4、标签、`v1.1 个人版交付` 里程碑；PR 关联 Issue | [Issues](https://github.com/zandwouk/captionfit-personal/issues?q=is%3Aissue)、`docs/process/` |
| 代码托管与协作 | GitHub 公开仓库、Pull Requests | `zandwouk/captionfit-personal` | 基线、特性分支、PR、审查记录、线性合并 | [仓库](https://github.com/zandwouk/captionfit-personal) |
| AI 编码代理 | DeepSeek Harness（DSH）编码代理 | 本次会话 | 读契约、写文档/代码/测试、跑检查、创建 PR、采集证据 | `prompt_contract.md`、`docs/AI-Collaboration-Log.md` |
| 独立审查 | DSH 子代理（独立审查会话） | 同一环境、单独上下文 | 只读 diff 与契约，提出审查意见；不参与实现 | `docs/Review.md`、`docs/process/reviews/` |
| 本地工作区 | VS Code、`.vscode/` 配置 | `1.151.1` | 提交推荐扩展、保存设置、`全量质量检查` / `启动开发服务器` 任务；当前由 DSH 与共享文件系统执行，未声称在 VS Code 内逐行手写 | `.vscode/extensions.json`、`settings.json`、`tasks.json` |
| 版本控制 | Git | `2.53.0.windows.1` | 分支、Conventional Commits、rebase、标签 | `git log`、标签 `v1.0-baseline` |
| 测试框架 | Vitest + `@vitest/coverage-v8` + jsdom | `4.1.12` / `4.1.12` / `27.4.0` | 核心与组件测试、覆盖率阈值 | `vitest.config.ts`、`src/**/*.test.ts(x)` |
| 组件测试 | `@testing-library/react`、`jest-dom`、`user-event` | `16.3.3` / `6.10.0` / `14.6.15` | 语义查询、表单/上传/剪贴板/Blob 交互、可访问性断言 | `src/App.test.tsx`、`src/test/setup.ts` |
| React 插件 | `@vitejs/plugin-react` | `5.2.0` | Vite 编译与测试 JSX 转换 | `vite.config.ts`、`vitest.config.ts` |
| 静态检查 | TypeScript、ESLint、typescript-eslint、`eslint-plugin-react-hooks`、`eslint-plugin-react-refresh` | `5.9.3` / `9.39.4` / `8.77.0` / `7.1.1` / `0.4.26` | strict 类型检查、未使用变量、Hook 规则、Fast Refresh 约束 | `tsconfig.json`、`eslint.config.js` |
| 构建与预览 | Vite、React、React DOM | `7.3.8` / `19.3.1` / `19.3.1` | 纯前端 SPA 构建；`base: './'` 适配 Pages 子路径 | `vite.config.ts`、`dist/`（不入库） |
| CI | GitHub Actions、`actions/checkout@v4`、`actions/setup-node@v4`、`actions/upload-artifact@v4` | GitHub 托管 | 每个 PR / main push：安装、lint、typecheck、test:coverage、build；上传覆盖率与构建产物 | `.github/workflows/ci.yml`、[Actions](https://github.com/zandwouk/captionfit-personal/actions) |
| 部署 | GitHub Pages、`actions/configure-pages@v5`、`actions/upload-pages-artifact@v3`、`actions/deploy-pages@v4` | GitHub 托管 | main push 自动复跑质量门禁并发布 Pages | `.github/workflows/deploy.yml`、[线上地址](https://zandwouk.github.io/captionfit-personal/) |
| 浏览器验收 | Microsoft Edge + 临时 `playwright-core` | Edge `159.0.4402.78`；`playwright-core` 仅在临时目录 | 真实渲染、定位/焦点/滚动/导出回归、控制台错误检查、截图与 QA JSON | `docs/process/*-qa.json`、`docs/images/` |
| 文档与图片处理 | Markdown、HTML/CSS、`qrcode`（可选）、Pillow（可选） | 仅用于证据排版/截图裁切，不进入项目运行依赖 | 工作流图、证据整理 | 本仓库图片与文档 |

### 1.1 哪些不是实际使用的 AI 工具

- 本次实际编码代理是 **DSH**；`.cursorrules`、`.github/copilot-instructions.md` 是给未来接管者的兼容入口，**不表示本次使用 Cursor、GitHub Copilot 或通义灵码**。
- 独立审查由 **DSH 子代理**完成，是 AI 审查，不是人类 Code Review。
- 没有接入外部 AI API、语音识别或 TTS 服务；产品运行时完全离线。

## 2. GitHub 与权限配置

| 项目 | 本次实际状态 |
|---|---|
| 仓库 | 公开：`https://github.com/zandwouk/captionfit-personal` |
| 基线 | 从 `zandwouk/captionfit@5f65540` 复制代码与配置；标签 `v1.0-baseline`；旧仓库保持不动 |
| 提交身份 | 本地仓库 `李章韬 <249888201+zandwouk@users.noreply.github.com>`，不公开个人邮箱 |
| gh 登录 | 账号 `zandwouk`；token scopes：`gist`、`read:org`、`repo`、`workflow`（无 `project` scope） |
| Pages | 仓库创建后用所有者 token 调 `POST /repos/zandwouk/captionfit-personal/pages`，设置 `build_type=workflow`；后续由 `deploy.yml` 发布 |
| Issue 管理 | Labels：`type:docs`、`type:feature`、`type:test`、`area:ui`、`priority:P0`、`process`；Milestone：`v1.1 个人版交付` |
| 看板 | 使用 Issues + Labels + Milestone；未创建 GitHub Projects v2，原因是 token 无 `project` scope；不虚报 Projects 记录 |
| 分支 | `main` 保持线性；每个变更走 `docs/*` 或 `feat/*` 分支 → PR → rebase merge；未开启强制分支保护/必需审批 |
| 基线流水线 | 基线 push 触发 CI run `52063964907` 与 Deploy run `52063964876`，均 success（见 Actions） |
| v1.1 流水线 | PR #5 CI `52064682751`、PR #6 CI `52066627348` success；v1.1 代码 `f744b50` 的 main CI `52066750184` 与 Deploy `52066750112` 均 success |

### 2.1 Pages 为什么预先启用

v1.0 曾真实遇到：`configure-pages@v5` 携带 `GITHUB_TOKEN` 无法首次创建 Pages，Deploy 返回 `Resource not accessible by integration`。这次建好新仓库后，先用所有者 token 设置 `build_type=workflow`，再推基线，避免重复踩同一个坑。该设置是公开仓库配置，不涉及密钥入库。

## 3. 工作区配置（`.vscode/`）

| 文件 | 内容 |
|---|---|
| `extensions.json` | 推荐 ESLint、Vitest Explorer、GitHub Pull Requests、GitHub Actions 等扩展；只是推荐清单，不声称已安装 |
| `settings.json` | 保存时 ESLint 修复、使用项目 TypeScript、LF、搜索排除 `coverage` / `dist` |
| `tasks.json` | `CaptionFit: 全量质量检查` → `npm run lint && npm run typecheck && npm run test:coverage && npm run build`；`CaptionFit: 启动开发服务器` → `npm run dev` |

本次自动化在 DSH 会话中执行，与 VS Code 共享同一工作区文件。VS Code 配置保证后续人工接管时有一致的命令入口；没有把 DSH 的操作写成“在 VS Code 插件内完成”。

## 4. 自动化触发矩阵

| 事件 | 触发工作流 | 自动执行 | 产物 / 记录 |
|---|---|---|---|
| 向 `main` 提 PR 或更新 PR | `ci.yml` | checkout → Node 22 → `npm ci` → lint → typecheck → test:coverage → build → 上传覆盖率与 `dist` | PR Check；Actions 中可查运行记录 |
| push 到 `main` | `ci.yml` | 同上 | main 的 CI 绿灯与工件 |
| push 到 `main` / 手动 | `deploy.yml` | 重复同一套质量门禁 → `configure-pages` → 上传 Pages 工件 → `deploy-pages` | 线上站点更新；环境 `github-pages` |
| 手动 `workflow_dispatch` | `ci.yml` / `deploy.yml` | 按需复验或重发 | 复验记录 |

`.github/pull_request_template.md` 强制 PR 写明：关联 Issue、变更摘要、验证证据、AI 贡献比例与人工职责、剩余风险。`.github/ISSUE_TEMPLATE/task.md` 提供 GWT 任务契约模板。

## 5. 从零复现

前提：Node.js ≥ 20.19、npm、Git；浏览器验收需要 Edge 或 Chromium。

```powershell
git clone https://github.com/zandwouk/captionfit-personal.git
cd captionfit-personal
npm ci
npm run dev            # 本地开发，默认 http://127.0.0.1:5173/
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run preview        # 预览构建产物，默认 http://127.0.0.1:4173/
```

复现部署：fork 或推送自己的仓库 → 在 Settings → Pages 选择 GitHub Actions（或调用 Pages API 设置 `build_type=workflow`）→ 推送到 `main` → 等待 `Deploy to GitHub Pages` 成功 → 访问 `https://<owner>.github.io/<repo>/`。

## 6. 为什么选这套组合

- **GitHub 全家桶**：Issues、PR、Actions、Pages 在同一事实源里，证据链从契约到线上不必跨系统拼接。
- **Vite + React + TypeScript**：构建快、生态成熟、Vitest 与 Vite 共享配置；课程规模不需要 Next.js 或后端。
- **自写测试 + 覆盖率阈值**：CaptionFit 的核心逻辑确定、无外部依赖，适合用纯函数单测；组件测试 + 真实浏览器 QA 覆盖交互。
- **轻量依赖**：运行依赖只有 React / React DOM；无水印、无 UI 库、无图表库、无状态库。
- **独立 AI 审查**：弥补个人项目中缺少人工逐行 review 的弱点，同时如实标注审查者身份。
- **临时 QA 工具不进依赖**：`playwright-core` 只在工作区外临时使用，不增加产品体积。

## 7. 环境与工具相关问题

| 问题 | 影响 | 处理与记录 |
|---|---|---|
| v1.0 首次 Pages 部署被 `configure-pages` 权限拦住 | 部署失败 | 上一项目已记录；本次建新仓库后先用所有者 token 启用 Pages 再推基线，基线 Deploy 成功 |
| 本机 Node 26 的实验性 `localStorage` 占位遮蔽 jsdom 实现；jsdom 缺少 `File.text()` | 组件测试环境异常 | 仅在 `src/test/setup.ts` 提供测试垫片；生产代码使用标准浏览器 API；CI 使用 Node 22 |
| 本机 gh token 无 `project` scope | 无法创建 Projects v2 | 如实使用 Issues + Labels + Milestone；不伪造 Projects 证据 |
| 本次未在移动端做新的专项验证 | 窄屏行为只保留基线材料，不代表重新验收 | 本次重点放在风险清单/定位的桌面真实浏览器 QA；TestReport 写明范围 |
| Actions 的 `deploy-pages@v4` Node 20 警告 | 可能产生 annotation 噪音，不影响成功 | 记录为工具链维护提示，后续跟官方更新 |
