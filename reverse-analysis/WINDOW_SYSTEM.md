# WINDOW_SYSTEM — 桌面系统集成分析

> 状态:窗口配置面与 Win32 实现核心(单实例/主窗样式/托盘菜单)均已反编译证实;剩余次要项单独标注。

## 1. 主窗口属性(事实,settings-panel:28-44)

Tauri `WindowConfig`(与 `tauri.conf.json` schema 同构):

```js
{
  label: "main", title: "Clack Clack",
  width: 564, height: 480,          // 逻辑像素
  resizable: false,
  decorations: false,               // 无边框
  transparent: true,                // 透明
  shadow: false,                    // 无窗口阴影
  alwaysOnTop: true,                // 置顶(且设置项 alwaysOnTop 可切)
  skipTaskbar: true,                // 不进任务栏
  focus: false, focusable: false,   // 不可聚焦、不抢焦点
  backgroundThrottling: "disabled", // 隐藏时 WebView 不节流(动画持续)
  backgroundColor: "#00000000"      // 全透明底
}
```

对应 Win32 能力(反编译证实):
- 透明:`CreateWindowExW` 带 **`WS_EX_LAYERED`** + `WS_EX_NOREDIRECTIONBITMAP` 语义由 wry/tao 处理;DWM 侧 `DwmEnableBlurBehindWindow`、`DwmSetWindowAttribute`;
- 置顶:`WS_EX_TOPMOST` + `SetWindowPos` HWND_TOPMOST(设置项 alwaysOnTop 切换);
- 无边框:`GWL_STYLE = WS_POPUP|WS_VISIBLE`(0x90000000,反编译实测值);
- 不进任务栏:`WS_EX_TOOLWINDOW`(0x80,实测);
- 不可聚焦:`WS_EX_NOACTIVATE`(0x08000000,实测,focusable:false 对应);
- 穿透基础:`WS_EX_TRANSPARENT`(0x20,实测常驻)。

## 2. 鼠标穿透(核心交互设计,事实+⏳)

- 设置项 `clickThrough`(UI:"鼠标穿透——鼠标可操作小猫身后的窗口。点叶子即可恢复")与托盘"切换完全穿透";
- 穿透开启时,前端把"恢复交互"按钮区域(含猫身/键盘/鼠标命中区,见 KEYBOARD_MOUSE §8)以 `set_hit_regions` 发给 Rust;**已证实**:主窗常驻 `WS_EX_TRANSPARENT|WS_EX_LAYERED`(ex=0x080800A0),命中区域 handler(186KB,纯几何计算)驱动光标路径上的 `SetWindowLongPtrW` 簇对 `WS_EX_TRANSPARENT(0x20)` 置/清(见 KEYBOARD_MOUSE §8.1);
- 恢复按钮 id `#recover-interaction`,点击 → `update_settings({clickThrough:false})`(index:2292-2296);按钮为叶子图标(`Me` SVG, brand-mark);
- 主窗口 pointerdown(左键、无 Ctrl)→ 移动 >5px → `begin_drag`(窗口拖动,Rust 端调用 `start_dragging`)(index:2301-2309)。

## 3. 多显示器与 DPI(事实+⏳)

- 导入表:`EnumDisplayMonitors / GetMonitorInfoW / MonitorFromPoint|Rect|Window / ChangeDisplaySettingsExW / GetDeviceCaps / IsProcessDPIAware / GetDIBits`;
- manifest 资源(RT 24)仅声明 Common-Controls v6 依赖,**未声明 DPI 级别**(已读取 manifest XML)——DPI 感知由 tao 运行时设置(IsProcessDPIAware/GetDeviceCaps 路径已证实);
- 前端 `kn()` 校准(index:2255-2273):视口 ≠564×480(±2px)→ `reset_window_bounds(round(564*dpr), round(480*dpr))` —— 以**物理像素**重设窗口,证明 Rust 端保存/恢复窗口位置时处理了 DPI;失败时画布绘制红色诊断横幅(含 Rust 返回的说明字符串);
- `reset_position`(找回桌宠,UI:"将小猫移回屏幕可见区域"):推断为投影到最近可见显示器工作区(导入 EnumDisplayMonitors/MonitorFromPoint 支撑);
- 渲染端:`devicePixelRatio` 上限 2.5(index:1993)。

## 4. 系统托盘(事实+⏳)

