# PROGRESS — 工程进度台账

> 更新:2026-11-29(**v1.0.0 正式发布**,已推送 GitHub)

## v1.0.0 发布摘要

原版 Clack-Clack 桌宠的独立复刻版(黑猫/暹罗猫,程序化 Canvas 渲染,无美术资源依赖),在 v0.1.0 骨架上完成 M6–M8 全部增量:

- **M7**:原版双猫 1:1 复刻(坐姿渲染 + 10580ms 交接动画 + 对峙配音)
- **M8**:透视鼠标设备贴平面移植;光标追踪修复(headYaw/gaze 公式对齐原版、cursor 协议错位修复、emitter 常驻化光标不门控)
- **M8.2**:休眠中光标移动即唤醒(用户要求,偏离原版)
- **M8.2/8.3**:命中区域随尺寸缩放 + 透明边框 = 猫实际范围 + 30px(白名单常驻;穿透模式=仅恢复按钮可交互)

发布产物(SHA256):
- `REA Clack Pet_1.0.0_x64-setup.exe`:`5eedc46cac0e61ebbedd48ab7876484c92342b71a243eb29cc98ace63ec96f5a`
- `rea-clack-pet.exe`:`13e934f0bc4336078cd527767afd458fb98f527f3f9a1235149840b0335d231b`

质量门:tsc strict / 25 单测 / eslint / vite build 全绿;追踪/缩放/穿透行为经 CDP+Win32 双通道实测(见 M8.x 各节)。

## 当前阶段:✅ M1–M5 + M6 + M7 + M8(模型/追踪/边框)完成,v1.0.0 发布

| 阶段 | 状态 | 说明 |
|---|---|---|
| M0 环境准备 | ✅ | Rust 1.100.1 MSVC(便携)+ MSVC 14.43 + SDK 26100 + WebView2 158 + rsproxy/npmmirror |
| M1 工程骨架 | ✅ | Tauri 2 + Vite + TS strict;透明置顶窗;初始 EXE |
| M2 桌面集成 | ✅ | 托盘 7 项;单实例(实测);拖动;穿透 watcher;置顶/透明(截图) |
| M3 输入同步与动画 | ✅ | LL 双钩子(授权门控);注入过滤(实测 0 脉冲);密码框检测;PoseEngine;25 项单测 |
| M4 设置管理 | ✅ | settings.json 原子持久化;设置窗口;广播同步;程序化音效;重启恢复(实测) |
| M5 验收交付 | ✅ | 质量检查全绿;release EXE + NSIS 安装包;性能实测;9 份交付文档 |
| M6 正式小猪模型 | ✅(已被 M7 取代) | 分段矢量程序小猪;规格 ACTION_SET_SPEC.md;验收记录 §7.1 |
| M7 原版双猫复刻 | ✅ | **1:1 移植原版 Clack-Clack 双猫(黑猫/暹罗)渲染 + 完整交接动画**;详见 §M7 |

## M7 验收记录(2026-11-29,原版双猫复刻)

**范围**:黑猫 + 暹罗猫(handover.gif 中两只);虎斑"黄粽子"条纹族未移植(选择该品种回落暹罗猫)。

**移植件**(`src/renderer/cat/`,共 6 文件,均按逆向 index 行号逐函数移植):
- `palette.ts` 品种色板 Dt(909)、`shared.ts` 数学与命中(Mt/kt/_e/Jt/Yt/Ot/Gn/ie/N/tn/W/色混合)、
  `sitting.ts` 坐姿(ts 尾/en 身/nn 头/es 眼/sn+ns+rn 臂/Ms 控制点/jt 爪标记)、
  `handover.ts` 交接(Tt 时间线/Le 生成器/os 控制器/an 混合/Lt 步态/ln+ot+z+Be+nt+xs+gs+bs 四足体/ms 命中)、
  `duelVoice.ts` 对峙配音 Ss(WebAudio 精确调度,duel.wav 已入 public/assets/)
- `character.ts` 重写为编排层:Back(尾+身)/Front(双臂+头)两相渲染(对齐原版 Ts.draw z 序),品种切换统一入口

