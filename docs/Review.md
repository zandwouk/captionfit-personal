# 代码审查与缺陷处理记录

> 适用：CaptionFit 个人版 v1.1  
> 相关 PR：[PR #5 契约与设计](https://github.com/zandwouk/captionfit-personal/pull/5)、[PR #6 v1.1 实现](https://github.com/zandwouk/captionfit-personal/pull/6)  
> 原始审查记录：[`docs/process/reviews/review-01.md`](process/reviews/review-01.md)

## 1. 审查安排与身份说明

- **独立审查**：由 DSH 子代理 `reviewer-1` 在独立上下文中完成，只读 diff、契约、设计与测试，不参与实现、不改文件、不提交。审查发生在实现提交 `0a330b8` 之后、PR #6 最终提交 `f744b50` 之前；审查时测试为 87 条，后续按意见补到 88 条。
- **GitHub 审查对象**：PR #5 与 PR #6 的 GitHub Review 数均为 0、评论数均为 0。本仓库没有 GitHub 界面上的独立人工 Approve / Request changes。独立审查意见与处理结果保存在 `docs/Review.md`、`docs/process/reviews/review-01.md` 及后续提交中。
- **人类角色**：用户确定“复用 CaptionFit、按个人大作业（2）补齐个人版”的路线，指定新目录，授权 AI 直接执行本地与 GitHub 操作，并在交付后做最终验收；没有逐行审查代码。
- **AI 自审**：实现者运行 lint、typecheck、覆盖率、构建与真实浏览器 QA；这些属于 AI 自检，不等同于独立审查，更不等同于人工 Code Review。

这次把“谁审的”写清楚，是因为 Rubric 关注人机边界；把 AI 子代理的审查伪造成“人工审查通过”会破坏过程证据的可信度。独立 AI 审查能补上一道反例检查，但不能替代真实人工验收。

## 2. 独立审查意见与处理结果

> 审查者结论：**可合并，无高/中级功能缺陷**；共 4 条低级别/提示意见，均已处理。审查时实际重跑了 `npm test`、`npm run lint`、`npx tsc --noEmit`，因只读约定未运行会写目录的 build / coverage。

| ID | 级别 | 位置 | 审查意见 | 处理 | 验证 |
|---|---|---|---|---|---|
| R-101 | 低 | `src/App.tsx` 定位按钮；`Requirements.md` / `Design.md` | 可见文字“定位镜头 04”与 `aria-label="定位到第 4 个镜头"` 不一致，存在 WCAG 2.5.3 Label in Name 风险；AC-21 写的是“定位到第 N 个镜头”按钮 | 可见文字直接改为“定位到第 N 个镜头”，删除额外 `aria-label`；可访问名称与可见文字一致；同步 Design 5.5 | `getByRole('button', { name: '定位到第 N 个镜头' })` 测试通过；线上 QA 按钮可按可见文本定位 |
| R-102 | 低 | `docs/Requirements.md` 追踪矩阵；`App.test.tsx` | 矩阵声称覆盖“缺失目标”和“SRT/VTT”两条路径，实际测试只走 SRT；缺失目标分支在 UI 不可达，未被组件测试执行 | 跨标签测试补上 VTT 路径（SRT 与 VTT 都断言切回预览、聚焦、滚动）；把缺失目标明确记为“无 UI 触达路径的防御分支，组件测试未覆盖”；同步 Design 5.7 | 测试共 88 条（跨标签用例覆盖 SRT 与 VTT、另新增 reduced-motion 用例）；文档与实际测试一致 |
| R-103 | 低 | `src/App.tsx` `matchMedia` 分支；`App.test.tsx` | `prefers-reduced-motion: reduce` 已实现但无测试覆盖；若未来删掉判断现有测试不会失败 | 新增组件测试，stub `window.matchMedia` 返回 `matches: true`，断言 `scrollIntoView` 使用 `{ behavior: 'auto', block: 'center' }`；另有默认 `smooth` 断言；afterEach 清理 stub | 88/88 通过；`App.tsx` 分支覆盖率从 92.91% 提升到 94.48% |
| R-104 | 提示 | `docs/Design.md` 5.4 / 5.6 | 设计写 effect 依赖 `[locateRequest, activeTab]`，代码包含额外 `result.cues`；设计写“左侧强调条”，实际样式是描边、双层 ring、序号变色与“当前定位”文字标签 | 去掉 effect 中多余的 `result.cues` 依赖（所有改 cues 的入口都会清请求），与设计一致；把高亮描述改为实际样式，并写明各入口的清理规则 | lint / typecheck / 88 条测试通过；浏览器 QA 复验滚动、聚焦和高亮 |

### 2.1 审查确认过、未发现问题的关键点

- 清单直接 `result.issues.map`，无 `slice`、无截断；出错时全局错误仍显示，且没有定位按钮。
- 跨标签定位与 React 渲染时序：`setActiveTab('preview')` 与新请求同一批更新，effect 在 ref 挂好后才跑；没有先滚动后挂载的竞态。
- 重复点击：`nonce` 自增触发 effect；同一时间只高亮一个镜头；目标缺失时安全返回；无 `scrollIntoView` 时仍聚焦。
- 清理入口：改稿、改参数、载入示例、清空、恢复默认、TXT 导入成功、手动切到 SRT/VTT 都清除；导入失败/空文件保留当前状态。
- 语义结构：`section[aria-labelledby] > h3 + ul > li`，按钮 `type="button"`；`li` 无嵌套交互元素；`role=tab` 结构未破坏。
- v1.0 回归：`src/core/**` 零改动；核心 67 条测试全部通过；App 基线 14 条用例中仅删除与新 FR-15 冲突的“只展开前三条”一条，其余保留。

## 3. 实现与 QA 中发现并修正的问题

| ID | 发现方式 | 现象 | 根因 | 处理 | 验证 |
|---|---|---|---|---|---|
| D-01 | 首轮实现后运行 `npm test` | 2 条失败：① `getByRole('button', { name: '定位到第 1 个镜头' })` 找到 2 个按钮；② 导入 TXT 后预期风险 3 条，实际 1 条 | ① 测试用单数查询，但样本中 cue 1 同时有语速与单屏两项警告，清单按问题逐条列出两个同目标按钮，产品行为正确；② 导入的三句短稿在 16 字×2 行内被打包成 1 个镜头，实际只有 1 条语速警告，测试输入预期错误 | ① 测试改为断言该目标有 2 个按钮（与两条问题对应）；② 按真实打包结果把断言改为 1 条风险 | 88/88 通过；浏览器 QA 观察到导入后 1 个镜头、1 条提示 |
| D-02 | 首次本地浏览器截图走查 | 五条警告时风险清单第 5 条被容器裁到一半，看起来像仍被截断 | 清单 `max-height: 186px` 小于 5 行实际高度 | 调到 `210px`（窄屏 210px），仍保留超出滚动；五条警告可一次完整显示 | 重新截图 `app-v1.1-risk-locate.png`；线上 QA 同样完整显示 |
| D-03 | 线上/本地 QA 脚本调试 | `getByLabel('口播稿')` 命中 hero、面板与 textarea 三个元素，QA 脚本报 strict mode violation | 测试脚本定位器过宽，不是产品缺陷 | 改用稳定 id（`#script-input`、`#option-durationSeconds`、`#option-maxCps`） | 本地与线上 QA 均完成全部步骤，0 个 console / page error |

> 真实记录里没有编造“AI 幻觉库”之类的故事。v1.1 没有出现功能性产品缺陷；真实失败集中在测试预期、可视高度与文档口径。D-03 是验证工具自身的问题，也如实列出。

## 4. PR 审查清单

| PR | 范围 | CI | 独立审查 | 人工职责 / 合并方式 | 结论 |
|---|---|---|---|---|---|
| [#5](https://github.com/zandwouk/captionfit-personal/pull/5) | 个人工作流、v1.1 需求/设计、工具链、AI 契约 | [52064682751](https://github.com/zandwouk/captionfit-personal/actions/runs/52064682751) success | 文档走查与自查；无独立代码审查 | 用户确定路线并授权；AI 代执行 rebase merge | 合并 `c9bea78` |
| [#6](https://github.com/zandwouk/captionfit-personal/pull/6) | 风险清单、镜头定位、8 条组件测试、文档同步、包身份 | [52066627348](https://github.com/zandwouk/captionfit-personal/actions/runs/52066627348) success | 独立 AI 审查 `reviewer-1`，R-101–R-104 全部处理 | 用户目标/授权；无人工逐行审查；AI 代执行 rebase merge | 合并 `f744b50` |
| 最终文档 PR | 测试/审查/部署/总结/反思/证据与截图 | 见 Actions 与 PR Checks | 文档自查与链接/数字核对 | 用户委托整理；合并方式如实记录 | 见仓库 `main` |

合并后主干运行：CI [52066750184](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750184) success；Deploy [52066750112](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750112) success，对应 `f744b50`。

## 5. 残余风险与未审查范围

1. **没有人类独立 Code Review / GitHub Approve**：独立审查是 AI 审查；最终验收需由用户完成。这是过程评分上最需要如实说明的一点。
2. **缺失目标分支无组件测试**：正常 UI 不可触达，由代码审查与防御式实现保证；若将来改变 `result.issues` 来源，应补单测。
3. **浏览器覆盖有限**：真实浏览器只验证了 Edge（Windows）；未做 Firefox / Safari 自动化；本次未做新的移动端专项验证。
4. **状态不跨刷新保留**：定位是瞬时 UI 状态，刷新后回到预览顶部，符合设计取舍。
5. **工具链警告**：Actions 新 runner 对 Node 20 的弃用提示仍会出现（action 内部使用）；不影响本次成功，后续跟进官方更新。
