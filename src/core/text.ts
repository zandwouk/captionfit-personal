interface WrapUnit {
  text: string;
  spaceBefore: boolean;
}

const NO_LINE_START = new Set(
  Array.from('，。！？；：、,.!?;:…）】》」』”’)]}%‰℃'),
);
const NO_LINE_END = new Set(Array.from('（【《「『“‘([{'));
const ASCII_WORD_CHAR = /[A-Za-z0-9_]/;
const SENTENCE_BOUNDARY = new Set(Array.from('。！？!?…；;.'));
const CLAUSE_BOUNDARY = new Set(Array.from('，、,：:'));
const CLOSING_AFTER = new Set(Array.from('”’」』】）》〉"\')]'));
const NATURAL_BREAK_AFTER = new Set(
  Array.from('，。！？；：、,.!?;:…）】》」』”’)]}%‰℃"\''),
);
/** 在非标点/非空格处折行时的额外代价，引导优先在句读或词边界断行。 */
const INSIDE_BREAK_PENALTY = 36;

/** 把 CRLF/CR 统一为 LF，逐行 trim 并压缩行内连续空白；每个非空行是一个段落。 */
export function normalizeParagraphs(rawText: string): string[] {
  return rawText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t\f\v\u00a0]+/g, ' ').trim())
    .filter((line) => line.length > 0);
}

/** 显示字数：所有非空白码点，包含标点与符号。 */
export function countDisplayChars(text: string): number {
  let count = 0;
  for (const char of text) {
    if (!/\s/u.test(char)) count += 1;
  }
  return count;
}

/** 可读字数：Unicode 字母（含汉字、拉丁字母等）与数字，各计 1。 */
export function countReadableUnits(text: string): number {
  let count = 0;
  for (const char of text) {
    if (/[\p{L}\p{N}]/u.test(char)) count += 1;
  }
  return count;
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/gu, ' ').trim();
}

