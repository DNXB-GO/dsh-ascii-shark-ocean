# Changelog

## 1.3.4 — DSH 0.4.0-rc.1 compatibility

- The 0.3.x-only semver range rejected DSH 0.4.0-rc.1 as incompatible. Widened
  `engines.dsh` to `^0.3.0-rc.3 || ^0.4.0-rc.1`, preserving the 0.3 line while
  admitting 0.4.x and its prereleases. 0.5.0 remains excluded.
- Widened the schemastery peer range from `~3.20.1` to `^3.20.1` for the 3.21.0
  installed by DSH 0.4.0-rc.1. No peer mismatch warning is needed for the
  tested Host schema API; the plugin uses the same Config APIs as before.
- Checked the applicable rc.4 → alpha.1 → alpha.2 → alpha.3 upgrade guides:
  none changes the slots, theme hook, document portal, config forms, locale,
  effect lifecycle or loader volatile-update surface used by this plugin.
  Verified the real 0.4.0-rc.1 client and Host after the range update; runtime
  code is unchanged.

## 1.3.3 — restore title-bar window dragging

- The full-window backdrop Canvas is mounted through DSH's document portal.
  DSH marks every body-level portal child as `-webkit-app-region: no-drag` so
  portalled controls do not drag the window. Electron app-region geometry
  ignored our `pointer-events: none`, so the canvas cancelled the title-bar
  drag rows underneath while the plugin was enabled.
- The backdrop Canvas now explicitly restores
  `-webkit-app-region: initial !important`, removing itself from the window
  drag geometry while keeping pointer events disabled. Title-bar dragging and
  all native no-drag controls are handled by DSH again.
- Added a regression assertion for the backdrop app-region rule. No visual,
  sync, configuration or compatibility changes.

## 1.3.2 — real-engine preview and SiYuan interop docs

- Added the unchanged `preview-multiscreen.webp` from the sibling SiYuan
  project: a 1024×512 animated WebP (88 frames) recorded from the real engine
  showing four shark species across three displays. Both READMEs now lead with
  this preview in place of the bare app icon.
- Documented the current two-way SiYuan ↔ DSH sharing flow. Both `1.1.x` and
  DSH use the same v1 loopback protocol, one-switch sharing, automatic role,
  configurable loopback URL/port and real connection status; either desktop
  app can provide or join the ocean.
- Replaced the outdated "SiYuan hardcodes 47621" limitation, linked the related
  SiYuan project from both READMEs and clarified independent distribution and
  licensing. No runtime code changed.

## 1.3.1 — DSH 0.3.0-rc.4 compatibility

- Widened `engines.dsh` from the exact `0.3.0-rc.3` pin to
  `^0.3.0-rc.3`, admitting the verified `0.3.0-rc.4` and later 0.3.x versions
  while still excluding 0.4.0 and newer.
- Verified installation, rendering, settings and sync on DSH 0.3.0-rc.4; no
  runtime API change was needed for this release.
- Updated compatibility documentation and release checks so a new DSH patch
  does not require rewriting an already-published manifest.

## 1.3.0 — one-switch sync card

- Replaced the visible role/URL/port form with a compact sync card: one switch,
  a short purpose line, and a live connected/connecting/disconnected status
  sourced from actual sync responses.
- The switch now uses automatic sharing: join an existing compatible local
  service, otherwise let the DSH Host serve the default loopback port.
  Occupied default ports are expected when another compatible service owns
  them; auto mode retries quietly and can take over when that service leaves.
- Moved sharing mode, loopback URL, port, diagnostics and the privacy note into
  a collapsed Advanced section. The switch and mode save immediately; the
  scene settings keep their draft-and-Save flow and "Restore scene defaults".
- Separated the remembered on/off state (`syncEnabled`) and role (`syncRole`)
  from v1.2's `syncMode`; old roles and custom addresses migrate in place.
- Sync sessions are independent React effects: changing mode, URL or port no
  longer rebuilds the ocean engine. Added runtime status and migration tests.

## 1.2.0 — DSH-hosted cross-window sync

- Replaced the single experimental sync switch with three roles: Off, Connect to
  a sync service, and Serve locally and join it.
- A DSH Host half can now serve the compatible `/sync` protocol on
  `127.0.0.1:<port>` for other DSH windows (and SiYuan's unchanged client on
  port 47621), without a third-party theme daemon.
- The client can use any validated loopback URL ending in `/sync`. The old
  `syncEnabled: true` migrates to connecting at the default URL.
- Added live listener status and port-conflict messages, with bounded request
  sizes, client counts, dimensions and expiry; the listener is released on
  disable, role change, port change and plugin shutdown.
- Added coordinator, HTTP protocol and Host-service tests, and documented the
  privacy, compatibility and remote-Host boundaries.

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