- 创建:Rust 侧 `tray-icon 0.25.1`(crate 证据)+ `tray|new` 字符串;图标解码 `image 0.25.10 / png 0.18.1`(推断:嵌入 PNG 解码为 RGBA);托盘事件管理函数已定位(getcursorpos_2.c:Shell_NotifyIconW(NIM_MODIFY)/KillTimer/GWLP_USERDATA);
- **菜单构建函数已定位**(lea 引用,`0x1401a2751-0x1401a2a9f` 连续区域,反编译产物 `native/tray_menu.c`):
  - `显示 / 隐藏桌宠`(引用 0x1403f6b06,首项为可见性切换,非纯隐藏)
  - `设置`(0x1401a27d0)
  - `切换暂停 / 恢复`(0x1401a284f)
  - `切换隐私模式`(0x1401a28ce)
  - `切换完全穿透`(0x1401a294d)
  - `重置桌宠位置`(0x1401a29c9)
  - `退出 Clack Clack`(0x1401a2a9f)
- 事件出口:菜单动作 → `pet-action:"hide"/"show"`(字符串 "pet-action" 引用于 0x14002f166)或 `update_settings` patch;
- 导入 `Shell_NotifyIconW`(7 个调用点)与 `TrackPopupMenu` 等已定位;
- 左键托盘行为 ⏳(仅右键菜单在前端可见;README:"右键点击…猫头图标")。

## 5. 单实例与主窗创建(反编译证实,`0x14002c684`,`native/mutex_create.c`)

```
1. 注册 3 个窗口类(WNDPROC=@0x140006c29,类名 @0x1403f2350/57/5e)   ← tao 内部类
2. CreateMutexW(NULL, TRUE /*initial owner*/, <名称>)
3. GetLastError():
   ≠ 0xB7 (首实例):
      RegisterClassExW({WndProc=FUN_14002d4eb, …})
      hwnd = CreateWindowExW(
          0x080800A0,                    ← WS_EX_NOACTIVATE|WS_EX_LAYERED|WS_EX_TOOLWINDOW|WS_EX_TRANSPARENT
          <类名>, <标题>, style=0, 0,0,0,0, …)
      SetWindowLongPtrW(hwnd, GWL_STYLE(-16), 0x90000000)   ← WS_POPUP(0x80000000)|WS_VISIBLE(0x10000000)
      {mutex, hwnd} 入通道 → 后续 Tauri/wry 接管
   == 0xB7 (第二实例):
      循环 ≤0x28(40)次:
        FindWindowW(<类名>, <标题>) 找到既有主窗
          → GetWindowThreadProcessId → AllowSetForegroundWindow(pid)
          → 通知既有实例(FUN_1402c9790)→ 退出
```

- 互斥量名(运行时由参数拼接,推断含 `dev.mossling.companion`);
- **主窗初始即带 `WS_EX_TRANSPARENT|WS_EX_LAYERED`**——穿透切换即对 `WS_EX_TRANSPARENT(0x20)` 的置/清(SetWindowLongPtrW 其余 8 个调用点,见 §2);
- README:"安装时自动关闭旧版本"(NSIS `nsis_tauri_utils.dll` 提供)。

## 6. 窗口管理杂项(事实)

- `alwaysOnTop` 设置切换:前端设置项,Rust 端应用 `set_always_on_top`(plugin:window 封装可用)⏳ 由谁调用;
- 窗口隐藏/显示通过 `pet-action` 事件通知前端(暂停 rAF 处理与音效);
- 主窗口失焦处理:仅清空拖动状态与输入(前端 `blur` 监听);
- `backgroundThrottling:"disabled"`:保证隐藏的 main 窗口(桌宠隐藏后仍在运行)不节流——用于恢复时无缝续播。

## 7. 主题检测(事实)

导入/字符串证据:`RegGetValueW` + `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`——读取系统亮/暗主题(AppsUseLightTheme)⏳ 用途(设置窗口配色?)。前端 CSS 含 `prefers-color-scheme` 与 `data-tauri-drag-region` 处理,settings 窗口有 `mac-settings` class 分支(macOS 双主题适配),Windows 端样式待 CSS 比对 ⏳。

## 8. 拖拽窗口与任务栏(事实汇总)

- 拖动走 `begin_drag` → Tauri `start_dragging`(系统级移动循环),非 JS 位移;
- 主窗不进任务栏、不抢焦点,故设置窗口承载所有用户交互;
- 关闭行为:设置窗口关闭按钮 → `plugin:window|close`;应用退出仅经托盘"退出" → `quit_app` ⏳(确认是否含确认逻辑)。
