#!/bin/sh
# Builds the offline web app from src/page.html (the same page that runs on claude.ai).
set -e
cd "$(dirname "$0")"
V=$(date +%Y%m%d%H%M%S)
{
  printf '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n'
  printf '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
  printf '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
  printf '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
  printf '<meta name="apple-mobile-web-app-title" content="Trip Sheet">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
  printf '<meta name="theme-color" content="#1d3f5e">\n</head><body>\n'
  printf '<script>window.TS_BUILD="%s";</script>\n' "$V"
  cat src/page.html
  printf '\n<script>if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));</script>\n'
  printf '</body></html>\n'
} > index.html
sed "s/__VERSION__/$V/" sw.template.js > sw.js
echo "built $V"
