# 独立审查会话归档 · review-01

> 审查者：DSH 子代理 `reviewer-1`（独立上下文，非人工）  
> 审查对象：`feat/risk-navigator` 分支相对 `main` 的 diff；提交范围 `e695249`、`0a330b8`（审查时）  
> 约束：只读；不修改文件、不 commit、不 push、不创建 GitHub 资源  
> 时间：2026-12-27（Asia/Shanghai）  
> 说明：以下保留审查者返回的结论、意见与验证记录；措辞可能有少量整理，但不改变意见与级别。

## 1. 审查者结论

**可合并（无高/中级功能缺陷）。** 实现与测试整体扎实，未发现 AC-21–AC-24 的功能性缺陷；仅有 3 个低级别问题（文案/标签、测试与追踪矩阵不一致、reduced-motion 缺测试）和 1 个文档提示。建议在 PR 收尾前处理 R-101、R-102，尤其是追踪矩阵必须与真实测试一致。

验证记录（审查时）：

- `npm test`：87/87 通过（核心 67 + App 20，6 个文件）。
- 单独重跑 `src/App.test.tsx`：20/20，通过；无 React/act/key/DOM 嵌套警告（仅 Node 的 localStorage ExperimentalWarning）。
- `npm run lint`：通过；`npx tsc --noEmit`：退出码 0；`git status --short` 干净。
- 因只读约束，未运行 `npm run build`、`test:coverage` 与真实浏览器 QA。

## 2. 审查意见原文要点

### R-101（低）——可见按钮文案与 AC-21 不一致，并触发 Label in Name 风险

- 位置：`src/App.tsx` 定位按钮；`docs/Requirements.md`、`docs/Design.md`。
- 问题：FR-15/AC-21 写“定位到第 N 个镜头”按钮；实际可见文字为“定位镜头 04”，只有 `aria-label` 是“定位到第 4 个镜头”。测试按可访问名查询，测不到可见文案差异；可见文字不包含在可访问名中，不满足 WCAG 2.5.3 Label in Name。
- 建议：优先把可见文字直接改为“定位到第 N 个镜头”并去掉 `aria-label`；同步 Design 文档。

### R-102（低，PR 收尾必须处理）——追踪矩阵声称的测试覆盖大于实际

- 位置：`docs/Requirements.md` 追踪矩阵、`docs/Design.md` 5.7；`src/App.test.tsx`。
- 问题：
  1. AC-22 行声明组件测试覆盖“缺失目标”，但 7 条新测试没有构造不存在的 `cueIndex`；`if (!target) return` 未被测试执行。正常 UI 下定位按钮都由当前 `result.issues` 派生，缺失目标只是防御分支。
  2. AC-23 行写“SRT/VTT 下点击定位”，实际只测了 SRT；代码路径相同，风险低，但矩阵陈述不实。
- 建议：AC-23 补 VTT 路径断言；缺失目标要么抽函数单测，要么在矩阵中改为“防御分支，无 UI 触达路径，未组件测试”，不要继续宣称已测；同步 Design 5.7。

### R-103（低）——reduced-motion 分支已实现但无测试覆盖

- 位置：`src/App.tsx` `prefers-reduced-motion` 判断；`src/App.test.tsx`。
- 问题：所有测试中 `window.matchMedia` 未定义或未被 stub，实际只执行 `behavior: 'smooth'` 分支；若后续误删 `matchMedia` 判断，现有测试不会失败。`prompt_contract.md` 与 NFR-06 明确要求尊重 reduced-motion。
- 建议：stub `window.matchMedia` 返回 `{ matches: true }`，断言 `scrollIntoView` 以 `{ behavior: 'auto', block: 'center' }` 调用；保留 `smooth` 的断言；清理 stub。

### R-104（提示）——Design 与实现的两处小偏差

- 位置：`docs/Design.md` 5.4 对比 `src/App.tsx` effect 依赖；5.6 对比 `styles.css` 高亮样式。
- 问题：设计写 effect 依赖 `[locateRequest, activeTab]`，代码多一个 `result.cues`；设计写高亮含“左侧强调条”，实际是描边 + 双层 ring + 序号变色 + “当前定位”标签，没有左侧条。
- 建议：更新设计依赖列表与样式描述；或删除多余依赖，并说明各入口已经清理请求。

