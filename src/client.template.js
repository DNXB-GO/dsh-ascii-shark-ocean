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

    const APPEARANCE_FIELDS = [
      'sharkCount',
      'fishCount',
      'cellWidth',
      'fps',
      'opacity',
      'paperOpacity',
    ];
    const SYNC_ROLES = ['auto', 'client', 'server'];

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
      syncRole: 'auto',
      syncUrl: SYNC_DEFAULT_URL,
      syncListenPort: SYNC_DEFAULT_PORT,
    });

    // Tiny module-level store used by the live Sync card. It is populated from
    // actual sync responses, not from optimistic configuration state.
    let syncRuntimeSnapshot = Object.freeze({ state: 'idle', reason: null, count: null });
    const syncRuntimeListeners = new Set();
    let syncSessionSerial = 0;

    function publishSyncRuntime(patch) {
      const next = {
        state: patch.state ?? 'idle',
        reason: patch.reason ?? null,
        count: Number.isFinite(patch.count) ? patch.count : null,
      };
      const previous = syncRuntimeSnapshot;
      if (previous.state === next.state && previous.reason === next.reason && previous.count === next.count) return;
      syncRuntimeSnapshot = Object.freeze(next);
      for (const listener of syncRuntimeListeners) listener();
    }

    function subscribeSyncRuntime(listener) {
      syncRuntimeListeners.add(listener);
      return () => syncRuntimeListeners.delete(listener);
    }

    function getSyncRuntimeSnapshot() {
      return syncRuntimeSnapshot;
    }

    function useSyncRuntimeStatus() {
      return useSyncExternalStore(subscribeSyncRuntime, getSyncRuntimeSnapshot, getSyncRuntimeSnapshot);
    }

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
        syncTitle: 'Cross-window sync',
        syncDescription: 'Join DSH windows on this computer into one continuous ocean.',
        syncToggleLabel: 'Share this ocean',
        syncStateConnected: 'Connected',
        syncStateConnecting: 'Connecting…',
        syncStateDisconnected: 'Not connected',
        syncWindows: '{count} windows',
        syncErrorUnavailable: 'No local sync service is available.',
        syncErrorPort: 'Port {port} is in use.',
        syncErrorGeneric: 'Could not connect.',
        syncAdvanced: 'Advanced',
        syncAdvancedHide: 'Hide advanced',
        syncRole: 'Sharing mode',
        syncRoleAuto: 'Automatic (recommended)',
        syncRoleAutoHint: 'Join a running sync service, or start one here if none exists.',
        syncRoleClient: 'Connect to existing service',
        syncRoleClientHint: 'Connect to a local service without opening a port.',
        syncRoleServer: 'Serve from this machine',
        syncRoleServerHint: 'Open a loopback service for other DSH windows; this window joins it too.',
        syncUrl: 'Sync address',
        syncUrlHint: 'Loopback http address ending in /sync.',
        syncListenPort: 'Local port',
        syncListenPortHint: 'Loopback port, 1024–65535.',
        syncApply: 'Apply',
        syncApplying: 'Applying…',
        syncApplyFailed: 'Could not save. Try again.',
        syncPrivacy: 'Local loopback only. Nothing is sent over the network.',
        syncJoinAddress: 'Other windows can use {url}',
        syncInvalidUrl: 'Use a loopback http address ending in /sync.',
        syncInvalidPort: 'Enter a whole port from 1024 to 65535.',
        sceneTitle: 'Scene',
        save: 'Save',
        discard: 'Discard',
        reset: 'Restore scene defaults',
        resetStaged: 'Scene defaults were filled in. Choose Save to apply them.',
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
        syncTitle: '跨屏同步',
        syncDescription: '让同一台电脑上的 DSH 窗口拼成一片连续的海。',
        syncToggleLabel: '共享这片海',
        syncStateConnected: '已连接',
        syncStateConnecting: '正在连接…',
        syncStateDisconnected: '未连接',
        syncWindows: '{count} 个窗口',
        syncErrorUnavailable: '没有可用的本机同步服务。',
        syncErrorPort: '{port} 端口被占用。',
        syncErrorGeneric: '连接没有成功。',
        syncAdvanced: '高级设置',
        syncAdvancedHide: '收起高级设置',
        syncRole: '共享方式',
        syncRoleAuto: '自动（推荐）',
        syncRoleAutoHint: '有同步服务就加入，没有就由本机提供一个。',
        syncRoleClient: '连接已有服务',
        syncRoleClientHint: '只连接本机地址，不开放端口。',
        syncRoleServer: '由本机提供',
        syncRoleServerHint: '在本机开放回环端口，当前窗口也一起加入。',
        syncUrl: '同步地址',
        syncUrlHint: '以 /sync 结尾的回环 http 地址。',
        syncListenPort: '本机端口',
        syncListenPortHint: '回环端口，1024–65535。',
        syncApply: '应用',
        syncApplying: '正在应用…',
        syncApplyFailed: '保存失败，请重试。',
        syncPrivacy: '只在本机回环地址共享，不发送到网络。',
        syncJoinAddress: '其他窗口可填写 {url}',
        syncInvalidUrl: '请填写以 /sync 结尾的回环 http 地址。',
        syncInvalidPort: '请输入 1024 到 65535 的整数端口。',
        sceneTitle: '画面',
        save: '保存',
        discard: '放弃',
        reset: '恢复画面默认值',
        resetStaged: '已填入画面默认值，点击「保存」后生效。',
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

    function normalizeSyncPort(value) {
      if (value === '' || value === null || value === undefined) return SYNC_DEFAULT_PORT;
      const number = Number(value);
      if (!Number.isFinite(number)) return SYNC_DEFAULT_PORT;
      return Math.round(clampNumber(number, 1024, 65535, SYNC_DEFAULT_PORT));
    }

    /**
     * v1.1 used syncEnabled=true to join the theme daemon. v1.2 replaced that
     * switch with syncMode=off/client/server. The current model separates the
     * on/off switch (syncEnabled) from the remembered role (syncRole).
     */
    function normalizeSyncPreferences(src) {
      const legacyRole = src.syncMode === 'client' || src.syncMode === 'server' ? src.syncMode : null;
      const enabled = src.syncEnabled === true || legacyRole !== null;
      let role = SYNC_ROLES.includes(src.syncRole) ? src.syncRole : 'auto';
      if (src.syncEnabled !== true && legacyRole !== null) role = legacyRole;
      return {
        syncEnabled: enabled,
        syncRole: role,
        syncUrl: normalizeSyncUrl(src.syncUrl) || DEFAULT_CONFIG.syncUrl,
        syncListenPort: normalizeSyncPort(src.syncListenPort),
      };
    }

    function normalizeAppearanceConfig(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      return {
        sharkCount: Math.round(clampNumber(src.sharkCount, 1, 8, DEFAULT_CONFIG.sharkCount)),
        fishCount: Math.round(clampNumber(src.fishCount, 0, 200, DEFAULT_CONFIG.fishCount)),
        cellWidth: Math.round(clampNumber(src.cellWidth, 6, 14, DEFAULT_CONFIG.cellWidth)),
        fps: [15, 30, 60].includes(Number(src.fps)) ? Number(src.fps) : DEFAULT_CONFIG.fps,
        opacity: Math.round(clampNumber(src.opacity, 30, 100, DEFAULT_CONFIG.opacity)),
        paperOpacity: Math.round(clampNumber(src.paperOpacity, 40, 98, DEFAULT_CONFIG.paperOpacity)),
      };
    }

    function validateSyncSettings(config) {
      if (!config.syncEnabled) return null;
      if (config.syncRole === 'client' && !normalizeSyncUrl(config.syncUrl)) return 'invalidUrl';
      if (config.syncRole === 'server') {
        const port = Number(config.syncListenPort);
        if (!Number.isInteger(port) || port < 1024 || port > 65535) return 'invalidPort';
      }
      return null;
    }

    /** Normalized runtime configuration, including the shared-ocean switch. */
    function normalizeConfig(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      return {
        ...normalizeAppearanceConfig(src),
        ...normalizeSyncPreferences(src),
      };
    }

    function syncStatusView(runtime, config) {
      if (!config.syncEnabled) {
        return { kind: 'off', labelKey: null, count: null, detailKey: null, detailPort: null };
      }
      if (runtime.state === 'connected') {
        return {
          kind: 'connected',
          labelKey: 'syncStateConnected',
          count: runtime.count > 1 ? runtime.count : null,
          detailKey: null,
          detailPort: null,
        };
      }
      if (runtime.state === 'disconnected') {
        if (runtime.reason === 'port-conflict' && config.syncRole === 'server') {
          return {
            kind: 'error', labelKey: 'syncStateDisconnected', count: null,
            detailKey: 'syncErrorPort', detailPort: config.syncListenPort,
          };
        }
        return {
          kind: 'error', labelKey: 'syncStateDisconnected', count: null,
          detailKey: runtime.reason === 'unavailable' ? 'syncErrorUnavailable' : 'syncErrorGeneric',
          detailPort: null,
        };
      }
      return { kind: 'connecting', labelKey: 'syncStateConnecting', count: null, detailKey: null, detailPort: null };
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
          /* The canvas is rendered through the document portal. DSH marks
             every body-level portal child as -webkit-app-region: no-drag to
             keep portalled UI out of window dragging. Electron's app-region
             is geometric and ignores pointer-events, so a full-window canvas
             would otherwise cancel the title-bar drag regions underneath it.
             Restore the initial (non-region) value for this pointer-transparent
             layer so drag rows inside #root keep working. */
          -webkit-app-region: initial !important;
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
    function startSyncSession(engine, {
      url, requireOwnServer = false, onState = () => {}, initialDelayMs = 0,
    }) {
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
      let failures = 0;
      let everConnected = false;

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
        let failureReason = 'unavailable';
        try {
          if (requireOwnServer) {
            const healthRes = await fetch(healthUrl.href, {
              method: 'GET',
              cache: 'no-store',
              signal: requestController.signal,
            });
            const health = await healthRes.json().catch(() => null);
            if (!healthRes.ok || health?.server !== SYNC_SERVER_ID) {
              const error = new Error('the configured port is not served by this plugin');
              error.syncReason = 'port-conflict';
              throw error;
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
            const error = new Error('the configured port is not served by this plugin');
            error.syncReason = 'port-conflict';
            throw error;
          }
          received = true;
          failures = 0;
          everConnected = true;
          if (!stopped) {
            onState({
              state: 'connected',
              count: Number.isInteger(sync.clients) ? sync.clients : null,
              reason: null,
            });
          }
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
        } catch (error) {
          // Daemon offline: keep the local engine running standalone.
          failures += 1;
          failureReason = error?.syncReason || 'unavailable';
        } finally {
          clearTimeout(abortTimer);
          if (controller === requestController) controller = null;
          if (!stopped) {
            if (!received && (everConnected || failures >= 2)) {
              onState({ state: 'disconnected', reason: failureReason, count: null });
            }
            delayMs = received
              ? SYNC_INTERVAL_MS
              : Math.min(SYNC_BACKOFF_MAX_MS, Math.max(SYNC_INTERVAL_MS, delayMs * 2));
            schedule();
          }
        }
      }

      document.addEventListener('visibilitychange', onVisibilityChange);
      if (initialDelayMs > 0) schedule(initialDelayMs);
      else poll();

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
     * The canvas and its engine are owned by this effect. Resource-changing
     * scene settings rebuild the engine; sync role/url changes are handled by
     * the separate effect below and do not rebuild it.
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
          pointer: !cfg.syncEnabled,
          clearCentre: false,
          contain: true,
          maxDpr: 1.5,
          maxFps: cfg.fps,
          idleFps: cfg.fps,
          cellWidth: cfg.cellWidth,
        });
        engineRef.current = engine;

        return () => {
          try { engine.destroy(); } catch (_) {}
          if (engineRef.current === engine) engineRef.current = null;
        };
      }, [
        config.sharkCount, config.fishCount, config.cellWidth,
        config.syncEnabled,
      ]);

      useEffect(() => {
        const engine = engineRef.current;
        const token = ++syncSessionSerial;
        if (!engine || !config.syncEnabled) {
          publishSyncRuntime({ state: 'idle' });
          return undefined;
        }
        let url = SYNC_DEFAULT_URL;
        let requireOwnServer = false;
        if (config.syncRole === 'client') {
          url = config.syncUrl;
        } else if (config.syncRole === 'server') {
          url = syncUrlForPort(config.syncListenPort);
          requireOwnServer = true;
        }
        let stopped = false;
        publishSyncRuntime({ state: 'connecting' });
        const stopSync = startSyncSession(engine, {
          url,
          requireOwnServer,
          initialDelayMs: config.syncRole === 'auto' ? 200 : 0,
          onState: (next) => {
            if (!stopped) publishSyncRuntime(next);
          },
        });
        return () => {
          stopped = true;
          if (stopSync) stopSync();
          if (token === syncSessionSerial) publishSyncRuntime({ state: 'idle' });
        };
      }, [
        config.syncEnabled, config.syncRole, config.syncUrl, config.syncListenPort,
        config.sharkCount, config.fishCount, config.cellWidth,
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
      .dsh-ascii-shark-ocean-section-title { margin: 6px 0 -8px; color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 600; line-height: 20px; }
      .dsh-ascii-shark-ocean-sync-card {
        padding: 18px 20px 14px; border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 14px; background: var(--dsw-alias-bg-layer-1);
      }
      .dsh-ascii-shark-ocean-sync-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
      .dsh-ascii-shark-ocean-sync-copy { min-width: 0; }
      .dsh-ascii-shark-ocean-sync-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 22px; }
      .dsh-ascii-shark-ocean-sync-description { margin: 3px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .dsh-ascii-shark-ocean-switch-pill {
        position: relative; flex: 0 0 auto; width: 38px; height: 22px; padding: 0;
        border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px;
        background: var(--dsw-alias-border-l2); cursor: pointer;
        transition: background 150ms ease, border-color 150ms ease;
      }
      .dsh-ascii-shark-ocean-switch-pill[aria-checked="true"] {
        border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary);
      }
      .dsh-ascii-shark-ocean-switch-pill:disabled { cursor: default; opacity: 0.45; }
      .dsh-ascii-shark-ocean-switch-thumb {
        position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
        background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
        transition: transform 150ms ease;
      }
      .dsh-ascii-shark-ocean-switch-pill[aria-checked="true"] .dsh-ascii-shark-ocean-switch-thumb { transform: translateX(16px); }
      .dsh-ascii-shark-ocean-sync-pill:focus-visible,
      .dsh-ascii-shark-ocean-sync-link:focus-visible,
      .dsh-ascii-shark-ocean-switch-pill:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px;
      }
      .dsh-ascii-shark-ocean-sync-meta {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 6px 14px; min-height: 22px; margin-top: 12px;
      }
      .dsh-ascii-shark-ocean-sync-runtime {
        display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px;
        color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
      }
      .dsh-ascii-shark-ocean-sync-dot {
        width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto;
        background: var(--dsw-alias-label-secondary); opacity: 0.7;
      }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="connected"] .dsh-ascii-shark-ocean-sync-dot {
        background: var(--dsw-alias-state-success-primary, var(--dsw-alias-brand-primary)); opacity: 1;
      }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="connected"] { color: var(--dsw-alias-label-primary); }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="error"] .dsh-ascii-shark-ocean-sync-dot { background: var(--dsw-alias-state-error-primary); opacity: 1; }
      .dsh-ascii-shark-ocean-sync-count { color: var(--dsw-alias-label-secondary); }
      .dsh-ascii-shark-ocean-sync-detail { flex-basis: 100%; color: var(--dsw-alias-label-secondary); }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="error"] .dsh-ascii-shark-ocean-sync-detail { color: var(--dsw-alias-state-error-primary); }
      .dsh-ascii-shark-ocean-sync-link {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 2px;
        border: 0; border-radius: 6px; background: transparent;
        color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer;
      }
      .dsh-ascii-shark-ocean-sync-link:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
      .dsh-ascii-shark-ocean-sync-link:disabled { cursor: default; opacity: 0.45; }
      .dsh-ascii-shark-ocean-sync-chevron { font-size: 10px; line-height: 1; }
      .dsh-ascii-shark-ocean-sync-error { margin: 10px 0 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }
      .dsh-ascii-shark-ocean-sync-advanced {
        display: flex; flex-direction: column; gap: 14px; margin-top: 13px; padding-top: 16px;
        border-top: 1px solid var(--dsw-alias-border-l1);
      }
      .dsh-ascii-shark-ocean-advanced-field { display: flex; flex-direction: column; gap: 7px; }
      .dsh-ascii-shark-ocean-inline-control { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .dsh-ascii-shark-ocean-inline-control .dsh-ascii-shark-ocean-input { flex: 1 1 280px; min-width: 0; }
      .dsh-ascii-shark-ocean-inline-control .dsh-ascii-shark-ocean-input-port { flex: 0 1 140px; max-width: 140px; }
      .dsh-ascii-shark-ocean-button-compact { flex: 0 0 auto; min-height: 32px; padding: 4px 12px; }
      .dsh-ascii-shark-ocean-sync-address {
        margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
        overflow-wrap: anywhere;
      }
      .dsh-ascii-shark-ocean-sync-privacy { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; }
      @media (prefers-reduced-motion: reduce) {
        .dsh-ascii-shark-ocean-switch-pill, .dsh-ascii-shark-ocean-switch-thumb { transition: none; }
      }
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

    function SyncSettingsCard({ configForm, t, snapshot }) {
      const sync = normalizeSyncPreferences(snapshot.value || {});
      const runtime = useSyncRuntimeStatus();
      const [advanced, setAdvanced] = useState(sync.syncEnabled && sync.syncRole !== 'auto');
      const [pending, setPending] = useState(false);
      const [error, setError] = useState(null);
      const [urlDraft, setUrlDraft] = useState(sync.syncUrl);
      const [portDraft, setPortDraft] = useState(String(sync.syncListenPort));
      const canEdit = snapshot.status === 'ready' && snapshot.writable;
      const disabled = !canEdit || pending;

      useEffect(() => {
        setUrlDraft(sync.syncUrl);
        setPortDraft(String(sync.syncListenPort));
      }, [sync.syncEnabled, sync.syncRole, sync.syncUrl, sync.syncListenPort]);

      async function applyChanges(changes) {
        if (!canEdit || pending) return false;
        const next = { ...sync, ...changes };
        const ops = [
          { op: 'set', path: ['syncEnabled'], value: next.syncEnabled },
          { op: 'set', path: ['syncRole'], value: next.syncRole },
          { op: 'set', path: ['syncMode'], value: 'off' },
          { op: 'set', path: ['syncUrl'], value: normalizeSyncUrl(next.syncUrl) || DEFAULT_CONFIG.syncUrl },
          { op: 'set', path: ['syncListenPort'], value: normalizeSyncPort(next.syncListenPort) },
        ];
        setPending(true);
        setError(null);
        try {
          const accepted = await configForm.mutate(ops, snapshot.revision);
          if (!accepted) setError('syncApplyFailed');
          return accepted;
        } catch (_) {
          setError('syncApplyFailed');
          return false;
        } finally {
          setPending(false);
        }
      }

      function toggleSync() {
        void applyChanges({ syncEnabled: !sync.syncEnabled });
      }

      function changeRole(event) {
        void applyChanges({ syncRole: event.target.value });
      }

      function applyUrl() {
        const url = normalizeSyncUrl(urlDraft);
        if (!url) {
          setError('invalidUrl');
          return;
        }
        void applyChanges({ syncUrl: url });
      }

      function applyPort() {
        const port = Number(portDraft);
        if (!Number.isInteger(port) || port < 1024 || port > 65535) {
          setError('invalidPort');
          return;
        }
        void applyChanges({ syncListenPort: port });
      }

      const status = syncStatusView(runtime, sync);
      const descriptionId = SETTINGS_ID_PREFIX + 'sync-description';
      const advancedId = SETTINGS_ID_PREFIX + 'sync-advanced';
      const statusLabel = status.labelKey ? t(status.labelKey) : '';
      const statusDetail = status.detailKey
        ? t(status.detailKey).replace('{port}', String(status.detailPort ?? sync.syncListenPort))
        : '';
      const errorText = error === 'invalidUrl' ? t('syncInvalidUrl')
        : error === 'invalidPort' ? t('syncInvalidPort')
        : error === 'syncApplyFailed' ? t('syncApplyFailed')
        : '';

      const runtimeLine = sync.syncEnabled
        ? h('div', { className: 'dsh-ascii-shark-ocean-sync-runtime', role: 'status', 'data-state': status.kind },
          h('span', { className: 'dsh-ascii-shark-ocean-sync-dot', 'aria-hidden': 'true' }),
          h('span', null, statusLabel),
          status.count
            ? h('span', { className: 'dsh-ascii-shark-ocean-sync-count' },
              ' · ' + t('syncWindows').replace('{count}', String(status.count)))
            : null,
          statusDetail
            ? h('span', { className: 'dsh-ascii-shark-ocean-sync-detail' }, statusDetail)
            : null)
        : null;

      const roleId = SETTINGS_ID_PREFIX + 'syncRole';
      const roleHintKey = sync.syncRole === 'client' ? 'syncRoleClientHint'
        : sync.syncRole === 'server' ? 'syncRoleServerHint'
        : 'syncRoleAutoHint';
      const modeControl = h('div', { className: 'dsh-ascii-shark-ocean-advanced-field', key: 'syncRole' },
        h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: roleId }, t('syncRole')),
        h('select', {
          id: roleId,
          className: 'dsh-ascii-shark-ocean-select',
          value: sync.syncRole,
          disabled,
          'aria-describedby': roleId + '-hint',
          onChange: changeRole,
        }, [
          ['auto', t('syncRoleAuto')],
          ['client', t('syncRoleClient')],
          ['server', t('syncRoleServer')],
        ].map(([value, label]) => h('option', { key: value, value }, label))),
        h('p', { id: roleId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t(roleHintKey)),
      );

      const urlId = SETTINGS_ID_PREFIX + 'syncUrl';
      const urlDirty = urlDraft !== sync.syncUrl;
      const urlControl = sync.syncRole === 'client'
        ? h('div', { className: 'dsh-ascii-shark-ocean-advanced-field', key: 'syncUrl' },
          h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: urlId }, t('syncUrl')),
          h('div', { className: 'dsh-ascii-shark-ocean-inline-control' },
            h('input', {
              id: urlId,
              className: 'dsh-ascii-shark-ocean-input',
              type: 'url',
              inputMode: 'url',
              spellCheck: false,
              autoCapitalize: 'off',
              autoCorrect: 'off',
              value: urlDraft,
              disabled,
              'aria-describedby': urlId + '-hint',
              onChange: event => { setUrlDraft(event.target.value); setError(null); },
              onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); applyUrl(); } },
            }),
            h('button', {
              type: 'button',
              className: 'dsh-ascii-shark-ocean-button dsh-ascii-shark-ocean-button-compact',
              disabled: disabled || !urlDirty,
              onClick: applyUrl,
            }, pending ? t('syncApplying') : t('syncApply')),
          ),
          h('p', { id: urlId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('syncUrlHint')),
        )
        : null;

      const portId = SETTINGS_ID_PREFIX + 'syncListenPort';
      const portDirty = Number(portDraft) !== sync.syncListenPort;
      const portControl = sync.syncRole === 'server'
        ? h('div', { className: 'dsh-ascii-shark-ocean-advanced-field', key: 'syncListenPort' },
          h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: portId }, t('syncListenPort')),
          h('div', { className: 'dsh-ascii-shark-ocean-inline-control' },
            h('input', {
              id: portId,
              className: 'dsh-ascii-shark-ocean-input dsh-ascii-shark-ocean-input-port',
              type: 'number',
              inputMode: 'numeric',
              min: 1024,
              max: 65535,
              step: 1,
              value: portDraft,
              disabled,
              'aria-describedby': portId + '-hint',
              onChange: event => { setPortDraft(event.target.value); setError(null); },
              onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); applyPort(); } },
            }),
            h('button', {
              type: 'button',
              className: 'dsh-ascii-shark-ocean-button dsh-ascii-shark-ocean-button-compact',
              disabled: disabled || !portDirty,
              onClick: applyPort,
            }, pending ? t('syncApplying') : t('syncApply')),
          ),
          h('p', { id: portId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('syncListenPortHint')),
        )
        : null;

      const joinAddress = sync.syncRole === 'client'
        ? null
        : (sync.syncRole === 'server' ? syncUrlForPort(sync.syncListenPort) : SYNC_DEFAULT_URL);

      const advancedBody = advanced
        ? h('div', { id: advancedId, className: 'dsh-ascii-shark-ocean-sync-advanced' },
          modeControl,
          urlControl,
          portControl,
          joinAddress
            ? h('p', { className: 'dsh-ascii-shark-ocean-sync-address' },
              t('syncJoinAddress').replace('{url}', joinAddress))
            : null,
          h('p', { className: 'dsh-ascii-shark-ocean-sync-privacy' }, t('syncPrivacy')),
        )
        : null;

      return h('section', {
        className: 'dsh-ascii-shark-ocean-sync-card',
        'data-dsh-ascii-shark-ocean-sync': '',
        'data-state': status.kind,
      },
      h('div', { className: 'dsh-ascii-shark-ocean-sync-head' },
        h('div', { className: 'dsh-ascii-shark-ocean-sync-copy' },
          h('h3', { className: 'dsh-ascii-shark-ocean-sync-title' }, t('syncTitle')),
          h('p', { id: descriptionId, className: 'dsh-ascii-shark-ocean-sync-description' }, t('syncDescription')),
        ),
        h('button', {
          type: 'button',
          role: 'switch',
          className: 'dsh-ascii-shark-ocean-switch-pill',
          'aria-checked': sync.syncEnabled,
          'aria-label': t('syncToggleLabel'),
          'aria-describedby': descriptionId,
          disabled,
          onClick: toggleSync,
        }, h('span', { className: 'dsh-ascii-shark-ocean-switch-thumb', 'aria-hidden': 'true' })),
      ),
      h('div', { className: 'dsh-ascii-shark-ocean-sync-meta' },
        runtimeLine,
        h('button', {
          type: 'button',
          className: 'dsh-ascii-shark-ocean-sync-link',
          'aria-expanded': advanced,
          'aria-controls': advancedId,
          disabled,
          onClick: () => setAdvanced(open => !open),
        }, t(advanced ? 'syncAdvancedHide' : 'syncAdvanced'),
        h('span', { className: 'dsh-ascii-shark-ocean-sync-chevron', 'aria-hidden': 'true' }, advanced ? '▴' : '▾')),
      ),
      errorText
        ? h('p', { className: 'dsh-ascii-shark-ocean-sync-error', role: 'alert' }, errorText)
        : null,
      advancedBody,
      );
    }

    function makeSettingsSection(configForm, fallbackT) {
      return function SharkSettings(props) {
        const t = props.t || fallbackT;
        const snapshot = useConfigSnapshot(configForm);
        const accepted = normalizeAppearanceConfig(snapshot.value);
        const acceptedKey = JSON.stringify(accepted);
        const acceptedRef = useRef(accepted);
        acceptedRef.current = accepted;
        const acceptedKeyRef = useRef(acceptedKey);
        const [draft, setDraft] = useState(accepted);
        const [saving, setSaving] = useState(false);
        const [message, setMessage] = useState(null);
        const [resetOnSave, setResetOnSave] = useState(false);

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
          setSaving(true);
          setMessage(null);
          try {
            const ops = resetOnSave
              ? APPEARANCE_FIELDS.map(field => ({ op: 'unset', path: [field] }))
              : APPEARANCE_FIELDS.map(field => ({
                op: 'set',
                path: [field],
                value: draft[field],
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

        const dirtyOrSaved = message === 'saved' ? t('saved')
          : message === 'saveFailed' ? t('saveFailed')
          : message === 'resetStaged' ? t('resetStaged')
          : dirty ? t('dirty') : t('clean');

        return h('section', { className: 'dsh-ascii-shark-ocean-settings', 'data-dsh-ascii-shark-ocean-settings': '' },
          style,
          header,
          !canEdit && h('p', { className: 'dsh-ascii-shark-ocean-status', role: 'status' }, t('readOnly')),
          h(SyncSettingsCard, { configForm, t, snapshot }),
          h('h3', { className: 'dsh-ascii-shark-ocean-section-title' }, t('sceneTitle')),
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
              disabled: disabled || JSON.stringify(draft) === JSON.stringify(normalizeAppearanceConfig(DEFAULT_CONFIG)),
              onClick: () => {
                setDraft(normalizeAppearanceConfig(DEFAULT_CONFIG));
                setMessage('resetStaged');
                setResetOnSave(true);
              },
            }, t('reset')),
          ),
          h('p', {
            className: 'dsh-ascii-shark-ocean-status',
            'data-error': message === 'saveFailed' ? '' : undefined,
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
