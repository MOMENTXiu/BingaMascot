# RECONSTRUCTION_PLAN — 独立重建技术规格

> 目标:不复制源码,基于本分析独立实现 Clack Clack 核心功能。
> 状态:全规格已建立;签名协议与捕获行为已反编译+实测证实;仅少量实现自由项(线程拓扑/互斥量名)由实现者自定。

## 0. 重建范围与里程碑

| 阶段 | 交付 | 依赖 |
|---|---|---|
| M1 悬浮窗骨架 | Rust shell + 透明置顶无边框窗 + WebView2 + 自定义协议资产服务 | §1 §2 |
| M2 输入同步 | 全局键鼠捕获 → pet-input 帧 → 前端消费 | §3 |
| M3 动画引擎 | Canvas 程序化猫 + 虚拟键盘/鼠标 + 物理爪 | §4 |
| M4 托盘与设置 | 托盘菜单、settings.json、双窗同步 | §5 |
| M5 换猫交接 | 10.58s 编排 + 3s 猫叫调度 | §4.5 |
| M6 更新器 | 清单拉取 + Ed25519 + SHA256 + 下载管理 | §6 |
| M7 打磨 | 隐私模式、穿透、DPI、自愈 | §7 |

技术选型(独立实现):任意 Rust + Tauri/wry/tao 等价栈,或 WebView2 原生宿主;本规格与具体框架解耦,协议自包含。

## 1. 进程结构规格

- 单进程 GUI;主线程跑 Win32 消息循环;
- 全局输入钩子安装于专用线程(消息循环驱动),聚合并以 `emit_to` 投递 ⏳(照抄帧协议即可,线程拓扑自定);
- WebView2:两个 WebView(main/settings);main 关闭节流(`backgroundThrottling=disabled` 等价:CoreWebView2 `IsVisible=false` 仍渲染 / 自定义策略);
- 单实例:命名互斥量 `CreateMutexW`,已存在即退出(名字自定,避免冲突)。

## 2. 窗口规格(全部为已验证事实值)

```
main:     564×480 逻辑像素;transparent;decoration-less;no shadow;
          topmost(可设置切换);skip-taskbar;no-activate(focusable=false);
          background #00000000;DPI:运行时声明 PerMonitorV2 ⏳(manifest 未声明,tao 运行时设置)
settings: 自绘标题栏(drag-region),Escape 关闭;尺寸自适应内容(建议 720×640)
```

- 拖动:WebView 左键(非 Ctrl)位移 >5px → 调用系统级窗口拖动(`WM_NCLBUTTONDOWN+HTCAPTION` 或 SetWindowPos 循环);
- 视口失配自愈:前端检测 innerW/H ≠ 564×480(±2)→ 请求 Rust 以物理像素 `round(564*dpr)×round(480*dpr)` 重设,重试 2 次;仍失败显示诊断横幅(已验证行为)。

## 3. 输入协议规格(可直接实现)

### 3.1 帧格式(JSON)

```ts
{ seq: int↑, keys: Code[], buttons: Btn[], cursor: {x,y} | {x:-10000,y:-10000},
  pulses: [{id: int↑, code: string, atMs: int}], privacy: bool,
  systemPrivacy: bool, typingActive: bool, paused: bool, permissions: {...} }
```

- `code`:浏览器 KeyboardEvent.code 同名(`KeyA/Digit1/ShiftLeft/Space/Enter/Escape/ArrowDown…`);鼠标 `MouseLeft/MouseMiddle/MouseRight/WheelUp/WheelDown`;
- `pulses` 只含按下沿;`atMs` 为事件毫秒时间戳(音效调度依赖 ≤200ms 新鲜度);
- 推送节奏:输入变化即推;`seq` 保证有序;cursor 用物理屏幕像素。

### 3.2 捕获实现要点

- WH_KEYBOARD_LL / WH_MOUSE_LL(已证实,含 LLKHF/LLMHF_INJECTED 过滤与 Set-1 扫描码→code 映射,见 KEYBOARD_MOUSE §1);
- vk→code 映射表:浏览器 DOM Level 3 布局无关映射(MapVirtualKeyExW(…, MAPVK_VSC_TO_VK_EX)+ 布局查询 ToUnicodeEx 辅助;或内嵌 US 布局静态表 + Shift 区分);
- 低完整性/提权进程可能拒收事件——无需特殊处理,丢失即跳过(桌面宠场景可接受);
- 键盘钩子超时:LL 钩子回调必须快速返回(<系统 LowLevelHooksTimeout),重 IO 移至聚合线程。

## 4. 动画引擎规格(完备,全部数值已验证)

### 4.1 场景常量

| 量 | 值 |
|---|---|
| 画布(逻辑) | 564×480;世界锚 (230,405);渲染变换 translate(anchor)·scale(scale×0.84)·translate(-230,-405) |
| 透视 | 灭点 y=340;视距 520;纵深压缩 0.68;抬升量 n=8(键盘面)/11.8(键顶) |
| 键盘板 | x118 y331 w276 h72,5 行×12px;键帽 inset 6px |
| 键色 | 常规面 #faf8f1/侧 #d3cdbf/前 #b7b0a4;Esc/Enter #f6bf60 系;按下 #d8ea82 系 |
| 爪静止位 | L(209,322) R(250,323);鼠标 K 盒 x73..106 y329..361 |

### 4.2 猫绘制(程序化,参数即可复刻)

