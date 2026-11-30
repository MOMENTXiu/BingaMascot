# `.reapet` 通用桌宠包技术规范（v1）

本文档定义 **REA-Clack** 通用桌宠引擎（Universal Pet Pack）的文件格式、清单契约、数据驱动骨骼网格规范、动画与调色板格式、标准化输入信号列表，以及导入/导出安全校验限制。

> 相关开发实战教程请参阅 [NEW_PET_DEVELOPMENT_GUIDE.md](./NEW_PET_DEVELOPMENT_GUIDE.md)。

---

## 1. `.reapet` 分发包格式（`reapet-bundle/v1`）

`.reapet` 是面向单文件分发、导入与导出的 **UTF-8 JSON 容器文件**（后缀为 `.reapet`），顶层结构为 `ReapetBundleV1`：

```json
{
  "format": "reapet-bundle/v1",
  "exportedAt": "2026-12-01T00:00:00.000Z",
  "manifest": { ... },
  "files": {
    "rig.json": {
      "encoding": "utf8",
      "mime": "application/json",
      "content": "{ ... }"
    },
    "atlas.png": {
      "encoding": "base64",
      "mime": "image/png",
      "content": "iVBORw0KGgoAAAANSUhEUg..."
    }
  }
}
```

### 1.1 顶层字段定义

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `format` | `string` | 是 | 固定为 `"reapet-bundle/v1"` |
| `exportedAt` | `string` | 是 | ISO-8601 UTC 时间戳，如 `2026-12-01T00:00:00.000Z` |
| `manifest` | `PetManifestV1` | 是 | 角色清单对象（导入时同时以此对象为准，自动生成或校验 `pet.manifest.json`） |
| `files` | `Record<string, ReapetFileEntry>` | 是 | 资源相对路径到文件内容的映射表（键为 POSIX 相对路径） |

### 1.2 `ReapetFileEntry` 字段定义

| 字段 | 类型 | 说明 |
|---|---|---|
| `encoding` | `"utf8" \| "base64"` | 文本 JSON/SVG 建议使用 `"utf8"`；PNG/WAV 等二进制资源必须使用 `"base64"`（不带 `data:...;base64,` 前缀） |
| `mime` | `string` | MIME 类型，如 `application/json`、`image/png`、`image/svg+xml`、`audio/wav` |
| `content` | `string` | 编码后的文件内容字符串 |

### 1.3 展开目录结构（未打包的 Pet Pack 目录）

在 `app/public/assets/pets/<id>/` 或本地解压目录中，桌宠包按目录形式存放：

- **`mesh-rig`（2D 骨骼网格角色）**：
  ```text
  <pet-id>/
  ├── pet.manifest.json
  ├── rig.json
  ├── atlas.json
  ├── atlas.png
  ├── animations.json
  ├── avatar.svg              # 可选（推荐，用于设置卡片与切换按钮头像）
  └── walking/                # 可选（当 capabilities.walkingSprite 为 true 时）
      ├── walking.json
      ├── walk_01.png
      └── ...
  ```

- **`procedural-cat`（零贴图程序化猫咪调色板角色）**：
  ```text
  <pet-id>/
  ├── pet.manifest.json
  ├── palette.json
  └── avatar.svg              # 可选（缺失时 UI 按 palette.json 自动回退渲染猫咪头像）
  ```

---

## 2. 安全校验与体量限制

所有导入路径（Tauri 后端 `domain/pet_pack.rs`、前端 `PetPackCodec`、CLI 工具 `app/tools/pack_pet.mjs`）均执行一致的硬性校验规则：

### 2.1 角色 ID 规范（`isValidPetId`）

- 正则表达式：`^[a-z0-9][a-z0-9_-]{1,47}$`
- 长度限制：**2 ~ 48 个字符**
- 字符集：仅允许小写 ASCII 字母 `a-z`、数字 `0-9`、连字符 `-` 和下划线 `_`，且必须以小写字母或数字开头。
- 内置保护 ID：`bingo`、`pig`、`black`、`siamese`（以及历史兼容别名 `huangzongzi`）。
  - 导入自定义 `.reapet` 包时**禁止覆盖内置 ID**；若需基于内置角色二创改版，请在 `pet.manifest.json` 中修改为自定义 `id`（例如 `my-bingo-pink`）。

