#!/usr/bin/env node
/**
 * build-firefox.mjs
 *
 * Assembles the Firefox extension into dist/firefox/ and copies
 * manifest.firefox.json as the root manifest.json so the folder
 * can be zipped and submitted to addons.mozilla.org (AMO).
 *
 * Usage:
 *   node scripts/build-firefox.mjs
 *   # or via npm script:
 *   npm run build:firefox
 *
 * Output: dist/firefox/  (ready to zip or load as a temporary add-on)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT  = path.join(ROOT, 'dist', 'firefox');

// Files / directories to copy from the extension root into dist/firefox/
const ASSETS = [
  'background.js',
  'content.js',
  'popup.html',
  'icons',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyFile(src, dest) {
  mkdirp(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  mkdirp(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath  = path.join(src,  entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      copyFile(srcPath, destPath);
    }
  }
}

function copyAsset(name) {
  const src  = path.join(ROOT, name);
  const dest = path.join(OUT,  name);
  if (!fs.existsSync(src)) {
    console.warn(`  skipped ${name}  (not found)`);
    return;
  }
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    copyDir(src, dest);
  } else {
    copyFile(src, dest);
  }
  console.log(`  copied  ${name}`);
}

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

console.log('Building Firefox extension → dist/firefox/');

// Clean output directory
if (fs.existsSync(OUT)) {
  fs.rmSync(OUT, { recursive: true, force: true });
}
mkdirp(OUT);

// Copy extension assets
for (const asset of ASSETS) {
  copyAsset(asset);
}

// Copy Firefox manifest as manifest.json
const firefoxManifestSrc  = path.join(ROOT, 'manifest.firefox.json');
const firefoxManifestDest = path.join(OUT,  'manifest.json');
fs.copyFileSync(firefoxManifestSrc, firefoxManifestDest);
console.log('  copied  manifest.firefox.json → manifest.json');

console.log('\nDone!  Extension ready at dist/firefox/');
console.log('To create a zip:  cd dist && zip -r firefox.zip firefox/');
