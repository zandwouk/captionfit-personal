import { sanitizeOptions } from './caption';
import {
  DEFAULT_OPTIONS,
  type CaptionOptions,
} from './types';

export const STORAGE_KEY = 'captionfit:draft:v1';

export interface CaptionDraft {
  script: string;
  options: CaptionOptions;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validOptions(value: unknown): CaptionOptions | null {
  if (!isRecord(value)) return null;
  const fields = [
    'durationSeconds',
    'maxCharsPerLine',
    'maxLinesPerCue',
    'maxCps',
    'maxCueDurationSeconds',
    'gapMs',
  ] as const;
  for (const field of fields) {
    if (typeof value[field] !== 'number' || !Number.isFinite(value[field])) {
      return null;
    }
  }
  const duration = value.durationSeconds as number;
  const chars = value.maxCharsPerLine as number;
  const lines = value.maxLinesPerCue as number;
  const cps = value.maxCps as number;
  const cueDuration = value.maxCueDurationSeconds as number;
  const gap = value.gapMs as number;

  if (
    duration <= 0 ||
    chars < 4 ||
    chars > 40 ||
    lines < 1 ||
    lines > 4 ||
    cps < 1 ||
    cps > 20 ||
    cueDuration < 1 ||
    cueDuration > 30 ||
    gap < 0 ||
    gap > 2000
  ) {
    return null;
  }

  return sanitizeOptions({
    durationSeconds: duration,
    maxCharsPerLine: chars,
    maxLinesPerCue: lines,
    maxCps: cps,
    maxCueDurationSeconds: cueDuration,
    gapMs: gap,
  });
}

/** 从 localStorage 读取草稿；缺失、损坏、字段越界或存储不可用时安全返回 null。 */
export function loadDraft(
  storage: StorageLike | null = defaultStorage(),
): CaptionDraft | null {
  if (!storage) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || typeof parsed.script !== 'string') return null;
  const options = validOptions(parsed.options);
  if (!options) return null;
  return { script: parsed.script, options };
}

/** 保存草稿；存储不可用或配额失败时返回 false，不抛出异常。 */
export function saveDraft(
  draft: CaptionDraft,
  storage: StorageLike | null = defaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    const payload: CaptionDraft = {
      script: draft.script,
      options: sanitizeOptions(draft.options),
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** 默认参数副本，供 UI 恢复默认时使用。 */
export function getDefaultOptions(): CaptionOptions {
  return { ...DEFAULT_OPTIONS };
}

