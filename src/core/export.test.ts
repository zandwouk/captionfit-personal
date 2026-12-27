import { describe, expect, it } from 'vitest';
import { toSrt, toVtt } from './export';
import type { CaptionCue } from './types';

const cue = (overrides: Partial<CaptionCue> = {}): CaptionCue => ({
  index: 1,
  lines: ['第一行', '第二行'],
  text: '第一行\n第二行',
  startMs: 0,
  endMs: 1500,
  durationMs: 1500,
  readableUnits: 6,
  displayChars: 6,
  cps: 4,
  ...overrides,
});

describe('toSrt', () => {
  it('按 SubRip 格式输出序号、逗号毫秒时间码与多行文本', () => {
    const cues = [
      cue(),
      cue({
        index: 2,
        lines: ['Next line'],
        text: 'Next line',
        startMs: 3_723_004,
        endMs: 3_725_004,
        durationMs: 2000,
      }),
    ];

    expect(toSrt(cues)).toBe(
      '1\n00:00:00,000 --> 00:00:01,500\n第一行\n第二行\n\n' +
        '2\n01:02:03,004 --> 01:02:05,004\nNext line\n',
    );
  });

  it('按数组顺序重新编号，不依赖输入 index', () => {
    const output = toSrt([cue({ index: 7, lines: ['A'], text: 'A' })]);
    expect(output.startsWith('1\n')).toBe(true);
    expect(output).not.toContain('\n7\n');
  });

  it('空列表返回空字符串', () => {
    expect(toSrt([])).toBe('');
  });
});

describe('toVtt', () => {
  it('以 WEBVTT 开头，使用点号毫秒时间码与多行文本', () => {
    const cues = [
      cue(),
      cue({
        index: 2,
        lines: ['Next line'],
        text: 'Next line',
        startMs: 3_723_004,
        endMs: 3_725_004,
        durationMs: 2000,
      }),
    ];

    expect(toVtt(cues)).toBe(
      'WEBVTT\n\n00:00:00.000 --> 00:00:01.500\n第一行\n第二行\n\n' +
        '01:02:03.004 --> 01:02:05.004\nNext line\n',
    );
  });

  it('空列表仍返回合法 WEBVTT 文件头', () => {
    expect(toVtt([])).toBe('WEBVTT\n');
  });
});

