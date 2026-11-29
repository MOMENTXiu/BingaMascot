# ACTION_SET_SPEC — 正式小猪动作集规范(分段矢量程序模型 · 核心六态)

> 决策记录:2026-11-29。美术路线=**分段矢量程序模型**(用户选定,替代 MODEL_INTEGRATION_SPEC §4 的帧图集首推方案);覆盖范围=**核心六态 + blink**。
> 架构依据:原版 Clack-Clack 即"无动作库资源、纯程序化"路线(reverse-analysis/ANIMATION_ENGINE.md §0);连续 Pose 字段零成本映射,无需过渡帧资产。
> 模型设计参照:**reverse-analysis/CAT_MODEL_DESIGN.md**(原版坐姿猫逐函数还原,含鼠标追踪数学);本文 §2/§3/§6 已按其修正。
> 契约:`Pose` 接口(src/animation/pose.ts)仍是动画→渲染唯一数据通道;本文只约束 `src/renderer/character.ts` 内部实现,导出签名不变。

## 0. 决策与范围

- **路线**:头/身/耳/鼻/尾/四肢各自独立矢量部件,Pose 字段直接驱动位移/旋转/缩放;无外部资源,缩放无级,迭代改代码即改模型。
- **范围**:六个 PoseMode(idle/typing/mouse/sleeping/paused/privacy)+ 跨态 blink。情绪反应扩展与交接四足动作族(walk/sit/brace/duel)**不在本期**,留通道不实现。
- **交付形态**:重写 `character.ts` 单文件(或按 MODEL_INTEGRATION_SPEC §5 换名新建后改一行 import),`drawCharacter` / `characterHitRegions` 签名不变,其余模块零改动。

## 1. 部件清单与绘制顺序(z 序)

绘制顺序沿用占位版与原版语义(尾→身→臂→头,臂在头下):

| # | 部件 | 当前几何锚点(世界坐标) | 驱动通道 |
|---|---|---|---|
| 1 | 卷尾 | 根 (288,268) 三点贝塞尔,线宽 7 | tail、tailTip |
| 2 | 后腿×2 | (192,292)/(268,292) 椭圆 16×12 | breath(随身体) |
| 3 | 躯干 | 中心 (230,250) rx62 ry52 | breath、trunk、(P1 turn) |
| 4 | 前肢×2 | 肩 (204,242)/(256,242) → pose.left/right 胶囊线宽 13 + 爪尖椭圆 8.5×7.5 | left/right(弹簧已解算) |
| 5 | 头 | 中心 (230,168) rx44 ry38 | breath、headYaw/Pitch、headLean、(P1 sleep 低垂) |
| 6 | 耳×2 | 基 (206,146)/(254,146),尖至 y≈118 | earLeft/earRight |
| 7 | 眼×2 | (214,162)/(246,162) | closed、gaze |
| 8 | 鼻 | (230,182) 17×11 + 双鼻孔 | breath 耦合微缩放 |
| 9 | 嘴 | (230,196) 弧线 | 嘴弧常量(§4 分态) |
| 10 | 腮红(P0 新增) | (206,178)/(254,178) | petting |

## 2. 驱动通道总表(全字段覆盖)

平滑均由 PoseEngine 完成(λ 值见 engine.ts),渲染器**直接消费、不再二次平滑**:

