# REA Clack Pet

独立重建的键鼠同步桌面宠物(Windows x64,v0.1.0)。基于逆向分析规格
(`../reverse-analysis/`)从零实现,不含原版任何代码或美术资源。

## 快速开始

```powershell
cd E:\rea-clack\app
source E:/rea-clack/work/env.sh   # 便携工具链(node/rust/镜像)
npm install
npm run tauri dev                 # 桌面开发模式
# 或
npm run dev                       # 仅浏览器预览(http://localhost:1420)
```

构建发布产物见 docs/BUILD_GUIDE.md。

## 特性(v0.1.0)

- 透明置顶桌宠窗 + 程序化几何占位小猪(可替换,见 docs/MODEL_INTEGRATION_SPEC.md)
- 虚拟键盘/鼠标活动跟随、按键气泡、入睡、眨眼、呼吸、弹簧物理
- 全局键鼠同步(**默认关闭,设置中主动开启**;注入事件过滤;密码框自动静默)
- 隐私模式(匿名活动动画)/ 暂停同步 / 鼠标穿透 + 恢复按钮
- 系统托盘、单实例、设置窗口(JSON 持久化,损坏自愈)
- 程序化音效(Web Audio 合成,无外部音频资源)

## 隐私

不记录按键历史、不读取输入文本/剪贴板、不上传任何数据、无网络请求。
全局同步由用户主动授权,可随时暂停或关闭。

## 文档

docs/:ARCHITECTURE / DEVELOPMENT_GUIDE / BUILD_GUIDE / TEST_REPORT /
PERFORMANCE_REPORT / IMPLEMENTATION_MATRIX / KNOWN_ISSUES /
MODEL_INTEGRATION_SPEC / RELEASE_NOTES / PROGRESS
