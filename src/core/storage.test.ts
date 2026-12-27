import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_OPTIONS,
  STORAGE_KEY,
  getDefaultOptions,
  loadDraft,
  saveDraft,
  type StorageLike,
} from './index';

class MemoryStorage implements StorageLike {
  public data = new Map<string, string>();
  public failGet = false;
  public failSet = false;

  getItem(key: string): string | null {
    if (this.failGet) throw new Error('get blocked');
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failSet) throw new Error('quota exceeded');
    this.data.set(key, value);
  }
}

const draft = {
  script: '第一段。\n第二段。',
  options: { ...DEFAULT_OPTIONS, durationSeconds: 30, gapMs: 120 },
};

describe('草稿存储', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    window.localStorage.clear();
  });

  it('保存后可按相同内容读回', () => {
    expect(saveDraft(draft, storage)).toBe(true);
    expect(storage.data.has(STORAGE_KEY)).toBe(true);
    expect(loadDraft(storage)).toEqual(draft);
  });

  it('缺失草稿返回 null', () => {
    expect(loadDraft(storage)).toBeNull();
  });

  it('损坏 JSON 或错误结构安全回退', () => {
    for (const raw of [
      '{bad json',
      'null',
      '[]',
      '{"script": 1, "options": {}}',
      '{"script": "hi"}',
      '{"script": "hi", "options": "bad"}',
    ]) {
      storage.data.set(STORAGE_KEY, raw);
      expect(loadDraft(storage)).toBeNull();
    }
  });

  it('字段缺失、非数字或越界的草稿视为损坏', () => {
    const valid = { script: 'hi', options: { ...DEFAULT_OPTIONS } };
    const broken: Array<Record<string, unknown>> = [
      { script: 'hi', options: { ...DEFAULT_OPTIONS, durationSeconds: 0 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxCharsPerLine: 3 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxCharsPerLine: 41 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxLinesPerCue: 0 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxLinesPerCue: 5 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxCps: 0.5 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxCps: 21 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxCueDurationSeconds: 0 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, maxCueDurationSeconds: 31 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, gapMs: -1 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, gapMs: 2001 } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, gapMs: '80' } },
      { script: 'hi', options: { ...DEFAULT_OPTIONS, durationSeconds: null } },
    ];

    for (const value of broken) {
      storage.data.set(STORAGE_KEY, JSON.stringify(value));
      expect(loadDraft(storage)).toBeNull();
    }

    storage.data.set(STORAGE_KEY, JSON.stringify(valid));
    expect(loadDraft(storage)).toEqual(valid);
  });

  it('空字符串稿件可被保存并恢复', () => {
    saveDraft({ script: '', options: { ...DEFAULT_OPTIONS } }, storage);
    expect(loadDraft(storage)).toEqual({
      script: '',
      options: { ...DEFAULT_OPTIONS },
    });
  });

  it('存储抛异常或不可用时返回安全默认，不向上抛出', () => {
    storage.failGet = true;
    expect(loadDraft(storage)).toBeNull();
    storage.failGet = false;
    storage.failSet = true;
    expect(saveDraft(draft, storage)).toBe(false);

    expect(loadDraft(null)).toBeNull();
    expect(saveDraft(draft, null)).toBe(false);
  });

  it('saveDraft 会先夹取越界参数再保存', () => {
    saveDraft(
      {
        script: 'x',
        options: { ...DEFAULT_OPTIONS, maxCharsPerLine: 2, gapMs: 9999 },
      },
      storage,
    );
    const saved = loadDraft(storage);
    expect(saved?.options.maxCharsPerLine).toBe(4);
    expect(saved?.options.gapMs).toBe(2000);
  });

  it('默认读写浏览器 localStorage', () => {
    expect(loadDraft()).toBeNull();
    expect(saveDraft(draft)).toBe(true);
    expect(loadDraft()).toEqual(draft);
    window.localStorage.setItem(STORAGE_KEY, '{broken');
    expect(loadDraft()).toBeNull();
  });

  it('getDefaultOptions 返回独立副本，修改不影响默认常量', () => {
    const copy = getDefaultOptions();
    copy.durationSeconds = 999;
    expect(DEFAULT_OPTIONS.durationSeconds).toBe(48);
    expect(getDefaultOptions()).toEqual(DEFAULT_OPTIONS);
    expect(getDefaultOptions()).not.toBe(DEFAULT_OPTIONS);
  });
});
