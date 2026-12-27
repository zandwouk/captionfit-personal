import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import {
  getDefaultOptions,
  loadDraft,
  saveDraft,
  STORAGE_KEY,
} from './core';
import { SAMPLE_SCRIPT } from './sample';

let writeTextMock: ReturnType<typeof vi.fn>;
let createObjectURLMock: ReturnType<typeof vi.fn>;
let revokeObjectURLMock: ReturnType<typeof vi.fn>;
let scrollIntoViewMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  window.localStorage.clear();
  writeTextMock = vi.fn().mockResolvedValue(undefined);
  createObjectURLMock = vi.fn(() => 'blob:mock');
  revokeObjectURLMock = vi.fn();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: writeTextMock },
  });
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: createObjectURLMock,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: revokeObjectURLMock,
  });
  scrollIntoViewMock = vi.fn();
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: scrollIntoViewMock,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
  delete (window as { matchMedia?: unknown }).matchMedia;
});

describe('首次打开与默认工作台', () => {
  it('展示示例稿、默认参数、统计、分镜与零风险状态', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      '把口播稿，切成能直接进剪辑软件的字幕。',
    );
    expect(screen.getByLabelText('口播稿')).toHaveValue(SAMPLE_SCRIPT);
    expect(screen.getByLabelText('音频总时长')).toHaveValue(48);
    expect(screen.getByLabelText('单行上限')).toHaveValue(16);
    expect(screen.getByLabelText('每屏行数')).toHaveValue(2);
    expect(screen.getByLabelText('语速上限')).toHaveValue(7.5);
    expect(screen.getByLabelText('单屏上限')).toHaveValue(8);
    expect(screen.getByLabelText('段间停顿')).toHaveValue(80);
    expect(screen.getByTestId('stat-cues')).toHaveTextContent('10');
    expect(screen.getByTestId('stat-cps')).toHaveTextContent('4.3');
    expect(screen.getByTestId('stat-cps')).toHaveTextContent('字/秒');
    expect(screen.getByTestId('stat-end')).toHaveTextContent('00:48.0');
    expect(screen.getByTestId('stat-risk')).toHaveTextContent('0');
    expect(screen.getByTestId('risk-banner')).toHaveAttribute('data-tone', 'ok');
    expect(screen.getByTestId('risk-banner')).toHaveTextContent(
      '全部镜头通过语速与单屏时长检查',
    );
    const list = screen.getByRole('list', { name: '字幕镜头列表' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByTestId('cue-1')).toHaveTextContent('如果你也做过口播视频');
    expect(screen.getByRole('tab', { name: '分镜预览' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'SRT' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    expect(screen.queryByTestId('export-preview')).not.toBeInTheDocument();
    expect(screen.getByText('示例口播稿 · 可直接修改')).toBeInTheDocument();
    expect(loadDraft()?.script).toBe(SAMPLE_SCRIPT);
  });

  it('空稿显示引导态，可重新载入示例并关闭提示', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '清空' }));

    expect(screen.getByLabelText('口播稿')).toHaveValue('');
    expect(screen.getByTestId('empty-state')).toHaveTextContent('还没有口播稿');
    expect(screen.getByTestId('stat-cues')).toHaveTextContent('00');
    expect(screen.getByTestId('stat-cps')).toHaveTextContent('—');
    expect(screen.getByTestId('stat-end')).toHaveTextContent('—');
    expect(screen.getByTestId('stat-risk')).toHaveTextContent('0');
    expect(screen.queryByTestId('risk-banner')).not.toBeInTheDocument();
    expect(screen.queryByTestId('risk-list')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: '字幕镜头列表' }),
    ).not.toBeInTheDocument();
    expect(loadDraft()?.script).toBe('');

    fireEvent.click(screen.getByRole('button', { name: '载入示例' }));

    expect(screen.getByLabelText('口播稿')).toHaveValue(SAMPLE_SCRIPT);
    expect(screen.getByTestId('stat-cues')).toHaveTextContent('10');
    expect(screen.getByTestId('risk-banner')).toHaveAttribute('data-tone', 'ok');
    expect(screen.getByTestId('notice')).toHaveTextContent('已载入示例口播稿');
    expect(screen.getByText('示例口播稿 · 可直接修改')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '关闭提示' }));
    expect(screen.queryByTestId('notice')).not.toBeInTheDocument();
  });

  it('恢复默认参数但不改动当前文稿', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('口播稿'), {
      target: { value: '保留的测试文稿。' },
    });
    fireEvent.change(screen.getByLabelText('单行上限'), {
      target: { value: '8' },
    });
    fireEvent.change(screen.getByLabelText('每屏行数'), {
      target: { value: '3' },
    });
    expect(screen.getByLabelText('单行上限')).toHaveValue(8);
    expect(screen.getByLabelText('每屏行数')).toHaveValue(3);

    fireEvent.click(screen.getByRole('button', { name: '恢复默认' }));

    expect(screen.getByLabelText('口播稿')).toHaveValue('保留的测试文稿。');
    expect(screen.getByLabelText('单行上限')).toHaveValue(16);
    expect(screen.getByLabelText('每屏行数')).toHaveValue(2);
    expect(screen.getByTestId('notice')).toHaveTextContent('已恢复默认切分参数');
  });
});

