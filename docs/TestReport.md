# 测试报告（个人版 v1.1）

> 日期：2026-12-27  
> 版本：`captionfit-personal@1.1.0`，被测代码提交 `f744b50`（合并 PR #6 后）  
> 环境：Windows、Node.js v26.3.1、npm 12.0.2、Edge 159.0.4402.78；CI 使用 Node 22  
> 配套证据：[`docs/process/tests/`](process/tests/)、[`docs/process/qa/`](process/qa/)、[`docs/images/`](images/)

## 1. 测试策略

| 层级 | 目的 | 工具与范围 |
|---|---|---|
| 核心单元测试 | 保护 v1.0 分句、折行、时间预算、导出与存储逻辑 | Vitest；`src/core/*.test.ts`，67 条 |
| 组件交互测试 | 锁定 v1.1 风险清单、定位状态、清理路径与原工作台行为 | Testing Library + jsdom；`src/App.test.tsx`，21 条 |
| 静态质量门禁 | 类型、Lint、覆盖率阈值、生产构建 | `npm run lint`、`typecheck`、`test:coverage`、`build` |
| CI | 每次 PR / push 自动跑四项检查 | GitHub Actions `ci.yml` |
| 真实浏览器 QA | 真实渲染、滚动/焦点、标签切换、VTT 导出、控制台错误 | Edge + 临时 `playwright-core`，本地生产构建与线上 Pages |
| 独立代码审查 | 反例检查、契约对齐、测试声明真实性 | DSH 子代理，见 [`Review.md`](Review.md) |

本次采用测试先行：先写/更新组件测试并在旧实现上运行，记录红灯；再实现功能、修复测试预期，最后全量通过。

## 2. 自动化测试结果

### 2.1 汇总

命令：`npm run test:coverage`（2026-12-27，本地最终运行）

| 指标 | 基线 v1.0 | v1.1 实测 | 阈值 | 结论 |
|---|---:|---:|---:|---|
| 测试文件 | 6 | **6** | — | — |
| 测试通过 | 81 / 81 | **88 / 88** | — | 通过 |
| 核心单测 | 67 | **67** | — | 保持 |
| 组件测试 | 14 | **21** | — | +8 新增、−1 旧截断用例 |
| Statements | 97.65% | **97.61%** | ≥85% | 通过 |
| Branches | 90.88% | **91.36%** | ≥80% | 通过 |
| Functions | 98.95% | **99.02%** | ≥85% | 通过 |
| Lines | 98.03% | **98.15%** | ≥85% | 通过 |

> 与基线相比，statements 微降 0.04 个百分点（新增 UI 状态与效果分支带来分母变化），branches / functions / lines 均上升；阈值没有调整。覆盖率不是本次唯一目标，新增断言全部对应 AC-21–AC-24 的行为。

### 2.2 测试文件分布

| 文件 | 测试数 | 覆盖重点 |
|---|---:|---|
| `src/core/text.test.ts` | 24 | 可读/显示口径、分句、中文禁则、DP、英文词与小数、长 token |
| `src/core/caption.test.ts` | 15 | 镜头打包、段落边界、长分句拆分、诊断、统计、无效时长 |
| `src/core/timing.test.ts` | 14 | 最大余数、停顿、过短回退、警告、时间格式 |
| `src/core/export.test.ts` | 5 | SRT / VTT 格式、空结果、多行 |
| `src/core/storage.test.ts` | 9 | 草稿往返、损坏草稿、存储异常 |
| `src/App.test.tsx` | 21 | 默认态、参数联动、风险清单、定位、清理、复制下载、TXT 导入、草稿恢复 |

### 2.3 覆盖率明细（实测）

| 文件 | Stmts | Branch | Funcs | Lines | 未覆盖行 |
|---|---:|---:|---:|---:|---|
| All files | 97.61 | 91.36 | 99.02 | 98.15 | — |
| `src` | 97.59 | 94.48 | 97.77 | 99.32 | — |
| `src/App.tsx` | 97.57 | 94.48 | 97.77 | 99.31 | 195 |
| `src/sample.ts` | 100 | 100 | 100 | 100 | — |
| `src/core` | 97.62 | 89.65 | 100 | 97.64 | — |
| `src/core/caption.ts` | 100 | 94.87 | 100 | 100 | — |
| `src/core/export.ts` | 100 | 100 | 100 | 100 | — |
| `src/core/index.ts` | 0 | 0 | 0 | 0 | 类型出口，不被运行时代码导入 |
| `src/core/storage.ts` | 95.65 | 97.43 | 100 | 95 | 25–27 |
| `src/core/text.ts` | 96.33 | 82.64 | 100 | 96.44 | 138–139, 143, 182–184 |
| `src/core/timing.ts` | 100 | 100 | 100 | 100 | — |
| `src/core/types.ts` | 100 | 100 | 100 | 100 | — |

`App.tsx` 未覆盖第 195 行是文件读取失败的兜底提示，v1.0 已存在；`index.ts` 是类型汇总出口，无运行时代码，不纳入有效覆盖率评价。

### 2.4 红灯 → 绿灯的真实过程

