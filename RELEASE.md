# Release Guide

This document explains how to build and distribute the extension for both **Chromium** and **Firefox**.

---

## Chromium Release (Chrome, Edge, Brave, Opera, Vivaldi)

The repository ships with `manifest.json` (Manifest V3), which is the Chromium-ready manifest.  
No build step is required — the repository root **is** the extension.

### Load as an unpacked extension

1. Open your browser's extensions page (`chrome://extensions/` or `edge://extensions/`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the repository root folder.

### Create a zip for the Chrome Web Store

```bash
zip -r chatgpt-exporter-chromium.zip . \
  --exclude ".git/*" \
  --exclude ".github/*" \
  --exclude "dist/*" \
  --exclude "scripts/*" \
  --exclude "*.md" \
  --exclude "package.json" \
  --exclude "manifest.firefox.json"
```

---

## Firefox Release

Firefox uses a Manifest V2 (`manifest.firefox.json`) with an **event page** background  
script instead of a service worker, and `browser_action` instead of `action`.

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later

### Build

```bash
npm run build:firefox
```

This runs `scripts/build-firefox.mjs` and produces the output directory:

```
dist/
└── firefox/
    ├── manifest.json      ← copied from manifest.firefox.json
    ├── background.js
    ├── content.js
    ├── popup.html
    └── icons/
        ├── icon16.png
        ├── icon48.png
        └── icon128.png
```

### Load temporarily in Firefox

1. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `dist/firefox/manifest.json` (or any file inside `dist/firefox/`).

The extension will stay loaded until Firefox is restarted.

### Create a zip for addons.mozilla.org (AMO)

```bash
npm run build:firefox
cd dist && zip -r ../chatgpt-exporter-firefox.zip firefox/
```

Upload `chatgpt-exporter-firefox.zip` to [addons.mozilla.org](https://addons.mozilla.org/developers/).

---

## Version Management

Both manifests share the same `version` field (`1.0.0`).  
When bumping the version, update **both** `manifest.json` and `manifest.firefox.json`.
