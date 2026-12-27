#!/bin/bash

set -e

cd "$(dirname "$0")"

echo "========================================"
echo "  TourismTec Workspace - macOS Installer"
echo "========================================"
echo

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required."
  if command -v brew >/dev/null 2>&1; then
    brew install node
  else
    open "https://nodejs.org/"
    echo "Install Node.js, then open this file again."
    exit 1
  fi
fi

if ! command -v rustc >/dev/null 2>&1; then
  echo "Installing Rust..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
  source "$HOME/.cargo/env"
fi

if ! xcode-select -p >/dev/null 2>&1; then
  echo "Installing Xcode command-line tools..."
  xcode-select --install
  echo "After installation, open this file again."
  exit 1
fi

npm install
npm run tauri:build

APP_PATH="$(find src-tauri/target/release/bundle/macos -name '*.app' -print -quit 2>/dev/null)"
DMG_PATH="$(find src-tauri/target/release/bundle/dmg -name '*.dmg' -print -quit 2>/dev/null)"

if [ -n "$APP_PATH" ]; then
  open "$APP_PATH"
fi

if [ -n "$DMG_PATH" ]; then
  open "$(dirname "$DMG_PATH")"
  echo "The macOS installer is: $DMG_PATH"
fi

echo
echo "Installation completed."
