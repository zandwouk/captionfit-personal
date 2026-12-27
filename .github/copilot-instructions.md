# GitHub Copilot 兼容说明

本仓库的完整 AI 协作规范以根目录 [`prompt_contract.md`](../prompt_contract.md) 为准。GitHub Copilot 若参与后续维护，请遵循同一契约：

- 先阅读 `prompt_contract.md`、`docs/Requirements.md`、当前 Issue 与 `docs/Design.md`。
- 中文优先、纯前端、本地处理；`src/core/**` 不依赖 React/DOM。
- 契约和验收标准先行；行为变化必须补测试；不擅自扩范围。
- 运行 `lint / typecheck / test:coverage / build`，如实报告结果。
- 小步 Conventional Commits + PR；AI 贡献和人工职责如实标注。
- 不编造证据、不虚标贡献、不提交密钥。

> 本次课程项目的实际 AI 助手为 DeepSeek Harness（DSH），未实际使用 GitHub Copilot；本文件仅作为团队后续协作的兼容入口。

