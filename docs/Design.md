# CaptionFit 软件设计文档（个人版 v1.1）

> 配套图：[`architecture.png`](images/architecture.png) · [`prototype.png`](images/prototype.png) · [`workflow.png`](images/workflow.png)  
> 需求契约：[`Requirements.md`](Requirements.md)  
> 设计范围：v1.0 基线架构不变；v1.1 在 UI 层新增“完整风险清单 + 问题镜头定位”。

## 1. 设计目标与约束

- **轻量**：纯静态前端，无后端、无数据库、无外部 AI API；打开即用。
- **可测**：文本、时间、导出放在 `src/core` 纯 TypeScript 模块；v1.1 的定位逻辑留在 UI 层，不污染核心引擎。
- **可解释**：每条字幕的时间、CPS、折行都能由文稿、参数和公开规则推导；风险清单直接对应 `CaptionIssue` 数据。
- **诚实**：时间轴是“按字数的预算”，不是语音对齐；独立审查是 AI 审查，不写成人工审查。
- **克制**：不借 v1.1 重构无关模块，不引入状态管理库、组件库或新运行依赖。

## 2. 总体架构

![CaptionFit 架构图](images/architecture.png)

```text
浏览器（GitHub Pages 静态托管）
┌──────────────────────────────────────────────┐
│ React 工作台 UI（src/App.tsx + styles.css）   │
│  文稿输入 / TXT 导入 / 参数 / 统计卡           │
│  风险横幅 + 风险清单（v1.1）                    │
│  分镜列表 / SRT、VTT 预览 / 复制 / 下载         │
│  定位请求状态 → 目标镜头高亮、聚焦、滚动（v1.1）│
└───────────────┬──────────────────────────────┘
                │ rawText + CaptionOptions
                ▼
┌──────────────────────────────────────────────┐
│ src/core 纯 TypeScript 引擎                   │
│  text.ts     口径 / 分句 / 禁则折行            │
│  caption.ts  镜头打包 / 诊断 / 统计            │
│  timing.ts   最大余数时间预算 / 警告            │
│  export.ts   toSrt / toVtt                    │
│  storage.ts  localStorage 草稿安全读写         │
│  types.ts    CaptionOptions/Cue/Issue/Result   │
└───────────────┬──────────────────────────────┘
                │ CaptionResult { cues, issues, stats, options }
                ▼
┌──────────────────────────────────────────────┐
│ 浏览器能力：Clipboard / Blob 下载 / File.text │
│ localStorage 草稿 / DOM 滚动与焦点             │
└──────────────────────────────────────────────┘

GitHub Actions:
  ci.yml     lint → typecheck → test:coverage → build → artifacts
  deploy.yml 同一套质量门禁 → Pages artifact → deploy-pages
```

## 3. 目录与模块职责

```text
src/
├─ App.tsx               工作台状态编排、交互、风险清单与定位
├─ styles.css            视觉系统、响应式、定位高亮与焦点
├─ sample.ts             内置示例口播稿
├─ main.tsx              浏览器入口
├─ core/
│  ├─ types.ts           CaptionOptions / CaptionCue / CaptionIssue / CaptionResult
│  ├─ text.ts            规范化、口径统计、分句、禁则 + DP 折行
│  ├─ timing.ts          最大余数分配、诊断、时间格式
│  ├─ caption.ts         buildSubtitles：镜头打包 + 诊断 + 统计
│  ├─ export.ts          toSrt / toVtt
│  ├─ storage.ts         草稿读取/保存与异常回退
│  └─ index.ts           对外稳定导出
├─ test/setup.ts         测试环境垫片（仅测试）
└─ **/*.test.ts(x)       单元测试与组件测试
```

### 3.1 核心接口（v1.1 不变）

```ts
export interface CaptionOptions {
  durationSeconds: number;
  maxCharsPerLine: number;
  maxLinesPerCue: number;
  maxCps: number;
  maxCueDurationSeconds: number;
  gapMs: number;
}

export interface CaptionCue {
  index: number;
  lines: string[];
  text: string;
  startMs: number;
  endMs: number;
  durationMs: number;
  readableUnits: number;
  displayChars: number;
  cps: number;
}

export interface CaptionIssue {
  code: 'INVALID_DURATION' | 'DURATION_TOO_SHORT' | 'CPS_EXCEEDED' | 'CUE_TOO_LONG';
  severity: 'error' | 'warning';
  message: string;
  cueIndex?: number; // 有值可定位到镜头；无值为全局问题
}

export interface CaptionResult {
  cues: CaptionCue[];
  issues: CaptionIssue[];
  stats: CaptionStats;
  options: CaptionOptions;
}
```