**接线**:设置协议 breed/handoverAnimation/duelVoice 字段早已预留(M4),applySettings 触发(条件对齐原版 It:2170);预览页新增"换只猫(交接动画)"按钮;__reaDebug 扩展 selectBreed/debugHandover。

| # | 验收项 | 结果 | 证据(work/evidence/cat-model-20261129/) |
|---|---|---|---|
| B1 | typecheck/test/lint/build | PASS | tsc 干净、25/25、eslint 0、build 420ms(main.js 62KB) |
| B2 | 坐姿猫渲染 | PASS | cat-idle-black/siamese.png:黑猫(墨黑+黄绿竖瞳)/暹罗(奶油+深棕重点+蓝眼)与原版一致 |
| B3 | CLACK 键序复刻(猫对猫) | PASS | cat-clack-compare.png:12 相位并排,键序/气泡(含"空格")/双爪交替/前倾/回正逐项对齐 typing.gif |
| B4 | 交接 11 相位冻结对比 | PASS | handover-compare.png:approach→brace→duel(顶额)→turn→exit→walk→sit 全相位与 handover.gif 同构 |
| B5 | 交接 live 播放 | PASS | live2-f*.png 高频采样:1.1s 入场/2.2s 对峙/3.4s 前倾/5.1s 顶额,相位随时钟推进 |
| B6 | 稳态 | PASS | check-steady-after.png:播毕单猫落座(chosen 品种),无残影 |

**已知边界**:对峙配音需用户手势后 AudioContext 才可出声(浏览器策略,与原版同);live 长间隔采样曾见画布快照陈旧(后台 rAF 暂停工件,非动画缺陷,高频复测排除);虎斑品种回落;原生端到端与穿透白名单点击实测仍需测试机/VM。

## M8 验收记录(2026-11-29,鼠标平面化 + 光标追踪修复)

**修复 A(鼠标贴平面)**:`mouse.ts` 重写为原版 Zn 逐函数移植(index:796-830)——`mousePlanePoint`(Wn 逆投影,layout.ts 新增)取键盘平面锚点,12 轮廓点带高度(顶 10-11/腰 8/底 3)经 `projectKeyPoint` 透视;左右键分片(按下/135ms flash 黄绿)、滚轮 atan2 转法线 + flash 金色、底裙渐变。**原生截图确认设备贴平面**(native-track-2-full.png)。

**修复 B(光标追踪/侧倾)**,三处根因:
1. `engine.ts` 公式移植失真:headYaw 丢 `-231-headLean` 偏移(方向反)、gaze 括号错位恒饱和 → 逐字符对齐原版 index:678-690;
2. **双写互擦**:app.ts 演示循环在脉冲帧恒发光标哨兵,擦掉 native 光标状态 → `FrameInput.cursor` 改可选语义(省略=不触碰),原生模式禁用演示注入(Rust 帧唯一写者);
3. Rust emitter 改**常驻**(lib.rs 启动即拉起),光标轮询不受 inputSyncEnabled 门控(仅内存态零上传),键/钮/脉冲仍按授权门控 —— 新装机默认态也有鼠标追踪。

**验收**:
- 数值(真实指针事件全管线,preview):yaw +0.27↔−0.30 随光标左右、pitch 俯视鼠标 0.21、gaze ±5、**trunk 满倾向 −83.2(理论 −83)**、reach 抓握 1 — track-f*.png;
- mouse.gif 对比:mouse-tracking-compare.png 四相位(静坐/到盒/握持/跟随)姿态同构;
- 质量门:cargo check 零警告 / tsc / 25 tests / eslint / vite build 全绿;
- 原生重打包:EXE SHA256 `99e0098f…8d72cf33`、NSIS `d7dc1935…36a4eb2d`(Rust 改动后含 M8 前端)。

