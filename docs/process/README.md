# 过程记录说明

本目录保存 v1.1 的真实过程产物快照，便于在仓库内直接核对；GitHub 上的 Issue、PR、Actions 页面仍是在线事实源。

| 路径 | 内容 | 来源 |
|---|---|---|
| `git-log.txt` | 到 v1.1 代码提交为止的 main 历史 | `git log origin/main` |
| `issues/01.md`–`04.md` | Issue #1–#4 的状态、标签、Milestone 与正文快照 | `gh issue view` |
| `prs/pr-05.md`、`pr-06.md` | PR #5、#6 的状态、分支、合并提交、Review/评论数量与正文快照 | `gh pr view`（最终文档 PR 合并后生成） |
| `tests/red-phase-summary.txt` | 先写测试、未实现时 `npm test` 的全部失败用例名与汇总（9 failed / 78 passed / 87） | 真实终端输出摘录；完整输出 146KB 未入库 |
| `tests/local-final-coverage.txt` | 最终 `npm run test:coverage` 输出：88/88 与覆盖率表 | 真实终端输出 |
| `tests/coverage-summary.json` | Vitest v8 覆盖率汇总 JSON | `coverage/coverage-summary.json` |
| `qa/browser-qa-local.json` | 本地生产构建真实浏览器 QA（Edge，1440×1000） | 临时 QA 脚本，2026-12-27 |
| `qa/browser-qa-online.json` | 线上 Pages 真实浏览器 QA（同一脚本） | 线上地址，2026-12-27 |
| `qa/downloaded.vtt` | 线上点击“下载 .vtt”保存的文件（987 字节） | 线上 QA 下载事件 |
| `reviews/review-01.md` | 独立审查会话 `reviewer-1` 的意见与验证记录 | DSH 子代理返回内容整理 |
| `../images/app-v1.1-*.png` | 线上真实截图 | Edge 截图，1440×1000 |

## 说明

- `qa/` 中 JSON 的 `startedAt` / `finishedAt` 是 UTC；换算为 Asia/Shanghai 需 +8 小时。
- 本地 QA 时间：2026-12-27 14:05（Asia/Shanghai）前后；线上 QA 时间：14:08 前后。
- 线上 QA 地址带 `?qa=20261227` 以避免缓存；实际页面仍为 `https://zandwouk.github.io/captionfit-personal/`。
- PR 快照中“GitHub Review 数：0”是事实；独立审查由 AI 子代理完成，不体现在 GitHub Review 对象中，见 `docs/Review.md`。
- Issue 快照抓取自最终文档 PR 合并前：#1、#2 已关闭，#3、#4 仍为 OPEN，随后由 PR #7 关闭；最新状态以 GitHub 实时页面为准。
- `git-log.txt` 只包含到 v1.1 代码提交 `f744b50` 的 10 条 main 提交；最终文档的 5 条提交见 `git log --oneline`。