`src/core` 不依赖 React、DOM、`window` 或 `localStorage`。v1.1 不改任何核心接口：风险清单直接消费 `result.issues`，定位只读取 `cue.index`。

## 4. 关键算法（基线，未改）

### 4.1 文本规范化与切分

- CRLF/CR → LF；连续换行按段落边界处理；非空行 `trim` 并把行内连续空白压成单空格。
- 句边界：`。！？!?…；;.`（夹在数字间的 `.` 不切）；分句边界：`，、,：:`；标点串与闭合引号、括号粘在前一文本。
- 这是面向中文口播稿的确定性启发式，不承诺处理所有英文缩写或复杂排版；不可解析时保证不丢字、不崩溃。

### 4.2 折行（中文禁则 + 动态规划）

1. 把文本拆成不可随意断开的单元：连续英文/数字及内部小数点（如 `3.5`）为一个单元；ASCII 引号按前文上下文判开闭；汉字逐字；闭合标点吸附前一单元，开启标点吸附后一单元；空白是可选间隔。
2. 超长单元先按行宽安全切块。
3. DP：`dp[i]` 为从第 i 个单元开始排版的最小代价；合法行宽 ≤ `maxCharsPerLine`；代价 = `(limit - width)^2` + 非自然断行惩罚 36 + `dp[j+1]`。空格后或句读后断行视为自然断行，汉字词中间硬断才罚。

结果：行首不出现闭合标点，行尾不出现开启标点；不超行宽的英文词和小数不被拆开；短句优先整句成行，长句按行宽切块。

### 4.3 镜头打包

逐段逐分句处理，不跨段；尝试把下一分句并入当前镜头，若 `wrapText` 行数 ≤ `maxLinesPerCue` 则接受，否则先冲刷当前镜头；单个分句仍超行数时按 `maxLinesPerCue` 行一组切成多个镜头。

### 4.4 时间预算

总时长 `T`，停顿 `g`，镜头数 `n`，可用朗读时间 `A = T - g × (n-1)`：

1. 若 `A ≤ 0`，产生 `DURATION_TOO_SHORT`，令 `g=0`、`A=T`，不产生负时长。
2. 权重 `w_i = max(1, readableUnits_i)`，总权重 `W`。
3. 配额 `A × w_i / W` 先取整，剩余毫秒按小数部分从大到小补给（相同则索引小优先），保证总和精确为 `A`。
4. 依次生成 `start_i = cursor`、`end_i = start_i + d_i`、`cursor = end_i + g`（最后一镜不加）。
5. 逐镜计算 CPS 与时长；超过 `maxCps` 给 `CPS_EXCEEDED`，超过 `maxCueDurationSeconds` 给 `CUE_TOO_LONG`，警告带 `cueIndex`。

### 4.5 问题与错误处理

| 情形 | 行为 |
|---|---|
| 空稿 / 纯空白 | 空镜头、空问题、全零统计；UI 空状态 |
| 显式时长非有限数或 ≤0 | 空镜头 + `INVALID_DURATION` 错误，`errorCount=1`；字段缺省时才回退默认 48 秒 |
| 参数越界 | `sanitizeOptions` 夹取到合法区间；结果里的 `options` 为有效值 |
| 总时长不足以容纳停顿 | `DURATION_TOO_SHORT` 错误；忽略停顿后继续分配 |
| 语速 / 单屏超限 | 警告并标出镜头，不阻止导出 |
| 草稿损坏 / 存储不可用 | 安全回退或跳过保存，不阻塞使用 |
| Clipboard / File / 下载失败 | 中文错误提示，保留原稿或可手动复制 |

## 5. v1.1 风险清单与镜头定位设计

### 5.1 现状与目标

v1.0 的 `risk-banner` 只渲染 `result.issues.slice(0, 3)`，其余用“还有 N 条”概括；用户可以知道有风险，却无法一次读全，也看不到问题与镜头之间的直接对应。v1.1 把“看见全部风险”和“跳到问题镜头”做成一次完整的 UI 增量。

