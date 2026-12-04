/**
 * Metadata Writer for Libby Downloader
 * Handles creation and saving of metadata.json files
 */

import type { BookMetadata, Chapter, TocChapter } from '../types/extension-book';
import { sanitizeFilename } from '../shared/validators';

export class MetadataWriter {
  /**
   * Save book metadata, audio parts, and individual TOC chapters.
   */
  async saveMetadata(
    metadata: BookMetadata,
    chapters: Chapter[],
    folderName: string,
    toc: TocChapter[] = []
  ): Promise<number> {
    // Signed audio URLs are not needed by the local merge process.
    const savedChapters = chapters.map(({ url: _url, ...chapter }) => chapter);

    const metadataContent = JSON.stringify(
      {
        metadata,
        chapters: savedChapters,
        toc,
      },
      null,
      2
    );

    const dataUrl = 'data:application/json;charset=utf-8,' + encodeURIComponent(metadataContent);

    const downloadId = await chrome.downloads.download({
      url: dataUrl,
      filename: `libby-downloads/${sanitizeFilename(folderName)}/metadata.json`,
      saveAs: false,
      conflictAction: 'overwrite',
    });

    return downloadId;
  }
}
