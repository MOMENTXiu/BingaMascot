# TECHNOLOGY_STACK — 技术栈判定(全部基于实际证据)

## 判定结论(事实)

**Tauri 2 桌面应用**:Rust 内核(tauri 2.12.7)+ WebView2(Windows)渲染前端(Vite 打包的原生 JS/Canvas,无前端框架运行时)。

## 证据链

### E1. WebView2 组件(事实)

- 安装目录含 `WebView2Loader.dll`(x64, PE machine=0x8664, Evidence ev_54e3c426);
- 主程序导入表(REA `inspect-pe-imports`, Evidence 存档 `pe_imports.json`):
  `WebView2Loader.dll: CreateCoreWebView2EnvironmentWithOptions, GetAvailableCoreWebView2BrowserVersionString`
- 二进制内含 wry WebView2 后端错误文案与源码路径:
  `/tmp/mossling-toolchain/cargo/registry/src/index.crates.io-1949cf8c6b5b557f/wry-0.57.3/src/webview2/mod.rs`
- README:"首次使用可能需要联网安装 Microsoft Edge WebView2"

### E2. Tauri 2 框架(事实)

- 嵌入 JS 中出现 Tauri v2 IPC 内部约定:`window.__TAURI_INTERNALS__.invoke / transformCallback`、`__TAURI_TO_IPC_KEY__`、`plugin:event|listen/unlisten/emit`、`plugin:window|*`(完整窗口 API)、`plugin:image|*`(settings JS);
- Tauri 事件总线常量 `tauri://resize|move|close-requested|...`(settings-panel);
- Rust 依赖版本字符串(构建时 panic 路径泄露,见 E4):
  `tauri-2.12.7`、`tauri-runtime-wry-2.12.5`、`tauri-utils-2.10.4`、`wry-0.57.3`、`tao-0.37.3`、`muda-0.20.0`(菜单)、`tray-icon-0.25.1`(托盘)、`webview2-com-0.39.1`
- 主窗口配置对象与 Tauri v2 `WindowConfig` 字段一一对应(width/height/resizable/decorations/transparent/shadow/alwaysOnTop/skipTaskbar/focus/focusable/backgroundThrottling/backgroundColor)。

### E3. 不是 Electron / Wails / .NET(排除证据,事实)

- 无 `electron` / `chromium` 嵌入、无 `app.asar`、无 `resources.pak`;主程序仅 5.6MB(Electron 至少 ~80MB);
- 导入表无 .NET CLR 头(mscoree),PE 无 COM CLI 目录(REA `inspect-managed-artifact` 适用条件不满足);资源表仅 ICON/GROUP_ICON/VERSION/MANIFEST(REA `inspect-pe-resources`);
- 无 Wails 标志(Wails 产物同样含 WebView2,但其资产以 embed 指针形式存在且无 Tauri IPC 约定;此样本 IPC 协议全部为 Tauri 约定)。

### E4. Rust 依赖栈(事实,来源:构建路径 panic 字符串,`strings_filtered.txt`)

| 分类 | Crate@版本 |
|---|---|
| 框架/运行时 | tauri 2.12.7, tauri-runtime-wry 2.12.5, tauri-utils 2.10.4, tao 0.37.3, dpi 0.1.2, muda 0.20.0, tray-icon 0.25.1, softbuffer 0.4.8 |
| WebView | wry 0.57.3, webview2-com 0.39.1, windows 0.62.2, windows-core 0.62.2, windows-strings 0.5.1 |
| 异步/HTTP | tokio 1.54.1, hyper 1.12.0, hyper-rustls 0.27.10, hyper-util 0.1.21, reqwest 0.12.28, rustls 0.23.46, rustls-webpki 0.103.17, rustls-pki-types 1.16.0, tokio-rustls 0.26.6, mio 1.2.5, socket2 0.6.5, bytes 1.12.2, http 1.5.0, httparse 1.10.1, want 0.3.2, ipnet 2.12.2 |
| 密码学 | ring 0.17.14, curve25519-dalek 4.1.3, untrusted 0.9.0, sha2 0.10.9 |
| 序列化 | serde 1.0.229, serde_core 1.0.229, serde_json 1.0.154, semver 1.0.28, base64 0.22.1/0.23.1 |
| 图像 | image 0.25.10, png 0.18.1, fdeflate 0.3.7, crc32fast 1.5.5(托盘图标解码) |
| 其他 | anyhow 1.0.105, regex 1.13.2, url 2.5.9, urlpattern 0.6.0, idna 1.1.0, icu_normalizer 2.4.0, rfd 0.15.4(文件保存对话框), infer 0.22.0, cfb 0.14.0, glob 0.3.4, time 0.3.55, ctor 1.0.14, crossbeam-channel 0.5.17, parking_lot_core 0.9.12, once_cell 1.21.4, smallvec 1.16.6 |

注意:**没有** `tauri-plugin-updater`(更新器为应用自研)、**没有** `tauri-plugin-single-instance`、**没有** `global-hotkey`(无全局快捷键)。

### E5. 前端栈(事实)

- Vite 产物特征:资源名带内容哈希(`index-BEkGk2zB.js`、`settings-panel-BmEyKPZu.js`),`crossorigin`/`modulepreload` 打桩代码;
- **无框架运行时**(无 Vue/React/Svelte 标志字符串),UI 为模板字符串 + DOM API 手写;
- 渲染全部走 **Canvas 2D**(`ellipse/bezierCurveTo/Path2D/roundRect/createRadialGradient`);
- 音频走 **Web Audio API**(`AudioContext/decodeAudioData/createBufferSource/createGain`),音效文件经 `fetch` 从 Tauri 自定义协议加载;
- Tauri 嵌入资产为 **brotli 压缩**(9 个资产全部由本分析以 brotli 解压成功恢复,见 EVIDENCE §A3)。

### E6. 二进制加固(事实,REA `inspect-binary-hardening`, Evidence `hardening.json`)

| 特性 | 状态 |
|---|---|
| ASLR (dynamic_base) | ✅ 启用 (DllCharacteristics 0x40) |
| HIGH_ENTROPY_VA | ✅ 启用 (0x20) |
| NX (nx_compat) | ✅ 启用 (0x100) |
| CFG (guard_cf) | ❌ 未启用 |
| SafeSEH (no_seh) | ❌ (x64 无意义) |
| Authenticode | ❌ 未签名(与 README "安装包尚未签名" 一致) |

### E7. NSIS 安装器(事实)

- NSIS 3 封包(7-Zip 26.04 识别 `Nsis` 分区, EF BE AD DE 魔数);
- 含 Tauri 官方 NSIS 插件 `nsis_tauri_utils.dll`(提供关闭运行中实例、WebView2 检测安装等安装钩子);
- README:安装包"已完成安装包内容校验"、"Windows 10 以下安装前拦截"、"安装时自动关闭旧版本"。
