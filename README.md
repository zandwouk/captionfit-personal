# CaptionFit 个人大作业（2）· v1.1

> 软件工程课程个人大作业（2）：AI 时代的软件开发工作流构建与实践  
> 作者：李章韬（[@zandwouk](https://github.com/zandwouk)）· 2026-12-27  
> 仓库：<https://github.com/zandwouk/captionfit-personal>

## 已有项目与本次增量

已有项目是 CaptionFit v1.0 字幕折行台（[zandwouk/captionfit](https://github.com/zandwouk/captionfit)，`5f65540`，15 条提交、81 条测试）。v1.1 只做一个真实增量：**完整风险清单 + 问题镜头定位**。

当前进度：个人工作流、v1.1 需求规格、设计、工具链与 AI 协作契约已提交；实现、测试、审查、部署与个人总结将在后续 PR 完成。

## 已提交的过程文件

| 要求 | 文件 |
|---|---|
| 个人工作流、七阶段说明、工具衔接 | [`docs/Workflow.md`](docs/Workflow.md)、[`docs/images/workflow.png`](docs/images/workflow.png) |
| 需求规格、术语口径、验收标准 | [`docs/Requirements.md`](docs/Requirements.md) |
| 软件设计与架构 | [`docs/Design.md`](docs/Design.md)、[`docs/images/architecture.png`](docs/images/architecture.png)、[`docs/images/prototype.png`](docs/images/prototype.png) |
| 工具链、插件与环境配置 | [`docs/Toolchain.md`](docs/Toolchain.md) |
| AI 协作规范 | [`prompt_contract.md`](prompt_contract.md)、[`AGENTS.md`](AGENTS.md) |

## 本轮范围

- 保留 v1.0 的切分、折行、时间预算、导入导出与草稿行为。
- 结果区展示全部风险；镜头级问题可从清单定位到“分镜预览”的目标镜头并高亮、聚焦。
- 编号追加 FR-15–FR-17、AC-21–AC-24；原有编号不重排。
- 不改核心算法、不引入运行依赖、不做语音对齐或后端。

## 运行（基线已可用）

```powershell
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

线上地址与最终文档将在 v1.1 合并部署后补充到本 README。