describe('输入联动、风险提示与空错误态', () => {
  it('修改文稿与参数后统计、分镜、风险清单和警告同步更新', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('口播稿'), {
      target: { value: '这是一段语速很快的测试文本。' },
    });
    fireEvent.change(screen.getByLabelText('音频总时长'), {
      target: { value: '2' },
    });
    fireEvent.change(screen.getByLabelText('语速上限'), {
      target: { value: '5' },
    });
    fireEvent.change(screen.getByLabelText('单屏上限'), {
      target: { value: '1' },
    });

    expect(screen.getByTestId('stat-cues')).toHaveTextContent('01');
    expect(screen.getByTestId('stat-cps')).toHaveTextContent('6.5');
    expect(screen.getByTestId('stat-risk')).toHaveTextContent('2');
    const banner = screen.getByTestId('risk-banner');
    expect(banner).toHaveAttribute('data-tone', 'warn');
    expect(banner).toHaveTextContent('发现 2 条提示，可检查后继续导出');
    const riskList = screen.getByTestId('risk-list');
    expect(within(riskList).getAllByRole('listitem')).toHaveLength(2);
    expect(riskList).toHaveTextContent('第 1 个镜头语速 6.5 字/秒，超过上限 5 字/秒。');
    expect(riskList).toHaveTextContent('第 1 个镜头时长 2.0 秒，超过单屏上限 1 秒。');
    expect(
      within(riskList).getAllByRole('button', { name: '定位到第 1 个镜头' }),
    ).toHaveLength(2);

    const cue = screen.getByTestId('cue-1');
    expect(cue).toHaveClass('cue--warning');
    expect(within(cue).getByText(/语速超过上限/)).toBeInTheDocument();
    expect(within(cue).getByText(/单屏时长超过上限/)).toBeInTheDocument();
    expect(within(cue).getByText('2 项提示')).toBeInTheDocument();
  });

  it('无效时长显示错误态与空分镜，而不是崩溃或伪成功', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('音频总时长'), {
      target: { value: '0' },
    });

    expect(screen.getByTestId('stat-cues')).toHaveTextContent('00');
    expect(screen.getByTestId('stat-cps')).toHaveTextContent('—');
    expect(screen.getByTestId('stat-end')).toHaveTextContent('—');
    expect(screen.getByTestId('stat-risk')).toHaveTextContent('1');
    expect(screen.getByTestId('empty-state')).toHaveTextContent(
      '参数还需要调整',
    );
    const banner = screen.getByTestId('risk-banner');
    expect(banner).toHaveAttribute('data-tone', 'danger');
    expect(banner).toHaveTextContent('发现 1 个错误');
    const riskList = screen.getByTestId('risk-list');
    expect(riskList).toHaveTextContent('音频总时长必须大于 0 秒。');
    expect(riskList).toHaveTextContent('全局参数');
    expect(within(riskList).queryByRole('button')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: '字幕镜头列表' }),
    ).not.toBeInTheDocument();
  });
});