### 5.2 方案比较

| 方案 | 做法 | 优点 | 问题 | 结论 |
|---|---|---|---|---|
| A. URL hash / 锚点 | 每条问题链接到 `#cue-3` | 浏览器原生跳转 | 会污染历史记录与分享链接；切标签时目标节点不存在；高亮/焦点仍需 JS | 不采用 |
| B. 纯滚动 | 点击后 `querySelector` 直接滚动 | 代码最少 | 用户看不出哪条镜头被定位；键盘焦点仍在按钮；重复点击/跨标签状态难管理 | 不采用 |
| C. 状态驱动的定位请求 | `locateRequest` 状态 + `useEffect` + ref 映射 + 可聚焦的镜头项 | 与 React 渲染时机一致；能处理跨标签；可测、可清理、可重复触发 | 状态略多，需要明确生命周期 | **采用** |

核心层保持纯函数。定位本质是“视口与焦点”行为，不属于文本/时间算法，因此放在 UI 层。

### 5.3 UI 状态新增

| 状态 / 引用 | 类型 | 初始值 | 作用 |
|---|---|---|---|
| `locateRequest` | `{ cueIndex: number; nonce: number } \| null` | `null` | 当前定位请求；`nonce` 每次自增，保证点击同一项也触发 effect |
| `cueRefs` | `Map<number, HTMLLIElement>`（`useRef`） | 空 Map | 从镜头号取真实 DOM 节点，不依赖全局选择器 |
| 目标镜头项 | `<li tabIndex={-1}>` | — | 可编程聚焦；获得焦点时可见焦点环 |
| 高亮标记 | `cue--located` + `data-located="true"` + `aria-current="true"` | — | 视觉与辅助技术都能识别当前定位 |

### 5.4 事件与生命周期

```text
点击风险项“定位到第 N 个镜头”
  └─ 若当前在 SRT/VTT：setActiveTab('preview')
  └─ setLocateRequest(prev => ({ cueIndex: N, nonce: (prev?.nonce ?? 0) + 1 }))
        │
        ▼
渲染：风险清单保持全部问题；分镜列表渲染；第 N 项加高亮属性并登记 ref
        │
        ▼
useEffect([locateRequest, activeTab])
  ├─ 取 cueRefs.get(N)；取不到 → 安全返回
  ├─ scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })（若存在）
  └─ element.focus({ preventScroll: true })
```

**清理路径**（FR-17）：

- `updateScript`、`updateOption`、`loadSample`、`clearScript`、`resetOptions`、TXT 导入成功时清除 `locateRequest`；
- 用户手动切到 `srt` / `vtt` 时清除；
- 从 SRT/VTT 点击定位属于同一次状态更新：`activeTab` 变为 `preview` 并写入新请求，渲染后再执行 effect，不会被清理逻辑误清。

**边界**：

- 目标镜头不存在（例如结果已被替换）→ effect 安全返回，不抛错、不产生控制台错误。
- 无 `scrollIntoView` 的环境（如 jsdom）→ 跳过滚动，仍执行 `focus`。
- `prefers-reduced-motion: reduce` → 用 `behavior: 'auto'`，避免平滑滚动不适。
- 重复点击同一项 → `nonce` 变化使 effect 重新运行；高亮保持在目标项。

### 5.5 风险清单的呈现与语义

- 位置：风险横幅下方、输出标签内容上方；只在 `result.issues.length > 0` 时出现。
- 横幅继续给出状态摘要（错误优先 / 提示 / 全部通过），完整列表移到独立区域，避免一处截断、一处重复。
- 清单用 `section` + `h3` + `ul/li`；每条显示级别标签、消息、定位按钮或“全局参数”标签。
- 定位按钮的可见文字直接是“定位到第 4 个镜头”，可访问名称与可见文字一致，不再另加不同的 `aria-label`；按钮可通过 Tab 到达，Enter/Space 触发。
- 目标镜头本身 `tabIndex={-1}`，可被脚本聚焦；`aria-current="true"` 与 `data-located="true"` 同步；高亮同时用边框、背景和文字标签，不只依赖颜色。
- 清单过长时在自身区域滚动，不把整个页面撑坏。

### 5.6 样式要点

