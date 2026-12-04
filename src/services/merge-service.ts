/**
 * MergeService - Combines MP3 chapters into a single M4B audiobook
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import * as os from 'os';
import { execFile } from 'node:child_process';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { logger } from '../utils/logger';
import { assertRegularChild, writeAtomicOutput } from '../utils/atomic-output';

// Set ffmpeg path to bundled binary
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

interface BookMetadata {
  metadata: {
    title: string;
    authors: string[];
    narrator?: string;
    narrators?: string[];
    coverUrl?: string;
    description?: string | { full: string; short: string };
  };
  chapters: Array<{
    index: number;
    title: string;
    duration: number;
  }>;
  toc?: Array<{
    title: string;
    partIndex: number;
    offsetSeconds: number;
  }>;
}

interface ChapterInfo {
  file: string;
  filePath: string;
  index: number;
  title: string;
  startTime: number;
  endTime: number;
  duration: number;
}

export interface MergeResult {
  outputPath: string;
  outputFilename: string;
  fileSize: number;
}

export interface MergeOptions {
  onStageChange?: (stage: string) => void;
  onMergeStart?: (totalDurationSecs: number, chapterCount: number) => void;
  onMergeProgress?: (timemark: string) => void;
  onComplete?: (filename: string, fileSize: number) => void;
  signal?: AbortSignal;
  force?: boolean;
}

export class MergeService {
  /**
   * Merge all chapter MP3 files in a folder into a single M4B audiobook
   */
  async mergeFolder(folderPath: string, options?: MergeOptions): Promise<MergeResult> {
    options?.signal?.throwIfAborted();
    const resolved = path.resolve(folderPath);

    // Validate folder
    const stat = await fs.stat(resolved);
    if (!stat.isDirectory()) {
      throw new Error(`Not a directory: ${resolved}`);
    }

    // Load metadata
    options?.onStageChange?.('Loading metadata...');
    const metadata = await this.loadMetadata(resolved);

    // Find chapter files
    options?.onStageChange?.('Finding chapters...');
    const chapterFiles = await this.findChapterFiles(resolved);
    for (const file of chapterFiles) await assertRegularChild(resolved, file);

    // Calculate chapter timestamps
    options?.onStageChange?.('Calculating timestamps...');
    const chapters = await this.calculateChapterInfo(
      resolved,
      chapterFiles,
      metadata,
      options?.signal
    );
    options?.signal?.throwIfAborted();

    // Create temp directory
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'libby-merge-'));

    try {
      // Generate merge files
      options?.onStageChange?.('Preparing merge files...');

      const concatFilePath = path.join(tmpDir, 'concat.txt');
      await this.createConcatFile(chapterFiles, resolved, concatFilePath);

      const metadataFilePath = path.join(tmpDir, 'metadata.txt');
      await this.generateMetadataFile(metadata, chapters, metadataFilePath);

      let coverArtPath: string | null = null;
      if (metadata.metadata.coverUrl) {
        coverArtPath = await this.downloadCoverArt(
          metadata.metadata.coverUrl,
          path.join(tmpDir, 'cover.jpg'),
          options?.signal
        );
      }

      // Prepare output file
      const sanitizedTitle = this.sanitizeFilename(metadata.metadata.title);
      const outputFilename = `${sanitizedTitle}.m4b`;
      const outputPath = path.join(resolved, outputFilename);

      // Execute merge
      const totalDurationSecs = chapters.reduce(
        (maximum, chapter) => Math.max(maximum, chapter.endTime / 1000),
        0
      );
      options?.onStageChange?.(`Merging ${chapters.length} chapters...`);
      options?.onMergeStart?.(totalDurationSecs, chapters.length);
      const fileSize = await writeAtomicOutput(
        outputPath,
        async (stagedPath) => {
          await this.executeMerge(
            concatFilePath,
            metadataFilePath,
            coverArtPath,
            stagedPath,
            (timemark) => {
              options?.onMergeProgress?.(timemark);
            },
            options?.signal
          );
        },
        { overwrite: options?.force ?? false, signal: options?.signal }
      );

      // Completion observes the committed file. A UI callback must not turn a
      // successful commit into a misleading failed-media result.
      try {
        options?.onComplete?.(outputFilename, fileSize);
      } catch {
        logger.debug('Merge completed, but its completion callback failed');
      }

      return { outputPath, outputFilename, fileSize };
    } finally {
      // Cleanup temp directory
      try {
        await fs.rm(tmpDir, { recursive: true, force: true });
      } catch {
        logger.debug('Failed to clean up temp directory');
      }
    }
  }

  /**
   * Load and validate book metadata from metadata.json
   */
  private async loadMetadata(folderPath: string): Promise<BookMetadata> {
    const metadataPath = path.join(folderPath, 'metadata.json');

    try {
      const content = await fs.readFile(metadataPath, 'utf-8');
      const metadata = JSON.parse(content) as BookMetadata;

      if (!metadata.metadata?.title) {
        throw new Error('metadata.json missing required field: title');
      }
      if (!metadata.metadata?.authors || metadata.metadata.authors.length === 0) {
        throw new Error('metadata.json missing required field: authors');
      }
      if (!metadata.chapters || metadata.chapters.length === 0) {
        throw new Error('metadata.json has no chapters');
      }

      return metadata;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error('metadata.json not found. Download book metadata first.');
      }
      throw error;
    }
  }

  /**
   * Find and validate all chapter MP3 files
   */
  private async findChapterFiles(folderPath: string): Promise<string[]> {
    const files = await fs.readdir(folderPath);
    const chapterFiles = files
      .filter((f) => f.startsWith('chapter-') && f.endsWith('.mp3'))
      .sort((a, b) => {
        const numA = parseInt(a.match(/chapter-(\d+)/)?.[1] || '0', 10);
        const numB = parseInt(b.match(/chapter-(\d+)/)?.[1] || '0', 10);
        return numA - numB;
      });

    if (chapterFiles.length === 0) {
      throw new Error('No chapter MP3 files found. Download chapters first.');
    }

    return chapterFiles;
  }

  /**
   * Get duration of an MP3 file using ffprobe
   */
  private async getAudioDuration(filePath: string, signal?: AbortSignal): Promise<number> {
    signal?.throwIfAborted();
    return new Promise((resolve, reject) => {
      execFile(
        process.env.FFPROBE_PATH || 'ffprobe',
        ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', filePath],
        { signal },
        (err, stdout) => {
          if (err) {
            reject(new Error(`Failed to probe ${filePath}: ${err.message}`));
            return;
          }
          try {
            const duration = Number(JSON.parse(stdout).format?.duration);
            if (!Number.isFinite(duration) || duration <= 0) {
              throw new Error(`Could not determine duration for ${filePath}`);
            }
            resolve(duration);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  /**
   * Calculate chapter info with timestamps
   */
  private async calculateChapterInfo(
    folderPath: string,
    chapterFiles: string[],
    metadata: BookMetadata,
    signal?: AbortSignal
  ): Promise<ChapterInfo[]> {
    // Probe each downloaded audio part to build the complete audiobook timeline.
    const partDurations: number[] = [];

    for (let i = 0; i < chapterFiles.length; i++) {
      signal?.throwIfAborted();
      const filePath = path.join(folderPath, chapterFiles[i]);

      let duration = 0;
      try {
        duration = await this.getAudioDuration(filePath, signal);
      } catch {
        signal?.throwIfAborted();
        duration = metadata.chapters[i]?.duration || 0;
      }

      if (!Number.isFinite(duration) || duration <= 0) {
        throw new Error(`Could not determine a valid duration for ${chapterFiles[i]}.`);
      }

      partDurations.push(duration);
    }

    const partStartTimes: number[] = [];
    let totalDuration = 0;

    for (const duration of partDurations) {
      partStartTimes.push(totalDuration);
      totalDuration += duration;
    }

    // Convert each TOC offset (relative to its audio part) into an absolute
    // timestamp in the concatenated audiobook.
    const toc = metadata.toc;
    if (toc && toc.length > 0) {
      const mapped = toc
        .filter(
          (entry) =>
            typeof entry.title === 'string' &&
            entry.title.trim().length > 0 &&
            Number.isInteger(entry.partIndex) &&
            entry.partIndex >= 0 &&
            entry.partIndex < chapterFiles.length &&
            Number.isFinite(entry.offsetSeconds) &&
            entry.offsetSeconds >= 0 &&
            entry.offsetSeconds < partDurations[entry.partIndex]
        )
        .map((entry) => ({
          title: entry.title.trim(),
          partIndex: entry.partIndex,
          absoluteStart: partStartTimes[entry.partIndex] + entry.offsetSeconds,
        }))
        .sort((a, b) => a.absoluteStart - b.absoluteStart);

      // Avoid generating a partial or misleading TOC if some entries are invalid.
      if (mapped.length === toc.length && mapped.length > 0) {
        const unique: typeof mapped = [];

        for (const entry of mapped) {
          const previous = unique[unique.length - 1];
          if (previous && Math.abs(previous.absoluteStart - entry.absoluteStart) < 0.001) {
            continue;
          }
          unique.push(entry);
        }

        if (unique.length > 0 && unique[0].absoluteStart < totalDuration) {
          return unique
            .map((entry, index) => {
              const endSeconds = unique[index + 1]?.absoluteStart ?? totalDuration;
              const file = chapterFiles[entry.partIndex];

              return {
                file,
                filePath: path.join(folderPath, file),
                index,
                title: entry.title,
                startTime: Math.floor(entry.absoluteStart * 1000),
                endTime: Math.floor(endSeconds * 1000),
                duration: endSeconds - entry.absoluteStart,
              };
            })
            .filter((chapter) => chapter.endTime > chapter.startTime);
        }
      }

      logger.debug(
        'Individual TOC data was incomplete or invalid; using audio-part chapters instead'
      );
    }

    // Backward-compatible fallback for older metadata.json files.
    const chapters: ChapterInfo[] = [];
    let currentTime = 0;

    for (let i = 0; i < chapterFiles.length; i++) {
      const file = chapterFiles[i];
      const duration = partDurations[i];
      const startTimeMs = Math.floor(currentTime * 1000);
      const endTimeMs = Math.floor((currentTime + duration) * 1000);

      chapters.push({
        file,
        filePath: path.join(folderPath, file),
        index: i,
        title: metadata.chapters[i]?.title || `Part ${i + 1}`,
        startTime: startTimeMs,
        endTime: endTimeMs,
        duration,
      });

      currentTime += duration;
    }

    return chapters;
  }

  /**
   * Create concat file listing all chapter MP3s
   */
  private async createConcatFile(
    chapterFiles: string[],
    folderPath: string,
    outputPath: string
  ): Promise<string> {
    const lines = chapterFiles.map((file) => {
      const fullPath = path.join(folderPath, file);
      const escapedPath = fullPath.replace(/'/g, "'\\''");
      return `file '${escapedPath}'`;
    });

    const content = lines.join('\n');
    await fs.writeFile(outputPath, content, 'utf-8');

    return outputPath;
  }

  /**
   * Generate FFmpeg metadata file (FFMETADATA1 format) with chapter markers
   */
  private async generateMetadataFile(
    metadata: BookMetadata,
    chapters: ChapterInfo[],
    outputPath: string
  ): Promise<string> {
    const lines: string[] = [';FFMETADATA1'];

    lines.push(`title=${metadata.metadata.title}`);
    lines.push(`artist=${metadata.metadata.authors.join(', ')}`);
    lines.push(`album=${metadata.metadata.title}`);
    lines.push('genre=Audiobook');

    const narrator =
      metadata.metadata.narrators?.filter(Boolean).join(', ') || metadata.metadata.narrator;
    if (narrator) {
      lines.push(`album_artist=${narrator}`);
    }

    const description =
      typeof metadata.metadata.description === 'string'
        ? metadata.metadata.description
        : metadata.metadata.description?.short || metadata.metadata.description?.full || '';

    if (description) {
      lines.push(`comment=${description}`);
    }

    for (const chapter of chapters) {
      lines.push('');
      lines.push('[CHAPTER]');
      lines.push('TIMEBASE=1/1000');
      lines.push(`START=${chapter.startTime}`);
      lines.push(`END=${chapter.endTime}`);
      lines.push(`title=${chapter.title}`);
    }

    const content = lines.join('\n');
    await fs.writeFile(outputPath, content, 'utf-8');

    return outputPath;
  }

  /**
   * Download cover art to temporary file
   */
  private async downloadCoverArt(
    coverUrl: string | undefined,
    outputPath: string,
    signal?: AbortSignal
  ): Promise<string | null> {
    if (!coverUrl) {
      return null;
    }

    try {
      const response = await fetch(coverUrl, { signal });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      await fs.writeFile(outputPath, buffer);
      return outputPath;
    } catch {
      signal?.throwIfAborted();
      return null;
    }
  }

  /**
   * Execute ffmpeg merge with progress reporting
   */
  private async executeMerge(
    concatFilePath: string,
    metadataFilePath: string,
    coverArtPath: string | null,
    outputPath: string,
    onProgress?: (timemark: string) => void,
    signal?: AbortSignal
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let stderrOutput = '';
      let killed = false;
      let onAbort: (() => void) | undefined;
      const cleanup = () => {
        if (onAbort) signal?.removeEventListener('abort', onAbort);
      };

      const command = ffmpeg()
        .input(concatFilePath)
        .inputOptions(['-f', 'concat', '-safe', '0'])
        .input(metadataFilePath)
        .inputOptions(['-f', 'ffmetadata']);

      const outputOptions = [
        '-map',
        '0:a:0',
        '-map_metadata',
        '1',
        '-c:a',
        'aac',
        '-b:a',
        '64k',
        '-ac',
        '2',
        '-movflags',
        '+faststart',
      ];

      if (coverArtPath) {
        command.input(coverArtPath);
        outputOptions.push('-map', '2:v:0', '-c:v', 'copy', '-disposition:v:0', 'attached_pic');
      }

      if (signal) {
        onAbort = () => {
          killed = true;
          command.kill('SIGKILL');
        };
        if (signal.aborted) {
          reject(new Error('Merge cancelled'));
          return;
        }
        signal.addEventListener('abort', onAbort, { once: true });
      }

      command
        .outputOptions(outputOptions)
        .output(outputPath)
        // Abort can arrive while fluent-ffmpeg prepares inputs, before ffmpegProc
        // exists. Recheck on start so a subsequently spawned process is killed.
        .on('start', () => {
          if (signal?.aborted) onAbort?.();
        })
        .on('progress', (progress) => {
          if (progress.timemark && onProgress) {
            onProgress(progress.timemark);
          }
        })
        .on('stderr', (stderrLine) => {
          stderrOutput += stderrLine + '\n';
        })
        .on('end', () => {
          cleanup();
          if (signal?.aborted) {
            reject(new Error('Merge cancelled'));
            return;
          }
          resolve();
        })
        .on('error', async (err) => {
          cleanup();
          if (killed) {
            // Clean up partial output file
            try {
              await fs.unlink(outputPath);
            } catch {
              // File may not exist yet
            }
            reject(new Error('Merge cancelled'));
            return;
          }
          logger.debug('FFmpeg stderr:\n' + stderrOutput);
          reject(new Error(`Failed to merge audiobook: ${err.message}`));
        })
        .run();
    });
  }

  /**
   * Sanitize filename for cross-platform compatibility
   */
  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[<>:"/\\|?*]/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/^\.+/, '')
      .trim();
  }
}
