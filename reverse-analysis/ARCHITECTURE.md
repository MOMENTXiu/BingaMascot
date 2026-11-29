# ARCHITECTURE — 系统架构(证据级还原)

## 1. 进程与线程模型(事实+推断)

```
┌─ clack-clack.exe (单进程, Rust) ────────────────────────────────┐
│  Tauri 2.12.7 运行时                                             │
│  ├─ 主线程: tao 事件循环 (GetMessageW/DispatchMessageW)          │
│  ├─ WebView2 子进程族 (msedgewebview2.exe, 由系统管理)           │
│  │    ├─ main 窗口 WebView: index.html + index JS               │
│  │    └─ settings 窗口 WebView: settings.html + settings JS     │
│  ├─ 全局输入钩子线程(推断, 待反编译验证)                          │
│  ├─ tray-icon 事件处理                                          │
│  └─ tokio 运行时: 更新检查/下载 (reqwest+rustls)                 │
└──────────────────────────────────────────────────────────────────┘
```

- 导入表含 `CreateThread/CreateIoCompletionPort/NtCreateNamedPipeFile`(tokio IO)、`MsgWaitForMultipleObjectsEx/GetMessageW/DispatchMessageW`(tao 消息循环)、`SetWindowsHookExW`(全局钩子)——事实;
- WebView2 环境由 `CreateCoreWebView2EnvironmentWithOptions` 创建——事实。

## 2. 窗口拓扑(事实,前端配置对象)

| 标签 | 入口 | 尺寸 | 样式要点 |
|---|---|---|---|
| `main` | /index.html | 564×480 逻辑 | transparent, decorations:false, shadow:false, alwaysOnTop, skipTaskbar, focus:false, focusable:false, backgroundThrottling:"disabled", bg `#00000000` |
| `settings` | /settings.html | 面板自绘标题栏(`data-tauri-drag-region`) | Escape/关闭按钮 → `plugin:window|close` |

settings 窗口标签值未在前端字符串中出现(Rust 侧创建,推断 label="settings",事件监听 `target:"settings"` 佐证——settings-panel `panel-status` 监听 target 为 "settings")。

## 3. IPC 协议完整清单(事实,settings-panel JS)

### 3.1 Rust → JS 事件

| 事件 | 目标 | 载荷 | 频率 |
|---|---|---|---|
| `pet-input` | main | `{seq, keys[], buttons[], cursor{x,y}, pulses[{id,code,atMs}], privacy, systemPrivacy, typingActive, paused, permissions}` | 推断:输入驱动+节流(seq 递增) |
| `pet-settings` | 广播 | 完整 Settings 对象 | 设置变更时 |
| `pet-action` | main | `"hide"` \| `"show"` | 托盘隐藏/显示桌宠 |
| `panel-status` | settings | 连接状态 `{permissions{inputMonitoring,accessibility,supported,listenerRunning,message}, systemPrivacy, paused, typingActive}` | 状态变化 |
| `update-progress` | — | `{downloaded, total}` | 下载中 |

### 3.2 JS → Rust 命令(`invoke`)

| 命令 | 参数 | 返回 |
|---|---|---|
| `get_state` | — | `{settings, input, version}`(main 启动) |
| `get_settings_state` | — | `{settings, status}`(settings 启动) |
| `update_settings` | `{patch}` | 完整 Settings(归一化后) |
| `set_hit_regions` | `{regions:[{x,y,width,height,kind:"ellipse"/"rect",recovery?}]}` | — |
| `begin_drag` | — | —(启动窗口拖动) |
| `reset_position` | — | —(找回桌宠) |
| `reset_window_bounds` | `{width,height}` | `string`(错误描述,如视口失配信息) |
| `request_permission` | `{kind:"inputMonitoring"/"accessibility"}` | permissions(macOS 专用,Windows 上返回占位) |
| `open_privacy_settings` | `{kind}` | — |
| `check_update` | — | `{current, available, version, notes, size, file}` |
| `download_update` | `{file}` | `{path}` |
| `cancel_update` | — | — |
| `reveal_download` | `{path}` | — |
| `open_link` | `{url}` | — |
| `quit_app` | — | — |
| `plugin:window|*`、`plugin:event|*`、`plugin:image|*`、`plugin:resources|close` | Tauri 标准 | 标准 |

### 3.3 Settings 对象(事实,默认值 + 设置页 UI)