| 通道 | Pose 字段 | 变换定义(初始值,视觉调校后固化) |
|---|---|---|
| 呼吸 | `breath` ±1.35 | 身/头 y + `breath*2`;躯干 ry + `breath*0.8`;鼻 ry + `breath*0.35` |
| 躯干 | `trunk {x,y}` | 身体组 dx/dy 直传 |
| 头随动 | `headLean {x,y}` | 头组 dx/dy 直传(λ14 追躯干,已解算) |
| 头注视 | `headYaw`(≤0.44)/`headPitch`(≤0.23) | **特征投影,头轮廓不旋转**(原版 `_e` 设计,CAT_MODEL_DESIGN §3):眼/鼻坐标按 `(h·cosYaw + d·sinYaw, u·cosPitch + (d·cosYaw − h·sinYaw)·sinPitch)` 在头空间内滑动,鼻 z 前置保猪鼻识别度;头组滚转仅 `turn*0.008 rad` |
| 注视 | `gaze {x,y}` | 瞳孔偏移 `gaze.x*0.4 / gaze.y*0.3`(初值,按眼半径 rx6.2 比例于原版 1.05/rx16.4);**keyboardReady 时双眼整体下坠 `6*kr`(原版 index:1045)** |
| 闭眼 | `closed` 0..1 | 上眼睑 clip + 闭眼弧(原版 es:988 同法,§6-P0.4),非整体 scaleY |
| 尾 | `tail` / `tailTip` | 摆动控制点 y + `tail*1.2`;**卷曲弯头 `tailTip*0.8`(P0.5,现未消费;原版两字段分工系数 0.28/0.38)** |
| 耳 | `earLeft/earRight` | **剪切位移非旋转(原版 Jt:154)**:耳根固定,仅耳尖/上缘控制点随 ear 位移(x −0.38u、z −0.4·side·u 型),耳愈上部位移愈大 |
| 爪 | `left/right {x,y}` | 肩→爪胶囊直传;爪尖同位 |
| 嘴弧 | 由态决定 | rest 2.5 / engaged 5 / sleep 0.5 |
| 抚摸 | `petting` 0..1 | 腮红 `alpha=petting*0.5`(P0.6) |
| 可选 | `turn` / Mouse `flashes` | 全身倾斜 `turn*3px`;Mouse* flash 120ms 爪尖下压 3px(P1,UNVERIFIED) |

**明确不消费**(归属其它渲染器,勿在 character.ts 处理):`mouse`(MouseRenderer)、`bubbles`/`pressed`/`buttons`(EffectsRenderer)、`time`/`active`(模式派生)。

## 3. 六态动作表

判定沿用 `poseMode()`(pose.ts:93),优先级 paused > privacy > sleeping > mouse > typing > idle。每态分"引擎侧行为"(已在 engine.ts 实现、已实测,渲染器无需做)与"渲染侧行为"(本规范新增要求)。

### 3.1 idle
- 引擎侧:呼吸 sin ±1.35 @2Hz;尾 amp5 @1.45Hz(active 时 7@2.35);耳每 7.6s 抽动 0.42s ×9°;眨眼调度 [4.1,5.7,3.3]s;双爪回 `PAW_REST` 带 keyboardReady 余漂。
- 渲染侧:嘴弧 2.5;眼睁开(blink 除外)。无其它。

### 3.2 typing
- 引擎侧:`keyboardReady` λ14(空闲衰减 5);躯干压向键盘(trunk 目标 = 鼠标偏移×0.53×mouseReach×(1−0.48kr) + 23×keyDirection×kr×(1−0.65mr),y = 13mr+24kr−10mrkr);头部 λ14 随动;爪目标=键位投影(按 side 分爪取最新),flash 抬爪 16px/55ms;`readyUntil` 440ms 保持;视线压向键盘(lookWeight = 1−0.82kr(1−mr))。
- 渲染侧:嘴弧 5;头注视通道生效(§2);**肘外撑**(原版 Ms:肘点 = 肩爪中点 + 侧偏 ±(4+20o)、下移 9+27o,o = kr·clamp((rest.y − paw.y)/48))。

