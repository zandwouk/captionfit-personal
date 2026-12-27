# 过程证据索引与 Rubric 自查

> 作业：软件工程课程个人大作业（2）——AI 时代的软件开发工作流构建与实践  
> 项目：CaptionFit 字幕折行台个人版 v1.1  
> 仓库：<https://github.com/zandwouk/captionfit-personal>（公开）  
> 线上：<https://zandwouk.github.io/captionfit-personal/>  
> 日期：2026-12-27  
> 基线：<https://github.com/zandwouk/captionfit>，`5f65540`（15 条提交、81 条测试）

这份文件把个人大作业（2）的提交要求、任务一到任务二、100 分 Rubric 与仓库里的真实证据逐项对应。所有数字来自 2026-12-27 的实际运行；最终文档提交后的最新 Actions 记录以仓库 Actions 页面为准。

## 1. 提交要求自查

| 作业要求 | 实际交付 | 状态 |
|---|---|---|
| 过程性文件与最终软件整理到同一个公开 GitHub 仓库 | 所有文档、`src/`、测试、工作流、过程快照都在 `zandwouk/captionfit-personal`；公开可见 | 满足 |
| 可运行的软件或可访问部署地址 | <https://zandwouk.github.io/captionfit-personal/>；本仓库 `npm ci && npm run dev` 可本地运行 | 满足 |
| 安装、部署、使用说明 | [`Deployment.md`](Deployment.md)、[`README.md`](../README.md)、[`Toolchain.md`](Toolchain.md) | 满足 |
| 小组合作时每位同学独立提交个人贡献说明及实践总结 | 本项目为个人交付；仍在 [`Practice-Summary.md`](Practice-Summary.md) 写清“本人实际贡献 / AI 贡献 / 不足”，不把 AI 工作记在个人名下 | 满足（个人项目，主动补充） |
| 总结文档最后写一句对未来 AI 支持下软件开发与软件工程发展的基本判断 | [`Practice-Summary.md`](Practice-Summary.md) 末尾、[`Reflection.md`](Reflection.md) 末尾 | 满足 |

## 2. 任务一、任务二交付物清单

### 2.1 任务一：个性化工作流（40%）

| 要求 | 文件 / 证据 |
|---|---|
| 工作流程图及各阶段说明 | [`Workflow.md`](Workflow.md)、[`workflow.png`](images/workflow.png)（七阶段、G1–G5、T1/Q1、工具衔接）、[`process/`](process/) |
| 各阶段输入、操作、输出、验收条件 | `Workflow.md` 第 2 节七阶段表；第 3 节工具衔接；第 5 节契约与失败回流；第 7 节完成定义 |
| 工具链、插件清单和环境配置 | [`Toolchain.md`](Toolchain.md)（实际版本、插件、GitHub/Pages 配置、`.vscode`、环境问题）；[`prompt_contract.md`](../prompt_contract.md) |
| 工具和插件如何衔接、自动执行任务 | `Workflow.md` 第 3 节与 3.1 自动触发矩阵；`Toolchain.md` 第 4 节；`.github/workflows/ci.yml`、`deploy.yml` |
| 需求规格与验收标准 | [`Requirements.md`](Requirements.md)：FR-01–FR-17、NFR-01–NFR-08、AC-01–AC-24 |
| 软件设计、原型与架构 | [`Design.md`](Design.md)、[`prototype.png`](images/prototype.png)、[`architecture.png`](images/architecture.png)、UI 状态与定位方案比较 |
| 编码规范与 AI 参与/审核说明 | `prompt_contract.md` 第 4、6、7、8 节；[`Review.md`](Review.md) 明确区分 AI 自审、独立 AI 审查与人工职责 |
| 版本管理：Git 分支、小步提交、PR 审查合并 | 见第 4 节；`docs/process/git-log.txt`、`prs/pr-05.md`、`prs/pr-06.md`、Issues 快照 |
| 单元测试、功能测试与自动化结果 | [`TestReport.md`](TestReport.md)、`src/**/*.test.ts(x)`、`process/tests/`、`process/qa/` |