function splitKeepingDelimiter(text: string, boundaries: Set<string>): string[] {
  const chars = Array.from(text);
  const parts: string[] = [];
  let current = '';

  for (let i = 0; i < chars.length; i += 1) {
    const char = chars[i];
    current += char;

    if (!boundaries.has(char)) continue;

    // 小数点（如 3.5）不应被当作句末。
    if (
      char === '.' &&
      /\d/.test(chars[i - 1] ?? '') &&
      /\d/.test(chars[i + 1] ?? '')
    ) {
      continue;
    }

    // 连续句末标点（？！、……、...）与紧随的右引号/右括号归入当前块。
    while (
      i + 1 < chars.length &&
      (boundaries.has(chars[i + 1]) || CLOSING_AFTER.has(chars[i + 1]))
    ) {
      i += 1;
      current += chars[i];
    }

    const piece = current.trim();
    if (piece) parts.push(piece);
    current = '';
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

/** 段落 → 分句原子：先按句末标点切句，再按句读标点切分句；标点随前文保留。 */
export function splitIntoAtoms(paragraph: string): string[] {
  const normalized = collapseWhitespace(paragraph);
  if (!normalized) return [];
  const sentences = splitKeepingDelimiter(normalized, SENTENCE_BOUNDARY);
  return sentences.flatMap((sentence) =>
    splitKeepingDelimiter(sentence, CLAUSE_BOUNDARY),
  );
}

function tokenizeUnits(text: string): WrapUnit[] {
  const chars = Array.from(text);
  const units: WrapUnit[] = [];
  let spaceBefore = false;
  let prefix = '';
  let index = 0;

  const push = (unitText: string) => {
    units.push({ text: unitText, spaceBefore });
    spaceBefore = false;
  };

  while (index < chars.length) {
    const char = chars[index];

    if (/\s/u.test(char)) {
      if (units.length > 0 || prefix.length > 0) spaceBefore = true;
      index += 1;
      continue;
    }

    // ASCII 引号按上下文判定开/闭，避免 right quote 被断到下一行。
    const isAsciiQuote = char === '"' || char === "'";
    let isClosingQuote = false;
    if (isAsciiQuote) {
      const previous = chars[index - 1] ?? '';
      const opening =
        index === 0 || /[\s({\x5B（【《「『“‘]/u.test(previous);
      if (opening) {
        prefix += char;
        index += 1;
        continue;
      }
      isClosingQuote = true;
    }

    // 禁止行首：闭合标点/右引号吸附到前一个单元。
    if (NO_LINE_START.has(char) || isClosingQuote) {
      if (prefix) {
        push(prefix + char);
        prefix = '';
      } else if (units.length > 0) {
        units[units.length - 1].text += char;
      } else {
        push(char);
      }
      index += 1;
      continue;
    }

    // 禁止行尾：开启标点暂存，随后吸附到下一个单元。
    if (NO_LINE_END.has(char)) {
      prefix += char;
      index += 1;
      continue;
    }

    // 连续英文/数字保持为一个单元；内部连字符、撇号不拆开。
    if (ASCII_WORD_CHAR.test(char)) {
      let word = prefix + char;
      prefix = '';
      index += 1;
      while (index < chars.length) {
        const next = chars[index];
        if (ASCII_WORD_CHAR.test(next)) {
          word += next;
          index += 1;
          continue;
        }
        if (
          next === '.' &&
          /\d/.test(word.at(-1) ?? '') &&
          /\d/.test(chars[index + 1] ?? '')
        ) {
          word += next;
          index += 1;
          continue;
        }
        if (
          (next === "'" || next === '’' || next === '-') &&
          index + 1 < chars.length &&
          ASCII_WORD_CHAR.test(chars[index + 1])
        ) {
          word += next;
          index += 1;
          continue;
        }
        break;
      }
      push(word);
      continue;
    }

    push(prefix + char);
    prefix = '';
    index += 1;
  }

  if (prefix) push(prefix);
  return units;
}

function splitOverlongUnit(unit: WrapUnit, limit: number): WrapUnit[] {
  const chars = Array.from(unit.text);
  if (chars.length <= limit) return [unit];

  const trailing: string[] = [];
  while (
    chars.length > 1 &&
    NO_LINE_START.has(chars[chars.length - 1]) &&
    trailing.length < limit - 1
  ) {
    trailing.unshift(chars.pop()!);
  }

  const lastCapacity = Math.max(1, limit - trailing.length);
  const chunks: string[] = [];
  let index = 0;

  while (chars.length - index > limit + lastCapacity) {
    chunks.push(chars.slice(index, index + limit).join(''));
    index += limit;
  }

  const remaining = chars.length - index;
  if (remaining > lastCapacity) {
    const firstLength = Math.min(limit, remaining - 1);
    chunks.push(chars.slice(index, index + firstLength).join(''));
    index += firstLength;
  }

  const lastBody = chars.slice(index).join('');
  if (lastBody || trailing.length > 0) {
    chunks.push(lastBody + trailing.join(''));
  }

  return chunks.map((text, chunkIndex) => ({
    text,
    spaceBefore: chunkIndex === 0 ? unit.spaceBefore : false,
  }));
}

/**
 * 中文友好折行：闭合标点不落行首、开启标点不落行尾、英文/数字词尽量完整。
 * 以动态规划最小化各行剩余空白的平方和，保证每行显示字数不超过 maxChars。
 * 空白不计入显示字数，但英文单元之间的空格会在同一行保留。
 */
export function wrapText(text: string, maxChars: number): string[] {
  const normalized = collapseWhitespace(text);
  if (!normalized) return [];

  const limit = Number.isFinite(maxChars)
    ? Math.max(1, Math.floor(maxChars))
    : 1;
  const units = tokenizeUnits(normalized).flatMap((unit) =>
    splitOverlongUnit(unit, limit),
  );
  if (units.length === 0) return [];

  const widths = units.map((unit) => Array.from(unit.text).length);
  const count = units.length;
  const dp = new Array<number>(count + 1).fill(Number.POSITIVE_INFINITY);
  const nextBreak = new Array<number>(count).fill(count);
  dp[count] = 0;

  for (let start = count - 1; start >= 0; start -= 1) {
    let width = 0;
    for (let end = start; end < count; end += 1) {
      width += widths[end];
      if (width > limit) break;
      const slack = limit - width;
      let lineCost = slack * slack;
      if (end + 1 < count && !isNaturalBreak(units, end)) {
        lineCost += INSIDE_BREAK_PENALTY;
      }
      const cost = lineCost + dp[end + 1];
      if (cost < dp[start]) {
        dp[start] = cost;
        nextBreak[start] = end + 1;
      }
    }
  }

  const lines: string[] = [];
  let start = 0;
  while (start < count) {
    const end = nextBreak[start] > start ? nextBreak[start] : start + 1;
    let line = '';
    for (let index = start; index < end; index += 1) {
      if (index > start && units[index].spaceBefore) line += ' ';
      line += units[index].text;
    }
    lines.push(line.trim());
    start = end;
  }
  return lines;
}

function isNaturalBreak(units: readonly WrapUnit[], endIndex: number): boolean {
  if (units[endIndex + 1]?.spaceBefore) return true;
  const last = Array.from(units[endIndex].text).at(-1) ?? '';
  return NATURAL_BREAK_AFTER.has(last);
}

/**
 * 合并两个分句原子：中文直接相连；涉及 ASCII 字母/数字边界时补一个空格，
 * 避免英文句子或数字与后文粘连。输入应已 trim。
 */
export function joinCueText(left: string, right: string): string {
  if (!left) return right;
  if (!right) return left;
  const last = Array.from(left).at(-1) ?? '';
  const first = Array.from(right)[0] ?? '';
  const needsSpace =
    /[A-Za-z0-9.,!?;:)'"\]]/.test(last) &&
    /[A-Za-z0-9('"\x5B]/.test(first);
  return needsSpace ? `${left} ${right}` : `${left}${right}`;
}