## 3. 审查者已验证、未发现问题的关键点

1. **AC-21 完整性**：`result.issues.map` 全量渲染，无 `slice`/截断；5 条警告用例证明不再受旧版 3 条上限；级别由 `severity` 映射为“错误/提示”；`cueIndex === undefined` 显示“全局参数”且无按钮；`issues.length === 0` 不渲染清单；无效时长无镜头时仍渲染清单且无按钮（已有测试）。
2. **AC-22 定位**：`locateRequest` 带 `nonce`，重复点击同一项会产生新对象并再次执行 effect；effect 在 DOM commit 与 ref 回调之后运行，能拿到目标节点；`typeof scrollIntoView === 'function'` 与 `focus({ preventScroll: true })` 顺序正确；目标缺失时安全返回；同一时刻只高亮一个镜头并带文字标签；重复点击、切换目标、无 `scrollIntoView` 均有测试。
3. **AC-23 时序**：跨标签时 `setActiveTab('preview')` 与 `setLocateRequest` 同批更新；渲染出 cue 列表并挂好 ref 后 effect 才执行，没有先滚动后挂载的竞态；`selectTab` 只在非预览标签清请求，不会误清跨标签定位。SRT 有测试，VTT 待补（R-102）。
4. **AC-24 清理**：改稿、改参数、载入示例、清空、恢复默认、TXT 导入成功、手动切 SRT/VTT 都清 `locateRequest`；异步 TXT 读取完成后与 `setDraft` 同批清理，没有“导入完成仍保留旧高亮”的窗口；导入失败/空文件按设计保留原稿与现有定位；清空后再次定位、改稿后再次定位均有测试。
5. **React 状态 / ref / StrictMode**：ref 回调在卸载时以 `null` 删除映射，无残留 DOM 引用；effect 无定时器/监听器需清理；初始请求为 `null`，StrictMode 初次挂载的重复 effect 不会滚动或聚焦；修改操作经 React 事件批处理，不会出现“新 cues + 旧请求”的中间渲染。测试未包 StrictMode，未做真实浏览器 dev 验证，是残余验证空白，但从状态路径推演不存在重复滚动入口。
6. **可访问性语义与 HTML 结构**：`section[aria-labelledby]` + `h3` 形成名为“风险清单”的 region，`ul > li` 语义正确；按钮 `type="button"` 可 Tab 到达；聚焦 cue 有焦点轮廓；`.cue--located` 有边框/光晕/标签；`aria-current="true"` 合法；`li` 内无嵌套交互元素；`ul` 不嵌套在 `p` 中；`role=tab`/tabpanel 结构未被破坏。唯一 a11y 缺口是 R-101 的 Label in Name。
7. **响应式与长列表**：风险清单限高内部滚动，不撑坏整页；≤720px 时改为两列、定位按钮落到消息下一行，文本 `overflow-wrap:anywhere`，无固定宽度；长 cue 列表仍全量渲染，行为与 v1.0 一致。未做真实视口截图验证。
8. **v1.0 回归**：diff 只改 `App.tsx`、`styles.css`、`App.test.tsx`，`src/core/**` 零改动；核心 67 条测试全过；App 基线 14 条中唯一删除的是与新 FR-15 冲突的“只展开前三条”用例；其余基线断言通过。当前 App 20 条 = 基线 14 − 1 + 新增 7，总数 87 与预期一致。

## 4. 审查后的处理（由实现者完成，另见 `docs/Review.md`）

- R-101：改为可见文字“定位到第 N 个镜头”，删除 `aria-label`。
- R-102：跨标签测试补 VTT 路径；追踪矩阵改为“缺失目标为防御分支，组件测试未覆盖”；Design 5.7 同步。
- R-103：新增 reduced-motion 组件测试；总计 88 条通过。
- R-104：移除 effect 多余的 `result.cues` 依赖；高亮样式描述改为实际样式。
- 处理后重新运行 lint、typecheck、`test:coverage`（88/88；statements 97.61% / branches 91.36% / functions 99.02% / lines 98.15%）、build 与本地/线上真实浏览器 QA，全部通过。