### 2.2 任务二：用新流程完成已有项目（60%）

| 要求 | 实际交付 |
|---|---|
| 选择个人或小组的项目 | 选已有项目 CaptionFit v1.0；基线导入提交 `ab42f22`，标签 `v1.0-baseline`，旧仓库 `5f65540` 保留 |
| 先确认需求规格和验收标准，再设计、编码和测试 | PR #5 先合并契约/设计/工作流；PR #6 才实现代码；时间顺序见 Git 提交与 PR 合并时间 |
| 需求变化时更新规格 | v1.1 变更记录在 `Requirements.md` 第 10 节；真实增量由 Issue #2 承载；审查后的测试声明修正进入 `Requirements.md` / `Design.md` 同步提交 `8e15c36` |
| 按流程开发并保留真实记录 | Issue #1–#4、PR #5/#6、15 条 main 提交（含最终文档 5 条）、Actions 运行记录、红灯/绿灯、独立审查、本地/线上 QA |
| 逐项验收功能 | `TestReport.md` 第 6 节 AC-01–AC-24 追踪；GWT 来自 `Requirements.md`；线上真实操作与截图 |
| 交付可运行的软件 | 线上 URL、本仓库源码、`npm ci` / `dev` / `build` / `preview` 说明 |

## 3. 评分标准逐项证据（100 分）

| 任务 | 考核内容 | 分值 | 本仓库证据 | 自查判断 |
|---|---|---:|---|---|
| 任务一 | 工作流设计的完整性与合理性 | 15 | [`Workflow.md`](Workflow.md) 七阶段表 + G1–G5 + T1/Q1；契约变更、失败回流、完成定义；[`workflow.png`](images/workflow.png)；流程真正按先契约后实现执行 | 较完整；人工 Gate 的实际履行偏少（G3/G4 代执行），已在文中写实 |
| 任务一 | 工具链集成及自动化程度 | 15 | [`Toolchain.md`](Toolchain.md)：Issues/PR/Actions/Pages/DSH/Vitest/ESLint/Playwright；`.github/workflows/` 触发矩阵；`.vscode/tasks.json`；Actions run `52066750184` / `52066750112`；本地 tasks 与 CI 用同一组检查 | 集成度高；未创建 Projects v2（token 无 `project` scope），未声称已在 VS Code 插件内开发 |
| 任务一 | 软件工程规范与质量约束机制 | 10 | [`prompt_contract.md`](../prompt_contract.md) 契约、编码、测试、PR、证据规则；`Requirements.md` FR/NFR + 24 条 GWT；`vitest.config.ts` 阈值；`ci.yml` 四项门禁；独立审查与处理；失败不合并 | 规范成体系；人工审查缺口需如实说明 |
| 任务二 | 软件功能完整性及运行效果 | 20 | 线上 v1.1；[`app-v1.1-risk-locate.png`](images/app-v1.1-risk-locate.png)；五条风险全列、SRT/VTT→定位、全局错误无按钮、清理/恢复、VTT 下载；88 条测试；真实浏览器 QA 无 console/page error | 功能闭环完整；v1.1 范围克制，未做风险筛选/自动修复等非目标 |
| 任务二 | 开发流程执行及过程性文件完整性 | 15 | Issues #1–#4（全部关闭，Labels/Milestone）；PR #5、#6 均 merged；main 15 条 Conventional Commits；[`AI-Collaboration-Log.md`](AI-Collaboration-Log.md)；[`Review.md`](Review.md)；[`TestReport.md`](TestReport.md)；[`Practice-Summary.md`](Practice-Summary.md)；[`Reflection.md`](Reflection.md)；`process/` 快照 | 过程链完整可核对；GitHub 上无人工 Review/Approve，已披露 |
| 任务二 | 软件测试与质量保障 | 15 | 88/88；statements 97.61% / branches 91.36% / functions 99.02% / lines 98.15%；阈值不降；红灯 9 failed → 绿灯；独立审查 R-101–R-104 修复；D-01/D-02/D-03 真实缺陷/偏差记录；本地+线上 QA | 测试证据充分；缺失目标防御分支未单测、浏览器仅 Edge 桌面 |
| 任务二 | AI 应用效果及个人反思 | 10 | [`AI-Collaboration-Log.md`](AI-Collaboration-Log.md)（关键提示、上下文、轨迹、失准修正、按 PR 贡献）；[`Practice-Summary.md`](Practice-Summary.md)；[`Reflection.md`](Reflection.md)（提效、沟通成本、真实翻车、角色认知、未来判断）；独立 AI 审查提升质量 | 记录真实且具体；整体 AI 贡献高（约 95% / 人工 5%），人类审查参与偏少，已在反思中直面 |

