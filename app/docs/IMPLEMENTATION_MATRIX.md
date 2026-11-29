# IMPLEMENTATION_MATRIX — 逆向规格与实现对应关系

> 规格来源:`E:\rea-clack\reverse-analysis\`;本表逐项标注实现状态与证据。

## M1 骨架

| 规格项(逆向依据) | 实现 | 状态 |
|---|---|---|
| 主窗 564×480 逻辑(ARCHITECTURE §2) | tauri.conf.json windows[0] | ✅ |
| transparent/decorations:false/shadow:false | 同上 | ✅ |
| alwaysOnTop/skipTaskbar/focus:false/focusable:false | 同上 | ✅ |
| Canvas 渲染入口(ANIMATION §0) | src/renderer/renderer.ts | ✅ |
| 浏览器预览模式(index.ts 双模式) | src/main.ts + PreviewIpc | ✅ |
| 应用标识独立(`dev.mossling.companion` 对照) | `com.xmftaher.reaclackpet` | ✅ 隔离 |

## M2 桌面集成

| 规格项 | 实现 | 状态 |
|---|---|---|
| 单实例:CreateMutexW+FindWindow 40 次+AllowSetForeground(WINDOW_SYSTEM §5) | tauri-plugin-single-instance + 打开设置窗口 | ✅ 行为等效(官方组件) |
| 托盘 7 项菜单(WINDOW_SYSTEM §4) | src-tauri/src/tray.rs | ✅ 逐项对齐 |
| 显示/隐藏 → pet-action(ARCHITECTURE §3.1) | tray.rs emit pet-action hide/show | ✅ |
| 暂停/隐私/穿透翻转 → update_settings 语义 | tray.rs toggle_setting(持久化+广播+apply) | ✅ |
| 拖动:pointerdown>5px→begin_drag(KEYBOARD_MOUSE §8 前端部分) | app.ts setupNativeInteractions | ✅ |
| 穿透:WS_EX_TRANSPARENT 常驻+命中区域白名单(KEYBOARD_MOUSE §8.1) | windowctl.rs spawn_clickthrough_watcher(33ms 光标命中)+set_ignore_cursor_events | ✅ 行为等效(官方 API 替代直接样式操作) |
| set_hit_regions 命令 | windowctl.rs(椭圆/矩形命中测试,recovery 标记) | ✅ |
| 恢复按钮(穿透模式) | app.ts updateRecoveryButton + renderer.setRecoveryRect | ✅ |
| 视口失配自愈 reset_window_bounds(app.ts kn()) | app.ts checkBounds + windowctl.rs | ✅ |
| DPI:物理像素重设 + dpr≤2.5 画布 | renderer.resize + checkBounds | ✅ |
| 多显示器:reset_position 用 current_monitor 工作区 | windowctl.rs apply_reset_position | ✅ |
| 主题注册表读取(原版读取 AppsUseLightTheme) | 未实现(设置窗当前浅色主题) | ⏸ 记录于 KNOWN_ISSUES |

## M3 输入同步与动画

| 规格项 | 实现 | 状态 |
|---|---|---|
| WH_KEYBOARD_LL/WH_MOUSE_LL(KEYBOARD_MOUSE §1) | input.rs SetWindowsHookExW(0x0D/0x0E) | ✅ 反编译对齐 |
| INJECTED 过滤(LLKHF/LLMHF) | input.rs keyboard_proc/mouse_proc | ✅ 实测:SendInput 注入 → 0 脉冲 |
| 扫描码→KeyboardEvent.code 表 | input.rs scan_to_code(Set-1+扩展) | ✅ 对照反编译表 |
| systemPrivacy=Edit+ES_PASSWORD(KEYBOARD_MOUSE §7.1) | input.rs check_system_privacy | ✅ 反编译对齐(GetGUIThreadInfo+GetClassNameW+GWL_STYLE&0x20) |
| RawInput INPUTSINK 仅鼠标 | **未采用**——用 GetCursorPos 33ms 轮询(行为等效:光标帧坐标一致) | ◐ 实现方式不同,输出等价 |
| pet-input 帧协议(seq/keys/buttons/cursor/pulses/flags) | input.rs InputFrame + types/protocol.ts | ✅ 字段一一对应 |
| seq 单调丢弃 | engine.receive + app.applyFrame | ✅ 有单测 |
| 隐私/暂停清空输入 | engine.resetInput + Rust 侧帧清空 | ✅ 双层 |
| typingActive 400ms 窗口 | input.rs TYPING_ACTIVE_MS | ✅ |
| 弹簧 k=330/29、快速 3600/112、子步 1/120s(ANIMATION §4.3) | engine.ts springStep | ✅ 有单测(收敛/过冲/速度对比) |
| 键盘就绪 440ms/抓握 450ms/位移 120ms | engine.ts 常量 | ✅ |
| 入睡 25s、眨眼 [4.1,5.7,3.3]/0.29s、耳动 7.6s | engine.ts | ✅ 有单测 |
| 匿名拍打(隐私模式)位置/频率 | engine.ts(201/272,sin(t×14)×3) | ✅ 有单测 |
| 命中区域生成(角色+键盘+恢复) | renderer.hitRegions | ✅ |
| 帧率 60/24 + 隐藏停渲染 | app.ts loop | ✅ |
| 换猫交接动画(Tt 时间线) | 未实现(正式角色暂缓) | ⏸ 按任务要求 |
| IME 键(IntlBackslash 等)全表 | scan_to_code 部分(常规+扩展) | ◐ 主区全量;媒体键/非转换键未映射 |

## M4 设置

| 规格项 | 实现 | 状态 |
|---|---|---|
| settings.json 于 app_config_dir(SETTINGS §1) | settings.rs settings_path/persist/load | ✅ 实测落盘+恢复 |
| 17 字段 schema + 默认值(ARCHITECTURE §3.3) | protocol.ts + settings.rs(字段一一对应) | ✅ 双侧单测 |
| update_settings 归一化返回 | commands.rs + mergeSettings/merged_with | ✅ 双侧单测 |
| pet-settings 广播多窗同步 | commands.rs + settings/main.ts 订阅 | ✅ 实测 |
| 损坏恢复 | settings.rs load(备份 .json.corrupt + 默认) | ✅ |
| 原子写入 | persist(tmp+remove+rename) | ✅ |
| schema 版本 | schemaVersion 字段 | ✅ |
| 音效(键盘/鼠标开关、音色、音量) | services/sound.ts(Web Audio 程序化合成) | ✅ 原创合成(不使用原版 WAV) |
| 设置 UI 五分区 | settings/panel.ts | ✅ |
| 面板状态徽章 panel-status | input.rs emitter + panel.setStatus | ✅ |

## 与原版的刻意差异(记录决策)

1. **应用标识/配置目录独立**:`com.xmftaher.reaclackpet`(任务要求隔离)
2. **输入同步默认关闭 + 授权开关**(任务隐私要求;原版为默认跟随+暂停开关)
3. **RawInput 换为 GetCursorPos 轮询**:输出等价,实现更简单(约束 8)
4. **单实例用官方插件**:行为等效(约束:优先官方组件)
5. **音效程序化合成**:版权与授权约束(任务 M4)
6. **占位角色为几何小猪**:任务要求;CharacterRenderer 可整体替换
7. **未实现**:换猫交接、正式角色、更新检查、主题跟随
