# AGENTS.md

任何 AI 编码代理在本仓库工作前，必须先阅读并遵守 [`prompt_contract.md`](prompt_contract.md) 与 [`docs/Requirements.md`](docs/Requirements.md)。

## 快速约束

- 产品：CaptionFit 字幕折行台；中文优先、浏览器本地处理、无后端、无外部 AI API。
- 核心层 `src/core/**` 不依赖 React/DOM；界面在 `src/App.tsx` 与组件中。
- 先契约后实现；需求冲突先提问；不擅自扩大范围。
- 必过检查：`npm run lint`、`npm run typecheck`、`npm run test:coverage`、`npm run build`。
- 提交：Conventional Commits，小步提交；分支 + PR；CI 绿灯且人工确认后合并。
- 证据必须真实：AI 贡献比例、人工职责、翻车记录、测试与 Actions 数据均不得编造。
- 详细角色边界、编码规范、PR 与完成定义见 `prompt_contract.md`。

