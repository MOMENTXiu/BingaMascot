# REA-Clack — Clack-Clack 逆向分析

使用 REA 6.10.1(Ghidra 12.2 引擎)对 **Clack-Clack v0.2.32 Windows x64** 进行的系统性逆向分析成果。

目标应用:https://github.com/Chingyim/Clack-Clack
(键鼠同步桌面宠物:Canvas 2D 程序化绘制的猫,实时跟随键盘/鼠标,带换猫交接动画)

## 目录结构

```
reverse-analysis/          10 份分析文档(最终成果)
  PROJECT_OVERVIEW.md      项目总览与关键常量
  TECHNOLOGY_STACK.md      技术栈判定(Tauri 2.12.7 + WebView2 + Rust)与排除证据
  ARCHITECTURE.md          IPC 协议全集(16 命令 / 5 事件 / 17 字段设置 schema)
  KEYBOARD_MOUSE_ANALYSIS.md  键鼠捕获全链路 + 受控实验矩阵
  ANIMATION_ENGINE.md      动画引擎完整规格(状态机/物理参数/交接时间线)
  WINDOW_SYSTEM.md         窗口样式实测 / 单实例 / 托盘
  SETTINGS_AND_UPDATE.md   设置持久化 + 更新器完整管线
  CALL_GRAPH.md            前端调用图 + 原生地址图
  EVIDENCE.md              证据台账(事实/推断/未知三分)
  RECONSTRUCTION_PLAN.md   独立重建技术规格

artifacts/
  native/                  11 个关键函数的 Ghidra 反编译伪代码(.c)
  evidence/                REA Evidence 与离线扫描产物(JSON/YAML/TXT)
```

## 核心结论速览

| 主题 | 结论 |
|---|---|
| 技术栈 | Tauri 2.12.7 + wry 0.57.3 + tao 0.37.3,前端为 Vite 产物原生 JS(Canvas 2D 程序化绘制,无图片资源),应用标识 `dev.mossling.companion`,内部代号 **mossling** |
| 键盘捕获 | `SetWindowsHookExW(0x0D/WH_KEYBOARD_LL)` @0x14012adb4,回调 0x14012afa4:Set-1 扫描码→W3C KeyboardEvent.code 映射,`LLKHF_INJECTED` 过滤 |
| 鼠标捕获 | `WH_MOUSE_LL` 回调 0x14012b632(仅按键/滚轮)+ Raw Input `RIDEV_INPUTSINK`(usUsagePage=1/usUsage=2,非前台也收 WM_INPUT) |
| 隐私保护 | `systemPrivacy` = 前台焦点控件类名 `"edit"` + `ES_PASSWORD(0x20)`(密码框检测);激活时键盘事件全弃 |
| 点击穿透 | 主窗常驻 `WS_EX_TRANSPARENT\|WS_EX_LAYERED\|WS_EX_TOOLWINDOW\|WS_EX_NOACTIVATE`(ex=0x080800A0);前端 `set_hit_regions` 上报猫身/键盘/恢复按钮区域驱动切换 |
| 单实例 | `CreateMutexW` + `FindWindowW`(40 次重试)+ `AllowSetForegroundWindow` 交接 |
| 更新签名 | 清单双源(Gitee 主/GitHub 备);签名 = `latest.json.sig?t=<cache-buster>` 拉 64B 裸 Ed25519;内置公钥 `khDm1TiyNrxVZXTKAB2t4OpQctDpG0W/xs9xMAMDRog=`(@0x140475d52)——**已对双源 latest.json 实测验签通过** |
| 动画 | 纯 Canvas 2D 程序化绘制;交接时间线 10,580ms(对峙 3,000ms + 猫叫精确调度);活跃 60 / 空闲 24 FPS |

## 复现说明

- 工具链:REA 6.10.1 CLI(`rea-agents` npm 包)+ Ghidra 12.2(需 JDK 25)+ 7-Zip 26.04(NSIS 提取)
- 安装包 SHA256 与官方 `latest.json` 一致:`144660669b7eb09a278a0782d472b93c7f8ad31d526121a5d2d2e8473b629263`
- 嵌入前端资源可由 brotli 解压恢复(资源名字符串后紧跟 brotli 流,见 artifacts/evidence/lea_*.json 佐证的定位方法)
- 原始二进制未修改;超大产物(52MB JS 语义 Evidence、Ghidra 分析快照、应用二进制本身)不入库

## 限制说明

- 动态行为验证未执行:REA 运行时捕获仅支持 Linux 桌面,需隔离 Windows VM(实验矩阵见 KEYBOARD_MOUSE_ANALYSIS §9)
- 次要未知项(互斥量名、托盘图标来源、settings 落盘时机等)列于 EVIDENCE.md §H,均不影响重建规格
