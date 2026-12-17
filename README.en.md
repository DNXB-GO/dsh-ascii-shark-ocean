# ASCII shark ocean

[中文](README.md) | English

A live ASCII shark and companion-fish ocean behind DeepSeek Harness. It follows the light and dark theme and lets you tune the number of sharks and fish, cell density, frame rate, backdrop opacity and conversation-paper opacity. It also offers opt-in local-only cross-window sync: a DSH plugin instance can serve the shared ocean, or you can point it at an existing local sync URL.

![icon](icon.png)

## Requirements and compatibility

- This is a DeepSeek Harness bundle rendered by the DSH Web client; DSH Desktop uses the same client.
- The current `engines.dsh` allows only **DeepSeek Harness `0.3.0-rc.3`**. Other versions are refused by DSH until installation and visual regression checks have been done on them.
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

Open **Settings → ASCII shark ocean**, or the configuration page in the plugin's details. Changes stay in a draft until **Save** applies them and persists them in the active DSH profile. **Discard** drops the draft. **Restore defaults** fills the draft and still requires **Save**.

| Setting | Range / step | Default | Purpose |
| --- | --- | ---: | --- |
| Sharks `sharkCount` | 1–8, step 1 | 5 | Number of sharks swimming at once |
| Companion fish `fishCount` | 0–200, step 5 | 95 | Set to 0 to show only sharks |
| Cell size `cellWidth` | 6–14 px, step 1 | 8 | Smaller cells give finer ASCII detail |
| Frame rate `fps` | 15 / 30 / 60 | 60 | Target frame rate for the active foreground window |
| Backdrop opacity `opacity` | 30%–100% | 94% | Canvas opacity |
| Reading-area paper opacity `paperOpacity` | 40%–98% | 84% | Higher values improve text readability; lower values show more ocean |
| Cross-window sync `syncMode` | off / connect / serve locally and join | off | Role described below |
| Local sync URL `syncUrl` | loopback `http://…/sync` only | `http://127.0.0.1:47621/sync` | Used when connecting |
| Local service port `syncListenPort` | integer 1024–65535 | 47621 | Bound to `127.0.0.1` while serving |

The Host stores these fields in the current DSH profile. Settings render as read-only with a status message when the profile cannot be written.

## Cross-window sync

Choose a role under **Cross-window sync** and save:

- **Off** (default): neither sends nor serves shared-ocean data.
- **Connect to a sync service**: every two seconds, submit a random client id, `appName: dsh`, window screen position `sx`/`sy` and viewport size `iw`/`ih` to the configured Local sync URL, then draw from the returned shared `seed / epoch` and viewport offset. The default is `http://127.0.0.1:47621/sync`; another local DSH plugin's URL works too.
- **Serve locally and join it**: the plugin's Host half opens `/sync` on `127.0.0.1:<syncListenPort>`, and this window joins its own service as a client. After saving, the settings page shows the actual listener state, the URL to give other windows, or a “port is already in use” message. It never stops another program to claim a port. Other DSH instances can choose **Connect to a sync service** with that URL to share the same ocean.

The service binds only `127.0.0.1`. `syncUrl` accepts only `http` URLs whose host is `127.x.x.x`, `localhost` or `[::1]` and whose path is `/sync`. The wire protocol is compatible with the original local theme daemon: `POST /sync`, `DELETE /sync?id=...`, plus a read-only `GET /sync/health` used by these settings to distinguish “listening” from “port belongs to another program”.

- The server keeps at most 8 active windows, removes windows that do not poll for 10 seconds, limits request bodies to 4096 bytes and geometry to bounded ranges. Polls time out after 1.5 seconds, never overlap from one client, and back off to at most 30 seconds.
- Sync exchanges only window geometry, a random client id and animation seeds. It sends no conversation, files or account data, reads no files, and has no authentication. For compatibility the endpoint uses permissive CORS, so another local web page could technically post geometry to the loopback port. Never expose the port to a network.
- Only one listener can own a port. The default `47621` may already belong to the separate theme daemon: choose **Connect** to use it, or stop it / pick a free port to serve from DSH. DSH does not silently stop or take over another service.
- The SiYuan plugin currently hardcodes `47621`, so it can join a DSH service using that default port; a custom port requires a matching SiYuan change. Antigravity is still injected through the original theme daemon's CDP connection; this HTTP server does not take over that path.
- Older DSH clients that hardcode `47621` only work with the default port. Give other instances this updated version to connect to a custom port through their own Local sync URL.
- Disabling the plugin, changing role or changing the port closes the listener and releases the port. A failed bind is retried. There is no leader election or failover: if the serving window exits, others fall back to a local standalone ocean and you restart a service + reconnect to share again.
- Browser and DSH Host must be on the same machine (true for Desktop). When a DSH Web Host is remote, `127.0.0.1` is that Host's loopback and cannot provide cross-machine sync.
- A legacy `syncEnabled: true` migrates to **Connect to a sync service** using the default URL; after saving new settings, `syncMode` is authoritative.

Leave sync off unless you need it. Nothing selects a leader automatically or steals an occupied port.

## Known limitations

- To reveal the canvas, the plugin temporarily overrides some host backgrounds while enabled; React unmount restores them when the plugin is disabled. This is a DSH `0.3.0-rc.3` adaptation. Host upgrades can change internal DOM and CSS Modules names, which is why the supported version range is deliberately narrow.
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
