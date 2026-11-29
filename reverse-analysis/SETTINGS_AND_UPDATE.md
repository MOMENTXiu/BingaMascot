# SETTINGS_AND_UPDATE — 配置与更新机制分析

> 状态:设置 schema/持久化语义/更新 UI 状态机/更新器签名协议全部还原;签名链已端到端实测验证。

## 1. 设置持久化(事实)

- **存储文件**:`settings.json`(字符串证据);路径:`%APPDATA%\dev.mossling.companion\settings.json`(identifier `dev.mossling.companion` 已从二进制字符串证实,对应 Tauri `app_config_dir`);
- **读写路径**:`get_state` / `get_settings_state` 返回完整对象;每次 UI 变更 `update_settings({patch})` → Rust 合并 → 返回归一化对象 → 前端整体覆盖(无本地缓存,设置窗口与主窗共享同一真值源);
- **广播**:任何变更后 Rust 侧 emit `pet-settings`(main 窗口 `It()` 重建姿态/交接,settings 窗口 `setSettings` 刷新 UI)——多窗口即时同步;
- **落盘时机**(变更即写 / 防抖 / 退出写,未反编译细化——非重建关键,任选其一);
- **字段**:见 ARCHITECTURE §3.3(17 项默认值);Rust 侧 serde 字段名部分可见(`keyboard…/mouseVol…/privacyM…/inputMon…`——注意 `inputMonitoring` 只出现在 permissions,不在 Settings);
- **预览版持久化**:浏览器环境用 `localStorage`(键 `clack-clack.preview.<field>`,品种专用键 `clack-clack.preview.breed`)。

## 2. 隐私模式(事实,语义)

- `privacyMode` 开启时:Rust 不再投递具体键位(`keys`/`pulses` 前端被清空;由抑制态逻辑保证),动画切换为"双爪轻拍 + 闭眼";`typingActive` 由 Rust 判定(⏳ 判定算法;浏览器预览实现 = 最近 keydown 后 400ms 窗口);
- **systemPrivacy**(系统级,✅ 反编译证实,见 KEYBOARD_MOUSE §7.1):检测算法 = `GetForegroundWindow` → `GetGUIThreadInfo(0).hwndFocus` → `GetClassNameW` 小写 == `"edit"` → `GetWindowLongPtrW(hwnd, GWL_STYLE) & ES_PASSWORD(0x20)`;即**前台焦点是 Win32 密码输入框**时暂停键盘反馈(前台为 NULL 时保守返回 true);状态翻转即时推送事件;
- 设置页明示:"键鼠状态只在本机内存中处理""不保存按键记录,不上传任何数据""除检查更新外应用不会发起任何网络请求"。

## 3. 暂停同步(事实)

- `paused` 开启 → 与隐私同路:输入帧全部抑制、爪子回静止位、状态栏文案"休息一下,小猫也在"(托盘菜单"切换暂停/恢复"同一切换);
- 音效/气泡同样被抑制(前端条件覆盖)。

## 4. 猫咪品种配置(事实)

- `breed ∈ {black, siamese, huangzongzi}`(默认 black);
- 切换即 `update_settings({breed})`;`handoverAnimation=true` 时播放 10.58s 交接动画,`duelVoice=true` 时在 braceEnd(+2420ms)播放 3s 猫叫;
- 换猫期间再次换猫:交接完成后链式补播(`os.frame` 超时分支)。

## 5. 更新流程(事实 + ⏳)

### 5.1 清单与源(事实,字符串)

```
清单:  https://gitee.com/chingyim/clack-clack/raw/master/latest.json   (主)
       https://raw.githubusercontent.com/Chingyim/Clack-Clack/main/latest.json (备)
下载:  https://gitee.com/chingyim/clack-clack/releases/download/<file>  (主)
       https://github.com/Chingyim/Clack-Clack/releases/download/<file> (备)
```

清单格式(仓库 `latest.json`,事实):

```json
{ "version": "0.2.32", "published": "2026-11-28", "notes": "…",
  "assets": { "windows-x64": { "file": "…-setup.exe", "sha256": "…", "size": 2564367 },
              "macos-arm64": { … } } }
```

伴随 `latest.json.sig`(64 字节裸 Ed25519 签名;minisign 风格但无注释头)。

### 5.2 UI 状态机(事实,设置面板"关于"页)

```
idle(当前版本 vX,按钮"检查更新",提示"最多等 10 秒")
 → checking(按钮禁用)              [check_update 命令]
    ├→ current  "已是最新版本"      {available:false}
    ├→ available {version, size, notes} 按钮"下载更新"   [download_update {file}]
    │    → downloading {percent}  ← update-progress{downloaded,total} 事件,按钮"取消" [cancel_update]
    │       ├→ done   "已下载,通过校验" 按钮"打开所在文件夹" [reveal_download {path}]
    │       └→ failed {message}
    └→ failed  {message} 按钮"重试"(+ 去网页下载 Gitee/GitHub 链接)
```

- 检查超时上限 10s(UI 文案"最多等 10 秒");失败文案兜底"网络不通,请稍后重试";
- done 文案:"安装程序会自动关闭正在运行的 Clack Clack,直接安装即可""macOS 若提示无法验证开发者,请右键 → 打开"——即**下载后手动安装**模式,无静默自更新;
- 下载目录:`rfd`(crate)保存对话框,"选择安装包保存位置"/"选择保存位置"文案 ⏳ 默认目录。

