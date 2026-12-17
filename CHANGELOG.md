# Changelog

## 1.1.2 — shared logo

- Replaced the DSH plugin's original SVG logo with the exact 160×160 PNG logo
  used by the SiYuan ASCII Sharks plugin (`icon.png`).
- Updated package exports, READMEs, validation and the inline index icon.

## 1.1.1 — donation image

- Added the optional WeChat donation image from the SiYuan ASCII Sharks
  project to both READMEs. The DSH plugin details page renders Markdown, so
  the donation image uses standard Markdown image syntax rather than raw HTML.
- The npm package now includes the donation image with the existing `docs`
  directory.

## 1.1.0 — first public release

- Publish as the independent `dsh-ascii-shark-ocean` plugin for DeepSeek Harness
  `0.3.0-rc.3`; all runtime, config and DOM namespaces are now project-local.
- Live ASCII shark and companion-fish backdrop with automatic light/dark theme
  following, reduced-motion still frames and visibility/resize cleanup.
- Draft-based settings for shark count, fish count, cell size, frame rate,
  backdrop opacity, reading-area paper opacity and optional cross-window sync.
- Cross-window sync is experimental and off by default. It now uses
  single-flight requests with a timeout, cancellation and bounded backoff.
- Added stable DSH shell markers alongside the narrowly pinned host-shell
  selectors needed by the transparency layer.
- Added release checks, Node tests, CI, English documentation and plugin-index
  metadata. Published under MIT with complete upstream attribution.