## 4. Git、Issue、PR、Actions 记录

### 4.1 提交历史（main，共 15 条）

- 基线：`ab42f22` `chore: import CaptionFit v1.0 baseline`（标签 `v1.0-baseline`）。
- PR #5 契约与设计（4 条）：`a4ef24d` 个人工作流与工具链 → `b842770` v1.1 需求与验收 → `516a58a` 风险清单/定位设计 → `c9bea78` AI 协作契约。
- PR #6 v1.1 增量（5 条）：`e695249` 红灯测试 → `0a330b8` 实现 → `54acbcf` 审查修正/文案/reduced-motion → `8e15c36` 文档口径同步 → `f744b50` 包身份与仓库链接。
- 最终文档（5 条，最终文档 PR #7）：测试/QA/审查证据 → 测试报告与代码审查 → AI 协作记录与实践总结 → 个人反思与证据索引 → README 与 v1.1 状态收尾。`process/git-log.txt` 保存到 `f744b50` 为止的 10 条记录；加上这 5 条即当前 main 的 15 条，完整哈希见 `git log --oneline`。

### 4.2 Issue、Label、Milestone

| Issue | 标题 | 状态 | 用途 |
|---|---|---|---|
| [#1](https://github.com/zandwouk/captionfit-personal/issues/1) | [Spec] 个人工作流、v1.1 需求契约与设计基线 | CLOSED | 由 PR #5 关闭 |
| [#2](https://github.com/zandwouk/captionfit-personal/issues/2) | [Feature] 完整风险清单与问题镜头定位 | CLOSED | 由 PR #6 关闭；AC-21–AC-24 |
| [#3](https://github.com/zandwouk/captionfit-personal/issues/3) | [Quality] 增量测试、独立代码审查与 CI 证据 | CLOSED | 由最终文档 PR 关闭 |
| [#4](https://github.com/zandwouk/captionfit-personal/issues/4) | [Release] 部署 v1.1、线上验收与个人版总结 | CLOSED | 由最终文档 PR 关闭 |

Labels：`type:docs`、`type:feature`、`type:test`、`area:ui`、`priority:P0`、`process`；Milestone：`v1.1 个人版交付`（已关闭）。Issue 快照见 `docs/process/issues/`。

> 快照说明：`process/issues/03.md`、`04.md` 抓取于最终文档 PR 合并前，文件内状态为 OPEN；PR #7 合并后已由 GitHub 自动关闭。表格状态以合并后实时页面为准。

### 4.3 PR 与 Actions

| PR | 标题 | 结果 | CI 运行 |
|---|---|---|---|
| [#5](https://github.com/zandwouk/captionfit-personal/pull/5) | docs: establish personal workflow, v1.1 spec and design | MERGED，merge `c9bea78` | [52064682751](https://github.com/zandwouk/captionfit-personal/actions/runs/52064682751) success |
| [#6](https://github.com/zandwouk/captionfit-personal/pull/6) | feat(ui): add complete risk list and cue locator | MERGED，merge `f744b50` | [52066627348](https://github.com/zandwouk/captionfit-personal/actions/runs/52066627348) success |
| 最终文档 PR | 过程文档、截图与个人总结 | 见 PR 页面与 Actions | docs-only；最新记录见 Actions |

主干运行：

- 基线 `ab42f22`：CI [52063964907](https://github.com/zandwouk/captionfit-personal/actions/runs/52063964907) success；Deploy [52063964876](https://github.com/zandwouk/captionfit-personal/actions/runs/52063964876) success。
- 契约文档 `c9bea78`：CI [52064753380](https://github.com/zandwouk/captionfit-personal/actions/runs/52064753380) success；Deploy [52064753544](https://github.com/zandwouk/captionfit-personal/actions/runs/52064753544) success。
- **v1.1 代码 `f744b50`**：CI [52066750184](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750184) success；Deploy [52066750112](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750112) success。
- 最终文档合并触发的 docs-only CI/Deploy 见 Actions 最新记录，不改变 v1.1 代码验证结论。

PR 快照：`docs/process/prs/pr-05.md`、`pr-06.md`。PR #5、#6 的 GitHub 人工 Review 数均为 0、评论数均为 0；独立审查证据在 `docs/Review.md`、`docs/process/reviews/review-01.md`。

## 5. 真实测试与验收证据

| 证据 | 位置 / 真实值 |
|---|---|
| 自动化测试 | 6 个测试文件，88/88 通过（67 核心 + 21 组件）；[`TestReport.md`](TestReport.md) |
| 覆盖率 | statements 97.61% / branches 91.36% / functions 99.02% / lines 98.15%；`process/tests/coverage-summary.json`、`local-final-coverage.txt` |
| 红灯记录 | 先写测试时 9 failed / 78 passed；`process/tests/red-phase-summary.txt` |
| 本地/线上 QA | `process/qa/browser-qa-local.json`、`browser-qa-online.json`：0 console error、0 page error；5 条风险全列、定位/聚焦/滚动、VTT 下载 987 字节 |
| VTT 导出 | `process/qa/downloaded.vtt`（`WEBVTT` 开头，含 10 条字幕与时间戳） |
| 截图 | `docs/images/app-v1.1-desktop.png`、`docs/images/app-v1.1-risk-locate.png`（线上实拍，1440×1000） |
| 独立审查 | 4 条意见全部处理；`docs/Review.md`、`docs/process/reviews/review-01.md` |
| 个人反思 | [`Reflection.md`](Reflection.md)；[`Practice-Summary.md`](Practice-Summary.md) 末尾含基本判断 |

## 6. 如实说明的不足与边界

1. **没有人工逐行 Code Review。** 独立审查由 AI 子代理完成；GitHub PR #5/#6 的人工 Review 都是 0。用户角色是目标、范围、授权与最终验收，没有逐行审代码。流程中的 G3 实现抽查、G4 合并批准实际由 AI 按授权代执行；最终验收由用户交付后完成，文档不代签。
2. **AI 贡献占比高。** 按 PR 估算整体约 95% AI / 5% 人类；具体见 `Practice-Summary.md` 与 `AI-Collaboration-Log.md` 第 5 节。估算不是工时统计。
3. **未创建 GitHub Projects v2。** 本地 gh token 只有 `gist`、`read:org`、`repo`、`workflow`，没有 `project` scope。实际使用 Issues + Labels + Milestone 作为任务看板，未伪造 Projects 截图或记录。
4. **VS Code 实际参与度有限。** `.vscode/` 有真实可用的设置/扩展推荐/任务，但本次自动化由 DSH 在共享工作区执行，未声称使用了 Copilot/Cursor 等插件。
5. **缺失目标分支没有组件测试。** 正常 UI 不产生不存在的镜头号，该防御分支由独立审查确认；若未来数据源变化应补单测。
6. **浏览器覆盖有限。** 真实浏览器只验证 Edge 159 桌面 1440×1000；未做 Firefox/Safari，也没有在本次重新做移动端专项验证。reduced-motion 由组件测试覆盖，未在浏览器录屏验证。
7. **时间轴是预算。** 产品不做语音对齐；这是 v1.0 就声明的边界，v1.1 未改变。
8. **最终文档合并产生的最后一条 CI/Deploy 未写入本文件。** Actions 运行号在合并时尚未产生，按“不预写尚未发生的运行号”的原则，请以 Actions 最新记录为准；v1.1 代码对应的主干运行 `52066750184` / `52066750112` 已核对。
