# KEYBOARD_MOUSE_ANALYSIS — 键鼠监听机制分析

> 状态:前端协议链路 + Rust 捕获端(钩子/回调/过滤/systemPrivacy/RawInput/穿透)均已完成还原与反编译证实。
> 权威:shipped-artifact。原始文件:`E:\rea-clack\work\extracted\frontend\assets\index-BEkGk2zB.js`(美化版 `work\pretty\`)。

## 1. 获取机制总览(事实层)

| 层 | 机制 | 证据 |
|---|---|---|
| 捕获(Rust) | **低级钩子双装**:`SetWindowsHookExW(0x0D, FUN_14012afa4, hmod, 0)`(WH_KEYBOARD_LL)与 `SetWindowsHookExW(0x0E, FUN_14012b632, hmod, 0)`(WH_MOUSE_LL);安装点 `FUN_14012adb4`(0x14012adb4,调用 0x14012ade3/0x14012adfd);卸载走 `UnhookWindowsHookEx` ×2 | Ghidra 反编译 `native_hook_setup.c`(Evidence `decomp_hooks.json`) |
| 聚合(Rust) | `keys[]`(按住集合)、`buttons[]`、`pulses[]`(按下沿事件,{id,code,atMs})、`cursor{x,y}`、序列号 `seq`、标志位 | 前端 `receive()` 消费结构 + `FUN_1401287e5`(pet-input 发送点,0x1401287e5) |
| 传输 | Tauri 事件 `pet-input`(emit_to "main";字符串 "pet-input" @0x1403F620C,由 FUN_1401287e5 @359 行构造) | settings-panel:171 + 反编译 |
| 呈现(JS) | `Je` 状态机 → Canvas 渲染 | index JS |

**钩子回调行为(反编译证实)**:
- 键盘回调 `FUN_14012afa4`(0x14012afa4):过滤 `nCode<0`、`KBDLLHOOKSTRUCT.flags & LLKHF_INJECTED(0x10)`(注入事件忽略);按 **Set-1 扫描码**(含扩展键分支)映射为浏览器 `KeyboardEvent.code` 字符串(常量表 0x1404AD384-0x1404ADC50:Numpad*/IntlBackslash/Convert/KanaMode/ContextMenu/F1-F12 等);处理 `0x100/0x104`(KEYDOWN/SYSKEYDOWN)与 `0x101/0x105`(KEYUP/SYSKEYUP),down/up 都投递同一 code 字符串;
- 鼠标回调 `FUN_14012b632`(0x14012b632):过滤 `nCode<0`、`MSLLHOOKSTRUCT.flags & LLMHF_INJECTED(1)`;只处理 `0x201/0x202`(左键)、`0x204/0x205`(右键)、`0x207/0x208`(中键)、`0x20a`(滚轮,`mouseData>>16` 增量,0 则忽略);**WM_MOUSEMOVE(0x200)不处理**——光标位置不经钩子采集;
- 两回调最终经公共投递函数 `FUN_14012b838`(0x14012b838,内部 once/锁 DAT_1403b10b0)送入异步聚合任务;
- 键盘回调入口先调 `FUN_14012c2f4`(0x14012c2f4)→ 见 §8 systemPrivacy:状态为真时**丢弃全部键盘事件**,状态翻转时立即投递一次事件。

Raw Input 与 SendInput 的实际角色(反编译证实):

- **Raw Input 仅注册鼠标**:`RAWINPUTDEVICE{usUsagePage=1, usUsage=2(mouse), dwFlags=RIDEV_INPUTSINK(0x2000), hwndTarget=<窗口>}`(`FUN_1403027b4` @0x1403027b4,注册/移除双模式)——**INPUTSINK 使应用非前台也能收到 WM_INPUT**,这是全局鼠标位置采样的来源;键盘不走 Raw Input(走 LL 钩子);WM_INPUT 处理器含 `GetRawInputData`(0x1401a7d98,tao WndProc 内);
- **SendInput 与输入捕获无关**:唯一调用点(`0x140308851`)是经典 **Alt 键前台解锁技巧**——`SetForegroundWindow` 失败时合成 `VK_MENU(0xA4)` 按下/抬起(`dwFlags=KEYEVENTF_EXTENDEDKEY|KEYEVENTF_KEYUP`,scanCode=MapVirtualKeyW(0x12))再重试;用于托盘"显示桌宠"等把窗口带到前台的场景;其合成事件会被自身钩子的 `*_INJECTED` 过滤器忽略,不产生输入帧。

## 2. 按键事件数据结构(事实)

```ts
interface PetInputFrame {
  seq: number;                       // 单调递增,前端丢弃 seq<=lastSeq 的帧
  keys: string[];                    // 当前按住的键 code 集合
  buttons: string[];                 // 当前按住的鼠标键
  cursor: { x: number; y: number };  // 屏幕光标(物理像素);-10000,-10000 为无效哨兵
  pulses: { id: number; code: string; atMs: number }[];  // 按下沿事件(至少保留 1.5s/48 条,前端裁剪)
  privacy: boolean;                  // 应用隐私模式
  systemPrivacy: boolean;            // 系统安全输入 = 前台焦点控件为 ES_PASSWORD 的 Edit(见 §7.1)
  typingActive: boolean;             // 隐私模式下"正在打字"判定(Rust ⏳ / 浏览器端为 keydown 后 400ms 窗口)
  paused: boolean;                   // 暂停同步
  permissions: { inputMonitoring, accessibility, supported, listenerRunning, message }
}
```

- `code` 语法与浏览器 KeyboardEvent.code 一致:`KeyA`、`Digit1`、`ShiftLeft`、`Space`、`ArrowDown`、`Escape`、`Enter`…(键位表常量);鼠标:`MouseLeft/MouseMiddle/MouseRight/WheelUp/WheelDown`;
- 中文键名映射:Space→空格、MouseLeft→左键、MouseRight→右键、MouseMiddle→中键、WheelUp→↑ 滚动、WheelDown→↓ 滚动(index:115-123);
- pulses 由 Rust 产生时间戳 `atMs`,前端按 `id` 去重 —— 保证音效/闪键只触发一次且跨端一致。

## 3. 输入过滤(事实,前端可见部分)

`receive()`(index:493-529)与 `update()`(index:570-580):
1. **序号过滤**:`frame.seq <= lastSeq` → 整帧丢弃;
2. **抑制态**:`frame.privacy || frame.systemPrivacy || frame.paused || settings.privacyMode || settings.paused` → `resetInput(true)`,清空 pressed/buttons/flashes/bubbles,姿态全部归零(匿名轻拍由 `anonymousTyping` 单独驱动);
3. **无效光标**:`cursor.x===-10000 && cursor.y===-10000` 或非有限数 → mouseSample=null(保持原位);
4. **窗口隐藏**:`pet-action:"hide"` → `pt=false`,主循环跳过处理,音频 stop;
5. **失焦**:`window blur` → resetInput;
6. 浏览器预览版另有:输入控件焦点内不捕获、Space/Arrow 阻止默认滚动、忽略 dialog 内滚轮。

Rust 侧过滤已证实:LLKHF/LLMHF_INJECTED(注入事件忽略)+ systemPrivacy(密码框激活时键盘全弃)。提权进程事件由系统决定(LL 钩子收不到),应用无需处理。

## 4. 键盘 → 动画映射链路(事实)

```
pulses[].code
  ├─ _t(code) → 虚拟键盘投影坐标 + side(键位在中心线哪侧 → 哪只爪)
  ├─ flashes.set(code, atMs)         // 键帽变色 120ms(>500ms 清除)
  ├─ bubbles.push({code,x,y,atMs})   // 键名气泡(仅 showKeyBubbles 且延迟<1s)
  ├─ latestPress.set(code, atMs)     // 同键连按时取最新位置
  ├─ readyUntil = now+440ms          // keyboardReady 姿态(身体压向键盘)
  └─ keyDirection = clamp((mean_x-235)/115, -1, 1)   // 身体左右倾
pressed[](持续按住)
  └─ 决定爪子驻留目标(哪个爪压在哪个键上)
```

爪子运动 = 弹簧-阻尼系统 `ke()`(k=330,c=29,子步 1/120s;reducedMotion 时直接吸附)。速度积分实现惯性回弹,是 README 所述"交替伸爪"的物理来源。

## 5. 鼠标 → 动画映射链路(事实)

```
cursor(每帧采样 sampleMouse, index:531-548)
  ├─ 世界坐标换算 mt(cursor, scale)
  ├─ Pe(pose):光标是否落在猫身(命中椭圆族)且无按键按下 → 视为"抚摸"或"避开"
  ├─ 否则:mouseTarget += delta*0.16(仅取 16% 增量,指数平滑),钳制 K 盒(73..106, 329..361)
  └─ gripUntil = now+450ms(450ms 内认为"正在被跟随")
buttons[] / Mouse* flash(180ms)/ gripUntil
  └─ mouseReach → 1:猫爪 moveToGrip(0.12s smoothstep)握住鼠标位置
      渲染时绘制猫爪 + 程序化鼠标(Zn, index:796-830),键位/滚轮高亮金色
WheelUp/WheelDown pulse
  └─ scrollBubble(800ms 合并窗口,光标移动>6px 取消)→ 气泡 ↑/↓ 滚动
```

## 6. 音效触发链路(事实,settings-panel `Ce.receive`, :476-485)

```
pulses 遍历 → id 去重(lastPulse) → 抑制态检查 → 延迟 ≤200ms → 非 Wheel
  → code.startsWith("Mouse") ? mouse : keyboard 通道
  → 对应通道 enabled → W.play(tone, volume):fetch wav → decodeAudioData → BufferSource+Gain(volume/100)
```

长按不重复:pulse 只在按下沿产生(Rust 侧语义,前端按 id 去重兜底)。播放失败 `console.warn("键鼠音效播放失败")`,放弃并从缓存删除(`buffers.delete`)。

## 7. 隐私模式行为矩阵(事实)

| 输入 | 正常 | 隐私模式(应用) | systemPrivacy | 暂停 |
|---|---|---|---|---|
| 键盘脉冲 | 键帽闪+气泡+爪击 | 全部抑制 | 全部抑制 | 全部抑制 |
| typingActive 时 | — | 双爪固定位交替轻拍(sin(t*14)*3),眼睛闭合 | — | — |
| 鼠标移动 | 爪随鼠标 | —(sampleMouse 不更新) | 忽略光标 | 忽略 |
| 鼠标点击 | 抓握 | buttons 清空 | 清空 | 清空 |
| 音效 | 播放 | 不播 | 不播 | 不播 |

`anonymousTyping = settings.privacyMode && frame.typingActive && !frame.systemPrivacy && !paused`(index:573)。
设置文案:"打字时只显示双爪轻拍,隐藏键名和具体键位""系统安全输入生效时,小猫会暂停键盘反馈"。

### 7.1 systemPrivacy 的 Rust 实现(反编译证实,0x1401250cf / 0x14012c2f4)

**密码框检测算法**(伪代码,`FUN_1401250cf`):

```c
ulonglong check_system_privacy(void) {
    HWND fg = GetForegroundWindow();
    if (fg == NULL) return 1;                      // 无前台窗口 → 保守视为受保护
    GUITHREADINFO gti = { .cbSize = 0x48 };
    if (!GetGUIThreadInfo(0, &gti) || gti.hwndFocus == NULL) return 0;
    WCHAR cls[0x80]; GetClassNameW(gti.hwndFocus, cls, 0x80);
    ascii_lowercase_inplace(cls);                   // (c+0xBF)<0x1A 判定 A-Z 后 |0x20
    if (eq(cls, "edit", 4)) {                        // 常量 @0x140475EC8,长度 4
        LONG_PTR style = GetWindowLongPtrW(gti.hwndFocus, GWL_STYLE /*-0x10*/);
        return (style & 0x20) >> 5;                  // ES_PASSWORD (0x0020)
    }
    return 0;
}
```

包装器 `FUN_14012c2f4`:原子更新全局标志 `DAT_14054d082`;**状态翻转时立即触发一次事件投递**(前端帧中的 `systemPrivacy` 字段随帧更新)。键盘钩子在该标志为真时静默丢弃全部按键(仍 CallNextHookEx 放行)。

语义:当前聚焦控件是 **Win32 EDIT 且带 ES_PASSWORD 样式** → 猫停止键盘反馈。这是经典的密码框检测技术;对现代 UWP/Electron/浏览器输入框(类名非 "Edit")不触发。

## 8. 命中区域回传(事实,index:2199-2242)

每姿态变化(取整比对)→ `set_hit_regions({regions})`:
- 猫身椭圆族(头部/耳/躯干段/尾,`ie()` index:362-390;交接期由 `ms()` 生成双猫轮廓近似, index:1890-1944);
- 键盘 6 横条投影矩形(`Kn` index:334-349);
- 穿透模式下"恢复交互"按钮的屏幕矩形 `recovery:true`(index:2202-2211)。
Rust 用途已证实:驱动光标路径上的 WS_EX_TRANSPARENT 置/清(见 §8.1)。

## 8.1 光标采样与穿透切换(反编译证实)

- 光标绝对位置:`GetCursorPos` 6 个调用点,核心为 DPI 感知换算函数 `FUN_140208835`(GetDC/IsProcessDPIAware/GetDeviceCaps(LOGPIXELSX=0x58)/MonitorFromWindow(MONITOR_DEFAULTTONEAREST)/ClientToScreen)——物理像素→逻辑坐标;
- `set_hit_regions` 命令 handler(反编译 186KB,纯几何计算):对前端发来的椭圆/矩形区域做**命中测试**(点在椭圆内判定含 ABS 运算);窗口样式切换(`WS_EX_TRANSPARENT` 置/清)发生在光标移动路径上的 `SetWindowLongPtrW` 调用簇(0x14032872c/0x140329a88 等,与 tao WndProc 同簇)——机制:**光标进入命中区域(猫/键盘/恢复按钮)→ 允许交互(清 TRANSPARENT);离开 → 全窗穿透(置 TRANSPARENT)**;恢复按钮区域 `recovery:true` 单独标识。
- 托盘图标事件处理(FUN @getcursorpos_2, 12KB):`Shell_NotifyIconW(NIM_MODIFY)` + `KillTimer` 菜单超时 + `GWLP_USERDATA` 状态;菜单弹出用 `TrackPopupMenu`(伴随 `SetForegroundWindow` 前置调用)。

## 9. 动态验证方案(受控实验,待隔离 Windows VM)

> 前提:本环境(宿主机)不执行——全局钩子影响真实输入,且 REA 运行时捕获仅支持 Linux。
> 以下方案提交用户评审后,在隔离 Windows 10/11 x64 VM 中执行。

| # | 实验 | 输入(无敏感信息) | 预期观察 | 观测手段 |
|---|---|---|---|---|
| K1 | 键盘跟随 | SendKeys 打字 "THE QUICK BROWN FOX"(非敏感) | 对应键帽闪、双爪交替、键名气泡 | 录屏 + 帧差 |
| K2 | 长按 | 按住 Shift 3s + 按 A 不放 | 爪驻留、音效只响一次、Shift 键帽持续下压 | 录屏 + 音轨 |
| K3 | IME 干扰 | 切换中文输入法打字 | code 映射行为(候选窗期间是否仍触发) | 录屏 |
| M1 | 鼠标跟随 | 直线/圆周移动鼠标 | 爪平滑跟随(16% 增量平滑可量化:高速时滞后) | 录屏逐帧比对轨迹 |
| M2 | 滚轮 | 上下滚动 | ↑/↓ 滚动气泡合并(800ms 窗口) | 录屏 |
| M3 | 抚摸 | 光标在猫身画圈 | 耳朵抖动(petting 幅度 3×petting) | 录屏 |
| C1 | 点击穿透 | 穿透开启:点击猫身外区域 | 点击落到下层窗口;点猫身/键盘/恢复按钮行为 | 前台窗口焦点判定 |
| P1 | 隐私模式 | 设置开隐私 → 打字 | 双爪拍、无键名、闭眼;systemPrivacy 触发(Win11 安全输入应用,如记事本密码框?) | 录屏 |
| U1 | 更新检查 | 手动"检查更新"(有网/断网两轮) | 10s 超时、Gitee→GitHub 回退、失败文案 | 网络抓包(清单 URL 不含设备标识) |

除注明者外本篇结论均已被反编译证实。
