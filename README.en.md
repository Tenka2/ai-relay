<div align="center">

<img src="build/icon.png" width="112" alt="AI Relay" />

# AI Relay

**Claude, ChatGPT and Gemini in one window — switch instantly.**

[![CI](https://github.com/Tenka2/ai-relay/actions/workflows/ci.yml/badge.svg)](https://github.com/Tenka2/ai-relay/actions/workflows/ci.yml)
[![Release](https://github.com/Tenka2/ai-relay/actions/workflows/release.yml/badge.svg)](https://github.com/Tenka2/ai-relay/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Українською](README.md)

</div>

![AI Relay](docs/screenshot.jpg)

**AI Relay** is a Linux desktop relay for AI chat services: three sites in one window, each with its
own isolated, persistent session. Sign in once, then jump between Claude, ChatGPT and Gemini without
re-authenticating or losing drafts.

It is **not** a proxy, an API client or a token manager. Real Chromium loads the real websites, so
subscriptions, chat history, voice mode and file uploads all work exactly as they do in a browser.

## Features

- **Isolated sessions.** Every service has its own persistent profile (`persist:ai-relay-<id>`);
  cookies and storage never mix. Logging out of one account does not touch the others.
- **Instant switching.** Pages are never reloaded when you switch tabs: scroll position, drafts and
  even streaming replies survive.
- **Command palette** on `Ctrl+K` for services, navigation, zoom, logout and DevTools.
- **Keyboard shortcuts:** `Ctrl+1…9`, `Ctrl+Tab`, `Alt+←/→`, `Ctrl+R`, `Ctrl+±`, `Ctrl+0`.
- **Safe links.** Third-party links go to your system browser; OAuth popups (Google, Apple, …) open
  in-app with the same session.
- **Custom services** via `services.json` (Perplexity, Copilot, Mistral, anything web-based).
- **CLI:** `ai-relay claude`, `ai-relay chatgpt`, `ai-relay gemini`.
- **No telemetry**, no own servers, no data collection.
- **Packages:** AppImage, `.deb` and an Arch PKGBUILD, built in GitHub Actions.

## Install

### Debian / Ubuntu / Mint (recommended)

```bash
sudo apt install ./ai-relay_*_amd64.deb
```

Each release ships a `SHA256SUMS` file; verify downloads with `sha256sum -c SHA256SUMS`.

### AppImage

```bash
chmod +x ai-relay-*-x86_64.AppImage
./ai-relay-*-x86_64.AppImage
```

On Ubuntu 24.04+ install FUSE (`sudo apt install libfuse2t64`) or run with
`--appimage-extract-and-run`.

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

Build packages with `npm run dist` (AppImage + `.deb` in `dist/`).

## Usage

1. Start AI Relay — Claude opens first.
2. Sign in normally (Google / Apple / email).
3. Switch to ChatGPT (`Ctrl+2`) and Gemini (`Ctrl+3`) and sign in there too.
4. Switch freely; sessions stay alive until you quit the app.

| Shortcut | Action |
| --- | --- |
| `Ctrl+1` … `Ctrl+9` | Jump to a service |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Next / previous service |
| `Ctrl+K` | Command palette |
| `Ctrl+R` / `Ctrl+Shift+R` | Reload / hard reload |
| `Alt+←` / `Alt+→` | Back / forward |
| `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | Zoom in / out / reset |
| `Ctrl+Shift+I` or `F12` | DevTools |

## Privacy and sessions

- Session data lives locally in `~/.config/ai-relay/` (profiles under `Partitions/`).
- **Cookies are passwords.** Never commit, back up or share the session folder: a `Cookies` file
  gives full account access without the password. Profiles live outside the repository, and
  `npm run check:sessions` (also run in CI and before every release) fails if `Cookies`,
  `Partitions/` or other session data gets tracked by git.
- Permissions: `~/.config/ai-relay` is `700`, `config.json` / `services.json` are `600`.
- **Permissions are scoped to the service's own hosts.** Microphone, clipboard, notifications and
  fullscreen are granted only to `https:` pages whose hostname equals or is a subdomain of one of that
  service's `hosts`. Camera, pointer lock, geolocation and everything else stay denied; a foreign page
  inside the app gets nothing.
- `Ctrl+K` → “Log out (clear session)” wipes cookies, localStorage and cache for one service only.
  Full reset: delete `~/.config/ai-relay/`.
- Traffic goes directly to Anthropic, OpenAI and Google; AI Relay has no backend and no analytics.
- Remote pages run sandboxed with `contextIsolation`, without Node.js integration.
- Link policy: only the service's own hosts/subdomains and a small OAuth allow-list open in-app;
  sibling subdomains (e.g. `sites.google.com` for Gemini) and everything else go to the system browser.

If Google shows “This browser or app may not be secure”, update to the latest release, try an
email/magic-link flow where available, and open an issue with your distro and app version.

## Custom services

Edit `~/.config/ai-relay/services.json` and restart:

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

`id`, `name` and `url` are required; `color` and `hosts` are optional. Invalid entries are skipped.

## How it works

The Electron window only renders the chrome (tabs, toolbar, palette). Each service is a separate
`WebContentsView` with a persistent partition, created lazily and kept alive — switching only toggles
visibility, which is what makes it instant. Per-session User-Agent and Client Hints spoofing keeps
providers from rejecting embedded Chromium. Pure helpers live in `src/shared/` and are unit tested.

See [CONTRIBUTING.md](CONTRIBUTING.md) for architecture and development details.

## Limitations

- Each service is a full Chromium profile; three active chats can use 1–2 GB of RAM.
- Linux only. The Electron code may build elsewhere, but other platforms are untested.
- No auto-update yet — watch GitHub Releases.
- Providers occasionally change anti-bot checks; report login breakage as an issue.

## License

[MIT](LICENSE) © 2026 Tenka2. Not affiliated with Anthropic, OpenAI or Google. All product names and
logos belong to their respective owners.
