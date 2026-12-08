# Libby Downloader

[![CI](https://github.com/grimrune54/libby-downloader/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/grimrune54/libby-downloader/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/grimrune54/libby-downloader)](https://github.com/grimrune54/libby-downloader/releases/latest) [![License](https://img.shields.io/github/license/grimrune54/libby-downloader)](https://github.com/grimrune54/libby-downloader/blob/main/LICENSE)

A Chrome extension and command-line tool for downloading audiobooks and magazines from Libby for offline use.

Libby Downloader supports audiobook chapter downloads, MP3 metadata tagging, M4B audiobook merging with chapter markers, and magazine extraction. Magazine pages can be downloaded and packaged into standalone EPUB files for offline reading.

## Features

### Audiobooks
- Download audiobook chapters directly through the Chrome extension.
- Keep individual book downloads organized in separate folders.
- Automatically tag MP3 files with book title, author, narrator, and cover art.
- Merge audiobook chapters into a single M4B file.
- Preserve chapter markers and organization in merged audiobooks.

### Magazines
- Detect supported Libby magazine reader pages.
- Extract magazine page images.
- Download and package magazine pages into standalone EPUB files.
- Generate EPUB metadata, navigation, and table of contents.
- Preserve page order for offline reading.

## Requirements

Before installing, make sure you have:

- **Node.js:** 24.x (version 24.19.0 or newer within the 24.x series).
- **npm:** 11.x (version 11.19.0 or newer within the 11.x series).
- **Google Chrome:** Required for the browser extension and browser-assisted downloads.
- **FFmpeg:** Required for CLI and MCP functionality that uses `ffprobe`.

You can check your installed versions with:

```bash
node --version
npm --version
```

FFmpeg must be installed and `ffprobe` must be accessible from your system PATH.

## Installation

There are two primary ways to use Libby Downloader:

1. The Chrome extension for downloading audiobooks and magazines.
2. The command-line interface (CLI) for audiobook tagging, merging, and download workflows.

### 1. Download the project

Download the latest source code from the [Releases page](https://github.com/grimrune54/libby-downloader/releases/latest), or clone the repository:

```bash
git clone https://github.com/grimrune54/libby-downloader.git
cd libby-downloader
```

Install dependencies:

```bash
npm ci
```

### 2. Build the Chrome extension

Run:

```bash
npm run build:extension
```

This generates the extension files in the `chrome-extension` directory.

### 3. Load the extension in Chrome

1. Open Google Chrome.
2. Navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle in the upper-right corner.
4. Click **Load unpacked**.
5. Select the `chrome-extension` folder inside the project directory.

The extension should now appear in your Chrome extensions list.

Keep the extension enabled while using Libby.

## Using the Extension

### Downloading Audiobooks

1. Open [Libby](https://libbyapp.com/) in Chrome.
2. Sign in and borrow an audiobook.
3. Open the audiobook's loan page.
4. Click the download button in the top-right navigation bar.
5. The extension will begin downloading the available audiobook chapters.

Downloaded files are saved to:

```text
~/Downloads/libby-downloads/
```

Each book gets its own folder containing its Libby title ID, helping prevent books with identical titles from being mixed together.

### Downloading Magazines

1. Open [Libby](https://libbyapp.com/) in Chrome.
2. Sign in and open a borrowed magazine.
3. Navigate to the magazine reader.
4. Allow the extension to detect the supported magazine reader.
5. Use the magazine download option provided by the extension.
6. The extension extracts the available page images and packages them into an EPUB file.

The resulting EPUB can be opened in compatible ebook readers and stored for offline reading.

**Note:** Magazine downloading depends on the supported Libby magazine reader being detected. Magazine page availability and extraction may vary depending on the publication and reader.

## Command-Line Interface (CLI)

The CLI provides additional functionality for managing downloaded audiobooks.

### Install the CLI

From the project directory, run:

```bash
npm run build
npm link
```

This builds the project and makes the `libby` command available from your terminal.

### Interactive Menu

Run:

```bash
libby
```

This opens the interactive menu, where you can browse downloaded books, tag MP3 files, and merge audiobook chapters.

### Available Commands

```bash
libby list
```

Lists downloaded books.

```bash
libby download <loan-url>
```

Starts a download for a Libby loan through Chrome.

```bash
libby tag
```

Interactively tags downloaded MP3 files.

```bash
libby tag ~/path/to/book/
```

Tags MP3 files in a specific folder.

```bash
libby merge
```

Opens the interactive audiobook merging menu.

```bash
libby merge ~/path/to/book/
```

Merges chapters from a specific audiobook folder into an M4B file.

### Download Options

You can also pass options when starting a download:

```bash
libby download <loan-url> --tag --merge
```

This requests automatic tagging and merging after the download completes.

Additional options:

| Option | Description |
|---|---|
| `--data-dir <path>` | Changes where the CLI reads downloaded files. Does not change Chrome's download location. |
| `--title` | Overrides the book title used for tagging. |
| `--author` | Overrides the author used for tagging. |
| `--narrator` | Overrides the narrator used for tagging. |
| `--cover-url` | Overrides the cover art URL used for tagging. |
| `--verbose` | Enables debug logging. |

## MCP Server

Libby Downloader includes a local Model Context Protocol (MCP) server.

The MCP server allows compatible AI clients to:
- List downloaded books.
- Start a Libby loan download.
- Tag audiobook chapters.
- Merge chapters into M4B audiobooks.

Downloads use the same signed-in Chrome browser and extension as the CLI. Chrome still opens, but no browser clicks or playback are needed. This is not a headless or browser-free download method.

### Build the MCP server

From the project directory:

```bash
npm run build:cli
```

### Configure your MCP client

Add the following configuration to your MCP client's configuration file. Replace the example path with the absolute path to your own project directory.

```json
{
  "mcpServers": {
    "libby": {
      "command": "node",
      "args": [
        "/absolute/path/to/libby-downloader/dist/mcp.js"
      ]
    }
  }
}
```

After running `npm link`, the `libby-mcp` executable is also available.

If your MCP client does not inherit your system's Node.js PATH, use the absolute path to your Node.js executable.

For available tools, arguments, and job handling, see [docs/mcp.md](docs/mcp.md).

## Development

Clone the repository and install dependencies:

```bash
npm ci
```

### Development Commands

| Command | Description |
|---|---|
| `npm run build` | Builds the CLI and Chrome extension. |
| `npm run build:cli` | Builds the CLI and MCP server. |
| `npm run build:extension` | Builds the Chrome extension. |
| `npm run dev -- list` | Runs the CLI without building first. |
| `npm run dev:extension` | Starts extension development watch mode. |
| `npm run check-all` | Runs the full validation suite. |
| `npm test` | Runs unit tests. |
| `npm run test:cli` | Runs CLI integration tests against fixtures. |
| `npm run extension:validate` | Validates the built extension. |

### Project Documentation

- [Architecture](docs/architecture.md)
- [MCP Documentation](docs/mcp.md)
- [Upgrading](docs/upgrading.md)
- [Release Process](docs/releasing.md)

## Troubleshooting

**Extension does not appear in Chrome**
- Make sure Developer mode is enabled.
- Verify that you selected the `chrome-extension` folder, not the project root.
- Rebuild the extension with `npm run build:extension`.

**Audiobook downloads do not start**
- Make sure you are signed in to Libby in Chrome.
- Verify that the extension is enabled.
- Open the actual audiobook loan page before starting a download.

**CLI command is not recognized**
- Make sure you ran `npm run build` and `npm link`.
- Restart your terminal and try again.
- Verify that Node.js and npm are installed and accessible from PATH.

**M4B merging does not work**
- Make sure FFmpeg is installed.
- Verify that `ffprobe` is accessible from your terminal.

**Magazine downloading does not appear**
- Make sure you are viewing a supported magazine reader page.
- Verify that the extension is loaded and enabled.
- Allow the reader page to finish loading before trying again.

For additional help, open an issue in the [GitHub repository](https://github.com/grimrune54/libby-downloader/issues).

## Disclaimer

This tool is intended for educational purposes. Users are responsible for complying with their library's terms of service and respecting copyright agreements. Only download and use content you are authorized to access.
