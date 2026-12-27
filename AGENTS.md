# AGENTS.md

任何 AI 编码代理在本仓库工作前，必须先阅读并遵守 [`prompt_contract.md`](prompt_contract.md) 与 [`docs/Requirements.md`](docs/Requirements.md)。个人大作业的流程见 [`docs/Workflow.md`](docs/Workflow.md)。

## 快速约束

- 产品：CaptionFit 字幕折行台 v1.1；中文优先、浏览器本地处理、无后端、无外部 AI API；本次增量是“完整风险清单 + 问题镜头定位”。
- 核心层 `src/core/**` 不依赖 React/DOM；界面在 `src/App.tsx` 与组件中。
- 先契约后实现；行为变化先改 `Requirements.md` / AC，再补失败测试，再实现；需求冲突先提问；不擅自扩大范围。
- v1.1 不动 `src/core/**` 的切分、时间预算与导出算法；定位状态与 DOM 行为只在 UI 层。
- 必过检查：`npm run lint`、`npm run typecheck`、`npm run test:coverage`、`npm run build`。
- 提交：Conventional Commits，小步提交；分支 + PR；CI 绿灯并按授权合并，合并方式与人工职责如实记录。
- 独立审查由不参与实现的审查会话完成；它是 AI 审查，不得写成人工 Code Review。
- 证据必须真实：AI 贡献比例、人工职责、翻车记录、测试、覆盖率与 Actions 数据均不得编造。
- 详细角色边界、编码规范、PR 与完成定义见 `prompt_contract.md`。
