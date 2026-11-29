# EVIDENCE — 证据台账

> 规范:每条证据标注 [事实 Fact] / [推断 Inference] / [未知 Unknown],来源含工具、命令与产出 Evidence ID / 文件。

## A. 工具环境

| 项 | 值 |
|---|---|
| REA | 6.10.1(`rea-agents` npm 包,CLI 模式;MCP 未挂载,SKILL 指引允许 CLI 回退) |
| Node | v24.22.3 便携版(E:\rea-clack\work\node24),REA 要求 ≥24.22.1 |
| 辅助 | 7-Zip 26.04(NSIS 提取)、js-beautify、Node zlib(brotli) |
| 反编译引擎 | Ghidra 12.2(SHA256 `2c2cd776…be67` 官方摘要校验)——分析进行中 |
| 动态捕获 | ❌ 不可用:REA `capture-desktop-application`/`capture-native-ui-scenario` 仅支持 Linux 桌面;本环境无隔离 Windows VM |

## B. 目标工件哈希(事实)

| 工件 | SHA256 | 大小 |
|---|---|---|
| Clack-Clack-0.2.32-Windows-x64-setup.exe | `144660669b7eb09a278a0782d472b93c7f8ad31d526121a5d2d2e8473b629263` | 2,564,367 B |
| ↑ 与仓库 `latest.json` 宣称值/size 一致(2026-11-28 提交 df175eb) | ✅ 校验通过 | |
| clack-clack.exe(解包后) | `0f512e22736809cdbbc46e1aab86614b0beec1b3f6105fcc7b09adceb045e501` | 5,597,184 B |
| 安装目录快照(RE) | `b4f1ded7ed1baac2f718a3c7e9924378830b76ac0089d1cb90467f44edc172de` | 11 项 |

