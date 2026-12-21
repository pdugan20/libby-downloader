# libby-downloader

[![CI](https://github.com/pdugan20/libby-downloader/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/pdugan20/libby-downloader/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/pdugan20/libby-downloader)](https://github.com/pdugan20/libby-downloader/releases/latest)
[![License](https://img.shields.io/github/license/pdugan20/libby-downloader)](LICENSE)

A Chrome extension and CLI for downloading audiobooks from Libby for offline listening. The extension grabs files directly from Libby; the CLI tags MP3s with title, author, narrator, and cover art, or merges chapters into a single M4B audiobook with chapter markers.

## Setup

Requires Node.js 26.15.1+ (26.x), npm 11.19+ (11.x), and Chrome. CLI and MCP users also need `ffprobe` from FFmpeg on their PATH.

```bash
git clone https://github.com/pdugan20/libby-downloader.git
cd libby-downloader
npm ci
npm run build:extension
```

Load the extension in Chrome:

1. Navigate to `chrome://extensions/`
2. Enable "Developer mode" (top-right toggle)
3. Click "Load unpacked" and select the `chrome-extension` folder

To use the CLI (optional):

```bash
npm run build && npm link
```

For an existing installation, see [Upgrading](docs/upgrading.md).

## Usage

### Downloading

Open an audiobook in Libby, then click the download button in the top-right navigation bar. Files save to `~/Downloads/libby-downloads/[Book Title] ([Libby title ID])/`, so books with the same title stay separate.

To start a download from the terminal instead, copy the address of the open audiobook and run:

```bash
libby download https://libbyapp.com/open/loan/123456/7890123 --tag --merge
```

This opens the loan in Chrome, where the extension starts the download on its own, then waits for every chapter and optionally tags and merges the book.

### CLI

The CLI provides tagging and merging for downloaded books. Run `libby` for the interactive menu, or use commands directly:

```bash
libby                      # Interactive menu
libby list                 # List all downloaded books
libby download <loan-url>  # Download a loan through Chrome (--tag, --merge)
libby tag                  # Tag MP3 files with metadata (interactive)
libby tag ~/path/to/book/  # Tag a specific folder
libby merge                # Merge chapters into M4B audiobook (interactive)
libby merge ~/path/to/book/
```

Options:

- `--data-dir <path>` — Change where the CLI reads files; Chrome's download location stays unchanged
- `--title`, `--author`, `--narrator`, `--cover-url` — Override tag metadata
- `--verbose` — Enable debug logging

### MCP

The local MCP server lets an agent list downloaded books, start a loan download,
tag chapters, and merge an M4B. Downloads use the same signed-in Chrome and
extension as the CLI. Chrome still opens, but no browser clicks or playback are
needed. This does not provide a headless or browser-free download path.

Build with `npm run build:cli`, then add this to your MCP client's configuration
(replace the repository path with your checkout):

```json
{
  "mcpServers": {
    "libby": {
      "command": "node",
      "args": ["/absolute/path/to/libby-downloader/dist/mcp.js"]
    }
  }
}
```

After `npm link`, the executable is also available as `libby-mcp`.
Use an absolute Node executable path if your client doesn't inherit your shell's
Node setup. See [docs/mcp.md](docs/mcp.md) for tool arguments and job handling.

## Development

```bash
npm run build              # Build CLI and extension
npm run dev -- list        # Run CLI without building
npm run dev:extension      # Watch mode for extension
npm run check-all          # Full validation (typecheck, lint, format, test)
npm test                   # Run unit tests
npm run test:cli           # Run CLI integration tests against fixtures
```

See [docs/architecture.md](docs/architecture.md) for system design and [docs/releasing.md](docs/releasing.md) for the release process.

## Disclaimer

This tool is for educational purposes only. Users are responsible for complying with their library's terms of service and respecting copyright agreements.