describe('标签、复制与下载', () => {
  it('在分镜、SRT、VTT 间切换并按当前格式复制，提示可关闭', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: 'SRT' }));
    expect(screen.getByRole('tab', { name: 'SRT' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const srtPreview = screen.getByTestId('export-preview');
    expect(srtPreview.textContent).toMatch(
      /^1\n00:00:00,000 --> 00:00:06,258\n/,
    );
    expect(srtPreview.textContent).not.toContain('WEBVTT');

    fireEvent.click(screen.getByRole('button', { name: '复制 SRT' }));
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledTimes(1));
    expect(writeTextMock.mock.calls[0][0]).toContain(
      '00:00:00,000 --> 00:00:06,258',
    );
    expect(writeTextMock.mock.calls[0][0]).not.toContain('WEBVTT');
    expect(screen.getByTestId('notice')).toHaveTextContent('已复制 SRT');

    fireEvent.click(screen.getByRole('tab', { name: 'VTT' }));
    expect(screen.getByRole('tab', { name: 'VTT' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const vttPreview = screen.getByTestId('export-preview');
    expect(vttPreview.textContent?.startsWith('WEBVTT\n\n')).toBe(true);
    expect(vttPreview.textContent).toContain('00:00:00.000 --> 00:00:06.258');

    fireEvent.click(screen.getByRole('button', { name: '复制 VTT' }));
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledTimes(2));
    expect(writeTextMock.mock.calls[1][0]).toContain('WEBVTT');
    expect(screen.getByTestId('notice')).toHaveTextContent('已复制 VTT');

    fireEvent.click(screen.getByRole('button', { name: '关闭提示' }));
    expect(screen.queryByTestId('notice')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: '分镜预览' }));
    expect(
      screen.getByRole('list', { name: '字幕镜头列表' }),
    ).toBeInTheDocument();
  });

  it('空输出与剪贴板不可用时给出可理解的错误提示', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '清空' }));
    fireEvent.click(screen.getByRole('button', { name: '复制 SRT' }));
    expect(screen.getByTestId('notice')).toHaveTextContent(
      '当前没有可复制的字幕',
    );
    expect(writeTextMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '载入示例' }));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    fireEvent.click(screen.getByRole('button', { name: '复制 SRT' }));
    await waitFor(() =>
      expect(screen.getByTestId('notice')).toHaveTextContent(
        '剪贴板不可用，请切换到对应文本标签手动全选复制。',
      ),
    );

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    fireEvent.click(screen.getByRole('button', { name: '复制 SRT' }));
    await waitFor(() =>
      expect(screen.getByTestId('notice')).toHaveTextContent('剪贴板不可用'),
    );
  });

  it('按当前格式生成下载文件名并释放 Blob URL', () => {
    const downloadState: { name?: string; href?: string } = {};
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadState.name = this.download;
        downloadState.href = this.href;
      });
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '下载 .srt' }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(downloadState.name).toBe('captionfit.srt');
    expect(downloadState.href).toBe('blob:mock');
    const srtBlob = createObjectURLMock.mock.calls[0][0] as Blob;
    expect(srtBlob.type).toContain('application/x-subrip');
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock');
    expect(screen.getByTestId('notice')).toHaveTextContent(
      '已生成 captionfit.srt 下载',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'VTT' }));
    fireEvent.click(screen.getByRole('button', { name: '下载 .vtt' }));

    expect(clickSpy).toHaveBeenCalledTimes(2);
    expect(downloadState.name).toBe('captionfit.vtt');
    const vttBlob = createObjectURLMock.mock.calls[1][0] as Blob;
    expect(vttBlob.type).toContain('text/vtt');
    expect(screen.getByTestId('notice')).toHaveTextContent(
      '已生成 captionfit.vtt 下载',
    );
  });

  it('空字幕与下载 API 异常时不崩溃', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '清空' }));
    fireEvent.click(screen.getByRole('button', { name: '下载 .srt' }));
    expect(screen.getByTestId('notice')).toHaveTextContent(
      '当前没有可下载的字幕',
    );
    expect(createObjectURLMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '载入示例' }));
    createObjectURLMock.mockImplementationOnce(() => {
      throw new Error('blob unavailable');
    });
    fireEvent.click(screen.getByRole('button', { name: '下载 .srt' }));
    expect(screen.getByTestId('notice')).toHaveTextContent(
      '生成下载文件失败，请切换到文本标签手动复制。',
    );
  });
});

