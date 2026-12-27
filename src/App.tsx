import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  buildSubtitles,
  countDisplayChars,
  countReadableUnits,
  formatClock,
  getDefaultOptions,
  loadDraft,
  saveDraft,
  toSrt,
  toVtt,
  type CaptionDraft,
  type CaptionIssue,
  type CaptionOptions,
} from './core';
import { SAMPLE_SCRIPT } from './sample';

type OutputTab = 'preview' | 'srt' | 'vtt';
type Notice = { kind: 'success' | 'error'; text: string };
type LocateRequest = { cueIndex: number; nonce: number };

interface OptionField {
  key: keyof CaptionOptions;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}

const OPTION_FIELDS: readonly OptionField[] = [
  { key: 'durationSeconds', label: '音频总时长', unit: '秒', min: 1, max: 3600, step: 0.5 },
  { key: 'maxCharsPerLine', label: '单行上限', unit: '字', min: 4, max: 40, step: 1 },
  { key: 'maxLinesPerCue', label: '每屏行数', unit: '行', min: 1, max: 4, step: 1 },
  { key: 'maxCps', label: '语速上限', unit: '字/秒', min: 1, max: 20, step: 0.5 },
  { key: 'maxCueDurationSeconds', label: '单屏上限', unit: '秒', min: 1, max: 30, step: 0.5 },
  { key: 'gapMs', label: '段间停顿', unit: 'ms', min: 0, max: 2000, step: 10 },
];

const INTEGER_KEYS = new Set<keyof CaptionOptions>([
  'maxCharsPerLine',
  'maxLinesPerCue',
  'gapMs',
]);

const MAX_IMPORT_BYTES = 300_000;

const ISSUE_SHORT_LABELS: Record<CaptionIssue['code'], string> = {
  CPS_EXCEEDED: '语速超过上限',
  CUE_TOO_LONG: '单屏时长超过上限',
  DURATION_TOO_SHORT: '时长不足以容纳停顿',
  INVALID_DURATION: '音频总时长无效',
};

