import { describe, expect, it } from 'vitest';
import { buildSubtitles, sanitizeOptions } from './caption';
import { toSrt, toVtt } from './export';
import { DEFAULT_OPTIONS, type CaptionOptions } from './types';

const options = (
  overrides: Partial<CaptionOptions> = {},
): Partial<CaptionOptions> => ({
  durationSeconds: 12,
  maxCharsPerLine: 10,
  maxLinesPerCue: 2,
  maxCps: 10,
  maxCueDurationSeconds: 8,
  gapMs: 0,
  ...overrides,
});

describe('sanitizeOptions', () => {
  it('缺省时使用默认值', () => {
    expect(sanitizeOptions(undefined)).toEqual(DEFAULT_OPTIONS);
    expect(sanitizeOptions({})).toEqual(DEFAULT_OPTIONS);
  });

  it('将越界数值夹取到允许范围并取整', () => {
    expect(
      sanitizeOptions({
        durationSeconds: -5,
        maxCharsPerLine: 1,
        maxLinesPerCue: 9,
        maxCps: 100,
        maxCueDurationSeconds: 0,
        gapMs: -10,
      }),
    ).toEqual({
      durationSeconds: 0,
      maxCharsPerLine: 4,
      maxLinesPerCue: 4,
      maxCps: 20,
      maxCueDurationSeconds: 1,
      gapMs: 0,
    });

    expect(
      sanitizeOptions({
        durationSeconds: 10,
        maxCharsPerLine: 99,
        maxLinesPerCue: 0,
        maxCps: -1,
        maxCueDurationSeconds: 99,
        gapMs: 9999,
      }),
    ).toEqual({
      durationSeconds: 10,
      maxCharsPerLine: 40,
      maxLinesPerCue: 1,
      maxCps: 1,
      maxCueDurationSeconds: 30,
      gapMs: 2000,
    });
  });

  it('接受可解析的数字输入并对非法值回退默认或 0', () => {
    const coerced = sanitizeOptions({
      durationSeconds: '12.5',
      maxCharsPerLine: 12.6,
      maxLinesPerCue: Number.NaN,
      maxCps: 'bad',
      maxCueDurationSeconds: undefined,
      gapMs: '',
    } as unknown as Partial<CaptionOptions>);

    expect(coerced.durationSeconds).toBe(12.5);
    expect(coerced.maxCharsPerLine).toBe(13);
    expect(coerced.maxLinesPerCue).toBe(DEFAULT_OPTIONS.maxLinesPerCue);
    expect(coerced.maxCps).toBe(DEFAULT_OPTIONS.maxCps);
    expect(coerced.maxCueDurationSeconds).toBe(
      DEFAULT_OPTIONS.maxCueDurationSeconds,
    );
    expect(coerced.gapMs).toBe(DEFAULT_OPTIONS.gapMs);
  });
});

describe('buildSubtitles · 分句与镜头打包', () => {
  it('短分句在单行/单屏限制内自动合并为同一镜头', () => {
    const result = buildSubtitles(
      '第一句。第二句。第三句。',
      options({ maxCharsPerLine: 20 }),
    );
    expect(result.cues).toHaveLength(1);
    expect(result.cues[0].lines).toEqual(['第一句。第二句。第三句。']);
    expect(result.cues[0].text).toBe('第一句。第二句。第三句。');
  });

  it('超过单屏行数时拆分镜头，且每行不超宽、每屏不超行数', () => {
    const result = buildSubtitles(
      '第一句。第二句。第三句。',
      options({ maxCharsPerLine: 6, maxLinesPerCue: 2 }),
    );
    expect(result.cues).toHaveLength(2);
    expect(result.cues[0].lines).toEqual(['第一句。', '第二句。']);
    expect(result.cues[1].lines).toEqual(['第三句。']);
    for (const cue of result.cues) {
      expect(cue.lines.length).toBeLessThanOrEqual(2);
      expect(cue.lines.every((line) => Array.from(line).length <= 6)).toBe(true);
    }
  });

  it('绝不跨段落合并镜头', () => {
    const result = buildSubtitles('第一段。\n第二段。', options());
    expect(result.cues).toHaveLength(2);
    expect(result.cues[0].lines).toEqual(['第一段。']);
    expect(result.cues[1].lines).toEqual(['第二段。']);
  });

  it('英文句子合并时保留句间空格，并在行宽内折行', () => {
    const result = buildSubtitles(
      'Hello world. Next sentence.',
      options({ maxCharsPerLine: 16 }),
    );
    expect(result.cues).toHaveLength(1);
    expect(result.cues[0].lines).toEqual(['Hello world.', 'Next sentence.']);
  });

  it('无标点长分句按每屏行数切块，不丢字符', () => {
    const text = '甲乙丙丁戊己庚辛壬癸'.repeat(3);
    const result = buildSubtitles(
      text,
      options({ maxCharsPerLine: 10, maxLinesPerCue: 2, durationSeconds: 20 }),
    );

    expect(result.cues).toHaveLength(2);
    expect(result.cues[0].lines).toHaveLength(2);
    expect(result.cues[1].lines).toHaveLength(1);
    expect(result.cues.every((cue) => cue.lines.every((line) => line.length === 10))).toBe(
      true,
    );
    expect(result.cues.flatMap((cue) => cue.lines).join('')).toBe(text);
  });

  it('长分句切块后，后续原子从头开始新镜头', () => {
    const long = '甲'.repeat(15);
    const result = buildSubtitles(
      `${long}。短句。`,
      options({ maxCharsPerLine: 6, maxLinesPerCue: 2, durationSeconds: 20 }),
    );
    expect(result.cues).toHaveLength(3);
    expect(result.cues[0].lines).toHaveLength(2);
    expect(result.cues[1].lines).toHaveLength(1);
    expect(result.cues[2].lines).toEqual(['短句。']);
    for (const cue of result.cues) {
      expect(cue.lines.length).toBeLessThanOrEqual(2);
      expect(cue.lines.every((line) => Array.from(line).length <= 6)).toBe(true);
    }
    expect(
      result.cues
        .flatMap((cue) => cue.lines)
        .join('')
        .replace(/\s/gu, ''),
    ).toBe(`${long}。短句。`);
  });
});

