import { describe, expect, it } from 'vitest';
import {
  countDisplayChars,
  countReadableUnits,
  joinCueText,
  normalizeParagraphs,
  splitIntoAtoms,
  wrapText,
} from './text';

const NO_LINE_START = Array.from('，。！？；：、,.!?;:…）】》」』”’)]}%‰℃');
const NO_LINE_END = Array.from('（【《「『“‘([{');

describe('统计口径', () => {
  it('显示字数统计非空白字符，包含标点与符号', () => {
    expect(countDisplayChars('你好，世界！')).toBe(6);
    expect(countDisplayChars('A B\nC\tD')).toBe(4);
    expect(countDisplayChars('')).toBe(0);
    expect(countDisplayChars('   ')).toBe(0);
  });

  it('可读字数只统计字母与数字，汉字/英文/数字各计 1', () => {
    expect(countReadableUnits('你好，CaptionFit 2026！')).toBe(16);
    expect(countReadableUnits('。，！？…… — 42')).toBe(2);
    expect(countReadableUnits('🙂 emoji 测试')).toBe(7);
    expect(countReadableUnits('')).toBe(0);
  });

  it('标点、空白与符号不进入可读字数，但计入显示字数', () => {
    const text = '3.5 秒，OK！';
    expect(countReadableUnits(text)).toBe(5);
    expect(countDisplayChars(text)).toBe(8);
  });
});

describe('normalizeParagraphs', () => {
  it('统一换行、压缩空白并按非空行分段', () => {
    const raw = '  第一段  文本 \r\n\r\n\t第二段\tA   B  \r第三段\r\n';
    expect(normalizeParagraphs(raw)).toEqual([
      '第一段 文本',
      '第二段 A B',
      '第三段',
    ]);
  });

  it('纯空白输入返回空数组', () => {
    expect(normalizeParagraphs(' \r\n\t\n ')).toEqual([]);
    expect(normalizeParagraphs('')).toEqual([]);
  });
});

describe('splitIntoAtoms', () => {
  it('按句末标点切句，再按句读切分句，标点跟随前文', () => {
    expect(splitIntoAtoms('如果太长，就断开。下一句！')).toEqual([
      '如果太长，',
      '就断开。',
      '下一句！',
    ]);
  });

  it('连续句末标点与右引号/右括号不拆散', () => {
    expect(splitIntoAtoms('真的吗？！……“好吧。”然后走了。')).toEqual([
      '真的吗？！……',
      '“好吧。”',
      '然后走了。',
    ]);
  });

  it('数字中的小数点不触发分句', () => {
    expect(splitIntoAtoms('版本 3.5 已发布。下一句。')).toEqual([
      '版本 3.5 已发布。',
      '下一句。',
    ]);
  });

  it('无标点文本保持为一个分句，空白被规范化', () => {
    expect(splitIntoAtoms('没有标点   的长句')).toEqual(['没有标点 的长句']);
    expect(splitIntoAtoms('   ')).toEqual([]);
  });
});

describe('wrapText · 基本与禁则', () => {
  it('折叠空白并处理空文本', () => {
    expect(wrapText('   ', 10)).toEqual([]);
    expect(wrapText('', 10)).toEqual([]);
    expect(wrapText(' hello   world ', 11)).toEqual(['hello world']);
  });

  it('每行显示字数不超过上限', () => {
    const text =
      '如果你也做过口播视频，一定遇到过同一件麻烦事。稿子写得很顺，却要一句一句断行。';
    const lines = wrapText(text, 14);
    expect(lines.length).toBeGreaterThan(2);
    for (const line of lines) {
      expect(countDisplayChars(line)).toBeLessThanOrEqual(14);
      expect(line).toBe(line.trim());
      expect(line.length).toBeGreaterThan(0);
    }
  });

  it('闭合标点不出现在行首，开启标点不出现在行尾', () => {
    const text = '“字幕太长了，观众来不及读；太短了，画面又闪得人眼花。”（真的！）';
    for (const limit of [4, 6, 9, 12]) {
      const lines = wrapText(text, limit);
      for (const line of lines) {
        const first = Array.from(line)[0];
        const last = Array.from(line).at(-1) ?? '';
        expect(NO_LINE_START).not.toContain(first);
        expect(NO_LINE_END).not.toContain(last);
      }
    }
  });

  it('英文单词与数字保持完整，不因折行被拆开', () => {
    expect(wrapText('CaptionFit makes captions fit', 12)).toEqual([
      'CaptionFit',
      'makes',
      'captions fit',
    ]);
    expect(wrapText('版本 3.5 已发布', 7)).toEqual(['版本 3.5', '已发布']);
  });

  it('单词之间的空格不计入显示字数，但保留在同一行', () => {
    expect(wrapText('hello world again', 11)).toEqual(['hello', 'world again']);
    expect(wrapText('a b c d', 3)).toEqual(['a b', 'c d']);
  });

  it('英文句子之间不会粘连，右引号吸附前文', () => {
    const lines = wrapText('He said "hello." Then left.', 14);
    expect(lines.join(' ')).toContain('hello."');
    expect(lines.every((line) => !line.startsWith('.') && !line.startsWith(','))).toBe(
      true,
    );
  });
});

describe('wrapText · 边界与长单元', () => {
  it('超长英文/数字单元按行宽硬切且不丢字符', () => {
    const word = 'supercalifragilistic';
    const lines = wrapText(word, 6);
    expect(lines.length).toBeGreaterThan(2);
    for (const line of lines) {
      expect(countDisplayChars(line)).toBeLessThanOrEqual(6);
    }
    expect(lines.join('')).toBe(word);
  });

  it('超长单元尾部的闭合标点不会单独成为行首', () => {
    const lines = wrapText('abcdefghij。', 6);
    expect(lines).toEqual(['abcdef', 'ghij。']);
    expect(lines.join('')).toBe('abcdefghij。');
  });

  it('多个闭合标点仍不落行首', () => {
    const lines = wrapText('abcdefghij。”', 6);
    for (const line of lines) {
      expect(NO_LINE_START).not.toContain(Array.from(line)[0]);
      expect(countDisplayChars(line)).toBeLessThanOrEqual(6);
    }
    expect(lines.join('')).toBe('abcdefghij。”');
  });

  it('非法的行宽会退化为每行一个显示字符而不是崩溃', () => {
    expect(wrapText('ab', 0)).toEqual(['a', 'b']);
    expect(wrapText('ab', Number.NaN)).toEqual(['a', 'b']);
    expect(wrapText('ab', 2.9)).toEqual(['ab']);
  });

  it('只包含开启标点的退化输入仍可返回而不死循环', () => {
    expect(wrapText('（（（', 2)).toEqual(['（（', '（']);
  });
});

describe('joinCueText', () => {
  it('中文分句直接相连', () => {
    expect(joinCueText('第一句。', '第二句。')).toBe('第一句。第二句。');
  });

  it('英文单词/句子之间补一个空格', () => {
    expect(joinCueText('Hello.', 'Next')).toBe('Hello. Next');
    expect(joinCueText('word', 'word')).toBe('word word');
  });

  it('中文标点后直接接英文时不额外加空格', () => {
    expect(joinCueText('第一句。', 'Next')).toBe('第一句。Next');
  });

  it('空字符串返回另一侧', () => {
    expect(joinCueText('', '下一句')).toBe('下一句');
    expect(joinCueText('上一句', '')).toBe('上一句');
  });
});
