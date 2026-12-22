/**
 * Mock Chrome APIs for testing
 */

export const mockChrome = {
  downloads: {
    download: vi.fn().mockResolvedValue(1),
    search: vi.fn().mockResolvedValue([
      {
        id: 1,
        state: 'complete',
        filename: '/path/to/file.mp3',
      },
    ]),
    onChanged: {
      addListener: vi.fn(),
    },
  },
  runtime: {
    sendMessage: vi.fn().mockResolvedValue({ success: true }),
    onMessage: {
      addListener: vi.fn(),
    },
  },
  tabs: {
    sendMessage: vi.fn().mockResolvedValue({}),
  },
};

// Setup global chrome object for tests
(global as any).chrome = mockChrome;

export const resetChromeMocks = () => {
  mockChrome.downloads.download.mockClear();
  mockChrome.downloads.search.mockClear();
  mockChrome.runtime.sendMessage.mockClear();
  mockChrome.tabs.sendMessage.mockClear();
};