原始二进制未修改;全部提取产物位于 `E:\rea-clack\work\extracted\`。

## C. REA Evidence 记录

| Evidence ID | 操作 | 要点 |
|---|---|---|
| `ev_54e3c426b7c6…83ab104` | inspect_desktop_application | 目录快照;clack-clack.exe PE machine=34404(AMD64);NSIS 插件 i386;candidates=[](无嵌入式运行时标记) |
| `pe_imports.json` | inspect_pe_imports | 完整导入表(§D) |
| `pe_resources.json` | inspect_pe_resources | 资源:ICON×6、GROUP_ICON(32512)、VERSION(1)、MANIFEST(24) |
| `hardening.json` | inspect_binary_hardening | ASLR/高熵VA/NX 启用;CFG/签名 缺失 |
| `ev_907302c07659…901a0`(父)/`ev_e03a99a186a7…3187a0a04`(视图) | analyze_javascript_application | 前端 5 文件应用图(42 节点/68 边),图 `jag_570d8ad0…` |
| `strings_filtered.txt` | Node 字符串扫描(过滤噪声) | Rust 侧依赖路径/URL/中文文案 |
| `js_analysis.evi.json` | 完整 Evidence bundle(52MB) | 前端语义图与边界 |

## D2. 原生反编译证据(Ghidra 12.2,2026-11-28 深夜批)

**地址与证据文件对照**(反编译伪代码存于 `work/pretty/native_*.c`,原始 Evidence 存于 `work/rea-cli/*.json`):

| 地址 | 函数/事实 | 证据文件 |
|---|---|---|
| `0x14012adb4` | 钩子安装:`SetWindowsHookExW(0x0D, FUN_14012afa4, hmod, 0)` + `SetWindowsHookExW(0x0E, FUN_14012b632, hmod, 0)`;失败即双双卸载 | native_hook_setup.c |
| `0x14012afa4` | WH_KEYBOARD_LL 回调:注入过滤(0x10)、Set-1 扫描码→KeyboardEvent.code 表(0x1404AD384-0x1404ADC50)、KEYDOWN/SYSKEYDOWN/KEYUP/SYSKEYUP(0x100/0x104/0x101/0x105)、入口处调用 systemPrivacy 检查 | native_decomp_kbhook.c |
| `0x14012b632` | WH_MOUSE_LL 回调:注入过滤(flags&1 @+0xC);左/右/中键 down+up、滚轮 0x20A(delta>>16);**不处理 WM_MOUSEMOVE** | native_decomp_mousehook.c |
| `0x14012c2f4`→`0x1401250cf` | **systemPrivacy 检测**:GetForegroundWindow→GetGUIThreadInfo.hwndFocus→GetClassNameW→ASCII 小写→`== "edit"`(常量 @0x140475EC8, len 4)→`GetWindowLongPtrW(hwnd, GWL_STYLE) & ES_PASSWORD(0x20)`;前台为 NULL 时返回 1(保守);状态翻转即投递事件 | native_checkcond.c / native_checkcond2.c |
| `0x14012b838` | 钩子事件公共投递点(once/锁 @DAT_1403b10b0) | native_post.c |
| `0x1401287e5` | pet-input 帧发送点(事件名 "pet-input"@0x1403F620C,构造于该函数 359 行) | native_FUN_1401287e5.c |
| IAT thunk `0x1403a5fd0` | SetWindowsHookExW 导入跳板,仅被 0x14012ade3/0x14012adfd 引用 | hook_iat_xref.json |
| `0x14002c684` | 单实例+主窗创建:CreateMutexW(NULL,TRUE,name)→GetLastError;≠0xB7 建窗(CreateWindowExW ex=0x080800A0,GWL_STYLE→0x90000000=WS_POPUP\|WS_VISIBLE);==0xB7 走 FindWindowW(≤40 次)→AllowSetForegroundWindow→通知既有实例 | native/mutex_create.c |
| `0x1403027b4` | Raw Input 注册:mouse(usagePage 1/usage 2)+RIDEV_INPUTSINK(0x2000);WM_INPUT 经 0x1401a7d98(GetRawInputData)处理 | native/rawinput_register.c |
| `0x140308851` | SendInput 唯一调用=Alt 键前台解锁技巧(VK_MENU 0xA4,flags=3),SetForegroundWindow 失败重试用 | native/sendinput.c |
| `0x1401a2751-0x1401a2a9f` | 托盘菜单构建:显示/隐藏桌宠、设置、切换暂停/恢复、切换隐私模式、切换完全穿透、重置桌宠位置、退出 | native/tray_menu.c |
| `0x1400f2e4d` | 更新签名验证函数(18.6KB);引用内置公钥 base64 @0x140475d52 与字段 current/available/notes/assets/version/size/file | fn_sig.json |
| `0x1400f345b` | 引用 `".sig?t="` ——签名清单以 `latest.json.sig?t=<参数>` 拉取 | lea_blob_refs.json |

**公钥与端到端验签(✅ 2026-11-29 实测)**:

```
内置公钥(base64 @0x140475d52): khDm1TiyNrxVZXTKAB2t4OpQctDpG0W/xs9xMAMDRog=
hex: 9210e6d538b236bc556574ca001dade0ea5072d0e91b45bfc6cf713003034688
latest.json.sig = base64(64B 裸 Ed25519 签名)
验签对象 = 远端 latest.json 原始字节(585B, LF)
结果: Gitee raw ✓ / GitHub raw ✓ / 本地 CRLF 检出(602B) ✗(证实签名为远端字节)
```

**键码映射表**(字符串证据,已抽验):Escape/Digit0-9/Minus/Equal/Backspace/Tab/KeyA-Z(含全排)/CapsLock/Space/Enter/ShiftLeft|Right/ControlLeft|Right/MetaLeft|Right/AltLeft|Right/ContextMenu/BracketLeft|Right/Backslash/Semicolon/Quote/Comma/Period/Slash/IntlBackslash|IntlRo/ArrowLeft|Right|Up|Down/PageUp|PageDown/Home|End|Insert|Delete/PrintScreen/ScrollLock/Pause/NumLock/Numpad0-9/NumpadAdd|Subtract|Multiply|Divide|Decimal|Enter/F1-F12/Fn/FnLock/Convert/KanjiMode/KanaMode/NonConvert——与 W3C KeyboardEvent.code 标准一致。

**应用标识**:`dev.mossling.companion`(Tauri identifier,配置目录 `%APPDATA%\dev.mossling.companion\`);宣传语 "An original local-first desktop input companion";完整 Tauri capability allow/deny 表内嵌。

**键鼠事件布尔过滤**(全链路):LLMHF_INJECTED / LLKHF_INJECTED → systemPrivacy(active 时键盘全弃)→ privacyMode/paused(帧级抑制,前端同样兜底)。

## D1. 导入表关键证据(事实,pe_imports.json)

- 输入捕获:`user32.SetWindowsHookExW / UnhookWindowsHookEx / CallNextHookEx / GetRawInputData / RegisterRawInputDevices / GetAsyncKeyState / GetKeyState / GetKeyboardState / GetKeyboardLayout / MapVirtualKeyW / MapVirtualKeyExW / ToUnicodeEx / VkKeyScanW / GetCursorPos / GetClipCursor / ClipCursor / SetCursorPos / SendInput / GetGUIThreadInfo`
- IME:`imm32.ImmGetContext / ImmGetCompositionStringW / ImmReleaseContext`
- 窗口:`SetWindowLongPtrW / SetWindowPos / DwmEnableBlurBehindWindow / DwmSetWindowAttribute / DwmGetWindowAttribute / SetWindowDisplayAffinity / AdjustWindowRect(Ex) / CreateWindowExW / RegisterClassExW`
- 多显示器/DPI:`EnumDisplayMonitors / GetMonitorInfoW / MonitorFromPoint|Rect|Window / ChangeDisplaySettingsExW / GetDeviceCaps / IsProcessDPIAware / GetDIBits`
- 托盘:`shell32.Shell_NotifyIconW / Shell_NotifyIconGetRect / DrawIconEx / CreateIcon`;菜单 `CreatePopupMenu/AppendMenuW/TrackPopupMenu`
- 单实例(推断依据):`CreateMutexW`
- 子类化:`comctl32.SetWindowSubclass / DefSubclassProc / RemoveWindowSubclass`
- 系统:WS2_32(reqwest/更新)、`RegGetValueW`、`Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`(主题检测)
- `SetWindowDisplayAffinity`(导入存在):**用途未知**——可能为窗口防截屏能力或仅依赖树带入,待反编译确认调用与参数。[未知]

## E. 嵌入前端资产(事实,brotli 解压验证)

资源名 → 解压后大小(全部解压成功,流紧跟资源名字符串之后,Tauri brotli 嵌入):

| 资源 | 大小 | 内容 |
|---|---|---|
| index.html | 543 B | 加载 index JS + settings-panel JS/CSS,zh-CN |
| settings.html | 529 B | 设置窗口入口 |
| assets/index-BEkGk2zB.js | 58,561 B | 主动画引擎(美化 2,367 行) |
| assets/settings-HBmopAa3.js | 13,743 B | 设置窗口引导(784 行) |
| assets/settings-panel-BmEyKPZu.js | 31,040 B | 共享:IPC/音效/设置面板(1,066 行) |
| assets/settings-panel-wm1eHJKk.css | 13,341 B | 样式 |
| assets/mx-clear-C6CfiewP.wav | 10,628 B | 键盘音 MX Clear |
| assets/mx-blue-oA6fP-ra.wav | 10,628 B | 键盘音 MX Blue |
| assets/crisp-Cz-KoJKX.wav | 15,920 B | 鼠标音 crisp |
| assets/g502-CUf1JhZ5.wav | 15,920 B | 鼠标音 G502 |
| assets/duel-X4pZSTD1.wav | 576,044 B | 对峙猫叫(~3s) |

## F. 事实·关键字符串(Rust 侧)

- 构建环境:`/tmp/mossling-toolchain/cargo/registry/src/index.crates.io-1949cf8c6b5b557f/<crate>-<ver>/...`(约 70 个 crate 路径 → 完整依赖栈,见 TECHNOLOGY_STACK §E4)
- 更新源:`https://gitee.com/chingyim/clack-clack/raw/master/latest.json`、`https://raw.githubusercontent.com/Chingyim/Clack-Clack/main/latest.json`、下载基址 `…/releases/download`(Gitee+GitHub 双源)
- 签名验证:`ring::signature::ED25519`、curve25519-dalek;**内置公钥字节未定位** [未知 → Ghidra]
- 更新错误文案(依序):网络不通无法获取更新信息 / 更新信息编码异常 / 读取更新信息失败 / 无法初始化网络 / 更新信息格式不正确 / 当前系统没有对应的安装包 / 下载请求失败 / 请先检查更新 / 已取消 / 选择保存位置 / 更新服务返回 / 更新信息体积异常 / 更新信息里的版本号无效 / 下载文件名不合法 / 下载失败服务器返回 / 无法写入下载目录 update / 写入下载文件失败 / 下载中断已取消 / **下载文件校验失败已删除请重新下载** / 下载的文件大小不正确已删除 / 无法打开资源管理器 / **内置公钥损坏 / 内置公钥无效 / 更新签名格式不正确 / 更新签名长度不正确 / 更新信息未通过签名校验已停止 / 内置公钥长度不对**
- 托盘菜单:隐藏桌宠 / 设置 / 切换暂停·恢复 / 切换隐私模式 / 切换完全穿透 / 重置桌宠位置 / 退出 Clack Clack
- 设置文件:`settings.json`(路径待反编译) [未知]
- WebView2:wry 错误文案、`WEBVIEW2_BROWSER_EXECUTABLE_FOLDER` 支持、"Could not find the WebView2 Runtime…"(含官方下载链接)
- 元数据:VERSIONINFO `ProductName/FileDescription="Clack Clack"`, `CompanyName="mossling"`, 版本 0.2.32

## G. 前端证据锚点(事实,美化文件行号)

- 窗口配置 settings-panel:28-44;默认设置 :136-162;版本 :163;IPC 类 :168-233;浏览器预览驱动 :241-420;音效 :432-489;设置 UI :511-1063
- 键位表 index:47-109;透视 :26-46;姿态类 :412-708;交接时间线 :1243-1253;交接编排 :1255-1337;交接控制 :1338-1363;渲染器 :1983-2062;对峙音 :2063-2098;主循环 :2283-2291;调试接口 :2342-2358

## H. 验证状态总表(2026-11-29 更新)

已证实(反编译/实测):
1. ✅ 钩子类型 WH_KEYBOARD_LL(0x0D)/WH_MOUSE_LL(0x0E)——反编译 `native_hook_setup.c`
2. ✅ 穿透基础样式:主窗常驻 `WS_EX_TRANSPARENT|WS_EX_LAYERED|WS_EX_TOOLWINDOW|WS_EX_NOACTIVATE`(ex=0x080800A0);命中区域 handler 为纯几何计算,样式切换在光标路径(SetWindowLongPtrW 簇)
3. ✅ 单实例:CreateMutexW+FindWindowW 双保险(40 次重试),AllowSetForegroundWindow 交接
4. ✅ systemPrivacy = 前台焦点控件 "edit" 类名 + ES_PASSWORD(0x20)
5. ✅ 更新签名:内置公钥 @0x140475d52(base64),64B 裸 Ed25519 签名,`.sig?t=` 拉取,**端到端验签通过**
6. ✅ Raw Input 仅鼠标 + RIDEV_INPUTSINK;SendInput=前台解锁技巧(Alt 合成)
7. ✅ 托盘菜单 7 项与构建函数地址

仍未证实(动态/次要):
- settings.json 落盘时机(变更即写 vs 防抖)
- 互斥量的具体名称串(运行时拼接,推断含 identifier)
- 托盘图标图像来源(嵌入 PNG 或程序化)
- `pet-input` 帧推送的节流常量
- updater 大函数(0x1400f2e4d 等)的完整伪代码(Ghidra 50MiB 反编译负载上限,可经 REA_GHIDRA_DECOMPILE_MAX_PAYLOAD_MIB 提升——非必需,行为链已由字符串+调用关系证实)

## I. 动态验证计划(受控实验方案,待隔离 VM)

见 `KEYBOARD_MOUSE_ANALYSIS.md` §动态验证 与 `SETTINGS_AND_UPDATE.md` §验证矩阵。前提:提供隔离 Windows 10/11 x64 VM;本机(宿主)不执行——应用会安装全局输入钩子,且 REA 运行时捕获能力不支持 Windows 桌面。
