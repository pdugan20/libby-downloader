import { setImmediate } from 'timers';
import { MergeService } from '../../services/merge-service';
import { createMockMetadata } from '../setup/fixtures/metadata.fixture';

// Mock dependencies
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    readdir: jest.fn(),
    stat: jest.fn(),
    access: jest.fn(),
    unlink: jest.fn(),
    mkdtemp: jest.fn(),
    rm: jest.fn(),
  },
}));

jest.mock('../../utils/atomic-output', () => ({
  assertRegularChild: jest.fn(async () => {}),
  writeAtomicOutput: jest.fn(
    async (
      destination: string,
      write: (file: string) => Promise<void>,
      options: { overwrite: boolean }
    ) => {
      const mockFs = jest.requireMock('fs').promises;
      try {
        await mockFs.access(destination);
        if (!options.overwrite) throw new Error('Output file already exists');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
      await write(destination);
      return (await mockFs.stat(destination)).size;
    }
  ),
}));

jest.mock('fluent-ffmpeg');
jest.mock('node:child_process', () => ({ execFile: jest.fn() }));
jest.mock('@ffmpeg-installer/ffmpeg', () => ({
  path: '/mock/ffmpeg',
}));

global.fetch = jest.fn() as jest.Mock;

import { promises as fs } from 'fs';
import ffmpeg from 'fluent-ffmpeg';
import { execFile } from 'node:child_process';

describe('MergeService', () => {
  let mergeService: MergeService;
  const mockFs = fs as jest.Mocked<typeof fs>;
  const mockFfmpeg = ffmpeg as jest.MockedFunction<typeof ffmpeg>;
  const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    mergeService = new MergeService();
    jest.clearAllMocks();

    // Setup default mocks
    mockFs.stat.mockResolvedValue({
      isDirectory: () => true,
      isFile: () => false,
    } as any);

    mockFs.readdir.mockResolvedValue(['chapter-1.mp3', 'chapter-2.mp3', 'metadata.json'] as any);

    mockFs.readFile.mockImplementation((path: any) => {
      if (path.includes('metadata.json')) {
        return Promise.resolve(JSON.stringify(createMockMetadata()));
      }
      return Promise.reject(new Error('File not found'));
    });

    mockFs.mkdtemp.mockResolvedValue('/tmp/libby-merge-abc123');
    mockFs.access.mockRejectedValue({ code: 'ENOENT' } as any);

    // Mock ffmpeg
    const mockCommand = {
      input: jest.fn().mockReturnThis(),
      inputOptions: jest.fn().mockReturnThis(),
      outputOptions: jest.fn().mockReturnThis(),
      output: jest.fn().mockReturnThis(),
      on: jest.fn(function (this: any, event: string, handler: any) {
        if (event === 'end') {
          setTimeout(() => handler(), 0);
        }
        return this;
      }),
      run: jest.fn(),
    };
    mockFfmpeg.mockReturnValue(mockCommand as any);

    // Mock ffprobe
    (execFile as unknown as jest.Mock).mockImplementation((_command, _args, _options, callback) =>
      callback(null, JSON.stringify({ format: { duration: 1800 } }))
    );

    // Mock fetch
    mockFetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(100),
    } as any);
  });

  describe('mergeFolder', () => {
    it('should merge chapters into M4B audiobook', async () => {
      const result = await mergeService.mergeFolder('/test/book');

      expect(result.outputPath).toContain('.m4b');
      expect(mockFs.writeFile).toHaveBeenCalled();
      expect(mockFfmpeg).toHaveBeenCalled();
    });

    it('should throw error if folder is not a directory', async () => {
      mockFs.stat.mockResolvedValue({
        isDirectory: () => false,
        isFile: () => true,
      } as any);

      await expect(mergeService.mergeFolder('/test/file.mp3')).rejects.toThrow('Not a directory');
    });

    it('should throw error if metadata.json is missing', async () => {
      mockFs.readFile.mockRejectedValue({ code: 'ENOENT' } as any);

      await expect(mergeService.mergeFolder('/test/book')).rejects.toThrow(
        'metadata.json not found'
      );
    });

    it('should throw error if metadata.json has no title', async () => {
      mockFs.readFile.mockImplementation((path: any) => {
        if (path.includes('metadata.json')) {
          return Promise.resolve(
            JSON.stringify({
              metadata: { authors: ['Test'] },
              chapters: [{ index: 0, title: 'Ch 1', duration: 100 }],
            })
          );
        }
        return Promise.reject(new Error('File not found'));
      });

      await expect(mergeService.mergeFolder('/test/book')).rejects.toThrow(
        'missing required field: title'
      );
    });

    it('should throw error if metadata.json has no authors', async () => {
      mockFs.readFile.mockImplementation((path: any) => {
        if (path.includes('metadata.json')) {
          return Promise.resolve(
            JSON.stringify({
              metadata: { title: 'Test', authors: [] },
              chapters: [{ index: 0, title: 'Ch 1', duration: 100 }],
            })
          );
        }
        return Promise.reject(new Error('File not found'));
      });

      await expect(mergeService.mergeFolder('/test/book')).rejects.toThrow(
        'missing required field: authors'
      );
    });

    it('should throw error if no chapter files found', async () => {
      mockFs.readdir.mockResolvedValue(['README.md', 'metadata.json'] as any);

      await expect(mergeService.mergeFolder('/test/book')).rejects.toThrow(
        'No chapter MP3 files found'
      );
    });

    it('should throw error if output file already exists', async () => {
      mockFs.access.mockResolvedValue(undefined);

      await expect(mergeService.mergeFolder('/test/book')).rejects.toThrow('already exists');
    });

    it('should replace an existing output file when force is enabled', async () => {
      mockFs.access.mockResolvedValue(undefined);

      const result = await mergeService.mergeFolder('/test/book', { force: true });

      expect(mockFs.unlink).not.toHaveBeenCalled();
      expect(result.outputPath).toMatch(/[\\/]test[\\/]book[\\/]Sample Audiobook\.m4b$/);
    });

    it('should handle cover art download failure gracefully', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const result = await mergeService.mergeFolder('/test/book');

      expect(result.outputPath).toContain('.m4b');
    });

    it('should clean up temp files after merge', async () => {
      await mergeService.mergeFolder('/test/book');

      expect(mockFs.rm).toHaveBeenCalledWith(
        '/tmp/libby-merge-abc123',
        expect.objectContaining({ recursive: true })
      );
    });

    it('should sanitize output filename', async () => {
      mockFs.readFile.mockImplementation((path: any) => {
        if (path.includes('metadata.json')) {
          const metadata = createMockMetadata({
            title: 'Book/Title:With*Bad?Chars',
          });
          return Promise.resolve(JSON.stringify(metadata));
        }
        return Promise.reject(new Error('File not found'));
      });

      const result = await mergeService.mergeFolder('/test/book');

      expect(result.outputPath).toContain('Book-Title-With-Bad-Chars.m4b');
    });

    it('should sort chapter files numerically', async () => {
      mockFs.readdir.mockResolvedValue([
        'chapter-10.mp3',
        'chapter-2.mp3',
        'chapter-1.mp3',
        'metadata.json',
      ] as any);

      await mergeService.mergeFolder('/test/book');

      const writeFileCalls = mockFs.writeFile.mock.calls;
      const concatFileCall = writeFileCalls.find((call) => call[0].toString().includes('concat'));

      expect(concatFileCall).toBeDefined();
      const concatContent = concatFileCall?.[1] as string;
      expect(concatContent).toMatch(/chapter-1.*chapter-2.*chapter-10/s);
    });

    it('should handle ffmpeg error', async () => {
      const mockCommand = {
        input: jest.fn().mockReturnThis(),
        inputOptions: jest.fn().mockReturnThis(),
        outputOptions: jest.fn().mockReturnThis(),
        output: jest.fn().mockReturnThis(),
        on: jest.fn(function (this: any, event: string, handler: any) {
          if (event === 'error') {
            setTimeout(() => handler(new Error('FFmpeg failed')), 0);
          }
          return this;
        }),
        run: jest.fn(),
      };
      mockFfmpeg.mockReturnValue(mockCommand as any);

      await expect(mergeService.mergeFolder('/test/book')).rejects.toThrow(
        'Failed to merge audiobook'
      );
    });

    it('should fallback to metadata duration if ffprobe fails', async () => {
      (execFile as unknown as jest.Mock).mockImplementation((_command, _args, _options, callback) =>
        callback(new Error('Probe failed'))
      );

      const result = await mergeService.mergeFolder('/test/book');

      expect(result.outputPath).toContain('.m4b');
    });

    it('should write plural narrators to M4B metadata', async () => {
      mockFs.readFile.mockImplementation((path: any) => {
        if (path.includes('metadata.json')) {
          const metadata = createMockMetadata();
          delete metadata.metadata.narrator;
          return Promise.resolve(
            JSON.stringify({
              ...metadata,
              metadata: {
                ...metadata.metadata,
                narrators: ['Narrator One', 'Narrator Two'],
              },
            })
          );
        }
        return Promise.reject(new Error('File not found'));
      });

      await mergeService.mergeFolder('/test/book');

      const metadataWrite = mockFs.writeFile.mock.calls.find((call) =>
        call[0].toString().includes('metadata.txt')
      );
      expect(metadataWrite?.[1]).toContain('album_artist=Narrator One, Narrator Two');
    });

    describe('table-of-contents chapters', () => {
      function useToc(toc: Array<{ title: string; partIndex: number; offsetSeconds: number }>) {
        mockFs.readFile.mockImplementation((path: any) => {
          if (path.includes('metadata.json')) {
            return Promise.resolve(JSON.stringify({ ...createMockMetadata(), toc }));
          }
          return Promise.reject(new Error('File not found'));
        });
      }

      async function mergedChapterLines(): Promise<string[]> {
        await mergeService.mergeFolder('/test/book');
        const metadataWrite = mockFs.writeFile.mock.calls.find((call) =>
          call[0].toString().includes('metadata.txt')
        );
        return (metadataWrite?.[1] as string)
          .split('\n')
          .filter((line) => /^(START|END|title)=/.test(line))
          .slice(1);
      }

      it('places a marker for each TOC chapter at its time in the merged audiobook', async () => {
        useToc([
          { title: 'Opening', partIndex: 0, offsetSeconds: 0 },
          { title: 'Crossing', partIndex: 0, offsetSeconds: 600 },
          { title: 'Arrival', partIndex: 1, offsetSeconds: 300 },
        ]);

        expect(await mergedChapterLines()).toEqual([
          'START=0',
          'END=600000',
          'title=Opening',
          'START=600000',
          'END=2100000',
          'title=Crossing',
          'START=2100000',
          'END=3600000',
          'title=Arrival',
        ]);
      });

      it('falls back to one marker per audio part when a TOC entry is outside its part', async () => {
        useToc([
          { title: 'Opening', partIndex: 0, offsetSeconds: 0 },
          { title: 'Too late', partIndex: 1, offsetSeconds: 1800 },
        ]);

        expect(await mergedChapterLines()).toEqual([
          'START=0',
          'END=1800000',
          'title=Chapter 1',
          'START=1800000',
          'END=3600000',
          'title=Chapter 2',
        ]);
      });
    });
  });
});

