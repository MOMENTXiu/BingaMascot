# MODEL_INTEGRATION_SPEC — 正式小猪模型接入规范

> 目标:把程序化占位角色替换为正式美术模型(帧图集/骨骼网格/活体贴图均可),
> **不改动**输入、IPC、窗口管理、动画物理与其它渲染器模块。

## 1. 当前架构边界

```
PoseEngine(动画物理,输出 Pose)
      │ 唯一数据契约
      ▼
Pose(接口,src/animation/pose.ts)
      │
      ▼
Renderer.draw(pose)  ──► CharacterRenderer.draw(ctx, pose)   ← 仅此文件与角色相关
                    ├─► KeyboardRenderer
                    ├─► MouseRenderer
                    ├─► ShadowRenderer
                    └─► EffectsRenderer
```

- `CharacterRenderer` 当前实现:`src/renderer/character.ts`(几何占位小猪 + `characterHitRegions`)
- 替换要求:**导出签名不变**(见 §2),其余模块零改动

## 2. 接入契约(必须实现的导出)

```ts
// src/renderer/character.ts 必须导出:
export function drawCharacter(ctx: CanvasRenderingContext2D, pose: Pose): void
export function characterHitRegions(pose: Pose): HitRegionShape[]
```

- 绘制发生在**世界坐标系**(Renderer 已应用
  `translate(230,405) → scale(scale·0.84) → translate(-230,-405)`);
- 角色"地面锚点" = 世界 (230, 330)(当前占位的坐姿基准线);
- 双爪锚点 = `PAW_REST`(世界 (209,322)/(250,323)),弹簧物理把 `pose.left/right`
  驱动到该区域 —— 模型的前肢素材需覆盖该路径带(±30px 容差);
- 命中区域必须覆盖**可见身体**(含耳朵/尾巴),用于穿透白名单。

## 3. Pose 可消费字段(模型动画映射建议)

| 字段 | 语义 | 建议映射 |
|---|---|---|
| `left/right {x,y}` | 双前肢世界坐标 | 前肢骨骼 IK 目标 / 帧图换位 |
| `keyboardReady` 0..1 | 身体压向键盘程度 | 前倾角度 |
| `mouseReach` 0..1 | 抓握姿态程度 | 伸臂帧切换 |
| `headYaw/headPitch` | 头部偏航/俯仰(≈±0.45) | 头部骨骼旋转 |
| `gaze {x,y}` | 注视方向 | 眼球偏移 |
| `closed` 0..1 | 闭眼程度 | 眼皮骨骼/帧 |
| `breath` ±1.35 | 呼吸位移 | 胸腹缩放 |
| `trunk {x,y}` | 躯干偏移 | 身体骨骼 |
| `turn` | 身体转向 | 翻面/骨骼扭转 |
| `tail/tailTip` | 尾摆 | 尾骨骼链 |
| `earLeft/earRight` | 耳朵抖动 | 耳骨骼 |
| `petting` 0..1 | 被抚摸程度 | 表情/耳朵加速 |
| `anonymousTyping` | 隐私匿名拍打 | 专用拍打帧/姿态 |
| `pressed/buttons/flashes/bubbles` | 特效(已由其它渲染器处理) | — |

## 4. 资源规范(帧图集方案,推荐首版)

> **2026-11-29 决策**:正式模型改走**分段矢量程序模型**路线,动作集规范见 [ACTION_SET_SPEC.md](ACTION_SET_SPEC.md)。
> 本节帧图集方案降级为备选(若未来需要手绘美术上限时启用)。

- 尺寸:角色立绘覆盖世界高约 300px(世界单位);导出 2x 分辨率防缩放模糊
  (画布上限 dpr 2.5);
- 格式:PNG 序列帧或 atlas(JSON frame map);透明背景;
- 必备姿态集:idle(2-4 帧呼吸循环)、typing(左右爪交替 2×2)、
  grip(抓鼠标 1-2 帧)、sleep(2 帧)、privacyTyping(闭眼拍打 2 帧)、
  blink(闭眼帧,供 closed>0.5 切换);
- 命名:`pig_<pose>_<variant>.png` 或统一 atlas + `pig_atlas.json`。

## 5. 接入步骤

1. 新建 `src/renderer/character_model.ts`,实现 §2 两个导出(内部用图集/骨骼引擎);
2. `renderer.ts` 把 `import ... from "./character"` 改指向新模块(一行);
3. 如命中区域随模型变化:仅替换 `characterHitRegions` 内部实现;
4. `npm run typecheck && npm test`(布局/引擎测试不受影响,必须全绿);
5. 视觉验收:对照 Pose 全字段逐一驱动(可用 `__reaDebug` 钩子注入姿态)。

## 6. 验收清单

- [ ] Pose 全字段映射无遗漏
- [ ] drawCharacter 在 pose=defaultPose() 时渲染稳定初始帧
- [ ] characterHitRegions 覆盖可见身体
- [ ] 移除占位文件后全仓编译/测试通过
- [ ] 60fps 活跃 / 24fps 空闲下无掉帧(渲染耗时 <8ms/帧)