function formatCps(value: number): string {
  return Number.isFinite(value) ? value.toFixed(1) : '∞';
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function issueShortLabel(issue: CaptionIssue): string {
  return ISSUE_SHORT_LABELS[issue.code];
}

export default function App() {
  const [draft, setDraft] = useState<CaptionDraft>(
    () =>
      loadDraft() ?? {
        script: SAMPLE_SCRIPT,
        options: getDefaultOptions(),
      },
  );
  const [activeTab, setActiveTab] = useState<OutputTab>('preview');
  const [sourceName, setSourceName] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [locateRequest, setLocateRequest] = useState<LocateRequest | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cueRefs = useRef(new Map<number, HTMLLIElement>());
  const { script, options } = draft;

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  const result = useMemo(
    () => buildSubtitles(script, options),
    [script, options],
  );
  const srt = useMemo(() => toSrt(result.cues), [result.cues]);
  const vtt = useMemo(() => toVtt(result.cues), [result.cues]);
  const issuesByCue = useMemo(() => {
    const map = new Map<number, CaptionIssue[]>();
    for (const issue of result.issues) {
      if (issue.cueIndex === undefined) continue;
      const existing = map.get(issue.cueIndex) ?? [];
      existing.push(issue);
      map.set(issue.cueIndex, existing);
    }
    return map;
  }, [result.issues]);

  useEffect(() => {
    if (!locateRequest || activeTab !== 'preview') return;
    const target = cueRefs.current.get(locateRequest.cueIndex);
    if (!target) return;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }
    target.focus({ preventScroll: true });
  }, [locateRequest, activeTab, result.cues]);

  const errorIssues = result.issues.filter((issue) => issue.severity === 'error');
  const warningIssues = result.issues.filter(
    (issue) => issue.severity === 'warning',
  );
  const hasCueIssues = result.issues.some(
    (issue) => issue.cueIndex !== undefined,
  );
  const outputFormat: 'SRT' | 'VTT' = activeTab === 'vtt' ? 'VTT' : 'SRT';
  const outputText = outputFormat === 'VTT' ? vtt : srt;

  const clearLocate = () => setLocateRequest(null);

  const selectTab = (value: OutputTab) => {
    setActiveTab(value);
    if (value !== 'preview') clearLocate();
  };

  const locateIssue = (cueIndex: number) => {
    setActiveTab('preview');
    setLocateRequest((previous) => ({
      cueIndex,
      nonce: (previous?.nonce ?? 0) + 1,
    }));
  };

  const updateScript = (value: string) => {
    setDraft((previous) => ({ ...previous, script: value }));
    setSourceName(null);
    clearLocate();
  };

  const updateOption = (key: keyof CaptionOptions, rawValue: number) => {
    if (!Number.isFinite(rawValue)) return;
    const value = INTEGER_KEYS.has(key) ? Math.round(rawValue) : rawValue;
    setDraft((previous) => ({
      ...previous,
      options: { ...previous.options, [key]: value },
    }));
    clearLocate();
  };

  const loadSample = () => {
    setDraft((previous) => ({ ...previous, script: SAMPLE_SCRIPT }));
    setSourceName(null);
    setActiveTab('preview');
    clearLocate();
    setNotice({ kind: 'success', text: '已载入示例口播稿。' });
  };

  const clearScript = () => {
    setDraft((previous) => ({ ...previous, script: '' }));
    setSourceName(null);
    setActiveTab('preview');
    clearLocate();
    setNotice(null);
  };

  const resetOptions = () => {
    setDraft((previous) => ({
      ...previous,
      options: getDefaultOptions(),
    }));
    clearLocate();
    setNotice({ kind: 'success', text: '已恢复默认切分参数。' });
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      if (file.size > MAX_IMPORT_BYTES) {
        setNotice({
          kind: 'error',
          text: '文件超过 300 KB，未替换当前口播稿；请精简稿子后重试。',
        });
        return;
      }
      const text = await file.text();
      if (!text.trim()) {
        setNotice({
          kind: 'error',
          text: '文件内容为空，未替换当前口播稿。',
        });
        return;
      }
      setDraft((previous) => ({ ...previous, script: text }));
      setSourceName(file.name);
      setActiveTab('preview');
      clearLocate();
      setNotice({
        kind: 'success',
        text: `已导入 ${file.name}，共 ${countDisplayChars(text)} 个显示字符。`,
      });
    } catch {
      setNotice({
        kind: 'error',
        text: '读取文件失败，当前口播稿保持不变。',
      });
    }
  };

  const handleCopy = async () => {
    if (!outputText) {
      setNotice({
        kind: 'error',
        text: '当前没有可复制的字幕，请先输入口播稿并确认参数。',
      });
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('clipboard unavailable');
      }
      await navigator.clipboard.writeText(outputText);
      setNotice({
        kind: 'success',
        text: `已复制 ${outputFormat}，可粘贴到剪辑软件或字幕编辑器。`,
      });
    } catch {
      setNotice({
        kind: 'error',
        text: '剪贴板不可用，请切换到对应文本标签手动全选复制。',
      });
    }
  };

  const handleDownload = () => {
    if (result.cues.length === 0) {
      setNotice({
        kind: 'error',
        text: '当前没有可下载的字幕，请先输入口播稿并确认参数。',
      });
      return;
    }

    try {
      const blob = new Blob([outputText], {
        type:
          outputFormat === 'VTT'
            ? 'text/vtt;charset=utf-8'
            : 'application/x-subrip;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `captionfit.${outputFormat.toLowerCase()}`;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice({
        kind: 'success',
        text: `已生成 captionfit.${outputFormat.toLowerCase()} 下载。`,
      });
    } catch {
      setNotice({
        kind: 'error',
        text: '生成下载文件失败，请切换到文本标签手动复制。',
      });
    }
  };

  const hasScript = script.trim().length > 0;
  const hasCues = result.cues.length > 0;
  const riskTone =
    errorIssues.length > 0 ? 'danger' : warningIssues.length > 0 ? 'warn' : 'ok';
  const riskTitle =
    errorIssues.length > 0
      ? `发现 ${errorIssues.length} 个错误，先修正后再导出`
      : warningIssues.length > 0
        ? `发现 ${warningIssues.length} 条提示，可检查后继续导出`
        : '全部镜头通过语速与单屏时长检查';

  return (
    <div className="app" id="top">
      <header className="topbar">
        <div className="topbar__inner">
          <a className="brand" href="#top" aria-label="CaptionFit 首页">
            <span className="brand__mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="brand__name">
              Caption<span>Fit</span>
            </span>
            <span className="brand__sub">字幕折行台</span>
          </a>
          <nav className="topnav" aria-label="主导航">
            <a href="#workspace">工作台</a>
            <a href="#notes">口径说明</a>
            <a
              href="https://github.com/zandwouk/captionfit"
              target="_blank"
              rel="noreferrer"
            >
              GitHub <span aria-hidden="true">↗</span>
            </a>
            <span className="local-badge" title="本地处理，不上传文稿">
              <i aria-hidden="true" />
              <span className="local-badge__long">本地处理 · 不上传</span>
              <span className="local-badge__short">本地处理</span>
            </span>
          </nav>
        </div>
      </header>

      <main className="page">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__copy">
            <p className="eyebrow">
              <span>CAPTION SEGMENTATION WORKBENCH</span>
              <span className="eyebrow__line" aria-hidden="true" />
            </p>
            <h1 id="hero-title">
              把口播稿，切成
              <br />
              <em>能直接进剪辑软件</em>的字幕。
            </h1>
            <p className="hero__lede">
              按语速、单行字数和单屏时长自动分句、折行、分配时间，导出 SRT /
              VTT。全程在浏览器本地完成。
            </p>
          </div>
          <dl className="stats" aria-label="当前分镜统计">
            <div className="stat">
              <dt>镜头数</dt>
              <dd data-testid="stat-cues">
                {String(result.stats.cueCount).padStart(2, '0')}
              </dd>
              <span className="stat__note">CUE COUNT</span>
            </div>
            <div className="stat">
              <dt>平均语速</dt>
              <dd data-testid="stat-cps">
                {hasCues ? formatCps(result.stats.averageCps) : '—'}
                {hasCues && <small>字/秒</small>}
              </dd>
              <span className="stat__note">AVG CPS</span>
            </div>
            <div className="stat">
              <dt>结束时间</dt>
              <dd data-testid="stat-end">
                {hasCues ? formatClock(result.stats.endMs) : '—'}
              </dd>
              <span className="stat__note">BUDGET END</span>
            </div>
            <div className={`stat stat--${riskTone}`}>
              <dt>风险项</dt>
              <dd data-testid="stat-risk">{result.issues.length}</dd>
              <span className="stat__note">
                {errorIssues.length > 0
                  ? `${errorIssues.length} ERROR`
                  : warningIssues.length > 0
                    ? `${warningIssues.length} WARNING`
                    : 'ALL CLEAR'}
              </span>
            </div>
          </dl>
        </section>

        <section
          id="workspace"
          className="workspace"
          aria-label="工作台"
        >
          <div className="workspace__input">
            <section className="panel script-panel" aria-labelledby="script-heading">
              <div className="panel__head">
                <h2 id="script-heading" className="panel__title">
                  <span className="panel__num">01</span> 口播稿
                </h2>
                <div className="panel__actions" role="group" aria-label="文稿操作">
                  <button type="button" className="btn btn--quiet" onClick={loadSample}>
                    载入示例
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={openFilePicker}>
                    导入 TXT
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={clearScript}>
                    清空
                  </button>
                  <input
                    ref={fileInputRef}
                    className="sr-only"
                    type="file"
                    accept=".txt,text/plain"
                    aria-label="导入 TXT 文件"
                    onChange={handleFileChange}
                  />
                </div>
              </div>
              <textarea
                id="script-input"
                className="script-input"
                aria-label="口播稿"
                value={script}
                onChange={(event) => updateScript(event.target.value)}
                placeholder="把口播稿粘贴到这里。换行视为段落，句末标点会自动分句……"
                spellCheck={false}
              />
              <div className="script-meta">
                <span className="script-meta__source">
                  {sourceName ? (
                    <>
                      <i aria-hidden="true">TXT</i> 已载入：{sourceName}
                    </>
                  ) : script === SAMPLE_SCRIPT ? (
                    '示例口播稿 · 可直接修改'
                  ) : (
                    '换行分段 · 标点自动分句'
                  )}
                </span>
                <span>
                  {countReadableUnits(script)} 可读字 · {countDisplayChars(script)} 显示字
                </span>
              </div>
            </section>

            <section className="panel params-panel" aria-labelledby="params-heading">
              <div className="panel__head">
                <h2 id="params-heading" className="panel__title">
                  <span className="panel__num">02</span> 切分参数
                </h2>
                <button type="button" className="btn btn--quiet" onClick={resetOptions}>
                  恢复默认
                </button>
              </div>
              <div className="params-grid">
                {OPTION_FIELDS.map((field) => (
                  <div className="field" key={field.key}>
                    <label htmlFor={`option-${field.key}`}>{field.label}</label>
                    <div className="field__control">
                      <input
                        id={`option-${field.key}`}
                        type="number"
                        inputMode="decimal"
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={options[field.key]}
                        onChange={(event) => {
                          const next = event.target.valueAsNumber;
                          if (Number.isFinite(next)) updateOption(field.key, next);
                        }}
                      />
                      <span>{field.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="params-note">
                <span aria-hidden="true">i</span>
                时间轴按可读字数比例预算，不是语音对齐；可读字数不含标点与空格。
              </p>
            </section>
          </div>

          <section className="panel result-panel" aria-labelledby="result-heading">
            <div className="result-head">
              <h2 id="result-heading" className="panel__title">
                <span className="panel__num">03</span> 输出预检
              </h2>
              <div
                className="tabs"
                role="tablist"
                aria-label="字幕输出视图"
              >
                {(
                  [
                    ['preview', '分镜预览'],
                    ['srt', 'SRT'],
                    ['vtt', 'VTT'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    id={`tab-${value}`}
                    aria-selected={activeTab === value}
                    aria-controls="output-panel"
                    className={`tab${activeTab === value ? ' tab--active' : ''}`}
                    onClick={() => selectTab(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="result-actions" role="group" aria-label="导出操作">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => void handleCopy()}
                >
                  复制 {outputFormat}
                </button>
                <button type="button" className="btn" onClick={handleDownload}>
                  下载 .{outputFormat.toLowerCase()}
                </button>
              </div>
            </div>

            {hasCues && (
              <div
                className={`risk-banner risk-banner--${riskTone}`}
                data-testid="risk-banner"
                data-tone={riskTone}
              >
                <span className="risk-banner__icon" aria-hidden="true">
                  {riskTone === 'ok' ? '✓' : '!'}
                </span>
                <div className="risk-banner__body">
                  <strong>{riskTitle}</strong>
                  {result.issues.length === 0 ? (
                    <span>
                      结束于 {formatClock(result.stats.endMs)} · 共{' '}
                      {result.stats.totalReadableUnits} 可读字 · 0 warning
                    </span>
                  ) : (
                    <span>
                      共 {result.issues.length} 项，完整清单见下方
                      {hasCueIssues ? '，可定位到对应镜头。' : '。'}
                    </span>
                  )}
                </div>
              </div>
            )}

            {errorIssues.length > 0 && !hasCues && (
              <div
                className="risk-banner risk-banner--danger"
                data-testid="risk-banner"
                data-tone="danger"
              >
                <span className="risk-banner__icon" aria-hidden="true">
                  !
                </span>
                <div className="risk-banner__body">
                  <strong>{riskTitle}</strong>
                  <span>共 {result.issues.length} 项，完整清单见下方。</span>
                </div>
              </div>
            )}

            {result.issues.length > 0 && (
              <section
                className="risk-list"
                data-testid="risk-list"
                aria-labelledby="risk-list-title"
              >
                <div className="risk-list__head">
                  <h3 id="risk-list-title" className="risk-list__title">
                    风险清单
                  </h3>
                  <span className="risk-list__meta">
                    {errorIssues.length} 个错误 · {warningIssues.length} 条提示
                  </span>
                </div>
                <ul className="risk-list__items">
                  {result.issues.map((issue, index) => {
                    const cueIndex = issue.cueIndex;
                    return (
                      <li
                        key={`${issue.code}-${cueIndex ?? 'global'}-${index}`}
                        className={`risk-item risk-item--${issue.severity}`}
                        data-testid={`risk-item-${index + 1}`}
                      >
                        <span className="risk-item__level">
                          {issue.severity === 'error' ? '错误' : '提示'}
                        </span>
                        <span className="risk-item__message">{issue.message}</span>
                        {cueIndex !== undefined ? (
                          <button
                            type="button"
                            className="risk-item__locate"
                            aria-label={`定位到第 ${cueIndex} 个镜头`}
                            onClick={() => locateIssue(cueIndex)}
                          >
                            定位镜头 {String(cueIndex).padStart(2, '0')}
                          </button>
                        ) : (
                          <span className="risk-item__global">全局参数</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <div
              id="output-panel"
              role="tabpanel"
              aria-labelledby={`tab-${activeTab}`}
              className="output-panel"
            >
              {activeTab === 'preview' ? (
                hasCues ? (
                  <ol className="cue-list" aria-label="字幕镜头列表">
                    {result.cues.map((cue) => {
                      const cueIssues = issuesByCue.get(cue.index) ?? [];
                      const isLocated = locateRequest?.cueIndex === cue.index;
                      return (
                        <li
                          key={cue.index}
                          ref={(node) => {
                            if (node) {
                              cueRefs.current.set(cue.index, node);
                            } else {
                              cueRefs.current.delete(cue.index);
                            }
                          }}
                          tabIndex={-1}
                          aria-current={isLocated ? 'true' : undefined}
                          data-located={isLocated ? 'true' : undefined}
                          className={`cue${cueIssues.length > 0 ? ' cue--warning' : ''}${isLocated ? ' cue--located' : ''}`}
                          data-testid={`cue-${cue.index}`}
                        >
                          <span className="cue__index" aria-label={`镜头 ${cue.index}`}>
                            {String(cue.index).padStart(2, '0')}
                          </span>
                          <div className="cue__time">
                            <span>
                              {formatClock(cue.startMs)}{' '}
                              <i aria-hidden="true">→</i>{' '}
                              {formatClock(cue.endMs)}
                            </span>
                            <small>
                              {formatSeconds(cue.durationMs)} · {cue.readableUnits} 字 ·{' '}
                              {formatCps(cue.cps)} cps
                            </small>
                          </div>
                          <div className="cue__body">
                            <p className="cue__lines">
                              {cue.lines.map((line, lineIndex) => (
                                <span key={lineIndex}>{line}</span>
                              ))}
                            </p>
                            {cueIssues.length > 0 && (
                              <p className="cue__warning">
                                <span aria-hidden="true">⚠</span>{' '}
                                {cueIssues.map(issueShortLabel).join(' · ')}
                              </p>
                            )}
                            {isLocated && (
                              <span className="cue__located-tag">当前定位</span>
                            )}
                          </div>
                          <span
                            className={`cue__badge${cueIssues.length > 0 ? ' cue__badge--warn' : ''}`}
                          >
                            {cueIssues.length > 0
                              ? `${cueIssues.length} 项提示`
                              : `${formatCps(cue.cps)} cps`}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <div className="empty" data-testid="empty-state">
                    <span className="empty__glyph" aria-hidden="true">
                      CC
                    </span>
                    <h3>
                      {hasScript ? '参数还需要调整' : '还没有口播稿'}
                    </h3>
                    <p>
                      {hasScript
                        ? '请检查音频总时长等错误提示。修正后，镜头会自动出现在这里。'
                        : '粘贴文稿、导入 TXT，或载入示例开始。'}
                    </p>
                  </div>
                )
              ) : (
                <pre
                  className="export-code"
                  data-testid="export-preview"
                  aria-label={`${outputFormat} 导出预览`}
                  tabIndex={0}
                >
                  {outputText || '（暂无字幕内容）'}
                </pre>
              )}
            </div>
          </section>
        </section>

        <section id="notes" className="notes" aria-labelledby="notes-title">
          <div className="notes__intro">
            <p className="eyebrow">
              <span>HOW IT THINKS</span>
              <span className="eyebrow__line" aria-hidden="true" />
            </p>
            <h2 id="notes-title">
              三条口径，
              <br />
              让结果可解释。
            </h2>
            <p>
              CaptionFit 是确定性的规则工具：同样文稿、同样参数，永远得到同样字幕。没有黑盒，也不替你猜语气。
            </p>
          </div>
          <div className="note-grid">
            <article className="note-card">
              <span className="note-card__num">01</span>
              <h3>可读字数 ≠ 显示字数</h3>
              <p>
                语速与时间分配只看可读字数：汉字、字母、数字各计 1，标点与空格不计。折行宽度按显示字数：所有非空白字符都算，标点也占位置。
              </p>
            </article>
            <article className="note-card">
              <span className="note-card__num">02</span>
              <h3>时间轴是预算，不是对齐</h3>
              <p>
                总时长扣除段间停顿后，按可读字数比例分配。它不会听你的录音；如果语速超过上限或单屏过长，会明确警告并标出镜头，由你决定是否接受。
              </p>
            </article>
            <article className="note-card">
              <span className="note-card__num">03</span>
              <h3>稿子不离开浏览器</h3>
              <p>
                无账号、无后端、无 AI API；文稿只在本页内存与 localStorage 中。刷新可恢复草稿，换设备不会同步。SRT / VTT 可直接导入常见剪辑软件。
              </p>
            </article>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <p>
            <strong>CaptionFit</strong> 字幕折行台 · 把字幕的琐事留在这里。
          </p>
          <p>
            <a
              href="https://github.com/zandwouk/captionfit"
              target="_blank"
              rel="noreferrer"
            >
              GitHub 仓库
            </a>
            <span aria-hidden="true"> · </span>
            <a href="#workspace">回到工作台</a>
            <span aria-hidden="true"> · </span>
            MIT License
          </p>
        </div>
      </footer>

      {notice && (
        <div
          className={`toast toast--${notice.kind}`}
          role={notice.kind === 'error' ? 'alert' : 'status'}
          data-testid="notice"
        >
          <span className="toast__icon" aria-hidden="true">
            {notice.kind === 'success' ? '✓' : '!'}
          </span>
          <p>{notice.text}</p>
          <button
            type="button"
            className="toast__close"
            aria-label="关闭提示"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
