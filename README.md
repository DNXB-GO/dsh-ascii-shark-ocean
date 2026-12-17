# ASCII 鲨鱼动态背景

中文 | [English](README.en.md)

为 DeepSeek Harness 窗口绘制实时 ASCII 鲨鱼与鱼群背景。跟随浅色 / 深色主题，可调鲨鱼数量、鱼群、密度、帧率、背景和阅读区遮罩，并提供一个默认关闭的本机跨屏同步实验。

![icon](icon.svg)

## 环境与兼容性

- 插件是一份 DSH bundle，客户端运行在 DSH 的 Web UI 中，Desktop 使用同一客户端。
- 当前发布的 `engines.dsh` 只允许 **DeepSeek Harness `0.3.0-rc.3`**。其他版本在安装或加载时会被 DSH 拒绝，直到在新版本上完成安装和界面回归。
- 插件无沙箱、无遥测、无远程资源。默认不发起任何网络请求。

## 安装

当前没有官方第三方插件市场。使用插件自己的 Git 仓库或索引源：

### 从 GitHub 直接安装

1. 打开 DSH 侧栏的 **Plugins**。
2. 选择 **Add plugin**，输入仓库地址 `https://github.com/DNXB-GO/dsh-ascii-shark-ocean`。
3. 确认安装，然后在已安装列表启用 **ASCII 鲨鱼动态背景**。

需要更新时，重新安装该仓库地址，或在插件详情里使用它提供的更新入口。移除插件使用 Plugins 页的卸载操作。

### 通过插件索引安装

1. 在 **Plugins** 的 Experimental plugins 中启用 **Custom plugin indexes**。
2. 打开 **Discover → Add index source**，添加 `https://github.com/DNXB-GO/dsh-ascii-shark-ocean`。DSH 会读取仓库根目录的 `index.json`。
3. 找到 **ASCII shark ocean**，确认版本来自本仓库固定的提交后安装。

`index.json` 使用的是 DSH 的插件索引格式 1。它只包含本仓库的版本；没有提交给任何官方索引。

## 设置

打开 **设置 → ASCII 鲨鱼动态背景**，或进入插件详情里的配置页。修改形成草稿，按 **保存** 后生效并写入当前 profile；**放弃** 丢弃草稿，**恢复默认设置** 会把默认值填入草稿，仍需保存。

| 设置项 | 范围 / 步长 | 默认值 | 说明 |
| --- | --- | ---: | --- |
| 鲨鱼数量 `sharkCount` | 1–8，步长 1 | 5 | 同时游动的鲨鱼条数 |
| 小鱼数量 `fishCount` | 0–200，步长 5 | 95 | 设置为 0 只保留鲨鱼 |
| 像素块密度 `cellWidth` | 6–14 px，步长 1 | 8 | 数值越小字符越细密 |
| 刷新帧率 `fps` | 15 / 30 / 60 | 60 | 仅影响前台活跃窗口的目标帧率 |
| 鲨鱼背景不透明度 `opacity` | 30%–100% | 94% | Canvas 透明度 |
| 正文阅读区遮罩不透明度 `paperOpacity` | 40%–98% | 84% | 越高越便于阅读，越低越能看见背景 |
| 跨屏同步 `syncEnabled` | 开 / 关，默认关 | 关 | 可选的本机实验桥接，见下文 |

这些 `Config` 字段保存在当前 DSH profile 的配置中。设置只在插件运行且当前窗口可写时生效；只读或不支持的环境会显示状态而不允许保存。

## 跨屏同步（实验性）

开启后插件每 2 秒向 `http://127.0.0.1:47621/sync` 提交以下内容：一个随机客户端 id、`appName: dsh`、窗口屏幕坐标 `sx/sy` 和视口尺寸 `iw/ih`。它还会从同一本机服务读取共享海域的状态，用于和 Antigravity / SiYuan 的 ASCII 鲨鱼画面按窗口位置拼接。

- **只访问回环地址**，不联系外部服务器；不读取文件、不采集账号或对话内容。
- 依赖一个不随本插件分发的外部本机主题守护进程。没有它时插件仍以本地独立海域运行；失败请求会退避到最多 30 秒重试，不会逐秒骚扰无效端口。
- 每条请求在 1.5 秒内超时，同一时间最多一条请求；切换设置或停用会中止在途请求并清理客户端注册。
- 该协议面向本机同一用户的服务，不应把端口暴露到网络。首版不承诺它与未来版本的守护进程兼容。

不需要跨屏拼接时请保持关闭。

## 已知限制

- 为让背景透出，插件会在启用时覆盖宿主部分背景和透明表面样式，停用后由 React 卸载恢复。它是针对 DSH `0.3.0-rc.3` 的适配；宿主升级可能改变内部 DOM 和 CSS Modules 类名，因此版本范围有意收紧。
- 透明阅读区上的动态字符可能降低对比度。请提高 `paperOpacity` 或停用插件；发布前应在你的主题和字体设置下检查可读性。
- DSH 的窗口隐藏、`prefers-reduced-motion`、尺寸变化和停用由引擎的观测器 / effect 清理处理。减少动态效果时保留静帧，不播放动画。
- 插件的设置页和样式只作用于本插件节点，以及为透明效果选择的宿主壳层节点；不会注入远程脚本。

## 赞赏支持

如果这群小鲨鱼陪你使用 DeepSeek Harness 时带来了一点好心情，欢迎投喂一条小鱼干 🐟

![微信赞赏码](docs/donate-wechat.jpg)

## 开发

要求 Node.js 22+；项目无运行时安装依赖，也没有 install/postinstall 脚本。

```sh
npm run build   # 将引擎内联进 client.js
npm run check   # 语法、清单、元数据、构建一致性
npm test        # Node 测试
```

提交的 `client.js` 是构建产物，必须与 `src/` 输入一致。`src/ascii-sharks-engine.js` 是上游引擎的内联副本；本插件的客户端入口在 `src/client.template.js`。发布步骤见 [docs/RELEASING.md](docs/RELEASING.md)。

## 许可证与来源

项目以 MIT 许可证发布，详见 [LICENSE](LICENSE)。ASCII 引擎来自 `stackedlol/ascii-sharks`（MIT，Copyright © 2026 drewdi），完整许可见 [LICENSE.ascii-sharks](LICENSE.ascii-sharks)，修改与相关项目说明见 [NOTICE.md](NOTICE.md)。赞赏完全自愿，不影响任何功能。