**已知边界**:原生自动化捕捉受 **WebView2 遮挡节流**干扰(被前台窗口覆盖时 rAF/合成暂停,画布冻结)——追踪的最终视觉确认需用户在真实桌面移动鼠标或测试机/VM → 原生视觉域 **UNVERIFIED**;预览管线(同引擎同渲染)已充分验证。副作用发现:背景标签 rAF 节流会让自动化截图取到陈旧画布,验收需保持面板前台。

## 交付产物(SHA256)

| 文件 | SHA256 |
|---|---|
| `src-tauri/target/release/rea-clack-pet.exe`(2026-11-29 **v0.1.1** 终版,含 M8 全部修复 + cursor 协议修复) | `e94d585f93e155877761d1ff35af44f53e719fe6a6f258eb4b42516add5520f8` |
| `src-tauri/target/release/bundle/nsis/REA Clack Pet_0.1.1_x64-setup.exe` | `939705951f30fa1fb38ec9c44167dc52b5338997fdc5fd4d3e31954db4cf6396` |

版本号已提升 0.1.0 → **0.1.1**(tauri.conf/package.json/APP_VERSION 同步)。

## M8.1 追踪失效根因与修复(2026-11-29 深查)

**用户反馈**:原生 EXE 猫不追踪,浏览器版正常。CDP(WebView2 `--remote-debugging-port`)深查定位两个叠加根因:

1. **cursor 协议错位(真正的杀手,M3 起即存在)**:Rust `InputFrame.cursor: [f64;2]` 序列化为**数组** `[x,y]`,前端 `PetInputFrame.cursor` 契约是**对象** `{x,y}` → `f.cursor.x` 恒 undefined → cursorWorld=NaN → `sampleMouse` 判非有限数 → `mouseSample` 恒 null → 头/眼/躯干全不追踪。**修复**:Rust 侧改 `CursorPos {x,y}` 结构(serde 对象),与协议及 empty_frame_json 的既有对象形态一致。
2. **paused=true 误持久化**:自动化测试的合成点击落到了设置面板暂停开关(或其附近)并写入 settings.json → 引擎 `settings.paused=true` → `sampleMouse` 第一行短路。已复原 paused=false,并确认该点击痕迹与单实例竞态相关(settings 窗口曾被意外打开)。

**CDP 活体验证**(真实光标 SetCursorPos + 引擎直读):
- 光标右下 (1300,750) → mouseSample (831,465)、**yaw=+0.434 / pitch=+0.223 / gaze=+7.0 / trunk=−29.6**;
- 光标到鼠标盒 (895,684) → mouseSample **(89,345) 精确落盒**、**yaw=−0.305 / gaze=−4.8**;
- 帧流随 sig 变化正常(seq 推进),paused=false,无 NaN。

**边界说明**:原生合成按键(mouse_event)会被 M3 注入过滤器正确丢弃 → 原生 Grip/侧倾满值无法用合成按键触发(设计如此);该路径已由预览管线(engine+renderer 同码)验证,按键传输由 v0.1.0 端到端测试覆盖。诊断用的窗口标题探针已移除(验证后剥离)。

**验证工具沉淀**:`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9333` + `work/cdp-probe.cjs`(Node+ws)可直查原生 webview 内部引擎状态 —— 后续原生调试的标准手段。

## M8.2 休眠唤醒 + 命中区域缩放(2026-11-29)

**修复①(休眠唤醒,用户要求的有意偏离)**:原版 `lastActionMs` 仅由按键/脉冲更新 → 休眠中拖动鼠标不会唤醒(原版行为一致)。按用户要求改为**光标移动即唤醒**:`sampleMouse` 在位移发生时更新 `lastActionMs`(engine.ts,注释标明偏离)。静止光标不唤醒;任何移动(含抚摸式掠过)唤醒。

**修复②(命中区域随缩放,原版 On 同款)**:`renderer.hitRegions()` 此前上报**场景世界坐标**,原生 watcher 直接当窗口逻辑坐标用 —— 默认 scale=1.0 时 k=0.84·1.0 恰好… 实为恒等差(锚点平移量 0)侥幸可用,scale≠1 时区域错位且不随尺寸变。修复:角色/键盘/鼠标设备区域发送前经 `×(用户缩放×0.84)` 换算到窗口逻辑(泛型 toWindow 保 kind);**补齐原版有的虚拟鼠标设备 40×41 区域**;恢复按钮(窗口逻辑)不转换。

