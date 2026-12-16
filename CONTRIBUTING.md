# Contributing to AI Relay

Thanks for helping! AI Relay is a small Electron app, so the contribution surface is manageable.

## Development setup

```bash
git clone https://github.com/Tenka2/ai-relay.git
cd ai-relay
npm ci
npm start          # production-ish run
npm run dev        # same, with renderer DevTools available
```

If Electron's binary is missing after `npm ci` (npm 12+ blocks install scripts by default):

```bash
node node_modules/electron/install.js
```

`npm audit` may report advisories in Electron's packaging/build tooling (electron-builder, appimagetool,
etc.). Those packages are only used at build time and are not part of the shipped app or its runtime
dependencies.

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests (`node:test`), no Electron needed |
| `npm run check` | Syntax check of main / preload / renderer files |
| `npm run icon` | Regenerate `build/icon.png` from `build/icon.svg` |
| `npm run dist` | Build Linux AppImage and `.deb` into `dist/` |
| `npm run dist:win` | Build Windows NSIS installer into `dist/` (run on Windows) |
| `npm run dist:dir` | Unpacked Linux build for quick manual testing |

## Project layout

```
src/main/index.js         app bootstrap, window creation, IPC, commands
src/main/view-manager.js  one WebContentsView per service, switching, sessions
src/main/identity.js      User-Agent / Client Hints spoofing per session
src/main/services.js      default services + services.json loading
src/main/store.js         debounced atomic JSON config store
src/preload/preload.js    contextBridge API exposed to the chrome UI
src/renderer/             tabs, toolbar, command palette (vanilla JS + CSS)
src/shared/               pure helpers used by main, preload and tests
test/                     node:test suites for src/shared
scripts/check-sessions.sh git guard: refuses tracked cookies / session profiles
electron-builder.yml     Linux (AppImage, deb) and Windows (NSIS) packaging config
packaging/arch/PKGBUILD  Arch package (ai-relay-bin) repackaging the release AppImage
```

## Rules of the road

- **Keep the renderer dependency-free.** No bundler, no framework. The CSP is strict on purpose.
- **Remote pages stay sandboxed.** Never enable `nodeIntegration`, never disable `sandbox` or
  `contextIsolation` for a `WebContentsView`.
- **No telemetry, no remote config, no third-party scripts** in the chrome UI.
- **Never commit session data.** `~/.config/ai-relay` holds cookies that grant account access
  without a password. `npm run check:sessions` (part of `npm run check`, CI and releases) rejects
  tracked `Cookies`, `Partitions/`, `Local Storage/`, `Session Storage/`, `IndexedDB/` and
  `Service Worker/` entries. If session data was committed by accident, remove it from git history
  and log out of the affected services.
- **Pure logic goes to `src/shared/`** with a test in `test/`. If you change link policy, service
  validation, shortcuts or zoom, add/adjust tests.
- **Keep the service config backward compatible.** Unknown fields in `services.json` must be ignored,
  invalid entries skipped with a warning.
- Match the existing style: CommonJS, 2-space indentation, single quotes, semicolons, small functions.

## Testing your change

1. `npm test && npm run check` (the check also enforces the no-session-data guard).
2. `npm start`, then verify:
   - all three services load and keep their sessions after switching;
   - `Ctrl+1/2/3`, `Ctrl+Tab`, `Ctrl+K`, zoom and reload work while a page has focus;
   - links to sibling subdomains and other domains open in the system browser;
   - “Continue with Google” opens an in-app popup (not an external browser);
   - microphone / clipboard / notification permissions work on the service origin and are denied for
     any other origin; camera and pointer lock are always denied.
3. If you touched packaging, run `npm run dist` and install the produced `.deb` or run the AppImage;
   on Windows also run `npm run dist:win` and check the installer.
4. When releasing, bump `pkgver` and `sha256sums` in `packaging/arch/PKGBUILD` to the AppImage's
   checksum from the new release's `SHA256SUMS`.

## Commits and pull requests

- Keep commits focused; use imperative messages (`Fix zoom persistence`, `Add custom service
  validation`).
- Describe the user-visible effect and how you tested it.
- UI changes: attach a screenshot or short screen recording.
- Report bugs with distro, desktop environment (X11/Wayland), AI Relay version and the exact error.
- Security issues: please use GitHub's private vulnerability reporting instead of a public issue.

## Release process (maintainers)

1. Bump `version` in `package.json`.
2. Commit and tag: `git tag v0.1.0 && git push --tags`.
3. The `Release` workflow builds the Linux AppImage + `.deb` and the Windows NSIS installer, writes
   `SHA256SUMS` and publishes a GitHub release.