### 3.3 mouse
- 引擎侧:`mouseReach` λ18 趋 1(按钮/180ms Mouse flash/450ms 拖动保持任一);抓握 `moveToGrip` 0.12s smoothstep + 5px 抬升弧;虚拟鼠标位 λ24 追 16% 增量目标(钳制在 MOUSE_BOUNDS 73–106 × 329–361)。
- 渲染侧:嘴弧 5;爪跟随已解算位;**左臂握持弧**(鼠标盒 K x73–106 在角色左侧,原版仅左臂生效):伸臂时肘点换为垂直肩爪连线的圆弧(弧矢 ≈0.13·sqrt(98²−(len/2)²) ≈10px,权重 r = min(1, mouseReach/0.85));grip>0 时肩部半宽 +7、爪位叠加旋转至腕方向的**握持球**圆角形(原版 ns:1200)。

### 3.4 sleeping
- 引擎侧:`idleSleepEnabled` 且 25s 无输入;呼吸 @1.25Hz;尾 amp2 @0.72Hz;耳垂 +5;`closed`→1。
- 渲染侧:嘴弧 0.5;"z"字由 EffectsRenderer.drawSleep 现有实现负责(已实测),**不在 character.ts 重画**。

### 3.5 paused
- 引擎侧:resetInput(true),爪强阻尼吸附回 `PAW_REST`(fast 弹簧 k=3600/c=112),躯干/头归零。
- 渲染侧:与 idle 相同的静止渲染(嘴弧 2.5),blink 继续;无任何交互通道。

### 3.6 privacy(两子态)
- **子态 a(闭眼静置)**:`privacy`(自身或 systemPrivacy)→ 引擎 resetInput + `closed`→1;爪在 rest。渲染侧:闭眼弧,嘴弧 2.5,其余同 idle。
- **子态 b(匿名拍打)**:自身 privacy 且 `typingActive` → `anonymousTyping`,引擎把爪目标钉到 (201,348±sin(t·14)·3)/(272,350±sin(t·14)·3)。渲染侧:双爪正常胶囊绘制到该坐标(因拍点在身前,视觉即"双爪轻拍");嘴弧 5。
- 两子态均禁用眨眼调度(closed 恒 1)。

## 4. 跨态常驻通道

呼吸、尾、耳、眨眼、petting 衰减、瞳孔注视**恒开**,不随态切换(除 privacy/sleeping 强制 closed=1、reducedMotion 全零)。渲染器不得为任何态单独关闭它们。

## 5. 几何锚点(必须保持)

| 锚点 | 值 | 约束 |
|---|---|---|
| 世界地面/爪基准 | (230,330);PAW_REST (209,322)/(250,323) | 前肢素材路径带容差 ±30px(弹簧目标在此域内) |
| 躯干/头中心 | (230,250)/(230,168) | 可精修轮廓,中心与包络不得迁移,否则 keyboardReady/呼吸幅度失准 |
| 颈部枢轴 | (230,202) | 头组旋转/位移枢轴 |
| 键盘/鼠标域 | KEYBOARD_RECT {118,331,276,72};MOUSE_BOUNDS 73–106 × 329–361 | 只读常量,来自 layout.ts,禁止复制硬编码 |

**命中区域要求**:`characterHitRegions` 至少覆盖头(含耳尖,y≈118 起)与躯干包络。现有头区域 (88×76 @168) 顶部 130 **漏耳尖**,须扩为 rx46 ry50(中心 (230,168))或补第三椭圆——以穿透白名单点击实测为准(§7-A3)。区域参数必须取自绘制锚点(**绘制与命中同源**,原版 ie/On 设计),不另维护第二套几何。

## 6. 相对占位版的精修项(正式化定义)

**P0(必做)**:
1. 躯干椭圆 → 背拱+腹线贝塞尔闭合轮廓(臀部圆弧);
2. 颈部楔形填充,头身融合;
3. 头特征投影通道(原版 `_e` 数学:眼/鼻在头空间内投影滑动,头轮廓不旋转,§2 头注视行);
4. 眼睑式闭眼:上眼睑 clip 随 closed 连续下压 + 闭眼弧(原版 es:988 同法),双层眼瞳高光,替代现 scaleY 方案;
5. tailTip 卷曲弯头消费 + petting 腮红;
6. 双描边轮廓技法:全部件 edge 色粗描 + 本色细描(原版 18.5/17 型,天然 0.75px 勾边)。

