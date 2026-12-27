export type IssueCode =
  | 'INVALID_DURATION'
  | 'DURATION_TOO_SHORT'
  | 'CPS_EXCEEDED'
  | 'CUE_TOO_LONG';

export type IssueSeverity = 'error' | 'warning';

export interface CaptionOptions {
  /** 音频总时长（秒），时间预算上限，不代表真实语音对齐。 */
  durationSeconds: number;
  /** 单行最多显示的字符数（含标点，不含空白）。 */
  maxCharsPerLine: number;
  /** 每个镜头最多显示的行数。 */
  maxLinesPerCue: number;
  /** 语速上限（可读字数 / 秒）。 */
  maxCps: number;
  /** 单个镜头时长上限（秒）。 */
  maxCueDurationSeconds: number;
  /** 相邻镜头之间的停顿（毫秒）。 */
  gapMs: number;
}

export const DEFAULT_OPTIONS: Readonly<CaptionOptions> = Object.freeze({
  durationSeconds: 48,
  maxCharsPerLine: 16,
  maxLinesPerCue: 2,
  maxCps: 7.5,
  maxCueDurationSeconds: 8,
  gapMs: 80,
});

export interface CaptionCue {
  /** 1-based 镜头号。 */
  index: number;
  /** 实际显示行。 */
  lines: string[];
  /** lines.join('\n')，用于纯文本复制与导出。 */
  text: string;
  startMs: number;
  endMs: number;
  durationMs: number;
  /** 可读字数：Unicode 字母与数字码点数，不含标点、空白、符号。 */
  readableUnits: number;
  /** 显示字数：全部非空白码点数。 */
  displayChars: number;
  /** 实际语速 = readableUnits / (durationMs / 1000)；时长为 0 时为 Infinity。 */
  cps: number;
}

export interface CaptionIssue {
  code: IssueCode;
  severity: IssueSeverity;
  message: string;
  /** 仅镜头级问题有值，1-based。 */
  cueIndex?: number;
}

export interface CaptionStats {
  cueCount: number;
  totalReadableUnits: number;
  totalDisplayChars: number;
  endMs: number;
  averageCps: number;
  warningCount: number;
  errorCount: number;
}

export interface CaptionResult {
  cues: CaptionCue[];
  issues: CaptionIssue[];
  stats: CaptionStats;
  /** 经边界处理后的有效参数。 */
  options: CaptionOptions;
}

