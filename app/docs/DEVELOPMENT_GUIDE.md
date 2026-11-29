# DEVELOPMENT_GUIDE — 开发指南

## 环境要求

| 组件 | 版本 | 说明 |
|---|---|---|
| Node.js | ≥20(开发用 24.22.3) | 便携版位于 `E:\rea-clack\work\node24\` |
| Rust | stable-msvc(开发用 1.100.1) | 便携版位于 `E:\rea-clack\work\rust\`(RUSTUP_HOME/CARGO_HOME 已定向) |
| MSVC Build Tools | 14.43(需 cl.exe/link.exe) | 本机:D:\visual\IDE |
| Windows SDK | 10.0.22621+ | |
| WebView2 Runtime | 永近新版 | Win11 内置;打包用 downloadBootstrapper |
| crates 镜像 | rsproxy.cn | 已配置于 work/rust/cargo/config.toml |
| npm 镜像 | npmmirror | app/.npmrc |

## 环境激活

```bash
source E:/rea-clack/work/env.sh   # PATH/RUSTUP_HOME/CARGO_HOME/镜像
```

## 常用命令(app/ 目录)

```powershell
npm install        # 安装前端依赖
npm run dev        # 仅前端(vite, http://localhost:1420)
npm run tauri dev  # 完整桌面开发(vite + cargo run;窗口实时热更)
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm test           # vitest(PoseEngine/布局/设置合并)
npm run build      # tsc + vite build → dist/
npm run tauri build# release EXE + NSIS 安装包
```

Rust 侧(src-tauri/):

```powershell
cargo fmt --check
cargo check
cargo clippy   # 零警告基线
cargo test     # settings 模型测试
```

## 调试技巧

1. **CDP 远程调试**(推荐,主窗 focusable=false 无法用 F12):
   ```bash
   WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS="--remote-debugging-port=9223" ./rea-clack-pet.exe
   curl http://127.0.0.1:9223/json/list   # 找 page 目标,WebSocket 连接后 Runtime.evaluate
   ```
2. **页面内调用 Rust 命令**(CDP console):
   ```js
   await window.__TAURI_INTERNALS__.invoke('get_state')
   ```
3. **窗口截图**(无需聚焦,适配 NOACTIVATE 窗口):
   PowerShell PrintWindow(PW_RENDERFULLCONTENT),脚本见 work/capture_window2.ps1。
4. **真实输入注入会被过滤**:钩子按设计忽略 `*_INJECTED` 事件;手工测试需真实键鼠。

## 代码约定

- TS strict 全开;禁止 `any`(协议边界用 unknown + 校验);
- 协议字段改动必须**双侧同步**:src/types/protocol.ts ↔ src-tauri/src/settings.rs(两侧均有测试锁定);
- 角色渲染仅通过 Pose 契约(见 MODEL_INTEGRATION_SPEC.md);
- clippy 零警告为基线;提交前跑 `npm run lint && npm test && cargo clippy`。

## 目录速查

见 docs/ARCHITECTURE.md §2/§3。
