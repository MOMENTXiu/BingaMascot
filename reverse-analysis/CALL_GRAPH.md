# CALL_GRAPH — 调用图(前端代码级 + 原生待补)

> 前端部分基于美化源码精确还原;Rust 侧关键函数已由 Ghidra 反编译证实(地址/伪代码见 §3)。
> 行号引用:`work/pretty/index-BEkGk2zB.pretty.js`(IDX)、`settings-panel-BmEyKPZu.pretty.js`(SP)、`settings-HBmopAa3.pretty.js`(ST)。

## 1. 前端主要调用图

### 1.1 启动

```
IDX Cs() :2332
 ├─ Z.start(onInput=He, onSettings=It, onAction)  [SP fe.start :170]
 │    ├─ listen("pet-input", {target:"main"})     → plugin:event|listen
 │    ├─ listen("pet-settings")
 │    ├─ listen("pet-action")
 │    └─ invoke("get_state") → {settings, input, version}
 ├─ It(settings) :2165   ─ 初始化 R、le.configure、H.configure
 │    ├─ ft.select(breed, now, animate)   交接控制
 │    ├─ he(now) :2161  → ft.frame + pn.sync(duelVoice?ft.duelStart)
 │    ├─ de() :2173      aria-label
 │    └─ Tn() :2187 状态栏 + Et() :2199 hitRegions + …
 ├─ He(inputFrame) :2250
 │    ├─ le.receive(t, R, visible)     演示/音效控制
 │    ├─ H.receive(t)                  状态机输入
 │    └─ F && pt && dt>90ms → Pn(now)  原生模式立即渲染
 ├─ Et() → wn(poseSummary) :2215 → invoke("set_hit_regions")
 ├─ kn() :2255 → invoke("reset_window_bounds") ×2(失败画诊断横幅 Ps :2267)
 └─ rAF ne() :2283
```

### 1.2 主循环

```
ne(t) :2283  (rAF, 频率: 活跃/交接 60fps, 否则 24fps)
 └─ Pn(t) :2275
     ├─ H.update(dt≤.06, now)          Je.update :570
     │    ├─ sampleMouse(frame)        :531
     │    ├─ resetInput(抑制态)         :549
     │    ├─ updatePosture(dt,ready,cursor,paused) :662
     │    ├─ updateIdleMotion(dt)      :692  呼吸/尾/耳/眨眼
     │    ├─ moveToGrip(dt)            :646
     │    └─ ke(paw, target, dt)       :280  弹簧积分 ×2 爪
     ├─ he(t) → ft.frame(t, scale)     交接姿态 os :1355 → Le() :1267
     ├─ yn.draw(pose, R, now, handover) Ts.draw :1996
     │    ├─ shadow ×N                 :2029
     │    ├─ Qn(ctx,pose,R,now)        键盘 :776(Ce 键帽几何 :739)
     │    ├─ Zn(ctx,pose,now)          鼠标 :796
     │    ├─ drawArm ×2 → ns()         :2035/:1184
     │    ├─ nn(ctx,pose,breed,tension,profile,clip)  头/耳/须/眼 :1014
     │    ├─ 交接: bs()/gs()/xs()      :1811/:1761/:1834(轮廓 z() :1590)
     │    ├─ drawBubbles :2044 / drawSleep :2058
     │    └─ ms(handover)              命中椭圆 :1890
     └─ wn(xn(pose)) :2215  变化才发 → invoke("set_hit_regions") (33ms 节流)
```

### 1.3 设置/更新流

```
SP Ie(n) 设置面板工厂 :563
 ├─ D(settings) :829  回填 UI
 ├─ S(patch) :845 → invoke("update_settings") → D(归一化结果)
 ├─ K(status) :855 连接状态文本
 ├─ ce() :944 → invoke("check_update") → 状态机 V() :912
 ├─ de() :970 → invoke("download_update") → onUpdateProgress 事件 :1002
 └─ 退出 q() :1018 → W.dispose + 关闭

ST B() :777 设置窗口启动
 ├─ listen("pet-settings") + listen("panel-status",{target:"settings"})
 └─ invoke("get_settings_state") → setSettings/setStatus
```

### 1.4 音效

```
IDX pn: Ss.sync(duelStart, now) :2071 → Ss.play :2078
        fetch(duel.wav) → decodeAudioData → source.start(精确调度)
SP Ce.receive(frame, R, visible) :476 → W.play(tone, volume) :437
        fetch(<tone>.wav) → decode → BufferSource+Gain(volume/100)
        停止条件 :474 (设置变更/暂停/隐私)
```

## 2. Rust → 前端事件投递(事实)