- **红灯**：先写/更新测试，尚未实现清单与定位时运行 `npm test`：`1 failed | 5 passed (6)`，`9 failed | 78 passed (87)`。失败的 9 条包括 2 条被新需求改变的旧断言与 7 条新增用例；全部失败名见 [`process/tests/red-phase-summary.txt`](process/tests/red-phase-summary.txt)。
- **首次实现后**：87 条中 85 通过、2 条失败，原因是测试预期：① cue 1 同时有两条警告，清单按问题逐条列出两个同目标按钮，测试却用单数查询；② 导入的三句短稿实际打包成 1 个镜头，测试预期 3 条风险。修正测试预期后 87/87。
- **独立审查后**：补 VTT 定位断言并入跨标签用例、新增 reduced-motion 用例、调整按钮文案/高度，最终 **88/88**。详见 [`Review.md`](Review.md) 与 [`process/reviews/review-01.md`](process/reviews/review-01.md)。
- 原始红灯输出 146KB（含 React DOM 打印）未入库；摘要保留了全部失败用例名与汇总行，本地最终覆盖率日志与 JSON 已归档。

## 3. 新增组件测试与 AC 对应

`src/App.test.tsx` 的“风险清单与镜头定位”组共 8 条：

| 用例 | 覆盖 |
|---|---|
| 完整风险清单列出全部五条警告，不截断，每条都有定位按钮 | AC-21：全量、级别、无“还有 N 条” |
| 全局错误标为全局参数，不提供定位按钮；无风险时不渲染清单 | AC-21：全局问题、空清单 |
| 从 SRT 与 VTT 标签定位都会切回分镜预览并滚动、聚焦、高亮 | AC-23、AC-22：跨标签、焦点、滚动、高亮、SRT/VTT 两条路径 |
| 重复点击同一项仍会重新定位，切换目标后只保留一个高亮 | AC-22：nonce、单一高亮、只读状态 |
| 修改口播稿或参数会清除定位，之后仍能重新定位 | AC-24：改稿、改参数、恢复 |
| 手动切换标签、载入示例、恢复默认与清空都会清除定位 | AC-24：其余清理入口 |
| 导入 TXT 后清除定位；缺少 scrollIntoView 时仍聚焦目标镜头 | AC-24、AC-22：异步导入、无 API 环境 |
| prefers-reduced-motion 时改用即时滚动 | AC-22、NFR-06：动画偏好 |

另有旧用例调整：原先“风险超过三条时只展开前三条”被删除，替换为完整清单行为；“修改文稿与参数”与“无效时长”两条旧用例的提示断言改到风险清单区域，其他基线用例保持不变。

## 4. CI 运行记录