### 5.3 Rust 侧实现(反编译 + 错误文案,事实级)

**模块布局**:`src/update.rs`(panic 路径字符串证实)。清单 serde 字段名(.rdata 字符串证据):`sha256 / current / available / notes / downloaded / total / assets`(与前端契约一致)。

**签名获取(反编译证实,lea 引用 `0x1400f345b` → 字符串 `".sig?t="`)**:

```
签名 URL = <清单 URL> + ".sig" + "?t=<时间戳>"
例:https://gitee.com/chingyim/clack-clack/raw/master/latest.json.sig?t=...
```

即清单与其 Ed25519 签名**成对拉取**,`.sig` 请求带缓存穿透参数;下载基址构造(双源回退)位于 `0x1400eec2e` 与 `0x1400f30d1`("ClackClack/" 路径拼接、"http" 检查)。

**更新器代码簇**(lea 引用定位,`work/pretty/native/updater_*.c` 为反编译产物):
`0x1400ecca8 / 0x1400eeb42 / 0x1400eeb9f / 0x1400eef63(下载失败,服务器返回)/ 0x1400ef0d7 / 0x1400ef0f6 / 0x1400efb7d(update-progress+写入下载)/ 0x1400f00f6(无法保存下载的文件)`;命令 handler `download_update` 于 `0x1400edbed`。



字符串顺序给出精确校验链:

```
检查: 网络不通,无法获取更新信息 → 更新信息编码异常 → 读取更新信息失败
      → 无法初始化网络 → 更新信息格式不正确 → 更新信息体积异常
      → 更新信息里的版本号无效(semver) → 当前系统没有对应的安装包(平台资产匹配)
签名: 内置公钥损坏/无效/长度不对(常量加载三次校验)
      → 更新签名格式不正确 → 更新签名长度不正确
      → 更新信息未通过签名校验,已停止(ring ED25519 verify)
下载: 下载请求失败 → 无法写入下载目录 → 写入下载文件失败 → 下载中断已取消
      → 下载的文件大小不正确,已删除(size 字段比对)
      → 下载文件校验失败,已删除,请重新下载(sha2 SHA256 比对)
```

- HTTP 栈:reqwest 0.12.28 + rustls(TLS1.2/1.3,webpki 根);TLS 初始化失败文案"无法初始化网络"⏳ 具体归位;
- **签名验证对象(✅ 实测证实)**:对 `latest.json` 原始字节验证 64 字节裸 Ed25519 签名;公钥 32 字节 base64 常量(@0x140475d52),错误链有"长度/有效性/损坏"三道检查;
- **SHA256 校验**:清单 `assets.windows-x64.sha256` 与下载流比对;**size 校验**先行;失败均删除文件;
- 主动**未验证**声明(README 与字符串一致):不采集设备标识、更新只读清单。

### 5.4 签名公钥(✅ 已定位并端到端验证)

**内置 Ed25519 公钥**(base64 常量 @0x140475d52,被签名验证函数 `FUN_1400f2e4d` 引用):

```
khDm1TiyNrxVZXTKAB2t4OpQctDpG0W/xs9xMAMDRog=
(hex: 9210e6d538b236bc556574ca001dade0ea5072d0e91b45bfc6cf713003034688)
```

**端到端验签(本分析实际执行,2026-11-29)**:
- `latest.json.sig` = base64(64 字节裸 Ed25519 签名)(88 字符 + CRLF);
- 对 Gitee 与 GitHub raw 的 `latest.json`(585 字节,LF)**双双验签通过**(Node crypto Ed25519);
- 本地 git 检出(602 字节,CRLF 转换)不通过——证实签名对象是**远端原始字节**,发布流程以 LF 提交;
- 签名验证函数 `FUN_1400f2e4d`(0x1400f2e4d-0x1400f7750,18.6KB)引用字段名 `current/available/notes/assets/version/size/file`。

### 5.5 验证实验(待 VM)

| # | 实验 | 预期 |
|---|---|---|
| U1 | 有网检查更新(当前版=最新) | 状态 current"已是最新版本" |
| U2 | 断网检查 | ≤10s 失败,"网络不通…" |
| U3 | 篡改 hosts 指向伪造清单(无签名) | "更新信息未通过签名校验,已停止" |
| U4 | 正常下载 | 进度事件 → done,文件 SHA256=清单值 |
| U5 | 下载中断网 | "下载中断已取消"/失败,无残留文件 |
| U6 | *(本分析已完成的静态等价)* 用提取公钥验签官方 latest.json.sig | **✓ 通过(Gitee/GitHub 双源)** |

## 6. 版本信息汇总(事实)

| 项 | 值 |
|---|---|
| 前端常量 | `"0.2.32"`(settings-panel `L`) |
| VERSIONINFO | FileVersion/ProductVersion 0.2.32,ProductName/FileDescription "Clack Clack",CompanyName "mossling" |
| 清单 | latest.json version 0.2.32,published 2026-11-28 |
| semver | Rust 侧用 `semver 1.0.28` 比较版本号 |