```jsonc
{
  keyboardSound: false,  mouseSound: false,
  keyboardTone: "mx-clear",   // "mx-clear" | "mx-blue"
  mouseTone: "crisp",         // "crisp" | "g502"
  keyboardVolume: 50, mouseVolume: 50,      // 0..100
  breed: "black",             // "black" | "siamese" | "huangzongzi"
  handoverAnimation: true, duelVoice: true,
  scale: 1,                   // 0.65..1.40 step 0.05
  showKeyLabels: false, showKeyBubbles: true,
  privacyMode: false, paused: false,
  clickThrough: false,        // "鼠标穿透"(完全穿透)
  alwaysOnTop: true, reducedMotion: false
}
```

设置 UI 双向绑定:`data-setting` 开关、select、range;每次改动 `update_settings({patch})`,以返回的归一化对象为准(乐观更新失败回滚,console.error + toast)。

## 4. 数据流:一次按键的生命周期(事实级链路)

```
用户按下 A 键(任意应用)
 → [Rust] 全局钩子回调捕获(scancode/vk)         ← 待反编译精确化
 → [Rust] 生成/更新 pulse {id++, code:"KeyA", atMs}
 → [Rust] 组帧 {seq++, keys:[...], pulses:[...], cursor, flags}
 → [Rust] app.emit_to("main", "pet-input", frame)
 → [JS main] Je.receive: seq 检查 → flashes/bubbles/pressed
 → [JS main] rAF 循环 Je.update: 爪子弹簧目标=投影键位, keycap flash
 → [JS main] Ts.draw: 键帽按下变色 + 猫爪敲击 + 气泡浮现
 → [JS main] 姿态摘要变化 → set_hit_regions(更新穿透白名单)
 → [JS] Ce.receive(键鼠音效): pulse → WebAudio 播放音色样本
```

鼠标移动同理但走 `sampleMouse`(指数平滑 mouseTarget×0.16 增量,钳制在 K 盒内)。

## 5. 启动序列(事实,前端视角)

```
main:  Z.start(He, It, visibility) →
         listen pet-input/pet-settings/pet-action → invoke get_state
       → It(settings) 初始化姿态/交接/托盘状态
       → He(input) 首帧 → Et() 上传 hitRegions → kn() 校准窗口尺寸
       → rAF 主循环
       暴露 window.__mosslingDebug {demo, openSettings, setSettings, snapshot}

settings: listen pet-settings + panel-status(target:"settings")
          → invoke get_settings_state → setSettings/setStatus → focus
```

## 6. 窗口尺寸自愈(事实,index:2255-2273)

`kn()`:若 `innerWidth/Height` 与 564×480 偏差 >2px → `reset_window_bounds(round(564·dpr), round(480·dpr))` 重试 2 次(每次等 300ms);仍失败 → 画布左上角以红色 `#b3261e` 13px 字体绘制诊断横幅 `视口 W×H @dprx · <Rust 返回的错误>`。这证明 DPI 变化下窗口尺寸由 Rust 侧以**物理像素**重设。

## 7. 浏览器预览形态(事实)

同一 bundle 在无 `__TAURI_INTERNALS__` 环境(浏览器)下切换到 `be` 驱动类:
- 用 `localStorage("clack-clack.preview.*")` 持久化品种/音色/音量/开关;
- `keydown/keyup/pointermove/pointerdown/pointerup/wheel` 页面级事件合成输入帧,`setInterval(33ms)` 推送;
- demo 按钮:typing(逐键 165ms 间隔拼写 M O S S L I N G ␣ A S D,长按 120ms)、hold(Shift+A+L 4s)、mouse(李萨如轨迹 70 点×35ms,每 14 点点击)、petting(头顶往返 90×33ms);
- 页面注入完整预览 UI(branding + 演示按钮 + "浏览器演示 · 仅响应当前页面")。

## 8. 应用标识与存储路径(事实)

- Tauri identifier(字符串证据):`dev.mossling.companion`(紧邻版本串 "clack…0.2.32…dev.mossling.companion");
- 宣传语常量:"An original local-first desktop input companion";
- 配置目录(Tauri app_config_dir 语义):`%APPDATA%\dev.mossling.companion\`;设置文件 `settings.json`;
- 内嵌完整 Tauri capability 表(core:window/webview/tray/menu/event/path/image/resources 的 allow/deny 清单),包含 `allow-set-ignore-cursor-events`、`allow-start-dragging`、`allow-set-always-on-top` 等。

## 9. 已知边界(未知项)

- Rust 侧:钩子→帧聚合线程拓扑、hit_regions→WS_EX 切换算法、更新签名公钥字节、settings.json 落盘时机、单实例互斥量名——反编译进行中(已完成:钩子安装/回调/systemPrivacy,见 KEYBOARD_MOUSE_ANALYSIS §1/§7.1)。
- `permissions` 结构在 Windows 上的实际取值(前端有 `N = platform.startsWith("Win")` 分支,UI 文案"Windows 会在应用启动时连接键鼠")。
