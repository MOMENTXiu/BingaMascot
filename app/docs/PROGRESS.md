# PROGRESS — 工程进度台账

> 更新:2026-11-29(v0.1.0 交付;M6 正式小猪模型;M7 原版双猫复刻+交接动画落地)

## 当前阶段:✅ M1–M5 + M6 + M7(原版双猫复刻)完成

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

## 交付产物(SHA256)

| 文件 | SHA256 |
|---|---|
| `src-tauri/target/release/rea-clack-pet.exe`(2026-11-29 重打包,含 M6/M7 前端) | `e8147015ca0fa453a901cb04ae62a7d952051fe4243fb0b4de38b44b076459bb` |
| `src-tauri/target/release/bundle/nsis/REA Clack Pet_0.1.0_x64-setup.exe`(重打包) | `e79945baa8b603cb511d2a4775d9edb2fe1e134d6c25a355d29ac4fff79dd2b1` |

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



