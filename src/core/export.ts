import { formatSrtTime, formatVttTime } from './timing';
import type { CaptionCue } from './types';

/** 序列化为 SubRip（.srt）。空镜头列表返回空字符串。 */
export function toSrt(cues: readonly CaptionCue[]): string {
  if (cues.length === 0) return '';
  return (
    cues
      .map(
        (cue, index) =>
          `${index + 1}\n${formatSrtTime(cue.startMs)} --> ${formatSrtTime(cue.endMs)}\n${cue.lines.join('\n')}`,
      )
      .join('\n\n') + '\n'
  );
}

/** 序列化为 WebVTT（.vtt）。空镜头列表仍返回合法的 WEBVTT 文件头。 */
export function toVtt(cues: readonly CaptionCue[]): string {
  if (cues.length === 0) return 'WEBVTT\n';
  return (
    `WEBVTT\n\n${cues
      .map(
        (cue) =>
          `${formatVttTime(cue.startMs)} --> ${formatVttTime(cue.endMs)}\n${cue.lines.join('\n')}`,
      )
      .join('\n\n')}\n`
  );
}

