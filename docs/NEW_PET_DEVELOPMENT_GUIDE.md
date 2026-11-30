# 新桌宠开发与 `.reapet` 打包实战指南

本指南面向美术设计师、Live2D 模型作者与开发者，介绍如何从零制作或转换生成符合 [PET_PACK_SPEC.md](./PET_PACK_SPEC.md) 规范的桌宠包，并使用 CLI 工具与设置界面完成校验、调试、打包、导入与导出。

---

## 一、选型与三条开发路径

| 路径 | 渲染引擎 (`rendererKind`) | 适用场景 | 核心资产 |
|---|---|---|---|
| **路径 A：从零制作 2D 骨骼网格桌宠** | `mesh-rig` | 原创立绘、PSD/SVG/PNG 分层角色、需要连续张嘴/弹性形变 | `pet.manifest.json` + `rig.json` + `atlas.json` + `atlas.png` + `animations.json` |
| **路径 B：转换 Live2D Cubism v3 模型** | `mesh-rig` | 已有 Live2D `.rig.json` / `.physics3.json` / `.motion3.json` / `.exp3.json` 与纹理图集 | 通过转换脚本生成标准 `mesh-rig` 资产包（含可选 `walking/` 行走帧） |
| **路径 C：制作轻量调色板猫咪** | `procedural-cat` | 零图片快速定制毛色/重点色/虎斑猫，体积极小（< 2 KB） | `pet.manifest.json` + `palette.json`（可选 `avatar.svg`） |

---

## 二、路径 A：从 PSD / SVG / PNG 分层制作 2D `mesh-rig` 桌宠

### 2.1 分层切图规范

建议在 **1024 × 1024** 透明底画布上绘制角色（默认正面坐在虚拟键盘后方）：

1. **身体与面部部件（归入 `renderPass: "back"`）**：
   - `Body`（躯干）、`Belly`（肚皮/装饰）、`Head`（头部）、`Ear_L` / `Ear_R`（耳朵）、`Tail`（尾巴）；
   - `Eye_L` / `Eye_R`（眼白）、`Pupil_L` / `Pupil_R`（瞳孔，需在 `rig.json` 中设置 `"maskSlot": "Eye_L"` 裁切到眼白内）、`Eyelid_L` / `Eyelid_R`（闭眼弧线）；
   - `Mouth_Closed` / `Mouth_Open`（闭合与张开嘴型）、`Cheek_L` / `Cheek_R`（腮红）。
2. **前肢与手爪部件（归入 `renderPass: "front"`）**：
   - `Arm_L` / `Arm_R`（前臂）、`Hand_L` / `Hand_R`（前爪）。
   - **重要**：将前臂与手爪设为 `renderPass: "front"`，引擎会在桌面虚拟键盘与鼠标**之后**绘制它们，使双爪在打字与握鼠时自然压在键帽与鼠标上方。
3. **图集打包**：
   - 将所有图层打入一张 RGBA 图集 `atlas.png`（建议尺寸 `2048 × 2048`，各部件之间留出 **8 ~ 12 px** 外扩边距防止采样渗色）。
   - 在 `atlas.json` 中记录每个部件在图集中的像素矩形 `atlasRect`、原画布位置 `sourceRect` 与归一化 `uvRect`。

### 2.2 编写 `rig.json`（骨骼 + 网格 + 声明式绑定）

1. **定义 `bones`**：以 `Root` 位于 `groundAnchor`（例如 `(512, 886)`）为起点，建立 `Body -> Face -> Eye_L/R -> Pupil_L/R` 与 `Body -> Arm_L/R -> Hand_L/R` 层级。
2. **构建三角形网格 `slots[].mesh`**：
   - 刚性小部件（如眼睛、手爪）使用 `1 × 1` 或 `2 × 2` 网格即可；
   - 需要呼吸鼓肚、果冻拉扯或长臂伸展的部件（如 `Body`、`Arm_L`、`Arm_R`）建议使用 `4 × 4` 至 `2 × 6` 细分网格，并在 `weights` 中为顶部与底部顶点分配过渡骨骼权重。
