# PROJECT_OVERVIEW — Clack Clack (Windows x64) 项目总览

> 分析对象:Clack-Clack v0.2.32 Windows x64 版本
> 分析方式:REA 6.10.1 CLI(静态 shipped-artifact 权威)+ 二进制字符串/结构提取
> 分析日期:2026-11-28

## 1. 项目是什么(事实)

Clack Clack 是一款**键鼠同步桌面宠物**(desktop pet):一只以 Canvas 2D **程序化绘制**(无任何图片帧资源)的猫坐在桌面透明悬浮窗里,实时跟随用户的键盘敲击(交替伸爪、按过的键上方浮出键名)与鼠标移动(伸爪"握住"鼠标随其移动)。切换猫品种时播放"两只猫相遇→额头对峙 3 秒(伴猫叫声)→老猫离场→新猫走向键盘坐下"的交接动画。

- 官方仓库:<https://github.com/Chingyim/Clack-Clack>(仓库本身只承载 README、演示 GIF 与**更新清单** `latest.json` + `latest.json.sig`,不含源码)
- 当前版本:0.2.32(前端内嵌常量 `L = "0.2.32"`,settings-panel JS)
- 项目内部代号:**`mossling`**(证据:构建路径 `/tmp/mossling-toolchain/cargo/...`、调试接口 `window.__mosslingDebug`、demo 打字序列拼出 "MOSSLING")

## 2. 安装目录结构(事实,Evidence ev_54e3c426)

NSIS 安装包 `Clack-Clack-0.2.32-Windows-x64-setup.exe`(2,564,367 字节,
SHA256 `144660669b7eb09a278a0782d472b93c7f8ad31d526121a5d2d2e8473b629263`,
与 `latest.json` 宣称值一致)解包后仅 10 个文件:

| 文件 | 大小 | 作用 |
|---|---|---|
| `clack-clack.exe` | 5,597,184 B | 主程序(PE32+/AMD64, machine=0x8664)。**Tauri 单二进制**:Rust 内核 + brotli 压缩嵌入的全部前端资源 |
| `WebView2Loader.dll` | 160,880 B | Microsoft WebView2 加载器(x64),导出 `CreateCoreWebView2EnvironmentWithOptions`、`GetAvailableCoreWebView2BrowserVersionString` |
| `uninstall.exe` | 87,675 B | NSIS 卸载器(i386) |
| `$PLUGINSDIR/*` | — | NSIS 安装插件(System/NSISdl/StartMenu/nsExec/nsDialogs,均 i386),含 `nsis_tauri_utils.dll`(Tauri 官方 NSIS 工具插件) |

**没有**独立的资源目录、配置文件、.pak/.asar——前端全部嵌入主程序。

## 3. 运行形态(事实+推断)

- **两个 WebView 窗口**:
  - `main`(标签 "main"):564×480 逻辑像素,透明(`backgroundColor: "#00000000"`)、无边框(`decorations:false`)、无阴影、总是置顶、不进任务栏(`skipTaskbar`)、**不可聚焦**(`focus:false, focusable:!false`?)、禁用后台节流(`backgroundThrottling:"disabled"`)。加载 `/index.html` → Canvas 绘制猫咪。
  - `settings`:设置窗口,加载 `/settings.html` → 设置面板。
- **系统托盘**:猫头图标,右键菜单(中文):隐藏桌宠 / 设置 / 切换暂停·恢复 / 切换隐私模式 / 切换完全穿透 / 重置桌宠位置 / 退出 Clack Clack。
- **全局键鼠监听**:Rust 侧通过 Win32 全局钩子(导入表证实 `SetWindowsHookExW/UnhookWindowsHookEx/CallNextHookEx`,以及 Raw Input API `RegisterRawInputDevices/GetRawInputData`)捕获全局键盘/鼠标,聚合成带 `seq` 序号的输入帧,经 Tauri 事件 `pet-input` 推送到 main 窗口 WebView。
- **隐私承诺**(README/设置页文案,事实):键鼠状态只在本机内存处理,不保存按键历史、不上传;隐私模式下只显示"双爪匿名轻拍"。

## 4. 关键数字速查(事实)

| 常量 | 值 | 出处 |
|---|---|---|
| 主窗口逻辑尺寸 | 564×480 | settings-panel `j.windows[0]` |
| 场景画布宽度 `it` | 520 | index JS `it = 520` |
| 全局缩放 `ut` | 0.84 | index JS |
| 世界坐标锚点 | (230, 405) | settings-panel `F.anchorX/anchorY` |
| 虚拟键盘矩形 D | {x:118, y:331, w:276, h:72} | index JS `D` |
| 鼠标爪活动范围 K | left:73, right:106, top:329, bottom:361 | index JS `K` |
| 双爪静止位 O | left(209,322), right(250,323) | index JS `O` |
| 交接动画总时长 | 10,580 ms | index JS `Tt.end` |
| 对峙时长 | braceEnd 2420 → duelEnd 5420 = 3,000 ms | index JS `Tt` |
| 猫叫声文件 | `/assets/duel-X4pZSTD1.wav`(解压后 576,044 B) | index JS `ws` |
| 入睡阈值 | 距上次交互 25,000 ms | index JS `25e3` |
| 帧率 | 活跃 60 FPS / 空闲 24 FPS | index JS `ne()` |
| 爪子物理 | 弹簧 k=330(快速 3600)、阻尼 c=29(快速 112)、固定步长 1/120 s | index JS `ke()` |
| 眨眼间隔序列 | [4.1, 5.7, 3.3] s 循环,闭合 0.29 s | index JS `update()` |
| 键帽闪烁窗口 | 活跃 120 ms,>500 ms 清除 | index JS `update()` |
| 预览帧间隔 | 33 ms(浏览器预览 `setInterval`) | settings-panel `be.frame` |

## 5. 模块完成度与剩余未知项

| 模块 | 状态 | 剩余未知 |
|---|---|---|
| 技术栈 | ✅ 完成 | — |
| 前端动画引擎 | ✅ 完成(伪代码级) | — |
| 键鼠监听 | ✅ 完成(钩子类型/回调/注入过滤/systemPrivacy 全证实) | 帧推送节流细节(非关键) |
| 桌面集成 | ✅ 大部(单实例/主窗样式/托盘菜单全证实) | 穿透切换的命中区域算法细节、托盘图标来源 |
| 配置与更新 | ✅ 大部(双源/.sig?t=/字段管线全证实) | 内置 Ed25519 公钥 32 字节常量的精确定位 |
| 动态验证 | ⏸ 计划完成 | 本环境无隔离 Windows VM,REA capture 工具仅支持 Linux 桌面 |

详细未知项清单见 `EVIDENCE.md` §H。
