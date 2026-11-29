# BUILD_GUIDE — 构建指南

## 前置条件

见 DEVELOPMENT_GUIDE.md「环境要求」;激活工具链:

```bash
source E:/rea-clack/work/env.sh
```

## 构建发布产物

```powershell
cd E:\rea-clack\app
npm install          # 首次
npm run tauri build
```

产物:

| 产物 | 路径 |
|---|---|
| 主程序 EXE(release,strip+lto) | `app/src-tauri/target/release/rea-clack-pet.exe` |
| NSIS 安装包 | `app/src-tauri/target/release/bundle/nsis/REA Clack Pet_0.1.0_x64-setup.exe` |
| WebView2 引导 | 安装包内置 downloadBootstrapper(缺运行时首次启动联网安装) |

## 慢网络注意事项(重要)

`tauri build` 的捆绑阶段会从 GitHub 下载 NSIS 工具(约 2.3MB)与
`nsis_tauri_utils.dll` 插件;直连超时会报 `timeout: global`。
预置方法(已在本机完成):

```
%LOCALAPPDATA%\tauri\NSIS\nsis-3.13.zip                     ← 官方 nsis zip
%LOCALAPPDATA%\tauri\NSIS\NSIS\                             ← 解压内容(makensis.exe 等)
%LOCALAPPDATA%\tauri\NSIS\NSIS\Plugins\x86-unicode\nsis_tauri_utils.dll
```

下载源(可走 gh-proxy):

- https://github.com/tauri-apps/binary-releases/releases/download/nsis-3.13/nsis-3.13.zip
- https://github.com/tauri-apps/nsis-tauri-utils/releases(取 x86-unicode dll)

## 安装包配置(app/src-tauri/tauri.conf.json)

- productName:REA Clack Pet;identifier:com.xmftaher.reaclackpet
- installMode:currentUser(免管理员,装到 %LOCALAPPDATA%\Programs)
- 语言:SimpChinese
- WebView2 缺失时自动下载引导安装
- **签名状态:未签名**(构建环境无代码签名证书;首次运行可能触发 SmartScreen 提示,属预期)

## 构建自检清单

- [x] `npm run build` 通过(tsc 严格 + vite)
- [x] `cargo clippy` 零警告
- [x] `cargo test` 通过(settings 模型)
- [x] release EXE 可直接运行(免安装验证:`target\release\rea-clack-pet.exe`)
- [x] NSIS 安装包生成