### 2.2 相对路径安全规范（`isSafeRelativePath`）

`files` 的每个键与 `manifest` 引用的所有相对资产路径必须同时满足：

- 非空字符串；
- 正则匹配：`^[a-zA-Z0-9][a-zA-Z0-9._/-]*$`（必须以字母或数字开头）；
- **禁止**以 `/` 或 `\` 开头（禁止绝对路径）；
- **禁止**包含 `..`（禁止路径穿越）、`\`（统一使用 POSIX `/`）、`:`（禁止 Windows 盘符或协议前缀）以及 NUL 字节 `\0`。

### 2.3 包体与文件配额限制

| 限制项 | 上限 | 说明 |
|---|---|---|
| 单包文件总数 | **64 个文件** | 含清单引用资产与可选贴图/头像/行走帧 |
| 单文件解码后体积 | **10 MiB**（`10 * 1024 * 1024` 字节） | 针对解码后的原始字节计算 |
| 全包解码后总体积 | **25 MiB**（`25 * 1024 * 1024` 字节） | 所有文件解码后字节数总和上限 |
| 必需文件完整性 | 强校验 | `manifest.assets` 中声明的所有文件及 `walkingFrames` 必须存在于 `files` 中 |

---

## 3. 角色清单 `pet.manifest.json`（`PetManifestV1`）

```json
{
  "schemaVersion": 1,
  "id": "my-pet",
  "name": "示例桌宠",
  "subtitle": "2D 骨骼网格",
  "author": "Author Name",
  "version": "1.0.0",
  "rendererKind": "mesh-rig",
  "avatar": "avatar.svg",
  "assets": {
    "rig": "rig.json",
    "atlas": "atlas.json",
    "atlasImage": "atlas.png",
    "animations": "animations.json",
    "walkingMeta": "walking/walking.json",
    "walkingFrames": ["walking/walk_01.png"]
  },
  "stageAlignment": {
    "sourceSize": { "w": 1024, "h": 1024 },
    "groundAnchor": { "x": 512, "y": 872 },
    "targetWorldHeight": 270,
    "worldAnchor": { "x": 230, "y": 335 },
    "renderMargin": 320,
    "providesOwnShadow": false
  },
  "capabilities": {
    "pawIK": {
      "enabled": true,
      "leftArmBone": "Arm_L",
      "leftHandBone": "Hand_L",
      "rightArmBone": "Arm_R",
      "rightHandBone": "Hand_R",
      "maxReach": 360
    },
    "gazeTracking": true,
    "mouthMode": "discrete",
    "lipSync": true,
    "dragPhysics": true,
    "clickReactions": true,
    "wireframeDebug": true,
    "walkingSprite": true,
    "states": ["idle", "hover", "happy", "wave", "thinking", "talking", "surprised", "sleep", "dragging", "landing"],
    "expressions": ["normal", "typing", "sleeping"],
    "motions": ["wave", "happy", "surprised", "bounce", "nod"]
  },
  "interactions": {
    "hitZones": [
      { "id": "head", "shape": "ellipse", "x": 512, "y": 340, "rx": 220, "ry": 170, "motion": "happy" },
      { "id": "ear_l", "shape": "ellipse", "x": 340, "y": 210, "rx": 70, "ry": 75, "motion": "surprised" }
    ],
    "onDoubleClick": { "motion": "wave" },
    "typingFallback": "bounce",
    "pettingResponse": { "motion": "happy", "blushBoost": 0.45 }
  },
  "handover": {
    "style": "push-squish"
  }
}
```

### 3.1 顶层清单字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `schemaVersion` | `1` | 是 | 固定为数字 `1` |
| `id` | `string` | 是 | 满足 `^[a-z0-9][a-z0-9_-]{1,47}$` |
| `name` | `string` | 是 | 显示名称（用于设置页卡片、托盘菜单与预览切换栏） |
| `subtitle` | `string` | 否 | 副标题，如 `"2D 骨骼网格"` / `"Live2D 骨骼网格"` / `"经典程序化猫咪"` |
| `author` | `string` | 否 | 作者名 |
| `version` | `string` | 否 | 语义化版本号 |
| `rendererKind` | `"mesh-rig" \| "procedural-cat"` | 是 | 渲染器引擎类型 |
| `avatar` | `string` | 否 | 头像文件相对路径（支持 `.svg` / `.png`） |
| `assets` | `object` | 是 | 资产路径映射，结构随 `rendererKind` 变化（见 3.2） |
| `stageAlignment` | `StageAlignment` | 是 | 资产画布与舞台世界坐标系对齐参数（见 3.3） |
| `capabilities` | `PetCapabilities` | 是 | 角色能力声明，UI 与行为调度均据此动态适配（见 3.4） |
| `interactions` | `PetInteractions` | 是 | 点击热区、双击反应、无 IK 敲击反馈与抚摸反应（见 3.5） |
| `handover` | `PetHandoverConfig` | 是 | 角色切换交接演出风格配置（见 3.6） |

### 3.2 `assets`（按 `rendererKind` 区分）

- 当 `rendererKind === "mesh-rig"`：
  - `rig`: 骨骼与网格文件（通常 `"rig.json"`）
  - `atlas`: 图集描述文件（通常 `"atlas.json"`）
  - `atlasImage`: 图集纹理图片（通常 `"atlas.png"`）
  - `animations`: 状态机与关键帧动画文件（通常 `"animations.json"`）
  - `walkingMeta?`: 可选，侧向行走精灵元数据（如 `"walking/walking.json"`）
  - `walkingFrames?`: 可选，行走帧图片相对路径数组（如 `["walking/walk_01.png", ...]`）

- 当 `rendererKind === "procedural-cat"`：
  - `palette`: 调色板配置文件（通常 `"palette.json"`）
  - `duelVoice?`: 可选，双猫对峙语音路径（默认内置为 `"/assets/duel.wav"`）

### 3.3 `stageAlignment`（舞台坐标对齐）

REA-Clack 的标准世界画布为 `564 × 480`，虚拟键盘与桌面的角色落脚基准点为 `worldAnchor = (230, 335)`（`PAW_REST` 左右爪静止位分别为 `(209, 322)` 与 `(250, 323)`）。

| 字段 | 类型 | 默认值 / 说明 |
|---|---|---|
| `sourceSize` | `{ w: number; h: number }` | 角色设计源画布尺寸，如 `{ w: 1024, h: 1024 }` 或 `{ w: 564, h: 480 }` |
| `groundAnchor` | `{ x: number; y: number }` | 角色源画布中的底部接地参考点（px）。变换时此点将严格对齐到 `worldAnchor` |
| `assetToWorld` | `number` | 显式缩放比（资产像素 → 世界像素），例如 Bingo 为 `0.285` |
| `targetWorldHeight` | `number` | 期望角色在世界坐标系中的目标高度（当未指定 `assetToWorld` 时由引擎自动按有效身高/源高度换算，如 `270`） |
| `worldAnchor` | `{ x: number; y: number }` | 世界落脚点，默认 `{ x: 230, y: 335 }` |
| `renderMargin` | `number` | 源画布外扩留白边距（px），防止长爪伸展或拖拽果冻形变被裁切，默认 `320` |
| `providesOwnShadow` | `boolean` | 为 `true` 时表示角色资产内已自带地面阴影（如 Bingo 的 `Shadow` 槽位），舞台不再叠加通用椭圆阴影；为 `false` 时由 `Renderer` 自动绘制统一桌面阴影 |

### 3.4 `capabilities`（能力声明）

引擎与 UI（`PetView`、`SettingsView`、托盘交互）完全依赖 `capabilities` 驱动，禁止硬编码角色 ID：

| 字段 | 类型 | 说明 |
|---|---|---|
| `pawIK` | `boolean \| PawIKConfig` | 是否支持双爪逆向动力学（敲击键盘 / 抓握鼠标）。对象形式可指定 `leftArmBone`、`leftHandBone`、`rightArmBone`、`rightHandBone`、`maxReach`、`stretchMode` 等 |
| `gazeTracking` | `boolean` | 是否支持视线跟随（悬停与全局指针偏移） |
| `mouthMode` | `"continuous" \| "discrete" \| "none"` | 嘴部驱动方式：连续形变（Bingo）、离散状态切换（Pig `ParamMouthState = 0\|1\|2`）或无嘴部驱动 |
| `lipSync` | `boolean` | 是否支持 `setLipSync(openness, smile?)` 嘴型同步 |
| `dragPhysics` | `boolean` | 是否支持拖拽果冻惯性与落地回弹 |
| `clickReactions` | `boolean` | 是否支持点击命中区反馈 |
| `wireframeDebug` | `boolean` | 是否支持调试网格线框显示（决定预览控制栏“骨骼网格调试”复选框的可用状态） |
| `walkingSprite` | `boolean` | 交接退场/入场时是否优先播放侧向行走精灵帧 |
| `states` | `string[]` | 支持的状态按钮列表（动态生成预览台状态栏按钮） |
| `expressions` | `string[]` | 支持的表情预设名称列表 |
| `motions` | `string[]` | 支持的一次性动作名称列表 |

### 3.5 `interactions`（交互行为定义）

- `hitZones`: 定义角色局部点击区域（资产坐标或归一化坐标）及其触发反应：
  - `id`（或 `zone`）: 区域标识（如 `"cream"`、`"ear_l"`、`"nose"`、`"belly"`、`"paw_l"`、`"body"`）
  - `shape`: `"ellipse"` 或 `"rect"`
  - `x`, `y`, `rx`, `ry`（椭圆）或 `x`, `y`, `w`, `h`（矩形）
  - `motion?`: 点击时触发的动作（如 `"surprised"`、`"wave"`、`"happy"`、`"bounce"`）
  - `expression?`: 点击时可叠加的表情
  - `impulse?`: 可选物理冲击 `{ sway?: number; squash?: number }`
- `onDoubleClick?`: 双击默认动作（如 `{ "motion": "wave" }`）
- `typingFallback`: `"bounce" | "nod" | "ear-twitch" | "none"` — 当角色未启用 `pawIK` 时，键鼠敲击触发的全局肢体律动回退方式
- `pettingResponse?`: 当鼠标在角色身上快速来回抚摸（`pose.petting > 0.1`）时的反馈配置（如脸红增量、触发动作）

### 3.6 `handover`（切换交接演出）

| 字段 | 类型 | 说明 |
|---|---|---|
| `style` | `"cat-duel" \| "push-squish" \| "hop-slide"` | 交接演出风格：`cat-duel` 为双猫对峙；`push-squish` 为推走抢座；`hop-slide` 为轻跳滑入滑出 |
| `duelGroup?` | `string` | 组标识。当切换前后两个角色均设置 `duelGroup === "cat"` 时，触发原版双猫对峙交接与 `DuelVoice`；否则使用通用 `PushHandover` / `drawWithTransform` |
| `voiceAudio?` | `string` | 可选交接音效路径 |

---

## 4. 数据驱动骨骼网格 `rig.json`

`rig.json` 兼容传统静态骨骼定义（`bones` + `slots`），并通过可选的**声明式驱动字段**实现“零代码扩展新角色”：

```json
{
  "version": 1,
  "name": "MyPet",
  "sourceSize": { "w": 1024, "h": 1024 },
  "groundAnchor": { "x": 512, "y": 872 },
  "bones": [ ... ],
  "boneBindings": { ... },
  "physicsChains": [ ... ],
  "signalMap": { ... },
  "opacityRule": { ... },
  "morphRule": { ... },
  "slots": [ ... ]
}
```

### 4.1 `bones`（骨骼层级）

每个骨骼对象包含：

| 字段 | 类型 | 说明 |
|---|---|---|
| `name` | `string` | 骨骼唯一名称（`Root` 为根节点，`parent: null`） |
| `parent` | `string \| null` | 父骨骼名称（父骨骼必须在数组中先于子骨骼出现，或由引擎拓扑排序） |
| `x`, `y` | `number` | 静止状态在 `sourceSize` 画布中的绝对像素坐标 |
| `rotation` | `number` | 静止局部旋转角（弧度） |
| `sx`, `sy` | `number` | 静止局部缩放 |

### 4.2 `boneBindings`（参数 → 骨骼通道绑定）

声明每个骨骼的 `dx`、`dy`、`drot`（角度或弧度按约定换算）、`sx`、`sy` 如何由运行时参数叠加驱动，避免在 TypeScript 中硬编码 `switch (bone.name)`。

支持线性组合表达式列表或绑定映射，常见通道包括：
- `dx` / `dy`：位移偏移（px）
- `drotDeg` / `drot`：旋转增量（度数 / 弧度）
- `sx` / `sy`：局部缩放乘法或加法增量
- 支持从多个参数叠加（`{ param, scale, offset?, clamp?: [min, max], curve?: "linear" | "abs" | "pos" | "neg" | "volumeSquashX" }`）。

例如，小猪右耳随呼吸与物理链摆动旋转、头部随 `ParamAngleX/Y/Z` 产生 2.5D 视差偏移：
```json
"Head": {
  "dx": [{ "param": "ParamAngleX", "scale": 0.9 }],
  "dy": [{ "param": "ParamAngleY", "scale": -0.7 }],
  "drotDeg": [{ "param": "ParamAngleZ", "scale": 1.0 }]
}
```

### 4.3 `physicsChains`（二阶阻尼弹簧/钟摆物理链）

用于自动求解耳朵、卷尾、头顶奶油、手腕、身体果冻弹性等次级惯性运动：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `string` | 物理链 ID，如 `"ear_l"`、`"cream_r"`、`"tail"` |
| `targetParam` | `string` | 输出叠加到的目标参数名（如 `"ParamEarL"`、`"CreamSwayR"`） |
| `omega` | `number` | 固有角频率（决定回弹快慢，典型值 `8 ~ 15`） |
| `zeta` | `number` | 阻尼比（决定晃动衰减，典型值 `0.2 ~ 0.45`） |
| `clampAmp` | `number` | 最大输出幅值限制 |
| `inputs` | `Array<{ param: string; weight: number; velocityWeight?: number }>` | 驱动源参数及其位置权重 / 速度导数惯性权重 |
| `restFollow?` | `number` | 目标静息随动系数（如头歪向一侧时耳朵微弱跟倾） |

### 4.4 `signalMap`（标准化信号 → 角色参数映射）

将平台输出的标准化信号（见第 7 节）映射到当前角色的具体参数（无论角色使用 Bingo 参数体系还是 Live2D `Param*` 参数体系）：

```json
"signalMap": {
  "gazeX": [{ "param": "ParamEyeBallX", "scale": 1.0 }, { "param": "ParamAngleX", "scale": 18 }],
  "gazeY": [{ "param": "ParamEyeBallY", "scale": -1.0 }, { "param": "ParamAngleY", "scale": -12 }],
  "breath": [{ "param": "ParamBreath", "scale": 0.45, "offset": 0.5 }],
  "blink": [{ "param": "ParamEyeLOpen", "mode": "min", "scale": 1.0 }, { "param": "ParamEyeROpen", "mode": "min", "scale": 1.0 }],
  "sleeping": [{ "param": "ParamMouthState", "whenTrue": 2 }, { "param": "ParamEyeLOpen", "whenTrue": 0 }, { "param": "ParamEyeROpen", "whenTrue": 0 }],
  "typingActivity": [{ "param": "ParamMouthState", "threshold": 0.1, "whenTrue": 1 }],
  "dragX": [{ "param": "ParamBodyOffsetX", "scale": 20 }],
  "dragY": [{ "param": "ParamBodyOffsetY", "scale": -16 }]
}
```

### 4.5 `opacityRule`（部件显隐与交叉淡入规则）

支持连续交叉淡入（如 Bingo 睁眼/闭眼/张嘴/闭嘴）与离散切换（如 Pig 睁眼图 vs 闭眼弧线图、无嘴/微笑/睡眠细线嘴）：

- **区间/阈值型（适合离散状态与阈值切换）**：
  - `param`: 监听参数名
  - `min?` / `max?`: 参数落入 `[min, max]` 区间时可见（或通过 `range` / `ramp` 平滑过渡）
  - `lt?` / `gte?`: 例如 Pig 眼睛在 `ParamEyeLOpen >= 0.22` 时显示睁眼层，`< 0.22` 时显示 `Eye_Left_Closed`
  - `equals?` / `tolerance?`: 例如 Pig `Mouth` 在 `ParamMouthState ≈ 1`（`0.5 <= v < 1.5`）时显示，`Mouth_Sleeping` 在 `v >= 1.5` 时显示，`0` 时全部隐藏
- **线性渐变型（适合连续淡入淡出）**：
  - `{ param, inMin, inMax, outMin?, outMax? }`：将参数从 `[inMin, inMax]` 线性映射到不透明度 `[0, 1]`

### 4.6 `morphRule`（局部网格形变规则）

在骨骼线性蒙皮（LBS）之前，对指定 `slot` 的网格顶点执行局部形变：

- `kind: "bellyBulge"`：随呼吸在网格中心正弦膨大
- `kind: "dragShear"`：拖拽时顶部随水平速度偏移、底部滞后下垂
- `kind: "mouthOpen"`：按参数围绕嘴中心纵向张开、嘴角按微笑度上扬
- `kind: "armStretch"`：配合多行细分网格（如 6 行 × 2 列）在肩枢到腕部之间沿轴向平滑拉长并抑制肩部撕裂
- `kind: "eyeWiden"`：惊讶时对眼眶外缘轻微横向扩张

### 4.7 `slots`（渲染槽位与前后分层）

按绘制从后到前排序。每个槽位定义：

| 字段 | 类型 | 说明 |
|---|---|---|
| `name` | `string` | 槽位名称，如 `"Head_Base"`、`"Arm_Left"` |
| `frame` | `string` | 对应 `atlas.json` 中 `frames` 的键名 |
| `bone` | `string` | 主绑定骨骼名称 |
| `renderPass` | `"back" \| "front"` | **关键分层**：`"back"` 绘制在桌面虚拟键盘与鼠标**下方**（头部、躯干、耳、尾、后腿、表情）；`"front"` 绘制在键盘与鼠标**上方**（前臂、手爪），确保敲击键帽与握持鼠标时前爪自然覆盖在输入设备上 |
| `maskSlot` | `string \| null` | 可选蒙版槽位（如瞳孔裁切到眼白区域 `Eye_L`） |
| `deformKind` | `string` | 语义类型（如 `"body"`、`"eye"`、`"pupil"`、`"eyelid"`、`"arm"`、`"hand"` 等），供规则匹配与兼容回退 |
| `mesh` | `{ cols, rows, vertices, uvs, normalized, indices, weights }` | 三角网格顶点、图集 UV、局部归一化 `[0..1]` 坐标、三角形索引与骨骼权重 `[[boneName, weight], ...]` |

---

## 5. `animations.json`（状态机、表情与动作）

`animations.json` 定义角色参数边界、表情覆盖预设与状态关键帧曲线：

```json
{
  "version": 1,
  "defaultTransitionSec": 0.24,
  "parameters": {
    "ParamAngleX": { "min": -30, "max": 30, "default": 0 },
    "ParamEyeLOpen": { "min": 0, "max": 1, "default": 1 }
  },
  "expressions": {
    "normal": { "ParamMouthState": 0 },
    "typing": { "ParamMouthState": 1, "ParamEyeBallY": -0.35 },
    "sleeping": { "ParamMouthState": 2, "ParamEyeLOpen": 0, "ParamEyeROpen": 0 }
  },
  "states": {
    "idle": {
      "loop": true,
      "duration": 6.0,
      "transitionSec": 0.25,
      "base": { "ParamBreath": 0.5 },
      "tracks": {
        "ParamBreath": [{ "t": 0, "v": 0.2 }, { "t": 1.5, "v": 0.85 }, { "t": 3.0, "v": 0.2 }]
      }
    },
    "wave": {
      "loop": false,
      "duration": 1.6,
      "nextState": "idle",
      "transitionSec": 0.16,
      "base": { "ParamArmRAngle": 45 },
      "tracks": { ... }
    }
  }
}
```

- `parameters`: 列出所有合法参数及其 `[min, max, default]` 范围。
- `expressions`: 表情名到目标参数覆盖值（支持数值直接覆盖，或在转换器中将 Cubism `.exp3.json` 的 `Overwrite` / `Add` 提前展平）。
- `states`: 状态名到动画片段（`loop`、`duration`、`nextState`、过渡时间 `transitionSec`、基础参数 `base`、关键帧序列 `tracks`）。一次性状态（如 `wave`、`surprised`、`landing`）设置 `loop: false` 与 `nextState: "idle"`。

---

## 6. `palette.json`（程序化猫咪调色板规范）

当 `rendererKind === "procedural-cat"` 时，角色无需任何位图纹理，通过 `palette.json` 驱动共享的矢量猫咪渲染器：

```json
{
  "schemaVersion": 1,
  "fur": "#eee2cf",
  "edge": "#6c594a",
  "iris": "#69d1ff",
  "whisker": "#675044",
  "point": "#3d2c22",
  "tabby": false
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `fur` | `string` | 是 | 主毛色（HEX 颜色，如 `#19171b`） |
| `edge` | `string` | 是 | 轮廓线与阴影描边色 |
| `iris` | `string` | 是 | 虹膜（眼睛）颜色 |
| `whisker` | `string` | 是 | 胡须与嘴部线条颜色 |
| `point` | `string` | 否 | 重点色（如暹罗猫面罩、耳尖、爪端深色 `#3d2c22`） |
| `tabby` | `boolean` | 否 | 是否绘制虎斑条纹（如黄棕虎斑猫） |

---

## 7. 内置标准化信号列表（`NormalizedPetSignals`）

引擎每一帧通过 `SignalNormalizer`（`poseToNormalizedSignals(pose, pointerCtx)`）将平台底层键鼠输入、窗口交互和姿态物理汇总为与具体角色无关的标准化信号：

| 信号名 | 值域 | 来源与语义说明 |
|---|---|---|
| `gazeX` | `[-1, 1]` | 视线水平目标：悬停指向优先级高于桌面鼠标全局跟随 |
| `gazeY` | `[-1, 1]` | 视线垂直目标：向下看键盘时呈正向偏移 |
| `headYaw` | `[-1, 1]` | 头部水平转角信号（由 `pose.headYaw` 归一化） |
| `headPitch` | `[-1, 1]` | 头部俯仰信号（由 `pose.headPitch` 归一化） |
| `breath` | `[-1, 1]` 或 `[0, 1]` | 呼吸周期波形信号 |
| `blink` | `[0, 1]` | 眨眼闭合驱动（`0` 为睁眼或 `1` 为闭眼，依 `closed` / `blink` 约定平滑过渡） |
| `sleeping` | `0 \| 1`（boolean） | 是否处于空闲入睡状态（`pose.sleeping`） |
| `privacy` | `0 \| 1`（boolean） | 是否处于密码框/安全输入隐私保护状态（`pose.privacy`） |
| `paused` | `0 \| 1`（boolean） | 是否处于暂停监听状态（`pose.paused`） |
| `petting` | `[0, 1]` | 指针快速来回抚摸强度（`pose.petting`） |
| `typingActivity` | `[0, 1]` | 键盘活跃度（综合 `keyboardReady`、当前按住键数与匿名打字状态） |
| `typingPulse` | `[0, 1]` | 单次敲击瞬时脉冲（触发身体微弹、头顶物理微震或无 IK 角色敲击律动） |
| `mouseReach` | `[0, 1]` | 右手/左手握持鼠标的伸手权重（`pose.mouseReach`） |
| `dragX` | `[-1, 1]` | 窗口/角色拖拽时的水平惯性归一化速度 |
| `dragY` | `[-1, 1]` | 窗口/角色拖拽时的垂直惯性归一化速度 |
| `mouthOpen` | `[0, 1]` | TTS / LipSync 或语音交互驱动的张嘴强度 |
| `hovering` | `boolean` | 鼠标是否正悬停在角色画布上 |
| `dragging` | `boolean` | 是否正在进行角色拖拽 |
| `time` | `number` | 累计运行时间（秒） |

> **设计原则**：新角色作者只需在 `rig.json` 的 `signalMap` 中引用这些标准化信号，即可自动获得键盘响应、鼠标跟随、悬停、入睡、隐私保护、抚摸脸红和拖拽弹性，无需修改任何 TypeScript 引擎代码。
