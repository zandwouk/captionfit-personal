# CaptionFit 字幕折行台 · 个人大作业（2）

> 软件工程课程个人大作业（2）：**AI 时代的软件开发工作流构建与实践**  
> 选题：以此前完成的 CaptionFit v1.0 为已有项目，按个人工作流完成 v1.1 增量交付  
> 作者：李章韬（[@zandwouk](https://github.com/zandwouk)）· 2026-12-27

[![CI](https://github.com/zandwouk/captionfit-personal/actions/workflows/ci.yml/badge.svg)](https://github.com/zandwouk/captionfit-personal/actions/workflows/ci.yml)
[![Deploy](https://github.com/zandwouk/captionfit-personal/actions/workflows/deploy.yml/badge.svg)](https://github.com/zandwouk/captionfit-personal/actions/workflows/deploy.yml)
[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen?style=flat-square)](https://zandwouk.github.io/captionfit-personal/)
![Tests](https://img.shields.io/badge/tests-88%20passed-brightgreen?style=flat-square)
![Coverage](https://img.shields.io/badge/coverage-97.61%25%20statements-success?style=flat-square)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**CaptionFit 字幕折行台**是一个中文优先、纯浏览器本地处理的口播稿字幕工作台：粘贴没有时间轴的稿子，按语速、单行字数、每屏行数与单屏时长自动分句、折行、分配时间，并导出 SRT / VTT。v1.1 新增“完整风险清单 + 问题镜头定位”。

- **公开仓库**：<https://github.com/zandwouk/captionfit-personal>
- **在线体验**：<https://zandwouk.github.io/captionfit-personal/>（打开即用，无需登录）
- **已有项目 v1.0**：<https://github.com/zandwouk/captionfit>（`5f65540`，15 条提交、81 条测试）

![CaptionFit v1.1：五条风险完整列出，定位到第 3 个镜头并高亮](docs/images/app-v1.1-risk-locate.png)

*线上实拍（Edge，1440×1000）：五条警告全部列在“风险清单”中；点击“定位到第 3 个镜头”后自动回到分镜预览，目标镜头带“当前定位”标签并滚动到视口。*

## 交付物导航

| 作业要求 | 交付文件 |
|---|---|
| 工作流程图、阶段说明、工具/插件衔接与自动化 | [`docs/Workflow.md`](docs/Workflow.md)、[`docs/images/workflow.png`](docs/images/workflow.png)、[`docs/Toolchain.md`](docs/Toolchain.md) |
| 需求规格、验收标准、软件设计与架构 | [`docs/Requirements.md`](docs/Requirements.md)（FR-01–17、AC-01–24）、[`docs/Design.md`](docs/Design.md)、[`docs/images/architecture.png`](docs/images/architecture.png)、[`docs/images/prototype.png`](docs/images/prototype.png) |
| AI 协作规范、关键提示词、交互与失准记录 | [`prompt_contract.md`](prompt_contract.md)、[`docs/AI-Collaboration-Log.md`](docs/AI-Collaboration-Log.md) |
| Git 提交、分支、PR、审查意见与处理 | 本 README“真实记录”；[`docs/Review.md`](docs/Review.md)、[`docs/process/`](docs/process/README.md)、[PR #5](https://github.com/zandwouk/captionfit-personal/pull/5)、[PR #6](https://github.com/zandwouk/captionfit-personal/pull/6) |
| 测试用例、测试报告、CI 记录与浏览器验收 | [`docs/TestReport.md`](docs/TestReport.md)、`src/**/*.test.ts(x)`、[`docs/process/tests/`](docs/process/tests/)、[`docs/process/qa/`](docs/process/qa/) |
| 可运行软件、安装部署与使用说明 | 线上地址、[`docs/Deployment.md`](docs/Deployment.md)、本 README“本地运行” |
| 个人贡献说明、实践总结、个人反思与基本判断 | [`docs/Practice-Summary.md`](docs/Practice-Summary.md)、[`docs/Reflection.md`](docs/Reflection.md) |
| Rubric 自查与证据索引 | [`docs/Process-Evidence.md`](docs/Process-Evidence.md) |

## 已有项目与本次增量

**已有项目 v1.0**：CaptionFit 已经实现六参数、中文优先分句、禁则 + DP 折行、按可读字数的时间预算、SRT/VTT 导出、草稿恢复、响应式工作台与测试/部署。本次以 `ab42f22` 导入基线，标签 `v1.0-baseline`；旧仓库与旧成果保持原样。

**v1.1 增量**针对 v1.0 留下的一个真实限制：风险横幅只展开前三条，其余只提示“见下方镜头标记”。稿子一长，用户看不全，也无法从问题直接跳到镜头。

- **完整风险清单**：所有 `CaptionIssue` 逐条渲染，标注“错误/提示”；镜头级问题带“定位到第 N 个镜头”，全局问题标“全局参数”且无定位按钮。
- **问题镜头定位**：点击定位自动切回“分镜预览”，滚动、聚焦并高亮目标镜头；重复点击同一项仍会重新定位；SRT/VTT 标签下也能定位。
- **状态生命周期**：改稿、改任一参数、载入示例、清空、恢复默认、导入 TXT、手动离开预览时清除；`prefers-reduced-motion` 时改为即时滚动。
- **范围克制**：不改 `src/core/**` 的切分/时间/导出算法，不新增运行依赖；语音对齐、后端、账号、自动修复仍是明确非目标。

需求与验收编号追加 FR-15–FR-17、AC-21–AC-24；原有 FR-01–FR-14、AC-01–AC-20 保持并回归。

## 个人工作流

![个人版七阶段工作流](docs/images/workflow.png)

七阶段直接对应任务一要求：需求分析 → 软件设计 → 编码实现 → 版本管理 → 软件测试 → 质量保障 → 软件交付。每个阶段写清输入、AI 操作、人类决策/抽查、输出与验收条件；六个工具衔接点覆盖 Issue → 代码 → PR → CI → Pages；G1–G5 与 T1/Q1 标明人工决策和 AI 检查的位置，契约变更与失败都有回流路径。

**实际履行情况**：用户确认 “复用 CaptionFit、按个人要求补齐一次个人版交付”、指定新目录并授权直接执行；G3 实现抽查与 G4 合并批准由 AI 按授权代执行，没有写成人工逐行审查；最终验收由本人在交付后完成。详见 [`docs/Workflow.md`](docs/Workflow.md) 第 4 节。

## 真实记录与验证

### 代码与流程

- **main 共 15 条提交**：1 条基线导入 + 4 条契约/设计（PR #5）+ 5 条测试/实现/审查修正/文档同步/包身份（PR #6）+ 5 条最终文档提交。
- **3 个已合并 PR**：[PR #5](https://github.com/zandwouk/captionfit-personal/pull/5)（契约与设计）、[PR #6](https://github.com/zandwouk/captionfit-personal/pull/6)（v1.1 实现）、[PR #7](https://github.com/zandwouk/captionfit-personal/pull/7)（最终文档与证据）；均通过 CI 后以 rebase merge 合并，保留 Conventional Commits 线性历史。
- **Issues #1–#4 全部关闭**，Milestone `v1.1 个人版交付` 完成；Labels 区分 docs/feature/test/area/priority/process。未创建 GitHub Projects v2（token 无 `project` scope），采用 Issues + Labels + Milestone。
- **独立审查**：DSH 子代理 `reviewer-1` 只读 diff 与契约，提出 R-101–R-104（3 低 + 1 提示），结论“可合并，无高/中级功能缺陷”；4 条全部处理并留痕。GitHub PR 上人工 Review 数为 0，这点在审查记录中如实写明。

### 自动化测试

| 项目 | 实测 |
|---|---|
| 测试 | **88 / 88 通过**（67 核心 + 21 组件；6 个文件） |
| 覆盖率 | statements **97.61%** · branches **91.36%** · functions **99.02%** · lines **98.15%** |
| 阈值 | statements/functions/lines ≥85%，branches ≥80%，未下调 |
| 测试先行 | 红灯 9 failed / 78 passed（87 条）→ 实现后 87/87 → 审查补 VTT、reduced-motion 后 88/88 |
| 本地四项检查 | `lint`、`typecheck`、`test:coverage`、`build` 全部通过 |
| 真实浏览器 | 本地生产构建 + 线上 Pages 均跑通；`consoleErrors=[]`、`pageErrors=[]`；五条风险全列、SRT/VTT 定位、重复定位、清理、全局错误、VTT 下载均实测 |

**v1.1 代码对应 Actions 运行**（提交 `f744b50`）：

- CI：[run 52066750184](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750184) — success
- Deploy：[run 52066750112](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750112) — success
- PR #6 检查：[run 52066627348](https://github.com/zandwouk/captionfit-personal/actions/runs/52066627348) — success
- 完整列表与真实缺陷/翻车见 [`docs/TestReport.md`](docs/TestReport.md)、[`docs/Review.md`](docs/Review.md)。

## 我做了什么，AI 做了什么

- **人类（本人）**：设定课程目标与时间约束；确认复用 CaptionFit、走个人版增量路线；指定提交目录；授权 AI 直接操作本地与 GitHub；交付后做最终验收。没有逐行编写/审查代码，没有选择具体 UI 方案——“风险清单 + 定位”由 AI 从 v1.0 的真实限制中提出。
- **AI（DSH）**：读要求与基线、起草工作流/契约/设计、提出并实现 v1.1、写失败测试与回归、运行检查与真实浏览器 QA、独立审查与修正、部署、整理全部过程证据与反思。
- **估算比例**：按 PR 采纳内容，PR #5 约 90% AI、PR #6 约 97% AI、最终文档约 96% AI；整体约 **95% AI / 5% 人类**。这是透明估算，不是工时统计。
- **不足**：AI 贡献高、人的独立审查少；真实浏览器只覆盖 Edge 桌面；缺失目标防御分支没有组件测试；本次没有重做移动端专项验证。详见 [`docs/Practice-Summary.md`](docs/Practice-Summary.md) 与 [`docs/Process-Evidence.md`](docs/Process-Evidence.md)。

## 本地运行

前提：Node.js ≥ 20.19、npm、Git。本次本地 Node v26.3.1，CI 使用 Node 22。

```powershell
git clone https://github.com/zandwouk/captionfit-personal.git
cd captionfit-personal
npm ci
npm run dev            # 默认 http://127.0.0.1:5173/
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run preview        # 默认 http://127.0.0.1:4173/
```

完整使用步骤、时间预算口径、故障排查与部署说明见 [`docs/Deployment.md`](docs/Deployment.md)。

## 目录结构

```text
.
├─ src/
│  ├─ App.tsx / styles.css / App.test.tsx   工作台、风险清单与定位、组件测试
│  ├─ core/                                  纯 TypeScript 引擎（v1.1 未改算法）
│  └─ test/setup.ts                          测试环境垫片
├─ docs/
│  ├─ Workflow.md / Requirements.md / Design.md / Toolchain.md
│  ├─ AI-Collaboration-Log.md / Review.md / TestReport.md / Deployment.md
│  ├─ Practice-Summary.md / Reflection.md / Process-Evidence.md
│  ├─ images/                                工作流、架构、原型、线上截图
│  └─ process/                               PR/Issue 快照、红灯/覆盖率/QA、审查记录
├─ .github/workflows/ci.yml, deploy.yml
├─ .vscode/                                  设置、推荐扩展、质量检查任务
├─ prompt_contract.md / AGENTS.md / .cursorrules
└─ package.json / package-lock.json / vitest.config.ts / vite.config.ts
```

## 如实声明

- **没有人工逐行 Code Review**：独立审查是 AI 子代理；PR #5、#6 的 GitHub Review 数为 0。人机边界、授权与代执行都已写明，未把 AI 审查冒充人工审查。
- **未使用 Copilot / Cursor / 通义灵码**：实际编码代理是 DSH；`.cursorrules`、`.github/copilot-instructions.md` 等是兼容入口。VS Code 配置已提交，但自动化由 DSH 在共享工作区执行。
- **没有 Projects v2**：不伪造看板；使用 Issues + Labels + Milestone。
- **时间轴是预算**：CaptionFit 不做语音识别或强制对齐；这是从 v1.0 延续的产品边界。
- **最终文档合并后的 Actions 运行号**不预写；以 Actions 页面最新记录为准。v1.1 代码对应的运行号已列在上一节。
