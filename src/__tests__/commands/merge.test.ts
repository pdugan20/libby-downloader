import type { Mocked, MockedClass } from 'vitest';
import { mergeBook } from '../../commands/merge';
import { MergeService } from '../../services/merge-service';

vi.mock('../../services/merge-service');

describe('mergeBook command', () => {
  let mockMergeService: Mocked<MergeService>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockMergeService = new MergeService() as Mocked<MergeService>;
    (MergeService as MockedClass<typeof MergeService>).mockImplementation(function () {
      return mockMergeService;
    });
  });

  it('should call MergeService.mergeFolder with correct path', async () => {
    mockMergeService.mergeFolder.mockResolvedValue({
      outputPath: '/test/book/Book.m4b',
      outputFilename: 'Book.m4b',
      fileSize: 1024,
    });

    await mergeBook('/test/book-folder');

    expect(mockMergeService.mergeFolder).toHaveBeenCalledWith('/test/book-folder');
  });

  it('should handle errors from MergeService', async () => {
    mockMergeService.mergeFolder.mockRejectedValue(new Error('Failed to merge'));

    await expect(mergeBook('/test/book')).rejects.toThrow('Failed to merge');
  });

  it('should pass force through to MergeService', async () => {
    mockMergeService.mergeFolder.mockResolvedValue({
      outputPath: '/test/book/Book.m4b',
      outputFilename: 'Book.m4b',
      fileSize: 1024,
    });

    await mergeBook('/test/book', { force: true });

    expect(mockMergeService.mergeFolder).toHaveBeenCalledWith('/test/book', { force: true });
  });
});