describe('buildSubtitles · 时间、统计与诊断', () => {
  it('按可读字数分配时间并汇总真实统计', () => {
    const result = buildSubtitles(
      '第一段。\n第二段。',
      options({ durationSeconds: 4, gapMs: 100 }),
    );

    expect(result.cues.map((cue) => cue.durationMs)).toEqual([1950, 1950]);
    expect(result.cues.map((cue) => [cue.startMs, cue.endMs])).toEqual([
      [0, 1950],
      [2050, 4000],
    ]);
    expect(result.stats).toMatchObject({
      cueCount: 2,
      totalReadableUnits: 6,
      totalDisplayChars: 8,
      endMs: 4000,
      averageCps: 1.5,
      warningCount: 0,
      errorCount: 0,
    });
    expect(result.issues).toEqual([]);
    expect(result.cues[0]).toMatchObject({
      index: 1,
      readableUnits: 3,
      displayChars: 4,
      cps: 3 / 1.95,
    });
  });

  it('语速与单屏超限时既不丢结果，也返回可定位警告', () => {
    const result = buildSubtitles(
      '这是一段语速很快的测试文本。',
      options({
        durationSeconds: 1.2,
        maxCps: 7.5,
        maxCueDurationSeconds: 1,
        maxCharsPerLine: 30,
      }),
    );

    expect(result.cues).toHaveLength(1);
    expect(result.stats.warningCount).toBe(2);
    expect(result.stats.errorCount).toBe(0);
    expect(result.issues.map((issue) => issue.code)).toEqual([
      'CPS_EXCEEDED',
      'CUE_TOO_LONG',
    ]);
    expect(result.issues.every((issue) => issue.cueIndex === 1)).toBe(true);
    expect(toSrt(result.cues)).toContain('00:00:00,000 --> 00:00:01,200');
  });

  it('空稿与纯空白返回零统计且不报错', () => {
    for (const text of ['', ' \n\t\r\n ', '   ']) {
      const result = buildSubtitles(text, options());
      expect(result.cues).toEqual([]);
      expect(result.issues).toEqual([]);
      expect(result.stats).toMatchObject({
        cueCount: 0,
        endMs: 0,
        averageCps: 0,
        warningCount: 0,
        errorCount: 0,
      });
      expect(toSrt(result.cues)).toBe('');
      expect(toVtt(result.cues)).toBe('WEBVTT\n');
    }
  });

  it('无效时长返回 INVALID_DURATION 错误与空结果', () => {
    for (const durationSeconds of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = buildSubtitles(
        '有内容。',
        options({ durationSeconds }),
      );
      expect(result.cues).toEqual([]);
      expect(result.issues).toEqual([
        expect.objectContaining({
          code: 'INVALID_DURATION',
          severity: 'error',
        }),
      ]);
      expect(result.stats.errorCount).toBe(1);
    }
  });

  it('停顿总长超过时长时在结果中给出错误，但镜头仍分配完整总时长', () => {
    const result = buildSubtitles('第一段。\n第二段。', {
      durationSeconds: 2,
      gapMs: 5000,
      maxCharsPerLine: 20,
    });

    expect(result.issues[0]).toMatchObject({
      code: 'DURATION_TOO_SHORT',
      severity: 'error',
    });
    expect(result.cues.at(-1)?.endMs).toBe(2000);
    expect(result.cues[1].startMs).toBe(result.cues[0].endMs);
  });

  it('返回经边界处理后的有效 options', () => {
    const result = buildSubtitles('测试。', {
      durationSeconds: 5,
      maxCharsPerLine: 2,
      maxLinesPerCue: 9,
      maxCps: 99,
      maxCueDurationSeconds: 0.1,
      gapMs: 9999,
    });
    expect(result.options).toEqual({
      durationSeconds: 5,
      maxCharsPerLine: 4,
      maxLinesPerCue: 4,
      maxCps: 20,
      maxCueDurationSeconds: 1,
      gapMs: 2000,
    });
  });
});
