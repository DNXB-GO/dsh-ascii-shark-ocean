# ASCII shark ocean

[中文](README.md) | English

A live ASCII shark and companion-fish ocean behind DeepSeek Harness. It follows the light and dark theme and lets you tune the number of sharks and fish, cell density, frame rate, backdrop opacity and conversation-paper opacity. It can also share one local ocean with its sibling SiYuan Note plugin.

## Live preview

![Animated preview of four ASCII shark species cruising continuously across three displays](docs/preview-multiscreen.webp)

An animated 1024×512 WebP recorded from the real engine (88 frames): four shark species travel at different speeds and along different paths across three displays, showing the continuous ocean created by cross-window stitching.

## Requirements and compatibility

- This is a DeepSeek Harness bundle rendered by the DSH Web client; DSH Desktop uses the same client.
- `engines.dsh` is **`^0.3.0-rc.3 || ^0.4.0-rc.1`**, supporting the `0.3.x` and `0.4.x` lines and their later updates. It has been verified on DeepSeek Harness `0.3.0-rc.3`, `0.3.0-rc.4` and `0.4.0-rc.1`; `0.5.0` and newer are outside the declared range and require a fresh compatibility pass.
- There is no telemetry and no remote resource. Sync is off by default and only uses loopback addresses; nothing is sent to a remote server.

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

Open **Settings → ASCII shark ocean**, or the configuration page in the plugin's details. Scene changes stay in a draft until **Save** applies them and persists them in the active DSH profile. **Discard** drops the draft. **Restore scene defaults** only resets the scene fields. The **Cross-window sync** card above applies immediately and does not need the bottom Save button.

| Setting | Range / step | Default | Purpose |
| --- | --- | ---: | --- |
| Sharks `sharkCount` | 1–8, step 1 | 5 | Number of sharks swimming at once |
| Companion fish `fishCount` | 0–200, step 5 | 95 | Set to 0 to show only sharks |
| Cell size `cellWidth` | 6–14 px, step 1 | 8 | Smaller cells give finer ASCII detail |
| Frame rate `fps` | 15 / 30 / 60 | 60 | Target frame rate for the active foreground window |
| Backdrop opacity `opacity` | 30%–100% | 94% | Canvas opacity |
| Reading-area paper opacity `paperOpacity` | 40%–98% | 84% | Higher values improve text readability; lower values show more ocean |

The Host stores these fields in the current DSH profile. Settings render as read-only with a status message when the profile cannot be written.

## Cross-window sync

Turn on **Cross-window sync** and DSH windows on the same computer share one ocean; SiYuan Note ASCII Sharks windows connected to the same service are stitched in by screen position too. If no service is running, the local DSH Host starts the compatible service on `127.0.0.1:47621`, and this window joins it. If another DSH or SiYuan service or the original theme daemon already owns that default port, the plugin simply joins it instead of reporting a port conflict. If two Hosts enable it at once, only one can bind and the other becomes a client; when the serving instance exits, a waiting Host can bind and take over.

Below the switch you see only the real result: `Connecting…`, `Connected`, or `Not connected`. A window count appears when the service reports one; connections to the original theme daemon show just “Connected”. The purpose is explained in one short line; ports and URLs stay in **Advanced**:

- **Automatic (recommended)**: use the default `http://127.0.0.1:47621/sync`; join an existing service or start one locally when none exists.
- **Connect to existing service**: connect only to the given loopback `http://…/sync` address without opening a port. `syncUrl` accepts `127.x.x.x`, `localhost`, `[::1]`, and its path must be `/sync`.
- **Serve from this machine**: serve on `127.0.0.1:<syncListenPort>` (1024–65535) and join it from this window. Advanced shows the URL other windows can use. If another program owns that port, the status says not connected; the plugin never stops other programs.

The switch and sharing mode save immediately. Address and port fields apply through their small **Apply** button or Enter. Legacy configuration migrates: v1.2 `syncMode: client/server` becomes an enabled connection in the same mode; v1.1 `syncEnabled: true` becomes automatic mode. The chosen role is remembered while the switch is off. The current stored fields are `syncEnabled`, `syncRole`, `syncUrl`, `syncListenPort` (and the legacy `syncMode` is cleared on the next write).

The protocol stays compatible with the original local theme daemon: `POST /sync`, `DELETE /sync?id=...`, and a read-only `GET /sync/health`. Requests stay on loopback and carry only a random client id, `appName: dsh`, screen position `sx/sy`, viewport `iw/ih`, and shared animation state — no conversation, files, or account data. It reads no files and has no authentication.

