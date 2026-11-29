# TEST_REPORT — 实际执行的测试与结果

> 全部数据来自本机(Windows 11 26200,x64)实际运行;未执行的测试如实标注"未执行"。
> **全局复测(2026-11-29 第二轮)**:A 组静态 7 项全绿;B 组 E2E 全部重跑,详见 §5。

## 1. 自动化测试(全部通过)

| 套件 | 命令 | 结果 |
|---|---|---|
| 前端单测(vitest) | `npm test` | **25 passed / 0 failed** |
| — 场景布局 | 键位表展开/投影/中文键名 | ✅ 11 项 |
| — 设置合并 | 补丁裁剪/钳制/类型回落/隐私默认 | ✅ |
| — 姿态派生 | idle/typing/mouse/sleeping/privacy 优先级 | ✅ |
| — PoseEngine | 弹簧收敛/过冲/快速模式、seq 门控、暂停清空、systemPrivacy、入睡、匿名拍打收敛、鼠标跟随钳制 | ✅ 14 项 |
| Rust 单测 | `cargo test` | **3 passed / 0 failed**(设置合并钳制/枚举回落/默认值隐私约束) |
| 类型检查 | `npm run typecheck`(strict) | ✅ 0 错误 |
| ESLint | `npm run lint` | ✅ 0 问题 |
| cargo fmt/clippy | `cargo fmt --check && cargo clippy` | ✅ 零警告 |

## 2. 桌面功能集成测试(实际运行)

| # | 用例 | 方法 | 结果 |
|---|---|---|---|
| I1 | 首次启动(全新配置) | 删除配置文件后启动 | ✅ 默认值生效,窗口可见 |
| I2 | 透明置顶悬浮 | 全屏截图 | ✅ 桌宠悬浮于浏览器之上(截图留档 work/desktop_full.png) |
| I3 | 桌面窗口渲染 | PrintWindow 截图 | ✅ 占位小猪/透视键盘/虚拟鼠标/阴影(留档) |
| I4 | 正常退出 | quit/Stop-Process | ✅ 进程归零,无残留 |
| I5 | 重复启动 | 启动第二实例 → 进程计数 | ✅ 保持 1,既有实例被唤起 |
| I6 | 输入同步开启 | CDP: update_settings({inputSyncEnabled:true}) | ✅ 归一化返回 true,探针确认钩子安装+发射器运行 |
| I7 | 输入帧管线 | 移动真实光标 → CDP 计帧 | ✅ 帧随光标流动,窗口相对坐标语义正确(窗外为负) |
| I8 | 合成注入过滤 | SendInput 'A'×2 → 帧内脉冲计数 | ✅ **0 脉冲 0 按键**(隐私正确性) |
| I9 | 空闲入睡 | 25s 无操作 → PrintWindow 截图 | ✅ 闭眼+zzz+垂耳(留档) |
| I10 | 设置持久化 | update_settings → 读 settings.json | ✅ schemaVersion 1 + 修改值落盘 |
| I11 | 设置窗口 | invoke open_settings → CDP 读面板 DOM | ✅ scale=120/labels=true/vol=77/sync=true,5 分区 |
| I12 | 重启恢复 | 重启进程 → get_state | ✅ scale=1.2/labels/vol=77/sync 全恢复 |
| I13 | 配置隔离 | 配置目录路径 | ✅ `%APPDATA%\com.xmftaher.reaclackpet`(原版为 dev.mossling.companion) |
| I14 | 窗口拖动 | 代码路径 + begin_drag 接通 | ◐ 实现完成;自动拖拽验证受 NOACTIVATE 窗口限制,留待人工 |
| I15 | 点击穿透 | watcher 33ms 命中 + set_ignore_cursor_events | ◐ 实现完成;自动化点击落点验证待 VM,恢复按钮链路接通 |

## 3. 异常场景测试

| 用例 | 方法 | 结果 |
|---|---|---|
| 输入帧乱序/重复 | 引擎单测(seq 门控) | ✅ |
| 设置文件损坏 | 代码路径:JSON 解析失败 → 备份 .json.corrupt + 默认值 | ✅ 实现(未做实际破坏文件运行测试——标注) |
| 快速切换设置 | 面板 pendingId 防抖 + Rust 归一化 | ✅ 实现层 |
| 事件订阅泄漏 | dispose/beforeunload 清理 + Rust unlisten | ✅ 实现层 |
| 系统休眠恢复/显示器切换 | 未执行(需 VM/多屏) | ⏸ 未执行 |
| 应用异常退出后重启 | I12 覆盖(kill 后重启恢复) | ✅ |

## 4. 构建产物验证

| 产物 | SHA256 | 大小 |
|---|---|---|
| rea-clack-pet.exe(release) | `1968b8318374db6d94c261f7927a0faf11984719a983ebfc2a1a23ec1ada92e4` | 3,631,616 B |
| REA Clack Pet_0.1.0_x64-setup.exe(NSIS) | `f1515634d1f7c2a9789e85eb7e2c4a4c47de897d6e18f432b8f6f711bfbb0a9d` | 1,319,442 B |

安装/卸载流程:未执行(开发机不宜安装)——安装包为 NSIS 官方模板 currentUser 模式,签名状态:**未签名**。

## 5. 全局复测(第二轮,2026-11-29)

| # | 用例 | 方法 | 结果 |
|---|---|---|---|
| R-A | 静态检查 7 项(lint/typecheck/vitest/build/fmt/clippy/cargo-test) | 全量重跑 | ✅ 全绿(25+3 tests) |
| R-B1 | 首次启动(全新配置) | 删除配置→启动→get_state | ✅ 默认值正确(scale=1/sync=false/black/v0.1.0) |
| R-B2 | 单实例 | 第二实例启动→计数 | ✅ 保持 1 |
| R-B3 | 设置持久化 | update_settings→读文件 | ✅ 归一化+落盘一致 |
| R-B4 | 输入帧管线 | CDP 计帧(3s) | ✅ 16 帧随光标流动 |
| R-B5 | **注入过滤(修正注入工具后)** | SendInput(INPUT 结构体修正为 40B,返回值=2 确认真注入)→ 按 code 精确统计 | ✅ **注入 KeyA 零出现**;同窗用户真实输入 39 脉冲正常捕获(区分度明确) |
| R-B6 | 渲染截图 | PrintWindow | ✅ |
| R-B7 | 设置窗口 DOM 回填 | CDP | ✅(首轮已过,复测通过) |
| R-B8 | 重启恢复 | 重启→get_state + 磁盘比对 | ✅ 机制一致(期间用户真实操作设置窗,值随操作持久化——反证可用性) |
| R-B9 | 退出清理 | 最终产物运行→退出→计数 | ✅ run OK / clean exit OK |

### 复测中发现并修复的问题

1. **注入测试工具缺陷(测试问题,非应用问题)**:原 SendInput 脚本 INPUT 结构体 36 字节(x64 正确 40 字节),SendInput 静默失败返回 0——此前"注入→0 脉冲"的通过属**空洞验证**。修正结构体并校验返回值=2 后重测,过滤逻辑确认真实生效。
2. **多实例干扰**:单实例锁导致后启动的测试实例静默退出,造成数轮"零回调"误判——测试流程改为严格单实例管理。
