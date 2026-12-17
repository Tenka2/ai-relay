<div align="center">

<img src="build/icon.png" width="112" alt="AI Relay" />

# AI Relay

**Claude, ChatGPT and Gemini in one window — switch instantly.**

[![CI](https://github.com/Tenka2/ai-relay/actions/workflows/ci.yml/badge.svg)](https://github.com/Tenka2/ai-relay/actions/workflows/ci.yml)
[![Release](https://github.com/Tenka2/ai-relay/actions/workflows/release.yml/badge.svg)](https://github.com/Tenka2/ai-relay/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Українською](README.uk.md)

</div>

![AI Relay](docs/screenshot.jpg)

**AI Relay** is a desktop relay for Linux and Windows: three AI chat sites in one window, each with its
own isolated, persistent session. Sign in once, then jump between Claude, ChatGPT and Gemini without
re-authenticating, losing drafts or keeping a dozen browser tabs open.

It is **not** a proxy, an API client or a token manager. Real Chromium loads the real websites, so
subscriptions, chat history, voice mode, file uploads and every web feature work exactly as they do
in a browser.

> Status: early alpha (0.1.x). The main goal is reliable logins and fast switching on Linux and
> Windows.

## Features

- **Isolated sessions.** Every service has its own persistent profile (`persist:ai-relay-<id>`);
  cookies, localStorage and cache never mix. Logging out of one account does not touch the others.
- **Instant switching.** Pages are never reloaded when you switch tabs: scroll position, drafts and
  even streaming replies survive in the background.
- **Command palette** on `Ctrl+K` for services, navigation, zoom, language, logout and DevTools.
- **Titlebar zoom controls:** `− 100% +` lets you zoom the active page in, out or reset it with a
  click.
- **English / Ukrainian interface:** English by default, with an `EN / UK` switch in the titlebar
  (or via the command palette). The choice is saved.
- **Keyboard shortcuts:** `Ctrl+1…9`, `Ctrl+Tab`, `Alt+←/→`, `Ctrl+R`, `Ctrl+±`, `Ctrl+0`.
- **Safe links.** Third-party links go to your system browser; OAuth popups (Google, Apple, …) open
  in-app with the same session.
- **Custom services** via `services.json` (Perplexity, Copilot, Mistral, anything web-based).
- **CLI (Linux packages):** `ai-relay claude`, `ai-relay chatgpt`, `ai-relay gemini`.
- **No telemetry**, no own servers, no data collection.
- **Packages:** AppImage, `.deb` and Arch PKGBUILD on Linux; NSIS installer on Windows — built in
  GitHub Actions.

## Install

### Debian / Ubuntu / Mint (recommended)

Download the `.deb` from the [Releases page](https://github.com/Tenka2/ai-relay/releases) and install:

```bash
sudo apt install ./ai-relay_*_amd64.deb
```

`apt` pulls in the dependencies. After installation AI Relay appears in the application menu and
`ai-relay` is available in the shell.

Each release also ships a `SHA256SUMS` file. Verify downloaded files with:

```bash
sha256sum -c SHA256SUMS
```

### AppImage

```bash
chmod +x ai-relay-*-x86_64.AppImage
./ai-relay-*-x86_64.AppImage
```

On Ubuntu 24.04+ install FUSE (`sudo apt install libfuse2t64`) or run with
`--appimage-extract-and-run`.

### Windows (installer)

Download `ai-relay-*-setup-x64.exe` from the
[Releases page](https://github.com/Tenka2/ai-relay/releases) and run it. The installer lets you pick
the installation directory and creates Start Menu and desktop shortcuts. The installer is currently
unsigned, so Windows SmartScreen may warn — choose **More info → Run anyway**.

### Arch Linux (PKGBUILD)

The repository ships `packaging/arch/PKGBUILD` (package `ai-relay-bin`). It repackages the official
release AppImage, so FUSE is not required. You need `base-devel` and `git`:

```bash
git clone https://github.com/Tenka2/ai-relay.git
cd ai-relay/packaging/arch
makepkg -si
```

After installation AI Relay appears in the application menu and `ai-relay` is available in the shell.
The Chromium sandbox stays enabled: `AppRun` only adds `--no-sandbox` when the kernel does not support
user namespaces.

### From source

```bash
git clone https://github.com/Tenka2/ai-relay.git
cd ai-relay
npm ci
npm start
```

Node.js 20+ is required. If the Electron binary was not downloaded (newer npm versions block install
scripts), run `node node_modules/electron/install.js`.

Build packages:

```bash
npm run dist        # Linux: AppImage + .deb in dist/
npm run dist:win    # Windows: NSIS installer in dist/ (run on Windows)
npm run dist:dir    # unpacked build for a quick check
```

## Usage

1. Start AI Relay — Claude opens first.
2. Sign in normally (Google / Apple / email).
3. Switch to ChatGPT (`Ctrl+2`) and Gemini (`Ctrl+3`) and sign in there too.
4. Switch freely; sessions stay alive until you quit the app.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+1` … `Ctrl+9` | Jump to a service |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Next / previous service |
| `Ctrl+K` | Command palette |
| `Ctrl+R` / `Ctrl+Shift+R` | Reload / hard reload |
| `Alt+←` / `Alt+→` | Back / forward |
| `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | Zoom in / out / reset |
| `Ctrl+Shift+I` or `F12` | DevTools |

## Accounts, sessions and privacy

- All session data lives locally: `~/.config/ai-relay/` on Linux or `%APPDATA%\ai-relay\` on
  Windows (profiles under `Partitions/`).
- **Cookies are passwords.** Never commit, back up or share the session folder: a `Cookies` file
  gives full account access without the password. Profiles live outside the repository, and
  `npm run check:sessions` (also run in CI and before every release) fails if `Cookies`,
  `Partitions/` or other session data gets tracked by git.
- File permissions (Linux): `~/.config/ai-relay` is `700`, `config.json` / `services.json` are `600`.
  On Windows the folder lives inside your user profile.
- **Permissions are scoped to the service's own hosts.** Microphone, clipboard, notifications and
  fullscreen are granted only to `https:` pages whose hostname equals or is a subdomain of one of that
  service's `hosts`. Camera, pointer lock, geolocation and everything else stay denied; a foreign page
  inside the app gets nothing.
- **Sign out** via `Ctrl+K` → “Sign out (clear session)”. This wipes cookies, localStorage and cache
  for the selected service only. Full reset: delete `~/.config/ai-relay/` (Linux) or
  `%APPDATA%\ai-relay\` (Windows).
- Sessions are never exported or synced between devices — by design.
- AI Relay has no backend: traffic goes directly to Anthropic, OpenAI and Google.
- No telemetry, no chat logs, no access to page contents — the renderer is isolated with
  `contextIsolation`, and remote pages run sandboxed without Node.js integration.
- Link policy: only the service's own hosts/subdomains and a small OAuth allow-list open in-app;
  sibling subdomains (e.g. `sites.google.com` for Gemini) and everything else go to the system browser.

### If Google blocks sign-in

Embedded browsers are often blocked on Google's sign-in page. AI Relay masquerades as stock Chrome
(User-Agent + Client Hints), and the usual OAuth popup works. If you still see “This browser or app
may not be secure”:

1. Update to the latest release.
2. Try an email / magic-link flow where available.
3. Open an issue with your distro, app version and the exact error text.

## Custom services

Edit `~/.config/ai-relay/services.json` (Linux) or `%APPDATA%\ai-relay\services.json` (Windows) —
the file is created on first launch — and restart the app:

```json
{
  "services": [
    {
      "id": "perplexity",
      "name": "Perplexity",
      "url": "https://www.perplexity.ai/",
      "color": "#20808d",
      "hosts": ["perplexity.ai", "www.perplexity.ai"]
    }
  ]
}
```

| Field | Required | Description |
| --- | --- | --- |
| `id` | yes | Unique identifier: lowercase latin letters, digits and hyphens |
| `name` | yes | Tab label (up to 24 characters) |
| `url` | yes | Start page, `http(s)` only |
| `color` | no | Tab colour as `#rrggbb` |
| `hosts` | no | Domains that open in-app; defaults to the host from `url` |

Invalid entries are skipped with a console warning; the rest of the services keep working.

## Configuration

`config.json` (in `~/.config/ai-relay/` on Linux or `%APPDATA%\ai-relay\` on Windows) stores the
window size/position, last service, zoom levels and interface language. Delete the file to reset
settings.

If your window manager handles frameless windows poorly, start with the native frame:

```bash
AI_RELAY_NATIVE_FRAME=1 ai-relay
```

## How it works

- The Electron window only renders the chrome (tabs, toolbar, palette).
- Each service is a separate `WebContentsView` with its own persistent partition
  (`persist:ai-relay-<id>`). A view is created lazily on first visit and **never destroyed** on
  switching — only visibility changes, which is what makes switching instant.
- Per-session User-Agent and Client Hints spoofing keeps providers from treating Chromium as an
  embedded browser.
- Link policy: the exact host or a subdomain from the service's `hosts` plus known OAuth providers
  stay in-app; other subdomains (e.g. `sites.google.com` for Gemini) and other sites go to the system
  browser.
- Pure helpers (link policy, service validation, zoom, keymap, translations) live in `src/shared/`
  and are unit tested.

```
src/
├── main/         # Electron main: window, IPC, ViewManager, sessions, config
├── preload/      # narrow contextBridge API for the UI
├── renderer/     # tabs, toolbar, command palette (no frameworks)
└── shared/       # pure functions + tests
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for architecture and development details.

## Limitations

- Each service is a full Chromium profile; three active AI chats can use 1–2 GB of RAM. 8 GB+ is
  recommended for comfortable use.
- Linux (AppImage, `.deb`, Arch PKGBUILD) and Windows (NSIS installer) are supported; other platforms
  are untested.
- Providers occasionally change anti-bot checks; report login breakage as an issue.
- No auto-update yet — watch GitHub Releases.

## Roadmap

- [x] Isolated persistent sessions for Claude / ChatGPT / Gemini
- [x] Instant switching without reloading pages
- [x] Command palette and keyboard shortcuts
- [x] Custom services via `services.json`
- [x] AppImage + `.deb` for Linux, Windows installer, CI and releases
- [x] English / Ukrainian interface localization
- [ ] Multiple profiles per service (work / personal account)
- [ ] Optional tracker blocking
- [ ] Flatpak and `.rpm`
- [ ] Auto-update from GitHub Releases

## License

[MIT](LICENSE) © 2026 Tenka2. Not affiliated with Anthropic, OpenAI or Google. All product names and
logos belong to their respective owners.