```
[Rust] 输入聚合 ──emit_to("main","pet-input",frame)──► He()
[Rust] 设置变更 ──emit("pet-settings",settings)────► It()/SP D()
[Rust] 托盘动作 ──emit("pet-action","hide"/"show")─► IDX Cs 回调 :2338
[Rust] 状态变化 ──emit_to("settings","panel-status",s)► SP K()
[Rust] 下载进度 ──emit("update-progress",{downloaded,total})► SP :1002
```

## 3. 原生调用图(Ghidra 反编译,已证实部分)

```
[启动] Tauri setup
  ├─ FUN_14012adb4 (0x14012adb4)  钩子安装
  │    ├─ SetWindowsHookExW(0x0D, FUN_14012afa4, hmod, 0)   @0x14012ade3  ← thunk 0x1403a5fd0(IAT)
  │    ├─ SetWindowsHookExW(0x0E, FUN_14012b632, hmod, 0)   @0x14012adfd
  │    └─ 任一失败 → UnhookWindowsHookEx ×2
  ├─ [WH_KEYBOARD_LL] FUN_14012afa4 (0x14012afa4)
  │    ├─ FUN_14012c2f4 (0x14012c2f4) → FUN_1401250cf (0x1401250cf)
  │    │     GetForegroundWindow / GetGUIThreadInfo / GetClassNameW
  │    　    / GetWindowLongPtrW(GWL_STYLE)&ES_PASSWORD → DAT_14054d082 (systemPrivacy)
  │    │     状态翻转 → FUN_14012b838() 事件投递
  │    ├─ LLKHF_INJECTED(0x10) 过滤
  │    ├─ Set-1 扫描码 → code 字符串表 (0x1404AD384..0x1404ADC50)
  │    └─ FUN_14012b838 (0x14012b838)  投递(once 锁 DAT_1403b10b0)
  ├─ [WH_MOUSE_LL] FUN_14012b632 (0x14012b632)
  │    ├─ LLMHF_INJECTED 过滤; WM_L/R/BUTTON(DOWN|UP), WM_MOUSEWHEEL(delta>>16)
  │    └─ FUN_14012b838 → CallNextHookEx
  └─ 聚合任务 FUN_1401287e5 (0x1401287e5)
       └─ serde 序列化 → emit_to("main", "pet-input", frame)
            ("pet-input" @0x1403F620C, FUN_14005d4bb 构造 @359 行)

[导入跳板区 0x1403a5FD0-0x1403a6678]  每个 API 一个 JMP thunk,单点引用:
  CreateMutexW←0x1403a6678 / Shell_NotifyIconW←0x1403a64f0 /
  RegisterRawInputDevices←0x1403a60a8 / GetCursorPos←0x1403a6258 /
  GetRawInputData←0x1403a61e0 / SetWindowLongPtrW←0x1403a6000 /
  SendInput←0x1403a6070 / GetAsyncKeyState←0x1403a6280
  (调用方函数反编译见 fn_*.c,查询进行中)
```

其余原生函数定位结果(lea/立即数扫描,反编译产物在 `work/pretty/native/`):

| 簇 | 地址 | 说明 |
|---|---|---|
| 单实例+主窗创建 | `0x14002c684`(`mutex_create.c`,8KB) | CreateMutexW→FindWindowW(40 次重试)→AllowSetForegroundWindow;主窗 ex-style 0x080800A0,GWL_STYLE→0x90000000 |
| 托盘菜单构建 | `0x1401a2751-0x1401a2a9f`(`tray_menu.c`,83KB) | 7 菜单项全部定位(显示/隐藏桌宠、设置、切换暂停/恢复、切换隐私模式、切换完全穿透、重置桌宠位置、退出) |
| pet-action 事件 | `0x14002f166` | "pet-action" 引用(隐藏/显示通知) |
| 命令分发区 | `0x14019a690-0x14019b098` | get_state/begin_drag/get_settings_state/set_hit_regions 的名字引用;`set_hit_regions` handler 反编译 186KB(纯几何命中计算,无 Win32 调用——样式切换在别处) |
| 命令名立即数比较 | `0x14019940f / 0x140199469 / 0x140199770` | "update_s+ettings"/"set_hit_r+egions"+"download+_update"/"cancel_u+pdate" — Rust 把短命令名编译为立即数 |
| 更新器 | `0x1400ecc-0x1400f34` | URL 构造(双源)、`.sig?t=` 签名拉取(0x1400f345b)、下载进度/错误链 |
| 设置持久化 | settings.json @0x1403F62C8 | handler 反编译进行中 |
| 窗口样式切换候选 | `0x14032872c/0x140329a88`(与 GetAsyncKeyState@0x14032875a 同簇) | 待反编译确认(疑似穿透切换) |

**清单/签名字段名**(.rdata,`src/update.rs` 证实):`sha256 / current / available / notes / downloaded / total / assets`。