- 三品种调色板 + tabby(虎斑条纹族)/point(暹罗重点渐变)变体;
- 头部:3D 投影(headYaw/headPitch 旋转)+ 耳朵贝塞尔(每侧 9 控制点)+ 胡须二次曲线×3×2 + 眼(gaze 椭圆瞳 + 眼睑开合度)+ 鼻/嘴;
- 身体:14 锚点贝塞尔轮廓三态(seated/walking/braced)线性插值;四足步态相位差 π;
- 呼吸/尾/耳微动/眨眼:正弦相位驱动(参数见 ANIMATION_ENGINE §4.5)。

### 4.3 物理参数(照抄即可复刻手感)

```
爪弹簧: k=330 c=29(普通) / k=3600 c=112(reducedMotion 快速), 子步 1/120s
鼠标:   target += delta×0.16, 指数平滑 1-exp(-24dt);grip 保持 450ms
姿态追踪: keyboardReady λ=14/5; trunk λ=7.4; headLean λ=14; gaze λ=13; turn λ=6; mouseReach λ=18; eyes λ=32
按键后: readyUntil+440ms; keycap flash 120ms(500ms 后清除); keyDirection=(x̄-235)/115
入睡: 25s 无交互; 抚摸: 猫身上位移 petting+=d×0.014, 衰减 0.6/s
```

### 4.4 帧调度

rAF;活跃/交接 60fps,静止 24fps;隐藏时停渲染但保留 `backgroundThrottling=disabled`。

### 4.5 交接编排(10,580ms 时间线)

```
阶段(ms): 0 approach | 1550 brace | 2420 duel(+猫叫起) | 5420 | 6000 turn | 7920 exit | 8150 watch | 9250 walk | 10200 sit | 10580 end
访问猫 x: leftEdge-140 →54→ 115+lead → 231(三段 smoothstep)
老猫  x: 231 →(duelEnd 起转身 heading -1→1)→ rightEdge+136(u²/0.32 缓入)
对峙 lean: 1.55·smoothstep(duel 前 16%) + 0.3·sin(4πt)
猫叫: 48kHz 立体声 16bit 3.000s, WebAudio source.start(duelStart 时刻调度)
```

### 4.6 音效规格

| 文件 | 参数 | 触发 |
|---|---|---|
| duel | 48kHz/立体声/16bit/3.0s | 交接 braceEnd |
| mx-clear / mx-blue | 44.1kHz/单声道/16bit/0.12s | 键盘按下沿(非 Wheel) |
| crisp / g502 | 44.1kHz/单声道/16bit/0.18s | 鼠标按下沿 |

播放条件:窗口可见、非隐私/暂停/系统隐私、延迟≤200ms、音量 gain=vol/100。

## 5. 托盘/设置规格

- 托盘菜单(7 项,文案见 WINDOW_SYSTEM §4);图标:程序化猫头或嵌入 PNG;
- Settings JSON 17 字段(默认值见 ARCHITECTURE §3.3);存储 `<config_dir>/settings.json`;变更→合并→全窗广播(`pet-settings`);
- 主窗 aria/status 文案与状态徽章语义(已连接/连接中/待授权/预览)照 ARCHITECTURE §3.1。

## 6. 更新器规格

```
清单: Gitee raw(主)→ GitHub raw(备),超时 10s
字段: {version, published, notes, assets:{<platform>:{file,sha256,size}}}
验证链(顺序照抄错误文案管线,签名协议已端到端实测):
  1) TLS(reqwest+rustls 等价) → 2) JSON 解析 → 3) 体积上限检查
  4) semver 比较 → 5) 平台资产存在 → 6) [Ed25519] 验证清单签名
     (签名 = 64B 裸 Ed25519 over 清单原始字节;清单拉取为 <url>.json 与
      <url>.json.sig?t=<cache-buster> 两次请求;公钥 32B 内置 base64 常量,
      加载三查:长度/有效性/损坏 —— 官方公钥
      khDm1TiyNrxVZXTKAB2t4OpQctDpG0W/xs9xMAMDRog= 已实测验签通过)
  7) 下载流式写盘(rfd 保存路径) → 8) size 比对 → 9) SHA256 比对
  失败任何一步:删除半成品 + 明确中文错误文案(见 SETTINGS_AND_UPDATE §5.3)
完成: reveal in explorer;用户手动运行安装包;安装器负责关闭运行中实例
```

⚠️ 重建时必须生成**自己的**签名密钥对(不得复用原作者公钥/私钥语义),清单+签名发布流程自持。

## 7. 隐私/穿透/DPI 规格

- 隐私模式:Rust 停发键位细节(keys/pulses 清空),前端双爪拍 + 闭眼;typingActive 判定 400ms 窗口(预览版行为;原生判定沿用同一时序即可);
- 穿透:主窗常驻 WS_EX_TRANSPARENT|WS_EX_LAYERED,命中区域白名单驱动光标路径上的置/清(猫身/键盘/恢复按钮,见 KEYBOARD_MOUSE §8.1);
- DPI:PMv2 运行时声明;窗口重设用物理像素;渲染 devicePixelRatio 上限 2.5。

## 8. 验收清单(映射动态验证矩阵)

K1-K3 键盘行为 / M1-M3 鼠标 / C1 穿透 / P1 隐私 / U1-U5 更新(见 KEYBOARD_MOUSE §9, SETTINGS §5.5)。验收基线:与官方 0.2.32 并排目测逐帧对比 + 协议录制帧对比。