3. **配置 `boneBindings`、`physicsChains`、`signalMap`、`opacityRule`、`morphRule`**：
   - 利用 `boneBindings` 将参数（如 `BodyAngle`、`Breath`、`EyeLookX`）绑定到骨骼位移/旋转/缩放；
   - 利用 `physicsChains` 为发饰、奶油尖、耳朵、尾巴或手腕添加阻尼弹簧惯性；
   - 利用 `signalMap` 对接 `gazeX/Y`、`typingActivity`、`typingPulse`、`dragX/Y` 等标准化信号（详见 [PET_PACK_SPEC.md 第 7 节](./PET_PACK_SPEC.md#7-内置标准化信号列表normalizedpetsignals)）。

### 2.3 编写 `animations.json` 与 `pet.manifest.json`

- 在 `animations.json` 中列出 `parameters` 的 `[min, max, default]`、`expressions` 表情覆盖，以及 `states`（`idle`、`hover`、`happy`、`wave`、`thinking`、`talking`、`surprised`、`sleep`、`dragging`、`landing`）。
- 在 `pet.manifest.json` 中将 `rendererKind` 设为 `"mesh-rig"`，声明 `capabilities` 与 `interactions.hitZones`（参见第四节坐标对齐）。

---

## 三、路径 B：转换 Live2D Cubism v3 模型（以 `Pig_Live2D` 为例）

仓库中已内置完整的转换参考脚本 `app/tools/convert_pig_pet.mjs`，用于将 `Pig_Live2D/`（Cubism v3 JSON + 纹理图集 + 行走精灵帧）一键转换为标准桌宠包 `app/public/assets/pets/pig/`。下面拆解其核心工程实践，供转换其他 Live2D 模型时对照使用：

### 3.1 输入源资产对照

`Pig_Live2D` 的原始结构：
- `model/Pig_Live2D.rig.json`：15 节点 Deformer 树（`Root` → `Body_Deformer` / `Head_Deformer` 及子 Deformer）、20 组骨架锚点（`Ground_Line`、`Shoulder_L/R`、`Paw_Tip_L/R`、`Ear_Root_L/R` 等）以及 21 个 Live2D 参数（`ParamAngleX` ~ `ParamMouthState`）。
- `model/Pig_Live2D.physics3.json`：6 组阻尼摆动链（左耳、右耳、卷尾、头部随动、左臂惯性、右臂惯性）。
- `textures/texture_00.png` & `texture_00.atlas.json`：2048 × 2048 图集（含 `canvasPos` 与 `uv`）。
- `motions/*.motion3.json` & `expressions/*.exp3.json`：Cubism 贝塞尔曲线动作与表情。
- `motions/walking/`：`walking.json` + `walk_01.png ~ walk_05.png`（512 × 512 侧向行走序列）。

### 3.2 关键转换步骤（`convert_pig_pet.mjs` 核心逻辑）

1. **图集与纹理标准化**：
   - 将 `texture_00.png` 复制为 `atlas.png`；
   - 将 `texture_00.atlas.json` 中的每个 `frame` 转换为标准 `atlas.json` 格式（`atlasRect`、`sourceRect`、`uvRect`）。
2. **`back` 与 `front` 双通道分层**：
   - 将 `Tail_Curl`、`Leg_Left/Right`、`Body_*`、`Belly_White`、`Head_*`、`Ear_*`、`Blush_*`、`Eye_*`、`Nose*`、`Mouth*` 及状态特效图层归入 `renderPass: "back"`；
   - 将 `Arm_Left`、`Arm_Right`、`Paw_Left`、`Paw_Right` 显式归入 `renderPass: "front"`，确保小猪双手抬起打字和抓鼠标时位于虚拟键盘与鼠标之上。
3. **6 行细分手臂网格与弹性伸展（`Arm_Left` / `Arm_Right`）**：
   - Live2D 角色在打字/抓鼠标时前臂需要随 `pawIK`（或 `ParamArmLStretch` `1.0 ~ 2.2`）大幅拉伸。
   - 转换器对 `Arm_Left` 与 `Arm_Right` 生成 **2 列 × 6 行**细分三角网格，并将顶部顶点权重点锚在肩枢骨骼（`Shoulder_L` / `Arm_L`），底部顶点连接到腕部骨骼（`Hand_L`），防止肩部接缝撕裂。
   - 其余头/身/耳/眼/尾部件按需要生成 `4 × 4` 或 `2 × 2` 网格以承载局部变形与透视视差。
4. **离散嘴型与闭眼切换（`opacityRule`）**：
   - **眼部阈值切换**：`Eye_Left` / `Eye_Right`（与 `Eye_Highlight`）在 `ParamEyeLOpen >= 0.22`（或 `ParamEyeROpen >= 0.22`）时显示；低于 `0.22` 时切换为 `Eye_Left_Closed` / `Eye_Right_Closed` 闭眼弧线图层。
   - **三态离散嘴型**：`Mouth`（微笑）仅在 `ParamMouthState` 约等于 `1`（`[0.5, 1.5)`）时显示；`Mouth_Sleeping`（睡眠细线）在 `ParamMouthState >= 1.5` 时显示；默认 `0` 时两者均隐藏。
   - 在 `pet.manifest.json` 中对应声明 `"mouthMode": "discrete"`。
5. **物理链转换（`Physics3` → `physicsChains`）**：
   - 将 `Pig_Live2D.physics3.json` 的 6 组 `PhysicsSettings` 映射为 `rig.json` 的 `physicsChains`，使小猪在转头、打字或被拖拽时，双耳、卷尾和手臂自动产生二阶阻尼滞后回弹。
6. **标准化信号映射（`signalMap`）与动作转换（`Motion3` / `Exp3`）**：
   - 在 `signalMap` 中把 `gazeX/Y` 映射到 `ParamEyeBallX/Y` 与 `ParamAngleX/Y`，把 `breath` 映射到 `ParamBreath` / `ParamBodyBreath` / `ParamNoseScale`，把 `typingActivity` / `sleeping` 映射到 `ParamMouthState` 与闭眼参数。
   - 将 `.motion3.json` 的贝塞尔采样与 `.exp3.json` 展平写入 `animations.json`，并补充 `hover`、`happy`、`wave`、`thinking`、`talking`、`surprised`、`dragging`、`landing` 片段，使预览状态栏与点击反应全部可用。
7. **运行转换脚本**：
   ```bash
   node app/tools/convert_pig_pet.mjs
   ```

---

## 四、路径 C：创建轻量 `procedural-cat` 调色板桌宠

如果你只需要一只配色独特的猫咪（如三花、蓝猫、橘猫或奶牛猫），完全不需要准备任何图片或骨骼网格：

1. 新建目录 `my-orange-cat/`。
2. 创建 `palette.json`：
   ```json
   {
     "schemaVersion": 1,
     "fur": "#f4b16e",
     "edge": "#8a5223",
     "iris": "#58b970",
     "whisker": "#6e4623",
     "point": "#d97f36",
     "tabby": true
   }
   ```
   - 设置 `"tabby": true` 可开启虎斑条纹绘制；
   - 如需暹罗猫式的重点色面罩与深色耳爪，可配置 `"point"`；纯色猫可省略 `"point"` 与 `"tabby"`。
3. 创建 `pet.manifest.json`：
   - `"rendererKind": "procedural-cat"`
   - `"assets": { "palette": "palette.json", "duelVoice": "/assets/duel.wav" }`
   - `"stageAlignment": { "sourceSize": { "w": 564, "h": 480 }, "groundAnchor": { "x": 230, "y": 330 }, "assetToWorld": 1, "providesOwnShadow": false }`
   - `"capabilities": { "gazeTracking": true, "mouthMode": "none", "lipSync": false, "dragPhysics": false, "clickReactions": false, "wireframeDebug": false, "states": ["idle", "typing", "mouse", "sleeping", "privacy", "paused"], "expressions": [], "motions": [] }`
   - `"handover": { "style": "cat-duel", "duelGroup": "cat", "voiceAudio": "/assets/duel.wav" }`
4. （可选）添加 `avatar.svg` 用于设置页卡片展示；若省略，设置面板会根据 `palette.json` 自动渲染猫咪头像。

---

## 五、舞台对齐与交互行为调优要点

### 5.1 舞台坐标对齐（`stageAlignment`）

REA-Clack 的世界画布固定为 `564 × 480`，虚拟键盘后方的角色标准落脚点为 `worldAnchor = (230, 335)`：

- **`groundAnchor`**：填写角色源画布中脚底/底部正中接触桌面的像素坐标（例如 Bingo 为 `(512, 886)`，Pig 为 `(512, 872)`）。
- **缩放控制（二选一）**：
  - 精准固定倍率：填写 `assetToWorld`（如 Bingo 的 `0.285`）；
  - 自适应高度：填写 `targetWorldHeight`（推荐 `260 ~ 280`，如 Pig 的 `270`），引擎会按角色源高度自动计算缩放比，确保不同画布尺寸的模型站上桌面后体格协调。
- **`renderMargin`**：建议保持 `320`（源画布像素），避免手爪伸向最左侧鼠标位或拖拽甩动时在 offscreen 边界被裁切。
- **`providesOwnShadow`**：若角色图集自带地面阴影图层（如 Bingo），设为 `true`；否则设为 `false`，由舞台统一绘制椭圆投影。

### 5.2 `pawIK` 与 `typingFallback`

- **启用 `pawIK`**：适用于有独立 `Arm_L/R` 和 `Hand_L/R` 骨骼的角色（如 Bingo、Pig）。打字时左右手会主动追踪按下的虚拟键帽中心；移动鼠标时左/右爪会自动伸向虚拟鼠标或触控板位置。
  - 注意配置 `maxReach`（推荐 `360` 左右）防止极远键位把手臂拉断。
- **关闭 `pawIK` + 配置 `typingFallback`**：若你的角色是 Q 版无长臂或单图立绘，可将 `capabilities.pawIK` 设为 `false`，并将 `interactions.typingFallback` 设为 `"bounce"`（轻弹）、`"nod"`（点头）、`"ear-twitch"`（抖耳）或 `"none"`，依然能获得清晰的打字伴随动画。

### 5.3 `hitZones` 点击反应与 `handover` 切换风格

- **点击热区 `interactions.hitZones`**：
  - 将头部、耳朵、鼻子、肚皮、爪子配置为不同椭圆/矩形热区，绑定不同 `motion`（如摸头顶 `"surprised"`、点爪子 `"wave"`、摸肚子 `"happy"`）。
  - 坐标使用角色源画布像素空间，引擎会自动跟随缩放转换到窗口命中区（同时驱动透明窗口 macOS/Windows 鼠标穿透识别）。
- **交接演出 `handover`**：
  - `"cat-duel"`（配合 `"duelGroup": "cat"`）：仅在两只同属 `"cat"` 阵营的程序化猫咪间触发原版“对峙抢座”演出与语音。
  - `"push-squish"` / `"hop-slide"`：任意两个角色（如 `Bingo ↔ Pig`、`Pig ↔ 黑猫`、自定义 `.reapet` ↔ 内置角色）切换时自动使用通用推挤/滑入交接演出，无需为新角色单独编写交接代码。

---

## 六、打包、校验、本地预览与 UI 导入导出

### 6.1 使用 CLI 工具 `pack_pet.mjs`

仓库提供命令行工具 `app/tools/pack_pet.mjs`，用于校验目录、打包 `.reapet` 与解包还原：

```bash
# 1. 校验未打包目录或已打包 .reapet 文件（ID、路径安全、必需资产、体积限制）
node app/tools/pack_pet.mjs validate app/public/assets/pets/pig

# 2. 将角色目录打包为单文件 .reapet
node app/tools/pack_pet.mjs pack app/public/assets/pets/pig ./pig.reapet

# 3. 校验打包产物
node app/tools/pack_pet.mjs validate ./pig.reapet

# 4. 解包 .reapet 到指定目录检查内容
node app/tools/pack_pet.mjs unpack ./pig.reapet /tmp/pig-unpacked
```

### 6.2 在浏览器预览台调试

启动前端开发服务器后打开主预览页即可在浏览器中完整测试新角色：

```bash
cd app && npm run dev
```

1. **查看角色列表与切换**：页面底部的角色切换栏会自动渲染所有内置角色与已导入的 `.reapet` 角色，点击即可预览入场/交接动画。
2. **测试状态与输入响应**：
   - 状态控制栏会根据当前角色的 `capabilities.states` 动态启用/展示状态按钮（如 `Idle`、`Happy`、`Wave`、`Thinking`、`Talking`、`Surprised`、`Sleep`）；
   - 使用“试试打字 / 长按演示”测试 `pawIK` 手臂伸展或 `typingFallback`；
   - 勾选“骨骼网格调试”（需 `capabilities.wireframeDebug: true`）实时检查骨骼父子连线、三角网格拓扑与受击/裁剪情况。
3. **控制台脚本调试**：打开开发者工具，可通过全局 `window.Pet`（当激活角色支持兼容 API 时亦保留 `window.Bingo` 别名）调用：
   ```js
   window.Pet.setState("happy");
   window.Pet.playMotion("wave");
   window.Pet.setLipSync(0.8, 0.9);
   ```

### 6.3 在设置界面（Settings UI）导入与导出 `.reapet`

无论是 Tauri 桌面客户端还是浏览器预览模式（设置页 `/settings.html`，由浏览器本地持久化存储驱动），均可直接可视化管理桌宠包：

1. **导入桌宠包**：
   - 打开「设置 → 通用 → 桌宠角色」；
   - 点击 **「导入 .reapet 角色包」** 按钮，选择本地 `.reapet` 文件；
   - 导入成功后，角色卡片会立即出现在角色网格中（显示头像、名称、副标题及能力徽章），桌面端系统托盘「切换角色」子菜单也会同步刷新；点击卡片即可立即切换启用。
   - *注意*：若遇到 `id` 格式不合法、路径包含 `..`、包体超过 `25 MiB` / `64` 个文件或与内置 `id` 冲突，界面会弹出明确的错误提示并阻止导入。
2. **导出桌宠包**：
   - 点击任意角色卡片上的 **「导出 .reapet」** 按钮，即可将当前角色打包下载为 `<id>.reapet`，方便分享或二创。
3. **删除用户角色**：
   - 仅用户自行导入的自定义角色卡片会显示 **「删除」** 按钮（内置角色受保护不可删除）；
   - 若删除的恰好是当前正在使用的角色，系统会自动安全回退切换为默认角色 `bingo`。
