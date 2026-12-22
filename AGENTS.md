# Libby Downloader - Development Guide

## Work modes

- Default to exploration for design iterations, prototypes, and small changes. Make focused edits directly; do not require a formal spec, separate plan, worktree, or TDD.
- Apply production rigor when the user explicitly asks to ship, harden, prepare a release, or use strict TDD. Match verification to risk and obey any stronger test requirements below.
- Ask before deployments, production-data changes, live service mutations, schema migrations, or security-rule changes.

TypeScript CLI tool for managing audiobooks downloaded from Libby via Chrome extension.

## Code Review Rules

- Flag Libby session material, playback keys, signed chapter URLs, or raw account data
  exposed through logs, fixtures, error output, or persistence beyond the download flow.
- Flag unvalidated file paths, unsafe symlinks, overwrites outside the selected output,
  or tagging and merge failures that destroy existing files or original chapters.
- Flag runtime ES-module imports in Chrome content scripts, or service code that imports
  the Ink UI instead of reporting progress through callbacks.

## Common Commands

```bash
# Development
npm run dev                       # Run interactive CLI
npm run dev -- list               # List downloaded books
npm run dev -- tag                # Tag MP3 files
npm run dev -- merge              # Merge chapters into M4B audiobook
npm run dev -- download <loan-url> --tag --merge  # Start a download in Chrome and wait for it
npm run dev -- --data-dir ./fixtures  # Use test fixtures instead of real downloads

# Testing & Validation
npm test                          # Run Vitest unit tests
npm run test:cli                  # Run CLI integration tests against fixtures
npm run test:coverage             # Run tests with coverage report
npm run check-all                 # Full validation: typecheck + lint + format + test

# Fixtures
npm run fixtures                  # Generate test fixtures (tiny MP3s + metadata)
npm run fixtures:clean            # Remove generated fixtures

# Building
npm run build                     # Compile CLI TypeScript to dist/ (TypeScript 7, tests left out)
npm run build:extension           # Build extension for production (Vite)
npm run dev:extension             # Watch mode for extension development
npm run typecheck                 # Type check without emitting files (TypeScript 7)

# Code Quality
npm run lint                      # Check code with ESLint
npm run lint:fix                  # Auto-fix linting issues
npm run format                    # Format code with Prettier
npm run format:check              # Check if code is formatted

# Chrome Extension Validation
npm run extension:validate        # Lint extension manifest and code

# Releases
npm run release                   # Interactive release (bumps version, tags, pushes)
npm run release:dry               # Preview release without changes
```

## Entry Points

- `src/cli.ts` - CLI entry point (Commander.js + Ink render)
- `src/mcp.ts` - Local stdio MCP entry point (no Ink, credentials, or service logs)
- `src/mcp/` - Tool dispatch, bounded in-memory jobs, and book-folder validation
- `src/ui/ink/` - Ink components (App, BookList, BookSelect, InteractiveMenu, etc.)
- `src/index.ts` - Library exports
- `src/background/index.ts` - Extension service worker
- `src/content/index.ts` - Extension content script
- `src/iframe/extractor.ts` - BIF object extraction (MAIN world)
- `src/iframe/ui-injector.ts` - Download button injection (ISOLATED world)

## CRITICAL Rules

- Pre-commit hook auto-formats and lints staged files
- Pre-push hook runs full `check-all` suite + extension validation
- `any` types are ALLOWED in logger variadic parameters — don't "fix" these ESLint warnings
- UI uses Ink (React for terminals) — components in `src/ui/ink/`
- Services use progress callbacks, never import UI libraries directly
- Logger (`src/utils/logger.ts`) is for debug/verbose output only, not user-facing display
- Color palette: bold for titles, dimColor for secondary, green checkmarks only, cyan for commands/filenames
- Project is ESM (`"type": "module"`) — config files use `.cjs` extension
- Always set `DEBUG_MODE = false` in `src/shared/constants.ts` before production releases
- Don't test against real Libby — use mocks for all external dependencies

## Architecture

1. **Chrome Extension Downloads:**
   - User clicks extension button on Libby audiobook page
   - Extension extracts BIF object (book metadata) from page
   - Extension quietly seeks the paused player into each audio part and records the
     signed `?cmpt=` URL the player requests (no playback needed)
   - Downloads chapters sequentially via chrome.downloads API (500ms delays)
   - Saves metadata.json (without chapter URLs) alongside MP3 files in
     `<title> (<Libby title ID>)/`, replacing that book's earlier copies

2. **CLI Tags (Optional):**
   - Auto-discovers books in ~/Downloads/libby-downloads/ (override with `--data-dir`)
   - Reads metadata.json, embeds ID3 tags into MP3 files

3. **CLI Merges (Optional):**
   - Merges chapter MP3s into single M4B audiobook via fluent-ffmpeg
   - Embeds chapter markers, metadata, and cover art
   - Output: 64kbps AAC stereo

Extension handles ALL downloading. `libby download` only opens the loan in Chrome with an
autostart marker (`src/shared/autostart.ts`) and waits for the extension's files; the rest of
the CLI tags, merges, and lists.

## Debug Mode

`src/shared/constants.ts` — `DEBUG_MODE` flag:

- **true:** DEBUG level logging, stack traces, simulated downloads
- **false:** INFO level and above, real downloads only

## Code Style

- Prettier: single quotes, 100 char width, 2-space indent
- PascalCase: classes | camelCase: functions, variables | SCREAMING_SNAKE_CASE: constants
- Error handling: try/catch with `logger.error()`, cleanup in finally, `catch { }` without parameter

## TypeScript versions

The `typescript7` package is TypeScript 7, which builds and type checks the project. `typescript` stays on 6 for typescript-eslint, so use the npm scripts to compile.

## Testing

- **Unit tests:** `src/__tests__/` and `src/utils/__tests__/` (Vitest with jsdom)
- **Integration tests:** `npm run test:cli` runs CLI against generated fixtures
- **Fixtures:** `npm run fixtures` generates tiny MP3s in `fixtures/` (gitignored)
- **Large fixtures:** `bash scripts/generate-fixtures.sh --large` adds a 20-chapter book for progress testing
- **Slow mode:** `LIBBY_SLOW_MODE=1 npm run dev -- tag <folder>` adds 200ms delay per file for UI testing
- Chrome API mocks in `src/__tests__/mocks/`
- Coverage thresholds are in `vitest.config.mts`
- Conventional commits enforced via commitlint (commit-msg hook)

## Chrome Extension Build

**CRITICAL:** Content scripts CANNOT use ES module imports in Chrome extensions (MV3). Only background workers support `type:"module"`.

The build script (`scripts/build-extension.mjs`) compiles each entry as a self-contained IIFE bundle with all dependencies inlined.

**Extension validation** uses the dependency-free Chrome manifest validator in
`scripts/validate-extension.cjs`. It checks the manifest shape, referenced
files, path containment, and classic-script constraints for generated content
and background scripts.

**Debugging:**

- Content script errors: page DevTools console
- Background script errors: `chrome://extensions/` → Errors button
- Build/type errors: terminal output or `npm run typecheck`

## When Libby Changes

If downloads suddenly fail, check these in Chrome DevTools:

- `BIF` object structure (book/chapter metadata)
- Player seeking: `BIF.objects.compass.at({ floc })` and the quiet `BIF.objects.spool.seek(component, ms, true)`
- The player's audio requests: each part should load as `<part path>?cmpt=<token>`
- Extension button injection on audiobook pages