- The server binds only `127.0.0.1`, keeps at most 8 active windows, removes windows idle for 10 seconds, and limits bodies to 4096 bytes and geometry to bounded ranges. Client polls time out after 1.5 seconds, never overlap, and back off to at most 30 seconds.
- For compatibility the endpoint uses permissive CORS, so another local web page could theoretically post geometry to the loopback port. Never expose it to a network.
- Automatic mode always uses the default port and address. For another port or local address, choose **Serve from this machine** or **Connect to existing service** in Advanced. SiYuan `1.1.x` supports these same sharing modes and configurable addresses; older SiYuan releases may only recognize the fixed address `47621`. Antigravity is still injected by the original theme daemon over CDP; this HTTP service does not take over that path.
- Older DSH clients only recognize `47621`; use a current version to connect to custom ports.
- Disabling the plugin or switch, changing mode, or changing the port stops polling and releases the listener this plugin started. Browser and DSH Host must be on the same machine (true for Desktop). With a remote DSH Web Host, `127.0.0.1` is the Host's loopback, not cross-machine sync. This is for a trusted local machine: no remote transport and no authentication.

Leave sync off unless you need it.

### Sharing with SiYuan Note

[siyuan-ascii-sharks](https://github.com/DNXB-GO/siyuan-ascii-sharks) `1.1.x` and the DSH plugin come from the same shark engine and use the same **Share this ocean** switch and loopback sync protocol: `POST /sync`, `DELETE /sync?id=…`, and `GET /sync/health`. The DSH client sends `appName: dsh`; the SiYuan client sends `appName: siyuan`. The coordinator sorts windows by screen coordinate `sx` and returns one continuous shared world.

- **Simplest setup**: on the same desktop computer, turn on **Share this ocean** in both DSH and SiYuan and leave both in the default **Automatic** sharing mode on the same default port. The first running instance serves the ocean; the other joins automatically, and windows from both apps become one ocean. Either plugin also works on its own.
- **Custom port**: for example, choose **Serve from this machine** in DSH with port `47700`, then choose **Connect to existing service** in SiYuan and enter `http://127.0.0.1:47700/sync` (or do the reverse); alternatively, point both at the same local sync address. Automatic mode uses only the default address and does not discover custom ports.
- **Scope**: this links desktop windows on one computer. SiYuan Desktop can join or serve the local bridge; SiYuan opened through a browser can only join, not listen. The two plugins install and release independently, both under MIT.

## Known limitations

- To reveal the canvas, the plugin temporarily overrides some host backgrounds while enabled; React unmount restores them when the plugin is disabled. It has been verified on DSH `0.3.0-rc.3`, `0.3.0-rc.4` and `0.4.0-rc.1`. Later `0.3.x`/`0.4.x` releases are admitted by the range, but host upgrades can still change internal DOM and CSS Modules names; please report any breakage.
- Moving characters behind a translucent reading area can reduce contrast. Raise `paperOpacity` or disable the plugin if that hurts your theme or font settings. Check readability with the theme and font sizes you use.
- Window visibility, `prefers-reduced-motion`, resizes and teardown are handled by the engine observers, effect cleanup and this plugin's teardown path. Reduced motion keeps a still frame instead of animating.
- The sync server is an experimental feature for a trusted local machine, with no cross-machine transport, identity check or high-availability guarantee. Its protocol and default port can change with the local theme daemon.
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

The committed `client.js` is generated from `src/` and must stay in sync with it. `src/ascii-sharks-engine.js` is the inline upstream engine; `src/client.template.js` is the DSH client entry. The local sync service lives in `src/sync-coordinator.js`, `src/sync-server.js` and `src/sync-service.js`, managed by the Host entry `index.js`. See [docs/RELEASING.md](docs/RELEASING.md) for the release checklist.

## License and provenance

This project is MIT-licensed; see [LICENSE](LICENSE). The ASCII engine comes from `stackedlol/ascii-sharks` (MIT, Copyright © 2026 drewdi); its full license is in [LICENSE.ascii-sharks](LICENSE.ascii-sharks), with modification and related-project notes in [NOTICE.md](NOTICE.md). Donations are completely optional and do not affect any functionality.

## Related projects

- [DNXB-GO/siyuan-ascii-sharks](https://github.com/DNXB-GO/siyuan-ascii-sharks): the sibling ASCII shark plugin for SiYuan Note. The projects share engine provenance, a closely aligned settings experience and the loopback sync protocol, so they can work together on the same computer. They are separate projects and each can be used alone.
