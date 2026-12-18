# Third-party notices

## ascii-sharks

`src/ascii-sharks-engine.js` is a bundled, modified copy of the ASCII Sharks
simulation and rendering engine from
[stackedlol/ascii-sharks](https://github.com/stackedlol/ascii-sharks).

- License: MIT, Copyright (c) 2026 drewdi. The full text is preserved in
  [LICENSE.ascii-sharks](LICENSE.ascii-sharks).
- Modifications in this repository include the low-power frame policy, the
  DSH-compatible canvas setup and options for theme, density, opacity and
  optional synchronized playback. The engine is bundled into `client.js` by
  `scripts/build.mjs`.

The surrounding DSH integration, settings UI and documentation are original
work by DNXB-GO and are licensed under [LICENSE](LICENSE). The upstream project
does not endorse or maintain this plugin.

## Related project

The optional settings, configuration normalization and shared-ocean protocol
are aligned with
[DNXB-GO/siyuan-ascii-sharks](https://github.com/DNXB-GO/siyuan-ascii-sharks).
DSH and SiYuan desktop windows can join the same loopback sync service and be
laid out as one continuous ocean; neither plugin bundles the other. That
project is independently distributed under its own MIT license. The
`docs/preview-multiscreen.webp` preview is copied unchanged from that
DNXB-GO project and is covered by the same MIT license.
