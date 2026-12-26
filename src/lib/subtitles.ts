export type SubtitleCue = {
  start: number;
  end: number;
  text: string;
};

function parseTimestamp(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

export function parseSubtitleFile(content: string): SubtitleCue[] {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines[0].startsWith('WEBVTT') || lines[0].startsWith('NOTE')) continue;

    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const [startRaw, endRaw] = lines[timeLineIdx].split('-->');
    if (!startRaw || !endRaw) continue;
    const start = parseTimestamp(startRaw.split(' ')[0]);
    const end = parseTimestamp(endRaw.trim().split(' ')[0]);
    const text = lines
      .slice(timeLineIdx + 1)
      .join('\n')
      .replace(/<[^>]+>/g, '');
    if (text && end > start) {
      cues.push({ start, end, text });
    }
  }
  return cues;
}

export function extractStreamTags(name: string): string[] {
  const tags: string[] = [];
  if (/\b(2160p|4k)\b/i.test(name)) tags.push('4K');
  else if (/\b1080p\b/i.test(name)) tags.push('1080p');
  else if (/\b720p\b/i.test(name)) tags.push('720p');
  else if (/\b480p\b/i.test(name)) tags.push('480p');

  if (/\b(hevc|x265|h\.?265)\b/i.test(name)) tags.push('HEVC');
  else if (/\b(x264|h\.?264|avc)\b/i.test(name)) tags.push('H.264');

  if (/\bdual\s*audio\b/i.test(name)) tags.push('Dual Audio');
  if (/\bhindi\b/i.test(name)) tags.push('Hindi');
  if (/\benglish\b/i.test(name)) tags.push('English');
  if (/\btamil\b/i.test(name)) tags.push('Tamil');
  if (/\btelugu\b/i.test(name)) tags.push('Telugu');
  if (/\besub|sub\b/i.test(name)) tags.push('Sub');
  return tags.slice(0, 4);
}

export function extractAudioLanguage(name: string): string {
  if (/\bdual\s*audio\b/i.test(name)) return 'Dual Audio';
  if (/\bhindi\b/i.test(name)) return 'Hindi';
  if (/\benglish|eng\b/i.test(name)) return 'English';
  if (/\btamil\b/i.test(name)) return 'Tamil';
  if (/\btelugu\b/i.test(name)) return 'Telugu';
  if (/\bjapanese|jpn|sub\b/i.test(name)) return 'Japanese / Sub';
  if (/\bkorean|kor\b/i.test(name)) return 'Korean';
  return '';
}