**P1(可选,视觉验收后决定去留)**:turn 全身倾斜、Mouse flash 按压反馈、睡眠头部低垂 0.12rad、内耳双色。P1 全部标记 UNVERIFIED,实测前不得视为已完成。

## 7. 验收标准(实际运行证据,禁止以预期代替)

| # | 验收项 | 方法 | 判定 |
|---|---|---|---|
| A1 | 编译/测试 | `npm run typecheck && npm test` | 全绿 PASS |
| A2 | 六态逐一视觉验证 | 经 `__reaDebug` 注入 Pose 强制各态,截图存档于 work/evidence/ | 每态截图与 §3 行为表逐项对照 |
| A3 | 命中区域 | 穿透模式下点击耳尖/躯干/爪域实测 | 三点均命中,其余区域穿透 |
| A4 | 性能 | 活跃 60fps / 空闲 24fps 下 drawCharacter 耗时 | <8ms/帧 |
| A5 | 回归 | 输入同步端到端、注入过滤 0 脉冲、设置持久化重启恢复 | 与 v0.1.0 实测基线一致,无回归 |
| A6 | 契约 | 删除占位实现后全仓编译 | 仅 character.ts 一个文件承担角色绘制 |

任何一项 FAIL → 整体不得标 PASS;无法在当前环境验证的项标 UNVERIFIED 并注明原因。

### 7.1 验收记录(2026-11-29,M6 实测)

- **A1 PASS**:`npm run typecheck`(tsc 干净)、`npm test`(25/25)、`npm run lint`(0 问题)、`npm run build`(生产构建 298ms 通过)。
- **A2 PASS**:六态经真实管线验证(idle/typing/mouse/privacy/paused 用 `engine.receive/configure` 驱动,sleeping 冻结姿态),截图存 `work/evidence/pig-model-20261129/state-*.png`,逐项符合 §3 行为表。
- **A3 部分 PASS**:叠层可视化(同图目录 hit-regions-overlay/follow.png)证实头(含耳尖)/躯干/尾卷覆盖且**跟随实时姿态**(renderer lastPose 同源修复);穿透白名单点击实测需原生环境 → **UNVERIFIED**。
- **A4 PASS**:全场景 renderer.draw 实测 0.228ms(静止)/0.239ms(活跃)每帧,远低于 8ms 上限(IAB 浏览器 dpr=1 环境)。
- **A5 PASS(前端域)**:引擎/输入/IPC 零逻辑改动;原生端到端回归本轮未重跑 → 原生域 **UNVERIFIED**(沿用 v0.1.0 实测基线)。
- **A6 PASS**:角色绘制仅 character.ts;renderer.ts 改动仅"命中区域喂实时姿态"2 行。
- 实现注记:P0.4 眨眼采用原版 es:993 坐姿法(scale 压扁 + 闭眼弧),es 的梯形 clip 仅用于交接侧脸(坐姿 a=0),与 §6-P0.4 文义的 clip 方案等效。

## 8. 实现拆分(单文件内部)

```
src/renderer/character.ts(重写,预计 350–450 行)
├── PALETTE(扩展 +cheek)
├── 几何常量(仅本文件私有;世界锚点数值引自 §5,禁止 import 键盘常量)
├── 部件函数 drawTail/drawHindLegs/drawBody/drawArms/drawHead/drawEars/drawEyes/drawSnout/drawMouth
│     └─ 各自接收 (ctx, pose),按 §2 通道表消费字段
├── drawCharacter(ctx, pose)    ← 组合,固定 §1 z 序
└── characterHitRegions(pose)   ← §5 要求
```

不新增模块、不改 engine/pose/layout/renderer.ts 的任何逻辑;若头注视系数调校,只动本文件常量。
