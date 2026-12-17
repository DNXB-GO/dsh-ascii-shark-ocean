window.__ModuleLoader__.load({
  id: 'dsh-ascii-shark-ocean',
  factory(require) {
    /*__ASCII_SHARKS_ENGINE__*/

    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useRef, useState, useSyncExternalStore } = React;

    const CONFIG_NS = 'dsh-ascii-shark-ocean';
    const LOCALE_NS = 'dsh-ascii-shark-ocean';
    const PLUGIN_CANVAS_ID = 'dsh-ascii-shark-ocean-plugin-canvas';
    const PLUGIN_STYLE_ID = 'dsh-ascii-shark-ocean-plugin-style';
    const SYNC_DEFAULT_URL = 'http://127.0.0.1:47621/sync';
    const SYNC_DEFAULT_PORT = 47621;
    const SYNC_SERVER_ID = 'dsh-ascii-shark-ocean';
    const SYNC_HEALTH_PATH = '/sync/health';
    const SYNC_INTERVAL_MS = 2000;
    const SYNC_TIMEOUT_MS = 1500;
    const SYNC_BACKOFF_MAX_MS = 30000;
    const SYNC_MAX_WORLD_PX = 100000;
    const SYNC_MAX_ORIGIN_PX = 1000000;
    const SETTINGS_ID_PREFIX = 'dsh-ascii-shark-ocean-';

    const CONFIG_FIELDS = [
      'sharkCount',
      'fishCount',
      'cellWidth',
      'fps',
      'opacity',
      'paperOpacity',
      'syncEnabled',
      'syncMode',
      'syncUrl',
      'syncListenPort',
    ];

    // Same order, kinds and sizes as siyuan-ascii-sharks/src/plugin.js.
    const SHARK_POOL = [
      { kind: 'whale', size: 1.0 },
      { kind: 'greathammer', size: 0.9 },
      { kind: 'thresher', size: 0.84 },
      { kind: 'tiger', size: 0.78 },
      { kind: 'hammerhead', size: 0.74 },
      { kind: 'zebra', size: 0.72 },
      { kind: 'tiger', size: 0.68 },
      { kind: 'hammerhead', size: 0.64 },
    ];

    // Mirrors the documented defaults in siyuan-ascii-sharks (DEFAULT_CONFIG).
    const DEFAULT_CONFIG = Object.freeze({
      sharkCount: 5,
      fishCount: 95,
      cellWidth: 8,
      fps: 60,
      opacity: 94,
      paperOpacity: 84,
      syncEnabled: false,
      syncMode: 'off',
      syncUrl: SYNC_DEFAULT_URL,
      syncListenPort: SYNC_DEFAULT_PORT,
    });

    const LOCALE_TEXT = {
      en: {
        title: 'ASCII shark ocean',
        description: 'The same options, ranges and defaults as the SiYuan ASCII Sharks plugin. Changes take effect after saving.',
        sharkCount: 'Sharks',
        sharkCountHint: 'Number of sharks swimming at once (1–8; keep 5 when syncing to match Antigravity / DSH exactly).',
        fishCount: 'Companion fish',
        fishCountHint: 'Number of smaller fish (0–200; 0 shows only sharks).',
        cellWidth: 'Pixel density (cell size)',
        cellWidthHint: 'Smaller values make finer ASCII cells; larger values look more retro (6–14 px).',
        fps: 'Frame rate',
        fpsHint: '60 FPS is smoothest; 30 or 15 FPS use less power.',
        opacity: 'Shark backdrop opacity',
        opacityHint: 'How strongly the background sharks show (30%–100%).',
        paperOpacity: 'Reading-area paper opacity',
        paperOpacityHint: 'Higher values make text clearer; lower values reveal more sharks behind it (40%–98%).',
        syncMode: 'Cross-window sync',
        syncModeHint: 'Off makes no sync requests. Connect joins a local sync service. Serve listens on 127.0.0.1 and also joins its own service for this window. Nothing is sent to a remote server.',
        syncModeOff: 'Off',
        syncModeClient: 'Connect to a sync service',
        syncModeServer: 'Serve locally and join it',
        syncUrl: 'Local sync URL',
        syncUrlHint: 'Loopback http URL ending in /sync, for example http://127.0.0.1:47621/sync. Only 127.x.x.x, localhost and [::1] are accepted.',
        syncListenPort: 'Local service port',
        syncListenPortHint: 'Port on 127.0.0.1 (1024–65535) used while serving. Other DSH windows can connect to http://127.0.0.1:<port>/sync.',
        syncInvalidUrl: 'The sync URL must be a loopback http URL ending in /sync, for example http://127.0.0.1:47621/sync.',
        syncInvalidPort: 'The service port must be a whole number from 1024 to 65535.',
        syncServerOff: 'Sync service is off.',
        syncServerStarting: 'Checking the local sync service on port {port}…',
        syncServerRunning: 'Listening on 127.0.0.1:{port}. Other plugins can use {url}.',
        syncServerConflict: 'Port {port} is already in use by another program, so this plugin is not serving. Stop that program, choose another port, or switch to Connect.',
        syncServerNotSaved: 'Save these settings to apply the service on port {port}.',
        save: 'Save',
        discard: 'Discard',
        reset: 'Restore defaults',
        resetStaged: 'Defaults were filled in. Choose Save to apply them.',
        saved: 'Saved.',
        saveFailed: 'Could not save these settings. Check the value and try again.',
        loading: 'Loading settings…',
        unavailable: 'These settings are unavailable in this window.',
        readOnly: 'This profile is read-only.',
        dirty: 'Unsaved changes',
        clean: 'No unsaved changes',
        saving: 'Saving…',
        countUnit: '',
      },
      zh: {
        title: 'ASCII 鲨鱼动态背景',
        description: '参数、范围与默认值与 SiYuan ASCII Sharks 插件保持一致。保存后立即生效。',
        sharkCount: '鲨鱼数量',
        sharkCountHint: '同时游动的鲨鱼条数（1–8 条；跨屏同步时建议保持默认 5 条以与 Antigravity / DSH 完全一致）',
        fishCount: '小鱼数量',
        fishCountHint: '伴游鱼群数量（0–200 条，0 表示只显示鲨鱼）',
        cellWidth: '像素块密度（字符格子尺寸）',
        cellWidthHint: '数值越小像素越细腻密集，数值越大越粗犷复古（6–14 px）',
        fps: '刷新帧率',
        fpsHint: '60 FPS 最丝滑；30 / 15 FPS 更省电',
        opacity: '鲨鱼背景不透明度',
        opacityHint: '控制背景鲨鱼的深浅（30%–100%）',
        paperOpacity: '正文阅读区遮罩不透明度',
        paperOpacityHint: '越高文字越清晰，越低越透出背后鲨鱼（40%–98%）',
        syncMode: '跨屏同步',
        syncModeHint: '关闭时不发起同步请求。「连接」接入一个本地同步服务；「提供服务」在本机 127.0.0.1 监听，并让当前窗口也加入自己的服务。不会连接远程服务器。',
        syncModeOff: '关闭',
        syncModeClient: '连接同步服务',
        syncModeServer: '在本机提供服务并加入',
        syncUrl: '本地同步 URL',
        syncUrlHint: '必须是回环 http 地址并以 /sync 结尾，例如 http://127.0.0.1:47621/sync。只接受 127.x.x.x、localhost 和 [::1]。',
        syncListenPort: '本地服务端口',
        syncListenPortHint: '提供服务时在 127.0.0.1 监听的端口（1024–65535）。其他 DSH 窗口可填写 http://127.0.0.1:<端口>/sync。',
        syncInvalidUrl: '同步 URL 必须是回环 http 地址并以 /sync 结尾，例如 http://127.0.0.1:47621/sync。',
        syncInvalidPort: '服务端口必须是 1024 到 65535 之间的整数。',
        syncServerOff: '同步服务已关闭。',
        syncServerStarting: '正在检查端口 {port} 上的本地同步服务…',
        syncServerRunning: '正在监听 127.0.0.1:{port}。其他插件可填写 {url}。',
        syncServerConflict: '端口 {port} 已被其他程序占用，本插件没有在提供服务。请关闭占用端口的程序、换一个端口，或改用「连接同步服务」。',
        syncServerNotSaved: '保存这些设置后才会在端口 {port} 上启用服务。',
        save: '保存',
        discard: '放弃',
        reset: '恢复默认设置',
        resetStaged: '已填入默认值，点击「保存」后生效。',
        saved: '已保存。',
        saveFailed: '保存失败，请检查数值后重试。',
        loading: '正在加载设置…',
        unavailable: '当前窗口无法读取这些设置。',
        readOnly: '当前 profile 为只读，无法保存设置。',
        dirty: '有未保存的更改',
        clean: '没有未保存的更改',
        saving: '正在保存…',
        countUnit: ' 条',
      },
    };

    function clampNumber(value, lo, hi, fallback) {
      const n = Number(value);
      if (!Number.isFinite(n)) return fallback;
      return Math.max(lo, Math.min(hi, n));
    }

    function syncUrlForPort(port) {
      return `http://127.0.0.1:${port}/sync`;
    }

    function syncHealthUrlForPort(port) {
      return `http://127.0.0.1:${port}${SYNC_HEALTH_PATH}`;
    }

    /**
     * Accept only a plain Loopback http endpoint. This keeps the optional sync
     * bridge from becoming a configurable outbound network request.
     */
    function normalizeSyncUrl(value) {
      if (typeof value !== 'string' || !value.trim()) return null;
      let url;
      try {
        url = new URL(value.trim());
      } catch (_) {
        return null;
      }
      if (url.protocol !== 'http:' || url.username || url.password || url.search || url.hash) return null;
      const host = url.hostname.toLowerCase();
      const loopbackIpv4 = /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)
        && host.split('.').every(part => Number(part) <= 255);
      if (host !== 'localhost' && host !== '[::1]' && !loopbackIpv4) return null;
      if (url.pathname !== '/sync' && url.pathname !== '/sync/') return null;
      url.pathname = '/sync';
      return url.href;
    }

    function normalizeSyncMode(src) {
      if (src.syncMode === 'off' || src.syncMode === 'client' || src.syncMode === 'server') {
        // 1.1.x stored only syncEnabled. A true legacy value means "client".
        return src.syncMode === 'off' && src.syncEnabled === true ? 'client' : src.syncMode;
      }
      return src.syncEnabled === true ? 'client' : 'off';
    }

    function normalizeSyncPort(value) {
      if (value === '' || value === null || value === undefined) return SYNC_DEFAULT_PORT;
      const number = Number(value);
      if (!Number.isFinite(number)) return SYNC_DEFAULT_PORT;
      return Math.round(clampNumber(number, 1024, 65535, SYNC_DEFAULT_PORT));
    }

    function validateSyncSettings(config) {
      if (config.syncMode === 'client' && !normalizeSyncUrl(config.syncUrl)) return 'invalidUrl';
      if (config.syncMode === 'server') {
        const port = Number(config.syncListenPort);
        if (!Number.isInteger(port) || port < 1024 || port > 65535) return 'invalidPort';
      }
      return null;
    }

    /** Same normalization rules as siyuan-ascii-sharks/src/plugin.js. */
    function normalizeConfig(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      const syncMode = normalizeSyncMode(src);
      return {
        sharkCount: Math.round(clampNumber(src.sharkCount, 1, 8, DEFAULT_CONFIG.sharkCount)),
        fishCount: Math.round(clampNumber(src.fishCount, 0, 200, DEFAULT_CONFIG.fishCount)),
        cellWidth: Math.round(clampNumber(src.cellWidth, 6, 14, DEFAULT_CONFIG.cellWidth)),
        fps: [15, 30, 60].includes(Number(src.fps)) ? Number(src.fps) : DEFAULT_CONFIG.fps,
        opacity: Math.round(clampNumber(src.opacity, 30, 100, DEFAULT_CONFIG.opacity)),
        paperOpacity: Math.round(clampNumber(src.paperOpacity, 40, 98, DEFAULT_CONFIG.paperOpacity)),
        syncEnabled: false,
        syncMode,
        syncUrl: normalizeSyncUrl(src.syncUrl) || DEFAULT_CONFIG.syncUrl,
        syncListenPort: normalizeSyncPort(src.syncListenPort),
      };
    }

    /**
     * Keep the established "ASCII Sharks Paper" look: the page, sidebar, chat
     * surfaces and composer become translucent so the canvas behind #root is
     * visible. opacity and paperOpacity are the two settings shared with the
     * SiYuan plugin; the paper maps to DSH's conversation content area.
     */
    function buildStyles(isLight, config) {
      const stageBg = isLight ? '#fafafa' : '#111114';
      const sharkOpacity = (config.opacity / 100).toFixed(2);
      const paperAlpha = (config.paperOpacity / 100).toFixed(2);
      const paperBg = isLight
        ? `rgba(255, 255, 255, ${paperAlpha})`
        : `rgba(22, 22, 26, ${paperAlpha})`;
      const sidebarBg = isLight ? 'rgba(255, 255, 255, 0.56)' : 'rgba(18, 18, 22, 0.52)';
      const cardBg = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(26, 26, 30, 0.88)';
      const composerBg = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(38, 38, 42, 0.92)';
      const cardBorder = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
      const cardShadow = isLight ? '0 2px 10px rgba(15, 23, 42, 0.04)' : '0 2px 10px rgba(0, 0, 0, 0.25)';

      return `
        html, body, #root {
          background: ${stageBg} !important;
        }
        #root {
          position: relative !important;
          z-index: 1 !important;
          background: transparent !important;
        }
        #${PLUGIN_CANVAS_ID} {
          position: fixed !important;
          inset: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          z-index: 0 !important;
          pointer-events: none !important;
          display: block !important;
          opacity: ${sharkOpacity} !important;
          font-family: ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace !important;
        }
        /* Prefer DSH's stable shell markers. The remaining *_column suffixes are
           private CSS Modules details of the single tested DSH 0.3.0-rc.3 shell.
           If an upgrade renames them the rules stop matching; the Canvas itself
           never depends on these selectors and stays harmless. */
        #root div:has(> [data-shell-overlay]) {
          background: transparent !important;
        }
        #root [class*="_sidebarCol"] {
          background: ${sidebarBg} !important;
        }
        #root [class*="_centerCol"],
        #root [class*="_mainPanel"],
        #root [class*="_mainPanel"] > div,
        #root [class*="_mainPanel"] [class*="kiGsTW_root"],
        #root [class*="_mainPanel"] [class*="_viewArea"],
        #root [class*="_mainPanel"] [class*="_scrollBody"],
        #root [class*="_mainPanel"] [class*="_scroll"],
        #root [class*="_rightbarCol"],
        #root [class*="_bottomRow"],
        #root [class*="_emptyTabHost"],
        #root [data-shell-bottom] {
          background: transparent !important;
          background-color: transparent !important;
        }
        #root [data-conversation-content] {
          background-color: ${paperBg} !important;
        }
        #root [class*="XNZzAa_root"] {
          background: ${cardBg} !important;
          border: 1px solid ${cardBorder} !important;
          border-radius: 12px !important;
          padding: 12px 16px !important;
          box-shadow: ${cardShadow} !important;
        }
        #root .md-code-block {
          background-color: ${cardBg} !important;
        }
        #root [class*="JZLxKW_card"] {
          background-color: ${composerBg} !important;
        }
      `;
    }

    /**
     * Optional SiYuan-compatible shared ocean. It can connect to the original
     * local theme daemon or to another DSH plugin that serves /sync. A
     * configured bridge that cannot be reached leaves the standalone ocean
     * running while backing off.
     */
    function startSyncSession(engine, { url, requireOwnServer = false }) {
      if (typeof fetch !== 'function') return null;
      const clientId = 'dsh:' + Math.random().toString(36).slice(2, 10);
      const healthUrl = new URL(url);
      healthUrl.pathname = SYNC_HEALTH_PATH;
      healthUrl.search = '';
      let stopped = false;
      let timer = 0;
      let controller = null;
      let delayMs = SYNC_INTERVAL_MS;
      let lastStitchSig = '';

      const bounded = (value, fallback, min, max) => (
        Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
      );

      function schedule(delay = delayMs) {
        if (stopped) return;
        clearTimeout(timer);
        timer = setTimeout(poll, delay);
      }

      function onVisibilityChange() {
        if (!stopped && !document.hidden && !controller) schedule(0);
      }

      async function poll() {
        timer = 0;
        if (stopped || engine.disposed) return;
        if (document.hidden) {
          schedule(SYNC_INTERVAL_MS);
          return;
        }
        controller = new AbortController();
        const requestController = controller;
        const abortTimer = setTimeout(() => requestController.abort(), SYNC_TIMEOUT_MS);
        let received = false;
        try {
          if (requireOwnServer) {
            const healthRes = await fetch(healthUrl.href, {
              method: 'GET',
              cache: 'no-store',
              signal: requestController.signal,
            });
            const health = await healthRes.json().catch(() => null);
            if (!healthRes.ok || health?.server !== SYNC_SERVER_ID) {
              throw new Error('the configured port is not served by this plugin');
            }
          }
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: requestController.signal,
            body: JSON.stringify({
              id: clientId,
              appName: 'dsh',
              sx: typeof window.screenX === 'number' ? window.screenX : 0,
              sy: typeof window.screenY === 'number' ? window.screenY : 0,
              iw: window.innerWidth || 1280,
              ih: window.innerHeight || 800,
            }),
          });
          if (!res.ok) throw new Error('sync bridge returned ' + res.status);
          const sync = await res.json();
          if (stopped || !sync || !Number.isFinite(sync.seed) || !Number.isFinite(sync.epoch)) {
            throw new Error('sync bridge returned an invalid payload');
          }
          if (requireOwnServer && sync.server !== SYNC_SERVER_ID) {
            throw new Error('the configured port is not served by this plugin');
          }
          received = true;
          const sig = `${sync.stitchSig || ''}|${sync.epoch}`;
          if (sig !== lastStitchSig) {
            lastStitchSig = sig;
            if (typeof engine.resync === 'function') {
              engine.resync(
                sync.seed,
                sync.epoch,
                bounded(sync.worldWidth, 0, 0, SYNC_MAX_WORLD_PX),
                bounded(sync.worldHeight, 0, 0, SYNC_MAX_WORLD_PX),
                bounded(sync.originX, 0, -SYNC_MAX_ORIGIN_PX, SYNC_MAX_ORIGIN_PX),
                bounded(sync.originY, 0, -SYNC_MAX_ORIGIN_PX, SYNC_MAX_ORIGIN_PX),
                Number.isFinite(sync.fixedViewX)
                  ? bounded(sync.fixedViewX, 0, 0, SYNC_MAX_WORLD_PX) : null,
                Number.isFinite(sync.fixedViewY)
                  ? bounded(sync.fixedViewY, 0, 0, SYNC_MAX_WORLD_PX) : null,
              );
            }
          }
        } catch (_) {
          // Daemon offline: keep the local engine running standalone.
        } finally {
          clearTimeout(abortTimer);
          if (controller === requestController) controller = null;
          if (!stopped) {
            delayMs = received
              ? SYNC_INTERVAL_MS
              : Math.min(SYNC_BACKOFF_MAX_MS, Math.max(SYNC_INTERVAL_MS, delayMs * 2));
            schedule();
          }
        }
      }

      document.addEventListener('visibilitychange', onVisibilityChange);
      poll();

      return () => {
        stopped = true;
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (timer) clearTimeout(timer);
        if (controller) controller.abort();
        try {
          fetch(`${url}?id=${encodeURIComponent(clientId)}`, {
            method: 'DELETE',
            keepalive: true,
          }).catch(() => {});
        } catch (_) {}
      };
    }

    /**
     * The Host owns the port. The settings page probes the loopback health
     * endpoint so it can distinguish "serving", "port belongs to something
     * else", and "not ready yet", without exposing a privileged status API.
     */
    function useLocalSyncServiceStatus(mode, port) {
      const [status, setStatus] = useState('off');
      useEffect(() => {
        if (mode !== 'server') {
          setStatus('off');
          return undefined;
        }
        let stopped = false;
        let inFlight = false;
        let controller = null;
        setStatus('checking');

        async function probe() {
          if (stopped || inFlight) return;
          inFlight = true;
          controller = new AbortController();
          const requestController = controller;
          const abortTimer = setTimeout(() => requestController.abort(), SYNC_TIMEOUT_MS);
          let next = 'starting';
          try {
            const res = await fetch(syncHealthUrlForPort(port), {
              method: 'GET',
              cache: 'no-store',
              signal: requestController.signal,
            });
            const health = await res.json().catch(() => null);
            next = res.ok && health?.server === SYNC_SERVER_ID ? 'running' : 'conflict';
          } catch (_) {
            next = 'starting';
          } finally {
            clearTimeout(abortTimer);
            inFlight = false;
            if (controller === requestController) controller = null;
            if (!stopped) setStatus(previous => previous === next ? previous : next);
          }
        }

        probe();
        const timer = setInterval(probe, 3000);
        return () => {
          stopped = true;
          clearInterval(timer);
          if (controller) controller.abort();
        };
      }, [mode, port]);
      return status;
    }

    /**
     * The canvas and its engine are owned by this effect. Resource-changing
     * settings rebuild the engine; fps is updated in place; opacity and
     * paperOpacity are class-level CSS values and do not touch the engine.
     */
    function SharkScene({ scheme, config }) {
      const canvasRef = useRef(null);
      const engineRef = useRef(null);
      const schemeRef = useRef(scheme);
      schemeRef.current = scheme;
      const configRef = useRef(config);
      configRef.current = config;

      useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const cfg = configRef.current;
        const api = __sharksEngine;
        const engine = new api.OceanEngine(canvas, SHARK_POOL.slice(0, cfg.sharkCount), {
          theme: schemeRef.current,
          fish: cfg.fishCount,
          pointer: cfg.syncMode === 'off',
          clearCentre: false,
          contain: true,
          maxDpr: 1.5,
          maxFps: cfg.fps,
          idleFps: cfg.fps,
          cellWidth: cfg.cellWidth,
        });
        engineRef.current = engine;
        const syncUrl = cfg.syncMode === 'server'
          ? syncUrlForPort(cfg.syncListenPort)
          : cfg.syncUrl;
        const stopSync = cfg.syncMode === 'off'
          ? null
          : startSyncSession(engine, { url: syncUrl, requireOwnServer: cfg.syncMode === 'server' });

        return () => {
          if (stopSync) stopSync();
          try { engine.destroy(); } catch (_) {}
          if (engineRef.current === engine) engineRef.current = null;
        };
      }, [
        config.sharkCount, config.fishCount, config.cellWidth,
        config.syncMode, config.syncUrl, config.syncListenPort,
      ]);

      useEffect(() => {
        const engine = engineRef.current;
        if (!engine) return;
        engine.maxFps = config.fps;
        engine.idleFps = config.fps;
      }, [config.fps]);

      useEffect(() => {
        const engine = engineRef.current;
        if (!engine) return;
        engine.renderer.setTheme(scheme);
        if (engine.frozen) {
          try { engine.drawStill(); } catch (_) {}
        }
      }, [scheme]);

      return h('canvas', {
        id: PLUGIN_CANVAS_ID,
        ref: canvasRef,
        className: 'dsh-ascii-shark-ocean-canvas',
        'aria-hidden': 'true',
        'data-dsh-ascii-shark-ocean': '',
      });
    }

    /** Subscribe to the Host settings mirror owned by the settings client service. */
    function useConfigSnapshot(configForm) {
      const subscribe = useCallback((listener) => configForm.subscribe(listener), [configForm]);
      const getSnapshot = useCallback(() => configForm.getSnapshot(), [configForm]);
      return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    }

    /**
     * A slot entry that portals its children to the document body through the
     * renderer's supported hook. Both the style and canvas are portal children
     * and therefore disappear with this React tree.
     */
    function makeBackdrop(configForm) {
      return function SharkBackdrop(props) {
        const Portal = props.useDocumentPortal();
        const colorScheme = props.useTheme(snapshot => snapshot.active.colorScheme);
        const snapshot = useConfigSnapshot(configForm);
        const config = normalizeConfig(snapshot.value);
        const isLight = colorScheme !== 'dark';
        return h(Portal, null,
          h('style', { id: PLUGIN_STYLE_ID }, buildStyles(isLight, config)),
          h(SharkScene, { scheme: isLight ? 'light' : 'dark', config }),
        );
      };
    }

    const SETTINGS_CSS = `
      .dsh-ascii-shark-ocean-settings {
        display: flex; flex-direction: column; gap: 18px;
        max-width: 760px; padding: 24px 24px 40px; box-sizing: border-box;
        color: var(--dsw-alias-label-primary);
      }
      .dsh-ascii-shark-ocean-settings * { box-sizing: border-box; }
      .dsh-ascii-shark-ocean-settings-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; }
      .dsh-ascii-shark-ocean-settings-description { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
      .dsh-ascii-shark-ocean-settings-card {
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden;
      }
      .dsh-ascii-shark-ocean-setting { padding: 16px 18px; border-top: 1px solid var(--dsw-alias-border-l1); display: flex; flex-direction: column; gap: 8px; }
      .dsh-ascii-shark-ocean-setting:first-child { border-top: 0; }
      .dsh-ascii-shark-ocean-setting-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
      .dsh-ascii-shark-ocean-setting-label { font-size: 13px; font-weight: 600; line-height: 20px; }
      .dsh-ascii-shark-ocean-setting-value { color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .dsh-ascii-shark-ocean-setting-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .dsh-ascii-shark-ocean-range { width: 100%; margin: 0; accent-color: var(--dsw-alias-brand-primary); }
      .dsh-ascii-shark-ocean-select {
        width: 200px; max-width: 100%; height: 30px; padding: 0 8px;
        border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit;
      }
      .dsh-ascii-shark-ocean-input {
        width: 100%; max-width: 480px; height: 32px; padding: 0 10px;
        border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit;
      }
      .dsh-ascii-shark-ocean-input[type="number"] { max-width: 200px; }
      .dsh-ascii-shark-ocean-switch-row { display: flex; align-items: flex-start; gap: 10px; padding: 16px 18px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .dsh-ascii-shark-ocean-switch { width: 16px; height: 16px; margin: 2px 0 0; accent-color: var(--dsw-alias-brand-primary); flex: 0 0 auto; }
      .dsh-ascii-shark-ocean-switch-copy { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
      .dsh-ascii-shark-ocean-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .dsh-ascii-shark-ocean-button {
        min-height: 30px; padding: 4px 12px; border-radius: 7px;
        border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary); font: inherit; cursor: pointer;
      }
      .dsh-ascii-shark-ocean-button:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
      .dsh-ascii-shark-ocean-button[data-primary] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
      .dsh-ascii-shark-ocean-button:disabled { cursor: default; opacity: 0.45; }
      .dsh-ascii-shark-ocean-button:focus-visible, .dsh-ascii-shark-ocean-range:focus-visible,
      .dsh-ascii-shark-ocean-select:focus-visible, .dsh-ascii-shark-ocean-input:focus-visible,
      .dsh-ascii-shark-ocean-switch:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px;
      }
      .dsh-ascii-shark-ocean-status { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; min-height: 18px; }
      .dsh-ascii-shark-ocean-status[data-error] { color: var(--dsw-alias-state-error-primary); }
      .dsh-ascii-shark-ocean-status[data-state="running"] { color: var(--dsw-alias-state-success-primary, var(--dsw-alias-label-secondary)); }
    `;

    function RangeSetting(props) {
      const id = SETTINGS_ID_PREFIX + props.name;
      const hintId = id + '-hint';
      return h('div', { className: 'dsh-ascii-shark-ocean-setting' },
        h('div', { className: 'dsh-ascii-shark-ocean-setting-head' },
          h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: id }, props.label),
          h('output', { className: 'dsh-ascii-shark-ocean-setting-value', htmlFor: id }, `${props.value}${props.unit}`),
        ),
        h('input', {
          id,
          className: 'dsh-ascii-shark-ocean-range',
          type: 'range',
          min: props.min,
          max: props.max,
          step: props.step,
          value: props.value,
          disabled: props.disabled,
          'aria-describedby': hintId,
          onChange: (event) => props.onChange(Number(event.target.value)),
        }),
        h('p', { id: hintId, className: 'dsh-ascii-shark-ocean-setting-hint' }, props.hint),
      );
    }

    function makeSettingsSection(configForm, fallbackT) {
      return function SharkSettings(props) {
        const t = props.t || fallbackT;
        const snapshot = useConfigSnapshot(configForm);
        const accepted = normalizeConfig(snapshot.value);
        const acceptedKey = JSON.stringify(accepted);
        const acceptedRef = useRef(accepted);
        acceptedRef.current = accepted;
        const acceptedKeyRef = useRef(acceptedKey);
        const [draft, setDraft] = useState(accepted);
        const [saving, setSaving] = useState(false);
        const [message, setMessage] = useState(null);
        const [resetOnSave, setResetOnSave] = useState(false);
        const syncStatus = useLocalSyncServiceStatus(accepted.syncMode, accepted.syncListenPort);

        // Keep an untouched draft in step with host changes; never clobber edits.
        useEffect(() => {
          if (acceptedKeyRef.current === acceptedKey) return;
          const previousKey = acceptedKeyRef.current;
          acceptedKeyRef.current = acceptedKey;
          setDraft(prev => (JSON.stringify(prev) === previousKey ? acceptedRef.current : prev));
        }, [acceptedKey]);

        const dirty = JSON.stringify(draft) !== acceptedKey;
        const ready = snapshot.status === 'ready';
        const canEdit = ready && snapshot.writable;
        const setField = (field, value) => {
          setDraft(prev => ({ ...prev, [field]: value }));
          setMessage(null);
          setResetOnSave(false);
        };

        const save = async () => {
          if (!canEdit || saving || !dirty) return;
          const validationError = validateSyncSettings(draft);
          if (validationError) {
            setMessage(validationError);
            return;
          }
          const prepared = {
            ...draft,
            syncEnabled: false,
            syncUrl: normalizeSyncUrl(draft.syncUrl) || DEFAULT_CONFIG.syncUrl,
            syncListenPort: normalizeSyncPort(draft.syncListenPort),
          };
          setDraft(prepared);
          if (JSON.stringify(prepared) === acceptedKey) {
            setMessage(null);
            return;
          }
          setSaving(true);
          setMessage(null);
          try {
            const ops = resetOnSave
              ? CONFIG_FIELDS.map(field => ({ op: 'unset', path: [field] }))
              : CONFIG_FIELDS.map(field => ({
                op: 'set',
                path: [field],
                value: prepared[field],
              }));
            const acceptedWrite = await configForm.mutate(ops, snapshot.revision);
            setMessage(acceptedWrite ? 'saved' : 'saveFailed');
            if (acceptedWrite) setResetOnSave(false);
          } catch (_) {
            setMessage('saveFailed');
          } finally {
            setSaving(false);
          }
        };

        const header = h('header', null,
          h('h2', { className: 'dsh-ascii-shark-ocean-settings-title' }, t('title')),
          h('p', { className: 'dsh-ascii-shark-ocean-settings-description' }, t('description')),
        );
        const style = h('style', null, SETTINGS_CSS);

        if (snapshot.status === 'loading') {
          return h('section', { className: 'dsh-ascii-shark-ocean-settings', 'data-dsh-ascii-shark-ocean-settings': '' },
            style, header, h('p', { className: 'dsh-ascii-shark-ocean-status', role: 'status' }, t('loading')));
        }
        if (snapshot.status === 'unavailable') {
          return h('section', { className: 'dsh-ascii-shark-ocean-settings', 'data-dsh-ascii-shark-ocean-settings': '' },
            style, header, h('p', { className: 'dsh-ascii-shark-ocean-status', role: 'status' }, t('unavailable')));
        }

        const disabled = !canEdit || saving;
        const countUnit = t('countUnit');
        const rows = [
          h(RangeSetting, {
            key: 'sharkCount', name: 'sharkCount', label: t('sharkCount'), hint: t('sharkCountHint'),
            value: draft.sharkCount, min: 1, max: 8, step: 1, unit: countUnit,
            disabled, onChange: value => setField('sharkCount', value),
          }),
          h(RangeSetting, {
            key: 'fishCount', name: 'fishCount', label: t('fishCount'), hint: t('fishCountHint'),
            value: draft.fishCount, min: 0, max: 200, step: 5, unit: countUnit,
            disabled, onChange: value => setField('fishCount', value),
          }),
          h(RangeSetting, {
            key: 'cellWidth', name: 'cellWidth', label: t('cellWidth'), hint: t('cellWidthHint'),
            value: draft.cellWidth, min: 6, max: 14, step: 1, unit: ' px',
            disabled, onChange: value => setField('cellWidth', value),
          }),
          h('div', { className: 'dsh-ascii-shark-ocean-setting', key: 'fps' },
            h('div', { className: 'dsh-ascii-shark-ocean-setting-head' },
              h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: SETTINGS_ID_PREFIX + 'fps' }, t('fps')),
            ),
            h('select', {
              id: SETTINGS_ID_PREFIX + 'fps',
              className: 'dsh-ascii-shark-ocean-select',
              value: String(draft.fps),
              disabled,
              'aria-describedby': SETTINGS_ID_PREFIX + 'fps-hint',
              onChange: event => setField('fps', Number(event.target.value)),
            }, [60, 30, 15].map(fps => h('option', { key: fps, value: String(fps) }, `${fps} FPS`))),
            h('p', { id: SETTINGS_ID_PREFIX + 'fps-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('fpsHint')),
          ),
          h(RangeSetting, {
            key: 'opacity', name: 'opacity', label: t('opacity'), hint: t('opacityHint'),
            value: draft.opacity, min: 30, max: 100, step: 2, unit: '%',
            disabled, onChange: value => setField('opacity', value),
          }),
          h(RangeSetting, {
            key: 'paperOpacity', name: 'paperOpacity', label: t('paperOpacity'), hint: t('paperOpacityHint'),
            value: draft.paperOpacity, min: 40, max: 98, step: 2, unit: '%',
            disabled, onChange: value => setField('paperOpacity', value),
          }),
        ];

        const syncModeId = SETTINGS_ID_PREFIX + 'syncMode';
        rows.push(h('div', { className: 'dsh-ascii-shark-ocean-setting', key: 'syncMode' },
          h('div', { className: 'dsh-ascii-shark-ocean-setting-head' },
            h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: syncModeId }, t('syncMode')),
          ),
          h('select', {
            id: syncModeId,
            className: 'dsh-ascii-shark-ocean-select',
            value: draft.syncMode,
            disabled,
            'aria-describedby': syncModeId + '-hint',
            onChange: event => setField('syncMode', event.target.value),
          }, [
            ['off', t('syncModeOff')],
            ['client', t('syncModeClient')],
            ['server', t('syncModeServer')],
          ].map(([value, label]) => h('option', { key: value, value }, label))),
          h('p', { id: syncModeId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('syncModeHint')),
        ));

        if (draft.syncMode === 'client') {
          const syncUrlId = SETTINGS_ID_PREFIX + 'syncUrl';
          rows.push(h('div', { className: 'dsh-ascii-shark-ocean-setting', key: 'syncUrl' },
            h('div', { className: 'dsh-ascii-shark-ocean-setting-head' },
              h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: syncUrlId }, t('syncUrl')),
            ),
            h('input', {
              id: syncUrlId,
              className: 'dsh-ascii-shark-ocean-input',
              type: 'url',
              inputMode: 'url',
              spellCheck: false,
              autoCapitalize: 'off',
              autoCorrect: 'off',
              value: draft.syncUrl,
              disabled,
              'aria-describedby': syncUrlId + '-hint',
              onChange: event => setField('syncUrl', event.target.value),
            }),
            h('p', { id: syncUrlId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('syncUrlHint')),
          ));
        }

        if (draft.syncMode === 'server') {
          const portId = SETTINGS_ID_PREFIX + 'syncListenPort';
          const draftPort = Number(draft.syncListenPort);
          let statusText = '';
          let statusState = 'starting';
          if (accepted.syncMode !== 'server' || accepted.syncListenPort !== draftPort) {
            statusText = t('syncServerNotSaved').replace('{port}', String(draftPort));
          } else if (syncStatus === 'running') {
            statusState = 'running';
            statusText = t('syncServerRunning')
              .replace('{port}', String(accepted.syncListenPort))
              .replace('{url}', syncUrlForPort(accepted.syncListenPort));
          } else if (syncStatus === 'conflict') {
            statusState = 'conflict';
            statusText = t('syncServerConflict').replace('{port}', String(accepted.syncListenPort));
          } else {
            statusText = t('syncServerStarting').replace('{port}', String(accepted.syncListenPort));
          }
          rows.push(h('div', { className: 'dsh-ascii-shark-ocean-setting', key: 'syncListenPort' },
            h('div', { className: 'dsh-ascii-shark-ocean-setting-head' },
              h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: portId }, t('syncListenPort')),
            ),
            h('input', {
              id: portId,
              className: 'dsh-ascii-shark-ocean-input',
              type: 'number',
              inputMode: 'numeric',
              min: 1024,
              max: 65535,
              step: 1,
              value: draft.syncListenPort,
              disabled,
              'aria-describedby': portId + '-hint ' + portId + '-status',
              onChange: event => setField('syncListenPort', event.target.value === '' ? '' : Number(event.target.value)),
            }),
            h('p', { id: portId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('syncListenPortHint')),
            h('p', {
              id: portId + '-status',
              className: 'dsh-ascii-shark-ocean-status',
              'data-state': statusState,
              'data-error': statusState === 'conflict' ? '' : undefined,
              role: 'status',
            }, statusText),
          ));
        }

        const dirtyOrSaved = message === 'saved' ? t('saved')
          : message === 'saveFailed' ? t('saveFailed')
          : message === 'invalidUrl' ? t('syncInvalidUrl')
          : message === 'invalidPort' ? t('syncInvalidPort')
          : message === 'resetStaged' ? t('resetStaged')
          : dirty ? t('dirty') : t('clean');

        return h('section', { className: 'dsh-ascii-shark-ocean-settings', 'data-dsh-ascii-shark-ocean-settings': '' },
          style,
          header,
          !canEdit && h('p', { className: 'dsh-ascii-shark-ocean-status', role: 'status' }, t('readOnly')),
          h('div', { className: 'dsh-ascii-shark-ocean-settings-card' }, rows),
          h('div', { className: 'dsh-ascii-shark-ocean-actions' },
            h('button', {
              type: 'button', className: 'dsh-ascii-shark-ocean-button', 'data-primary': '',
              disabled: disabled || !dirty, onClick: save,
            }, saving ? t('saving') : t('save')),
            h('button', {
              type: 'button', className: 'dsh-ascii-shark-ocean-button',
              disabled: saving || !dirty,
              onClick: () => { setDraft(accepted); setMessage(null); setResetOnSave(false); },
            }, t('discard')),
            h('button', {
              type: 'button', className: 'dsh-ascii-shark-ocean-button',
              disabled: disabled || JSON.stringify(draft) === JSON.stringify(DEFAULT_CONFIG),
              onClick: () => {
                setDraft(normalizeConfig(DEFAULT_CONFIG));
                setMessage('resetStaged');
                setResetOnSave(true);
              },
            }, t('reset')),
          ),
          h('p', {
            className: 'dsh-ascii-shark-ocean-status',
            'data-error': message === 'saveFailed' || message === 'invalidUrl' || message === 'invalidPort'
              ? '' : undefined,
            role: 'status',
          }, dirtyOrSaved),
        );
      };
    }

    function apply(ctx) {
      const t = ctx.locale.bind(LOCALE_NS);
      ctx.effect(
        () => ctx.locale.register(LOCALE_NS, { en: LOCALE_TEXT.en, zh: LOCALE_TEXT.zh }),
        'dsh-ascii-shark-ocean: settings copy',
      );

      const configForm = ctx.configForms.get(CONFIG_NS);


      const SharkBackdrop = makeBackdrop(configForm);
      const SharkSettings = makeSettingsSection(configForm, t);

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'ascii-shark-ocean-backdrop',
        order: -100,
      }, SharkBackdrop));

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: CONFIG_NS,
        order: 80,
        locale: LOCALE_NS,
        module: 'dsh-ascii-shark-ocean',
        label: () => t('title'),
      }, SharkSettings));
    }

    return { inject: ['slots', 'theme', 'configForms', 'locale'], apply };
  },
});
