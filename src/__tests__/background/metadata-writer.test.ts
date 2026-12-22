/**
 * Tests for metadata.json writing
 */

import type { Mock } from 'vitest';
import { MetadataWriter } from '../../background/metadata-writer';
import '../mocks/chrome.mock';

describe('MetadataWriter', () => {
  it('saves chapter titles and durations without signed chapter URLs', async () => {
    const writer = new MetadataWriter();

    await writer.saveMetadata(
      { title: 'Test Book', authors: ['Test Author'] },
      [
        {
          index: 0,
          title: 'Chapter 1',
          url: 'https://dewey-abc.listen.libbyapp.com/part-1.mp3?cmpt=secret-token',
          duration: 1800,
          startTime: 0,
        },
      ],
      'Test Book'
    );

    const { url, filename, conflictAction } = (chrome.downloads.download as Mock).mock.calls[0][0];
    const saved = JSON.parse(decodeURIComponent(url.split(',')[1]));

    expect(filename).toBe('libby-downloads/Test Book/metadata.json');
    expect(conflictAction).toBe('overwrite');
    expect(saved.chapters).toEqual([
      { index: 0, title: 'Chapter 1', duration: 1800, startTime: 0 },
    ]);
    expect(url).not.toContain('secret-token');
  });

  it('saves table-of-contents chapters for chapter markers in merged audiobooks', async () => {
    const writer = new MetadataWriter();
    const toc = [
      { title: 'Opening', partIndex: 0, offsetSeconds: 0 },
      { title: 'Crossing', partIndex: 0, offsetSeconds: 600 },
    ];

    await writer.saveMetadata(
      { title: 'Test Book', authors: ['Test Author'] },
      [],
      'Test Book',
      toc
    );

    const { url } = (chrome.downloads.download as Mock).mock.calls.at(-1)![0];
    const saved = JSON.parse(decodeURIComponent(url.split(',')[1]));

    expect(saved.toc).toEqual(toc);
  });
});
