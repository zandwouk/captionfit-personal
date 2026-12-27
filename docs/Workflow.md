# 个人工作流：七阶段、五个 Gate 与自动化闭环

> 项目：CaptionFit 字幕折行台 v1.1  
> 适用：软件工程课程个人大作业（2）任务一  
> 配套流程图：[`docs/images/workflow.png`](images/workflow.png)  
> 基线：CaptionFit v1.0（[zandwouk/captionfit](https://github.com/zandwouk/captionfit)，`5f65540`）

![CaptionFit 个人版七阶段工作流](images/workflow.png)

## 1. 这套工作流是怎么定的

个人大作业要求自己搭一套流程，并用它完成一个以前做过的项目。我把 v1.0 的“AI 原生六阶段流程”改成更适合一个人交付的七阶段流程，直接对应任务一列的七个开发阶段：需求分析、软件设计、编码实现、版本管理、软件测试、质量保障、软件交付。

有三处是有意的调整：

1. **把“先契约”落到个人可执行的粒度。** v1.1 不是从头重做 CaptionFit，只增加“完整风险清单 + 问题镜头定位”一个增量。范围写进 Issue #2，非目标也写清楚，避免顺手改核心算法或扩成编辑器。
2. **加一道独立审查。** 编码者不能只靠自检。我让另一个审查会话只读 diff 和契约、不参与实现，专门找反例；有效意见必须修复并补回归，或者写明不采纳的理由。审查者仍是 AI，文档里不写成人工审查。
3. **把人工 Gate 和 AI 授权写实。** 本次用户给出目标、选定复用已有项目、明确新目录并授权直接完成；没有逐行 review。流程里保留 G1–G5 的决策位置，但每道 Gate 实际由谁、以什么方式通过，都在 PR 和证据记录里如实写明。

## 2. 七阶段说明

| 阶段 | 输入 | 操作与 AI / 人分工 | 输出 | 验收条件 | 人工 Gate |
|---|---|---|---|---|---|
| 1 需求分析 | 课程要求、v1.0 基线材料、用户“复用 CaptionFit 并补齐个人版”的指示 | AI 读要求，把“个人版”拆成七阶段流程和 v1.1 增量；写范围、非目标、术语、FR-15–17 与 AC-21–24。人确认路线与边界 | `docs/Requirements.md`、Issue #1/#2、验收标准 | 每个 P0 都有 Given-When-Then；能明确说出这次不做什么 | **G1 需求冻结**：用户确认复用已有项目并授权执行 |
| 2 软件设计 | 冻结的 v1.1 需求与 v1.0 架构 | AI 先看现有数据流，再比较 URL hash、纯滚动、状态驱动三种定位方案；给出状态生命周期、可访问性与测试点。人确认只在 UI 层改动、不动核心算法 | `docs/Design.md`、Issue #2、原型/架构图 | 核心 `src/core` 边界不变；状态变化可枚举；组件可测试；有回退方案 | **G2 设计冻结**：用户授权按该方案实现 |
| 3 编码实现 | 需求契约、设计、当前主干 | AI 先写会失败的组件测试并保存真实红灯输出，再实现风险清单、定位请求、焦点与高亮；提交保持小步。人保留抽查与叫停权 | 失败测试日志、实现提交、测试提交 | 红灯能复现缺失行为；只改契约内文件；lint 与 typecheck 通过 | **G3 实现自检**：AI 自查，人不记作逐行审查 |
| 4 版本管理 | 可工作的增量 | AI 在 `feat/risk-navigator` 分支按 Conventional Commits 提交，推送并创建 PR；PR 写关联 Issue、验证证据、AI 贡献比例和人工职责 | 特性分支、提交、PR、审查意见与处理 | 线性历史；PR 有真实证据和比例；CI 红不合并 | **G4 合并批准**：用户已授权 API 操作，合并写明“授权后代执行” |
| 5 软件测试 | PR 中的实现、AC-21–AC-24 | AI 写组件测试、跑覆盖率、做真实浏览器 QA；覆盖完整清单、跨标签定位、连续定位、状态清理、全局错误与回归 | `src/App.test.tsx`、`docs/TestReport.md`、QA JSON | 测试全部通过；阈值不降；行为有真实断言；无 console / page error | **T1 测试证据**：以自动化与 QA 输出为准，失败先定位根因 |
| 6 质量保障 | diff、测试、CI 结果 | 独立审查会话逐条对照 AC 检查 diff；AI 处理意见并补回归；GitHub Actions 在每次 push / PR 自动执行门禁；部署前后门禁一致 | `docs/Review.md`、修复提交、Actions 运行记录 | 每条意见有处理结果；CI 绿灯；不编造人工审批；不降低阈值 | **Q1 审查闭环**：独立 AI 审查，不记作人工审查 |
| 7 软件交付 | 合并后的 `main`、绿灯 CI | Actions 构建并部署 Pages；AI 做线上实拍与 QA，整理 README、实践总结、反思与证据索引。人打开线上地址与仓库验收 | 线上 URL、README、过程文档、`docs/Process-Evidence.md` | 线上可访问且功能可用；证据链接可核对；个人总结含未来基本判断 | **G5 上线验收**：由用户最终确认，记录不代签 |

## 3. 工具和插件怎样衔接

| 衔接点 | 工具 / 插件 | 自动或手动动作 | 产物 / 下一阶段入口 |
|---|---|---|---|
| 需求 → 任务 | GitHub Issues、Labels、Milestone、`gh` CLI | 手工建 Issue #1–#4，写 GWT，打 `type:*`、`priority:P0`、`area:ui`、`process` 标签，加入 `v1.1 个人版交付` | Issue 契约成为实现与 PR 的索引 |
| 设计 → 编码 | VS Code 工作区、`.vscode/tasks.json`、DSH 编码代理、`prompt_contract.md`、`AGENTS.md` | 工作区保留统一任务和设置；编码代理先读契约/当前 Issue/设计再改；每次改完跑同一组命令 | 代码、测试与失败日志 |
| 编码 → 版本管理 | Git、GitHub CLI、PR 模板 | 特性分支小步提交；PR 模板要求关联 Issue、四项检查、AI 比例与人工职责 | PR、Review、CI 触发 |
| 推送 → 质量门禁 | GitHub Actions `ci.yml`、`actions/setup-node`、`actions/upload-artifact` | 每次 push 到 `main` 或向 `main` 提 PR：`npm ci` → lint → typecheck → `test:coverage` → build；上传覆盖率与 `dist` 工件 | PR Check 与 main 的 CI 记录 |
| 测试 → 浏览器验证 | Vitest、Testing Library、`@vitest/coverage-v8`；临时 `playwright-core` + Edge | 组件测试覆盖 AC；真实浏览器点定位、切换标签、检查控制台；临时 QA 工具不进运行依赖 | QA JSON、真实截图 |
| 审查 → 合并 | 独立审查子代理、PR 评论、GitHub rebase merge | 审查者只读 diff 与契约，输出意见；修复后重新跑检查与 CI；CI 绿灯后合并且保留线性 Conventional Commits | `Review.md`、代码提交、合并提交 |
| 合并 → 上线 | GitHub Actions `deploy.yml`、`configure-pages`、`upload-pages-artifact`、`deploy-pages` | `main` 更新自动重复质量门禁，构建后发布 GitHub Pages；Pages `build_type=workflow` | Pages URL、Deploy 运行记录 |
| 上线 → 复盘 | Edge、Playwright-core、Git/GitHub API、仓库文档 | 线上截屏与 QA；导出 JSON；把提交、PR、运行号、真实数字写进报告，再逐项对照评分标准 | `docs/Process-Evidence.md`、README、个人总结 |

### 3.1 自动化触发矩阵

| 事件 | 工作流 | 自动动作 | 结果 |
|---|---|---|---|
| 向 `main` 提 PR 或更新 PR | `ci.yml` | `npm ci` → lint → typecheck → test:coverage → build → 上传工件 | PR Check 绿/红 |
| 推送到 `main` | `ci.yml` | 同上 | 记录主干质量结果 |
| 推送到 `main` / 手动触发 | `deploy.yml` | 重跑同一套质量门禁 → 配置 Pages → 上传 Pages 工件 → 部署 | 更新线上静态站点 |
| 手动 `workflow_dispatch` | `ci.yml` / `deploy.yml` | 同上的按需复验 / 重发 | 复验记录 |

`.vscode/tasks.json` 提供 `CaptionFit: 全量质量检查` 和 `CaptionFit: 启动开发服务器` 两个本地入口。扩展推荐清单是给后续协作者的配置，不表示本次安装了 Copilot、Cursor 或通义灵码。

## 4. Gate、角色与授权记录

| 决策点 | 设计意图 | 本次实际履行 |
|---|---|---|
| G1 需求冻结 | 人确认问题、范围、非目标和优先级 | 用户确认“把 CaptionFit 当作已经做过的项目”，要求在 `现代软件工程-个人` 新建目录，并授权按个人要求补齐交付 |
| G2 设计冻结 | 人确认关键取舍 | 用户在本次会话确认走“个人版 + 单个 v1.1 增量”路线；AI 依此完成 UI 层方案，未逐行评审设计文档 |
| G3 实现自检 | 开发中人工可抽查 | 本次未发生人工逐行抽查；由 AI 实现、跑测试与自我检查，审查另设独立 AI 会话 |
| G4 合并批准 | 人确认合并 | 用户此前已授权“自由操控电脑，直接完成所有工作”；本次合并由 AI 按该授权执行，并写在 PR 中 |
| T1 / Q1 | 测试与审查证据过关 | 测试由自动化输出；审查为独立 AI 会话，详见 `docs/Review.md` |
| G5 上线验收 | 人确认最终交付 | 交付后由用户打开线上地址和仓库完成；本仓库不预写“用户已验收通过” |

这条边界要讲清楚：AI 时代效率高，不等于把 AI 做的事包装成“人工已审核”。本次人的贡献主要是目标、路线、范围、授权和最终验收；没有独立的人类 Code Review 记录。

## 5. 契约、变更与失败回流

1. **事实优先级**：用户当前确认的目标 > `docs/Requirements.md` 与对应 Issue > `docs/Design.md` > 现有实现与测试。
2. **行为变化**：先改需求/验收标准，再补或改测试，再改实现；如果需求变更影响已冻结内容，在“需求变更记录”中写原因。
3. **范围外发现**：记为 Issue 或非目标，不在当前 PR 顺手夹带。v1.1 没有动切分、折行、时间预算或导出格式。
4. **测试红灯**：先判断是契约、实现还是测试期望错误。修复根因后跑全量，不删除测试或降低阈值来换绿。
5. **失败记录**：只写实际发生的失败、根因和修复；不编造“AI 幻觉库”之类故事。v1.1 的真实红灯、测试失败和审查意见见 `docs/Review.md` 与 `docs/TestReport.md`。

## 6. AI 贡献比例口径

- **AI 贡献**：由 AI 起草并被合入的流程/规格/设计、代码、测试、文档、CI 配置，以及 AI 定位并修复的缺陷。
- **人类贡献**：课程目标与时间约束、选择复用 CaptionFit、确定个人版路线与交付目录、授权执行和最终验收。
- **计算方式**：按每个 PR 实际采纳内容估算，区间为 `AI / 人类` 百分比，属于透明估算，不是工时统计。
- **不归功于 AI 的部分**：既有 CaptionFit v1.0 的基线成果来自上一轮开发（同样是 AI 主导），本仓库用基线提交、标签和旧仓库链接标注来源，不把它算成 v1.1 的新增贡献。

## 7. 完成定义

一个增量满足以下条件才算交付：

- 对应 Issue 的 GWT 有测试或真实验收记录；
- `npm run lint`、`npm run typecheck`、`npm run test:coverage`、`npm run build` 全部通过；
- 独立审查的有效意见已处理，未采纳项写明理由；
- PR 写明 AI 比例、人工职责、验证证据与剩余风险；
- 文档同步，并写明没有做的事；
- 合并到 `main` 后 Pages 部署成功，线上有真实截图或 QA 记录。

## 8. 与 v1.0 的关系

v1.0 已经有六阶段流程、Issues、PR、CI、测试、部署和反思。本个人版复用了它的项目资产和工程习惯，但过程材料按个人作业要求重新组织；实现上只完成 v1.1 增量，原始的 15 条提交和 81 条测试保留在旧仓库作为基线。本仓库的提交、PR、Actions 和测试结果都从本次导入基线之后开始重新产生。
