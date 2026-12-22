/**
 * Mock implementation of ink and ink-* packages for testing
 */

export const render = vi.fn(() => ({
  unmount: vi.fn(),
  waitUntilExit: vi.fn().mockResolvedValue(undefined),
  clear: vi.fn(),
}));

export const Box = 'div';
export const Text = 'span';
export const useApp = vi.fn(() => ({ exit: vi.fn() }));
export const useInput = vi.fn();
export const useStdin = vi.fn(() => ({ stdin: process.stdin, isRawModeSupported: false }));
export const useStdout = vi.fn(() => ({ stdout: process.stdout }));

// Default export for ink-select-input and ink-spinner
const MockComponent = () => null;
export default MockComponent;