**CDP 原生验证**(隔离测试,先关输入同步排除真实帧):
- V1 唤醒:`asleepBefore=true → 光标移动 → awakeAfterMove=true`;
- V2 缩放:三档 scale 下头区域宽度严格 = 世界宽×k —— 0.65→63.3 / 1.0→97.4 / 1.4→136.4,位置含实时姿态偏移(绘制同源);
- 质量门全绿(tsc / 25 tests / eslint)。

## M8.3 透明边框 = 猫实际范围 + 30px(2026-11-29,白名单常驻)

**用户反馈**:最小/最大尺寸下"透明边框"一样大。定位:用户看到的边框是 **564×480 窗口本身的交互区**——穿透白名单仅在 clickThrough=true 时生效,普通模式全窗拦截(与缩放无关);M8.2 的命中区域缩放修复只在穿透模式可见。

**修复**(用户规格:边框 = 猫实际范围 + 30px):
1. **Rust watcher 白名单常驻**(windowctl.rs):去掉 clickThrough=false 旁路,33ms 轮询两种模式都按命中区域动态切换。`clickThrough` 语义升级:**关**=标准模式(猫+30px/键盘/鼠标设备可交互,其余穿透);**开**=完全穿透(仅"恢复"按钮可交互——比原设计更彻底)。
2. **前端角色区域 +30px 外扩**(renderer.ts,窗口逻辑坐标,换算后):猫轮廓各椭圆区域 ±30px;键盘/鼠标设备/恢复按钮不加。

**验证**(全实测):
- CDP 数值:三档缩放角色区域宽 = 世界×k + 60 —— 0.65→**123.3** / 1.0→**157.4** / 1.4→**196.4**(随缩放变化 + 含 30px 边距)✓
- 行为级(事件计数):光标在**边框外**晃动 6 次 → WebView **0 个** pointermove(穿透 ✓);光标在**猫上**晃动 → **42 个**事件(可交互 ✓)。注:WS_EX_TRANSPARENT 样式位非 Tauri v2 的实现机制,行为级验证为准。
- 质量门全绿(tsc / 25 tests / eslint)。

**终版产物(v0.1.1,含 M8+M8.1+M8.2+M8.3)**:EXE SHA256 `155a6bc125bc6db5828f1c9d4b1352b151645dd33c16fd4bc1731ca5a7b508a6`,NSIS `6ef033d2cad3b705bb15a0c886868f21fe33423ded62b71c19e7fe82fdfd748e`。

重打包实测记录(2026-11-29):`npm run tauri build` 全程通过(vite 493ms / cargo release 2m10s / NSIS 预置生效无超时);EXE 4.10MB(brotli 内嵌资产,`assets/duel.wav` 在注册表确认),安装包 1.69MiB;原生冒烟——release EXE 启动,进程存活(PID 50996,内存 33MB 与基线一致),全屏截图确认黑猫坐姿渲染(native-smoke-desktop.png),未签名提示属预期。

## 关键实测记录

见 TEST_REPORT.md(15 项集成用例)与 PERFORMANCE_REPORT.md。
核心:输入同步端到端打通;注入过滤 0 脉冲;睡眠动画视觉确认;设置持久化+重启恢复;
单实例;活跃 CPU <1%,内存稳定 32MB;事件变更驱动无高频空转。

## 当前阻塞

无功能性阻塞。待外部条件项:安装/卸载与多显示器人工走查、穿透白名单点击实测、原生端到端回归(需测试机/VM)。

## 后续任务

1. 原生产物重打包(含 M6/M7 前端)+ 原生回归走查
2. 虎斑"黄粽子"条纹族(je/jn/Ze/re/Wt 渐变)补全
3. 更新检查(协议预留)
4. 空闲降帧优化(1fps)与主题跟随



