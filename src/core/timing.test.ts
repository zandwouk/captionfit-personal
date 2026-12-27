import { describe, expect, it } from 'vitest';
import {
  allocateTimings,
  collectTimingWarnings,
  formatClock,
  formatSrtTime,
  formatVttTime,
  type TimingConfig,
} from './timing';

const config = (overrides: Partial<TimingConfig> = {}): TimingConfig => ({
  durationMs: 10_000,
  gapMs: 0,
  maxCps: 7.5,
  maxCueDurationSeconds: 8,
  ...overrides,
});

describe('allocateTimings · 分配与停顿', () => {
  it('总时长 10 秒、停顿 100ms、三镜头等权重：最大余数法使总和精确', () => {
    const { timings, issues } = allocateTimings([1, 1, 1], config({ gapMs: 100 }));

    expect(timings.map((item) => item.durationMs)).toEqual([3267, 3267, 3266]);
    expect(timings.map((item) => item.startMs)).toEqual([0, 3367, 6734]);
    expect(timings.map((item) => item.endMs)).toEqual([3267, 6634, 10_000]);
    expect(issues).toEqual([]);
  });

  it('余数优先分给小数部分更大的镜头，再按索引破平局', () => {
    const { timings } = allocateTimings([1, 2], config({ durationMs: 100 }));
    expect(timings.map((item) => item.durationMs)).toEqual([33, 67]);
    expect(timings.at(-1)?.endMs).toBe(100);

    const tie = allocateTimings([1, 1, 1], config({ durationMs: 100 }));
    expect(tie.timings.map((item) => item.durationMs)).toEqual([34, 33, 33]);
    expect(tie.timings.map((item) => item.startMs)).toEqual([0, 34, 67]);
  });

  it('只保留镜头之间的停顿，最后一个镜头后不再加停顿', () => {
    const { timings } = allocateTimings([3, 1], config({ durationMs: 10_000, gapMs: 500 }));
    expect(timings.map((item) => item.durationMs)).toEqual([7125, 2375]);
    expect(timings.map((item) => item.startMs)).toEqual([0, 7625]);
    expect(timings[0].endMs).toBe(7125);
    expect(timings[1].startMs - timings[0].endMs).toBe(500);
    expect(timings.at(-1)?.endMs).toBe(10_000);
  });

  it('权重按比例影响时长；全相等时平均分配', () => {
    const { timings } = allocateTimings([10, 5, 5], config({ durationMs: 6000 }));
    expect(timings.map((item) => item.durationMs)).toEqual([3000, 1500, 1500]);
  });

  it('时长不足以容纳全部停顿时：忽略停顿、给错误且不超总时长', () => {
    const { timings, issues } = allocateTimings(
      [1, 1, 1],
      config({ durationMs: 150, gapMs: 100, maxCps: 20 }),
    );

    expect(timings.map((item) => item.durationMs)).toEqual([50, 50, 50]);
    expect(timings.map((item) => item.startMs)).toEqual([0, 50, 100]);
    expect(timings.at(-1)?.endMs).toBe(150);
    expect(issues).toEqual([
      expect.objectContaining({
        code: 'DURATION_TOO_SHORT',
        severity: 'error',
      }),
    ]);
  });

  it('空权重列表返回空结果', () => {
    expect(allocateTimings([], config())).toEqual({ timings: [], issues: [] });
  });

  it('无效或非正权重按 1 分摊时间，但镜头 CPS 仍为 0', () => {
    const { timings } = allocateTimings(
      [0, Number.NaN, -2],
      config({ durationMs: 90 }),
    );
    expect(timings.map((item) => item.durationMs)).toEqual([30, 30, 30]);
    expect(timings.map((item) => item.cps)).toEqual([0, 0, 0]);
  });
});

describe('allocateTimings · 语速与单屏时长诊断', () => {
  it('语速与时长同时超限时返回两条带镜头编号的 warning', () => {
    const { timings, issues } = allocateTimings(
      [30],
      config({ durationMs: 2000, maxCps: 7.5, maxCueDurationSeconds: 1 }),
    );

    expect(timings[0].cps).toBe(15);
    expect(issues).toEqual([
      expect.objectContaining({
        code: 'CPS_EXCEEDED',
        severity: 'warning',
        cueIndex: 1,
      }),
      expect.objectContaining({
        code: 'CUE_TOO_LONG',
        severity: 'warning',
        cueIndex: 1,
      }),
    ]);
    expect(issues[0].message).toContain('第 1 个镜头语速 15.0 字/秒');
    expect(issues[1].message).toContain('第 1 个镜头时长 2.0 秒');
  });

  it('正好等于上限时不告警', () => {
    const { issues } = allocateTimings(
      [15],
      config({ durationMs: 2000, maxCps: 7.5, maxCueDurationSeconds: 2 }),
    );
    expect(issues).toEqual([]);
  });

  it('时长舍入到 0ms 时 CPS 视为 Infinity 并报告 CPS 警告', () => {
    const { timings, issues } = allocateTimings(
      [3, 1],
      config({ durationMs: 1, maxCps: 7.5, maxCueDurationSeconds: 1 }),
    );
    expect(timings[1].durationMs).toBe(0);
    expect(timings[1].cps).toBe(Number.POSITIVE_INFINITY);
    expect(
      issues.some(
        (issue) =>
          issue.code === 'CPS_EXCEEDED' &&
          issue.cueIndex === 2 &&
          issue.message.includes('∞'),
      ),
    ).toBe(true);
  });

  it('collectTimingWarnings 可单独使用，对空列表返回空数组', () => {
    expect(
      collectTimingWarnings([], { maxCps: 5, maxCueDurationSeconds: 3 }),
    ).toEqual([]);
    expect(
      collectTimingWarnings(
        [{ durationMs: 4000, cps: 2 }],
        { maxCps: 5, maxCueDurationSeconds: 3 },
      ),
    ).toEqual([
      expect.objectContaining({ code: 'CUE_TOO_LONG', cueIndex: 1 }),
    ]);
  });
});

describe('时间格式', () => {
  it('SRT 使用 HH:MM:SS,mmm，并补齐零位', () => {
    expect(formatSrtTime(0)).toBe('00:00:00,000');
    expect(formatSrtTime(3723004)).toBe('01:02:03,004');
    expect(formatSrtTime(-10)).toBe('00:00:00,000');
  });

  it('VTT 使用 HH:MM:SS.mmm', () => {
    expect(formatVttTime(0)).toBe('00:00:00.000');
    expect(formatVttTime(3723004)).toBe('01:02:03.004');
  });

  it('界面摘要时码保留 0.1 秒并按四舍五入进位', () => {
    expect(formatClock(48_000)).toBe('00:48.0');
    expect(formatClock(59_960)).toBe('01:00.0');
    expect(formatClock(48_300)).toBe('00:48.3');
    expect(formatClock(-100)).toBe('00:00.0');
  });
});