所有运行均在公开仓库的 [Actions](https://github.com/zandwouk/captionfit-personal/actions) 中可查：

| 阶段 | 提交 | 工作流 | 运行号 / 结果 | 链接 |
|---|---|---|---|---|
| 基线导入 | `ab42f22` | CI | `52063964907` success | <https://github.com/zandwouk/captionfit-personal/actions/runs/52063964907> |
| 基线导入 | `ab42f22` | Deploy to GitHub Pages | `52063964876` success | <https://github.com/zandwouk/captionfit-personal/actions/runs/52063964876> |
| PR #5 契约文档 | `5b71b0a` | CI | `52064682751` success | <https://github.com/zandwouk/captionfit-personal/actions/runs/52064682751> |
| main（文档合并） | `c9bea78` | CI | `52064753380` success | <https://github.com/zandwouk/captionfit-personal/actions/runs/52064753380> |
| main（文档合并） | `c9bea78` | Deploy | `52064753544` success | <https://github.com/zandwouk/captionfit-personal/actions/runs/52064753544> |
| PR #6 功能 | `412f70f` | CI | `52066627348` success | <https://github.com/zandwouk/captionfit-personal/actions/runs/52066627348> |
| **main（v1.1 代码）** | **`f744b50`** | **CI** | **`52066750184` success** | <https://github.com/zandwouk/captionfit-personal/actions/runs/52066750184> |
| **main（v1.1 代码）** | **`f744b50`** | **Deploy** | **`52066750112` success** | <https://github.com/zandwouk/captionfit-personal/actions/runs/52066750112> |

- 每次 CI：`npm ci` → lint → typecheck → test:coverage → build → 上传覆盖率与 `dist` 工件（保留 14 天）。
- Deploy 在发布前重新执行同一套质量门禁，再上传 Pages 工件并部署。
- Actions 日志含 Node 20 弃用提示（官方 action 目标运行时），不影响本次成功；如实记录在 `Toolchain.md`。
- 最终文档 PR 合并后会触发 docs-only 的 CI/Deploy，最新结果可在 Actions 查看；v1.1 代码对应的主干运行是上表 `f744b50` 的两条。

## 5. 真实浏览器功能验证

工具：Edge 159 + 临时 `playwright-core`（不进入项目依赖）；视口 1440×1000；分别在本地生产构建与线上 Pages 执行同一脚本。线上地址带 `?qa=20261227` 避免缓存。完整 JSON：[`browser-qa-local.json`](process/qa/browser-qa-local.json)、[`browser-qa-online.json`](process/qa/browser-qa-online.json)。

| 步骤 | 线上实测结果 |
|---|---|
| 首次打开 | 10 个镜头、风险 0、无风险清单、活动标签“分镜预览”，页面宽度 1440，无横向溢出 |
| 输入 5 句短稿、总时长 1 秒、语速上限 1 | 5 个镜头、5 条风险；风险清单 5 条全部渲染，5 个定位按钮可访问 |
| 停在 SRT 标签，点击“定位到第 3 个镜头” | 自动切回“分镜预览”；cue-3 获得 `data-located="true"`、`aria-current="true"`、焦点与可见高亮；调用 `scrollIntoView({ behavior: 'smooth', block: 'center' })`；页面滚动到 y=368 |
| 再次点击同一条定位 | 再次触发滚动（累计 2 次）；cue-3 保持焦点与唯一高亮 |
| 手动切到 VTT | 定位清除，无 `data-located` |
| 在 VTT 标签点击“定位到第 2 个镜头” | 自动切回“分镜预览”，cue-2 获得焦点与高亮；累计 3 次滚动调用 |
| 修改口播稿为“改稿一。改稿二。改稿三。” | 定位清除；结果打包为 1 个镜头、1 条语速提示（验证真实打包行为） |
| 定位后点击“载入示例” | 定位清除；10 个镜头、10 条提示（此时语速上限仍为 1） |
| 定位后点击“恢复默认” | 定位清除；回到 10 个镜头、0 风险、无风险清单 |
| 将音频总时长改为 0 | 0 个镜头、1 条全局错误；清单显示“全局参数”，0 个定位按钮，横幅为 danger |
| 恢复默认后切到 VTT | 导出预览以 `WEBVTT` 开头；点击下载得到 `captionfit.vtt`（987 字节，文件已归档） |
| 结束检查 | `consoleErrors=[]`、`pageErrors=[]`；本地与线上均通过 |

真实截图：

- 默认工作台：[`app-v1.1-desktop.png`](images/app-v1.1-desktop.png)（整页）
- 五条风险 + 定位到第 3 个镜头：[`app-v1.1-risk-locate.png`](images/app-v1.1-risk-locate.png)（线上实拍，1440×1000）

浏览器验证边界：仅在 Windows Edge 上做了桌面视口测试；没有 Firefox / Safari 自动化，也没有在本次重新做移动端专项检查。reduced-motion 由组件测试覆盖，未在真实浏览器里录屏验证。

## 6. 验收标准追踪（实测）

| AC | 实测证据 | 状态 |
|---|---|---|
| AC-01、AC-02 | `Workflow.md`、`prompt_contract.md`、Issue #1 | 文档走查 |
| AC-03–AC-12 | 核心 67 条单测全部通过，覆盖率见上表 | 通过 |
| AC-13–AC-17 | 21 条组件测试中的基线用例 + 本地/线上 QA | 通过 |
| AC-18 | 组件语义查询 + 1440×1000 线上截图、无横向溢出；本次未重测移动端 | 桌面通过，移动端范围见残余风险 |
| AC-19 | main run `52066750184` / `52066750112` 成功；线上 QA 通过 | 通过 |
| AC-20 | 本文档、`Process-Evidence.md`、PR/Issue/Actions 快照与真实运行号核对 | 通过 |
| AC-21 | 8 条新增组件测试中的完整清单/全局错误/无风险用例 + 线上 QA 五条警告 | 通过 |
| AC-22 | 组件测试：高亮、焦点、滚动、重复点击、切换目标、无 `scrollIntoView`、reduced-motion；线上 QA 验证真实滚动/焦点/高亮；缺失目标为无 UI 触达路径的防御分支，代码审查确认、组件测试未覆盖 | 通过（1 个防御分支未单测） |
| AC-23 | 组件测试覆盖 SRT 与 VTT；线上 QA 分别验证 SRT→预览、VTT→预览 | 通过 |
| AC-24 | 组件测试覆盖改稿、改参数、载入示例、恢复默认、清空、TXT 导入、手动切标签与重新定位；线上 QA 覆盖其中主要路径；基线 67 条核心 + 其余组件用例回归 | 通过 |

## 7. 残余风险与未覆盖

1. **缺失目标分支无组件测试**：所有定位按钮由当前 `result.issues` 生成，正常 UI 不会触发不存在的镜头号；该分支为防御性代码，由独立审查确认。若未来改变数据来源，应补单元测试。
2. **StrictMode / dev 模式**：组件测试未包 `StrictMode`；逻辑上无副作用的双执行，但未专项验证。线上为生产构建。
3. **浏览器范围**：仅 Edge；未验证 Firefox / Safari，也未重新做移动端专项。
4. **超长风险清单**：限高滚动已由截图验证五条可完整显示；更多条目的滚动体验未做大规模穷举。
5. **覆盖率小幅变化**：statements 97.61% 比基线 97.65% 低 0.04 个百分点，原因是新增 UI 分支；四项均远高于阈值。
6. **人工审阅缺口**：通过独立 AI 审查与 CI 补强，但仍没有人类逐行 Code Review；最终验收由用户完成。