describe('TXT 导入', () => {
  it('导入有效文件后替换文稿、显示来源，并在手改后清除来源', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText('导入 TXT 文件');
    const file = new File(['导入的第一句。导入的第二句。'], '我的稿子.txt', {
      type: 'text/plain',
    });

    await user.upload(input, file);

    await waitFor(() =>
      expect(screen.getByLabelText('口播稿')).toHaveValue(
        '导入的第一句。导入的第二句。',
      ),
    );
    expect(screen.getByTestId('notice')).toHaveTextContent(
      '已导入 我的稿子.txt',
    );
    expect(screen.getByText(/已载入：我的稿子\.txt/)).toBeInTheDocument();
    expect(screen.getByTestId('stat-cues')).toHaveTextContent('01');

    fireEvent.change(screen.getByLabelText('口播稿'), {
      target: { value: '手动修改后的稿子。' },
    });
    expect(screen.queryByText(/已载入：我的稿子/)).not.toBeInTheDocument();
    expect(screen.getByText('换行分段 · 标点自动分句')).toBeInTheDocument();
  });

  it('空文件、超大文件与读取失败均保留原稿并提示', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText('导入 TXT 文件');

    await user.upload(
      input,
      new File(['   \n\t '], 'empty.txt', { type: 'text/plain' }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('notice')).toHaveTextContent('文件内容为空'),
    );
    expect(screen.getByLabelText('口播稿')).toHaveValue(SAMPLE_SCRIPT);

    const bigFile = new File(['x'], 'big.txt', { type: 'text/plain' });
    Object.defineProperty(bigFile, 'size', { value: 300_001 });
    await user.upload(input, bigFile);
    await waitFor(() =>
      expect(screen.getByTestId('notice')).toHaveTextContent('超过 300 KB'),
    );
    expect(screen.getByLabelText('口播稿')).toHaveValue(SAMPLE_SCRIPT);

    const broken = new File(['会失败的内容'], 'broken.txt', {
      type: 'text/plain',
    });
    Object.defineProperty(broken, 'text', {
      configurable: true,
      value: vi.fn().mockRejectedValue(new Error('read failed')),
    });
    await user.upload(input, broken);
    await waitFor(() =>
      expect(screen.getByTestId('notice')).toHaveTextContent(
        '读取文件失败，当前口播稿保持不变。',
      ),
    );
    expect(screen.getByLabelText('口播稿')).toHaveValue(SAMPLE_SCRIPT);
  });
});

describe('草稿自动保存与恢复', () => {
  it('从有效草稿恢复文稿与参数', () => {
    saveDraft({
      script: '恢复测试。恢复第二句。',
      options: {
        ...getDefaultOptions(),
        durationSeconds: 10,
        maxCharsPerLine: 8,
        gapMs: 0,
      },
    });

    render(<App />);

    expect(screen.getByLabelText('口播稿')).toHaveValue('恢复测试。恢复第二句。');
    expect(screen.getByLabelText('音频总时长')).toHaveValue(10);
    expect(screen.getByLabelText('单行上限')).toHaveValue(8);
    expect(screen.getByLabelText('段间停顿')).toHaveValue(0);
    expect(screen.getByTestId('stat-cues')).toHaveTextContent('01');
    expect(screen.getByTestId('stat-end')).toHaveTextContent('00:10.0');
  });

  it('损坏的草稿被安全忽略并回退到示例', () => {
    window.localStorage.setItem(STORAGE_KEY, '{broken json');

    render(<App />);

    expect(screen.getByLabelText('口播稿')).toHaveValue(SAMPLE_SCRIPT);
    expect(screen.getByTestId('stat-cues')).toHaveTextContent('10');
    expect(screen.getByTestId('risk-banner')).toHaveAttribute('data-tone', 'ok');
    expect(screen.getByTestId('stat-risk')).toHaveTextContent('0');
  });
});

