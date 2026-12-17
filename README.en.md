# ASCII shark ocean

[中文](README.md) | English

A live ASCII shark and companion-fish ocean behind DeepSeek Harness. It follows the light and dark theme and lets you tune the number of sharks and fish, cell density, frame rate, backdrop opacity and conversation-paper opacity. A local cross-window sync bridge is available as an opt-in experiment.

![icon](icon.png)

## Requirements and compatibility

- This is a DeepSeek Harness bundle rendered by the DSH Web client; DSH Desktop uses the same client.
- The current `engines.dsh` allows only **DeepSeek Harness `0.3.0-rc.3`**. Other versions are refused by DSH until installation and visual regression checks have been done on them.
- There is no telemetry and no remote resource. By default the plugin makes no network requests.

## Install

There is no official third-party DSH marketplace yet. Use this project's Git repository or its plugin index:

### Directly from GitHub

1. Open **Plugins** in the DSH sidebar.
2. Choose **Add plugin** and enter `https://github.com/DNXB-GO/dsh-ascii-shark-ocean`.
3. Confirm the installation, then enable **ASCII shark ocean** in the installed list.

To update, install the repository again or use the update action shown on the plugin's page. Use the uninstall action on the Plugins page to remove it.

### From the plugin index

1. Enable **Custom plugin indexes** under Experimental plugins in **Plugins**.
2. Open **Discover → Add index source** and add `https://github.com/DNXB-GO/dsh-ascii-shark-ocean`. DSH reads `index.json` at the repository root.
3. Open **ASCII shark ocean**, check that the version comes from this repository's pinned commit, and install it.

The index uses DSH plugin-index format 1. It lists only releases from this repository and has not been submitted to an official index.

## Settings

Open **Settings → ASCII shark ocean**, or the configuration page in the plugin's details. Changes stay in a draft until **Save** applies them and persists them in the active DSH profile. **Discard** drops the draft. **Restore defaults** fills the draft and still requires **Save**.

| Setting | Range / step | Default | Purpose |
| --- | --- | ---: | --- |
| Sharks `sharkCount` | 1–8, step 1 | 5 | Number of sharks swimming at once |
| Companion fish `fishCount` | 0–200, step 5 | 95 | Set to 0 to show only sharks |
| Cell size `cellWidth` | 6–14 px, step 1 | 8 | Smaller cells give finer ASCII detail |
| Frame rate `fps` | 15 / 30 / 60 | 60 | Target frame rate for the active foreground window |
| Backdrop opacity `opacity` | 30%–100% | 94% | Canvas opacity |
| Reading-area paper opacity `paperOpacity` | 40%–98% | 84% | Higher values improve text readability; lower values show more ocean |
| Cross-window sync `syncEnabled` | on / off, off by default | off | Opt-in local experiment described below |

The Host stores these fields in the current DSH profile. Settings render as read-only with a status message when the profile cannot be written.

## Cross-window sync (experimental)

When enabled, every two seconds the plugin sends a random client id, `appName: dsh`, the window's screen position (`sx`/`sy`) and viewport size (`iw`/`ih`) to `http://127.0.0.1:47621/sync`. It also reads shared-ocean state from that local service to stitch its view with Antigravity / SiYuan ASCII shark windows.

- It **contacts the loopback address only** and does not contact a remote server, read files, or collect accounts or conversation content.
- It requires a separate local theme daemon that is not distributed with this plugin. Without it the ocean keeps running locally; failed polls back off up to 30 seconds instead of retrying a dead port every two seconds.
- Requests time out after 1.5 seconds and are never overlapped. Disabling sync or unmounting aborts an in-flight request and cleans up the client registration.
- The bridge assumes a same-user local service. Do not expose its port to a network. Its protocol is experimental and may change with the external daemon.

Leave sync off unless you use that daemon.

## Known limitations

- To reveal the canvas, the plugin temporarily overrides some host backgrounds while enabled; React unmount restores them when the plugin is disabled. This is a DSH `0.3.0-rc.3` adaptation. Host upgrades can change internal DOM and CSS Modules names, which is why the supported version range is deliberately narrow.
- Moving characters behind a translucent reading area can reduce contrast. Raise `paperOpacity` or disable the plugin if that hurts your theme or font settings. Check readability with the theme and font sizes you use.
- Window visibility, `prefers-reduced-motion`, resizes and teardown are handled by the engine observers, effect cleanup and this plugin's teardown path. Reduced motion keeps a still frame instead of animating.
- The plugin's settings styles stay within its own nodes; background overrides target only selected host shell nodes needed for transparency. It injects no remote scripts.

## Support the project

If these little sharks bring you a bit of joy while using DeepSeek Harness, you are welcome to feed them a little dried fish 🐟

![WeChat donation QR code](docs/donate-wechat.jpg)

## Development

Node.js 22 or newer is required. The project has no runtime-install dependencies and no install/postinstall scripts.

```sh
npm run build   # inline the engine into client.js
npm run check   # syntax, manifest, metadata and build freshness
npm test        # Node tests
```

The committed `client.js` is generated from `src/` and must stay in sync with it. `src/ascii-sharks-engine.js` is the inline upstream engine; `src/client.template.js` is the DSH client entry. See [docs/RELEASING.md](docs/RELEASING.md) for the release checklist.

## License and provenance

This project is MIT-licensed; see [LICENSE](LICENSE). The ASCII engine comes from `stackedlol/ascii-sharks` (MIT, Copyright © 2026 drewdi); its full license is in [LICENSE.ascii-sharks](LICENSE.ascii-sharks), with modification and related-project notes in [NOTICE.md](NOTICE.md). Donations are completely optional and do not affect any functionality.