- 风险清单：深色工作台内卡片，`error` 用珊瑚红、`warning` 用橙色；与现有 tokens 一致。
- 定位高亮：在 `.cue--warning` 之上叠加浅黄绿描边、双层 ring、强调色序号，并显示“当前定位”文字标签，避免只靠颜色区分。
- 响应式：清单行在窄屏换行，定位按钮与文本保持可点；不在本次新增移动端专项验证。

### 5.7 测试策略

- 更新旧用例中“只展开前三条”的断言为“清单列全”。
- 新增 8 条组件测试：完整清单与级别、全局错误无定位且无风险不渲染、SRT/VTT 跨标签定位、重复点击与切换目标、改稿/改参数后清理与重新定位、手动切标签/载入示例/恢复默认/清空后清理、TXT 导入后清理与缺少 `scrollIntoView` 时仍聚焦、`prefers-reduced-motion` 时即时滚动。
- “定位目标缺失”是防御分支：所有定位请求由当前 `result.issues` 派生，正常 UI 路径不会产生不存在的镜头号，因此没有可触达的组件测试；该分支由代码审查确认，并在测试报告中列为残余覆盖空白。
- effect 依赖只保留 `[locateRequest, activeTab]`；所有会改变 `result.cues` 的入口（改稿、改参数、导入、载入、清空、恢复默认）都已清除定位请求，因此不依赖 `result.cues` 重新触发。
- 浏览器 QA 验证：长稿多条警告、点击定位、滚动与焦点、标签切换、重新定位、控制台无错误；保留截图与 JSON。
- 核心测试 67 条保持不变，继续保护基线算法。

## 6. 原型与视觉方向

![CaptionFit 工作台原型](images/prototype.png)

### 6.1 信息架构

1. **顶栏**：品牌、GitHub 入口、本地处理徽标。
2. **首屏说明与统计**：一句话价值 + 四张实时数字卡（镜头数 / 平均语速 / 结束时间 / 风险项）。
3. **左侧输入区**：口播稿（示例、导入、清空、字数）与六个切分参数。
4. **右侧结果区**：风险横幅 → 风险清单（v1.1）→ 分镜 / SRT / VTT 标签、复制与下载 → 分镜列表。
5. **底部说明**：口径、边界与仓库入口。

### 6.2 视觉语言

- **气质**：剪辑台式深色工作台；墨黑绿底、暖米白文字、荧光黄绿强调、珊瑚红警告；不使用通用白底仪表盘或紫色渐变。
- **排版**：中文系统无衬线；时间码、编号、CPS 用等宽字体。
- **组件**：细描边卡片、轻微网格背景、紧凑控件；不引入 UI 库。
- **可访问性**：语义化元素、`:focus-visible`、文字说明、足够对比度；新增清单与定位沿用同一套规则。

## 7. 关键设计决策与取舍

| 决策 | 选择 | 理由 | 代价 |
|---|---|---|---|
| 定位放哪层 | UI 层状态 + DOM 效果 | 核心保持纯函数；定位依赖渲染与视口 | UI 状态略多，需测清理路径 |
| 路由 / hash | 不写入 URL | 不污染历史；跨标签定位无需刷新 | 刷新后不保留“上次定位”（可接受） |
| 清单呈现 | 独立完整清单，横幅只摘要 | 不截断；职责清楚 | 横幅原有条目移到清单，旧测试需更新 |
| 重复定位 | `nonce` 令牌 | 同值点击也能重新滚动 | 多一个字段 |
| 滚动与减弱动效 | 支持时 `scrollIntoView`，尊重 reduced-motion | 可用性与可访问性 | 浏览器行为由 QA 验证 |
| 审阅 | 独立 AI 审查会话 + CI | 增加一道真正的反例检查，且不冒充人工 | 仍需用户最终验收 |
| 前端形态 | 无后端、无状态库、无新依赖 | 保持轻、可测、易部署 | 没有云同步与历史版本 |

## 8. 后续可演进方向（非本次）

- 风险项按镜头分组、筛选或“只看错误”；
- 键盘快捷键在风险项间跳转；
- 基于真实音频的强制对齐与导入已有 SRT 重排；
- 更完整的 Unicode 断行与多语言支持；
- 导出 ASS / 字幕工程文件；
- 无障碍自动化扫描与更多浏览器回归。
