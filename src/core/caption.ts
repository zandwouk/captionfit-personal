import { allocateTimings } from './timing';
import {
  countDisplayChars,
  countReadableUnits,
  joinCueText,
  normalizeParagraphs,
  splitIntoAtoms,
  wrapText,
} from './text';
import {
  DEFAULT_OPTIONS,
  type CaptionCue,
  type CaptionOptions,
  type CaptionResult,
  type CaptionStats,
} from './types';

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function clamp(value: number | null, min: number, max: number, fallback: number) {
  if (value === null) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** 将外部输入夹取到契约允许的范围；durationSeconds 无效时返回 0（由 buildSubtitles 报错）。 */
export function sanitizeOptions(
  input: Partial<CaptionOptions> | undefined,
): CaptionOptions {
  const source = input ?? {};
  const hasDuration = source.durationSeconds !== undefined;
  const duration = toFiniteNumber(source.durationSeconds);

  return {
    durationSeconds: !hasDuration
      ? DEFAULT_OPTIONS.durationSeconds
      : duration !== null && duration > 0
        ? duration
        : 0,
    maxCharsPerLine: Math.round(
      clamp(
        toFiniteNumber(source.maxCharsPerLine),
        4,
        40,
        DEFAULT_OPTIONS.maxCharsPerLine,
      ),
    ),
    maxLinesPerCue: Math.round(
      clamp(
        toFiniteNumber(source.maxLinesPerCue),
        1,
        4,
        DEFAULT_OPTIONS.maxLinesPerCue,
      ),
    ),
    maxCps: clamp(
      toFiniteNumber(source.maxCps),
      1,
      20,
      DEFAULT_OPTIONS.maxCps,
    ),
    maxCueDurationSeconds: clamp(
      toFiniteNumber(source.maxCueDurationSeconds),
      1,
      30,
      DEFAULT_OPTIONS.maxCueDurationSeconds,
    ),
    gapMs: Math.round(
      clamp(toFiniteNumber(source.gapMs), 0, 2000, DEFAULT_OPTIONS.gapMs),
    ),
  };
}

function buildCueGroups(
  paragraphs: readonly string[],
  maxCharsPerLine: number,
  maxLinesPerCue: number,
): string[][] {
  const groups: string[][] = [];

  for (const paragraph of paragraphs) {
    let currentText = '';
    let currentLines: string[] = [];

    const flush = () => {
      if (currentLines.length > 0) groups.push(currentLines);
      currentText = '';
      currentLines = [];
    };

    for (const atom of splitIntoAtoms(paragraph)) {
      const candidate = currentText
        ? joinCueText(currentText, atom)
        : atom;
      const candidateLines = wrapText(candidate, maxCharsPerLine);

      if (candidateLines.length <= maxLinesPerCue) {
        currentText = candidate;
        currentLines = candidateLines;
        continue;
      }

      flush();
      const atomLines = wrapText(atom, maxCharsPerLine);
      if (atomLines.length <= maxLinesPerCue) {
        currentText = atom;
        currentLines = atomLines;
        continue;
      }

      // 单个分句超出一屏时，按每屏容量切块，避免整段挤在一个镜头。
      for (let start = 0; start < atomLines.length; start += maxLinesPerCue) {
        groups.push(atomLines.slice(start, start + maxLinesPerCue));
      }
    }

    flush();
  }

  return groups;
}

function emptyStats(): CaptionStats {
  return {
    cueCount: 0,
    totalReadableUnits: 0,
    totalDisplayChars: 0,
    endMs: 0,
    averageCps: 0,
    warningCount: 0,
    errorCount: 0,
  };
}

/**
 * 核心入口：规范化文稿 → 分句分读 → 折行打包 → 时间预算 → 诊断与统计。
 * 纯函数，不读写 DOM，不访问 localStorage。
 */
export function buildSubtitles(
  rawText: string,
  input: Partial<CaptionOptions> = {},
): CaptionResult {
  const options = sanitizeOptions(input);
  const paragraphs = normalizeParagraphs(rawText);

  if (paragraphs.length === 0) {
    return { cues: [], issues: [], stats: emptyStats(), options };
  }

  const durationMs = options.durationSeconds * 1000;
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    return {
      cues: [],
      issues: [
        {
          code: 'INVALID_DURATION',
          severity: 'error',
          message: '音频总时长必须大于 0 秒。',
        },
      ],
      stats: { ...emptyStats(), errorCount: 1 },
      options,
    };
  }

  const groups = buildCueGroups(
    paragraphs,
    options.maxCharsPerLine,
    options.maxLinesPerCue,
  );
  const bases = groups.map((lines) => {
    const text = lines.join('\n');
    return {
      lines,
      text,
      readableUnits: countReadableUnits(text),
      displayChars: countDisplayChars(text),
    };
  });

  const { timings, issues } = allocateTimings(
    bases.map((base) => base.readableUnits),
    {
      durationMs,
      gapMs: options.gapMs,
      maxCps: options.maxCps,
      maxCueDurationSeconds: options.maxCueDurationSeconds,
    },
  );

  const cues: CaptionCue[] = bases.map((base, index) => ({
    index: index + 1,
    ...base,
    ...timings[index],
  }));

  const totalReadableUnits = cues.reduce(
    (sum, cue) => sum + cue.readableUnits,
    0,
  );
  const totalDisplayChars = cues.reduce(
    (sum, cue) => sum + cue.displayChars,
    0,
  );
  const endMs = cues.at(-1)?.endMs ?? 0;
  const stats: CaptionStats = {
    cueCount: cues.length,
    totalReadableUnits,
    totalDisplayChars,
    endMs,
    averageCps:
      durationMs > 0 ? totalReadableUnits / (durationMs / 1000) : 0,
    warningCount: issues.filter((issue) => issue.severity === 'warning').length,
    errorCount: issues.filter((issue) => issue.severity === 'error').length,
  };

  return { cues, issues, stats, options };
}