describe('FFmpeg cancellation lifecycle', () => {
  it('kills a process that starts after cancellation during asynchronous preparation', async () => {
    const ctrl = new AbortController();
    const handlers: Record<string, (...args: unknown[]) => void> = {};
    let started = false;
    let processKills = 0;
    const command = {
      input: jest.fn().mockReturnThis(),
      inputOptions: jest.fn().mockReturnThis(),
      outputOptions: jest.fn().mockReturnThis(),
      output: jest.fn().mockReturnThis(),
      on: jest.fn(function (
        this: unknown,
        event: string,
        handler: (...args: unknown[]) => void
      ): unknown {
        handlers[event] = handler;
        return this;
      }),
      kill: jest.fn(() => {
        if (started) {
          processKills++;
          setImmediate(() => handlers.error(new Error('killed')));
        }
      }),
      run: jest.fn(() => {
        ctrl.abort();
        setImmediate(() => {
          started = true;
          handlers.start();
          setImmediate(() => handlers.end());
        });
      }),
    };
    jest.mocked(ffmpeg).mockReturnValue(command as unknown as ReturnType<typeof ffmpeg>);
    const service = new MergeService() as unknown as {
      executeMerge: (
        concat: string,
        metadata: string,
        cover: string | null,
        output: string,
        progress: undefined,
        signal: AbortSignal
      ) => Promise<void>;
    };
    await expect(
      service.executeMerge(
        '/fixture/concat',
        '/fixture/metadata',
        null,
        '/fixture/staged.m4b',
        undefined,
        ctrl.signal
      )
    ).rejects.toThrow(/cancel/i);
    expect(processKills).toBe(1);
  });
});