describe('风险清单与镜头定位', () => {
  const useFiveCuesWithWarnings = () => {
    fireEvent.change(screen.getByLabelText('口播稿'), {
      target: { value: '第一句。\n第二句。\n第三句。\n第四句。\n第五句。' },
    });
    fireEvent.change(screen.getByLabelText('音频总时长'), {
      target: { value: '1' },
    });
    fireEvent.change(screen.getByLabelText('语速上限'), {
      target: { value: '1' },
    });
  };

  const locatedCues = () =>
    Array.from(document.querySelectorAll('[data-located="true"]'));

  it('完整风险清单列出全部五条警告，不截断，每条都有定位按钮', () => {
    render(<App />);
    useFiveCuesWithWarnings();

    expect(screen.getByTestId('stat-risk')).toHaveTextContent('5');
    const riskList = screen.getByRole('region', { name: '风险清单' });
    const items = within(riskList).getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('提示');
    expect(items[0]).toHaveTextContent('第 1 个镜头语速');
    expect(items[4]).toHaveTextContent('第 5 个镜头语速');
    expect(
      within(riskList).getAllByRole('button', {
        name: /定位到第 \d+ 个镜头/,
      }),
    ).toHaveLength(5);
    expect(screen.queryByText(/还有 \d+ 条/)).not.toBeInTheDocument();
    expect(screen.getByTestId('risk-banner')).toHaveTextContent(
      '完整清单见下方',
    );
  });

  it('全局错误标为全局参数，不提供定位按钮；无风险时不渲染清单', () => {
    render(<App />);
    expect(screen.queryByTestId('risk-list')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('音频总时长'), {
      target: { value: '0' },
    });

    const riskList = screen.getByRole('region', { name: '风险清单' });
    const items = within(riskList).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('错误');
    expect(items[0]).toHaveTextContent('音频总时长必须大于 0 秒。');
    expect(items[0]).toHaveTextContent('全局参数');
    expect(within(riskList).queryByRole('button')).not.toBeInTheDocument();
  });

  it('从 SRT 与 VTT 标签定位都会切回分镜预览并滚动、聚焦、高亮', async () => {
    render(<App />);
    useFiveCuesWithWarnings();
    fireEvent.click(screen.getByRole('tab', { name: 'SRT' }));
    expect(
      screen.queryByRole('list', { name: '字幕镜头列表' }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 3 个镜头' }),
    );

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: '分镜预览' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    const cue3 = await screen.findByTestId('cue-3');
    await waitFor(() => expect(cue3).toHaveAttribute('data-located', 'true'));
    expect(cue3).toHaveClass('cue--located');
    expect(cue3).toHaveAttribute('aria-current', 'true');
    expect(cue3).toHaveFocus();
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
    });

    fireEvent.click(screen.getByRole('tab', { name: 'VTT' }));
    await waitFor(() => expect(locatedCues()).toHaveLength(0));
    expect(screen.getByRole('tab', { name: 'VTT' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 2 个镜头' }),
    );
    const cue2 = await screen.findByTestId('cue-2');
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: '分镜预览' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    await waitFor(() => expect(cue2).toHaveAttribute('data-located', 'true'));
    expect(cue2).toHaveFocus();
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(2);
  });

  it('重复点击同一项仍会重新定位，切换目标后只保留一个高亮', async () => {
    render(<App />);
    useFiveCuesWithWarnings();
    const locate4 = screen.getByRole('button', {
      name: '定位到第 4 个镜头',
    });

    fireEvent.click(locate4);
    await waitFor(() =>
      expect(screen.getByTestId('cue-4')).toHaveAttribute(
        'data-located',
        'true',
      ),
    );
    expect(screen.getAllByText('当前定位')).toHaveLength(1);
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);

    fireEvent.click(locate4);
    await waitFor(() => expect(scrollIntoViewMock).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId('cue-4')).toHaveFocus();
    expect(locatedCues()).toHaveLength(1);

    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 2 个镜头' }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('cue-2')).toHaveAttribute(
        'data-located',
        'true',
      ),
    );
    expect(screen.getByTestId('cue-4')).not.toHaveAttribute('data-located');
    expect(screen.getAllByText('当前定位')).toHaveLength(1);
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(3);
  });

  it('修改口播稿或参数会清除定位，之后仍能重新定位', async () => {
    render(<App />);
    useFiveCuesWithWarnings();
    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 2 个镜头' }),
    );
    await waitFor(() => expect(locatedCues()).toHaveLength(1));

    fireEvent.change(screen.getByLabelText('口播稿'), {
      target: {
        value: '新稿第一句。\n新稿第二句。\n新稿第三句。\n新稿第四句。\n新稿第五句。',
      },
    });
    await waitFor(() => expect(locatedCues()).toHaveLength(0));
    expect(screen.queryByText('当前定位')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 3 个镜头' }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('cue-3')).toHaveAttribute(
        'data-located',
        'true',
      ),
    );

    fireEvent.change(screen.getByLabelText('单行上限'), {
      target: { value: '12' },
    });
    await waitFor(() => expect(locatedCues()).toHaveLength(0));
  });

  it('手动切换标签、载入示例、恢复默认与清空都会清除定位', async () => {
    render(<App />);
    useFiveCuesWithWarnings();
    const locate2 = () =>
      fireEvent.click(
        screen.getByRole('button', { name: '定位到第 2 个镜头' }),
      );
    const expectCleared = () =>
      waitFor(() => expect(locatedCues()).toHaveLength(0));

    locate2();
    await waitFor(() => expect(locatedCues()).toHaveLength(1));
    fireEvent.click(screen.getByRole('tab', { name: 'SRT' }));
    await expectCleared();
    fireEvent.click(screen.getByRole('tab', { name: '分镜预览' }));
    expect(locatedCues()).toHaveLength(0);

    locate2();
    await waitFor(() => expect(locatedCues()).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: '载入示例' }));
    await expectCleared();

    locate2();
    await waitFor(() => expect(locatedCues()).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: '恢复默认' }));
    await expectCleared();
    expect(
      screen.queryByRole('region', { name: '风险清单' }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('音频总时长'), {
      target: { value: '1' },
    });
    fireEvent.change(screen.getByLabelText('语速上限'), {
      target: { value: '1' },
    });
    locate2();
    await waitFor(() => expect(locatedCues()).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: '清空' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('list', { name: '字幕镜头列表' }),
      ).not.toBeInTheDocument(),
    );
    expect(locatedCues()).toHaveLength(0);
  });

  it('导入 TXT 后清除定位；缺少 scrollIntoView 时仍聚焦目标镜头', async () => {
    const user = userEvent.setup();
    render(<App />);
    useFiveCuesWithWarnings();
    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 2 个镜头' }),
    );
    await waitFor(() => expect(locatedCues()).toHaveLength(1));

    await user.upload(
      screen.getByLabelText('导入 TXT 文件'),
      new File(['导入第一句。导入第二句。导入第三句。'], '改稿.txt', {
        type: 'text/plain',
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('口播稿')).toHaveValue(
        '导入第一句。导入第二句。导入第三句。',
      ),
    );
    expect(locatedCues()).toHaveLength(0);
    expect(screen.getByTestId('stat-risk')).toHaveTextContent('1');

    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    scrollIntoViewMock.mockClear();
    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 1 个镜头' }),
    );

    const cue1 = screen.getByTestId('cue-1');
    await waitFor(() => expect(cue1).toHaveAttribute('data-located', 'true'));
    expect(cue1).toHaveFocus();
    expect(scrollIntoViewMock).not.toHaveBeenCalled();
  });

  it('prefers-reduced-motion 时改用即时滚动', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    render(<App />);
    useFiveCuesWithWarnings();

    fireEvent.click(
      screen.getByRole('button', { name: '定位到第 2 个镜头' }),
    );
    const cue2 = await screen.findByTestId('cue-2');
    await waitFor(() => expect(cue2).toHaveAttribute('data-located', 'true'));
    expect(cue2).toHaveFocus();
    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: 'auto',
      block: 'center',
    });
  });
});
