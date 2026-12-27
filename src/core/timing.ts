import type { CaptionIssue } from './types';

export interface TimingConfig {
  durationMs: number;
  gapMs: number;
  maxCps: number;
  maxCueDurationSeconds: number;
}

export interface CueTiming {
  startMs: number;
  endMs: number;
  durationMs: number;
  cps: number;
}

const EPSILON = 1e-9;

function pad(value: number, width = 2): string {
  return String(value).padStart(width, '0');
}

function splitClock(ms: number) {
  const total = Math.max(0, Math.round(ms));
  const milliseconds = total % 1000;
  const totalSeconds = Math.floor(total / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  return { hours, minutes, seconds, milliseconds };
}

/** SRT 时间戳：HH:MM:SS,mmm */
export function formatSrtTime(ms: number): string {
  const { hours, minutes, seconds, milliseconds } = splitClock(ms);
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(milliseconds, 3)}`;
}

/** WebVTT 时间戳：HH:MM:SS.mmm */
export function formatVttTime(ms: number): string {
  const { hours, minutes, seconds, milliseconds } = splitClock(ms);
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(milliseconds, 3)}`;
}

/** 界面摘要时码：MM:SS.d（分钟数可超过 59，适合长音频快速浏览）。 */
export function formatClock(ms: number): string {
  const totalTenths = Math.max(0, Math.round(ms / 100));
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${pad(minutes)}:${pad(seconds)}.${tenths}`;
}

export function collectTimingWarnings(
  timings: ReadonlyArray<Pick<CueTiming, 'durationMs' | 'cps'>>,
  config: Pick<TimingConfig, 'maxCps' | 'maxCueDurationSeconds'>,
): CaptionIssue[] {
  const issues: CaptionIssue[] = [];
  timings.forEach((timing, index) => {
    const cueIndex = index + 1;

    if (timing.cps > config.maxCps + EPSILON) {
      const cpsLabel = Number.isFinite(timing.cps)
        ? timing.cps.toFixed(1)
        : '∞';
      issues.push({
        code: 'CPS_EXCEEDED',
        severity: 'warning',
        cueIndex,
        message: `第 ${cueIndex} 个镜头语速 ${cpsLabel} 字/秒，超过上限 ${config.maxCps} 字/秒。`,
      });
    }

    if (timing.durationMs / 1000 > config.maxCueDurationSeconds + EPSILON) {
      issues.push({
        code: 'CUE_TOO_LONG',
        severity: 'warning',
        cueIndex,
        message: `第 ${cueIndex} 个镜头时长 ${(timing.durationMs / 1000).toFixed(1)} 秒，超过单屏上限 ${config.maxCueDurationSeconds} 秒。`,
      });
    }
  });
  return issues;
}

/**
 * 按可读字数权重分配时间：
 * - 先扣除 (n-1) 个段间停顿；
 * - 用最大余数法把剩余毫秒分给各镜头，保证总和精确、不重叠、不超过总时长；
 * - 若总时长不足以容纳全部停顿，则返回 DURATION_TOO_SHORT 并忽略停顿。
 */
export function allocateTimings(
  weights: readonly number[],
  config: TimingConfig,
): { timings: CueTiming[]; issues: CaptionIssue[] } {
  const count = weights.length;
  if (count === 0) return { timings: [], issues: [] };

  const issues: CaptionIssue[] = [];
  const totalMs = Math.max(0, Math.round(config.durationMs));
  let gapMs = Math.max(0, Math.round(config.gapMs));
  let available = totalMs - gapMs * (count - 1);

  if (available <= 0) {
    gapMs = 0;
    available = totalMs;
    issues.push({
      code: 'DURATION_TOO_SHORT',
      severity: 'error',
      message: '音频总时长不足以容纳全部段间停顿，本次已忽略段间停顿。',
    });
  }

  const safeWeights = weights.map((weight) =>
    Number.isFinite(weight) && weight > 0 ? weight : 1,
  );
  const totalWeight = safeWeights.reduce((sum, weight) => sum + weight, 0);
  const quotas = safeWeights.map((weight) => (available * weight) / totalWeight);
  const durations = quotas.map((quota) => Math.floor(quota));
  const remainder = available - durations.reduce((sum, value) => sum + value, 0);

  if (remainder > 0) {
    const order = quotas
      .map((quota, index) => ({
        index,
        fraction: quota - Math.floor(quota),
      }))
      .sort(
        (left, right) =>
          right.fraction - left.fraction || left.index - right.index,
      );
    for (
      let offset = 0;
      offset < remainder && offset < order.length;
      offset += 1
    ) {
      durations[order[offset].index] += 1;
    }
  }

  let cursor = 0;
  const timings = weights.map((weight, index) => {
    const durationMs = durations[index];
    const startMs = cursor;
    const endMs = startMs + durationMs;
    cursor = endMs + (index < count - 1 ? gapMs : 0);
    const readable = Number.isFinite(weight) && weight > 0 ? weight : 0;
    const cps =
      durationMs > 0 ? readable / (durationMs / 1000) : Number.POSITIVE_INFINITY;
    return { startMs, endMs, durationMs, cps };
  });

  issues.push(...collectTimingWarnings(timings, config));
  return { timings, issues };
}

