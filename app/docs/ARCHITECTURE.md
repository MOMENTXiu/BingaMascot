# ARCHITECTURE — REA Clack Pet 应用架构

## 1. 总览

```
┌─ rea-clack-pet.exe(Tauri 2 / Rust)────────────────────────────┐
│  主线程: tao 事件循环                                           │
│  ├─ main 窗口 WebView(564×480 透明置顶):index.html            │
│  │    main.ts → PetApp                                          │
│  │      ├─ Renderer(Canvas 2D,五子渲染器)                      │
│  │      ├─ PoseEngine(弹簧物理姿态求解)                        │
│  │      └─ SoundEngine(Web Audio 程序化音效)                    │
│  ├─ settings 窗口 WebView(640×720):settings.html              │
│  │    settings/main.ts → SettingsPanel                          │
│  ├─ input 服务(可选,须 inputSyncEnabled=true)                 │
│  │    钩子线程(LL 键盘/鼠标)→ 共享态 → 发射线程(33ms tick)   │
│  ├─ clickthrough watcher(33ms 光标命中 → 窗口穿透切换)          │
│  ├─ 托盘(tray-icon):7 项菜单                                   │
│  └─ 单实例插件:二次启动 → 显示主窗 + 打开设置                    │
└──────────────────────────────────────────────────────────────────┘
```

## 2. 模块职责(TS)

| 模块 | 文件 | 职责 |
|---|---|---|
| core | src/core/app.ts | 装配、rAF 循环(60/24fps)、命中区域节流上报、拖动、穿透恢复按钮 |
| input | src/input/providers.ts | InputProvider 接口;Browser(页面级)/Mock(脚本化)实现;Desktop 通道由 ipc pet-input 承载 |
| animation | src/animation/pose.ts | Pose 数据契约(与角色渲染器解耦) |
| animation | src/animation/engine.ts | PoseEngine:弹簧/姿态/入睡/眨眼/隐私拍打 |
| renderer | src/renderer/*.ts | Renderer(变换编排)+ Character(可替换)/Keyboard/Mouse/Shadow/Effects |
| scene | src/scene/layout.ts | 逆向实测布局常量、键位表、透视投影 |
| services | src/services/ipc.ts | IPC 桥(native/preview 双实现) |
| services | src/services/sound.ts | 程序化音效 |
| settings | src/settings/* | 默认值/合并校验(前端侧)+ 设置面板 |
| types | src/types/protocol.ts | IPC 协议类型(与 Rust settings.rs 对应) |

## 3. 模块职责(Rust)

| 模块 | 文件 | 职责 |
|---|---|---|
| settings | src/settings.rs | Settings 模型、合并校验、持久化(原子写/损坏恢复/版本) |
| commands | src/commands.rs | get_state/get_settings_state/update_settings/quit_app/open_settings |
| state | src/state.rs | SharedState(设置)+ HitRegionsState |
| tray | src/tray.rs | 托盘菜单与事件 |
| windowctl | src/windowctl.rs | 拖动/重置位置/尺寸校准/命中区域/穿透 watcher/设置应用 |
| settings_window | src/settings_window.rs | 设置窗口生命周期(预创建隐藏) |
| input | src/input.rs | 全局键鼠同步(授权门控):LL 钩子、注入过滤、密码框检测、扫描码映射、帧发射 |

## 4. 数据流

### 输入同步(仅授权后)

```
LL 钩子回调(INJECTED 过滤,密码框丢弃)
  → SHARED(Mutex<pulses/keys/buttons>)
  → 发射线程 33ms:GetCursorPos(窗口相对逻辑坐标)+ 密码框检测(500ms)
  → seq 递增,变更签名去重 → emit "pet-input"
  → 前端 engine.receive → update(dt) → Renderer.draw
```

### 设置流

```
设置面板/托盘 → update_settings(patch)
  → Rust 合并校验(sanitize/钳制) → 原子写 settings.json
  → emit pet-settings(双窗)
  → apply_settings:置顶/穿透/输入授权联动
  → emit panel-status(设置窗徽章)
```

## 5. 隐私边界(设计约束)

1. 全局输入同步**默认关闭**,需用户在设置中显式开启;
2. 开启后仅处理活动状态(按住集合/按下沿/光标),全部内存态,进程退出即消失;
3. 注入事件(合成输入)被 LLKHF/LLMHF_INJECTED 过滤——已实测;
4. 聚焦密码框(ES_PASSWORD 的 Edit)时键盘事件在钩子内丢弃——已对齐逆向;
5. 暂停/隐私模式帧内清空键位细节;隐私模式前端仅渲染匿名拍打;
6. 不落盘、不上传、无网络请求(除 WebView2 运行时自身行为)。

## 6. 关键参数(逆向基线)

见 src/animation/engine.ts 顶部常量与 docs/ANIMATION 源文档
(ANIMATION_ENGINE.md §4.3):弹簧 330/29(快 3600/112)、子步 1/120s、
就绪 440ms、抓握 450ms/120ms、入睡 25s、眨眼 [4.1,5.7,3.3]/0.29s、
气泡 800/1150ms、60/24fps。
