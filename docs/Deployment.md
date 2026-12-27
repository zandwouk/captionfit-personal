# 部署、安装与使用说明（个人版 v1.1）

> 线上地址：<https://zandwouk.github.io/captionfit-personal/>  
> 仓库：<https://github.com/zandwouk/captionfit-personal>  
> 版本：`captionfit-personal@1.1.0`  
> 配套：[`README.md`](../README.md) · [`TestReport.md`](TestReport.md) · [`Toolchain.md`](Toolchain.md)

## 1. 线上部署

### 1.1 当前状态

| 项目 | 实际状态 |
|---|---|
| 托管 | GitHub Pages，静态站点 |
| 地址 | <https://zandwouk.github.io/captionfit-personal/>（HTTPS） |
| 构建方式 | GitHub Actions 工作流 `Deploy to GitHub Pages`，`build_type=workflow` |
| 触发 | 推送到 `main` 或手动 `workflow_dispatch` |
| 最近一次 v1.1 代码部署 | 提交 `f744b50`；Deploy run [52066750112](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750112) success；同提交 CI run [52066750184](https://github.com/zandwouk/captionfit-personal/actions/runs/52066750184) success |
| 线上验收 | 2026-12-27 用 Edge 真实浏览器跑通 v1.1 流程，HTTP 200，0 console error / 0 page error；详见 [`TestReport.md`](TestReport.md) 第 5 节 |

线上页面打开即是带示例稿的完整工作台；VTT 导出、下载与风险定位都可在浏览器本地完成，不需要登录或 API Key。

### 1.2 部署流水线

`.github/workflows/deploy.yml` 在 `main` 更新时执行：

1. 检出代码 → 安装 Node 22 → `npm ci`；
2. 重新运行 `npm run lint`、`npm run typecheck`、`npm run test:coverage`、`npm run build`；
3. `actions/configure-pages@v5` → `actions/upload-pages-artifact@v3` 上传 `dist/`；
4. `actions/deploy-pages@v4` 发布到 `github-pages` 环境。

同一套质量门禁先于部署执行，避免出现“CI 红但线上已更新”。

### 1.3 首次启用 Pages 的真实处理

v1.0 第一次部署时，`configure-pages` 使用 `GITHUB_TOKEN` 无法创建 Pages 站点，报 `Resource not accessible by integration`。这次新建 `captionfit-personal` 后，先由仓库所有者 token 调用 `POST /repos/zandwouk/captionfit-personal/pages`，设置 `build_type=workflow`；随后推送基线 `ab42f22`，Deploy run [52063964876](https://github.com/zandwouk/captionfit-personal/actions/runs/52063964876) 一次成功。该配置操作不需要也不应在仓库里保存任何 token。

### 1.4 回滚与重发

- 代码回滚：在 `main` 上 `git revert` 目标提交，推送后自动触发 CI + Deploy；不要在本地手改 Pages 产物。
- 重发：Actions 页面选择 `Deploy to GitHub Pages` → `Run workflow`（`workflow_dispatch`）。
- 查看部署失败：先看 Deploy 日志，再检查 Pages 设置（Build and deployment → Source = GitHub Actions）与 `dist/` 产物。

## 2. 本地安装与运行

### 2.1 前置条件

- Node.js ≥ 20.19（本次本地 v26.3.1，CI Node 22）、npm、Git；
- 支持 Clipboard API 与 `localStorage` 的现代浏览器（本次验收使用 Edge）。

### 2.2 启动

```powershell
git clone https://github.com/zandwouk/captionfit-personal.git
cd captionfit-personal
npm ci
npm run dev
# 打开终端提示的地址，默认 http://127.0.0.1:5173/
```

本次本地生产构建验证：

```powershell
npm run build
npm run preview -- --host 127.0.0.1 --port 4181
# 打开 http://127.0.0.1:4181/
```

### 2.3 质量检查

```powershell
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

也可以使用 `.vscode/tasks.json` 里的 `CaptionFit: 全量质量检查`。实测结果：88/88 通过，四项覆盖率均高于阈值，详见 [`TestReport.md`](TestReport.md)。

## 3. 使用说明

### 3.1 基本流程

1. **准备口播稿**：在“01 口播稿”粘贴文本、载入示例或导入 UTF-8 `.txt`（≤300 KB）；换行视为段落，段内按标点自动分句。
2. **调整参数**：音频总时长、单行上限、每屏行数、语速上限、单屏上限、段间停顿。参数越界会由核心夹取到合法范围；“恢复默认”只重置参数，不改稿。
3. **看风险**：右侧“风险清单”列出全部问题。每条有“错误 / 提示”级别；镜头级问题带“定位到第 N 个镜头”，全局问题标“全局参数”。
4. **定位问题镜头**：点击“定位到第 N 个镜头”，界面自动回到“分镜预览”，滚动并聚焦目标镜头，显示“当前定位”标签。也可以从 SRT / VTT 标签直接点击定位。
5. **导出**：切换“分镜预览 / SRT / VTT”；“复制 SRT/VTT”写入剪贴板；“下载 .srt/.vtt”生成 `captionfit.srt` / `captionfit.vtt`。
6. **草稿**：文稿与参数自动保存到 localStorage，刷新恢复；损坏或越界草稿会回退默认示例。

### 3.2 时间预算口径

时间轴按可读字数比例分配：总时长扣除段间停顿后，用最大余数法精确到毫秒，整段不晚于总时长。它不做语音对齐，也不读音频波形。若语速超过上限、单屏时长超限或总时长容不下全部停顿，会给出错误/提示；其中镜头级问题可以直接定位。

### 3.3 定位交互的细节

- 定位按钮可键盘到达；目标镜头可编程聚焦并有可见高亮与文字标签。
- 重复点击同一条定位会再次滚动；手动切换到 SRT/VTT、改稿、改任一参数、载入示例、清空、恢复默认或导入 TXT 后会清除定位。
- 系统开启“减少动态效果”时，滚动改为即时，不使用动画。
- 定位是瞬时 UI 状态，不写入 URL，刷新后不会保留。

### 3.4 适用与不适用

适合：已有讲稿与总时长、需要快速得到字幕底稿并发现明显行宽/语速问题的场景。

不适合：需要语音强制对齐、逐镜手动精修、翻译字幕、复杂英文缩写的断行；输出时间只是预算，请在剪辑软件里按真实录音复核。

## 4. 故障排查

| 现象 | 可能原因 | 处理 |
|---|---|---|
| 页面空白或资源 404 | Pages 未启用 / 部署失败 / 子路径问题 | 查看 Actions Deploy 日志；确认 Pages Source 为 GitHub Actions；Vite `base: './'` 已在 `vite.config.ts` |
| 复制按钮提示剪贴板不可用 | 浏览器权限或非安全上下文 | 使用 HTTPS（线上）或 `localhost`；或切到对应文本标签手动全选复制 |
| 刷新后没有恢复草稿 | localStorage 被禁用、清理或草稿损坏 | 重新粘贴/导入；草稿损坏时会安全回退示例，不会崩溃 |
| 风险清单看起来“截断” | 清单限高，可内部滚动；五条警告时已调高到可一次显示 | 滚动清单查看其余条目；如确有遗漏可对照分镜卡片的警告标记 |
| 定位没有滚动 | 目标已在视口内，或浏览器/测试环境不支持 `scrollIntoView` | 仍会聚焦目标镜头并高亮；可看“当前定位”标签 |
| 导入 TXT 后提示失败 | 文件超过 300 KB、内容为空或读取异常 | 原稿会保留；精简文件或另存为 UTF-8 后重试 |
| 实际语速与预期不同 | 时间按可读字数预算，音频总时长是用户输入值 | 调整音频总时长、单行/每屏上限、语速上限或稿件；不能当作真实语音对齐结果 |

## 5. 隐私与数据

- 文稿与参数只存在于浏览器内存与 `localStorage`，不上传服务器、无账号、无遥测、无外部 AI/TTS API。
- 导入的 TXT 在浏览器内通过 `File.text()` 读取；不会写入服务器。
- 本仓库不含 token、密钥或私有邮箱；GitHub 提交身份使用 noreply 地址。
